const {test,expect}=require('@playwright/test');
const D=JSON.parse(require('node:fs').readFileSync('data.json','utf8'));
/* Kho Kenrori-Upscaler được thay bằng bản giả: ở đây chỉ kiểm tra phần gắn vào web */
const STUB=`window.KUpscaler={mount(el,o){window.__up=[];el.innerHTML='<p id="upok">'+o.base+'</p><button id="upsend">'+o.sendLabel+'</button>';el.querySelector('button').onclick=()=>o.onSend(window.__up[0],'gui-2x.png');return{open(f){window.__up.push(f);el.querySelector('p').dataset.f=f.name},dispose(){window.__gone=(window.__gone||0)+1}}}}`;
const open=async(page,hash,width,up=true)=>{
 const d=structuredClone(D);d.site.sb=null;d.site.game=false;const out=[];
 await page.addInitScript(()=>localStorage.setItem('kk_hide','1'));
 await page.route('**/*',r=>{const q=r.request(),u=new URL(q.url());
  if(u.pathname.includes('/Kenrori-Upscaler/')){out.push(u.pathname);if(!up)return r.abort();return r.fulfill({contentType:u.pathname.endsWith('.css')?'text/css':'text/javascript',body:u.pathname.endsWith('ui.js')?STUB:''})}
  if(u.pathname.endsWith('/data.json'))return r.fulfill({contentType:'application/json',body:JSON.stringify(d)});
  if(q.method()!=='GET')out.push(q.method()+u.href);
  return ['127.0.0.1','localhost',''].includes(u.hostname)?r.continue():r.abort()});
 await page.setViewportSize({width,height:880});await page.goto('/'+hash);return out;
};
const over=p=>p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
const make=(page,L)=>page.evaluate(async L=>{const o=[];for(const [name,type,w,h,clear] of L){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');if(!clear)for(let i=0;i<400;i++){x.fillStyle='hsl('+i*37%360+' 70% '+(20+i%60)+'%)';x.fillRect(i*53%w,i*29%h,w/6,h/6)}else{x.fillStyle='red';x.fillRect(0,0,w/2,h)}
 const b=await new Promise(r=>c.toBlob(r,type,1));o.push({name,mimeType:type,b64:await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result.split(',')[1]);f.readAsDataURL(b)})})}return o},L).then(L=>L.map(f=>({name:f.name,mimeType:f.mimeType,buffer:Buffer.from(f.b64,'base64')})));
