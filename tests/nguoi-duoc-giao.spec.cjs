// Người được giao truyện vào trang quản trị bằng tài khoản web: có thêm dòng "Biên tập N bộ: tên", dòng này không được đẩy trang rộng hơn màn hình
const {test,expect}=require("@playwright/test");
const NAME="Nguyễn Trần Thảo Nguyên Nhóm Dịch Thử AB"; // 40 ký tự, dài nhất mà trang Hồ sơ cho đặt
const ser=(slug,title)=>({slug,title,format:"Light Novel",cover:"",desc:"",genres:[],chapters:[1,2,3].map(n=>({t:`Chương ${n}: Một cái tên chương thử khá dài để xem có tràn khung hay không`,file:`content/${slug}/${n}.txt`,vol:"Tập 1",date:"2026-12-01",words:1200}))});
const DATA={novels:[ser("bo-thu","Bộ truyện thử có cái tên rất là dài để xem dòng có tự xuống hàng không"),ser("bo-khac","Bộ không được giao")],manga:[],tips:[],links:[],videos:[],projects:[],site:{},rev:1};
async function open(page,width,name=NAME){
  page.errs=[];page.on("pageerror",e=>{if(!/^ResizeObserver loop/.test(e.message))page.errs.push(e.message)});page.on("dialog",d=>d.accept());await page.setViewportSize({width,height:800});
  await page.route("**/*",r=>{const u=new URL(r.request().url());if(u.origin!=="http://127.0.0.1:8080")return r.abort();if(u.pathname!=="/fake-gh")return r.continue();
    const b=r.request().postDataJSON();if(b.a!=="get")return r.fulfill({status:403,json:{message:"không ghi trong kiểm thử"}});const p=decodeURIComponent(b.p),t=/data\.json/.test(p)?JSON.stringify(DATA):/content\//.test(p)?"Đoạn văn thử thứ nhất.\n\nĐoạn văn thử thứ hai.":null;
    if(t==null)return r.fulfill({status:404,json:{message:"Not Found"}});return /raw/.test(b.h||"")?r.fulfill({body:t,contentType:"text/plain; charset=utf-8"}):r.fulfill({json:{sha:"x",encoding:"base64",content:Buffer.from(t).toString("base64")}})});
  await page.goto("/admin.html",{waitUntil:"domcontentloaded"});
  await page.evaluate(async who=>{sessionPin="123456";await connect({acct:true,uid:"u1",u:"a",r:"b",b:"main",sb:{auth:{getSession:async()=>({data:{session:{access_token:"x"}}})}},fn:"/fake-gh",key:"",who,only:new Set(["bo-thu"])})},name);
  await expect(page.locator("#who")).toContainText("Biên tập 1 bộ");
}
// Trang không rộng hơn màn hình, và phần tử nêu ra nằm gọn trong màn hình
const inside=(page,sel)=>page.evaluate(sel=>{const V=innerWidth,r=document.querySelector(sel).getBoundingClientRect();return {page:document.documentElement.scrollWidth<=V+1,box:r.width>0&&r.left>=-1&&r.right<=V+1}},sel);
const ok={page:true,box:true};

for(const w of [320,390,900,1280]) test(`Sửa truyện được giao không tràn khung ở ${w}px`,async({page})=>{
  await open(page,w);await page.setViewportSize({width:w,height:800});
  for(const s of ["#who","#l_out"])expect(await inside(page,s),s).toEqual(ok);
  expect(await page.evaluate(()=>{const n=document.querySelector("#nav");return n.scrollWidth-n.clientWidth}),"thanh bên không có thanh cuộn ngang").toBeLessThanOrEqual(1);
  await page.evaluate(()=>wsOpen("novels",0));await expect(page.locator("#ws_one")).toBeVisible();expect(await inside(page,"#ws_list")).toEqual(ok);
  await page.locator("#ws_list [data-wed]").first().evaluate(b=>b.click());await expect(page.locator("#p-edit")).toHaveClass(/\bon\b/);await expect(page.locator("#e_text")).toHaveValue(/Đoạn văn thử/);expect(await inside(page,"#e_text")).toEqual(ok);
  await page.locator("#e_pv").evaluate(b=>b.click());await expect(page.locator("#pvw")).toBeVisible();expect(await inside(page,"#pvw .pvb")).toEqual(ok);
  await page.evaluate(()=>{document.querySelector("#pvw").hidden=true;document.querySelector("#aichip").click()});await expect(page.locator("#aiw")).toBeVisible();expect(await inside(page,"#aiw .aiwb")).toEqual(ok);
  expect(page.errs).toEqual([]);
});
test("Chỉ thấy bộ được giao",async({page})=>{
  await open(page,390,"An");await page.evaluate(()=>document.querySelector('#tabs [data-k="ws"]').click());
  await expect(page.locator("#ws_grid")).toContainText("Bộ truyện thử");await expect(page.locator("#ws_grid")).not.toContainText("Bộ không được giao");await expect(page.locator("#ws_new")).toBeHidden();
});
