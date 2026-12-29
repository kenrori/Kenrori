// Trang Tiện ích: phần giới thiệu công cụ, hộp hướng dẫn đánh dấu từng bước (js/tien-ich.js)
const {test,expect}=require('./khung.cjs');const fs=require('node:fs');
const D=JSON.parse(fs.readFileSync('data.json','utf8'));
const HD='1. Tải Tampermonkey|https://chromewebstore.google.com/detail/tampermonkey/abc\n2. Bật cho phép tập lệnh người dùng\n3. Cài đặt|https://greasyfork.org/vi/scripts/1-copy\nEnjoy\n4. Enjoy';
const P=[
 {title:'Copy Thử',cat:'Userscript',own:true,status:'Đang phát triển',date:'2026-11-30',plat:['Windows'],desc:'bỏ chặn bôi đen, Ctrl+C trên mọi trang. Lọc chữ rác ẩn. Xem https://vi-du.org/?q=Ctrl+C',links:[{label:'Tampermonkey',url:'https://www.tampermonkey.net/'},{label:'Tool',url:'https://greasyfork.org/vi/scripts/1-copy'}],howto:HD},
 {title:'Tải Sách <b>Thử</b>',cat:'Userscript',own:true,desc:'Tải light novel về <i>file</i> sách.\n- bật được cho trang bất kỳ\nAlt + Shift + C: copy cả chương\nXuất ra: EPUB, Word, PDF',links:[{label:'Script',url:'https://greasyfork.org/vi/scripts/2'},{label:'Xấu',url:'javascript:alert(1)'}]},
 {title:'Phần Mềm Ngoài',cat:'Phần mềm',kind:'tool',price:'Miễn phí',plat:['Windows','Linux'],desc:'Mô tả rất dài. '.repeat(40),links:[{label:'Trang chủ',url:'https://vi-du.org'}],howto:'Mở lên là dùng được.'},
 {title:'VNDB Thử',kind:'website',cat:'Database',desc:'Tra cứu visual novel.',tags:['vn'],links:[{label:'Mở',url:'https://vndb.org'}]},
 {title:'Đang giấu',cat:'Phần mềm',hidden:true,links:[{label:'x',url:'https://vi-du.org'}]}];
const open=async(page,hash='#tien-ich',{w=1280,h=900,init,them}={})=>{const d=structuredClone(D);d.projects=structuredClone(P);delete d.projectGroups;delete d.projectTags;them?.(d);d.site.sb=null;d.site.notices=[];page.errs=[];page.on('pageerror',e=>page.errs.push(e.message));
 await page.addInitScript(()=>{localStorage.setItem('kk_hide','1');localStorage.setItem('mua','0')});if(init)await page.addInitScript(init);
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.pathname.endsWith('/data.json'))return r.fulfill({json:d});return u.hostname==='127.0.0.1'?r.continue():r.abort()});
 await page.setViewportSize({width:w,height:h});await page.goto('/'+hash);if(hash.startsWith('#tien-ich'))await expect(page.locator('.ti,.tw').first()).toBeVisible({timeout:15000})};
const tran=page=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);

