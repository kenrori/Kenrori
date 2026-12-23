// Nhập EPUB: chia tập theo mục lục nhiều tầng (Shin Tập 1, EX...) và đặt ảnh bìa tập
const {test,expect}=require("@playwright/test");
const {crc32,deflateSync}=require("node:zlib");
function zip(files){
  const out=[],dir=[];let at=0;
  for(const [name,data] of files){
    const n=Buffer.from(name),d=Buffer.from(data),h=Buffer.alloc(30),c=Buffer.alloc(46),crc=crc32(d);
    h.writeUInt32LE(0x04034b50,0);h.writeUInt16LE(20,4);h.writeUInt16LE(0x800,6);h.writeUInt32LE(crc,14);h.writeUInt32LE(d.length,18);h.writeUInt32LE(d.length,22);h.writeUInt16LE(n.length,26);
    c.writeUInt32LE(0x02014b50,0);c.writeUInt16LE(20,4);c.writeUInt16LE(20,6);c.writeUInt16LE(0x800,8);c.writeUInt32LE(crc,16);c.writeUInt32LE(d.length,20);c.writeUInt32LE(d.length,24);c.writeUInt16LE(n.length,28);c.writeUInt32LE(at,42);
    out.push(h,n,d);dir.push(c,n);at+=30+n.length+d.length;
  }
  const cd=Buffer.concat(dir),e=Buffer.alloc(22);e.writeUInt32LE(0x06054b50,0);e.writeUInt16LE(files.length,8);e.writeUInt16LE(files.length,10);e.writeUInt32LE(cd.length,12);e.writeUInt32LE(at,16);
  return Buffer.concat([...out,cd,e]);
}
function png(w,h){
  const chunk=(t,d)=>{const b=Buffer.concat([Buffer.from(t),d]),l=Buffer.alloc(4),c=Buffer.alloc(4);l.writeUInt32BE(d.length);c.writeUInt32BE(crc32(b));return Buffer.concat([l,b,c])};
  const ih=Buffer.alloc(13);ih.writeUInt32BE(w,0);ih.writeUInt32BE(h,4);ih[8]=8;ih[9]=2;
  return Buffer.concat([Buffer.from("89504e470d0a1a0a","hex"),chunk("IHDR",ih),chunk("IDAT",deflateSync(Buffer.alloc((w*3+1)*h,90))),chunk("IEND",Buffer.alloc(0))]);
}
const TALL=png(40,58),WIDE=png(60,40),P="<p>"+"Một đoạn văn thử nghiệm đủ dài. ".repeat(12)+"</p>";
// pages: [tên file, html, ảnh?]; nav: phần <ol> của mục lục
function epub(pages,nav,imgs={}){
  const x=b=>`<?xml version="1.0" encoding="UTF-8"?><html xmlns="http://www.w3.org/1999/xhtml"><head><title>t</title></head><body>${b}</body></html>`;
  return zip([["mimetype","application/epub+zip"],["META-INF/container.xml",'<?xml version="1.0"?><container xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="O/c.opf"/></rootfiles></container>'],
    ["O/c.opf",`<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf"><metadata/><manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>${pages.map(([f])=>`<item id="${f}" href="${f}.xhtml" media-type="application/xhtml+xml"/>`).join("")}</manifest><spine>${pages.map(([f])=>`<itemref idref="${f}"/>`).join("")}</spine></package>`],
    ["O/nav.xhtml",`<?xml version="1.0"?><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><body><nav epub:type="toc"><ol>${nav}</ol></nav></body></html>`],
    ...pages.map(([f,b])=>[`O/${f}.xhtml`,x(b)]),...Object.entries(imgs).map(([n,d])=>["O/"+n,d])]);
}
const li=(f,t)=>`<li><a href="${f}.xhtml">${t}</a></li>`,vol=(t,...k)=>`<li><span>${t}</span><ol>${k.join("")}</ol></li>`;
async function open(page,chapters=[],vc){
  page.on("dialog",d=>{page.said=d.message();return d.accept()});
  await page.goto("/admin.html");
  await page.addScriptTag({content:`window.boot=d=>{document.querySelector("#gate").hidden=true;document.querySelector("#app").hidden=false;data=d;cfg={u:"a",r:"b",acct:false};try{fillSel();manage()}catch(e){console.log(e.stack)}impFill();tab("imp");document.querySelector("#i_ser").value="0";window.PUT=[];window.MSG=[];put=async p=>{PUT.push(p)};save=async m=>{MSG.push(m)}};
    window.rows=()=>IMP.map(x=>[x.vol,x.t,x.type,x.on,!!x.cov]);window.ser=()=>data.novels[0];window.sort=(L,s)=>chSort(L.map(v=>({t:"Chương 1",vol:v})),"num",s).map(c=>c.vol);window.fit=(v,s)=>volFit(v,s);`});
  await page.evaluate(d=>boot(d),{site:{},novels:[{title:"Bộ Thử",slug:"bo-thu",genres:[],team:[],chapters,...(vc?{vc}:{})}],manga:[],videos:[]});
}
async function read(page,buf,name="thu.epub"){
  await page.setInputFiles("#i_file",{name,mimeType:"application/epub+zip",buffer:buf});
  await page.evaluate(()=>document.querySelector("#i_go").onclick());
  await expect(page.locator("#i_res")).toBeVisible();
  return page.evaluate(()=>rows());
}
const title=(t,im)=>`<h1 class="vol">${t}</h1>`+(im?`<div class="img"><img src="${im}"/></div>`:"");
const FULL=()=>epub([["v1",title("Tập 1 – Mở màn","a.png")],["c1","<h1>Life 0</h1>"+P],["m1",'<h1>Minh họa</h1><img src="a.png"/><img src="w.png"/>'],
  ["v2",title("Tập 3 – Xa","a.png")],["c2","<h1>Life 0</h1>"+P],
  ["v3",title("Shin Tập 1 - Khởi đầu mới","a.png")],["c3","<h1>Life.0</h1>"+P],["m3",'<h1>Minh họa</h1><img src="a.png"/>'],
  ["v4",title("Bộ Thử EX","w.png")],["c4","<h1>Chương 1: A</h1>"+P],["c5","<h1>Chương 2: B</h1>"+P]],
  vol("Tập 1 – Mở màn",li("c1","Life 0"),li("m1","Minh họa"))+vol("Tập 3 – Xa",li("c2","Life 0"))+vol("Shin Tập 1 - Khởi đầu mới",li("c3","Life.0"),li("m3","Minh họa"))+vol("Bộ Thử EX",li("c4","Chương 1: A"),li("c5","Chương 2: B")),
  {"a.png":TALL,"w.png":WIDE});

