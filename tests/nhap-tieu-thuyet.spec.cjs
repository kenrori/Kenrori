// Nhập tiểu thuyết từ EPUB chuyển từ PDF: dọn ngắt đoạn, dịch tên chương có tên riêng, chặn đăng nhầm bản chưa dịch
const {test,expect}=require("@playwright/test");
const {crc32}=require("node:zlib");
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
  page.said=[];page.on("dialog",d=>{page.said.push(d.message());return /^Khoan đã/.test(d.message())&&page.stopAt?d.dismiss():d.accept()});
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
const say=(a,b)=>`<p>"${a}" "${b}"</p>`,EN="<p>"+"The road was long and nobody spoke for a while. ".repeat(8)+"</p>";
const BROKEN=()=>epub([
  ["c1","<h1>Chapter 1: Tsukumojuku (九十九十九)</h1>"+EN+Array.from({length:10},(_,i)=>say("Is it number "+i+"?","No, it is not.")).join("")+'<p>"This speech was cut</p><p>in the middle." "Really?"</p><p>I asked.</p>'],
  ["c2","<h1>Chapter 2: The Box (箱)</h1>"+EN+Array.from({length:8},(_,i)=>say("Open it "+i+".","...why?")).join("")]],
  li("c1","Chapter 1: Tsukumojuku (九十九十九)")+li("c2","Chapter 2: The Box (箱)"));
const click=(page,id)=>page.evaluate(id=>document.querySelector(id).onclick(),id);
const ai=(page,busy=0)=>page.evaluate(busy=>{
  window.calls=[];data.site={};PROV=[{type:'gemini',key:'x',model:'thu',on:true}];document.querySelector("#i_tbr").checked=false;document.querySelector("#t_pol2").checked=false;
  gem=async(q,o={})=>{calls.push(q.slice(0,60));
    if(q.startsWith('[{"id"')){if(busy-->0)throw Object.assign(new Error("Máy chủ AI bận"),{st:503});return JSON.stringify(JSON.parse(q).map(x=>({id:x.id,title:x.title.replace("Chapter","Chương").replace("The Box","Chiếc hộp")})))}
    if(q.startsWith("[["))return "[]";
    return trPre(q).split("\n").filter(l=>/^"|road|speech/.test(l.trim())).map(l=>/^"/.test(l.trim())?'"Không phải đâu, thật đấy."':"Con đường dài và chẳng ai nói gì suốt một lúc lâu.").join("\n\n")};
},busy);

test("Dọn đoạn khi nhập, chưa dịch thì nhắc trước khi đăng, dịch xong thì đăng thẳng",async({page})=>{
  await open(page);page.stopAt=true;await read(page,BROKEN());
  await expect(page.locator("#i_note")).toContainText("Đã dọn ngắt đoạn: tách 19 lượt thoại dính nhau, nối 2 chỗ bị cắt giữa câu");
  const body=await page.evaluate(()=>IMP[0].body);
  expect(body).toHaveLength(23);expect(body.slice(-2)).toEqual(['"This speech was cut in the middle."','"Really?" I asked.']);
  await click(page,"#i_pub");expect(page.said.at(-1)).toMatch(/^Khoan đã[\s\S]*2 chương CHƯA DỊCH NỘI DUNG[\s\S]*2 chương chưa dịch tên/);
  expect(await page.evaluate(()=>[MSG.length,PUT.length,ser().chapters.length])).toEqual([0,0,0]);
  await ai(page);await click(page,"#i_tgo");
  expect(await page.evaluate(()=>IMP.map(x=>[x.t,!!x.tr,x.titleIssue||""]))).toEqual([["Chương 1: Tsukumojuku (九十九十九)",true,""],["Chương 2: Chiếc hộp (箱)",true,""]]);
  await expect(page.locator("#i_list")).not.toContainText("Chưa dịch tên");
  const n=page.said.length;await click(page,"#i_pub");await expect.poll(()=>page.evaluate(()=>MSG.length)).toBe(1);
  expect(page.said.slice(n)).toHaveLength(1);expect(page.said.at(-1)).toMatch(/^Đăng 2 chương/);
  expect(await page.evaluate(()=>ser().chapters.map(c=>c.t))).toEqual(["Chương 1: Tsukumojuku (九十九十九)","Chương 2: Chiếc hộp (箱)"]);
});

test("AI bận lúc dịch tên thì dịch bù sau khi xong nội dung",async({page})=>{
  await open(page);await read(page,BROKEN());await ai(page,1);await click(page,"#i_tgo");
  expect(await page.evaluate(()=>IMP.map(x=>x.t))).toEqual(["Chương 1: Tsukumojuku (九十九十九)","Chương 2: Chiếc hộp (箱)"]);
  await expect(page.locator("#i_tprog")).toContainText("Đã dịch xong 2 chương");
});