test('Giới thiệu: câu mở đầu, việc làm được, phím tắt, định dạng tách riêng; nút nói rõ bấm vào sẽ được gì',async({page})=>{
 await open(page);await expect(page.locator('.ti')).toHaveCount(3);
 // tất cả chung một lưới, không chia nhóm, thứ tự như trong trang quản trị
 await expect(page.locator('#tig > .tig > .ti h3')).toHaveText(['Copy Thử','Tải Sách <b>Thử</b>','Phần Mềm Ngoài']);await expect(page.locator('.ti-group')).toHaveCount(0);
 const a=page.locator('.ti').nth(0),b=page.locator('.ti').nth(1),c=page.locator('.ti').nth(2);await expect(a.locator('.tim')).toHaveText('Userscript, Kenrori làm, chạy trên Windows');await expect(c.locator('.tim')).not.toContainText('Kenrori làm');
 // viết mỗi ý một dòng
 await expect(b.locator('.tid')).toHaveText('Tải light novel về <i>file</i> sách.');await expect(b.locator('.til li')).toHaveText(['Bật được cho trang bất kỳ']);await expect(b.locator('.tip dt')).toHaveText(['Alt+Shift+C']);await expect(b.locator('.tip kbd')).toHaveText(['Alt','Shift','C']);await expect(b.locator('.tip dd')).toHaveText(['Copy cả chương']);
 await expect(b.locator('.tit b')).toHaveText('Xuất ra');await expect(b.locator('.tit li')).toHaveText(['EPUB','Word','PDF']);
 // viết liền một khối vẫn tách được
 await expect(a.locator('.tid')).toContainText('Bỏ chặn bôi đen');await expect(a.locator('.tid')).not.toContainText('Lọc chữ rác');await expect(a.locator('.til li').first()).toHaveText('Lọc chữ rác ẩn');
 await expect(a.locator('.acts a')).toHaveText(['Cài từ Greasy Fork']);await expect(a.locator('.tinq')).toHaveText('Cần cài trước: Tampermonkey');await expect(c.locator('.acts a')).toHaveText(['Trang chủ']);
 // chữ của người quản trị luôn là chữ, link lạ bị bỏ, phím tắt trong link không làm hỏng link
 await expect(b.locator('h3')).toHaveText('Tải Sách <b>Thử</b>');await expect(b.locator('.acts a')).toHaveCount(1);await expect(page.locator('a[href^="javascript"]')).toHaveCount(0);
 await expect(a.locator('.tid kbd').first()).toHaveText('Ctrl+C');await expect(a.locator('.til a')).toHaveAttribute('href','https://vi-du.org/?q=Ctrl+C');expect(page.errs).toEqual([]);
});
test('Hướng dẫn: đánh dấu từng bước, nhớ khi mở lại, làm lại từ đầu',async({page})=>{
 await open(page);const nut=page.locator('.ti').first().getByRole('button',{name:'Hướng dẫn'});await nut.click();
 const g=page.locator('#tidlg');await expect(g).toBeVisible();await expect(g.locator('.thi')).toHaveCount(3);await expect(g).not.toContainText('|http');await expect(g.locator('.the')).toHaveText('Enjoy');
 await expect(g.locator('.tha a')).toHaveText(['Mở Chrome Web Store','Mở Greasy Fork']);for(const x of await g.locator('.tha a').all()){await expect(x).toHaveAttribute('target','_blank');await expect(x).toHaveAttribute('rel','noopener')}
 await expect(g.locator('.thi.now h3')).toHaveText('Tải Tampermonkey');
 await g.getByRole('button',{name:'Đánh dấu xong bước 1'}).click();await expect(g.locator('[role=status]')).toHaveText('Đã xong 1/3 bước.');await expect(g.locator('.thi.now h3')).toHaveText('Bật cho phép tập lệnh người dùng');
 await page.keyboard.press('Escape');await expect(g).toBeHidden();await expect(nut).toBeFocused();
 await page.reload();await expect(page.locator('.ti').first()).toBeVisible();await nut.click();await expect(g.locator('.thn').first()).toHaveAttribute('aria-pressed','true');await expect(g.locator('[role=status]')).toHaveText('Đã xong 1/3 bước.');
 await g.getByRole('button',{name:'Đánh dấu xong bước 2'}).click();await g.getByRole('button',{name:'Đánh dấu xong bước 3'}).click();await expect(g.locator('[role=status]')).toHaveText('Xong cả 3 bước.');
 await g.getByRole('button',{name:'Làm lại từ đầu'}).click();await expect(g.locator('[aria-pressed=true]')).toHaveCount(0);
 await g.getByRole('button',{name:'Đóng'}).click();await expect(g).toBeHidden();expect(page.errs).toEqual([]);
});
test('Hướng dẫn đổi số bước thì không giữ dấu cũ; hướng dẫn không có bước vẫn đọc được',async({page})=>{
 await open(page,'#tien-ich',{init:()=>localStorage.setItem('tih:Copy Thử','{"n":9,"d":[0,1]}')});
 await page.locator('.ti').first().getByRole('button',{name:'Hướng dẫn'}).click();const g=page.locator('#tidlg');await expect(g.locator('.thi')).toHaveCount(3);await expect(g.locator('[aria-pressed=true]')).toHaveCount(0);await page.keyboard.press('Escape');
 await page.locator('.ti[data-o="0"]').getByRole('button',{name:'Hướng dẫn'}).click();await expect(g).toContainText('Mở lên là dùng được.');await expect(g.locator('.thi,.thf,.thp')).toHaveCount(0);
});
test('Tổng thời gian chỉ hiện khi bước nào cũng có ghi phút',async({page})=>{
 await open(page);const dau=page.locator('#tidlg .thh p'),mo=async h=>{await page.evaluate(h=>{document.querySelector('#tidlg')?.close();DATA.projects[0].howto=h;KTI.how(0)},h)};
 await mo('1. Tải về máy: 2 phút.\n2. Cài đặt vào máy: 1-3 phút.');await expect(dau).toHaveText('Hướng dẫn 2 bước, khoảng 5 phút');
 await mo('1. Tải về máy: 2 phút.\n2. Đợi tải cho xong');await expect(dau).toHaveText('Hướng dẫn 2 bước');
});
test('Tìm, lọc và Xem thêm vẫn chạy như trước, chuyển sang tab Website',async({page})=>{
 await open(page);await page.fill('#tiq','EPUB');await expect(page.locator('.ti:visible')).toHaveCount(1);await page.fill('#tiq','khong co gi');await expect(page.locator('#ti0')).toBeVisible();await page.fill('#tiq','');
 await page.click('#tibar .fpc[data-to]');await expect(page.locator('.ti:visible')).toHaveCount(2);await page.click('#tibar .fpc[data-tc="Phần mềm"]');await expect(page.locator('.ti:visible')).toHaveCount(1);
 const m=page.locator('.ti[data-o="0"] .timore');await expect(m).toBeVisible();await m.click();await expect(m).toHaveText('Thu gọn');await expect(page.locator('.ti[data-o="0"] .tid')).toHaveClass(/open/);
 await page.click('.ti-tabs a[href="#tien-ich/website"]');await expect(page.locator('.tw')).toHaveCount(1);await expect(page.locator('.twl')).toHaveAttribute('href','https://vndb.org');
});
test('Ô tìm kiếm chung ra tiện ích dù chưa mở trang Tiện ích lần nào',async({page})=>{
 await open(page,'#about');await page.click('#q');await page.keyboard.type('copy thử');await expect(page.locator('#tisr .ti')).toHaveCount(1);await page.locator('#tisr').getByRole('button',{name:'Hướng dẫn'}).click();await expect(page.locator('#tidlg .thi')).toHaveCount(3);expect(page.errs).toEqual([]);
});
test('Mở trang Tiện ích chỉ tính một lượt xem',async({page})=>{
 await open(page,'#tien-ich',{init:()=>{window.LUOT=[];window.goatcounter={count:x=>LUOT.push(x.path)}}});await page.waitForTimeout(400);
 expect(await page.evaluate(()=>LUOT.filter(x=>/tien-ich/.test(x)).length)).toBe(1);
});
for(const [w,h] of [[320,568],[390,844],[768,1024]])test(`Không tràn ngang, hộp hướng dẫn nằm gọn trong màn hình ${w}px`,async({page})=>{
 await open(page,'#tien-ich',{w,h});expect(await tran(page)).toBeLessThanOrEqual(0);
 await page.locator('.ti').first().getByRole('button',{name:'Hướng dẫn'}).click();const g=page.locator('#tidlg');await page.waitForTimeout(350);const b=await g.boundingBox();
 expect(b.x).toBeGreaterThanOrEqual(0);expect(b.x+b.width).toBeLessThanOrEqual(w+.5);expect(b.y).toBeGreaterThanOrEqual(0);expect(b.y+b.height).toBeLessThanOrEqual(h+.5);
 for(const x of await g.locator('.thn,.thx,.tha a').all()){const k=await x.boundingBox();expect(Math.min(k.width,k.height)).toBeGreaterThanOrEqual(42)}
 expect(await g.evaluate(x=>x.querySelector('.thb').scrollWidth-x.querySelector('.thb').clientWidth)).toBeLessThanOrEqual(0);
});

