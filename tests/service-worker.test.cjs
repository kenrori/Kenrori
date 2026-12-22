const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

// Exercise the shipped worker with in-memory CacheStorage; no HTTP requests.
const source = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
const origin = 'https://kenrori.test';
const scope = origin + '/Kenrori/';
function harness(network = async () => new Response('online')) {
  const stores = new Map(), listeners = new Map(), requests = [];
  let full = false;
  const url = input => new URL(typeof input === 'string' ? input : input.url, scope).href;
  const cache = () => {
    const items = new Map();
    return {
      async match(input, options = {}) {
        let target = url(input);
        if (options.ignoreSearch) target = target.split('?')[0];
        for (const [key, response] of items) {
          if ((options.ignoreSearch ? key.split('?')[0] : key) === target) return response.clone();
        }
      },
      async put(input, response) { if (full) throw new Error('QuotaExceededError'); items.set(url(input), response.clone()); },
      async delete(input) { return items.delete(url(input)); },
      async keys() { return [...items.keys()].map(key => new Request(key)); },
      async addAll(inputs) { for (const input of inputs) await this.put(input, new Response('precache')); }
    };
  };
  const caches = {
    async open(name) { if (!stores.has(name)) stores.set(name, cache()); return stores.get(name); },
    async keys() { return [...stores.keys()]; },
    async delete(name) { return stores.delete(name); }
  };
  let claims = 0;
  const context = vm.createContext({
    URL, Request, Response, console, caches,
    location: { origin, href: scope + 'sw.js' },
    self: { addEventListener: (name, callback) => listeners.set(name, callback), clients: { claim: async () => { claims++; } } },
    fetch: async input => { requests.push(url(input)); return network(input); }
  });
  vm.runInContext(source + '\nglobalThis.worker = { SHELL, READ, MAX_READ, networkFirst, readAndRefresh, trim };', context);
  const dispatch = request => {
    let response;
    const waits = [];
    listeners.get('fetch')({ request, respondWith(value) { response = Promise.resolve(value); }, waitUntil(value) { waits.push(Promise.resolve(value)); } });
    return { response, waits };
  };
  return { ...context.worker, caches, requests, dispatch, listeners, setFull(value) { full = value; }, claims: () => claims };
}

test('offline navigation serves the cached app shell under a subdirectory', async () => {
  const h = harness(async () => { throw new Error('offline'); });
  await (await h.caches.open(h.SHELL)).put('./', new Response('<main>saved shell</main>'));
  const event = h.dispatch({ url: scope + 'reader', method: 'GET', mode: 'navigate' });
  assert.equal(await (await event.response).text(), '<main>saved shell</main>');
});

test('offline start from an installed icon at /index.html opens the page saved at the root', async () => {
  const h = harness(async () => { throw new Error('offline'); });
  await (await h.caches.open(h.SHELL)).put('./', new Response('<main>saved shell</main>'));
  const event = h.dispatch({ url: scope + 'index.html', method: 'GET', mode: 'navigate' });
  assert.equal(await (await event.response).text(), '<main>saved shell</main>');
});

test('the shell never precaches a path that Cloudflare Pages redirects', () => {
  const list = /const SHELL_FILES = \[([^\]]*)\]/.exec(source)[1];
  assert.doesNotMatch(list, /\.html"/);
});

test('admin stays out of the cache with and without .html', () => {
  const h = harness();
  for (const name of ['admin.html', 'admin']) assert.equal(h.dispatch({ url: scope + name, method: 'GET', mode: 'navigate' }).response, undefined, name);
});

test('offline versioned code resolves the canonical cached URL', async () => {
  const h = harness(async () => { throw new Error('offline'); });
  await (await h.caches.open(h.SHELL)).put(scope + 'js/app.js', new Response('cached app'));
  const event = h.dispatch(new Request(scope + 'js/app.js?v=next'));
  assert.equal(await (await event.response).text(), 'cached app');
});

test('install precaches both reader modules for offline versioned requests', async () => {
  const h = harness(async () => { throw new Error('offline'); });
  let installed;
  h.listeners.get('install')({ waitUntil(task) { installed = task; } });
  await installed;
  for (const name of ['reader-fullscreen.js', 'reader-progress.js']) {
    const response = await h.dispatch(new Request(scope + 'js/' + name + '?v=next')).response;
    assert.equal(response.status, 200, name);
    assert.equal(await response.text(), 'precache', name);
  }
});

