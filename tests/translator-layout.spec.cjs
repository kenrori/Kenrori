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
  for(const [width,cols] of [[1440,4],[720,2],[390,1],[1440,4]]){
    await page.setViewportSize({width,height:900});
    await expect.poll(()=>page.locator('#kdw .kq25 details > div').first().evaluate(el=>{
      const r=[...el.querySelectorAll('input,select')].map(e=>e.getBoundingClientRect());
      const top=id=>document.getElementById(id).getBoundingClientRect().top;
      return [top("kd_in")===top("kd_out"),new Set(r.map(x=>x.top)).size,Number(Math.max(...r.map(x=>x.width))-Math.min(...r.map(x=>x.width))<1),el.scrollWidth<=el.clientWidth];
    })).toEqual([cols===4?true:expect.any(Boolean),4/cols,1,true]);
  }
});
