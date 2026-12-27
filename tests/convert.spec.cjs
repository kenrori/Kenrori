const {test,expect}=require('./khung.cjs');
const D=JSON.parse(require('node:fs').readFileSync('data.json','utf8'));
/* Truyện mẫu tự viết. Dịch vụ AI được giả lập, không gọi ra ngoài */
const RAW=['Truyện được convert bởi Ai Đó tại trang-mau.example.com','Quyển 1 : Thanh Phong trấn','Chương 1: Tỉnh giấc','Chương 1: Tỉnh giấc','Lâm Dạ thì thào tự nói , mở ra hai mắt nhìn hướng bốn phía .','“ Nơi này là địa phương nào ? ”','PS: Cầu hoa tươi, cầu cất giữ!','Thứ 2 chương Khiêu khích','Triệu Khôn đích trên mặt mang theo vẻ trào phúng nhìn xem Lâm Dạ .','“ Ngươi cái phế vật này còn dám ra đây ? ”','Chương 3: Lôi đài','Lâm Dạ gắt gao nắm lấy chuôi kiếm , không nói một lời .'].join('\n');
const BANG='#THELOAI\ntienhiep\n#TEN\nLâm Dạ = Lâm Dạ\nTriệu Khôn = Triệu Khôn\nVương Bịa = Vương Bịa\n#NHANVAT\nLâm Dạ | nam | nhân vật chính | hắn | xưng ta\nTriệu Khôn | nam | kẻ gây sự | gã | chưa rõ';
const F=(name,s)=>({name,mimeType:'text/plain',buffer:Buffer.from(s)});
async function open(page,hash='#dich/convert',{key=true,ai}={}){
 const d=structuredClone(D),calls=[];d.site.sb=null;d.site.game=false;page.on('dialog',x=>x.accept());
 await page.addInitScript(k=>{localStorage.setItem('kk_hide','1');if(k&&!localStorage.getItem('kd_prov'))localStorage.setItem('kd_prov',JSON.stringify({type:'gemini',key:'AIzaTEST',model:'gemini-3.6-flash'}));const c=HTMLAnchorElement.prototype.click;window.__dl=[];HTMLAnchorElement.prototype.click=function(){if(this.download)window.__dl.push(this.download);else c.call(this)}},key);
 await page.route('**/*',async r=>{const u=new URL(r.request().url());
  if(u.pathname.endsWith('/data.json'))return r.fulfill({contentType:'application/json',body:JSON.stringify(d)});
  if(u.hostname==='generativelanguage.googleapis.com'){const j=r.request().postDataJSON(),sys=j.systemInstruction?.parts[0].text||'',t=j.contents[0].parts.map(x=>x.text).join('');calls.push({sys,t});
   const out=ai?.(sys,t)??(sys.includes('#THELOAI')?BANG:sys.includes('DANH SÁCH TÊN CHƯƠNG')?t:/Chỉ đối chiếu dữ liệu/.test(sys)?'[]':t.split('=== PHẦN CẦN DỊCH ===\n').pop().split(/\n\s*\n/).map((_,i)=>`Câu đã viết lại số ${i+1}.`).join('\n\n'));
   if(typeof out==='number')return r.fulfill({status:out,body:'{}'});
   const J=JSON.stringify({candidates:[{content:{parts:[{text:out}]},finishReason:'STOP'}]});return r.fulfill(u.pathname.includes('stream')?{contentType:'text/event-stream',body:'data: '+J+'\n\n'}:{contentType:'application/json',body:J})}
  return ['127.0.0.1','localhost',''].includes(u.hostname)?r.continue():r.abort()});
 await page.goto('/'+hash);return calls;
}
const nap=async(page,name='bo-mau.txt',s=RAW)=>{await page.locator('.ktr-cv [data-cv="file"]').setInputFiles(F(name,s));await expect(page.locator('.ktr-cv li')).toHaveCount(3)};
const over=p=>p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
const buoc=(page,n)=>page.locator('.ktr-cv li').nth(n-1);

