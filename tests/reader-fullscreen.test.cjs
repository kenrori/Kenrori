const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');
const source = fs.readFileSync(path.join(__dirname, '../js/reader-fullscreen.js'), 'utf8');
const flush = async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); };

function emitter() {
  const handlers = new Map();
  return {
    addEventListener(name, callback) { if (!handlers.has(name)) handlers.set(name, new Set()); handlers.get(name).add(callback); },
    removeEventListener(name, callback) { handlers.get(name)?.delete(callback); },
    emit(name, values = {}) { for (const callback of [...(handlers.get(name) || [])]) callback({ type: name, ...values }); },
    listenerCount() { return [...handlers.values()].reduce((sum, set) => sum + set.size, 0); }
  };
}
function harness() {
  const classes = new Set(), requests = [], messages = [], scrolls = [];
  const body = { dataset: {}, classList: {
    contains: value => classes.has(value),
    toggle(value, enabled) { enabled ? classes.add(value) : classes.delete(value); }
  } };
  const target = {}, doc = { ...emitter(), documentElement: target, body, fullscreenElement: null, fullscreenEnabled: true };
  let exits = 0;
  doc.exitFullscreen = () => { exits++; doc.fullscreenElement = null; doc.emit('fullscreenchange'); return Promise.resolve(); };
  target.requestFullscreen = () => new Promise((resolve, reject) => requests.push({ resolve, reject }));
  const window = { scrollY: 500, scrollTo(value) { scrolls.push(value); this.scrollY = value.top; }, ReaderProgress: { refresh() {} } };
  const location = { hash: '#novel/a/0' };
  vm.runInContext(source, vm.createContext({ window, document: doc, location, Promise }));
  const root = () => ({ isConnected: true, getBoundingClientRect: () => ({ top: 300 - window.scrollY - (classes.has('reader-focus') ? 56 : 0) }) });
  const button = () => ({ ...emitter(), attributes: {}, setAttribute(key, value) { this.attributes[key] = value; }, querySelector() { return null; } });
  function mount() {
    const reader = root(), buttons = [button(), button()];
    const cleanup = window.ReaderFullscreen.attach({ root: reader, buttons, notify: value => messages.push(value) });
    return { reader, buttons, cleanup, click: () => buttons[0].emit('click') };
  }
  function complete(index = 0) { doc.fullscreenElement = target; doc.emit('fullscreenchange'); requests[index].resolve(); }
  return { api: window.ReaderFullscreen, window, doc, body, target, location, requests, messages, scrolls, mount, complete, exits: () => exits };
}

test('native fullscreen starts synchronously from the click and syncs all exit buttons', async () => {
  const h = harness(), s = h.mount(); s.click();
  assert.equal(h.requests.length, 1, 'request must retain the original user activation');
  h.complete(); await flush();
  assert.equal(h.body.dataset.readerFullscreen, 'native');
  for (const button of s.buttons) {
    assert.equal(button.attributes['aria-pressed'], 'true');
    assert.equal(button.attributes['aria-label'], 'Thoát toàn màn hình');
  }
  s.buttons[1].emit('click'); await flush();
  assert.equal(h.exits(), 1);
  assert.equal(h.doc.fullscreenElement, null);
  assert.equal(h.body.classList.contains('reader-focus'), false);
  assert.equal(s.buttons[0].attributes['aria-pressed'], 'false');
});

test('unsupported fullscreen falls back to focus and Escape restores the reader', () => {
  const h = harness(); delete h.target.requestFullscreen;
  const s = h.mount(); s.click();
  assert.equal(h.body.dataset.readerFullscreen, 'focus');
  assert.equal(h.requests.length, 0);
  assert.match(h.messages[0], /tập trung/);
  h.doc.emit('keydown', { key: 'Escape' });
  assert.equal(h.body.dataset.readerFullscreen, undefined);
  assert.equal(s.buttons[0].attributes['aria-pressed'], 'false');
});

test('a fullscreen-disabled document never requests a restricted native mode', () => {
  const h = harness(); h.doc.fullscreenEnabled = false;
  h.mount().click();
  assert.equal(h.requests.length, 0);
  assert.equal(h.body.dataset.readerFullscreen, 'focus');
});

test('native request rejection or synchronous failure keeps usable focus controls', async () => {
  for (const synchronous of [false, true]) {
    const h = harness();
    if (synchronous) h.target.requestFullscreen = () => { throw new Error('denied'); };
    const s = h.mount(); s.click();
    if (!synchronous) h.requests[0].reject(new Error('denied'));
    await flush();
    assert.equal(h.body.dataset.readerFullscreen, 'focus');
    assert.equal(s.buttons[0].attributes['aria-label'], 'Thoát chế độ tập trung');
    assert.match(h.messages[0], /không mở được/);
    s.click();
    assert.equal(h.body.classList.contains('reader-focus'), false);
  }
});

