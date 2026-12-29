// Tìm chương trong phần chỉnh sửa Sáng tác: ô tìm ở trang Sửa truyện, nút Tìm chương trong khung sửa chương (js/sangtac.js)
const {test,expect}=require('./khung.cjs');
const D=JSON.parse(require('node:fs').readFileSync('data.json','utf8'));
const fake=()=>{
 const t=n=>new Date(Date.now()-n*864e5).toISOString(),me='11111111-1111-1111-1111-111111111111',w=(id,title)=>({id,title,author_id:me,genres:['Fantasy'],summary:'',cover_url:'',status:'ongoing',mature:false,kind:'original',fandom:'',visibility:'published',hidden:false,created_at:t(90),updated_at:t(1)});
 const T=window.__T={profiles:[{id:me,display_name:'Tác Giả Một',bio:'',role:'user',banned:false,created_at:t(90)}],works:[w('w1','Mưa Trên Phố Dài'),w('w2','Trạm Dừng Cuối'),w('w3','Truyện Ngắn')],chapters:[]};
 const c=(k,i,title,vol='',x={})=>T.chapters.push({id:k+'c'+i,work_id:k,author_id:me,title,vol,ord:i,words:900,published:true,content:'Nội dung chương '+i,created_at:t(80),updated_at:t(9),...x});
 c('w1',0,'Lời dẫn');for(let i=1;i<=60;i++)c('w1',i,`Chương ${i}: ${i===33?'Đêm mưa ở bến cũ':'Đoạn đường '+i}`,'Tập '+Math.ceil(i/20),i===45?{published:false}:i===50?{content:'[img:https://x.supabase.co/storage/v1/object/public/covers/a.webp]',words:0}:{});
 ['Phố cũ','Người lạ','Cơn gió','Bóng đêm','Lá thư','Con thuyền','Ngọn đèn','Hồi kết'].forEach((x,i)=>c('w2',i+1,x));for(let i=1;i<=3;i++)c('w3',i,'Chương '+i);
 const from=tb=>{let F=[],one=false,lim=1e9,op=null,val=null;const run=()=>{let R=(T[tb]||[]).filter(r=>F.every(f=>f(r)));if(op==='delete'){T[tb]=T[tb].filter(r=>!R.includes(r));return {data:null,error:null}}if(op==='update')R.forEach(r=>Object.assign(r,val));R=R.slice(0,lim).map(r=>({...r}));if(tb==='chapters')R.sort((a,b)=>a.ord-b.ord);return {data:one?R[0]||null:R,error:null}};
  const q=new Proxy({},{get:(_,k)=>k==='then'?(a,b)=>Promise.resolve(run()).then(a,b):(...a)=>{if(k==='eq')F.push(r=>r[a[0]]===a[1]);if(k==='in')F.push(r=>a[1].includes(r[a[0]]));if(k==='limit')lim=a[0];if(k==='delete'||k==='update'){op=k;val=a[0]}if(k==='maybeSingle'||k==='single')one=true;return q}});return q};
 const user={id:me,email:'a@b.c'};
 window.supabase={createClient:()=>({from,rpc:async()=>({data:null,error:{message:'skip'}}),functions:{invoke:async()=>({data:null,error:null})},storage:{from:()=>({})},channel:()=>({on(){return this},subscribe(){return this}}),removeChannel(){},auth:{getSession:async()=>({data:{session:{user}}}),getUser:async()=>({data:{user}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),signOut:async()=>({})}})};
};
const mo=async(page,hash,w=1280)=>{const d=structuredClone(D);d.site.sb={url:'https://x.supabase.co',key:'k'};d.site.game=false;page.errs=[];page.on('pageerror',e=>{if(!/^ResizeObserver loop/.test(e.message))page.errs.push(e.message)});page.on('dialog',x=>x.accept());
 await page.addInitScript(()=>localStorage.setItem('kk_hide','1'));await page.addInitScript(fake);await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.pathname.endsWith('/data.json'))return r.fulfill({contentType:'application/json',body:JSON.stringify(d)});return u.hostname==='127.0.0.1'?r.continue():r.abort()});
 await page.setViewportSize({width:w,height:880});await page.goto('/'+hash)};
