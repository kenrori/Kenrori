/* Remaining prose estimate. The reading line follows visible sticky headers;
   paragraph words, rather than page height or comments, determine progress. */
(() => {
  'use strict';
  const RATE = 220;
  const BLOCKS = 'p,li,blockquote,h1,h2,h3,h4,h5,h6,pre,td,th,div';
  const SKIP = 'figure,figcaption,button,input,select,textarea,svg,script,style,noscript,template,[hidden],[aria-hidden="true"],.fn,.fnn,[data-fn],.fns,.kemb,[role="doc-footnote"],[role="doc-noteref"]';
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const scrollY = () => Math.max(0, Number(window.scrollY ?? window.pageYOffset) || 0);
  const requestFrame = fn => window.requestAnimationFrame ? window.requestAnimationFrame(fn) : window.setTimeout(fn, 16);
  const cancelFrame = id => window.cancelAnimationFrame ? window.cancelAnimationFrame(id) : window.clearTimeout(id);
  let active = null;

  function attach({ root, outputs = [] } = {}) {
    stop();
    outputs = [...new Set(Array.from(outputs || []))].filter(el => el && typeof el.textContent === 'string');
    const hide = () => outputs.forEach(el => { el.hidden = true; if (el.textContent) el.textContent = ''; });
    hide();
    if (!root || !root.isConnected) return () => {};
    const hash = window.location.hash;
    let startY = null;
    let ended = false, frame = 0, textDirty = true, layoutDirty = true, moved = false;
    let records = [], rows = [], total = 0, lastBottom = 0, sequential = true, snapshot = null;
    const releases = [], observers = [];
    const live = () => !ended && root.isConnected && window.location.hash === hash;
    const isOutput = el => outputs.some(out => out === el || out.contains?.(el));
    const visible = el => {
      if (!el || el.hidden || !el.getClientRects().length) return false;
      const style = window.getComputedStyle(el);
      return style.display !== 'none' && style.visibility !== 'hidden' && style.visibility !== 'collapse';
    };
    const listen = (target, type, fn, options) => {
      if (!target?.addEventListener) return;
      target.addEventListener(type, fn, options);
      releases.push(() => target.removeEventListener(type, fn, options));
    };

    function scan() {
      records.forEach(r => r.range?.detach?.());
      records = [];
      const visibility = new Map();
      const allowed = el => {
        if (!el || el.closest(SKIP) || isOutput(el)) return false;
        if (!visibility.has(el)) visibility.set(el, visible(el));
        return visibility.get(el);
      };
      const append = (el, text, node) => {
        let block = el.closest(BLOCKS);
        if (!block || !root.contains(block)) block = root;
        let record = records[records.length - 1];
        if (!record || record.block !== block) {
          record = { block, text: '', first: null, last: null, words: 0, range: null };
          records.push(record);
        }
        record.text += text;
        if (node) { record.first ||= node; record.last = node; }
      };
      // Consecutive text runs are grouped by their closest prose block. A list
      // inside a blockquote is counted once, including any surrounding text.
      const walker = document.createTreeWalker(root, 1 | 4); // SHOW_ELEMENT | SHOW_TEXT
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (node.nodeType === 3 && allowed(node.parentElement)) append(node.parentElement, node.nodeValue || '', node);
        else if (node.nodeType === 1 && node.tagName === 'BR' && allowed(node)) append(node.parentElement, ' ', null);
      }
      records = records.filter(record => {
        const text = record.text.trim();
        record.words = text ? text.split(/\s+/u).length : 0;
        delete record.text;
        if (!record.words || !record.first) return false;
        if (document.createRange) {
          const range = document.createRange();
          range.setStart(record.first, 0);
          range.setEnd(record.last, record.last.nodeValue.length);
          record.range = range;
        }
        return true;
      });
      textDirty = false;
      layoutDirty = true;
    }

    function measure() {
      const y = scrollY();
      rows = records.flatMap(record => {
        if (!record.block.isConnected || !visible(record.block)) return [];
        const rect = (record.range || record.block).getBoundingClientRect();
        const top = Number(rect.top), height = Number(rect.height);
        if (!Number.isFinite(top) || !Number.isFinite(height) || height <= 0) return [];
        return [{ top: top + y, bottom: top + y + height, height, words: record.words, before: 0 }];
      }).sort((a, b) => a.top - b.top || a.bottom - b.bottom);
      total = 0; sequential = true;
      let previousBottom = -Infinity;
      for (const row of rows) {
        row.before = total; total += row.words;
        if (row.top < previousBottom - 0.5) sequential = false;
        previousBottom = Math.max(previousBottom, row.bottom);
      }
      lastBottom = Number.isFinite(previousBottom) ? previousBottom : 0;
      layoutDirty = false;
    }

    function viewport() {
      const vv = window.visualViewport;
      const top = Math.max(0, Number(vv?.offsetTop) || 0);
      const height = Math.max(1, Number(vv?.height) || Number(window.innerHeight) || 1);
      const bottom = top + height;
      let line = top + 14, readableBottom = bottom - 12;
      for (const el of document.querySelectorAll('#top,.rbar')) {
        if (!visible(el)) continue;
        const position = window.getComputedStyle(el).position, rect = el.getBoundingClientRect();
        if ((position === 'fixed' || position === 'sticky') && rect.bottom > top && rect.top < bottom) line = Math.max(line, rect.bottom + 14);
      }
      for (const el of document.querySelectorAll('.mobile-reader-nav')) {
        if (!visible(el)) continue;
        const position = window.getComputedStyle(el).position, rect = el.getBoundingClientRect();
        if ((position === 'fixed' || position === 'sticky') && rect.top < bottom && rect.bottom > top) readableBottom = Math.min(readableBottom, rect.top - 12);
      }
      return { line: clamp(line, top, bottom), readableBottom: clamp(readableBottom, top, bottom), bottom };
    }

    function unreadAt(line) {
      if (!sequential) {
        // Table cells can overlap vertically; each run contributes its own weight.
        return total - rows.reduce((n, row) => n + row.words * clamp((line - row.top) / row.height, 0, 1), 0);
      }
      let lo = 0, hi = rows.length;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (rows[mid].bottom <= line) lo = mid + 1; else hi = mid; }
      if (lo === rows.length) return 0;
      const row = rows[lo];
      return total - row.before - row.words * clamp((line - row.top) / row.height, 0, 1);
    }

    function update() {
      frame = 0;
      if (!live()) { cleanup(); return; }
      if (textDirty) scan();
      if (layoutDirty) measure();
      if (!total) { snapshot = { totalWords: 0, remainingWords: 0, minutes: 0, complete: false, readingLine: null }; hide(); return; }
      const y = scrollY(), vp = viewport();
      // Route rendering can reset the old chapter's scroll before first paint.
      // Establish the movement baseline only once the new prose is measured.
      if (startY === null) startY = y;
      else moved ||= Math.abs(y - startY) >= 24;
      let remaining = clamp(unreadAt(y + vp.line), 0, total);
      const documentBottom = Math.max(Number(document.documentElement.scrollHeight) || 0, Number(document.body?.scrollHeight) || 0);
      const atBottom = documentBottom > 0 && y + vp.bottom >= documentBottom - 2;
      const complete = moved && (remaining < 0.01 || (atBottom && lastBottom <= y + vp.readableBottom + 1));
      if (complete) remaining = 0;
      else if (remaining < 0.01) remaining = total; // Initial viewport fitting is not evidence of reading.
      const minutes = remaining > 0 ? Math.ceil(remaining / RATE) : 0;
      const text = complete ? 'Đã đến cuối chương' : remaining <= RATE ? 'Còn dưới 1 phút đọc' : `Còn khoảng ${minutes} phút đọc`;
      snapshot = { totalWords: total, remainingWords: remaining, minutes, complete, readingLine: vp.line };
      for (const output of outputs) {
        if (!output.isConnected) continue;
        output.hidden = false;
        if (output.textContent !== text) output.textContent = text;
      }
    }

    function schedule() { if (!ended && !frame) frame = requestFrame(update); }
    function layout() { if (ended) return; layoutDirty = true; schedule(); }
    function refresh() { if (ended) return; textDirty = true; layoutDirty = true; schedule(); }
    function cleanup() {
      if (ended) return;
      ended = true;
      if (frame) cancelFrame(frame);
      frame = 0;
      releases.forEach(release => release());
      observers.forEach(observer => observer.disconnect());
      records.forEach(record => record.range?.detach?.());
      records = []; rows = []; snapshot = null;
      hide();
      if (active === instance) active = null;
    }
    const instance = { cleanup, refresh, snapshot: () => snapshot ? { ...snapshot } : null };
    active = instance;
    listen(window, 'scroll', schedule, { passive: true });
    listen(window, 'resize', layout, { passive: true });
    listen(window, 'hashchange', () => { if (!live()) cleanup(); });
    listen(document, 'fullscreenchange', layout);
    listen(document, 'visibilitychange', () => { if (!document.hidden) layout(); });
    listen(window.visualViewport, 'resize', layout, { passive: true });
    listen(window.visualViewport, 'scroll', layout, { passive: true });
    listen(root, 'load', layout, true);
    listen(root, 'error', layout, true);
    if (window.ResizeObserver) {
      const observer = new window.ResizeObserver(layout);
      observer.observe(root);
      if (document.body && document.body !== root) observer.observe(document.body);
      observers.push(observer);
    }
    if (window.MutationObserver) {
      const observer = new window.MutationObserver(changes => {
        if (!changes.length || changes.every(change => isOutput(change.target.nodeType === 3 ? change.target.parentElement : change.target))) return;
        refresh();
      });
      observer.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'aria-hidden'] });
      observers.push(observer);
    }
    listen(document.fonts, 'loadingdone', layout);
    document.fonts?.ready?.then(layout, () => {});
    schedule();
    return cleanup;
  }

  function stop() { active?.cleanup(); }
  window.ReaderProgress = { attach, stop, refresh: () => active?.refresh(), snapshot: () => active?.snapshot() || null };
})();
