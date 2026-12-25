// Ctrl+S trong Sáng tác và Blog: mở bao nhiêu chương thì một lần bấm vẫn chỉ lưu một lần, và rời trang viết thì khung cũ được giải phóng
const {test,expect}=require('@playwright/test');const fs=require('node:fs');
const fake=eval(/const fake=(\(\)=>\{[\s\S]*?\n\});/.exec(fs.readFileSync('tests/sangtac-refresh.spec.cjs','utf8'))[1]);
const D=JSON.parse(fs.readFileSync('data.json','utf8'));
const open=async(page,hash)=>{const d=structuredClone(D);d.site.sb={url:'https://x.supabase.co',key:'k'};d.site.game=false;await page.addInitScript(()=>localStorage.setItem('kk_hide','1'));await page.addInitScript(fake);
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.pathname.endsWith('/data.json'))return r.fulfill({contentType:'application/json',body:JSON.stringify(d)});return u.hostname==='127.0.0.1'?r.continue():r.abort()});await page.setViewportSize({width:1280,height:800});await page.goto('/'+hash)};
const di=async(page,h,sel)=>{await page.evaluate(h=>{location.hash=h},h);await expect(page.locator(sel)).toBeVisible()};
test('Mở nhiều chương rồi bấm Ctrl+S: chỉ lưu một lần, đúng chương đang mở',async({page})=>{
 await open(page,'#viet/c/w1/w1c1');await expect(page.locator('#c_save')).toBeVisible();
 for(const i of [2,3,1]){await di(page,'#viet/w1','#app h1');await di(page,'#viet/c/w1/w1c'+i,'#c_save')}
 await page.evaluate(()=>{window.lan=0;document.addEventListener('click',e=>{if(e.target.closest('#c_save,#b_save')){lan++;e.preventDefault();e.stopImmediatePropagation()}},true)});
 await page.locator('.ked [contenteditable]').click();await page.keyboard.press('Control+s');expect(await page.evaluate(()=>lan)).toBe(1);await page.keyboard.press('Meta+s');expect(await page.evaluate(()=>lan)).toBe(2);
 await di(page,'#blog/viet','#b_save');await page.keyboard.press('Control+s');expect(await page.evaluate(()=>lan)).toBe(3);
 await page.evaluate(()=>{location.hash='#about'});await expect(page.locator('#b_save')).toHaveCount(0);await page.keyboard.press('Control+s');expect(await page.evaluate(()=>lan)).toBe(3);
});
test('Mở lại trang viết nhiều lần không để sót khung cũ trong bộ nhớ',async({page,browserName})=>{
 test.skip(browserName!=='chromium','đếm phần tử còn giữ chỉ có trên Chromium');
 await open(page,'#viet/c/w1/w1c1');await expect(page.locator('#c_save')).toBeVisible();const cd=await page.context().newCDPSession(page);await cd.send('Performance.enable');
 const dem=async()=>{await page.evaluate(()=>{location.hash='#about'});await expect(page.locator('#c_save')).toHaveCount(0);await page.waitForTimeout(1900);await cd.send('HeapProfiler.collectGarbage');return (await cd.send('Performance.getMetrics')).metrics.find(m=>m.name==='Nodes').value};
 const vong=async n=>{for(let i=0;i<n;i++){await di(page,'#viet/c/w1/w1c1','#c_save');await page.waitForTimeout(150);await page.evaluate(()=>{location.hash='#about'});await expect(page.locator('#c_save')).toHaveCount(0)}};
 await vong(2);const a=await dem();await vong(5);const b=await dem();expect(b-a,`trước ${a}, sau ${b}`).toBeLessThan(400); // một khung soạn thảo khoảng 420 phần tử
});
