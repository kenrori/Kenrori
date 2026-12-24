// Dịch EPUB giữ ảnh: đọc ảnh và vị trí, ghép lại khi tải về, sửa ảnh rồi đưa về sách. Sách giả, không gọi AI.
const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const {crc32,deflateSync,deflateRawSync}=require('node:zlib');
const D=JSON.parse(fs.readFileSync('data.json','utf8'));
function zip(files){const out=[],dir=[];let at=0;
 for(const [name,data,pack] of files){const n=Buffer.from(name),raw=Buffer.from(data),d=pack?deflateRawSync(raw):raw,h=Buffer.alloc(30),c=Buffer.alloc(46),crc=crc32(raw);
  h.writeUInt32LE(0x04034b50,0);h.writeUInt16LE(20,4);h.writeUInt16LE(0x800,6);h.writeUInt16LE(pack?8:0,8);h.writeUInt32LE(crc,14);h.writeUInt32LE(d.length,18);h.writeUInt32LE(raw.length,22);h.writeUInt16LE(n.length,26);
  c.writeUInt32LE(0x02014b50,0);c.writeUInt16LE(20,4);c.writeUInt16LE(20,6);c.writeUInt16LE(0x800,8);c.writeUInt16LE(pack?8:0,10);c.writeUInt32LE(crc,16);c.writeUInt32LE(d.length,20);c.writeUInt32LE(raw.length,24);c.writeUInt16LE(n.length,28);c.writeUInt32LE(at,42);
  out.push(h,n,d);dir.push(c,n);at+=30+n.length+d.length}
 const cd=Buffer.concat(dir),e=Buffer.alloc(22);e.writeUInt32LE(0x06054b50,0);e.writeUInt16LE(files.length,8);e.writeUInt16LE(files.length,10);e.writeUInt32LE(cd.length,12);e.writeUInt32LE(at,16);return Buffer.concat([...out,cd,e])}