for(const w of [320,1280])test(`Công cụ ${w}px: có trong menu, mở được từng công cụ`,async({page})=>{
 await open(page,'#cong-cu',w);await expect(page.locator('.bc-c')).toHaveCount(3);await expect(page).toHaveTitle(/^Công cụ/);
 await expect(page.locator('#nv a[data-k="cong-cu"]')).toHaveClass(/on/);await expect(page.locator('#nv a[data-k="cong-cu"]')).toHaveText('Công cụ');await expect(page.locator('#nv a[data-k="dich"]')).toHaveText('Dịch truyện');expect(await over(page)).toBeLessThanOrEqual(0);
 await page.getByRole('link',{name:'Nén và đổi định dạng ảnh'}).click();await expect(page.locator('.bc-z')).toBeVisible();expect(await over(page)).toBeLessThanOrEqual(0);
 await page.locator('.bc-b').click();await expect(page.locator('.bc-g')).toBeVisible();
 for(const i of await page.locator('.bc-c img').all())await expect.poll(()=>i.evaluate(e=>e.complete&&e.naturalWidth>0)).toBe(true);
 await page.getByRole('link',{name:'Dịch truyện'}).last().click();await expect(page.locator('.ktr-top h1')).toHaveText('Dịch truyện');await page.locator('.ktr-back').click();await expect(page.locator('.bc-g')).toBeVisible();
});
test('Công cụ: chữ lớn 320px không tràn, đang dịch dở thì mời dịch tiếp, tên bộ không chèn được mã',async({page})=>{
 await page.addInitScript(()=>{localStorage.setItem('kd_pjs',JSON.stringify([{id:'a',name:'<img src=x onerror=window.__x=1> tập 3',d:5,t:12}]));localStorage.setItem('kd_pj','a')});
 await open(page,'#cong-cu',320);await page.addStyleTag({content:'html{font-size:22px!important}'});
 await expect(page.locator('.bc-go2')).toContainText('5/12 chương');await expect(page.locator('.bc-go2 img')).toHaveCount(0);await expect(page.locator('.big')).toContainText('Dịch tiếp');
 expect(await over(page)).toBeLessThanOrEqual(0);expect(await page.evaluate(()=>window.__x)).toBeUndefined();
});
test('Công cụ: chọn ảnh ngay ở trang chung là vào thẳng công cụ',async({page})=>{
 await open(page,'#cong-cu',390);const F=await make(page,[['a.png','image/png',300,200],['b.png','image/png',200,300]]);
 await page.locator('[data-id="nen-anh"] input').setInputFiles(F);await expect(page).toHaveURL(/#cong-cu\/nen-anh$/);await expect(page.locator('.bc-l li')).toHaveCount(2);
 await page.locator('.bc-b').click();await page.locator('[data-id="phong-anh"] input').setInputFiles(F[0]);await expect(page.locator('#upok')).toHaveAttribute('data-f','a.png');
});
test('Nén ảnh: đổi định dạng, thu nhỏ, bỏ tệp lạ, tải ZIP không trùng tên, không gửi gì lên mạng',async({page})=>{
 const out=await open(page,'#cong-cu/nen-anh',390);const inp=page.locator('.bc-d input'),go=page.locator('.bc-go');
 const F=await make(page,[['a.png','image/png',900,600],['a.jpg','image/jpeg',500,700]]);
 await inp.setInputFiles([...F,{name:'x.txt',mimeType:'text/plain',buffer:Buffer.from('x')}]);
 await expect(page.locator('.bc-x')).toContainText('Bỏ qua 1 tệp');await expect(go).toBeEnabled({timeout:20000});
 await page.locator('[data-f="image/jpeg"]').click();await page.locator('#kt_m').selectOption('800');await page.locator('#kt_q').fill('60');
 await expect(page.locator('.bc-r small').first()).toContainText('800 × 533');await expect(go).toBeEnabled({timeout:20000});await expect(page.locator('.bc-r>b').first()).toHaveText('a.jpg');
 const [d]=await Promise.all([page.waitForEvent('download'),go.click()]);expect(d.suggestedFilename()).toBe('kenrori-anh.zip');
 const z=require('node:fs').readFileSync(await d.path());const s=z.toString('latin1');expect(z.readUInt32LE(0)).toBe(0x04034b50);expect(s).toContain('a.jpg');expect(s).toContain('a (2).jpg');
 expect(await over(page)).toBeLessThanOrEqual(0);expect(out).toEqual([]);
 await page.locator('.bc-l [data-a="rm"]').first().click();await expect(page.locator('.bc-l li')).toHaveCount(1);await expect(go).toContainText('Tải ảnh');
 await page.locator('.bc-clr').click();await expect(page.locator('.bc-l li')).toHaveCount(0);await expect(go).toBeDisabled();
});
test('Nén ảnh: nền trong suốt thành nền trắng khi đổi sang JPG, ảnh hỏng báo lỗi riêng',async({page})=>{
 await open(page,'#cong-cu/nen-anh',1280);const F=await make(page,[['clear.png','image/png',40,40,true]]);await page.locator('[data-f="image/jpeg"]').click();
 await page.locator('.bc-d input').setInputFiles([...F,{name:'hong.png',mimeType:'image/png',buffer:Buffer.from('hong')}]);
 await expect(page.locator('.bc-r .bad')).toHaveText('Không mở được ảnh này');await expect(page.locator('.bc-go')).toBeEnabled();
 const px=await page.evaluate(async()=>{const b=await(await fetch(document.querySelector('.bc-l a').href)).blob(),m=await createImageBitmap(b),c=document.createElement('canvas');c.width=c.height=40;const x=c.getContext('2d');x.drawImage(m,0,0);return [b.type,...x.getImageData(35,20,1,1).data]});
 expect(px[0]).toBe('image/jpeg');expect(Math.min(px[1],px[2],px[3])).toBeGreaterThan(245);
});
test('Hai công cụ chuyển ảnh cho nhau và dọn dẹp khi rời trang',async({page})=>{
 await open(page,'#cong-cu/nen-anh',390);await page.locator('.bc-d input').setInputFiles(await make(page,[['anh.png','image/png',200,200]]));
 await page.locator('[data-a="up"]').click();await expect(page.locator('#upok')).toHaveAttribute('data-f','anh.webp');await expect(page.locator('#upok')).toHaveText('https://kenrori.github.io/Kenrori-Upscaler/');
 await page.locator('#upsend').click();await expect(page.locator('.bc-l li')).toHaveCount(1);await expect(page.locator('.bc-r>b')).toHaveText('gui-2x.webp');expect(await page.evaluate(()=>window.__gone)).toBe(1);
});
test('Công cụ phóng ảnh không tải được thì báo và cho thử lại',async({page})=>{
 await open(page,'#cong-cu/phong-anh',390,false);await expect(page.locator('.bc-e')).toContainText('Chưa mở được');
 await page.unroute('**/*');await page.route('**/Kenrori-Upscaler/**',r=>r.fulfill({contentType:'text/javascript',body:r.request().url().endsWith('ui.js')?STUB:''}));
 await page.locator('.bc-e button').click();await expect(page.locator('#upok')).toBeVisible();
});
for(const [w,big] of [[320],[320,1],[341],[360],[390],[430],[768],[1101],[1241],[1280],[1440],[1920]]) test('Công cụ: tranh cuốn sách '+w+'px'+(big?' chữ lớn':'')+' không đè tên công cụ, câu mẫu nằm trọn trong trang',async({page})=>{
 await open(page,'#cong-cu',w);await expect(page.locator('.bc-ki')).toBeVisible();if(big)await page.addStyleTag({content:'html{font-size:22px!important}'});await page.waitForTimeout(1900);
 const bad=await page.evaluate(()=>{const R=e=>e.getBoundingClientRect(),hit=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1,card=R(document.querySelector('.big')),t=[...document.querySelectorAll('.big h2 a,.big .btn')].map(R),book=document.querySelector('.bc-a.tr'),out=[];
  if(book.checkVisibility()){if(t.some(x=>hit(x,R(book))))out.push('sách đè chữ');const B=R(book);for(const s of book.querySelectorAll('span')){if(!s.checkVisibility())continue;const g=document.createRange();g.selectNodeContents(s);const q=g.getBoundingClientRect();if(q.left<B.left+8||q.right>B.right-8||q.bottom>card.bottom-4||q.top<B.top+20)out.push('chữ tràn trang: '+s.textContent)}
   const [a,b]=[...book.children].map(d=>{const g=document.createRange();g.selectNodeContents(d);return g.getBoundingClientRect()});if(hit(a,b))out.push('hai trang chồng nhau')}
  for(const f of document.querySelectorAll('.bc-fly'))for(const a of f.getAnimations()){a.pause();for(let k=0;k<5500;k+=550){a.currentTime=k;if(t.some(x=>hit(x,R(f)))){out.push('bướm đè chữ '+f.getAttribute('class')+' '+k);break}}}return out});
 expect(bad).toEqual([]);expect(await over(page)).toBeLessThanOrEqual(0);
});
