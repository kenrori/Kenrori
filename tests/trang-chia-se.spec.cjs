// Trang chia sẻ truyen/<bộ>.html: ghi chung một lần lưu với data.json để ảnh bìa khi dán link không bị cũ (js/admin.js: syncShare)
const {test,expect}=require('./khung.cjs');
const B=(slug,x={})=>({slug,title:'Truyện '+slug,format:'Web Novel',author:'Tác giả',desc:'Giới thiệu '+slug,cover:`images/${slug}-cu.jpg`,genres:[],chapters:[],...x});
const mo=async(page,{acct=false}={})=>{page.errs=[];page.on('pageerror',e=>{if(!/^ResizeObserver loop/.test(e.message))page.errs.push(e.message)});await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());await page.goto('/admin.html',{waitUntil:'load'});
 await page.evaluate(({L,acct})=>{cfg={u:'kenrori',r:'Kenrori',b:'main',t:'x',...(acct?{acct:true,uid:'u'}:{})};data={rev:1,site:{tcap:false},novels:L,manga:[],tips:[],links:[],videos:[],projects:[]};window.__lan=[];window.__hong=false;window.flush=async m=>{const F=STAGE.splice(0);if(window.__hong)throw new Error('mất mạng');__lan.push({m,F:F.map(f=>({p:f.path,t:new TextDecoder().decode(Uint8Array.from(atob(f.b64),c=>c.charCodeAt(0)))}))})};window.ghFetch=async()=>({ok:false,status:404,json:async()=>({}),text:async()=>''});window.watchLive=()=>{};window.dcNotify=()=>{}},{L:[B('mot'),B('hai')],acct})};
const luu=(page,m='Lưu')=>page.evaluate(m=>save(m).then(()=>'xong',e=>e.message),m),lan=page=>page.evaluate(()=>__lan.map(x=>x.F.map(f=>f.p))),trang=(page,i,p)=>page.evaluate(([i,p])=>__lan[i].F.find(f=>f.p===p)?.t,[i,p]);

test('Đổi bìa thì trang chia sẻ đi cùng lần lưu; không đổi gì thì không ghi lại',async({page})=>{
 await mo(page);expect(await luu(page)).toBe('xong');expect(await lan(page)).toEqual([['truyen/mot.html','truyen/hai.html','sitemap.xml','data.json','feed.xml']]); // lần đầu bù cho mọi bộ chưa có dấu
 await luu(page);expect((await lan(page))[1]).toEqual(['data.json','feed.xml']);
 await page.evaluate(()=>data.novels[1].cover='images/hai-moi.jpg');await luu(page,'Đổi bìa: hai');expect((await lan(page))[2]).toEqual(['truyen/hai.html','sitemap.xml','data.json','feed.xml']);
 const h=await trang(page,2,'truyen/hai.html');expect(h).toContain('property="og:image" content="https://kenrori.pages.dev/images/hai-moi.jpg"');expect(h).not.toContain('hai-cu.jpg');
 const D=JSON.parse(await trang(page,2,'data.json'));expect(D.novels.every(s=>/^[a-z0-9]+$/.test(s.sh))).toBe(true);
 await page.evaluate(()=>data.novels[0].chapters.push({t:'Chương 1',file:'novels/mot/c1.txt'}));await luu(page);expect((await lan(page))[3]).toEqual(['data.json','feed.xml']);expect(page.errs).toEqual([]); // thêm chương không đụng tới trang chia sẻ
});
test('Lưu hỏng thì lần sau vẫn ghi lại trang chia sẻ',async({page})=>{
 await mo(page);await luu(page);await page.evaluate(()=>{data.novels[0].cover='images/mot-moi.jpg';__hong=true});expect(await luu(page)).toBe('mất mạng');await page.evaluate(()=>__hong=false);await luu(page);expect((await lan(page))[1]).toContain('truyen/mot.html');expect(await trang(page,1,'truyen/mot.html')).toContain('mot-moi.jpg');
});
test('Quản trị viên đổi bìa: không ghi trang chia sẻ, dấu cũ giữ nguyên để chủ web lưu sau thì bù',async({page})=>{
 await mo(page,{acct:true});await page.evaluate(()=>{SITE0=JSON.stringify(data.site);data.novels[0].sh='cu'});expect(await luu(page)).toBe('xong');const F=(await lan(page))[0];expect(F.some(p=>p.startsWith('truyen/'))).toBe(false);expect(await page.evaluate(()=>data.novels.map(s=>s.sh))).toEqual(['cu',null].map(x=>x??undefined));
 await page.evaluate(()=>{delete cfg.acct});await luu(page);expect((await lan(page))[1].filter(p=>p.startsWith('truyen/'))).toEqual(['truyen/mot.html','truyen/hai.html']);
});
