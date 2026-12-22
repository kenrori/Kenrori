const {test,expect}=require('@playwright/test');
const fs=require('node:fs'),path=require('node:path');
const catalog=JSON.parse(fs.readFileSync(path.join(__dirname,'../data.json'),'utf8'));
catalog.site={...catalog.site,sb:{},gc:'',seirin:{on:false}};
for(const device of ['mobile','desktop']) test('catalog and navigation '+device,async({browser})=>{
 const page=await browser.newPage({viewport:device==='mobile'?{width:390,height:844}:{width:1280,height:800}});
 const errors=[],mutations=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',route=>{
  const request=route.request(),url=new URL(request.url());
  if(!['GET','HEAD'].includes(request.method())){mutations.push(request.method()+' '+url.pathname);return route.abort();}
  if(url.origin!=='http://127.0.0.1:8080')return route.abort();
  if(url.pathname==='/data.json')return route.fulfill({contentType:'application/json',body:JSON.stringify(catalog)});
  return route.continue();
 });
 await page.goto('http://127.0.0.1:8080/',{waitUntil:'domcontentloaded'});
 await expect(page.locator('#app')).not.toBeEmpty({timeout:30000});
 await page.goto('http://127.0.0.1:8080/#tim-kiem');
 await expect(page.locator('#fq')).toBeVisible({timeout:30000});
 await page.locator('#fq').fill('test');
 expect(errors).toEqual([]);expect(mutations).toEqual([]);await page.close();
});
