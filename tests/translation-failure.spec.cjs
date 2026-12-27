const {test,expect}=require('./khung.cjs');
test('Gián đoạn Gemini · báo lỗi an toàn và chỉ dịch tiếp phần thiếu',async({page})=>{
  await page.goto('/');
  await page.setContent('<div id="kdw"></div>');
  await page.addScriptTag({path:'js/dich.js'});
  await page.evaluate(()=>{
    localStorage.setItem('kd_prov',JSON.stringify({type:'gemini',key:'mock',model:'gemini-3.5-flash-lite'}));
    localStorage.setItem('kd_set','{"rev":false}'); // bài này kiểm tra dịch tiếp, không kiểm tra Dịch kỹ
    window.requests=0;
    const normal=text=>({candidates:[{content:{parts:[{text}]},finishReason:"STOP"}]});
    const original=window.fetch;
    window.fetch=async(url,...args)=>{
      if(!String(url).includes("streamGenerateContent"))return original(url,...args);
      const n=++window.requests;
      const events=n===2?[{candidates:[{content:{parts:[{text:"Dở dang"}]}}]},
        {error:{code:429,status:"RESOURCE_EXHAUSTED",message:"SECRET_DO_NOT_LOG"}}]:[normal(n===1?"Đoạn đầu":"Đoạn cuối")];
      return new Response(events.map(x=>"data: "+JSON.stringify(x)+"\n\n").join(""),{headers:{"content-type":"text/event-stream"}});
    };
    KDICH.mount(document.querySelector("#kdw"));
  });
  await page.locator('#kd_in').fill("First sentence. ".repeat(230)+"\n\n"+"Last sentence. ".repeat(300));
  await page.locator('#kd_tmx').check();
  await page.locator('#kd_go').click();
  const alert=page.locator('#kd_failure');
  await expect(alert).toContainText("Phần 2/2");
  await expect(alert).toContainText("RESOURCE_EXHAUSTED");
  await expect(page.locator('body')).not.toContainText('SECRET_DO_NOT_LOG');
  await alert.getByRole("button").click();
  await expect(page.locator('#kd_out')).toHaveValue("Đoạn đầu\n\nĐoạn cuối");
  await expect(alert).toBeHidden();
  expect(await page.evaluate(()=>window.requests)).toBe(3);
});
