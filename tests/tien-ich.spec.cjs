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
const open=async(page,hash='#tien-ich',{w=1280,h=900,init}={})=>{const d=structuredClone(D);d.projects=structuredClone(P);d.site.sb=null;d.site.notices=[];page.errs=[];page.on('pageerror',e=>page.errs.push(e.message));
 await page.addInitScript(()=>{localStorage.setItem('kk_hide','1');localStorage.setItem('mua','0')});if(init)await page.addInitScript(init);
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.pathname.endsWith('/data.json'))return r.fulfill({json:d});return u.hostname==='127.0.0.1'?r.continue():r.abort()});
 await page.setViewportSize({width:w,height:h});await page.goto('/'+hash);if(hash.startsWith('#tien-ich'))await expect(page.locator('.ti').first()).toBeVisible({timeout:15000})};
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
test('Tìm, lọc, tab Website và Xem thêm vẫn chạy như trước',async({page})=>{
 await open(page);await page.fill('#tiq','EPUB');await expect(page.locator('.ti:visible')).toHaveCount(1);await page.fill('#tiq','khong co gi');await expect(page.locator('#ti0')).toBeVisible();await page.fill('#tiq','');
 await page.click('#tibar .fpc[data-to]');await expect(page.locator('.ti:visible')).toHaveCount(2);await page.click('#tibar .fpc[data-tc="Phần mềm"]');await expect(page.locator('.ti:visible')).toHaveCount(1);
 const m=page.locator('.ti[data-o="0"] .timore');await expect(m).toBeVisible();await m.click();await expect(m).toHaveText('Thu gọn');await expect(page.locator('.ti[data-o="0"] .tid')).toHaveClass(/open/);
 await page.click('.ti-tabs a[href="#tien-ich/website"]');await expect(page.locator('.ti-site')).toHaveCount(1);await expect(page.locator('.ti-visit')).toHaveAttribute('href','https://vndb.org');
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
