const {test,expect}=require('@playwright/test'),fs=require('node:fs'),path=require('node:path');
/* Hai tên miền thật (kenrori.github.io và kenrori.pages.dev) nhưng tệp lấy từ kho đang thử, không ra mạng */
// Service worker tải thẳng từ mạng, vượt qua phần thay tệp ở trên, nên ở lần tải thứ hai sẽ thành bản đang chạy thật
test.use({serviceWorkers:'block'});
const OLD='https://kenrori.github.io',NEW='https://kenrori.pages.dev',root=path.resolve(__dirname,'..');
const D=JSON.parse(fs.readFileSync(path.join(root,'data.json'),'utf8'));D.site.sb=null;D.site.announce=null;D.site.seirin={on:false};
const type={'.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png'};
const [A,B,C]=D.novels.map(s=>s.slug);
async function net(context,seen=[]){
 await context.route('**/*',r=>{const u=new URL(r.request().url());seen.push(u.href);let p=null;
  if(u.origin===OLD&&u.pathname.startsWith('/Kenrori/'))p=u.pathname.slice(9);else if(u.origin===NEW)p=u.pathname.slice(1);if(p===null)return r.abort();
  if(p==='data.json')return r.fulfill({contentType:'application/json',body:JSON.stringify(D)});const f=path.join(root,decodeURIComponent(p)||'index.html');
  return fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({contentType:type[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)}):r.fulfill({status:404,body:''})});
 return seen;
}
const seed=(p,L)=>p.evaluate(L=>{for(const k in L)localStorage.setItem(k,L[k])},L),dump=p=>p.evaluate(()=>({...localStorage}));
const idb=(p,name,store,put)=>p.evaluate(([name,store,put])=>new Promise(ok=>{const r=indexedDB.open(name,1);r.onupgradeneeded=()=>r.result.createObjectStore(store);r.onsuccess=()=>{const d=r.result,t=d.transaction(store,'readwrite'),s=t.objectStore(store),o={};for(const [k,v] of put||[])s.put(v,k);s.openCursor().onsuccess=e=>{const c=e.target.result;if(c){o[c.key]=c.value;c.continue()}};t.oncomplete=()=>{d.close();ok(o)}}}),[name,store,put]);
const oldData={['novel:'+A]:'5',['t:novel:'+A]:'1000',['r:novel:'+A]:'[1,2,5]',['novel:'+B]:'9',['t:novel:'+B]:'2000',favs:JSON.stringify(['novel:'+A,'novel:'+B]),rs:JSON.stringify({fs:24,lh:1.9,ff:'lora',bg:'',w:'m',dq:''}),theme:'light',kd_prov:'{"type":"gemini","key":"thu-nghiem"}',
 'sb-x-auth-token':'phien',cfg:'{"t":"ma-chua-khoa"}',admkeep:'{}',kd_pjs:JSON.stringify([{id:'p1',name:'Bộ một',g:1,d:1,t:2},{id:'p2',name:'Bộ hai',g:0,d:0,t:0}]),kd_pj:'p1',kd_gl:'リムル = Rimuru',kd_set:'{"genre":"ln"}',kd_work:'{"i":"a","o":"b"}'};
const BK={title:'Bộ một',chapters:[{t:'1',text:'x',out:'y'},{t:'2',text:'z'}]};
async function pair(context,back='#light-novel'){const o=await context.newPage();await o.goto(OLD+'/Kenrori/'+back);await seed(o,oldData);await idb(o,'kenrori-dich','w',[['bk',{BK,CUR:1}],['pj:p2',{gl:'g2',st:{}}]]);await idb(o,'kenrori-dich-tm','p',[['all',[['cũ','1'],['chung','cũ']]]]);return o}
const move=async(context,o)=>{const [n]=await Promise.all([context.waitForEvent('page'),o.getByRole('button',{name:'Chuyển kèm dữ liệu'}).click()]);return n};

