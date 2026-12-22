const {test,expect}=require('@playwright/test');
const BASE='http://127.0.0.1:8080/admin.html';
test('PC Admin 2.0 navigation finder filters without changing account permissions',async({page})=>{
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',route=>{
   const req=route.request(),url=new URL(req.url());
   if(!['GET','HEAD'].includes(req.method())||url.origin!=='http://127.0.0.1:8080')return route.abort();
   return route.continue();
 });
 await page.setViewportSize({width:1440,height:900});
 await page.goto(BASE,{waitUntil:'domcontentloaded'});
 const finder=page.locator('#admin-menu-search');
 await expect(finder).toHaveCount(1);
 await page.evaluate(()=>{document.querySelector('#gate').hidden=true;document.querySelector('#app').hidden=false});
 await expect(finder).toBeVisible();
 await expect(page.locator('#tabs button[data-k="ws"]')).toBeVisible();
 await finder.fill('bo truyen');
 await expect(page.locator('#tabs button[data-k="ws"]')).toBeVisible();
 await expect(page.locator('#tabs button[data-k="site"]')).toBeHidden();
 await finder.fill('not-a-real-menu-item');
 await expect(page.locator('.admin-search-empty')).toBeVisible();
 await finder.press('Escape');
 await expect(page.locator('#tabs button[data-k="site"]')).toBeVisible();
 await page.evaluate(()=>document.querySelector('#tabs button[data-k="site"]').hidden=true);
 await finder.fill('cai dat');
 await expect(page.locator('#tabs button[data-k="site"]')).toBeHidden();
 await finder.press('Escape');
 await expect(page.locator('#tabs button[data-k="site"]')).toBeHidden();
 await page.keyboard.press('Control+k');
 await expect(finder).toBeFocused();
 expect(errors).toEqual([]);
});
test('Admin enhancements leave mobile layout unchanged',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto(BASE,{waitUntil:'domcontentloaded'});
 await expect(page.locator('#admin-menu-search')).toBeHidden();
 await expect(page.locator('.admin-dashboard-intro')).toBeHidden();
 await expect(page.locator('#l_pin')).toHaveCount(1);
});
test('Cài đặt trang web: mục nào cũng nằm đúng nhóm, không mục nào rơi xuống "Khác"',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto(BASE,{waitUntil:'domcontentloaded'});await expect(page.locator('.ssnav [data-ss]').first()).toBeAttached();
 expect(await page.locator('.ssnav .ssg').allTextContents()).toEqual(['Chung','Cộng đồng','Hệ thống']);
 await page.evaluate(()=>{document.querySelector('#gate').hidden=true;document.querySelector('#app').hidden=false;document.querySelectorAll('.panel').forEach(p=>p.classList.toggle('on',p.id==='p-site'))});
 await page.locator('.ssnav [data-ss]',{hasText:'Thông tin nhóm'}).evaluate(b=>b.click());expect(await page.locator('#w_url').evaluate(e=>e.closest('.sgrp').hidden)).toBe(false);
});
