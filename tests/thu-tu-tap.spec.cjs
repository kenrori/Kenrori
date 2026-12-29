// Đổi thứ tự cả tập ở trang Sửa truyện của Sáng tác bằng nút ↑ ↓ (js/sangtac.js: vMv, ordDiff, ordSave)
const {test,expect}=require('./khung.cjs');
const D=JSON.parse(require('node:fs').readFileSync('data.json','utf8'));
const Q1='Quyển 1: Vân Khởi',NT='Ngoại Truyện',QN='Quyển Ngoại: Người Gác Đèn – Đêm Dài Ở Bến Sông Cũ',Q2='Quyển 2: Khởi Thế';
const fake=({Q1,NT,QN,Q2,trung})=>{
 const t=n=>new Date(Date.now()-n*864e5).toISOString(),me='11111111-1111-1111-1111-111111111111';
 const T=window.__T={ghi:[],hong:0,profiles:[{id:me,display_name:'Tác Giả Một',bio:'',role:'user',banned:false,created_at:t(90)}],works:[{id:'w1',title:'Mưa Trên Phố Dài',author_id:me,genres:['Fantasy'],summary:'Giới thiệu cũ',cover_url:'',status:'ongoing',mature:false,kind:'original',fandom:'',visibility:'published',hidden:false,created_at:t(90),updated_at:t(1)}],chapters:[]};
 let o=0;for(const [v,n] of [['',1],[Q1,12],[NT,1],[QN,5],[Q2,2]])for(let i=1;i<=n;i++){o++;T.chapters.push({id:'c'+o,work_id:'w1',author_id:me,title:`${v?v.split(':')[0]:'Lời dẫn'} - ${i}`,vol:v,ord:trung?Math.ceil(o/3):o,words:900,published:true,content:'Nội dung',created_at:t(80-o),updated_at:t(9)})}
 const from=tb=>{let F=[],one=false,lim=1e9,op=null,val=null;const run=()=>{let R=(T[tb]||[]).filter(r=>F.every(f=>f(r)));if(op==='update'){if(tb==='chapters'){if(T.hong&&T.ghi.length+1===T.hong){T.hong=0;return {data:null,error:{message:'mất mạng thử'}}}R.forEach(r=>T.ghi.push([r.id,val.ord]))}R.forEach(r=>Object.assign(r,val))}R=R.slice(0,lim).map(r=>({...r}));if(tb==='chapters')R.sort((a,b)=>a.ord-b.ord||(a.created_at<b.created_at?-1:1));return {data:one?R[0]||null:R,error:null}};
  const q=new Proxy({},{get:(_,k)=>k==='then'?(a,b)=>new Promise(r=>setTimeout(r,2)).then(run).then(a,b):(...a)=>{if(k==='eq')F.push(r=>r[a[0]]===a[1]);if(k==='in')F.push(r=>a[1].includes(r[a[0]]));if(k==='limit')lim=a[0];if(k==='update'){op=k;val=a[0]}if(k==='maybeSingle'||k==='single')one=true;return q}});return q};
 const user={id:me,email:'a@b.c'};
 window.supabase={createClient:()=>({from,rpc:async()=>({data:null,error:{message:'skip'}}),functions:{invoke:async()=>({data:null,error:null})},storage:{from:()=>({})},channel:()=>({on(){return this},subscribe(){return this}}),removeChannel(){},auth:{getSession:async()=>({data:{session:{user}}}),getUser:async()=>({data:{user}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),signOut:async()=>({})}})};
};
const mo=async(page,w=1280,trung=false)=>{const d=structuredClone(D);d.site.sb={url:'https://x.supabase.co',key:'k'};d.site.game=false;page.errs=[];page.on('pageerror',e=>{if(!/^ResizeObserver loop/.test(e.message))page.errs.push(e.message)});
 await page.addInitScript(()=>localStorage.setItem('kk_hide','1'));await page.addInitScript(fake,{Q1,NT,QN,Q2,trung});await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.pathname.endsWith('/data.json'))return r.fulfill({contentType:'application/json',body:JSON.stringify(d)});return u.hostname==='127.0.0.1'?r.continue():r.abort()});
 await page.setViewportSize({width:w,height:880});await page.goto('/#viet/w/w1');await expect(page.locator('.stvg')).toHaveCount(5)};