test('Chuyển nhà: trang cũ báo địa chỉ mới, chuyển đủ dữ liệu, không gửi phiên đăng nhập',async({context})=>{
 const seen=await net(context),o=await pair(context);await expect(o.locator('#cnb h2')).toHaveText('Kenrori đã chuyển nhà');
 const n=await move(context,o);await expect(n.locator('#cnd h2')).toHaveText('Đã về nhà mới',{timeout:20000});await expect(n.locator('#cnd p')).toContainText('2 truyện đang đọc, 2 truyện theo dõi, 2 dự án dịch');
 const L=await dump(n);for(const k of ['novel:'+A,'t:novel:'+A,'novel:'+B,'rs','theme','kd_prov','kd_gl','kd_pj','kd_pjs'])expect(L[k],k).toBe(oldData[k]);
 expect(JSON.parse(L.favs)).toEqual(JSON.parse(oldData.favs));for(const k of ['sb-x-auth-token','cfg','admkeep'])expect(L[k],k).toBeUndefined();
 const w=await idb(n,'kenrori-dich','w');expect(w.bk.BK.chapters).toHaveLength(2);expect(w['pj:p2'].gl).toBe('g2');
 await expect(o.locator('#cnb h2')).toHaveText('Đã mang dữ liệu sang nhà mới');expect((await dump(o))['novel:'+A]).toBe('5');
 await n.getByRole('button',{name:'Vào Kenrori'}).click();await expect(n).toHaveURL(NEW+'/#light-novel');await expect(n.locator('#cnd')).toHaveCount(0);
 expect(seen.join(' ')).not.toMatch(/thu-nghiem|Rimuru/);await o.reload();await expect(o.locator('#cnb .pri')).toHaveText('Mở trang mới');
});
test('Chuyển nhà: trang mới đã có dữ liệu thì giữ cái mới hơn, ghép danh sách, thêm dự án vào tủ, chuyển lại không nhân đôi',async({context})=>{
 await net(context);const s=await context.newPage();await s.goto(NEW+'/');
 await seed(s,{['novel:'+A]:'8',['t:novel:'+A]:'5000',['r:novel:'+A]:'[5,8]',['novel:'+B]:'1',['t:novel:'+B]:'10',favs:JSON.stringify(['novel:'+C]),rs:'{"fs":16}',kd_pjs:JSON.stringify([{id:'moi',name:'Dự án mới',g:3,d:0,t:0}]),kd_pj:'moi',kd_gl:'A = B'});await idb(s,'kenrori-dich-tm','p',[['all',[['chung','mới']]]]);
 const o=await pair(context);for(let i=0;i<2;i++){if(i){await o.evaluate(()=>localStorage.removeItem('chuyen_nha'));await o.reload()}
  const n=await move(context,o);await expect(n.locator('#cnd h2')).toHaveText('Đã về nhà mới',{timeout:20000});const L=await dump(n);
  expect(L['novel:'+A]).toBe('8');expect(L['novel:'+B]).toBe('9');expect(L['t:novel:'+B]).toBe('2000');expect(JSON.parse(L['r:novel:'+A]).sort()).toEqual([1,2,5,8]);expect(JSON.parse(L.favs)).toEqual(['novel:'+C,'novel:'+A,'novel:'+B]);
  expect(JSON.parse(L.rs).fs).toBe(16);expect(L.kd_gl).toBe('A = B');expect(L.kd_pj).toBe('moi');expect(JSON.parse(L.kd_pjs).map(x=>x.id)).toEqual(['moi','p1','p2']);
  const w=await idb(n,'kenrori-dich','w');expect(w['pj:p1']).toMatchObject({gl:'リムル = Rimuru',CUR:1,w:{i:'a',o:'b'}});expect(w['pj:p1'].BK.chapters).toHaveLength(2);expect(Object.fromEntries((await idb(n,'kenrori-dich-tm','p')).all)).toEqual({'cũ':'1','chung':'mới'});await n.close()}
});
test('Chuyển nhà: bị chặn cửa sổ thì chuyển lịch sử đọc bằng liên kết, không kèm khóa hay bản dịch',async({context})=>{
 await net(context);const o=await pair(context,'#novel/'+A);await o.evaluate(()=>{window.open=()=>null});await o.getByRole('button',{name:'Chuyển kèm dữ liệu'}).click();
 const a=o.getByRole('link',{name:'Chỉ chuyển lịch sử đọc'});await expect(a).toBeVisible();const raw=Buffer.from((await a.getAttribute('href')).split('=')[1].split('.').map(x=>Buffer.from(x,'base64url').toString()).join('')).toString();expect(raw).not.toMatch(/thu-nghiem|phien|ma-chua-khoa|Rimuru|kd_/);
 await a.click();await expect(o.locator('#cnd h2')).toHaveText('Nhận lịch sử đọc?');expect(o.url()).toBe(NEW+'/#home');expect((await dump(o))['novel:'+A]).toBeUndefined();
 await o.getByRole('button',{name:'Nhận'}).click();await expect(o.locator('#cnd h2')).toHaveText('Đã về nhà mới');const L=await dump(o);expect(L['novel:'+B]).toBe('9');expect(L.kd_prov).toBeUndefined();
 await o.getByRole('button',{name:'Vào Kenrori'}).click();await expect(o).toHaveURL(NEW+'/#novel/'+A);
});
test('Chuyển nhà: liên kết bịa và trang lạ không ghi được gì vào máy',async({context})=>{
 await net(context);const n=await context.newPage(),make=L=>NEW+'/#chuyen-nha='+Buffer.from(JSON.stringify({b:'"><img src=x onerror=window.__x=1>',L})).toString('base64url');
 await n.goto(make({cfg2:'x',kd_prov:'x',rs:'{"ff":"\\"><img src=x onerror=window.__x=1>"}',['novel:'+A]:'<b>','novel:<img>':'1',skin:'a b',favs:'{"a":1}'}));await expect(n.locator('#cnd h2')).toHaveText('Chưa nhận được dữ liệu');
 let L=await dump(n);expect(L.rs).not.toContain('onerror');for(const k of ['cfg2','kd_prov','novel:'+A,'novel:<img>','skin','favs'])expect(L[k],k).toBeUndefined();
 await n.goto('about:blank');await n.goto(make({['novel:'+A]:'3',cfg2:'x'}));await n.getByRole('button',{name:'Bỏ qua'}).click();await expect(n.locator('#cnd')).toHaveCount(0);L=await dump(n);expect(L['novel:'+A]).toBeUndefined();
 // trang lạ mở trang mới rồi gửi gói dữ liệu: bị bỏ qua vì không phải địa chỉ cũ
 await context.route('https://la.example/**',r=>r.fulfill({contentType:'text/html',body:'<button>mở</button>'}));const x=await context.newPage();await x.goto('https://la.example/');
 await x.evaluate(([u,k])=>{window.got=0;addEventListener('message',()=>window.got++);document.querySelector('button').onclick=()=>{const w=open(u);setInterval(()=>w.postMessage({tag:'kenrori-chuyen-nha',pack:{L:{[k]:'7'},D:{}}},'*'),200)}},[NEW+'/#chuyen-nha/home','novel:'+A]);
 const [v]=await Promise.all([context.waitForEvent('page'),x.click('button')]);await expect(v.locator('#cnd h2')).toHaveText('Đang chuyển dữ liệu');await v.waitForTimeout(1500);expect((await dump(v))['novel:'+A]).toBeUndefined();expect(await x.evaluate(()=>window.got)).toBe(0);expect(await n.evaluate(()=>window.__x)).toBeUndefined();
});
for(const w of [320,390,768,1440])test('Chuyển nhà: thông báo '+w+'px không tràn, để sau thì ẩn, trang đọc chỉ còn một dải mỏng',async({context,page})=>{
 await net(context);await page.setViewportSize({width:w,height:812});await page.goto(OLD+'/Kenrori/');const b=page.locator('#cnb');await expect(b).toBeVisible();
 const over=()=>page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);expect(await over()).toBeLessThanOrEqual(0);const big=(await b.boundingBox()).height;
 await page.evaluate(h=>{location.hash=h},'novel/'+A+'/0');await expect(page.locator('body')).toHaveClass(/rdg/);await expect.poll(async()=>(await b.boundingBox()).height).toBeLessThan(Math.min(big,125));expect(await over()).toBeLessThanOrEqual(0);
 await b.getByRole('button',{name:'Để sau'}).click();await expect(b).toBeHidden();await page.reload();await page.waitForTimeout(800);await expect(b).toHaveCount(0);
 await page.goto(OLD+'/Kenrori/?chuyen=1');await expect(b).toBeVisible();
});
test('Chuyển nhà: địa chỉ khác không hiện thông báo, trang mới có lối về trang cũ trong Cài đặt',async({context,page})=>{
 await net(context);await page.goto(NEW+'/#cai-dat/du-lieu');await expect(page.getByRole('link',{name:'Mở trang cũ'})).toHaveAttribute('href',OLD+'/Kenrori/?chuyen=1');await expect(page.locator('#cnb,#cnd')).toHaveCount(0);
});
test('Chuyển nhà: giá trị "chưa đụng tới" của cài đặt chữ khớp với mặc định trong app.js',()=>{
 const m=/let RS = (\{[^}]*\})/.exec(fs.readFileSync(path.join(root,'js/app.js'),'utf8'))[1],n=/RS0 = JSON\.stringify\((\{[^}]*\})\)/.exec(fs.readFileSync(path.join(root,'js/chuyen-nha.js'),'utf8'))[1];expect(n).toBe(m);
});