test('online code updates cache and keeps response available to the page', async () => {
  const h = harness(async () => new Response('new version'));
  const response = await h.dispatch(new Request(scope + 'js/app.js?v=next')).response;
  assert.equal(await response.text(), 'new version');
  assert.equal(await (await (await h.caches.open(h.SHELL)).match(scope + 'js/app.js')).text(), 'new version');
});

test('full shell storage does not break an online response', async () => {
  const h = harness(async () => new Response('readable despite quota'));
  h.setFull(true);
  const response = await h.dispatch(new Request(scope + 'data.json')).response;
  assert.equal(await response.text(), 'readable despite quota');
});

test('HTTP failure does not overwrite the last good cached script', async () => {
  const h = harness(async () => new Response('missing', { status: 404 }));
  const cache = await h.caches.open(h.SHELL);
  await cache.put(scope + 'js/app.js', new Response('last good'));
  const response = await h.dispatch(new Request(scope + 'js/app.js')).response;
  assert.equal(response.status, 404);
  assert.equal(await (await cache.match(scope + 'js/app.js')).text(), 'last good');
});

test('cached chapter returns before a pending refresh completes', async () => {
  let release;
  const h = harness(() => new Promise(resolve => { release = resolve; }));
  const request = new Request(scope + 'novels/chapter.txt');
  const cache = await h.caches.open(h.READ);
  await cache.put(request, new Response('cached chapter'));
  const event = h.dispatch(request);
  assert.equal(await (await event.response).text(), 'cached chapter');
  assert.equal(event.waits.length, 1);
  release(new Response('refreshed chapter'));
  await Promise.all(event.waits);
  assert.equal(await (await cache.match(request)).text(), 'refreshed chapter');
});

test('offline chapter refresh preserves cached content', async () => {
  const h = harness(async () => { throw new Error('offline'); });
  const request = new Request(scope + 'novels/chapter.txt');
  await (await h.caches.open(h.READ)).put(request, new Response('saved chapter'));
  const event = h.dispatch(request);
  assert.equal(await (await event.response).text(), 'saved chapter');
  await Promise.all(event.waits);
});

test('offline uncached chapter returns a network error without rejecting the worker event', async () => {
  const h = harness(async () => { throw new Error('offline'); });
  const event = h.dispatch(new Request(scope + 'novels/never-read.txt'));
  assert.equal((await event.response).type, 'error');
  await Promise.all(event.waits);
});

test('full reading cache still allows a newly downloaded chapter', async () => {
  const h = harness(async () => new Response('new chapter'));
  h.setFull(true);
  const event = h.dispatch(new Request(scope + 'novels/chapter.txt'));
  assert.equal(await (await event.response).text(), 'new chapter');
  await Promise.all(event.waits);
});

test('reading cache evicts oldest entries after its configured limit', async () => {
  const h = harness(), cache = await h.caches.open(h.READ);
  for (let i = 0; i < h.MAX_READ + 3; i++) await cache.put(scope + 'novels/' + i + '.txt', new Response(String(i)));
  await h.trim();
  assert.equal((await cache.keys()).length, h.MAX_READ);
  assert.equal(await cache.match(scope + 'novels/0.txt'), undefined);
  assert.equal(await cache.match(scope + 'novels/2.txt'), undefined);
  assert.equal(await (await cache.match(scope + 'novels/3.txt')).text(), '3');
});

test('account requests, non-GET requests and admin resources bypass reading caches', async () => {
  const h = harness();
  const inputs = [
    new Request('https://example.supabase.co/rest/v1/reader_tick', { method: 'POST' }),
    new Request('https://example.supabase.co/rest/v1/profiles'),
    new Request(scope + 'data.json', { method: 'POST' }),
    new Request(scope + 'admin.html'),
    new Request(scope + 'js/admin.js'),
    new Request(scope + 'css/admin.css'),
    new Request(scope + 'truyen/example.html')
  ];
  for (const request of inputs) assert.equal(h.dispatch(request).response, undefined, request.url);
  assert.equal(h.requests.length, 0);
});

test('activation removes only outdated app-shell caches and preserves offline chapters', async () => {
  const h = harness();
  for (const name of [h.SHELL, 'kenrori-shell-v0', h.READ, 'unrelated-cache']) await h.caches.open(name);
  const waits = [];
  h.listeners.get('activate')({ waitUntil(value) { waits.push(value); } });
  await Promise.all(waits);
  assert.deepEqual((await h.caches.keys()).sort(), [h.SHELL, h.READ, 'unrelated-cache'].sort());
  assert.equal(h.claims(), 1);
});
