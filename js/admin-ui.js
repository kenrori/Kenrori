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
    const GRP = [["Chung", /Thông báo|Giới thiệu|Mục trên menu|Cách hiện tên|RSS/], ["Cộng đồng", /Bình luận|Kiểm duyệt|Emote|Sáng tác|độ tuổi|Phông chữ/], ["Trợ lý Kiku", /trợ lý/i], ["Kết nối", /Supabase|Discord|GoatCounter/], ["Bảo trì", /gói \.zip|Cập nhật web/]];
    secs.forEach((x, i) => { x.g = (GRP.find(([, r]) => r.test(x.t)) || ["Khác"])[0]; x.i = i });
    const wrap = document.createElement("div"); wrap.className = "sset";
    const nav = document.createElement("nav"); nav.className = "ssnav"; nav.setAttribute("aria-label", "Các mục cài đặt");
    const body = document.createElement("div"); body.className = "ssbody";
    (secs[0]?.els[0] || save).before(wrap); wrap.append(nav, body);
    secs.forEach(x => { const sec = document.createElement("section"); sec.className = "sgrp"; sec.dataset.i = x.i; x.els.forEach(el => sec.append(el)); body.append(sec); x.el = sec });
    body.append(save); save.classList.add("ssave");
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
