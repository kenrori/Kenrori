// Phần đọc hướng dẫn của trang Tiện ích (guide trong js/tien-ich.js): chữ gõ tay hoặc dán từ chat AI thành các bước
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const window={};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..','js/tien-ich.js'),'utf8'),{window,URL});
const g=s=>JSON.parse(JSON.stringify(window.KTI.guide(s))),heads=G=>G.steps.map(s=>s.head);

test('dòng "Tên | link" thành bước có nút mở, lời kết trùng lặp chỉ còn một',()=>{
  const G=g('1. Tải Tampermonkey|https://chromewebstore.google.com/detail/tampermonkey/abc?hl=vi&pli=1\n2. Vào quản lý tiện ích của Tampermonkey\n3. Bật cho phép tập lệnh người dùng (Allow User Script)\n4.  Cài đặt|https://greasyfork.org/vi/scripts/1-copy-m%E1%BB%8Di-web\nEnjoy\n5. Enjoy');
  assert.deepEqual(heads(G),['Tải Tampermonkey','Vào quản lý tiện ích của Tampermonkey','Bật cho phép tập lệnh người dùng (Allow User Script)','Cài đặt']);
  assert.deepEqual(G.steps[0].acts,[{t:'',u:'https://chromewebstore.google.com/detail/tampermonkey/abc?hl=vi&pli=1'}]);
  assert.equal(G.steps[3].acts[0].u,'https://greasyfork.org/vi/scripts/1-copy-m%E1%BB%8Di-web');
  assert.deepEqual(G.steps[3].body,[]);assert.equal(G.end,'Enjoy');
});
test('chữ chép từ chat AI bị dính liền: tách đúng bước, thời gian, dòng kiểm tra và danh sách',()=>{
  const G=g('1.Tải bản đóng gói:2 phút.Mở trang [github.com/a/b/releases](https://github.com/a/b/releases). Tải file dành cho Windows (tên dạng app-win64.zip hoặc app.exe).Verification: File .zip xuất hiện trong thư mục Downloads.2.Giải nén:1 phút.Nếu tải file .zip, giải nén vào D:\\Tools\\app. Nhấp đúp app.exe để chạy.Verification: Cửa sổ mở ra.3.Cấu hình:3 phút.Dán link rồi nhấn Enter. Trả lời các câu hỏi:Chọn phạm vi chương: Chọn tải toàn bộ hoặc nhập khoảng (ví dụ: 1-50).Chọn định dạng xuất file: Dùng phím mũi tên để chọn.Verification: Thanh tiến trình chạy.');
  assert.deepEqual(heads(G),['Tải bản đóng gói','Giải nén','Cấu hình']);assert.deepEqual(G.steps.map(s=>s.note),['2 phút','1 phút','3 phút']);
  assert.deepEqual(G.steps.map(s=>s.check),['File .zip xuất hiện trong thư mục Downloads.','Cửa sổ mở ra.','Thanh tiến trình chạy.']);
  assert.match(G.steps[0].body.join(' '),/\[github\.com\/a\/b\/releases\]\(https:\/\/github\.com\/a\/b\/releases\)/);
  assert.match(G.steps[1].body.join(' '),/D:\\Tools\\app\. Nhấp đúp app\.exe để chạy\./);
  const L=G.steps[2].body.find(b=>b.list);assert.equal(L.list.length,2);assert.match(L.list[0],/^\*\*Chọn phạm vi chương:\*\* Chọn tải toàn bộ/);
});
test('số trong câu không bị hiểu nhầm thành bước mới',()=>{
  const G=g('1. Cài bản 2.5 trở lên\n2. Mở Node.JS rồi chọn phiên bản 3. Sau đó bấm OK\n3. Xem phiên bản 7.Mở lại máy');
  assert.equal(G.steps.length,3);assert.equal(G.steps[0].head,'Cài bản 2.5 trở lên');assert.match(G.steps[1].head,/Node\.JS/);
});
test('không có bước thì giữ nguyên các đoạn; trống thì không lỗi',()=>{
  const G=g('Mở lên là dùng được.\n- Bấm nút A\n- Bấm nút B');assert.deepEqual(G.steps,[]);assert.deepEqual(G.intro,['Mở lên là dùng được.',{list:['Bấm nút A','Bấm nút B']}]);
  for(const x of ['',null,undefined,'   \n '])assert.deepEqual(g(x),{intro:[],steps:[],end:''});
});
test('kiểu "Bước 1:", xuống dòng Windows, Kết quả: và link không phải http',()=>{
  const G=g('Trước khi bắt đầu, tắt phần mềm diệt virus.\r\nBước 1: tải file\r\nhttps://github.com/a/b\r\nBước 2: Mở file\r\nKết quả: thấy cửa sổ chính\r\nXem thêm|javascript:alert(1)');
  assert.deepEqual(G.intro,['Trước khi bắt đầu, tắt phần mềm diệt virus.']);assert.deepEqual(heads(G),['Tải file','Mở file']);
  assert.deepEqual(G.steps[0].acts,[{t:'',u:'https://github.com/a/b'}]);assert.equal(G.steps[1].check,'thấy cửa sổ chính');
  assert.deepEqual(G.steps[1].acts,[]);
});
test('không mất chữ: mọi từ trong hướng dẫn đều còn sau khi đọc',()=>{
  const D=JSON.parse(fs.readFileSync(path.join(__dirname,'..','data.json'),'utf8')),w=s=>s.normalize('NFC').toLowerCase().match(/[\p{L}\d]+/gu)||[];
  for(const p of D.projects.filter(p=>p.howto)){const G=window.KTI.guide(p.howto),out=new Set(w(JSON.stringify(G))),miss=w(p.howto).filter(x=>!out.has(x)&&!/^(\d{1,2}|verification|bước)$/.test(x));assert.deepEqual(miss,[],p.title)}
});
