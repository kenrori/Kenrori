// Hộp Dịch vụ AI dùng chung: tên, kết quả kiểm tra, danh sách model và mọi nút phải thấy được trên điện thoại
const {test,expect}=require("@playwright/test");
const KEY="khoa-thu-1234",MODELS=["gemini-3.6-flash","gemini-3.8-flash","gemini-2.5-flash-lite"];
async function open(page,width,fail){
  page.errs=[];page.on("pageerror",e=>page.errs.push(e.message));page.on("dialog",d=>d.accept());await page.setViewportSize({width,height:800});
  await page.route("**/*",r=>{const u=new URL(r.request().url());if(u.origin==="http://127.0.0.1:8080")return r.continue();if(u.hostname!=="generativelanguage.googleapis.com")return r.abort();
    if(/\/models$/.test(u.pathname))return r.fulfill({json:{models:MODELS.map(m=>({name:"models/"+m,supportedGenerationMethods:["generateContent"]}))}});
    return fail?r.fulfill({status:429,json:{error:{message:"You exceeded your current quota, please check your plan and billing details."}}}):r.fulfill({json:{candidates:[{finishReason:"STOP",content:{parts:[{text:"Chào buổi sáng mọi người."}]}}]}})});
  await page.goto("/admin.html",{waitUntil:"domcontentloaded"});
  await page.evaluate(k=>{document.querySelector("#gate").hidden=true;document.querySelector("#app").hidden=false;sessionPin="123456";PROV=[{type:"gemini",key:k,model:"gemini-3.6-flash",url:"",on:true},{type:"openrouter",key:k,model:"nvidia/nemotron-3-ultra-550b-a55b:free",url:"",on:false}];pvRender()},KEY);
  await page.evaluate(()=>document.querySelector("#aichip").click());await expect(page.locator("#aiw")).toBeVisible();
}
// Mọi thứ trong thẻ nằm gọn trong hộp và không bị phần khác đè lên
const fits=page=>page.evaluate(()=>{const b=document.querySelector(".aiwb").getBoundingClientRect(),bad=[];document.querySelectorAll("#pv_list .li>*,#pv_list .pvs>*").forEach(e=>{const r=e.getBoundingClientRect();if(!r.width&&!e.textContent)return;if(r.left<b.left||r.right>b.right+.5||r.width<16||e.scrollWidth>e.clientWidth+2&&e.matches(".lt,.pvs"))bad.push(e.className+"|"+e.textContent.slice(0,20)+"|"+Math.round(r.width))});return bad});

for(const w of [320,390,768,1280]) test(`Xem, kiểm tra và đổi model được ở ${w}px`,async({page})=>{
  await open(page,w);const li=page.locator("#pv_list .li").first(),st=page.locator("#pvs0");
  await expect(li.locator(".lt")).toContainText("gemini-3.6-flash");await expect(li.locator(".lt")).toContainText("key …1234");expect(await fits(page)).toEqual([]);
  await li.getByRole("button",{name:"Kiểm tra"}).click();await expect(st).toContainText("Hoạt động");await expect(st).toContainText("Chào buổi sáng mọi người.");expect(await fits(page)).toEqual([]);
  await li.getByRole("button",{name:"Đổi model"}).click();const s=st.locator("select");await expect(s).toBeVisible();expect((await s.boundingBox()).width).toBeGreaterThan(200);expect(await s.locator("option").count()).toBe(3);expect(await fits(page)).toEqual([]);
  await s.selectOption("gemini-3.8-flash");await expect(li.locator(".lt")).toContainText("gemini-3.8-flash");
  const top=await page.locator("#log").evaluate(e=>{const r=e.getBoundingClientRect(),x=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return e===x||e.contains(x)});expect(top,"dòng báo không bị hộp che").toBe(true);
  await li.getByRole("button",{name:"Đổi key"}).click();await expect(st.locator("input")).toBeVisible();expect((await st.locator("input").boundingBox()).width).toBeGreaterThan(120);expect(await fits(page)).toEqual([]);
  await expect(li.getByRole("button",{name:"Xóa"})).toBeInViewport();expect(page.errs).toEqual([]);
});

test("Kiểm tra lỗi thì hiện đủ câu báo lỗi trên điện thoại",async({page})=>{
  await open(page,390,true);await page.locator('[data-pt="0"]').click();const st=page.locator("#pvs0");await expect(st).toHaveClass(/err/,{timeout:20000});
  const r=await st.evaluate(e=>({t:e.textContent,cut:e.scrollWidth>e.clientWidth+1,h:e.offsetHeight}));expect(r.t.length).toBeGreaterThan(15);expect(r.cut).toBe(false);expect(r.h).toBeGreaterThan(16);expect(await fits(page)).toEqual([]);
});
