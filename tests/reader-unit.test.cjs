/* Behavioral checks for reader state and navigation races, without network or account access. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const source = fs.readFileSync(path.join(__dirname, '../js/app.js'), 'utf8');
const statement = name => source.split('\n').find(line => line.startsWith('const ' + name + ' = '));
const classList = () => ({ add() {}, remove() {}, toggle() {}, contains() { return false; } });

test('followed series accept only an array of string identifiers', () => {
  for (const raw of ['null', '{}', '1', '"novel:a"', '[null,{},1,"novel:a","novel:a"]']) {
    const context = vm.createContext({ ls: { get: () => raw } });
    vm.runInContext(statement('favs') + ';globalThis.result = favs();', context);
    assert.ok(Array.isArray(context.result), raw);
    assert.deepEqual(Array.from(context.result), raw.startsWith('[') ? ['novel:a'] : [], raw);
  }
});

test('read history rejects wrong shapes and invalid chapter indices', () => {
  for (const raw of ['null', '{}', 'true', '[0,1,1,-1,5,1.5,"2",null]']) {
    const context = vm.createContext({ ls: { get: () => raw } });
    vm.runInContext(statement('rdSet') + ';globalThis.result = rdSet("novel", {slug:"test", chapters:[{},{},{}]});', context);
    assert.ok(Array.isArray(context.result), raw);
    assert.deepEqual(Array.from(context.result), raw.startsWith('[') ? [0, 1] : [], raw);
  }
});

test('invalid percent encoding in a route cannot throw', () => {
  const helper = source.match(/function routeHash\(\) \{[^\n]+\}/)?.[0];
  const context = vm.createContext({ location: { hash: '#%E0%A4%A' } });
  vm.runInContext((helper || 'function routeHash(){return decodeURIComponent(location.hash.slice(1));}') + ';globalThis.result = routeHash();', context);
  assert.equal(typeof context.result, 'string');
});

test('mobile Aa stays open after the click bubbles and closes on outside click', () => {
  const panel = { hidden: true }, desktop = { setAttribute() {} }, mobile = { setAttribute() {}, matches: s => s.includes('[data-settings]') };
  const listeners = [];
  const context = vm.createContext({
    $: s => s === '#rsp' ? panel : s === '#rsb' ? desktop : null,
    document: { querySelectorAll: () => [desktop, mobile] },
    rsPanel() {}, addEventListener: (name, fn) => listeners.push(fn),
  });
  const toggle = source.slice(source.indexOf('function rsToggle('), source.indexOf('\nfunction rsPanel('));
  const outside = source.split('\n').find(line => line.startsWith('addEventListener("click", e => { const p = $("#rsp")'));
  vm.runInContext(toggle + '\n' + outside + '\nrsToggle();', context);
  listeners[0]({ composedPath: () => [mobile] });
  assert.equal(panel.hidden, false, 'opening click must not dismiss its own panel');
  listeners[0]({ composedPath: () => [{}] });
  assert.equal(panel.hidden, true, 'clicking outside must still dismiss the panel');
});

test('leaving a chapter cancels its delayed bookmark restoration', () => {
  const store = new Map([['bm:novel/a', JSON.stringify({ c: '0', p: 3, n: 10 })]]);
  const pending = new Map(); let seq = 0; const scrolls = [];
  const element = () => ({ classList: classList(), setAttribute() {}, remove() {}, querySelector: () => ({}), appendChild() {} });
  const makeReader = () => ({ isConnected: true, children: Array.from({ length: 10 }, (_, i) => ({ ...element(), getBoundingClientRect: () => ({ top: 100 + i * 100, bottom: 200 + i * 100 }) })), getBoundingClientRect: () => ({ top: 100, bottom: 2000 }), addEventListener() {}, removeEventListener() {} });
  const a = makeReader(), b = makeReader();
  const context = vm.createContext({
    ls: { get: k => store.get(k), set: (k, v) => store.set(k, v) },
    $: s => s === '#top' ? { offsetHeight: 56 } : null,
    document: { body: element(), createElement: element, addEventListener() {}, removeEventListener() {} },
    innerHeight: 844, innerWidth: 390, scrollY: 0,
    setTimeout: (fn, delay) => { const id = ++seq; pending.set(id, { fn, delay }); return id; }, clearTimeout: id => pending.delete(id),
    requestAnimationFrame: fn => { fn(); return ++seq; },
    addEventListener() {}, removeEventListener() {},
    sessionStorage: { getItem() { return null; }, removeItem() {} },
    scrollTo: (...args) => scrolls.push(args), getComputedStyle: () => ({ position: 'static' }), toast() {},
    a, b,
  });
  const code = source.slice(source.indexOf('const BM = (() => {'), source.indexOf('\nwindow.BM = BM;'));
  vm.runInContext(code + ';BM.init("novel/a",0,a);BM.off();a.isConnected=false;BM.init("novel/b",0,b);', context);
  for (const [id, task] of [...pending]) if (task.delay <= 80) { pending.delete(id); task.fn(); }
  assert.deepEqual(scrolls, [], 'chapter A must not scroll chapter B when its old restore timer fires');
});
