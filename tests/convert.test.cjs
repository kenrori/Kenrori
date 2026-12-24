const test=require('node:test'),assert=require('node:assert/strict');
const K=require('../js/convert.js');
const one=(...lines)=>K.clean([{t:'Chương 1: Tỉnh giấc',lines}]);
test('dọn convert: sửa dấu câu cách rời, bỏ quảng cáo và tên chương lặp',()=>{
 const r=one('Chương 1 : Tỉnh giấc','Truyện được convert bởi Ai Đó tại trang-mau.example.com','“ Ngươi là ai ? ” Hắn hỏi , mắt mở to .','PS: Cầu hoa tươi, cầu cất giữ!','Converter: Ai Đó','Mời ghé thăm trang-mau.com để đọc chương mới nhất','他说，走吧。');
 assert.deepEqual(r.chapters[0].lines,['“Ngươi là ai?” Hắn hỏi, mắt mở to.','他说, 走吧.']);assert.equal(r.gone.length,5);
});
test('dọn convert: không đụng câu thật trong truyện và mốc ảnh',()=>{
 const L=['\u0000img3','“Cầu phiếu cho ta!” hắn gào lên.','Nàng cầu xin hắn tha thứ.','Hắn mở trang sách, đọc truyện cổ cho nàng nghe.','Nguồn sáng ở cuối hang chợt tắt.','Chương trình bắt đầu.','...','***'];
 assert.deepEqual(one(...L).chapters[0].lines,L);assert.equal(one(...L).gone.length,0);
});
test('dọn convert: đổi tên chương ngược, bỏ chương chỉ có rác và nhớ số thứ tự cũ',()=>{
 const C=[{t:'Mở đầu',lines:['Converter: Ai Đó','Quyển 1 : Thanh Phong']},{t:'Thứ 3 chương Lôi đài',lines:['Hắn đi.']},{t:'Đệ 4 chương',lines:['Hắn về.']}];
 const r=K.clean(C,true);assert.deepEqual(r.keep,[1,2]);assert.deepEqual(r.chapters.map(c=>c.t),['Chương 3: Lôi đài','Chương 4']);
 assert.equal(K.clean(C,false).chapters.length,3);assert.deepEqual(K.clean([{t:'Mở đầu',lines:['Converter: A']}],true).keep,[0]);
});
test('gom tên: đếm cả bộ, không nhận chữ hoa đầu câu là tên',()=>{
 const N=K.names(['Hắn nhìn Lâm Dạ. Nghe Lâm Dạ nói, Tô Uyển Nhi cười. Thiếu nữ gọi Lâm Dạ.','Đêm xuống. Lâm Dạ đi tới Thanh Phong trấn.']),M=new Map(N.map(x=>[x.k,x.n]));
 assert.equal(M.get('Lâm Dạ'),4);assert.equal(M.get('Tô Uyển Nhi'),1);assert.ok(M.has('Thanh Phong'));for(const k of['Hắn','Nghe Lâm Dạ','Thiếu','Đêm'])assert.ok(!M.has(k),k);
});
test('đọc bảng AI: bỏ tên không có trong truyện, chịu được gạch đầu dòng và chữ đậm',()=>{
 const T=['Lâm Dạ gặp Lá Phàm ở Thanh Phong trấn.'],r=K.parse('#THELOAI\ntienhiep\n**#TEN**\n- **Lá Phàm** = Diệp Phàm\n1. Lâm Dạ = Lâm Dạ\nVương Bịa = Vương Bịa\nLá Phàm = Khác\n#NHANVAT\nDiệp Phàm | nam | bạn | hắn | chưa rõ\nVương Bịa | nam | x | hắn | y\nhỏng',T);
 assert.equal(r.genre,'tienhiep');assert.deepEqual(r.names,[['Lá Phàm','Diệp Phàm'],['Lâm Dạ','Lâm Dạ']]);assert.deepEqual(r.people,['Diệp Phàm | nam, bạn | lời kể gọi: hắn']);
 assert.deepEqual(K.parse('Xin lỗi, tôi không làm được.',T),{genre:'',names:[],people:[]});
});
test('dấu vết convert: bắt câu thô, tha câu Việt bình thường',()=>{
 for(const s of['Lâm Dạ thì thào tự nói','hắn đích tay phải','Thoại âm rơi xuống','một cái rất đẹp nữ tử','nhìn xem Lâm Dạ'])assert.ok(K.marks(s).length||K.marks(s.toLowerCase()).length,s);
 for(const s of['Mục đích của hắn là gì?','Hắn đích thân đến gặp nàng.','Đến đích rồi, mọi người reo lên.','Đó mới là chủ đích của ta.','Nàng là đích nữ nhà họ Tô.','Mười phần chắc chín.','Hai người sống cùng một chỗ.','Hắn lẩm bẩm: “Đây là đâu?”'])assert.deepEqual(K.marks(s),[],s);
});
