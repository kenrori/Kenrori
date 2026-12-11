/* Deterministic browser-boundary tests. Execute the complete production scripts
   with a fake clock, DOM and RPC; no network, account or database is accessed. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const GAME = fs.readFileSync(path.join(root, 'js/game.js'), 'utf8');
const CULTIVATION = fs.readFileSync(path.join(root, 'js/tuluyen.js'), 'utf8');

function deferred() { let resolve, reject; const promise = new Promise((yes, no) => { resolve = yes; reject = no; }); return { promise, resolve, reject }; }
async function flush() { for (let i = 0; i < 12; i++) await Promise.resolve(); }
function fixture(options = {}) {
  let now = 1_700_000_000_000, nextTimer = 0, user = options.user === undefined ? { id: 'reader-a' } : options.user;
  const timers = new Map(), windowEvents = new Map(), docEvents = new Map(), nodes = new Map(), calls = [], stores = new Map();
  const add = (events, type, fn) => { if (!events.has(type)) events.set(type, new Set()); events.get(type).add(fn); };
  const remove = (events, type, fn) => events.get(type)?.delete(fn);
  const emit = (events, type, event = {}) => { for (const fn of [...(events.get(type) || [])]) fn({ type, ...event }); };
  function node(tag = 'div') {
    const classes = new Set();
    return { tagName: tag.toUpperCase(), dataset: {}, style: {}, children: [], innerHTML: '', textContent: '', isConnected: true,
      classList: { add: (...values) => values.forEach(x => classes.add(x)), remove: (...values) => values.forEach(x => classes.delete(x)), toggle: (x, force) => { const on = force ?? !classes.has(x); on ? classes.add(x) : classes.delete(x); return on; }, contains: x => classes.has(x) },
      appendChild(el) { this.children.push(el); if (el.id) nodes.set(el.id, el); return el; },
      insertAdjacentHTML() {}, setAttribute(name, value) { this[name] = value; },
      remove() { this.isConnected = false; if (this.id) nodes.delete(this.id); },
      querySelector() { return null; }, querySelectorAll() { return []; },
      getBoundingClientRect() { return { top: 0, height: 2000, bottom: 2000 }; }
    };
  }
  const app = node(); app.id = 'app'; nodes.set('app', app);
  const document = { visibilityState: 'visible', title: '', body: node('body'), head: node('head'), documentElement: node('html'),
    getElementById: id => nodes.get(id) || null,
    querySelector: sel => sel.startsWith('#') ? nodes.get(sel.slice(1)) || null : null,
    querySelectorAll: () => [], createElement: node,
    addEventListener: (type, fn) => add(docEvents, type, fn), removeEventListener: (type, fn) => remove(docEvents, type, fn)
  };
  const storage = { getItem(k) { if (options.blockStorage) throw Error('storage blocked'); return stores.get(k) ?? null; }, setItem(k,v) { if (options.blockStorage) throw Error('storage blocked'); stores.set(k, String(v)); }, removeItem(k) { stores.delete(k); } };
  const state = { cfg: { fx_default: 'full' }, exp: 0, need: 100, level: 1, stones: 0, events: [], read_seconds: 0 };
  const client = { rpc: async (name, body) => {
    calls.push({ name, body: structuredClone(body || {}), user: user?.id || null });
    if (options.rpc) return options.rpc(name, body, state);
    if (name === 'reader_tick') return { data: { ...state, exp: 7, read_seconds: body.active, events: [] }, error: null };
    return { data: { ...state }, error: null };
  } };
  const context = { document, console, URL, Uint32Array, JSON, Math,
    Date: class extends Date { constructor(...args) { super(...(args.length ? args : [now])); } static now() { return now; } },
    location: { hash: '#novel/sample/0' }, innerHeight: 800, navigator: { onLine: true },
    localStorage: storage, sessionStorage: storage, crypto: { getRandomValues: a => { a.fill(42); return a; } },
    DATA: { site: { game: options.enabled !== false } },
    ST: { acct: () => options.accounts !== false, me: () => user, prof: () => ({}), client: async () => { if (options.offline) throw Error('Mất kết nối'); return client; } },
    MutationObserver: class { observe() {} disconnect() {} },
    addEventListener: (type, fn) => add(windowEvents, type, fn), removeEventListener: (type, fn) => remove(windowEvents, type, fn),
    setInterval: (fn, ms) => { const id = ++nextTimer; timers.set(id, { fn, ms, due: now + ms, interval: true }); return id; },
    setTimeout: (fn, ms = 0) => { const id = ++nextTimer; timers.set(id, { fn, ms, due: now + ms }); return id; },
    clearInterval: id => timers.delete(id), clearTimeout: id => timers.delete(id),
    requestAnimationFrame: () => 0, matchMedia: () => ({ matches: false }), toast() {}
  };
  context.window = context;
  vm.createContext(context); vm.runInContext(GAME, context, { filename: 'js/game.js' }); vm.runInContext(CULTIVATION, context, { filename: 'js/tuluyen.js' });
  function reader(kind = 'novel', progress = 0.4) {
    nodes.delete('rd'); nodes.delete('mr'); nodes.delete('mrn');
    const el = node();
    context.location.hash = `#${kind}/sample/0`;
    if (kind === 'manga') { el.id = 'mr'; nodes.set('mr', el); const page = node(); page.textContent = String(Math.round(progress * 10)) + ' / 10'; nodes.set('mrn', page); el.querySelector = sel => sel === '#mrn' ? page : null; }
    else { el.id = 'rd'; el.getBoundingClientRect = () => ({ top: 800 - progress * 2000, height: 2000, bottom: 2800 - progress * 2000 }); nodes.set('rd', el); }
    return { key: `${kind}/sample/0`, series: `${kind}/sample`, genres: ['Fantasy'] };
  }
  async function advance(ms) {
    const end = now + ms;
    while (true) {
      const item = [...timers.entries()].filter(([, t]) => t.due <= end).sort((a,b) => a[1].due - b[1].due)[0];
      if (!item) break;
      const [id, timer] = item; now = timer.due;
      if (timer.interval) timer.due += timer.ms; else timers.delete(id);
      timer.fn(); await flush();
    }
    now = end; await flush();
  }
  return { context, app, calls, nodes, timers, stores, reader, advance, flush,
    ticks: () => calls.filter(c => c.name === 'reader_tick'),
    user: v => { user = v; }, jump: ms => { now += ms; },
    activity: (type='pointerdown', trusted=true) => emit(windowEvents, type, { isTrusted: trusted }),
    visibility: state => { document.visibilityState = state; emit(docEvents, 'visibilitychange'); },
    event: type => emit(windowEvents, type),
    intervals: () => [...timers.values()].filter(t => t.interval).length,
  };
}

test('visible novel reading reports 30 seconds and uses server EXP response', async () => {
  const f = fixture(); await f.context.KGP.boot(); f.context.KGP.read(f.reader());
  await f.advance(30_000);
  assert.equal(f.ticks().length, 1); assert.equal(f.ticks()[0].body.active, 30); assert.equal(f.ticks()[0].body.prog, 0.4);
  assert.equal(f.context.KGP.state().exp, 7); // EXP comes from the mocked server, never a local calculation.
});

test('hidden tab flushes only already visible time and accrues no background time', async () => {
  const f = fixture(); await f.context.KGP.boot(); f.context.KGP.read(f.reader());
  await f.advance(12_000); f.visibility('hidden'); await flush();
  assert.equal(f.ticks().length, 1); assert.equal(f.ticks()[0].body.active, 12);
  await f.advance(120_000); assert.equal(f.ticks().length, 1);
  f.visibility('visible'); f.activity(); await f.advance(30_000);
  assert.equal(f.ticks().length, 2); assert.equal(f.ticks()[1].body.active, 30);
});

test('stopping the reader clears its timer and sends final visible reading once', async () => {
  const f = fixture(); await f.context.KGP.boot(); f.context.KGP.read(f.reader()); await f.advance(15_000);
  f.context.KGP.stop(); f.context.KGP.stop(); await flush();
  assert.equal(f.intervals(), 0); assert.equal(f.ticks().length, 1); assert.equal(f.ticks()[0].body.active, 15);
  await f.advance(60_000); assert.equal(f.ticks().length, 1);
});

test('AFK time and synthetic interactions do not accrue reading', async () => {
  const f = fixture(); await f.context.KGP.boot(); f.context.KGP.read(f.reader());
  f.jump(2 * 60 * 60 * 1000 + 1); f.activity('pointerdown', false);
  // Simulate one throttled browser timer after waking, not hours of queued callbacks.
  for (const t of f.timers.values()) if (t.interval) t.due = f.context.Date.now() + 1000;
  await f.advance(30_000); assert.equal(f.ticks().length, 0);
  f.activity(); await f.advance(30_000); assert.equal(f.ticks().length, 1); assert.equal(f.ticks()[0].body.active, 30);
});

test('logged out, disabled and unconfigured accounts never create a reading timer', async () => {
  for (const opts of [{ user: null }, { enabled: false }, { accounts: false }]) {
    const f = fixture(opts); await f.context.KGP.boot(); f.context.KGP.read(f.reader()); await f.advance(60_000);
    assert.equal(f.intervals(), 0); assert.equal(f.ticks().length, 0);
  }
});

test('unauthenticated tu luyện page offers login without reader writes', async () => {
  const f = fixture({ user: null }); f.context.location.hash = '#tu-luyen';
  await f.context.KGP.route('tu-luyen');
  assert.match(f.app.innerHTML, /#viet\/dang-nhap/); assert.equal(f.ticks().length, 0);
});

test('offline tu luyện route shows a readable error and never sends reader ticks', async () => {
  const f = fixture({ offline: true }); f.context.location.hash = '#tu-luyen';
  await f.context.KGP.route('tu-luyen');
  assert.match(f.app.innerHTML, /Mất kết nối/); assert.equal(f.ticks().length, 0);
});

test('blocked session storage does not crash a reading session', async () => {
  const f = fixture({ blockStorage: true }); await f.context.KGP.boot(); f.context.KGP.read(f.reader()); await f.advance(30_000);
  assert.equal(f.ticks().length, 1); assert.equal(typeof f.ticks()[0].body.sid, 'string'); assert.ok(f.ticks()[0].body.sid.length > 0);
});

test('manga page progress reaches completion, including a two-page spread', async () => {
  const f = fixture(); await f.context.KGP.boot(); f.context.KGP.read(f.reader('manga', 0.8)); await f.advance(30_000);
  assert.equal(f.ticks()[0].body.prog, 0.8); assert.equal(f.ticks()[0].body.done, false);
  f.nodes.get('mrn').textContent = '9–10 / 10'; f.activity(); await f.advance(30_000);
  assert.equal(f.ticks()[1].body.prog, 1); assert.equal(f.ticks()[1].body.done, true);
});

test('changing away from the tracked reading route stops further accrual', async () => {
  const f = fixture(); await f.context.KGP.boot(); f.context.KGP.read(f.reader()); await f.advance(15_000);
  f.context.location.hash = '#tim-kiem'; f.nodes.delete('rd'); await f.advance(60_000);
  assert.equal(f.intervals(), 0); assert.ok(f.ticks().every(t => t.body.active <= 15));
});

test('logout invalidates a pending player initialization response', async () => {
  const gate = deferred();
  const f = fixture({ rpc: async name => name === 'player_init' ? gate.promise : { data: {}, error: null } });
  const starting = f.context.KGP.boot(); await flush(); f.user(null); await f.context.KGP.boot();
  gate.resolve({ data: { cfg: {}, exp: 77, need: 100, level: 2, stones: 321, events: [] }, error: null }); await starting;
  assert.equal(f.context.KGP.state(), null);
});

test('logout invalidates a pending tick and clears its reading timer', async () => {
  const gate = deferred(); const f = fixture({ rpc: async (name, body, state) => name === 'reader_tick' ? gate.promise : { data: state, error: null } });
  await f.context.KGP.boot(); f.context.KGP.read(f.reader()); await f.advance(30_000);
  f.user(null); await f.context.KGP.boot(); gate.resolve({ data: { exp: 77, events: [] }, error: null }); await flush();
  assert.equal(f.context.KGP.state(), null); assert.equal(f.intervals(), 0);
});

test('effect preference remains usable when persistent storage is blocked', () => {
  const f = fixture({ blockStorage: true });
  assert.equal(f.context.KG.fxMode('off'), 'off'); assert.equal(f.context.document.documentElement.dataset.ktfx, 'off');
  f.context.KG.setDefault('full'); assert.equal(f.context.KG.fxMode(), 'off');
});

test('a stale read callback does not cancel the current chapter tracker', async () => {
  const f = fixture(); await f.context.KGP.boot(); f.context.KGP.read(f.reader()); await f.advance(15_000);
  f.context.KGP.read({ key: 'novel/old-chapter/9', series: 'novel/old-chapter', genres: [] });
  await f.advance(15_000);
  assert.equal(f.ticks().length, 1); assert.equal(f.ticks()[0].body.k, 'novel/sample/0'); assert.equal(f.ticks()[0].body.active, 30);
});

test('replacement reading DOM with an unchanged hash stops the obsolete tracker', async () => {
  const f = fixture(); await f.context.KGP.boot(); f.context.KGP.read(f.reader()); await f.advance(15_000);
  f.reader(); // A search or rerender replaced the original DOM without navigating.
  await f.advance(60_000); assert.equal(f.intervals(), 0); assert.equal(f.ticks().length, 0);
});

test('initial auth bootstrap preserves a reader already opened by the same user', async () => {
  const f = fixture(); f.context.KGP.read(f.reader()); await f.context.KGP.boot(); await f.advance(30_000);
  assert.equal(f.ticks().length, 1); assert.equal(f.ticks()[0].body.active, 30);
});

test('account switch before RPC dispatch cannot attribute previous reading to the new user', async () => {
  const f = fixture(); await f.context.KGP.boot(); f.context.KGP.read(f.reader()); await f.advance(15_000);
  f.context.KGP.stop(); // send() is now paused at rpc()'s client-await boundary.
  f.user({ id: 'reader-b' }); await f.context.KGP.boot(); await flush();
  assert.equal(f.ticks().length, 0); assert.equal(f.intervals(), 0);
});

test('a rejected reading request leaves EXP unchanged and does not retry accumulated time', async () => {
  const f = fixture({ rpc: async (name, body, state) => name === 'reader_tick' ? { data: null, error: { message: 'Access denied' } } : { data: state, error: null } });
  await f.context.KGP.boot(); f.context.KGP.read(f.reader()); await f.advance(60_000);
  assert.equal(f.context.KGP.state().exp, 0); assert.equal(f.ticks().length, 2);
  assert.deepEqual(f.ticks().map(t => t.body.active), [30, 30]);
});

test('brief readers below the final-send threshold do not generate a reward request', async () => {
  const f = fixture(); await f.context.KGP.boot(); f.context.KGP.read(f.reader()); await f.advance(9_000);
  f.context.KGP.stop(); await flush(); assert.equal(f.ticks().length, 0); assert.equal(f.intervals(), 0);
});
