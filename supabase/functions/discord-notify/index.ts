import { createClient } from "npm:@supabase/supabase-js@2";

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store"
};
const reply = (data: unknown, status=200) => Response.json(data,{headers,status});
const hookRE = /^https:\/\/discord\.com\/api\/webhooks\/\d+\/[\w-]+(?:\?thread_id=\d+)?$/;
Deno.serve(async req=>{
  if(req.method==="OPTIONS")return new Response(null,{headers});
  if(req.method!=="POST")return reply({error:"method"},405);
  const token=req.headers.get("authorization")?.match(/^Bearer ([^\s]+)$/i)?.[1];
  if(!token)return reply({error:"login"},401);
  try{
    const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      {auth:{persistSession:false,autoRefreshToken:false}});
    const {data:{user},error}=await db.auth.getUser(token);
    if(error||!user)return reply({error:"login"},401);
    const owner=user.id;
    const profile=await db.from("profiles").select("role").eq("id",owner).maybeSingle();
    if(profile.error||profile.data?.role!=="admin")return reply({error:"admin"},403);
    const body=await req.json();
    const table=()=>db.from("kenrori_discord");
    const result=await table().select("*").eq("owner",owner).maybeSingle();
    if(result.error)throw Error();
    const prev=result.data;
    const state=(row:typeof prev)=>row?{configured:true,on:row.enabled,all:row.mention,revision:row.revision}:{configured:false};
    if(body.action==="status")return reply(state(prev));
    if((body.revision??null)!==(prev?.revision??null))return reply({error:"changed"},409);
    if(body.action==="save"){
      const hook=body.url||prev?.hook;
      if(typeof hook!=="string"||hook.length>512||!hookRE.test(hook))return reply({error:"url"},400);
      const record={owner,hook,enabled:body.on===true,mention:body.all===true,revision:crypto.randomUUID()};
      const write=prev?table().update(record).eq("owner",owner).eq("revision",prev.revision):table().insert(record);
      const saved=await write.select("revision").maybeSingle();
      if(saved.error||!saved.data)return reply({error:"save"},409);
      return reply(state(record));
    }
    if(!prev)return reply({error:"missing"},404);
    if(body.action==="delete"){
      const removed=await table().delete().eq("owner",owner).eq("revision",prev.revision).select("owner").maybeSingle();
      if(removed.error||!removed.data)return reply({error:"changed"},409);
      return reply(state(null));
    }
    const test=body.action==="test";
    if(!test&&body.action!=="send")return reply({error:"action"},400);
    if(!test&&!prev.enabled)return reply({error:"disabled"},409);
    if(!hookRE.test(prev.hook))return reply({error:"url"},400);
    const url=new URL(prev.hook);
    url.searchParams.set("wait","true");
    const mention=!test&&prev.mention;
    const response=await fetch(url,{method:"POST",redirect:"error",signal:AbortSignal.timeout(12000),
      headers:{"content-type":"application/json"},
      body:JSON.stringify({username:body.username,embeds:body.embeds,
        content:mention?"@everyone":"",allowed_mentions:{parse:mention?["everyone"]:[]}})});
    return reply({ok:response.ok,status:response.status});
  }catch{return reply({error:"unavailable"},502)}
});
