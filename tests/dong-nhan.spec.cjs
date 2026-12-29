// Loại Đồng Nhân: đăng trong Admin, có kệ riêng cạnh Light Novel và Web Novel, chỉ hiện khi đã có bộ
const {test,expect}=require('./khung.cjs');
const B=(slug,title,format)=>({slug,title,format,status:'Đang dịch',author:'Ai Đó',desc:'Mô tả.',country:'jp',genres:['Hành động'],cover:'',chapters:[{t:'Chương 1',file:`novels/${slug}/c1.txt`,words:900,date:'2026-12-20'}]});
const D=co=>({rev:1,site:{},novels:[B('nhe','Bộ Nhẹ','Light Novel'),B('mang','Bộ Mạng','Web Novel'),B('cu','Bộ Cũ'),...(co?[B('fan','Bộ Viết Tiếp','Đồng Nhân')]:[])],manga:[],tips:[],links:[],videos:[],projects:[]});
const doc=async(page,hash,co=true)=>{page.errs=[];page.on('pageerror',e=>{if(!/^ResizeObserver loop/.test(e.message))page.errs.push(e.message)});await page.addInitScript(()=>localStorage.setItem('kk_hide','1'));await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname!=='127.0.0.1')return r.abort();return u.pathname.endsWith('/data.json')?r.fulfill({json:D(co)}):r.continue()});await page.goto('/'+hash,{waitUntil:'load'})};
const tran=page=>page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);

