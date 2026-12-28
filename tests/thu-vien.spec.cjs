// Đồng bộ Thư viện: hai máy (hai phiên trình duyệt riêng) dùng chung một tài khoản trên máy chủ giả
const {test,expect}=require('./khung.cjs');
const D=JSON.parse(require('node:fs').readFileSync('data.json','utf8'));
const ch=n=>Array.from({length:n},(_,i)=>({t:`Chương ${i+1}: Thử`,file:`content/thu/${i+1}.txt`,vol:'',date:'2026-12-01',words:900}));
const S=(slug,title,n)=>({slug,title,format:'Light Novel',cover:'',desc:'Giới thiệu bộ thử.',author:'A',genres:['Fantasy'],status:'Đang dịch',chapters:ch(n)});
const data=()=>({...structuredClone(D),novels:[S('bo-mot','Bộ Một',12),S('bo-hai','Bộ Hai',8),S('bo-ba','Bộ Ba',5)],manga:[],projects:[],site:{...structuredClone(D.site),sb:{url:'https://x.supabase.co',key:'k'},game:false,seirin:{on:false},announce:{}}});
// Giống sql/dong-bo-thu-vien.sql
const server=()=>{const R={};return {R,calls:0,mode:'ok',rpc(uid,a){this.calls++;if(this.mode==='none')return {error:{code:'PGRST202',message:'Could not find the function public.library_sync'}};if(this.mode==='net')return {error:{message:'Failed to fetch'}};
 const T=R[uid]??={},top=Math.max(0,...Object.values(T).map(x=>x.rev)),bad=[];let done=false;for(const it of a.items){if((T[it.k]?.rev||0)!==it.b){bad.push(it.k);continue}T[it.k]={v:it.v,rev:top+1};done=true}
 return {data:{rev:done?top+1:top,bad,rows:Object.entries(T).filter(([k,x])=>x.rev<=top&&(x.rev>a.since||bad.includes(k))).map(([k,x])=>({k,v:x.v,rev:x.rev}))}}}}};
const fake=uid=>{const ME=()=>localStorage.getItem('_uid')||'';if(uid&&!localStorage.getItem('_x')){localStorage.setItem('_x','1');localStorage.setItem('_uid',uid);localStorage.setItem('sb-x-auth-token','1')}
 const q=tb=>{let one=false;const p=new Proxy({},{get:(_,k)=>k==='then'?(a,b)=>Promise.resolve({data:one?(tb==='profiles'&&ME()?{id:ME(),display_name:'Bạn Đọc',role:'user'}:null):[],error:null}).then(a,b):()=>{if(k==='maybeSingle'||k==='single')one=true;return p}});return p};let cb=()=>{};
 const ses=()=>ME()?{user:{id:ME(),email:'a@b.c'}}:null;window.__login=id=>{localStorage.setItem('_uid',id);cb('SIGNED_IN',ses())};
 window.supabase={createClient:()=>({from:q,rpc:async(fn,a)=>fn==='library_sync'?{data:null,error:null,...await window.__rpc(ME(),a)}:{data:null,error:{message:'skip'}},storage:{from:()=>({})},functions:{invoke:async()=>({data:null,error:null})},channel:()=>({on(){return this},subscribe(){return this}}),removeChannel(){},auth:{getSession:async()=>({data:{session:ses()}}),getUser:async()=>({data:{user:ses()?.user||null}}),onAuthStateChange:f=>{cb=f;return {data:{subscription:{unsubscribe(){}}}}},signOut:async()=>{localStorage.removeItem('_uid');return {}}}})}};
const U='11111111-1111-1111-1111-111111111111',V='22222222-2222-2222-2222-222222222222';
async function device(browser,sv,{width=390,uid=U,hash='#library',pre={}}={}){
 const c=await browser.newContext({viewport:{width,height:844},locale:'vi-VN',baseURL:'http://127.0.0.1:8080',serviceWorkers:'block'}),page=await c.newPage();page.errs=[];page.on('pageerror',e=>{if(!/^ResizeObserver loop/.test(e.message))page.errs.push(e.message)});page.on('dialog',d=>d.accept());
 await page.exposeFunction('__rpc',(id,a)=>sv.rpc(id,a));await page.addInitScript(pre=>{if(localStorage.getItem('_p'))return;localStorage.setItem('_p','1');localStorage.setItem('mua','0');for(const [k,v] of Object.entries(pre))localStorage.setItem(k,v)},pre);await page.addInitScript(fake,uid);
 const d=data();await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname!=='127.0.0.1')return r.abort();if(u.pathname.endsWith('/data.json'))return r.fulfill({json:d});if(u.pathname.startsWith('/content/'))return r.fulfill({body:Array(30).fill('Một đoạn văn thử đủ dài để đọc.').join('\n\n'),contentType:'text/plain; charset=utf-8'});return r.continue()});
 await page.goto('/'+hash);return page;
}
const synced=p=>expect(p.locator('[data-lbs]').first()).toContainText('Đang đồng bộ theo tài khoản Bạn Đọc');
const go=(p,h)=>p.evaluate(h=>{location.hash=h},h);