const tran=p=>p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth),hien=p=>p.locator('.stli:visible .stt').allTextContents(),tap=p=>p.locator('.stvg').evaluateAll(L=>L.map(d=>d.hidden?'-':d.open?'mo':'dong').join(' '));

for(const w of [360,1280])test('Sửa truyện: tìm chương theo số, theo tên không dấu; xóa từ khóa thì danh sách như cũ '+w,async({page})=>{
 await mo(page,'#viet/w/w1',w);const q=page.getByLabel('Tìm chương trong truyện này'),n=page.locator('#wqn');await expect(q).toBeVisible();expect((await q.boundingBox()).height).toBeGreaterThanOrEqual(38);await expect(page.locator('.stvg')).toHaveCount(4);const truoc=await tap(page);expect(truoc).toBe('mo dong dong mo');
 await q.fill('30');expect(await hien(page)).toEqual(['Chương 30: Đoạn đường 30']);await expect(n).toHaveText('1 chương khớp');expect(await tap(page)).toBe('- - mo -');await expect(page.locator('.stli:visible .stnb')).toHaveText('31'); // số thứ tự vẫn là vị trí thật trong truyện
 await q.fill('ben cu');expect(await hien(page)).toEqual(['Chương 33: Đêm mưa ở bến cũ']);await q.fill('tập 3');await expect(n).toHaveText('20 chương khớp');await q.fill('không có đâu');await expect(n).toHaveText('Không có chương nào khớp');expect(await hien(page)).toEqual([]);expect(await tran(page)).toBeLessThanOrEqual(0);
 await q.fill('');await expect(n).toBeEmpty();expect(await tap(page)).toBe(truoc);await page.waitForTimeout(80);expect(await page.evaluate(()=>localStorage.getItem('stvo:w1'))).toBeNull(); // mở tạm lúc tìm thì không ghi nhớ
 await page.locator('.stvg summary').nth(1).click();await expect.poll(()=>page.evaluate(()=>localStorage.getItem('stvo:w1'))).toBe('{"v:Tập 1":true}');await q.fill('58');await q.fill('');expect(await tap(page)).toBe('mo mo dong mo');
 await q.fill('33');await q.press('Enter');await expect(page).toHaveURL(/#viet\/c\/w1\/w1c33$/);expect(page.errs).toEqual([]);
});
test('Sửa truyện: xóa hay chuyển chỗ chương vừa tìm thì từ khóa còn nguyên, sang trang khác thì bỏ',async({page})=>{
 await mo(page,'#viet/w/w1');const q=page.locator('#wq');await q.fill('chương 4');await expect(page.locator('#wqn')).toHaveText('11 chương khớp');await page.locator('.stli:visible',{hasText:'Chương 41:'}).locator('.dngb').click();
 await expect(page.locator('#wqn')).toHaveText('10 chương khớp');await expect(q).toHaveValue('chương 4');expect(await hien(page)).not.toContain('Chương 41: Đoạn đường 41');expect(await page.evaluate(()=>__T.chapters.filter(c=>c.work_id==='w1').length)).toBe(60);
 await page.evaluate(()=>location.hash='#viet/w/w2');await expect(page.locator('.wedhd h2')).toHaveText('Trạm Dừng Cuối');await expect(q).toHaveValue('');await page.evaluate(()=>location.hash='#viet/w/w1');await expect(page.locator('.wedhd h2')).toHaveText('Mưa Trên Phố Dài');await expect(q).toHaveValue('');expect(page.errs).toEqual([]);
});
test('Tên chương không có số thì gõ số ra chương ở vị trí đó; truyện ít chương không có ô tìm',async({page})=>{
 await mo(page,'#viet/w/w2');await page.fill('#wq','7');expect(await hien(page)).toEqual(['Ngọn đèn']);await page.fill('#wq','99');expect(await hien(page)).toEqual([]);
 await page.evaluate(()=>location.hash='#viet/w/w3');await expect(page.locator('.stli')).toHaveCount(3);await expect(page.locator('#wq')).toHaveCount(0);
});
for(const w of [360,1280])test('Khung sửa chương: nút Tìm chương nhảy sang chương khác, nháp đang gõ được giữ đúng chương '+w,async({page})=>{
 await mo(page,'#viet/c/w1/w1c30',w);const b=page.getByRole('button',{name:'Tìm chương',exact:true}),p=page.locator('#c_fdp'),q=page.getByLabel('Tìm chương để sửa'),L=p.locator('a');await expect(p).toBeHidden();await b.click();await expect(q).toBeFocused();await expect(b).toHaveAttribute('aria-expanded','true');await expect(L).toHaveCount(61);expect(await p.evaluate(e=>getComputedStyle(e).backgroundColor!==getComputedStyle(e.querySelector('input')).backgroundColor)).toBe(true); // ô gõ nổi khỏi nền
 const ht=p.locator('[aria-current]');await expect(ht).toContainText('Chương 30');await expect(ht).toBeInViewport();expect((await ht.boundingBox()).height).toBeGreaterThanOrEqual(44);expect(await tran(page)).toBeLessThanOrEqual(0);
 await q.fill('45');await expect(L).toHaveCount(1);await expect(L).toContainText('Nháp');await q.press('Escape');await expect(L).toHaveCount(61);await q.press('Escape');await expect(p).toBeHidden();await expect(b).toBeFocused();
 await page.fill('#c_t','Chương 30: Tên mới');await b.click();await q.fill('31');await q.press('Enter');await expect(page).toHaveURL(/w1c31$/);await expect(page.locator('#c_t')).toHaveValue('Chương 31: Đoạn đường 31');await expect(page.locator('#toast')).toContainText('Đã giữ nháp');await page.waitForTimeout(1100);
 const N=await page.evaluate(()=>[localStorage.getItem('stdr:w1:w1c30'),localStorage.getItem('stdr:w1:w1c31')]);expect(JSON.parse(N[0])).toMatchObject({t:'Chương 30: Tên mới',v:'Tập 2'});expect(JSON.parse(N[0]).c).toContain('Nội dung chương 30');expect(N[1]).toBeNull();
 await b.click();await q.fill('30');await L.click();await expect(page.locator('#c_dr')).toBeVisible();await page.click('#c_rs');await expect(page.locator('#c_t')).toHaveValue('Chương 30: Tên mới');expect(page.errs).toEqual([]);
});
test('Gõ xong rời khung sửa ngay thì nháp vẫn giữ đủ, không lẫn sang chương khác',async({page})=>{
 await mo(page,'#viet/c/w1/w1c12');await page.fill('#c_t','Chương 12: Vừa gõ');await page.evaluate(()=>location.hash='#viet/c/w1/w1c13');await expect(page.locator('#c_t')).toHaveValue('Chương 13: Đoạn đường 13');await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('stdr:w1:w1c12')||'{}').t)).toBe('Chương 12: Vừa gõ');
 const N=await page.evaluate(()=>[JSON.parse(localStorage.getItem('stdr:w1:w1c12')),localStorage.getItem('stdr:w1:w1c13')]);expect(N[0].c).toContain('Nội dung chương 12');expect(N[0].v).toBe('Tập 1');expect(N[1]).toBeNull();expect(page.errs).toEqual([]);
});
test('Chương chỉ có ảnh và chương mới cũng có nút Tìm chương',async({page})=>{
 await mo(page,'#viet/c/w1/w1c50',360);const b=page.locator('#c_fd');await expect(page.locator('textarea#c_c')).toBeVisible();expect(await tran(page)).toBeLessThanOrEqual(0);await page.locator('#c_c').fill('[img:https://x.supabase.co/storage/v1/object/public/covers/b.webp]');await b.click();await page.locator('#c_fdp input').fill('lời dẫn');await page.locator('#c_fdp a').click();await expect(page).toHaveURL(/w1c0$/);await expect(page.locator('#c_t')).toHaveValue('Lời dẫn');
 expect(JSON.parse(await page.evaluate(()=>localStorage.getItem('stdr:w1:w1c50'))).c).toContain('b.webp');await page.evaluate(()=>location.hash='#viet/c/w1/moi');await expect(page.locator('.stceh h2')).toHaveText('Chương mới');await b.click();await expect(page.locator('#c_fdp [aria-current]')).toHaveCount(0);await expect(page.locator('#c_fdp a')).toHaveCount(61);expect(page.errs).toEqual([]);
});
