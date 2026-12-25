// Chèn chữ vào ảnh: phông cọ bút, chữ kim loại, tia sáng, canh giữa theo nét chữ, xóa chữ mà giữ quầng và viền băng.
const {test,expect:E}=require('@playwright/test');
// Chrome chỉ nén ảnh (canvas.toBlob) khi rảnh, máy kiểm thử bận có lúc mất gần 7 giây mới gửi ảnh cho AI: chờ lâu hơn mức chung
const expect=E.configure({timeout:20000});test.describe.configure({timeout:90000});
const fs=require('node:fs');
const D=JSON.parse(fs.readFileSync('data.json','utf8'));
const open=async(page,{w=1280,tra,ls={}}={})=>{const d=structuredClone(D),log=[];d.site.sb=null;d.site.game=false;page.on('pageerror',e=>log.push('LỖI '+e.message));await page.addInitScript(o=>{localStorage.setItem('kk_hide','1');for(const k in o)localStorage.setItem(k,o[k])},{...(tra?{kd_prov:JSON.stringify({type:'gemini',key:'thu',model:'gemini-3.6-flash'})}:{}),...ls});
 await page.route('**/*',async r=>{const q=r.request(),u=new URL(q.url());if(u.pathname.endsWith('/data.json'))return r.fulfill({contentType:'application/json',body:JSON.stringify(d)});if(/googleapis\.com/.test(u.hostname)&&q.method()==='POST')return r.fulfill({contentType:'application/json',body:JSON.stringify({candidates:[{content:{parts:[{text:JSON.stringify(tra)}]},finishReason:'STOP'}]})});return ['127.0.0.1','localhost',''].includes(u.hostname)?r.continue():r.abort()});
 await page.setViewportSize({width:w,height:900});await page.goto('/#cong-cu/chen-chu');await expect(page.locator('.kc0')).toBeVisible();return log};
// Bìa giả 600 x 800: băng đen viền vàng (y 500 đến 560) có chữ sát viền, dưới là quầng đỏ (y 580 đến 760) có chữ bạc
const bia=page=>page.evaluate(async()=>{const c=document.createElement('canvas');c.width=600;c.height=800;const x=c.getContext('2d');x.fillStyle='#a8a29c';x.fillRect(0,0,600,800);x.fillStyle='#a81418';x.fillRect(0,570,600,230);x.fillStyle='#3c322c';x.fillRect(100,500,400,60);x.fillStyle='#fad682';x.fillRect(100,500,400,3);x.fillRect(100,557,400,3);x.fillStyle='#fffdf0';for(let k=0;k<5;k++){x.fillRect(172+k*54,508,10,46);x.fillRect(172+k*54,528,38,8)}
 for(let k=0;k<4;k++){const g=x.createLinearGradient(0,600,0,740);g.addColorStop(0,'#ffffff');g.addColorStop(1,'#a0a4ac');x.fillStyle=g;x.fillRect(80+k*115,600,26,140);x.fillRect(80+k*115,660,90,24)}
 const b=await new Promise(r=>c.toBlob(r)),u=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b)});return u.split(',')[1]}).then(a=>Buffer.from(a,'base64'));
const nap=async page=>{await page.locator('.kc0 input').setInputFiles({name:'bia.png',mimeType:'image/png',buffer:await bia(page)});await expect(page.locator('.kc-ks button').first()).toBeAttached()};
const keo=(page,id,v)=>page.evaluate(([id,v])=>{const s=document.querySelector('#kc_'+id);s.value=v;s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}))},[id,v]);
const tai=async page=>{await page.locator('#kc_fm').selectOption('png');const [d]=await Promise.all([page.waitForEvent('download'),page.locator('[data-a="dl"]').click()]);return fs.readFileSync(await d.path()).toString('base64')};
const diem=(page,b,P)=>page.evaluate(async([b,P])=>{const m=await createImageBitmap(await(await fetch('data:image/png;base64,'+b)).blob()),c=document.createElement('canvas');c.width=m.width;c.height=m.height;const x=c.getContext('2d');x.drawImage(m,0,0);return P.map(([a,b])=>[...x.getImageData(a,b,1,1).data].slice(0,3))},[b,P]);
const mo=async page=>{const L=page.locator('.kc details:not([open])>summary');while(await L.count())await L.first().click()};

