/* The actual browser module runs in a deterministic DOM/geometry fixture.
   These are logic/lifecycle tests; real browser layout is covered separately. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const SCRIPT = fs.readFileSync(path.join(__dirname, '../js/reader-progress.js'), 'utf8');
const words = n => Array(n).fill('chữ').join(' ');

function eventTarget(target = {}) {
  const events = new Map();
  target.addEventListener = (type, fn) => { if (!events.has(type)) events.set(type, new Set()); events.get(type).add(fn); };
  target.removeEventListener = (type, fn) => events.get(type)?.delete(fn);
  target.emit = (type, detail = {}) => { for (const fn of [...(events.get(type) || [])]) fn({ type, target, ...detail }); };
  target.listenerCount = () => [...events.values()].reduce((n, listeners) => n + listeners.size, 0);
  return target;
}

function fixture(options = {}) {
  let nextFrame = 0, fontResolve;
  const frames = new Map(), frameHistory = [], observers = [];
  const stats = { scans: 0, ranges: 0, textReads: 0, rangeReads: 0, detached: 0 };
  const window = eventTarget({ scrollY: 0, innerHeight: options.height || 800, location: { hash: '#novel/test/0' } });
  window.visualViewport = eventTarget({ offsetTop: 0, height: window.innerHeight });
  class Text {
    constructor(value) { this.nodeType = 3; this.value = value; this.parentElement = null; }
    get nodeValue() { stats.textReads++; return this.value; }
    get textContent() { return this.value; }
    get isConnected() { return !!this.parentElement?.isConnected; }
  }
  class Element {
    constructor(tag = 'div', props = {}) {
      eventTarget(this);
      this.nodeType = 1; this.tagName = tag.toUpperCase(); this.children = []; this.parentElement = null;
      this.id = ''; this.className = ''; this.attributes = {}; this.hidden = false; this.writes = 0;
      this.style = { display: 'block', visibility: 'visible', position: 'static' };
      this.box = { top: 0, height: 100, width: 600 }; this.fixed = false;
      Object.assign(this, props);
    }
    get isConnected() { return this === body || !!this.parentElement?.isConnected; }
    get textContent() { return this.children.map(child => child.textContent).join(''); }
    set textContent(value) { this.writes++; this.children.forEach(child => { child.parentElement = null; }); this.children = []; if (String(value)) this.append(new Text(String(value))); }
    append(...children) {
      for (let child of children) {
        if (typeof child === 'string') child = new Text(child);
        if (child.parentElement) child.parentElement.children = child.parentElement.children.filter(old => old !== child);
        child.parentElement = this; this.children.push(child);
      }
      return children[0];
    }
    remove() { if (this.parentElement) this.parentElement.children = this.parentElement.children.filter(child => child !== this); this.parentElement = null; }
    contains(node) { for (let cur = node; cur; cur = cur.parentElement) if (cur === this) return true; return false; }
    matches(selector) {
      return selector.split(',').some(raw => {
        const part = raw.trim();
        if (part[0] === '.') return this.className.split(/\s+/).includes(part.slice(1));
        if (part[0] === '#') return this.id === part.slice(1);
        if (part[0] === '[') {
          const match = part.match(/^\[([^=\]]+)(?:="([^"]*)")?\]$/);
          if (!match) throw Error('Unsupported fixture selector ' + part);
          if (match[1] === 'hidden') return this.hidden;
          return match[2] === undefined ? Object.hasOwn(this.attributes, match[1]) : this.attributes[match[1]] === match[2];
        }
        return this.tagName.toLowerCase() === part;
      });
    }
    closest(selector) { for (let cur = this; cur; cur = cur.parentElement) if (cur.matches(selector)) return cur; return null; }
    getClientRects() {
      if (!this.isConnected) return [];
      for (let cur = this; cur; cur = cur.parentElement) if (cur.hidden || cur.style.display === 'none') return [];
      return [this.getBoundingClientRect()];
    }
    getBoundingClientRect() {
      const top = this.box.top - (this.fixed ? 0 : window.scrollY);
      return { top, bottom: top + this.box.height, height: this.box.height, width: this.box.width, left: 0, right: this.box.width };
    }
  }
  const body = new Element('body'); body.scrollHeight = options.documentHeight || 10000;
  const document = eventTarget({ body, documentElement: { scrollHeight: body.scrollHeight }, hidden: false });
  function descendants(root) { return root.children.flatMap(child => [child, ...(child.nodeType === 1 ? descendants(child) : [])]); }
  document.querySelectorAll = selector => descendants(body).filter(node => node.nodeType === 1 && node.matches(selector));
  document.createTreeWalker = root => {
    stats.scans++;
    const nodes = descendants(root); let index = 0;
    return { nextNode: () => nodes[index++] || null };
  };
  document.createRange = () => {
    stats.ranges++;
    let first, last, detached = false;
    return {
      setStart: node => { first = node; }, setEnd: node => { last = node; },
      getBoundingClientRect() {
        stats.rangeReads++;
        const a = first.parentElement.getBoundingClientRect(), b = last.parentElement.getBoundingClientRect();
        const top = Math.min(a.top, b.top), bottom = Math.max(a.bottom, b.bottom);
        return { top, bottom, height: bottom - top };
      },
      detach() { if (!detached) { detached = true; stats.detached++; } }
    };
  };
  document.fonts = eventTarget({ ready: new Promise(resolve => { fontResolve = resolve; }) });
  window.getComputedStyle = el => el.style;
  window.requestAnimationFrame = fn => { const id = ++nextFrame; frames.set(id, fn); frameHistory.push(fn); return id; };
  window.cancelAnimationFrame = id => frames.delete(id);
  for (const name of ['ResizeObserver', 'MutationObserver']) {
    window[name] = class {
      constructor(callback) { this.kind = name; this.callback = callback; this.targets = []; this.disconnected = false; observers.push(this); }
      observe(target) { this.targets.push(target); }
      disconnect() { this.disconnected = true; }
    };
  }
  window.setTimeout = window.requestAnimationFrame; window.clearTimeout = window.cancelAnimationFrame;
  window.window = window; window.document = document;
  vm.runInNewContext(SCRIPT, window, { filename: 'js/reader-progress.js' });
  const root = new Element('div', { id: 'rd', className: 'novel' });
  const output = new Element('span', { className: 'reader-remaining' });
  body.append(root, output);
  const el = (tag, text = '', top = 100, height = 100, props = {}) => {
    const node = new Element(tag, props); node.box = { top, height, width: 600 }; if (text) node.append(text); return node;
  };
  const paragraph = (n, top = 100, height = 100, parent = root) => { const p = el('p', words(n), top, height); parent.append(p); return p; };
  const run = () => { const pending = [...frames.values()]; frames.clear(); pending.forEach(fn => fn()); };
  const attach = (opts = {}) => { const cleanup = window.ReaderProgress.attach({ root, outputs: [output], ...opts }); run(); return cleanup; };
  const scroll = y => { window.scrollY = y; window.emit('scroll'); run(); };
  const resize = () => { window.emit('resize'); run(); };
  const trigger = (kind, entries = []) => { for (const observer of observers.filter(o => o.kind === kind && !o.disconnected)) observer.callback(entries); run(); };
  return { window, document, root, output, el, paragraph, attach, scroll, resize, trigger, run, frames, frameHistory, observers, stats,
    api: window.ReaderProgress, snapshot: () => window.ReaderProgress.snapshot(),
    documentHeight: height => { document.documentElement.scrollHeight = body.scrollHeight = height; }, fontReady: fontResolve,
    resizeObserver: () => observers.find(o => o.kind === 'ResizeObserver'),
    mutation: target => trigger('MutationObserver', [{ target, type: 'characterData' }])
  };
}

test('initial estimate uses actual prose at 220 whitespace words per minute', () => {
  const f = fixture(); f.paragraph(440, 200, 400); f.attach();
  assert.equal(f.snapshot().totalWords, 440); assert.equal(f.snapshot().remainingWords, 440);
  assert.equal(f.output.textContent, 'Còn khoảng 2 phút đọc'); assert.equal(f.output.hidden, false);
});

test('captions, footnote controls, hidden text and comments do not count', () => {
  const f = fixture(), p = f.paragraph(220, 200, 400);
  p.append(f.el('button', words(999), 200, 20, { className: 'fn' }));
  const figure = f.el('figure'); figure.append(f.el('figcaption', words(500))); f.root.append(figure);
  f.root.append(f.el('p', words(700), 500, 100, { hidden: true }));
  f.root.append(f.el('span', words(800), 500, 100, { attributes: { 'aria-hidden': 'true' } }));
  f.document.body.append(f.el('section', words(1200), 2000, 100));
  f.attach(); assert.equal(f.snapshot().totalWords, 220); assert.equal(f.output.textContent, 'Còn dưới 1 phút đọc');
});

test('nested rich text is counted once, including list and table text', () => {
  const f = fixture();
  const quote = f.el('blockquote', words(3) + ' ', 150, 300);
  const p = f.el('p', 'hai ', 200, 100), bold = f.el('strong', 'chữ', 200, 100);
  p.append(bold); quote.append(p); f.root.append(quote);
  const ul = f.el('ul'); ul.append(f.el('li', words(5), 500, 50), f.el('li', words(7), 560, 50)); f.root.append(ul);
  const table = f.el('table'), tr = f.el('tr'); tr.append(f.el('td', words(11), 650, 70), f.el('td', words(13), 650, 70)); table.append(tr); f.root.append(table);
  f.attach(); assert.equal(f.snapshot().totalWords, 41);
});

test('line breaks separate words while inline emphasis preserves a single word', () => {
  const f = fixture(), p = f.el('p', 'đọc', 100, 200);
  p.append(f.el('br'), 'tiếp ', f.el('em', 'một'), 'chữ'); f.root.append(p);
  f.attach(); assert.equal(f.snapshot().totalWords, 3);
});

test('uneven paragraph weights determine remaining words and reverse on upward scroll', () => {
  const f = fixture(); f.paragraph(220, 100, 100); f.paragraph(22, 300, 100); f.paragraph(660, 500, 300); f.attach();
  f.scroll(286); assert.equal(f.snapshot().remainingWords, 682);
  f.scroll(636); assert.equal(f.snapshot().remainingWords, 330); assert.equal(f.snapshot().minutes, 2);
  f.scroll(0); assert.equal(f.snapshot().remainingWords, 902); assert.equal(f.snapshot().complete, false);
});

test('scrolling an illustration gap does not consume unread paragraph words', () => {
  const f = fixture(); f.paragraph(220, 100, 100); f.paragraph(440, 2000, 500); f.attach();
  f.scroll(400); assert.equal(f.snapshot().remainingWords, 440);
  f.scroll(1700); assert.equal(f.snapshot().remainingWords, 440);
});

test('overlapping table cells are independently weighted rather than double-read', () => {
  const f = fixture(); f.root.append(f.el('td', words(220), 100, 200), f.el('td', words(440), 100, 200)); f.attach();
  f.scroll(186); assert.equal(f.snapshot().remainingWords, 330);
  f.scroll(286); assert.equal(f.snapshot().remainingWords, 0); assert.equal(f.snapshot().complete, true);
});

test('output estimates are excluded even when mistakenly placed in the prose root', () => {
  const f = fixture(); f.paragraph(220, 200, 400); f.root.append(f.output); f.attach();
  const scans = f.stats.scans; f.mutation(f.output.children[0]);
  assert.equal(f.stats.scans, scans); assert.equal(f.snapshot().totalWords, 220);
  f.api.refresh(); f.run(); assert.equal(f.snapshot().totalWords, 220);
});

test('empty or illustration-only chapters hide the estimate without a fake minute', () => {
  const f = fixture(); const figure = f.el('figure'); figure.append(f.el('figcaption', words(999))); f.root.append(figure); f.attach();
  assert.equal(f.snapshot().totalWords, 0); assert.equal(f.snapshot().minutes, 0);
  assert.equal(f.snapshot().complete, false); assert.equal(f.output.hidden, true); assert.equal(f.output.textContent, '');
});

test('short chapters that initially fit the viewport are not marked complete', () => {
  const f = fixture({ documentHeight: 800 }); f.paragraph(220, 100, 100); f.attach();
  assert.equal(f.snapshot().complete, false); assert.equal(f.snapshot().remainingWords, 220);
  f.scroll(10); assert.equal(f.snapshot().complete, false);
});

test('route scroll restoration before first paint is not evidence of reading a new short chapter', () => {
  const f = fixture({ documentHeight: 800 }); f.paragraph(220, 100, 100);
  f.window.scrollY = 400; f.api.attach({ root: f.root, outputs: [f.output] });
  // The app resets the previous route's scroll after installing the new reader.
  f.window.scrollY = 0; f.window.emit('scroll'); f.run();
  assert.equal(f.snapshot().complete, false); assert.equal(f.snapshot().remainingWords, 220);
});

test('completion requires meaningful scrolling and can be reached at the true document bottom', () => {
  const f = fixture({ documentHeight: 1000 }); f.paragraph(440, 100, 840); f.attach();
  f.scroll(200); assert.equal(f.snapshot().complete, true); assert.equal(f.output.textContent, 'Đã đến cuối chương');
  f.scroll(0); assert.equal(f.snapshot().complete, false); assert.equal(f.snapshot().remainingWords, 440);
});

test('a fixed mobile toolbar does not mark obscured final prose as read', () => {
  const f = fixture({ documentHeight: 1000 }); const p = f.paragraph(440, 100, 840);
  const bar = f.el('nav', '', 700, 100, { className: 'mobile-reader-nav', fixed: true }); bar.style.position = 'fixed'; f.document.body.append(bar);
  f.attach(); f.scroll(200); assert.equal(f.snapshot().complete, false); assert.ok(f.snapshot().remainingWords > 0);
  p.box.height = 780; f.resize(); assert.equal(f.snapshot().complete, true);
});

test('completion is also reachable past final prose before lengthy comments', () => {
  const f = fixture({ documentHeight: 10000 }); f.paragraph(440, 100, 300); f.attach();
  f.scroll(386); assert.equal(f.snapshot().complete, true); assert.equal(f.snapshot().remainingWords, 0);
  f.scroll(200); assert.equal(f.snapshot().complete, false); assert.ok(f.snapshot().remainingWords > 0);
});

test('reading line tracks visible fixed headers and removes their gap in focus mode', () => {
  const f = fixture(); f.paragraph(440, 200, 400);
  const top = f.el('header', '', 0, 56, { id: 'top', fixed: true }); top.style.position = 'sticky';
  const bar = f.el('div', '', 56, 42, { className: 'rbar', fixed: true }); bar.style.position = 'sticky'; f.document.body.append(top, bar);
  f.attach(); assert.equal(f.snapshot().readingLine, 112);
  top.style.display = 'none'; bar.style.display = 'none'; f.document.emit('fullscreenchange'); f.run();
  assert.equal(f.snapshot().readingLine, 14);
  f.window.visualViewport.offsetTop = 20; f.window.visualViewport.emit('resize'); f.run(); assert.equal(f.snapshot().readingLine, 34);
});

test('a scroll burst has one scheduled update and does not rescan text or measure paragraphs', () => {
  const f = fixture(); f.paragraph(440, 100, 1000); f.attach();
  const before = { ...f.stats };
  f.window.scrollY = 100; for (let i = 0; i < 100; i++) f.window.emit('scroll');
  assert.equal(f.frames.size, 1); f.run();
  assert.equal(f.stats.scans, before.scans); assert.equal(f.stats.textReads, before.textReads); assert.equal(f.stats.rangeReads, before.rangeReads);
  assert.ok(f.snapshot().remainingWords < 440);
});

test('resize, loaded images and fonts recalculate geometry without rescanning text', async () => {
  const f = fixture(); const p = f.paragraph(440, 100, 400); f.attach(); f.scroll(286);
  assert.equal(f.snapshot().remainingWords, 220);
  const scans = f.stats.scans; p.box.height = 800; f.resize(); assert.equal(f.snapshot().remainingWords, 330);
  p.box.top = 300; f.root.emit('load'); f.run(); assert.equal(f.snapshot().remainingWords, 440);
  p.box.top = 100; f.document.fonts.emit('loadingdone'); f.run(); assert.equal(f.snapshot().remainingWords, 330);
  p.box.height = 400; f.fontReady(); await Promise.resolve(); f.run(); assert.equal(f.snapshot().remainingWords, 220);
  assert.equal(f.stats.scans, scans);
});

test('root resize observer and text mutation refresh the correct cached data', () => {
  const f = fixture(); const p = f.paragraph(220, 100, 400); f.attach(); f.scroll(286);
  p.box.height = 800; f.trigger('ResizeObserver'); assert.equal(f.snapshot().remainingWords, 165);
  p.children[0].value = words(440); f.mutation(p.children[0]); assert.equal(f.snapshot().totalWords, 440); assert.equal(f.snapshot().remainingWords, 330);
});

test('cleanup releases frames/listeners/observers and late callbacks cannot write', async () => {
  const f = fixture(); f.paragraph(440, 100, 400); const cleanup = f.attach();
  f.window.emit('scroll'); const lateFrame = f.frameHistory.at(-1), lateResize = f.resizeObserver().callback;
  cleanup(); cleanup();
  assert.equal(f.frames.size, 0); assert.equal(f.window.listenerCount(), 0); assert.equal(f.document.listenerCount(), 0);
  assert.equal(f.root.listenerCount(), 0); assert.equal(f.document.fonts.listenerCount(), 0); assert.equal(f.window.visualViewport.listenerCount(), 0);
  assert.ok(f.observers.every(o => o.disconnected)); assert.equal(f.stats.detached, f.stats.ranges); assert.equal(f.snapshot(), null);
  const writes = f.output.writes; lateFrame(); lateResize(); f.fontReady(); await Promise.resolve(); f.run();
  assert.equal(f.snapshot(), null); assert.equal(f.output.writes, writes); assert.equal(f.frames.size, 0);
});

test('chapter replacement survives an old cleanup and stale animation frame', () => {
  const f = fixture(); f.paragraph(440, 100, 400); const cleanupOld = f.attach(); f.window.emit('scroll'); const oldFrame = f.frameHistory.at(-1);
  const second = f.el('div', '', 100, 600, { id: 'rd' }); second.append(f.el('p', words(880), 100, 600)); f.document.body.append(second);
  f.window.location.hash = '#novel/test/1'; f.api.attach({ root: second, outputs: [f.output] }); f.run();
  cleanupOld(); oldFrame();
  assert.equal(f.snapshot().totalWords, 880); assert.equal(f.output.textContent, 'Còn khoảng 4 phút đọc');
});

test('disconnected roots and route changes stop without stale output writes', () => {
  for (const kind of ['disconnect', 'hash']) {
    const f = fixture(); f.paragraph(440, 100, 400); f.attach();
    if (kind === 'disconnect') { f.root.remove(); f.window.emit('scroll'); f.run(); }
    else { f.window.location.hash = '#tim-kiem'; f.window.emit('hashchange'); }
    assert.equal(f.snapshot(), null); assert.equal(f.output.hidden, true);
    const writes = f.output.writes; f.window.emit('resize'); f.window.emit('scroll'); f.run(); assert.equal(f.output.writes, writes);
  }
});

test('public stop, refresh and snapshot are safe and returned state cannot be mutated', () => {
  const f = fixture(); f.api.stop(); f.api.refresh(); assert.equal(f.snapshot(), null);
  const p = f.paragraph(220, 100, 100); f.attach(); const copy = f.snapshot(); copy.totalWords = 999;
  assert.equal(f.snapshot().totalWords, 220);
  p.children[0].value = words(440); f.api.refresh(); f.run(); assert.equal(f.snapshot().totalWords, 440);
  f.api.stop(); assert.equal(f.snapshot(), null); f.api.refresh(); f.run(); assert.equal(f.frames.size, 0);
});

test('degenerate layout and scroll values never expose negative or nonfinite estimates', () => {
  const f = fixture(); f.paragraph(220, 100, 0); f.paragraph(220, Infinity, 100); f.paragraph(440, 200, 400); f.attach();
  assert.equal(f.snapshot().totalWords, 440);
  for (const y of [-1000, NaN, 0, 200, 100000]) {
    f.scroll(y); const s = f.snapshot(); assert.ok(Number.isFinite(s.remainingWords)); assert.ok(s.remainingWords >= 0 && s.remainingWords <= s.totalWords); assert.ok(Number.isFinite(s.minutes));
  }
});
