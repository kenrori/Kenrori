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
