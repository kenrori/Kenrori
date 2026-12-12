/* Kenrori Admin 2.0 mobile navigation — presentation only. */
(() => {
  const app=document.querySelector("#app"), nav=document.querySelector("#nav"), tabs=document.querySelector("#tabs");
  if(!app||!nav||!tabs)return;
  const mobile=()=>matchMedia("(max-width:900px)").matches;
  const opener=document.createElement("button");
  opener.type="button";opener.id="admin-mobile-menu";opener.className="admin-mobile-menu";opener.setAttribute("aria-controls","tabs");opener.setAttribute("aria-expanded","false");
  opener.setAttribute("aria-label","Mở menu quản trị");
  opener.innerHTML='<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg><span>Danh mục</span>';
  nav.prepend(opener);
  const backdrop=document.createElement("button");backdrop.type="button";backdrop.className="admin-mobile-backdrop";backdrop.setAttribute("aria-label","Đóng menu quản trị");app.append(backdrop);
  const head=document.createElement("div");head.className="admin-mobile-drawer-head";head.innerHTML='<strong>Danh mục quản trị</strong><button type="button" class="admin-mobile-close" aria-label="Đóng menu">✕</button>';
  const search=document.createElement("div");search.className="admin-mobile-search";search.innerHTML='<label for="admin-mobile-filter">Tìm mục</label><input id="admin-mobile-filter" type="search" placeholder="Ví dụ: Bộ truyện, Cài đặt..." autocomplete="off"/><p class="admin-mobile-empty" hidden>Không tìm thấy mục phù hợp.</p>';
  tabs.prepend(search);tabs.prepend(head);
  const input=search.querySelector("input"),empty=search.querySelector(".admin-mobile-empty");
  const fold=x=>String(x||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").toLocaleLowerCase("vi").trim();
  function reset(){
    input.value="";empty.hidden=true;
    tabs.querySelectorAll(".admin-mobile-filtered").forEach(el=>el.classList.remove("admin-mobile-filtered"));
  }
  function filter(){
    const q=fold(input.value);let count=0,group=null,items=[];
    const finish=()=>{if(group)group.classList.toggle("admin-mobile-filtered",!!q&&!items.some(el=>!el.hidden&&!el.classList.contains("admin-mobile-filtered")))};
    for(const el of tabs.children){
      if(el.classList.contains("tg")){finish();group=el;items=[];continue}
      if(!el.matches("button[data-k]"))continue;
      const match=fold(el.textContent).includes(q);
      el.classList.toggle("admin-mobile-filtered",!!q&&!match);
      if(!el.hidden&&!el.classList.contains("admin-mobile-filtered"))count++;
      items.push(el);
    }
    finish();empty.hidden=!q||count>0;
  }
  function open(){
    if(!mobile()||app.hidden)return;
    app.classList.add("admin-mobile-open");opener.setAttribute("aria-expanded","true");opener.setAttribute("aria-label","Đóng menu quản trị");
    requestAnimationFrame(()=>{ if(app.classList.contains("admin-mobile-open") && mobile()) input.focus({preventScroll:true}) });
  }
  function close(focus=false){
    const had=app.classList.contains("admin-mobile-open");
    app.classList.remove("admin-mobile-open");opener.setAttribute("aria-expanded","false");opener.setAttribute("aria-label","Mở menu quản trị");
    reset();if(focus&&had&&mobile())opener.focus({preventScroll:true});
  }
  opener.addEventListener("click",()=>app.classList.contains("admin-mobile-open")?close(true):open());
  backdrop.addEventListener("click",()=>close(true));
  head.querySelector("button").addEventListener("click",()=>close(true));
  tabs.addEventListener("click",e=>{if(e.target.closest("button[data-k]"))close()});
  input.addEventListener("input",filter);
  input.addEventListener("keydown",e=>{
    if(e.key==="Escape"){if(input.value){reset();e.stopPropagation()}else close(true);e.preventDefault()}
  });
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape"&&app.classList.contains("admin-mobile-open")){close(true);e.preventDefault()}
  });
  matchMedia("(max-width:900px)").addEventListener("change",e=>{if(!e.matches)close()});
  const observer=new MutationObserver(()=>{if(app.hidden&&app.classList.contains("admin-mobile-open"))close()});
  observer.observe(app,{attributes:true,attributeFilter:["hidden"]});
})();