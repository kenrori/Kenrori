const test=require("node:test"),assert=require("node:assert/strict"),K=require("../js/doan-van.js");
const one=L=>{const r=K.tidy([L]);return r};
const glue=Array.from({length:12},(_,i)=>`"Câu hỏi ${i}?" "Câu đáp ${i}."`);
test("Tách lời thoại của hai người dính chung một đoạn, đủ kiểu dấu ngoặc",()=>{
  assert.deepEqual(one(['"Đi chưa?" "Rồi." "...thật à?"','“A?” “B.”','「だれ？」「わたし。」']).chapters[0],['"Đi chưa?"','"Rồi."','"...thật à?"','“A?”','“B.”','「だれ？」','「わたし。」']);
  assert.deepEqual(one(['"Ừ," cô nói. "Đi thôi."','Anh gọi nó là "Beyond" rồi im lặng.']).chapters[0],['"Ừ," cô nói. "Đi thôi."','Anh gọi nó là "Beyond" rồi im lặng.']);
});
test("File hỏng: nối câu nói bị cắt đôi và lời dẫn rớt dòng",()=>{
  const r=one([...glue,'"This is the first half.','And the second half." "Really?"','I asked. She nodded.','He looked at the','old house.']);
  assert.ok(r.broken);assert.deepEqual(r.chapters[0].slice(24),['"This is the first half. And the second half."','"Really?" I asked. She nodded.','He looked at the old house.']);
});
test("File lành: không nối dòng, giữ kiểu light novel để lời dẫn ở dòng riêng",()=>{
  const L=['"No!"','I said.','"First part.','Second part."','Tôi nói.','***','\u0000IMG0','[img:a.webp]','[^1]: "A" "B"'];
  const r=one(L);assert.equal(r.broken,false);assert.deepEqual(r.chapters[0],L);assert.equal(r.split+r.join+r.pages,0);
});
test("Bỏ số trang PDF, không đụng số thật trong truyện",()=>{
  const pad="Trời mưa suốt đêm và con đường vắng tanh. ".repeat(24),ch=[];
  for(let p=10;p<40;p++)ch.push(pad+"Họ đi tiếp. "+p+" Cánh cửa mở ra.");
  ch.push("Có bao nhiêu người? 12 Người thôi. Năm 1999 trời lạnh.");
  const r=K.tidy([["7 Mở đầu câu chuyện. "+pad],ch.slice(0,15),ch.slice(15)]);const t=r.chapters.flat().join("\n");
  assert.ok(r.pages>=30);assert.ok(!/tiếp\. \d/.test(t));assert.match(t,/12 Người thôi\. Năm 1999/);
  const few=K.tidy([["Anh đếm. 3 Con mèo. 9 Con chó."]]);assert.equal(few.pages,0);
});
test("Chỉ đổi chỗ xuống dòng, chạy lại lần nữa không đổi gì",()=>{
  const src=[...glue,'"Mở','đóng" rồi "mở','I said nothing.'],r=one(src),b=a=>a.join("").replace(/\s/g,"");
  assert.equal(b(r.chapters[0]),b(src));assert.deepEqual(one(r.chapters[0]).chapters[0],r.chapters[0]);
});
test("Nhận ra chương chưa dịch",()=>{
  assert.equal(K.foreign(["My name is not important and nobody asked about it. ".repeat(8)]),true);
  assert.equal(K.foreign(["Tên tôi không quan trọng và cũng chẳng ai hỏi tới. ".repeat(8)]),false);
  assert.equal(K.foreign(["Jorge Joestar"]),false);
  assert.equal(K.foreign(["私の名前は重要ではありません。".repeat(20)]),true);
});
