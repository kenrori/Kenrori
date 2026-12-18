const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const window={};
vm.runInNewContext(fs.readFileSync('js/story.js','utf8'),{window,URLSearchParams,location:{search:''}});
const {recover}=window.K26;
test('503 · đếm ngược và giới hạn số lần thử',async()=>{
 let waits=0,slow=0;const delays=[];
 const answer=await recover(async i=>{delays.push(waits);if(i<5)throw {st:503};return 'ok'}, {onRate:()=>slow++},async()=>{waits++});
 assert.equal(answer,'ok');assert.equal(slow,5);assert.deepEqual(delays,[0,5,15,35,75,135]);
 let n=0;
 await assert.rejects(recover(async()=>{n++;throw {st:503}}, {},async()=>{}));
 assert.equal(n,6);
});
test('Không tự gửi lại khi đã trả dở hoặc chặn nội dung. Dừng ngay khi người dùng yêu cầu',async()=>{
 for(const error of [{st:503,partial:true},{st:503,needsManual:true},{st:403}]){
   let n=0; await assert.rejects(recover(async()=>{n++;throw error},{},async()=>{}));assert.equal(n,1);
 }
 let stop=false;
 await assert.rejects(recover(async()=>{throw {st:503}},{cancel:()=>stop},async()=>{stop=true}),/Đã dừng/);
});
