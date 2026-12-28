// Thẻ website dùng chung (js/the-web.js): nhãn chính, nhãn phụ, màu, bìa có sẵn
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const goc=path.join(__dirname,'..'),window={};vm.runInNewContext(fs.readFileSync(path.join(goc,'js/the-web.js'),'utf8'),{window,URL});
const W=window.KTW,j=x=>JSON.parse(JSON.stringify(x)),web=o=>({kind:'website',links:[{label:'Mở',url:'https://vi-du.org/'}],...o});

test('nhãn chính: giữ thứ tự đã lưu, không tách nhóm vì viết hoa, nhóm mới có màu riêng',()=>{
  const D={projectGroups:[{name:'Torrent',color:'ngoc',layout:'list'},{name:'Database',color:'lam'}],projects:[web({cat:'torrent'}),web({cat:'Novel'}),web({cat:'Tra cứu'}),{title:'Tool',cat:'Userscript'}]};
  assert.deepEqual(j(W.groups(D)),[{name:'Torrent',color:'ngoc',layout:'list'},{name:'Database',color:'lam'},{name:'Novel',color:'hong'},{name:'Tra cứu',color:'vang'}]);
  const nhieu=W.groups({projects:Array.from({length:12},(_,i)=>web({cat:'Nhóm '+i}))});assert.equal(new Set(nhieu.slice(0,8).map(g=>g.color)).size,8);assert.ok(nhieu.every(g=>W.MAU[g.color]));
  assert.deepEqual(j(W.groups({})),[]);assert.equal(W.groups({projectGroups:[{name:'A',color:'<x>'}]})[0].color,'ngoc');
});
test('nhãn phụ: gộp trùng, bỏ nhãn trùng nhãn chính, đếm số trang, giữ nhãn chưa ai dùng',()=>{
  const a=web({cat:'Torrent',tags:['torrent','anime','Anime',' manga ','p2p','']}),b=web({cat:'Database',tags:['Anime']});assert.deepEqual(j(W.tags(a)),['Anime','Manga','p2p']);
  assert.deepEqual(j(W.subs({projectTags:['Linux','anime'],projects:[a,b,{title:'Tool',tags:['x']}]})),[{key:'linux',name:'Linux',n:0},{key:'anime',name:'Anime',n:2},{key:'manga',name:'Manga',n:1},{key:'p2p',name:'p2p',n:1}]);
  assert.deepEqual(j(W.tags({})),[]);
});
test('tên là cả đường link thì hiện gọn; link lạ bị bỏ',()=>{
  assert.equal(W.ten({title:'https://tokyo-tosho.net/'}),'tokyo-tosho.net');assert.equal(W.ten({title:'www.1337xx.to'}),'1337xx.to');assert.equal(W.ten({title:'AniList'}),'AniList');
  assert.deepEqual(j(W.links({links:[{url:'javascript:alert(1)'},{url:'https://a.org/x'},null,{url:'https://'}]})),[{url:'https://a.org/x'}]);
});
test('bìa: ảnh riêng, bìa đã chọn, chưa có thì tự đoán theo chủ đề, 18+ luôn dùng bìa kín',()=>{
  assert.deepEqual(j(W.bia({img:'images/projects/a.png'})),{key:'',src:'images/projects/a.png'});assert.equal(W.bia({img:'img/bia/chip.webp'}).key,'chip');
  assert.equal(W.bia({title:'VNDB',cat:'Database'}).key,'pho-dem');assert.equal(W.bia({title:'Ubuntu',cat:'Torrent'}).key,'dia-cai');assert.equal(W.bia({title:'X',cat:'Torrent'}).key,'nam-cham');assert.equal(W.bia({title:'Novel Updates',cat:'Database'}).key,'ke-sach');assert.equal(W.bia({title:'X',cat:'Khác'}).key,'mang-luoi');assert.equal(W.bia({title:'X',cat:'Torrent',adult:true}).key,'tuoi-18');
  for(const k of Object.keys(W.BIA))assert.ok(fs.statSync(path.join(goc,W.src(k))).size<40e3,k);
});
test('thẻ: chữ của quản trị viên luôn là chữ, link mở tab mới, không lộ trang giới thiệu',()=>{
  const h=W.card(web({title:'<b>A</b>',cat:'"><i>',tags:['<u>'],lang:'<x>',price:'<y>',icon:'"onerror="x',links:[{label:'A',url:'https://a.org/?q="x'},{label:'<img>',url:'https://b.org'}]}),{color:'khong-co'});
  assert.doesNotMatch(h,/<b>A|<i>"|<u>|<x>|<y>|<img>|"onerror="x/);assert.equal((h.match(/target="_blank" rel="noopener noreferrer"/g)||[]).length,2);assert.match(h,/href="https:\/\/a\.org\/\?q=&quot;x"/);
});
test('dữ liệu thật: website nào cũng có link và nhãn chính, ảnh có trong kho',()=>{
  const D=JSON.parse(fs.readFileSync(path.join(goc,'data.json'),'utf8'));
  for(const d of D.projects.filter(W.web)){assert.ok(W.links(d).length,d.title);assert.ok(d.cat,d.title);for(const p of [d.img,d.icon])if(p&&!/^https?:/.test(p))assert.ok(fs.existsSync(path.join(goc,p)),p)}
});
