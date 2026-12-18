const {test,expect}=require('@playwright/test');
test('Hai máy · khôi phục, giữ khóa và chặn ghi đè phiên cũ',async({page})=>{
 await page.goto('/');
 await page.setContent('<main></main>');
 await page.addScriptTag({path:'js/story.js'});
 page.on('dialog',d=>d.accept());
 await page.evaluate(()=>{
   let row;
   const db={auth:{getSession:async()=>({data:{session:{user:{id:'a'}}}})},from:()=>{
     let value,revision;
     const q={insert(v){value=v;return q},update(v){value=v;return q},select(){return q},eq(k,v){if(k==='revision')revision=v;return q},
       like(){return q},order:async()=>({data:[row]}),single:async()=>({data:row}),
       maybeSingle:async()=>{if(row&&row.revision!==revision)return {data:null};row=value;return {data:row}}};
     return q;
   }};
   window.units=[];
   for(let i=0;i<2;i++){
     const el=document.createElement('div');document.querySelector('main').append(el);
     let s='bản nháp';
     units.push(K26.mount(el,{kind:'test',scope:()=>'book',client:async()=>db,busy:()=>false,
       chapters:()=>[{title:'Chương 1',read:()=>'Original'}],ai:async()=>'Ai gọi Shunta là anh',snapshot:()=>s,restore:x=>{window.restored=x}}));
     el.previousSibling.open=true;
   }
 });
 const a=page.locator('.kt26').first(),b=page.locator('.kt26').last();
 const click=(el,k)=>el.locator('[data-a="'+k+'"]').click();
 await click(a,'read');await expect(a.locator('textarea').last()).toHaveValue(/Shunta/);
 await a.locator('input[type=checkbox]').check();await click(a,'create');
 await expect(a.locator('summary')).toContainText('Đã lưu');
 await click(b,'list');await click(b,'open');
 await expect(b.locator('summary')).toContainText('Đã mở');
 expect(await page.evaluate(()=>window.restored)).toBe('bản nháp');
 await expect(b.locator('textarea').last()).toBeDisabled();
 await click(b,'save');await expect(b.locator('summary')).toContainText('Đã lưu');
 await click(a,'save');await expect(a.locator('summary')).toContainText('máy khác');
});
