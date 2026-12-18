const {test,expect}=require("@playwright/test");
test("Sáng tác · góp ý, nhận, hoàn tác và giữ phần sửa tay",async({page})=>{
  await page.goto("/");
  await page.setContent('<div id="box"></div><textarea id="draft">Cô đi đi về nhà.</textarea>');
  await page.addScriptTag({path:"js/dich.js"});
  await page.evaluate(()=>{
    const draft=document.querySelector("#draft");
    KDICH.rvMount(document.querySelector("#box"),{author:true,getText:()=>draft.value,setText:t=>draft.value=t,
      ai:async(msg,{sys})=>{window.instructions=sys;return "[1] Cô đi về nhà. ||| Bỏ từ đi bị lặp."}
    }).open(true);
  });
  await page.locator('[data-r="focus"]').selectOption({label:"Đối thoại và xưng hô"});
  await page.locator('[data-r="go"]').click();
  await expect(page.locator('#box')).toContainText("Bỏ từ đi bị lặp.");
  expect(await page.evaluate(()=>window.instructions)).toContain("Đối thoại và xưng hô");
  await expect(page.locator('#draft')).toHaveValue("Cô đi đi về nhà.");
  await page.locator('[data-a="ok"]').click();
  await expect(page.locator('#draft')).toHaveValue("Cô đi về nhà.");
  await page.locator('[data-a="undo"]').click();
  await expect(page.locator('#draft')).toHaveValue("Cô đi đi về nhà.");
  await page.locator('#draft').fill("Cô chạy về nhà.");
  await page.locator('[data-a="ok"]').click();
  await expect(page.locator('#draft')).toHaveValue("Cô chạy về nhà.");
  await expect(page.locator('[data-r="p"]')).toContainText("tránh ghi đè");
});
test("Webhook · lưu, đổi máy, tắt, xóa qua tài khoản",async({browser,baseURL})=>{
  const machine=async state=>{
    const context=await browser.newContext({baseURL});
    const page=await context.newPage();
    page.on("dialog",d=>d.accept());
    await page.goto('/admin.html?cafe=1');
    await page.evaluate(state=>{
      window.record=state;
      window.sbMock={auth:{getSession:async()=>({data:{session:{user:{id:"admin"}}}})},functions:{invoke:async(name,{body})=>{
        if(name!=="discord-notify")throw Error("function");
        if(body.action==="save"){
          if(body.url&&!body.url.endsWith("/mocktoken"))throw Error("hook");
          if(!window.record.configured&&!body.url)throw Error("missing");
          window.record={configured:true,on:body.on,all:body.all,revision:"v1"};
        }else if(body.action==="delete")window.record={configured:false};
        else if(body.action!=="status")throw Error("no real messages");
        return {data:window.record};
      }}};
    },state);
    await page.addScriptTag({content:'window.boot=async()=>{cfg.sb=window.sbMock;await dcLoad();return DCW};'});
    const restored=await page.evaluate(()=>window.boot());
    return {context,page,restored};
  };
  const first=await machine({configured:false});
  const record=await first.page.evaluate(async()=>{
    document.querySelector("#dc_url").value="https://discord.com/api/webhooks/123456789012345678/mocktoken";
    await document.querySelector("#dc_save").onclick();
    return window.record;
  });
  expect(record.configured).toBe(true);
  await first.context.close();
  const second=await machine(record);
  expect(second.restored.remote).toBe(true);
  expect(second.restored.url).toBeUndefined();
  const result=await second.page.evaluate(async()=>{
    document.querySelector("#dc_on").checked=false;
    await document.querySelector("#dc_save").onclick();
    const on=window.record.on;
    await document.querySelector("#dc_del").onclick();
    return [on,window.record.configured];
  });
  expect(result).toEqual([false,false]);
  await second.context.close();
});
