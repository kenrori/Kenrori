// Chèn chữ vào ảnh: danh sách nhiều phông. Tìm, lọc nhóm, chỉ tải khi cuộn tới, xem trước theo chữ đang chọn; mọi phông đủ file, đủ dấu và không bị cắt nét.
const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const D=JSON.parse(fs.readFileSync('data.json','utf8')),PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
const open=async(page,{w=1280,ls={}}={})=>{const d=structuredClone(D),log=[],tai=new Set;d.site.sb=null;d.site.game=false;page.on('pageerror',e=>log.push('LỖI '+e.message));page.on('request',r=>{const m=r.url().match(/fonts\/chu\/(.+)-(?:latin|vi)\.woff2/);if(m)tai.add(m[1])});await page.addInitScript(o=>{localStorage.setItem('kk_hide','1');for(const k in o)if(!localStorage.getItem(k))localStorage.setItem(k,o[k])},ls);
 await page.route('**/*',async r=>{const u=new URL(r.request().url());if(u.pathname.endsWith('/data.json'))return r.fulfill({contentType:'application/json',body:JSON.stringify(d)});return ['127.0.0.1','localhost',''].includes(u.hostname)?r.continue():r.abort()});
 await page.setViewportSize({width:w,height:900});await page.goto('/#cong-cu/chen-chu');await expect(page.locator('.kc0')).toBeVisible();return{log,tai}};
const nap=async(page,t)=>{await page.locator('.kc0 input').setInputFiles({name:'a.png',mimeType:'image/png',buffer:PNG});await expect(page.locator('.kc-ks button').first()).toBeAttached();await page.locator('[data-a="add"]').click();await page.locator('#kc_t').fill(t)};

test('Mọi phông trong danh sách đều có đủ file, đúng định dạng và ghi rõ nguồn',()=>{
 const s=fs.readFileSync('js/chen-chu.js','utf8'),F=new Function(s.match(/const PHONG = \{[\s\S]*?\n  \};/)[0]+s.match(/const FONTS = .*\n/)[0]+'return FONTS')(),ng=fs.readFileSync('fonts/chu/NGUON.md','utf8'),dung=new Set;
 expect(F.length).toBeGreaterThan(90);expect(new Set(F.map(f=>f[0])).size).toBe(F.length);
 for(const [n,f,a,b,g] of F){expect(g,n).toBeTruthy();expect(ng,n).toContain('| `'+f+'` |');for(const w of [a,b].filter(Boolean))for(const k of ['latin','vi']){const p=`fonts/chu/${f}-${w}-${k}.woff2`;dung.add(p);expect(fs.readFileSync(p).subarray(0,4).toString(),p).toBe('wOF2')}}
 expect(fs.readdirSync('fonts/chu').filter(x=>x.endsWith('.woff2')&&!dung.has('fonts/chu/'+x))).toEqual([]);
});
for(const w of [320,390,1280])test(`Danh sách phông ${w}px: tìm, lọc nhóm, tải khi cuộn tới, vừa dùng, không tràn ngang`,async({page})=>{
 const {log,tai}=await open(page,{w});await nap(page,'Nữ Đế\nKiếm Quỷ');const ds=page.locator('.kc-fl'),R=ds.locator('[data-f]');await expect(ds.locator('[data-fg]')).toHaveCount(0);await page.locator('.kc-fb').click();const n=await R.count();expect(n).toBeGreaterThan(90);
 await expect(R.first().locator('span')).toHaveText('Nữ Đế');await expect(ds.locator('[data-fg="Vừa dùng"]')).toHaveCount(0);await page.waitForTimeout(400);expect(tai.size).toBeLessThan(50);expect([...tai].some(x=>x.startsWith('vt323'))).toBe(false);
 await page.locator('#kc_t').fill('Đại Đế');await expect(R.first().locator('span')).toHaveText('Đại Đế');
 expect(await page.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,document.querySelector('.kc-fl').scrollWidth-document.querySelector('.kc-fl').clientWidth])).toEqual([0,0]);
 await ds.locator('[data-fg="Công nghệ"]').click();await expect(ds.locator('[data-fg="Công nghệ"]')).toHaveAttribute('aria-pressed','true');await expect(ds.locator('[data-f="Tektur"]')).toBeVisible();await expect(ds.locator('[data-f="Lora"]')).toHaveCount(0);
 const q=ds.locator('input[type=search]');await q.fill('khong co');await expect(ds.locator('.kc-n')).toBeVisible();await q.fill('vt3');await expect(R).toHaveCount(1);await expect.poll(()=>[...tai].some(x=>x.startsWith('vt323'))).toBe(true);
 await q.press('Enter');await expect(page.locator('.kc-fb')).toHaveText('VT323');await expect(ds).toBeHidden();
 await page.locator('.kc-fb').click();await ds.locator('[data-fg="Vừa dùng"]').click();await ds.locator('input[type=search]').fill('');await expect(R.first()).toHaveAttribute('data-f','VT323');
 await ds.locator('[data-fg=""]').click();await ds.locator('input[type=search]').fill('co but');await expect(ds.locator('[data-f="Protest Revolution"]')).toBeVisible();await ds.locator('input[type=search]').press('Escape');await expect(ds).toBeHidden();await expect(page.locator('.kc-fb')).toBeFocused();expect(log).toEqual([]);
});
test('Bộ nhớ phông vừa dùng bị hỏng hoặc trỏ tới phông đã mất vẫn mở được',async({page})=>{
 const {log}=await open(page,{ls:{kc_fgan:'["Lora","Phông đã xóa",5]'}});await nap(page,'Thử');await page.locator('.kc-fb').click();await page.locator('[data-fg="Vừa dùng"]').click();await expect(page.locator('.kc-fl [data-f]')).toHaveCount(1);await page.evaluate(()=>localStorage.setItem('kc_fgan','{hỏng'));await page.locator('.kc-fb').click();await page.locator('.kc-fb').click();await expect(page.locator('.kc-fl [data-f]').nth(50)).toBeAttached();expect(log).toEqual([]);
});
test('Không phông nào thiếu dấu tiếng Việt hay bị cắt nét ở mép khung vẽ',async({page})=>{
 test.setTimeout(180000);const {log}=await open(page);const E=await page.evaluate(async()=>{const O=[],K=KCHU;for(const f of K.FONTS)for(const b of f[3]?[0,1]:[0])for(const [t,a] of [['Ễ Ẫ Ỷ Ắ\nfjgy Qự','c'],['ĐẠI Ộf','l'],['Tỷ Mẫu','r']]){await K.load(f[0],b);const {cv}=K.paint({t,f:f[0],b,s:60,w:0,a}),x=cv.getContext('2d'),W=cv.width,H=cv.height,co=(...r)=>{const d=x.getImageData(...r).data;for(let i=3;i<d.length;i+=4)if(d[i]>8)return 1;return 0};if(!co(0,0,W,H))O.push(f[0]+' trống');if(co(0,0,W,1)||co(0,H-1,W,1)||co(0,0,1,H)||co(W-1,0,1,H))O.push(f[0]+' '+b+' '+a)}return O});expect(E).toEqual([]);expect(log).toEqual([]);
});
