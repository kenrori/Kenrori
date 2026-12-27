// Dán ảnh (Ctrl+V) vào đúng chỗ con trỏ ở Sáng tác, Blog và ô nội dung chương trong trang quản trị
const {test,expect}=require('./khung.cjs');const fs=require('node:fs');
const fake=eval(/const fake=(\(\)=>\{[\s\S]*?\n\});/.exec(fs.readFileSync('tests/sangtac-refresh.spec.cjs','utf8'))[1]);
const D=JSON.parse(fs.readFileSync('data.json','utf8'));
/* Kho ảnh giả: ghi lại ảnh tải lên và nội dung được lưu; window.__cho giữ việc tải, window.__hong làm hỏng */
const kho=()=>{window.UPS=[];window.LUU=[];const cc=window.supabase.createClient;window.supabase.createClient=(...a)=>{const c=cc(...a),from=c.from;
 c.storage={from:()=>({upload:async(p,b)=>{UPS.push([p,b.type,b.size]);if(window.__cho)await window.__cho;return window.__hong?{error:{message:'mạng hỏng'}}:{}},getPublicUrl:p=>({data:{publicUrl:'https://x.supabase.co/storage/v1/object/public/covers/'+p}}),remove:async()=>({})})};
 c.from=t=>{const q=from(t);return new Proxy(q,{get:(o,k)=>k==='update'||k==='insert'?r=>{LUU.push([t,r]);return o[k](r)}:o[k]})};return c}};
const open=async(page,hash)=>{const d=structuredClone(D);d.site.sb={url:'https://x.supabase.co',key:'k'};d.site.game=false;d.site.blog=true;page.errs=[];page.on('pageerror',e=>page.errs.push(e.message));
 await page.addInitScript(()=>localStorage.setItem('kk_hide','1'));await page.addInitScript(fake);await page.addInitScript(kho);
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.pathname.endsWith('/data.json'))return r.fulfill({json:d});if(u.hostname==='x.supabase.co')return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="60" height="40"/>'});return u.hostname==='127.0.0.1'?r.continue():r.abort()});
 await page.setViewportSize({width:1280,height:800});await page.goto('/'+hash);await expect(page.locator('.kwrite')).toBeVisible({timeout:15000})};
/* Dán y như trình duyệt đưa vào: n tệp ảnh, kèm html và chữ nếu có. sel: phần tử nhận phím */
const dan=(page,sel,{n=1,html='',text='',type='image/png'}={})=>page.evaluate(async([sel,n,html,text,type])=>{
 const c=document.createElement('canvas');c.width=60;c.height=40;c.getContext('2d').fillRect(5,5,30,20);const b=await new Promise(z=>c.toBlob(z,'image/png')),dt=new DataTransfer();
 for(let i=0;i<n;i++)dt.items.add(new File([b],`image${i||''}.png`,{type}));if(html)dt.setData('text/html',html);if(text)dt.setData('text/plain',text);
 const e=new Event('paste',{bubbles:true,cancelable:true});Object.defineProperty(e,'clipboardData',{value:dt});(sel?document.querySelector(sel):document.body).dispatchEvent(e);return e.defaultPrevented},[sel,n,html,text,type]);
