const {test,expect}=require("./khung.cjs");
test("3.1 · xem trước đúng thứ tự, khôi phục hồ sơ và xóa ngữ cảnh khi đổi dự án",async({page})=>{
 await page.goto("/");
 await page.setContent("<main></main>");
 await page.addScriptTag({path:"js/story.js"});
 page.on("dialog",d=>d.accept());
 await page.evaluate(()=>{
   let row;
   const db={auth:{getSession:async()=>({data:{session:{user:{id:"a"}}}})},from:()=>{
     const q={insert(v){row=v;return q},select(){return q},eq(){return q},like(){return q},order:async()=>({data:[row]}),single:async()=>({data:row}),maybeSingle:async()=>({data:row})};return q;
   }};
   window.calls=0;window.scope="A";window.units=[];
   for(let i=0;i<2;i++){
     const anchor=document.createElement("div");document.querySelector("main").append(anchor);
     units.push(K26.mount(anchor,{kind:"reader",scope:()=>window.scope,client:async()=>db,busy:()=>false,
      current:()=>({text:"Ai",title:"Mở đầu",index:1}),
      chapters:()=>[0,1,2].map(n=>({title:"Mở đầu",read:()=>"Chương "+n})),
      ai:async()=>["Nhà cũ","Hiện tại","Bí mật tương lai"][calls++],snapshot:()=>({}),restore:()=>{}}));
     anchor.previousSibling.open=true;
   }
 });
 const a=page.locator(".kt26").first(),b=page.locator(".kt26").last();
 await a.locator("textarea").first().fill("Ai gọi Shunta là anh");
 await a.locator('[data-a="read"]').click();
 await expect(a.locator("small").first()).toContainText("3 chương");
 await a.locator('[data-a="create"]').click();
 await expect(a.locator("summary").first()).toContainText("Đã lưu");
 await b.locator('[data-a="list"]').click();
 await b.locator('[data-a="open"]').click();
 await expect(b.locator("summary").first()).toContainText("Đã mở");
 const preview=b.locator("details");
 await preview.locator("summary").click();
 await expect(preview).toContainText("Nhà cũ");
 await expect(preview).toContainText("Ai gọi Shunta là anh");
 await expect(preview).not.toContainText("Bí mật tương lai");
 await expect(preview).not.toContainText("Hiện tại");
 expect(await page.evaluate(()=>window.calls)).toBe(3);
 expect(await page.evaluate(()=>{window.scope="B";return units[1].prompt("Ai","Mở đầu",1)})).toBe("");
 await expect(preview).not.toHaveAttribute("open","");
});

for(const immediate of [true,false]) test("3.1 · hồ sơ đi vào yêu cầu dịch, bộ nhớ đệm phân biệt cảnh"+(immediate?" · nhập ngay":""),async({page})=>{
 await page.goto("/");
 await page.setContent('<div id="kdw"></div>');
 for(const path of ["js/story.js","js/translation-quality.js","js/translator.js","js/dich.js"])await page.addScriptTag({path});
 await page.evaluate(immediate=>{
   localStorage.setItem("kd_prov",JSON.stringify({type:"gemini",key:"mock",model:"gemini-3.5-flash-lite"}));
   localStorage.setItem("kd_set",'{"rev":false}');
   window.prompts=[];
   window.fetch=async(url,init)=>{
     const body=JSON.parse(init.body);
     prompts.push(body.systemInstruction.parts[0].text);
     const data={candidates:[{content:{parts:[{text:"Anh đến.\n\nChào."}]},finishReason:"STOP"}]};
     return new Response("data: "+JSON.stringify(data)+"\n\n",{headers:{"content-type":"text/event-stream"}});
   };
   KDICH.mount(document.querySelector("#kdw"));
   if(immediate){
     const box=document.querySelector(".kt26");
     box.open=true;
     const field=box.querySelector("textarea");
     field.value="Shunta gọi Ai là em";
     field.dispatchEvent(new Event("input",{bubbles:true}));
   }
 },immediate);
 await expect(page.locator("#kd_pj option").first()).toBeAttached();
 await page.locator('.ktr-top [data-kd-open="style"]').click();
 await page.locator("#ktr-t-memory").click();
 if(!immediate)await page.locator(".kt26 textarea").first().fill("Shunta gọi Ai là em");
 await expect(page.locator(".kt26 textarea").first()).toHaveValue("Shunta gọi Ai là em");
 await page.keyboard.press("Escape");
 const run=async text=>{
   await page.fill("#kd_in",text);
   await page.click("#kd_go");
   await expect(page.locator("#kd_go")).toBeEnabled();
   await expect(page.locator("#kd_out")).toHaveValue("Anh đến.\n\nChào.");
 };
 await run("He came.\n\nHello.");
 await run("He came.\n\nHello.");
 expect(await page.evaluate(()=>prompts.length)).toBe(1);
 expect(await page.evaluate(()=>prompts[0])).toContain("Shunta gọi Ai là em");
 await run("He arrived.\n\nHello.");
 expect(await page.evaluate(()=>prompts.length)).toBe(2);
});
