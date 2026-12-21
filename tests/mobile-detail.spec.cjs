const {test,expect}=require('@playwright/test');
const D=JSON.parse(require('node:fs').readFileSync('data.json','utf8'));
const S=D.novels.find(s=>/light/i.test(s.format||'')&&s.chapters.length>20&&s.team?.length)||D.novels[0];
const setup=async(page,edit)=>{
 const d=structuredClone(D);d.site.sb=null;d.site.game=false;edit?.(d.novels.find(s=>s.slug===S.slug));
 await page.addInitScript(()=>{localStorage.setItem('kiku_off','1')});
 await page.route('**/*',r=>{const u=new URL(r.request().url());
  if(u.pathname.endsWith('/data.json'))return r.fulfill({contentType:'application/json',body:JSON.stringify(d)});
  return u.hostname==='127.0.0.1'||u.hostname==='localhost'?r.continue():r.abort()});
};
for(const [w,fs] of [[360,16],[412,16],[390,19]])test(`Trang truyện điện thoại ${w}px, chữ ${fs}px: nút và thông tin không rớt dòng`,async({page})=>{
 await setup(page,s=>{s.age='0'});
 await page.setViewportSize({width:w,height:880});
 await page.goto('/#novel/'+S.slug);
 await page.addStyleTag({content:`html{font-size:${fs}px!important}`});
 await expect(page.locator('.tpa2')).toBeVisible();
 const m=await page.evaluate(()=>{const t=s=>[...document.querySelectorAll(s)].map(e=>Math.round(e.getBoundingClientRect().top)),tg=[...document.querySelectorAll('.tptg>*')].map(e=>{const r=e.getBoundingClientRect();return Math.round(r.top+r.height/2)});
  return {tiles:new Set(t('.tpa2>.flw,.tpa2>.ico')).size,tags:tg.length?Math.max(...tg)-Math.min(...tg):0,stats:new Set(t('.tpst>.ibx')).size,x:document.documentElement.scrollWidth-document.documentElement.clientWidth}});
 expect(m.tiles).toBe(1);expect(m.tags).toBeLessThanOrEqual(3);expect(m.stats).toBe(1);expect(m.x).toBeLessThanOrEqual(0);
});
test('Khung đầu trang điện thoại: hàng bìa nhỏ không đè lên nút',async({page})=>{
 await setup(page);
 for(const w of [360,412,720]){
  await page.setViewportSize({width:w,height:880});await page.goto('/#home');
  await expect(page.locator('.hs.on .hcta')).toBeVisible();
  const gap=await page.evaluate(()=>Math.min(...[...document.querySelectorAll('.hdot')].map(e=>e.getBoundingClientRect().top))-Math.max(...[...document.querySelectorAll('.hs .hcta')].map(e=>e.getBoundingClientRect().bottom)));
  expect(gap,`${w}px`).toBeGreaterThanOrEqual(4);
 }
});
test('Truyện 18+: bìa không bị che mờ, chỉ hỏi tuổi khi vào truyện',async({page})=>{
 await setup(page,s=>{s.age='18'});
 await page.goto('/#novels');
 const c=page.locator(`a.sc[href="#novel/${S.slug}"] .cover`).first();
 await expect(c.locator('.agb')).toHaveText('18+');
 expect(await c.evaluate(e=>[e.className,...[...e.querySelectorAll('img')].map(i=>getComputedStyle(i).filter)].join(' '))).not.toMatch(/nsfw|blur/);
 await page.goto('/#novel/'+S.slug);
 await expect(page.locator('.agate')).toContainText('18 tuổi');
 await page.locator('.agate .btn.pri').click();
 await expect(page.locator('.tpa2')).toBeVisible();
});
