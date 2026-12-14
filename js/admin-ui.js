/* Kenrori Admin 3: khung bộ truyện dùng chung, AI dùng chung, cài đặt chia mục, danh sách nội dung ngay trong từng trang.
   Chỉ sắp xếp lại giao diện và gọi lại các nút sẵn có của admin.js, không đổi cách lưu dữ liệu. */
(() => {
  const q = s => document.querySelector(s), main = q("main"), ph = q(".ph");
  if (!main || !ph || typeof tab !== "function") return;
  const E = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const curPanel = () => { const p = main.querySelector(":scope > .panel.on:not(#p-sgl)") || (q("#p-sgl").classList.contains("on") ? q("#p-sgl") : null); return p ? p.id.slice(2) : "" };
  const later = fn => { let t = 0; return () => { if (t) return; t = requestAnimationFrame(() => { t = 0; fn() }) } };

  /* ---------- Thanh tiêu đề: nút AI dùng chung và trạng thái lưu ---------- */
  const phr = document.createElement("div"); phr.className = "phr";
  phr.innerHTML = '<button type="button" class="aichip" id="aichip" aria-haspopup="dialog"><i aria-hidden="true"></i><span>AI</span></button>';
  ph.append(phr); const live = q("#livechip"); if (live) phr.append(live);
  const crumb = document.createElement("button"); crumb.type = "button"; crumb.className = "crumb"; crumb.hidden = true;
  crumb.innerHTML = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>Tất cả bộ truyện';
  ph.prepend(crumb);
  crumb.onclick = () => { if (WS.dirty && !confirm("Bỏ các thay đổi chưa lưu ở trang Bộ truyện?")) return; WS.dirty = false; RET = null; tab("ws"); wsHome() };

  /* ---------- Hộp Dịch vụ AI: một chỗ cho mọi công cụ ---------- */
  const aiw = document.createElement("div"); aiw.id = "aiw"; aiw.hidden = true; aiw.setAttribute("role", "dialog"); aiw.setAttribute("aria-modal", "true"); aiw.setAttribute("aria-labelledby", "aiw_h");
  aiw.innerHTML = '<div class="aiwb"><div class="aiwh"><div><h3 id="aiw_h">Dịch vụ AI dùng chung</h3><p class="mu">Dùng cho Dịch chương, Nhập file, Rà soát văn phong và công cụ dịch. Thêm một lần là mọi nơi đều dùng được.</p></div><button type="button" class="sec sm" id="aiw_x">Đóng</button></div><div id="aiw_c"></div></div>';
  document.body.append(aiw);
  const pvh = [...document.querySelectorAll("#t_set h4")].find(h => /Dịch vụ AI/.test(h.textContent));
  if (pvh) {
    const box = q("#aiw_c"), take = [pvh.nextElementSibling, q("#pv_list"), q("#t_set .pvadd")].filter(Boolean);
    const sum = document.createElement("div"); sum.className = "aisum"; sum.innerHTML = '<span id="t_aisum"></span><button type="button" class="sec sm" data-aiopen>Cài đặt dịch vụ AI</button>';
    pvh.before(sum); take.forEach(x => box.append(x)); pvh.remove();
  }
  const isum = q("#i_trsum"); if (isum && !isum.nextElementSibling?.matches?.("[data-aiopen]")) { const b = document.createElement("button"); b.type = "button"; b.className = "sec sm"; b.dataset.aiopen = ""; b.textContent = "Cài đặt dịch vụ AI"; isum.after(b) }
  let aiLast = null;
  const aiOpen = () => { aiLast = document.activeElement; aiw.hidden = false; document.body.classList.add("aiwo"); q("#aiw_x").focus() };
  const aiClose = () => { aiw.hidden = true; document.body.classList.remove("aiwo"); aiChip(); try { if (typeof impTrSync === "function" && q("#p-imp").classList.contains("on")) impTrSync() } catch (e) {} aiLast?.focus?.() };
  document.addEventListener("click", e => { if (e.target.closest("[data-aiopen],#aichip")) { e.preventDefault(); aiOpen() } });
  q("#aiw_x").onclick = aiClose; aiw.addEventListener("click", e => { if (e.target === aiw) aiClose() });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !aiw.hidden) { e.preventDefault(); aiClose() } });
  function aiChip() {
    let L = []; try { L = PROV.filter(p => p.on) } catch (e) {}
    const c = q("#aichip"), name = L.length ? (typeof pvName === "function" ? pvName(L[0]) : L[0].type) : "";
    c.classList.toggle("ok", !!L.length); c.querySelector("span").textContent = L.length ? "AI: " + name.replace(/\s*\(.*\)$/, "") : "AI: chưa cài";
    c.title = L.length ? `Đang bật ${L.length} dịch vụ AI. Bấm để thêm hoặc đổi.` : "Chưa có dịch vụ AI. Bấm để thêm khóa.";
    const s = q("#t_aisum"); if (s) s.textContent = L.length ? `Đang bật ${L.length} dịch vụ AI: ${L.map(p => pvName(p)).join(", ")}.` : "Chưa có dịch vụ AI nào.";
  }
  window.aiChip = aiChip; aiChip();

  /* ---------- Bảng tên riêng của một bộ (trang riêng trong khung bộ) ---------- */
  const sgl = document.createElement("div"); sgl.className = "panel"; sgl.id = "p-sgl";
  sgl.innerHTML = `<h3>Bảng tên</h3><p class="mu">Bảng tên và ghi chú của bộ này được dùng chung cho Dịch chương, Nhập file và Rà soát văn phong. Mỗi dòng một tên: <code>tên gốc = tên dịch</code>.</p>
<label for="sg_gl">Bảng tên riêng <small id="sg_n"></small></label><textarea id="sg_gl" spellcheck="false" placeholder="ルイズ = Louise&#10;才人 = Saito"></textarea>
<label for="sg_nt">Ghi chú cho AI <small>(xưng hô, giọng nhân vật, thuật ngữ)</small></label><textarea id="sg_nt" placeholder="Louise gọi Saito là ngươi, xưng ta."></textarea>
<div class="acts"><button type="button" id="sg_push">Lưu lên repo</button><button type="button" class="sec" id="sg_pull">Lấy bản trên repo</button></div>
<p class="mu" style="margin-top:10px">Chưa bấm Lưu thì bảng tên vẫn được nhớ trên máy này. Lưu lên repo để dùng ở máy khác.</p>`;
  main.append(sgl);
  const sgCount = () => { const n = q("#sg_gl").value.split("\n").filter(l => /\S\s*=\s*\S/.test(l)).length; q("#sg_n").textContent = n ? `(${n} tên)` : "" };
  const sgToTr = () => { const a = q("#t_gl"), b = q("#t_notes"); a.value = q("#sg_gl").value; b.value = q("#sg_nt").value; a.dispatchEvent(new Event("input")); b.dispatchEvent(new Event("input")) };
  function openSgl() {
    if (WS.dirty) return log("❌ Hãy Lưu thay đổi hoặc Hoàn tác trước");
    if (WS.k !== "novels") return;
    trFill(); q("#t_ser").value = WS.i; trSer();
    q("#sg_gl").value = q("#t_gl").value; q("#sg_nt").value = q("#t_notes").value; sgCount();
    RET = "ws"; tab("sgl"); sgl.classList.add("on"); upd();
  }
  q("#sg_gl").addEventListener("input", () => { sgToTr(); sgCount() }); q("#sg_nt").addEventListener("input", sgToTr);
  q("#sg_push").onclick = () => { sgToTr(); q("#gl_push").click() };
  q("#sg_pull").onclick = () => run(async () => {
    if (!trSlug) throw new Error("Hãy chọn bộ truyện"); GL = await glFetch(); const t = GL[trSlug] || "", nt = GL[trSlug + "#notes"] || "";
    if (!t && !nt) throw new Error("Repo chưa có bảng tên hay ghi chú cho bộ này");
    if ((q("#sg_gl").value.trim() || q("#sg_nt").value.trim()) && !confirm("Ghi đè bảng tên và ghi chú đang có trên máy này bằng bản trên repo?")) return;
    q("#sg_gl").value = t; q("#sg_nt").value = nt; sgToTr(); sgCount(); log("✅ Đã lấy bảng tên và ghi chú từ repo.");
  });

  /* ---------- Khung một bộ truyện: số liệu và các mục con, đi theo mọi trang của bộ ---------- */
  const sb = document.createElement("div"); sb.id = "sbar"; sb.className = "sbar"; sb.hidden = true; ph.after(sb);
  const INS = ["tr", "imp", "series", "vol", "edit", "sgl"];
  const ser = () => (WS.k && data && data[WS.k] && data[WS.k][WS.i]) || null;
  function ctx() {
    const k = curPanel(), s = ser(); if (!s) return "";
    if (k === "ws") return q("#ws_one").hidden ? "" : "ws";
    return RET === "ws" && INS.includes(k) ? k : "";
  }
  const back = () => { if (curPanel() !== "ws") { RET = "ws"; goRet() } };
  const ACT = {
    ws: () => { if (curPanel() === "ws") wsPark(); else back() },
    add: () => { back(); if (!q("#p-chap").classList.contains("inws")) q("#ws_addb").click() },
    tr: () => { back(); q("#ws_tr").click() },
    imp: () => { back(); q("#ws_imp").click() },
    mb: () => { back(); q("#ws_mb").click() },
    sgl: () => openSgl(),
    series: () => { back(); q("#ws_edit").click() },
    vol: () => { if (WS.dirty) return log("❌ Hãy Lưu thay đổi hoặc Hoàn tác trước"); let b = q(`#manage button[data-v="${WS.k}|${WS.i}"]`); if (!b) { q("#m_q").value = ""; manage(); b = q(`#manage button[data-v="${WS.k}|${WS.i}"]`) } RET = "ws"; b?.click() }
  };
  sb.addEventListener("click", e => { const b = e.target.closest("[data-sb]"); if (!b) return; const f = ACT[b.dataset.sb]; if (f) f() });
  let sig = "";
  function upd() {
    const c = ctx(), s = ser(), on = !!c;
    if (sgl.classList.contains("on") && main.querySelector(":scope > .panel.on:not(#p-sgl)")) sgl.classList.remove("on");
    document.body.classList.toggle("insr", on); if (crumb.hidden === on) crumb.hidden = !on;
    if (!on) { if (!sb.hidden) sb.hidden = true; if (ph.dataset.sr) { delete ph.dataset.sr } sig = ""; return }
    const nov = WS.k === "novels", ch = s.chapters, vols = new Set(ch.map(x => (x.vol || "").trim()).filter(Boolean)).size;
    const words = nov ? ch.reduce((a, x) => a + (+x.words || 0), 0) : 0, last = ch.reduce((a, x) => (x.date || "") > a ? x.date : a, "");
    let draft = false; try { const d = JSON.parse(localStorage.getItem("dr:" + s.slug) || "null"); draft = !!(d && ((d.i || "").trim() || (d.o || "").trim())) } catch (e) {}
    const act = c === "ws" ? (q("#p-chap").classList.contains("inws") ? "add" : "ws") : c === "edit" ? "ws" : c;
    const T = [["ws", "Chương"], ["add", "Thêm chương"], nov && ["tr", "Dịch chương"], nov && ["imp", "Nhập file"], !nov && ["mb", "Đăng nhiều chương"], nov && ["sgl", "Bảng tên"], ["series", "Thông tin bộ"], ["vol", "Tập và bìa"]].filter(Boolean);
    const st = (n, l, cls = "") => `<span class="sst ${cls}"><b>${n}</b><small>${l}</small></span>`;
    const html = `<div class="sstats">${st(ch.length.toLocaleString("vi-VN"), "chương")}${st(vols, "tập")}${nov ? st(words >= 1e6 ? (words / 1e6).toLocaleString("vi-VN", { maximumFractionDigits: 1 }) + " tr" : words.toLocaleString("vi-VN"), "chữ") : ""}${draft ? st("1", "bản dịch dở", "warn") : ""}${last ? st(last.split("-").reverse().slice(0, 2).join("/"), "chương mới nhất") : ""}</div><div class="stabs" role="tablist" aria-label="Các mục của bộ truyện">${T.map(([k, l]) => `<button type="button" role="tab" data-sb="${k}" aria-selected="${k === act}"${k === act ? ' class="on"' : ""}>${l}</button>`).join("")}</div>`;
    const where = c === "ws" ? "ws" : "top", ns = where + "|" + html;
    if (ns !== sig) { sig = ns; sb.innerHTML = html }
    if (where === "ws") { const h = q("#ws_one .wsh"); if (h && h.nextElementSibling !== sb) h.after(sb) } else if (ph.nextElementSibling !== sb) ph.after(sb);
    if (sb.hidden) sb.hidden = false;
    const t = q("#ptitle"); if (t.textContent !== s.title) t.textContent = s.title; ph.dataset.sr = "1";
  }
  new MutationObserver(later(upd)).observe(main, { attributes: true, attributeFilter: ["class", "hidden"], subtree: true });
  window.sbarUpd = upd; upd();

  /* ---------- Sửa chương: ngăn bên có bảng tên, danh sách chương, công cụ AI và thông tin bộ ---------- */
  const pe = q("#p-edit");
  if (pe) {
    const edm = document.createElement("div"); edm.className = "edm";
    const eds = document.createElement("aside"); eds.className = "eds"; eds.setAttribute("aria-label", "Công cụ khi sửa chương");
    const kids = [...pe.children].filter(el => !(el.tagName === "H3" && el === pe.firstElementChild));
    const grid = document.createElement("div"); grid.className = "edg"; pe.append(grid); grid.append(edm, eds); kids.forEach(el => edm.append(el));
    eds.innerHTML = `<div class="edt" role="tablist" aria-label="Ngăn bên"><button type="button" role="tab" data-et="gl">Bảng tên</button><button type="button" role="tab" data-et="ch">Chương</button><button type="button" role="tab" data-et="ai">AI</button><button type="button" role="tab" data-et="sr">Bộ</button></div><div class="edb" id="ed_b"></div>`;
    let ET = localStorage.getItem("edtab") || "gl", EK = "", base = null, glAdd = { a: "", b: "" };
    const ta = () => q("#e_text"), slugOf = () => ed && data[ed.k] && data[ed.k][ed.i] ? data[ed.k][ed.i].slug : "";
    const glText = sl => { try { return localStorage.getItem("gl:" + sl) ?? GL[sl] ?? "" } catch (e) { return GL[sl] || "" } };
    const glList = sl => glText(sl).split("\n").map(l => { const m = /^\s*(.+?)\s*=\s*(.+?)\s*$/.exec(l); return m ? [m[1], m[2]] : null }).filter(Boolean);
    const isText = () => ed && ed.k === "novels" && !q("#e_novel").hidden;
    const dirty = () => base && (q("#e_title").value !== base.t || q("#e_vol").value !== base.v || (isText() && ta().value !== base.x));
    const glSaveLocal = (sl, txt) => { try { localStorage.setItem("gl:" + sl, txt) } catch (e) {} if (trSlug === sl) { q("#t_gl").value = txt } };
    function edDraw() {
      if (!ed) return; const s = data[ed.k][ed.i], c = s.chapters[ed.j], sl = s.slug, txt = isText();
      if (!txt && ET === "gl") ET = "ch";
      eds.querySelectorAll("[data-et]").forEach(b => { const on = b.dataset.et === ET; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); b.hidden = (b.dataset.et === "gl" || b.dataset.et === "ai") && !txt });
      const B = q("#ed_b");
      if (ET === "gl") {
        const L = glList(sl), body = ta().value, qv = (q("#ed_glq")?.value || "").trim().toLowerCase();
        const left = L.filter(([a, b]) => a !== b && a.length > 1 && body.includes(a)).map(([a, b]) => [a, b, body.split(a).length - 1]);
        const rows = L.filter(([a, b]) => !qv || (a + " " + b).toLowerCase().includes(qv));
        B.innerHTML = `${left.length ? `<div class="edw"><b>Tên gốc còn sót trong chương</b>${left.map(([a, b, n]) => `<div class="edwr"><span><code>${E(a)}</code> nên là <b>${E(b)}</b>, ${n} chỗ</span><button type="button" class="sm" data-glfix="${E(a)}">Thay</button></div>`).join("")}${left.length > 1 ? '<button type="button" class="sm sec" data-glfix="*">Thay hết</button>' : ""}</div>` : ""}
<input type="search" id="ed_glq" placeholder="Tìm trong ${L.length} tên của bộ" aria-label="Tìm trong bảng tên" value="${E(qv)}">
<div class="edgl">${rows.length ? rows.slice(0, 300).map(([a, b]) => `<button type="button" class="edgr" data-glins="${E(b)}" title="Bấm để chèn ${E(b)} vào chỗ con trỏ"><span>${E(a)}</span><b>${E(b)}</b></button>`).join("") : `<p class="mu">${L.length ? "Không có tên nào khớp." : "Bộ này chưa có bảng tên."}</p>`}</div>
<div class="edadd"><b>Thêm tên</b><p class="mu">Bôi đen một tên trong chương rồi bấm Lấy chữ đang chọn.</p><label for="ed_ga">Tên gốc</label><input id="ed_ga" value="${E(glAdd.a)}" placeholder="ルイズ"><label for="ed_gb">Tên dịch</label><input id="ed_gb" value="${E(glAdd.b)}" placeholder="Louise"><div class="acts"><button type="button" class="sm sec" data-glsel>Lấy chữ đang chọn</button><button type="button" class="sm" data-gladd>Thêm vào bảng tên</button></div></div>
<div class="acts"><button type="button" class="sm sec" data-glpush>Lưu bảng tên lên repo</button></div>`;
      } else if (ET === "ch") {
        const C = s.chapters, v = (c.vol || "").trim(), L = C.map((x, j) => [x, j]).filter(([x]) => (x.vol || "").trim() === v);
        B.innerHTML = `<div class="acts ednav"><button type="button" class="sm sec" data-edgo="${ed.j - 1}"${ed.j > 0 ? "" : " disabled"}>Chương trước</button><button type="button" class="sm sec" data-edgo="${ed.j + 1}"${ed.j < C.length - 1 ? "" : " disabled"}>Chương sau</button></div><p class="edv">${v ? E(v) : "Chưa có tập"}</p><div class="edcl">${L.map(([x, j]) => `<button type="button" class="edcr${j === ed.j ? " on" : ""}" data-edgo="${j}"${j === ed.j ? ' aria-current="true"' : ""}><small>${j + 1}</small><span>${E(x.t)}</span></button>`).join("")}</div>`;
        const cur = B.querySelector(".edcr.on"); if (cur) cur.scrollIntoView({ block: "nearest" });
      } else if (ET === "ai") {
        let n = 0; try { n = PROV.filter(p => p.on).length } catch (e) {}
        B.innerHTML = `<p class="mu">${n ? `Đang bật ${n} dịch vụ AI.` : "Chưa có dịch vụ AI nào."} <button type="button" class="lnk" data-aiopen>${n ? "Đổi" : "Thêm khóa AI"}</button></p>
<button type="button" class="edai" data-edtt="rv"><b>Rà soát văn phong</b><span>AI đề xuất cách viết mượt hơn, bạn duyệt từng đoạn.</span></button>
<button type="button" class="edai" data-edtt="vc"><b>Soát chính tả</b><span>Tìm từ sai vần, đặt dấu sai, lỗi hay gặp.</span></button>
<button type="button" class="edai" data-edtt="rp"><b>Tìm và thay</b><span>Đổi tên nhân vật hay một từ trong cả chương.</span></button>
<p class="mu">Các công cụ mở ngay trên ô nội dung, bảng tên và ghi chú của bộ được dùng kèm.</p>`;
      } else {
        const nt = (() => { try { return localStorage.getItem("nt:" + sl) ?? GL[sl + "#notes"] ?? "" } catch (e) { return "" } })();
        B.innerHTML = `<p class="edst"><b>${E(s.title)}</b><span>${E(ed.k === "manga" ? "Manga" : s.format || "Light Novel")}, ${E(s.status || "Đang dịch")}, ${s.chapters.length} chương</span></p>${(s.genres || []).length ? `<div class="edtags">${s.genres.map(g => `<span>${E(g)}</span>`).join("")}</div>` : ""}${nt.trim() ? `<b class="edh">Ghi chú cho AI</b><p class="ednt">${E(nt)}</p>` : ""}<div class="acts"><button type="button" class="sm sec" data-edsr="series">Sửa thông tin bộ</button>${ed.k === "novels" ? '<button type="button" class="sm sec" data-edsr="sgl">Mở bảng tên đầy đủ</button>' : ""}</div>`;
      }
    }
    eds.addEventListener("click", e => {
      const t = e.target.closest("[data-et]"); if (t) { ET = t.dataset.et; try { localStorage.setItem("edtab", ET) } catch (x) {} edDraw(); return }
      const g = e.target.closest("[data-edgo]"); if (g) { const j = +g.dataset.edgo; if (!ed || j === ed.j || j < 0 || j >= data[ed.k][ed.i].chapters.length) return; if (dirty() && !confirm("Chương này có thay đổi chưa lưu. Bỏ thay đổi và mở chương khác?")) return; base = null; RET = "ws"; goEdit(ed.k, ed.i, j); return }
      const ins = e.target.closest("[data-glins]"); if (ins && isText()) { const a = ta(), v = ins.dataset.glins, p0 = a.selectionStart ?? a.value.length, p1 = a.selectionEnd ?? p0; a.focus(); a.setRangeText(v, p0, p1, "end"); a.dispatchEvent(new Event("input", { bubbles: true })); return }
      const fx = e.target.closest("[data-glfix]"); if (fx) { const L = glList(slugOf()), w = fx.dataset.glfix, P = w === "*" ? L : L.filter(([a]) => a === w); let x = ta().value, n = 0; P.forEach(([a, b]) => { if (a === b || a.length < 2) return; const parts = x.split(a); n += parts.length - 1; x = parts.join(b) }); if (n) { ta().value = x; ta().dispatchEvent(new Event("input", { bubbles: true })); log(`✅ Đã thay ${n} chỗ. Nhớ bấm Lưu thay đổi.`) } edDraw(); return }
      if (e.target.closest("[data-glsel]")) { const a = ta(), sel = a.value.slice(a.selectionStart, a.selectionEnd).trim(); if (!sel) return log("Hãy bôi đen một tên trong ô nội dung trước."); glAdd.b = sel.slice(0, 60); q("#ed_gb").value = glAdd.b; q("#ed_ga").focus(); return }
      if (e.target.closest("[data-gladd]")) { const a = q("#ed_ga").value.trim(), b = q("#ed_gb").value.trim(), sl = slugOf(); if (!a || !b) return log("Hãy nhập cả tên gốc và tên dịch."); if (/[=\n]/.test(a + b)) return log("Tên không được có dấu = hoặc xuống dòng.");
        const cur = glText(sl), L = glList(sl); if (L.some(([x]) => x === a)) return log(`Bảng tên đã có "${a}".`); glSaveLocal(sl, (cur.trim() ? cur.replace(/\s+$/, "") + "\n" : "") + a + " = " + b); glAdd = { a: "", b: "" }; log(`✅ Đã thêm "${a} = ${b}" vào bảng tên trên máy này. Bấm Lưu bảng tên lên repo để dùng ở máy khác.`); edDraw(); return }
      if (e.target.closest("[data-glpush]")) { const sl = slugOf(); trFill(); q("#t_ser").value = ed.i; trSer(); q("#t_gl").value = glText(sl); q("#gl_push").click(); return }
      const tt = e.target.closest("[data-edtt]"); if (tt) { const b = q(`#tt_e_text [data-tt="${tt.dataset.edtt}"]`); if (b) { if (b.getAttribute("aria-expanded") !== "true") b.click(); q("#tt_e_text").scrollIntoView({ block: "start", behavior: "smooth" }) } return }
      const sr = e.target.closest("[data-edsr]"); if (sr) { if (dirty() && !confirm("Chương này có thay đổi chưa lưu. Vẫn rời trang?")) return; base = null; const k = sr.dataset.edsr; wsOpen(ed.k, ed.i); if (k === "series") q("#ws_edit").click(); else openSgl(); return }
    });
    eds.addEventListener("input", e => { if (e.target.id === "ed_glq") { const p = e.target.selectionStart; edDraw(); const n = q("#ed_glq"); n.focus(); n.setSelectionRange(p, p) } else if (e.target.id === "ed_ga") glAdd.a = e.target.value; else if (e.target.id === "ed_gb") glAdd.b = e.target.value });
    let glT = 0; q("#e_text").addEventListener("input", () => { if (ET !== "gl") return; clearTimeout(glT); glT = setTimeout(() => { if (document.activeElement && eds.contains(document.activeElement)) return; edDraw() }, 800) });
    pe.addEventListener("submit", () => { base = null; EK = "" });
    const edWatch = () => {
      if (!pe.classList.contains("on") || !ed) { EK = ""; return }
      main.classList.add("wide");
      const k = ed.k + "|" + ed.i + "|" + ed.j; if (k === EK) return;
      if (/^Đang tải nội dung chương/.test(q("#log")?.textContent || "")) return; // chờ tải xong mới ghi lại bản gốc để biết có sửa hay chưa
      EK = k;
      base = { t: q("#e_title").value, v: q("#e_vol").value, x: isText() ? ta().value : "" }; glAdd = { a: "", b: "" }; edDraw();
    };
    new MutationObserver(later(edWatch)).observe(pe, { attributes: true, attributeFilter: ["class"] });
    const lg = q("#log"); if (lg) new MutationObserver(later(edWatch)).observe(lg, { childList: true, characterData: true, subtree: true }); // mở chương khác khi đang ở trang sửa
  }

  /* ---------- Cài đặt trang web: chia mục, có ô tìm ---------- */
  const site = q("#p-site");
  if (site) {
    const save = site.lastElementChild, secs = []; let curS = null;
    for (const el of [...site.children]) {
      if (el === save || (el.tagName === "H3" && el === site.firstElementChild)) continue;
      if (el.classList.contains("upk")) { const h = el.querySelector("h4"); secs.push({ t: h ? h.textContent.trim() : "Cập nhật web", els: [el] }); curS = null; continue }
      if (el.tagName === "H4") { curS = { t: el.textContent.trim(), els: [el] }; secs.push(curS); continue }
      if (curS) curS.els.push(el);
    }
    // Gộp các mục nhỏ cùng chủ đề vào một thẻ; tiêu đề cũ thành tiêu đề khối nhỏ bên trong (ô tìm vẫn tìm được)
    const MERGE = [
      ["Thông báo đầu trang", "Chung", [/^Thông báo đầu trang/]],
      ["Thông tin nhóm", "Chung", [/^Giới thiệu và liên hệ/, /^Địa chỉ web cho RSS/]],
      ["Hiển thị trên web", "Chung", [/^Mục trên menu/, /^Cách hiện tên/, /^Phông chữ cho danh hiệu/]],
      ["Bình luận", "Cộng đồng", [/^Bình luận/, /^Kiểm duyệt bình luận/, /^Emote cho bình luận/]],
      ["Khu Sáng tác", "Cộng đồng", [/^Khu Sáng tác/]],
      ["Trợ lý Kiku", "Cộng đồng", [/^Trợ lý ở góc web/, /trợ lý/i]],
      ["Cảnh báo độ tuổi theo thể loại", "Cộng đồng", [/^Cảnh báo độ tuổi/]],
      ["Dịch vụ kết nối", "Hệ thống", [/^Supabase/, /^Báo chương mới lên Discord/, /^Thống kê lượt xem/]],
      ["Cập nhật web bằng gói .zip", "Hệ thống", [/gói \.zip|Cập nhật web/]]];
    const used = new Set(), out = [];
    MERGE.forEach(([t, g, rs]) => { const kids = []; rs.forEach(r => secs.forEach((x, k) => { if (!used.has(k) && r.test(x.t)) { used.add(k); kids.push(x) } }));
      if (!kids.length) return;
      if (kids.length === 1) { out.push({ ...kids[0], g }); return }
      const h = document.createElement("h4"); h.textContent = t; const els = [h];
      kids.forEach(x => { const hd = x.els[0].tagName === "H4" ? x.els[0] : x.els[0].querySelector("h4"); if (hd) hd.classList.add("ssub"); els.push(...x.els) });
      out.push({ t, g, els }) });
    secs.forEach((x, k) => { if (!used.has(k)) out.push({ ...x, g: "Khác" }) });
    secs.length = 0; secs.push(...out);
    const GRP = [["Chung"], ["Cộng đồng"], ["Hệ thống"]];
    secs.forEach((x, i) => { x.i = i });
    const wrap = document.createElement("div"); wrap.className = "sset";
    const nav = document.createElement("nav"); nav.className = "ssnav"; nav.setAttribute("aria-label", "Các mục cài đặt");
    const body = document.createElement("div"); body.className = "ssbody";
    (secs[0]?.els[0] || save).before(wrap); wrap.append(nav, body);
    secs.forEach(x => { const sec = document.createElement("section"); sec.className = "sgrp"; sec.dataset.i = x.i; x.els.forEach(el => sec.append(el)); body.append(sec); x.el = sec });
    body.append(save); save.classList.add("ssave"); save.insertAdjacentHTML("afterbegin", '<span class="sshint">Thay đổi chỉ có hiệu lực sau khi bấm Lưu cài đặt.</span>');
    // Xem trước thông báo đầu trang ngay dưới ô nhập
    const at = q("#a_text"), au = q("#a_url");
    if (at) { const pv = document.createElement("div"); pv.className = "sspv"; pv.innerHTML = '<small>Xem trước trên web</small><div class="sspvb" aria-live="polite"></div>'; at.closest(".g2").after(pv);
      const draw = () => { const t = at.value.trim(), b = pv.querySelector(".sspvb"); b.classList.toggle("off", !t); b.innerHTML = t ? (au && au.value.trim() ? `<u>${E(t)}</u>` : E(t)) + '<i aria-hidden="true">✕</i>' : "Đang tắt: để trống nội dung thì web không hiện thông báo."; };
      at.addEventListener("input", draw); if (au) au.addEventListener("input", draw); draw(); new MutationObserver(draw).observe(at, { attributes: true }); setTimeout(draw, 800); document.addEventListener("click", e => { if (e.target.closest("#tabs")) setTimeout(draw, 50) }) }
    const groups = [...new Set([...GRP.map(g => g[0]), "Khác"])].filter(g => secs.some(x => x.g === g));
    nav.innerHTML = `<input type="search" id="ss_q" placeholder="Tìm cài đặt, ví dụ: Discord" aria-label="Tìm cài đặt">` + groups.map(g => `<p class="ssg">${g}</p>` + secs.filter(x => x.g === g).map(x => `<button type="button" data-ss="${x.i}">${E(x.t.replace(/\s*\(.*\)$/, ""))}</button>`).join("")).join("") + '<p class="ssnone mu" hidden>Không có mục nào khớp.</p>';
    const fold = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase();
    const first = groups.map(g => secs.find(x => x.g === g)).find(Boolean); let pick = first ? first.i : 0; try { const r = localStorage.getItem("ssec"), v = +r; if (r !== null && r !== "" && secs[v]) pick = v } catch (e) {}
    const show = () => {
      const qv = fold(q("#ss_q").value.trim()); let n = 0;
      secs.forEach(x => { const hit = qv ? fold(x.el.textContent + " " + [...x.el.querySelectorAll("input,textarea")].map(i => i.placeholder).join(" ")).includes(qv) : x.i === pick; x.el.hidden = !hit; if (hit) n++;
        const b = nav.querySelector(`[data-ss="${x.i}"]`); b.classList.toggle("on", !qv && x.i === pick); b.hidden = !!qv && !hit; if (!qv && x.i === pick) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current") });
      nav.querySelector(".ssnone").hidden = n > 0;
    };
    nav.addEventListener("click", e => { const b = e.target.closest("[data-ss]"); if (!b) return; pick = +b.dataset.ss; try { localStorage.setItem("ssec", pick) } catch (x) {} q("#ss_q").value = ""; show(); site.scrollIntoView({ block: "start" }) });
    q("#ss_q").addEventListener("input", show); q("#ss_q").addEventListener("keydown", e => { if (e.key === "Enter") e.preventDefault() });
    show();
  }

  /* ---------- Tiện ích, mẹo, liên kết, video: danh sách đang có ngay dưới ô thêm ---------- */
  const CL = [["p-proj", "projects", "Tiện ích đang có"], ["p-tip", "tips", "Mẹo đang có"], ["p-link", "links", "Liên kết đang có"], ["p-vid", "videos", "Video đang có"]];
  CL.forEach(([pid, k, l]) => { const p = q("#" + pid); if (!p) return; const d = document.createElement("div"); d.className = "clist"; d.dataset.ck = k; d.innerHTML = `<h4>${l} <span class="cnt"></span></h4><div class="lst"></div><h4 class="clnew">Thêm mới hoặc sửa</h4>`; const intro = p.querySelector(":scope > p.mu"); if (intro) intro.after(d); else p.prepend(d) });
  function cRender() {
    if (typeof data === "undefined" || !data) return;
    CL.forEach(([, k]) => { const d = q(`.clist[data-ck="${k}"]`); if (!d || !data) return; const L = data[k] || [];
      d.querySelector(".cnt").textContent = L.length ? L.length + " mục" : "";
      d.querySelector(".lst").innerHTML = L.length ? L.map((x, i) => `<div class="li"><span class="lt">${E(x.title)}${x.game ? ` <em>${E(x.game)}</em>` : ""}${x.status ? ` <em>${E(x.status)}</em>` : ""}</span>${k === "projects" ? `<button type="button" class="sec sm" data-cp="${i}">Sửa</button>` : ""}<button type="button" class="dng sm" data-cd="${k}|${i}">Gỡ</button></div>`).join("") : '<p class="mu">Chưa có mục nào.</p>' });
  }
  const fwd = sel => { let b = q("#manage " + sel); if (!b) { q("#m_q").value = ""; manage(); b = q("#manage " + sel) } b?.click() };
  document.addEventListener("click", e => { const p = e.target.closest("[data-cp]"), d = e.target.closest("[data-cd]"); if (p) { fwd(`button[data-p="${p.dataset.cp}"]`); q("#p-proj").scrollIntoView({ block: "start" }) } else if (d) fwd(`button[data-d="${d.dataset.cd}"]`) });
  new MutationObserver(later(cRender)).observe(q("#manage"), { childList: true });
  cRender();
})();