for(const w of [320,390,1280])test(`Cọ bút ${w}px: bạc, vàng kim, tia sáng, kéo ngang, hoàn tác, không tràn ngang`,async({page})=>{
 const log=await open(page,{w});await nap(page);await page.locator('[data-a="add"]').click();await page.locator('#kc_t').fill('Đại Đế');await page.locator('.kc-fb').click();await page.locator('[data-f="Protest Revolution"]').click();await expect(page.locator('.kc-fb')).toHaveText('Protest Revolution');await expect(page.locator('[data-k="b"]')).toBeEnabled();await mo(page);
 expect(await page.evaluate(()=>{const L=[...document.querySelectorAll('.kc [id]')].map(e=>e.id);return L.filter((x,i)=>L.indexOf(x)!==i)})).toEqual([]);const thuong=await tai(page);await page.locator('[data-g="mt"] button',{hasText:'Bạc'}).click();await expect(page.locator('.kc-cs')).toBeHidden();const bac=await tai(page);await page.locator('[data-g="mt"] button',{hasText:'Vàng kim'}).click();const vang=await tai(page);await keo(page,'tia',90);const tia=await tai(page);await keo(page,'sx',140);const rong=await tai(page);expect(new Set([thuong,bac,vang,tia,rong]).size).toBe(5);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
 for(let i=0;i<4;i++)await page.locator('[data-a="undo"]').click();await expect(page.locator('.kc-cs')).toBeVisible();expect(await tai(page)).toBe(thuong);expect(log).toEqual([]);
});

test('Canh giữa: giữa của nét chữ trùng giữa ảnh, từng dòng cân nhau',async({page})=>{
 const log=await open(page);await nap(page);await page.locator('[data-a="add"]').click();await page.locator('#kc_t').fill('Mẫu Thân Ta\nLà Đại Đế');await page.locator('.kc-fb').click();await page.locator('[data-f="Protest Revolution"]').click();await expect(page.locator('.kc-fb')).toHaveText('Protest Revolution');await page.locator('[data-m]',{hasText:'Trắng trơn'}).click();await keo(page,'s',80);await page.locator('.kc-cv canvas').focus();for(let i=0;i<4;i++)await page.keyboard.press('Shift+ArrowRight');await page.locator('[data-a="giua"]').click();
 const m=await page.evaluate(async b=>{const m=await createImageBitmap(await(await fetch('data:image/png;base64,'+b)).blob()),c=document.createElement('canvas');c.width=600;c.height=800;const x=c.getContext('2d');x.drawImage(m,0,0);const d=x.getImageData(0,150,600,330).data,R=[];let cur=null;for(let y=0;y<330;y++){let a=600,z=-1;for(let X=0;X<600;X++)if(d[(y*600+X)*4]>240&&d[(y*600+X)*4+2]>240){a=Math.min(a,X);z=Math.max(z,X)}if(z>=0)R.push([y,a,z])}const h=(R[0][0]+R[R.length-1][0])/2;return [R.filter(r=>r[0]<h-12),R.filter(r=>r[0]>h+12)].map(L=>(Math.min(...L.map(r=>r[1]))+Math.max(...L.map(r=>r[2])))/2)},await tai(page));
 for(const v of m)expect(Math.abs(v-299.5)).toBeLessThan(4);expect(log).toEqual([]);
});

test('AI: giữ viền vàng và quầng đỏ, xóa sạch chữ bạc, chọn phông theo dáng chữ gốc',async({page})=>{
 const log=await open(page,{tra:[{box_2d:[633,280,695,720],text:'反派女帝是',vi:'Phản Diện',color:'#fffdf0',font:'serif'},{box_2d:[748,130,927,860],text:'我的剑鞘',vi:'Mẫu Thân Ta',color:'#ffffff',font:'brush'}]});await nap(page);await page.locator('[data-a="ai"]').click();await page.locator('[data-a="aigo"]').click();await expect(page.locator('[data-ai="fit"]')).toBeChecked();await page.locator('[data-a="aiput"]').click();await expect(page.locator('[data-l="1"]')).toBeVisible({timeout:40000});await expect(page.locator('.kc.busy')).toHaveCount(0);
 await page.locator('[data-l="1"]').click();await expect(page.locator('.kc-fb')).toHaveText('Protest Revolution');await page.locator('[data-a="del"]').click();await page.locator('[data-l="0"]').click();await expect(page.locator('.kc-fb')).toHaveText('EB Garamond');await page.locator('[data-a="del"]').click();
 const p=await diem(page,await tai(page),[[177,501],[300,558],[430,501],[177,530],[300,532],[92,610],[92,730],[210,672],[440,725],[80,640],[81,700],[105,640],[451,650]]);for(const v of p.slice(0,3))expect(Math.abs(v[0]-250)+Math.abs(v[1]-214)+Math.abs(v[2]-130),JSON.stringify(v)).toBeLessThan(40);for(const v of p.slice(3,5))expect(Math.max(...v),JSON.stringify(v)).toBeLessThan(120);for(const v of p.slice(5)){expect(v[0],JSON.stringify(v)).toBeGreaterThan(130);expect(v[1],JSON.stringify(v)).toBeLessThan(70)}expect(log).toEqual([]);
});

