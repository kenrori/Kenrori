const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), test = require('node:test'), assert = require('node:assert/strict');
// Chạy đúng phần lưu lên GitHub trong js/admin.js với một GitHub giả
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'admin.js'), 'utf8'), at = s => { const i = src.indexOf(s); assert.ok(i >= 0, s); return i };
const code = src.slice(at('const api = (p, o = {})'), at('/* Theo dõi đến khi người đọc')) + src.slice(at('async function putNow('), at('async function run('));
function hub(fail) {
  const calls = [], logs = [], waits = [], commits = [];
  const reply = (status, body = {}) => ({ ok: status < 300, status, headers: new Map(), json: async () => { if (body === null) throw new Error('không phải JSON'); return body } });
  const ghFetch = async (p, o = {}) => {
    const m = o.m || 'GET', key = m + ' ' + p.split('?')[0].replace(/\/heads\/main$/, ''); calls.push(key); const st = fail(key, calls.filter(x => x === key).length); if (st) return reply(st, null);
    if (key === 'GET contents/.nojekyll') return reply(200, { sha: 'n' });
    if (key === 'POST git/blobs') return reply(201, { sha: 'blob' }); if (key === 'GET git/ref') return reply(200, { object: { sha: 'goc' } }); if (key === 'GET git/commits/goc') return reply(200, { tree: { sha: 'cay' } });
    if (key === 'POST git/trees') return reply(201, { sha: 'cay2' }); if (key === 'POST git/commits') return reply(201, { sha: 'moi' }); if (key === 'PATCH git/refs') { commits.push('gom'); return reply(200) }
    if (m === 'PUT') { commits.push(p); return reply(200) } return reply(200, { sha: 'cu' });
  };
  const ctx = vm.createContext({ ghFetch, cfg: { b: 'main' }, log: t => logs.push(t), setTimeout: (f, ms) => { waits.push(ms); f() }, Date, Map, Math, Error, Promise, Array, encodeURIComponent, $: () => ({}), clearInterval() {}, setInterval() {} });
  vm.runInContext(code + ';globalThis.save=async L=>{STAGE=[];for(const [p,c] of L)await put(p,c,"thử");await flush("thử")}', ctx);
  return { save: L => ctx.save(L), calls, logs, waits, commits };
}
const one = [['data.json', 'eA==']];
for (const key of ['POST git/blobs', 'GET git/ref', 'POST git/trees', 'POST git/commits', 'PATCH git/refs']) test('GitHub lỗi 500 hai lần ở ' + key + ' thì tự thử lại và lưu đúng một lần', async () => {
  const h = hub((k, n) => k === key && n <= 2 ? 500 : 0); await h.save(one); assert.deepEqual(h.commits, ['gom']); assert.deepEqual(h.waits, [1500, 4000]); assert.match(h.logs[0], /lỗi 500.*thử lại lần 1\/3/);
});
test('cách gom hỏng hẳn thì lưu bằng đường khác', async () => { const h = hub(k => k === 'POST git/trees' ? 502 : 0); await h.save(one); assert.deepEqual(h.commits, ['contents/data.json']) });
test('GitHub hỏng toàn bộ thì báo rõ là chưa lưu, không lặp mãi', async () => { const h = hub(() => 503); await assert.rejects(h.save(one), /GitHub đang trục trặc \(lỗi 503\) nên chưa lưu được/); assert.deepEqual(h.commits, []); assert.ok(h.calls.length < 14, String(h.calls.length)) });
test('lỗi quyền (401, 403) báo ngay, không thử lại', async () => { const h = hub(k => k.startsWith('POST') || k.startsWith('PUT') || k === 'GET contents/data.json' ? 401 : 0); await assert.rejects(h.save(one)); assert.equal(h.waits.length, 0) });
