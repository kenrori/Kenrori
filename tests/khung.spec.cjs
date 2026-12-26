// Dùng đúng data.json thật: mọi lượt gọi tới Supabase phải do máy chủ giả của tests/khung.cjs trả lời
const {test,expect,MAY_CHU,dau}=require('./khung.cjs');
const nghe=p=>{const R=[];p.on('response',r=>{if(MAY_CHU.test(r.url()))R.push(r.headers()[dau]||'THAT '+r.url())});p.on('requestfailed',r=>{if(MAY_CHU.test(r.url())&&!/abort|cancel/i.test(r.failure()?.errorText||''))R.push('LOT '+r.url())});return R};
test('trang chủ và Blog với cấu hình thật: chỉ gặp máy chủ giả',async({page})=>{
 const R=nghe(page);await page.goto('/');await expect.poll(()=>R.length,{timeout:15000}).toBeGreaterThan(1);
 await page.goto('/#blog');await expect(page.locator('#bll .empty')).toContainText('Chưa có bài nào',{timeout:15000});
 expect(R.filter(x=>x!=='gia')).toEqual([]);
});
test('trang mở bằng newContext và newPage cũng bị chặn, chỗ ghi và kết nối trực tiếp không lọt ra ngoài',async({browser,baseURL})=>{
 for(const mo of [async()=>(await browser.newContext()).newPage(),()=>browser.newPage()]){
  const page=await mo(),R=nghe(page);await page.route('**/trang-trong',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:'<!doctype html><meta charset="utf-8"><title>Trống</title>'}));await page.goto(baseURL+'/trang-trong');
  const out=await page.evaluate(async()=>{const u='https://bat-ky.supabase.co/rest/v1/';const g=await fetch(u+'works?select=id',{headers:{apikey:'k',authorization:'Bearer k'}}),p=await fetch(u+'works',{method:'POST',headers:{apikey:'k','content-type':'application/json'},body:'{}'});
   const ws=await new Promise(ok=>{const s=new WebSocket('wss://bat-ky.supabase.co/realtime/v1/websocket');s.onopen=()=>ok('gia');s.onerror=()=>ok('loi');setTimeout(()=>ok('cho'),4000)});return [g.status,await g.json(),p.status,ws]});
  expect(out).toEqual([200,[],503,'gia']);expect(R.filter(x=>x!=='gia')).toEqual([]);await page.context().close();
 }
});
