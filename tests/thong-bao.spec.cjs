// Thông báo của nhóm: khung ở trang chủ, chuông, trang quản trị (js/thong-bao.js, js/admin-thong-bao.js)
const {test,expect}=require("@playwright/test");const fs=require("node:fs");
const D=JSON.parse(fs.readFileSync("data.json","utf8")),slug=D.novels[0].slug;
const N=[{id:"a",k:"quantrong",t:'Web đổi địa chỉ, vào [trang mới](https://kenrori.pages.dev/#library) hoặc [bẫy](javascript:alert(1)) <img src=x onerror="window.xss=1">',d:"2026-12-20",pin:true},
  {id:"b",k:"truyen",t:"Bộ mới",u:"#novel/"+slug,ul:"Đọc ngay",d:"2026-12-25"},{id:"c",k:"la",t:"Sự kiện",b:"Dòng một <b>đậm</b>\nDòng hai\n\nXem https://kenrori.pages.dev/abc. Hết.",u:"javascript:alert(1)",d:"2026-12-26"},{id:"d",k:"tin",t:"Hẹn ngày mai",d:"2026-12-27"},{id:"e",k:"tin",t:"Hết hạn hôm qua",d:"2026-12-01",end:"2026-12-25"},{id:"f",k:"baotri",t:"Chỉ trong chuông",d:"2026-11-01",end:"2026-12-26",bell:true}];
