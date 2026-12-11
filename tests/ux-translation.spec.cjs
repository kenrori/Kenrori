const { test, expect } = require('@playwright/test');
const fs = require('node:fs'), path = require('node:path');
const catalog = JSON.parse(fs.readFileSync(path.join(__dirname, '../data.json'), 'utf8'));
catalog.site = { ...catalog.site, sb: {}, gc: '', kiku: { on: false } };
for (const width of [320, 390]) {
  test('mobile translation tabs and advanced settings at '+width+'px', async ({browser}) => {
    const page = await browser.newPage({viewport:{width,height:740},isMobile:true,hasTouch:true});
    const errors = [], writes = [];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*', route => {
      const req = route.request(), u = new URL(req.url());
      if (!['GET','HEAD'].includes(req.method())) {writes.push(req.method());return route.abort();}
      if (u.origin !== 'http://127.0.0.1:8080') return route.abort();
      if (u.pathname === '/data.json') return route.fulfill({contentType:'application/json',body:JSON.stringify(catalog)});
      return route.continue();
    });
    await page.goto('http://127.0.0.1:8080/#dich',{waitUntil:'domcontentloaded'});
    const src = page.locator('#kd_in'), output = page.locator('#kd_out');
    await expect(src).toBeVisible({timeout:30000});
    await expect(output).toBeHidden();
    await page.locator('[data-kd-tab="result"]').click();
    await expect(output).toBeVisible();
    await expect(src).toBeHidden();
    await page.locator('[data-kd-tab="source"]').click();
    await expect(src).toBeVisible();
    const advanced=page.locator('.tdx-advanced');
    await expect(advanced).toBeVisible();
    await advanced.locator('summary').click();
    await expect(advanced.locator('#kd_genre')).toBeVisible();
    await expect(advanced.locator('#kd_dlg')).toBeVisible();
    expect(errors).toEqual([]); expect(writes).toEqual([]);
    await page.close();
  });
}
