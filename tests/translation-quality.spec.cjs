const {test,expect}=require('@playwright/test');
test("2.5.0 · dịch, soát AI và định vị trên màn hình nhỏ",async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await page.setContent('<div id="test"></div>');
  for(const path of ['js/translation-quality.js','js/dich.js'])await page.addScriptTag({path});
  await page.evaluate(()=>{
    window.calls=[];
    KDICH.mount(document.querySelector('#test'),{ai:async(s,q)=>{
      calls.push(q.sys);
      return s.startsWith('[[')?'[[0,"Đối chiếu ứng dụng"]]':'Em kết bạn Zalo [?] khi nào?';
    }});
  });
  await page.locator('.kq25 summary').first().click();
  await page.getByPlaceholder('Ví dụ Nhật').fill('Nhật');
  await page.locator('#kd_in').fill('When did you exchange contact with my mom?');
  await page.locator('#kd_go').click();
  await expect(page.locator('#kd_out')).toHaveValue('Em kết bạn Zalo khi nào?');
  await page.locator('.kq25 summary').last().click();
  await expect(page.getByText(/Đối chiếu ứng dụng/).first()).toBeVisible();
  await page.locator('.kq25 button').first().click();
  await expect(page.locator('#kd_out')).toBeFocused();
  expect(await page.evaluate(()=>calls[0])).toContain('Nguyên tác: Nhật');
});
