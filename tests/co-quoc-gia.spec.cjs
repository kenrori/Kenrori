// Lá cờ cạnh tên nước: đầu trang truyện, phần thông tin, bộ lọc ở danh sách và ở trang Tìm
const {test,expect}=require('@playwright/test');
const D=JSON.parse(require('node:fs').readFileSync('data.json','utf8'));
const S=D.novels.find(s=>(s.chapters||[]).length&&!+s.age&&!(s.genres||[]).includes('18+'));
const open=async(page,hash,country,width)=>{
 const d=structuredClone(D);d.site.sb=null;d.site.announce=null;d.novels=[{...S,country,format:'Web Novel',age:''},{...S,slug:'bo-khac',title:'Bộ Khác',country:'other',format:'Web Novel',age:''}];d.manga=[];
 await page.addInitScript(()=>localStorage.setItem('kk_hide','1'));
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.pathname.endsWith('/data.json'))return r.fulfill({contentType:'application/json',body:JSON.stringify(d)});return ['127.0.0.1','localhost'].includes(u.hostname)?r.continue():r.abort()});
 await page.setViewportSize({width,height:880});await page.goto('/'+hash);
};
for(const w of [360,1280])test(`Cờ quốc gia ${w}px: hiện ở trang truyện và bộ lọc, lọc vẫn chạy`,async({page})=>{
 await open(page,'#novel/'+S.slug,'cn',w);
 const h=page.locator('.hfm .hct').first();await expect(h).toHaveText('Trung Quốc');await expect(h.locator('svg.flg')).toBeVisible();
 const f=await h.locator('svg.flg').boundingBox(),t=await h.boundingBox();expect(Math.round(f.width)).toBe(21);expect(Math.abs(f.y+f.height/2-t.y-t.height/2)).toBeLessThan(1.5);
 await expect(page.locator('.tpx svg.flg')).toHaveCount(1);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
 await page.goto('/#webnovel');if(w<800)await page.locator('#fpo').click();
 const c=page.locator('#fpr-c .fpc');await expect(c).toHaveCount(2);await expect(c.filter({hasText:'Trung Quốc'}).locator('svg.flg')).toBeVisible();await expect(c.filter({hasText:'Khác'}).locator('svg.flg')).toHaveCount(0);
 await expect(page.locator('#fpr-st .flg, #fpr-g .flg')).toHaveCount(0);
 await c.filter({hasText:'Trung Quốc'}).locator('svg.flg').click();await expect(page.locator('#fpn')).toContainText('1');await expect(c.filter({hasText:'Trung Quốc'})).toHaveAttribute('aria-pressed','true');
 await page.goto('/#tim-kiem');if(w<800)await page.locator('#fso').click();
 const b=page.locator('.fc[data-f="c"][data-v="cn"]');await b.locator('svg.flg').click();await expect(b).toHaveClass(/on/);
});
test('Cờ quốc gia: đủ bảy nước, tên nước không đổi',async({page})=>{
 await open(page,'#home','jp',1280);
 expect(await page.evaluate(()=>CTRY.map(([c,n])=>{const x=document.createElement('div');x.innerHTML=ctryHtml(c);return [x.textContent===n,x.querySelectorAll('svg.flg[aria-hidden]').length,x.querySelectorAll('[id]').length].join()}))).toEqual([...Array(7).fill('true,1,0'),'true,0,0']);
});
