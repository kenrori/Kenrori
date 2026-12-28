// Hàm "r2" trên Supabase: cấp đường dẫn tạm để đăng ảnh lên Cloudflare R2, khóa không rời máy chủ
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), { createHmac, createHash, webcrypto } = require('node:crypto');
const code = fs.readFileSync('supabase/functions/r2/index.ts', 'utf8').replace(/^import .+$/m, '');
const ACC = '0123456789abcdef0123456789abcdef', KHOA = { SUPABASE_URL: 'x', SUPABASE_SERVICE_ROLE_KEY: 'khoa-dich-vu', R2_ENDPOINT: `https://${ACC}.r2.cloudflarestorage.com/`, R2_BUCKET: 'kho-thu', R2_ACCESS_KEY_ID: 'ma-khoa', R2_SECRET_ACCESS_KEY: 'khoa-bi-mat-123' };
const NGUOI = { chu: { role: 'admin' }, giao: { role: 'member' }, doc: { role: 'member' }, khoa: { role: 'admin', banned: true } };
function rig(env = {}) {
  const E = { ...KHOA, ...env }, calls = []; let serve;
  const db = { auth: { getUser: async t => ({ data: { user: NGUOI[t] ? { id: t } : null } }) }, from: b => { let id; const q = { select: () => q, eq: (k, v) => { id = v; return b === 'tr_edit' ? Promise.resolve({ data: id === 'giao' ? [{ slug: 'bo-mot' }] : [] }) : q }, maybeSingle: async () => ({ data: NGUOI[id] }) }; return q } };
  vm.runInNewContext(code, { createClient: () => db, Deno: { env: { get: k => E[k] }, serve: f => serve = f }, Response, Request, crypto: webcrypto, TextEncoder, Uint8Array, Set, fetch: async (u, o) => { calls.push({ u, ...o }); return new Response(null, { status: 204 }) } });
  return { calls, raw: (o = {}) => serve(new Request('https://x.invalid', o)), ask: async (body, who = 'chu') => { const r = await serve(new Request('https://x.invalid', { method: 'POST', headers: who ? { authorization: 'Bearer ' + who } : {}, body: JSON.stringify(body) })), text = await r.text(); assert.ok(!/khoa-bi-mat|khoa-dich-vu/.test(text), 'lộ khóa'); return { st: r.status, ...JSON.parse(text) } } };
}
// Tính lại chữ ký bằng node:crypto, độc lập với mã của hàm
function kyLai(method, url, headers) {
  const u = new URL(url), q = [...u.searchParams].filter(([k]) => k !== 'X-Amz-Signature').map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(v)).sort().join('&'), H = { ...headers, host: u.host }, ten = Object.keys(H).sort(), d = u.searchParams.get('X-Amz-Date');
  assert.equal(u.searchParams.get('X-Amz-SignedHeaders'), ten.join(';'));
  const c = [method, u.pathname, q, ten.map(n => n + ':' + H[n] + '\n').join(''), ten.join(';'), 'UNSIGNED-PAYLOAD'].join('\n'), h = (k, m) => createHmac('sha256', k).update(m).digest();
  const sts = ['AWS4-HMAC-SHA256', d, d.slice(0, 8) + '/auto/s3/aws4_request', createHash('sha256').update(c).digest('hex')].join('\n');
  return createHmac('sha256', ['auto', 's3', 'aws4_request'].reduce(h, h('AWS4khoa-bi-mat-123', d.slice(0, 8)))).update(sts).digest('hex');
}

