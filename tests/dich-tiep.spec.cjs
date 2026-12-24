// Công cụ dịch: dọn ngắt đoạn khi nhập, dịch đủ tên chương, sửa tên. AI giả lập, truyện giả.
const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const D=JSON.parse(fs.readFileSync('data.json','utf8'));
// tra(danh sách tên, lần gọi) trả về các dòng tên. Nội dung truyện được "dịch" bằng cách thêm chữ Dịch vào mỗi đoạn
const open=async(page,tra,w=1280)=>{const d=structuredClone(D),log=[];d.site.sb=null;d.site.game=false;page.on('dialog',x=>x.accept());page.on('pageerror',e=>log.push('LỖI '+e.message));await page.addInitScript(()=>{localStorage.setItem('kk_hide','1');localStorage.setItem('kd_prov',JSON.stringify({type:'gemini',key:'thu',model:'gemini-3.6-flash'}))});
 await page.route('**/*',async r=>{const q=r.request(),u=new URL(q.url());if(u.pathname.endsWith('/data.json'))return r.fulfill({contentType:'application/json',body:JSON.stringify(d)});
  if(u.hostname==='generativelanguage.googleapis.com'){const b=JSON.parse(q.postData()),p=b.contents[0].parts.map(x=>x.text||'').join(''),s=b.systemInstruction?.parts[0].text||'';let t;if(/DANH SÁCH TÊN CHƯƠNG/.test(s)){const L=p.split('\n').map(x=>x.replace(/^\d+\. /,''));log.push(L);t=tra(L,log.length);if(t===null)return r.fulfill({status:400,contentType:'application/json',body:'{}'})}else t=p.split('=== PHẦN CẦN DỊCH ===\n').pop().split(/\n+/).filter(Boolean).map(x=>'Dịch '+x).join('\n\n');
   const j=JSON.stringify({candidates:[{content:{parts:[{text:t}]},finishReason:'STOP'}]});return r.fulfill(u.search.includes('sse')?{contentType:'text/event-stream',body:'data: '+j+'\n\n'}:{contentType:'application/json',body:j})}
  return ['127.0.0.1','localhost',''].includes(u.hostname)?r.continue():r.abort()});
 await page.setViewportSize({width:w,height:900});await page.goto('/#dich');await expect(page.locator('.ktr-top h1')).toBeVisible();return log};
const nap=async(page,t)=>{await page.setInputFiles('#kd_file',{name:'bo.txt',mimeType:'text/plain',buffer:Buffer.from(t)});await expect(page.locator('#kd_fm')).toContainText('Đã chia')};
const bam=(page,s)=>page.evaluate(s=>document.querySelector(s).click(),s);
const ten=page=>page.locator('.tdxbt').evaluateAll(L=>L.map(b=>b.firstChild.textContent.trim()));
const hong=Array.from({length:14},(_,i)=>`"Where are you going ${i}?" "Home." said Jorge as he`+`\nwalked away slowly.`).join('\n');

