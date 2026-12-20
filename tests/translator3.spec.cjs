const {test,expect}=require("@playwright/test");
async function start(page,width) {
  await page.setViewportSize({width,height:844});
  await page.goto("/");
  await page.setContent('<div id="kdw"></div>');
  for(const path of ["css/site.css","css/translator-layout.css","css/translator.css"]) await page.addStyleTag({path});
  for(const path of ["js/story.js","js/translation-quality.js","js/translator.js","js/dich.js"]) await page.addScriptTag({path});
  await page.evaluate(()=>{
    localStorage.setItem("kd_prov",JSON.stringify({type:"gemini",key:"mock",model:"gemini-3.5-flash-lite"}));
    KDICH.mount(document.querySelector("#kdw"));
  });
  await expect(page.locator("#kd_pj option").first()).toBeAttached();
}
for(const width of [390,1360]) test("Translator 3.0 · chung bản dịch, lệch đoạn, lọc và duyệt "+width,async({page})=>{
  await start(page,width);
  const mode=i=>page.locator(".ktr-nav button").nth(i).click();
  await page.fill("#kd_in","Hello.\n\nA sentence.");
  await mode(1);
  await page.fill("#kd_out","Xin chào.");
  await mode(2);
  await expect(page.locator(".ktr-check")).toContainText("Lệch số đoạn");
  await expect(page.locator(".ktr-row textarea").first()).toBeDisabled();
  await mode(1);
  await page.fill("#kd_out","Xin chào.\n\n中文");
  await mode(2);
  await page.locator(".ktr-filters button").nth(1).click();
  await expect(page.locator(".ktr-row")).toHaveCount(1);
  await page.locator(".ktr-row textarea").fill("Một câu.");
  await page.locator(".ktr-tools button").click();
  await page.locator(".ktr-filters button").nth(2).click();
  await expect(page.locator(".ktr-row")).toHaveCount(1);
  await mode(0);
  await expect(page.locator("#kd_out")).toHaveValue("Xin chào.\n\nMột câu.");
  await mode(1);
  await expect(page.locator("#kd_out")).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
});
test("Translator 3.0 · nhập TXT và giữ bản sửa riêng từng chương",async({page})=>{
  await start(page,390);
  await page.setInputFiles("#kd_file",{name:"book.txt",mimeType:"text/plain",buffer:Buffer.from("Chapter 1\n"+"Sample. ".repeat(120)+"\nChapter 2\n"+"Other. ".repeat(120))});
  await expect(page.locator("#kd_bk [data-v]")).toHaveCount(2);
  await expect(page.locator("#kd_bk [data-v]").first()).toBeVisible();
  await page.locator(".ktr-book summary").click();
  await expect(page.locator("#kd_bk [data-v]").first()).toBeHidden();
  await page.locator(".ktr-book summary").click();
  await page.locator(".ktr-nav button").nth(1).click();
  await page.fill("#kd_out","Chương một");
  await page.locator('#kd_bk [data-v="1"]').click();
  await expect(page.locator("#kd_bk li.on [data-v]")).toHaveAttribute("data-v","1");
  await expect(page.locator("#kd_in")).toHaveValue(/Other\./);
  await expect(page.locator("#kd_out")).toHaveValue("");
  await page.fill("#kd_out","Chương hai");
  await page.locator('#kd_bk [data-v="0"]').click();
  await expect(page.locator("#kd_out")).toHaveValue("Chương một");
});
test("Translator 3.0 · duyệt góp ý và hoàn tác sau khi đổi chế độ",async({page})=>{
  await start(page,390);
  await page.route("https://generativelanguage.googleapis.com/**",route=>route.fulfill({json:{
    candidates:[{content:{parts:[{text:"[1] Cô về nhà. ||| Bỏ từ lặp."}]},finishReason:"STOP"}]
  }}));
  await page.locator(".ktr-nav button").nth(1).click();
  await page.fill("#kd_out","Cô về về nhà.");
  await page.locator('#kd_rvw [data-r="go"]').click();
  await page.locator('#kd_rvw [data-a="ok"]').click();
  await page.locator(".ktr-nav button").nth(2).click();
  await expect(page.locator(".ktr-row textarea")).toHaveValue("Cô về nhà.");
  await page.locator(".ktr-nav button").nth(1).click();
  await page.locator('#kd_rvw [data-a="undo"]').click();
  await expect(page.locator("#kd_out")).toHaveValue("Cô về về nhà.");
});
