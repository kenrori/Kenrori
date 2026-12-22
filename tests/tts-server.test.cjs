const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm');
const code = fs.readFileSync('supabase/functions/tts/index.ts', 'utf8').replace(/^import .+$/m, '');
// Máy chủ giả: kho tệp, sổ tệp, hàm trừ lượt giống hệt cách tính của tts_take
function rig({ env = {}, azure = () => new Response(new Uint8Array(5000)), denied = false, used = 0, banned = false } = {}) {
  const files = new Map(), store = new Map(), calls = [], use = { month: used, me: 0 }; let serve;
  const E = { SUPABASE_URL: 'x', SUPABASE_SERVICE_ROLE_KEY: 'y', AZURE_SPEECH_KEY: 'khoa-bi-mat', AZURE_SPEECH_REGION: 'japaneast', ...env };
  const db = {
    auth: { getUser: async t => ({ data: { user: t === 'xau' ? null : { id: t } } }) },
    storage: { from: b => ({ getPublicUrl: p => ({ data: { publicUrl: `https://kho/${b}/${p}` } }), upload: async (p, a) => { store.set(p, a.byteLength); return {} }, remove: async P => { P.forEach(p => store.delete(p)); return {} } }) },
    rpc: async (f, a) => { if (f === 'tts_bytes') return { data: [...files.values()].reduce((x, y) => x + y, 0) }; if (a.p_chars > 0) { if (banned) return { data: 'banned' }; if (use.month + a.p_chars > a.p_month_cap) return { data: 'month' }; if (use.me + a.p_chars > a.p_user_cap) return { data: 'user' } } use.month += a.p_chars; use.me += a.p_chars; return { data: 'ok' } },
    from: () => { let p, del; const q = { select: () => q, eq: (k, v) => { p = v; return q }, maybeSingle: async () => denied ? { error: { code: '42501' } } : { data: files.has(p) ? { path: p } : null }, upsert: async r => { files.set(r.path, r.bytes); return {} }, order: () => q, limit: async n => ({ data: [...files.keys()].slice(0, n).map(path => ({ path })) }), delete: () => { del = true; return q }, in: async (k, P) => { if (del) P.forEach(x => files.delete(x)); return {} } }; return q }
  };
  vm.runInNewContext(code, { createClient: () => db, Deno: { env: { get: k => E[k] }, serve: f => serve = f }, Response, Request, crypto: require('node:crypto').webcrypto, TextEncoder, Uint8Array, AbortSignal, Object, Number, fetch: async (url, o) => { calls.push({ url, ...o }); return azure(calls.length) } });
  return { files, store, calls, use, ask: async (text, o = {}) => { const r = await serve(new Request('https://x.invalid', { method: 'POST', headers: o.token === null ? {} : { authorization: 'Bearer ' + (o.token || 'doc-gia') }, body: JSON.stringify({ text, voice: o.voice || 'vi-VN-HoaiMyNeural' }) })), t = await r.text(); assert.doesNotMatch(t, /khoa-bi-mat/); return JSON.parse(t) } };
}
test('giọng máy chủ: tạo một lần, lần sau dùng lại và không tốn lượt', async () => {
  const s = rig(), a = await s.ask('Trời  đang\nmưa & gió <to>.'); assert.match(a.url, /^https:\/\/kho\/tts\/hm\/[0-9a-f]{2}\/[0-9a-f]{64}\.mp3$/); assert.equal(s.use.me, 25);
  const b = await s.ask('Trời đang mưa & gió <to>.', { token: 'nguoi-khac' }); assert.equal(b.url, a.url); assert.equal(b.hit, true); assert.equal(s.calls.length, 1); assert.equal(s.use.month, 25);
  assert.equal(s.calls[0].url, 'https://japaneast.tts.speech.microsoft.com/cognitiveservices/v1'); assert.match(s.calls[0].body, /<voice name="vi-VN-HoaiMyNeural">Trời đang mưa &amp; gió &lt;to&gt;\.<\/voice>/);
  const c = await s.ask('Trời đang mưa & gió <to>.', { voice: 'vi-VN-NamMinhNeural' }); assert.match(c.url, /\/nm\//); assert.equal(s.calls.length, 2);
});
test('giọng máy chủ: chặn khách, giọng lạ, chữ rỗng và chữ quá dài trước khi gọi Azure', async () => {
  const s = rig(); assert.equal((await s.ask('a', { token: null })).error, 'login'); assert.equal((await s.ask('a', { token: 'xau' })).error, 'login');
  for (const [t, v] of [['a', 'en-US-Jenny'], ['a', 'constructor'], ['', ''], ['...!?', ''], ['a'.repeat(601), ''], [{ x: 1 }, '']]) assert.equal((await s.ask(t, { voice: v })).error, 'bad'); assert.equal(s.calls.length, 0); assert.equal(s.use.month, 0);
});
test('giọng máy chủ: hết lượt ngày, hết lượt tháng, bị khóa', async () => {
  const s = rig({ env: { TTS_USER_DAY: '10' } }); assert.ok((await s.ask('12345678')).url); assert.equal((await s.ask('abcdefgh')).error, 'user'); assert.equal((await rig({ used: 479999 }).ask('abc')).error, 'month'); assert.equal((await rig({ banned: true }).ask('abc')).error, 'banned');
});
test('giọng máy chủ: Azure lỗi thì trả lại lượt và không lưu tệp hỏng', async () => {
  for (const [st, e] of [[429, 'busy'], [401, 'setup'], [403, 'month'], [500, 'azure'], [200, 'azure']]) { const s = rig({ azure: () => new Response('x', { status: st }) }); assert.equal((await s.ask('Xin chào')).error, e); assert.equal(s.use.month, 0); assert.equal(s.store.size, 0) }
  const s = rig({ azure: () => { throw new Error('mất mạng') } }); assert.equal((await s.ask('Xin chào')).error, 'azure'); assert.equal(s.use.month, 0);
});
test('giọng máy chủ: thiếu khóa, sai vùng hoặc chưa chạy SQL thì báo chưa cài, không trừ lượt', async () => {
  for (const o of [{ env: { AZURE_SPEECH_KEY: '' } }, { env: { AZURE_SPEECH_REGION: 'evil.com/x' } }, { denied: true }]) { const s = rig(o); assert.equal((await s.ask('Xin chào')).error, 'setup'); assert.equal(s.calls.length, 0); assert.equal(s.use.month, 0) }
});
test('giọng máy chủ: kho đầy thì bỏ đoạn cũ nhất ở cả kho lẫn sổ', async () => {
  const s = rig({ env: { TTS_STORE_MB: '0.01' } }); for (const t of ['một', 'hai', 'ba']) await s.ask(t); assert.ok(s.files.size < 3); assert.equal(s.files.size, s.store.size);
});
