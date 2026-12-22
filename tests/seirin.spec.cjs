const {test,expect}=require('@playwright/test');
const fs=require('node:fs'),D=JSON.parse(fs.readFileSync('data.json','utf8'));
const NOVEL='novel/'+D.novels.find(s=>s.chapters.length>3&&!(s.genres||[]).some(g=>['Ecchi','Gore','Mature','Adult','Smut'].includes(g))).slug;
const open=async(page,hash,width,{height=820,seed={},on,fail=[],day=true}={})=>{
  const d=structuredClone(D);d.site.sb=null;d.site.game=false;d.site.announce=null;if(on!==undefined)d.site.seirin={on};
  const got=[],errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(([seed,day])=>{const t=new Date();if(day)localStorage.setItem('kk_day',t.getFullYear()+'-'+(t.getMonth()+1)+'-'+t.getDate());for(const k in seed)if(localStorage.getItem('_s_'+k)===null){localStorage.setItem(k,seed[k]);localStorage.setItem('_s_'+k,'1')}},[seed,day]);
  await page.route('**/*',r=>{const u=new URL(r.request().url());
    if(u.pathname.includes('/img/seirin/')){const n=u.pathname.split('/').pop();got.push(n);if(fail.some(f=>f.test(n)))return r.abort()}
    if(u.pathname.endsWith('/data.json'))return r.fulfill({contentType:'application/json',body:JSON.stringify(d)});
    return ['127.0.0.1','localhost',''].includes(u.hostname)?r.continue():r.abort()});
  await page.setViewportSize({width,height});await page.goto('/#'+hash);return {got,errors};
};
const over=p=>p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
const kk=p=>p.locator('.kk');
/* Nút, ô nhập, liên kết nhỏ bị phần nhìn thấy của Seirin che quá một phần ba */
const covers=p=>p.evaluate(()=>{const k=document.querySelector('.kk'),r=k.querySelector('.kk-fig').getBoundingClientRect(),sm=k.classList.contains('sm'),n=sm?0:r.width*.14,x0=r.left+n,x1=Math.min(innerWidth,r.right-n),y0=r.top+(sm?0:r.height*.05),y1=Math.min(innerHeight,r.bottom);
  return [...document.querySelectorAll('button,input,select,textarea,.btn,[role=button],#bnav a')].filter(b=>{if(k.contains(b)||!b.checkVisibility?.({visibilityProperty:true,opacityProperty:true}))return false;const q=b.getBoundingClientRect(),w=Math.min(q.right,x1)-Math.max(q.left,x0),h=Math.min(q.bottom,y1)-Math.max(q.top,y0);if(w<=0||h<=0||w*h<=q.width*q.height/3)return false;
    const top=document.elementsFromPoint(Math.max(q.left,x0)+w/2,Math.max(q.top,y0)+h/2).find(e=>!k.contains(e));return !!top&&(b.contains(top)||top.contains(b))}).map(b=>b.tagName+'.'+b.className+' '+(b.textContent||'').trim().slice(0,20))});