function png(w,h,v){const chunk=(t,d)=>{const b=Buffer.concat([Buffer.from(t),d]),l=Buffer.alloc(4),c=Buffer.alloc(4);l.writeUInt32BE(d.length);c.writeUInt32BE(crc32(b));return Buffer.concat([l,b,c])},ih=Buffer.alloc(13);ih.writeUInt32BE(w,0);ih.writeUInt32BE(h,4);ih[8]=8;ih[9]=2;const R=Buffer.alloc((w*3+1)*h,v);for(let y=0;y<h;y++)R[y*(w*3+1)]=0;
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',ih),chunk('IDAT',deflateSync(R)),chunk('IEND',Buffer.alloc(0))])}
const IMG={'cover.png':png(70,100,40),'mau 1.png':png(120,80,90),'mau2.png':png(60,90,120),'giua.png':png(50,75,160),'cuoi.png':png(44,66,200),'gaiji-01.png':png(8,8,1),'thua.png':png(9,9,9)};
const page=b=>`<?xml version="1.0" encoding="UTF-8"?><html xmlns="http://www.w3.org/1999/xhtml" xmlns:xlink="http://www.w3.org/1999/xlink"><head><title>t</title></head><body>${b}</body></html>`;
function sach({cover=true,c2}={}){const P=[['bia','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 70 100"><image width="70" height="100" xlink:href="../img/cover.png"/></svg>'],['mau','<p><img src="../img/mau%201.png"/></p><p><img src="../img/mau2.png"/></p>'],
  ['c1','<h1>第一章</h1><p>いち<img class="gaiji" src="../img/gaiji-01.png"/>。</p><p>に。</p>'],['c1b','<div><img src="../img/giua.png" alt=""/></div>'],['c1c','<p>さん。</p><p>よん。</p>'],['c2','<h1>第二章</h1>'+(c2||'<p>ご。</p><p>ろく。</p>')],['sau','<p><img src="../img/cuoi.png"/></p>']];
 return zip([['mimetype','application/epub+zip'],['META-INF/container.xml','<?xml version="1.0"?><container xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="O/c.opf"/></rootfiles></container>'],
  ['O/c.opf',`<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>試験の本</dc:title><dc:creator>作者</dc:creator>${cover?'<meta name="cover" content="i0"/>':''}</metadata><manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>${Object.keys(IMG).map((n,i)=>`<item id="i${i}" href="img/${encodeURIComponent(n)}" media-type="image/png"/>`).join('')}${P.map(([f])=>`<item id="${f}" href="t/${f}.xhtml" media-type="application/xhtml+xml"/>`).join('')}</manifest><spine>${P.map(([f])=>`<itemref idref="${f}"/>`).join('')}</spine></package>`],
  ['O/nav.xhtml',`<?xml version="1.0"?><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><body><nav epub:type="toc"><ol><li><a href="t/mau.xhtml">口絵</a></li><li><a href="t/c1.xhtml">第一章</a></li><li><a href="t/c2.xhtml">第二章</a></li><li><a href="t/sau.xhtml">イラスト</a></li></ol></nav></body></html>`,true],
  ...P.map(([f,b])=>[`O/t/${f}.xhtml`,page(b),true]),...Object.entries(IMG).map(([n,d],i)=>['O/img/'+n,d,i%2===0])])}
const unzip=b=>{const o={};let e=b.length-22;while(b.readUInt32LE(e)!==0x06054b50)e--;let p=b.readUInt32LE(e+16);for(let i=b.readUInt16LE(e+10);i--;){const m=b.readUInt16LE(p+10),cs=b.readUInt32LE(p+20),nl=b.readUInt16LE(p+28),at=b.readUInt32LE(p+42),st=at+30+b.readUInt16LE(at+26)+b.readUInt16LE(at+28),raw=b.subarray(st,st+cs);o[b.toString('utf8',p+46,p+46+nl)]=m?require('node:zlib').inflateRawSync(raw):raw;p+=46+nl+b.readUInt16LE(p+30)+b.readUInt16LE(p+32)}return o};
const open=async(page,w=1280)=>{const d=structuredClone(D);d.site.sb=null;d.site.game=false;page.on('dialog',x=>x.accept());await page.addInitScript(()=>localStorage.setItem('kk_hide','1'));
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.pathname.endsWith('/data.json'))return r.fulfill({contentType:'application/json',body:JSON.stringify(d)});return ['127.0.0.1','localhost',''].includes(u.hostname)?r.continue():r.abort()});
 await page.setViewportSize({width:w,height:900});await page.goto('/#dich');await expect(page.locator('.ktr-top h1')).toBeVisible()};
const nap=(page,buf)=>page.setInputFiles('#kd_file',{name:'sach.epub',mimeType:'application/epub+zip',buffer:buf});
// Bộ dịch xếp danh sách chương vào mục gấp: bấm thẳng bằng DOM cho chắc trên mọi cỡ màn hình
const bam=(page,s)=>page.evaluate(s=>document.querySelector(s).click(),s);
const dich=async(page,i,t)=>{await bam(page,`#kd_bk [data-v="${i}"]`);await page.evaluate(t=>{const o=document.querySelector('#kd_out');o.value=t;o.dispatchEvent(new Event('input',{bubbles:true}))},t)};
const tai=async page=>{await page.evaluate(()=>{document.querySelector('#kd_bkf').value='epub'});const [d]=await Promise.all([page.waitForEvent('download'),bam(page,'#kd_bk [data-b="dl"]')]);return unzip(fs.readFileSync(await d.path()))};
const order=z=>{const opf=z['OEBPS/content.opf'].toString(),href=Object.fromEntries([...opf.matchAll(/<item id="([^"]+)" href="([^"]+)"/g)].map(m=>[m[1],m[2]]));return [...opf.matchAll(/<itemref idref="([^"]+)"/g)].map(m=>z['OEBPS/'+href[m[1]]].toString()).map(h=>[...h.matchAll(/<h1>([^<]*)<\/h1>|<p>([^<]*)<\/p>|<img src="\.\.\/([^"]+)"/g)].map(m=>m[3]?'#'+Object.keys(IMG).find(n=>IMG[n].equals(z['OEBPS/'+m[3]])):m[1]||m[2]))};

