const {test,expect}=require('@playwright/test');
const D=JSON.parse(require('node:fs').readFileSync('data.json','utf8'));
/* Máy chủ giả tối thiểu: đủ cho trang Sáng tác, trang truyện và Góc tác giả */
const fake=()=>{
 const t=n=>new Date(Date.now()-n*864e5).toISOString(),me='11111111-1111-1111-1111-111111111111',o='22222222-2222-2222-2222-222222222222';
 const w=(id,title,author_id,genres,x={})=>({id,title,author_id,genres,summary:'Giới thiệu của '+title,cover_url:'',status:'ongoing',mature:false,kind:'original',fandom:'',visibility:'published',hidden:false,created_at:t(20),updated_at:t(1),...x});
 const T={profiles:[{id:me,display_name:'Tác Giả Một',bio:'Viết chậm mà đều.',role:'user',banned:false,created_at:t(90)},{id:o,display_name:'Tác Giả Hai',bio:'',role:'user',banned:false,created_at:t(90)}],
  works:[w('w1','Mưa Trên Phố Dài',me,['Fantasy']),w('w2','Trạm Dừng Cuối',me,['Drama']),w('w3','Người Gác Đèn',o,['Fantasy'],{summary:'<img src=x onerror="window.__xss=1">'}),w('w4','Bản nháp',me,[],{visibility:'draft'})]};
 T.chapters=T.works.flatMap(x=>[1,2,3].map(i=>({id:x.id+'c'+i,work_id:x.id,author_id:x.author_id,title:'Chương '+i,vol:'',ord:i,words:900,published:i<3,content:'Nội dung',created_at:t(9-i),updated_at:t(9-i)})));
 const from=tb=>{let F=[],one=false,lim=1e9,cols='*';const run=()=>{let R=(T[tb]||[]).filter(r=>F.every(f=>f(r))).slice(0,lim).map(r=>{const y={...r};if(tb==='works'){const c=T.chapters.filter(k=>k.work_id===r.id);y.chapters=[{count:c.length}];y.chs=y.wc=c;y.author={display_name:T.profiles.find(p=>p.id===r.author_id).display_name}}return y});return {data:one?R[0]||null:R,error:null}};
  const q=new Proxy({},{get:(_,k)=>k==='then'?(a,b)=>Promise.resolve(run()).then(a,b):(...a)=>{if(k==='eq')F.push(r=>r[a[0]]===a[1]);if(k==='in')F.push(r=>a[1].includes(r[a[0]]));if(k==='contains')F.push(r=>a[1].every(x=>(r[a[0]]||[]).includes(x)));if(k==='limit')lim=a[0];if(k==='maybeSingle'||k==='single')one=true;return q}});return q};
 const user={id:me,email:'a@b.c'};
 window.supabase={createClient:()=>({from,rpc:async()=>({data:null,error:{message:'skip'}}),functions:{invoke:async()=>({data:null,error:null})},storage:{from:()=>({})},channel:()=>({on(){return this},subscribe(){return this}}),removeChannel(){},auth:{getSession:async()=>({data:{session:{user}}}),getUser:async()=>({data:{user}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),signOut:async()=>({})}})};
};
const open=async(page,hash,width)=>{
 const d=structuredClone(D);d.site.sb={url:'https://x.supabase.co',key:'k'};d.site.game=false;
 await page.addInitScript(()=>localStorage.setItem('kk_hide','1'));await page.addInitScript(fake);
 await page.route('**/*',r=>{const u=new URL(r.request().url());
  if(u.pathname.endsWith('/data.json'))return r.fulfill({contentType:'application/json',body:JSON.stringify(d)});
  return u.hostname==='127.0.0.1'||u.hostname==='localhost'?r.continue():r.abort()});
 await page.setViewportSize({width,height:880});await page.goto('/'+hash);
};
const over=p=>p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
for(const w of [360,1280])test(`Trang Sáng tác ${w}px: truyện hiện kèm tác giả và giới thiệu, thể loại gập lại`,async({page})=>{
 await open(page,'#sang-tac',w);
 const r=page.locator('.swr');await expect(r).toHaveCount(3);
 await expect(r.first().locator('.swa')).toHaveText('Tác Giả Một');await expect(r.first().locator('p')).toHaveText('Giới thiệu của Mưa Trên Phố Dài');
 expect(await page.evaluate(()=>window.__xss)).toBeUndefined();
 await expect(page.locator('#sfm')).toBeHidden();await page.locator('#sfo').click();await expect(page.locator('#sfm')).toBeVisible();
 const g=page.locator('#sgen .fc',{hasText:/^Fantasy$/});await g.click();await expect(r).toHaveCount(2);await expect(page.locator('#sfn')).toHaveText('1');await expect(g).toHaveAttribute('aria-pressed','true');
 await g.click();await expect(r).toHaveCount(3);await expect(page.locator('#sfn')).toBeHidden();
 expect(await over(page)).toBeLessThanOrEqual(0);
});
test('Trang truyện: có thẻ tác giả và truyện khác, không lặp lại truyện đang xem hay bản nháp',async({page})=>{
 await open(page,'#st/w1',390);
 await expect(page.locator('#awb .awp b')).toHaveText('Tác Giả Một');await expect(page.locator('#awb .awc p')).toHaveText('Viết chậm mà đều.');
 await expect(page.locator('#awb .sc')).toHaveCount(1);await expect(page.locator('#awb .sc .ct')).toHaveText('Trạm Dừng Cuối');
 expect(await over(page)).toBeLessThanOrEqual(0);
});
test('Góc tác giả điện thoại: viết tiếp đứng đầu, truyện đứng trước lối tắt, có đăng xuất',async({page})=>{
 await open(page,'#viet',390);
 await expect(page.locator('.adw')).toHaveCount(3);
 const y=s=>page.locator(s).first().evaluate(e=>e.getBoundingClientRect().top);
 expect(await y('.adcont')).toBeLessThan(await y('.adstat'));expect(await y('.adstat')).toBeLessThan(await y('.adw'));expect(await y('.adw')).toBeLessThan(await y('.adnav'));
 await expect(page.locator('.adnav button',{hasText:'Đăng xuất'})).toBeVisible();
 expect(await over(page)).toBeLessThanOrEqual(0);
});
test('Sửa truyện điện thoại: biết đang sửa bộ nào, dòng chương gọn, nút phụ nằm trong menu',async({page})=>{
 await open(page,'#viet/w/w1',360);
 await expect(page.locator('.wedhd h2')).toHaveText('Mưa Trên Phố Dài');
 const r=page.locator('.stli').nth(1);await expect(r).toBeVisible();expect((await r.boundingBox()).height).toBeLessThan(76);
 const del=r.locator('.dngb');await expect(del).toBeHidden();await r.locator('.stmr').click();await expect(del).toBeVisible();await expect(r.locator('.stmr')).toHaveAttribute('aria-expanded','true');
 const add=page.locator('.wedc>.wedh .btn.pri'),box=page.locator('.wedc');const [a,b]=[await add.boundingBox(),await box.boundingBox()];expect(a.x+a.width).toBeLessThanOrEqual(b.x+b.width);
 expect(await over(page)).toBeLessThanOrEqual(0);
 await r.locator('a.stb').click();await expect(page).toHaveURL(/#viet\/c\/w1\/w1c2$/);
});
test('Sửa truyện máy tính: mọi nút của chương hiện sẵn, không có nút menu',async({page})=>{
 await open(page,'#viet/w/w1',1280);
 const r=page.locator('.stli').nth(1);await expect(r.locator('.dngb')).toBeVisible();await expect(r.locator('.stmr')).toBeHidden();
});
for(const [h,sel] of [['#sang-tac','.swr'],['#st/w1','#awb .awc'],['#viet','.adw'],['#viet/w/w1','.stli']])test(`Chữ lớn và font dự phòng ở 360px: ${h} không tràn khung`,async({page})=>{
 await open(page,h,360);await page.addStyleTag({content:'html{font-size:20px!important}*{font-family:"DejaVu Sans",Verdana,sans-serif!important}'});
 await expect(page.locator(sel).first()).toBeVisible();
 const bad=await page.evaluate(()=>[...document.querySelectorAll('#app .btn,#app select,#app input,#app .adstat div,#app .swr,#app .adw,#app .awc,#app .stvg,#app .stk')].filter(e=>{const r=e.getBoundingClientRect();if(!r.width||e.closest('.tptg,.hero'))return false;const p=e.parentElement.getBoundingClientRect();return r.right>innerWidth+1||r.right>p.right+1}).map(e=>e.className+' '+e.textContent.trim().slice(0,30)));
 expect(bad).toEqual([]);
 expect(await page.evaluate(()=>{const r=[...document.querySelectorAll('.stk button')].map(e=>e.getBoundingClientRect());return r.every((x,i)=>!i||x.left>=r[i-1].right-1)})).toBe(true);
 expect(await page.evaluate(()=>[...document.querySelectorAll('.adstat b,.awp small,.awp b')].filter(e=>e.getBoundingClientRect().height>parseFloat(getComputedStyle(e).fontSize)*2).length)).toBe(0);expect(await over(page)).toBeLessThanOrEqual(0);
});
/* Lỗi 25/12/2026: css/translator.css có lớp trùng tên với ô viết và đặt chiều cao cố định, chữ tràn ra đè lên nút Lưu */
for(const w of [390,1366])test(`Ô viết chương và bài Blog ${w}px: cao theo nội dung, chữ không tràn ra khỏi khung`,async({page})=>{
 const text='<p>'+Array(40).fill('Con đường đèo vắng lặng, chiếc xe chạy chậm trong màn sương. '.repeat(5)).join('</p><p>')+'</p>';
 for(const h of ['#viet/c/w1/w1c1','#blog/viet']){
  await open(page,h,w);const ed=page.locator('.ked [contenteditable]');await expect(ed).toBeVisible();await ed.evaluate((e,t)=>{e.innerHTML=t},text);
  const r=await ed.evaluate(e=>{const b=e.getBoundingClientRect(),l=e.lastElementChild.getBoundingClientRect(),f=document.querySelector('.kfoot').getBoundingClientRect(),s=getComputedStyle(e);return{tran:e.scrollHeight-e.clientHeight,duoi:l.bottom<=b.bottom,chan:b.bottom<=f.top+1,le:parseFloat(s.paddingLeft)}});
  expect(r.tran,h).toBeLessThanOrEqual(1);expect(r.duoi,h).toBe(true);expect(r.chan,h).toBe(true);expect(r.le,h).toBeGreaterThanOrEqual(12);expect(await over(page)).toBeLessThanOrEqual(0);
  await page.locator('.ked [data-k="full"]').evaluate(b=>b.click());expect(await ed.evaluate(e=>e.scrollHeight-e.clientHeight),'toàn màn hình '+h).toBeLessThanOrEqual(1);
 }
});
