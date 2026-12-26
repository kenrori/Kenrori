const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const window={};
vm.runInNewContext(fs.readFileSync('js/story.js','utf8'),{window,URLSearchParams,location:{search:''}});
const k=window.K26;
test('Tốc độ · luôn dịch lần lượt để phần sau thấy bản dịch phần trước',async()=>{
 for(const [mode,n] of [['balanced',1],['fast',1],['careful',1]]){
  assert.equal(k.width(mode),n);
  let running=0,peak=0;const result=[];
  await k.pool([0,1,2,3,4],()=>mode,()=>false,async i=>{
    peak=Math.max(peak,++running);await new Promise(r=>setTimeout(r,7-i));result[i]=i;running--;
  });
  assert.equal(peak,n);assert.deepEqual(result,[0,1,2,3,4]);
 }
});
test('429 giảm tải, token chia lại, không thử lại khi bị chặn',async()=>{
 let active=0,peak=0;
 await k.pool([0,1,2,3,4,5],()=>'fast',()=>false,async(i,slow)=>{
   if(i===0)slow();if(i>=3){peak=Math.max(peak,++active);await Promise.resolve();active--}
 });
 assert.equal(peak,1);
 const src='abc'.repeat(400);const got=await k.translate(src,async s=>{if(s.length>400)throw {code:'MAX_TOKENS'};return s},()=>{});
 assert.equal(got.replace(/\n/g,''),src);
 let count=0;await assert.rejects(k.translate(src,async()=>{count++;throw Error('blocked')},()=>{}));assert.equal(count,1);
});
