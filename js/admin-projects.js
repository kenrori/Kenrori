/* Kenrori Admin: trang Tiện ích. Ba phần: Công cụ, Website, Nhãn; thêm website bằng cách dán link rồi sửa cạnh thẻ xem trước.
   Thẻ website, màu nhãn và cách đọc nhãn lấy từ js/the-web.js, chung với trang người đọc.
   Nhãn chính nằm ở d.cat và data.projectGroups, nhãn phụ ở d.tags và data.projectTags. */
(() => {
  const form = $("#p-proj"), W = window.KTW; if (!form || !W) return;
  const home = $("#ku-home"), step = $("#ku-link"), editor = $("#ku-editor"), list = $("#ku-list"), find = $("#ku-q"), tagBox = $("#ku-tags"), url = $("#ku-url");
  const PLAT = ["Windows", "macOS", "Linux", "Android", "iOS", "Web", "Chrome", "Firefox"], LOAI = ["Userscript", "Phần mềm", "Tiện ích trình duyệt", "Ứng dụng điện thoại", "Mod game", "Font chữ"], NN = ["Tiếng Anh", "Tiếng Việt", "Tiếng Nhật", "Tiếng Trung", "Tiếng Hàn", "Nhiều thứ tiếng"], DAI = 160;
  const fold = W.fold, web = W.web, cat = W.cat, same = (a, b) => fold(a) === fold(b), blob = new Map(); // ảnh vừa tải lên chưa có trên web ngay, tạm xem bằng bản trong máy
  const pic = p => blob.get(p) || p || "", seen = d => ({ ...d, img: pic(d.img), icon: pic(d.icon) }), groups = () => W.groups(data), subs = () => W.subs(data), clr = (n, G = groups()) => (W.MAU[G.find(g => same(g.name, n))?.color] || W.MAU.xam)[0];
  const oMau = (chon, nhan) => `<div class="ku-mau" role="group" aria-labelledby="${nhan}">${Object.entries(W.MAU).map(([k, [c, t]]) => `<button type="button" data-mau="${k}" aria-pressed="${k === chon}" aria-label="${t}" title="${t}" style="--k:${c}"></button>`).join("")}</div>`;
  let part = "website", loc = "", f = null, ticket = 0, drag = null, sel = null, kx = "anh";

  const show = x => { home.hidden = x !== "home"; step.hidden = x !== "link"; editor.hidden = x !== "edit"; if (x !== "edit") { f = null; ticket++ } };
  const toi = el => { el?.focus({ preventScroll: true }); (home.hidden ? form : home).scrollIntoView({ block: "start" }) };

  /* ---------- Lưu: đổi bản sao, lỗi thì trả lại như cũ ---------- */
  async function update(reason, edit, xong) {
    if (RUND || cfg.only) return false;
    const old = { projects: data.projects, projectGroups: data.projectGroups, projectTags: data.projectTags, rev: data.rev }; let ok = false;
    await run(async () => {
      data.projects = old.projects.map(d => ({ ...d })); data.projectGroups = (old.projectGroups || []).map(g => ({ ...g })); data.projectTags = [...(old.projectTags || [])];
      try { await edit(); data.projectGroups = groups(); data.projectTags = subs().map(t => t.name); await save(reason); ok = true }
      catch (e) { Object.assign(data, old); throw e }
      xong?.(); done("✅ " + reason);
    });
    draw(); return ok;
  }

  /* ---------- Danh sách ---------- */
  const THIEU = "!", GRIP = '<svg viewBox="0 0 18 22" aria-hidden="true"><circle cx="5" cy="4" r="2"/><circle cx="13" cy="4" r="2"/><circle cx="5" cy="11" r="2"/><circle cx="13" cy="11" r="2"/><circle cx="5" cy="18" r="2"/><circle cx="13" cy="18" r="2"/></svg>';
  const pill = n => `<b class="twk1" style="--k:${clr(n)}">${esc(n)}</b>`;
  function row(d, i) {
    const w = web(d), t = W.ten(d);
    return `<div class="ku-row${d.hidden ? " an" : ""}" data-index="${i}" draggable="true"><span class="ku-grip" title="Kéo để đổi thứ tự">${GRIP}</span><span class="ku-anh${w ? "" : " vuong"}">${w ? `<img src="${esc(W.bia(seen(d)).src)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.visibility='hidden'">` : ""}<span class="ku-lg">${W.icon(seen(d))}</span></span>
<span class="ku-ten"><strong>${esc(t)}${d.adult ? ' <em class="tw8n">18+</em>' : ""}</strong><small>${esc(w ? W.host(W.links(d)[0]?.url) : (d.plat || []).join(", "))}</small></span>
<span class="ku-nhan">${w ? pill(cat(d)) : `<span>${esc(cat(d))}</span>`}${w ? W.tags(d).map(x => `<span>${esc(x)}</span>`).join("") : d.own ?? !d.cat ? "<span>Kenrori làm</span>" : ""}${d.desc ? "" : "<u>Thiếu mô tả</u>"}${d.hidden ? "<u>Đang ẩn</u>" : ""}</span>
<span class="ku-nutr"><input type="checkbox" role="switch" data-toggle="${i}" aria-label="Hiện ${esc(t)} trên web"${d.hidden ? "" : " checked"}><button type="button" class="ku-n2" data-sua="${i}" aria-label="Sửa ${esc(t)}">Sửa</button></span></div>`;
  }
  function draw() {
    if (!data?.projects || home.hidden) return;
    const P = data.projects, S = P.filter(web), n = { tool: P.length - S.length, website: S.length, tags: groups().length + subs().length };
    for (const b of home.querySelectorAll("[data-ku]")) { const k = b.dataset.ku; b.setAttribute("aria-pressed", String(k === part)); b.textContent = ({ tool: "Công cụ", website: "Website", tags: "Nhãn" })[k] + " " + n[k] }
    $("#ku-ds").hidden = part === "tags"; tagBox.hidden = part !== "tags"; $("#ku-add").hidden = part === "tags"; $("#ku-add").textContent = part === "tool" ? "+ Thêm công cụ" : "+ Thêm website"; $("#ku-view").href = "./#tien-ich" + (part === "tool" ? "" : "/website");
    if (part === "tags") return drawTags();
    const L = P.map((d, i) => [d, i]).filter(([d]) => web(d) === (part === "website")), names = part === "website" ? groups().map(g => g.name) : [...new Set(L.map(([d]) => cat(d)))], so = x => L.filter(([d]) => x === THIEU ? !d.desc : !x || same(cat(d), x)).length;
    if (loc && !so(loc)) loc = "";
    $("#ku-chips").innerHTML = [["", "Tất cả"], ...names.filter(so).map(x => [x, x]), ...(so(THIEU) ? [[THIEU, "Thiếu mô tả"]] : [])].map(([k, t]) => `<button type="button" class="ku-con" data-loc="${esc(k)}" aria-pressed="${k === loc}">${esc(t)} ${so(k)}</button>`).join("");
    const q = fold(find.value), R = L.filter(([d]) => (loc === THIEU ? !d.desc : !loc || same(cat(d), loc)) && (!q || fold([d.title, W.host(W.links(d)[0]?.url), cat(d), ...(d.tags || [])].join(" ")).includes(q)));
    list.innerHTML = R.map(([d, i]) => row(d, i)).join("") || `<p class="mu">${L.length ? "Không có mục nào khớp." : "Chưa có mục nào. Bấm nút thêm ở góc trên."}</p>`;
    $("#ku-total").textContent = R.length > 1 ? "Kéo để đổi thứ tự trên web." : "";
  }
  home.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return; const a = b.dataset;
    if (a.ku) { part = a.ku; loc = find.value = ""; sel = null; draw() }
    else if (a.loc != null) { loc = a.loc; draw(); $("#ku-chips [aria-pressed=true]")?.focus() }
    else if (a.sua != null) sua(+a.sua);
    else if (b.id === "ku-add") part === "website" ? moLink() : sua(null, "tool");
  });
  list.addEventListener("change", async e => { const i = e.target.dataset.toggle; if (i == null) return; const on = e.target.checked, t = W.ten(data.projects[i]); if (!await update((on ? "Hiện " : "Ẩn ") + t, () => { on ? delete data.projects[i].hidden : data.projects[i].hidden = true })) draw(); $(`#ku-list [data-toggle="${i}"]`)?.focus() });
  const dest = e => { const r = e.target.closest?.(".ku-row"); return drag && r && r !== drag ? r : null }, un = () => list.querySelectorAll(".tren,.duoi").forEach(x => x.classList.remove("tren", "duoi"));
  list.ondragstart = e => { drag = e.target.closest?.(".ku-row"); if (drag) { e.dataTransfer.setData("text/plain", drag.dataset.index); e.dataTransfer.effectAllowed = "move" } };
  list.ondragover = e => { if (!drag) return; e.preventDefault(); un(); const r = dest(e); if (r) r.classList.add(+drag.dataset.index > +r.dataset.index ? "tren" : "duoi") };
  list.ondragend = () => { drag = null; un() };
  list.ondrop = e => { if (!drag) return; e.preventDefault(); const r = dest(e), from = +drag.dataset.index; drag = null; un(); if (r) { const to = +r.dataset.index; update("Sắp xếp tiện ích", () => data.projects.splice(to, 0, data.projects.splice(from, 1)[0])) } };
  find.oninput = draw;

  /* ---------- Bước dán link ---------- */
  const chuan = u => { u = String(u || "").trim(); if (!u) return ""; if (!/^[a-z][a-z\d+.-]*:/i.test(u)) u = "https://" + u.replace(/^\/+/, ""); try { const x = new URL(u); return /^https?:$/.test(x.protocol) && x.hostname.includes(".") && !x.username && !x.password ? x.href : "" } catch (e) { return "" } };
  const trung = (u, bo) => data.projects.findIndex(d => d !== bo && web(d) && W.links(d).some(l => l.url.replace(/\/$/, "") === u.replace(/\/$/, "")));
  function moLink() { show("link"); $("#ku-moi").value = ""; $("#ku-moit").textContent = ""; toi($("#ku-moi")) }
  function quaSua(doc) {
    const raw = $("#ku-moi").value, u = chuan(raw), t = $("#ku-moit");
    if (doc && !u) { t.textContent = "Dán một link đầy đủ, ví dụ https://anilist.co"; return $("#ku-moi").focus() }
    const k = u ? trung(u) : -1; if (k >= 0) { t.innerHTML = `Link này đã có: ${esc(W.ten(data.projects[k]))}. <button type="button" class="lnk" data-sua="${k}">Mở để sửa</button>`; return }
    sua(null, "website"); if (u) { url.value = u; if (doc) layTin() } preview();
  }
  $("#ku-lay").onclick = () => quaSua(true); $("#ku-tay").onclick = () => quaSua(false); $("#ku-huy").onclick = () => ve();
  step.addEventListener("click", e => { const k = e.target.dataset?.sua; if (k != null) sua(+k) });

  /* ---------- Khung sửa ---------- */
  function sua(i, kind) { // i: vị trí trong data.projects, null là thêm mới
    const d = i == null ? { kind } : data.projects[i], w = i == null ? kind === "website" : web(d), L = (d.links || []).map(l => ({ ...l }));
    show("edit"); part = w ? "website" : "tool"; loc = "";
    f = { ref: i == null ? null : d, kind: w ? "website" : "tool", dau: w ? L.shift() : null, img: d.img || "", icon: d.icon || "", imgF: null, iconF: null, tags: w ? W.tags(d) : [], plat: new Set(d.plat || []), cat: i == null ? "" : cat(d), them: [], goi: [], mau: new Map() };
    editor.dataset.kind = f.kind; for (const x of editor.querySelectorAll("[data-chi]")) x.hidden = x.dataset.chi !== f.kind;
    $("#ku-title").textContent = i == null ? (w ? "Thêm website" : "Thêm công cụ") : "Sửa " + W.ten(d); $("#ku-save").textContent = i == null ? "Đăng" : "Lưu"; $("#ku-del").hidden = i == null;
    url.value = f.dau?.url || ""; $("#ku-state").textContent = ""; $("#ku-ai").textContent = i == null ? "Lấy thông tin" : "Lấy lại thông tin"; $("#ku-ai").disabled = false;
    $("#j_title").value = d.title || ""; $("#j_title").placeholder = w ? "AniList" : "Calibre"; $("#j_desc").value = d.desc || ""; $("#j_desc").placeholder = w ? "Một câu: trang này dùng để làm gì" : "Tải light novel về thành file sách.\n- Bật được cho trang bất kỳ\nAlt+C: Copy phần đang bôi đen\nXuất ra: EPUB, Word, PDF"; $("label[for=j_desc]").textContent = w ? "Mô tả ngắn" : "Giới thiệu";
    $("#j_lang").replaceChildren(new Option("Không ghi", ""), ...[...new Set([...NN, d.lang].filter(Boolean))].map(x => new Option(x))); $("#j_lang").value = d.lang || "";
    const gia = $("#j_price"); if (d.price && ![...gia.options].some(o => o.value === d.price)) gia.add(new Option(d.price)); gia.value = $("#ku-gia").value = d.price || "";
    $("#j_why").value = d.why || ""; $("#j_how").value = d.howto || ""; $("#j_pin").checked = !!d.pin; $("#j_adult").checked = !!d.adult; $("#ku-visible").checked = !d.hidden;
    $("#j_own").checked = i == null ? false : d.own ?? !d.cat; $("#j_status").value = d.status || "Đang phát triển"; $("#j_ver").value = d.version || ""; $("#j_date").value = d.date || new Date().toISOString().slice(0, 10);
    $("#j_img").value = $("#j_icon").value = ""; baoAnh(); $("#ku-lb").textContent = w ? "Ảnh bìa" : "Ảnh minh họa"; $("#ku-dropt").textContent = w ? "Kéo ảnh chụp trang vào đây, hoặc dán Ctrl+V" : "Kéo ảnh vào đây, hoặc dán Ctrl+V";
    $("#ku-lm small").textContent = w ? "chọn một, trang nằm trong nhóm này" : "chọn một"; $("#ku-lm").firstChild.textContent = w ? "Nhãn chính " : "Loại ";
    $("#ku-bia").innerHTML = Object.entries(W.BIA).map(([k, [t]]) => `<button type="button" data-bia="${k}" aria-label="Bìa ${esc(t)}"><img src="${W.src(k)}" alt="" loading="lazy"><small>${esc(t)}</small></button>`).join("");
    $("#ku-them summary").textContent = w ? "Thêm nút phụ, giá, hướng dẫn" : "Nút bấm và hướng dẫn"; $("#ku-them").open = !w || L.length > 0 || !!(d.price || d.why || d.howto);
    $("#ku-nut").innerHTML = ""; L.forEach(nut); if (!w && !L.length) nut();
    veChinh(); vePhu(); vePlat(); own(); preview(); f.goc = JSON.stringify(read());
    if (typeof tab === "function" && !form.classList.contains("on")) tab("proj"); toi(i == null && w ? url : i == null ? $("#j_title") : $("#ku-title"));
  }
  const ve = () => { show("home"); draw(); toi($("#ku-add")) };
  const doi = () => !!f && (!!f.imgF || !!f.iconF || !!f.mau.size || JSON.stringify(read()) !== f.goc);
  const thoat = () => { if (doi() && !confirm("Bỏ các thay đổi chưa lưu?")) return; ve() };
  $("#ku-back").onclick = thoat; for (const b of form.querySelectorAll("[data-ve]")) b.onclick = thoat;
  document.addEventListener("click", e => { if (home.hidden && form.classList.contains("on") && e.target.closest?.('#tabs [data-k="proj"]')) thoat() }, true); // đang ở khung sửa mà bấm lại mục Tiện ích thì về danh sách; từ mục khác quay lại thì vẫn giữ bài đang sửa
  const own = () => $("#ku-own").hidden = f.kind === "website" || !$("#j_own").checked;
  const nut = (l = {}) => { const r = document.createElement("div"); r.className = "ku-nuth"; r.innerHTML = `<input aria-label="Tên nút" placeholder="Tải về" maxlength="60" value="${esc(l.label || "")}"><input type="url" aria-label="Link của nút" placeholder="https://" value="${esc(l.url || "")}"><button type="button" class="ku-n2" data-nutx aria-label="Bỏ nút này">✕</button>`; $("#ku-nut").append(r); return r };

  // Nhãn chính là ô chọn một (công cụ thì là loại công cụ), nhãn phụ là chip bật tắt
  const cats = () => { const w = f.kind === "website", L = w ? groups().map(g => g.name) : [...new Set([...data.projects.filter(d => !web(d)).map(cat), ...LOAI])]; if (f.cat && !L.some(x => same(x, f.cat))) L.push(f.cat); return L };
  // Các nhóm như sẽ có sau khi lưu, kể cả nhãn chính vừa gõ và màu vừa chọn. Nhãn mới chưa chọn màu thì nhận màu chưa nhãn nào dùng
  const nhom = () => W.groups({ projects: data.projects, projectGroups: [...groups(), ...(f.cat ? [{ name: f.cat }] : [])].map(g => ({ ...g, color: f.mau.get(fold(g.name)) || g.color })) }), mauCat = () => nhom().find(g => same(g.name, f.cat))?.color;
  function veMau() {
    const w = f.kind === "website" && f.cat, L = w ? data.projects.filter(d => web(d) && same(cat(d), f.cat)) : [];
    $("#ku-mauc").innerHTML = w ? `<span class="ku-l" id="ku-mt">Màu của ${esc(f.cat)} <small>${L.some(d => d !== f.ref) ? `đổi cho cả ${L.length} trang đang dùng nhãn này` : ""}</small></span>${oMau(mauCat(), "ku-mt")}` : "";
  }
  function chonMau(k) {
    const cu = groups().find(g => same(g.name, f.cat))?.color; cu === k ? f.mau.delete(fold(f.cat)) : f.mau.set(fold(f.cat), k);
    for (const x of $("#ku-mauc").querySelectorAll("[data-mau]")) x.setAttribute("aria-pressed", String(x.dataset.mau === k)); $("#ku-main label:has(:checked) i")?.style.setProperty("--k", W.MAU[k][0]); preview();
  }
  function veChinh() {
    const w = f.kind === "website", G = w ? nhom() : [], n = x => data.projects.filter(d => web(d) === w && same(cat(d), x)).length;
    $("#ku-main").innerHTML = cats().map(x => `<label><input type="radio" name="ku-m" class="ku-an" value="${esc(x)}"${same(x, f.cat) ? " checked" : ""}>${w ? `<i style="--k:${clr(x, G)}"></i>` : ""}<span>${esc(x)}<small>${n(x) ? n(x) + (w ? " trang" : " công cụ") : "chưa dùng"}</small></span></label>`).join("") + `<input id="ku-mm" maxlength="40" aria-label="${w ? "Thêm nhãn chính mới" : "Thêm loại mới"}" placeholder="${w ? "+ Nhãn chính mới" : "+ Loại mới"}" enterkeyhint="done">`; veMau();
  }
  const phu = () => { const L = subs().map(t => t.name); for (const t of [...f.them, ...f.tags]) if (!L.some(x => same(x, t))) L.push(t); return L.filter(x => !same(x, f.cat)) };
  function vePhu() {
    if (f.kind !== "website") return; const on = x => f.tags.some(t => same(t, x)), co = phu();
    $("#ku-sub").innerHTML = co.map(x => `<button type="button" class="ku-con" data-tag="${esc(x)}" aria-pressed="${on(x)}">${esc(x)}</button>`).join("") + f.goi.filter(x => !co.some(y => same(x, y))).map(x => `<button type="button" class="ku-con goi" data-goi="${esc(x)}" title="AI gợi ý, bấm để thêm">+ ${esc(x)}</button>`).join("") + '<input id="ku-sm" maxlength="40" aria-label="Thêm nhãn phụ mới" placeholder="+ Nhãn mới, bấm Enter" enterkeyhint="done">';
  }
  const vePlat = () => $("#j_plat").innerHTML = PLAT.map(x => `<button type="button" class="ku-con" data-pl="${x}" aria-pressed="${f.plat.has(x)}">${x}</button>`).join("");
  const ten1 = (x, L) => L.find(y => same(x, y)) || W.cap(x.replace(/\s+/g, " ").trim().slice(0, 40)); // gõ lại nhãn đã có thì dùng đúng nhãn cũ
  function themChinh(el) { const v = el.value.trim(); if (!v) return; f.cat = ten1(v, cats()); f.tags = f.tags.filter(t => !same(t, f.cat)); veChinh(); vePhu(); preview() }
  function themPhu(v) { v = v.trim(); if (!v) return; const t = ten1(v, phu()); if (same(t, f.cat)) return; if (!f.them.includes(t)) f.them.push(t); if (!f.tags.some(x => same(x, t))) f.tags.push(t); vePhu(); preview() }
  const chot = () => { for (const [id, fn] of [["#ku-mm", el => themChinh(el)], ["#ku-sm", el => themPhu(el.value)]]) { const el = $(id); if (el?.value.trim()) fn(el) } }; // gõ nhãn mới mà quên bấm Enter

  /* ---------- Ảnh ---------- */
  function anh(file, key) { if (!file || !PICOK(file)) return log("❌ Chỉ nhận ảnh JPG, PNG, WebP, GIF hoặc AVIF."); if (file.size > 12e6) return log("❌ Ảnh quá nặng, chọn ảnh dưới 12 MB."); f[key + "F"] = file; f[key] = URL.createObjectURL(file); preview() }
  // Thả hoặc chọn vào ô nào thì vào ô đó. Dán Ctrl+V: vào ô chuột đang trỏ hoặc đang chọn; không trỏ ô nào thì ảnh vuông là logo, ảnh ngang là bìa
  const baoAnh = (t = "", nut = "", id = "") => $("#ku-anhb").innerHTML = t ? `${esc(t)}${nut ? ` <button type="button" class="lnk" id="${id}">${esc(nut)}</button>` : ""}` : "";
  const vuong = async file => { try { const b = await createImageBitmap(file), k = b.width / b.height; b.close?.(); return k > .8 && k < 1.25 } catch (e) { return false } };
  async function nhan(file, key) {
    if (!file) return; const g = f; baoAnh(); if (!PICOK(file)) return anh(file, key || "img"); const v = await vuong(file); if (g !== f || !f) return; // khung sửa đã đóng trong lúc đọc ảnh
    const k = key || (v ? "icon" : "img"); anh(file, k); if (f[k + "F"] !== file) return;
    if (!key && v) baoAnh("Ảnh vuông nên đã đặt làm logo.", "Dùng làm ảnh bìa", "ku-sangbia"); else if (k === "img" && v && !f.icon) baoAnh("Ảnh này vuông, giống logo hơn là ảnh bìa.", "Chuyển thành logo", "ku-sanglogo2"); else if (k === "icon" && !v) baoAnh("Ảnh này không vuông nên logo sẽ bị cắt hai bên.", "Dùng làm ảnh bìa", "ku-sangbia");
  }
  function chuyen(tu, den) { f[den] = f[tu]; f[den + "F"] = f[tu + "F"]; f[tu] = ""; f[tu + "F"] = null; preview(); baoAnh(den === "icon" ? "Đã chuyển thành logo." : "Đã chuyển thành ảnh bìa.") }
  const co = e => [...(e.dataTransfer?.types || [])].includes("Files"), oAnh = x => x?.closest?.("[data-anh]"), het = () => editor.querySelectorAll(".vao").forEach(x => x.classList.remove("vao"));
  editor.addEventListener("dragover", e => { if (co(e)) { e.preventDefault(); het(); oAnh(e.target)?.classList.add("vao") } });
  editor.addEventListener("dragleave", het);
  editor.addEventListener("drop", e => { if (!co(e)) return; e.preventDefault(); het(); const F = [...e.dataTransfer.files]; nhan(F.find(PICOK) || F[0], oAnh(e.target)?.dataset.anh) });
  document.addEventListener("paste", e => { if (!f || !form.classList.contains("on") || editor.hidden || e.defaultPrevented) return; const p = clipPics(e.clipboardData); if (!p.length || (e.clipboardData.getData("text/plain") && /^(input|textarea)$/i.test(e.target.tagName))) return; e.preventDefault(); nhan(p[0], (editor.querySelector("[data-anh]:hover") || oAnh(editor.querySelector("[data-anh] :focus-visible")))?.dataset.anh) });
  async function tai(key, name, max) { // nén rồi đưa lên kho, trả về đường dẫn
    const file = f[key + "F"], z = await squeeze(file, max, .84), p = `images/projects/${slugify(name) || "tien-ich"}-${key === "icon" ? "icon" : "anh"}-${rid()}.${z ? z.ext : (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg"}`;
    await put(p, z ? z.b64 : await fileB64(file), "Ảnh tiện ích: " + name); return p;
  }

  /* ---------- Đọc ô nhập, xem trước ---------- */
  function read() {
    const w = f.kind === "website", d = { ...(f.ref || {}) }, v = id => $(id).value.trim(), L = [];
    if (w) L.push({ ...(f.dau || {}), label: f.dau?.label || "Mở website", url: chuan(url.value) });
    for (const r of $("#ku-nut").children) { const [a, b] = r.querySelectorAll("input"), u = chuan(b.value); if (u) L.push({ label: a.value.trim() || W.host(u), url: u }) }
    Object.assign(d, { title: v("#j_title"), kind: f.kind, cat: f.cat, tags: w ? [...f.tags] : d.tags || [], desc: v("#j_desc"), why: v("#j_why"), howto: v("#j_how"), price: w ? v("#ku-gia") : v("#j_price"), links: L, img: f.img, icon: f.icon, plat: w ? d.plat : PLAT.filter(x => f.plat.has(x)), hidden: !$("#ku-visible").checked, lang: w ? $("#j_lang").value : d.lang, pin: w && $("#j_pin").checked, adult: w && $("#j_adult").checked });
    const o = !w && $("#j_own").checked; d.own = o; for (const [k, x] of [["status", v("#j_status")], ["version", v("#j_ver")], ["date", $("#j_date").value]]) o ? d[k] = x : delete d[k];
    for (const k of Object.keys(d)) if (k !== "own" && (d[k] === "" || d[k] === false || d[k] == null || (Array.isArray(d[k]) && !d[k].length))) delete d[k];
    return d;
  }
  const kiem = d => [...(f.kind === "website" ? [["Link", !!d.links?.[0]?.url]] : []), ["Tên", !!d.title], [f.kind === "website" ? "Mô tả" : "Giới thiệu", !!d.desc], [f.kind === "website" ? "Nhãn chính" : "Loại", !!d.cat]];
  function preview() {
    if (!f) return; const d = read(), w = f.kind === "website", s = seen(d); if (!d.title) s.title = w ? "Tên website" : "Tên công cụ"; if (!d.cat) s.cat = w ? "Chưa chọn nhóm" : "Chưa chọn loại";
    const P = (d.desc || "").split("\n").map(x => x.trim()).filter(Boolean), card = $("#ku-card"); card.className = "twr" + (w && kx === "gon" ? " gon" : "");
    card.innerHTML = w ? W.card(s, { color: d.cat ? mauCat() : "vang", desc: P.map(x => `<p>${esc(x)}</p>`).join("") || "<p>Mô tả sẽ hiện ở đây.</p>", on: d.pin })
      : `<article class="tw"><div class="twt">${s.img ? `<img class="ku-minh" src="${esc(s.img)}" alt="">` : ""}<div class="twn">${W.icon(s)}<div><h3>${esc(s.title)}</h3><small>${esc([s.cat, d.own ? "Kenrori làm" : "", (d.price || "").toLowerCase()].filter(Boolean).join(", ") + (d.plat ? ", chạy trên " + d.plat.join(", ") : ""))}</small></div></div>${P.map((x, i) => i ? `<p class="ku-y">${esc(x.replace(/^[-*•+]\s+/, ""))}</p>` : `<p>${esc(x)}</p>`).join("") || "<p>Lời giới thiệu sẽ hiện ở đây.</p>"}<p class="ku-nuts">${(d.links || []).map(l => `<span>${esc(l.label)}</span>`).join("")}${d.howto ? "<span>Hướng dẫn</span>" : ""}</p></div></article>`;
    const b = w ? W.bia(d) : { key: "" }; for (const x of $("#ku-bia").children) x.setAttribute("aria-pressed", String(x.dataset.bia === b.key)); $("#ku-rieng").hidden = !d.img || !!(w && b.key); $("#ku-ic").innerHTML = W.icon(s); $("#ku-icx").hidden = !d.icon;
    const n = [...(d.desc || "")].length, dem = $("#ku-dem"); dem.textContent = w ? `${n}/${DAI}` : ""; dem.className = n > DAI ? "qua" : ""; for (const x of document.querySelectorAll("[data-kx]")) x.setAttribute("aria-pressed", String(x.dataset.kx === kx));
    $("#ku-kiem").innerHTML = kiem(d).map(([t, ok]) => `<li class="${ok ? "ok" : ""}">${ok ? "Đã có" : "Thiếu"} ${t.toLowerCase()}</li>`).join("");
  }
  editor.addEventListener("input", e => { if (e.target === url) $("#ku-state").textContent = ""; if (e.target.name === "ku-m") { f.cat = e.target.value; f.tags = f.tags.filter(t => !same(t, f.cat)); vePhu(); veMau() } if (e.target.id === "j_own") own(); if (!/^ku-(mm|sm)$/.test(e.target.id)) preview() });
  editor.addEventListener("change", e => { const id = e.target.id; if (id === "j_img" || id === "j_icon") { const x = e.target.files[0]; e.target.value = ""; if (x) nhan(x, id.slice(2)) } else if (id === "ku-mm") themChinh(e.target); else if (id === "ku-sm") themPhu(e.target.value); else if (e.target === url && chuan(url.value)) { url.value = chuan(url.value); preview() } });
  editor.addEventListener("keydown", e => { if (e.key !== "Enter" || e.isComposing || e.target.tagName !== "INPUT" || /^(checkbox|file)$/.test(e.target.type)) return; e.preventDefault(); const id = e.target.id; // Enter trong ô nhập không đăng nhầm bài đang viết dở
    if (id === "ku-mm") { themChinh(e.target); $("#ku-main input:checked")?.focus() } else if (id === "ku-sm") { themPhu(e.target.value); $("#ku-sm").focus() } else if (e.target === url) layTin() });
  editor.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return; const a = b.dataset, lai = q => $(q)?.focus();
    if (a.bia) { f.img = W.src(a.bia); f.imgF = null; baoAnh(); preview() }
    else if (b.id === "ku-sanglogo" || b.id === "ku-sanglogo2") { chuyen("img", "icon"); $("#j_icon").focus() }
    else if (b.id === "ku-sangbia") { chuyen("icon", "img"); $("#j_img").focus() }
    else if (b.id === "ku-imgx") { f.img = ""; f.imgF = null; baoAnh(); preview(); $("#j_img").focus() }
    else if (b.id === "ku-icx") { f.icon = ""; f.iconF = null; baoAnh(); preview(); $("#j_icon").focus() }
    else if (a.tag) { f.tags = f.tags.some(t => same(t, a.tag)) ? f.tags.filter(t => !same(t, a.tag)) : [...f.tags, a.tag]; if (!f.them.includes(a.tag)) f.them.push(a.tag); vePhu(); preview(); lai(`#ku-sub [data-tag="${CSS.escape(a.tag)}"]`) }
    else if (a.goi) { themPhu(a.goi); lai("#ku-sm") }
    else if (a.pl) { f.plat.has(a.pl) ? f.plat.delete(a.pl) : f.plat.add(a.pl); vePlat(); preview(); lai(`#j_plat [data-pl="${a.pl}"]`) }
    else if (a.mau) chonMau(a.mau);
    else if (a.kx) { kx = a.kx; preview() }
    else if (b.id === "ku-nutt") nut().querySelector("input").focus();
    else if (a.nutx != null) { b.closest(".ku-nuth").remove(); preview(); $("#ku-nutt").focus() }
    else if (b.id === "ku-ai") layTin();
    else if (b.id === "ku-del") go();
  });

  /* ---------- Lấy thông tin từ link: chỉ điền ô còn trống ---------- */
  async function layTin() {
    const u = chuan(url.value), st = $("#ku-state"), b = $("#ku-ai"), mine = ++ticket; if (!u) { st.textContent = "Dán một link đầy đủ, ví dụ https://anilist.co"; return url.focus() }
    url.value = u; st.className = ""; st.textContent = "Đang đọc trang…"; b.disabled = true; let r, loi = "";
    try { r = await window.kenroriReadSite(u, { cats: groups().map(g => g.name), tags: subs().map(t => t.name) }) } catch (e) { loi = e.message }
    if (mine !== ticket || !f || chuan(url.value) !== u) { if (f && mine === ticket) b.disabled = false; return } // đã đổi link hoặc đóng khung sửa
    b.disabled = false; const lay = [], dien = (id, x, t) => { if (x && !$(id).value.trim()) { $(id).value = x; lay.push(t) } }, ma = W.host(u);
    if (r) {
      dien("#j_title", r.title && r.title !== r.host ? r.title : "", "tên"); if (!f.icon && r.icon) { f.icon = r.icon; lay.push("logo") } dien("#j_desc", r.desc, "mô tả");
      if (!$("#j_lang").value && r.lang) { const o = [...$("#j_lang").options].find(o => same(o.value, r.lang)); if (o) $("#j_lang").value = o.value }
      const c = !f.cat && r.cat ? groups().find(g => same(g.name, r.cat))?.name : ""; if (c) { f.cat = c; lay.push("nhãn chính") }
      const T = String(r.tags || "").split(",").map(x => x.trim()).filter(Boolean), co = phu(); if (!f.tags.length) for (const t of T) { const y = co.find(x => same(x, t)); if (y) f.tags.push(y); else if (f.goi.length < 6 && !same(t, f.cat) && !f.goi.some(x => same(x, t))) f.goi.push(W.cap(t.slice(0, 40))) }
      if (f.tags.length && T.length) lay.push("nhãn phụ"); veChinh(); vePhu(); if (!f.cat && r.cat) $("#ku-mm").value = W.cap(r.cat);
    }
    if (!$("#j_title").value.trim()) $("#j_title").value = W.cap(ma.split(".").slice(0, -1).join(".") || ma);
    st.className = lay.length ? "ok" : ""; st.textContent = [lay.length ? "Đã lấy " + lay.join(", ") + ". Bạn xem lại giúp." : loi || r?.note ? "" : "Không có gì mới để điền.", loi || r?.note || ""].filter(Boolean).join(" "); preview();
  }

  /* ---------- Đăng, gỡ ---------- */
  form.addEventListener("submit", async e => {
    e.preventDefault(); if (!step.hidden) return quaSua(true); if (editor.hidden || !f) return; chot(); preview();
    const d = read(), w = f.kind === "website", thieu = w && !d.links[0].url ? [url, "Dán link của trang trước đã."] : !d.title ? [$("#j_title"), "Hãy nhập tên."] : !d.cat ? [$("#ku-main input"), w ? "Hãy chọn một nhãn chính." : "Hãy chọn loại công cụ."] : null;
    if (thieu) { log("❌ " + thieu[1]); thieu[0].scrollIntoView({ block: "center" }); return thieu[0].focus({ preventScroll: true }) }
    if (w) { const k = trung(d.links[0].url, f.ref); if (k >= 0 && !confirm(`Link này đã có ở "${W.ten(data.projects[k])}". Vẫn lưu thêm?`)) return }
    const at = f.ref ? data.projects.indexOf(f.ref) : -1; if (f.ref && at < 0) return log("❌ Danh sách vừa thay đổi. Hãy bấm Hủy rồi mở lại mục này.");
    const moi = !f.ref, len = [];
    if (await update((moi ? "Thêm " : "Sửa ") + (w ? "website " : "công cụ ") + d.title, async () => {
      for (const [k, max] of [["img", 1200], ["icon", 256]]) if (f[k + "F"]) { log("Đang tải ảnh..."); const p = await tai(k, d.title, max); len.push([p, f[k]]); d[k] = p }
      if (w) data.projectGroups = nhom(); if (moi) data.projects.unshift(d); else data.projects[at] = d;
    }, () => { len.forEach(([p, u]) => blob.set(p, u)); show("home") })) toi($("#ku-add"));
  });
  async function go() {
    const at = data.projects.indexOf(f.ref); if (at < 0 || !confirm(`Gỡ "${W.ten(f.ref)}" khỏi web?`)) return;
    await update("Gỡ " + W.ten(f.ref), () => { data.projects.splice(at, 1) }, () => show("home")) && toi($("#ku-add"));
  }
  $("#manage").addEventListener("click", e => { const b = e.target.closest("button[data-p]"); if (b) sua(+b.dataset.p) }); // nút Sửa ở mục Nội dung đã đăng

  /* ---------- Nhãn ---------- */
  const dung = s => data.projects.filter(d => web(d) && (s.main ? same(cat(d), s.name) : W.tags(d).some(t => same(t, s.name)))), taken = (n, bo) => [...groups(), ...subs()].some(x => same(x.name, n) && !same(x.name, bo));
  const pickTag = (main, name) => { sel = { main, name, ten: name, mau: main ? groups().find(g => same(g.name, name))?.color : "", bao: "" } };
  function drawTags() {
    const G = groups(), S = subs(), soG = n => data.projects.filter(d => web(d) && same(cat(d), n)).length, nut1 = (main, n, so, i = "") => `<button type="button" data-n="${esc(n)}" data-main="${main ? 1 : ""}" aria-pressed="${!!sel && sel.main === main && same(sel.name, n)}">${i}<span>${esc(n)}</span><small>${so} trang</small></button>`;
    if (!sel && G.length) pickTag(true, G[0].name);
    const L = sel ? dung(sel) : [], khac = sel ? (sel.main ? G : S).filter(x => !same(x.name, sel.name)) : [];
    tagBox.innerHTML = `<div class="ku-cot"><section><h4>Nhãn chính</h4><p class="mu">Mỗi trang có đúng một. Đây là các nhóm lớn ở cột bên trái.</p><div class="ku-nhom">${G.map(g => nut1(true, g.name, soG(g.name), `<i style="--k:${W.MAU[g.color][0]}"></i>`)).join("")}</div><input data-moi="1" maxlength="40" aria-label="Thêm nhãn chính" placeholder="+ Thêm nhãn chính, gõ tên rồi bấm Enter" enterkeyhint="done"></section>
<section><h4>Nhãn phụ</h4><p class="mu">Mỗi trang gắn bao nhiêu cũng được, dùng để lọc thêm.</p>${S.length ? `<div class="ku-nhom hai">${S.map(t => nut1(false, t.name, t.n)).join("")}</div>` : ""}<input data-moi="" maxlength="40" aria-label="Thêm nhãn phụ" placeholder="+ Thêm nhãn phụ, gõ tên rồi bấm Enter" enterkeyhint="done"></section></div>
${sel ? `<aside class="ku-xt"><div class="ku-suan"><h4>Sửa nhãn ${sel.main ? "chính" : "phụ"}</h4><label for="ku-nt">Tên</label><input id="ku-nt" maxlength="40" value="${esc(sel.ten)}">${sel.main ? `<span class="ku-l" id="ku-nm">Màu</span>${oMau(sel.mau, "ku-nm")}` : ""}
<p class="ku-dungo"><b>${L.length ? `Đang dùng ở ${L.length} trang` : "Chưa trang nào dùng"}</b><br>${esc(L.map(W.ten).join(", "))}</p><button type="button" class="ku-n1" id="ku-nl">Lưu, áp dụng cho mọi trang</button>
${khac.length ? `<div class="ku-gop"><label for="ku-ng">Gộp vào nhãn khác</label><div class="ku-cap"><select id="ku-ng"><option value="">Chọn nhãn</option>${khac.map(x => `<option>${esc(x.name)}</option>`).join("")}</select><button type="button" class="ku-n2" id="ku-ngo">Gộp</button></div></div>` : ""}<button type="button" class="ku-xoa" id="ku-nx">Xóa nhãn này</button><p id="ku-nb" role="status">${esc(sel.bao)}</p></div></aside>` : ""}`;
  }
  const bao = t => { sel.bao = t; const p = $("#ku-nb"); if (p) p.textContent = t };
  const thay = vao => { for (const d of data.projects) if (web(d)) { if (sel.main) { if (same(cat(d), sel.name)) d.cat = vao } else if ((d.tags || []).some(t => same(t, sel.name))) { const o = []; for (const t of d.tags.map(t => same(t, sel.name) || same(t, vao) ? vao : t)) if (t && !o.some(x => same(x, t))) o.push(t); o.length ? d.tags = o : delete d.tags } } };
  const bo = () => { if (sel.main) data.projectGroups = data.projectGroups.filter(g => !same(g.name, sel.name)); else data.projectTags = data.projectTags.filter(t => !same(t, sel.name)) };
  async function themNhan(el) {
    const main = !!el.dataset.moi, v = W.cap(el.value.replace(/\s+/g, " ")); if (!v) return; if (taken(v)) { if (sel) bao(`Đã có nhãn "${v}".`); return log(`❌ Đã có nhãn "${v}".`) }
    if (await update("Thêm nhãn " + v, () => { data.projectGroups = groups(); main ? data.projectGroups.push({ name: v }) : data.projectTags.push(v) }, () => pickTag(main, v))) $(`#ku-tags [data-moi="${main ? 1 : ""}"]`).focus();
  }
  tagBox.addEventListener("keydown", e => { if (e.key !== "Enter" || e.isComposing || e.target.tagName !== "INPUT") return; e.preventDefault(); e.target.dataset.moi != null ? themNhan(e.target) : e.target.id === "ku-nt" && $("#ku-nl").click() });
  tagBox.addEventListener("input", e => { if (e.target.id === "ku-nt") { sel.ten = e.target.value; bao("") } });
  tagBox.addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b) return; const a = b.dataset;
    if (a.n != null) { pickTag(!!a.main, a.n); drawTags(); const x = $("#ku-tags [aria-pressed=true]"); x?.focus({ preventScroll: true }); if (innerWidth < 900) $(".ku-suan").scrollIntoView({ block: "nearest" }) }
    else if (a.mau) { sel.mau = a.mau; for (const x of tagBox.querySelectorAll("[data-mau]")) x.setAttribute("aria-pressed", String(x === b)) }
    else if (b.id === "ku-nl") {
      const t = sel.ten.replace(/\s+/g, " ").trim(), cu = sel.name; if (!t) return bao("Tên đang trống."); if (taken(t, cu)) return bao(`Đã có nhãn "${t}". Muốn nhập chung thì dùng Gộp.`);
      await update(t === cu ? "Đổi màu nhãn " + t : `Đổi nhãn ${cu} thành ${t}`, () => { data.projectGroups = groups(); thay(t); if (sel.main) { const g = data.projectGroups.find(g => same(g.name, cu)); g.name = t; g.color = sel.mau } else data.projectTags = subs().map(x => x.name).map(x => same(x, cu) ? t : x) }, () => { pickTag(sel.main, t); sel.bao = "Đã lưu." });
    }
    else if (b.id === "ku-ngo") { const v = $("#ku-ng").value; if (!v) return bao("Chọn nhãn muốn gộp vào."); const cu = sel.name; await update(`Gộp nhãn ${cu} vào ${v}`, () => { data.projectGroups = groups(); thay(v); bo() }, () => { pickTag(sel.main, v); sel.bao = `Đã gộp ${cu} vào ${v}.` }) }
    else if (b.id === "ku-nx") {
      const n = dung(sel).length; if (sel.main && n) return bao(`Còn ${n} trang dùng nhãn này. Hãy gộp vào nhãn khác trước, để không trang nào mất nhóm.`);
      if (!confirm(n ? `Xóa nhãn "${sel.name}" khỏi ${n} trang?` : `Xóa nhãn "${sel.name}"?`)) return; await update("Xóa nhãn " + sel.name, () => { data.projectGroups = groups(); thay(""); bo() }, () => { sel = null });
    }
  });

  new MutationObserver(draw).observe($("#manage"), { childList: true });
  new MutationObserver(draw).observe(form, { attributes: true, attributeFilter: ["class"] });
  if (typeof data !== "undefined" && data) draw();
})();
