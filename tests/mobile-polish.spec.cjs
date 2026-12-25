const {test,expect}=require('@playwright/test');
const D=JSON.parse(require('node:fs').readFileSync('data.json','utf8'));
const vols=s=>[...new Set(s.chapters.map(c=>(c.vol||'').trim()).filter(Boolean))];
const S=D.novels.find(s=>vols(s).length>4&&s.chapters.every(c=>(c.vol||'').trim()));
const setup=async(page,seed={})=>{
 const d=structuredClone(D);d.site.sb=null;d.site.game=false;d.novels.find(s=>s.slug===S.slug).age='0';
 await page.addInitScript(o=>{localStorage.setItem('kk_hide','1');for(const k in o)localStorage.setItem(k,o[k])},seed);
 await page.route('**/*',r=>{const u=new URL(r.request().url());
  if(u.pathname.endsWith('/data.json'))return r.fulfill({contentType:'application/json',body:JSON.stringify(d)});
  return u.hostname==='127.0.0.1'||u.hostname==='localhost'?r.continue():r.abort()});
};
const over=p=>p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
test('Danh sách chương điện thoại: chỉ mở tập đang đọc, chạm để mở tập khác, tìm vẫn thấy hết',async({page})=>{
 const v=vols(S)[2],i=S.chapters.findIndex(c=>c.vol.trim()===v);
 await setup(page,{['novel:'+S.slug]:String(i)});await page.setViewportSize({width:390,height:880});await page.goto('/#novel/'+S.slug);
 const open=page.locator('.vblk:not(.fold)');await expect(open).toHaveCount(1);await expect(open.locator('.vhd b')).toHaveText(v);
 await expect(page.locator('a.ch.cur')).toBeVisible();
 const first=page.locator('.vblk').first();await expect(first.locator('a.ch').first()).toBeHidden();
 await first.locator('.vtg').click();await expect(first.locator('.vtg')).toHaveAttribute('aria-expanded','true');await expect(first.locator('a.ch').last()).toBeVisible();
 await first.locator('.vtg').click();await expect(first.locator('a.ch').first()).toBeHidden();
 await page.locator('#cq').fill(vols(S)[3]);await expect(page.locator('.vblk.fold')).toHaveCount(0);
 await page.locator('#cq').fill('');await page.locator('#cx').click();await expect(page.locator('.vblk.fold')).toHaveCount(0);
 expect(await over(page)).toBeLessThanOrEqual(0);
});
test('Danh sách chương máy tính: mọi tập vẫn mở sẵn',async({page})=>{
 await setup(page);await page.setViewportSize({width:1280,height:880});await page.goto('/#novel/'+S.slug);
 const b=page.locator('.vblk');await expect(b.first()).toBeVisible();
 expect(await b.evaluateAll(L=>L.every(e=>e.querySelector('a.ch').offsetHeight>0))).toBe(true);await expect(page.locator('.vtg').first()).toBeHidden();
});
test('Trang Tìm truyện điện thoại: thấy truyện ngay, bộ lọc gập, xóa được bộ lọc',async({page})=>{
 await setup(page);await page.setViewportSize({width:390,height:880});await page.goto('/#tim-kiem');
 const c=page.locator('#fres .sc');await expect(c.first()).toBeVisible();expect((await c.first().boundingBox()).y).toBeLessThan(420);
 const y=await c.evaluateAll(L=>L.slice(0,3).map(e=>Math.round(e.getBoundingClientRect().top)));expect(new Set(y).size).toBe(1);
 await expect(page.locator('#fsmore')).toBeHidden();await page.locator('#fso').click();
 await page.locator('.fc[data-f="k"][data-v="wn"]').click();await expect(page.locator('#fson')).toHaveText('1');
 await page.locator('.frm').click();await expect(page.locator('#fson')).toBeHidden();await expect(page.locator('.frm')).toHaveCount(0);
 expect(await over(page)).toBeLessThanOrEqual(0);
});
test('Trang chủ điện thoại: kệ giới thiệu bộ khác khung đầu trang, Đọc tiếp một bộ rộng hết hàng, thông báo không cắt chữ',async({page})=>{
 await setup(page,{['novel:'+S.slug]:'1'});await page.setViewportSize({width:390,height:880});await page.goto('/#home');
 await expect(page.locator('.hs').first()).toBeAttached();
 const m=await page.evaluate(()=>({hero:document.querySelector('.hs .book').getAttribute('href'),shelf:[...document.querySelectorAll('.fsh-p .fsc')].map(a=>a.getAttribute('href')),
  w:document.querySelector('.shelf>.rcs>.sc').offsetWidth,ann:[...document.querySelectorAll('.ntc-home .ntc-t')].every(e=>e.scrollWidth<=e.clientWidth+1)}));
 expect(m.shelf).not.toContain(m.hero);expect(m.w).toBeGreaterThan(340);expect(m.ann).toBe(true);expect(await over(page)).toBeLessThanOrEqual(0);
});
