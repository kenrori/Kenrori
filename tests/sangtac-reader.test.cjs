const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const source = fs.readFileSync(path.join(__dirname, '../js/sangtac.js'), 'utf8');
const reader = source.slice(source.indexOf('  let readerRequest = '), source.indexOf('  /* ---------- Thích chương ---------- */'));
const routeStart = source.indexOf('  async function route() {');
const router = source.slice(routeStart, source.indexOf('  // Quay về từ link trong email', routeStart));

function deferred() {
  let resolve, reject;
  const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

function setup(options = {}) {
  const effects = { writes: [], rpc: [], tools: [], times: [], order: [], dispatched: [] };
  const store = new Map(); let html = 'Loading', marker = {};
  const app = {
    isConnected: true,
    get firstChild() { return marker; },
    get innerHTML() { return html; },
    set innerHTML(value) { html = value; marker = {}; },
  };
  const rd = { isConnected: true, addEventListener() {} };
  const location = { hash: '#st/work/c1' };
  const work = { id: 'work', title: 'Truyện gốc', author_id: 'author', cover_url: '', genres: [], author: { display_name: 'Tác giả' } };
  const chapters = [
    { id: 'c1', title: 'Chương một', content: 'nội dung', words: 440, updated_at: '2026-12-12', published: true },
    { id: 'c2', title: 'Chương hai', content: 'nội dung khác', words: 220, updated_at: '2026-12-12', published: true },
  ];
  const gates = options.gates || {};
  const waitFor = (id, result) => gates[id] ? gates[id].promise.then(() => result) : Promise.resolve(result);
  const sb = {
    from(table) {
      let id;
      return { select() { return this; }, eq(_, value) { id = value; return this; }, maybeSingle() { return waitFor(id, { data: table === 'works' ? work : chapters.find(c => c.id === id) }); } };
    },
    rpc(name, args) { effects.rpc.push([name, args]); return Promise.resolve({ error: null }); },
  };
  const BM = { init() { effects.order.push('bookmark'); }, ui() {} };
  const TTS = { attach() { effects.order.push('tts'); } };
  const KGP = { read() { effects.order.push('cultivation'); } };
  const env = {
    app, rd, location, sb, me: null, NOTE: false, ST: {}, RS: { ff: 'lora', bg: '' }, I: {},
    document: { title: '', getElementById: id => id === 'app' ? env.documentApp : null },
    documentApp: app,
    window: { BM, TTS, KGP }, BM, TTS, KGP,
    ls: { get: k => store.get(k), set: (k, v) => { store.set(k, String(v)); effects.writes.push(k); } },
    ss: { get: () => null, set() {} },
    getChapters: () => Promise.resolve(chapters),
    readSet: () => [], stMeta: () => null, isFav: () => false, navBadge() {}, volOrder: x => x,
    gate: () => '', errBox: e => 'ERROR:' + (e.message || e), notice: x => x,
    isK: () => !!options.rich,
    kBody: () => ({ k: true, gal: false, n: 0, html: '<blockquote><p>Đoạn có định dạng</p></blockquote>' }),
    rbody: () => ({ gal: !!options.gallery, n: options.gallery ? 1 : 0, html: options.gallery ? '<img alt="Ảnh">' : '<p>nội dung</p>' }),
    kAdapt: () => effects.order.push('adapt'),
    $: selector => selector === '#rd' && html.includes('id="rd"') ? rd : null,
    esc: x => String(x ?? ''), ic: () => '', fmtD: x => x, fmtN: x => x + ' chữ', day: x => x, aName: () => 'Tác giả',
    DATA: { site: { cmt: 'off' } },
    mountReaderTools: value => { effects.tools.push(value); effects.order.push('tools'); },
    mountReadingTime: root => { effects.times.push(root); effects.order.push('time'); },
    init: () => options.initGate ? options.initGate.promise : Promise.resolve(),
    acct: () => true, enabled: () => true, ADM: false, blogOn: () => false,
    routeHash: () => location.hash.slice(1),
    setTimeout, clearTimeout,
  };
  const context = vm.createContext(env);
  vm.runInContext(reader + '\n' + router + '\nglobalThis.api = { pRead, stopReader, route };', context);
  return { env, effects, store, app, rd, location, api: env.api, context };
}

test('Sáng tác text reader attaches fullscreen and remaining time after TTS', async () => {
  const t = setup();
  await t.api.pRead('work', 'c1');
  assert.equal(t.effects.tools.length, 1);
  assert.equal(t.effects.times[0], t.rd);
  assert.equal(t.effects.tools[0].root, t.rd);
  assert.equal(t.effects.tools[0].previous, false);
  assert.equal(t.effects.tools[0].next, true);
  assert.ok(t.effects.order.indexOf('tts') < t.effects.order.indexOf('tools'));
  assert.ok(t.effects.order.indexOf('tools') < t.effects.order.indexOf('time'));
  t.effects.tools[0].onStep(-1);
  assert.equal(t.location.hash, '#st/work/c1');
  t.effects.tools[0].onStep(1);
  assert.equal(t.location.hash, '#st/work/c2');
  assert.equal(t.store.get('st:work'), 'c1');
  assert.equal(t.effects.rpc.length, 1, 'the existing active read-count behavior is retained');
});

test('rich text is adapted before reader tools measure its layout', async () => {
  const t = setup({ rich: true });
  await t.api.pRead('work', 'c1');
  assert.ok(t.effects.order.indexOf('adapt') < t.effects.order.indexOf('time'));
  assert.equal(t.effects.times.length, 1);
});

test('image-only chapters do not get a guessed text reading time', async () => {
  const t = setup({ gallery: true });
  await t.api.pRead('work', 'c1');
  assert.equal(t.effects.tools.length, 0);
  assert.equal(t.effects.times.length, 0);
  assert.equal(t.effects.order.includes('tts'), false);
});

for (const change of ['stop', 'hash', 'marker', 'root', 'detached']) {
  test(`stale chapter response has no rendering or read side effects after ${change}`, async () => {
    const gate = deferred(); const t = setup({ gates: { c1: gate } });
    const result = t.api.pRead('work', 'c1');
    if (change === 'stop') t.api.stopReader();
    if (change === 'hash') t.location.hash = '#home';
    if (change === 'marker') t.app.innerHTML = 'Search results';
    if (change === 'root') t.env.documentApp = { isConnected: true };
    if (change === 'detached') t.app.isConnected = false;
    const expected = t.app.innerHTML;
    gate.resolve(); await result;
    assert.equal(t.app.innerHTML, expected);
    assert.deepEqual(t.effects.writes, []);
    assert.deepEqual(t.effects.rpc, []);
    assert.equal(t.effects.tools.length, 0);
    assert.equal(t.effects.times.length, 0);
  });
}

test('a newer chapter request wins even when the older response arrives later', async () => {
  const gate = deferred(); const t = setup({ gates: { c1: gate } });
  const first = t.api.pRead('work', 'c1');
  await t.api.pRead('work', 'c2');
  const currentHTML = t.app.innerHTML;
  gate.resolve(); await first;
  assert.equal(t.app.innerHTML, currentHTML);
  assert.equal(t.store.get('st:work'), 'c2');
  assert.equal(t.effects.tools.length, 1);
  assert.equal(t.effects.rpc.length, 1);
});

test('a failed stale chapter cannot overwrite the page with an error', async () => {
  const gate = deferred(); const t = setup({ gates: { c1: gate } });
  const result = t.api.pRead('work', 'c1');
  t.api.stopReader(); t.app.innerHTML = 'Search results';
  gate.reject(new Error('offline')); await result;
  assert.equal(t.app.innerHTML, 'Search results');
  assert.deepEqual(t.effects.writes, []);
  assert.deepEqual(t.effects.rpc, []);
});

test('an active failed chapter still reports its loading error', async () => {
  const gate = deferred(); const t = setup({ gates: { c1: gate } });
  const result = t.api.pRead('work', 'c1');
  gate.reject(new Error('offline')); await result;
  assert.equal(t.app.innerHTML, 'ERROR:offline');
});

test('a canceled ST initialization cannot start a new obsolete chapter request', async () => {
  const gate = deferred(); const t = setup({ initGate: gate });
  vm.runInContext('pRead = (...args) => { globalThis.dispatched = args; };', t.context);
  const result = t.api.route();
  t.api.stopReader(); t.app.innerHTML = 'Home';
  gate.resolve(); await result;
  assert.equal(t.env.dispatched, undefined);
  assert.equal(t.app.innerHTML, 'Home');
});

test('ST initialization also detects same-hash view replacement without cancellation', async () => {
  const gate = deferred(); const t = setup({ initGate: gate });
  vm.runInContext('pRead = (...args) => { globalThis.dispatched = args; };', t.context);
  const result = t.api.route();
  t.app.innerHTML = 'Search results';
  gate.resolve(); await result;
  assert.equal(t.env.dispatched, undefined);
  assert.equal(t.app.innerHTML, 'Search results');
});

test('stale initialization failure does not replace another view', async () => {
  const gate = deferred(); const t = setup({ initGate: gate });
  const result = t.api.route();
  t.api.stopReader(); t.app.innerHTML = 'Home';
  gate.reject(new Error('offline')); await result;
  assert.equal(t.app.innerHTML, 'Home');
});

test('active ST initialization dispatches the requested chapter', async () => {
  const t = setup();
  await t.api.route();
  assert.equal(t.store.get('st:work'), 'c1');
  assert.equal(t.effects.tools.length, 1);
  assert.match(source, /handles:[^\n]+route, stopReader,/);
});
