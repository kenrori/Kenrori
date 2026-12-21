const {test,expect}=require('@playwright/test');
const D=JSON.parse(require('node:fs').readFileSync('data.json','utf8'));
const setup=async(page,edit)=>{
 const d=structuredClone(D);d.site.sb=null;d.site.game=false;edit?.(d);
 await page.addInitScript(()=>{localStorage.setItem('kiku_off','1')});
 await page.route('**/*',r=>{const u=new URL(r.request().url());
  if(u.pathname.endsWith('/data.json'))return r.fulfill({contentType:'application/json',body:JSON.stringify(d)});
  return u.hostname==='127.0.0.1'||u.hostname==='localhost'?r.continue():r.abort()});
};
const over=p=>p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
for(const w of [360,412])test(`Kệ truyện điện thoại ${w}px: thẻ đều nhau, lưới đủ hàng, nút bằng nhau`,async({page})=>{
 await setup(page);await page.setViewportSize({width:w,height:880});await page.goto('/#home');
 for(const t of ['Light Novel','Web Novel']){
  await page.locator('#fsh .fstabs button',{hasText:t}).click();
  const p=page.locator('#fsh .fsh-p:not([hidden])');await expect(p.locator('.fsf')).toBeVisible();
  const m=await p.evaluate(e=>{const W=s=>[...e.querySelectorAll(s)].filter(x=>x.offsetWidth).map(x=>x.getBoundingClientRect());const b=W('.fsa .btn'),g=e.querySelector('.fsg'),c=W('.fsg>.sc'),f=e.querySelector('.fsf').getBoundingClientRect();
   return {btn:b.length===2&&Math.abs(b[0].width-b[1].width)<=2&&b[0].top===b[1].top,full:!g||(g.classList.contains('few')?c.every(r=>Math.abs(r.width-f.width)<=2):c.length%3===0)}});
  expect(m,t).toEqual({btn:true,full:true});
  expect(await over(page)).toBeLessThanOrEqual(0);
 }
 const tabs=await page.locator('#fsh .fstabs button').evaluateAll(L=>L.map(b=>b.getBoundingClientRect().width));
 expect(Math.max(...tabs)-Math.min(...tabs)).toBeLessThanOrEqual(2);
});
test('Trang Light Novel điện thoại: bộ lọc gập, mở ra lọc được, chuyển nhanh sang Web Novel',async({page})=>{
 await setup(page);await page.setViewportSize({width:390,height:880});await page.goto('/#novels');
 const first=page.locator('#fpres .sc').first();await expect(first).toBeVisible();
 expect((await first.boundingBox()).y).toBeLessThan(520);
 await expect(page.locator('#fpmore')).toBeHidden();
 await page.locator('#fpo').click();await expect(page.locator('#fpmore')).toBeVisible();await expect(page.locator('#fpo')).toHaveAttribute('aria-expanded','true');
 await page.locator('.fpc[data-f="st"]').first().click();await expect(page.locator('#fpon')).toHaveText('1');
 expect(await over(page)).toBeLessThanOrEqual(0);
 await page.locator('.fpnav a',{hasText:'Web Novel'}).click();await expect(page.locator('#fpg h1')).toHaveText('Web Novel');
});
test('Trang Light Novel máy tính: bộ lọc luôn mở, không có nút gập',async({page})=>{
 await setup(page);await page.setViewportSize({width:1280,height:880});await page.goto('/#novels');
 await expect(page.locator('#fpmore')).toBeVisible();await expect(page.locator('#fpo')).toBeHidden();await expect(page.locator('.fpnav')).toBeHidden();
});
