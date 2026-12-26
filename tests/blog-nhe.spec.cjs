// Danh sách Blog chỉ tải phần đầu bài; nội dung chỉ tải khi cần ảnh hoặc đoạn mở đầu, và nhớ lại cho lần sau
const {test,expect}=require('./khung.cjs');
const D=JSON.parse(require('node:fs').readFileSync('data.json','utf8'));
const ME='11111111-1111-4111-8111-111111111111',id=n=>`00000000-0000-4000-8000-00000000000${n}`,gio=n=>new Date(Date.now()-n*36e5).toISOString();
const ANH='<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200"><rect width="320" height="200" fill="#7a6ff0"/></svg>';
const bai=(n,x={})=>({id:id(n),title:'Bài số '+n,content:`<!--kr1--><p>Mở đầu bài ${n} đây.</p><p><img src="https://anh.vi-du.com/trong-${n}.webp"></p><p>${'chữ '.repeat(n*230)}</p>`,cover_url:'',tags:n%2?['Tin']:['Dịch'],published:true,hidden:false,pinned:false,created_at:gio(n),updated_at:gio(n),author_id:ME,author:{id:ME,display_name:'Người Viết',avatar_url:''},...x});
/* Máy chủ giả nói chuyện qua mạng như PostgREST: trả đúng các cột được hỏi, ghi lại bài nào bị lấy nội dung */
const may=(P,o={})=>{const S={P,noi:[],lan:0,...o};S.go=async r=>{
  const q=r.request(),u=new URL(q.url()),h={'access-control-allow-origin':'*','access-control-allow-headers':q.headers()['access-control-request-headers']||'*','access-control-allow-methods':'*'};
  if(q.method()==='OPTIONS')return r.fulfill({status:204,headers:h});
  if(!u.pathname.endsWith('/posts')||q.method()!=='GET')return r.fulfill({headers:h,json:u.pathname.includes('/rpc/')?null:[]});
  const g=k=>u.searchParams.get(k)||'',cot=g('select'),L=(/^in\.\((.*)\)$/.exec(g('id'))||[,''])[1].split(',').map(x=>x.replace(/"/g,'')).filter(Boolean),tim=/^ilike\.%(.*)%$/.exec(g('title'))?.[1];
  let R=S.P.filter(p=>(!L.length||L.includes(p.id))&&(!/^eq\./.test(g('id'))||p.id===g('id').slice(3))&&(!/^neq\./.test(g('id'))||p.id!==g('id').slice(4))&&(g('published')!=='eq.true'||p.published)&&(g('hidden')!=='eq.false'||!p.hidden)&&(!tim||p.title.toLowerCase().includes(tim.toLowerCase())));
  R=R.slice(+g('offset')||0).slice(0,+g('limit')||1e3);const day=/(^|,)content(,|$)/.test(cot);
  if(day){if(S.hong)return r.fulfill({status:500,headers:h,json:{message:'hỏng'}});S.noi.push(...R.map(p=>p.id))}
  if(tim&&S.cham?.[tim])await new Promise(ok=>setTimeout(ok,S.cham[tim]));
  return r.fulfill({headers:h,json:R.map(p=>{const y={...p};if(!day)delete y.content;return y})});
 };return S};
const mo=async(page,S,hash='',dn=false)=>{
 const d=structuredClone(D);d.site.sb={url:'https://x.supabase.co',key:'k'};d.site.game=false;d.site.blog=true;d.site.announce={};d.site.notices=[];d.site.seirin={on:false};page.errs=[];page.on('pageerror',e=>page.errs.push(e.message));
 await page.route(u=>!['127.0.0.1','localhost'].includes(u.hostname),r=>{const h=new URL(r.request().url()).hostname;return h==='x.supabase.co'?S.go(r):h==='anh.vi-du.com'?r.fulfill({contentType:'image/svg+xml',body:ANH}):r.abort()});
 await page.route('**/data.json*',r=>r.fulfill({json:d}));
 await page.addInitScript(([dn,me])=>{localStorage.setItem('kk_hide','1');if(dn){const b=o=>btoa(JSON.stringify(o)).replace(/=+$/,''),exp=Math.floor(Date.now()/1e3)+86400;localStorage.setItem('sb-x-auth-token',JSON.stringify({access_token:`${b({alg:'HS256'})}.${b({sub:me,exp})}.x`,refresh_token:'r',token_type:'bearer',expires_in:86400,expires_at:exp,user:{id:me,email:'a@b.c',aud:'authenticated'}}))}},[dn,ME]);
 await page.setViewportSize({width:390,height:844});await page.goto('/'+hash);
};
test('trang chủ: bài có ảnh bìa không tải nội dung, bài thiếu ảnh bìa chỉ tải một lần',async({page})=>{
 const S=may([bai(1,{cover_url:'https://anh.vi-du.com/bia-1.webp'}),bai(2,{cover_url:'https://anh.vi-du.com/bia-2.webp'}),bai(3),bai(4)]);await mo(page,S);
 const I=page.locator('.blhi');await expect(I).toHaveCount(3,{timeout:15000});
 await expect(I.nth(0).locator('img')).toHaveAttribute('src','https://anh.vi-du.com/bia-1.webp');await expect(I.nth(2).locator('img')).toHaveAttribute('src','https://anh.vi-du.com/trong-3.webp');await expect(I.nth(2)).toContainText('Bài số 3');
 expect(S.noi).toEqual([id(3)]);
 await page.reload();await expect(I).toHaveCount(3,{timeout:15000});await expect(I.nth(2).locator('img')).toHaveAttribute('src','https://anh.vi-du.com/trong-3.webp');expect(S.noi).toEqual([id(3)]);expect(page.errs).toEqual([]);
});
test('trang Blog: ghé lại không tải nội dung nữa, bài vừa sửa thì tải lại đúng bài đó',async({page})=>{
 const S=may([bai(1),bai(2),bai(3),bai(4)]);await mo(page,S,'#blog');
 const T=page.locator('#bll .blt');await expect(T).toHaveCount(4,{timeout:15000});await expect(T.nth(1).locator('.bltx p')).toContainText('Mở đầu bài 2 đây.');await expect(T.nth(1).locator('.blau .mu')).toContainText('2 phút đọc');await expect(T.nth(3).locator('.blau .mu')).toContainText('4 phút đọc');
 expect([...S.noi].sort()).toEqual([1,2,3,4].map(id));S.noi=[];
 await page.reload();await expect(T).toHaveCount(4,{timeout:15000});await expect(T.nth(1).locator('.bltx p')).toContainText('Mở đầu bài 2 đây.');expect(S.noi).toEqual([]);
 S.P[1]={...S.P[1],content:'<!--kr1--><p>Đoạn vừa viết lại.</p>',updated_at:gio(0)};
 await page.reload();await expect(T.nth(1).locator('.bltx p')).toHaveText('Đoạn vừa viết lại.',{timeout:15000});await expect(T.nth(1).locator('.blau .mu')).toContainText('1 phút đọc');expect(S.noi).toEqual([id(2)]);expect(page.errs).toEqual([]);
});
test('trang bài viết: mục Đọc thêm chỉ tải nội dung của ba bài được chọn',async({page})=>{
 const S=may([1,2,3,4,5,6,7,8].map(n=>bai(n)));await mo(page,S,'#blog/'+id(1));
 const R=page.locator('#blrel .blt');await expect(R).toHaveCount(3,{timeout:15000});await expect(R.first().locator('h3')).toHaveText('Bài số 3');await expect(R.first().locator('.bltx p')).toContainText('Mở đầu bài 3 đây.');
 expect(S.noi[0]).toBe(id(1));expect([...S.noi.slice(1)].sort()).toEqual([3,5,7].map(id));expect(page.errs).toEqual([]);
});
test('Bài của tôi: có số chữ như cũ, bản nháp và bài bị ẩn không lưu lại trên máy',async({page})=>{
 const S=may([bai(1),bai(2,{published:false,content:'<!--kr1--><p>Bí mật của bản nháp</p>'}),bai(3,{hidden:true,content:'<!--kr1--><p>Bài đang bị ẩn nhé</p>'})]);await mo(page,S,'#blog/cua-toi',true);
 const R=page.locator('#bll .blr');await expect(R).toHaveCount(3,{timeout:15000});await expect(R.nth(1).locator('.adwm b')).toHaveText('5');await expect(R.nth(0).locator('.adwm b')).toHaveText('235');
 const luu=await page.evaluate(()=>localStorage.getItem('bldg'));expect(luu).toContain('Mở đầu bài 1');expect(luu).not.toMatch(/Bí mật|bị ẩn/);expect(page.errs).toEqual([]);
});
test('gõ tìm nhanh: kết quả cũ về muộn không chen vào danh sách',async({page})=>{
 const S=may([bai(1,{title:'Mưa rào'}),bai(2,{title:'Mưa phùn'}),bai(3,{title:'Nắng hạ'})],{cham:{'mưa':1800}});await mo(page,S,'#blog');
 const T=page.locator('#bll .blt');await expect(T).toHaveCount(3,{timeout:15000});const hoi=page.waitForRequest(r=>/ilike/.test(r.url())&&/%C6%B0a/i.test(r.url()));
 await page.locator('#bq').fill('mưa');await hoi;await page.locator('#bq').fill('nắng');await expect(T).toHaveCount(1);await expect(T.locator('h3')).toHaveText('Nắng hạ');
 await page.waitForTimeout(2200);await expect(T).toHaveCount(1);await expect(T.locator('h3')).toHaveText('Nắng hạ');expect(page.errs).toEqual([]);
});
test('không lấy được nội dung thì danh sách vẫn hiện, không ghi sai số phút đọc',async({page})=>{
 const S=may([bai(1,{cover_url:'https://anh.vi-du.com/bia-1.webp'}),bai(2)],{hong:true});await mo(page,S,'#blog');
 const T=page.locator('#bll .blt');await expect(T).toHaveCount(2,{timeout:15000});await expect(T.nth(0).locator('img')).toHaveAttribute('src','https://anh.vi-du.com/bia-1.webp');await expect(T.nth(1).locator('h3')).toHaveText('Bài số 2');await expect(page.locator('#bll')).not.toContainText('phút đọc');
 expect(await page.evaluate(()=>localStorage.getItem('bldg'))).toBeNull();expect(page.errs).toEqual([]);
});
