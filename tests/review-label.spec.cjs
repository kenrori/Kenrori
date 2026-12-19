const {test,expect}=require("@playwright/test");
test("Sáng tác giữ bản thảo sạch khi nhận từng đoạn hoặc nhận tất cả",async({page})=>{
  await page.goto("/");
  await page.setContent('<div id="box"></div><textarea id="draft">Cô về nhà.\nAnh đi đi chợ.</textarea>');
  await page.addScriptTag({path:"js/dich.js"});
  await page.evaluate(()=>{
    const draft=document.querySelector("#draft");
    KDICH.rvMount(document.querySelector("#box"),{author:true,getText:()=>draft.value,setText:t=>draft.value=t,
      ai:async()=>"[1] [1] Cô về nhà. ||| Giữ nguyên.\n[2] [2]Anh đi chợ. ||| [2] Bỏ từ lặp."
    }).open(true);
  });
  await page.locator('[data-r="go"]').click();
  await expect(page.locator('[data-a="ok"]')).toHaveCount(1);
  await expect(page.locator('[data-r="res"]')).not.toContainText("[2]");
  const draft=page.locator("#draft");
  await page.locator('[data-a="ok"]').click();
  await expect(draft).toHaveValue("Cô về nhà.\nAnh đi chợ.");
  await page.locator('[data-a="undo"]').click();
  await page.locator('[data-r="all"]').click();
  await expect(draft).toHaveValue("Cô về nhà.\nAnh đi chợ.");
});