test('Dịch EPUB: bìa, trang màu, ảnh giữa chương và cuối sách về đúng chỗ, dữ liệu ảnh nguyên vẹn',async({page})=>{
 await open(page);await nap(page,sach());await expect(page.locator('#kd_fm')).toContainText('Đã chia 2 chương. Giữ 5 ảnh minh họa.');
 await expect(page.locator('#kd_bk')).toContainText('1 ảnh');await expect(page.locator('#kd_bkf')).toHaveValue('epub');
 await dich(page,0,'Một.\n\nHai.\n\nBa.\n\nBốn.');await dich(page,1,'Năm.\n\nSáu.');const z=await tai(page),o=order(z);
 expect(o[0]).toEqual(['#cover.png']);expect(o.slice(2)).toEqual([['#mau 1.png','#mau2.png'],['第一章','Một.','Hai.','#giua.png','Ba.','Bốn.'],['第二章','Năm.','Sáu.'],['#cuoi.png']]);
 const opf=z['OEBPS/content.opf'].toString();expect(opf).toContain('<dc:creator>作者</dc:creator>');expect(opf).toContain('properties="cover-image"');expect(Object.keys(z).filter(n=>/images\//.test(n))).toHaveLength(5);
 for(const n of Object.keys(z).filter(n=>/xhtml$|opf$|ncx$/.test(n)))expect(await page.evaluate(s=>!!new DOMParser().parseFromString(s,'application/xml').querySelector('parsererror'),z[n].toString()),n).toBe(false);
 expect(z['OEBPS/nav.xhtml'].toString()).toContain('>Minh họa</a>');
});
test('Dịch EPUB: số đoạn lệch vẫn đủ ảnh, chỉ dịch một chương thì lấy ảnh quanh chương đó, tải lại trang vẫn còn ảnh',async({page})=>{
 await open(page,390);await nap(page,sach({cover:false}));await expect(page.locator('#kd_fm')).toContainText('Giữ 5 ảnh');
 await dich(page,0,'Một hai.\n\nBa bốn.');await page.waitForTimeout(900);await page.reload();await expect(page.locator('#kd_fm')).toContainText('Đã mở lại');
 let o=order(await tai(page));expect(o[0]).toEqual(['#cover.png']);expect(o.slice(2)).toEqual([['#mau 1.png','#mau2.png'],['第一章','Một hai.','#giua.png','Ba bốn.']]);
 await page.evaluate(()=>{for(let e=document.querySelector('.tdxpic');e;e=e.parentElement)if(e.matches('details'))e.open=true});await expect(page.locator('.tdxpic li img')).toHaveCount(5);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0);
 // mất kho ảnh thì vẫn tải được chữ và nói rõ
 await page.evaluate(()=>new Promise(r=>{const q=indexedDB.open('kenrori-dich',1);q.onsuccess=()=>{const s=q.result.transaction('w','readwrite').objectStore('w'),k=s.getAllKeys();k.onsuccess=()=>{k.result.filter(x=>x.startsWith('img:')).forEach(x=>s.delete(x));s.transaction.oncomplete=r}}}));
 await page.reload();await expect(page.locator('#kd_fm')).toContainText('Đã mở lại');o=order(await tai(page));expect(o.at(-1)).toEqual(['第一章','Một hai.','Ba bốn.']);await expect(page.locator('body')).toContainText('không có ảnh, vì ảnh của bộ này không còn trên máy');
});
test('Dịch EPUB: đóng tệp thì xóa ảnh đã cất, EPUB không ảnh và file chữ vẫn như cũ',async({page})=>{
 await open(page);await nap(page,sach());await expect(page.locator('#kd_fm')).toContainText('Giữ 5 ảnh');const keys=()=>page.evaluate(()=>new Promise(r=>{const q=indexedDB.open('kenrori-dich',1);q.onsuccess=()=>{const k=q.result.transaction('w').objectStore('w').getAllKeys();k.onsuccess=()=>r(k.result.filter(x=>x.startsWith('img:')).length)}}));
 expect(await keys()).toBe(1);await bam(page,'#kd_bk [data-b="x"]');await expect.poll(keys).toBe(0);
 await page.setInputFiles('#kd_file',{name:'a.txt',mimeType:'text/plain',buffer:Buffer.from('Chapter 1\nHello\nChapter 2\nBye')});await expect(page.locator('#kd_fm')).toHaveText(/^Đã chia 2 chương\. Bấm/);await expect(page.locator('.tdxpic')).toHaveCount(0);await dich(page,0,'Chào');
 expect(order(await tai(page)).slice(1)).toEqual([['Chapter 1','Chào']]);
});
test('Sửa ảnh ngay trong bộ đang dịch: chèn chữ, thay vào sách, sửa tiếp, trả ảnh gốc',async({page})=>{
 await open(page);await nap(page,sach());await expect(page.locator('#kd_fm')).toContainText('Giữ 5 ảnh');await dich(page,0,'Một.\n\nHai.\n\nBa.\n\nBốn.');
 const vao=async()=>{await page.evaluate(()=>{for(let e=document.querySelector('.tdxpic');e;e=e.parentElement)if(e.matches('details'))e.open=true});await page.locator('.tdxpic [data-p="3"]').click();await expect(page.locator('.kc')).toBeVisible();await expect(page.locator('.bc-b')).toHaveText('Dịch truyện')};
 await vao();await page.locator('[data-a="add"]').click();await page.locator('#kc_t').fill('Chữ Việt');await page.locator('[data-a="book"]').click();await expect(page).toHaveURL(/#dich$/);await expect(page.locator('#kd_fm')).toContainText('Đã mở lại');await expect(page.locator('#kd_out')).toHaveValue('Một.\n\nHai.\n\nBa.\n\nBốn.');
 let z=await tai(page);const ten=n=>z['OEBPS/images/'+n];expect(ten('i3.png').equals(IMG['giua.png'])).toBe(false);expect(ten('i3.png').readUInt32BE(16)).toBe(50);expect(ten('i3.png').readUInt32BE(20)).toBe(75);expect(ten('i1.png').equals(IMG['mau 1.png'])).toBe(true);
 await vao();await expect(page.locator('[data-l="0"]')).toHaveText('Chữ Việt');await page.locator('[data-a="back"]').click();await expect(page).toHaveURL(/#dich$/);await expect(page.locator('#kd_fm')).toContainText('Đã mở lại');z=await tai(page);expect(ten('i3.png').equals(IMG['giua.png'])).toBe(true);
});
test('EPUB hỏng ngắt đoạn: dọn xong ảnh vẫn nằm đúng giữa hai câu',async({page})=>{
 const L=Array.from({length:14},(_,i)=>`<p>"Đi đâu ${i}?" "Về nhà." hắn đáp rồi</p><p>quay lưng bước đi.</p>`);L.splice(7,0,'<p><img src="../img/giua.png"/></p>');await open(page);await nap(page,sach({c2:L.join('')}));await expect(page.locator('.tdxtd')).toContainText('tách 14 lượt thoại dính nhau, nối 14 chỗ bị cắt giữa câu');
 const src=await page.evaluate(()=>{document.querySelector('#kd_bk [data-v="1"]').click();return document.querySelector('#kd_in').value});expect(src.split('\n\n')).toHaveLength(28);await dich(page,1,src);const o=order(await tai(page)).find(x=>x[0]==='第二章'),i=o.indexOf('#giua.png');expect(o[i-1]).toBe('"Về nhà." hắn đáp rồi quay lưng bước đi.'.replace(/"/g,'&quot;'));expect(o[i+1]).toBe('&quot;Đi đâu 7?&quot;');
});
