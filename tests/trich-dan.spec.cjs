// Thẻ trích dẫn: lấy đúng câu đang chọn, vẽ thẻ trên máy người đọc, tải ảnh, không tràn ngang, không gửi gì lên mạng.
const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const D=JSON.parse(fs.readFileSync('data.json','utf8')),BIA=D.novels.find(n=>n.cover).cover;
const DOAN=['Trời vừa hửng sáng, con phố nhỏ vẫn còn ngái ngủ.','“Nếu cậu đi hết con đường này,” cô nói khẽ,[^a] “thì đừng ngoảnh lại nhé.”','Cậu gật đầu, siết chặt quai ba lô rồi bước tiếp về phía cánh rừng đang tan sương.','“Tớ hứa.”','Gió thổi qua, mang theo mùi cỏ ướt và tiếng chuông rất xa.','[^a]: Ghi chú thử.'];
const open=async(page,w=1280,o={})=>{const d=structuredClone(D),out=[];d.site.sb=null;d.site.game=false;d.novels=[{slug:'thu',title:o.title||'Con Đường Sương Mù',author:'Người Thử',cover:o.cover??BIA,genres:[],chapters:[{t:'Chương 1: Lên đường',vol:'Tập 1',date:'2026-12-01',text:(o.doan||DOAN).join('\n')},{t:'Minh họa',type:'img',date:'2026-12-01',pages:[BIA]}]}];
 page.on('pageerror',e=>out.push('LỖI '+e.message));await page.addInitScript(()=>localStorage.setItem('kk_hide','1'));
 await page.route('**/*',r=>{const q=r.request(),u=new URL(q.url());if(u.pathname.endsWith('/data.json'))return r.fulfill({contentType:'application/json',body:JSON.stringify(d)});if(q.method()!=='GET'&&q.method()!=='HEAD')out.push(q.method()+u.href);if(o.hong&&u.pathname.includes(o.hong))return r.abort();return ['127.0.0.1','localhost',''].includes(u.hostname)?r.continue():r.abort()});
 await page.setViewportSize({width:w,height:820});await page.goto('/#novel/thu/0');await expect(page.locator('#rd p')).toHaveCount((o.doan||DOAN).filter(x=>!x.startsWith('[^')).length);return out};
const chon=(page,a,i,b,j)=>page.evaluate(([a,i,b,j])=>{const P=document.querySelectorAll('#rd p'),at=(p,n)=>{const w=document.createTreeWalker(p,4);let t;while(t=w.nextNode()){if(t.parentElement.closest('.fn'))continue;if(n<=t.length)return [t,n];n-=t.length}throw 0},r=document.createRange();r.setStart(...at(P[a],i));r.setEnd(...at(P[b],j));const s=getSelection();s.removeAllRanges();s.addRange(r)},[a,i,b,j]);
const cv=page=>page.locator('.tdv canvas');
const xong=page=>expect(cv(page)).toHaveAttribute('aria-label',/^Xem trước: ./,{timeout:20000});
const over=p=>p.evaluate(()=>Math.max(document.documentElement.scrollWidth-document.documentElement.clientWidth,(e=>e?e.scrollWidth-e.clientWidth:0)(document.querySelector('.tds'))));
const mau=page=>cv(page).evaluate(c=>{const x=c.getContext('2d'),d=x.getImageData(0,0,c.width,c.height).data;let h=0;for(let i=0;i<d.length;i+=404)h=(h*31+d[i]+d[i+1]*3+d[i+2]*7)|0;return h});

for(const w of [320,390,768,1280])test(`Thẻ trích dẫn ${w}px: mở từ cuối chương, đổi mẫu và khổ, không tràn ngang`,async({page})=>{
 const out=await open(page,w);await page.getByRole('button',{name:'Tạo thẻ trích dẫn'}).click();await xong(page);expect(await page.locator('#td_q').inputValue()).toBeTruthy();expect(await over(page)).toBeLessThanOrEqual(0);
 const H=new Set();for(const k of ['sach','bia','phim','gothic','mau','seirin']){await page.locator(`[data-k="${k}"]`).click();await expect(page.locator(`[data-k="${k}"]`)).toHaveAttribute('aria-checked','true');H.add(await mau(page))}expect(H.size).toBe(6);
 for(const [r,W,h] of [['vuong',1080,1080],['ngang',1200,675],['story',1080,1920],['doc',1080,1350]]){await page.locator(`[data-r="${r}"]`).click();expect(await cv(page).evaluate(c=>[c.width,c.height])).toEqual([W,h])}
 expect(await over(page)).toBeLessThanOrEqual(0);const b=await cv(page).boundingBox(),v=await page.locator('.tdv').boundingBox();expect(b.width/b.height).toBeCloseTo(.8,1);expect(b.y).toBeGreaterThanOrEqual(v.y);expect(b.y+b.height).toBeLessThanOrEqual(v.y+v.height+1);
 const dl=await page.locator('[data-a="dl"]').boundingBox();expect(dl.y+dl.height).toBeLessThanOrEqual(820);expect(out).toEqual([]);
});