test("Nhập EPUB · Shin, EX tách tập riêng, ảnh bìa vào bìa tập",async({page})=>{
  await open(page,[{t:"Cũ",vol:"Tập 1: Bản cũ"},{t:"Cũ",vol:"Tập 2"},{t:"Cũ",vol:"Tập 9"}],{"Tập 1: Bản cũ":"images/co-san.jpg"});
  const R=await read(page,FULL());
  expect(R).toEqual([
    ["Tập 1: Bản cũ","Bìa tập","img",false,true],["Tập 1: Bản cũ","Life 0","text",true,false],["Tập 1: Bản cũ","Minh họa","img",true,false],
    ["Tập 3 – Xa","Bìa tập","img",true,true],["Tập 3 – Xa","Life 0","text",true,false],
    ["Shin Tập 1 - Khởi đầu mới","Bìa tập","img",true,true],["Shin Tập 1 - Khởi đầu mới","Life.0","text",true,false],["Shin Tập 1 - Khởi đầu mới","Minh họa","img",true,false],
    ["Bộ Thử EX","Minh họa","img",true,false],["Bộ Thử EX","Chương 1: A","text",true,false],["Bộ Thử EX","Chương 2: B","text",true,false]]);
  await expect(page.locator("#i_sum")).toHaveText("Tìm thấy 8 chương và 3 ảnh bìa tập, đã chọn 10 mục để đăng");
  await page.evaluate(()=>document.querySelector("#i_pub").onclick());await expect.poll(()=>page.evaluate(()=>MSG.length)).toBe(1);
  expect(page.said).toContain('Đăng 8 chương và 2 ảnh bìa tập vào "Bộ Thử"?');
  const s=await page.evaluate(()=>ser());
  expect(s.chapters.map(c=>c.vol)).toEqual(["Tập 1: Bản cũ","Tập 1: Bản cũ","Tập 1: Bản cũ","Tập 2","Tập 3 – Xa","Tập 9","Shin Tập 1 - Khởi đầu mới","Shin Tập 1 - Khởi đầu mới","Bộ Thử EX","Bộ Thử EX","Bộ Thử EX"]);
  expect(s.chapters.some(c=>c.t==="Bìa tập")).toBe(false);
  expect(Object.keys(s.vc)).toEqual(["Tập 1: Bản cũ","Tập 3 – Xa","Shin Tập 1 - Khởi đầu mới"]);expect(s.vc["Tập 1: Bản cũ"]).toBe("images/co-san.jpg");
  expect(s.vc["Shin Tập 1 - Khởi đầu mới"]).toMatch(/^images\/bo-thu-shin-tap-1-khoi-dau-moi-.+\.jpg$/);
  // Tập mới của loạt chính chen trước loạt Shin
  await read(page,epub([["v1",title("Tập 10 – Mới")],["c1","<h1>Life 0</h1>"+P]],vol("Tập 10 – Mới",li("c1","Life 0"))));
  await page.evaluate(()=>document.querySelector("#i_pub").onclick());await expect.poll(()=>page.evaluate(()=>MSG.length)).toBe(2);
  expect((await page.evaluate(()=>ser().chapters.map(c=>c.vol))).slice(5,8)).toEqual(["Tập 9","Tập 10 – Mới","Shin Tập 1 - Khởi đầu mới"]);
});

