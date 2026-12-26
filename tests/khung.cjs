/* Khung chung cho mọi bài kiểm thử trình duyệt: không lượt gọi nào tới Supabase thật.
   data.json có địa chỉ máy chủ thật, nên trước đây mỗi lần chạy kiểm thử là hàng nghìn lượt gọi vào nơi đang phục vụ người đọc.
   Bài nào cần dữ liệu thì tự đặt page.route hoặc window.supabase giả như cũ; hai cách đó được ưu tiên hơn phần chặn ở đây.
   Dùng: const { test, expect } = require('./khung.cjs'); tests/khung.test.cjs báo lỗi nếu bài nào còn gọi thẳng @playwright/test. */
const base = require('@playwright/test');
const MAY_CHU = /^https?:\/\/[^/]*\.supabase\.(?:co|in)(?:[:/?]|$)/i, O_CAM = /^wss?:\/\/[^/]*\.supabase\.(?:co|in)(?:[:/?]|$)/i;
const dau = 'x-kiem-thu';
const tra = r => {
  const q = r.request(), h = q.headers(), doc = q.method() === 'GET' && /\/rest\/v1\/(?!rpc\/)/.test(q.url());
  const headers = { [dau]: 'gia', 'access-control-allow-origin': '*', 'access-control-expose-headers': '*', 'access-control-allow-methods': '*', 'access-control-allow-headers': h['access-control-request-headers'] || '*' };
  if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers });
  return r.fulfill(doc ? { status: 200, headers, json: [] } : { status: 503, headers, json: { message: 'Máy chủ giả của kiểm thử' } });
};
const chan = async c => { await c.route(MAY_CHU, tra); await c.routeWebSocket(O_CAM, () => {}); return c };
const test = base.test.extend({
  // Chặn từ trình duyệt để cả bài tự mở newContext hay newPage cũng được chặn
  browser: [async ({ browser }, use) => {
    const moi = browser.newContext;
    browser.newContext = async function (...a) { return chan(await moi.apply(this, a)) };
    await use(browser);
    browser.newContext = moi;
  }, { scope: 'worker' }],
});
module.exports = { test, expect: base.expect, MAY_CHU, dau };
