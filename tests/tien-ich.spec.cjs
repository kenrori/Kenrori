// Trang Tiện ích: thẻ công cụ có cảnh minh họa, hộp hướng dẫn đánh dấu từng bước (js/tien-ich.js)
const {test,expect}=require('./khung.cjs');const fs=require('node:fs');
const D=JSON.parse(fs.readFileSync('data.json','utf8'));
const HD='1. Tải Tampermonkey|https://chromewebstore.google.com/detail/tampermonkey/abc\n2. Bật cho phép tập lệnh người dùng\n3. Cài đặt|https://greasyfork.org/vi/scripts/1-copy\nEnjoy\n4. Enjoy';
const P=[
 {title:'Copy Thử',cat:'Userscript',own:true,status:'Đang phát triển',date:'2026-11-30',plat:['Windows'],desc:'bỏ chặn bôi đen, Ctrl+C trên mọi trang. Xem https://vi-du.org/?q=Ctrl+C',links:[{label:'Tampermonkey',url:'https://www.tampermonkey.net/'},{label:'Tool',url:'https://greasyfork.org/vi/scripts/1-copy'}],howto:HD},
 {title:'Tải Sách <b>Thử</b>',cat:'Userscript',own:true,desc:'Tải light novel về EPUB.',links:[{label:'Script',url:'https://greasyfork.org/vi/scripts/2'},{label:'Xấu',url:'javascript:alert(1)'}]},
 {title:'Phần Mềm Ngoài',cat:'Phần mềm',kind:'tool',price:'Miễn phí',plat:['Windows','Linux'],desc:'Mô tả rất dài. '.repeat(40),links:[{label:'Trang chủ',url:'https://vi-du.org'}],howto:'Mở lên là dùng được.'},
 {title:'VNDB Thử',kind:'website',cat:'Database',desc:'Tra cứu visual novel.',tags:['vn'],links:[{label:'Mở',url:'https://vndb.org'}]},
 {title:'Đang giấu',cat:'Phần mềm',hidden:true,links:[{label:'x',url:'https://vi-du.org'}]}];
const open=async(page,hash='#tien-ich',{w=1280,h=900,init}={})=>{const d=structuredClone(D);d.projects=structuredClone(P);d.site.sb=null;d.site.notices=[];page.errs=[];page.on('pageerror',e=>page.errs.push(e.message));
 await page.addInitScript(()=>{localStorage.setItem('kk_hide','1');localStorage.setItem('mua','0')});if(init)await page.addInitScript(init);
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.pathname.endsWith('/data.json'))return r.fulfill({json:d});return u.hostname==='127.0.0.1'?r.continue():r.abort()});
 await page.setViewportSize({width:w,height:h});await page.goto('/'+hash);if(hash.startsWith('#tien-ich'))await expect(page.locator('.ti').first()).toBeVisible({timeout:15000})};
const tran=page=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);

test('Công cụ Kenrori làm đứng riêng ở trên, có cảnh minh họa; nút nói rõ bấm vào sẽ được gì',async({page})=>{
 await open(page);const G=page.locator('.ti-group');await expect(G).toHaveCount(2);await expect(G.nth(0).locator('h3')).toContainText('Kenrori làm');await expect(G.nth(1).locator('h3')).toContainText('Phần mềm và công cụ khác');
 const a=G.nth(0).locator('.ti').nth(0),b=G.nth(0).locator('.ti').nth(1),c=G.nth(1).locator('.ti');
 await expect(a.locator('.tisc svg')).toBeVisible();await expect(c.locator('.tisc')).toHaveCount(0);await expect(page.locator('.ti')).toHaveCount(3);
 // hai cảnh khác nhau theo việc công cụ làm
 expect(await a.locator('.tisc').innerHTML()).not.toBe(await b.locator('.tisc').innerHTML());
 await expect(a.locator('.acts a')).toHaveText(['Cài từ Greasy Fork']);await expect(a.locator('.tinq')).toHaveText('Cần cài trước: Tampermonkey');await expect(c.locator('.acts a')).toHaveText(['Trang chủ']);
 // chữ của người quản trị luôn là chữ, link lạ bị bỏ, phím tắt trong link không làm hỏng link
 await expect(b.locator('h4')).toHaveText('Tải Sách <b>Thử</b>');await expect(b.locator('.acts a')).toHaveCount(1);await expect(page.locator('a[href^="javascript"]')).toHaveCount(0);
 await expect(a.locator('kbd').first()).toHaveText('Ctrl+C');await expect(a.locator('.tid a')).toHaveAttribute('href','https://vi-du.org/?q=Ctrl+C');await expect(a.locator('.tid')).toContainText('Bỏ chặn bôi đen');
 expect(page.errs).toEqual([]);
});
test('Hình trong cảnh minh họa không bị CSS chung của web làm méo',async({page})=>{
 await open(page);
 // CSS của Gacha, Tu luyện nằm trong mã tải sau, nên tải đủ rồi mới đo
 const sai=await page.evaluate(async()=>{await loadExtras();const g=document.querySelector('.ti-group .tig');g.innerHTML=['copy','sach','dich','anh','game','khac'].map(a=>KTI.card({title:a,own:true,cat:'x',art:a})).join('');
  return [...g.querySelectorAll('.tisc rect')].filter(r=>{const b=r.getBBox();return Math.abs(b.width-r.getAttribute('width'))>.1||Math.abs(b.height-r.getAttribute('height'))>.1||getComputedStyle(r).display==='none'}).map(r=>r.outerHTML)});
 expect(sai).toEqual([]);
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
 await page.locator('.tix').getByRole('button',{name:'Hướng dẫn'}).click();await expect(g).toContainText('Mở lên là dùng được.');await expect(g.locator('.thi,.thf,.thp')).toHaveCount(0);
});
test('Tìm, lọc, tab Website và Xem thêm vẫn chạy như trước',async({page})=>{
 await open(page);await page.fill('#tiq','EPUB');await expect(page.locator('.ti:visible')).toHaveCount(1);await expect(page.locator('.ti-group:visible')).toHaveCount(1);await page.fill('#tiq','khong co gi');await expect(page.locator('#ti0')).toBeVisible();await page.fill('#tiq','');
 await page.click('#tibar .fpc[data-to]');await expect(page.locator('.ti:visible')).toHaveCount(2);await page.click('#tibar .fpc[data-tc="Phần mềm"]');await expect(page.locator('.ti:visible')).toHaveCount(1);
 const m=page.locator('.tix .timore');await expect(m).toBeVisible();await m.click();await expect(m).toHaveText('Thu gọn');await expect(page.locator('.tix .tid')).toHaveClass(/open/);
 await page.click('.ti-tabs a[href="#tien-ich/website"]');await expect(page.locator('.ti-site')).toHaveCount(1);await expect(page.locator('.ti-visit')).toHaveAttribute('href','https://vndb.org');
});
test('Ô tìm kiếm chung ra tiện ích dù chưa mở trang Tiện ích lần nào',async({page})=>{
 await open(page,'#about');await page.click('#q');await page.keyboard.type('copy thử');await expect(page.locator('#tisr .tik')).toHaveCount(1);await page.locator('#tisr').getByRole('button',{name:'Hướng dẫn'}).click();await expect(page.locator('#tidlg .thi')).toHaveCount(3);expect(page.errs).toEqual([]);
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
test('Người bật giảm chuyển động thì cảnh đứng yên',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await open(page);await page.waitForTimeout(300);
 expect(await page.evaluate(()=>[...document.querySelectorAll('.tisc *')].filter(x=>getComputedStyle(x).animationName!=='none').length)).toBe(0);
});
