// Nhận ra chương đăng hai lần: chỉ ẩn khi chắc chắn, và thay bản dịch không làm mất bình luận
const {test}=require('node:test'),A=require('node:assert/strict'),K=require('../js/chuong-trung.js');
const ch=(t,o={})=>({t,file:`novels/x/c1_${o.id||'my7a3yg9'}.txt`,words:1000,date:'2026-12-01',...o});
const boThu=()=>[1,2,3,4].map(i=>ch(`Chương ${i}: Tên Riêng Số ${i}`,{id:'my7a3yg'+i,ck:undefined})).concat([3,4].map(i=>ch(`Chương ${i}: Tên riêng số ${i}`,{id:'my7bhb0'+i,words:1100,date:'2026-12-28'})));
test('Đăng lại vài chương: mỗi chương hiện một lần, không phân biệt hoa thường, giữ vị trí thật',()=>{
 const L=boThu(),R=K.loc(L);A.equal(L.length,6);A.equal(R.length,4);A.deepEqual(R.map(c=>c.t.match(/\d+/)[0]),['1','2','3','4']);A.deepEqual(K.nhom(L),[{dau:2,sau:[4]},{dau:3,sau:[5]}]);
 const X=[L[0],L[1],{...L[1],words:990},L[2]],Y=K.loc(X);A.equal(Y.length,3);A.equal(Y[2]._i,3);A.equal(Y[0]._i,undefined);A.equal('_i' in X[3],false); // không ghi vào dữ liệu gốc
});
test('Không ẩn chương khác nhau có tên chung chung',()=>{
 for(const [a,b] of [[ch('Chương 3',{vol:'Tập 4',words:7845}),ch('Chương 3',{vol:'Tập 4',words:7835})],[ch('Minh Họa',{type:'img',pages:['a.jpg']}),ch('Minh Họa')],[ch('Kết Thúc'),ch('Kết Thúc')],[ch('Chương 1: Khởi đầu',{vol:'Tập 1'}),ch('Chương 1: Khởi đầu',{vol:'Tập 2'})],[ch('Chương 5: Đêm dài',{words:9000}),ch('Chương 5: Đêm dài',{words:2600})],[ch('Chương 5: Đêm dài'),ch('Chương 5: Đêm dài',{nd:1})]]){const L=[a,b];A.equal(K.loc(L),L)}
 A.deepEqual(K.loc([]),[]);A.equal(K.loc(undefined),undefined);
});
test('Giữ bản mới: nội dung mới vào đúng chỗ cũ, ngày đăng và mã bình luận giữ nguyên',()=>{
 const L=boThu(),k=K.khoa('',L[2].t),R=K.gop(L,{[k]:'moi'});A.equal(R.length,5);A.equal(R[2].file,L[4].file);A.equal(R[2].words,1100);A.equal(R[2].date,'2026-12-01');A.equal(R[2].ck,L[2].file);A.equal(R[3],L[3]);A.equal(K.nhom(R).length,1); // chương 4 chưa chọn thì để yên
 A.equal(K.ma(R[2]),K.ma(L[2]));const R2=K.gop(R,{[K.khoa('',L[3].t)]:'cu'});A.equal(R2.length,4);A.equal(R2[3],L[3]);
 const ba=[L[2],{...L[2],file:'novels/x/c9_my7c0000.txt'},{...L[2],file:'novels/x/c8_my7bhb00.txt'}],m=K.gop(ba,{[k]:'moi'});A.equal(m.length,1);A.equal(m[0].file,'novels/x/c9_my7c0000.txt'); // ba bản thì lấy bản đăng sau cùng, không phải bản đứng cuối
});
test('Giữ cả hai: ghi dấu để web hiện lại, lần sau không báo nữa',()=>{
 const L=boThu(),R=K.gop(L,{[K.khoa('',L[2].t)]:'ca2'});A.equal(R.length,6);A.equal(R[4].nd,1);A.equal(L[4].nd,undefined);A.equal(K.loc(R).length,5);
});
test('Thay chương: bỏ dấu vết kho ảnh cũ, giữ mã đã có từ lần thay trước',()=>{
 A.deepEqual(K.thay({t:'Minh họa',type:'img',pages:['a'],r2:1,vol:'Tập 1',date:'d1'},{t:'Minh Họa',type:'img',pages:['b'],vol:'Tập 1',date:'d2'}),{t:'Minh Họa',type:'img',pages:['b'],ck:'a',date:'d1',vol:'Tập 1'});
 A.equal(K.thay({t:'x',file:'f2',ck:'f1'},{t:'x',file:'f3'}).ck,'f1');
});
test('Đọc lúc đăng từ tên tệp, tên lạ thì bỏ qua',()=>{
 A.equal(new Date(K.luc(ch('a'))).toISOString().slice(0,16),'2026-12-28T12:54');A.equal(K.luc({file:'novels/x/chuong-1.txt'}),0);A.equal(K.luc({}),0);
});
test('Xếp đoạn hai bản dịch: tách, gộp hay thiếu đoạn vẫn không lệch, không mất đoạn nào',()=>{
 const a=['Trời đã tối hẳn.','Cậu bước vào nhà và treo áo lên móc.','"Con về rồi đây."','Mẹ mỉm cười nhìn cậu.'],b=['Trời đã tối.','"Con về rồi."','Mẹ nhìn cậu mỉm cười.','Hết chương.'],R=K.xep(a,b);
 A.deepEqual(R.map(x=>x[0]).filter(Boolean),a);A.deepEqual(R.map(x=>x[1]).filter(Boolean),b);A.ok(R.some(([x,y])=>x===a[2]&&y===b[1]));A.ok(R.some(([x,y])=>x===a[3]&&y===b[2]));A.ok(R.some(([x,y])=>x===a[1]&&!y));A.deepEqual(K.xep([],['x']),[['','x']]);
});
test('Hai nửa của một chương khác với một chương bị chép hai lần',()=>{
 const p='Cậu bước vào lớp học, đặt cặp xuống bàn rồi nhìn ra cửa sổ nơi nắng đang tắt dần sau dãy nhà.',q='Đêm hôm đó mưa rơi không ngớt, tiếng sấm vọng lại từ phía núi khiến lũ trẻ co ro bên bếp lửa.';A.equal(K.khacNoi(p,q),true);A.equal(K.khacNoi(p,p.replace('nhìn ra','ngó ra')),false);
});
