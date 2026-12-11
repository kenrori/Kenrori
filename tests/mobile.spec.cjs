const {test,expect}=require('@playwright/test');
for(const device of ['mobile','desktop']) test('catalog and navigation '+device,async({browser})=>{
 const page=await browser.newPage({viewport:device==='mobile'?{width:390,height:844}:{width:1280,height:800}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8080/',{waitUntil:'domcontentloaded'});
 await expect(page.locator('#app')).not.toBeEmpty({timeout:30000});
 await page.goto('http://127.0.0.1:8080/#tim-kiem');
 await expect(page.locator('#fq')).toBeVisible({timeout:30000});
 await page.locator('#fq').fill('test');
 expect(errors).toEqual([]);await page.close();
});