const viet=async(page,dong)=>{await page.locator('.kwrite').click();await page.keyboard.press('ControlOrMeta+a');await page.keyboard.press('Delete');for(const [i,d] of dong.entries()){if(i)await page.keyboard.press('Enter');await page.keyboard.type(d)}};
const cuoiDong=(page,chu)=>page.evaluate(chu=>{const p=[...document.querySelectorAll('.kwrite>p')].find(x=>x.textContent===chu),r=document.createRange();r.selectNodeContents(p);r.collapse(false);const s=getSelection();document.querySelector('.kwrite').focus();s.removeAllRanges();s.addRange(r)},chu);
// Thứ tự các khối trong khung soạn, bỏ dòng trống
const khoi=page=>page.evaluate(()=>[...document.querySelectorAll('.kwrite>*')].map(x=>x.querySelector('img')?'ẢNH':x.textContent.trim()).filter(Boolean));
const WEB=/^https:\/\/x\.supabase\.co\/storage\/v1\/object\/public\/covers\//,srcs=page=>page.locator('.kwrite img').evaluateAll(L=>L.map(x=>x.getAttribute('src')));
for(const [ten,hash,nut] of [['Sáng tác','#viet/c/w1/w1c1','#c_save'],['Blog','#blog/viet','#b_save']]){
 test(`${ten}: chép ảnh từ trang web (có kèm HTML) rồi dán thì ảnh vào ngay sau dòng có con trỏ`,async({page})=>{
  await open(page,hash);await viet(page,['Đoạn một.','Đoạn hai.','Đoạn ba.']);await cuoiDong(page,'Đoạn một.');
  await page.evaluate(()=>{window.__cho=new Promise(z=>window.__xong=z)});
  expect(await dan(page,'.kwrite',{html:'<meta charset="utf-8"><img src="http://trang-khac.vi-du/a.png" alt="ảnh">'})).toBe(true);
  // hiện ngay, chưa cần tải xong
  await expect(page.locator('.kwrite figure.kup img')).toHaveCount(1);expect(await khoi(page)).toEqual(['Đoạn một.','ẢNH','Đoạn hai.','Đoạn ba.']);expect((await srcs(page))[0]).toMatch(/^blob:/);
  // gõ tiếp ở chỗ khác trong lúc chờ
  await cuoiDong(page,'Đoạn ba.');await page.keyboard.type(' Viết thêm.');await page.evaluate(()=>{window.__xong();window.__cho=null});
  await expect(page.locator('.kwrite figure.kup')).toHaveCount(0);expect((await srcs(page))[0]).toMatch(WEB);expect(await khoi(page)).toEqual(['Đoạn một.','ẢNH','Đoạn hai.','Đoạn ba. Viết thêm.']);expect(await page.evaluate(()=>UPS.length)).toBe(1);expect(page.errs).toEqual([]);
 });
 test(`${ten}: bấm Lưu lúc ảnh đang tải thì chờ xong mới lưu, bài có đủ ảnh`,async({page})=>{
  await open(page,hash);await viet(page,['Mở bài.']);if(nut==='#b_save')await page.locator('#b_t').fill('Bài có ảnh');await cuoiDong(page,'Mở bài.');
  await page.evaluate(()=>{window.__cho=new Promise(z=>window.__xong=z)});await dan(page,'.kwrite',{n:2});await expect(page.locator('.kwrite figure.kup')).toHaveCount(2);
  await page.locator(nut).click();await expect(page.locator(nut==='#c_save'?'#c_err':'#b_err')).toContainText('Đang tải nốt ảnh');await page.waitForTimeout(300);expect(await page.evaluate(()=>LUU.length)).toBe(0);
  await page.evaluate(()=>{window.__xong();window.__cho=null});await expect.poll(()=>page.evaluate(()=>LUU.length)).toBe(1);
  const nd=await page.evaluate(()=>LUU[0][1].content);expect(nd.match(/<img src="https:\/\/x\.supabase\.co\/storage/g)).toHaveLength(2);expect(nd).not.toContain('blob:');expect(nd).not.toMatch(/kup|kerr/);
 });
}
test('Xóa hết bài rồi gõ lại không mất chữ đầu, vẫn chia đoạn và dán ảnh đúng chỗ',async({page})=>{
 await open(page,'#viet/c/w1/w1c1');const dong=()=>page.evaluate(()=>[...document.querySelector('.kwrite').childNodes].map(x=>[x.nodeName,x.textContent]));
 await viet(page,['Mot hai.','Ba bon.']);expect(await dong()).toEqual([['P','Mot hai.'],['P','Ba bon.']]);
 // khung rỗng không có đoạn nào, như Firefox để lại sau khi xóa hết: chạy ở cả ba trình duyệt
 for(const rong of ['','<br>']){await page.evaluate(h=>{const e=document.querySelector('.kwrite');e.innerHTML=h;e.focus();getSelection().collapse(e,0)},rong);await page.keyboard.type('Nam sau.');await page.keyboard.press('Enter');await page.keyboard.type('Bay tam.');expect(await dong()).toEqual([['P','Nam sau.'],['P','Bay tam.']])}
 await cuoiDong(page,'Nam sau.');await dan(page,'.kwrite');await expect(page.locator('.kwrite figure.kimg')).toHaveCount(1);expect(await khoi(page)).toEqual(['Nam sau.','ẢNH','Bay tam.']);expect(page.errs).toEqual([]);
});
test('Ảnh tải hỏng: không lưu thiếu, tải lại được ngay trên ảnh',async({page})=>{
 await open(page,'#viet/c/w1/w1c1');await viet(page,['Mở bài.']);await page.evaluate(()=>{window.__hong=true});await dan(page,'.kwrite');
 await expect(page.locator('.kwrite figure.kerr')).toHaveCount(1);await page.locator('#c_save').click();await expect(page.locator('#c_err')).toContainText('1 ảnh chưa tải lên được');expect(await page.evaluate(()=>LUU.length)).toBe(0);
 await page.evaluate(()=>{window.__hong=false});await page.locator('.kwrite figure.kerr').click();await page.locator('.kimgbar [data-im="re"]').click();await expect(page.locator('.kwrite figure.kerr')).toHaveCount(0);await expect.poll(()=>srcs(page)).toEqual([expect.stringMatching(WEB)]);
 await page.locator('.kwrite figure.kimg').click();await expect(page.locator('.kimgbar')).toBeVisible();await expect(page.locator('.kimgbar [data-im="re"]')).toBeHidden();
 await page.locator('#c_save').click();await expect.poll(()=>page.evaluate(()=>LUU.length)).toBe(1);expect(await page.evaluate(()=>LUU[0][1].content)).toContain('/storage/v1/object/public/covers/');
});
test('Con trỏ không nằm trong khung: dán sau ảnh đang chọn, chưa bấm vào khung thì dán ở cuối, ô nhập khác không bị ảnh hưởng',async({page})=>{
 await open(page,'#viet/c/w1/w1c1');await viet(page,['Một.','Hai.']);await cuoiDong(page,'Một.');await dan(page,'.kwrite');await expect(page.locator('.kwrite figure.kimg')).toHaveCount(1);
 await page.locator('.kwrite figure.kimg').click();await dan(page,null);await expect(page.locator('.kwrite figure.kimg')).toHaveCount(2);expect(await khoi(page)).toEqual(['Một.','ẢNH','ẢNH','Hai.']);
 expect(await dan(page,'#c_t')).toBe(false);await expect(page.locator('.kwrite figure.kimg')).toHaveCount(2);
 await page.reload();await expect(page.locator('.kwrite')).toBeVisible();const truoc=(await khoi(page)).length;await dan(page,null);await expect(page.locator('.kwrite figure.kimg')).toHaveCount(1);const k=await khoi(page);expect(k).toHaveLength(truoc+1);expect(k.at(-1)).toBe('ẢNH');expect(page.errs).toEqual([]);
});
test('Dán chữ có kèm ảnh chụp vùng chọn (Word, Excel) vẫn ra chữ; ảnh nằm trên máy thì báo rõ',async({page})=>{
 await open(page,'#viet/c/w1/w1c1');await viet(page,['Mở.']);
 await dan(page,'.kwrite',{html:'<p><b>Câu chép</b> từ Word</p><img src="file:///C:/tam/a.png">',text:'Câu chép từ Word'});
 await expect(page.locator('.kwrite')).toContainText('Câu chép từ Word');await expect(page.locator('.kwrite img')).toHaveCount(0);await expect(page.locator('#toast, .toast').first()).toContainText('1 ảnh trong phần vừa dán nằm trên máy');expect(await page.evaluate(()=>UPS.length)).toBe(0);
});
test('Bộ nhớ tạm thật của Chromium: Ctrl+V ảnh kèm HTML, Ctrl+Z bỏ ảnh, Ctrl+Y đưa lại đúng địa chỉ trên web',async({page,context,browserName})=>{
 test.skip(browserName!=='chromium','chỉ Chromium cho kiểm thử ghi ảnh vào bộ nhớ tạm');
 await context.grantPermissions(['clipboard-read','clipboard-write']);await open(page,'#viet/c/w1/w1c1');await viet(page,['Đầu.','Cuối.']);await cuoiDong(page,'Đầu.');
 await page.evaluate(async()=>{const c=document.createElement('canvas');c.width=60;c.height=40;c.getContext('2d').fillRect(0,0,60,40);const b=await new Promise(z=>c.toBlob(z,'image/png'));await navigator.clipboard.write([new ClipboardItem({'image/png':b,'text/html':new Blob(['<img src="https://trang-khac.vi-du/a.png">'],{type:'text/html'})})])});
 await page.keyboard.press('Control+v');await expect.poll(()=>srcs(page)).toEqual([expect.stringMatching(WEB)]);expect(await khoi(page)).toEqual(['Đầu.','ẢNH','Cuối.']);
 await page.keyboard.press('Control+z');await expect(page.locator('.kwrite img')).toHaveCount(0);await page.keyboard.press('Control+y');await expect.poll(()=>srcs(page)).toEqual([expect.stringMatching(WEB)]);
});
/* ---------- Trang quản trị ---------- */
const DATA={novels:[{slug:'bo-thu',title:'Bộ truyện thử',format:'Light Novel',cover:'',desc:'',genres:[],chapters:[{t:'Chương 1',file:'content/bo-thu/1.txt',vol:'',date:'2026-12-01',words:12}]}],manga:[],tips:[],links:[],videos:[],projects:[],site:{},rev:1};
const admin=async page=>{page.errs=[];page.gui=[];page.on('pageerror',e=>{if(!/^ResizeObserver loop/.test(e.message))page.errs.push(e.message)});page.on('dialog',d=>d.accept());await page.setViewportSize({width:1280,height:800});
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname!=='127.0.0.1')return r.abort();if(u.pathname!=='/fake-gh')return r.continue();const b=r.request().postDataJSON();
  if(b.a==='batch'){page.gui.push(...b.files.map(f=>f.path));const xong=()=>page.hong?r.fulfill({status:500,json:{message:'kho đang bận'}}):r.fulfill({json:{ok:true}});return page.cho?page.cho.then(xong):xong()}
  if(b.a!=='get')return r.fulfill({status:403,json:{message:'không ghi trong kiểm thử'}});const p=decodeURIComponent(b.p),t=/data\.json/.test(p)?JSON.stringify(DATA):/content\//.test(p)?'Đoạn một.\n\nĐoạn hai.\n\nĐoạn ba.':/nojekyll/.test(p)?'x':null;
  if(t==null)return r.fulfill({status:404,json:{message:'Not Found'}});return /raw/.test(b.h||'')?r.fulfill({body:t,contentType:'text/plain; charset=utf-8'}):r.fulfill({json:{sha:'x',encoding:'base64',content:Buffer.from(t).toString('base64')}})});
 await page.goto('/admin.html',{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{sessionPin='123456';await connect({acct:true,uid:'u1',u:'a',r:'b',b:'main',sb:{auth:{getSession:async()=>({data:{session:{access_token:'x'}}})}},fn:'/fake-gh',key:'',who:'An',only:new Set(['bo-thu'])});wsOpen('novels',0)});
 await page.locator('#ws_list [data-wed]').first().evaluate(b=>b.click());await expect(page.locator('#e_text')).toHaveValue(/Đoạn ba/)};