test("Nút Dọn ngắt đoạn chạy được trên chương đã dịch, chừa chương đang dịch dở",async({page})=>{
  await open(page);await page.uncheck("#i_para");await read(page,BROKEN());
  expect(await page.evaluate(()=>IMP[0].body.length)).toBe(14);
  await page.evaluate(()=>{const x=IMP[0];x.orig={t:x.t,body:x.body,w:x.w};x.body=Array.from({length:12},(_,i)=>`"Hỏi ${i}?" "Đáp ${i}."`);x.t="Chương 1: Tsukumojuku";x.tr=x.titleDone=1;IMP[1].resume26={key:"k",C:{parts:[]}}});
  await click(page,"#i_para2");expect(page.said.at(-1)).toContain("Dọn 1 chương: tách 12 lượt thoại dính nhau?");expect(page.said.at(-1)).toContain("1 chương đang dịch dở được để yên");
  expect(await page.evaluate(()=>[IMP[0].body.length,IMP[0].orig.body.length,IMP[1].body.length,!!IMP[0].tr])).toEqual([24,23,9,true]);
  const n=page.said.length;await click(page,"#i_para2");expect(page.said).toHaveLength(n);
  await expect(page.locator("#i_para2")).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0);
});

test("EPUB xuất ra trình bày như sách: số chương tách dòng, dấu ngăn cảnh ở giữa",async({page})=>{
  await open(page);await page.addScriptTag({url:"/js/epub.js"});
  const r=await page.evaluate(async()=>{
    const b=await KEPUB.build({title:"Thử",lang:"vi",chapters:[{t:"Chương 1: Chiếc hộp & chìa khóa",html:"<p>Mở đầu.</p><p>***</p><p>...</p><p>Cảnh sau.</p>"},{t:"Lời bạt",html:"<p>Hết.</p>"}]}),f=new File([b],"a.epub"),back=await KEPUB.read(f);
    const raw=new Uint8Array(await b.arrayBuffer()),names=new TextDecoder("latin1").decode(raw).match(/text\/c\d+\.xhtml/g);
    return {back,names:new Set(names).size,p:await (async()=>{const S=[];const old=window.CompressionStream;window.CompressionStream=undefined;const u=await KEPUB.build({title:"Thử",lang:"vi",chapters:[{t:"Chương 1: Chiếc hộp & chìa khóa",html:"<p>Mở đầu.</p><p>***</p><p>...</p>"},{t:"Lời bạt",html:"<p>Hết.</p>"}]});window.CompressionStream=old;return new TextDecoder().decode(await u.arrayBuffer())})()};
  });
  expect(r.p).toContain('<h1><span class="no">Chương 1</span><br/>Chiếc hộp &amp; chìa khóa</h1><p>Mở đầu.</p><p class="sb">***</p><p>...</p>');
  expect(r.p).toContain("<h1>Lời bạt</h1>");expect(r.p).toMatch(/p\{margin:0;text-indent:1\.4em/);
  expect(r.back.chapters.map(c=>c.t)).toEqual(expect.arrayContaining(["Chương 1: Chiếc hộp & chìa khóa","Lời bạt"]));
});
test("nhập lại EPUB do web tạo: trang bìa và trang giới thiệu không thành chương, ảnh minh họa còn nguyên",async({page})=>{
  await open(page);await page.addScriptTag({path:"js/epub.js"});
  const make=cover=>page.evaluate(async cover=>{const c=document.createElement("canvas");c.width=40;c.height=60;c.getContext("2d").fillRect(5,5,20,20);const im={data:new Uint8Array(await (await new Promise(r=>c.toBlob(r,"image/png"))).arrayBuffer()),type:"image/png"};
    const b=await KEPUB.build({title:"Bộ Thử",author:"Ai Đó",lang:"vi",desc:"Bản dịch tạo bằng Công cụ dịch của Kenrori.",cover:cover?im:null,images:[{...im}],chapters:[1,2].map(n=>({t:`Chương ${n}: Lên đường`,html:`<p>Hắn bước ra khỏi cửa lần thứ ${n}.</p>`+(n===2?'<figure><img src="img:0" alt=""/></figure>':"")+"<p>Trời đã sáng.</p>"}))});
    return [...new Uint8Array(await b.arrayBuffer())]},cover);
  for(const cover of [true,false]){
    const R=await read(page,Buffer.from(await make(cover)));expect(R.map(x=>[x[1],x[2]])).toEqual([["Chương 1: Lên đường","text"],["Chương 2: Lên đường","text"]]);
    expect(await page.evaluate(()=>JSON.stringify(IMP[1]).match(/\[img/g)?.length||IMP[1].imgs?.length)).toBe(1);
  }
});
