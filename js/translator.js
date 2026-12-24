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
    back:'<path d="m15 6-6 6 6 6"/>', next:'<path d="m9 6 6 6-6 6"/>', close:'<path d="M6 6l12 12M18 6 6 18"/>', plus:'<path d="M12 5v14M5 12h14"/>', more:'<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>',
    ai:'<path d="M11 3.5l1.9 5.6 5.6 1.9-5.6 1.9L11 18.5l-1.9-5.6L3.5 11l5.6-1.9z"/><path d="M18.5 15.5v5M16 18h5"/>', name:'<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10.7" r="2"/><path d="M5.9 16c.5-1.6 1.6-2.4 3.1-2.4s2.6.8 3.1 2.4M14.7 10H18M14.7 13.5H18"/>',
    set:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>', key:'<circle cx="8" cy="15" r="4"/><path d="m11 12 8-8M16 7l3 3"/>',
    trans:'<path d="M4 5h8M8 3v2M10 5c-1 4-3.5 7-6 8.5M6 9c1 2 3 3.5 5 4.5M13 21l4-9 4 9M14.5 18h5"/>', pen:'<path d="M4 20h4L19 9l-4-4L4 16zM13.3 6.7l4 4"/>', check:'<rect x="5" y="4.5" width="14" height="16" rx="2.5"/><path d="M9 4.5V3h6v1.5M8.7 13l2.3 2.3 4.4-4.6"/>', tick:'<path d="m5 12.5 4.5 4.5L19 7"/>',
    book:'<path d="M12 6.5C10 5 7 4.5 4 4.8v13c3-.3 6 .2 8 1.7 2-1.5 5-2 8-1.7v-13c-3-.3-6 .2-8 1.7zM12 6.5v13"/>', doc:'<path d="M13 3.5H6.5A1.5 1.5 0 0 0 5 5v14a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19V9.5zM13 3.5v6h6M8.5 13.5h7M8.5 16.8h5"/>', file:'<path d="M13 3.5H6.5A1.5 1.5 0 0 0 5 5v14a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19V9.5zM13 3.5v6h6M12 18v-5.5M9.5 14.8l2.5-2.4 2.5 2.4"/>',
    spell:'<path d="M3 14 6.5 4.5 10 14M4.2 11h4.6M11.5 17.5l3 3 6-7.5"/>', trash:'<path d="M4.5 6.5h15M9.5 6.5V4h5v2.5M6.5 6.5l.8 13h9.4l.8-13M10 10.5V16M14 10.5V16"/>', undo:'<path d="M8 5 4 9l4 4M4 9h10a5.5 5.5 0 0 1 0 11h-4"/>', copy:'<rect x="8.5" y="8.5" width="12" height="12" rx="2"/><path d="M15.5 8.5v-3a2 2 0 0 0-2-2h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h3"/>',
    bolt:'<path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/>', down:'<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>', stop:'<rect x="6.5" y="6.5" width="11" height="11" rx="2"/>', list:'<path d="M8.5 6h12M8.5 12h12M8.5 18h12M4 6h.01M4 12h.01M4 18h.01"/>', redo:'<path d="M20 10.5A8 8 0 0 0 5.6 7.4L4 9M4 4.5V9h4.5M4 13.5a8 8 0 0 0 14.4 3.1L20 15M20 19.5V15h-4.5"/>',
    brush:'<path d="M19.5 4.5c-5 2-9 6-10.5 9.3l1.7 1.7c3.4-1.5 7.4-5.5 8.8-11zM8.4 14.5c-2 0-3 1.3-3.2 3.2-.1 1-.6 1.6-1.6 2 3 .8 6.4.2 6.4-3.2"/>', shelf:'<path d="M4.5 4H8v16H4.5zM8 4h3.5v16H8zM13.2 5.1l3.4-.9 3.9 15-3.4.9z"/>', warn:'<path d="M12 4 21 19.5H3z"/><path d="M12 10v4.5M12 17h.01"/>', clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'
  };
  // Thêm biểu tượng vào đầu một nút có sẵn, chữ và cách bấm của nút giữ nguyên
  const deco = (at, icon) => { const e = typeof at === "string" ? $(at) : at; if (e && !e.querySelector(".ktr-i")) e.insertAdjacentHTML("afterbegin",svg(ICON[icon])); return e };
  const word = (e, text) => { e.lastChild.textContent = text };
  const html = (tag, cls, text) => { const e = node(tag, cls); e.innerHTML = text; return e };
  // Lấy phần bên trong một mục gấp ra ngoài, bỏ dòng tiêu đề
  const unwrap = (box, into) => { for (const child of [...box.childNodes]) if (child.nodeName !== "SUMMARY") into.append(child); box.remove() };
  root.classList.add("ktr");

  /* ----- Bảng điều khiển đầu trang: Seirin và tình trạng, bộ đang dịch, ba bước ----- */
  $(".tdxh").remove();
  const chip = (cls, id, icon, text) => '<button type="button" class="ktr-chip '+cls+'" data-kd-open="'+id+'" aria-label="'+text+'">'+svg(ICON[icon])+'<span>'+text+'</span>'+(id === "names" ? '<b class="ktr-nc"></b>' : "")+'</button>';
  // Chỗ đứng của Seirin: js/seirin.js dời nhân vật ở góc màn hình vào đây, bấm vào là trò chuyện. Tắt hoặc ẩn Seirin thì không chừa chỗ
  const mascot = typeof DATA === "undefined" || DATA.site?.seirin?.on !== false;
  const top = html("header","ktr-top",
    (mascot ? '<div class="ktr-face" data-seirin></div>' : "")+
    '<div class="ktr-h"><a class="ktr-back" href="#cong-cu" aria-label="Về Công cụ">'+svg(ICON.back)+'</a><h1>Dịch truyện</h1><p class="ktr-say"><i></i><span></span></p></div>'+
    '<div class="ktr-chips">'+chip("ktr-ai","key","ai","")+chip("ktr-nm","names","name","Tên riêng")+chip("ktr-st","style","set","Cài đặt")+'</div>');
  const bar = $("#kd_pjw"); bar.className = "ktr-bar"; root.append(top); top.append(bar);
  $("#kd_pjx").prepend($("#kd_pjm"));
  for (const [id,icon,text] of [["#kd_pjn","plus","Dự án mới"],["#kd_pjq","more","Quản lý"]]) { bar.querySelector(id).innerHTML = svg(ICON[icon])+"<span>"+text+"</span>"; bar.querySelector(id).setAttribute("aria-label",text) }
  { const label = top.querySelector(".tdxpjs"); label.firstChild.replaceWith(html("span","ktr-bk",svg(ICON.book))); label.lastChild.setAttribute("aria-label","Bộ đang dịch") }

  /* ----- Bảng Cài đặt: mở cạnh màn hình trên máy tính, kéo từ dưới lên trên điện thoại ----- */
  const drawer = html("dialog","ktr-dr",'<div class="ktr-drh"><h2 id="ktr-drt">Cài đặt dịch</h2><button type="button" class="ktr-x" aria-label="Đóng cài đặt">'+svg(ICON.close)+'</button></div><div class="ktr-drn" role="tablist" aria-label="Nhóm cài đặt"></div>');
  drawer.setAttribute("aria-labelledby","ktr-drt");
  root.append(drawer);
  const panels = new Map();
  for (const [id,label,icon] of [["key","Khóa AI","key"],["style","Văn phong","brush"],["names","Tên riêng","name"],["memory","Bộ nhớ","shelf"],["log","Nhật ký","warn"]]) {
    const tab = button("",()=>select(id)), panel = node("section","ktr-p");
    tab.innerHTML = svg(ICON[icon])+"<span>"+label+"</span>"; tab.className = ""; tab.id = "ktr-t-"+id; tab.setAttribute("role","tab"); tab.setAttribute("aria-controls","ktr-p-"+id);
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
      const act = {create:"plus",list:"list",open:"book",save:"tick",detach:"close",remove:"trash",read:"ai",stop:"stop",continue:"next",undo:"undo",drop:"trash",upload:"file",download:"down"};
      for (const b of memory.querySelectorAll("button[data-a]")) if (act[b.dataset.a]) deco(b,act[b.dataset.a]);
      panel("memory").append(memory);
    } else panels.get("memory").tab.hidden = true;
    panel("log").append(html("p","ktr-ks","Lỗi dịch trong lần mở trang này, dùng khi cần báo lỗi.")); unwrap($("[data-kd-log]").closest("details"),panel("log"));
  }
  let mode = "translate", locked = false;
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
  const keyCard = html("section","ktr-key",'<div><b>Cần khóa AI để bắt đầu dịch</b><p>Gemini có gói miễn phí, chỉ cần tài khoản Google. Khóa nằm trên trình duyệt của bạn, web không thấy khóa.</p></div>'+
    '<div class="ktr-kb"><button type="button" class="btn pri" data-kd-open="key">'+svg(ICON.key)+'Cài khóa AI</button></div>');
  if (api.fast) keyCard.lastChild.append(deco(button("Dịch nhanh trên máy",()=>{ engine.value = "fast"; engine.dispatchEvent(new Event("change",{bubbles:true})); input.focus() }),"bolt"));
  const chipAI = top.querySelector(".ktr-ai"), namesTotal = root.getElementsByClassName("ktr-nc");
  const say = top.querySelector(".ktr-say");
  let done = false; // vừa dịch xong và chưa sửa gì thêm
  // Chữ báo tình trạng, kèm dáng của Seirin. Dáng chỉ đi theo việc thật: đang chạy, xong, lỗi
  function mood(pose, text) { say.lastChild.textContent = text; if (root.isConnected) window.SEI?.task("dich",pose) }
  function status() {
    const fast = engine.value === "fast", name = api.provider(), ready = fast || !!name;
    chipAI.dataset.s = say.dataset.s = ready ? "ok" : "no";
    chipAI.children[1].textContent = fast ? "Dịch trên máy" : name || "Chưa có khóa AI";
    chipAI.setAttribute("aria-label",(fast ? "Đang dịch nhanh trên máy" : name ? "Đang dùng "+name : "Chưa có khóa AI")+", mở cài đặt AI");
    keyCard.hidden = ready; if (!$("#kd_failure").hidden && !locked) say.dataset.s = "no";
    for (const b of namesTotal) b.textContent = parseInt($("#kd_glc").textContent) || "";
    if (locked) mood(mode === "edit" ? "thinking" : "typing",mode === "edit" ? "Đang rà soát" : "Đang dịch");
    else if (!$("#kd_failure").hidden) mood("error","Dịch bị gián đoạn");
    else if (!ready) mood("","Cần khóa AI");
    else if (done) mood("happy","Dịch xong rồi");
    else if (mode !== "translate") mood("",mode === "edit" ? "Đang biên tập" : "Đang duyệt");
    else mood("",(fast ? "Máy của bạn" : name)+" sẵn sàng");
  }
  engine.addEventListener("change",status);
  const watch = new MutationObserver(status);
  for (const id of ["#kd_ks","#kd_glc"]) watch.observe($(id),{childList:true,characterData:true,subtree:true});
  watch.observe($("#kd_failure"),{attributes:true,attributeFilter:["hidden"]});
  new MutationObserver(()=>{ done = /^Xong/.test($("#kd_p").textContent); status() }).observe($("#kd_p"),{childList:true,characterData:true,subtree:true});
  for (const f of [input,output]) f.addEventListener("input",()=>{ if (done) { done = false; status() } });

  /* ----- Bàn dịch: một khung, hai trang ----- */
  const nav = node("div","ktr-nav");
  nav.setAttribute("role","group"); nav.setAttribute("aria-label","Các bước");
  bar.querySelector(".tdxpjr").after(nav);
  const workspace = node("div","ktr-work"), area = node("div","ktr-area");
  const check = node("section","ktr-check");
  const chapter = node("details","ktr-book");
  chapter.append(html("summary","",svg(ICON.list)+"<span>Mục lục và dịch cả tập</span>"),book);
  // dich.js vẽ lại danh sách mỗi lần đổi, nên gắn lại biểu tượng sau mỗi lần vẽ
  const marks = {all:"tick",go:"trans",dl:"down",x:"close",manual:"check",tt:"pen",read:"book"};
  new MutationObserver(()=>{ for (const b of book.querySelectorAll("[data-b]")) deco(b,marks[b.dataset.b]) }).observe(book,{childList:true});
  const progress = node("small","");
  chapter.firstChild.append(" ",progress);
  // Danh sách chương nằm trên ô chữ khi dùng điện thoại: chọn xong thì đưa tới chương đó
  book.addEventListener("click",e=>{ if (e.isTrusted && phone.matches && !locked && e.target.closest("[data-v]")) chap.scrollIntoView({block:"start",behavior:"instant"}) }); // nút chương trước, chương sau thì đang ở đúng chỗ rồi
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
    deco(h.lastChild.querySelector("label.btn"),"file"); deco("#kd_go","trans"); deco("#kd_stop","stop"); deco("#kd_clr","trash");
    deco($("#kd_tmx").closest("label"),"redo"); deco($("#kd_rev").closest("label"),"pen");
    act.classList.add("ktr-ac"); opt.append($("#kd_rev").closest("label"),$("#kd_tmx").closest("label"),act.querySelector(".tdxkb"));
    note.append($("#kd_est"),$("#kd_fm")); foot.append(opt,note,act); left.append(foot);
  }
  const count = node("small","ktr-n"), stop = deco(button("Dừng",()=>$("#kd_stop").click()),"stop");
  stop.hidden = true; stop.classList.add("ktr-stop");
  {
    const h = right.querySelector(".tdxch"), act = right.querySelector(".tdxa"), foot = node("div","ktr-ft"), note = node("div","ktr-nt"), tools = node("span","tdxchr");
    note.append($("#kd_p")); deco("#kd_vcb","spell"); deco("#kd_cp","copy"); deco("#kd_dl","down"); tools.append($("#kd_vcb")); h.append(count,tools); act.classList.add("ktr-ac"); act.prepend(stop);
    spare.append($("#kd_rvb"),$("#kd_sbsb"),$("#kd_sbs")); foot.append(note,act); right.append(foot);
  }
  // Xóa nhầm vẫn lấy lại được cho tới khi gõ hoặc mở nội dung khác
  const clear = $("#kd_clr"), wipe = clear.onclick; let wiped = null;
  const label = (icon, text) => { clear.innerHTML = svg(ICON[icon])+text }, forget = () => { if (wiped) { wiped = null; label("trash","Xóa") } };
  clear.onclick = () => {
    if (wiped) { const w = wiped; forget(); input.value = w[0]; output.value = w[1]; for (const f of [input,output]) f.dispatchEvent(new Event("input",{bubbles:true})); return }
    const w = [input.value,output.value]; wipe();
    if (w.join("").trim()) { wiped = w; label("undo","Hoàn tác xóa") }
  };
  for (const f of [input,output]) f.addEventListener("input",forget);

  const source = node("details","ktr-source");
  source.append(html("summary","",svg(ICON.doc)+"<span>Đối chiếu bản gốc</span>"),node("div",""));
  deco(tabs.children[0],"doc"); deco(tabs.children[1],"trans");
  deco(editor.querySelector('[data-r="qk"]'),"spell"); deco(editor.querySelector('[data-r="go"]'),"pen"); deco(editor.querySelector('[data-r="stp"]'),"stop"); deco("#kd_nf","name"); deco("#kd_pjok","tick"); deco("#kd_pjno","close"); deco("#kd_pjr","pen"); deco("#kd_pje1","down"); deco("#kd_pje2","down"); deco('label[for="kd_pjfile"]',"file"); deco("#kd_pjd","trash"); deco("#kd_save","tick"); deco("#kd_del","trash"); deco("#kd_clear_log","trash");
  const report = quality?.lastElementChild; // cảnh báo sau khi dịch luôn hiện dưới bản dịch
  if (report) report.className = "ktr-report";
  const main = node("div","ktr-main");
  area.append(chap,tabs,$("#kd_failure"),main,editor,check);
  main.append(grid,$("#kd_vc"),source);
  if (report) grid.after(report);
  workspace.append(chapter,area);
  root.replaceChildren(top,keyCard,workspace,spare,drawer);
  window.SEIRIN?.place?.();
  let filter = 0, previous, page = 0;
  const buttons = new Map();
  [["translate","Dịch","trans"],["edit","Biên tập","pen"],["check","Duyệt","check"]].forEach(([id,label,icon])=>{
    const b = button("",()=>switchTo(id)); b.innerHTML = "<i>"+svg(ICON[icon])+"</i><span>"+label+"</span>"; nav.append(b); buttons.set(id,b);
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
    status();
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
      const b=button("",()=>{filter=i;page=0;draw()});
      b.innerHTML=svg(ICON[["list","warn","tick","clock"][i]])+"<span></span>"; word(b,label);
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
        badge.textContent=ok?"Đã duyệt":flags[i]||"Chưa duyệt";
        row.classList.toggle("warn",!!flags[i]&&!ok);
        approve.innerHTML=svg(ICON[ok?"undo":"tick"])+(ok?"Hủy duyệt":"Duyệt");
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
        word(bar.children[1],"Cảnh báo · "+issues);
        word(bar.children[2],"Đã duyệt · "+reviewed);
        word(bar.children[3],"Chưa duyệt · "+(count-reviewed));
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
  // Bản convert thì việc chính là sửa văn, không phải dịch
  const goText = (on=locked) => { const cv=$("#kd_src").value==="bản convert"; word($("#kd_go"),on ? cv ? "Đang sửa..." : "Đang dịch..." : cv ? "Sửa văn phong" : "Dịch") };
  return {
    needKey() { openSettings("key") },
    goText,
    reset() { accepted.clear(); api.review.reset(); stats() },
    translate() { switchTo("translate") },
    sync() { sync(); stats() },
    closed() { if(mode==="edit")switchTo("translate") },
    busy(on) {
      locked=on; modes(); root.toggleAttribute("data-busy",on);
      goText(on); status();
      if (on && mode === "translate") {
        api.selectMobileTab("result");
        if (phone.matches && tabs.getBoundingClientRect().top < 60) tabs.scrollIntoView({block:"start",behavior:"instant"}); // bấm Dịch từ cuối ô gốc vẫn thấy bản dịch từ đầu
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