test("Nhập EPUB · đổi qua lại giữa bìa và chương, đăng riêng ảnh bìa",async({page})=>{
  await open(page,[{t:"Cũ",vol:"Tập 1"}]);await read(page,FULL());
  const row=page.locator("#i_list .irow");
  await row.nth(0).getByRole("button",{name:"Để thành chương"}).click();expect((await page.evaluate(()=>rows()))[0]).toEqual(["Tập 1","Minh họa","img",true,false]);
  await row.nth(0).getByRole("button",{name:"Dùng làm bìa"}).click();expect((await page.evaluate(()=>rows()))[0]).toEqual(["Tập 1","Bìa tập","img",true,true]);
  await expect(row.nth(1).getByRole("button",{name:/bìa|chương/i})).toHaveCount(0);
  // chỉ chọn ảnh bìa; tập chưa có chương nào trong bộ thì không đặt bìa
  await page.evaluate(()=>{IMP.forEach(x=>x.on=!!x.cov);impRender();document.querySelector("#i_pub").onclick()});await expect.poll(()=>page.evaluate(()=>MSG)).toEqual(["Bìa tập: Bộ Thử"]);
  const s=await page.evaluate(()=>ser());expect(Object.keys(s.vc)).toEqual(["Tập 1"]);expect(s.chapters).toHaveLength(1);
});

