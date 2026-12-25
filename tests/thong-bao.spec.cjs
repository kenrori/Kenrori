// Thông báo của nhóm: bảng ở trang chủ, chuông, thẻ nổi, trang quản trị (js/thong-bao.js, js/admin-thong-bao.js)
const {test,expect}=require("@playwright/test");const fs=require("node:fs");
const D=JSON.parse(fs.readFileSync("data.json","utf8")),slug=D.novels[0].slug;
const N=[{id:"a",k:"quantrong",t:"Web đổi địa chỉ <b>mới</b>",b:'Dòng một <img src=x onerror="window.xss=1">\nDòng hai\n\nXem https://kenrori.pages.dev/abc. Hết.',u:"https://kenrori.pages.dev/#library",ul:"Mở",d:"2026-12-20",pin:true,pop:true},
  {id:"b",k:"truyen",t:"Bộ mới",u:"#novels/"+slug,d:"2026-12-25"},{id:"c",k:"la",t:"Chỉ có tiêu đề",u:"javascript:alert(1)",d:"2026-12-26"},{id:"d",k:"tin",t:"Hẹn ngày mai",d:"2026-12-27"},{id:"e",k:"tin",t:"Hết hạn hôm qua",d:"2026-12-01",end:"2026-12-25"},{id:"f",k:"baotri",t:"Tin cũ nhất",d:"2026-11-01",end:"2026-12-26"}];
