// Trang trí theo mùa: tự bật tắt theo ngày, người đọc và chủ web tắt được, trang đọc chương không bị ảnh hưởng
const {test,expect}=require("@playwright/test");
test.use({storageState:{cookies:[],origins:[]}});
const chs=[1,2].map(i=>({t:`Chương ${i}`,date:"2026-12-0"+i,file:`novels/demo/c${i}.txt`}));
const DATA=site=>({site:{sb:{},st:false,game:false,...site},novels:["Đường xuyên núi","Quán sách cuối phố","Đêm trên tàu"].map((title,i)=>({title,slug:i?"demo"+i:"demo",author:"Kenrori",status:"Đang dịch",format:"Light Novel",country:"vn",desc:"Mưa lất phất trên mái hiên. ".repeat(8),genres:["Phiêu lưu"],chapters:chs})),manga:[],projects:[],links:[],videos:[],tips:[]});
async function open(page,{day="2026-12-24T20:00:00",site={},hash="",q="",ls={}}={}){
  page.errs=[];page.reqs=[];page.on("pageerror",e=>page.errs.push(e.message));page.on("request",r=>page.reqs.push(r.url()));
  await page.clock.setFixedTime(new Date(day));await page.addInitScript(o=>Object.entries(o).forEach(([k,v])=>localStorage.getItem(k)??localStorage.setItem(k,v)),ls);
  await page.route(/supabase\.co|fonts\.g|jsdelivr/,r=>r.abort());await page.route("**/data.json*",r=>r.fulfill({json:DATA(site)}));
  await page.route("**/novels/demo/*.txt*",r=>r.fulfill({contentType:"text/plain; charset=utf-8",body:"Một đoạn văn.\n".repeat(30)}));
  await page.goto("/"+q+hash);await page.waitForSelector("#app > *");
}
const land=p=>p.locator(".hero .mu-land"),loaded=p=>p.reqs.some(u=>/mua\.(js|css)/.test(u));

for(const [day,on] of [["2026-12-14T23:59:00",0],["2026-12-15T00:01:00",1],["2026-12-26T23:59:00",1],["2026-12-27T00:01:00",0],["2027-07-01T09:00:00",0]])
  test(`Ngày ${day.slice(0,10)}: ${on?"có":"không có"} trang trí`,async({page})=>{
    await open(page,{day});
    if(on){await expect(land(page)).toHaveCount(1);await expect(page.locator(".mu-hat")).toHaveCount(2)}
    else{await page.waitForTimeout(500);await expect(land(page)).toHaveCount(0);expect(loaded(page)).toBe(false);await page.click("#th");await expect(page.locator("#thm [data-mua]")).toBeHidden()}
    expect(page.errs).toEqual([]);
  });

test("Người đọc tắt trong nút đổi giao diện, nhớ lựa chọn, bật lại ở trang Cài đặt",async({page})=>{
  await open(page);await expect(land(page)).toHaveCount(1);
  await page.click("#th");const b=page.locator("#thm [data-mua]");await expect(b).toHaveText("Cảnh Giáng sinh");await expect(b).toHaveAttribute("aria-checked","true");
  await b.click();await expect(land(page)).toHaveCount(0);await expect(page.locator(".mu-hat,.mu-snow")).toHaveCount(0);await expect(b).toHaveAttribute("aria-checked","false");
  await page.reload();await page.waitForSelector("#hero");page.reqs.length=0;await page.waitForTimeout(500);await expect(land(page)).toHaveCount(0);
  await page.evaluate(()=>location.hash="#cai-dat");const c=page.locator("#cd_mua");await expect(c).not.toBeChecked();await c.evaluate(x=>x.click());
  await page.evaluate(()=>location.hash="#home");await expect(land(page)).toHaveCount(1);expect(page.errs).toEqual([]);
});

test("Chủ web tắt thì không ai thấy, xem thử bằng địa chỉ vẫn được",async({page})=>{
  await open(page,{site:{mua:false}});await page.waitForTimeout(500);await expect(land(page)).toHaveCount(0);expect(loaded(page)).toBe(false);
  await page.goto("/?mua=giang-sinh");await expect(land(page)).toHaveCount(1);
});

test("Trang đọc chương không có trang trí, đi qua lại không bị nhân đôi",async({page})=>{
  await open(page,{hash:"#novel/demo/0"});await page.waitForSelector("#rd p");await expect(page.locator(".mu-land,.mu-snow")).toHaveCount(0);
  expect(await page.locator(".mu-hat").evaluateAll(L=>L.filter(x=>getComputedStyle(x).display!=="none").length)).toBe(0);
  for(let i=0;i<3;i++){await page.evaluate(()=>location.hash="#home");await expect(land(page)).toHaveCount(1);await page.evaluate(()=>location.hash="#novel/demo");await page.waitForFunction(()=>!document.querySelector("#hero"))}
  await page.evaluate(()=>location.hash="#home");await expect(land(page)).toHaveCount(1);await expect(page.locator(".mu-snow")).toHaveCount(1);await expect(page.locator(".mu-hat")).toHaveCount(2);expect(page.errs).toEqual([]);
});

const moving=page=>page.evaluate(async()=>{const y=()=>document.querySelector(".mu-snow i").getBoundingClientRect().y,a=y();await new Promise(o=>setTimeout(o,500));return y()>a});
test("Tuyết rơi, còn khi giảm chuyển động hoặc chọn Lite thì đứng yên",async({page})=>{
  await open(page);await expect(page.locator(".mu-snow")).toHaveCount(1);expect(await moving(page)).toBe(true);
  for(const [k,v] of [["rm","1"],["mobilePerf","lite"]]){await page.evaluate(([k,v])=>{localStorage.removeItem("rm");localStorage.removeItem("mobilePerf");localStorage.setItem(k,v)},[k,v]);await page.reload();await expect(page.locator(".mu-snow")).toHaveCount(1);await page.waitForTimeout(200);expect(await moving(page),k).toBe(false)}
});

for(const w of [320,390,768,1024,1363,1920]) test(`Không che nút, không tràn ngang ở ${w}px`,async({page})=>{
  await page.setViewportSize({width:w,height:844});await open(page);await expect(land(page)).toHaveCount(1);await page.waitForTimeout(300);
  const r=await page.evaluate(()=>{const hit=e=>{const b=e.getBoundingClientRect(),x=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return e===x||e.contains(x)};const B=[...document.querySelectorAll(".hs.on .hcta .btn,.hdot,.hs.on .book")].filter(e=>e.offsetWidth&&e.getBoundingClientRect().bottom<innerHeight);return {n:B.length,ok:B.every(hit),over:document.documentElement.scrollWidth-innerWidth}});
  expect(r.n).toBeGreaterThan(1);expect(r.ok).toBe(true);expect(r.over).toBeLessThanOrEqual(0);expect(page.errs).toEqual([]);
});
