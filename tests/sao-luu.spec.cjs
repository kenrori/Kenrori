// Nút Tải dữ liệu thành viên trong trang quản trị, chạy với máy chủ giả
const {test,expect}=require('@playwright/test'),fs=require('node:fs'),zlib=require('node:zlib'),{build}=require('../sql/khoi-phuc-thanh-vien.cjs');
const N=2350,U='22222222-2222-2222-2222-222222222222';
const DB={chapters:Array.from({length:7},(_,i)=>({id:'c'+i,author_id:U,content:'Nội dung chương "'+i+'" \u{1F338}\n'.repeat(20)})),empty_t:[],gc_owned:Array.from({length:N},(_,i)=>({user_id:U,char_id:i+1,stars:1})),profiles:[{id:U,display_name:'Bạn đọc'}]};
const FILES=[{b:'covers',n:U+'/bia 1#.webp',s:5},{b:'covers',n:U+'/hong.webp',s:5}];
const unzip=b=>{const o={};let p=b.readUInt32LE(b.length-6),n=b.readUInt16LE(b.length-12);while(n--){const m=b.readUInt16LE(p+10),c=b.readUInt32LE(p+20),l=b.readUInt16LE(p+28),h=b.readUInt32LE(p+42),name=b.toString('utf8',p+46,p+46+l),s=h+30+b.readUInt16LE(h+26)+b.readUInt16LE(h+28),d=b.subarray(s,s+c);o[name]=m?zlib.inflateRawSync(d):d;p+=46+l}return o};
async function open(page,{width=390,pw='matkhau-dung',ses=true,fail=null,acct=false}={}){
 page.errs=[];page.on('pageerror',e=>{if(!/^ResizeObserver loop/.test(e.message))page.errs.push(e.message)});await page.setViewportSize({width,height:844});page.bk=[];
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname==='127.0.0.1')return r.continue();
  if(u.pathname.startsWith('/storage/v1/object/public/')){const f=decodeURIComponent(u.pathname);return /hong/.test(f)?r.fulfill({status:404,headers:{'access-control-allow-origin':'*'}}):r.fulfill({body:'ANHTH',headers:{'access-control-allow-origin':'*'}})}
  return r.abort()});
 await page.exposeFunction('__rpc',a=>{page.bk.push(a);if(fail)return {error:fail};if(!a.t)return {data:{v:1,at:'2026-12-26T03:00:00Z',skip:['comment_secret'],users:[{id:U,email:'a@b.c'}],files:FILES,tables:Object.keys(DB).map(t=>({t,n:DB[t].length}))}};
  const off=a.off||0,rows=DB[a.t].slice(off,off+1000);return {data:{t:a.t,rows,next:rows.length?off+rows.length:null}}});
 await page.addInitScript(ses=>{window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:ses?{user:{id:'u'}}:null}})},rpc:async(fn,a)=>fn==='member_backup'?{error:null,...await window.__rpc(a)}:{error:{message:'?'}}})}},ses);
 await page.goto('/admin.html',{waitUntil:'domcontentloaded'});
 await page.evaluate(([pw,acct])=>{if(pw)(window.K26?.store||localStorage).setItem('cmtMod',pw);document.querySelector('#gate').hidden=true;document.querySelector('#app').hidden=false;cfg={u:'a',r:'b',b:'main',t:'x',acct};data={novels:[],manga:[],tips:[],links:[],videos:[],projects:[],site:{sb:{url:'https://x.supabase.co',key:'k'}},rev:1};dash()},[pw,acct]);
}
for(const width of [390,1366])test(`Tải dữ liệu thành viên ${width}px: đủ dòng, đủ ảnh, khôi phục được`,async({page})=>{
 await open(page,{width});const b=page.locator('#bkm_go');await expect(b).toBeVisible();await expect(page.locator('#d_tv + .bkln')).toContainText('chưa tải dữ liệu thành viên lần nào');
 const [d]=await Promise.all([page.waitForEvent('download'),b.click()]);expect(d.suggestedFilename()).toMatch(/^kenrori-thanh-vien-\d{4}-\d\d-\d\d\.zip$/);
 const Z=unzip(fs.readFileSync(await d.path())),B=JSON.parse(Z['du-lieu.json'].toString());
 expect(Object.keys(Z)).toEqual(['DOC-TRUOC.txt','du-lieu.json','anh/covers/'+U+'/bia 1#.webp']);expect(B.tables).toEqual(DB);expect(B.users).toHaveLength(1);expect(Z['anh/covers/'+U+'/bia 1#.webp'].toString()).toBe('ANHTH');
 const T=Z['DOC-TRUOC.txt'].toString();expect(T).toContain('hong.webp');expect(T).toContain('cất kín');expect(build(B).reduce((n,f)=>n+f.rows,0)).toBe(N+8);
 const st=page.locator('#bkm_st');await expect(st).toContainText('2.358 dòng của 1 tài khoản và 1 ảnh');await expect(st).toContainText('1 ảnh không tải được');await expect(b).toBeEnabled();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0);
 await page.evaluate(()=>dash());await expect(page.locator('#d_tv + .bkln')).toContainText('hôm nay');expect(page.errs).toEqual([]);
});
for(const [ten,o,msg] of [['chưa nhập mật khẩu kiểm duyệt',{pw:''},/nhập mật khẩu kiểm duyệt/],['chưa đăng nhập web',{ses:false},/đăng nhập web bằng tài khoản quản trị/],['máy chủ chưa có hàm',{fail:{code:'PGRST202',message:'Could not find the function public.member_backup'}},/sao-luu-thanh-vien\.sql/],['tài khoản không phải quản trị',{fail:{code:'P0001',message:'Hãy đăng nhập web bằng tài khoản quản trị rồi thử lại'}},/tài khoản quản trị/]])
 test('Sao lưu thành viên báo rõ khi '+ten,async({page})=>{await open(page,o);let got=false;page.on('download',()=>got=true);await page.locator('#bkm_go').click();const st=page.locator('#bkm_st');await expect(st).toHaveClass(/\bbad\b/);await expect(st).toContainText(msg);await expect(page.locator('#bkm_go')).toBeEnabled();expect(got).toBe(false);if(!o.fail)expect(page.bk).toEqual([])});
test('Người dùng tài khoản web để biên tập không thấy nút sao lưu thành viên',async({page})=>{await open(page,{acct:true});await expect(page.locator('#dash')).not.toBeEmpty();await expect(page.locator('#bkm_go')).toHaveCount(0)});
