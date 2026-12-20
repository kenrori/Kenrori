const {test,expect}=require("@playwright/test");
test("Rà soát · soát nhanh miễn phí rồi chỉ gửi AI đoạn được đánh dấu",async({page})=>{
  await page.goto("/");
  await page.setContent('<div id="box"></div><textarea id="draft"></textarea>');
  await page.locator("#draft").fill("Anh ấy đi một cách chậm rãi.\nGió lùa qua khe cửa.\nCô cảm thấy rất buồn.");
  await page.addScriptTag({path:"js/dich.js"});
  await page.evaluate(()=>{
    const draft=document.querySelector("#draft"); window.sent=[];
    KDICH.rvMount(document.querySelector("#box"),{author:true,getText:()=>draft.value,setText:t=>draft.value=t,
      ai:async msg=>{window.sent.push(msg);const n=(msg.match(/\[\d+\]/g)||[]).length;return Array.from({length:n},(_,i)=>`[${i+1}] Đoạn sửa ${i+1}. ||| Lý do ${i+1}.`).join("\n")}
    }).open(true);
  });
  await page.locator('[data-r="qk"]').click();
  await expect(page.locator('[data-r="qres"]')).toContainText("2/3 đoạn có chỗ nên xem");
  await expect(page.locator('[data-r="qres"]')).toContainText("Văn cứng");
  await expect(page.locator('[data-r="qres"]')).toContainText("Kể thay vì tả");
  await expect(page.locator('[data-r="qo"]')).toBeChecked();
  await expect(page.locator('[data-r="e"]')).toContainText("2/3 đoạn");
  await page.locator('[data-r="lv"]').selectOption("pro");
  await expect(page.locator('[data-r="focus"]')).toBeVisible();
  await page.locator('[data-r="go"]').click();
  await expect(page.locator('[data-r="res"]')).toContainText("Lý do 2.");
  const sent=await page.evaluate(()=>window.sent);
  expect(sent).toHaveLength(1);
  expect(sent[0]).not.toContain("Gió lùa");
  await expect(page.locator('[data-r="res"] li')).toHaveCount(2);
  await page.locator('[data-r="res"] [data-a="ok"]').last().click();
  await expect(page.locator("#draft")).toHaveValue("Anh ấy đi một cách chậm rãi.\nGió lùa qua khe cửa.\nĐoạn sửa 2.");
});
