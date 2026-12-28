const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), test = require('node:test'), assert = require('node:assert/strict');
// Chạy đúng các hàm tạo địa chỉ trong js/admin.js, không cần trình duyệt
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'admin.js'), 'utf8');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j) };
const code = [cut('const HOME =', 'function shareHtml'), cut('const sitemapXml =', 'async function writeShare'), cut('const feedXml =', '/* Viết hoa chữ cái'), cut('const r2Cors =', '\n')].join('\n');
const make = (url, cfg = { u: 'kenrori', r: 'Kenrori' }, origin = 'https://kenrori.pages.dev') => vm.runInNewContext(code + '\n;({siteBase,sitemapXml,feedXml,r2Cors})', { KCT: require('../js/chuong-trung.js'), cfg, URL, Set, JSON, location: { origin }, KEYS: { novel: 'novels', manga: 'manga' }, data: { site: { url }, manga: [], novels: [{ slug: 'a', title: 'A & B', chapters: [{ t: 'Chương 1', date: '2026-12-22', file: 'x' }] }] } });
test('để trống thì dùng tên miền chính, điền thì dùng địa chỉ đã điền', () => {
  assert.equal(make('').siteBase(), 'https://kenrori.pages.dev/');
  assert.equal(make('https://vi-du.com').siteBase(), 'https://vi-du.com/');
  assert.equal(make('', { u: 'ai', r: 'kho' }).siteBase(), 'https://ai.github.io/kho/');
});
test('sitemap và RSS trỏ về tên miền chính, không trỏ vào địa chỉ bị chuyển hướng', () => {
  const m = make('').sitemapXml(), f = make('').feedXml();
  assert.match(m, /<loc>https:\/\/kenrori\.pages\.dev\/<\/loc>/); assert.match(m, /<loc>https:\/\/kenrori\.pages\.dev\/truyen\/a<\/loc>/);
  assert.match(f, /<link>https:\/\/kenrori\.pages\.dev\/#novel\/a\/0<\/link>/); assert.doesNotMatch(m + f, /github\.io|\.html/);
});
test('đoạn CORS cho kho ảnh nhận cả tên miền chính lẫn nơi đang mở quản trị', () => {
  assert.deepEqual(JSON.parse(make('').r2Cors())[0].AllowedOrigins, ['https://kenrori.pages.dev']);
  assert.deepEqual(JSON.parse(make('', undefined, 'https://kenrori.github.io').r2Cors())[0].AllowedOrigins, ['https://kenrori.pages.dev', 'https://kenrori.github.io']);
});