test('Đọc trên điện thoại, mở máy tính thấy lại truyện theo dõi và chỗ đọc dở',async({browser})=>{
 const sv=server(),pc=await device(browser,sv,{width:1366,pre:{'novel:bo-ba':'1','t:novel:bo-ba':'1700000000000','r:novel:bo-ba':'[0,1]'}});await synced(pc);await expect(pc.locator('.tvr')).toHaveCount(1);
 const ph=await device(browser,sv,{hash:'#novel/bo-mot'});await ph.locator('#fvb').click();await go(ph,'#novel/bo-mot/6');await expect(ph.locator('#rd')).toContainText('Một đoạn văn');await go(ph,'#library');await ph.waitForFunction(()=>window.KLIB);await ph.evaluate(()=>KLIB.sync());await synced(ph);
 await expect(ph.locator('.tvr')).toHaveCount(2); // có cả bộ đọc trên máy tính
 await pc.evaluate(()=>KLIB.sync());const r=pc.locator('.tvr',{hasText:'Bộ Một'});await expect(r).toContainText('Đang đọc Chương 7');await expect(r.locator('.tvf')).toHaveClass(/\bon\b/);await expect(r.locator('.tva .pri')).toHaveAttribute('href','#novel/bo-mot/6');
 // bỏ theo dõi ở máy tính thì điện thoại cũng bỏ, không sống lại
 await r.locator('.tvf').click();await pc.evaluate(()=>KLIB.sync());await ph.evaluate(()=>KLIB.sync());await expect(ph.locator('.tvr',{hasText:'Bộ Một'}).locator('.tvf')).not.toHaveClass(/\bon\b/);
 for(const p of [ph,pc]){expect(await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(0);expect(p.errs).toEqual([])}
});
test('Trang chủ tự hiện khối Đọc tiếp khi dữ liệu từ máy khác về',async({browser})=>{
 const sv=server();sv.R[U]={'novel:bo-hai':{rev:1,v:{f:1,s:5,p:{l:4,t:1700000000000},r:'0-4'}}};const p=await device(browser,sv,{hash:'#home',width:1366});
 await expect(p.locator('#hlib .libs')).toBeVisible();await expect(p.locator('#hlib')).toContainText('Bộ Hai');await expect(p.locator('#hlib')).toContainText('1 mới');await go(p,'#novel/bo-hai');await expect(p.locator('.tpa2 .pri')).toContainText('Đọc tiếp');expect(p.errs).toEqual([]);
});
test('Đổi tài khoản trên một máy không lẫn Thư viện',async({browser})=>{
 const sv=server(),p=await device(browser,sv,{pre:{favs:'["novel:bo-mot"]','seen:novel:bo-mot':'12'}});await synced(p);await expect(p.locator('.tvr')).toHaveCount(1);
 await p.evaluate(v=>__login(v),V);await expect(p.locator('.tvr')).toHaveCount(0);await p.evaluate(()=>KLIB.sync());expect(Object.keys(sv.R[V]||{})).toEqual([]);
 await p.evaluate(u=>__login(u),U);await expect(p.locator('.tvr')).toHaveCount(1);
});
// Bấm bằng b.click(): trang Cài đặt cuộn mượt tới mục và vẽ lại khi danh sách giọng đọc hay trạng thái đồng bộ đổi, bấm bằng chuột đúng lúc đó thì trượt
test('Xóa lịch sử đọc xóa cả trong tài khoản; tắt đồng bộ thì không gửi nữa',async({browser})=>{
 const sv=server(),p=await device(browser,sv,{hash:'#cai-dat/du-lieu',pre:{favs:'["novel:bo-mot"]','novel:bo-mot':'3','r:novel:bo-mot':'[0,1,2,3]','bmm:novel/bo-mot':'{"c":"3","p":2,"n":30,"t":5,"title":"x","href":"#novel/bo-mot/3"}'}});
 const sec=p.locator('#cd-du-lieu');await expect(sec.locator('[data-lbs]')).toContainText('Đang đồng bộ theo tài khoản');expect(sv.R[U]['novel:bo-mot'].v).toMatchObject({f:1,r:'0-3',p:{l:3}});
 await sec.locator('#cd_clr').evaluate(b=>b.click());await expect.poll(()=>Object.keys(sv.R[U]['novel:bo-mot'].v)).toEqual(['f']);
 await p.locator('#cd_lbs').evaluate(e=>{e.checked=false;e.dispatchEvent(new Event('change',{bubbles:true}))});await expect(sec.locator('[data-lbs]')).toContainText('Đồng bộ đang tắt');const n=sv.calls;await p.evaluate(()=>{ls.set('novel:bo-hai','1');return KLIB.sync()});expect(sv.calls).toBe(n);
 await sec.locator('[data-lbs] button').evaluate(b=>b.click());await expect.poll(()=>!!sv.R[U]['novel:bo-hai']).toBe(true);expect(p.errs).toEqual([]);
});
test('Chưa đăng nhập, mất mạng, máy chủ chưa cài: Thư viện trên máy vẫn dùng bình thường',async({browser})=>{
 const pre={'novel:bo-mot':'3','r:novel:bo-mot':'[3]'},sv=server();const a=await device(browser,sv,{uid:'',pre});await expect(a.locator('.tvr')).toHaveCount(1);await expect(a.locator('[data-lbs] a')).toHaveAttribute('href','#viet/dang-nhap');expect(sv.calls).toBe(0);
 sv.mode='net';const b=await device(browser,sv,{pre});await expect(b.locator('[data-lbs]')).toContainText('Chưa đồng bộ được (mất kết nối)');await expect(b.locator('.tvr')).toHaveCount(1);sv.mode='ok';await b.locator('[data-lbs] button').click();await synced(b);
 sv.mode='none';const c=await device(browser,sv,{pre});await expect(c.locator('[data-lbs]')).toContainText('Thư viện lưu trên trình duyệt này');await expect(c.locator('.tvr')).toHaveCount(1);for(const p of [a,b,c])expect(p.errs).toEqual([]);
});