for(const [w,h,theme] of [[320,640,'dark'],[375,740,'light'],[768,1000,'dark'],[1440,900,'light']])test(`Seirin ${w}px ${theme}: một bản duy nhất, không tràn, không che nút khi đứng yên`,async({page})=>{
  test.setTimeout(90000);const {errors}=await open(page,'home',w,{height:h,seed:{theme}});await expect(kk(page)).toHaveCount(1);
  for(const hash of ['home','tim-kiem',NOVEL,NOVEL+'/1','dich','cong-cu/nen-anh','cai-dat']){
    await page.evaluate(h=>{location.hash=h},hash);await page.waitForTimeout(700);
    for(const at of [0,.4,1]){await page.evaluate(a=>scrollTo({top:a*(document.documentElement.scrollHeight-innerHeight),behavior:'instant'}),at);
      await expect(kk(page)).toHaveCount(1);expect(await over(page),hash).toBeLessThanOrEqual(0);
      if(await page.locator('.kk.dock').count()===0)await expect.poll(()=>covers(page),{message:hash+' '+at,timeout:4000,intervals:[1300,500]}).toEqual([])}
  }
  await expect(page.locator('.kk .kk-btn')).toHaveAttribute('aria-label',/Seirin/);await expect(page.locator('.kk-in img')).toHaveAttribute('alt','');expect(errors).toEqual([]);
});
test('Seirin: mở trang chào rồi về mặc định, chỉ tải ảnh khi cần, đọc truyện thì cầm sách',async({page})=>{
  const {got}=await open(page,'home',1440);await expect(kk(page)).toHaveAttribute('data-s','welcome');await expect(kk(page)).toHaveAttribute('data-s','idle',{timeout:9000});
  expect([...new Set(got)].sort()).toEqual(['seirin-idle.webp','seirin-welcome.webp']);
  await page.evaluate(h=>{location.hash=h},NOVEL+'/1');await expect(kk(page)).toHaveAttribute('data-s','reading');
  await page.evaluate(()=>SEI.task('nghe','listening'));await expect(kk(page)).toHaveAttribute('data-s','listening');await page.evaluate(()=>SEI.task('nghe'));await expect(kk(page)).toHaveAttribute('data-s','reading');
  await page.evaluate(()=>{location.hash='home'});await expect(kk(page)).toHaveAttribute('data-s','idle');
});
test('Seirin: nghe truyện thật thì đeo tai nghe, dừng thì thôi',async({page})=>{
  await page.addInitScript(()=>{const v=[{name:'Linh',lang:'vi-VN',localService:true,voiceURI:'Linh',default:true}];const s={speaking:false,paused:false,pending:false,getVoices:()=>v,speak(u){this.speaking=true;setTimeout(()=>u.onstart?.({}),20)},cancel(){this.speaking=false},pause(){},resume(){},addEventListener(){},removeEventListener(){}};Object.defineProperty(window,'speechSynthesis',{value:s,configurable:true});window.SpeechSynthesisUtterance=function(t){this.text=t}});
  await open(page,NOVEL+'/1',1440);await expect(kk(page)).toHaveAttribute('data-s','reading');await page.locator('.ttsgo').click();
  await expect(kk(page)).toHaveAttribute('data-s','listening');await page.locator('[data-t="x"]').click();await expect(kk(page)).toHaveAttribute('data-s','reading');
});
test('Seirin: tìm không ra thì bối rối, vẫn có chữ báo',async({page})=>{
  await open(page,'home',1440);await expect(kk(page)).toHaveAttribute('data-s','idle',{timeout:9000});await page.locator('#q').click();await page.locator('#q').pressSequentially('zzqqxxyy');
  await expect(kk(page)).toHaveAttribute('data-s','confused');await expect(page.locator('#app')).toContainText('Không tìm thấy kết quả');
});
test('Seirin: thiếu ảnh trạng thái thì dùng mặc định, thiếu cả mặc định thì còn nút trò chuyện',async({page,browser})=>{
  await open(page,NOVEL+'/1',1440,{fail:[/reading/]});await expect(kk(page)).toHaveAttribute('data-s','idle');await page.waitForTimeout(600);await expect(kk(page)).toHaveAttribute('data-s','idle');expect(await page.locator('.kk-in img').evaluate(e=>e.naturalWidth)).toBeGreaterThan(0);
  const p2=await browser.newPage();await open(p2,'home',1440,{fail:[/seirin-idle\.webp/]});await expect.poll(()=>p2.locator('.kk-in img').evaluate(e=>e.src.endsWith('idle.png')&&e.naturalWidth>0)).toBe(true);await p2.close();
  const p3=await browser.newPage();await open(p3,'home',1440,{fail:[/./]});await expect(kk(p3)).toHaveClass(/noimg/);await expect(p3.locator('.kk-fb')).toBeVisible();await p3.locator('.kk-btn').click();await expect(p3.locator('.kk-p')).toBeVisible();await p3.close();
});
test('Seirin: ẩn được, nhớ lựa chọn, đã ẩn thì không tải gì, bật lại trong Cài đặt',async({page})=>{
  const {got}=await open(page,'home',1440);await page.locator('.kk-btn').click();await expect(page.locator('.kk-p')).toBeVisible();await page.locator('[data-k="hide"]').click();await expect(kk(page)).toBeHidden();await expect(page.locator('#toast')).toContainText('Cài đặt');
  got.length=0;await page.reload();await page.waitForTimeout(1600);await expect(kk(page)).toHaveCount(0);expect(got).toEqual([]);
  await page.evaluate(()=>{location.hash='cai-dat/seirin'});await page.locator('#cd_kk').check({force:true});await expect(kk(page)).toBeVisible();await page.reload();await expect(kk(page)).toBeVisible();
});
test('Seirin: quản trị tắt thì không nạp, bảng Dịch truyện không chừa chỗ trống',async({page})=>{
  const {got}=await open(page,'dich',1440,{on:false});await expect(page.locator('.ktr-top')).toBeVisible();await page.waitForTimeout(1200);await expect(kk(page)).toHaveCount(0);await expect(page.locator('.ktr-face')).toHaveCount(0);expect(got).toEqual([]);
  await page.evaluate(()=>{location.hash='cai-dat'});await expect(page.locator('#cd-seirin')).toHaveCount(0);
});
test('Seirin: điện thoại thu gọn sẵn, phóng to thu nhỏ được, gõ chữ thì nhường chỗ',async({page})=>{
  await open(page,'home',375);await expect(kk(page)).toHaveClass(/\bsm\b/);const box=await kk(page).boundingBox(),nav=await page.locator('#bnav').boundingBox();expect(box.width).toBeLessThanOrEqual(56);expect(box.y+box.height).toBeLessThanOrEqual(nav.y);
  await page.locator('.kk-btn').click();await page.locator('[data-k="min"]').click();await expect(kk(page)).not.toHaveClass(/\bsm\b/);await page.reload();await expect(kk(page)).toBeVisible();await expect(kk(page)).not.toHaveClass(/\bsm\b/);
  await page.evaluate(()=>{location.hash='tim-kiem'});await page.locator('.ftim input').first().focus();await expect(kk(page)).toBeHidden();await page.evaluate(()=>document.activeElement.blur());await expect(kk(page)).toBeVisible();
});
test('Seirin: giảm chuyển động thì đứng yên, bàn phím mở và đóng được, không giả vờ đang nghĩ',async({browser})=>{
  const c=await browser.newContext({reducedMotion:'reduce'}),page=await c.newPage();await open(page,'home',1440);await expect(kk(page)).toBeVisible();
  expect(await page.locator('.kk-in').evaluate(e=>getComputedStyle(e).animationName)).toBe('none');
  await page.locator('.kk-btn').focus();await page.keyboard.press('Enter');await expect(page.locator('.kk-f input')).toBeFocused();
  await page.locator('.kk-f input').fill('hướng dẫn');await page.keyboard.press('Enter');await expect(page.locator('.kk-log')).toContainText('Mình làm được mấy việc này');await expect(page.locator('.kk-tyw')).toHaveCount(0);
  await expect(page.locator('.kk-p')).not.toContainText('Kiku');await page.keyboard.press('Escape');await expect(page.locator('.kk-p')).toBeHidden();await expect(page.locator('.kk-btn')).toBeFocused();await c.close();
});
test('Seirin: để yên lâu thì ngủ, động vào thì dậy',async({page})=>{
  await page.clock.install();await open(page,'home',1440);await page.clock.runFor(8000);await expect(kk(page)).toHaveAttribute('data-s','idle');await page.clock.runFor(200000);await expect(kk(page)).toHaveAttribute('data-s','sleeping');
  await page.mouse.move(300,300);await expect(kk(page)).toHaveAttribute('data-s','idle');
});
test('Seirin: nén ảnh xong thì vui, ảnh hỏng thì báo lỗi',async({page})=>{
  await open(page,'cong-cu/nen-anh',1440);await expect(kk(page)).toHaveAttribute('data-s','idle',{timeout:9000});
  await page.locator('.bc-d input').setInputFiles({name:'x.png',mimeType:'image/png',buffer:Buffer.from('hỏng')});await expect(kk(page)).toHaveAttribute('data-s','error');await expect(page.locator('.bc-r .bad')).toBeVisible();
  await page.locator('.bc-clr').click();await page.locator('.bc-d input').setInputFiles({name:'a.png',mimeType:'image/png',buffer:fs.readFileSync('img/seirin/seirin-idle.png')});await expect(kk(page)).toHaveAttribute('data-s','happy');
});
test('Seirin: phần trình bày bị gỡ thì tự gắn lại, ảnh không phình ra che nút',async({page})=>{
  await open(page,'dich',1360);await expect(page.locator('.ktr-face .kk')).toBeVisible();
  await page.evaluate(()=>{document.querySelector('#kk-css').remove();window.SEIRIN.place()});await expect(page.locator('#kk-css')).toHaveCount(1);
  expect((await page.locator('.ktr-face .kk-btn').boundingBox()).width).toBeLessThanOrEqual(110);
});
