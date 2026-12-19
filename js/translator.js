// Three views share the existing input/output and review controller.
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
  root.classList.add("ktr");
  $(".tdxh h2").textContent = "Kenrori Translator 3.0";
  $(".tdxh p").textContent = "Nhập truyện hoặc dán văn bản. Ba chế độ dùng chung bản dịch. Chỉ gửi nội dung tới AI khi bạn chạy tác vụ AI.";
  const options = node("details","ktr-options");
  options.append(node("summary","","Thiết lập dịch · Bảng tên · Bộ nhớ truyện"));
  const group = node("div","ktr-controls");
  options.append(group);
  for (const child of [...root.children]) {
    if (child.matches(".tdxo,.tdx-advanced,.tdxd:not(#kd_set),.kt26,.kq25")) group.append(child);
  }
  $("#kd_pjw").after(options);
  const nav = node("div","ktr-nav");
  nav.setAttribute("role","group"); nav.setAttribute("aria-label","Chế độ làm việc");
  const workspace = node("div","ktr-work"), area = node("div","ktr-area");
  const check = node("section","ktr-check"), title = node("strong","ktr-title");
  const chapter = node("details","ktr-book");
  chapter.append(node("summary","","Mục lục và dịch cả tập"),book);
  const hint = node("small","tdxl");
  root.append(nav,title,workspace);
  workspace.append(chapter,area);
  area.append(tabs,$("#kd_failure"),grid,editor,check);
  // Keep the quality report visible even with advanced options folded.
  const report = $(".kq25");
  if (report) area.prepend(report);
  const source = node("details","ktr-source");
  source.append(node("summary","","Đối chiếu bản gốc"),node("div",""));
  grid.after(source);
  let mode = "translate", filter = 0, locked = false, previous, page = 0;
  const buttons = new Map();
  for (const [id,label] of [["translate","Biên dịch"],["edit","Biên tập"],["check","Kiểm duyệt"]]) {
    const b = button(label,()=>switchTo(id)); nav.append(b); buttons.set(id,b);
  }
  const stop = button("Dừng",()=>$("#kd_stop").click());
  stop.hidden=true;
  nav.append(hint,stop);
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
  $("#kd_sbsb").textContent = "Kiểm duyệt theo đoạn";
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
      previous = c;
      const key = current || scratch;
      if (!approvals.has(key)) approvals.set(key,new Map());
      accepted = approvals.get(key);
      filter = page = 0;
      api.review.reset();
      if (mode === "edit") source.lastChild.textContent = input.value;
    }
    chapter.hidden = !c.book;
    workspace.classList.toggle("has-book",!!c.book);
    if (c.book && newBook) chapter.open = innerWidth >= 1150;
    title.textContent = current ? current.tt || current.t : c.book?.title || "";
    if (mode === "check" && changed) draw();
  }
  const size = 40;
  function draw() {
    const p = api.paras(input.value), q = api.paras(output.value);
    const lang = api.language(), count = Math.max(p.length,q.length);
    check.replaceChildren();
    if (!count) {
      check.append(node("p","tdxl","Hãy nhập bản gốc hoặc bản dịch trong Biên dịch."));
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
      "Lệch số đoạn ("+p.length+" gốc, "+q.length+" dịch). Kiểm tra xuống dòng trong Biên dịch trước khi duyệt." :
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
      field.value=q[i] || ""; field.rows=Math.min(10,Math.max(2,Math.ceil(field.value.length/36)));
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
    hint.textContent=output.value.trim().length.toLocaleString("vi-VN")+" ký tự dịch";
  }
  output.addEventListener("input",stats);
  input.addEventListener("input",()=>{api.review.reset(); accepted.clear()});
  stats(); switchTo("translate");
  return {
    reset() { accepted.clear(); api.review.reset(); stats() },
    translate() { switchTo("translate") },
    sync() { sync(); stats() },
    closed() { if(mode==="edit")switchTo("translate") },
    busy(on) {
      locked=on; modes();
      stop.hidden=!on || mode!=="translate";
      $("#kd_rvb").disabled=on;
      $("#kd_sbsb").disabled=on;
      editor.querySelector('[data-r="x"]').disabled=on;
      book.inert=on;
      if (!on) { stats(); if(mode==="check")draw() }
    }
  };
};