/* ----- Tab Website: nhãn chính, nhãn phụ, ghim, 18+, hai kiểu xem ----- */
const wb=(title,cat,tags,o={})=>({title,kind:'website',cat,tags,desc:'Mô tả '+title+'.',lang:'Tiếng Anh',links:[{label:'Mở website',url:'https://'+title.toLowerCase().replace(/\W/g,'')+'.org/'}],...o});
const WS=d=>{d.projects=[wb('Alpha','Torrent',['Anime','Manga']),wb('Beta','Database',['anime']),wb('Gamma','Novel',['Raw'],{pin:true,desc:'Tra cứu tiểu thuyết. '.repeat(30),links:[{label:'Mở website',url:'https://gamma.org/'},{label:'Tải về',url:'https://gamma.org/tai'}],howto:'1. Mở trang\n2. Bấm tải'}),wb('Delta','Torrent',['Linux']),wb('Kín','Torrent',['Anime'],{adult:true}),...P.filter(x=>x.kind!=='website')];d.projectGroups=[{name:'Torrent',color:'ngoc'},{name:'Database',color:'lam'}]};
const web=(page,o={})=>open(page,'#tien-ich/website',{them:WS,...o}),ten=page=>page.locator('.tw:visible .twl').allTextContents(),phu=page=>page.locator('#tws label').allTextContents(),chinh=page=>page.locator('.twm0 button:visible').allTextContents();
test('Website: một nhãn chính, nhiều nhãn phụ; nhãn phụ đổi theo nhóm đang chọn',async({page})=>{
 await web(page);expect(await ten(page)).toEqual(['Gamma','Alpha','Beta','Delta']);expect(await chinh(page)).toEqual(['Tất cả4','Torrent2','Database1','Novel1']);expect(await phu(page)).toEqual(['Anime2','Manga1','Raw1','Linux1']);await expect(page.locator('#twn')).toHaveText('4 trang');
 await expect(page.locator('.tw').first().locator('.twg')).toHaveText('NovelRaw');await expect(page.locator('.tw').first()).toHaveClass(/\bto\b/);
 await page.locator('#tws label',{hasText:'Anime'}).click();expect(await ten(page)).toEqual(['Alpha','Beta']);await page.locator('#tws label',{hasText:'Linux'}).click();expect(await ten(page)).toEqual(['Alpha','Beta','Delta']);await page.click('#twb');expect(await ten(page)).toHaveLength(4);await expect(page.locator('#twb')).toBeHidden();
 await page.locator('.twm0 button',{hasText:'Torrent'}).click();expect(await ten(page)).toEqual(['Alpha','Delta']);expect(await phu(page)).toEqual(['Anime1','Manga1','Linux1']);await expect(page.locator('.twm0 [aria-pressed=true]')).toHaveText('Torrent2');
 await page.locator('#tws label',{hasText:'Linux'}).click();expect(await ten(page)).toEqual(['Delta']);await page.locator('.twm0 button',{hasText:'Novel'}).click();expect(await ten(page)).toEqual(['Gamma']); // đổi nhóm thì bỏ nhãn phụ cũ
 await page.locator('.twm0 button',{hasText:'Tất cả'}).click();await page.fill('#tiq','mo ta beta');expect(await ten(page)).toEqual(['Beta']);await page.fill('#tiq','khong co');await expect(page.locator('#ti0')).toBeVisible();await expect(page.locator('#twn')).toHaveText('0 trang');expect(page.errs).toEqual([]);
});
test('Website: ghim nhớ trên máy, bỏ ghim được cả trang chủ web đã ghim, con trỏ không nhảy',async({page})=>{
 await web(page);const g=t=>page.getByRole('button',{name:`Ghim ${t} lên đầu`});await expect(g('Gamma')).toHaveAttribute('aria-pressed','true');await g('Delta').click();expect(await ten(page)).toEqual(['Gamma','Delta','Alpha','Beta']);await expect(g('Delta')).toBeFocused();
 await g('Gamma').click();expect(await ten(page)).toEqual(['Delta','Alpha','Beta','Gamma']);await expect(page.locator('.tw.to .twl')).toHaveText('Delta');await page.reload();await expect(page.locator('.tw').first()).toBeVisible();expect(await ten(page)).toEqual(['Delta','Alpha','Beta','Gamma']);
 await g('Delta').click();await g('Gamma').click();expect(await page.evaluate(()=>localStorage.getItem('tighim'))).toBe('{}');expect(await ten(page)).toEqual(['Gamma','Alpha','Beta','Delta']);
});
test('Website 18+: ẩn sẵn, hỏi tuổi một lần, ô tìm chung cũng không hiện khi chưa bật',async({page})=>{
 let hoi=0,ok=false;page.on('dialog',d=>{hoi++;ok?d.accept():d.dismiss()});await web(page);await expect(page.locator('.tw18')).toBeHidden();const o=page.getByLabel('Hiện trang 18+');await o.click();expect(hoi).toBe(1);await expect(o).not.toBeChecked();await expect(page.locator('.tw18')).toBeHidden();
 await page.click('#q');await page.keyboard.type('kín');await page.waitForTimeout(150);await expect(page.locator('#tisr .tw')).toHaveCount(0);await page.goto('/#home');await page.goto('/#tien-ich/website');
 ok=true;await o.click();expect(hoi).toBe(2);await expect(page.locator('.tw18')).toBeVisible();expect((await chinh(page))[1]).toBe('Torrent3');await expect(page.locator('.ti-tabs [aria-current] em')).toHaveText('5');await page.reload();await expect(page.locator('.tw18')).toBeVisible();await expect(o).toBeChecked();expect(hoi).toBe(2);
 await page.click('#q');await page.keyboard.type('kín');await expect(page.locator('#tisr .tw')).toHaveCount(1);await expect(page.locator('#tisr button.twp')).toHaveCount(0);await page.goto('/#home');await page.goto('/#tien-ich/website');await o.click();await expect(page.locator('.tw18')).toBeHidden();
});
test('Website: kiểu xem nhớ lại; nút phụ, Xem thêm, Hướng dẫn bấm được trên thẻ có link phủ kín',async({page})=>{
 await web(page);await expect(page.locator('.tw').first().locator('.twa')).toBeVisible();await page.getByRole('button',{name:'Gọn'}).click();await expect(page.locator('.tw').first().locator('.twa')).toBeHidden();await page.reload();await expect(page.locator('#tig')).toHaveClass(/gon/);await page.getByRole('button',{name:'Có ảnh'}).click();
 const a=page.locator('.tw').first();await a.locator('.timore').click();await expect(a.locator('.tid')).toHaveClass(/open/);await a.getByRole('button',{name:'Hướng dẫn'}).click();await expect(page.locator('#tidlg .thi')).toHaveCount(2);await page.keyboard.press('Escape');await expect(page.locator('#tidlg')).toBeHidden();
 await a.getByRole('link',{name:'Tải về'}).click({trial:true});await a.locator('.twp').click({trial:true}); // bấm thử: Playwright báo lỗi nếu có thứ khác che nút
 expect(await a.locator('.twm').evaluate(x=>{x.scrollIntoView({block:'center',behavior:'instant'});const b=x.getBoundingClientRect();return document.elementFromPoint(b.x+4,b.y+b.height/2)?.closest('a')?.href})).toBe('https://gamma.org/');expect(page.errs).toEqual([]);
});
for(const [w,h] of [[320,568],[390,844],[1360,800]])test(`Hai ô Công cụ và Website: to, bằng nhau, đủ chữ, có số lượng ${w}px`,async({page})=>{
 await web(page,{w,h});const T=page.locator('.ti-tabs a');await expect(T.locator('b')).toHaveText(['Công cụ','Website']);await expect(T.locator('em')).toHaveText(['3','4']);await expect(T.nth(1)).toHaveAttribute('aria-current','page');
 const [a,b]=[await T.nth(0).boundingBox(),await T.nth(1).boundingBox()];expect(Math.abs(a.width-b.width)).toBeLessThan(1);expect(a.y).toBe(b.y);expect(a.height).toBeGreaterThanOrEqual(w>640?80:48);expect(a.width+b.width).toBeGreaterThan((await page.locator('#tibar').boundingBox()).width*.94);
 for(const x of await T.locator('b').all())expect(await x.evaluate(e=>e.scrollWidth-e.clientWidth)).toBeLessThanOrEqual(0);await T.nth(0).click();await expect(T.nth(0)).toHaveAttribute('aria-current','page');await expect(page.locator('.ti')).toHaveCount(3);expect(page.errs).toEqual([]);
});
for(const [w,xem] of [[390,'gon'],[390,'anh'],[1360,'anh'],[1360,'gon']])test(`Đầu thẻ website: có bìa thì logo tròn đè lên bìa, tên bên cạnh dưới bìa; không bìa thì cùng hàng ${w}px ${xem}`,async({page})=>{
 await web(page,{w,h:900,them:d=>{WS(d);d.projects[1].title='Tên Trang Rất Dài Phải Xuống Dòng Thứ Hai Trong Thẻ';d.projects[1].links[0].url='https://mot-ten-mien-rat-la-dai-khong-vua-mot-dong.vi-du.org/'}});await page.locator(`[data-x="${xem}"]`).click();let nho=0;
 for(const t of await page.locator('.tw:visible').all()){const o=async q=>{const b=await t.locator(q).first().boundingBox();return {...b,d:b.y+b.height,p:b.x+b.width,g:b.y+b.height/2}},L=await o('.twi:visible'),T=await o('.twn>div'),G=await o('.twp'),M=await o('.tid'),K=await o('.twt');expect((await o('.twn small')).height).toBeLessThan(28);expect(Math.abs(L.x-M.x)).toBeLessThanOrEqual(1);expect(T.x).toBeGreaterThan(L.p+8);expect(M.y).toBeGreaterThan(Math.max(L.d,T.d));
  if(await t.locator('.twa').isVisible()){nho++;const B=await o('.twa');expect(B.d-L.y).toBeGreaterThan(L.height*.25);expect(L.d-B.d).toBeGreaterThan(L.height*.5);expect(await t.locator('.twi:visible').evaluate(e=>getComputedStyle(e).borderRadius)).toBe('50%');expect(T.y).toBeGreaterThanOrEqual(B.d);expect(T.p).toBeGreaterThan(K.p-22);expect(G.y).toBeGreaterThanOrEqual(B.y);expect(G.d).toBeLessThanOrEqual(B.d);expect(G.p).toBeGreaterThan(B.p-12)}
  else{expect(Math.abs(L.g-T.g)).toBeLessThanOrEqual(1);expect(Math.abs(G.g-T.g)).toBeLessThanOrEqual(1)}}
 expect(nho).toBe({'390gon':1,'390anh':4,'1360anh':4,'1360gon':0}[w+xem]);
 if(w===1360&&xem==='anh'){const o=q=>page.locator('.tw.to'+q).boundingBox(),K=await o(''),B=await o(' .twa'),C=await o(' .twt');expect(B.width).toBeGreaterThan(K.width-4);expect(B.height).toBeGreaterThanOrEqual(219);expect(Math.abs(K.height-B.height-C.height)).toBeLessThanOrEqual(3)} // thẻ ghim: bìa trải hết bề ngang và kín thẻ
});
for(const w of [320,390,1360])test('Lọc theo ngôn ngữ cạnh nút lưới: số trang theo nhóm, đi cùng nhãn, không đếm trang 18+ đang ẩn '+w,async({page})=>{
 page.on('dialog',d=>d.accept());await web(page,{w,h:900,them:d=>{WS(d);const L=['Tiếng Anh','Tiếng Nhật','Tiếng Anh','Tiếng Nhật','Tiếng Nhật'];d.projects.slice(0,5).forEach((x,i)=>x.lang=L[i]);delete d.projects[2].lang}});
 const o=page.getByLabel('Lọc theo ngôn ngữ'),muc=()=>o.locator('option').allTextContents(),em=page.locator('.ti-tabs [aria-current] em');expect(await muc()).toEqual(['Mọi ngôn ngữ','Tiếng Nhật (2)','Tiếng Anh (1)']);
 const a=await o.boundingBox(),b=await page.locator('.twv').boundingBox();expect(a.height).toBeGreaterThanOrEqual(44);expect(a.width).toBeGreaterThan(100);if(w===320){expect(a.y).toBeGreaterThan(b.y+b.height);expect(a.width).toBeGreaterThan(250)}else{expect(b.x-a.x-a.width).toBeGreaterThan(4);expect(b.x-a.x-a.width).toBeLessThan(16);expect(Math.abs(a.y+a.height/2-b.y-b.height/2)).toBeLessThanOrEqual(2)}expect(await tran(page)).toBeLessThanOrEqual(0);
 await o.selectOption('tieng nhat');expect(await ten(page)).toEqual(['Beta','Delta']);expect(await o.evaluate(e=>{const x=document.createElement('canvas').getContext('2d'),c=getComputedStyle(e);x.font=c.font;return e.clientWidth-parseFloat(c.paddingLeft)-parseFloat(c.paddingRight)-x.measureText(e.selectedOptions[0].text).width})).toBeGreaterThanOrEqual(-1);if(w>480){const n=await page.locator('#twn').boundingBox();expect(a.x-n.x-n.width).toBeGreaterThanOrEqual(8)}expect(await chinh(page)).toEqual(['Tất cả2','Torrent1','Database1']);expect(await phu(page)).toEqual(['Anime1','Linux1']);await expect(em).toHaveText('4');await expect(page.locator('#twn')).toHaveText('2 trang');await expect(page.locator('.twng')).toHaveClass(/on/);
 await page.locator('.twm0 button',{hasText:'Torrent'}).click();expect(await ten(page)).toEqual(['Delta']);await expect(o).toHaveValue('tieng nhat');expect(await muc()).toEqual(['Mọi ngôn ngữ','Tiếng Anh (1)','Tiếng Nhật (1)']);
 await page.getByLabel('Hiện trang 18+').evaluate(e=>e.click());expect(await ten(page)).toEqual(['Delta','Kín']);await expect(em).toHaveText('5');await o.selectOption('');expect(await ten(page)).toEqual(['Alpha','Delta','Kín']);await page.locator('.twm0 button',{hasText:'Tất cả'}).click();expect(await ten(page)).toEqual(['Gamma','Alpha','Beta','Delta','Kín']);expect(page.errs).toEqual([]);
});
const NHIEU=d=>{WS(d);d.projects.push(...Array.from({length:24},(_,i)=>({title:'Trang '+(i+1),kind:'website',cat:'Torrent',tags:['Nhãn số '+(i+1)],desc:'Mô tả ngắn.',links:[{url:'https://t'+(i+1)+'.vi-du.org/'}]})))}; // cột nhãn dài hơn màn hình
for(const [w,h] of [[1360,700],[1920,1080]])test(`Cột nhãn cuộn riêng, đáy cột luôn trong màn hình ${w}x${h}`,async({page})=>{
 await web(page,{w,h,them:NHIEU});const cot=page.locator('.twc'),day=async()=>{const b=await cot.boundingBox();return b.y+b.height},cuon=()=>cot.evaluate(e=>[Math.round(e.scrollTop),e.scrollHeight-e.clientHeight]),trang=()=>page.evaluate(()=>scrollY),cuoi=page.locator('#tws label').last();
 await expect(page.locator('#tws label')).toHaveCount(28);expect(await day()).toBeLessThanOrEqual(h);expect((await cuon())[1]).toBeGreaterThan(100);await expect(cuoi).not.toBeInViewport();
 const b=await cot.boundingBox();await page.mouse.move(b.x+90,b.y+120);await page.mouse.wheel(0,150);await expect.poll(async()=>(await cuon())[0]).toBeGreaterThan(100);expect(await trang()).toBe(0); // lăn chuột trên cột thì cột chạy, trang đứng yên
 await page.evaluate(()=>scrollTo({top:700,behavior:'instant'}));await expect.poll(day).toBeGreaterThan(h-40);expect(await day()).toBeLessThanOrEqual(h);await cot.evaluate(e=>e.scrollTop=1e5);await expect(cuoi).toBeInViewport({ratio:1});await cuoi.click();expect(await ten(page)).toHaveLength(1);expect(await day()).toBeLessThanOrEqual(h+1);expect(await tran(page)).toBeLessThanOrEqual(0);
 await page.click('#twb');expect((await ten(page)).length).toBeGreaterThan(20);await page.evaluate(()=>location.hash='#home');await expect(page.locator('.twc')).toHaveCount(0);await page.evaluate(()=>scrollTo(0,50));expect(page.errs).toEqual([]);
});
test('Cửa sổ hẹp dùng chuột: nhãn xuống dòng, thấy đủ mà không cần vuốt ngang',async({page})=>{
 await web(page,{w:800,h:900,them:NHIEU});await expect(page.locator('#tws label').last()).toBeVisible();expect(await page.locator('.tws').evaluate(e=>e.scrollWidth-e.clientWidth)).toBeLessThanOrEqual(0);expect(await page.locator('#tws label').evaluateAll(L=>L.every(x=>{const b=x.getBoundingClientRect();return b.left>=0&&b.right<=innerWidth}))).toBe(true);expect(await page.locator('.twc').evaluate(e=>e.scrollHeight-e.clientHeight)).toBeLessThanOrEqual(0);expect(await tran(page)).toBeLessThanOrEqual(0);
});
for(const w of [320,360,390,1360])test('Ô 18+ nằm ngay bên trái ô ngôn ngữ, bật thì đổi màu '+w,async({page})=>{
 page.on('dialog',d=>d.accept());await web(page,{w,h:900,them:d=>{WS(d);d.projects[0].lang='Tiếng Anh';d.projects[1].lang='Tiếng Nhật'}});const o=page.locator('.tw8'),i=page.getByLabel('Hiện trang 18+'),mau=()=>o.evaluate(e=>getComputedStyle(e).backgroundColor);await expect(page.locator('.twc .tw8')).toHaveCount(0);
 const a=await o.boundingBox(),b=await page.locator('.twng').boundingBox(),c=await page.locator('.twv').boundingBox();expect(a.height).toBeGreaterThanOrEqual(44);expect(a.width).toBeGreaterThanOrEqual(44);expect(Math.abs(a.y-c.y)).toBeLessThanOrEqual(1);if(w>350){expect(Math.abs(a.y-b.y)).toBeLessThanOrEqual(1);expect(b.x-a.x-a.width).toBeGreaterThan(4);expect(b.x-a.x-a.width).toBeLessThan(16)}
 await page.mouse.move(1,1);const truoc=await mau();await o.click();await expect(i).toBeChecked();await expect(page.locator('.tw18')).toBeVisible();await page.mouse.move(1,1);await expect.poll(mau).not.toBe(truoc);await i.press('Space');await expect(i).not.toBeChecked();await expect(page.locator('.tw18')).toBeHidden();
 expect(await page.locator('.ti-tabs b').evaluateAll(L=>L.every(x=>x.getClientRects().length===1))).toBe(true);expect(await tran(page)).toBeLessThanOrEqual(0);expect(page.errs).toEqual([]); // tên hai mục lớn không bị ngắt giữa chữ
});
test('Chỉ có một ngôn ngữ thì không hiện ô chọn',async({page})=>{await web(page);await expect(page.locator('.twv')).toBeVisible();await expect(page.locator('#twng')).toHaveCount(0)});
for(const [w,xem] of [[320,'anh'],[390,'gon'],[1360,'anh'],[1360,'gon']])test(`Nhãn 18+ nằm ngay sau tên, không lẫn vào hàng nhãn ${w}px ${xem}`,async({page})=>{
 page.on('dialog',d=>d.accept());await web(page,{w,h:900});await page.locator(`[data-x="${xem}"]`).click();await expect(page.locator('.tw8n:visible')).toHaveCount(0);const o=page.getByLabel('Hiện trang 18+');await o.evaluate(e=>e.click());const t=page.locator('.tw18');await expect(t).toBeVisible();await expect(page.locator('.tw8n:visible')).toHaveCount(1);await expect(t.locator('.twg')).toHaveText('TorrentAnime');
 const a=await t.locator('.twl').boundingBox(),b=await t.locator('.tw8n').boundingBox();expect(b.x).toBeGreaterThanOrEqual(a.x+a.width);expect(b.x-a.x-a.width).toBeLessThan(12);expect(Math.abs(b.y+b.height/2-a.y-a.height/2)).toBeLessThanOrEqual(3);expect(await tran(page)).toBeLessThanOrEqual(0);expect(page.errs).toEqual([]);
});
for(const [w,h] of [[320,568],[390,844],[768,1024],[1360,800]])test(`Website không tràn ngang, nút đủ to ${w}px`,async({page})=>{
 await web(page,{w,h});expect(await tran(page)).toBeLessThanOrEqual(0);if(w<=640)await expect(page.locator('#tig')).toHaveClass(/gon/);for(const x of await page.locator('.twm0 button:visible,.tw:visible .twp,.ti-tabs a').all()){const b=await x.boundingBox();expect(b.height).toBeGreaterThanOrEqual(38);expect(b.width).toBeGreaterThanOrEqual(42)}
 const T=await page.locator('.tw:visible').evaluateAll(L=>L.map(x=>{const b=x.getBoundingClientRect();return [b.left,b.right,x.scrollWidth-x.clientWidth]}));for(const [l,p,d] of T){expect(l).toBeGreaterThanOrEqual(0);expect(p).toBeLessThanOrEqual(w+.5);expect(d).toBeLessThanOrEqual(0)}
});
