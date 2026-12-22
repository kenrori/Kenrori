const {test,expect}=require('@playwright/test');
const D=JSON.parse(require('node:fs').readFileSync('data.json','utf8'));
const open=async(page,width,{key=true,big=false,book=false,mascot=false}={})=>{
  const d=structuredClone(D);d.site.sb=null;d.site.game=false;
  await page.addInitScript(([key,mascot])=>{localStorage.setItem(mascot?'kk_day':'kk_hide','1');if(key)localStorage.setItem('kd_prov',JSON.stringify({type:'gemini',key:'mock',model:'gemini-3.5-flash-lite'}))},[key,mascot]);
  await page.route('**/*',r=>{const u=new URL(r.request().url());
    if(u.pathname.endsWith('/data.json'))return r.fulfill({contentType:'application/json',body:JSON.stringify(d)});
    return ['127.0.0.1','localhost',''].includes(u.hostname)?r.continue():r.abort()});
  await page.setViewportSize({width,height:860});await page.goto('/#dich');
  await expect(page.locator('#kd_pj option').first()).toBeAttached();
  if(big)await page.addStyleTag({content:'html{font-size:22px!important}'});
  if(book){await page.setInputFiles('#kd_file',{name:'Tap.txt',mimeType:'text/plain',buffer:Buffer.from([1,2,3].map(i=>'Chapter '+i+'\n'+'Sample line. '.repeat(60)).join('\n'))});await expect(page.locator('#kd_bk [data-v]')).toHaveCount(3)}
};
// Phần tử làm khung bị rộng quá, tìm bằng cách ẩn thử từng nhánh. Safari tính cả chữ khuất trong ô chọn nên không dò bằng tọa độ được
const wide=(page,sel)=>page.locator(sel).first().evaluate(e=>{
  const more=()=>e.scrollWidth-e.clientWidth,n=more();if(n<=0)return '';
  let at=e,path='';for(;;){const c=[...at.children].find(x=>{const d=x.style.cssText;x.style.setProperty('display','none','important');const ok=more()<n;x.style.cssText=d;return ok});if(!c)return 'thừa '+n+'px'+path;at=c;path+=' > '+(c.id||c.className||c.tagName)}
});
for(const [width,big] of [[320,true],[390,false],[820,false],[1100,true],[1440,false]])test(`Dịch truyện ${width}px${big?' chữ lớn':''}: không tràn ngang ở mọi bước và mọi mục cài đặt`,async({page})=>{
  await page.addInitScript(()=>{localStorage.setItem('kd_pjs',JSON.stringify([{id:'a',name:'Một bộ truyện có cái tên rất dài để thử xem ô chọn có đẩy trang rộng ra không'}]));localStorage.setItem('kd_pj','a')});
  await open(page,width,{big,book:true});
  await page.locator('#kd_out').evaluate(e=>{e.value='Một câu.';e.dispatchEvent(new Event('input',{bubbles:true}))});
  for(const i of [1,2,0]){await page.locator('.ktr-nav button').nth(i).click();expect(await wide(page,'html')).toBe('')}
  await page.locator('.ktr-top [data-kd-open="style"]').click();
  for(const id of ['key','style','names','memory','log']){
    await page.locator('#ktr-t-'+id).click();await expect(page.locator('#ktr-p-'+id)).toBeVisible();
    for(const type of id==='key'?['gemini','openrouter']:['']){if(type)await page.locator('#kd_type').selectOption(type);expect(await wide(page,'.ktr-dr'),id+' '+type).toBe('')}
  }
  expect(await wide(page,'html')).toBe('');
});
test('Dịch truyện: hai ô chữ thẳng hàng và cao bằng nhau trên máy tính',async({page})=>{
  await open(page,1440);await page.fill('#kd_in','Hello.\n\nA sentence.');
  const box=id=>page.locator(id).evaluate(e=>{const r=e.getBoundingClientRect();return [Math.round(r.top),Math.round(r.height)]});
  await expect(page.locator('#kd_est')).toBeVisible();expect(await box('#kd_in')).toEqual(await box('#kd_out'));
});
test('Dịch truyện: chưa có khóa thì mời cài, bấm Dịch mở đúng mục Khóa AI, không gọi mạng',async({page})=>{
  await open(page,390,{key:false});const card=page.locator('.ktr-key'),set=page.locator('.ktr-dr');
  await expect(card).toBeVisible();await expect(set).toBeHidden();
  await page.fill('#kd_in','Hello.');await page.click('#kd_go');
  await expect(set).toBeVisible();await expect(page.locator('#kd_key')).toBeVisible();await expect(page.locator('#ktr-t-key')).toHaveAttribute('aria-selected','true');
  await expect(page.locator('#kd_go')).toBeEnabled();await expect(page.locator('#kd_failure')).toBeHidden();
  await page.route('https://generativelanguage.googleapis.com/**',r=>r.fulfill({json:{candidates:[{content:{parts:[{text:'Chào buổi sáng!'}]},finishReason:'STOP'}]}}));
  await page.fill('#kd_key','mock');await page.click('#kd_save');
  await expect(page.locator('#kd_kmsg')).toContainText('đã lưu');await expect(page.locator('.ktr-ai')).toContainText('Gemini');
  await page.keyboard.press('Escape');await expect(set).toBeHidden();await expect(card).toBeHidden();
  await page.locator('.ktr-top [data-kd-open="style"]').click();await page.click('#ktr-t-key');await page.click('#kd_del');await page.click('.ktr-x');await expect(card).toBeVisible();
});
test('Dịch truyện: máy tính mở cài đặt vẫn gõ được bản gốc, đóng thì trả con trỏ về nút',async({page})=>{
  await open(page,1360);const names=page.locator('.ktr-top [data-kd-open="names"]'),set=page.locator('.ktr-dr');
  await names.click();await page.fill('#kd_gl','Ai = Ái\nBob = Bốp');await expect(names).toContainText('2');
  await page.fill('#kd_in','Hello.');await expect(set).toBeVisible();
  await page.locator('#ktr-t-names').focus();await page.keyboard.press('ArrowRight');await expect(page.locator('#ktr-t-memory')).toBeFocused();
  await page.keyboard.press('Escape');await expect(set).toBeHidden();await expect(names).toBeFocused();
  await names.click();await expect(set).toBeVisible();
});
test('Dịch truyện: xóa nhầm lấy lại được, chuyển chương bằng nút, chọn chương trên điện thoại đưa tới ô chữ',async({page})=>{
  await open(page,390);await page.fill('#kd_in','Hello.');await page.locator('#kd_out').evaluate(e=>{e.value='Xin chào.';e.dispatchEvent(new Event('input',{bubbles:true}))});
  await page.click('#kd_clr');await expect(page.locator('#kd_in')).toHaveValue('');await page.click('#kd_clr');
  await expect(page.locator('#kd_in')).toHaveValue('Hello.');await expect(page.locator('#kd_out')).toHaveValue('Xin chào.');await expect(page.locator('#kd_clr')).toHaveText('Xóa');
  await page.click('#kd_clr');await page.fill('#kd_in','New.');await expect(page.locator('#kd_clr')).toHaveText('Xóa');
  await page.setInputFiles('#kd_file',{name:'Tap.txt',mimeType:'text/plain',buffer:Buffer.from([1,2,3].map(i=>'Chapter '+i+'\n'+'Sample line. '.repeat(60)).join('\n'))});
  await expect(page.locator('.ktr-title')).toHaveText('Chapter 1');await expect(page.getByLabel('Chương trước')).toBeDisabled();
  await page.getByLabel('Chương sau').click();await expect(page.locator('.ktr-title')).toHaveText('Chapter 2');
  await page.locator('#kd_bk [data-v="2"]').click();await expect(page.locator('.ktr-title')).toHaveText('Chapter 3');await expect(page.getByLabel('Chương sau')).toBeDisabled();
  await expect(page.locator('.ktr-title')).toBeInViewport();
  // Nhảy thẳng tới nơi: trang không còn trôi thì bấm tiếp mới trúng nút
  await page.locator('#kd_bk [data-v="0"]').click();const y=await page.evaluate(async()=>{const a=scrollY;await new Promise(r=>setTimeout(r,500));return [a,scrollY]});expect(Math.abs(y[0]-y[1])).toBeLessThanOrEqual(2); // trình duyệt làm tròn có thể lệch 1px, cuộn mượt thì lệch cả trăm
});
test('Dịch truyện: Seirin ở bảng điều khiển đổi dáng theo tình trạng, nút nào cũng có biểu tượng',async({page})=>{
  await open(page,390,{mascot:true});const face=page.locator('.ktr-face .kk'),say=page.locator('.ktr-say');let mode='ok';
  await page.route('https://generativelanguage.googleapis.com/**',async r=>{await new Promise(x=>setTimeout(x,500));return mode==='ok'?r.fulfill({contentType:'text/event-stream',body:'data: '+JSON.stringify({candidates:[{content:{parts:[{text:'Xin chào.'}]},finishReason:'STOP'}]})+'\n\n'}):r.fulfill({status:400,json:{error:{message:'hỏng',status:'INVALID_ARGUMENT'}}})});
  await expect(face).toHaveAttribute('data-s','idle');await expect(say).toHaveText('Gemini sẵn sàng');
  await page.fill('#kd_in','Hello.');await page.click('#kd_go');await expect(face).toHaveAttribute('data-s','typing');await expect(page.locator('[data-kd-tab="result"]')).toHaveAttribute('aria-selected','true');
  await expect(face).toHaveAttribute('data-s','happy',{timeout:15000});await expect(page.locator('#kd_go')).toHaveText('Dịch');
  await page.click('[data-kd-tab="source"]');await page.fill('#kd_in','Goodbye.');await expect(face).toHaveAttribute('data-s','idle');
  mode='hỏng';await page.click('#kd_go');await expect(face).toHaveAttribute('data-s','error',{timeout:15000});await expect(page.locator('#kd_failure')).toBeVisible();
  await expect.poll(()=>face.locator('img').evaluate(e=>e.complete&&e.naturalWidth>0)).toBe(true);
  const bare=await page.evaluate(()=>[...document.querySelectorAll('.ktr-top button,.ktr-nav button,.tdx-tabs button,.ktr-ft .btn,.tdxchr .btn,.ktr-drn button')].filter(b=>!b.querySelector('svg,img')).map(b=>b.id||b.textContent));
  expect(bare).toEqual([]);
});