test('Bôi đen giữa hai đoạn: đúng câu đã chọn, bỏ số chú thích, giữ phần chữ dính liền',async({page})=>{
 const out=await open(page);await chon(page,1,1,2,11);await expect(page.locator('.qpop')).toBeVisible();await expect(page.locator('.qpop [data-q="cm"]')).toBeHidden(); // máy chủ tắt thì không có bình luận
 await page.evaluate(()=>loadJs('js/trich-dan.js'));const g=await page.evaluate(()=>KTRICH.grab(getSelection().getRangeAt(0)));
 expect(g.q).toEqual(['Nếu cậu đi hết con đường này,” cô nói khẽ, “thì đừng ngoảnh lại nhé.”','Cậu gật đầu']);expect(g.before).toEqual([DOAN[0],'“\u0001']);expect(g.after[0]).toBe('\u0001, siết chặt quai ba lô rồi bước tiếp về phía cánh rừng đang tan sương.');expect(g.after[1]).toBe('“Tớ hứa.”');
 await page.locator('.qpop [data-q="td"]').click();await xong(page);await expect(page.locator('#td_q')).toHaveValue(g.q.join('\n'));await expect(page.locator('.qpop')).toBeHidden();
 await page.keyboard.press('Escape');await expect(page.locator('#tdbx')).toHaveCount(0);expect(await page.evaluate(()=>document.documentElement.classList.contains('tdon'))).toBe(false);expect(out).toEqual([]);
});

test('Có bình luận: nút trích vào bình luận vẫn chạy',async({page})=>{
 await open(page);await page.evaluate(()=>{window.CMT={quote:t=>window.__q=t}});await chon(page,3,0,3,9);await page.locator('.qpop [data-q="cm"]').click();expect(await page.evaluate(()=>window.__q)).toBe('“Tớ hứa.”');await expect(page.locator('.qpop')).toBeHidden();
});

test('Tải ảnh PNG đúng cỡ, sửa câu thì thẻ đổi theo, để trống thì khóa nút',async({page})=>{
 const out=await open(page);await chon(page,3,0,3,9);await page.locator('.qpop [data-q="td"]').click();await xong(page);await page.locator('[data-r="vuong"]').click();const a=await mau(page);
 await page.locator('#td_q').fill('Một câu khác <b>đậm</b>');await expect(cv(page)).toHaveAttribute('aria-label','Xem trước: Một câu khác <b>đậm</b>');expect(await mau(page)).not.toBe(a);
 const [d]=await Promise.all([page.waitForEvent('download'),page.locator('[data-a="dl"]').click()]);expect(d.suggestedFilename()).toBe('thu-trich-dan.png');const f=fs.readFileSync(await d.path());expect(f.subarray(1,4).toString()).toBe('PNG');expect([f.readUInt32BE(16),f.readUInt32BE(20)]).toEqual([1080,1080]);
 await page.locator('#td_q').fill('  \n ');await expect(page.getByText('Hãy nhập một câu.')).toBeVisible();await expect(page.locator('[data-a="dl"]')).toBeDisabled();await expect(page.locator('[data-a="link"]')).toBeEnabled();expect(out).toEqual([]);
});

test('Không có bìa, tên truyện rất dài, chuỗi không dấu cách: mọi mẫu vẫn vẽ được',async({page})=>{
 const out=await open(page,1280,{hong:'/images/',title:'Tên truyện rất dài '.repeat(12).trim(),doan:['あ'.repeat(200),'https'+'x'.repeat(150)]});await page.evaluate(()=>theTrich({q:['あ'.repeat(200),'x'.repeat(150)],before:[],after:[]}));await xong(page);
 for(const k of ['sach','bia','phim','gothic','mau','seirin'])for(const r of ['doc','ngang']){await page.locator(`[data-r="${r}"]`).click();await page.locator(`[data-k="${k}"]`).click();expect(await cv(page).evaluate(c=>c.width)).toBeGreaterThan(1000)}
 expect(out).toEqual([]);
});

test('Nhớ mẫu và khổ đã chọn, phím mũi tên, Tab nằm trong hộp, chuyển chương thì đóng',async({page})=>{
 const out=await open(page);const mo=()=>page.getByRole('button',{name:'Tạo thẻ trích dẫn'}).click();await mo();await xong(page);await page.locator('[data-k="sach"]').focus();await page.keyboard.press('ArrowRight');await expect(page.locator('[data-k="bia"]')).toBeFocused();await page.locator('[data-r="ngang"]').click();
 for(let i=0;i<14;i++){await page.keyboard.press('Tab');expect(await page.evaluate(()=>!!document.activeElement.closest('#tdbx'))).toBe(true)}
 await page.evaluate(()=>document.activeElement.blur());await page.keyboard.press('ArrowRight');expect(await page.evaluate(()=>location.hash)).toBe('#novel/thu/0');
 await page.locator('.tdx').click();await expect(page.getByRole('button',{name:'Tạo thẻ trích dẫn'})).toBeFocused();await mo();await xong(page);await expect(page.locator('[data-k="bia"]')).toHaveAttribute('aria-checked','true');await expect(page.locator('[data-r="ngang"]')).toHaveAttribute('aria-checked','true');
 await page.evaluate(()=>{location.hash='#novel/thu/1'});await expect(page.locator('#tdbx')).toHaveCount(0);await expect(page.locator('#rd.gal')).toBeVisible();await expect(page.getByRole('button',{name:'Tạo thẻ trích dẫn'})).toHaveCount(0);expect(out).toEqual([]);
});

test('Mất mạng lúc tải phần làm thẻ: báo rõ, bấm lại thì mở được',async({page})=>{
 await open(page);await page.route('**/js/trich-dan.js*',r=>r.abort(),{times:1});const n=page.getByRole('button',{name:'Tạo thẻ trích dẫn'});await n.click();await expect(page.getByText('Chưa tải được phần làm thẻ')).toBeVisible();await n.click();await xong(page);
});
