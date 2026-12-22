const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const source = fs.readFileSync(path.join(__dirname, '../js/seirin.js'), 'utf8');
const start = source.indexOf('    // Restore only structured text');
const restore = source.slice(start, source.indexOf('    setChips(); greetLater();', start));

function replay(stored) {
  const children = [], history = [], deleted = [];
  vm.runInNewContext(restore, {
    ss: { get: k => stored[k] },
    sessionStorage: { removeItem: k => deleted.push(k) },
    HIST: history,
    log: { appendChild: child => children.push(child) },
    document: { createElement: () => ({ set innerHTML(_) { throw Error('Stored conversation must never become executable HTML'); } }) },
  });
  return { children, history, deleted };
}

test('Seirin replays saved markup as literal text and ignores invalid roles', () => {
  const payload = '<img src=x onerror="globalThis.unsafe=true"><script>unsafe=true</script>';
  const r = replay({ kk_log_v2: JSON.stringify([{ r: 'u', t: payload }, { r: 'b', t: 'Safe answer' }, { r: 'system', t: payload }, null, { r: 'u', t: {} }]), kk_hist: '[]', kk_log: payload });
  assert.deepEqual(r.children.map(x => ({ cls: x.className, text: x.textContent })), [{ cls: 'kk-m u', text: payload }, { cls: 'kk-m b', text: 'Safe answer' }]);
  assert.deepEqual(r.deleted, ['kk_log']);
});

test('Seirin bounds restored messages and AI history', () => {
  const rows = Array.from({ length: 75 }, (_, i) => ({ r: i % 2 ? 'u' : 'b', t: `${i}:` + 'x'.repeat(13000) }));
  const r = replay({ kk_log_v2: JSON.stringify(rows), kk_hist: JSON.stringify(rows) });
  assert.equal(r.children.length, 60);
  assert.ok(r.children[0].textContent.startsWith('15:'));
  assert.ok(r.children.every(x => x.textContent.length === 12000));
  assert.equal(r.history.length, 10);
  assert.ok(r.history[0].t.startsWith('65:'));
  assert.ok(r.history.every(x => x.t.length === 400));
});

test('Seirin tolerates malformed JSON and wrong storage shapes', () => {
  for (const raw of ['{broken', 'null', '{}', '1']) {
    const r = replay({ kk_log_v2: raw, kk_hist: raw });
    assert.equal(r.children.length, 0, raw);
    assert.equal(r.history.length, 0, raw);
  }
});
