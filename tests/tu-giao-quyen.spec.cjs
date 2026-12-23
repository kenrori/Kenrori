// Trang Thành viên: chủ web (có mật khẩu kiểm duyệt) tự đặt được vai trò của mình, Quản trị viên thường thì không
const {test,expect}=require('@playwright/test');
const D=JSON.parse(require('node:fs').readFileSync('data.json','utf8'));
const fake=({owner,role})=>{
 const me='11111111-1111-1111-1111-111111111111',o='22222222-2222-2222-2222-222222222222',now=new Date().toISOString();
 const U=[{id:me,display_name:'Chủ Web',email:'a@b.c',role,banned:false,created_at:now,last_sign_in_at:now,works:0,published:0,chapters:0,total:2},{id:o,display_name:'Người Khác',email:'d@e.f',role:'user',banned:false,created_at:now,last_sign_in_at:now,works:0,published:0,chapters:0,total:2}];
 if(owner){localStorage.setItem('cfg2','{}');localStorage.setItem('cmtMod','mat-khau-thu')}localStorage.setItem('kk_hide','1');window.goi=[];
 const from=()=>{const q=new Proxy({},{get:(_,k)=>k==='then'?(a,b)=>Promise.resolve({data:U[0],error:null}).then(a,b):()=>q});return q};
 const rpc=async(n,x)=>{if(n==='tr_edit_list')return {data:[],error:null};if(n!=='st_admin')return {data:null,error:{message:'skip'}};
  if(x.act==='whoami')return {data:{owner:!!x.p,admin:!!x.p||U[0].role==='admin'},error:null};if(x.act==='users')return {data:structuredClone(U),error:null};
  if(x.act==='set_role'){goi.push([x.a.id===me?'mình':'khác',x.a.role,!!x.p]);U.find(u=>u.id===x.a.id).role=x.a.role}return {data:{changed:1},error:null}};
 window.supabase={createClient:()=>({from,rpc,functions:{invoke:async()=>({data:null,error:null})},storage:{from:()=>({})},channel:()=>({on(){return this},subscribe(){return this}}),removeChannel(){},auth:{getSession:async()=>({data:{session:{user:{id:me,email:'a@b.c'}}}}),getUser:async()=>({data:{user:{id:me}}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),signOut:async()=>({})}})};
};
const open=async(page,o,width=1280)=>{
 const d=structuredClone(D);d.site.sb={url:'https://x.supabase.co',key:'k'};d.site.game=false;await page.addInitScript(fake,o);
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.pathname.endsWith('/data.json'))return r.fulfill({contentType:'application/json',body:JSON.stringify(d)});return ['127.0.0.1','localhost'].includes(u.hostname)?r.continue():r.abort()});
 await page.setViewportSize({width,height:880});await page.goto('/#kiem-duyet/tai-khoan');await expect(page.locator('.acr')).toHaveCount(2);
};
for(const w of [390,1280])test(`Thành viên ${w}px: chủ web tự đặt mình làm Quản trị viên`,async({page})=>{
 let said='';page.on('dialog',d=>{said=d.message();d.accept()});await open(page,{owner:true,role:'user'},w);
 const mine=page.locator('.acr').filter({hasText:'Chủ Web'}),box=mine.getByLabel('Vai trò của Chủ Web');await expect(box).toHaveValue('user');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
 await box.selectOption('admin');await expect(mine.locator('.acrb')).toHaveText('Quản trị viên');expect(said).toContain('chính bạn (Chủ Web)');
 expect(await page.evaluate(()=>goi)).toEqual([['mình','admin',true]]);await expect(mine.locator('.acbt',{hasText:/Khóa/})).toHaveCount(0);
});
test('Thành viên: Quản trị viên không có mật khẩu chủ web thì không đổi được vai trò của mình',async({page})=>{
 await open(page,{owner:false,role:'admin'});await expect(page.locator('.acrole')).toHaveCount(1);await expect(page.getByLabel('Vai trò của Người Khác')).toBeVisible();
});
for(const w of [390,820,1100,1280,1500])test(`Thành viên ${w}px: tên và thông tin không bị ép thành cột hẹp`,async({page})=>{
 await open(page,{owner:true,role:'user'},w);const b=await page.locator('.acr').first().locator('.acb').boundingBox();expect(b.width).toBeGreaterThan(220);expect(b.height).toBeLessThan(120);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