test('browser-driven fullscreen exit clears reader UI without another exit request', async () => {
  const h = harness(), s = h.mount(); s.click(); h.complete(); await flush();
  h.doc.fullscreenElement = null; h.doc.emit('fullscreenchange');
  assert.equal(h.exits(), 0);
  assert.equal(h.body.dataset.readerFullscreen, undefined);
  assert.equal(s.buttons[1].attributes['aria-pressed'], 'false');
});

test('late fullscreen completion after route change exits without reviving old reader', async () => {
  const h = harness(), a = h.mount(); a.click();
  h.location.hash = '#home'; h.api.stop(); a.reader.isConnected = false;
  h.complete(); await flush();
  assert.equal(h.exits(), 1);
  assert.equal(h.doc.fullscreenElement, null);
  assert.equal(h.body.classList.contains('reader-focus'), false);
  assert.equal(h.doc.listenerCount(), 0, 'pending-request watchers are removed after settlement');
  assert.equal(a.buttons[0].listenerCount(), 0);
});

test('pending chapter A request cannot exit or overwrite chapter B focus session', async () => {
  const h = harness(), a = h.mount(); a.click();
  h.location.hash = '#novel/a/1'; const b = h.mount(); b.click();
  assert.equal(h.requests.length, 1, 'overlapping document fullscreen requests are serialized');
  h.complete(); await flush();
  assert.equal(h.exits(), 1);
  assert.equal(h.body.dataset.readerFullscreen, 'focus');
  assert.equal(b.buttons[0].attributes['aria-pressed'], 'true');
  a.cleanup();
  assert.equal(h.body.dataset.readerFullscreen, 'focus', 'old cleanup cannot dispose the new session');
  b.click(); b.click();
  assert.equal(h.requests.length, 2, 'a later genuine user gesture can try native mode again');
});

test('cancelling while native entry is pending exits its eventual fullscreen', async () => {
  const h = harness(), s = h.mount(); s.click(); s.click();
  h.complete(); await flush();
  assert.equal(h.exits(), 1);
  assert.equal(h.body.classList.contains('reader-focus'), false);
});

test('reader never exits fullscreen owned by another element', () => {
  const h = harness(); const video = {}; h.doc.fullscreenElement = video;
  const s = h.mount(); s.click(); h.api.stop();
  assert.equal(h.doc.fullscreenElement, video);
  assert.equal(h.requests.length, 0);
  assert.equal(h.exits(), 0);
});

test('failed native exit keeps the UI accurate and provides an exit hint', async () => {
  const h = harness(), s = h.mount(); s.click(); h.complete(); await flush();
  h.doc.exitFullscreen = () => Promise.reject(new Error('cannot exit'));
  s.click(); await flush();
  assert.equal(h.body.dataset.readerFullscreen, 'native');
  assert.equal(s.buttons[0].attributes['aria-pressed'], 'true');
  assert.match(h.messages.at(-1), /Esc/);
});

test('a child video can temporarily cover native reader fullscreen without losing ownership', async () => {
  const h = harness(), s = h.mount(); s.click(); h.complete(); await flush();
  h.doc.fullscreenElement = { tagName: 'VIDEO' }; h.doc.emit('fullscreenchange');
  assert.equal(h.exits(), 0, 'the reader does not exit the child video');
  h.doc.fullscreenElement = h.target; h.doc.emit('fullscreenchange');
  assert.equal(s.buttons[0].attributes['aria-pressed'], 'true');
  assert.equal(h.body.dataset.readerFullscreen, 'native');
  s.click(); await flush();
  assert.equal(h.exits(), 1);
  assert.equal(h.doc.fullscreenElement, null);
});

test('leaving while a child video is fullscreen exits only the restored reader later', async () => {
  const h = harness(), s = h.mount(); s.click(); h.complete(); await flush();
  const video = { tagName: 'VIDEO' }; h.doc.fullscreenElement = video; h.doc.emit('fullscreenchange');
  h.location.hash = '#home'; h.api.stop();
  assert.equal(h.exits(), 0);
  assert.equal(h.doc.fullscreenElement, video);
  h.doc.fullscreenElement = h.target; h.doc.emit('fullscreenchange'); await flush();
  assert.equal(h.exits(), 1);
  assert.equal(h.doc.fullscreenElement, null);
  assert.equal(h.body.dataset.readerFullscreen, undefined);
  assert.equal(h.doc.listenerCount(), 0);
});

test('repeated reader mounts and disposed clicks leave no listeners or requests', () => {
  const h = harness(); const sessions = Array.from({ length: 10 }, () => h.mount());
  for (const s of sessions.slice(0, -1)) { s.click(); s.cleanup(); assert.equal(s.buttons[0].listenerCount(), 0); }
  h.api.stop(); h.api.stop();
  assert.equal(h.doc.listenerCount(), 0);
  assert.equal(h.requests.length, 0);
});

test('fullscreen layout change preserves the visible paragraph offset', () => {
  const h = harness(); h.doc.fullscreenEnabled = false;
  const s = h.mount(); const before = s.reader.getBoundingClientRect().top;
  s.click(); assert.equal(s.reader.getBoundingClientRect().top, before);
  s.click(); assert.equal(s.reader.getBoundingClientRect().top, before);
  assert.equal(h.window.scrollY, 500);
});