async function open(page,{w=390,notices=N,announce=null,hash="",ls={}}={}){
  page.errs=[];page.on("pageerror",e=>{if(!/^ResizeObserver loop/.test(e.message))page.errs.push(e.message)});await page.setViewportSize({width:w,height:820});await page.clock.setFixedTime(new Date("2026-12-26T09:00:00"));
  await page.addInitScript(o=>Object.entries(o).forEach(([k,v])=>localStorage.getItem(k)??localStorage.setItem(k,v)),ls);
  const d=structuredClone(D);d.site.sb=null;d.site.seirin={on:false};d.site.game=false;d.site.announce=announce;if(notices)d.site.notices=notices;else delete d.site.notices;
  await page.route("**/*",r=>{const u=new URL(r.request().url());if(u.pathname.endsWith("/data.json"))return r.fulfill({json:d});return u.origin==="http://127.0.0.1:8080"?r.continue():r.abort()});await page.goto("/"+hash);await expect(page.locator("#app>*").first()).toBeAttached();
}
const row=(p,id,box=".ntc-home")=>p.locator(`${box} [data-ntc="${id}"]`),over=p=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
for(const w of [320,390,1366])test(`Bảng ở trang chủ ${w}px: đúng thứ tự, mở nội dung, chặn mã độc, nhớ tin đã đọc`,async({page})=>{
  await open(page,{w,notices:N.map(n=>({...n,pop:false}))});
  await expect(page.locator(".ntc-home .ntc-t")).toHaveText(["Web đổi địa chỉ <b>mới</b>","Chỉ có tiêu đề","Bộ mới"]); // ghim trước, rồi mới nhất; tin hẹn và tin hết hạn không hiện
  await expect(page.locator("#ntcb")).toHaveAttribute("aria-label","Thông báo, 4 tin chưa đọc");await expect(row(page,"c").locator("a,button")).toHaveCount(0);await expect(row(page,"b").locator("a.ntc-r")).toHaveAttribute("href","#novels/"+slug);
  const a=row(page,"a"),b=a.locator("button.ntc-r");await expect(a.locator(".ntc-b")).toBeHidden();await b.click();await expect(b).toHaveAttribute("aria-expanded","true");await expect(a.locator(".ntc-b p")).toHaveCount(2);await expect(a.locator(".ntc-b p").first()).toContainText("<img src=x");
  await expect(a.locator('.ntc-b p a')).toHaveAttribute("href","https://kenrori.pages.dev/abc");await expect(a.locator(".ntc-b a.btn")).toHaveAttribute("href","#library");await a.locator(".ntc-b a.btn").scrollIntoViewIfNeeded();await expect(a.locator(".ntc-b a.btn")).toBeInViewport();
  await expect(page.locator(".ntc-n")).toHaveText("3");await b.click();await expect(a.locator(".ntc-b")).toBeHidden();expect(await over(page)).toBeLessThanOrEqual(0);expect(await page.evaluate(()=>window.xss)).toBeUndefined();
  await page.reload();await expect(page.locator(".ntc-n")).toHaveText("3");expect(page.errs).toEqual([]);
});
for(const w of [390,1366])test(`Chuông ${w}px: mở từ trang khác, đóng bằng Esc hoặc bấm ra ngoài thì coi như đã đọc`,async({page})=>{
  await open(page,{w,hash:"#library",notices:N.map(n=>({...n,pop:false}))});await page.locator("#ntcb").click();const d=page.locator("#ntcw");await expect(d.locator(".ntc")).toHaveCount(4);
  await expect.poll(()=>d.evaluate(e=>{const r=e.getBoundingClientRect();return {ngang:r.left>=0&&r.right<=innerWidth+1,doc:r.top>=0&&r.bottom<=innerHeight+1}})).toEqual({ngang:true,doc:true}); // chờ trượt lên xong
  await row(page,"a","#ntcw").locator("button.ntc-r").click();await expect(row(page,"a","#ntcw").locator(".ntc-b a.btn")).toBeVisible();await page.keyboard.press("Escape");await expect(d).toHaveCount(0);await expect(page.locator("#ntcb")).toBeFocused();await expect(page.locator(".ntc-n")).toHaveCount(0);
  await page.locator("#ntcb").click();await page.mouse.click(5,200);await expect(d).toHaveCount(0);await page.locator("#ntcb").click();await row(page,"b","#ntcw").locator("a").click();await expect(page).toHaveURL(new RegExp("#novels/"+slug));await expect(d).toHaveCount(0);expect(page.errs).toEqual([]);
});
test("Thẻ nổi: hiện một lần, không hiện lúc đang đọc truyện, bấm Đọc tiếp mở đúng tin",async({page})=>{
  await open(page,{hash:`#novels/${slug}/0`,ls:{["age"]:"18"}});await page.waitForTimeout(1600);await expect(page.locator("#ntcp")).toHaveCount(0);await page.evaluate(()=>{location.hash="#home"});const p=page.locator("#ntcp");await expect(p).toContainText("Web đổi địa chỉ <b>mới</b>");expect(await over(page)).toBeLessThanOrEqual(0);
  await p.locator("[data-go]").click();await expect(p).toHaveCount(0);await expect(row(page,"a","#ntcw").locator(".ntc-b a.btn")).toBeVisible();await page.locator("#ntcw [data-x]").click();await page.reload();await page.waitForTimeout(1600);await expect(p).toHaveCount(0);expect(page.errs).toEqual([]);
});
test("Dòng thông báo kiểu cũ vẫn hiện, không có tin nào thì ẩn hẳn",async({page,browser})=>{
  await open(page,{notices:null,announce:{text:"!! Dòng cũ !!",url:""}});await expect(page.locator(".ntc-home .ntc-t")).toHaveText(["!! Dòng cũ !!"]);await expect(page.locator("#ntcb")).toBeVisible();
  const p=await browser.newPage();await open(p,{notices:[],announce:{text:"còn sót",url:""}});await expect(p.locator(".ntc-home")).toHaveCount(0);await expect(p.locator("#ntcb")).toBeHidden();await p.close();
});
for(const w of [390,1280])test(`Quản trị ${w}px: đăng, sửa, ghim, gỡ, lưu lỗi thì trở lại như cũ`,async({page})=>{
  const errs=[];page.on("pageerror",e=>{if(!/^ResizeObserver loop/.test(e.message))errs.push(e.message)});page.on("dialog",d=>d.accept());await page.setViewportSize({width:w,height:820});await page.clock.setFixedTime(new Date("2026-12-26T09:00:00"));
  await page.route("**/*",r=>new URL(r.request().url()).origin==="http://127.0.0.1:8080"?r.continue():r.abort());await page.goto("/admin.html",{waitUntil:"domcontentloaded"});
  await page.evaluate(()=>{cfg={};data={novels:[{slug:"bo-thu",title:"Bộ thử",chapters:[]}],manga:[],links:[],videos:[],projects:[],site:{announce:{text:"!! Giáng Sinh An Lành !!",url:""},about:{name:"Giữ"}}};window.luu=[];save=async m=>{if(window.hong)throw new Error("mạng lỗi");luu.push([m,JSON.parse(JSON.stringify(data.site))])};document.querySelector("#gate").hidden=true;document.querySelector("#app").hidden=false;tab("tb");tbOpen()});
  const f=id=>page.locator("#tb_"+id),go=()=>f("go").evaluate(b=>b.click()),site=()=>page.evaluate(()=>luu.at(-1)?.[1]);
  await expect(page.locator("#tb_l .tbi")).toHaveCount(1); // dòng cũ hiện thành một tin để gỡ
  await go();expect(await page.evaluate(()=>luu.length)).toBe(0);await f("t").fill("Tin <i>một</i>");await f("b").fill("Nội dung");await f("u").fill("http://x");await go();expect(await page.evaluate(()=>luu.length)).toBe(0);
  await f("u").fill("https://kenrori.pages.dev/#novels/bo-thu");await page.locator('[name=tb_k][value=sukien]').check({force:true});await expect(page.locator("#tb_pv .ntc-t")).toHaveText("Tin <i>một</i>");await go();await expect(page.locator("#tb_l .tbi")).toHaveCount(2);
  let s=await site();expect(s.about).toEqual({name:"Giữ"});expect(s.announce).toEqual({text:"",url:""});expect(s.notices[0]).toMatchObject({k:"sukien",t:"Tin <i>một</i>",b:"Nội dung",u:"#novels/bo-thu",d:"2026-12-26"});expect(s.notices[1].t).toBe("!! Giáng Sinh An Lành !!");await expect(f("t")).toHaveValue("");
  const L=i=>page.locator("#tb_l .tbi").nth(i),bam=(i,a)=>L(i).locator(`[data-a="${a}"]`).evaluate(b=>b.click());await bam(1,"del");await expect(page.locator("#tb_l .tbi")).toHaveCount(1);await bam(0,"pin");await expect(L(0)).toContainText("Đang ghim");
  await bam(0,"edit");await expect(f("t")).toHaveValue("Tin <i>một</i>");await f("t").fill("Đã sửa");await f("end").fill("2026-12-31");await go();s=await site();expect(s.notices).toHaveLength(1);expect(s.notices[0]).toMatchObject({t:"Đã sửa",end:"2026-12-31",pin:true});
  await page.evaluate(()=>{window.hong=1});await bam(0,"del");await expect(page.locator("#tb_l .tbi")).toHaveCount(1);expect(await page.evaluate(()=>data.site.notices.length)).toBe(1);
  await page.evaluate(()=>{window.hong=0});await f("t").fill("Tin hẹn");await f("d").fill("2027-02-06");await expect(f("go")).toHaveText("Hẹn ngày đăng");await go();await expect(L(0)).toContainText("Hẹn 06/02/2027");
  await page.evaluate(()=>tab("site"));await expect(page.locator("#p-site .ssnav [data-ss]").first()).toBeVisible();await expect(page.locator("#p-site .ssbody #b_name")).toBeVisible();await expect(page.locator("#a_text")).toHaveCount(0); // bỏ ô cũ không làm hỏng trang Cài đặt
 expect(await over(page)).toBeLessThanOrEqual(0);expect(errs).toEqual([]);
});