test('Nhập file hỏng ngắt đoạn: tự dọn, trả lại được, đã dịch thì không cho đổi',async({page})=>{
 const log=await open(page,L=>L.map((x,i)=>`${i+1}. ${x.replace('Chapter','Chương')}`).join('\n'));await nap(page,'Chapter 1\n'+hong+'\nChapter 2\n'+hong);
 await expect(page.locator('.tdxtd')).toContainText('Đã dọn ngắt đoạn: tách 28 lượt thoại dính nhau');const v=()=>page.locator('#kd_in').inputValue();expect(await v()).toContain('"Where are you going 0?"\n\n"Home." said Jorge as he walked away slowly.');
 await page.locator('.tdxtd button').click();expect(await v()).toContain('"Where are you going 0?" "Home." said Jorge as he\n\nwalked away');await expect(page.locator('.tdxtd')).toHaveText('Đã trả lại cách ngắt đoạn gốc.');
 await nap(page,'Chapter 1\n'+hong);await expect(page.locator('.tdxtd button')).toBeVisible();await bam(page,'#kd_bk [data-b="go"]');await expect(page.locator('body')).toContainText('Xong 1 chương');await page.locator('.tdxtd button').click();await expect(page.locator('body')).toContainText('Đã dịch rồi thì không đổi cách ngắt đoạn');expect(await v()).toContain('?"\n\n"Home."');expect(log.filter(x=>typeof x==='string')).toEqual([]);
});
test('File ngắt đoạn lành thì không đụng vào',async({page})=>{
 await open(page,()=>'');await nap(page,'Chapter 1\n"Đi đâu?"\nTôi hỏi.\nHắn im lặng.\nChapter 2\nXong.');await expect(page.locator('#kd_fm')).toContainText('Đã chia 2 chương');await expect(page.locator('.tdxtd')).toHaveCount(0);expect(await page.locator('#kd_in').inputValue()).toBe('"Đi đâu?"\n\nTôi hỏi.\n\nHắn im lặng.');
});
const bo='Chapter 1: The Beginning\nOne.\nChapter 2: Morioh\nTwo.\nChapter 3: The Locked Room\nThree.\nChapter 4: Farewell\nFour.';
test('Tên chương: thiếu, còn nguyên văn hoặc sai số thì hỏi lại, tên riêng được giữ, còn sót thì báo và sửa tay được',async({page})=>{
 const T={'Chapter 1: The Beginning':'Chương 1: Khởi đầu','Chapter 2: Morioh':'Chapter 2: Morioh','Chapter 3: The Locked Room':'Chương 5: Căn phòng khóa kín'};
 const log=await open(page,(L,n)=>L.map((x,i)=>x.includes('Farewell')?'':`${i+1}. ${n>1&&x.includes('Locked')?'**Chương 3: Căn phòng khóa kín**':n>1&&x.includes('Morioh')?'Chương 2: Morioh':T[x]}`).join('\n'));await nap(page,bo);
 await bam(page,'#kd_bk [data-b="go"]');await expect(page.locator('body')).toContainText('Còn 1 tên chương chưa dịch, bấm vào chương rồi sửa ở ô Tên chương');expect(log[0]).toHaveLength(4);expect(log[1]).toEqual(['Chapter 2: Morioh','Chapter 3: The Locked Room','Chapter 4: Farewell']);expect(await ten(page)).toEqual(['Chương 1: Khởi đầu','Chương 2: Morioh','Chương 3: Căn phòng khóa kín','Chapter 4: Farewell']);
 await bam(page,'#kd_bk [data-v="3"]');await expect(page.locator('#kd_tn')).toHaveValue('');await expect(page.locator('#kd_tn')).toHaveAttribute('placeholder','Chapter 4: Farewell');await page.locator('#kd_tn').evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))},'  Chương 4:  <b>Từ biệt</b> ');expect((await ten(page))[3]).toBe('Chương 4: <b>Từ biệt</b>');await expect(page.locator('.tdxbt b')).toHaveCount(0);
 await page.waitForTimeout(900);await page.reload();await expect(page.locator('#kd_fm')).toContainText('Đã mở lại');expect((await ten(page))[3]).toBe('Chương 4: <b>Từ biệt</b>');await expect(page.locator('#kd_bk [data-b="tt"]')).toHaveCount(0);
});
test('Nút Dịch tên chương: AI lỗi lúc đầu thì bù sau, nhiều chương thì chia nhóm 40, không gửi lại tên đã có',async({page})=>{
 const log=await open(page,(L,n)=>n<3?null:L.map((x,i)=>`${i+1}. Chương ${/\d+/.exec(x)[0]}: Tên`).join('\n'),390);await nap(page,Array.from({length:55},(_,i)=>`Chapter ${i+1}: Name ${i+1}\nText.`).join('\n'));
 await bam(page,'#kd_bk [data-b="tt"]');await expect(page.locator('body')).toContainText('Chưa dịch được tên chương');await bam(page,'#kd_bk [data-b="tt"]');await expect(page.locator('body')).toContainText('Đã dịch xong tên các chương');expect(log.filter(Array.isArray).map(x=>x.length)).toEqual([40,40,40,15]);expect((await ten(page))[54]).toBe('Chương 55: Tên');expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0);
});
