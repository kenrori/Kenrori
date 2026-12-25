// Khung Rà soát văn phong: sửa thẳng từng đoạn tại chỗ, không chỉ xem rồi nhận
const {test,expect}=require("@playwright/test");
const T="Cô về nhà.\nAnh đi đi chợ mua rau.\nTrời mưa rất là to.";
async function mount(page,{w=1280,items=false,ai}={}){
  page.errs=[];page.on("pageerror",e=>page.errs.push(e.message));await page.setViewportSize({width:w,height:800});
  // Trang riêng có khai báo mã chữ như web thật: thiếu nó thì Safari đọc sai các tệp js nạp thêm
  const html=`<!doctype html><html lang="vi"><meta charset="utf-8"><title>Thử</title><link rel="stylesheet" href="/css/site.css"><div style="padding:12px"><div id="box"></div>${items?`<div id="ed">${T.split("\n").map((x,i)=>`<p>${i===1?x.replace("chợ","<b>chợ</b>"):x}</p>`).join("")}</div>`:`<textarea id="draft">${T}</textarea>`}</div>`;await page.route("**/trang-trong",r=>r.fulfill({contentType:"text/html;charset=utf-8",body:html}));await page.goto("/trang-trong");
  await page.addScriptTag({path:"js/dich.js"});await page.evaluate(([items,ai])=>{
    const P=()=>[...document.querySelectorAll("#ed p")],old=new WeakMap(),d=document.querySelector("#draft");
    KDICH.rvMount(document.querySelector("#box"),{author:true,what:"chương",ai:async()=>ai,...(items?{items:()=>P().map(p=>({t:p.textContent,fmt:!!p.querySelector("b")})),put:(i,v,undo)=>{const p=P()[i];if(undo&&old.has(p)){p.replaceChildren(...old.get(p));old.delete(p)}else{old.set(p,[...p.childNodes]);p.textContent=v}}}:{getText:()=>d.value,setText:t=>d.value=t})}).open(true)},[items,ai]);
}
const COACH="[1] Cô về nhà. ||| Giữ nguyên.\n[2] Anh đi chợ mua rau. ||| Bỏ từ lặp.\n[3] Trời mưa tầm tã. ||| Gợi hình hơn.";
const li=(p,i,b="res")=>p.locator(`[data-r="${b}"] li[data-i="${i}"]`),act=(l,a)=>l.locator(`[data-a="${a}"]`).click();
for(const items of [false,true])test(`Sửa câu AI rồi lưu, sửa tiếp, hoàn tác (${items?"ô viết Sáng tác":"ô chữ thường"})`,async({page})=>{
  await mount(page,{items,ai:COACH});const doc=()=>page.evaluate(()=>document.querySelector("#draft")?.value??[...document.querySelectorAll("#ed p")].map(p=>p.textContent).join("\n"));
  await page.locator('[data-r="go"]').click();const a=li(page,1),t=a.locator("textarea");await act(a,"edit");await expect(t).toBeFocused();await expect(t).toHaveValue("Anh đi chợ mua rau.");
  await t.fill("Anh ra chợ\nmua rau.");await act(li(page,2),"ok"); // nhận đoạn khác thì chữ đang gõ dở vẫn còn
  await expect(t).toHaveValue(/Anh ra chợ/);expect(await doc()).toBe("Cô về nhà.\nAnh đi đi chợ mua rau.\nTrời mưa tầm tã.");
  await act(a,"save");expect(await doc()).toBe("Cô về nhà.\nAnh ra chợ mua rau.\nTrời mưa tầm tã.");await expect(a).toContainText("Đã sửa");await expect(a.locator("ins").first()).toContainText("ra");
  await act(a,"edit");await t.fill("Anh đi chợ sớm.");await t.press("Control+Enter");expect(await doc()).toContain("Anh đi chợ sớm.");
  await act(a,"undo");expect(await doc()).toBe(T.replace("Trời mưa rất là to","Trời mưa tầm tã"));if(items)await expect(page.locator("#ed p").nth(1).locator("b")).toHaveText("chợ"); // chữ đậm trở lại
  await act(a,"edit");await t.fill("abc");await t.press("Escape");await expect(t).toHaveCount(0);await act(a,"edit");await t.fill("  ");await act(a,"save");await expect(page.locator('[data-r="p"]')).toContainText("đang trống");
  await act(a,"orig");await expect(t).toHaveValue("Anh đi đi chợ mua rau.");await act(a,"ai");await expect(t).toHaveValue("Anh đi chợ mua rau.");await page.locator('[data-r="none"]').click().catch(()=>{});expect(page.errs).toEqual([]);
});
test("Chỉ góp ý và Soát nhanh: viết lại đoạn ngay dưới góp ý",async({page})=>{
  await mount(page,{w:390,ai:"[2] Vấn đề: lặp từ. | Gợi ý: bỏ một chữ."});await page.locator('[data-r="lv"]').selectOption("note");await page.locator('[data-r="go"]').click();
  const a=li(page,1);await expect(a).toContainText("Vấn đề: lặp từ");await act(a,"edit");await expect(a.locator("textarea")).toHaveValue("Anh đi đi chợ mua rau.");await a.locator("textarea").fill("Anh đi chợ mua rau.");await act(a,"save");await expect(page.locator("#draft")).toHaveValue(/\nAnh đi chợ mua rau\.\n/);await expect(a).toContainText("Đã sửa");
  await page.locator("#draft").evaluate(d=>d.value="Cô về nhà.\nAnh ấy đã đi một cách nhanh chóng một cách vội vàng.\nTrời mưa.");await page.locator('[data-r="qk"]').click();const q=page.locator('[data-r="qres"] li').first();await expect(q).toBeVisible();const i=+await q.getAttribute("data-i");
  await act(q,"edit");await q.locator("textarea").fill("Đoạn tôi tự viết.");await act(q,"save");expect((await page.locator("#draft").inputValue()).split("\n")[i]).toBe("Đoạn tôi tự viết.");await act(q,"undo");expect(await page.locator("#draft").inputValue()).toContain("một cách nhanh chóng");
  // Safari: dòng chữ dài của ô Mức độ từng thò ra ngoài, làm trang trượt ngang
  for(const w of [390,320]){await page.setViewportSize({width:w,height:800});const [o,L]=await page.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,[...document.querySelectorAll("#box *")].filter(e=>e.scrollWidth>e.clientWidth+1&&e.clientWidth).map(e=>e.tagName+"."+e.className+" "+(e.dataset.r||e.dataset.a||"")).join(", ")]);expect(o,`khổ ${w}, phần tràn: ${L}`).toBeLessThanOrEqual(0)}
  expect(page.errs).toEqual([]);
});
test("Đoạn đã sửa ở chỗ khác thì không ghi đè, chữ đang gõ vẫn còn",async({page})=>{
  await mount(page,{ai:COACH});await page.locator('[data-r="go"]').click();const a=li(page,1);await act(a,"edit");await a.locator("textarea").fill("Câu mới.");await page.locator("#draft").evaluate(d=>d.value=d.value.replace("rau","cá"));await act(a,"save");
  await expect(page.locator('[data-r="p"]')).toContainText("Đoạn 2 đã được sửa ở chỗ khác");await expect(a.locator("textarea")).toHaveValue("Câu mới.");await expect(page.locator("#draft")).toHaveValue(/mua cá/);
  await page.locator('[data-r="all"]').click();await expect(page.locator('[data-r="p"]')).toContainText("Còn 1 đoạn bạn đang sửa dở");await expect(page.locator("#draft")).toHaveValue(/tầm tã/);
});
