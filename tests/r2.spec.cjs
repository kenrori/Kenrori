// Đăng ảnh chương lên Cloudflare R2 bằng khóa trên máy chủ (hàm r2): trình duyệt không giữ khóa, dùng được ở máy công cộng
const {test,expect}=require('./khung.cjs');
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==','base64'),PUB='https://pub-thu.r2.dev';
// may: câu trả lời của máy chủ cho {a:"info"}; phien: có đăng nhập tài khoản web không
async function vao(page,{may={ready:true,missing:[]},st=200,phien=true,r2=PUB,on=true}={}){
 page.goi=[];page.len=[];page.hoi=[];page.dong=true;page.errs=[];page.on('pageerror',e=>page.errs.push(e.message));page.on('dialog',d=>{page.hoi.push(d.message());page.dong?d.accept():d.dismiss()});
 await page.route('**/functions/v1/r2',async r=>{const q=r.request();if(q.method()==='OPTIONS')return r.fulfill({status:200,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'}});const b=q.postDataJSON();page.goi.push({...b,auth:q.headers().authorization});
  const h={'access-control-allow-origin':'*'};if(b.a==='info')return r.fulfill({status:st,headers:h,json:may});if(b.a==='clean')return r.fulfill({headers:h,json:{ok:true}});
  return r.fulfill({headers:h,json:{url:'https://kho.r2.cloudflarestorage.com/kho/'+b.p+'?X-Amz-Signature=tam',headers:{'content-type':'image/webp','cache-control':'public, max-age=31536000, immutable'}}})});
 await page.route('https://kho.r2.cloudflarestorage.com/**',r=>{const q=r.request(),h={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'PUT'};if(q.method()==='OPTIONS')return r.fulfill({status:204,headers:h});page.len.push({m:q.method(),u:new URL(q.url()).pathname,t:q.headers()['content-type'],n:(q.postDataBuffer()||'').length});return r.fulfill({status:page.loiR2?403:200,headers:h,body:page.loiR2||''})});
 await page.route(PUB+'/**',r=>r.fulfill({contentType:'image/png',body:PNG}));
 await page.goto('/admin.html',{waitUntil:'domcontentloaded'});
 await page.evaluate(async({phien,r2,on})=>{window.LUU=[];window.GIT=[];cfg={u:'a',r:'b',b:'main',t:'x'};sessionPin='123456';
  data={site:{r2,r2on:on,sb:{url:'https://thunghiem.supabase.co',key:'cong-khai'}},novels:[{slug:'bo-thu',title:'Bộ Thử',chapters:[]}],manga:[],tips:[],links:[],videos:[],projects:[]};
  window.client26=async()=>({auth:{getSession:async()=>({data:{session:phien?{access_token:'phien-web'}:null}})}});
  window.save=async m=>{LUU.push(m)};window.put=async p=>{GIT.push(p)};window.flush=async()=>{};window.dcNotify=()=>{};
  document.querySelector('#gate').hidden=true;document.querySelector('#app').hidden=false;fillSel();await r2Load();await R2P},{phien,r2,on});
}
const nhap=page=>page.evaluate(async b=>{const u='data:image/png;base64,'+b;document.querySelector('#i_ser').value='0';document.querySelector('#i_cz').checked=false;document.querySelector('#i_dup').checked=false;
 IMP=[{type:'img',t:'Minh họa',vol:'Tập 1',imgs:[u,u],body:[],w:0,on:true},{type:'text',t:'Chương 1',vol:'Tập 1',imgs:[],body:['Nội dung chương một.'],w:4,on:true}];document.querySelector('#i_pub').onclick()},PNG.toString('base64'));
const chuong=page=>page.evaluate(()=>data.novels[0].chapters);

test('Nhập từ file: ảnh minh họa lên R2 qua máy chủ, chữ vẫn ở GitHub, trình duyệt không lưu khóa nào',async({page})=>{
 await vao(page);await expect(page.locator('#r2_st')).toHaveText('Đang dùng khóa trên máy chủ');await expect(page.locator('#r2_srvt')).toContainText('máy công cộng');
 await nhap(page);await expect.poll(async()=>(await chuong(page)).length).toBe(2);await expect.poll(()=>page.evaluate(()=>LUU.length)).toBe(1);
 const [a,b]=await chuong(page);expect(a.r2).toBe(1);expect(a.pages).toHaveLength(2);expect(b.r2).toBeUndefined();expect(page.len.map(x=>x.u)).toEqual(a.pages.map(p=>'/kho/'+p));for(const x of page.len){expect(x.m).toBe('PUT');expect(x.n).toBe(PNG.length);expect(x.t).toBe('image/webp')}
 expect(await page.evaluate(()=>GIT)).toEqual([b.file]);expect(page.goi.every(x=>x.auth==='Bearer phien-web')).toBe(true);
 expect(await page.evaluate(()=>[localStorage.getItem('r2k'),JSON.stringify(localStorage).includes('X-Amz')])).toEqual([null,false]);expect(page.errs).toEqual([]);
});
test('Chưa có khóa ở đâu cả: hỏi trước, Hủy thì không đăng gì, OK thì lên GitHub',async({page})=>{
 await vao(page,{may:{ready:false,missing:['R2_BUCKET']}});await expect(page.locator('#r2_st')).toHaveText('Chưa có khóa');page.dong=false;
 await page.evaluate(()=>{window.confirm=(c=>m=>/^Đăng /.test(m)||c(m))(window.confirm)});
 await nhap(page);await expect(page.locator('#log')).toContainText('Chưa đăng');expect(page.hoi).toHaveLength(1);expect(page.hoi[0]).toContain('R2_BUCKET');expect(await chuong(page)).toEqual([]);expect(await page.evaluate(()=>[GIT,LUU])).toEqual([[],[]]);
 page.dong=true;await nhap(page);await expect.poll(async()=>(await chuong(page)).length).toBe(2);const [a]=await chuong(page);expect(a.r2).toBeUndefined();expect(await page.evaluate(()=>GIT.length)).toBe(3);expect(page.len).toEqual([]);
});
for(const [ten,o] of [['Web chưa đặt kho R2',{r2:''}],['Đã tắt đăng lên R2',{on:false}]])test(ten+': đăng lên GitHub như cũ, không hỏi',async({page})=>{
 await vao(page,o);await nhap(page);await expect.poll(async()=>(await chuong(page)).length).toBe(2);expect((await chuong(page))[0].r2).toBeUndefined();expect(page.hoi.filter(x=>/R2/.test(x))).toEqual([]);expect(page.len).toEqual([]);
});
test('Lý do chưa dùng được nói rõ: chưa đăng nhập, sai vai trò, chưa cài hàm',async({page})=>{
 for(const [o,t] of [[{phien:false},'chưa đăng nhập tài khoản web'],[{may:{error:'role'},st:403},'không phải Quản trị viên'],[{may:{code:'NOT_FOUND'},st:404},'chưa cài hàm r2'],[{may:{ready:false,missing:['R2_ENDPOINT','R2_BUCKET']}},'R2_ENDPOINT, R2_BUCKET']]){await vao(page,o);await expect(page.locator('#r2_srvt')).toContainText(t)}
});
test('Nút Kiểm tra: ghi thử, mở thử, dọn ảnh thử; R2 từ chối thì báo đúng lỗi và không lưu',async({page})=>{
 await vao(page);await page.evaluate(()=>{tab('hist')});await page.fill('#r2_pub',PUB+'/');await page.click('#r2_test');await expect(page.locator('#log')).toContainText('Khóa trên máy chủ hoạt động');
 expect(page.len).toHaveLength(1);expect(page.len[0].u).toMatch(/^\/kho\/_kiemtra\/kenrori-[a-z0-9]+\.png$/);await expect.poll(()=>page.goi.at(-1).a).toBe('clean');expect(await page.evaluate(()=>LUU)).toEqual([]);
 page.loiR2='<Error><Code>SignatureDoesNotMatch</Code></Error>';await page.evaluate(()=>{data.site.r2='https://cu.r2.dev'});await page.click('#r2_test');await expect(page.locator('#log')).toContainText('Sai Secret Access Key');expect(await page.evaluate(()=>[data.site.r2,LUU])).toEqual(['https://cu.r2.dev',[]]);
});
test('Khóa lưu trên máy riêng vẫn dùng được và được ưu tiên',async({page})=>{
 await vao(page,{may:{ready:false,missing:['R2_BUCKET']}});await page.evaluate(async()=>{ls.set('r2k',JSON.stringify(await seal(sessionPin,JSON.stringify({acc:'kho',bucket:'kho',kid:'k',sec:'s'}))));await r2Load();await R2P});
 await expect(page.locator('#r2_st')).toHaveText('Đang dùng khóa trên máy này');await nhap(page);await expect.poll(async()=>(await chuong(page)).length).toBe(2);expect(page.goi.filter(x=>x.a==='put')).toEqual([]);expect(page.len).toHaveLength(2);
});
test('Quán net: mở phiên máy công cộng, vào thẳng không hỏi PIN, đăng ảnh lên R2, máy không giữ lại gì',async({page})=>{
 const len=[],h={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'},D={site:{r2:PUB,r2on:true,sb:{url:'https://thunghiem.supabase.co',key:'cong-khai'}},novels:[{slug:'bo-thu',title:'Bộ Thử',chapters:[]}]};
 page.on('dialog',d=>d.accept());await page.route('**/data.json?**',r=>r.fulfill({json:D}));
 await page.route('**/functions/v1/gh',r=>{const q=r.request();if(q.method()==='OPTIONS')return r.fulfill({headers:h});const b=q.postDataJSON();if(b.a==='info')return r.fulfill({headers:h,json:{u:'a',r:'b',b:'main',who:'Ken',only:null}});if(b.a==='batch')return r.fulfill({headers:h,json:{ok:true}});
  return /data\.json/.test(b.p)?r.fulfill({headers:h,json:{sha:'x',encoding:'base64',content:Buffer.from(JSON.stringify(D)).toString('base64')}}):r.fulfill({status:404,headers:h,json:{message:'Not Found'}})});
 await page.route('**/functions/v1/r2',r=>{const q=r.request();if(q.method()==='OPTIONS')return r.fulfill({headers:h});const b=q.postDataJSON();return r.fulfill({headers:h,json:b.a==='info'?{ready:true,missing:[]}:{url:'https://kho.r2.cloudflarestorage.com/'+b.p,headers:{'content-type':'image/png'}}})});
 await page.route('https://kho.r2.cloudflarestorage.com/**',r=>{if(r.request().method()==='PUT')len.push(new URL(r.request().url()).pathname);return r.fulfill({headers:h})});
 await page.addInitScript(()=>{const q=()=>({select:q,eq:q,order:q,limit:q,in:q,is:q,maybeSingle:async()=>({data:{role:'admin',display_name:'Ken'}}),then:f=>f({data:[]})});window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:{access_token:'phien',user:{id:'u1',email:'a@b.c'}}}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},from:q,rpc:async()=>({data:null})})}});
 await page.goto('/admin.html?cafe=1',{waitUntil:'load'});await expect(page.locator('#cafe h3')).toHaveText('Đang trong phiên máy công cộng');await expect(page.locator('#l_wipe')).toBeHidden();
 await page.click('#a_go');await expect(page.locator('#app')).toBeVisible();await expect(page.locator('#a_pin')).toBeHidden();await page.evaluate(()=>{window.watchLive=()=>{}});
 await nhap(page);await expect.poll(()=>len.length).toBe(2);await expect.poll(async()=>(await chuong(page)).length).toBe(2);expect((await chuong(page))[0].r2).toBe(1);
 const con=await page.evaluate(()=>JSON.stringify(localStorage));expect(con).not.toMatch(/ct|token|acct2|llm2|r2k|cfg2/);
});
test('Xóa sạch dữ liệu trên máy lạ: không còn mã GitHub, khóa hay đăng nhập',async({page})=>{
 await page.goto('/admin.html',{waitUntil:'domcontentloaded'});await page.evaluate(async()=>{for(const k of ['cfg2','admkeep','r2k','llm2','dcwh','sb-thu-auth-token'])localStorage.setItem(k,'{"x":1}');await kdo('readwrite',st=>st.put('x','pin'))});
 page.on('dialog',d=>d.accept());await page.click('#l_wipe');await page.waitForURL(u=>!u.search);await expect(page.locator('#log')).toContainText('Đã xóa sạch');
 expect(await page.evaluate(()=>['cfg2','admkeep','r2k','llm2','dcwh','sb-thu-auth-token'].filter(k=>localStorage.getItem(k)))).toEqual([]);expect(await page.evaluate(()=>kdo('readonly',st=>st.get('pin')))).toBeUndefined();
});
