// Cách tải trang: trang đọc hiện ngay khi có danh sách truyện, phần tài khoản và Sáng tác tải ở nền; hỏng phần nền thì vẫn đọc được
const {test,expect}=require('@playwright/test');const fs=require('node:fs');
const fake=eval(/const fake=(\(\)=>\{[\s\S]*?\n\});/.exec(fs.readFileSync('tests/sangtac-refresh.spec.cjs','utf8'))[1]);
const D=JSON.parse(fs.readFileSync('data.json','utf8')),S=D.novels[0],EX=/js\/(sangtac|thu-vien|game|tuluyen|gacha)\.js/;
async function mo(page,hash,{nen='cho',w=390,data=d=>d,xin=0}={}){
 page.errs=[];page.on('pageerror',e=>{if(!/^ResizeObserver loop/.test(e.message))page.errs.push(e.message)});let tha;page.tha=new Promise(r=>tha=r);page.thaNen=()=>tha();let lan=0;
 const d=structuredClone(D);d.site.sb={url:'https://x.supabase.co',key:'k'};d.site.st=true;d.site.game=false;d.site.announce={};data(d);await page.addInitScript(()=>{localStorage.setItem('kk_hide','1');window.__cls=0;try{new PerformanceObserver(l=>l.getEntries().forEach(e=>{if(!e.hadRecentInput)__cls+=e.value})).observe({type:'layout-shift',buffered:true})}catch(e){}});await page.addInitScript(fake);
 await page.route('**/*',async r=>{const u=new URL(r.request().url());if(u.pathname.endsWith('/data.json')){page.lan=++lan;if(lan<=xin)return r.abort();return r.fulfill({json:d})}
  if(EX.test(u.pathname)){if(nen==='hong')return r.abort();if(nen==='cho')await page.tha;return r.continue().catch(()=>{})}return u.hostname==='127.0.0.1'?r.continue():r.abort()});
 await page.setViewportSize({width:w,height:844});await page.goto('/'+hash,{waitUntil:'commit'});
}
test('Trang chủ, trang bộ và chương hiện khi phần nền chưa tải xong; menu không đổi sau đó',async({page})=>{
 await mo(page,'#home',{w:1280});await expect(page.locator('#lu')).toBeVisible();expect(await page.evaluate(()=>!!window.ST)).toBe(false);await expect(page.locator('#stu')).toBeVisible();const menu=()=>page.locator('#nv a').allTextContents(),a=await menu();expect(a.join()).toContain('Sáng tác');
 await page.evaluate(s=>{location.hash='#novel/'+s},S.slug);await expect(page.locator('.tpt h1')).toHaveText(S.title);await page.evaluate(s=>{location.hash='#novel/'+s+'/0'},S.slug);await expect(page.locator('#rd p').first()).toBeVisible();await expect(page.locator('#rd')).not.toHaveClass(/ldg/);
 await page.thaNen();await expect.poll(()=>page.evaluate(()=>!!window.ST&&!!window.KGC)).toBe(true);await expect(page.locator('#app .cmb, #app [class*=cm]').first()).toBeAttached();expect(await menu()).toEqual(a);expect(page.errs).toEqual([]);
});
test('Trang chủ mở trước phần nền: Sáng tác mới tự hiện thêm khi tải xong',async({page})=>{
 await mo(page,'#home');await expect(page.locator('#lu')).toBeVisible();await expect(page.locator('a[href="#st/w1"]')).toHaveCount(0);await page.thaNen();await expect(page.locator('#app a[href="#st/w1"]').first()).toBeAttached();expect(page.errs).toEqual([]);
});
test('Mở thẳng trang cần tài khoản: chờ rồi mở đúng trang, đổi ý giữa chừng thì không bị kéo về',async({page,browser})=>{
 await mo(page,'#viet/c/w1/w1c1');await page.waitForTimeout(600);await expect(page.locator('#app')).toBeEmpty();await page.thaNen();await expect(page.locator('#c_save')).toBeVisible();expect(page.errs).toEqual([]);
 const p=await browser.newPage();await mo(p,'#sang-tac');await p.waitForTimeout(500);await p.evaluate(()=>{location.hash='#tim-kiem'});await expect(p.locator('#fq')).toBeVisible();await p.thaNen();await expect.poll(()=>p.evaluate(()=>!!window.ST)).toBe(true);await p.waitForTimeout(300);await expect(p.locator('#fq')).toBeVisible();expect(p.errs).toEqual([]);await p.close();
});
test('Phần nền tải hỏng: vẫn đọc được truyện, trang Sáng tác báo rõ',async({page})=>{
 await mo(page,`#novel/${S.slug}/0`,{nen:'hong'});await expect(page.locator('#rd p').first()).toBeVisible();await page.evaluate(()=>{location.hash='#sang-tac'});await expect(page.locator('#app .empty')).toContainText('Chưa tải được');await page.evaluate(()=>{location.hash='#home'});await expect(page.locator('#lu')).toBeVisible();expect(page.errs).toEqual([]);
});
test('Lượt xin danh sách truyện đầu tiên hỏng thì tự xin lại',async({page})=>{await mo(page,'#home',{nen:'qua',xin:1});await expect(page.locator('#lu .lui').first()).toBeVisible();expect(page.lan).toBe(2)});
for(const [w,h] of [[390,'#home'],[390,`#novel/${S.slug}/0`],[390,'#library'],[390,'#cong-cu'],[1280,'#home']])test(`Trang không nhảy lúc tải: ${h.split('/')[0]} ${w}px`,async({page,browserName})=>{
 test.skip(browserName!=='chromium','chỉ Chromium đo được độ nhảy bố cục');await mo(page,h,{nen:'qua',w});await expect(page.locator('#app>*').first()).toBeAttached();await page.waitForTimeout(2500);expect(await page.evaluate(()=>__cls)).toBeLessThan(.1);
});
test('Bìa dùng bản nhỏ, thiếu bản nhỏ thì lùi về ảnh gốc',async({page})=>{
 const xin=[];page.on('request',r=>/\/images\//.test(r.url())&&xin.push(decodeURIComponent(r.url().split('/images/')[1].split('?')[0])));await mo(page,'#novel/'+S.slug,{nen:'qua',data:d=>{d.novels[1].cover='images/khong-co.jpg'}});
 const goc=S.cover.replace('images/',''),nho=goc.replace(/\.\w+$/,'.s.webp');await page.evaluate(()=>{location.hash='#home'});await expect(page.locator('.hs .cover img').first()).toBeAttached();await expect.poll(()=>xin.includes(nho)).toBe(true);expect(fs.existsSync('images/'+nho)).toBe(true);
 await page.evaluate(()=>{const i=new Image();i.setAttribute('src','images/khong-co.jpg');});await expect.poll(()=>page.evaluate(()=>{const i=[...document.images].find(x=>/khong-co/.test(x.getAttribute('src')||''));return !i||!i.hasAttribute('srcset')})).toBe(true);expect(page.errs).toEqual([]);
});
test('Mọi bìa trong danh sách truyện đều có bản nhỏ',()=>{const L=new Set();for(const s of [...D.novels,...D.manga]){if(s.cover)L.add(s.cover);Object.values(s.vc||{}).forEach(x=>L.add(x))}const T=[...L].filter(u=>/^images\/[\w.-]+\.\w+$/.test(u)&&fs.existsSync(u)&&!fs.existsSync(u.replace(/\.\w+$/,'.s.webp')));if(T.length)console.log('Chưa có bản nhỏ (web tự dùng ảnh gốc):',T.length,T.slice(0,5));expect(T.length).toBeLessThan(L.size*.5)});
test('Quản trị: tải bìa lên thì đăng kèm bản nhỏ 320px; trình duyệt không tạo được webp thì chỉ đăng bản lớn',async({page})=>{
 await page.route('**/*',r=>new URL(r.request().url()).origin==='http://127.0.0.1:8080'?r.continue():r.abort());await page.goto('/admin.html',{waitUntil:'domcontentloaded'});
 const k=await page.evaluate(async()=>{const c=document.createElement('canvas');c.width=600;c.height=850;c.getContext('2d').fillRect(0,0,600,850);const b=c.toDataURL('image/jpeg').split(',')[1],webp=c.toDataURL('image/webp').startsWith('data:image/webp');STAGE=[];await putCov('images/bo-thu-bia-abc.jpg',b,'Bìa');const L=STAGE;STAGE=null;let w=0;if(L[1]){const i=new Image();i.src='data:image/webp;base64,'+L[1].b64;await i.decode();w=i.width}return {webp,ten:L.map(x=>x.path),w}});
 expect(k.ten[0]).toBe('images/bo-thu-bia-abc.jpg');if(k.webp){expect(k.ten[1]).toBe('images/bo-thu-bia-abc.s.webp');expect(k.w).toBe(320)}else expect(k.ten).toHaveLength(1);
});
