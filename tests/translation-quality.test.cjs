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
test('số viết bằng chữ không bị báo lệch, số sai vẫn bị báo',()=>{
  const Q=require('../js/translation-quality.js'), lech=(a,b)=>Q.inspect(a,b).some(x=>/con số/.test(x[2]));
  for(const [a,b] of [['3 ngày 3 đêm','Ba ngày ba đêm'],['Luyện Khí tầng 4','Luyện Khí tầng bốn'],['He is 15.','Cậu ấy mười lăm tuổi.'],['21 người','hai mươi mốt người'],['100 năm','trăm năm'],['Lúc 7:30','Lúc 7:30']]) assert.equal(lech(a,b),false,a);
  for(const [a,b] of [['3 ngày 3 đêm','Ba ngày đêm'],['tầng 4','tầng năm'],['15 tuổi','mười sáu tuổi'],['0 điểm','không có gì'],['Đi thôi','Đi 5 bước'],['250 đồng','hai trăm đồng']]) assert.equal(lech(a,b),true,a);
});
