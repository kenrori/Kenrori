const {test,expect}=require('@playwright/test');
test('Công cụ dịch · căn hàng và thu gọn theo chiều rộng',async({page})=>{
  await page.goto('/');
  await page.addScriptTag({path:'js/dich.js'});
  await page.evaluate(()=>{
    const host=document.createElement('section');
    host.style.width='94vw'; host.id='kdw';
    document.body.append(host);
    KDICH.mount(host);
    host.querySelector('.kq25 details').open=true;
  });
  for(const [width,cols] of [[1440,4],[720,2],[390,1]]){
    await page.setViewportSize({width,height:900});
    const grid=await page.locator('#kdw .kq25 details > div').first().evaluate(el=>{
      const r=[...el.querySelectorAll('input,select')].map(e=>e.getBoundingClientRect());
      return [new Set(r.map(x=>x.top)).size,Number(Math.max(...r.map(x=>x.width))-Math.min(...r.map(x=>x.width))<1),el.scrollWidth<=el.clientWidth];
    });
    expect(grid).toEqual([4/cols,1,true]);
    if(cols===4)expect((await page.locator('#kd_in').boundingBox()).y).toBe((await page.locator('#kd_out').boundingBox()).y);
  }
});
