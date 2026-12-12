const {test,expect}=require('@playwright/test');
const BASE='http://127.0.0.1:8080/admin.html';
for(const width of [320,390,768]){
 test('mobile admin menu and permissions '+width+'px',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width,height:760});
  await page.route('**/*',route=>{
   const req=route.request(),url=new URL(req.url());
   if(!['GET','HEAD'].includes(req.method())||url.origin!=='http://127.0.0.1:8080')return route.abort();
   return route.continue();
  });
  await page.goto(BASE,{waitUntil:'domcontentloaded'});
  const app=page.locator('#app'),trigger=page.locator('#admin-mobile-menu'),input=page.locator('#admin-mobile-filter');
  await expect(trigger).toHaveCount(1);
  await page.evaluate(()=>{document.querySelector('#gate').hidden=true;document.querySelector('#app').hidden=false});
  await expect(trigger).toBeVisible();
  await expect(trigger).toHaveAttribute('aria-expanded','false');
  await expect(page.locator('#tabs button[data-k="ws"]')).toBeHidden();
  await trigger.click();
  await expect(trigger).toHaveAttribute('aria-expanded','true');
  await expect(app).toHaveClass(/admin-mobile-open/);
  await expect(input).toBeVisible();
  await input.click();
  await expect(input).toBeFocused();
  await expect(page.locator('#tabs button[data-k="ws"]')).toBeVisible();
  await input.fill('bo truyen');
  await expect(page.locator('#tabs button[data-k="ws"]')).toBeVisible();
  await expect(page.locator('#tabs button[data-k="site"]')).toBeHidden();
  await input.fill('khong co muc nay');
  await expect(page.locator('.admin-mobile-empty')).toBeVisible();
  await input.fill('cai dat');
  await page.evaluate(()=>document.querySelector('#tabs button[data-k="site"]').hidden=true);
  await expect(page.locator('#tabs button[data-k="site"]')).toBeHidden();
  await input.fill('');
  await expect(page.locator('#tabs button[data-k="site"]')).toBeHidden();
  await page.locator('.admin-mobile-close').click();
  await expect(trigger).toHaveAttribute('aria-expanded','false');
  await expect(page.locator('#tabs button[data-k="ws"]')).toBeHidden();
  await trigger.click();
  await page.locator('.admin-mobile-backdrop').click({position:{x:Math.max(1,width-12),y:80}});
  await expect(trigger).toHaveAttribute('aria-expanded','false');
  await trigger.click();
  await page.keyboard.press('Escape');
  await expect(trigger).toHaveAttribute('aria-expanded','false');
  expect(errors).toEqual([]);
 });
}
test('mobile admin drawer does not affect desktop navigation',async({page})=>{
 await page.setViewportSize({width:1366,height:900});
 await page.goto(BASE,{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>{document.querySelector('#gate').hidden=true;document.querySelector('#app').hidden=false});
 await expect(page.locator('#admin-mobile-menu')).toBeHidden();
 await expect(page.locator('#admin-mobile-filter')).toBeHidden();
 await expect(page.locator('#admin-menu-search')).toBeVisible();
});