const ten=p=>p.locator('.stvg[data-g^="v:"] .stvgt b').allTextContents(),nut=(p,v,d)=>p.getByRole('button',{name:`Đưa ${v} ${d}`,exact:true});
const kho=p=>p.evaluate(()=>{const L=__T.chapters.slice().sort((a,b)=>a.ord-b.ord||(a.created_at<b.created_at?-1:1));return [[...new Set(L.map(c=>c.vol))],new Set(L.map(c=>c.ord)).size===L.length,L.map(c=>+c.title.split(' - ')[1])]});
const trongTap=[1,1,2,3,4,5,6,7,8,9,10,11,12];

for(const w of [360,1280])test(`Đưa Quyển 2 lên ngay sau Quyển 1, lưu ngay và giữ chữ đang gõ ${w}px`,async({page})=>{
 await mo(page,w);expect(await ten(page)).toEqual([Q1,NT,QN,Q2]);const b=await nut(page,Q2,'lên trên').boundingBox();expect(b.height).toBeGreaterThanOrEqual(w<600?39.9:30);expect(b.width).toBeGreaterThanOrEqual(38);expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
 await expect(nut(page,Q1,'lên trên')).toBeDisabled();await expect(nut(page,Q2,'xuống dưới')).toBeDisabled();await expect(page.locator('.stvg.nov .stvgm')).toHaveCount(0); // chương ngoài tập không có nút
 await page.evaluate(()=>document.querySelector('#w_t').value='Tên đang sửa dở');const dong=await page.locator('.stvg').evaluateAll(L=>L.map(d=>d.open));
 await nut(page,Q2,'lên trên').click();await expect.poll(()=>ten(page)).toEqual([Q1,NT,Q2,QN]);expect(await page.evaluate(()=>__T.ghi.length)).toBeLessThanOrEqual(5);await nut(page,Q2,'lên trên').click();await expect.poll(()=>ten(page)).toEqual([Q1,Q2,NT,QN]);
 expect(await kho(page)).toEqual([['',Q1,Q2,NT,QN],true,[...trongTap,1,2,1,1,2,3,4,5]]);expect((await page.locator('.stvg').evaluateAll(L=>L.map(d=>d.open))).filter(Boolean).length).toBe(dong.filter(Boolean).length); // bấm nút không làm mở hay gập tập
 expect(await page.locator('.stnb').allTextContents()).toEqual(Array.from({length:21},(_,i)=>String(i+1)));await expect(page.locator('#w_t')).toHaveValue('Tên đang sửa dở');await expect(nut(page,QN,'xuống dưới')).toBeDisabled();await expect(nut(page,Q2,'xuống dưới')).toBeEnabled();
 await nut(page,Q2,'lên trên').click();await expect.poll(()=>ten(page)).toEqual([Q2,Q1,NT,QN]);await expect(nut(page,Q2,'lên trên')).toBeDisabled();expect((await kho(page))[0]).toEqual(['',Q2,Q1,NT,QN]);
 await page.evaluate(()=>route());await expect(page.locator('#w_t')).toHaveValue('Mưa Trên Phố Dài');expect(await ten(page)).toEqual([Q2,Q1,NT,QN]);expect(page.errs).toEqual([]); // vẽ lại từ máy chủ vẫn đúng
});
test('Bấm hai lần liền tại một chỗ thì vẫn là tập đó đi tiếp',async({page})=>{
 await mo(page,1280);await page.setViewportSize({width:1280,height:520});const n=nut(page,Q2,'lên trên');await n.evaluate(b=>scrollTo(0,b.getBoundingClientRect().top+scrollY-300));const b=await n.boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;expect(await page.evaluate(()=>scrollY)).toBeGreaterThan(200);
 await page.mouse.click(x,y);await expect.poll(()=>ten(page)).toEqual([Q1,NT,Q2,QN]);await page.mouse.click(x,y);await expect.poll(()=>ten(page)).toEqual([Q1,Q2,NT,QN]);await expect(n).toBeFocused();expect(page.errs).toEqual([]);
});
test('Trang không cuộn được: bấm tiếp tại chỗ vẫn là tập đó, dời con trỏ sang tập khác thì tính cho tập khác',async({page})=>{
 await mo(page,1280);await page.setViewportSize({width:1280,height:2600});const b=await nut(page,Q2,'lên trên').boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;expect(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight)).toBe(true);
 await page.mouse.click(x,y);await expect.poll(()=>ten(page)).toEqual([Q1,NT,Q2,QN]);await page.mouse.click(x,y);await expect.poll(()=>ten(page)).toEqual([Q1,Q2,NT,QN]);await page.mouse.click(x,y);await expect.poll(()=>ten(page)).toEqual([Q2,Q1,NT,QN]);await page.mouse.click(x,y);await page.waitForTimeout(100);expect(await ten(page)).toEqual([Q2,Q1,NT,QN]);await expect(page).toHaveURL(/#viet\/w\/w1$/); // lên tới đầu rồi thì bấm thêm không làm gì, không mở nhầm chương
 await nut(page,Q2,'xuống dưới').click();await expect.poll(()=>ten(page)).toEqual([Q1,Q2,NT,QN]);await nut(page,QN,'lên trên').click();await expect.poll(()=>ten(page)).toEqual([Q1,Q2,QN,NT]);await nut(page,NT,'lên trên').press('Enter');await expect.poll(()=>ten(page)).toEqual([Q1,Q2,NT,QN]);expect((await kho(page))[0]).toEqual(['',Q1,Q2,NT,QN]);expect(page.errs).toEqual([]);
});
test('Lưu hỏng giữa chừng: trả lại thứ tự cũ, bấm lại thì được',async({page})=>{
 await mo(page);const cu=await kho(page);await page.evaluate(()=>__T.hong=2);await nut(page,QN,'lên trên').click();await expect(page.locator('.stvgs')).not.toHaveAttribute('aria-busy');await expect.poll(()=>page.evaluate(()=>__T.ghi.length)).toBeGreaterThan(0);
 await expect.poll(()=>kho(page)).toEqual(cu);expect(await ten(page)).toEqual([Q1,NT,QN,Q2]);await nut(page,QN,'lên trên').click();await expect.poll(()=>ten(page)).toEqual([Q1,QN,NT,Q2]);expect((await kho(page))[0]).toEqual(['',Q1,QN,NT,Q2]);expect(page.errs).toEqual([]);
});
test('Số thứ tự cũ bị trùng vẫn xếp đúng; đang tìm chương thì ẩn nút đổi thứ tự tập',async({page})=>{
 await mo(page,1280,true);expect((await kho(page))[1]).toBe(false);await nut(page,Q2,'lên trên').click();await expect.poll(()=>ten(page)).toEqual([Q1,NT,Q2,QN]);const k=await kho(page);expect(k[0]).toEqual(['',Q1,NT,Q2,QN]);expect(k[1]).toBe(true);expect(k[2]).toEqual([...trongTap,1,1,2,1,2,3,4,5]);
 await page.locator('#wq').fill('15');await expect(page.locator('.stli:visible')).toHaveCount(1);await expect(page.locator('.stli:visible .stt')).toHaveText('Quyển 2 - 1');await expect(page.locator('.stvgm').first()).toBeHidden();await page.locator('#wq').fill('');await expect(page.locator('.stvgm').first()).toBeVisible();expect(page.errs).toEqual([]); // số chương tính theo thứ tự mới
});
