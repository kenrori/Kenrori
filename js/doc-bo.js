/* Kenrori: đọc cả bộ đang dịch ngay trong trang Dịch truyện, trước khi tải về hoặc đăng.
   window.KDOC = { open(o) }
   o: { id, title, author, total, chapters: [{ t, html, k, bare }] từ KEPUB.weave, images, cover, src(k) -> các đoạn gốc, edit(k) }
   Nội dung lấy đúng bản ghép của file .epub nên thấy sao thì tải về vậy. Chỗ đang đọc và cỡ chữ nhớ trên máy này. */
(() => {
  const S = () => window.K26?.store || localStorage, get = (k, d) => { try { return JSON.parse(S().getItem(k)) ?? d } catch (e) { return d } }, set = (k, v) => { try { S().setItem(k, JSON.stringify(v)) } catch (e) { } };
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const sv = d => `<svg class="ktr-i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const I = { x: '<path d="M6 6l12 12M18 6 6 18"/>', list: '<path d="M8.5 6h12M8.5 12h12M8.5 18h12M4 6h.01M4 12h.01M4 18h.01"/>', a: '<path d="M3 18 8 6l5 12M4.8 14h6.4M14.5 18l3-7.5 3 7.5M15.7 15.3h3.7"/>', back: '<path d="m15 6-6 6 6 6"/>', next: '<path d="m9 6 6 6-6 6"/>', pen: '<path d="M4 20h4L19 9l-4-4L4 16zM13.3 6.7l4 4"/>', cmp: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M12 4.5v15"/>' };
  const FONT = { lora: ["Lora", '"Lora",Georgia,serif'], viet: ["Be Vietnam", '"Be Vietnam Pro",system-ui,sans-serif'], merri: ["Merriweather", '"Merriweather",Georgia,serif'] }, TONE = { web: "Theo web", giay: "Giấy", dem: "Đêm" };
  let dlg = null;
  function open(o) {
    dlg?.close();
    const C = o.chapters, U = [], url = i => { const x = o.images[i]; return x ? U[i] ??= URL.createObjectURL(new Blob([x.data], { type: x.type })) : "" };
    const P = Object.assign({ fs: 19, lh: 1.8, ff: "lora", tone: "web" }, get("kd_doc", {})), pos = get("kd_doc_pos", {}), was = pos[o.id];
    if (!FONT[P.ff]) P.ff = "lora"; if (!TONE[P.tone]) P.tone = "web";
    // Nhớ theo số thứ tự chương trong bộ, để dịch thêm chương ở giữa vẫn mở lại đúng chỗ
    let cur = -1, cmp = false, resume = was ? C.findIndex(c => c.k === was.k) : -1, t = 0;
    const d = dlg = document.createElement("dialog"); d.className = "kdoc"; d.setAttribute("aria-label", "Đọc " + o.title);
    d.innerHTML = `<header><button type="button" data-d="x" aria-label="Đóng trang đọc">${sv(I.x)}</button><div><b>${esc(o.title)}</b><small></small></div><button type="button" data-d="toc" aria-expanded="false" aria-label="Mục lục">${sv(I.list)}<span>Mục lục</span></button><button type="button" data-d="cmp" aria-pressed="false" aria-label="Đối chiếu bản gốc">${sv(I.cmp)}<span>Đối chiếu</span></button><button type="button" data-d="set" aria-expanded="false" aria-label="Kiểu chữ">${sv(I.a)}</button><i class="kd-bar"></i></header>
<nav aria-label="Mục lục" hidden><ol>${C.map((c, i) => `<li><button type="button" data-c="${i}">${esc(c.t)}</button></li>`).join("")}</ol></nav>
<form class="kd-set" hidden><label>Cỡ chữ <output>${P.fs}</output><input type="range" name="fs" min="15" max="28" step="1" value="${P.fs}"></label><label>Giãn dòng <output>${String(P.lh).replace(".", ",")}</output><input type="range" name="lh" min="1.4" max="2.4" step="0.1" value="${P.lh}"></label>
<fieldset><legend>Phông chữ</legend>${Object.entries(FONT).map(([k, v]) => `<label><input type="radio" name="ff" value="${k}"${k === P.ff ? " checked" : ""}><span style='font-family:${v[1]}'>${v[0]}</span></label>`).join("")}</fieldset>
<fieldset><legend>Nền</legend>${Object.entries(TONE).map(([k, v]) => `<label><input type="radio" name="tone" value="${k}"${k === P.tone ? " checked" : ""}><span>${v}</span></label>`).join("")}</fieldset></form>
<main tabindex="-1"><article></article></main>`;
    document.body.append(d);
    const $ = s => d.querySelector(s), main = $("main"), art = $("article"), toc = $("nav"), form = $(".kd-set"), B = k => $(`[data-d="${k}"]`);
    const style = () => { d.dataset.tone = P.tone; d.style.setProperty("--fs", P.fs + "px"); d.style.setProperty("--lh", P.lh); d.style.setProperty("--ff", FONT[P.ff][1]) };
    const show = (el, b, on) => { el.hidden = !on; B(b).setAttribute("aria-expanded", on) };
    const save = () => { if (cur < 0 || C[cur].k == null) return; const h = main.scrollHeight - main.clientHeight; pos[o.id] = { k: C[cur].k, r: h > 0 ? +(main.scrollTop / h).toFixed(4) : 0 }; const K = Object.keys(pos); if (K.length > 60) delete pos[K[0]]; set("kd_doc_pos", pos) };
    const bar = () => { const h = main.scrollHeight - main.clientHeight; $(".kd-bar").style.transform = `scaleX(${cur < 0 ? 0 : h > 0 ? Math.min(1, main.scrollTop / h) : 1})` };
    // Ghép đoạn gốc vào dưới từng đoạn dịch. Lệch số đoạn thì không ghép, tránh đặt nhầm câu
    function compare() {
      art.querySelectorAll(".kd-src").forEach(e => e.remove()); if (!cmp || cur < 0 || C[cur].k == null) return;
      const G = o.src(C[cur].k), Q = [...art.querySelectorAll(":scope > p")]; if (G.length !== Q.length) { const n = document.createElement("p"); n.className = "kd-src"; n.textContent = `Chương này lệch số đoạn (${G.length} gốc, ${Q.length} dịch) nên không ghép từng đoạn được.`; art.prepend(n); return }
      Q.forEach((p, i) => { const n = document.createElement("div"); n.className = "kd-src"; n.textContent = G[i]; p.after(n) });
    }
    function go(i, r = 0) {
      cur = i; const c = C[i]; d.dataset.at = i < 0 ? "bia" : "chuong";
      if (i < 0) {
        const cv = o.cover >= 0 ? url(o.cover) : "", n = C.filter(x => x.k != null).length;
        art.innerHTML = `<div class="kd-0">${cv ? `<img src="${cv}" alt="Bìa ${esc(o.title)}">` : ""}<h1>${esc(o.title)}</h1>${o.author ? `<p>${esc(o.author)}</p>` : ""}<p>${n < o.total ? `${n.toLocaleString("vi-VN")}/${o.total.toLocaleString("vi-VN")} chương đã dịch` : `${n.toLocaleString("vi-VN")} chương`}</p><button type="button" class="btn pri" data-d="start">${resume >= 0 ? "Đọc tiếp" : "Bắt đầu đọc"}</button>${resume >= 0 ? `<small>${esc(C[resume].t)}</small>` : ""}</div>`;
      } else {
        const go = (x, k, s) => `<button type="button" data-c="${x}"${C[x] || x === -1 ? "" : " disabled"}>${s ? "" : sv(I.back)}<span><small>${k}</small>${esc(C[x]?.t || (x === -1 ? "Trang bìa" : "Hết"))}</span>${s ? sv(I.next) : ""}</button>`;
        // html do KEPUB.weave tạo và đã thoát ký tự, chỉ thay mốc ảnh bằng địa chỉ thật
        art.innerHTML = (c.bare ? "" : `<h2>${esc(c.t)}</h2>`) + c.html.replace(/src="img:(\d+)"/g, (m, k) => `src="${url(+k)}"`) + `<div class="kd-ft">${c.k != null ? `<button type="button" class="kd-ed" data-d="edit">${sv(I.pen)}Sửa chương này</button>` : ""}<div>${go(i - 1, "Trước", 0)}${go(i + 1, "Sau", 1)}</div></div>`;
      }
      $("header small").textContent = c ? c.t : o.author || ""; B("cmp").hidden = i < 0 || c.k == null; compare();
      const on = toc.querySelector("[aria-current]"); on?.removeAttribute("aria-current"); const b = toc.querySelector(`[data-c="${i}"]`); if (b) { b.setAttribute("aria-current", "true"); if (!toc.hidden) b.scrollIntoView({ block: "nearest" }) }
      main.scrollTop = 0; if (r > 0) requestAnimationFrame(() => { main.scrollTop = r * (main.scrollHeight - main.clientHeight); bar() }); bar(); if (i >= 0 && !r) save(); main.focus({ preventScroll: true });
    }
    const wide = () => matchMedia("(min-width:1100px)").matches;
    d.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) { if (e.target.closest("main")) { show(form, "set", false); if (!wide()) show(toc, "toc", false) } return }
      if (b.dataset.c !== undefined) { go(+b.dataset.c); if (!wide()) show(toc, "toc", false); return }
      const k = b.dataset.d;
      if (k === "x") d.close(); else if (k === "toc") { show(form, "set", false); show(toc, "toc", toc.hidden); toc.querySelector("[aria-current]")?.scrollIntoView({ block: "center" }) } else if (k === "set") { if (!wide()) show(toc, "toc", false); show(form, "set", form.hidden) }
      else if (k === "cmp") { const h = main.scrollHeight, r = main.scrollTop / h; cmp = !cmp; b.setAttribute("aria-pressed", cmp); compare(); main.scrollTop = r * main.scrollHeight }
      else if (k === "start") resume >= 0 ? go(resume, was.r) : go(0);
      else if (k === "edit") { const n = C[cur].k; d.close(); o.edit(n) }
    });
    form.addEventListener("submit", e => e.preventDefault());
    form.addEventListener("input", e => { const x = e.target; P[x.name] = x.type === "range" ? +x.value : x.value; if (x.type === "range") x.parentNode.querySelector("output").textContent = x.value.replace(".", ","); style(); set("kd_doc", P); bar() });
    main.addEventListener("scroll", () => { bar(); clearTimeout(t); t = setTimeout(save, 250) }, { passive: true });
    d.addEventListener("keydown", e => { if (e.target.closest("form") || e.altKey || e.ctrlKey || e.metaKey) return; const s = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (s && cur + s >= -1 && C[cur + s] || s === -1 && cur === 0) { e.preventDefault(); go(cur + s) } });
    // Esc hoặc nút Quay lại của Android: đóng bảng đang mở trước, rồi mới đóng trang đọc
    d.addEventListener("cancel", e => { if (!form.hidden || !toc.hidden && !wide()) { e.preventDefault(); show(form, "set", false); if (!wide()) show(toc, "toc", false) } });
    const off = () => d.close(); addEventListener("hashchange", off);
    d.addEventListener("close", () => { clearTimeout(t); save(); removeEventListener("hashchange", off); document.documentElement.classList.remove("kdoc-on"); U.forEach(u => u && URL.revokeObjectURL(u)); d.remove(); if (dlg === d) dlg = null });
    document.documentElement.classList.add("kdoc-on"); style(); d.showModal(); if (wide()) show(toc, "toc", true); go(-1);
  }
  window.KDOC = { open };
})();
