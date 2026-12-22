// Giao diện Dịch truyện: xếp lại các ô của dich.js thành bàn làm việc và bảng Cài đặt.
// Ô nhập, nút và cách xử lý vẫn nằm trong dich.js. Ba bước dùng chung ô gốc, ô dịch và bộ rà soát.
window.KTranslator = function(root, api) {
  const $ = s => root.querySelector(s);
  const input = $("#kd_in"), output = $("#kd_out"), grid = $(".tdxg"), book = $("#kd_bk");
  const editor = $("#kd_rvw"), tabs = $(".tdx-tabs");
  const node = (tag, cls, text) => {
    const e = document.createElement(tag);
    e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  function button(label, handler) {
    const b = node("button","btn",label);
    b.type = "button"; b.onclick = handler; return b;
  }
  const svg = d => '<svg class="ktr-i" viewBox="0 0 24 24" aria-hidden="true">'+d+'</svg>';
  const ICON = {
    back:'<path d="m15 6-6 6 6 6"/>', next:'<path d="m9 6 6 6-6 6"/>', close:'<path d="M6 6l12 12M18 6 6 18"/>',
    set:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>',
    plus:'<path d="M12 5v14M5 12h14"/>', more:'<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>',
    key:'<circle cx="8" cy="15" r="4"/><path d="m11 12 8-8M16 7l3 3"/>', name:'<path d="M5 4h11l3 3v13H5zM9 10h6M9 14h6"/>'
  };
  const html = (tag, cls, text) => { const e = node(tag, cls); e.innerHTML = text; return e };
  // Lấy phần bên trong một mục gấp ra ngoài, bỏ dòng tiêu đề
  const unwrap = (box, into) => { for (const child of [...box.childNodes]) if (child.nodeName !== "SUMMARY") into.append(child); box.remove() };
  root.classList.add("ktr");

  /* ----- Đầu trang ----- */
  $(".tdxh").remove();
  const top = html("header","ktr-top",
    '<div class="ktr-h"><a class="ktr-back" href="#cong-cu">'+svg(ICON.back)+'<span>Công cụ</span></a><h1>Dịch truyện</h1>'+
    '<p>Dán một chương hoặc nhập cả tập. AI dịch sang tiếng Việt, bạn sửa và duyệt từng đoạn.</p></div>'+
    '<div class="ktr-chips"><button type="button" class="ktr-chip ktr-ai" data-kd-open="key"><i></i><span></span></button>'+
    '<button type="button" class="ktr-chip ktr-nm" data-kd-open="names">'+svg(ICON.name)+'<span>Tên riêng</span><b class="ktr-nc"></b></button>'+
    '<button type="button" class="ktr-chip ktr-st" data-kd-open="style" aria-label="Cài đặt dịch">'+svg(ICON.set)+'<span>Cài đặt</span></button></div>');
  const bar = $("#kd_pjw"); bar.className = "ktr-bar";
  $("#kd_pjx").prepend($("#kd_pjm"));
  for (const [id,icon,text] of [["#kd_pjn",ICON.plus,"Dự án mới"],["#kd_pjq",ICON.more,"Quản lý"]]) { $(id).innerHTML = svg(icon)+"<span>"+text+"</span>"; $(id).setAttribute("aria-label",text) }
  $(".tdxpjs").firstChild.replaceWith(node("span","","Đang dịch bộ"));

  /* ----- Bảng Cài đặt: mở cạnh màn hình trên máy tính, kéo từ dưới lên trên điện thoại ----- */
  const drawer = html("dialog","ktr-dr",'<div class="ktr-drh"><h2 id="ktr-drt">Cài đặt dịch</h2><button type="button" class="ktr-x" aria-label="Đóng cài đặt">'+svg(ICON.close)+'</button></div><div class="ktr-drn" role="tablist" aria-label="Nhóm cài đặt"></div>');
  drawer.setAttribute("aria-labelledby","ktr-drt");
  root.append(drawer);
  const panels = new Map();
  for (const [id,label] of [["key","Khóa AI"],["style","Văn phong"],["names","Tên riêng"],["memory","Bộ nhớ"],["log","Nhật ký"]]) {
    const tab = button(label,()=>select(id)), panel = node("section","ktr-p");
    tab.className = ""; tab.id = "ktr-t-"+id; tab.setAttribute("role","tab"); tab.setAttribute("aria-controls","ktr-p-"+id);
    panel.id = "ktr-p-"+id; panel.setAttribute("role","tabpanel"); panel.setAttribute("aria-labelledby",tab.id);
    drawer.children[1].append(tab); drawer.append(panel); panels.set(id,{tab,panel});
  }
  const panel = id => panels.get(id).panel;
  const engine = $("#kd_eng"), memory = $(".kt26"), quality = $(".kq25");
  {
    const p = panel("key"), engineRow = engine.closest("label"); engineRow.className = "ktr-f"; engineRow.hidden = engine.options.length < 2;
    p.append(engineRow, html("p","ktr-ks",'Khóa đang dùng: ')); p.lastChild.append($("#kd_ks")); unwrap($("#kd_set"),p);
    $("#kd_how").after($("#kd_key").closest("label")); // đọc cách lấy khóa rồi mới tới ô dán
    const s = panel("style"), advanced = $(".tdx-advanced"), pair = node("div","ktr-g");
    for (const label of advanced.querySelectorAll("label")) pair.append(label);
    s.append(pair,$("#kd_style").closest("label")); advanced.remove();
    if (quality) { quality.firstChild.open = true; s.append(quality) }
    const n = panel("names"); n.append(html("p","ktr-ks","Đang có: ")); n.lastChild.append($("#kd_glc")); unwrap($("#kd_gl").closest("details"),n);
    if (memory) {
      const rows = memory.querySelectorAll(":scope > .ktrow");
      [["Kho đồng bộ",memory.children[1]],["AI đọc truyện để nhớ",rows[1]],["Ghi chú từng chương",rows[2]],["Tệp EPUB gốc",rows[3]]].forEach(([text,at])=>at?.before(node("h3","",text)));
      panel("memory").append(memory);
    } else panels.get("memory").tab.hidden = true;
    panel("log").append(html("p","ktr-ks","Lỗi dịch trong lần mở trang này, dùng khi cần báo lỗi.")); unwrap($("[data-kd-log]").closest("details"),panel("log"));
  }
  const wide = matchMedia("(min-width:1100px)"), phone = matchMedia("(max-width:760px)");
  let opener;
  function select(id) {
    for (const [key,{tab,panel}] of panels) {
      const on = key === id; panel.hidden = !on; tab.setAttribute("aria-selected",String(on)); tab.tabIndex = on ? 0 : -1;
    }
    if (id === "memory" && memory) memory.open = true;
    const t = panels.get(id).tab, list = t.parentNode;
    list.scrollLeft = t.offsetLeft - list.offsetLeft - 16;
  }
  function openSettings(id) {
    select(id);
    if (drawer.open) return;
    opener = document.activeElement;
    // Máy tính không khóa trang phía sau, để vừa đọc bản gốc vừa thêm tên riêng
    if (wide.matches || !drawer.showModal) drawer.show?.(); else drawer.showModal();
  }
  function closeSettings() { if (drawer.open) drawer.close() }
  drawer.onclose = () => { if (opener?.isConnected && (document.activeElement === document.body || drawer.contains(document.activeElement))) opener.focus({preventScroll:true}); opener = null };
  drawer.querySelector(".ktr-x").onclick = closeSettings;
  drawer.addEventListener("click",e=>{ if (e.target === drawer) closeSettings() });
  drawer.children[1].onkeydown = e => {
    const tabs = [...e.currentTarget.children].filter(t=>!t.hidden), step = {ArrowRight:1,ArrowLeft:-1}[e.key];
    if (!step) return;
    e.preventDefault();
    const t = tabs[(tabs.indexOf(document.activeElement)+step+tabs.length)%tabs.length]; t.click(); t.focus();
  };
  root.addEventListener("keydown",e=>{ if (e.key === "Escape" && drawer.open) { e.preventDefault(); closeSettings() } });
  root.addEventListener("click",e=>{
    const b = e.target.closest("[data-kd-open]"); if (!b) return;
    if (drawer.open && panels.get(b.dataset.kdOpen).tab.getAttribute("aria-selected") === "true") closeSettings(); else openSettings(b.dataset.kdOpen);
  });

  /* ----- Chưa có khóa AI ----- */
  const keyCard = html("section","ktr-key",svg(ICON.key)+'<div><b>Cần khóa AI để bắt đầu dịch</b><p>Gemini có gói miễn phí, chỉ cần tài khoản Google. Khóa nằm trên trình duyệt của bạn, web không thấy khóa.</p></div>'+
    '<div class="ktr-kb"><button type="button" class="btn pri" data-kd-open="key">Cài khóa AI</button></div>');
  if (api.fast) keyCard.lastChild.append(button("Dịch nhanh trên máy",()=>{ engine.value = "fast"; engine.dispatchEvent(new Event("change",{bubbles:true})); input.focus() }));
  const chipAI = top.querySelector(".ktr-ai"), namesTotal = root.getElementsByClassName("ktr-nc");
  function status() {
    const fast = engine.value === "fast", name = api.provider();
    chipAI.dataset.s = fast || name ? "ok" : "no";
    chipAI.lastChild.textContent = fast ? "Dịch trên máy" : name || "Chưa có khóa AI";
    chipAI.setAttribute("aria-label",(fast ? "Đang dịch nhanh trên máy" : name ? "Đang dùng "+name : "Chưa có khóa AI")+", mở cài đặt AI");
    keyCard.hidden = fast || !!name;
    for (const b of namesTotal) b.textContent = parseInt($("#kd_glc").textContent) || "";
  }
  engine.addEventListener("change",status);
  const watch = new MutationObserver(status);
  for (const id of ["#kd_ks","#kd_glc"]) watch.observe($(id),{childList:true,characterData:true,subtree:true});

  /* ----- Bàn dịch: một khung, hai trang ----- */
  const nav = node("div","ktr-nav");
  nav.setAttribute("role","group"); nav.setAttribute("aria-label","Các bước");
  bar.querySelector(".tdxpjr").after(nav);
  const workspace = node("div","ktr-work"), area = node("div","ktr-area");
  const check = node("section","ktr-check");
  const chapter = node("details","ktr-book");
  chapter.append(node("summary","","Mục lục và dịch cả tập"),book);
  const progress = node("small","");
  chapter.firstChild.append(" ",progress);
  // Danh sách chương nằm trên ô chữ khi dùng điện thoại: chọn xong thì đưa tới chương đó
  book.addEventListener("click",e=>{ if (phone.matches && !locked && e.target.closest("[data-v]")) chap.scrollIntoView({block:"start"}) });
  const chap = node("div","ktr-chap"), title = node("strong","ktr-title");
  const jump = step => { if (!locked) book.querySelector('[data-v="'+(api.context().index+step)+'"]')?.click() };
  const before = button("",()=>jump(-1)), after = button("",()=>jump(1));
  before.innerHTML = svg(ICON.back); after.innerHTML = svg(ICON.next);
  before.setAttribute("aria-label","Chương trước"); after.setAttribute("aria-label","Chương sau");
  chap.append(before,title,after);

  const [left,right] = grid.children, spare = node("div","");
  spare.hidden = true;
  {
    const lang = $("#kd_src"), row = lang.closest(".tdxo"), h = left.querySelector(".tdxch"), act = left.querySelector(".tdxa"), foot = node("div","ktr-ft"), opt = node("div","ktr-op"), note = node("div","ktr-nt");
    lang.setAttribute("aria-label","Ngôn ngữ gốc"); if (!phone.matches) lang.options[0].textContent = "Tự nhận ngôn ngữ";
    h.firstChild.after(lang); row.remove();
    const names = html("button","btn ktr-hn",'<span>Tên riêng</span><b class="ktr-nc"></b>'); // lối tắt trên điện thoại
    names.type = "button"; names.dataset.kdOpen = "names"; h.lastChild.prepend(names);
    act.classList.add("ktr-ac"); opt.append($("#kd_rev").closest("label"),$("#kd_tmx").closest("label"),act.querySelector(".tdxkb"));
    note.append($("#kd_est"),$("#kd_fm")); foot.append(opt,note,act); left.append(foot);
  }
  const count = node("small","ktr-n"), stop = button("Dừng",()=>$("#kd_stop").click());
  stop.hidden = true; stop.classList.add("ktr-stop");
  {
    const h = right.querySelector(".tdxch"), act = right.querySelector(".tdxa"), foot = node("div","ktr-ft"), note = node("div","ktr-nt"), tools = node("span","tdxchr");
    note.append($("#kd_p")); tools.append($("#kd_vcb")); h.append(count,tools); act.classList.add("ktr-ac"); act.prepend(stop);
    spare.append($("#kd_rvb"),$("#kd_sbsb"),$("#kd_sbs")); foot.append(note,act); right.append(foot);
  }
  // Xóa nhầm vẫn lấy lại được cho tới khi gõ hoặc mở nội dung khác
  const clear = $("#kd_clr"), wipe = clear.onclick; let wiped = null;
  const forget = () => { if (wiped) { wiped = null; clear.textContent = "Xóa" } };
  clear.onclick = () => {
    if (wiped) { const w = wiped; forget(); input.value = w[0]; output.value = w[1]; for (const f of [input,output]) f.dispatchEvent(new Event("input",{bubbles:true})); return }
    const w = [input.value,output.value]; wipe();
    if (w.join("").trim()) { wiped = w; clear.textContent = "Hoàn tác xóa" }
  };
  for (const f of [input,output]) f.addEventListener("input",forget);

  const source = node("details","ktr-source");
  source.append(node("summary","","Đối chiếu bản gốc"),node("div",""));
  const report = quality?.lastElementChild; // cảnh báo sau khi dịch luôn hiện dưới bản dịch
  if (report) report.className = "ktr-report";
  const main = node("div","ktr-main");
  area.append(chap,tabs,$("#kd_failure"),main,editor,check);
  main.append(grid,$("#kd_vc"),source);
  if (report) grid.after(report);
  workspace.append(chapter,area);
  root.replaceChildren(top,bar,keyCard,workspace,spare,drawer);
  let mode = "translate", filter = 0, locked = false, previous, page = 0;
  const buttons = new Map();
  [["translate","Dịch"],["edit","Biên tập"],["check","Duyệt"]].forEach(([id,label],i)=>{
    const b = button("",()=>switchTo(id)); b.append(node("i","",i+1),label); nav.append(b); buttons.set(id,b);
  });
  const modes = () => {
    for (const [id,b] of buttons) {
      b.setAttribute("aria-pressed",String(id === mode));
      b.disabled = locked && id !== mode;
    }
  };
  function switchTo(id) {
    if (locked && id !== mode) return;
    mode = root.dataset.mode = id;
    stats();
    modes();
    check.hidden = id !== "check";
    editor.hidden = id !== "edit";
    source.hidden = id !== "edit";
    if (id === "edit") {
      api.selectMobileTab("result");
      api.review.open(true,false);
      source.lastChild.textContent = input.value || "Chưa có bản gốc.";
    } else if (api.review.on) api.review.open(false,false);
    if (id === "check") draw();
    $("#kd_rvb").setAttribute("aria-expanded",String(id === "edit"));
    $("#kd_sbsb").setAttribute("aria-expanded",String(id === "check"));
  }
  $("#kd_rvb").onclick = () => switchTo("edit");
  $("#kd_sbsb").onclick = () => switchTo("check");
  check.id = "ktr-check"; $("#kd_sbsb").setAttribute("aria-controls",check.id);
  // Approvals are session-only. Invalidate when either side changes.
  const approvals = new WeakMap();
  let scratch = {}, accepted = new Map();
  function sync() {
    const c = api.context(), current = c.book?.chapters[c.index];
    const changed = !previous || c.book !== previous.book || c.index !== previous.index || c.project !== previous.project;
    const newBook = previous?.book !== c.book;
    if (changed) {
      if (previous && previous.project !== c.project) scratch = {};
      previous = c; forget();
      const key = current || scratch;
      if (!approvals.has(key)) approvals.set(key,new Map());
      accepted = approvals.get(key);
      filter = page = 0;
      api.review.reset();
      if (mode === "edit") source.lastChild.textContent = input.value;
    }
    chapter.hidden = !c.book;
    workspace.classList.toggle("has-book",!!c.book);
    const done = c.book ? c.book.chapters.filter(x=>x.out).length : 0;
    if (c.book) progress.textContent = done+"/"+c.book.chapters.length;
    if (c.book && newBook) chapter.open = !phone.matches || !done;
    title.textContent = current ? current.tt || current.t : c.book?.title || "";
    chap.hidden = !c.book;
    before.disabled = !c.book || c.index <= 0; after.disabled = !c.book || c.index >= c.book.chapters.length-1;
    status();
    if (mode === "check" && changed) draw();
  }
  const size = 40;
  function draw() {
    const p = api.paras(input.value), q = api.paras(output.value);
    const lang = api.language(), count = Math.max(p.length,q.length);
    check.replaceChildren();
    if (!count) {
      check.append(node("p","tdxl","Hãy nhập bản gốc hoặc bản dịch ở bước Dịch."));
      return;
    }
    const mismatch = p.length !== q.length;
    const flags = [], rows = [];
    let reviewed = 0, issues = 0;
    for (let i=0;i<count;i++) {
      const pair = accepted.get(i);
      if (pair && (pair[0] !== p[i] || pair[1] !== q[i])) accepted.delete(i);
      const ok = accepted.has(i);
      const flag = api.issue(p[i] || "",q[i] || "",lang);
      flags.push(flag);
      if (ok) reviewed++;
      else if (flag) issues++;
      if (!filter || (filter === 1 && !ok && flag) || (filter === 2 && ok) || (filter === 3 && !ok)) rows.push(i);
    }
    const bar = node("div","ktr-filters");
    ["Tất cả · "+count,"Cảnh báo · "+issues,"Đã duyệt · "+reviewed,"Chưa duyệt · "+(count-reviewed)].forEach((label,i)=>{
      const b=button(label,()=>{filter=i;page=0;draw()});
      b.setAttribute("aria-pressed",String(i===filter)); bar.append(b);
    });
    const progress = node("progress","");
    progress.max = count; progress.value = reviewed; progress.setAttribute("aria-label","Tiến độ duyệt");
    check.append(bar,progress,node("p","tdxl",mismatch ?
      "Lệch số đoạn ("+p.length+" gốc, "+q.length+" dịch). Kiểm tra xuống dòng ở bước Dịch trước khi duyệt." :
      "Dấu duyệt chỉ lưu trong phiên này. Cảnh báo tự động chỉ để tham khảo."));
    page=Math.max(0,Math.min(page,Math.ceil(rows.length/size)-1));
    if (!rows.length) check.append(node("p","","Không có đoạn phù hợp."));
    if (rows.length>size) {
      const pages=node("div","ktr-filters");
      const prev=button("‹ Trước",()=>{page--;draw()}), next=button("Sau ›",()=>{page++;draw()});
      prev.disabled=!page; next.disabled=(page+1)*size>=rows.length;
      pages.append(prev,node("span","",String(page+1)+" / "+Math.ceil(rows.length/size)),next);
      check.append(pages);
    }
    const lines=output.value.split("\n"), offsets=[];
    lines.forEach((line,i)=>{if(line.trim())offsets.push(i)});
    for (const i of rows.slice(page*size,(page+1)*size)) {
      const row=node("div","ktr-row");
      const field=node("textarea",""), tools=node("div","ktr-tools");
      field.value=q[i] || ""; field.rows=Math.min(10,Math.max(1,Math.ceil(field.value.length/40)));
      field.setAttribute("aria-label","Bản dịch đoạn "+(i+1));
      field.disabled=mismatch || locked;
      const badge=node("small","tdxl");
      const approve=button("",()=>{
        if (accepted.has(i)) accepted.delete(i);
        else accepted.set(i,[p[i],q[i]]);
        draw();
      });
      function status() {
        const ok=accepted.has(i);
        badge.textContent=ok?"✓ Đã duyệt":flags[i]||"Chưa duyệt";
        row.classList.toggle("warn",!!flags[i]&&!ok);
        approve.textContent=ok?"Hủy duyệt":"Duyệt";
        approve.disabled=mismatch || locked;
      }
      status();
      field.onblur=()=>{ if (!field.value.trim()) field.value=q[i] };
      field.oninput=()=>{
        const v=field.value.replace(/\n+/g," ");
        if (!v.trim()) return;
        if (field.value!==v) field.value=v;
        lines[offsets[i]]=v; q[i]=v.trim();
        if (accepted.delete(i)) reviewed--;
        else if (flags[i]) issues--;
        flags[i]=api.issue(p[i],q[i],lang);
        if (flags[i]) issues++;
        progress.value=reviewed;
        bar.children[1].textContent="Cảnh báo · "+issues;
        bar.children[2].textContent="Đã duyệt · "+reviewed;
        bar.children[3].textContent="Chưa duyệt · "+(count-reviewed);
        output.value=lines.join("\n");
        output.dispatchEvent(new Event("input",{bubbles:true}));
        status();
      };

      tools.append(badge,approve);
      row.append(node("small","tdxl",String(i+1)),node("div","ktr-original",p[i] || "—"),field,tools);
      check.append(row);
    }
  }
  function stats() {
    const n=output.value.trim().length;
    count.textContent=n?n.toLocaleString("vi-VN")+" ký tự":"";
  }
  output.addEventListener("input",stats);
  input.addEventListener("input",()=>{api.review.reset(); accepted.clear()});
  stats(); select("key"); status(); switchTo("translate");
  return {
    needKey() { openSettings("key") },
    reset() { accepted.clear(); api.review.reset(); stats() },
    translate() { switchTo("translate") },
    sync() { sync(); stats() },
    closed() { if(mode==="edit")switchTo("translate") },
    busy(on) {
      locked=on; modes();
      $("#kd_go").textContent = on ? "Đang dịch..." : "Dịch";
      if (on && mode === "translate") {
        api.selectMobileTab("result");
        if (phone.matches && tabs.getBoundingClientRect().top < 60) tabs.scrollIntoView({block:"start"}); // bấm Dịch từ cuối ô gốc vẫn thấy bản dịch từ đầu
      }
      stop.hidden=!on || mode!=="translate";
      $("#kd_rvb").disabled=on;
      $("#kd_sbsb").disabled=on;
      editor.querySelector('[data-r="x"]').disabled=on;
      book.inert=on;
      if (!on) { stats(); if(mode==="check")draw() }
    }
  };
};
