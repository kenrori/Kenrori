const test = require("node:test");
const assert = require("node:assert/strict");
const {parse,canonical,prepare,applyAI,project} = require("../js/admin-bulk.js");
test("Tên miền, tham số theo dõi, đường dẫn riêng",()=>{
  assert.equal(canonical("https://VNDB.org?utm_source=x"),"https://vndb.org/");
  assert.equal(canonical("https://a.org/b?q=a#s"),"https://a.org/b?q=a#s");
  for(const bad of ["javascript:alert(1)","file:///abc","https://a:b@a.org","data:text/html,a"])assert.equal(canonical(bad),"");
});
test("Loại trùng với kho và chính lô nhập",()=>{
  const r=prepare(parse("https://a.org https://b.org\nhttps://b.org/\nhttps://b.org/en"),[{links:[{url:"https://a.org/"}]}]);
  assert.deepEqual(r.map(x=>!!x.skip),[true,false,true,false]);
});
test("CSV nhiều dòng, Markdown và TXT",()=>{
  assert.equal(parse('url,title,desc\nhttps://a.org,A,"Một, hai\nba"')[0].desc,"Một, hai\nba");
  assert.equal(parse("[AniList](https://anilist.co/) — Anime")[0].desc,"Anime");
  assert.equal(parse("https://a.org | Ví dụ")[0].desc,"Ví dụ");
});
test("AI không thay URL, nội dung gốc hay quyền đăng",()=>{
  const rows=prepare(parse("https://a.org | Gốc\nhttps://b.org"),[]);
  applyAI(rows,JSON.stringify([{id:0,title:"A",cat:"Database",desc:"Sai",url:"javascript:bad",selected:true}]));
  assert.equal(rows[1].state,"Lỗi AI");
  assert.equal(rows[0].selected,false);
  assert.equal(project(rows[0]).links[0].url,"https://a.org/");
  assert.equal(project(rows[0]).desc,"Gốc");
  assert.throws(()=>project(rows[1]));
  const draft=prepare(parse(JSON.stringify(rows)),[]);
  assert.equal(draft[0].reviewed,true);
  assert.equal(draft[0].selected,false);
});
test("Phản hồi đảo thứ tự hoặc trùng mã dòng",()=>{
  const rows=prepare(parse("https://a.org\nhttps://b.org"),[]);
  applyAI(rows,JSON.stringify([{id:1,title:"B",cat:"Game"},{id:0},{id:0}]));
  assert.equal(rows[0].state,"Lỗi AI");
  assert.equal(rows[1].title,"B");
  assert.throws(()=>applyAI(rows,"oops"));
});
test("Duyệt hàng loạt, dừng, tiếp tục, phục hồi sau lỗi lưu",async()=>{
  const vm = require("node:vm"), fs=require("node:fs");
  const widgets = {};
  const get = k => widgets[k] ??= {value:"",options:[],replaceChildren(...v){this.options=v}};
  const dialog = {setAttribute(){},querySelector:s=>get(s.replace("#kb-","")),showModal(){}};
  const data={projects:[]},calls=[];
  let fail=true,stored=0;
  const ctx = {URL,document:{createElement:()=>dialog,body:{append(){}}},$:get,esc:String,
    Option:class{constructor(value){this.value=value}},PROV:[{on:true,model:"test"}],jIsSite:()=>true,
    confirm:()=>true,run:async fn=>fn(),done(){},data,pe:null,cfg:{},RUND:0,
    save:async()=>{if(fail)throw Error("conflict");stored++},
    callOne:async(p,raw,o)=>{
      const entries=JSON.parse(raw).items;
      calls.push(entries.length);
      if(calls.length===1)get("pause").onclick();
      o.onUsage({i:10,o:20});
      return JSON.stringify(entries.map(({id,host})=>({id,title:host,cat:"Database"})));
    }};
  vm.runInNewContext(fs.readFileSync(require.resolve("../js/admin-bulk.js"),"utf8"),ctx);
  get("#j_bulk").onclick();
  get("text").value=Array.from({length:6},(_,i)=>"https://test"+i+".org").join("\n");
  get("load").onclick();
  await get("ai").onclick();
  assert.deepEqual(calls,[5]);
  await get("ai").onclick();
  assert.deepEqual(calls,[5,1]);
  assert.equal(get("save").disabled,true);
  assert.match(get("count").textContent,/60 token/);
  get("all").onchange({target:{checked:true}});
  await get("save").onclick();
  assert.equal(data.projects.length,0);
  fail=false;
  await get("save").onclick();
  assert.equal(stored,1);assert.equal(data.projects.length,6);
  assert.equal(get("save").disabled,true);
});
const {publicPage,iconURL,retrieved,inspect}=require("../js/admin-bulk.js");
test("Chỉ đọc HTTPS, loại thông tin truy vấn và địa chỉ nội bộ",()=>{
  assert.equal(publicPage("https://a.org/info?key=secret#s"),"https://a.org/info");
  for(const u of ["http://a.org","https://localhost","https://127.0.0.1","https://a.internal","https://user:pass@a.org","https://a.org:8443"]) assert.equal(publicPage(u),"");
});
test("Favicon tương đối, không chấp nhận nguồn khác",()=>{
  const page="https://a.org/dir/about";
  assert.equal(iconURL("../img/logo.png?v=3",page),"https://a.org/img/logo.png");
  for(const u of ["data:text/html,abc","//other.org/icon","javascript:bad",null]) assert.equal(iconURL(u,page),"");
});
test("Chỉ xác nhận khi URL Context báo thành công đúng trang",()=>{
  const page="https://a.org/";
  const meta={urlMetadata:[{urlRetrievalStatus:"URL_RETRIEVAL_STATUS_SUCCESS",retrievedUrl:page}]};
  assert.ok(retrieved(meta,page));
  assert.ok(!retrieved(meta,"https://b.org/"));
  meta.urlMetadata[0].urlRetrievalStatus="URL_RETRIEVAL_STATUS_ERROR";
  assert.ok(!retrieved(meta,page));assert.ok(!retrieved(null,page));
});
test("HTML, fallback favicon.ico, ảnh lỗi, CORS và không ghi đè tên đã nhập",async t=>{
  const original={fetch:global.fetch,document:global.document,Image:global.Image};
  t.after(()=>Object.assign(global,original));
  const urls=[];
  global.Image=class {set src(v){urls.push(v);this.naturalWidth=32;queueMicrotask(()=>v.endsWith(".ico")?this.onload():this.onerror())}};
  global.document={createElement:()=>({content:{
    querySelector:s=>s==="title"?{textContent:"Web A"}:null,
    querySelectorAll:s=>s.startsWith("link")?[{getAttribute:()=>"/missing.png"}]:s.startsWith("h1")?[{textContent:"Hello"}]:[]
  }})};
  let options;
  global.fetch=async (url,o)=>{options=o;return new Response("<title>Web A</title>",{headers:{"content-type":"text/html"}})};
  const r=prepare([{url:"https://a.org/"}],[])[0];
  assert.equal((await inspect(r)).excerpt,"Hello");assert.equal(r.title,"Web A");
  assert.equal(options.credentials,"omit");assert.equal(options.redirect,"error");
  assert.deepEqual(urls,["https://a.org/missing.png","https://a.org/favicon.ico"]);
  r.cat="Test";assert.equal(project(r).icon,urls[1]);
  global.fetch=async()=>{throw Error("CORS")};
  global.Image=class {set src(s){queueMicrotask(()=>this.onerror())}};
  assert.equal(await inspect(r),undefined);assert.equal(r.icon,"");assert.equal(r.title,"Web A");
  assert.equal(project(r).icon,undefined);
});
test("Gemini bật tools riêng cho nhập web, giữ yêu cầu dịch cũ",async()=>{
  const vm=require("node:vm"),fs=require("node:fs"),requests=[];
  const ctx={window:{},document:{createElement:()=>({}),head:{append(){},appendChild(){}},querySelectorAll:()=>[]},setTimeout,clearTimeout,AbortController,
    fetch:async (url,opt)=>{
      requests.push(JSON.parse(opt.body));
      return new Response(JSON.stringify({candidates:[{content:{parts:[{text:"ok"}]},finishReason:"STOP",urlContextMetadata:{urlMetadata:[{retrievedUrl:"https://a.org/",urlRetrievalStatus:"URL_RETRIEVAL_STATUS_SUCCESS"}]}}]}))
    }};
  vm.runInNewContext(fs.readFileSync(require.resolve("../js/dich.js"),"utf8"),ctx);
  const p={model:"gemini-3.5-flash-lite",type:"gemini",key:"fake"};
  let ok=false;
  await ctx.window.KDICH.callOne(p,"test",{urlContext:true,onContext:m=>ok=retrieved(m,"https://a.org/")});
  assert.ok(ok);assert.deepEqual(requests[0].tools,[{url_context:{}}]);
  await ctx.window.KDICH.callOne(p,"test");
  assert.equal(requests[1].tools,undefined);
});