const tro=(page,sau)=>page.locator('#e_text').evaluate((t,sau)=>{const i=t.value.indexOf(sau)+sau.length;t.focus();t.setSelectionRange(i,i)},sau);
test('Sửa chương trong trang quản trị: dán ảnh vào đúng chỗ con trỏ, gõ tiếp lúc chờ vẫn đúng chỗ, Ctrl+Z bỏ được',async({page,browserName})=>{
 await admin(page);await tro(page,'Đoạn một.');let xong;page.cho=new Promise(z=>xong=z);expect(await dan(page,'#e_text',{html:'<img src="https://trang-khac.vi-du/a.png">'})).toBe(true);
 await expect.poll(()=>page.gui.length).toBe(1);await tro(page,'Đoạn ba.');await page.keyboard.type(' Thêm chữ.');await page.locator('#e_text').evaluate(t=>{t.setSelectionRange(0,0)});await page.keyboard.type('Đầu trang. ');xong();
 await expect(page.locator('#e_text')).toHaveValue(/^Đầu trang\. Đoạn một\.\n\[img:novels\/bo-thu\/img\/[\w-]+\.\w+\]\n\nĐoạn hai\.\n\nĐoạn ba\. Thêm chữ\.$/);expect(page.gui[0]).toMatch(/^novels\/bo-thu\/img\/[\w-]+\.(webp|png|jpg)$/);
 expect(await page.locator('#e_text').evaluate(t=>t.selectionStart)).toBe('Đầu trang. '.length);
 await page.locator('#e_pv').evaluate(b=>b.click());await expect(page.locator('#pv_c figure img')).toHaveAttribute('src',/^blob:/);await page.locator('#pv_x').evaluate(b=>b.click());
 if(browserName==='chromium'){await page.locator('#e_text').focus();await page.keyboard.press('Control+z');await expect(page.locator('#e_text')).not.toHaveValue(/\[img:/)}
 expect(page.errs).toEqual([]);
});
test('Trang quản trị: tải ảnh hỏng thì không chèn dòng ảnh chết; có chữ kèm theo thì vẫn dán chữ',async({page})=>{
 await admin(page);await tro(page,'Đoạn hai.');page.hong=true;await dan(page,'#e_text');await expect(page.locator('#log')).toContainText('kho đang bận');await expect(page.locator('#e_text')).not.toHaveValue(/\[img:/);
 page.hong=false;await dan(page,'#e_text',{n:2});await expect(page.locator('#e_text')).toHaveValue(/Đoạn hai\.\n\[img:[^\]]+\]\n\[img:[^\]]+\]\n\nĐoạn ba\./);await expect(page.locator('#log')).toContainText('Đã chèn 2 ảnh');
 expect(await dan(page,'#e_text',{html:'<p>Chữ từ Word</p>',text:'Chữ từ Word'})).toBe(false);
});
