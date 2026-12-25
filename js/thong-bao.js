/* Kenrori: thông báo của nhóm. Dải một dòng ở trên cùng, các tin thay nhau trượt lên, tự ẩn sau ít giây; nút chuông ở đầu mọi trang để xem lại.
   Dữ liệu: site.notices = [{ id, k: loại, t: tiêu đề, b: nội dung, u: link, ul: chữ trên nút, d: ngày hiện, end: ngày cuối cùng còn hiện, pin: ghim, bell: chỉ để trong chuông }]
            site.noticeHide = số giây dải tự ẩn, 0 là không tự ẩn, không có thì 20.
   Trong tiêu đề và nội dung, [chữ](https://...) thành chữ có gắn link.
   window.KTB = { TYPES, list(site), all(site), row(tin, mở, đãxem), line(tin), link(u), start(site) }. Trang quản trị dùng chung để xem trước.
   Mọi chữ do chủ web nhập đều được mã hóa trước khi đưa vào trang; link chỉ nhận https hoặc địa chỉ trong web. */
(() => {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const svg = p => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const TYPES = {
    tin: ["Tin tức", '<path d="M4 10v4h3l7 4V6l-7 4H4z"/><path d="M17.5 9.5a4 4 0 0 1 0 5M8 14.5l1 5h2.5l-1-4"/>'],
    truyen: ["Truyện mới", '<path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.500V5c-3-.5-6 0-8 1.500zM12 6.500V19.5"/>'],
    sukien: ["Sự kiện", '<path d="M4 9h16v3H4zM5.5 12v8h13v-8M12 9v11"/><path d="M12 9C9 9 7 7.8 7 6.2 7 4.9 8 4 9.2 4 11 4 12 6.5 12 9zm0 0c3 0 5-1.2 5-2.800C17 4.9 16 4 14.8 4 13 4 12 6.5 12 9z"/>'],
    quantrong: ["Quan trọng", '<path d="M12 4 21 19.500H3z"/><path d="M12 10v4.500M12 17v.1"/>'],
    baotri: ["Bảo trì", '<path d="M14.5 6.500a4 4 0 0 0-5.3 5L4 16.7 7.3 20l5.2-5.200a4 4 0 0 0 5-5.300L15 12l-3-3z"/>']
  };
  const BELL = '<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.5 2h-15z"/><path d="M10 20.500a2.2 2.2 0 0 0 4 0"/>', DOWN = '<path d="m6 9 6 6 6-6"/>', GO = '<path d="m9 6 6 6-6 6"/>', PIN = '<path d="M9 4h6l-.8 6 3.3 3.500h-11L9.8 10zM12 13.500V20"/>';
  const p2 = n => String(n).padStart(2, "0"), today = () => { const d = new Date(); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}` };
  const DAY = /^\d{4}-\d\d-\d\d$/, days = d => Math.round((Date.parse(today()) - Date.parse(d)) / 864e5);
  const when = d => { if (!DAY.test(d || "")) return ""; const n = days(d); return n <= 0 ? "Hôm nay" : n === 1 ? "Hôm qua" : n < 7 ? n + " ngày trước" : d.split("-").reverse().join("/") };
  const link = u => { u = String(u || "").trim(); const m = /^https:\/\/(?:kenrori\.pages\.dev|kenrori\.github\.io\/Kenrori)\/?(?:index\.html)?(#.+)$/i.exec(u); if (m) u = m[1]; return /^#[^\s"'<>]+$/.test(u) || /^https:\/\/[^\s"'<>]+$/i.test(u) ? u : "" };
  // Tin đang hiện: tới ngày, chưa hết hạn. Tin ghim đứng trước, còn lại mới nhất trước. Bản cũ chỉ có một dòng announce thì coi là một tin.
  const all = site => { const S = site || {}; return (Array.isArray(S.notices) ? S.notices : S.announce && S.announce.text ? [{ id: "cu-" + S.announce.text, k: "tin", t: S.announce.text, u: S.announce.url }] : []).filter(n => n && typeof n === "object" && String(n.t || "").trim() && n.id) };
  const list = site => { const T = today(); return all(site).filter(n => (!DAY.test(n.d || "") || n.d <= T) && (!DAY.test(n.end || "") || n.end >= T)).map((n, i) => [n, i]).sort(([a, i], [b, j]) => !!b.pin - !!a.pin || String(b.d || "").localeCompare(String(a.d || "")) || i - j).map(x => x[0]) };
  const type = n => TYPES[n.k] ? n.k : "tin";
  const LK = /\[([^\[\]\n]{1,120})\]\(([^()\s]+)\)|https:\/\/[^\s<]+?(?=[.,;:!?)]*(?:\s|$))/g, out = u => u.startsWith("#") ? "" : ' target="_blank" rel="noopener"';
  // Chữ thường được mã hóa, [chữ](link) và địa chỉ https thành thẻ a. Link không hợp lệ thì giữ nguyên chữ đã gõ
  const inl = t => { let o = "", at = 0; t = String(t || ""); for (const m of t.matchAll(LK)) { const u = link(m[2] || m[0]); o += esc(t.slice(at, m.index)) + (u ? `<a href="${esc(u)}"${out(u)}>${esc(m[1] || m[0].replace(/^https:\/\//, ""))}</a>` : esc(m[0])); at = m.index + m[0].length } return o + esc(t.slice(at)) };
  const plain = t => String(t || "").replace(/\[([^\[\]\n]{1,120})\]\(([^()\s]+)\)/g, (m, a, u) => link(u) ? a : m), linked = t => /<a /.test(inl(t));
  const text = b => String(b || "").trim().split(/\n{2,}/).map(p => `<p>${inl(p).replace(/\n/g, "<br>")}</p>`).join("");
  let uid = 0;
  // Một dòng tin: có nội dung thì bấm để mở ra, chỉ có link thì bấm là đi, không có gì thêm thì chỉ để đọc
  function row(n, open, seen) {
    const k = type(n), [name, ico] = TYPES[k], u = link(n.u), body = String(n.b || "").trim() || (linked(n.t) ? n.t : ""), id = "ntcb-" + ++uid, w = when(n.d);
    const head = `<i class="ntc-i">${svg(ico)}</i><span class="ntc-x"><span class="ntc-m"><b>${name}</b>${n.pin ? `<em title="Đang ghim">${svg(PIN)}<span class="ntc-sr">Đang ghim</span></em>` : ""}${w ? `<time datetime="${n.d}">${w}</time>` : ""}</span><span class="ntc-t">${esc(plain(n.t))}</span></span>${seen ? "" : '<i class="ntc-new"><span class="ntc-sr">Chưa đọc</span></i>'}`;
    const cls = `ntc ntc-${k}${open && body ? " open" : ""}${seen ? "" : " new"}`;
    if (!body) return `<li class="${cls}" data-ntc="${esc(n.id)}">${u ? `<a class="ntc-r" href="${esc(u)}"${out(u)}>${head}${svg(GO).replace('class="i"', 'class="i ntc-c"')}</a>` : `<div class="ntc-r">${head}</div>`}</li>`;
    return `<li class="${cls}" data-ntc="${esc(n.id)}"><button type="button" class="ntc-r" aria-expanded="${!!open}" aria-controls="${id}">${head}${svg(DOWN).replace('class="i"', 'class="i ntc-c"')}</button><div class="ntc-b" id="${id}"${open ? "" : " inert"}><div>${text(body)}${u ? `<a class="btn pri" href="${esc(u)}"${out(u)}>${esc(String(n.ul || "").trim() || "Xem thêm")}</a>` : ""}</div></div></li>`;
  }
  // Ruột của dải một dòng: chữ theo màu của loại tin, có nội dung thì thêm nút mở trong chuông, chỉ có link thì thêm link ở cuối
  function line(n) { const k = type(n), u = link(n.u), t = String(n.ul || "").trim(); return `<i class="ntc-i" title="${TYPES[k][0]}">${svg(TYPES[k][1])}</i><p><span>${inl(String(n.t).replace(/\s+/g, " "))}${String(n.b || "").trim() ? ` <button type="button" data-ntcgo>${esc(t && !u ? t : "Xem thêm")}</button>` : u ? ` <a href="${esc(u)}"${out(u)}>${esc(t || "Xem thêm")}</a>` : ""}</span></p>` }
  const flip = b => { const li = b.closest(".ntc"), on = !li.classList.contains("open"); li.classList.toggle("open", on); b.setAttribute("aria-expanded", on); li.querySelector(".ntc-b").inert = !on; return on };

  /* ---------- Trên web đọc ---------- */
  const $ = s => document.querySelector(s); let L = [], SEEN = new Set();
  const read = () => { try { SEEN = new Set(JSON.parse(localStorage.getItem("tb") || "[]")) } catch (e) { SEEN = new Set() } };
  const mark = ids => { const n = SEEN.size; ids.forEach(i => SEEN.add(i)); if (SEEN.size === n) return; try { localStorage.setItem("tb", JSON.stringify([...SEEN].slice(-80))) } catch (e) {} paint() };
  const fresh = () => L.filter(n => !SEEN.has(n.id)).length;
  // Chuông và chấm "chưa đọc" đổi theo ngay, không vẽ lại cả bảng nên tin đang mở vẫn mở
  function paint() {
    const b = $("#ntcb"), n = fresh(); if (b) { b.hidden = !L.length; b.classList.toggle("new", n > 0); b.innerHTML = svg(BELL) + (n ? `<span class="ntc-n" aria-hidden="true">${n > 9 ? "9+" : n}</span>` : ""); const t = n ? `Thông báo, ${n} tin chưa đọc` : "Thông báo"; b.setAttribute("aria-label", t); b.title = t }
    document.querySelectorAll(".ntc.new").forEach(li => { if (SEEN.has(li.dataset.ntc)) { li.classList.remove("new"); li.querySelector(".ntc-new")?.remove() } });
  }
  /* Dải một dòng ở trên cùng. Bấm ✕ thì các tin đó không hiện lại nữa, tự ẩn thì chỉ ẩn trong lần ghé này; cả hai đều xem lại được ở chuông. */
  const get = (st, k) => { try { return JSON.parse(st().getItem(k) || "[]") } catch (e) { return [] } }, add = (st, k, ids) => { try { st().setItem(k, JSON.stringify([...new Set([...get(st, k), ...ids])].slice(-80))) } catch (e) {} };
  const LSt = () => localStorage, SSt = () => sessionStorage;
  function strip(sec) {
    const bar = $("#ntct"), off = new Set([...get(LSt, "tbx"), ...get(SSt, "tbh")]), S = L.filter(n => !n.bell && !off.has(n.id)).slice(0, 6); if (!bar || !S.length) return; const calm = matchMedia("(prefers-reduced-motion:reduce)").matches || document.documentElement.classList.contains("rm");
    bar.innerHTML = `<div class="ntct-w"></div><button type="button" class="ntct-x" aria-label="Đóng thông báo" title="Đóng, xem lại ở nút chuông">${svg('<path d="M6 6l12 12M18 6 6 18"/>')}</button>${sec ? '<i class="ntct-b" aria-hidden="true"></i>' : ""}`; bar.hidden = false;
    const w = bar.firstElementChild, line1 = bar.querySelector(".ntct-b"); let at = -1, stay = 0, left = sec * 1000, hold = false, last = Date.now(); const shown = new Set();
    const next = () => { at = (at + 1) % S.length; const n = S[at], d = document.createElement("div"), old = w.lastElementChild; d.className = `ntct-l ntc-${type(n)}`; d.dataset.ntc = n.id; d.innerHTML = line(n); bar.className = "ntc ntc-" + type(n); w.append(d); shown.add(n.id);
      if (old) { old.classList.add("up"); old.inert = true; setTimeout(() => old.remove(), calm ? 0 : 420); d.classList.add("in") }
      // Tin dài hơn một dòng: đứng yên một chút rồi trôi ngang cho đọc hết; máy tắt chuyển động thì cắt bằng dấu ba chấm
      const p = d.querySelector("p"), t = p.firstElementChild, x = p.scrollWidth - p.clientWidth, go = x > 4 && !calm ? x / 90 * 1000 : 0; if (go) { p.classList.add("run"); t.animate([{ transform: "none" }, { transform: `translateX(${-x - 22}px)` }], { duration: go, delay: 1400, fill: "forwards" }) }
      stay = Math.max(4500, go ? go + 2900 : 0) };
    const shut = keep => { clearInterval(tick); const ids = S.map(n => n.id); add(keep ? LSt : SSt, keep ? "tbx" : "tbh", ids); mark(keep ? ids : [...shown]); if (bar.contains(document.activeElement)) $("#ntcb")?.focus({ preventScroll: true });
      const h = bar.offsetHeight; if (h && bar.getBoundingClientRect().bottom <= 0) { bar.hidden = true; if (!CSS.supports("overflow-anchor", "auto")) scrollBy({ top: -h, behavior: "instant" }); return } bar.classList.add("out"); setTimeout(() => { bar.hidden = true }, calm ? 0 : 300) };
    bar.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") hold = true }); bar.addEventListener("pointerleave", () => { hold = false }); bar.addEventListener("pointerdown", () => { hold = true }); for (const t of ["pointerup", "pointercancel"]) bar.addEventListener(t, e => { if (e.pointerType !== "mouse") hold = false });
    bar.addEventListener("click", e => { if (e.target.closest(".ntct-x")) shut(true); else if (e.target.closest("[data-ntcgo]") || !e.target.closest("a")) panel(S[at].id) }); next();
    // Chỉ đếm khi dải đang nằm trên màn hình; rê chuột, chạm giữ, mở hộp khác hay chuyển sang thẻ khác thì dừng cả chữ lẫn thời gian
    const tick = setInterval(() => { const now = Date.now(), d = Math.min(1000, now - last); last = now; const stop = document.hidden || hold || !!bar.querySelector(":focus-visible") || !!$("dialog[open]") || bar.getBoundingClientRect().bottom <= 8;
      for (const a of w.getAnimations?.({ subtree: true }) || []) if (a.effect?.target?.tagName === "SPAN") stop ? a.pause() : a.playState === "paused" && a.play(); if (stop) return;
      if (sec) { left -= d; line1.style.transform = `scaleX(${Math.max(0, left / sec / 1000)})`; if (left <= 0) return shut(false) } if (S.length > 1 && (stay -= d) <= 0) next() }, 250);
  }
  // Hộp thông báo: máy tính là khung nhỏ dưới chuông, điện thoại là tấm trượt từ dưới lên
  function panel(id) {
    let d = $("#ntcw"); if (d) return d.close(); d = document.createElement("dialog"); d.id = "ntcw"; d.setAttribute("aria-labelledby", "ntcw-h");
    d.innerHTML = `<div class="ntcw-h"><h2 id="ntcw-h">Thông báo</h2><button type="button" class="ib" data-x aria-label="Đóng">${svg('<path d="M6 6l12 12M18 6 6 18"/>')}</button></div><ul class="ntc-l">${L.map(n => row(n, n.id === id, SEEN.has(n.id))).join("")}</ul>`;
    document.body.append(d); const b = $("#ntcb"), r = b.getBoundingClientRect(); d.style.setProperty("--ntcr", Math.max(12, document.documentElement.clientWidth - r.right - 6) + "px"); d.style.setProperty("--ntct", Math.max(8, r.bottom + 8) + "px");
    d.addEventListener("close", () => { d.remove(); mark(L.map(n => n.id)) }); d.addEventListener("click", e => { if (e.target === d || e.target.closest("[data-x]")) d.close(); else if (e.target.closest("a")) setTimeout(() => d.open && d.close()) });
    d.showModal ? d.showModal() : d.setAttribute("open", ""); if (id) d.querySelector(".ntc.open")?.scrollIntoView({ block: "nearest" });
  }
  function start(site) {
    L = list(site); read(); paint(); strip(site && Number.isFinite(site.noticeHide) ? Math.max(0, Math.min(120, site.noticeHide)) : 20); $("#ntcb")?.addEventListener("click", () => panel());
    document.addEventListener("click", e => { const b = e.target.closest?.("button.ntc-r"); if (b) { if (flip(b)) mark([b.closest(".ntc").dataset.ntc]) } else { const a = e.target.closest?.("a.ntc-r"); if (a) mark([a.closest(".ntc").dataset.ntc]) } });
    addEventListener("storage", e => { if (e.key === "tb") { read(); paint() } });
  }
  window.KTB = { TYPES, list, all, row, line, plain, link, when, today, flip, start };
})();