test('kho ảnh máy chủ: Quản trị viên nhận đường dẫn đúng chữ ký, hết hạn sau 10 phút, chỉ cho đúng một ảnh', async () => {
  const r = await rig().ask({ a: 'put', p: 'novels/bo-hai/c1_abc/001.webp' }), u = new URL(r.url);
  assert.equal(u.origin + u.pathname, `https://${ACC}.r2.cloudflarestorage.com/kho-thu/novels/bo-hai/c1_abc/001.webp`); assert.equal(u.searchParams.get('X-Amz-Expires'), '600');
  assert.deepEqual(r.headers, { 'cache-control': 'public, max-age=31536000, immutable', 'content-type': 'image/webp' }); assert.equal(u.searchParams.get('X-Amz-Signature'), kyLai('PUT', r.url, r.headers));
});
test('kho ảnh máy chủ: người được giao chỉ ghi vào bộ của mình; người đọc, tài khoản bị khóa, khách bị từ chối', async () => {
  const s = rig(), a = { a: 'put', p: 'novels/bo-mot/c1/001.jpg' }; assert.ok((await s.ask(a, 'giao')).url);
  assert.equal((await s.ask({ a: 'put', p: 'novels/bo-hai/c1/001.jpg' }, 'giao')).error, 'path'); assert.equal((await s.ask({ a: 'put', p: '_kiemtra/kenrori-abcd.png' }, 'giao')).error, 'path');
  for (const [w, e] of [['doc', 'role'], ['khoa', 'role'], ['la', 'login'], ['', 'login']]) for (const b of [a, { a: 'info' }]) assert.equal((await s.ask(b, w)).error, e, w);
});
test('kho ảnh máy chủ: từ chối đường dẫn lạ và không cho xóa ảnh truyện', async () => {
  const s = rig(); for (const p of ['data.json', 'js/app.js', 'novels/a/c1.txt', 'novels/a/x.svg', 'novels/a/x.html', '/novels/a/1.jpg', 'novels/../js/1.jpg', 'novels/a/../../1.jpg', 'novels/a/..jpg', 'novels/a//1.jpg', 'novels\\a\\1.jpg', 'images/1.jpg', 'novels/1.jpg', 'novels/a/1.jpg?x=1', 'novels/a/1.jpg\n', '', null, { x: 1 }, 'novels/a/' + 'x'.repeat(300) + '.jpg']) assert.equal((await s.ask({ a: 'put', p })).error, 'path', String(p));
  assert.equal((await s.ask({ a: 'clean', p: 'novels/a/c1/1.jpg' })).error, 'path'); assert.equal((await s.ask({ a: 'xoa', p: 'x' })).error, 'bad'); assert.equal(s.calls.length, 0);
  assert.equal((await s.ask({ a: 'clean', p: '_kiemtra/kenrori-abcd.png' })).ok, true); assert.equal(s.calls[0].method, 'DELETE'); assert.equal(new URL(s.calls[0].u).searchParams.get('X-Amz-Signature'), kyLai('DELETE', s.calls[0].u, {}));
});
test('kho ảnh máy chủ: thiếu khóa thì nói tên ô còn thiếu, chép dư khoảng trắng vẫn nhận', async () => {
  const r = await rig({ R2_BUCKET: '', R2_SECRET_ACCESS_KEY: ' ' }).ask({ a: 'info' }); assert.deepEqual([r.ready, r.missing], [false, ['R2_BUCKET', 'R2_SECRET_ACCESS_KEY']]);
  assert.equal((await rig({ R2_ENDPOINT: 'sai' }).ask({ a: 'put', p: 'novels/a/c/1.jpg' })).error, 'setup');
  for (const e of [ACC, ` https://${ACC}.r2.cloudflarestorage.com/kho-thu\n`, `${ACC}.r2.cloudflarestorage.com`]) { const s = rig({ R2_ENDPOINT: e, R2_SECRET_ACCESS_KEY: ' khoa-bi-mat-123\n' }), x = await s.ask({ a: 'put', p: 'novels/a/c/1.jpg' }); assert.equal(new URL(x.url).searchParams.get('X-Amz-Signature'), kyLai('PUT', x.url, x.headers)) }
  assert.equal((await rig().ask({ a: 'info' })).ready, true); assert.equal((await rig().raw({ method: 'GET' })).status, 405);
});
