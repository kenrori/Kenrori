/* Quản trị Tiện ích. Giữ chỉ số gốc để dùng chung luồng sửa và gỡ. */
(() => {
  const form = $("#p-proj"), home = $("#ku-home"), editor = $("#ku-editor");
  if (!form || !home) return;
  const q = $("#ku-q"), filter = $("#ku-filter"), list = $("#ku-list"), url = $("#ku-url");
  const kind = d => jIsSite(d) ? "website" : "tool";
  const cat = d => d.cat || d.type || "Khác";
  const fold = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d");
  const host = d => { try { return new URL(d.links[0].url).hostname } catch { return "" } };
  const layouts = [["card","Dạng thẻ"],["list","Danh sách"],["compact","Thu gọn"]];
  let tab = "tool", part = "info", names = [], drag = null, version = 0;
  const collapsed = new Set();
  const groupNames = () => [...new Set([...(data.projectGroups || []).map(g=>g.name),...data.projects.filter(jIsSite).map(cat)])];
  const row = (d,i) => `<div class="ku-row" draggable="true" data-index="${i}">
    <span class="ku-grip" title="Kéo để sắp xếp">⠿</span>
    <strong>${esc(d.title)}</strong><small>${esc(host(d))}</small>
    <button type="button" class="ku-toggle" role="switch" aria-label="Hiển thị ${esc(d.title)}" aria-checked="${!d.hidden}" data-toggle="${i}"></button>
    <button type="button" class="sec sm" data-cp="${i}">Sửa</button>
    <button type="button" class="dng sm" data-cd="projects|${i}">Gỡ</button></div>`;
  function draw() {
    if (!data?.projects || !editor.hidden) return;
    const projects = data.projects, cats = tab === "cats";
    for (const b of home.querySelectorAll("[data-ku]")) {
      const k = b.dataset.ku;
      b.setAttribute("aria-pressed",String(k===tab));
      if (k!=="cats") b.textContent = (k==="tool"?"Công cụ":"Website")+" · "+projects.filter(d=>kind(d)===k).length;
    }
    $("#ku-add").textContent = cats?"+ Thêm danh mục":tab==="tool"?"+ Thêm công cụ":"+ Thêm website";
    $("#ku-view").href = "./#tien-ich"+(tab==="tool"?"":"/website");
    q.placeholder = cats?"Tìm danh mục website":"Tìm tên hoặc tên miền";
    const term = fold(q.value.trim()), old = filter.value;
    names = tab==="tool" ? [...new Set(projects.filter(d=>!jIsSite(d)).map(cat))] : groupNames();
    filter.hidden = cats;
    filter.replaceChildren(new Option("Tất cả danh mục",""),...names.map(n=>new Option(n,n)));
    if (names.includes(old)) filter.value = old;
    let total = 0;
    list.innerHTML = names.map((name,k)=>{
      if (cats) {
        if (!fold(name).includes(term)) return "";
        total++;
        const mode = data.projectGroups?.find(g=>g.name===name)?.layout || "card";
        return `<div class="ku-bar ku-group"><strong>${esc(name)}</strong>
        <select data-layout="${k}" aria-label="Kiểu hiển thị ${esc(name)}">${layouts.map(([key,label])=>`<option value="${key}" ${mode===key?"selected":""}>${label}</option>`).join("")}</select>
        <button type="button" class="sec sm" data-rename="${k}">Đổi tên</button><button type="button" class="dng sm" data-remove="${k}">Gỡ</button></div>`;
      }
      if (filter.value && filter.value!==name) return "";
      const rows = projects.map((d,i)=>kind(d)===tab && cat(d)===name && fold([d.title,host(d),name,...(d.tags||[])].join(" ")).includes(term)?row(d,i):"").filter(Boolean);
      if (!rows.length) return "";
      total += rows.length;
      return `<details class="ku-group" data-name="${esc(name)}" ${collapsed.has(name)?"":"open"}><summary>${esc(name)} <small>${rows.length}</small></summary>${rows.join("")}</details>`;
    }).join("") || '<p class="mu">Không có mục phù hợp.</p>';
    $("#ku-total").textContent = total+(cats?" danh mục website":tab==="tool"?" công cụ":" website");
  }
  async function update(reason, edit) {
    if (RUND || cfg.only) return;
    const prev=data.projects, groups=data.projectGroups, rev=data.rev;
    await run(async()=>{
      data.projects=prev.map(d=>({...d}));
      data.projectGroups=(groups||[]).map(g=>({...g}));
      try { edit(); await save(reason) }
      catch(e){ data.projects=prev; data.projectGroups=groups; data.rev=rev; throw e }
      done("✅ "+reason);
    });
    draw();
  }
  function changeGroup(old, name, layout) {
    if (!name || (old!==name && names.includes(name))) return log("Tên trống hoặc bị trùng.");
    update("Lưu danh mục "+name,()=>{
      const g=data.projectGroups.find(g=>g.name===old);
      if (g) { g.name=name; if (layout) g.layout=layout }
      else data.projectGroups.push({name,layout:layout||"card"});
      for (const d of data.projects) if (jIsSite(d)&&cat(d)===old) d.cat=name;
    });
  }
  home.addEventListener("click",e=>{
    const b=e.target.closest("button"); if (!b) return;
    const a=b.dataset;
    if (a.ku) { tab=a.ku; q.value=filter.value=""; draw() }
    if (a.toggle!=null) {
      const i=+a.toggle;
      update("Cập nhật hiển thị "+data.projects[i].title,()=>{data.projects[i].hidden=!data.projects[i].hidden});
    }
    if (a.rename!=null || (b.id==="ku-add" && tab==="cats")) {
      const old=names[a.rename]||"", name=prompt("Tên danh mục website",old)?.trim();
      if (name && name!==old) changeGroup(old,name);
    } else if (b.id==="ku-add") {
      jReset(); $("#j_kind").value=tab; jKind(); $("#j_type").value=filter.value; openEditor();
    }
    if (a.remove!=null) {
      const name=names[a.remove];
      if (data.projects.some(d=>jIsSite(d)&&cat(d)===name)) return log("Hãy chuyển các website sang nhóm khác trước khi gỡ.");
      if (confirm("Gỡ danh mục "+name+"?")) update("Gỡ danh mục",()=>{data.projectGroups=data.projectGroups.filter(g=>g.name!==name)});
    }
  });
  list.addEventListener("toggle",e=>{ const key=e.target.dataset.name; if(key) e.target.open?collapsed.delete(key):collapsed.add(key) },true);
  list.onchange=e=>{const k=e.target.dataset.layout;if(k!=null)changeGroup(names[k],names[k],e.target.value)};
  list.ondragstart=e=>{drag=e.target.closest(".ku-row");if(drag)e.dataTransfer.setData("text/plain",drag.dataset.index)};
  list.ondragover=e=>{if(drag)e.preventDefault()};
  list.ondragend=()=>drag=null;
  list.ondrop=e=>{
    e.preventDefault();const dest=e.target.closest(".ku-row");
    if (!drag||!dest||dest===drag||drag.parentNode!==dest.parentNode) return;
    const from=+drag.dataset.index,to=+dest.dataset.index;
    update("Sắp xếp tiện ích",()=>data.projects.splice(to,0,data.projects.splice(from,1)[0]));
  };
  q.oninput=filter.onchange=draw;
  q.onkeydown=e=>{if(e.key==="Enter")e.preventDefault()};
  const links=$("#j_links");
  function preview() {
    const d=pe==null?{}:data.projects[pe], title=$("#j_title").value.trim()||"Tên tiện ích";
    const icon=url.dataset.icon||d.icon;
    $("#ku-card").innerHTML=`<div class="ku-bar">${icon?`<img src="${esc(icon)}" alt="" referrerpolicy="no-referrer">`:""}<strong>${esc(title)}</strong></div><small>${esc(url.value || $("#j_type").value)}</small><p>${esc($("#j_desc").value)}</p>${$("#j_tags").value.split(",").filter(t=>t.trim()).map(t=>`<span>${esc(t.trim())}</span>`).join("")}`;
  }
  function fields() {
    const web=$("#j_kind").value==="website";
    $("#ku-urlbox").hidden=!web;
    url.disabled=!web;
    $("#ku-title").textContent=(pe==null?"Thêm":"Chỉnh sửa")+(web?" website":" công cụ");
    for(const b of editor.querySelectorAll("[data-part]")) b.setAttribute("aria-pressed",String(b.dataset.part===part));
    for(const cell of editor.querySelector(".g2").children) {
      const id=cell.querySelector("[id]")?.id;
      const group=id==="j_links"?"links":id==="j_how"||id==="j_why"?"guide":"info";
      cell.hidden=part!==group || id==="j_read" || (web && ["j_plat","j_own"].includes(id)) ||
        (cell.classList.contains("jown") && (web||!$("#j_own").checked));
    }
    if(web) for(const name of groupNames()) if(!Array.from($("#j_sites").options).some(o=>o.value===name)) $("#j_sites").add(new Option(name,name));
    preview();
  }
  function openEditor() {
    version++; home.hidden=true; editor.hidden=false; part="info";
    const d=pe==null?null:data.projects[pe];

    $("#ku-visible").checked=!d?.hidden;
    url.value=jIsSite(d||{})?d.links?.[0]?.url||"":""; url.dataset.icon="";
    $("#ku-state").textContent="AI đọc trang HTTPS công khai. Kiểm tra gợi ý trước khi lưu.";
    fields();
  }
  function close() { version++; editor.hidden=true; home.hidden=false; draw() }
  form.addEventListener("ku-edit",openEditor);
  form.addEventListener("ku-saved",()=>{tab=editor.dataset.kind||tab;q.value=filter.value="";close()});
  $("#ku-back").onclick=()=>{jReset();close()};
  $("#j_new").addEventListener("click",openEditor);
  $("#ku-mobile").onclick=e=>{e.currentTarget.textContent=$("#ku-card").classList.toggle("phone")?"Máy tính":"Điện thoại"};
  editor.addEventListener("click",e=>{if(e.target.dataset.part){part=e.target.dataset.part;fields()}});
  editor.addEventListener("change",e=>{if(e.target.id==="j_kind"||e.target.id==="j_own")fields()});
  editor.oninput=e=>{
    if(e.target===url) {
      const lines=links.value.split("\n");
      lines[0]=(lines[0].split("|").length>1?lines[0].split("|")[0].trim():"Truy cập")+" | "+url.value;
      links.value=lines.join("\n");url.dataset.icon="";
    } else if(e.target===links && $("#j_kind").value==="website") {
      url.value=links.value.split("\n")[0].split("|").pop().trim();url.dataset.icon="";
    }
    preview();
  };
  form.addEventListener("submit",e=>{
    editor.dataset.kind=$("#j_kind").value;
    if(editor.hidden){e.preventDefault();e.stopImmediatePropagation()}
  },true);
  $("#ku-ai").onclick=async e=>{
    const btn=e.currentTarget, ticket=version, target=url.value;
    if(!target)return url.focus();
    if (!confirm("Đọc trang công khai và gửi URL, trích đoạn tới dịch vụ AI đang bật để điền các ô trống?")) return;
    const status=$("#ku-state");btn.disabled=true;status.textContent="Đang đọc website…";
    try {
      const r=await window.kenroriReadSite(target);
      if(ticket!==version||target!==url.value||$("#j_kind").value!=="website")return;
      for(const k of ["title","type","tags","desc","how","why"]) {
        const field=$("#j_"+k); if(!field.value.trim()) field.value=r[({type:"cat",how:"howto"})[k]||k]||"";
      }
      url.dataset.icon=r.icon||"";preview();status.textContent=r.source+" · Kiểm tra thông tin trước khi lưu.";
    } catch(err) { if(ticket===version)status.textContent=err.message }
    finally {btn.disabled=false}
  };
  new MutationObserver(draw).observe($("#manage"),{childList:true});
  new MutationObserver(draw).observe(form,{attributes:true,attributeFilter:["class"]});
  if(typeof data!=="undefined"&&data)draw();
})();
