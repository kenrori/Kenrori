/* Kenrori Admin 2.0 desktop-only enhancements. No persistence or API changes. */
(() => {
  const tabs=document.querySelector("#tabs"),app=document.querySelector("#app"),title=document.querySelector("#ptitle");
  if (!tabs || !app || !title) return;
  const desktop=()=>matchMedia("(min-width:901px)").matches;
  const finder=document.createElement("div"); finder.className="admin-nav-search";
  finder.innerHTML='<label for="admin-menu-search">Tìm chức năng</label><div class="admin-search-box"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/></svg><input id="admin-menu-search" type="search" placeholder="Tìm mục quản trị..." autocomplete="off" aria-label="Tìm chức năng quản trị"><kbd>Ctrl K</kbd></div><p class="admin-search-empty" hidden>Không có chức năng phù hợp.</p>';
  tabs.before(finder);
  const input=finder.querySelector("input"), empty=finder.querySelector(".admin-search-empty");
  const fold=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").toLocaleLowerCase("vi").trim();
  function filter() {
    const q=fold(input.value);let count=0,group=null,buttons=[];
    const finish=()=>{if(group)group.classList.toggle("admin-search-filtered",!!q&&!buttons.some(b=>!b.hidden&&!b.classList.contains("admin-search-filtered")))};
    for(const el of tabs.children){
      if(el.classList.contains("tg")){finish();group=el;buttons=[];continue}
      if(!el.matches("button[data-k]"))continue;
      el.classList.toggle("admin-search-filtered",!!q&&!fold(el.textContent).includes(q));
      if(!el.hidden&&!el.classList.contains("admin-search-filtered"))count++;
      buttons.push(el);
    }
    finish();empty.hidden=!q||count>0;
  }
  input.addEventListener("input",filter);
  input.addEventListener("keydown",e=>{
    if(e.key==="Escape"){input.value="";filter();input.blur();e.preventDefault()}
    if(e.key==="Enter"){
      const b=[...tabs.querySelectorAll("button[data-k]")].find(x=>!x.hidden&&!x.classList.contains("admin-search-filtered"));
      if(b){b.click();input.value="";filter();input.blur();e.preventDefault()}
    }
  });
  document.addEventListener("keydown",e=>{
    if(desktop()&&!app.hidden&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){
      e.preventDefault();input.focus();input.select()
    }
  });
  tabs.addEventListener("click",e=>{if(e.target.closest("button[data-k]")&&input.value){input.value="";filter()}});
  const heading=title.parentElement;heading.classList.add("admin-page-heading");
  const eyebrow=document.createElement("span");eyebrow.className="admin-overline";eyebrow.textContent="KENRORI / QUẢN TRỊ";heading.insertBefore(eyebrow,title);
  const lead=document.createElement("p");lead.className="admin-page-lead";heading.append(lead);
  const descriptions={dash:"Theo dõi nội dung và công việc xuất bản.",ws:"Tìm bộ truyện, cập nhật chương và ảnh bìa.",dich:"Dịch nhanh với bảng tên và cấu hình AI.",hist:"Dung lượng, sao lưu và lịch sử thay đổi.",site:"Cài đặt tính năng và kết nối.",man:"Quản lý các nội dung đã xuất bản."};
  function syncHeading(){const k=[...tabs.querySelectorAll("button[data-k]")].find(b=>b.classList.contains("on"))?.dataset.k;lead.textContent=descriptions[k]||"Quản lý nội dung Kenrori."}
  new MutationObserver(syncHeading).observe(tabs,{attributes:true,attributeFilter:["class"],subtree:true});syncHeading();
  const dash=document.querySelector("#p-dash");
  if(dash){
    const intro=document.createElement("div");intro.className="admin-dashboard-intro";
    intro.innerHTML='<div><span class="admin-overline">BẢNG ĐIỀU KHIỂN</span><h3>Không gian quản trị nội dung</h3><p>Truy cập nhanh công việc xuất bản, bản nháp và tình trạng kho truyện.</p></div><button class="sec" type="button">Mở thư viện truyện →</button>';
    dash.querySelector("#dash")?.before(intro);
    intro.querySelector("button").addEventListener("click",()=>tabs.querySelector('[data-k="ws"]')?.click());
  }
})();