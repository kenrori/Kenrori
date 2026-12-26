const {test,expect}=require('@playwright/test');
test('Admin · đổi máy giữa chương và tiếp tục từ phần còn thiếu',async({browser,baseURL})=>{
  const machine=async row=>{
    const ctx=await browser.newContext({baseURL});
    const p=await ctx.newPage();
    p.on('dialog',d=>d.accept());
    await p.goto('/admin.html?cafe=1');
    await p.evaluate(row=>{
      window.record=row;
      window.calls=[];
      window.fake={auth:{getSession:async()=>({data:{session:{user:{id:'test-user'}}}})},from:()=>{
        let value;
        const q={insert(v){value=v;return q},update(v){value=v;return q},eq(){return q},select(){return q},like(){return q},
          order:async()=>({data:[record]}),single:async()=>({data:record}),
          maybeSingle:async()=>{window.record=value;return {data:value}}};
        return q;
      }};
    },row);
    await p.addScriptTag({content:[
      'window.setupVolume=async()=>{',
      'cfg.sb=window.fake; cfg.t="MOCK_PRIVATE";',
      'data={novels:[{slug:"demo",title:"Demo",chapters:[]}]};',
      'for(const id of ["#i_ser","#t_ser"])$(id).replaceChildren(new Option("Demo","0"));',
      'trSer(); impTrSync(); $("#i_tbr").checked=false; $("#t_pol2").checked=false;',
      'const panel=$("#p-imp .kt26"); panel.open=true;',
      'const click=k=>panel.querySelector("[data-a="+k+"]").onclick();',
      'gem=async prompt=>{if(prompt.startsWith("[["))return "[]";window.calls.push(prompt.slice(-25));if(!record?.payload||record.revision===1)trStop=true;return "Bản dịch"};',
      'if(!record){IMP=[{type:"text",t:"Chương Một",w:3000,on:true,imgs:[],body:["A".repeat(4700),"B".repeat(4700),"C".repeat(4700)]}];await click("create")}',
      'else {await click("list");await click("open")}',
      'if(!IMP.length)throw Error(panel.querySelector("summary").textContent);',
      'const done=await impTrOne(IMP[0],0,1,Date.now());await import26.save();',
      'return {done,calls:window.calls,record:window.record,body:IMP[0].body,local:Object.keys(localStorage).filter(k=>k.startsWith("itr:"))};',
      '};'
    ].join('\n')});
    const result=await p.evaluate(()=>window.setupVolume());
    await ctx.close();return result;
  };
  const first=await machine(null);
  expect(first.done).toBe(false);
  expect(first.calls).toHaveLength(1); // dịch lần lượt nên dừng ngay sau phần đầu
  expect(first.record.payload).not.toContain('MOCK_PRIVATE');
  expect(first.local).toEqual([]);
  const second=await machine(first.record);
  expect(second.done).toBe(true);
  expect(second.calls).toHaveLength(2);
  expect(second.calls[0]).toContain('BBBB');
  expect(second.calls[1]).toContain('CCCC');
  expect(second.body).toEqual(['Bản dịch','Bản dịch','Bản dịch']);
});
