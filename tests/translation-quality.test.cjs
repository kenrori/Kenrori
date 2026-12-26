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

test("bắt mọi hệ chữ lạ, không báo nhầm chữ có sẵn trong bản gốc tiếng Anh",()=>{
  const {stray}=require("../js/translation-quality.js");
  for(const w of ["tiến步","mادة","nghếข","quาย","Cáі","chiến đấu机的Mỹ","한국","Áー"]) assert.ok(stray("Some English text here.","Câu này có "+w+" bên trong.").length,w);
  for(const ok of ["Trời ơi, Đặng Thị Ngọc Ánh ở Đà Nẵng!","café, naïve, Łódź, Müller","20°C, 5µm, ½ cốc, №3 — “ừ” ♥","Trời ơi".normalize("NFD")]) assert.deepEqual(stray("x",ok),[],ok);
  assert.deepEqual(stray("I lean towards (譲児) as my name.","Tôi nghiêng về (譲児) cho tên mình."),[]);
  assert.deepEqual(stray("他进步很快。","Anh tiến bộ 很快."),["很快"]);
  const lv=(a,b)=>inspect(a,b).filter(x=>/chữ lạ/.test(x[2])).map(x=>x[1]);
  assert.deepEqual(lv("Progress was fast.","tiến步 nhanh"),["Cao"]);
  assert.deepEqual(lv("王さん","Anh 王"),["Kiểm tra"]);
});
test("dịch lại riêng đoạn lẫn chữ lạ, giữ nguyên đoạn khác",async()=>{
  const {repair}=require("../js/translation-quality.js");
  const a="Hello.\n\nThey made no progress at all.\n\nBye.", b="Xin chào.\n\nHọ chẳng có tiến步 nào cả.\n\nTạm biệt.";
  let asked=[]; const say=(...r)=>async q=>{asked.push(q);return r.shift()??""};
  assert.equal(await repair(a,b,say("[2] Họ chẳng có tiến bộ nào cả.")),b.replace("步"," bộ").replace("tiến  bộ","tiến bộ"));
  assert.equal(asked.length,1); assert.ok(asked[0].includes("no progress")&&!asked[0].includes("Hello"));
  asked=[]; assert.equal(await repair(a,b,say("[2] Họ 步.","[1] Đổi đoạn khác")),b); assert.equal(asked.length,2);
  assert.equal(await repair(a,b,say("[2] Cụt.","[2] Cụt.")),b);
  assert.equal(await repair(a,b,async()=>{throw Error("429")}),b);
  asked=[]; assert.equal(await repair(a,b,say(),()=>true),b); assert.equal(asked.length,0);
  assert.equal(await repair("Hi.","Chào.",say()),"Chào."); assert.equal(asked.length,0);
  assert.equal(await repair("One.\nTwo.","Một, hai tiến步.",say("[1] Một, hai tiến bộ.")),"Một, hai tiến bộ.");
});
