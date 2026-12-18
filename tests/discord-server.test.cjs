const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const code=fs.readFileSync("supabase/functions/discord-notify/index.ts","utf8").replace(/^import .+$/m,"").replace(": unknown","").replaceAll('")!', '")').replace(":typeof prev","");
test("Webhook · xác thực phía máy chủ, tách tài khoản và giới hạn nhắc tên",async()=>{
  const hooks=new Map(),sent=[];
  let serve;
  const db={auth:{getUser:async jwt=>({data:{user:jwt==="bad"?null:{id:jwt}}})},from:table=>{
    let filter={},row,action;
    const q={select:()=>q,eq(k,v){filter[k]=v;return q},insert(v){action="insert";row=v;return q},
      update(v){action="update";row=v;return q},delete(){action="delete";return q},
      async maybeSingle(){
        if(table==="profiles")return {data:{role:filter.id==="reader"?"user":"admin"}};
        if(table!=="kenrori_discord")throw Error();
        const prev=hooks.get(filter.owner);
        if(action==="delete")hooks.delete(filter.owner);
        if(row)hooks.set(row.owner,row);
        return {data:row||prev};
      }};
    return q;
  }};
  vm.runInNewContext(code,{createClient:()=>db,Deno:{env:{get:()=>""},serve:fn=>serve=fn},Response,URL,crypto:require('node:crypto').webcrypto,AbortSignal,
    fetch:async(url,o)=>{sent.push(JSON.parse(o.body));return {status:200,ok:true}}});
  const call=(token,body)=>serve(new Request("https://mock.invalid",{method:"POST",headers:{authorization:"Bearer "+token},body:JSON.stringify(body)}));
  const url="https://discord.com/api/webhooks/123456789012345678/mocktoken";
  assert.equal((await call("bad",{})).status,401);
  assert.equal((await call("reader",{action:"status"})).status,403);
  assert.equal((await call("one",{action:"save",url:"https://example.com"})).status,400);
  const saved=await (await call("one",{action:"save",url,on:true,all:true})).json();
  assert.ok(saved.revision);assert.ok(!JSON.stringify(saved).includes("mocktoken"));
  assert.equal((await (await call("two",{action:"status"})).json()).configured,false);
  assert.equal((await call("one",{action:"send",revision:"stale"})).status,409);
  assert.equal(sent.length,0);
  for(const action of ["test","send"])await call("one",{action,revision:saved.revision});
  assert.deepEqual(sent.map(x=>x.content),["","@everyone"]);
  assert.equal((await call("one",{action:"delete",revision:saved.revision})).status,200);
  assert.equal(hooks.size,0);
});
