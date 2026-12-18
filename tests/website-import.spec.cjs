const {test,expect}=require('@playwright/test');
const path=require('node:path');

test('Đọc HTML và favicon, kiểm tra CORS và URL Context trước khi đăng',async ({page})=>{
  const root=path.join(__dirname,'..');
  await page.route('https://site.org/**',route=>{
    if (route.request().url().includes('icon.png')) return route.fulfill({
      contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64')
    });
    return route.fulfill({contentType:'text/html',headers:{'access-control-allow-origin':'*'},
      body:'<title>Site A</title><link rel="icon" href="/icon.png"><main><p>Visible content</p><script>window.bad=true</script></main>'});
  });
  await page.route('https://denied.org/**',r=>r.abort());
  await page.setContent('<button id="j_bulk">Import</button>');
  await page.addScriptTag({content:`
    const $=s=>document.querySelector(s),esc=s=>String(s ?? ''),data={projects:[]},jIsSite=()=>true;
    const PROV=[{type:'gemini',model:'fixture',on:true}];
    async function callOne(p,input,o){
      const item=JSON.parse(input).items[0];
      if(item.host==='site.org' && item.content?.excerpt!=='Visible content')throw Error('Missing text');
      if(o.urlContext)o.onContext({urlMetadata:[{retrievedUrl:item.url,urlRetrievalStatus:'URL_RETRIEVAL_STATUS_SUCCESS'}]});
      return JSON.stringify([{id:0,title:'Fixture',cat:'Database',desc:'Test'}]);
    }`});
  await page.addScriptTag({path:path.join(root,'js/admin-bulk.js')});
  await page.click('#j_bulk');
  await page.fill('#kb-text','https://site.org/\nhttps://denied.org/');
  await page.click('#kb-load');
  await page.check('#kb-read');
  await page.click('#kb-ai');
  const rows=page.locator('#kb-rows');
  await expect(rows).toContainText('Đã đọc HTML');
  await expect(rows).toContainText('Gemini đã đọc trang');
  await expect(rows.locator('img')).toHaveAttribute('src','https://site.org/icon.png');
  await expect(rows.locator('[data-field=title]').first()).toHaveValue('Site A');
  await expect(page.locator('#kb-save')).toBeDisabled();
  expect(await page.evaluate(()=>!!window.bad)).toBe(false);
});
