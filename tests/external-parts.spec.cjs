const {test,expect}=require('@playwright/test');
test('Phần giữa bị lỗi · giữ hai đầu, xác minh ảnh, mã, ghép và khóa',async({page})=>{
 page.on('dialog',d=>d.accept());
 await page.goto('/admin.html?cafe=1');
 await page.addScriptTag({content:String.raw`
window.checkParts=async()=>{
  data={novels:[{slug:"demo",title:"Demo",chapters:[]}]};
  for(const id of ["#i_ser","#t_ser"])$(id).replaceChildren(new Option("Demo","0"));
  trSer();impTrSync();$("#i_tbr").checked=false;$("#t_pol2").checked=false;
  let calls=0,bad=0;
  gem=async prompt=>{
    calls++;
    if(prompt.endsWith('[img:0]\n"""'))throw Object.assign(Error("blocked"),{needsManual:true,code:"PROHIBITED_CONTENT"});
    return prompt.endsWith('C\n"""')?"Cuối":"Đầu";
  };
  const x={t:"Một",body:["A".repeat(4700),"B".repeat(4700),"\u0000IMG0","C".repeat(4700)],type:"text",imgs:["data:image/png;base64,AAAA"],w:3,on:true};
  IMP=[x];
  try{await impTrOne(x,0,1,Date.now())}catch(e){if(!e.needsManual)throw e}
  impRender();
  const host=$("#external261"),id=host.querySelector("select").value,source=host.querySelector("textarea").value;
  const raw="@@KEN "+id+"\n"+source+"\n@@VI\nGiữa\n[img:0]\n@@END";
  const items=parts261.parse(raw);
  for(const input of [[{...items[0],id:"bad"}],[{...items[0],translation:"mất ảnh"}],[items[0],items[0]]]){
    try{await parts261.apply(input)}catch{bad++}
  }
  await parts261.apply(JSON.parse(JSON.stringify(items)));
  return {calls,bad,ordered:x.body,locked:x.externalLocked&&x.ed===1&&!x.on,pending:host.querySelectorAll("option").length};
};
`});
 const result=await page.evaluate(()=>window.checkParts());
 expect(result.calls).toBe(3);
 expect(result.bad).toBe(3);
 expect(result.ordered).toEqual(["Đầu","Giữa","\u0000IMG0","Cuối"]);
 expect(result.locked).toBe(true);
 expect(result.pending).toBe(0);
});
test('Bộ nhớ · dừng sau phần đầu rồi chỉ đọc phần sau',async({page})=>{
 page.on('dialog',d=>d.accept());
 await page.goto('/');
 await page.setContent('<main></main>');
 await page.addScriptTag({path:'js/story.js'});
 const result=await page.evaluate(async()=>{
   let n=0;
   K26.mount(document.querySelector('main'),{kind:'demo',scope:()=>'demo',busy:()=>false,
   chapters:()=>[{title:'One',read:()=>'A'.repeat(14000)+'B'}],
   ai:async s=>{n++;if(n===1)document.querySelector('[data-a=stop]').click();return JSON.parse(s).text.slice(-1)}});
   await document.querySelector('[data-a=read]').onclick();
   await document.querySelector('[data-a=continue]').onclick();
   return [n,document.querySelector('.kt26 textarea:last-of-type').value];
 });
 expect(result).toEqual([2,'B']);
});
