const { test, expect } = require('./khung.cjs');
const fs = require('node:fs'), path = require('node:path');
const catalog = JSON.parse(fs.readFileSync(path.join(__dirname, '../data.json'), 'utf8'));
catalog.site = { ...catalog.site, sb: {}, gc: '', seirin: { on: false } };
for (const width of [320, 390]) {
  test('mobile translation tabs and advanced settings at '+width+'px', async ({browser}) => {
    const page = await browser.newPage({viewport:{width,height:740},hasTouch:true});
    const errors = [], writes = [];
    page.on('pageerror',e=>{ if (!/^ResizeObserver loop completed with undelivered notifications\.$/.test(e.message)) errors.push(e.message) });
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
    await page.locator('.ktr-top [data-kd-open="style"]').click();
    const settings=page.locator('.ktr-dr');
    await expect(settings.locator('#kd_genre')).toBeVisible();
    await expect(settings.locator('#kd_dlg')).toBeVisible();
    await settings.locator('.ktr-x').click();
    await expect(settings).toBeHidden();
    expect(errors).toEqual([]); expect(writes).toEqual([]);
    await page.close();
  });
}

test('AI streaming and chapter persistence', async ({browser}) => {
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block'});
 const errors=[];let calls=0;
 page.on('pageerror',e=>{ if (!/^ResizeObserver loop completed with undelivered notifications\.$/.test(e.message)) errors.push(e.message) });
 await page.addInitScript(()=>{localStorage.setItem('kd_set','{"rev":false}');localStorage.setItem('kd_prov', JSON.stringify({type:'gemini',model:'gemini-2.5-flash',key:'fixture-key'}))});
 await page.route('**/*',route=>{
  const req=route.request(), u=new URL(req.url());
  if(u.hostname==='generativelanguage.googleapis.com'&&req.method()==='POST'){
   calls++;
   const s=x=>'data: '+JSON.stringify({candidates:[{content:{parts:[{text:x}]}}]})+'\n\n';
   return route.fulfill({status:200,contentType:'text/event-stream',body:s('Xin chào')+s(' bạn')+'data: [DONE]\n\n'});
  }
  if(!['GET','HEAD'].includes(req.method()))return route.abort();
  if(u.origin!=='http://127.0.0.1:8080')return route.abort();
  if(u.pathname==='/data.json')return route.fulfill({contentType:'application/json',body:JSON.stringify(catalog)});
  return route.continue();
 });
 await page.goto('http://127.0.0.1:8080/#dich',{waitUntil:'domcontentloaded'});
 await expect(page.locator('#kd_in')).toBeVisible({timeout:30000});
 await page.locator('#kd_file').setInputFiles({name:'Hai-chuong.txt',mimeType:'text/plain',buffer:Buffer.from('Chapter 1\nHello world\nChapter 2\nGoodbye world')});
 await expect(page.locator('#kd_bk .tdxbl li')).toHaveCount(2);
 await page.locator('#kd_go').click();
 await expect(page.locator('#kd_out')).toHaveValue('Xin chào bạn',{timeout:30000});
 await expect(page.locator('#kd_bk .tdxbl li').first()).toContainText('Đã dịch');
 await page.locator('#kd_bk .tdxbl li').nth(1).locator('button').click();
 await page.locator('#kd_bk .tdxbl li').first().locator('button').click();
 await expect(page.locator('#kd_out')).toHaveValue('Xin chào bạn');
 expect(calls).toBe(1);expect(errors).toEqual([]);
 await page.close();
});