async function open(page,{w=390,notices=N,announce=null,hash="",hide}={}){
  page.errs=[];page.on("pageerror",e=>{if(!/^ResizeObserver loop/.test(e.message))page.errs.push(e.message)});await page.setViewportSize({width:w,height:820});await page.clock.install({time:new Date("2026-12-26T09:00:00")});
  const d=structuredClone(D);d.site.sb=null;d.site.seirin={on:false};d.site.game=false;d.site.announce=announce;if(notices)d.site.notices=notices;else delete d.site.notices;if(hide!=null)d.site.noticeHide=hide;
  await page.route("**/*",r=>{const u=new URL(r.request().url());if(u.pathname.endsWith("/data.json"))return r.fulfill({json:d});return u.origin==="http://127.0.0.1:8080"?r.continue():r.abort()});await page.goto("/"+hash);await expect(page.locator("#app>*").first()).toBeAttached();
}
const box=p=>p.locator(".ntc-box"),row=(p,id,b="#ntcw")=>p.locator(`${b} [data-ntc="${id}"]`),over=p=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),nhin=p=>p.evaluate(()=>{document.documentElement.style.scrollBehavior="auto";document.querySelector(".ntc-box").scrollIntoView({block:"center"})});
for(const w of [320,390,1366])test(`Khung ở trang chủ ${w}px: đúng thứ tự, chữ gắn link, chặn mã độc, đóng thì không hiện lại`,async({page})=>{
  await open(page,{w});await expect(box(page).locator("p")).toHaveText(['Web đổi địa chỉ, vào trang mới hoặc [bẫy](javascript:alert(1)) <img src=x onerror="window.xss=1">',"Sự kiện Xem thêm","Bộ mới Đọc ngay"]); // ghim trước, rồi mới nhất; tin hẹn, hết hạn và tin chỉ để trong chuông không hiện
  await expect(row(page,"a",".ntc-box").locator("a")).toHaveAttribute("href","#library");await expect(row(page,"b",".ntc-box").locator("a")).toHaveAttribute("href","#novel/"+slug);await expect(page.locator("#ntcb")).toHaveAttribute("aria-label","Thông báo, 4 tin chưa đọc");expect(await over(page)).toBeLessThanOrEqual(0);expect(await page.evaluate(()=>window.xss)).toBeUndefined();
  const mau=await box(page).locator("p").evaluateAll(L=>new Set(L.map(e=>getComputedStyle(e).color)).size);expect(mau).toBe(3);
  await row(page,"c",".ntc-box").locator("button").click();const c=row(page,"c");await expect(c.locator(".ntc-b p")).toHaveCount(2);await expect(c.locator(".ntc-b p").first()).toContainText("<b>đậm</b>");await expect(c.locator(".ntc-b a")).toHaveAttribute("href","https://kenrori.pages.dev/abc");await page.locator("#ntcw [data-x]").click();
  await box(page).locator("[data-ntcoff]").click();await page.clock.runFor(600);await expect(box(page)).toHaveCount(0);await page.reload();await expect(page.locator("#lu")).toBeAttached();await expect(box(page)).toHaveCount(0);await expect(page.locator("#ntcb")).toBeVisible();expect(page.errs).toEqual([]);
});
test("Khung tự ẩn sau 20 giây, chỉ đếm lúc đang nhìn thấy, lần sau ghé lại hiện",async({page,context})=>{
  await open(page,{w:1366});const b=box(page);await page.evaluate(()=>{document.documentElement.style.scrollBehavior="auto";scrollTo(0,document.body.scrollHeight)});await page.clock.runFor(30000);await expect(b).toHaveCount(1); // cuộn đi chỗ khác thì không đếm
  await nhin(page);await page.mouse.move(5,5);await page.clock.runFor(12000);await expect(b).toHaveCount(1);await b.hover();await page.clock.runFor(30000);await expect(b).toHaveCount(1); // rê chuột vào thì dừng
  await page.mouse.move(5,5);await page.clock.runFor(6000);await expect(b).toHaveCount(1);await page.clock.runFor(4000);await expect(b).toHaveCount(0);await expect(page.locator(".ntc-n")).toHaveText("1"); // còn tin chỉ để trong chuông
  await page.evaluate(()=>{location.hash="#library"});await page.evaluate(()=>{location.hash="#home"});await expect(page.locator("#lu")).toBeAttached();await expect(b).toHaveCount(0);
  const p=await context.newPage();await open(p,{w:390});await expect(box(p)).toHaveCount(1);expect([...page.errs,...p.errs]).toEqual([]);
});
test("Chủ web đặt không tự ẩn thì khung ở yên",async({page})=>{await open(page,{hide:0});await nhin(page);await page.clock.runFor(90000);await expect(box(page)).toHaveCount(1);await expect(page.locator(".ntc-bar")).toHaveCount(0)});
for(const w of [390,1366])test(`Chuông ${w}px: mở từ trang khác, đóng bằng Esc hoặc bấm ra ngoài thì coi như đã đọc`,async({page})=>{
  await open(page,{w,hash:"#library"});await expect(box(page)).toHaveCount(0);await page.locator("#ntcb").click();const d=page.locator("#ntcw");await expect(d.locator(".ntc")).toHaveCount(4);await expect(d.locator(".ntc-t").first()).toContainText("vào trang mới hoặc");
  await expect.poll(()=>d.evaluate(e=>{const r=e.getBoundingClientRect();return {ngang:r.left>=0&&r.right<=innerWidth+1,doc:r.top>=0&&r.bottom<=innerHeight+1}})).toEqual({ngang:true,doc:true}); // chờ trượt lên xong
  await row(page,"a").locator("button.ntc-r").click();await expect(row(page,"a").locator(".ntc-b a")).toHaveAttribute("href","#library");await page.keyboard.press("Escape");await expect(d).toHaveCount(0);await expect(page.locator("#ntcb")).toBeFocused();await expect(page.locator(".ntc-n")).toHaveCount(0);
  await page.locator("#ntcb").click();await page.mouse.click(5,200);await expect(d).toHaveCount(0);await page.locator("#ntcb").click();await row(page,"b").locator("a").click();await page.clock.runFor(100);await expect(page).toHaveURL(new RegExp("#novel/"+slug));await expect(page.locator(".tpt h1")).toHaveText(D.novels[0].title); // link mở đúng trang bộ truyện
  await expect(d).toHaveCount(0);expect(page.errs).toEqual([]);
});
test("Dòng thông báo kiểu cũ vẫn hiện, không có tin nào thì ẩn hẳn",async({page,browser})=>{
  await open(page,{notices:null,announce:{text:"!! Dòng cũ !!",url:""}});await expect(box(page).locator("p")).toHaveText(["!! Dòng cũ !!"]);await expect(page.locator("#ntcb")).toBeVisible();
  const p=await browser.newPage();await open(p,{notices:[],announce:{text:"còn sót",url:""}});await expect(p.locator("#lu")).toBeAttached();await expect(box(p)).toHaveCount(0);await expect(p.locator("#ntcb")).toBeHidden();await p.close();
});
for(const w of [390,1280])test(`Quản trị ${w}px: đăng, sửa, ghim, gỡ, lưu lỗi thì trở lại như cũ`,async({page})=>{
  const errs=[];page.on("pageerror",e=>{if(!/^ResizeObserver loop/.test(e.message))errs.push(e.message)});page.on("dialog",d=>d.type()==="prompt"?d.accept(/^Link/.test(d.message())?"https://discord.gg/abc":"tại đây"):d.accept());await page.setViewportSize({width:w,height:820});await page.clock.setFixedTime(new Date("2026-12-26T09:00:00"));
  await page.route("**/*",r=>new URL(r.request().url()).origin==="http://127.0.0.1:8080"?r.continue():r.abort());await page.goto("/admin.html",{waitUntil:"domcontentloaded"});
  await page.evaluate(()=>{cfg={};data={novels:[{slug:"bo-thu",title:"Bộ thử",chapters:[]}],manga:[],links:[],videos:[],projects:[],site:{announce:{text:"!! Giáng Sinh An Lành !!",url:""},about:{name:"Giữ"}}};window.luu=[];save=async m=>{if(window.hong)throw new Error("mạng lỗi");luu.push([m,JSON.parse(JSON.stringify(data.site))])};document.querySelector("#gate").hidden=true;document.querySelector("#app").hidden=false;tab("tb");tbOpen()});
  const f=id=>page.locator("#tb_"+id),go=()=>f("go").evaluate(b=>b.click()),site=()=>page.evaluate(()=>luu.at(-1)?.[1]);
  await expect(page.locator("#tb_l .tbi")).toHaveCount(1); // dòng cũ hiện thành một tin để gỡ
  await go();expect(await page.evaluate(()=>luu.length)).toBe(0);await f("t").fill("Tin <i>một</i>");await f("b").fill("Nội dung");await f("u").fill("http://x");await go();expect(await page.evaluate(()=>luu.length)).toBe(0);
  await f("u").fill("https://kenrori.pages.dev/#novel/bo-thu");await page.locator('[name=tb_k][value=sukien]').check({force:true});await expect(page.locator("#tb_pv .ntc-t")).toHaveText("Tin <i>một</i>");await go();await expect(page.locator("#tb_l .tbi")).toHaveCount(2);
  let s=await site();expect(s.about).toEqual({name:"Giữ"});expect(s.announce).toEqual({text:"",url:""});expect(s.notices[0]).toMatchObject({k:"sukien",t:"Tin <i>một</i>",b:"Nội dung",u:"#novel/bo-thu",d:"2026-12-26"});expect(s.notices[1].t).toBe("!! Giáng Sinh An Lành !!");await expect(f("t")).toHaveValue("");
  const L=i=>page.locator("#tb_l .tbi").nth(i),bam=(i,a)=>L(i).locator(`[data-a="${a}"]`).evaluate(b=>b.click());await bam(1,"del");await expect(page.locator("#tb_l .tbi")).toHaveCount(1);await bam(0,"pin");await expect(L(0)).toContainText("Đang ghim");
  await bam(0,"edit");await expect(f("t")).toHaveValue("Tin <i>một</i>");await f("t").fill("Đã sửa");await f("end").fill("2026-12-31");await go();s=await site();expect(s.notices).toHaveLength(1);expect(s.notices[0]).toMatchObject({t:"Đã sửa",end:"2026-12-31",pin:true});
  await page.evaluate(()=>{window.hong=1});await bam(0,"del");await expect(page.locator("#tb_l .tbi")).toHaveCount(1);expect(await page.evaluate(()=>data.site.notices.length)).toBe(1);
  await page.evaluate(()=>{window.hong=0});await f("t").fill("Vào nhóm");await f("lk").evaluate(b=>b.click());await expect(f("t")).toHaveValue("Vào nhóm [tại đây](https://discord.gg/abc)");await expect(page.locator("#tb_pb .ntc-box a")).toHaveAttribute("href","https://discord.gg/abc");await f("bell").check();await expect(page.locator("#tb_pb .ntc-box")).toHaveCount(0);await f("bell").uncheck();
  await f("s").selectOption("30");expect((await site()).noticeHide).toBe(30);await f("t").fill("Tin hẹn");await f("d").fill("2027-02-06");await expect(f("go")).toHaveText("Hẹn ngày đăng");await go();await expect(L(0)).toContainText("Hẹn 06/02/2027");
  await page.evaluate(()=>tab("site"));await expect(page.locator("#p-site .ssnav [data-ss]").first()).toBeVisible();await expect(page.locator("#p-site .ssbody #b_name")).toBeVisible();await expect(page.locator("#a_text")).toHaveCount(0); // bỏ ô cũ không làm hỏng trang Cài đặt
 expect(await over(page)).toBeLessThanOrEqual(0);expect(errs).toEqual([]);
});