test('Convert: từ trang Công cụ chọn file là vào thẳng, tự nhận bản convert, chia chương và bỏ quảng cáo',async({page})=>{
 await open(page,'#cong-cu');await page.locator('.bc-c.wide input').setInputFiles(F('bo-mau.txt',RAW));await expect(page).toHaveURL(/#dich\/convert$/);
 await expect(page.locator('.ktr-cv li')).toHaveCount(3);await expect(page.locator('#kd_src')).toHaveValue('bản convert');await expect(page.locator('#kd_go')).toHaveText('Sửa văn phong');
 expect(await page.locator('.tdxbt').allTextContents()).toEqual(['Chương 1: Tỉnh giấc','Chương 2: Khiêu khích','Chương 3: Lôi đài']);
 await expect(page.locator('#kd_in')).toHaveValue('Lâm Dạ thì thào tự nói, mở ra hai mắt nhìn hướng bốn phía.\n\n“Nơi này là địa phương nào?”');
 await page.locator('.tdxgo summary').click();await expect(page.locator('.tdxgo div')).toContainText('Cầu hoa tươi');
 await page.locator('.tdxtd .lnk').click();expect(await page.locator('.tdxbt').count()).toBe(4);await expect(page.locator('#kd_in')).toHaveValue(/convert bởi/);
});
test('Convert: lập bảng tên một lượt, dịch cả bộ rồi đọc và tải EPUB có bìa, tên, tác giả',async({page})=>{
 const calls=await open(page);await nap(page);await page.locator('[data-cv="scan"]').click();await expect(page.locator('.cv-m')).toContainText('Đã thêm 2 tên, 2 nhân vật, thể loại tiên hiệp');expect(calls).toHaveLength(1);
 await expect(page.locator('#kd_gl')).toHaveValue('Lâm Dạ = Lâm Dạ\nTriệu Khôn = Triệu Khôn');await expect(page.locator('#kd_genre')).toHaveValue('tienhiep');
 await page.locator('[data-cv="all"]').click();await expect(buoc(page,2)).toContainText('3/3 chương');await expect(buoc(page,2)).toContainText(/cụm từ convert [1-9]\d* → 0/);
 const dich=calls.find(c=>c.sys.includes('sửa văn phong bản convert tiếng Việt thô'));expect(dich.sys).toContain('Lâm Dạ | nam, nhân vật chính | lời kể gọi: hắn');expect(calls.every(c=>!c.sys.includes('dịch tiếng Anh'))).toBe(true);
 await page.locator('[data-cv="info"]').click();await page.locator('[data-cv="title"]').fill('Kiếm Chủ');await page.locator('[data-cv="author"]').click();await page.keyboard.type('Ai Đó');await expect(page.locator('[data-cv="author"]')).toHaveValue('Ai Đó');
 await page.locator('[data-cv="cover"]').setInputFiles('icons/icon-192.png');await expect(page.locator('.cv-c img')).toBeVisible();await expect(page.locator('[data-cv="title"]')).toHaveValue('Kiếm Chủ');
 await page.locator('[data-cv="epub"]').click();await expect.poll(()=>page.evaluate(()=>window.__dl)).toEqual(['Kiếm Chủ.epub']);
 await page.locator('[data-cv="read"]').click();const doc=page.locator('.kdoc');await expect(doc.locator('h1')).toHaveText('Kiếm Chủ');await expect(doc.locator('.kd-0 img')).toBeVisible();await expect(doc.locator('.kd-0')).toContainText('Ai Đó');
 await doc.locator('[data-d="start"]').click();await expect(doc.locator('h2')).toHaveText('Chương 1: Tỉnh giấc');await expect(doc.locator('article>p')).toHaveCount(2);
 await doc.locator('[data-d="cmp"]').click();await expect(doc.locator('.kd-src')).toHaveCount(2);await expect(doc.locator('.kd-src').first()).toContainText('thì thào tự nói');
 await page.keyboard.press('ArrowRight');await expect(doc.locator('h2')).toHaveText('Chương 2: Khiêu khích');
 await doc.locator('[data-d="edit"]').click();await expect(doc).toHaveCount(0);await expect(page.locator('.ktr-title')).toHaveText('Chương 2: Khiêu khích');
 await page.locator('[data-cv="read"]').click();await expect(doc.locator('[data-d="start"]')).toHaveText('Đọc tiếp');await doc.locator('[data-d="start"]').click();await expect(doc.locator('h2')).toHaveText('Chương 2: Khiêu khích');
 await page.waitForTimeout(900);await page.reload();await expect(buoc(page,2)).toContainText('3/3 chương');await page.locator('[data-cv="info"]').click();await expect(page.locator('[data-cv="title"]')).toHaveValue('Kiếm Chủ');await expect(page.locator('[data-cv="author"]')).toHaveValue('Ai Đó');await expect(page.locator('.cv-c img')).toBeVisible();
});
test('Convert: đang mở bộ khác thì tạo dự án mới, bộ cũ giữ nguyên, file tiếng khác không bị coi là convert',async({page})=>{
 await open(page,'#dich');await page.setInputFiles('#kd_file',F('sach-anh.txt','Chapter 1\nHello there, my old friend from the village.\nChapter 2\nBye.'));await expect(page.locator('.ktr-cv')).toBeHidden();await expect(page.locator('#kd_src')).toHaveValue('auto');
 await page.fill('#kd_out','Chào.');await page.goto('/#dich/convert');await expect(page.locator('.cv-0')).toBeVisible();await nap(page);await expect(page.locator('#kd_pj option')).toHaveCount(2);
 await page.setInputFiles('#kd_file',F('sach-nhat.txt','第1話\n雨が降っていた。\n第2話\n「ただいま」'));await expect(page.locator('#kd_pj option')).toHaveCount(3);await expect(page.locator('#kd_src')).toHaveValue('auto');await expect(page.locator('#kd_go')).toHaveText('Dịch');
 await page.selectOption('#kd_pj',{label:'sach-anh (1/2 chương)'});await expect(page.locator('#kd_out')).toHaveValue('Chào.');await expect(page.locator('#kd_src')).toHaveValue('auto');
});
test('Convert: chưa có khóa thì mở ô khóa, AI lỗi hoặc trả sai mẫu thì báo rõ và không mất gì',async({page})=>{
 let dap=403;const calls=await open(page,'#dich/convert',{key:false,ai:s=>s.includes('#THELOAI')?dap:null});await nap(page);await page.locator('[data-cv="scan"]').click();await expect(page.locator('.cv-m')).toContainText('Cần khóa AI');await expect(page.locator('.ktr-dr')).toBeVisible();expect(calls).toHaveLength(0);await page.locator('.ktr-x').click();
 await page.evaluate(()=>localStorage.setItem('kd_prov',JSON.stringify({type:'gemini',key:'AIzaTEST',model:'gemini-3.6-flash'})));
 await page.locator('[data-cv="scan"]').click();await expect(page.locator('.cv-m')).toContainText('Chưa lập được bảng tên');dap='Tôi không rõ.';await page.locator('[data-cv="scan"]').click();await expect(page.locator('.cv-m')).toContainText('đúng mẫu');await expect(page.locator('#kd_gl')).toHaveValue('');
});
test('Convert: dán chữ trực tiếp cũng tự nhận, bước Duyệt chỉ ra cụm convert còn sót',async({page})=>{
 const calls=await open(page,'#dich');await expect(page.locator('.ktr-cv')).toBeHidden();await page.locator('#kd_rev').uncheck();await page.fill('#kd_in','Lâm Dạ thì thào tự nói, mở ra hai mắt nhìn hướng bốn phía.');await page.click('#kd_go');await expect(page.locator('#kd_out')).toHaveValue('Câu đã viết lại số 1.');expect(calls[0].sys).toContain('Bản gốc là bản convert');expect(calls[0].sys).toContain('Văn phong tiểu thuyết');expect(calls[0].sys).not.toContain('Văn phong Light Novel');
 await page.fill('#kd_out','Lâm Dạ thì thào tự nói rồi mở mắt.');await page.getByRole('button',{name:'Duyệt',exact:true}).first().click();await expect(page.locator('.ktr-check')).toContainText('Còn cụm từ convert: “thì thào tự nói”');
});
test('Convert: bật biên tập lần 2 thì lượt hai nhận bản nháp và chỉ còn một vai biên tập viên',async({page})=>{
 const calls=await open(page,'#dich',{ai:()=>'Lâm Dạ lẩm bẩm, mở mắt nhìn quanh bốn phía.'});await page.fill('#kd_in','Lâm Dạ thì thào tự nói, mở ra hai mắt nhìn hướng bốn phía.');await page.locator('#kd_rev').evaluate(e=>{e.checked=true;e.dispatchEvent(new Event('change',{bubbles:true}))});await page.click('#kd_go');await expect.poll(()=>calls.length).toBe(2);
 expect(calls[0].sys).toMatch(/^Bạn là nhà văn/);expect(calls[1].sys).not.toContain('Bạn là nhà văn');expect(calls[1].sys).toContain('như một độc giả tiểu thuyết');expect(calls[1].t).toContain('BẢN DỊCH NHÁP');
});
for(const w of [320,390,768,1360])test(`Convert ${w}px: không tràn ngang, trang đọc dùng được`,async({page})=>{
 await page.setViewportSize({width:w,height:844});await open(page);await expect(page.locator('.cv-0')).toBeVisible();expect(await over(page)).toBeLessThanOrEqual(0);
 await nap(page,'Tên bộ rất dài để thử xuống dòng '+'dài '.repeat(12)+'.txt');await page.locator('[data-cv="one"]').click();await expect(buoc(page,2)).toContainText('1/3 chương');await page.locator('[data-cv="info"]').click();expect(await over(page)).toBeLessThanOrEqual(0);
 const box=await page.locator('.ktr-cv').boundingBox();for(const x of await page.locator('.ktr-cv :is(button,label.cv-c,.cv-f input[data-cv=title])').all()){const b=await x.boundingBox();expect(b.x+b.width).toBeLessThanOrEqual(box.x+box.width+1)}
 await page.locator('[data-cv="read"]').click();await page.locator('[data-d="start"]').click();const d=page.locator('.kdoc');expect(await d.evaluate(e=>e.scrollWidth-e.clientWidth)).toBeLessThanOrEqual(0);
 if(w<1100){await d.locator('[data-d="toc"]').click();const n=await d.locator('nav').boundingBox(),h=await d.locator('header').boundingBox();expect(Math.abs(n.y-h.y-h.height)).toBeLessThanOrEqual(1);await d.locator('[data-d="set"]').click();await expect(d.locator('nav')).toBeHidden()}else{await expect(d.locator('nav')).toBeVisible();await d.locator('[data-d="set"]').click()}
 await page.keyboard.press('Escape');await expect(d.locator('.kd-set')).toBeHidden();await expect(d).toBeVisible();await page.keyboard.press('Escape');await expect(d).toHaveCount(0);
});
