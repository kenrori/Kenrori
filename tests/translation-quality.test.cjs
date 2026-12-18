const test=require("node:test"), assert=require("node:assert/strict");
const {inspect,clean,choose}=require("../js/translation-quality.js");
const src="Okay, let’s leave that aside for now. But by the way, when did you exchange contact with my mom, and are you okay?";
const good="Được rồi, tạm gác chuyện đó lại. Mà em trao đổi thông tin liên lạc với mẹ anh từ khi nào thế? Em ổn chứ?";
test("liên lạc không đồng nghĩa với kết bạn qua ứng dụng",()=>{
  assert.deepEqual(inspect(src,good),[]);
  for(const app of ["Zalo","LINE","Facebook","iPhone","Telegram","WhatsApp"]){
    const bad="Em kết bạn "+app+" [?] với mẹ anh khi nào?";
    assert.ok(inspect(src,bad).some(x=>x[2].includes(app)));
    assert.equal(choose(src,good,bad),good);
    assert.ok(!clean(src,bad).includes("[?]"));
    assert.deepEqual(inspect("via "+app,"qua "+app),[]);
  }
});
test("bảo toàn dấu gốc và báo sai số, mất phủ định, thiếu đoạn",()=>{
  assert.equal(clean("[?]","[?]"),"[?]");
  assert.equal(inspect("Not 30\nhello","40 USD").length,4);
  assert.equal(choose(src,good,""),good);
});
