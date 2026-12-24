const fs=require("node:fs"),assert=require("node:assert/strict"),test=require("node:test"),vm=require("node:vm");
const source=fs.readFileSync(__dirname+"/../js/admin.js","utf8");
function setup(n,reply){
  const list=Array.from({length:n},(_,i)=>({t:"Chapter "+(28+i)+" Example",body:["English"],on:true,type:"text"}));
  const btn={},noop=()=>{},calls=[];
  const ctx={IMP:list,$:()=>btn,impTrSync:noop,impBusy:noop,impRender:noop,iProg:noop,log:noop,confirm:()=>true,impTrOn:false,trStop:false,trGl:()=>[],PROV:[{on:true}],
    gem:async s=>{const items=JSON.parse(s);calls.push(items);return reply(items,calls.length)}};
  vm.runInNewContext(source.slice(source.indexOf("const impTitleQueue"),source.indexOf("async function impTrOne")),ctx);
  return {list,calls,run:()=>btn.onclick(),ctx};
}
const titles=items=>JSON.stringify(items.map(({id,title})=>({id,title:title.replace("Chapter","Chương").replace("Example","Ví dụ")})).reverse());
test("57 chương, dịch bù cả chương đã có nội dung, không dịch lại",async()=>{
  const {list,calls,run}=setup(57,titles);
  list[0].orig={t:list[0].t,body:list[0].body};list[0].tr=1;list[0].body=["Đã dịch"];
  await run();assert.deepEqual(calls.map(a=>a.length),[12,12,12,12,9]);
  assert.equal(list[0].t,"Chương 28: Ví dụ");assert.equal(list[56].t,"Chương 84: Ví dụ");
  assert.deepEqual(list[0].body,["Đã dịch"]);assert.deepEqual(list[0].orig.body,["English"]);
  await run();assert.equal(calls.length,5);
});
test("Dòng không có số thứ tự phụ, chỉ thử lại tên thiếu",async()=>{
  const {list,calls,run}=setup(3,(_,n)=>n===1?"Chương 30: Mẹ và con trai\nChương 28: Đàn em":"1. Chương 29: Lời thú nhận");
  await run();assert.equal(calls[1].length,1);assert.equal(calls[1][0].title,"Chapter 29 Example");
  assert.equal(list[1].t,"Chương 29: Lời thú nhận");assert.equal(list[2].t,"Chương 30: Mẹ và con trai");
});
test("Không ghi đè tên sửa tay, bỏ chọn, bị chặn",async()=>{
  const {list,calls,run}=setup(4,titles);list[0].titleDone=true;list[1].on=false;list[2].manual="SAFETY";
  await run();assert.equal(calls[0].length,1);assert.equal(list[3].t,"Chương 31: Ví dụ");
});
test("Sai số chương, lỗi định dạng vẫn giữ tên gốc, có thể thử lại",async()=>{
  const {list,calls,run}=setup(1,(items,n)=>n===1?'[{"id":1,"title":"Chương 32: Sai"}]':n===2?"???":titles(items));
  await run();assert.equal(list[0].t,"Chapter 28 Example");assert.ok(list[0].titleIssue);
  await run();assert.equal(calls.length,3);assert.equal(list[0].t,"Chương 28: Ví dụ");assert.ok(!list[0].titleIssue);
});
test("Dừng sau nhóm hiện tại rồi tiếp tục",async()=>{
  const {list,ctx,run,calls}=setup(13,items=>{ctx.trStop=true;return titles(items)});
  await run();assert.equal(calls.length,1);assert.equal(list[12].t,"Chapter 40 Example");
  await run();assert.equal(calls[1].length,1);assert.equal(list[12].t,"Chương 40: Ví dụ");
});
test("Tên riêng dịch ra vẫn y nguyên: hỏi lại một lần rồi nhận, đổi Chapter thành Chương",async()=>{
  const {list,calls,run}=setup(4,(items,n)=>JSON.stringify(items.map(({id,title})=>({id,title:title.replace(/^Chapter (\d+)/,n>1||id%2?"Chương $1":"Chapter $1").replace("The Box","Chiếc hộp")}))));
  ["Chapter 1: Tsukumojuku (九十九十九)","Chapter 4: Morioh (杜王町)","Chapter 5: The Box (箱)","Chapter 6: The Enemy (敵)"].forEach((t,i)=>list[i].t=t);
  await run();assert.deepEqual(calls.map(c=>c.length),[4,3]);
  assert.deepEqual(list.map(x=>x.t),["Chương 1: Tsukumojuku (九十九十九)","Chương 4: Morioh (杜王町)","Chương 5: Chiếc hộp (箱)","Chapter 6: The Enemy (敵)"]);
  assert.ok(!list[0].titleIssue&&list[0].titleDone);assert.ok(list[3].titleIssue);
});
test("Chữ Hán chưa dịch vẫn bị từ chối",async()=>{
  const {list,run}=setup(1,items=>JSON.stringify(items));list[0].t="第3話 傷";
  await run();assert.equal(list[0].t,"第3話 傷");assert.ok(list[0].titleIssue);
});
