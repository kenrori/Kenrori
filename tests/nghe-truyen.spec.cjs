const { test, expect } = require('./khung.cjs');
// Trang đọc thật, thanh phát thật. Giả: danh mục truyện, giọng trong máy, máy chủ giọng đọc và loa
const text = ['Mưa rơi ngoài hiên. Cô gái khép cửa lại.', 'Anh chờ ở bến xe từ sớm.', 'Hai người im lặng rất lâu.'].join('\n\n');
const DATA = { site: { tcap: false, seirin: { on: false }, game: false, cmt: 'off', noEpub: true, sb: { url: 'https://thu.supabase.co', key: 'sb_publishable_thu' }, tts: { cloud: true } }, manga: [], videos: [],
  novels: [{ slug: 'thu', title: 'Truyện thử', cover: '', chapters: [{ t: 'Chương 1', text, date: '2026-01-01' }, { t: 'Chương 2', text, date: '2026-01-02' }] }] };
test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce' });
async function open(page, { login = true, viet = true, server = 'ok', voice = '' } = {}) {
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.route('**/*', r => { const u = new URL(r.request().url()); if (u.pathname.endsWith('/data.json')) return r.fulfill({ contentType: 'application/json', body: JSON.stringify(DATA) }); return u.hostname === '127.0.0.1' ? r.continue() : r.abort() });
  await page.addInitScript(({ viet, voice }) => {
    window.__noi = []; window.__loa = [];
    const synth = new EventTarget(); synth.getVoices = () => viet ? [{ name: 'Giọng máy', lang: 'vi-VN', localService: true }] : []; synth.speak = u => { __noi.push(u.text); setTimeout(() => u.onend && u.onend({}), 60) }; synth.cancel = synth.pause = synth.resume = () => {};
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: synth }); Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: class { constructor(t) { this.text = t } } });
    Object.defineProperty(navigator, 'storage', { configurable: true, value: { getDirectory: async () => ({}), estimate: async () => ({}), persist: async () => true } });
    HTMLMediaElement.prototype.play = function () { const s = this.src; if (!/tts\/hm|tts\/nm/.test(s)) return Promise.resolve(); __loa.push(s); setTimeout(() => this.src === s && this.dispatchEvent(new Event('ended')), window.__cham || 60); return Promise.resolve() };
    if (!localStorage.getItem('tts')) localStorage.setItem('tts', JSON.stringify({ on: true, voice, next: false, follow: false, title: false }));
  }, { viet, voice });
  await page.goto('http://127.0.0.1:8080/#novel/thu/0', { waitUntil: 'domcontentloaded' }); await expect(page.locator('#rd > p')).toHaveCount(3); await page.waitForFunction(() => window.ST); // js/sangtac.js nạp sau nội dung chương
  await page.evaluate(({ login, server }) => {
    window.__goi = []; ST.me = () => login ? { id: 'u' } : null;
    ST.client = async () => ({ functions: { invoke: async (n, { body }) => { __goi.push(body); if (server === 'thieu') return { error: { context: { status: 404 } } }; if (server !== 'ok') return { data: { error: server } }; return { data: { url: 'https://kho.invalid/tts/' + (/HoaiMy/.test(body.voice) ? 'hm' : 'nm') + '/' + __goi.length + '.mp3' } } } } });
  }, { login, server });
  return errs;
}
const bar = p => p.locator('#ttsbar'), go = p => p.getByRole('button', { name: 'Nghe chương này' }).click();
test('Nghe truyện: đã đăng nhập thì đọc hết chương bằng HoaiMy, mỗi đoạn hỏi máy chủ một lần', async ({ page }) => {
  const errs = await open(page); await go(page); await expect(bar(page)).toContainText('Đã đọc hết chương', { timeout: 15000 });
  const g = await page.evaluate(() => __goi); expect(g.map(x => x.text)).toEqual(['Mưa rơi ngoài hiên. Cô gái khép cửa lại.', 'Anh chờ ở bến xe từ sớm.', 'Hai người im lặng rất lâu.']); expect(new Set(g.map(x => x.voice))).toEqual(new Set(['vi-VN-HoaiMyNeural']));
  expect(await page.evaluate(() => [__loa.length, __noi.length])).toEqual([3, 0]); expect(errs).toEqual([]);
});
test('Nghe truyện: chọn giọng nam NamMinh', async ({ page }) => {
  await open(page, { voice: 'web:namminh' }); await page.evaluate(() => { window.__cham = 1e6 }); await go(page); await expect(bar(page).locator('[data-t="voice"]')).toHaveText('NamMinh'); await expect.poll(() => page.evaluate(() => __loa.length)).toBe(1); expect(await page.evaluate(() => __goi[0].voice)).toBe('vi-VN-NamMinhNeural');
});
test('Nghe truyện: máy chủ chưa cài thì đọc tiếp bằng giọng trong máy và không gọi lại', async ({ page }) => {
  const errs = await open(page, { server: 'thieu' }); await go(page); await expect(bar(page)).toContainText('Chuyển sang Giọng máy'); await expect(bar(page)).toContainText('Đã đọc hết chương', { timeout: 15000 });
  expect(await page.evaluate(() => __noi)).toEqual(['Mưa rơi ngoài hiên. Cô gái khép cửa lại.', 'Anh chờ ở bến xe từ sớm.', 'Hai người im lặng rất lâu.']); const n = await page.evaluate(() => __goi.length); expect(n).toBeLessThanOrEqual(3);
  await go(page); await page.waitForTimeout(500); expect(await page.evaluate(() => __goi.length)).toBe(n); expect(errs).toEqual([]);
});
for (const server of ['thieu', 'setup', 'month']) test('Nghe truyện: không có giọng nào sẵn (' + server + ') thì mời tải giọng của web thay vì dừng', async ({ page }) => {
  await open(page, { server, viet: false }); await go(page); await expect(bar(page).getByRole('button', { name: 'Tải giọng và nghe' })).toBeVisible(); await expect(bar(page)).toContainText('63 MB'); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
test('Nghe truyện: khách chưa đăng nhập dùng giọng trong máy, không gọi máy chủ', async ({ page }) => {
  await open(page, { login: false }); await go(page); await expect(bar(page)).toContainText('Đã đọc hết chương', { timeout: 15000 }); expect(await page.evaluate(() => __goi.length)).toBe(0);
});
test('Nghe truyện: Cài đặt có cả hai giọng tự nhiên, máy chủ chưa cài thì tự ẩn đi', async ({ page }) => {
  await open(page); await page.evaluate(() => { location.hash = '#cai-dat/nghe' }); const s = page.locator('#cd_vo'); await expect(s.locator('option[value="web:hoaimy"],option[value="web:namminh"]')).toHaveCount(2);
  await s.selectOption('web:namminh'); await expect(page.locator('#cd-nghe')).toContainText('Đang dùng: NamMinh');
  await page.evaluate(() => { ST.client = async () => ({ functions: { invoke: async () => ({ data: { error: 'setup' } }) } }) }); await page.locator('#cd_try').press('Enter'); await expect(page.locator('#cd_pst')).toContainText('chưa được cài xong'); // bấm phím: trang vừa tự cuộn tới mục Nghe, bấm chuột có lúc trượt
});
