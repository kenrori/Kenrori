// Chặn mọi web khác: phần đăng nhập vẫn phải nạp được từ chính web Kenrori
const {test,expect}=require('@playwright/test');
const D=JSON.parse(require('node:fs').readFileSync('data.json','utf8'));
async function open(page,url){
 const out=[],errs=[];page.on('pageerror',e=>{if(!/^ResizeObserver loop/.test(e.message))errs.push(e.message)});
 const d=structuredClone(D);d.site.sb={url:'https://x.supabase.co',key:'k'};
 await page.route('**/*',r=>{const u=new URL(r.request().url());
  if(u.hostname==='x.supabase.co')return r.fulfill({json:[],headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'}});
  if(u.hostname!=='127.0.0.1'){out.push(u.href);return r.abort()}
  return u.pathname.endsWith('/data.json')?r.fulfill({json:d}):r.continue()});
 await page.goto(url);return {out,errs};
}
test('Sáng tác, đăng nhập mở được khi các web khác bị chặn',async({page})=>{
 const {out,errs}=await open(page,'/#viet/dang-nhap');
 await expect.poll(()=>page.evaluate(()=>typeof window.supabase?.createClient)).toBe('function');
 await expect(page.locator('input[type="password"]').first()).toBeVisible();
 await page.evaluate(()=>location.hash='#sang-tac');await expect(page.locator('#app')).not.toContainText('Không tải được');
 expect(out.filter(u=>/supabase/.test(u))).toEqual([]);expect(errs).toEqual([]);
});
test('Trang quản trị nạp thư viện từ chính web, hai nơi gọi cùng lúc chỉ nạp một lần',async({page})=>{
 const {out,errs}=await open(page,'/admin.html');
 expect(await page.evaluate(async()=>{await Promise.all([sbLib(),sbLib()]);await sbLib();return [typeof window.supabase.createClient,document.querySelectorAll('script[src*="vendor/supabase"]').length]})).toEqual(['function',1]);
 expect(out.filter(u=>/supabase/.test(u))).toEqual([]);expect(errs).toEqual([]);
});