for(const w of [320,390,1280])test(`Kệ Đồng Nhân ${w}px: chỉ hiện bộ đồng nhân, các kệ khác không lẫn`,async({page})=>{
 await page.setViewportSize({width:w,height:860});await doc(page,'#dong-nhan');await expect(page.locator('#fpg h1')).toHaveText('Đồng Nhân');await expect(page.locator('#fpres .sc')).toHaveCount(1);await expect(page.locator('#fpres')).toContainText('Bộ Viết Tiếp');expect(await tran(page)).toBeLessThanOrEqual(0);
 expect(await page.locator('#nv a').evaluateAll(L=>L.filter(a=>/^(novels|webnovel|dong-nhan)$/.test(a.dataset.k)).map(a=>a.textContent))).toEqual(['Light Novel2','Web Novel1','Đồng Nhân1']); // bộ cũ không ghi loại vẫn là Light Novel
 if(w<700){const t=page.locator('.fpnav a',{hasText:'Đồng Nhân'});await t.scrollIntoViewIfNeeded();const b=await t.boundingBox();expect(b.x+b.width).toBeLessThanOrEqual(w+1)}
 await page.goto('/#novels');await expect(page.locator('#fpg h1')).toHaveText('Light Novel');await expect(page.locator('#fpres')).not.toContainText('Bộ Viết Tiếp');await page.goto('/#webnovel');await expect(page.locator('#fpg h1')).toHaveText('Web Novel');await expect(page.locator('#fpres .sc')).toHaveCount(1);
 await page.goto('/#novel/fan');await expect(page.locator('.fpill').first()).toHaveText('Đồng Nhân');await expect(page.locator('#nv a.on')).toHaveAttribute('data-k','dong-nhan');expect(page.errs).toEqual([]);
});
test('Trang chủ và trang tìm lọc được Đồng Nhân',async({page})=>{
 await page.setViewportSize({width:390,height:860});await doc(page,'#home');await page.locator('.lutabs [data-f="dn"]').click();await expect(page.locator('#lu')).toContainText('Bộ Viết Tiếp');await expect(page.locator('#lu')).not.toContainText('Bộ Nhẹ');
 await page.locator('#fsh .fstabs button',{hasText:'Đồng Nhân'}).click();await expect(page.locator('#fsh .fsh-p:not([hidden])')).toContainText('Bộ Viết Tiếp');expect(await tran(page)).toBeLessThanOrEqual(0);
 await page.goto('/#tim-kiem');await page.locator('#fso').click();await page.locator('.fc[data-f="k"][data-v="dn"]').click();await expect(page.locator('#fres .sc')).toHaveCount(1);await expect(page.locator('#fres')).toContainText('Bộ Viết Tiếp');expect(page.errs).toEqual([]);
});
test('Chưa có bộ đồng nhân nào thì không hiện mục trống',async({page})=>{
 await page.setViewportSize({width:1280,height:860});await doc(page,'#home',false);await expect(page.locator('#nv a[data-k="novels"]')).toBeVisible();await expect(page.locator('#nv a[data-k="dong-nhan"]')).toHaveCount(0);await expect(page.locator('.lutabs [data-f="dn"]')).toHaveCount(0);
 await page.goto('/#tim-kiem');await expect(page.locator('.fc[data-f="k"]')).toHaveCount(2);await page.goto('/#dong-nhan');await expect(page.locator('#fpres')).toContainText('Chưa có bộ nào');await expect(page.locator('#fpn')).toHaveText('');
});
test('Admin: đăng bộ mới loại Đồng Nhân, lọc, sửa lại và đổi loại',async({page})=>{
 page.errs=[];page.on('pageerror',e=>{if(!/^ResizeObserver loop/.test(e.message))page.errs.push(e.message)});page.on('dialog',d=>d.accept());await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());await page.goto('/admin.html',{waitUntil:'load'});
 await page.evaluate(D=>{cfg={u:'a',r:'b',b:'main',t:'x'};sessionPin='123456';data=D;window.LUU=[];window.save=async m=>{LUU.push(m)};window.put=async()=>{};window.flush=async()=>{};window.dcNotify=()=>{};document.querySelector('#gate').hidden=true;document.querySelector('#app').hidden=false;fillSel();dash();tab('ws');wsHome()},D(false));
 await page.locator('#ws_new').click();await expect(page.locator('#s_kind option')).toHaveText(['Light Novel','Web Novel','Đồng Nhân']);await page.locator('#s_kind').selectOption('dongnhan');
 await page.evaluate(()=>{document.querySelector('#mt_ai').checked=false;return mtApply({title:'Tên từ trang nguồn',orig:'',alts:[],author:['Ai Đó'],artist:[],genres:[],desc:'Mô tả.',cover:'',country:'jp',kind:'webnovel',src:'https://ncode.syosetu.com/n0000aa/',from:'Syosetu'})});await expect(page.locator('#s_kind')).toHaveValue('dongnhan'); // lấy thông tin tự động không đổi loại đã chọn
 await page.locator('#s_title').fill('Bộ Viết Tiếp');await page.locator('#s_desc').fill('Mô tả.');
 await page.evaluate(()=>document.querySelector('#p-series').requestSubmit());await expect.poll(()=>page.evaluate(()=>data.novels.find(s=>s.title==='Bộ Viết Tiếp')?.format)).toBe('Đồng Nhân');await expect.poll(()=>page.evaluate(()=>LUU.length)).toBeGreaterThan(0);
 await page.evaluate(()=>{tab('ws');wsHome()});await page.locator('[data-wf="dn"]').click();await expect(page.locator('#ws_grid .wsc')).toHaveCount(1);await expect(page.locator('#ws_grid')).toContainText('Đồng Nhân, 0 chương');await page.locator('[data-wf="ln"]').click();await expect(page.locator('#ws_grid')).not.toContainText('Bộ Viết Tiếp');
 expect(await page.evaluate(()=>[relName('novel:'+data.novels.find(s=>s.title==='Bộ Viết Tiếp').slug),nLoai('ln'),nLoai('wn'),nLoai('dn')])).toEqual(['Đồng Nhân: Bộ Viết Tiếp',2,1,1]);
 // mở sửa lại thấy đúng loại, đổi sang Web Novel rồi lưu
 await page.evaluate(()=>{tab('man');manage()});await page.evaluate(()=>document.querySelector(`[data-s="novels|${data.novels.findIndex(s=>s.title==='Bộ Viết Tiếp')}"]`).click());await expect(page.locator('#s_kind')).toHaveValue('dongnhan');await expect(page.locator('#s_title')).toHaveValue('Bộ Viết Tiếp');
 await page.evaluate(()=>{document.querySelector('#s_kind').value='webnovel';document.querySelector('#p-series').requestSubmit()});await expect.poll(()=>page.evaluate(()=>data.novels.filter(s=>s.title==='Bộ Viết Tiếp').map(s=>s.format))).toEqual(['Web Novel']);expect(page.errs).toEqual([]);
});