test("Nhập EPUB · không nhận nhầm chương thành tập",async({page})=>{
  await open(page);const vols=async(b,n)=>[...new Set((await read(page,b,n)).map(r=>r[0]+"|"+r[1]))];
  // truyện gọi chương là "Tập 5: ..."
  expect(await vols(epub([["a","<h1>Tập 1: Gặp gỡ</h1>"+P],["b","<h1>Tập 2: Chia tay</h1>"+P]],li("a","Tập 1: Gặp gỡ")+li("b","Tập 2: Chia tay")))).toEqual(["|Tập 1: Gặp gỡ","|Tập 2: Chia tay"]);
  // chương có mục nhỏ bên trong, cùng file hoặc khác file
  expect(await vols(epub([["a","<h1>Chương 1</h1>"+P],["b","<h1>Đoạn sau</h1>"+P],["c","<h1>Chương 2</h1>"+P]],`<li><a href="a.xhtml">Chương 1</a><ol>${li("b","Đoạn sau")}</ol></li><li><a href="c.xhtml">Chương 2</a><ol><li><a href="c.xhtml#x">Mục nhỏ</a></li></ol></li>`))).toEqual(["|Chương 1","|Đoạn sau","|Chương 2"]);
  // tập có liên kết riêng trong mục lục (EPUB tải từ web Kenrori), bọc trong tên bộ
  const own=t=>`<li><a href="${t[0]}.xhtml">${t[1]}</a><ol>${li(t[2],"Chương 1")}</ol></li>`;
  expect(await vols(epub([["v1",'<h2 class="vol">Tập 1: Lớp D</h2>'],["a","<h1>Chương 1</h1>"+P],["v2",'<h2 class="vol">Năm 2 Tập 1</h2>'],["b","<h1>Chương 1</h1>"+P]],`<li><span>Bộ Thử</span><ol>${own(["v1","Tập 1: Lớp D","a"])}${own(["v2","Năm 2 Tập 1","b"])}</ol></li>`))).toEqual(["Tập 1: Lớp D|Chương 1","Năm 2 Tập 1|Chương 1"]);
  // mục lục phẳng: trang chỉ có tên tập là tập; tập không có trang tên vẫn được nhận
  expect(await vols(epub([["v1","<h1>Tập 1 – Đầu</h1>"],["a","<h1>Chương 1</h1>"+P],["v2","<h1>Tập 2 – Sau</h1>"],["b","<h1>Chương 1</h1>"+P]],li("v1","Tập 1 – Đầu")+li("a","Chương 1")+li("v2","Tập 2 – Sau")+li("b","Chương 1")))).toEqual(["Tập 1 – Đầu|Chương 1","Tập 2 – Sau|Chương 1"]);
  expect(await vols(epub([["a","<h1>Một</h1>"+P],["b","<h1>Hai</h1>"+P]],vol("Tập 1",li("a","Một"))+vol("Shin Tập 1",li("b","Hai"))))).toEqual(["Tập 1|Một","Shin Tập 1|Hai"]);
  // chữ thuần: tiêu đề "Shin Tập 1" là tập, câu văn có chữ "Tập 1" thì không
  const body="Một đoạn văn thử nghiệm đủ dài. ".repeat(12);
  expect(await vols(Buffer.from(`# Tập 1\n\n## Chương 1\n\n${body}\n\nAnh Nam Đọc Tập 1\n\n${body}\n\n# Shin Tập 1\n\n## Chương 1\n\n${body}\n\n## Lời Bạt Tập 1\n\n${body}`),"thu.md")).toEqual(["Tập 1|Chương 1","Shin Tập 1|Chương 1","Shin Tập 1|Lời Bạt Tập 1"]);
});

test("Xếp tập · mỗi loạt một dãy số, tên bộ đứng trước không tính là loạt",async({page})=>{
  await open(page);const sort=(L,s)=>page.evaluate(([L,s])=>sort(L,s),[L,s]);
  expect(await sort(["Tập 2","Shin Tập 2","EX","Tập 10","Tập 1","Shin Tập 1"])).toEqual(["Tập 1","Tập 2","Tập 10","Shin Tập 1","Shin Tập 2","EX"]);
  expect(await sort(["Bộ Thử Tập 3","Tập 2","Light Novel Tập 1","Tập 1.5"],{title:"Bộ Thử",chapters:[]})).toEqual(["Light Novel Tập 1","Tập 1.5","Tập 2","Bộ Thử Tập 3"]);
  const fit=(v,L)=>page.evaluate(([v,L])=>fit(v,{title:"Bộ Thử",chapters:L.map(vol=>({vol}))}),[v,L]);
  expect(await fit("Tập 1",["Tập 1: Lớp D","Năm 2 Tập 1"])).toBe("Tập 1: Lớp D");expect(await fit("Năm 2 Tập 1",["Tập 1: Lớp D"])).toBe("Năm 2 Tập 1");
  expect(await fit("Shin Tập 1",["Tập 1","Bộ Thử Shin Tập 1 - Đầu"])).toBe("Bộ Thử Shin Tập 1 - Đầu");
});