test('Xóa tay với cài đặt có sẵn: chữ đổi từ trắng sang xám trên quầng đỏ mất hết, nền vẫn đỏ',async({page})=>{
 const log=await open(page);await nap(page);await page.locator('#kct_xoa').click();await page.locator('[data-g="tool"] button',{hasText:'Khoanh ô'}).click();
 const at=(x,y)=>page.evaluate(([x,y])=>{const r=document.querySelector('.kc-cv canvas').getBoundingClientRect(),z=Math.min((r.width-28)/600,(r.height-28)/800,4);return [r.left+(r.width-600*z)/2+x*z,r.top+(r.height-800*z)/2+y*z]},[x,y]);
 await page.mouse.move(...await at(60,585));await page.mouse.down();await page.mouse.move(...await at(545,755),{steps:5});await page.mouse.up();await page.locator('[data-a="va"]').click();await expect(page.getByText('Đã xóa.')).toBeVisible({timeout:30000});
 for(const v of await diem(page,await tai(page),[[92,610],[92,735],[150,672],[322,735],[440,700]])){expect(v[0],JSON.stringify(v)).toBeGreaterThan(140);expect(v[1],JSON.stringify(v)).toBeLessThan(60)}expect(log).toEqual([]);
});

test('Kéo ngang khối AI vừa chèn: chữ rộng ra nhưng không bị ngắt thêm dòng',async({page})=>{
 const log=await open(page,{tra:[{box_2d:[748,130,927,860],text:'我的剑鞘',vi:'Mẫu Thân Ta',color:'#ffffff',font:'brush'}]});await nap(page);await page.locator('[data-a="ai"]').click();await page.locator('[data-a="aigo"]').click();await page.locator('[data-a="aiput"]').click();await expect(page.locator('[data-l="0"]')).toBeVisible({timeout:40000});await expect(page.locator('.kc.busy')).toHaveCount(0);await page.locator('[data-l="0"]').click();await mo(page);
 const khung=async()=>page.evaluate(async b=>{const m=await createImageBitmap(await(await fetch('data:image/png;base64,'+b)).blob()),c=document.createElement('canvas');c.width=600;c.height=800;const x=c.getContext('2d');x.drawImage(m,0,0);const d=x.getImageData(0,575,600,225).data;let a=600,z=0,t=225,y1=0;for(let y=0;y<225;y++)for(let X=0;X<600;X++)if(d[(y*600+X)*4+1]>200){a=Math.min(a,X);z=Math.max(z,X);t=Math.min(t,y);y1=Math.max(y1,y)}return [z-a,y1-t]},await tai(page));
 await keo(page,'s',36);const a=await khung();await keo(page,'sx',80);const b=await khung();await keo(page,'sx',125);const c=await khung();expect(b[0]).toBeLessThan(a[0]*.86);expect(c[0]).toBeGreaterThan(a[0]*1.1);expect(Math.abs(c[1]-a[1])).toBeLessThan(12);expect(log).toEqual([]);
});

test('AI: tên truyện sát băng thì dấu tiếng Việt không đè lên viền băng',async({page})=>{
 const log=await open(page,{tra:[{box_2d:[633,280,695,720],text:'反派女帝是',vi:'Phản Diện',color:'#fffdf0',font:'serif'},{box_2d:[703,130,927,860],text:'我的剑鞘',vi:'Mẫu Thân Ta\nLà Đại Đế',color:'#ffffff',font:'brush'}]});await nap(page);await page.locator('[data-a="ai"]').click();await page.locator('[data-a="aigo"]').click();await page.locator('[data-a="aiput"]').click();await expect(page.locator('[data-l="1"]')).toBeVisible({timeout:40000});await expect(page.locator('.kc.busy')).toHaveCount(0);
 const X=Array.from({length:37},(_,i)=>120+i*10),p=await diem(page,await tai(page),X.map(x=>[x,558]));expect(p.filter(v=>v[2]>200).length,JSON.stringify(p)).toBe(0);expect(p.filter(v=>Math.abs(v[0]-250)+Math.abs(v[1]-214)+Math.abs(v[2]-130)<90).length).toBeGreaterThan(30);expect(log).toEqual([]);
});

test('Kiểu đã lưu từ bản cũ không có chất kim loại: áp lên chữ bạc thì trở về màu thường',async({page})=>{
 const log=await open(page,{ls:{kc_mau:JSON.stringify([{n:'Kiểu cũ',k:{c:'#ff0000',c2:'',sw:0,sc:'#000000',gr:0,gs:2,gc:'#000000',dx:0,dy:0,db:0,dc:''}}])}});await nap(page);await page.locator('[data-a="add"]').click();await page.locator('[data-m]',{hasText:'Bạc kim loại'}).click();await mo(page);await expect(page.locator('[data-g="mt"] [aria-checked="true"]')).toHaveText('Bạc');
 await page.locator('[data-m="m0"]').click();await expect(page.locator('[data-m="m0"]')).toHaveAttribute('aria-pressed','true');await expect(page.locator('[data-g="mt"] [aria-checked="true"]')).toHaveText('Màu thường');expect(log).toEqual([]);
});
