const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),vm=require("node:vm");
const window={};
vm.runInNewContext(fs.readFileSync("js/story.js","utf8"),{window,URLSearchParams,location:{search:""}});
const {selectNotes,memoryPrompt}=window.K26;
const qa=require("../js/translation-quality.js");
const chapters=Array.from({length:10},(_,i)=>({index:i,title:"Mở đầu",note:"ghi chú "+i}));
test("Chương trùng tên và phân tích không liên tục không làm lộ tương lai",()=>{
 const mem=[chapters[1],chapters[3],{...chapters[7],locked:true}];
 assert.deepEqual(Array.from(selectNotes(mem,"","Mở đầu",3,chapters),m=>m.index),[1]);
 assert.equal(selectNotes(mem,"","Mở đầu",0,chapters).length,0);
 assert.equal(selectNotes(mem,"","Mở đầu",2,[{}, {title:"Khác"}]).length,0);
});
test("Chọn hai chương gần nhất và ưu tiên ghi chú khóa, giới hạn năm",()=>{
 const mem=chapters.map(m=>({...m,note:"Maria và Ai",locked:m.index===1}));
 const chosen=selectNotes(mem,"Maria","",9);
 assert.deepEqual(Array.from(chosen,m=>m.index),[8,7,1,6,5]);
 const p=memoryPrompt("Maria gọi Ai là chị",chosen);
 assert.match(p,/Maria gọi Ai là chị/);
 assert.equal(memoryPrompt("",[]),"");
 assert.ok(memoryPrompt("",[{title:"M",index:1,note:"a".repeat(7000)}]).length<2200);
});
test("Rà soát cảnh báo mất câu thoại, chữ gốc và ứng dụng tự thêm",()=>{
 for(const [a,b,pattern] of [['"Hello"','Chào',/lời thoại/],['Name','Tên 王',/chữ nguyên tác/],
 ['exchange contact','kết bạn Zalo',/Zalo/],['This is an untranslated sentence.','This is an untranslated sentence.',/trùng nguyên văn/]])
 assert.match(JSON.stringify(qa.inspect(a,b)),pattern);
 assert.equal(qa.inspect('"Hello"','"Xin chào"').length,0);
});
test("Biên tập vòng hai giữ bản đầu nếu thêm lỗi hoặc làm mất đoạn",()=>{
 for(const [a,b,c] of [['one\ntwo','một\nhai','một'],['Never','Không bao giờ','Luôn luôn'],['exchange contact','trao đổi liên lạc','kết bạn Zalo'],['"Hi"','"Chào"','Chào']])
 assert.equal(qa.choose(a,b,c),b);
 assert.equal(qa.choose('Hello','Xin xin chào','Xin chào'),'Xin chào');
});
