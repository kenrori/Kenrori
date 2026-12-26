/* Kenrori: phần chính của web đọc */
const VER = (() => { try { return new URL(document.currentScript.src).searchParams.get("v") || "" } catch (e) { return "" } })();
/* ============ DATA: CHỈ CẦN SỬA PHẦN NÀY ============ */
const DATA = { tips: [], links: [], guides: [], novels: [], manga: [], videos: [], projects: [], site: {} };
/* Nội dung thật nằm trong data.json và được sửa qua trang quản trị (admin.html). */
/* ============ CÔNG CỤ TÍCH HỢP ============ */
const W = x => x.trim() ? x.trim().split(/\s+/).length : 0;
/* ============ CODE ============ */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? "").normalize("NFC").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmtD = d => d ? d.split("-").reverse().join("/") : "";
const NF = new Intl.NumberFormat("vi-VN"), fmtN = n => n ? NF.format(Number(n)) + " chữ" : ""; // dùng chung một bộ định dạng: tạo mới cho từng dòng thì danh sách trăm chương bị khựng
const TC0 = new Map(); // tên đã viết hoa -> tên gốc, để màu bìa tạm không đổi
const hue = t => [...(TC0.get(t) ?? t)].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
/* Viết hoa chữ cái đầu của mỗi chữ (chỉ khi hiển thị, không sửa dữ liệu gốc). */
const tcap = t => typeof t === "string" ? t.split(/(\s+)/).map(w => w.replace(/^([^\p{L}\p{N}]*)(\p{Ll})/u, (m, a, b) => a + b.toLocaleUpperCase("vi"))).join("") : t;
const applyTcap = () => { if (DATA.site.tcap === false) return; for (const k of Object.values(KEY)) for (const s of DATA[k] || []) { const t = tcap(s.title); if (t !== s.title) { TC0.set(t, s.title); s._t0 = s.title; s.title = t } for (const c of s.chapters || []) c.t = tcap(c.t) } };
const ls = { get: k => { try { return localStorage.getItem(k) } catch (e) {} }, set: (k, v) => { try { localStorage.setItem(k, v) } catch (e) {} ls.onw?.(k) }, del: k => { try { localStorage.removeItem(k) } catch (e) {} ls.onw?.(k) } }; // onw: js/thu-vien.js nghe để đồng bộ
const ADM = !!ls.get("cfg2");
// Ảnh trang của chương: chương có r2 thì ảnh nằm ở kho Cloudflare R2 (địa chỉ trong cài đặt trang web), cùng đường dẫn như trên GitHub
const pgList = c => { const L = c.pages || Array.from({ length: c.n || 0 }, (_, k) => c.dir + String(k + 1).padStart(c.pad || 2, "0") + "." + (c.ext || "jpg")); const b = c.r2 && DATA.site && DATA.site.r2; return b ? L.map(p => b.replace(/\/?$/, "/") + p) : L };
const imgTag = s => s ? `<img src="${esc(s)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : "";
/* Ảnh bìa: mỗi images/x.jpg có bản nhỏ images/x.s.webp rộng 320px (trang quản trị tạo lúc tải bìa lên). Trình duyệt tự chọn bản vừa đủ nét cho cỡ ô;
   thiếu bản nhỏ thì lùi về ảnh gốc */
const covS = u => /^images\/[\w.-]+\.(?:jpe?g|png|webp)$/i.test(u || "") && !/\.s\.webp$/i.test(u) ? u.replace(/\.\w+$/, ".s.webp") : "";
const covSet = (u, sizes) => { const m = covS(u); return `src="${esc(u)}"${m ? ` srcset="${esc(m)} 320w, ${esc(u)} 600w" sizes="${sizes}"` : ""} loading="lazy" decoding="async" onerror="covErr(this)"` };
const covTag = (u, sizes = "(max-width:760px) 118px, 190px") => u ? `<img ${covSet(u, sizes)} alt="">` : "";
function covErr(i) { if (!i.hasAttribute("srcset")) return i.remove(); const m = covS(i.getAttribute("src")); i.removeAttribute("srcset"); i.removeAttribute("sizes"); document.querySelectorAll(".hb").forEach(b => { if (m && b.style.backgroundImage.includes(m)) b.style.backgroundImage = `url("${i.getAttribute("src")}")` }) }
const ic = p => `<svg class="i" viewBox="0 0 24 24">${p}</svg>`;
const I = {
  cards: '<rect x="7" y="3" width="13" height="17" rx="2"/><path d="M4 6.5v12A2.5 2.5 0 0 0 6.5 21H15"/><path d="m13.5 8 1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.3-2.4 1.3.5-2.6-1.9-1.8 2.6-.4z"/>',
  shield: '<path d="M12 3 5 6v6c0 4.4 3 7.6 7 9 4-1.4 7-4.6 7-9V6z"/><path d="m9 12 2 2 4-4"/>', users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', bmark: '<path d="M6 3h12v18l-6-4.5L6 21z"/>', check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
  trans: '<path d="M4 5h8M8 3v2M10 5c-1 4-3.5 7-6 8.5M6 9c1 2 3 3.5 5 4.5M13 21l4-9 4 9M14.5 18h5"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  tag: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.5"/>', box: '<path d="m3 7.5 9-4.5 9 4.5v9L12 21l-9-4.5z"/><path d="m3 7.5 9 4.5 9-4.5M12 12v9"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3z"/>', tool: '<path d="M14.5 6.5a4 4 0 0 1 5.3-3.8L17 5.5l1.5 1.5 2.8-2.8a4 4 0 0 1-5.3 5.3L7 18.5a2.1 2.1 0 0 1-3-3z"/>',
  video: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/>', link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>', crown: '<path d="m3 8 4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>', gem: '<path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20"/>',
  box2: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18"/>', rank: '<path d="M8 21V11H3v10zM15 21V4H9v17zM21 21v-7h-5v7z"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  home: '<path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  book: '<path d="M4 19.5V5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2.5zM20 19v3H6"/>',
  game: '<rect x="2" y="7" width="20" height="12" rx="4"/><path d="M7 11v4M5 13h4M15 12h.01M18 14h.01"/>',
  more: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
  next: '<path d="m9 18 6-6-6-6"/>', prev: '<path d="m15 18-6-6 6-6"/>',
  star: '<path d="m12 3 2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.4 6.5 20.3l1-6.2L3 9.7l6.2-.9z"/>',
  play: '<path d="M7 4v16l13-8z"/>', img: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>', share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>', dl: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/>', plus: '<path d="M12 5v14M5 12h14"/>'
};
DATA.projects = (DATA.projects || []).filter(d => !d.hidden);
DATA.site ??= {};
const KEY = { novel: "novels", manga: "manga" }, app = $("#app"), EMPTY = '<p class="empty">Chưa có nội dung.</p>';
const NAV = [["home", "home", "Trang chủ"], ["tim-kiem", "search", "Tìm truyện"], ["library", "bmark", "Thư viện"],
  ["—", "", "Kệ truyện"], ["novels", "#ff00ff", "Light Novel"], ["webnovel", "#ffd84d", "Web Novel"], ["manga", "#2bb6a3", "Manga"], ["sang-tac", "#8b6cff", "Sáng tác"],
  ["—", "", "Cộng đồng"], ["tu-luyen", "crown", "Tu luyện"], ["gacha", "cards", "Gacha"], ["blog", "edit", "Blog"], ["tips", "bulb", "Mẹo game"], ["videos", "video", "Video Vietsub"],
  ["~", "", ""], ["cong-cu", "tool", "Công cụ"], ["dich", "trans", "Dịch truyện"], ["tien-ich", "spark", "Tiện ích"],
  ["—", "", "Quản lý"], ["kiem-duyet", "shield", "Kiểm duyệt"], ["kiem-duyet/tai-khoan", "users", "Thành viên"], ["kiem-duyet/tu-luyen", "gem", "Cửa hàng và Tu luyện"],
  ["~", "", ""], ["cai-dat", "gear", "Cài đặt"]]; // Cửa hàng, Kho đồ, Bảng xếp hạng nằm ở thẻ trong trang Tu luyện
/* Nơi các phần của web báo việc đang làm thật cho Seirin. js/seirin.js nạp sau sẽ thay hai hàm đầu, việc báo trước đó vẫn được giữ trong now */
window.SEI = { now: {}, task(k, s) { s ? this.now[k] = s : delete this.now[k] }, flash() {},
  // Chờ máy chủ quá nửa giây mới hiện dáng chờ, đổi trang nhanh thì không nháy
  wait(p) { const my = this.w = (this.w || 0) + 1, t = setTimeout(() => { if (my === this.w) this.task("tai", "loading") }, 500), off = () => { clearTimeout(t); if (my === this.w) this.task("tai") }; p.then(off, off); return p } };
const seiOn = () => (DATA.site.seirin || {}).on !== false;
function toast(m) { let t = $("#toast"); if (!t) { t = document.createElement("div"); t.id = "toast"; document.body.appendChild(t) } t.textContent = m; t.className = "on"; clearTimeout(toast.t); toast.t = setTimeout(() => t.className = "", 3500) }
/* ---------- Chia sẻ: hộp có link, nút Sao chép, Facebook, X và chia sẻ qua ứng dụng (điện thoại) ---------- */
const SHOK = {}; // trang chia sẻ truyen/*.html có tồn tại không (có thì dán lên Facebook, Discord hiện ảnh bìa)
const shLink = (k, slug) => new URL(`truyen/${k === "manga" ? "manga-" : ""}${slug}.html`, location.href).href;
function shPrime(k, slug) { const u = shLink(k, slug); if (u in SHOK) return; SHOK[u] = null; const c = new AbortController(); setTimeout(() => c.abort(), 4000); fetch(u, { method: "HEAD", cache: "no-store", signal: c.signal }).then(r => { SHOK[u] = r.ok }, () => { SHOK[u] = false }) }
async function copyText(t, inp) {
  try { await navigator.clipboard.writeText(t); return true } catch (e) {}
  try { if (inp) { inp.focus(); inp.select(); inp.setSelectionRange(0, t.length) } return document.execCommand("copy") } catch (e) { return false }
}
/* ---------- Tải EPUB để đọc offline ---------- */
async function epubDl(k, slug) {
  const s = (DATA[KEY[k]] || []).find(x => x.slug === slug); if (!s) return;
  const old = $("#shbx"); if (old) old.remove(); const back = document.activeElement;
  const V = []; s.chapters.forEach((c, i) => { const v = c.vol || ""; let g = V.find(x => x.v === v); if (!g) V.push(g = { v, ix: [] }); g.ix.push(i) });
  const d = document.createElement("div"); d.id = "shbx"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-labelledby", "ep_h");
  d.innerHTML = `<div class="shbp epd"><div class="shbh"><b id="ep_h">Tải EPUB để đọc offline</b><button type="button" class="shbc" data-a="x" aria-label="Đóng">×</button></div><p class="shbt">${esc(s.title)}</p>
${V.length > 1 ? `<fieldset class="epv"><legend>Chọn tập</legend>${V.map((g, j) => `<label><input type="checkbox" data-v="${j}" checked> ${esc(g.v || "Chưa chia tập")} <small>${g.ix.length} chương</small></label>`).join("")}</fieldset>` : `<p class="mu">${s.chapters.length} chương.</p>`}
<label class="epo"><input type="checkbox" id="ep_img" checked> Kèm ảnh minh họa <small>(file nặng hơn)</small></label>${V.length > 1 ? '<label class="epo"><input type="checkbox" id="ep_sep"> Mỗi tập một file riêng</label>' : ""}
<p class="mu epn">Mở bằng ứng dụng đọc sách như Google Play Sách, Apple Books, Moon+ Reader, Lithium, hoặc gửi vào Kindle. Vui lòng chỉ dùng để đọc riêng, không đăng lại nơi khác.</p>
<div class="trga"><span class="mu" id="ep_st" role="status" aria-live="polite"></span><button type="button" class="btn" data-a="x">Đóng</button><button type="button" class="btn pri" data-a="go">${ic('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>')}<span>Tải về</span></button></div></div>`;
  document.body.appendChild(d);
  let busy = false; const close = () => { if (busy && !confirm("Đang tạo file EPUB. Đóng sẽ hủy. Đóng?")) return; busy = false; d.remove(); removeEventListener("keydown", key); back && back.focus && back.focus() };
  const key = e => { if (e.key === "Escape") close() }; addEventListener("keydown", key);
  d.addEventListener("click", async e => { if (e.target === d) return close(); const b = e.target.closest("[data-a]"); if (!b) return; if (b.dataset.a === "x") return close(); if (busy) return;
    const pick = V.filter((g, j) => { const c = d.querySelector(`[data-v="${j}"]`); return !c || c.checked }); if (!pick.length) { $("#ep_st").textContent = "Hãy chọn ít nhất một tập."; return }
    const withImg = $("#ep_img").checked, sep = $("#ep_sep") && $("#ep_sep").checked, st = $("#ep_st");
    busy = true; b.disabled = true;
    try {
      if (!window.KEPUB) await loadJs("js/epub.js");
      const IMR = /^\[img:\s*([^\s|\]]+)\s*(?:\|\s*([^\]]*))?\]$/i, X = KEPUB.esc, IMC = new Map();
      const img = async (u, imgs) => { if (!withImg) return null; if (!IMC.has(u)) { try { IMC.set(u, await KEPUB.imgData(u)) } catch (x) { IMC.set(u, null) } }
        const o = IMC.get(u); if (!o) return null; let k = imgs.indexOf(o); if (k < 0) { imgs.push(o); k = imgs.length - 1 } return k };
      const groups = sep ? pick.map(g => [g]) : [pick]; let done = 0; const total = pick.reduce((a, g) => a + g.ix.length, 0);
      for (const G of groups) {
        const imgs = [], chs = [];
        for (const g of G) for (const i of g.ix) { if (!busy) throw new Error("Đã hủy");
          const c = s.chapters[i]; st.textContent = `Đang lấy chương ${++done}/${total}...`;
          if (isImgCh(c)) { if (!withImg) continue; let h = ""; for (const u of pgList(c)) { const k = await img(u, imgs); if (k != null) h += `<figure><img src="img:${k}" alt="Minh họa"/></figure>` } if (h) chs.push({ t: c.t, vol: g.v, html: h }); continue }
          let t = c.text; if (t == null) { const r = await fetch(c.file); if (!r.ok) throw new Error(`Không tải được chương "${c.t}"`); t = await r.text() }
          const FN = new Map(), ORD = new Map(), L = [];
          for (const l of t.split(/\n+/).map(x => x.trim()).filter(Boolean)) { const m = FNDEF.exec(l); if (m) FN.set(m[1], (FN.has(m[1]) ? FN.get(m[1]) + " " : "") + m[2].trim()); else L.push(l) }
          const fnr = l => X(l).replace(/\[\^([\w-]{1,20})\]/g, (m, k2) => { if (!FN.has(k2)) return m; if (!ORD.has(k2)) ORD.set(k2, ORD.size + 1); const n = ORD.get(k2); return `<sup><a epub:type="noteref" href="#fn${i}-${n}" id="r${i}-${n}">${n}</a></sup>` });
          let h = ""; for (const l of L) { const m = IMR.exec(l); if (m) { const k2 = await img(m[1], imgs); if (k2 != null) h += `<figure><img src="img:${k2}" alt="${X(m[2] || "Minh họa")}"/>${m[2] ? `<figcaption>${X(m[2])}</figcaption>` : ""}</figure>`; continue } h += `<p>${fnr(l)}</p>` }
          if (ORD.size) h += '<hr class="fnl"/>' + [...ORD].map(([k2, n]) => `<aside epub:type="footnote" class="fn" id="fn${i}-${n}"><a href="#r${i}-${n}">${n}.</a> ${X(FN.get(k2))}</aside>`).join("");
          chs.push({ t: c.t, vol: g.v, html: h });
        }
        st.textContent = "Đang đóng gói EPUB...";
        const cu = (G.length === 1 && s.vc && s.vc[G[0].v]) || s.cover; let cover = null; if (cu) try { cover = await KEPUB.imgData(cu) } catch (x) {}
        const nm = s.title + (G.length === 1 && G[0].v && V.length > 1 ? " - " + G[0].v : "");
        const blob = await KEPUB.build({ title: nm, author: s.author || "", lang: "vi", desc: s.desc || "", publisher: "Kenrori", source: `Bản dịch của Kenrori: ${new URL("./#" + k + "/" + s.slug, location.href).href}`, cover, images: imgs, chapters: chs });
        KEPUB.save(blob, nm);
      }
      st.textContent = groups.length > 1 ? `Đã tải ${groups.length} file EPUB.` : "Đã tải file EPUB.";
    } catch (x) { st.textContent = "Lỗi: " + x.message } finally { busy = false; b.disabled = false }
  });
  d.querySelector(".btn.pri").focus();
}

function shareBox(url, title) {
  const old = $("#shbx"); if (old) old.remove(); const back = document.activeElement, enc = encodeURIComponent;
  const d = document.createElement("div"); d.id = "shbx"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-labelledby", "shbx_h");
  d.innerHTML = `<div class="shbp"><div class="shbh"><b id="shbx_h">Chia sẻ</b><button type="button" class="shbc" data-a="x" aria-label="Đóng">×</button></div>${title ? `<p class="shbt">${esc(title)}</p>` : ""}
<div class="shbl"><input type="text" readonly value="${esc(url)}" aria-label="Link chia sẻ"><button type="button" class="btn pri" data-a="cp">${ic(I.link)}<span>Sao chép</span></button></div>
<div class="shba">${navigator.share ? `<button type="button" class="btn" data-a="app">${ic(I.share)}Ứng dụng khác</button>` : ""}<a class="btn" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${enc(url)}">Facebook</a><a class="btn" target="_blank" rel="noopener" href="https://x.com/intent/post?url=${enc(url)}${title ? "&text=" + enc(title) : ""}">X</a></div></div>`;
  document.body.appendChild(d);
  const inp = d.querySelector("input"), close = () => { d.remove(); removeEventListener("keydown", key); back && back.focus && back.focus() };
  const key = e => { if (e.key === "Escape") close() }; addEventListener("keydown", key);
  d.addEventListener("click", async e => { if (e.target === d) return close(); const b = e.target.closest("[data-a]"); if (!b) return; const a = b.dataset.a;
    if (a === "x") close();
    else if (a === "cp") { const ok = await copyText(url, inp); if (ok) { b.querySelector("span").textContent = "Đã chép"; b.classList.add("ok"); toast("Đã sao chép link"); setTimeout(close, 900) } else { inp.focus(); inp.select(); toast("Trình duyệt chặn sao chép tự động. Hãy bấm Ctrl+C (hoặc giữ vào link rồi chọn Sao chép).") } }
    else if (a === "app") { try { await navigator.share({ title: title || document.title, url }); close() } catch (x) { if (x && x.name !== "AbortError") toast("Không mở được bảng chia sẻ của máy. Hãy bấm Sao chép.") } } });
  inp.addEventListener("focus", () => inp.select()); setTimeout(() => d.querySelector('[data-a="cp"]').focus(), 30);
}
window.shareBox = shareBox;
/* Thẻ trích dẫn (js/trich-dan.js): chỉ tải khi bấm. Không truyền câu thì thẻ tự gợi ý câu trong chương */
const TDLNK = '<button type="button" class="lnk" onclick="theTrich()">Tạo thẻ trích dẫn</button>';
let tdP = null;
async function theTrich(o) {
  const at = location.hash;
  try { await (tdP ??= Promise.all([window.KTRICH ? 0 : loadJs("js/trich-dan.js"), new Promise((ok, no) => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "css/trich-dan.css" + (VER ? "?v=" + VER : ""); l.onload = ok; l.onerror = () => { l.remove(); no(new Error("css")) }; document.head.appendChild(l) })])) } catch (e) { tdP = null; return toast("Chưa tải được phần làm thẻ. Kiểm tra mạng rồi bấm lại.") }
  if (location.hash === at) KTRICH.open(o);
}
/* Bôi đen một câu trong chương đang đọc: hiện nút làm thẻ và nút trích vào bình luận */
(() => {
  let pop = null, tm = 0, raf = 0; const coarse = matchMedia("(pointer:coarse)").matches, hide = () => { if (pop) pop.hidden = true };
  const sel = () => { const s = getSelection(), rd = document.getElementById("rd"); if (!s || s.isCollapsed || !s.rangeCount || !rd || !rd.contains(s.anchorNode) || !rd.contains(s.focusNode)) return ""; return s.toString().replace(/\s+/g, " ").trim() };
  const act = e => {
    const b = e.target.closest("button"), t = sel(); if (!b) return; if (!t) return hide();
    if (b.dataset.q === "cm") { getSelection().removeAllRanges(); hide(); return CMT.quote(t) }
    const r = getSelection().getRangeAt(0).cloneRange(); hide(); theTrich({ range: r }); getSelection().removeAllRanges();
  };
  const show = () => {
    if (sel().length < 2 || document.getElementById("tdbx")) return hide();
    if (!pop) { pop = document.createElement("div"); pop.className = "qpop"; pop.setAttribute("role", "toolbar"); pop.setAttribute("aria-label", "Câu đang chọn"); pop.innerHTML = `<button type="button" data-q="td">${ic('<rect x="4" y="3.5" width="16" height="17" rx="2.5"/><path d="M8 9h8M8 13h5"/>')}<span>Làm thẻ ảnh</span></button><button type="button" data-q="cm">${ic('<path d="M7 7h4v4c0 3-1.5 5-4 6M15 7h4v4c0 3-1.5 5-4 6"/>')}<span>Trích vào bình luận</span></button>`; pop.addEventListener("mousedown", e => e.preventDefault()); pop.onclick = act; document.body.appendChild(pop) }
    pop.querySelector('[data-q="cm"]').hidden = !(window.CMT && CMT.quote);
    pop.hidden = false; const r = getSelection().getRangeAt(0).getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight, y = coarse || r.top < 80 ? r.bottom + 12 : r.top - h - 10;
    pop.style.top = Math.max(8, Math.min(innerHeight - h - 8, y)) + "px"; pop.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + "px";
  };
  document.addEventListener("selectionchange", () => { clearTimeout(tm); tm = setTimeout(show, coarse ? 450 : 200) });
  addEventListener("scroll", () => { if (!pop || pop.hidden || raf) return; raf = requestAnimationFrame(() => { raf = 0; show() }) }, { passive: true }); addEventListener("hashchange", hide); // cuộn trang thì nút đi theo câu đang chọn
})();
function shareS(k, slug) {
  const s = (DATA[KEY[k]] || []).find(x => x.slug === slug); if (!s) return;
  const pre = shLink(k, slug), url = SHOK[pre] ? pre : new URL(`./#${k}/${slug}`, location.href).href; // trang chia sẻ chưa được tạo thì dùng link thẳng
  shareBox(url, s.title);
}
let installEv = null;
addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEv = e; renderSide() });
addEventListener("appinstalled", () => { installEv = null; renderSide(); toast("Đã cài Kenrori") });
function doInstall() { if (installEv) { installEv.prompt(); installEv.userChoice.finally(() => { installEv = null; renderSide() }) } }
addEventListener("offline", () => toast("Bạn đang ngoại tuyến. Các chương đã mở trước đó vẫn đọc được."));
addEventListener("online", () => toast("Đã có mạng trở lại"));
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
function gcInit() { const c = (DATA.site.gc || "").trim(); if (ADM || !/^[a-z0-9-]+$/i.test(c) || window.goatcounter) return; window.goatcounter = { no_onload: true }; const sc = document.createElement("script"); sc.async = true; sc.src = "//gc.zgo.at/count.js"; sc.dataset.goatcounter = `https://${c}.goatcounter.com/count`; document.head.appendChild(sc) }
function gcCount() { if (!window.goatcounter) return; const path = "/Kenrori/" + (location.hash.slice(1) || "") /* giữ tên cũ để số lượt xem trước và sau khi đổi tên miền nối liền nhau */, title = document.title; let n = 0; const go = () => { if (window.goatcounter.count) window.goatcounter.count({ path, title }); else if (n++ < 40) setTimeout(go, 250) }; go() }
function setTitle(a, b, c, s) {
  let t = "";
  if (s) t = c !== undefined && s.chapters[+c] ? `${s.chapters[+c].t}, ${s.title}` : s.title;
  else if (a === "tac-gia") t = b || ""; else if (a === "gacha" || a === "suu-tam") t = "Gacha"; else if (a === "tim-kiem" && b === "g") t = "Thể loại " + (c || ""); else { const n = NAV.find(x => x[0] === (a === "projects" || a === "tools" ? "tien-ich" : a)); if (n && a !== "home") t = n[2] }
  document.title = t ? `${t} | Kenrori` : "Kenrori";
}
/* Thanh điều hướng ở đáy màn hình (chỉ trên điện thoại): 4 mục hay dùng + nút mở menu đầy đủ */
function bnav() {
  let n = $("#bnav"); if (!n) { n = document.createElement("nav"); n.id = "bnav"; n.setAttribute("aria-label", "Điều hướng nhanh"); document.body.appendChild(n);
    n.addEventListener("click", e => { if (e.target.closest("#bnm")) { e.preventDefault(); document.body.classList.toggle("so") } else document.body.classList.remove("so") });
    addEventListener("hashchange", bnavOn);
    let y0 = scrollY; addEventListener("scroll", () => { const y = scrollY; if (Math.abs(y - y0) < 8) return; document.body.classList.toggle("bnh", y > y0 && y > 160); y0 = y }, { passive: true }) }
  const st = stOn(), gOn = DATA.site.game === true;
  const L = [["home", "home", "Trang chủ"], ["tim-kiem", "search", "Tìm"], ["library", "bmark", "Thư viện"], st ? ["sang-tac", "edit", "Sáng tác"] : gOn ? ["tu-luyen", "crown", "Tu luyện"] : ["tien-ich", "spark", "Tiện ích"]];
  n.innerHTML = L.map(([k, i, l]) => `<a href="#${k}" data-k="${k}">${ic(I[i])}<span>${l}</span></a>`).join("") + `<a href="#" id="bnm" role="button" aria-label="Mở menu đầy đủ">${ic('<path d="M4 6h16M4 12h16M4 18h16"/>')}<span>Menu</span></a>`;
  document.body.classList.add("bnv"); bnavOn();
}
function routeHash() { try { return decodeURIComponent(location.hash.slice(1)) } catch (_) { return "home" } }
function bnavOn() { const n = $("#bnav"); if (!n) return; const a = routeHash().split("/")[0] || "home", m = { k: "home", novels: "home", webnovel: "home", manga: "home" };
  n.querySelectorAll("a[data-k]").forEach(x => { const on = x.dataset.k === a || (x.dataset.k === "home" && a === "home") || (x.dataset.k === "sang-tac" && ["st", "viet", "tg"].includes(a)); x.classList.toggle("on", on); on ? x.setAttribute("aria-current", "page") : x.removeAttribute("aria-current") }) }

/* Tìm chương: gõ số (vd 120) thì khớp đúng chương số 120 (Chương 120, Tiết 120, 第120章…), gõ chữ thì tìm trong tên và tên tập */
function chNumOf(t) { const x = String(t || "").replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 65248)).toLowerCase(); let m = x.match(/(?:chương|chapter|chap\.?|ch\.?|hồi|tiết|episode|ep\.?|ngoại truyện|#)\s*(\d+)/) || x.match(/第\s*(\d+)\s*[章话話节節回]/) || x.match(/^\s*(\d+)(?=[\s.:\-)]|$)/); return m ? +m[1] : null }
function chMatch(q) { q = String(q || "").trim().toLowerCase(); if (!q) return () => true; const n = /^\d+$/.test(q) ? +q : null; return (title, vol) => n != null ? chNumOf(title) === n || String(title).trim() === q : String(title).toLowerCase().includes(q) || String(vol || "").toLowerCase().includes(q) }
const sbOn = () => /^https:\/\//.test((DATA.site.sb || {}).url || "") && !!(DATA.site.sb || {}).key;
// Trả lời được ngay cả khi js/sangtac.js còn đang tải ở nền, để menu và trang chủ không đổi hình sau đó
const stOn = () => window.ST && DATA.site ? ST.enabled() || (!DATA.site.sb && ls.get("kx") === "1") : DATA.site && DATA.site.sb ? sbOn() && DATA.site.st === true : ls.get("kx") === "1", blOn = () => window.ST && ST.blogOn ? ST.blogOn() : sbOn() && DATA.site.blog !== false;
function renderSide() {
  const cnt = { novels: DATA.novels.filter(x => !isWN(x)).length, webnovel: DATA.novels.filter(isWN).length, manga: DATA.manga.length }, cur = (document.querySelector("#nv a.on") || {}).dataset?.k;
  const gOn = window.KGP ? !!KGP.on() : DATA.site.game === true && sbOn(), GK = ["tu-luyen", "cua-hang", "kho-do", "bang-xep-hang"];
  $("#nv").innerHTML = NAV.filter(([k, , l], j) => (k !== "manga" || DATA.manga.length) && (k !== "sang-tac" || stOn()) && (k !== "blog" || blOn()) && (k !== "videos" || DATA.site.vid) && (k !== "tips" || DATA.site.tips === true) && (k !== "gacha" || !!(DATA.site.sb && /^https:\/\//.test(DATA.site.sb.url || "") && DATA.site.sb.key)) && (!/^kiem-duyet/.test(k) && l !== "Quản lý" || !!(window.ST && ST.isMod && (ST.isMod() || ST.modPw()))) && (k !== "kiem-duyet/tu-luyen" || (DATA.site.game === true && !!(window.ST && ST.isAdmin && ST.isAdmin()))) && (gOn || !GK.includes(k))).filter((x, j, L) => x[0] !== "—" || (L[j + 1] && L[j + 1][0] !== "—" && L[j + 1][0] !== "~")).reduce((h, [k, icn, l], j, L) => {
    if (h.q && (k === "—" || k === "~")) { h.s += "</details>"; h.q = false }
    if (k === "~") h.s += '<div class="nvsp" aria-hidden="true"></div>';
    else if (k === "—" && l === "Quản lý") { const op = ls.get("nvq") === "1" || /^#kiem-duyet/.test(location.hash); h.s += `<details class="nvq"${op ? " open" : ""}><summary class="sg">${l}${ic('<path d="m6 9 6 6 6-6"/>')}</summary>`; h.q = true }
    else if (k === "—") h.s += `<div class="sg">${l}</div>`;
    else h.s += `<a href="#${k}" data-k="${k}"${k === cur ? ' class="on"' : ""}>${icn[0] === "#" ? `<i class="spn" style="--c:${icn}" aria-hidden="true"></i>` : ic(I[icn])}<span>${l}</span>${cnt[k] ? `<small>${cnt[k]}</small>` : ""}${k === "library" ? '<b class="bd" hidden></b>' : ""}</a>`;
    if (j === L.length - 1 && h.q) h.s += "</details>"; return h }, { s: "", q: false }).s;
  const nq = $("#nv .nvq"); if (nq) nq.ontoggle = () => ls.set("nvq", nq.open ? "1" : "0");
  navBadge(); bnav();
  const dc = (DATA.site.about || {}).discord;
  $("#sfoot").innerHTML = (/^https?:\/\//.test(dc || "") ? `<a class="dcb" href="${esc(dc)}" target="_blank" rel="noopener">Tham gia Discord</a>` : "") + (installEv ? `<a class="dcb ins" href="javascript:void 0" onclick="doInstall()">${ic(I.dl)}Cài ứng dụng</a>` : "") + (admLink() ? `<a href="admin.html">Quản trị</a>` : "") + `<span>© Kenrori</span>`;
  const fa = $("#fadm"); if (fa) fa.hidden = !admLink();
}
// Link "Quản trị" chỉ hiện trên máy của chủ web (đã mở trang quản trị) hoặc khi đăng nhập tài khoản Quản trị viên
// Nút sửa nhanh ở trang truyện: chủ web, Quản trị viên, hoặc người được giao đúng bộ này
const canEdS = s => ADM || !!(window.ST && ((ST.isAdmin && ST.isAdmin()) || (ST.trSlugs && s && ST.trSlugs().includes(s.slug))));
const admLink = () => ADM || !!(window.ST && ((ST.isAdmin && ST.isAdmin()) || (ST.trEdit && ST.trEdit() > 0)));
const STC = t => /sắp/i.test(t || "") ? "soon" : /hoàn/i.test(t || "") ? "done" : /tạm|ngưng|dừng|drop/i.test(t || "") ? "pause" : "on";
const stDot = s => s.status ? `<span class="st ${STC(s.status)}">${esc(s.status)}</span>` : "";
const ago = d => { if (!d) return ""; const t = new Date(), n = Math.round((Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) - Date.parse(d)) / 864e5); return n <= 0 ? "Hôm nay" : n === 1 ? "Hôm qua" : n < 7 ? n + " ngày trước" : n < 30 ? Math.floor(n / 7) + " tuần trước" : fmtD(d) };
const bgStyle = s => `style="--h:${hue(s.title)}${s.cover ? `;background-image:url(&quot;${esc(covS(s.cover) || s.cover)}&quot;)` : ""}"`;
/* Thể loại: thứ tự, màu, biểu tượng, ẩn/hiện và thể loại cha lấy từ sổ thể loại trong trang quản trị (site.genres) */
const GREG = () => Array.isArray(DATA.site.genres) ? DATA.site.genres : [];
const gMeta = g => GREG().find(x => x.name === g);
const gHid = g => !!(gMeta(g) || {}).hidden;
const gOrd = g => { const i = GREG().findIndex(x => x.name === g); return i < 0 ? 1e6 : i };
const allG = (k = "all") => { const m = new Map(); for (const x of (k === "all" ? ["novel", "manga"] : [k])) DATA[KEY[x]].forEach(s => (s.genres || []).forEach(g => { if (!gHid(g)) m.set(g, (m.get(g) || 0) + 1) })); return [...m].sort((a, b) => (GREG().length ? gOrd(a[0]) - gOrd(b[0]) : 0) || b[1] - a[1] || a[0].localeCompare(b[0], "vi")) };
const gHref = g => `#tim-kiem/g/${encodeURIComponent((gMeta(g) || {}).slug || g)}`;
const gTag = (g, n) => { const m = gMeta(g) || {}; return `<a class="tag" href="${gHref(g)}"${m.color ? ` style="--gc:${esc(m.color)}"` : ""}${m.desc ? ` title="${esc(m.desc)}"` : ""}>${m.icon && window.KG ? KG.icon(m.icon) : ""}${esc(g)}${n != null ? `<small>${n}</small>` : ""}</a>` };
const gChips = k => { const a = allG(k); if (!a.length) return ""; const cnt = new Map(a), par = g => (gMeta(g) || {}).parent, top = a.filter(([g]) => !par(g) || !cnt.has(par(g)));
  if (!GREG().some(x => x.parent)) return `<div class="gc">${a.map(([g, n]) => gTag(g, n)).join("")}</div>`;
  return top.map(([g, n]) => { const kids = a.filter(([x]) => par(x) === g); return kids.length ? `<div class="gcg"><div class="gc">${gTag(g, n)}</div><div class="gc gck">${kids.map(([x, m]) => gTag(x, m)).join("")}</div></div>` : "" }).join("") + `<div class="gc">${top.filter(([g]) => !a.some(([x]) => par(x) === g)).map(([g, n]) => gTag(g, n)).join("")}</div>` };
const latest = s => s.chapters.map(c => c.date || "").sort().pop() || "";
const first = s => s.chapters.map(c => c.date || "").filter(Boolean).sort()[0] || "";
const sum = s => s.chapters.reduce((a, c) => a + (c.words || (c.text ? W(c.text) : 0)), 0);
const allS = () => [...DATA.novels.map(s => ({ k: "novel", s })), ...DATA.manga.map(s => ({ k: "manga", s }))];
const byNew = a => [...a].sort((x, y) => latest(y.s || y).localeCompare(latest(x.s || x)));
const sec = (t, more, body) => `<section class="sec"><div class="sh"><h2>${t}</h2>${more ? `<a class="more all" href="#${more}">Xem tất cả</a>` : ""}</div>${body}</section>`;
const fmtOf = (k, s) => k === "manga" ? "Manga" : s.format === "Web Novel" ? "Web Novel" : "Light Novel";
const isWN = s => s.format === "Web Novel";
const people = t => String(t || "").split(/\s*[,、&;]\s*|\s+\/\s+/).map(x => x.trim()).filter(Boolean);
/* Tên khác: đoán loại tên để gắn nhãn (Nhật, Việt, Anh, Romaji, viết tắt...), bấm để sao chép */
const altKind = (x, jp) => /[\u3040-\u30ff]/.test(x) ? ["Nhật", "ja", 330] : /[\uac00-\ud7af]/.test(x) ? ["Hàn", "ko", 200] : /[\u3400-\u9fff]/.test(x) ? (jp && !/[们这来国为说时对会发经么过实现问还进让欢迎义样关开见长车门东语书无马鸟鱼级战爱乐师当头动种气]/.test(x) ? ["Nhật", "ja", 330] : ["Trung", "zh", 10]) : /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i.test(x) ? ["Việt", "vi", 150] : /[āīūēō]/i.test(x) ? ["Romaji", "ja-Latn", 40] : !/\s/.test(x.trim()) && x.trim().length <= 14 ? ["Viết tắt", "", 260] : ["Anh", "en", 215];
const altHtml = (L, jp) => `<div class="alts">${L.map(x => { const [l, lg, h] = altKind(x, jp); return `<button type="button" class="alt" style="--ah:${h}" title="Bấm để sao chép" onclick="altCopy(this)"><i>${l}</i><span${lg ? ` lang="${lg}"` : ""}>${esc(x)}</span></button>` }).join("")}</div>`;
function altCopy(b) { const t = b.querySelector("span").textContent; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast("Đã sao chép: " + t), () => prompt("Sao chép tên này:", t)) }
const aHref = n => "#tac-gia/" + encodeURIComponent(n);
const credit = (lbl, t) => people(t).map(n => `<a class="cr" href="${aHref(n)}"><span>${lbl}</span><b>${esc(n)}</b></a>`).join("");
const pLinks = t => people(t).map(n => `<a class="al" href="${aHref(n)}">${esc(n)}</a>`).join(", ");
const isNew = s => { const d = first(s); if (!d) return false; const t = new Date(); return (Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) - Date.parse(d)) / 864e5 <= 14 };
const isImgCh = c => c.type === "img";
const obi = s => s.chapters.length ? `<i class="obi"><span>${s.chapters.length} chương</span>${isNew(s) ? "<em>Mới</em>" : ""}</i>` : '<i class="obi soon">Sắp ra mắt</i>';
const newest = s => s.chapters.reduce((m, c) => (c.date || "") >= (m.date || "") ? c : m, s.chapters[0]);
const hasJP = t => /[\u3040-\u30ff\u3400-\u9fff]/.test(t || "");
/* ---------- Giới hạn tuổi: chọn ở từng bộ, hoặc tự theo thể loại (ví dụ Ecchi 16+) ---------- */
const AGE_DEF = { "Ecchi": 16, "Gore": 16, "Mature": 18, "Adult": 18, "Smut": 18, "Người lớn": 18, "18+": 18 };
const ageTags = () => { const m = DATA.site.ageTags && typeof DATA.site.ageTags === "object" ? DATA.site.ageTags : AGE_DEF, o = new Map(); for (const [k, v] of Object.entries(m)) if (+v > 0) o.set(k.trim().toLowerCase(), +v); return o };
function ageOf(s) {
  const own = String(s.age ?? ""); if (own === "0") return { a: 0, why: [] };
  const T = ageTags(), why = (s.genres || []).filter(g => T.has(g.toLowerCase())), tg = Math.max(0, ...why.map(g => T.get(g.toLowerCase())));
  const a = Math.max(+own || 0, tg); return { a, why: tg && tg >= (+own || 0) ? why.filter(g => T.get(g.toLowerCase()) === tg) : [] };
}
const AGED = 30 * 864e5, ageMem = k => { const t = +ls.get(k) || 0; return t > 0 && Date.now() - t < AGED }; // xác nhận tuổi được nhớ trên máy 30 ngày
const ageOk = a => a < 16 || ss2.get("age" + (a >= 18 ? 18 : 16)) === "1" || ss2.get("age18") === "1" || ageMem("age" + (a >= 18 ? 18 : 16)) || ageMem("age18");
const ss2 = { get: k => { try { return sessionStorage.getItem(k) } catch (e) {} }, set: (k, v) => { try { sessionStorage.setItem(k, v) } catch (e) {} } };
const ageBadge = s => { const { a } = ageOf(s); return a >= 13 ? `<i class="agb a${a}" title="Dành cho người từ ${a} tuổi">${a}+</i>` : "" };
function ageGate(kind, s) {
  const { a, why } = ageOf(s);
  return `<section class="sec agate"><div class="agi a${a}">${a}+</div><h1>Truyện dành cho người từ ${a} tuổi</h1><p>"${esc(s.title)}" ${why.length ? `có thể loại ${why.map(esc).join(", ")}, nên` : ""} có nội dung chỉ phù hợp với người từ ${a} tuổi trở lên. Máy này sẽ nhớ lựa chọn của bạn trong 30 ngày.</p><div class="acts"><button class="btn pri" onclick="ageYes(${a})">Tôi đủ ${a} tuổi, tiếp tục</button><a class="btn" href="#${kind === "manga" ? "manga" : isWN(s) ? "webnovel" : "novels"}">Quay lại</a></div></section>`;
}
function ageYes(a) { const n = String(Date.now()); ss2.set("age" + (a >= 18 ? 18 : 16), "1"); ls.set("age" + (a >= 18 ? 18 : 16), n); if (a >= 18) { ss2.set("age16", "1"); ls.set("age16", n) } route() }
/* x: dòng phụ (chương mới nhất), chỉ hiện khi thẻ nằm ngang trên điện thoại */
const card = (k, s, x = "") => `<a class="sc" href="#${k}/${s.slug}"><div class="cover" style="--h:${hue(s.title)}">${covTag(s.cover)}<b>${esc(s.title)}</b>${ageBadge(s)}${obi(s)}</div><div class="ct" title="${esc(s.title)}${s.orig ? "\n" + esc(s.orig) : ""}">${esc(s.title)}</div>${x}<small>${stDot(s)}<span>${fmtOf(k, s)}</span></small></a>`;
const cardX = s => { const c = newest(s); return c ? `<span class="scx">${esc(c.t)}</span>` : "" };
const gridOf = (k, a) => a.length ? `<div class="series">${byNew(a).map(s => card(k, s)).join("")}</div>` : EMPTY;
const recent = n => { const a = []; for (const { k, s } of allS()) s.chapters.forEach((c, i) => a.push({ k, s, c, i })); return a.sort((x, y) => (y.c.date || "").localeCompare(x.c.date || "") || y.i - x.i).slice(0, n) };
const rdSet = (k, s) => { try { const a = JSON.parse(ls.get("r:" + k + ":" + s.slug) || "[]"); return Array.isArray(a) ? [...new Set(a.filter(x => Number.isInteger(x) && x >= 0 && x < s.chapters.length))] : [] } catch (e) { return [] } };
function latestUpdates(f = "all") {
  const m = new Map();
  for (const r of recent(400).filter(r => f === "all" || fKey(r.k, r.s) === f)) { const id = r.k + ":" + r.s.slug; if (!m.has(id)) m.set(id, { k: r.k, s: r.s, c: [] }); const g = m.get(id); if (g.c.length < 3) g.c.push(r) }
  const G = [...m.values()].slice(0, 12); if (!G.length) return EMPTY;
  return `<div class="lu">${G.map(g => { const rs = rdSet(g.k, g.s), vs = [...new Set(g.c.map(r => (r.c.vol || "").trim()))], one = vs.length === 1 && vs[0] ? vs[0] : ""; // cùng một tập thì ghi tên tập một lần
    return `<div class="lui"><a class="th" href="#${g.k}/${g.s.slug}" style="--h:${hue(g.s.title)}">${covTag(g.s.cover)}</a><div class="lub"><a class="lut" href="#${g.k}/${g.s.slug}" title="${esc(g.s.title)}">${esc(g.s.title)}</a>${one ? `<span class="luv" title="${esc(one)}">${esc(one)}</span>` : ""}${g.c.map(r => `<a class="luc${rs.includes(r.i) ? " rd" : ""}" href="#${r.k}/${r.s.slug}/${r.i}" title="${esc((r.c.vol ? r.c.vol + ", " : "") + r.c.t)}"><span>${r.c.vol && !one ? esc(r.c.vol) + ", " : ""}${esc(r.c.t)}</span><small>${ago(r.c.date)}</small></a>`).join("")}</div></div>` }).join("")}</div>`;
}
let HI = 0, HT = null;
/* ---------- Nhãn loại truyện (Light Novel / Web Novel / Manga) ở khung lớn và đầu trang truyện ---------- */
const FMI = { ln: '<path d="M3 5c3-1 6-1 9 1 3-2 6-2 9-1v14c-3-1-6-1-9 1-3-2-6-2-9-1z"/><path d="M12 6v14"/>', wn: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M7 13h10M7 16h6"/>', manga: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 3v9M3 12h18M9 12l-2 9"/>' };
const fmtPill = (k, s, noSt, rel) => { const f = fKey(k, s), c = ctryOf(k, s), R = rel ? relOf(k, s) : []; return `<div class="hfm"><span class="fpill fp-${f}"><i aria-hidden="true"><svg viewBox="0 0 24 24">${FMI[f]}</svg></i>${fmtOf(k, s)}</span>${R.map(({ k: k2, s: x }) => `<a class="fpill fpo fp-${fKey(k2, x)}" href="#${k2}/${x.slug}" title="Xem bản ${fmtOf(k2, x)}">${fmtOf(k2, x)}</a>`).join("")}${c ? `<span class="hct">${ctryHtml(c)}</span>` : ""}${s.status && !noSt ? `${c ? '<b aria-hidden="true"></b>' : ""}<span>${esc(s.status)}</span>` : ""}</div>` };
// Tên dài thì chữ nhỏ lại để hiện đủ tên trên băng truyện nổi bật
const hLen = t => { const n = [...String(t || "")].length; return n > 75 ? ' class="hl3"' : n > 42 ? ' class="hl2"' : "" };
const heroList = () => allS().filter(x => x.s.chapters.length && ageOf(x.s).a < 18).sort((x, y) => latest(y.s).localeCompare(latest(x.s))).slice(0, 10);
function heroHtml() {
  const L = heroList(); if (!L.length) return "";
  return `<section class="hero" id="hero" aria-label="Truyện mới cập nhật">${L.map(({ k, s }, i) => `<div class="hs${i ? "" : " on"}" data-u="${latest(s)}"><div class="hb" ${bgStyle(s)}></div>${hasJP(s.orig) ? `<div class="hv" lang="ja" aria-hidden="true">${esc(s.orig)}</div>` : ""}<div class="hw"><a class="book" href="#${k}/${s.slug}" aria-label="${esc(s.title)}"><span class="cover" style="--h:${hue(s.title)}">${covTag(s.cover, "(max-width:760px) 96px, 250px")}<b>${esc(s.title)}</b></span>${s.chapters.length ? `<span class="obi"><small>Mới nhất</small><b>${(c => esc((c.vol ? c.vol.trim() + " - " : "") + c.t))(newest(s))}</b></span>` : '<span class="obi soon"><b>Sắp ra mắt</b></span>'}</a><div class="hi">${fmtPill(k, s)}<a href="#${k}/${s.slug}" title="${esc(s.title)}"><h2${hLen(s.title)}>${esc(s.title)}</h2></a>${s.orig ? `<div class="hor" lang="ja">${esc(s.orig)}</div>` : ""}<div class="hau">${s.author ? `<span>Tác giả</span><b>${esc(s.author)}</b>` : ""}${s.artist && s.artist !== s.author ? `<span>Minh họa</span><b>${esc(s.artist)}</b>` : ""}</div><div class="htg">${(s.genres || []).slice(0, 6).map(g => `<span>${esc(g)}</span>`).join("")}</div><p>${esc(s.desc)}</p><div class="hcta">${s.chapters.length ? (l => `<a class="btn pri" href="#${k}/${s.slug}/${l ?? 0}">${ic(I.play)}${l != null ? "Đọc tiếp" : "Đọc ngay"}</a>`)(ls.get(k + ":" + s.slug)) : ""}<a class="btn hsec" href="#${k}/${s.slug}">Xem chi tiết</a></div></div></div></div>`).join("")}${L.length > 1 ? `<div class="hn" role="tablist" aria-label="Chọn truyện nổi bật">${L.map(({ s }, i) => `<button class="hdot${i ? "" : " on"}" role="tab" aria-selected="${!i}" data-u="${latest(s)}" style="--h:${hue(s.title)}" onclick="heroTo([...this.parentNode.children].indexOf(this))" title="${esc(s.title)}" aria-label="${esc(s.title)}">${covTag(s.cover, "36px")}</button>`).join("")}</div>` : ""}</section>`;
}
function heroTo(n) { const ss = document.querySelectorAll(".hs"), ds = document.querySelectorAll(".hdot"); if (ss.length < 2) return; ss[HI].classList.remove("on"); HI = (n + ss.length) % ss.length; ss[HI].classList.add("on"); ds.forEach((d, i) => { d.classList.toggle("on", i === HI); d.setAttribute("aria-selected", i === HI) }); clearInterval(HT); HT = setInterval(() => heroGo(1), 8000) }
function heroGo(d) { heroTo(HI + d) }
/* ===== Tiện ích: công cụ, trang web, phần mềm hay ho muốn giới thiệu (dữ liệu vẫn nằm ở DATA.projects) ===== */
// Chữ có định dạng kiểu Markdown (dán từ Gemini, ChatGPT): đoạn, danh sách số và gạch đầu dòng, tiêu đề, **đậm**, *nghiêng*, `mã`, [chữ](link), link trần
const mdInl = t => esc(t)
  .replace(/`([^`]+)`/g, "<code>$1</code>")
  .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, a, u) => `<a href="${u}" target="_blank" rel="noopener">${a}</a>`)
  .replace(/(^|[\s(])(https?:\/\/[^\s<)]+[^\s<).,;:!?])/g, (_, a, u) => `${a}<a href="${u}" target="_blank" rel="noopener">${u.replace(/^https?:\/\//, "").slice(0, 48)}${u.length > 56 ? "…" : ""}</a>`)
  .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/(^|[^*\w])\*([^*\s][^*]*)\*(?!\w)/g, "$1<i>$2</i>");
function mdl(src) {
  let t = String(src || "").replace(/\r/g, "").replace(/ /g, " ");
  // chữ chép mất xuống dòng hoặc mất dấu cách: "...cài đặt.2.Thiết lập", "phần mềm:Windows", "thông thường.Verification"
  t = t.replace(/([.!?:)])\s*(\d{1,2})[.)]\s*(?=\p{Lu})/gu, "$1\n$2. ").replace(/([\p{Ll})])([.:;])(?=\p{Lu})/gu, "$1$2 ").replace(/(\p{L}):(?=\d)/gu, "$1: ");
  const out = []; let step = null, list = null; // step: bước đánh số, gom cả đoạn và gạch đầu dòng theo sau vào trong bước đó
  const sink = () => step ? step.body : out;
  const closeList = () => { if (list) { sink().push(`<ul>${list.map(x => `<li>${x}</li>`).join("")}</ul>`); list = null } };
  const closeStep = () => { closeList(); if (step) { out.push(step); step = null } };
  for (const raw of t.split("\n")) {
    const l = raw.trim(); if (!l) { closeList(); continue }
    let m;
    if ((m = /^#{1,6}\s*(.+)$/.exec(l))) { closeStep(); out.push(`<h4>${mdInl(m[1].replace(/\*\*/g, ""))}</h4>`); continue }
    if ((m = /^(?:bước\s*)?(\d{1,2})[.):]\s*(.+)$/i.exec(l))) { closeStep(); const sp = /^(.{8,}?[.!?])\s+(?=\S)(.+)$/.exec(m[2]); step = { n: +m[1], head: mdInl(sp && m[2].length > 70 ? sp[1] : m[2]), body: sp && m[2].length > 70 ? [`<p>${mdInl(sp[2])}</p>`] : [] }; continue } // bước dài: câu đầu làm tiêu đề
    if ((m = /^[-*•+]\s+(.+)$/.exec(l))) { (list ||= []).push(mdInl(m[1])); continue }
    closeList(); sink().push(`<p>${mdInl(l)}</p>`);
  }
  closeStep();
  // các bước liền nhau gộp thành một danh sách có số
  const html = []; let run = [];
  const flushRun = () => { if (run.length) { html.push(`<ol class="steps" start="${run[0].n}">${run.map(x => `<li value="${x.n}"><div class="sh4">${x.head}</div>${x.body.join("")}</li>`).join("")}</ol>`); run = [] } };
  for (const x of out) { if (typeof x === "object") run.push(x); else { flushRun(); html.push(x) } }
  flushRun(); return html.join("");
}
function tiHow(i) {
  const d = DATA.projects[i]; if (!d || !d.howto) return;
  let g = $("#tidlg"); if (!g) { g = document.createElement("dialog"); g.id = "tidlg"; g.className = "tidlg"; document.body.appendChild(g); g.addEventListener("click", e => { if (e.target === g) g.close() }) }
  g.innerHTML = `<div class="tidh"><h3>Hướng dẫn: ${esc(d.title)}</h3><button type="button" class="tidx" aria-label="Đóng" onclick="this.closest('dialog').close()">✕</button></div><div class="tidb md">${mdl(d.howto)}</div>`;
  g.showModal(); g.querySelector(".tidb").scrollTop = 0;
}
// Nhóm thực hiện: "Tên - Nhóm (1 - 189)" thành tên, nhóm và khoảng chương; vai trò "Thành viên" thì không hiện
const teamOf = t => {
  let n = String(t.n || "").trim(), rng = "", grp = ""; const m = /\s*[([]([^()[\]]*\d[^()[\]]*)[)\]]\s*$/.exec(n); if (m) { rng = m[1].trim(); n = n.slice(0, m.index).trim() }
  const g = n.split(/\s+[-–—|]\s+/); if (g.length > 1) { n = g[0]; grp = g.slice(1).join(" - ") }
  const role = t.r && !/^thành viên$/i.test(t.r.trim()) ? t.r.trim() : "", now = /hiện tại|đến nay|^nay$|nay\s*$|now|present|nay/i.test(rng);
  const [a, b] = rng.split(/\s*[-–—~]\s*|\s+đến\s+/); const nb = x => /^\d+$/.test((x || "").trim());
  const r = !rng ? "" : now ? `Chương ${(a || "").trim()} đến nay` : nb(a) && nb(b) ? `Chương ${a.trim()}–${b.trim()}` : nb(a) && !b ? `Chương ${a.trim()}` : rng;
  return { n, grp, role, r, now };
};
const teamHtml = (team, kind) => `<ol class="team${team.length > 1 ? " tl" : ""}">${team.map(teamOf).map(x => `<li class="tm${x.now ? " now" : ""}"><span class="tma" style="--h:${hue(x.n)}" aria-hidden="true">${esc([...x.n][0] || "?")}</span><div class="tmb"><b>${esc(x.n)}</b>${x.role || x.grp ? `<small>${esc([x.role, x.grp].filter(Boolean).join(", "))}</small>` : ""}${x.r || x.now ? `<span class="tmr">${esc(kind === "manga" ? x.r : x.r)}${x.now ? `<i>Đang thực hiện</i>` : ""}</span>` : ""}</div></li>`).join("")}</ol>`;
const tiOwn = d => d.own ?? !d.cat; // mục cũ (thời còn là "Dự án") là đồ Kenrori tự làm
const tiCat = d => d.cat || d.type || "Khác";
function tiIcon(d) {
  const initial = esc([...d.title][0] || "?");
  return d.icon ? `<img src="${esc(d.icon)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.nextElementSibling.hidden=false;this.remove()"><span hidden>${initial}</span>` : initial;
}
const tiCard = (d, i) => {
  const links = (d.links || []).filter(l => /^https?:\/\//.test(l.url)), own = tiOwn(d), plat = d.plat || [];
  const icon = tiIcon(d);
  return `<article class="ti" data-c="${esc(tiCat(d))}" data-o="${own ? 1 : 0}" data-q="${esc([d.title, tiCat(d), d.desc, d.why, ...plat].join(" ").toLowerCase())}">
${d.img ? `<img class="tiimg" src="${esc(d.img)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : ""}
<div class="tih"><span class="tiic" style="--h:${hue(d.title)}">${icon}</span><div class="tin"><h3>${esc(d.title)}</h3><div class="tim"><span class="ticat">${esc(tiCat(d))}</span>${d.price ? `<span class="tipr${/miễn phí/i.test(d.price) && !/có bản/i.test(d.price) ? " free" : ""}">${esc(d.price)}</span>` : ""}${own ? `<span class="tiown">Kenrori làm</span>` : ""}</div></div></div>
${plat.length ? `<p class="tipl">${plat.map(x => `<span>${esc(x)}</span>`).join("")}</p>` : ""}
${d.desc ? `<div class="tid md">${mdl(d.desc)}</div><button type="button" class="lnk timore" hidden>Xem thêm</button>` : ""}
${d.why ? `<div class="tiw md"><b>Vì sao nên dùng:</b> ${mdl(d.why)}</div>` : ""}
${own && (d.status || d.version || d.date) ? `<p class="tiv">${d.status ? `<span class="st ${STC(d.status)}">${esc(d.status)}</span>` : ""}${d.version ? `<span>Bản ${esc(d.version)}</span>` : ""}${d.date ? `<span>Cập nhật ${fmtD(d.date)}</span>` : ""}</p>` : ""}
${links.length || d.howto ? `<div class="acts">${links.map((l, j) => `<a class="btn${j ? "" : " pri"}" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join("")}${d.howto ? `<button type="button" class="btn tihow" onclick="tiHow(${DATA.projects.indexOf(d)})">${ic(I.info)}Hướng dẫn sử dụng</button>` : ""}</div>` : ""}</article>`;
};
const tiWeb = d => d.kind === "website" || (!d.kind && /^(trang web|website)$/i.test(tiCat(d)));
const tiFold = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
function tiSite(d) {
  const links = (d.links || []).filter(l => {
    try { return /^https?:\/\//i.test(l.url) && !!new URL(l.url).hostname } catch { return false }
  });
  if (!links.length) return tiCard(d);
  const host = new URL(links[0].url).hostname.replace(/^www\./, "");
  const query = [d.title, host, tiCat(d), d.desc, d.why, ...(d.tags || []), ...links.map(l => l.label)].join(" ");
  return `<article class="ti ti-site" data-c="${esc(tiCat(d))}" data-q="${esc(query)}" data-o="${+tiOwn(d)}">
    <a class="ti-visit" href="${esc(links[0].url)}" target="_blank" rel="noopener noreferrer">
      <span class="tiic" style="--h:${hue(d.title)}">${tiIcon(d)}</span>
      <span class="ti-name"><strong>${esc(d.title)}</strong><small>${esc(host)}</small></span><span aria-hidden="true">↗</span>
    </a>
    ${d.desc ? `<div class="tid md">${mdl(d.desc)}</div><button type="button" class="lnk timore" hidden>Xem thêm</button>` : ""}
    ${d.why ? `<div class="tiw md">${mdl(d.why)}</div>` : ""}
    ${d.tags?.length ? `<p class="tipl">${d.tags.map(tag => `<span>${esc(tag)}</span>`).join("")}</p>` : ""}
    <div class="ti-extra">${d.price ? `<span>${esc(d.price)}</span>` : ""}${links.slice(1).map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)}</a>`).join("")}
    ${d.howto ? `<button class="lnk" type="button" onclick="tiHow(${DATA.projects.indexOf(d)})">Hướng dẫn</button>` : ""}</div>
  </article>`;
}
function tiPage() {
  const web = routeHash().split("/")[1] === "website";
  const sites = DATA.projects.filter(tiWeb), tools = DATA.projects.filter(d => !tiWeb(d));
  const list = web ? sites : tools, groups = new Map();
  for (const d of list) {
    const cat = tiCat(d);
    if (!groups.has(cat)) groups.set(cat, []);
    groups.get(cat).push(d);
  }
  const layouts = DATA.projectGroups || [];
  const own = list.filter(tiOwn).length;
  const tab = (href, title, count, active) => `<a href="#tien-ich${href}" ${active ? 'aria-current="page"' : ""}>${title} <small>${count}</small></a>`;
  return sec("Tiện ích", null, `<nav class="ti-tabs" aria-label="Thư viện tiện ích">${tab("", "Công cụ", tools.length, !web)}${tab("/website", "Website", sites.length, web)}</nav>
  <div class="tibar" id="tibar"><label class="tis">${ic(I.search)}<input id="tiq" type="search" aria-label="Tìm tiện ích" placeholder="${web ? "Tìm website, tên miền hoặc chủ đề" : "Tìm theo tên hoặc công dụng"}"></label>
  <div class="tich" role="group" aria-label="Lọc theo loại"><button type="button" class="fpc on" aria-pressed="true" data-tc="">Tất cả <span>${list.length}</span></button>
  ${[...groups].map(([cat, items]) => `<button type="button" class="fpc" aria-pressed="false" data-tc="${esc(cat)}">${esc(cat)} <span>${items.length}</span></button>`).join("")}
  ${own && own < list.length ? `<button type="button" class="fpc" aria-pressed="false" data-to="1">Kenrori làm <span>${own}</span></button>` : ""}</div></div>
  <div id="tig" class="${web ? "ti-groups" : "tig"}">${web ? [...groups].map(([cat, items]) => `<section class="ti-group" data-layout="${esc(layouts.find(g=>g.name===cat)?.layout || 'card')}"><h3>${esc(cat)} <small>${items.length}</small></h3><div class="tig">${items.map(tiSite).join("")}</div></section>`).join("") : list.map(tiCard).join("")}</div>
  <p class="empty" id="ti0" role="status" ${list.length ? "hidden" : ""}>${list.length ? "Không có kết quả phù hợp. Thử đổi từ khóa hoặc chọn Tất cả." : "Chưa có mục nào trong nhóm này."}</p>`);
}
function tiMore() { // tóm tắt dài: thu gọn 5 dòng, có nút Xem thêm
  document.querySelectorAll(".ti .tid").forEach(el => { const b = el.nextElementSibling; if (!b || !b.classList.contains("timore")) return; b.hidden = !el.classList.contains("open") && el.scrollHeight <= el.clientHeight + 2; b.onclick = () => { const o = el.classList.toggle("open"); b.textContent = o ? "Thu gọn" : "Xem thêm" } });
}
function tiInit() {
  let c = "", o = false; const q = $("#tiq");
  const go = () => { const t = tiFold(q.value.trim()); let n = 0; document.querySelectorAll("#tig .ti").forEach(x => { const v = (!c || x.dataset.c === c) && (!o || x.dataset.o === "1") && (!t || tiFold(x.dataset.q).includes(t)); x.hidden = !v; if (v) n++ }); $("#ti0").hidden = n > 0; document.querySelectorAll("#tig .ti-group").forEach(group => { const count = group.querySelectorAll(".ti:not([hidden])").length; group.hidden = !count; group.querySelector("h3 small").textContent = count }); tiMore() };
  q.oninput = go; tiMore();
  $("#tibar").onclick = e => { const b = e.target.closest(".fpc"); if (!b) return; c = b.dataset.tc || ""; o = !!b.dataset.to; document.querySelectorAll("#tibar .fpc").forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", String(x === b)) }); go() };
}
const projCard = d => `<div class="card pj">${d.img ? `<img class="pi" src="${esc(d.img)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : ""}<h3>${esc(d.title)}</h3><div class="meta">${d.status ? `<span class="st ${STC(d.status)}">${esc(d.status)}</span>` : ""}${d.type ? `<span class="pill">${esc(d.type)}</span>` : ""}${d.version ? `<span>v${esc(d.version)}</span>` : ""}${d.date ? `<span>Cập nhật ${fmtD(d.date)}</span>` : ""}</div><p>${esc(d.desc)}</p><div class="acts">${(d.links || []).filter(l => /^https?:\/\//.test(l.url)).map((l, i) => `<a class="btn${i ? "" : " pri"}" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join("")}</div>${d.howto ? `<details><summary>Hướng dẫn sử dụng</summary><p class="sum">${esc(d.howto)}</p></details>` : ""}</div>`;
const reading = (n = 8) => { const a = []; for (const { k, s } of allS()) { const l = ls.get(k + ":" + s.slug); if (l != null && s.chapters[+l]) a.push({ k, s, l: +l, t: +(ls.get("t:" + k + ":" + s.slug) || 0) }) } return a.sort((x, y) => y.t - x.t).slice(0, n) };
const rdCard = r => { const n = r.s.chapters.length, nw = n - 1 - r.l, pct = Math.round(rdSet(r.k, r.s).length / n * 100); return `<div class="rcs"><a class="sc" href="#${r.k}/${r.s.slug}/${r.l}"><div class="cover" style="--h:${hue(r.s.title)}">${covTag(r.s.cover)}<b>${esc(r.s.title)}</b>${nw > 0 ? `<i class="obi"><span>Chương mới</span><em>+${nw}</em></i>` : ""}</div><div class="ct">${esc(r.s.title)}</div><small><span>${esc(r.s.chapters[r.l].t)}</span></small><i class="pb"><i style="width:${pct}%"></i></i></a><button class="fg" title="Bỏ khỏi danh sách đang đọc" onclick="forget('${r.k}','${esc(r.s.slug)}')">✕</button></div>` };
function forget(k, slug) { ["", "t:", "r:"].forEach(p => ls.del(p + k + ":" + slug)); route() }
let RDKEY = null;
const favs = () => { try { const a = JSON.parse(ls.get("favs") || "[]"); return Array.isArray(a) ? [...new Set(a.filter(x => typeof x === "string" && x.length))] : [] } catch (e) { return [] } };
const isFav = (k, slug) => favs().includes(k + ":" + slug);
const favLabel = on => on ? `${ic(I.check)}<span>Đang theo dõi</span>` : `${ic(I.bmark)}<span>Theo dõi</span>`;
/* Theo dõi: ai cũng dùng được, lưu trên trình duyệt. "seen" = số chương lúc người đọc ghé trang bộ đó lần cuối */
const seenK = (k, slug) => `seen:${k}:${slug}`;
const newOf = (k, s) => { const v = ls.get(seenK(k, s.slug)); return v == null ? 0 : Math.max(0, s.chapters.length - +v) };
const markSeen = (k, s) => { if (isFav(k, s.slug)) ls.set(seenK(k, s.slug), s.chapters.length) };
const lday = t => { if (!t) return ""; const d = new Date(t); if (isNaN(d) || /^\d{4}-\d\d-\d\d$/.test(t)) return String(t).slice(0, 10); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` }; // ngày theo giờ máy người đọc
const stMeta = id => { try { return JSON.parse(ls.get("stm:" + id) || "null") } catch (e) { return null } };
const stFavs = () => favs().filter(x => x.startsWith("st:")).map(x => ({ id: x.slice(3), m: stMeta(x.slice(3)) })).filter(x => x.m);
function navBadge() { const b = $("#nv .bd"); if (!b) return; const n = favList().filter(({ k, s }) => newOf(k, s) > 0).length + stFavs().filter(({ m }) => (m.n || 0) > (m.s || 0)).length; b.hidden = !n; b.textContent = n; b.title = n + " bộ có chương mới" }
function toggleFav(k, slug, meta) {
  const f = favs(), id = k + ":" + slug, n = f.includes(id) ? f.filter(x => x !== id) : [...f, id]; ls.set("favs", JSON.stringify(n)); const on = n.includes(id);
  if (k === "st") { if (on && meta) ls.set("stm:" + slug, JSON.stringify(meta)); if (!on) ls.del("stm:" + slug) }
  else { const s = (DATA[KEY[k]] || []).find(x => x.slug === slug); if (on && s) ls.set(seenK(k, slug), s.chapters.length); if (!on) ls.del(seenK(k, slug)) }
  const b = $("#fvb"); if (b) { b.classList.toggle("on", on); b.innerHTML = favLabel(on); b.title = on ? "Bỏ theo dõi" : "Theo dõi để biết khi có chương mới"; b.setAttribute("aria-pressed", on) }
  const e = $("#fve"); if (e) e.innerHTML = on ? `${ic(I.check)}Đang theo dõi` : `${ic(I.bmark)}Theo dõi bộ này`;
  toast(on ? "Đã theo dõi. Bộ này nằm trong Thư viện của bạn." : "Đã bỏ theo dõi"); navBadge();
}
function unfollow(k, slug) { toggleFav(k, slug); route() }
const flwCard = ({ k, s }) => { const nw = newOf(k, s), c = s.chapters.length ? newest(s) : null; return `<div class="rcs"><a class="sc" href="#${k}/${s.slug}"><div class="cover" style="--h:${hue(s.title)}">${covTag(s.cover)}<b>${esc(s.title)}</b>${nw ? `<i class="obi"><span>Chương mới</span><em>+${nw}</em></i>` : ""}</div><div class="ct" title="${esc(s.title)}">${esc(s.title)}</div><small><span>${c ? esc((c.vol ? c.vol.trim() + " - " : "") + c.t) : "Sắp ra mắt"}</span></small>${c ? `<small class="fu">Cập nhật ${ago(latest(s)).toLowerCase()}</small>` : ""}</a><button class="fg" title="Bỏ theo dõi" aria-label="Bỏ theo dõi ${esc(s.title)}" onclick="unfollow('${k}','${esc(s.slug)}')">✕</button></div>` };
const stCard = ({ id, m }) => { const nw = Math.max(0, (m.n || 0) - (m.s || 0)); return `<div class="rcs"><a class="sc" href="#st/${esc(id)}"><div class="cover" style="--h:${hue(m.t || "")}">${/^https:\/\//.test(m.c || "") ? imgTag(m.c) : ""}<b>${esc(m.t)}</b>${nw ? `<i class="obi"><span>Chương mới</span><em>+${nw}</em></i>` : ""}</div><div class="ct" title="${esc(m.t)}">${esc(m.t)}</div><small><span>${m.l ? esc(m.l) : "Sáng tác của " + esc(m.a || "tác giả")}</span></small>${m.u ? `<small class="fu">Cập nhật ${ago(lday(m.u)).toLowerCase()}</small>` : ""}</a><button class="fg" title="Bỏ theo dõi" aria-label="Bỏ theo dõi ${esc(m.t)}" onclick="unfollow('st','${esc(id)}')">✕</button></div>` };
/* Thư viện gộp: truyện dịch + Sáng tác, theo dõi + đang đọc, mỗi bộ một dòng có nút Đọc tiếp */
const stLast = id => { try { return JSON.parse(ls.get("stl:" + id) || "null") } catch (e) { return null } };
const libItems = () => { const A = [], ts = d => { const x = Date.parse(d || ""); return isNaN(x) ? 0 : x };
  for (const { k, s } of allS()) { const fav = isFav(k, s.slug), l0 = ls.get(k + ":" + s.slug), l = l0 != null && s.chapters[+l0] ? +l0 : null; if (!fav && l == null) continue;
    const n = s.chapters.length, c = l != null ? s.chapters[l] : null, bp = l != null && window.BM ? BM.pct(k + "/" + s.slug, l) : 0;
    A.push({ ty: "tr", id: k + ":" + s.slug, title: s.title, cover: s.cover, href: `#${k}/${s.slug}`, fav, nw: fav ? newOf(k, s) : 0, t: +(ls.get("t:" + k + ":" + s.slug) || 0), u: ts(latest(s)),
      go: l != null ? `#${k}/${s.slug}/${l}` : n ? `#${k}/${s.slug}/0` : "", goL: l != null ? "Đọc tiếp" : "Đọc từ đầu",
      cur: c ? (c.vol ? c.vol.trim() + " - " : "") + c.t + (bp ? `, đã đọc ${bp}%` : "") : "", alt: n ? "Mới nhất: " + (c => (c.vol ? c.vol.trim() + " - " : "") + c.t)(newest(s)) : "Sắp ra mắt",
      rd: l != null ? Math.min(n, rdSet(k, s).length) : 0, n, unf: `unfollow('${k}','${esc(s.slug)}')`, fol: `libFol('${k}','${esc(s.slug)}')`, fg: l != null ? `forget('${k}','${esc(s.slug)}')` : "" }) }
  const ids = new Set(stFavs().map(x => x.id)); Object.keys(localStorage).forEach(x => { if (x.startsWith("stl:")) ids.add(x.slice(4)) });
  for (const id of ids) { const m = stMeta(id), r = stLast(id), fav = isFav("st", id) && !!m; if (!m && !r) continue; const b = m || {}, cid = ls.get("st:" + id), rs = (() => { try { return JSON.parse(ls.get("str:" + id) || "[]") } catch (e) { return [] } })(), n = Math.max(b.n || 0, (r && r.n) || 0);
    A.push({ ty: "st", id: "st:" + id, title: b.t || r.t, cover: /^https:\/\//.test(b.c || (r && r.c) || "") ? (b.c || r.c) : "", href: `#st/${esc(id)}`, fav, nw: fav ? Math.max(0, (b.n || 0) - (b.s || 0)) : 0, t: (r && r.at) || 0, u: ts(b.u),
      go: cid ? `#st/${esc(id)}/${esc(cid)}` : `#st/${esc(id)}`, goL: cid ? "Đọc tiếp" : "Xem truyện", cur: cid && r ? r.ch : cid ? "Chương đã đọc gần nhất" : "", alt: b.l ? "Mới nhất: " + b.l : "Sáng tác của " + (b.a || (r && r.a) || "tác giả"),
      rd: Math.min(n, rs.length), n, unf: `unfollow('st','${esc(id)}')`, fol: `libFol('st','${esc(id)}')`, fg: r || cid ? `libForgetSt('${esc(id)}')` : "" }) }
  return A.sort((a, b) => (b.nw > 0) - (a.nw > 0) || Math.max(b.t, b.u) - Math.max(a.t, a.u)) };
function libFol(k, id) { if (k === "st") { const r = stLast(id); toggleFav("st", id, r ? { t: r.t, c: r.c, a: r.a, n: r.n, s: r.n, u: "", l: "" } : null) } else toggleFav(k, id); route() }
function libForgetSt(id) { ["stl:", "st:", "str:"].forEach(p => ls.del(p + id)); route() }
const libRow = x => { const pct = x.n ? Math.round(x.rd / x.n * 100) : 0;
  return `<li class="tvr" data-ty="${x.ty}" data-nw="${x.nw > 0 ? 1 : 0}"><a class="tvc cover" href="${x.href}" style="--h:${hue(x.title || "")}" tabindex="-1" aria-hidden="true">${x.cover ? covTag(x.cover) : ""}<b>${esc(x.title)}</b></a>
<div class="tvb"><a class="tvt" href="${x.href}">${esc(x.title)}</a><div class="tvm">${x.nw ? `<span class="tvn">${x.nw} chương mới</span>` : ""}<span class="tvk">${x.ty === "st" ? "Sáng tác" : "Truyện dịch"}</span></div>
<p class="tvs">${x.cur ? `<span>Đang đọc</span> ${esc(x.cur)}` : esc(x.alt)}</p>${x.rd ? `<div class="tvp"><i class="pb"><i style="width:${pct}%"></i></i><small>${x.rd >= x.n && !x.nw ? "Đã đọc hết" : `${x.rd}/${x.n} chương`}</small></div>` : ""}
<div class="tva">${x.go ? `<a class="btn pri" href="${x.go}">${x.goL}</a>` : ""}<button class="btn tvf${x.fav ? " on" : ""}" onclick="${x.fav ? x.unf : x.fol}" aria-pressed="${x.fav}" title="${x.fav ? "Bỏ theo dõi" : "Theo dõi để biết khi có chương mới"}">${ic(x.fav ? I.check : I.bmark)}<span>${x.fav ? "Đang theo dõi" : "Theo dõi"}</span></button>${x.fg ? `<button class="tvx" onclick="${x.fg}" title="Xóa khỏi lịch sử đọc" aria-label="Xóa ${esc(x.title)} khỏi lịch sử đọc">✕</button>` : ""}</div></div></li>` };
function libInit() { if (!$("#lbf")) return; let f = "all"; try { f = sessionStorage.getItem("libf") || "all" } catch (e) { } libFilter($(`#lbf [data-f="${f}"]`) ? f : "all") }
function libFilter(f) { try { sessionStorage.setItem("libf", f) } catch (e) { } document.querySelectorAll("#lbf button").forEach(b => { const on = b.dataset.f === f; b.classList.toggle("on", on); b.setAttribute("aria-selected", on) });
  let v = 0; document.querySelectorAll("#lbl .tvr").forEach(r => { const ok = f === "all" || (f === "nw" ? r.dataset.nw === "1" : r.dataset.ty === f); r.hidden = !ok; v += ok }); const e = $("#lbe0"); if (e) e.hidden = !!v }
const follows = () => [...favList().map(x => ({ n: newOf(x.k, x.s), u: latest(x.s), h: flwCard(x) })), ...stFavs().map(x => ({ n: Math.max(0, (x.m.n || 0) - (x.m.s || 0)), u: lday(x.m.u), h: stCard(x) }))].sort((a, b) => (b.n > 0) - (a.n > 0) || b.u.localeCompare(a.u));
const favList = () => favs().map(id => { const [k, slug] = id.split(":"); const s = (DATA[KEY[k]] || []).find(x => x.slug === slug); return s && { k, s } }).filter(Boolean);
const favGrid = a => `<div class="series">${a.map(({ k, s }) => card(k, s)).join("")}</div>`;
const R = {
  tips: d => `<details class="it"><summary>${esc(d.title)} <span class="pill">${esc(d.game)}</span></summary><p>${esc(d.text)}</p>${imgTag(d.img)}</details>`,
  links: d => `<div class="card"><h3><a href="${esc(d.url)}" target="_blank" rel="noopener">${esc(d.title)}</a></h3><p>${esc(d.desc)}</p><div class="acts">${(d.tags || []).map(t => `<span class="pill">${esc(t)}</span>`).join("")}</div></div>`,
  guides: d => `<details class="it"><summary>${esc(d.title)}</summary><p>${esc(d.text)}</p>${imgTag(d.img)}${d.embed ? `<iframe class="tool" src="${esc(d.embed)}" loading="lazy"></iframe>` : ""}</details>`,
  videos: d => `<div class="card vd">` + (d.youtube ? `<button class="yt" style="background-image:url(&quot;https://i.ytimg.com/vi/${esc(d.youtube)}/hqdefault.jpg&quot;)" onclick="ytPlay(this,'${esc(d.youtube)}')" aria-label="Phát video ${esc(d.title)}"><span class="pl">${ic(I.play)}</span></button>` : `<video controls preload="none" src="${esc(d.mp4)}">${d.vtt ? `<track kind="subtitles" srclang="vi" label="Tiếng Việt" src="${esc(d.vtt)}" default>` : ""}</video>`) + `<h3>${esc(d.title)}</h3>${d.desc ? `<p>${esc(d.desc)}</p>` : ""}</div>`
};
function copyOut(b) { const o = $(".o", b.closest(".tb")); o.select(); navigator.clipboard?.writeText(o.value) }
/* ---------- Quốc gia của bộ truyện (chọn ở trang quản trị; chưa chọn thì đoán theo tên gốc) ---------- */
const CTRY = [["jp", "Nhật Bản"], ["kr", "Hàn Quốc"], ["cn", "Trung Quốc"], ["tw", "Đài Loan"], ["vn", "Việt Nam"], ["us", "Mỹ"], ["gb", "Anh"], ["other", "Khác"]];
const ctryOf = (k, s) => s.country && CTRY.some(([c]) => c === s.country) ? s.country : /[぀-ヿ]/.test(s.orig || "") ? "jp" : /[가-힯]/.test(s.orig || "") ? "kr" : /[㐀-鿿]/.test(s.orig || "") ? "cn" : k === "manga" ? "jp" : "";
const ctryName = c => (CTRY.find(([x]) => x === c) || [])[1] || "";
// Cờ vẽ bằng SVG vì emoji cờ không hiện trên Windows (chỉ ra chữ "CN", "JP"). Mỗi mục: khung nhìn 3:2 và nét vẽ
const FLAG = {
  jp: ['0 0 30 20', '<path fill="#fff" d="M0 0h30v20H0z"/><circle cx="15" cy="10" r="6" fill="#bc002d"/>'],
  cn: ['0 0 30 20', '<path fill="#ee1c25" d="M0 0h30v20H0z"/><path fill="#ff0" d="M5 2L5.67 4.07L7.85 4.07L6.09 5.35L6.76 7.43L5 6.15L3.24 7.43L3.91 5.35L2.15 4.07L4.33 4.07zM9.14 2.51L9.62 1.97L9.25 1.34L9.91 1.63L10.39 1.08L10.33 1.8L11 2.09L10.29 2.25L10.22 2.97L9.85 2.35zM11.01 4.14L11.66 3.82L11.56 3.1L12.07 3.62L12.72 3.3L12.38 3.95L12.88 4.47L12.17 4.34L11.83 4.99L11.73 4.27zM11.04 6.73L11.76 6.7L11.96 6L12.21 6.68L12.94 6.66L12.37 7.1L12.62 7.79L12.01 7.38L11.44 7.83L11.64 7.13zM9.22 8.38L9.9 8.63L10.35 8.06L10.32 8.79L11 9.05L10.3 9.24L10.26 9.96L9.87 9.36L9.16 9.55L9.62 8.98z"/>'],
  vn: ['0 0 30 20', '<path fill="#da251d" d="M0 0h30v20H0z"/><path fill="#ff0" d="M15 4L16.35 8.15L20.71 8.15L17.18 10.71L18.53 14.85L15 12.29L11.47 14.85L12.82 10.71L9.29 8.15L13.65 8.15z"/>'],
  tw: ['0 0 30 20', '<path fill="#fe0000" d="M0 0h30v20H0z"/><path fill="#000095" d="M0 0h15v10H0z"/><path fill="#fff" d="M7.5 1.25L8.07 2.87L9.38 1.75L9.06 3.44L10.75 3.12L9.63 4.43L11.25 5L9.63 5.57L10.75 6.87L9.06 6.56L9.38 8.25L8.07 7.13L7.5 8.75L6.93 7.13L5.63 8.25L5.94 6.56L4.25 6.88L5.37 5.57L3.75 5L5.37 4.43L4.25 3.12L5.94 3.44L5.62 1.75L6.93 2.87z"/><circle cx="7.5" cy="5" r="2.05" fill="#fff" stroke="#000095" stroke-width=".35"/>'],
  us: ['0 0 30 20', '<path fill="#fff" d="M0 0h30v20H0z"/><path stroke="#b22234" stroke-width="1.54" d="M0 .77h30M0 3.85h30M0 6.92h30M0 10h30M0 13.08h30M0 16.15h30M0 19.23h30"/><path fill="#3c3b6e" d="M0 0h12v10.77H0z"/><path stroke="#fff" stroke-width=".85" stroke-linecap="round" stroke-dasharray="0 2" d="M1 1.08h10.1M1 3.24h10.1M1 5.4h10.1M1 7.56h10.1M1 9.72h10.1M2 2.16h8.1M2 4.32h8.1M2 6.48h8.1M2 8.64h8.1"/>'],
  gb: ['7.5 0 45 30', '<path fill="#012169" d="M0 0h60v30H0z"/><path stroke="#fff" stroke-width="6" d="M0 0l60 30M60 0L0 30"/><path stroke="#c8102e" stroke-width="2" d="M-.45.89l30 15M30.45 14.1l30 15M30.45 15.89l-30 15M29.55 14.1l30-15"/><path stroke="#fff" stroke-width="10" d="M30 0v30M0 15h60"/><path stroke="#c8102e" stroke-width="6" d="M30 0v30M0 15h60"/>'],
  kr: ['-36 -24 72 48', '<path fill="#fff" d="M-36-24h72v48h-72z"/><g transform="rotate(-56.31)"><path stroke="#000" stroke-width="2" d="M-6-26H6M-6-22H6M-6-18H6M-6 18H6M-6 22H6M-6 26H6"/><path stroke="#fff" d="M0 17v10"/><circle r="12" fill="#cd2e3a"/><path fill="#0047a0" d="M0-12A6 6 0 0 0 0 0 6 6 0 0 1 0 12 12 12 0 0 1 0-12z"/></g><g transform="rotate(-123.69)"><path stroke="#000" stroke-width="2" d="M-6-26H6M-6-22H6M-6-18H6M-6 18H6M-6 22H6M-6 26H6"/><path stroke="#fff" d="M0-23.5v3M0 17v3.5M0 23.5v3"/></g>']
};
const flagSvg = c => FLAG[c] ? `<svg class="flg" viewBox="${FLAG[c][0]}" aria-hidden="true">${FLAG[c][1]}</svg>` : "";
const ctryHtml = c => flagSvg(c) + esc(ctryName(c));
/* ---------- Trang Light Novel / Web Novel / Manga: bộ lọc tình trạng, quốc gia, thể loại ---------- */
const FPG = { novels: ["Light Novel", "#ff00ff", "Tiểu thuyết có minh họa, dịch theo từng tập", () => DATA.novels.filter(s => !isWN(s)).map(s => ({ k: "novel", s }))], webnovel: ["Web Novel", "#ffd84d", "Truyện đăng theo chương trên mạng", () => DATA.novels.filter(isWN).map(s => ({ k: "novel", s }))], manga: ["Manga", "#2bb6a3", "Truyện tranh", () => DATA.manga.map(s => ({ k: "manga", s }))] };
const STL = [["on", "Đang dịch"], ["done", "Hoàn thành"], ["pause", "Tạm ngưng"], ["soon", "Sắp ra mắt"]];
const FP0 = () => ({ q: "", st: [], c: [], g: [], sort: "upd" });
let FPK = null, FPS = FP0();
function fpPage(key) {
  const [label, col, desc, all] = FPG[key], L = all();
  FPK = key; FPS = FP0(); try { Object.assign(FPS, JSON.parse(ls.get("fp:" + key) || "{}")) } catch (e) {}
  const cnt = f => { const m = new Map(); L.forEach(x => f(x).forEach(v => v && m.set(v, (m.get(v) || 0) + 1))); return m };
  const sc = cnt(({ s }) => [STC(s.status)]), cc = cnt(({ k, s }) => [ctryOf(k, s)]), gc = cnt(({ s }) => (s.genres || []).filter(g => !gHid(g)));
  const chip = (f, v, l, n) => `<button type="button" class="fpc" data-f="${f}" data-v="${esc(v)}" aria-pressed="false">${f === "c" ? flagSvg(v) : ""}${esc(l)}<span>${n}</span></button>`;
  const G = [...gc].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "vi"));
  const row = (id, lbl, body, n) => n ? `<div class="fpr" id="${id}"><span class="fpl">${lbl}</span><div class="fpv">${body}</div></div>` : "";
  return `<section class="sec fpg" id="fpg" style="--fc:${col}"><header class="fph"><i class="fsh-t" aria-hidden="true"></i><h1>${label}</h1></header>
${fpNav(key)}<div class="fpf" role="search">
<div class="fpt"><label class="fpq"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input id="fpq" type="search" placeholder="Tìm trong ${label}: tên, tên khác, tác giả" aria-label="Tìm trong ${label}"></label>
<label class="fps"><span>Sắp xếp</span><select id="fpsort"><option value="upd">Mới cập nhật</option><option value="new">Mới thêm</option><option value="az">Tên A đến Z</option><option value="ch">Nhiều chương nhất</option></select></label><button type="button" class="btn fpo" id="fpo" aria-expanded="false" aria-controls="fpmore" onclick="fpOpen()">Bộ lọc<em id="fpon" hidden></em></button></div>
<div class="fpmore" id="fpmore">${row("fpr-st", "Tình trạng", STL.filter(([v]) => sc.get(v)).map(([v, l]) => chip("st", v, l, sc.get(v))).join(""), sc.size)}
${row("fpr-c", "Quốc gia", CTRY.filter(([v]) => cc.get(v)).map(([v, l]) => chip("c", v, l, cc.get(v))).join(""), cc.size)}
${row("fpr-g", "Thể loại", G.map(([g, n], j) => chip("g", g, g, n).replace('class="fpc"', `class="fpc${j >= 14 ? " fpx" : ""}"`)).join("") + (G.length > 14 ? `<button type="button" class="fpm" id="fpm">Thêm ${G.length - 14} thể loại</button>` : ""), G.length)}</div>
</div>
<div class="fpb"><p class="fpn" id="fpn" aria-live="polite"></p><button type="button" class="lnk" id="fprs" hidden>Xóa bộ lọc</button></div>
<div id="fpres"></div></section>`;
}
/* Điện thoại: thẻ chuyển giữa các loại truyện, bộ lọc gập lại để thấy truyện ngay */
const fpNav = key => { const T = FMTS.map(([f, l, h, c]) => [h, l, c, FPG[h][3]().length]).filter(([h, , , n]) => n || h === key); return T.length > 1 ? `<nav class="utabs fstabs fpnav" aria-label="Loại truyện">${T.map(([h, l, c, n]) => `<a href="#${h}" class="${h === key ? "on" : ""}"${h === key ? ' aria-current="page"' : ""} style="--tc:${c}"><i aria-hidden="true"></i>${l}<em>${n}</em></a>`).join("")}</nav>` : "" };
function fpOpen() { const f = $(".fpf"), o = f.classList.toggle("open"); $("#fpo").setAttribute("aria-expanded", o) }
function fpRun() {
  const L = FPG[FPK][3](), q = FPS.q.trim().toLowerCase(), on = FPS.st.length + FPS.c.length + FPS.g.length + (q ? 1 : 0);
  const R = L.filter(({ k, s }) => (!q || JSON.stringify([s.title, s.orig, s.alts, s.author, s.artist]).toLowerCase().includes(q)) && (!FPS.st.length || FPS.st.includes(STC(s.status))) && (!FPS.c.length || FPS.c.includes(ctryOf(k, s))) && FPS.g.every(g => (s.genres || []).includes(g)));
  const srt = { upd: (x, y) => latest(y.s).localeCompare(latest(x.s)), new: (x, y) => first(y.s).localeCompare(first(x.s)), az: (x, y) => x.s.title.localeCompare(y.s.title, "vi"), ch: (x, y) => y.s.chapters.length - x.s.chapters.length }[FPS.sort];
  if (srt) R.sort(srt); ls.set("fp:" + FPK, JSON.stringify(FPS));
  $("#fpn").textContent = on ? `${R.length} / ${L.length} bộ phù hợp` : `${L.length} bộ`; $("#fprs").hidden = !on; const nf = on - (q ? 1 : 0); $("#fpon").textContent = nf; $("#fpon").hidden = !nf;
  $("#fpres").innerHTML = R.length ? `<div class="series${R.length < 3 ? " few" : ""}">${R.map(({ k, s }) => card(k, s, cardX(s))).join("")}</div>` : `<div class="fpe"><b>Không có bộ nào khớp</b><p>Bỏ bớt một vài lựa chọn ở trên để thấy thêm truyện.</p><button type="button" class="btn" onclick="fpReset()">Xóa bộ lọc</button></div>`;
  document.querySelectorAll(".fpc").forEach(b => { const v = FPS[b.dataset.f].includes(b.dataset.v); b.classList.toggle("on", v); b.setAttribute("aria-pressed", v) });
  if (FPS.g.length) document.querySelectorAll(".fpc.fpx.on").forEach(() => $("#fpr-g")?.classList.add("all"));
}
function fpReset() { FPS = FP0(); $("#fpq").value = ""; $("#fpsort").value = "upd"; fpRun() }
function fpInit() {
  $("#fpq").value = FPS.q; $("#fpsort").value = FPS.sort;
  let t = 0; $("#fpq").oninput = e => { clearTimeout(t); t = setTimeout(() => { FPS.q = e.target.value; fpRun() }, 120) };
  $("#fpsort").onchange = e => { FPS.sort = e.target.value; fpRun() };
  $(".fpf").onclick = e => { const b = e.target.closest(".fpc"); if (!b) return; const a = FPS[b.dataset.f], v = b.dataset.v; FPS[b.dataset.f] = a.includes(v) ? a.filter(x => x !== v) : [...a, v]; fpRun() };
  $("#fpm") && ($("#fpm").onclick = () => { const r = $("#fpr-g"); r.classList.toggle("all"); $("#fpm").textContent = r.classList.contains("all") ? "Thu gọn" : `Thêm ${r.querySelectorAll(".fpx").length} thể loại` });
  $("#fprs").onclick = fpReset; fpRun();
}
const FS0 = { q: "", k: [], st: [], g: [], c: [], sort: "upd" };
let FS = { ...FS0 }; try { Object.assign(FS, JSON.parse(ls.get("fs") || "{}")) } catch (e) {}
const fKey = (k, s) => k === "manga" ? "manga" : isWN(s) ? "wn" : "ln";
function searchRes() {
  const q = FS.q.trim().toLowerCase();
  let L = allS().filter(({ k, s }) => (!q || JSON.stringify([s.title, s.orig, s.alts, s.author, s.artist]).toLowerCase().includes(q)) && (!FS.k.length || FS.k.includes(fKey(k, s))) && (!FS.st.length || FS.st.includes(STC(s.status))) && (!(FS.c || []).length || FS.c.includes(ctryOf(k, s))) && FS.g.every(g => (s.genres || []).includes(g)));
  const srt = { upd: (x, y) => latest(y.s).localeCompare(latest(x.s)), new: (x, y) => first(y.s).localeCompare(first(x.s)), az: (x, y) => x.s.title.localeCompare(y.s.title, "vi"), ch: (x, y) => y.s.chapters.length - x.s.chapters.length }[FS.sort] || (() => 0);
  L.sort(srt); ls.set("fs", JSON.stringify(FS));
  const nf = ["k", "st", "c", "g"].reduce((a, f) => a + (FS[f] || []).length, 0); $("#fson").textContent = nf; $("#fson").hidden = !nf;
  if (!L.length) SEI.flash("confused", 6000);
  $("#fres").innerHTML = `<p class="lead">${L.length} bộ phù hợp${nf ? '<button type="button" class="lnk frm" onclick="$(\'#frs\').click()">Xóa bộ lọc</button>' : ""}</p>` + (L.length ? `<div class="series${L.length < 3 ? " few" : ""}">${L.map(({ k, s }) => card(k, s, cardX(s))).join("")}</div>` : '<p class="empty">Không có bộ nào khớp. Bỏ bớt bộ lọc hoặc thử từ khóa khác.</p>');
  document.querySelectorAll(".fc").forEach(b => b.classList.toggle("on", (FS[b.dataset.f] || []).includes(b.dataset.v)));
}
function searchInit() {
  $("#fq").value = FS.q; $("#fsort").value = FS.sort;
  $("#fq").oninput = e => { FS.q = e.target.value; searchRes() }; $("#fsort").onchange = e => { FS.sort = e.target.value; searchRes() };
  $(".flt").onclick = e => { const b = e.target.closest(".fc"); if (!b) return; const a = FS[b.dataset.f] || [], v = b.dataset.v; FS[b.dataset.f] = a.includes(v) ? a.filter(x => x !== v) : [...a, v]; searchRes() };
  $("#frs").onclick = () => { FS = { ...FS0, k: [], st: [], g: [], c: [] }; searchInit() };
  searchRes();
}
function schedSec() {
  const L = allS().filter(({ s }) => s.sched && s.chapters.length && STC(s.status) === "on").sort((x, y) => latest(y.s).localeCompare(latest(x.s))); if (!L.length) return "";
  return sec("Lịch ra chương", null, `<div class="sch">${L.map(({ k, s }) => `<a class="sci" href="#${k}/${s.slug}"><span class="th" style="--h:${hue(s.title)}">${covTag(s.cover)}</span><span class="scb"><b>${esc(s.title)}</b><span class="scs">${esc(s.sched)}</span><small>Chương mới nhất ${ago(latest(s)).toLowerCase()}</small></span></a>`).join("")}</div>`);
}
function discordCta() {
  const A = DATA.site.about || {}; if (!/^https?:\/\//.test(A.discord || "")) return "";
  return `<section class="dcta"><div><h2>Tham gia cộng đồng ${esc(A.name || "Kenrori")}</h2><p>${esc((A.intro || "Nhận thông báo chương mới, góp ý bản dịch và trò chuyện cùng nhóm dịch.").slice(0, 220))}</p></div><div class="acts"><a class="btn dcbtn" href="${esc(A.discord)}" target="_blank" rel="noopener">Tham gia Discord</a><a class="btn" href="#about">Giới thiệu nhóm</a></div></section>`;
}
/* ---------- Trang chủ: mỗi loại truyện một kệ riêng (1 bộ nổi bật + lưới), Sắp ra mắt và Trọn bộ có kiểu riêng ---------- */
const FMTS = [["ln", "Light Novel", "novels", "#ff00ff", "Tiểu thuyết có minh họa, dịch theo từng tập"], ["wn", "Web Novel", "webnovel", "#ffd84d", "Truyện đăng theo chương trên mạng"], ["manga", "Manga", "manga", "#2bb6a3", "Truyện tranh Nhật Bản"]];
const fmtColor = (k, s) => (FMTS.find(([f]) => f === fKey(k, s)) || FMTS[0])[3];
const resumeHref = (k, s) => { const r = ls.get(k + ":" + s.slug); return r != null && s.chapters[+r] ? [`#${k}/${s.slug}/${r}`, "Đọc tiếp"] : [`#${k}/${s.slug}/0`, "Đọc từ đầu"] };
function fmtShelf(f, label, more, col, desc, L) {
  if (!L.length) return "";
  /* khung đầu trang đã giới thiệu bộ mới nhất, kệ giới thiệu bộ khác */ const top = heroList()[0], ok = x => ageOf(x.s).a < 18, f2 = L.findIndex(x => ok(x) && x.s.slug !== top?.s.slug), fi = Math.max(0, f2 < 0 ? L.findIndex(ok) : f2); L = [L[fi], ...L.filter((_, j) => j !== fi)];
  const [{ k, s }, ...rest] = L, lc = newest(s), [rh, rl] = resumeHref(k, s), G = (s.genres || []).slice(0, 3);
  const feat = `<article class="fsf${s.title.length > 34 ? " lt" : ""}"><a class="fsc" href="#${k}/${s.slug}" aria-label="${esc(s.title)}"><span class="cover" style="--h:${hue(s.title)}">${covTag(s.cover)}<b>${esc(s.title)}</b></span></a>
<div class="fsi"><span class="fsk">${lc && lc.date ? `<span><span class="fskl">Mới cập nhật, </span>${ago(lc.date).toLowerCase()}</span>` : "Mới cập nhật"}</span><h3><a href="#${k}/${s.slug}">${esc(s.title)}</a></h3>${s.orig ? `<p class="fso" lang="${hasJP(s.orig) ? "ja" : "vi"}">${esc(s.orig)}</p>` : ""}
${G.length ? `<div class="fsgn">${G.map(g => `<a class="pill" href="${gHref(g)}">${esc(g)}</a>`).join("")}</div>` : ""}${s.desc ? `<p class="fsd">${esc(s.desc)}</p>` : ""}
${lc ? `<a class="fsl" href="#${k}/${s.slug}/${s.chapters.indexOf(lc)}"><span>Chương mới nhất</span><b>${esc((lc.vol ? lc.vol + " · " : "") + lc.t)}</b></a>` : ""}
<div class="fsa"><a class="btn pri" href="${rh}">${rl}</a><a class="btn" href="#${k}/${s.slug}">Xem chi tiết</a></div></div></article>`;
  return `<div class="fsh-b${rest.length ? "" : " solo"}">${feat}${rest.length ? `<div class="fsg${rest.length < 3 ? " few" : ""}">${rest.slice(0, 8).map(({ k, s }) => card(k, s, cardX(s))).join("")}</div>` : ""}</div>`;
}
/* Kệ truyện trên trang chủ: một khối duy nhất, đổi loại bằng thẻ (trước là 3 khối lớn nối nhau) */
function fmtTabs(S) {
  if (!S.length) return ""; const cur = S.find(x => x[0] === ls.get("kst")) || S[0];
  return `<section class="sec fsh" id="fsh" style="--fc:${cur[3]}" aria-labelledby="fsh-h"><div class="fsh-h"><i class="fsh-t" aria-hidden="true"></i><h2 id="fsh-h">Kệ truyện</h2>${S.length > 1 ? `<div class="utabs fstabs" role="tablist" aria-label="Loại truyện">${S.map(([f, l, , c]) => `<button role="tab" aria-selected="${f === cur[0]}" class="${f === cur[0] ? "on" : ""}" style="--tc:${c}" onclick="fsTab('${f}')"><i aria-hidden="true"></i>${l}</button>`).join("")}</div>` : `<span class="fsh-one">${cur[1]}</span>`}<a class="more all" id="fsh-more" href="#${cur[2]}">Xem tất cả</a></div>
${S.map(([f, l, h, c, d, L]) => `<div class="fsh-p" data-f="${f}" data-c="${c}" data-h="${h}" role="tabpanel" aria-label="${l}"${f === cur[0] ? "" : " hidden"}>${fmtShelf(f, l, h, c, d, L)}</div>`).join("")}</section>`;
}
function fsTab(f) { ls.set("kst", f); const sc = $("#fsh"); if (!sc) return; let p0 = null; sc.querySelectorAll(".fsh-p").forEach(p => { p.hidden = p.dataset.f !== f; if (!p.hidden) p0 = p }); if (!p0) return; sc.style.setProperty("--fc", p0.dataset.c); $("#fsh-more").href = "#" + p0.dataset.h; sc.querySelectorAll(".fstabs button").forEach(b => { const on = b.getAttribute("onclick").includes(`'${f}'`); b.classList.toggle("on", on); b.setAttribute("aria-selected", on) }) }
/* Đọc tiếp và Đang theo dõi gộp chung một khối có thẻ */
function libSec(rd, fl) {
  if (!rd.length && !fl.length) return ""; if (!fl.length) return shelfSec("Đọc tiếp", "library", rd.map(rdCard)); if (!rd.length) return shelfSec("Đang theo dõi", "library", fl.slice(0, 18).map(x => x.h));
  const nn = fl.filter(x => x.n > 0).length, cur = ls.get("libt") === "fl" ? "fl" : "rd";
  return `<section class="sec libs"><div class="sh"><div class="utabs libtabs" role="tablist" aria-label="Thư viện"><button role="tab" data-l="rd" class="${cur === "rd" ? "on" : ""}" aria-selected="${cur === "rd"}" onclick="libTab('rd')">Đọc tiếp</button><button role="tab" data-l="fl" class="${cur === "fl" ? "on" : ""}" aria-selected="${cur === "fl"}" onclick="libTab('fl')">Đang theo dõi${nn ? ` <em class="libn">${nn} mới</em>` : ""}</button></div><div class="sha"><button class="more arw" onclick="shScroll(this,-1)" title="Cuộn sang trái" aria-label="Cuộn sang trái">${ic(I.prev)}</button><button class="more arw" onclick="shScroll(this,1)" title="Cuộn sang phải" aria-label="Cuộn sang phải">${ic(I.next)}</button><a class="more all" href="#library">Thư viện</a></div></div>
<div class="shelf" data-l="rd"${cur === "rd" ? "" : " hidden"}>${rd.map(rdCard).join("")}</div><div class="shelf" data-l="fl"${cur === "fl" ? "" : " hidden"}>${fl.slice(0, 18).map(x => x.h).join("")}</div></section>`;
}
function libTab(l) { ls.set("libt", l); const sc = $(".libs"); if (!sc) return; sc.querySelectorAll(".shelf").forEach(x => x.hidden = x.dataset.l !== l); sc.querySelectorAll(".libtabs button").forEach(b => { b.classList.toggle("on", b.dataset.l === l); b.setAttribute("aria-selected", b.dataset.l === l) }); shArrows() }
/* Sắp ra mắt và Trọn bộ đặt cạnh nhau, mỗi bên hiện 4 bộ đầu */
function duoSec(a, b) {
  const cut = h => { let n = 0; return h.replace(/<article class="(sst|sft)"/g, m => ++n > 4 ? m.replace("<article ", "<article hidden data-more ") : m) };
  const more = h => /data-more/.test(h) ? h.replace(/<\/section>$/, `<button type="button" class="lnk duom" onclick="this.closest('section').querySelectorAll('[data-more]').forEach(x=>x.hidden=false);this.remove()">Xem thêm</button></section>`) : h;
  if (a && b) return `<div class="duo">${more(cut(a))}${more(cut(b))}</div>`; return a || b;
}
function soonSec(L) {
  if (!L.length) return "";
  return `<section class="sec ssn" aria-labelledby="ssn-h"><div class="sh"><div><h2 id="ssn-h">Sắp ra mắt</h2><p class="shs">Những bộ nhóm đang chuẩn bị. Bấm Theo dõi để biết ngay khi có chương đầu tiên.</p></div></div>
<div class="ssg">${L.map(({ k, s }) => { const on = isFav(k, s.slug); return `<article class="sst" style="--fc:${fmtColor(k, s)}"><a class="cover" href="#${k}/${s.slug}" style="--h:${hue(s.title)}" aria-label="${esc(s.title)}">${covTag(s.cover)}<b>${esc(s.title)}</b></a><div class="ssi"><span class="ssf">${fmtOf(k, s)}</span><h3><a href="#${k}/${s.slug}">${esc(s.title)}</a></h3>${s.desc ? `<p>${esc(s.desc)}</p>` : ""}<button type="button" class="btn ssb${on ? " on" : ""}" onclick="toggleFav('${k}','${esc(s.slug)}');this.classList.toggle('on');this.textContent=this.classList.contains('on')?'Đang theo dõi':'Theo dõi'">${on ? "Đang theo dõi" : "Theo dõi"}</button></div></article>` }).join("")}</div></section>`;
}
function finSec(L) {
  if (!L.length) return "";
  return `<section class="sec sfn" aria-labelledby="sfn-h"><div class="sh"><div><h2 id="sfn-h">Trọn bộ</h2><p class="shs">Đã dịch xong, đọc một mạch không phải chờ.</p></div></div>
<div class="sfg">${L.map(({ k, s }) => { const nv = new Set(s.chapters.map(c => (c.vol || "").trim()).filter(Boolean)).size, w = k === "novel" ? sum(s) : 0, [rh, rl] = resumeHref(k, s); return `<article class="sft" style="--fc:${fmtColor(k, s)}"><a class="cover" href="#${k}/${s.slug}" style="--h:${hue(s.title)}" aria-label="${esc(s.title)}">${covTag(s.cover)}<b>${esc(s.title)}</b></a><div class="sfi"><span class="ssf">${fmtOf(k, s)}</span><h3><a href="#${k}/${s.slug}">${esc(s.title)}</a></h3><p>${[s.chapters.length + " chương", nv ? nv + " tập" : "", w ? fmtN(w) : ""].filter(Boolean).join(", ")}</p><a class="lnk" href="${rh}">${rl}</a></div></article>` }).join("")}</div></section>`;
}
function shelfSec(t, more, items) { return `<section class="sec"><div class="sh"><h2>${t}</h2><div class="sha"><button class="more arw" onclick="shScroll(this,-1)" title="Cuộn sang trái" aria-label="Cuộn sang trái">${ic(I.prev)}</button><button class="more arw" onclick="shScroll(this,1)" title="Cuộn sang phải" aria-label="Cuộn sang phải">${ic(I.next)}</button>${more ? `<a class="more all" href="#${more}">Xem tất cả</a>` : ""}</div></div><div class="shelf">${items.join("")}</div></section>` }
function shArrows() { document.querySelectorAll(".shelf:not([hidden])").forEach(sh => sh.closest("section").querySelectorAll(".arw").forEach(a => a.hidden = sh.scrollWidth <= sh.clientWidth + 4)) }
addEventListener("resize", () => shArrows());
function shScroll(b, d) { const sh = b.closest("section").querySelector(".shelf:not([hidden])"); sh.scrollBy({ left: d * sh.clientWidth * .85, behavior: "smooth" }) }
function luTab(f) { ls.set("lut", f); $("#lu").innerHTML = latestUpdates(f); document.querySelectorAll(".lutabs button").forEach(b => b.classList.toggle("on", b.dataset.f === f)) }
function ytPlay(b, id) { const f = document.createElement("iframe"); f.className = "ytf"; f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1`; f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; f.allowFullscreen = true; b.replaceWith(f) }
const P = {
  home: () => {
    const rd = reading(), fl = follows(), lt = ls.get("lut") || "all", byU = (x, y) => latest(y.s).localeCompare(latest(x.s));
    const soon = allS().filter(({ s }) => !s.chapters.length || STC(s.status) === "soon").sort((x, y) => x.s.title.localeCompare(y.s.title, "vi")), fin = allS().filter(({ s }) => s.chapters.length && STC(s.status) === "done").sort(byU).slice(0, 18);
    const cat = f => allS().filter(({ k, s }) => fKey(k, s) === f && s.chapters.length).sort((x, y) => latest(y.s).localeCompare(latest(x.s))).slice(0, 18);
    const tabs = [["all", "Tất cả"], ["ln", "Light Novel"], ["wn", "Web Novel"], ["manga", "Manga"]].filter(([f]) => f === "all" || cat(f).length);
    return (matchMedia("(max-width:760px)").matches && (rd.length || fl.length) ? `<div class="mobile-first-library" id="hlib">${libSec(rd, fl)}</div>` + heroHtml() : heroHtml() + `<div id="hlib">${libSec(rd, fl)}</div>`)
      + `<section class="sec"><div class="sh"><h2>Mới cập nhật</h2>${tabs.length > 2 ? `<div class="utabs lutabs" role="tablist">${tabs.map(([f, l]) => `<button role="tab" data-f="${f}" class="${f === lt ? "on" : ""}" onclick="luTab('${f}')">${l}</button>`).join("")}</div>` : ""}</div><div id="lu">${latestUpdates(tabs.some(([f]) => f === lt) ? lt : "all")}</div></section>`
      + schedSec()
      + fmtTabs(FMTS.map(([f, l, h, c, d]) => [f, l, h, c, d, cat(f)]).filter(x => x[5].length))
      + duoSec(soonSec(soon), finSec(fin))
      + (stOn() ? '<div id="st_home"></div><div id="bl_home"></div>' : "")
      + discordCta();
  },
  "tim-kiem": () => { const ch = (f, opts) => opts.map(([v, l]) => `<button class="fc" data-f="${f}" data-v="${esc(v)}">${f === "c" ? flagSvg(v) : ""}${esc(l)}</button>`).join(""); return `<section class="sec"><div class="sh"><h2>Tìm truyện</h2></div><div class="flt ftim"><input id="fq" type="search" placeholder="Tên truyện, tên khác, tác giả, họa sĩ"><button type="button" class="btn fpo" id="fso" aria-expanded="false" aria-controls="fsmore" onclick="this.setAttribute('aria-expanded',this.parentNode.classList.toggle('open'))">Bộ lọc<em id="fson" hidden></em></button><div class="fmore" id="fsmore"><div class="frow"><span>Loại</span><div>${ch("k", [["ln", "Light Novel"], ["wn", "Web Novel"], ...(DATA.manga.length ? [["manga", "Manga"]] : [])])}</div></div><div class="frow"><span>Tình trạng</span><div>${ch("st", [["on", "Đang dịch"], ["done", "Hoàn thành"], ["pause", "Tạm ngưng"], ["soon", "Sắp ra mắt"]])}</div></div>${(() => { const C = CTRY.filter(([c]) => allS().some(({ k, s }) => ctryOf(k, s) === c)); return C.length ? `<div class="frow"><span>Quốc gia</span><div>${ch("c", C)}</div></div>` : "" })()}${allG().length ? `<div class="frow"><span>Thể loại</span><div>${ch("g", allG().map(([g]) => [g, g]))}</div></div>` : ""}</div><div class="frow fsrt"><span>Sắp xếp</span><div><select id="fsort" aria-label="Sắp xếp"><option value="upd">Mới cập nhật</option><option value="new">Mới thêm</option><option value="az">Tên A đến Z</option><option value="ch">Nhiều chương nhất</option></select><button class="lnk" id="frs">Xóa bộ lọc</button></div></div></div><div id="fres"></div></section>` },
  novels: () => fpPage("novels"),
  webnovel: () => fpPage("webnovel"),
  author: n => { const W = allS().filter(({ s }) => people(s.author).includes(n) || people(s.artist).includes(n)), wa = W.filter(({ s }) => people(s.author).includes(n)).length, wi = W.filter(({ s }) => people(s.artist).includes(n)).length, src = W.map(({ s }) => s.src).filter(u => /^https?:\/\//.test(u || "")); return `<section class="ap"><div class="av" style="--h:${hue(n)}">${esc([...n][0] || "?")}</div><div><h1>${esc(n)}</h1><p>${[wa ? `Tác giả của ${wa} bộ` : "", wi ? `Minh họa ${wi} bộ` : ""].filter(Boolean).join(", ")} được dịch tại Kenrori.</p></div></section>` + sec("Tác phẩm", null, W.length ? `<div class="series">${W.map(({ k, s }) => card(k, s)).join("")}</div>` : EMPTY) + (src.length ? `<p class="lead">Tác phẩm gốc: ${[...new Set(src)].map(u => `<a class="al" href="${esc(u)}" target="_blank" rel="noopener">${esc(u.replace(/^https?:\/\//, "").slice(0, 50))}</a>`).join(", ")}</p>` : "") },
  manga: () => fpPage("manga"),
  library: () => { const A = libItems(), c = f => A.filter(x => f === "nw" ? x.nw > 0 : x.ty === f).length, T = [["all", "Tất cả", A.length], ["nw", "Chương mới", c("nw")], ["tr", "Truyện dịch", c("tr")], ["st", "Sáng tác", c("st")]].filter(([f, , n]) => f === "all" || n);
    return `<section class="sec lib2"><header class="tvh"><h1>Thư viện</h1>${A.length > 2 ? `<div class="utabs" id="lbf" role="tablist" aria-label="Lọc thư viện">${T.map(([f, l, n]) => `<button role="tab" data-f="${f}" onclick="libFilter('${f}')">${l}<em class="libn${f === "nw" ? "" : " q"}">${n}</em></button>`).join("")}</div>` : ""}</header>${A.length ? `<ul class="tvl" id="lbl">${A.map(libRow).join("")}</ul><p class="empty" id="lbe0" hidden>Không có bộ nào trong mục này.</p>` : `<div class="lbe">${ic(I.bmark)}<div><b>Thư viện đang trống</b><p>Bộ nào bạn đọc hoặc bấm Theo dõi, kể cả truyện Sáng tác, sẽ hiện ở đây kèm nút Đọc tiếp. Khi bộ đang theo dõi ra chương mới, bạn sẽ thấy ngay.</p></div><a class="btn pri" href="#tim-kiem">Tìm truyện</a></div>`}<p class="tvnote" data-lbs role="status">${window.KLIB ? KLIB.note() : "Thư viện lưu trên trình duyệt này, không cần tài khoản. Xóa dữ liệu trình duyệt hoặc đổi máy thì thư viện sẽ trống."}</p></section>` },
  tips: () => sec("Mẹo game", null, DATA.tips.map(R.tips).join("") || EMPTY),
  links: () => sec("Liên kết hữu ích", null, DATA.links.length ? `<div class="grid">${DATA.links.map(R.links).join("")}</div>` : EMPTY),
  videos: () => sec("Video nhạc Vietsub", null, DATA.videos.length ? `<div class="vgrid">${DATA.videos.map(R.videos).join("")}</div>` : EMPTY),
  "tien-ich": tiPage,
  "cong-cu": () => '<section class="sec" id="ktools"><p class="empty">Đang mở công cụ...</p></section>',
  dich: () => `<section class="sec" id="kdw"><p class="empty">Đang mở Dịch truyện...</p></section>`,
  "cai-dat": () => `<section class="sec cdw" id="cdw"><header class="cdh"><h1>Cài đặt</h1><p>Chỉnh cách đọc, nghe và giao diện theo ý bạn. Cài đặt lưu trên máy và trình duyệt này.</p></header>
<div class="cdg"><nav class="cdn" aria-label="Mục cài đặt">${[["giao-dien", "Giao diện"], ["doc", "Đọc truyện"], ["nghe", "Nghe truyện"], ...seiOn() ? [["seirin", "Trợ lý Seirin"]] : [], ["du-lieu", "Dữ liệu trên máy"]].map(([k, l]) => `<a href="#cai-dat/${k}" data-cd="${k}">${l}</a>`).join("")}</nav><div class="cdm" id="cdm"></div></div></section>`,
  about: () => {
    const A = DATA.site.about || {}, isU = u => /^https?:\/\//.test(u || "");
    const ct = (A.contacts || []).map(c => { const u = c.url || "", href = isU(u) ? u : (/@/.test(u) && !/\s/.test(u) ? "mailto:" + u : ""); return href ? `<a class="btn" href="${esc(href)}" target="_blank" rel="noopener">${esc(c.label)}</a>` : `<span class="pill">${esc(c.label)}${u ? ": " + esc(u) : ""}</span>` }).join("");
    const dc = isU(A.discord) ? `<a class="btn dc" href="${esc(A.discord)}" target="_blank" rel="noopener">Tham gia Discord</a>` : "";
    return sec(esc(A.name || "Giới thiệu"), null, (A.name || A.intro || dc || ct) ? `<div class="about"><p class="sum" style="max-width:72ch">${esc(A.intro)}</p>${dc ? `<div class="acts" style="margin-top:16px">${dc}</div>` : ""}${ct ? `<h3>Liên hệ</h3><div class="acts">${ct}</div>` : ""}</div>` : '<p class="empty">Chưa có thông tin giới thiệu. Điền trong trang quản trị, mục Trang web.</p>');
  },
  genre: (k, g) => {
    if (!g) return sec("Thể loại", null, gChips("all") || '<p class="empty">Chưa có thể loại nào. Thêm thể loại cho truyện trong trang quản trị.</p>');
    const items = (k === "novel" || k === "manga" ? [k] : ["novel", "manga"]).flatMap(x => DATA[KEY[x]].filter(s => (s.genres || []).includes(g)).map(s => card(x, s)));
    return sec(`Thể loại: ${esc(g)}`, "the-loai", items.length ? `<div class="series">${items.join("")}</div>` : EMPTY);
  },
};
let RS = { fs: 18, lh: 1.9, ff: "lora", bg: "", w: "m", dq: "" }; try { Object.assign(RS, JSON.parse(ls.get("rs") || "{}")) } catch (e) {}
function applyRS() { const st = document.documentElement.style; st.setProperty("--fs", RS.fs + "px"); st.setProperty("--lh", RS.lh); st.setProperty("--rw", { n: "640px", m: "760px", w: "960px" }[RS.w] || "760px"); const r = $("#rd.novel"); if (r) r.className = `rd novel ${RS.ff} ${RS.bg}${r.classList.contains("kdx") ? " kdx kadp" : ""}`; if (r && r.classList.contains("kdx") && window.ST && ST.kAdapt) ST.kAdapt(r); ls.set("rs", JSON.stringify(RS)); rsPanel() }
function rsetv(k, v) { if (k === "dq") return rsDq(v); RS[k] = v; applyRS() }
// Dấu lời thoại: "vn" đổi 「」『』 sang “ ” ‘ ’ ngay trên trang, chữ gốc của chương không đổi
const DQV = x => x.replace(/「/g, "“").replace(/」/g, "”").replace(/『/g, "‘").replace(/』/g, "’");
function dqApply(root) { if (!root || RS.dq !== "vn") return; const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { if (/[「」『』]/.test(n.nodeValue)) n.nodeValue = DQV(n.nodeValue) } }
function rsDq(v) { const was = RS.dq; RS.dq = v; applyRS(); if (v === "vn") dqApply($("#rd.novel")); else if (was === "vn") { const y = scrollY; route(); setTimeout(() => scrollTo(0, y), 350) } }
function rsToggle(open) { const p = $("#rsp"); if (!p) return; const o = open ?? p.hidden; p.hidden = !o; document.querySelectorAll("#rsb, .mobile-reader-nav [data-settings]").forEach(b => b.setAttribute("aria-expanded", String(o))); if (o) rsPanel() }
function rsPanel() {
  const p = $("#rsp"); if (!p || p.hidden) return;
  const seg = (k, opts) => `<div class="seg">${opts.map(([v, l]) => `<button class="${RS[k] === v ? "on" : ""}" data-v="${v}" onclick="rsetv('${k}','${v}')">${l}</button>`).join("")}</div>`;
  const step = (k, val, unit) => `<div class="stp"><button onclick="rset('${k}',-1)" aria-label="Giảm">−</button><b>${val}${unit}</b><button onclick="rset('${k}',1)" aria-label="Tăng">+</button></div>`;
  p.innerHTML = `<div class="rsh"><b>Tùy chỉnh đọc</b><button class="x" onclick="rsToggle(false)" aria-label="Đóng">✕</button></div>` + (p.dataset.kind === "novel"
    ? `<label>Cỡ chữ</label>${step("fs", RS.fs, "px")}<label>Giãn dòng</label>${step("lh", RS.lh, "")}<label>Kiểu chữ</label>${seg("ff", [["lora", "Lora"], ["merri", "Merriweather"], ["sans", "Không chân"], ["serif", "Noto Serif"], ["bfort", "Beaufort"]])}<label>Màu nền</label>${seg("bg", [["", "Mặc định"], ["sepia", "Giấy cũ"], ["night", "Đen"]])}<label>Dấu lời thoại</label>${seg("dq", [["", "Như bản dịch"], ["vn", "Kiểu Việt “ ”"]])}<label>Độ rộng khung đọc</label>${seg("w", [["n", "Hẹp"], ["m", "Vừa"], ["w", "Rộng"]])}`
    + `<a class="rsmore" href="#cai-dat/doc">${ic(I.gear)}Cài đặt khác: nghe truyện, giao diện</a>`
    : `<label>Cách đọc</label><div class="seg"><button class="${ls.get("mm") === "page" ? "" : "on"}" onclick="ls.set('mm','scroll');route()">Cuộn dọc</button><button class="${ls.get("mm") === "page" ? "on" : ""}" onclick="ls.set('mm','page');route()">Lật trang</button></div><label>Độ rộng khung đọc</label>${seg("w", [["n", "Hẹp"], ["m", "Vừa"], ["w", "Rộng"]])}`);
}
function rset(k, d) {
  if (k === "fs") RS.fs = Math.min(32, Math.max(14, RS.fs + d * 2));
  if (k === "lh") RS.lh = Math.min(2.4, Math.max(1.4, +(RS.lh + d * .1).toFixed(1)));
  if (k === "ff") { const o = ["lora", "merri", "sans", "serif", "bfort"]; RS.ff = o[(o.indexOf(RS.ff) + 1) % o.length] }
  if (k === "bg") { const o = ["", "sepia", "night"]; RS.bg = o[(o.indexOf(RS.bg) + 1) % 3] }
  applyRS();
}
/* ---------- Trang Cài đặt: giao diện, đọc truyện, nghe truyện, Kiku, dữ liệu trên máy ---------- */
const cdSw = (id, on, title, desc, dis) => `<label class="cdr cdsw"><span class="cdl"><b>${title}</b>${desc ? `<small>${desc}</small>` : ""}</span><input type="checkbox" id="${id}"${on ? " checked" : ""}${dis ? " disabled" : ""}><span class="cdt" aria-hidden="true"></span></label>`;
const cdSeg = (k, opts, cur) => `<div class="seg" role="group">${opts.map(([v, l]) => `<button type="button" data-rs="${k}" data-v="${v}" class="${String(cur) === String(v) ? "on" : ""}" aria-pressed="${String(cur) === String(v)}">${l}</button>`).join("")}</div>`;
// Ô chọn giọng: giọng của web (luôn có) và giọng có sẵn trong máy
function cdVoice(T, tc, V) {
  const e = T.engine(), W = T.webVoices(), cur = tc.voice, sv = T.pick(), P = T.piper;
  const sysLbl = v => esc(v.name.replace(/^Microsoft |^Google /, "").replace(/\s*Online \(Natural\)/i, "").replace(/\s*-\s*Vietnamese.*$/i, "")) + (/natural|online|neural/i.test(v.name) ? " (tự nhiên)" : "");
  const webLbl = w => w.eng === "cloud" ? `${w.name}${T.cloud.login() ? "" : " (cần đăng nhập)"}` : `${w.name}${P.ready() ? "" : ` (tải ${P.mb} MB một lần)`}`;
  const opts = `<option value=""${!cur ? " selected" : ""}>Tự chọn giọng hợp nhất</option>${W.length ? `<optgroup label="Giọng của web">${W.map(w => `<option value="${w.id}"${cur === w.id ? " selected" : ""}>${webLbl(w)}</option>`).join("")}</optgroup>` : ""}${V.length ? `<optgroup label="Giọng trong máy">${V.map(v => `<option value="${esc(v.name)}"${cur === v.name ? " selected" : ""}>${sysLbl(v)}</option>`).join("")}</optgroup>` : ""}`;
  const now = e === "cloud" ? T.engName("cloud") + ", tạo trên máy chủ của web. Đoạn đã có người nghe sẽ phát ngay." : e === "web" ? `Giọng nữ chạy ngay trên máy bạn. ${P.ready() ? "Đã tải về máy, nghe được cả khi mất mạng." : `Lần đầu cần tải khoảng ${P.mb} MB, nên dùng Wi-Fi.`}` : sv ? sysLbl(sv) + ", giọng có sẵn trong máy." : "Máy này chưa có giọng tiếng Việt.";
  const warn = /^web:(hoaimy|namminh)$/.test(cur) && T.cloud.on() && !T.cloud.login() ? `<p class="cdnote">Giọng tự nhiên cần đăng nhập. Khi chưa đăng nhập, web dùng giọng khác.</p>` : "";
  const pbtn = P.ok() && (e === "web" || cur === "web:piper") ? (P.ready() ? '<button type="button" class="btn sm" id="cd_prm">Xóa giọng đã tải</button>' : `<button type="button" class="btn sm" id="cd_pdl"${P.busy() ? " disabled" : ""}>Tải trước (${P.mb} MB)</button>`) : "";
  return `<div class="cdr"><span class="cdl"><b>Giọng đọc</b><small>Đang dùng: ${now}</small></span><div class="cdx"><div class="cdvo"><select id="cd_vo" aria-label="Giọng đọc">${opts}</select><button type="button" class="btn sm" id="cd_try">Nghe thử</button>${pbtn}</div><p class="cdst" id="cd_pst" role="status" aria-live="polite"></p></div></div>${warn}`;
}
function mobilePerfApply() { document.documentElement.dataset.mobilePerf = ls.get("mobilePerf") || "balanced"; }
function cdDraw() {
  const m = $("#cdm"); if (!m) return; const T = window.TTS, tc = T ? T.cfg() : {}, V = T ? T.voices() : [], cur = T && T.pick(), kk = seiOn();
  const row = (t, d, ctl) => `<div class="cdr"><span class="cdl"><b>${t}</b>${d ? `<small>${d}</small>` : ""}</span><div class="cdx">${ctl}</div></div>`;
  const stp = (k, v, u) => `<div class="stp"><button type="button" data-st="${k}" data-d="-1" aria-label="Giảm">−</button><b>${v}${u}</b><button type="button" data-st="${k}" data-d="1" aria-label="Tăng">+</button></div>`;
  m.innerHTML = `<section class="cdc" id="cd-giao-dien"><h2>Giao diện</h2>
<div class="cdthm" role="radiogroup" aria-label="Bộ màu">${THEMES.map(([id, name, , , c]) => `<button type="button" role="radio" data-th="${id}" aria-checked="${id === thCur()}"><span class="thsw" style="--a:${c[0]};--b:${c[1]};--c:${c[2]}"></span>${name}</button>`).join("")}</div>
${row("Hiệu năng thiết bị", "Lite giảm hiệu ứng và tải trước; không giảm chất lượng ảnh.", `<select id="cd_perf" aria-label="Hiệu năng thiết bị">${[["lite","Lite"],["balanced","Cân bằng"],["full","Đầy đủ"]].map(([v,l]) => `<option value="${v}"${(ls.get("mobilePerf") || "balanced") === v ? " selected" : ""}>${l}</option>`).join("")}</select>`)}
${cdSw("cd_rm", ls.get("rm") === "1", "Giảm hiệu ứng chuyển động", "Tắt các hiệu ứng động của khung, danh hiệu, ảnh chạy. Hợp với máy yếu hoặc người dễ chóng mặt.")}
${cdSw("cd_mua", ls.get("mua") !== "0", "Trang trí theo mùa", "Trang chủ có thêm cảnh vật vào dịp lễ như Giáng sinh. Trang đọc truyện không đổi.")}</section>
<section class="cdc" id="cd-doc"><h2>Đọc truyện</h2><div class="cdpv"><p class="cdpvl">Xem trước</p><div class="rd novel ${RS.ff} ${RS.bg}" id="cdpr"><p>Gió đầu đông lùa qua khe cửa, mang theo mùi giấy cũ của thư viện. Cô gái khẽ lật trang, ánh đèn vàng hắt lên những dòng chữ đã phai màu.</p></div></div>
${row("Cỡ chữ", "", stp("fs", RS.fs, "px"))}${row("Giãn dòng", "", stp("lh", RS.lh, ""))}${row("Kiểu chữ", "", cdSeg("ff", [["lora", "Lora"], ["merri", "Merriweather"], ["sans", "Không chân"], ["serif", "Noto Serif"], ["bfort", "Beaufort"]], RS.ff))}
${row("Màu nền trang đọc", "Riêng cho khung đọc chương, không đổi màu cả web.", cdSeg("bg", [["", "Theo giao diện"], ["sepia", "Giấy cũ"], ["night", "Đen"]], RS.bg))}${row("Độ rộng khung đọc", "", cdSeg("w", [["n", "Hẹp"], ["m", "Vừa"], ["w", "Rộng"]], RS.w))}
${DATA.manga.length ? row("Cách đọc manga", "", `<div class="seg" role="group"><button type="button" data-mm="scroll" class="${ls.get("mm") === "page" ? "" : "on"}">Cuộn dọc</button><button type="button" data-mm="page" class="${ls.get("mm") === "page" ? "on" : ""}">Lật trang</button></div>`) : ""}</section>
<section class="cdc" id="cd-nghe"><h2>Nghe truyện</h2>${!T || !T.ok ? '<p class="cdwarn">Trình duyệt này không hỗ trợ đọc to văn bản. Hãy thử Chrome, Edge hoặc Safari bản mới.</p>' : `
<p class="cdint">Bấm <b>Nghe chương này</b> ở đầu mỗi chương truyện chữ. Máy sẽ đọc từng đoạn và tô sáng đoạn đang đọc. Bạn có thể dùng giọng của web hoặc giọng có sẵn trong máy.</p>
${cdSw("cd_tts", tc.on, "Hiện nút Nghe truyện", "Tắt nếu bạn không dùng, nút sẽ ẩn khỏi trang đọc.")}
<div class="cdsub"${tc.on ? "" : " hidden"}>
${cdVoice(T, tc, V)}
${!V.length && T.sysOk ? `<details class="cdhelp"><summary>Muốn dùng giọng có sẵn trong máy?</summary>${navigator.brave ? '<p class="cdbr"><b>Bạn đang dùng Brave.</b> Brave không có giọng đọc riêng mà chỉ dùng giọng cài trong máy (Windows, macOS). Hãy cài giọng tiếng Việt cho máy theo hướng dẫn dưới đây, rồi <b>tắt hẳn Brave và mở lại</b>. Nếu vẫn chưa thấy, bấm biểu tượng sư tử cạnh thanh địa chỉ, tắt Shields cho trang này rồi tải lại. Hoặc chọn <b>Giọng nữ của web</b> ở trên, không cần cài gì.</p>' : ""}<ul><li><b>Máy tính:</b> dùng trình duyệt <b>Microsoft Edge</b> là có sẵn giọng tiếng Việt đọc tự nhiên (HoaiMy, NamMinh). Chrome có giọng "Google Tiếng Việt".</li><li><b>Windows 10, 11:</b> Cài đặt (Settings) › Thời gian và ngôn ngữ (Time &amp; language) › Giọng nói (Speech) › Quản lý giọng nói, bấm Thêm giọng (Add voices) › chọn Tiếng Việt, cài giọng <b>Microsoft An</b>.</li><li><b>macOS:</b> Cài đặt hệ thống › Trợ năng › Nội dung được đọc › Giọng hệ thống › Quản lý giọng › tick Tiếng Việt (Linh).</li><li><b>Android:</b> Cài đặt › Hỗ trợ tiếp cận › Chuyển văn bản thành giọng nói › chọn Google, tải dữ liệu Tiếng Việt.</li><li><b>iPhone, iPad:</b> Cài đặt › Trợ năng › Nội dung được đọc › Giọng nói › Tiếng Việt › tải giọng Linh.</li></ul><p>Thêm xong thì tải lại trang này.</p></details>` : ""}
${row("Tốc độ đọc", "", `<div class="cdrg"><input type="range" id="cd_rate" min="0.5" max="2" step="0.05" value="${tc.rate}" aria-label="Tốc độ đọc"><output id="cd_rate_v">${(+tc.rate).toFixed(2).replace(/0$/, "").replace(".", ",")}x</output></div>`)}
${T.engine() === "sys" ? row("Cao độ giọng", "", `<div class="cdrg"><input type="range" id="cd_pitch" min="0.5" max="1.5" step="0.05" value="${tc.pitch}" aria-label="Cao độ giọng"><output id="cd_pitch_v">${(+tc.pitch).toFixed(2).replace(/0$/, "").replace(".", ",")}</output></div>`) : ""}
${cdSw("cd_next", tc.next, "Tự sang chương sau", "Đọc hết chương thì tự mở và đọc tiếp chương kế tiếp.")}${cdSw("cd_follow", tc.follow, "Tự cuộn theo đoạn đang đọc", "Nếu bạn tự cuộn đi chỗ khác, trang sẽ để yên vài giây rồi mới cuộn theo lại.")}
${cdSw("cd_title", tc.title, "Đọc tên chương", "Đọc tên chương trước khi vào nội dung.")}${cdSw("cd_fn", tc.fn, "Đọc cả chú thích", "Đọc nội dung chú thích ngay sau chữ có chú thích.")}</div>`}</section>
${kk ? `<section class="cdc" id="cd-seirin"><h2>Trợ lý Seirin</h2>${cdSw("cd_kk", ls.get("kk_hide") !== "1", "Hiện Seirin trên trang", "Tắt nếu Seirin che nội dung. Bật lại lúc nào cũng được.")}</section>` : ""}
<section class="cdc" id="cd-du-lieu"><h2>Dữ liệu trên máy</h2>${window.KLIB && KLIB.show() ? `${cdSw("cd_lbs", KLIB.on(), "Đồng bộ Thư viện theo tài khoản", "Lưu kèm tài khoản: truyện theo dõi, chỗ đọc dở, chương đã đọc và dấu trang. Đăng nhập ở máy khác là có lại.")}<p class="cdnote" data-lbs role="status">${KLIB.note()}</p>` : ""}${row("Lịch sử đọc", "Chỗ đọc dở, chương đã đọc, đánh dấu vị trí. Truyện đang theo dõi vẫn giữ.", '<button type="button" class="btn sm dngb" id="cd_clr">Xóa lịch sử đọc</button>')}${location.origin === "https://kenrori.pages.dev" ? row("Dữ liệu ở địa chỉ cũ", "Từng đọc ở kenrori.github.io thì mở trang cũ, bấm Chuyển để mang lịch sử đọc và bản dịch sang đây.", '<a class="btn sm" href="https://kenrori.github.io/Kenrori/?chuyen=1" target="_blank" rel="noopener">Mở trang cũ</a>') : ""}${row("Đặt lại cài đặt", "Đưa giao diện, cách đọc và nghe truyện về như ban đầu.", '<button type="button" class="btn sm" id="cd_rst">Đặt lại</button>')}</section>`;
}
function cdInit(sub) {
  cdDraw(); const m = $("#cdm");
  const go = k => { const el = $("#cd-" + k); document.querySelectorAll(".cdn a").forEach(a => a.classList.toggle("on", a.dataset.cd === k)); if (el) setTimeout(() => el.scrollIntoView({ block: "start" }), 30) };
  if (sub) go(sub);
  if (window.TTS) TTS.onVoices = () => { if ($("#cdm")) { const y = scrollY; cdDraw(); scrollTo(0, y) } };
  if (window.TTS) TTS.onStatus = m => { const x = $("#cd_pst"); if (x) x.textContent = m || "" };
  m.addEventListener("click", e => {
    const t = e.target.closest("[data-th],[data-rs],[data-st],[data-mm],#cd_try,#cd_clr,#cd_rst,#cd_pdl,#cd_prm"); if (!t) return;
    if (t.dataset.th) { ls.set("skin", t.dataset.th); ls.set("theme", ""); thApply(t.dataset.th) }
    else if (t.dataset.rs) { RS[t.dataset.rs] = t.dataset.v; applyRS() }
    else if (t.dataset.st) { rset(t.dataset.st, +t.dataset.d); return cdKeep() }
    else if (t.dataset.mm) ls.set("mm", t.dataset.mm);
    else if (t.id === "cd_try") { TTS.sample(); return }
    else if (t.id === "cd_pdl") { t.disabled = true; TTS.piper.get().then(() => { if (TTS.piper.ready()) { cdKeep(); toast("Đã tải xong giọng đọc, nghe được cả khi mất mạng") } else t.disabled = false }); return }
    else if (t.id === "cd_prm") { if (!confirm("Xóa giọng của web đã tải trong máy này? Lần sau dùng sẽ phải tải lại.")) return; TTS.piper.remove().then(() => { cdKeep(); toast("Đã xóa giọng đã tải") }); return }
    else if (t.id === "cd_clr") { const syn = window.KLIB && KLIB.live(); if (!confirm(syn ? "Xóa chỗ đọc dở và danh sách chương đã đọc trên máy này, trong tài khoản và trên các máy đang đồng bộ?" : "Xóa chỗ đọc dở và danh sách chương đã đọc trên máy này?")) return; Object.keys(localStorage).filter(k => /^(novel|manga|webnovel|st):|^(t|r|bm|bmm|str|stl):/.test(k)).forEach(k => ls.del(k)); if (syn) KLIB.sync(); toast(syn ? "Đã xóa lịch sử đọc" : "Đã xóa lịch sử đọc trên máy này"); return }
    else if (t.id === "cd_rst") { if (!confirm("Đặt lại mọi cài đặt về như ban đầu?")) return; ["rs", "tts", "skin", "theme", "rm", "kk_hide", "kk_min", "mm", "mobilePerf"].forEach(k => localStorage.removeItem(k)); location.reload(); return }
    cdKeep();
  });
  m.addEventListener("change", e => { const t = e.target, T = window.TTS;
    const map = { cd_tts: "on", cd_next: "next", cd_follow: "follow", cd_title: "title", cd_fn: "fn" };
    if (map[t.id] && T) { T.set(map[t.id], t.checked); if (t.id === "cd_tts") { const sb = m.querySelector(".cdsub"); if (sb) sb.hidden = !t.checked } }
    else if (t.id === "cd_vo" && T) { T.set("voice", t.value); cdKeep() }
    else if (t.id === "cd_perf") { ls.set("mobilePerf", t.value); mobilePerfApply() }
    else if (t.id === "cd_mua") muaSet(t.checked);
    else if (t.id === "cd_lbs") KLIB.toggle(t.checked);
    else if (t.id === "cd_rm") { ls.set("rm", t.checked ? "1" : ""); root.classList.toggle("rm", t.checked) }
    else if (t.id === "cd_kk") { ls.set("kk_hide", t.checked ? "" : "1"); document.body.classList.toggle("kkoff", !t.checked); if (t.checked && !window.SEIRIN) loadJs("js/seirin.js").catch(() => {}) } });
  m.addEventListener("input", e => { const t = e.target, T = window.TTS; if (!T || !/^cd_(rate|pitch)$/.test(t.id)) return; const k = t.id.slice(3); T.set(k, +t.value); $("#" + t.id + "_v").textContent = (+t.value).toFixed(2).replace(/0$/, "").replace(".", ",") + (k === "rate" ? "x" : "") });
  $(".cdn").onclick = e => { const a = e.target.closest("[data-cd]"); if (!a) return; e.preventDefault(); history.replaceState(null, "", a.getAttribute("href")); go(a.dataset.cd) };
}
const cdKeep = () => { const y = scrollY; cdDraw(); scrollTo(0, y) };
/* ---------- Các bản khác của cùng tác phẩm (Manga / Light Novel / Web Novel), liên kết ở trang quản trị ---------- */
const relFind = id => { const [k, ...r] = String(id).split(":"), sl = r.join(":"); const s = (k === "manga" ? DATA.manga : k === "novel" ? DATA.novels : []).find(x => x.slug === sl); return s ? { k, s } : null };
function relOf(kind, s) { // gom cả nhóm liên kết (A nối B, B nối C thì A thấy cả C)
  const me = kind + ":" + s.slug, seen = new Set([me]), q = [...(s.rel || [])], out = [];
  while (q.length) { const id = q.shift(); if (seen.has(id)) continue; seen.add(id); const x = relFind(id); if (!x) continue; out.push(x); q.push(...(x.s.rel || [])) }
  const ord = { ln: 0, wn: 1, manga: 2 }; return out.sort((a, b) => ord[fKey(a.k, a.s)] - ord[fKey(b.k, b.s)]);
}
function relHtml(kind, s) {
  const L = relOf(kind, s); if (!L.length) return "";
  return `<section class="vers" aria-labelledby="vers-h"><h2 id="vers-h">Phiên bản khác của bộ này</h2><div class="vrg">${L.map(({ k, s: x }) => { const f = fKey(k, x), n = x.chapters.length; return `<a class="vrt" href="#${k}/${x.slug}"><span class="cover" style="--h:${hue(x._t0 || x.title)}">${covTag(x.cover)}<b>${esc(x.title)}</b></span><span class="vri"><span class="fpill fp-${f}"><i aria-hidden="true"><svg viewBox="0 0 24 24">${FMI[f]}</svg></i>${fmtOf(k, x)}</span><b>${esc(x.title)}</b><small>${n ? n + " chương" : "Chưa có chương"}${x.status ? ", " + esc(x.status).toLowerCase() : ""}</small></span></a>` }).join("")}</div></section>`;
}
// Khung thông tin: ba số liệu (chương, tập, chữ) gom thành một dải, mục dài (nhóm, tên khác, link gốc) chiếm cả hàng khi xem trên điện thoại
const INFO_ST = new Set(["Số chương", "Số tập", "Tổng số chữ", "Lượt thích"]), INFO_W = new Set(["Nhóm thực hiện", "Tên khác", "Tác phẩm gốc"]);
function infoHtml(info) {
  const box = ([a, b]) => `<div class="ibx${INFO_W.has(a) ? " wide" : a === "Loại" ? " mdup" : ""}"><h4>${a}</h4><div>${b}</div></div>`, st = info.filter(x => INFO_ST.has(x[0])), at = info.findIndex(x => INFO_ST.has(x[0]));
  const pre = at < 0 ? info : info.slice(0, at), post = at < 0 ? [] : info.slice(at).filter(x => !INFO_ST.has(x[0]));
  return pre.map(box).join("") + (st.length ? `<div class="tpst">${st.map(box).join("")}</div>` : "") + post.map(box).join("");
}
/* Danh sách chương trên điện thoại: mỗi tập là một dòng, chạm để mở; máy tính luôn mở sẵn */
const VOL_ALL = 60, isMob = () => matchMedia("(max-width:700px)").matches;
const volBtn = (v, open) => `<button type="button" class="vtg" aria-expanded="${!!open}" aria-label="Mở hoặc gập ${esc(v)}" onclick="volFold(this)"></button>`;
function volFold(b) {
  const s = b.closest(".vblk"), open = !s.classList.toggle("fold"), m = s.querySelector(".vmore"), ls0 = s.querySelector(".vls"); b.setAttribute("aria-expanded", open);
  if (open && m && ls0.classList.contains("cut") && ls0.children.length <= VOL_ALL) m.click(); // tập vừa phải thì mở hết luôn, khỏi bấm thêm lần nữa
}
function detail(kind, s) {
  shPrime(kind, s.slug);
  const last = ls.get(kind + ":" + s.slug), rs = rdSet(kind, s), n = s.chapters.length, nv = new Set(s.chapters.map(c => (c.vol || "").trim()).filter(Boolean)).size; let desc = ls.get("cdesc") === "1", allOpen = false;
  const tags = (s.genres || []).filter(g => !gHid(g)).map(g => `<a class="pill" href="${gHref(g)}"${(gMeta(g) || {}).color ? ` style="box-shadow:inset 3px 0 0 ${esc(gMeta(g).color)}"` : ""}>${esc(g)}</a>`).join("");
  const shownAlt = s.orig || (s.alts || [])[0], alt = [s.orig, ...(s.alts || [])].filter(x => x && x !== shownAlt);
  const team = (s.team || []).filter(t => t.n), vc = s.vc || {};
  const info = [["Tác giả", pLinks(s.author) || "Chưa rõ"], s.artist ? ["Họa sĩ minh họa", pLinks(s.artist)] : null, /^https?:\/\//.test(s.src || "") ? ["Tác phẩm gốc", `<a class="al" href="${esc(s.src)}" target="_blank" rel="noopener">${esc(s.src.replace(/^https?:\/\//, "").slice(0, 40))}</a>`] : null, team.length ? ["Nhóm thực hiện", teamHtml(team, kind)] : null, alt.length ? ["Tên khác", altHtml(alt, hasJP(s.orig))] : null, ["Loại", fmtOf(kind, s)], ageOf(s).a >= 13 ? ["Độ tuổi", `<span class="agb a${ageOf(s).a} inl">${ageOf(s).a}+</span>${ageOf(s).why.length ? ` <small>do thể loại ${ageOf(s).why.map(esc).join(", ")}</small>` : ""}`] : null, ctryOf(kind, s) ? ["Quốc gia", ctryHtml(ctryOf(kind, s))] : null, ["Tình trạng", stDot(s) || "Chưa rõ"], ["Số chương", n], nv ? ["Số tập", nv] : null, kind === "novel" ? ["Tổng số chữ", fmtN(sum(s)) || "Chưa rõ"] : null, ["Cập nhật", fmtD(latest(s)) || "Chưa có"]].filter(Boolean);
  const fav = isFav(kind, s.slug), lu = latest(s); markSeen(kind, s);
  const upd = lu ? `<div class="cr cru${(Date.now() - Date.parse(lu)) / 864e5 < 3 ? " fresh" : ""}" title="Cập nhật ngày ${fmtD(lu)}"><span>Cập nhật</span><b>${ago(lu)}</b></div>` : "";
  app.innerHTML = `<div class="tpb"><div class="hb" ${bgStyle(s)}></div>${hasJP(s.orig) ? `<div class="hv" lang="ja" aria-hidden="true">${esc(s.orig)}</div>` : ""}</div>
<div class="tp"><div class="tph"><div class="cover tpcv" style="--h:${hue(s.title)}">${covTag(s.cover, "(max-width:760px) 132px, 230px")}<b>${esc(s.title)}</b></div>
<div class="tpt">${fmtPill(kind, s, /class="st /.test(stDot(s)), true)}<h1>${esc(s.title)}</h1>${s.orig || (s.alts || [])[0] ? `<div class="tpo" lang="${s.orig ? "ja" : "vi"}">${esc(s.orig || s.alts[0])}</div>` : ""}${s.author || s.artist || upd ? `<div class="crs">${credit("Tác giả", s.author)}${s.artist && s.artist !== s.author ? credit("Minh họa", s.artist) : ""}${upd}</div>` : ""}</div>
<div class="tpm"><div class="acts tpa2">${n ? `<a class="btn pri big" href="#${kind}/${s.slug}/${last ?? 0}">${ic(I.play)}${last != null && s.chapters[last] ? `<span class="bmw"><span>Đọc tiếp</span><small>${esc(s.chapters[last].t)}${BM.pct(kind + "/" + s.slug, last) ? `, đã đọc ${BM.pct(kind + "/" + s.slug, last)}%` : ""}</small></span>` : last != null ? "Đọc tiếp" : "Đọc từ đầu"}</a>` : ""}<button class="btn flw${fav ? " on" : ""}" id="fvb" title="${fav ? "Bỏ theo dõi" : "Theo dõi để biết khi có chương mới"}" aria-pressed="${fav}" onclick="toggleFav('${kind}','${esc(s.slug)}')">${favLabel(fav)}</button><button class="btn ico" title="Chia sẻ" aria-label="Chia sẻ" onclick="shareS('${kind}','${esc(s.slug)}')">${ic(I.share)}<span class="mlb">Chia sẻ</span></button>${kind === "novel" && n && !DATA.site.noEpub && s.epub !== false ? `<button class="btn ico" title="Tải EPUB để đọc offline" aria-label="Tải EPUB để đọc offline" onclick="epubDl('${kind}','${esc(s.slug)}')">${ic('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>')}<span class="mlb">Tải EPUB</span></button>` : ""}${n ? `<span class="subl">${last != null ? `<a href="#${kind}/${s.slug}/0">Đọc từ đầu</a>` : ""}<a href="#${kind}/${s.slug}/${n - 1}">Chương mới nhất</a></span>` : ""}${canEdS(s) ? `<span class="admb"><a class="btn ico sm" title="Thêm chương" href="admin.html#chap/${kind}/${s.slug}">${ic(I.plus)}</a><a class="btn ico sm" title="Quản lý bộ này" href="admin.html#bo/${kind}/${s.slug}">${ic(I.edit)}</a></span>` : ""}</div><div class="tptg">${stDot(s)}${tags}</div>${s.prog || s.sched ? `<div class="prog">${s.prog ? `<span><i>Tiến độ</i>${esc(s.prog)}</span>` : ""}${s.sched ? `<span><i>Lịch ra chương</i>${esc(s.sched)}</span>` : ""}</div>` : ""}</div></div>
<div class="tpd"><p class="sum clamp" id="dsc">${esc(s.desc) || "Chưa có tóm tắt."}</p><button class="lnk" id="dmore" hidden>Xem thêm</button></div>
${relHtml(kind, s)}<div class="tpc"><div class="tpl"><div class="sh"><h2>Danh sách chương</h2></div><div class="bar2"><input id="cq" type="search" placeholder="Tìm chương: gõ số (vd 120) hoặc tên" enterkeyhint="go" aria-label="Tìm chương"><button id="cs" title="Đổi thứ tự">${ls.get("cdesc") === "1" ? "Mới nhất trước" : "Từ chương đầu"}</button>${nv ? `<button id="cx">Hiện tất cả chương</button>` : ""}</div><div id="cl"></div></div>
<aside class="tpx">${infoHtml(info)}</aside></div></div>`;
  const dsc = $("#dsc"); if (dsc.scrollHeight > dsc.clientHeight + 2) { $("#dmore").hidden = false; $("#dmore").onclick = e => { const c = dsc.classList.toggle("clamp"); e.target.textContent = c ? "Xem thêm" : "Thu gọn" } }
  const volOf = c => (c.vol || "").trim();
  const rowHtml = ({ c, i }) => { const w = isImgCh(c) ? c.pages.length + " ảnh" : kind === "novel" ? fmtN(c.words || (c.text ? W(c.text) : 0)) : (c.pages ? c.pages.length : c.n) + " trang"; return `<div class="chr"><a class="ch${rs.includes(i) ? " done" : ""}${i == last ? " cur" : ""}" href="#${kind}/${s.slug}/${i}" title="${rs.includes(i) ? "Đã đọc" : "Chưa đọc"}"><span class="eye"></span><span class="cht">${isImgCh(c) ? `<span class="ill">${ic(I.img)}</span>` : ""}${esc(c.t)}</span><small class="cw">${w || ""}</small><small>${ago(c.date)}</small></a>${ADM ? `<a class="ed" href="admin.html#editchap/${kind}/${s.slug}/${i}" title="Sửa chương">${ic(I.edit)}</a>` : ""}</div>` };
  const draw = () => {
    const mob = isMob();
    const q = $("#cq").value.trim().toLowerCase(), M = chMatch(q); let L = s.chapters.map((c, i) => ({ c, i })).filter(({ c }) => M(c.t, volOf(c)));
    if (!L.length && /^\d+$/.test(q)) L = s.chapters.map((c, i) => ({ c, i })).filter(({ c }) => c.t.toLowerCase().includes(q)); // không có chương đúng số đó thì tìm số trong tên
    let h;
    if (!nv) h = (desc ? [...L].reverse() : L).map(rowHtml).join("");
    else {
      const g = new Map(); L.forEach(x => { const v = volOf(x.c) || "Chương lẻ"; if (!g.has(v)) g.set(v, []); g.get(v).push(x) });
      const G = [...g]; if (desc) G.reverse();
      const LIM = 6, cur0 = last != null && L.some(x => x.i == last);
      h = G.map(([v, a], j) => {
        if (desc) a = [...a].reverse();
        const cv = vc[v] || (v !== "Chương lẻ" ? s.cover : ""), at = last == null ? -1 : a.findIndex(x => x.i == last), cut = !q && !allOpen && a.length > LIM && !(mob && at >= LIM && a.length <= VOL_ALL), open = q || allOpen || (cur0 ? at >= 0 : j === 0);
        return `<section class="vblk${open ? "" : " fold"}"><div class="vhd">${volBtn(v, open)}${cv ? `<img class="vmini" ${covSet(cv, "40px")} alt="">` : ""}<b>${esc(v)}</b><span>${a.length} chương</span></div><div class="vbd${cv ? "" : " nocv"}">${cv ? `<button class="vcv" style="--h:${hue((s._t0 || s.title) + v)}" data-src="${esc(cv)}" onclick="LBL=[this.dataset.src];lbShow(0)" aria-label="Xem bìa ${esc(v)}"><img ${covSet(cv, "(max-width:760px) 118px, 170px")} alt="Bìa ${esc(v)}"></button>` : ""}<div class="vlw"><div class="vls${cut ? " cut" : ""}">${a.map(rowHtml).join("")}</div>${cut ? `<button class="vmore" data-n="${a.length - LIM}" onclick="const c=this.previousElementSibling.classList.toggle('cut');this.textContent=c?'Xem tiếp ('+this.dataset.n+' chương)':'Thu gọn';if(c)this.closest('.vblk').scrollIntoView({block:'nearest'})">Xem tiếp (${a.length - LIM} chương)</button>` : ""}</div></div></section>`;
      }).join("");
    }
    $("#cl").innerHTML = h || `<p class="empty">Không có chương nào khớp với từ khóa.</p>`;
  };
  $("#cq").oninput = draw; $("#cq").onkeydown = e => { if (e.key === "Enter") { const a = $("#cl a.ch"); if (a) location.hash = a.getAttribute("href") } }; $("#cs").onclick = e => { desc = !desc; ls.set("cdesc", desc ? 1 : 0); e.target.textContent = desc ? "Mới nhất trước" : "Từ chương đầu"; draw() };
  if (nv) $("#cx").onclick = e => { allOpen = !allOpen; e.target.textContent = allOpen ? "Thu gọn danh sách" : "Hiện tất cả chương"; draw() };
  draw();
  const tpl = $(".tpl"); whenExtras(() => { if (!tpl.isConnected || cmtMode() !== "anon") return; const bx = document.createElement("section"); bx.className = "cmside"; tpl.appendChild(bx); CMT.mount(bx, `${kind}/${s.slug}`, "Bình luận về bộ truyện") });
}
const cmtMode = () => { const ok = !!(window.CMT && CMT.enabled()), m = DATA.site.cmt || (ok ? "anon" : "giscus"); return m === "anon" ? (ok ? "anon" : "") : m };
/* ---------- Trình đọc manga: khung xem toàn màn hình + bảng điều khiển bên phải ---------- */
const MRI = {
  x: '<path d="M6 6l12 12M18 6 6 18"/>', pin: '<path d="M9 4h6l-1 6 4 3H6l4-3zM12 13v8"/>', menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  book: '<path d="M3 5c3-1 6-1 9 1 3-2 6-2 9-1v14c-3-1-6-1-9 1-3-2-6-2-9-1z"/><path d="M12 6v14"/>', page: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>',
  l: '<path d="m15 6-6 6 6 6"/>', r: '<path d="m9 6 6 6-6 6"/>', chat: '<path d="M4 5h16v11H9l-5 4z"/>', flag: '<path d="M5 21V4h11l-2 4 2 4H5"/>',
  team: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3 3-5 6-5s6 2 6 5M16 5a3 3 0 0 1 0 6M18 15c2 1 3 3 3 5"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
  single: '<rect x="7" y="3" width="10" height="18" rx="1.5"/>', double: '<rect x="2.5" y="4" width="9" height="16" rx="1.5"/><rect x="12.5" y="4" width="9" height="16" rx="1.5"/>', strip: '<rect x="7" y="2" width="10" height="8" rx="1"/><rect x="7" y="13" width="10" height="9" rx="1"/>',
  both: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', width: '<path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4"/>', height: '<path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4"/>', none: '<rect x="5" y="5" width="14" height="14" rx="1.5"/><path d="M9 9h6v6H9z"/>',
  ltr: '<circle cx="12" cy="12" r="9"/><path d="M8 12h8M13 9l3 3-3 3"/>', rtl: '<circle cx="12" cy="12" r="9"/><path d="M16 12H8M11 9l-3 3 3 3"/>',
  head: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18"/>', headoff: '<rect x="3" y="4" width="18" height="16" rx="2"/>',
  prog: '<path d="M3 17h18M3 17v-3M21 17v-3M8 17v-2M13 17v-2"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', key: '<rect x="2" y="6" width="20" height="13" rx="2"/><path d="M6 10h1M10 10h1M14 10h1M18 10h1M7 15h10"/>'
};
const mri = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${MRI[k]}</svg>`;
const MRO = {
  mode: [["single", "Từng trang"], ["double", "Hai trang"], ["strip", "Cuộn dọc"]],
  fit: [["both", "Vừa màn hình"], ["width", "Vừa chiều ngang"], ["height", "Vừa chiều cao"], ["none", "Kích thước gốc"]],
  dir: [["ltr", "Trái sang phải"], ["rtl", "Phải sang trái"]],
  head: [["on", "Hiện thanh trên"], ["off", "Ẩn thanh trên"]],
  prog: [["normal", "Thanh tiến độ"], ["light", "Thanh tiến độ mảnh"], ["off", "Ẩn thanh tiến độ"]]
};
function mrCfg() {
  let o = {}; try { o = JSON.parse(ls.get("mr") || "{}") || {} } catch (e) {}
  const small = innerWidth < 800, d = { mode: small ? "strip" : ls.get("mm") === "page" ? "single" : "single", fit: small ? "width" : "both", dir: "ltr", head: "on", prog: "normal", pin: small ? 0 : 1 };
  for (const k of Object.keys(MRO)) if (!MRO[k].some(([v]) => v === o[k])) delete o[k];
  return { ...d, ...o };
}
let mangaDispose = null;
function stopManga() { const dispose = mangaDispose; mangaDispose = null; if (dispose) dispose() }
function mangaRead(kind, s, i, c, pg, base, repU) {
  stopManga();
  const n = s.chapters.length, key = `${kind}/${s.slug}`, N = pg.length, C = mrCfg(), small = () => innerWidth < 800;
  const goto = j => { if (j >= 0 && j < n) location.hash = `${base}/${j}`; else if (j >= n) toast("Đây là chương mới nhất") };
  const team = (s.team || []).filter(t => t.n), copts = s.chapters.map((x, j) => `<option value="${j}"${j === i ? " selected" : ""}>${esc((x.vol ? x.vol + " · " : "") + x.t)}</option>`).join("");
  const cyc = k => { const L = MRO[k], j = L.findIndex(([v]) => v === C[k]), [v, l] = L[j < 0 ? 0 : j]; return `<button type="button" class="mro" data-k="${k}" title="Bấm để đổi">${mri(k === "head" ? (v === "on" ? "head" : "headoff") : k === "prog" ? "prog" : v)}<span>${l}</span></button>` };
  document.body.classList.add("mrx");
  app.innerHTML = `<div class="mr" id="mr" tabindex="-1">
<header class="mrh"><a class="mrb" href="${base}" title="Về trang truyện" aria-label="Về trang truyện">${mri("l")}</a><div class="mrt"><a href="${base}">${esc(s.title)}</a><span>${c.vol ? esc(c.vol) + " · " : ""}${esc(c.t)}</span></div><b class="mrn" id="mrn"></b><button type="button" class="mri mrfs" data-focus aria-pressed="false" aria-label="Toàn màn hình" title="Toàn màn hình">⛶</button><button type="button" class="mrk" id="mrk" aria-label="Mở bảng điều khiển" title="Bảng điều khiển (M)">${mri("menu")}</button></header>
<div class="mrw"><div class="mrv" id="mrv" aria-live="polite"></div><div class="mrq" id="mrq" role="navigation" aria-label="Các trang"></div></div>
<button type="button" class="mrk mrkf" id="mrkf" aria-label="Mở bảng điều khiển" title="Bảng điều khiển (M)">${mri("menu")}</button>
<aside class="mrp" id="mrp" aria-label="Bảng điều khiển đọc truyện">
<div class="mrp0"><button type="button" class="mri" id="mrpx" aria-label="Đóng bảng điều khiển" title="Đóng">${mri("x")}</button><button type="button" class="mri mrpin" id="mrpin" aria-label="Ghim bảng điều khiển" title="Ghim bảng bên cạnh trang truyện">${mri("pin")}</button></div>
<a class="mrl mrs" href="${base}">${mri("book")}<span>${esc(s.title)}</span></a>
<div class="mrl">${mri("page")}<span>${c.vol ? esc(c.vol) + " · " : ""}${esc(c.t)}</span></div>
<div class="mrsel"><button type="button" class="mra" id="mrpp" aria-label="Trang trước">${mri("l")}</button><label><small>Trang</small><select id="mrps" aria-label="Chọn trang"></select></label><button type="button" class="mra" id="mrpn" aria-label="Trang sau">${mri("r")}</button></div>
<div class="mrsel"><button type="button" class="mra" id="mrcp" aria-label="Chương trước"${i > 0 ? "" : " disabled"}>${mri("l")}</button><label><small>Chương</small><select id="mrcs" aria-label="Chọn chương">${copts}</select></label><button type="button" class="mra" id="mrcn" aria-label="Chương sau"${i < n - 1 ? "" : " disabled"}>${mri("r")}</button></div>
<button type="button" class="mrbtn" data-focus aria-pressed="false" aria-label="Toàn màn hình">⛶ <span data-fullscreen-label>Toàn màn hình</span></button>
${/^https?:\/\//.test(repU || "") ? `<a class="mrbtn" href="${esc(repU)}" target="_blank" rel="noopener">${mri("flag")}Báo lỗi chương</a>` : ""}
<hr>
${cmtMode() === "anon" || (cmtMode() === "giscus" && (DATA.site.giscus || {}).repoId) ? `<button type="button" class="mrbtn" id="mrcm">${mri("chat")}Bình luận</button>` : ""}
${team.length ? `<div class="mrg"><small>Nhóm thực hiện</small>${team.map(t => { const x = teamOf(t); return `<div class="mrl">${mri(/nhóm|team/i.test(t.r || "") ? "team" : "user")}<span>${esc(x.n)}${x.role || x.grp || x.r ? `<em>${esc([x.role, x.grp, x.r].filter(Boolean).join(", "))}</em>` : ""}</span></div>` }).join("")}</div>` : ""}
<hr>
<div class="mrset">${Object.keys(MRO).map(cyc).join("")}</div>
${canEdS(s) ? `<a class="mrbtn" href="admin.html#editchap/${kind}/${s.slug}/${i}">${mri("edit")}Sửa chương</a>` : ""}
<p class="mrhint">${mri("key")}<span>Phím ← → để lật trang, M để mở hoặc đóng bảng này. Bấm nửa trái hoặc nửa phải ảnh để lật.</span></p>
</aside>
<aside class="mrc" id="mrc" hidden aria-label="Bình luận"><div class="mrc0"><b>Bình luận</b><button type="button" class="mri" id="mrcx" aria-label="Đóng bình luận">${mri("x")}</button></div><div class="mrcb" id="mrcb"></div></aside>
</div>`;
  const mr = $("#mr"), V = $("#mrv"), Q = $("#mrq"), PS = $("#mrps");
  let pi = 0, open = C.pin && !small(), restoreFrame = 0, resumeTimer = 0, disposed = false;
  let back = false; try { back = sessionStorage.getItem("mrlast") === "1"; sessionStorage.removeItem("mrlast") } catch (e) {}
  if (back) pi = N - 1; // lùi từ trang đầu chương sau: mở ở trang cuối
  else { const b = BM.get(key); if (b && String(b.c) === String(i) && b.p > 0 && b.p < N) { pi = b.p; resumeTimer = setTimeout(() => { if (!disposed && mr.isConnected) toast(`Đã mở lại trang ${pi + 1}/${N} bạn đọc dở`) }, 300) } }
  const spreads = () => { const L = [[0]]; for (let k = 1; k < N; k += 2) L.push(k + 1 < N ? [k, k + 1] : [k]); return L };
  const spOf = p => spreads().findIndex(a => a.includes(p));
  const save = () => { ls.set("mr", JSON.stringify(C)) };
  const apply = () => {
    Object.entries(C).forEach(([k, v]) => mr.dataset[k] = v); mr.classList.toggle("open", open); mr.classList.toggle("pinned", open && !!C.pin && !small());
    $("#mrpin").classList.toggle("on", !!C.pin); $("#mrpin").setAttribute("aria-pressed", !!C.pin);
    mr.querySelectorAll(".mro").forEach(b => b.outerHTML = cyc(b.dataset.k)); mr.querySelectorAll(".mro").forEach(b => b.onclick = () => { const L = MRO[b.dataset.k], j = L.findIndex(([v]) => v === C[b.dataset.k]); C[b.dataset.k] = L[(j + 1) % L.length][0]; save(); apply(); draw() });
  };
  const img = (p, cls = "") => `<img class="mrimg${cls}" src="${esc(pg[p])}" alt="Trang ${p + 1}" data-p="${p}" draggable="false" decoding="async"${C.mode === "strip" && Math.abs(p - pi) > 2 ? ' loading="lazy"' : ""}>`;
  const mark = () => {
    if (disposed || !mr.isConnected) return;
    const cur = C.mode === "double" ? spreads()[spOf(pi)] : [pi], last = cur[cur.length - 1];
    $("#mrn").textContent = `${cur.map(x => x + 1).join("–")} / ${N}`; PS.value = cur[0];
    Q.querySelectorAll("button").forEach((b, k) => { b.classList.toggle("on", cur.includes(k)); b.classList.toggle("rd", k < cur[0]) });
    BM.page(key, i, last, N); $("#mrpp").disabled = pi <= 0 && i <= 0; $("#mrpn").disabled = last >= N - 1 && i >= n - 1;
  };
  const pre = p => { const cn = navigator.connection; if (ls.get("mobilePerf") === "lite" || cn?.saveData || /^(slow-2g|2g)$/.test(cn?.effectiveType || "")) return; const count = ls.get("mobilePerf") === "full" ? 3 : 1; for (let k = p + 1; k <= p + count; k++) if (pg[k]) new Image().src = pg[k] };
  function draw() {
    if (disposed || !mr.isConnected) return;
    cancelAnimationFrame(restoreFrame);
    io?.disconnect();
    if (C.mode === "strip") {
      V.innerHTML = `<div class="mrst">${pg.map((_, p) => img(p)).join("")}<div class="mrend">${endHtml()}</div></div>`;
      const t = V.querySelector(`[data-p="${pi}"]`); if (t && pi > 0) restoreFrame = requestAnimationFrame(() => { if (!disposed && mr.isConnected) t.scrollIntoView({ block: "start" }) }); else V.scrollTop = 0;
      watchStrip();
    } else {
      const sp = C.mode === "double" ? spreads()[spOf(pi)] : [pi];
      V.innerHTML = `<div class="mrpg${sp.length > 1 ? " two" : ""}">${sp.map(p => img(p)).join("")}</div>`; V.scrollTop = 0; V.scrollLeft = C.dir === "rtl" ? V.scrollWidth : 0; pre(sp[sp.length - 1]);
    }
    mark();
  }
  const endHtml = () => i < n - 1 ? `<p>Hết chương</p><button type="button" class="mrbtn pri" onclick="location.hash='${base}/${i + 1}'">Đọc chương tiếp: ${esc(s.chapters[i + 1].t)}</button>` : `<p>Bạn đã đọc tới chương mới nhất</p><a class="mrbtn" href="${base}">Về trang truyện</a>`;
  let io = null;
  function watchStrip() {
    io?.disconnect(); io = new IntersectionObserver(E => { if (disposed || !mr.isConnected) return; const vis = E.filter(e => e.isIntersecting).map(e => +e.target.dataset.p); if (!vis.length) return; const top = [...V.querySelectorAll(".mrimg")].find(el => el.getBoundingClientRect().bottom > V.getBoundingClientRect().top + 40); if (top) { pi = +top.dataset.p; mark() } }, { root: V, threshold: [0, .5] });
    V.querySelectorAll(".mrimg").forEach(el => io.observe(el));
  }
  const prevCh = () => { if (i > 0) { try { sessionStorage.setItem("mrlast", "1") } catch (e) {} } goto(i - 1) };
  const step = d => {
    if (C.mode === "strip") { V.scrollBy({ top: d * V.clientHeight * .85, behavior: "smooth" }); return }
    if (C.mode === "double") { const L = spreads(), j = spOf(pi) + d; if (j < 0) return prevCh(); if (j >= L.length) return goto(i + 1); pi = L[j][0] }
    else { const x = pi + d; if (x < 0) return prevCh(); if (x >= N) return goto(i + 1); pi = x }
    draw();
  };
  const jump = p => { pi = Math.max(0, Math.min(N - 1, p)); if (C.mode === "strip") { V.querySelector(`[data-p="${pi}"]`)?.scrollIntoView({ block: "start" }); mark() } else draw() };
  PS.innerHTML = pg.map((_, p) => `<option value="${p}">${p + 1}</option>`).join("");
  Q.innerHTML = pg.map((_, p) => `<button type="button" aria-label="Trang ${p + 1}" data-n="${p + 1}"></button>`).join("");
  Q.onclick = e => { const b = e.target.closest("button"); if (b) jump([...Q.children].indexOf(b)) };
  PS.onchange = () => { jump(+PS.value); PS.blur() };
  $("#mrcs").onchange = e => goto(+e.target.value);
  $("#mrpp").onclick = () => C.mode === "strip" ? (pi > 0 ? jump(pi - 1) : prevCh()) : step(-1); $("#mrpn").onclick = () => C.mode === "strip" ? (pi < N - 1 ? jump(pi + 1) : goto(i + 1)) : step(1);
  $("#mrcp").onclick = () => goto(i - 1); $("#mrcn").onclick = () => goto(i + 1);
  const panel = v => { open = v ?? !open; apply() };
  $("#mrk").onclick = $("#mrkf").onclick = () => panel(); $("#mrpx").onclick = () => panel(false);
  $("#mrpin").onclick = () => { C.pin = C.pin ? 0 : 1; save(); apply() };
  V.onclick = e => {
    if (open && !(C.pin && !small())) { panel(false); return }
    if (C.mode === "strip" || e.target.closest("button,a")) return;
    const r = V.getBoundingClientRect(), left = e.clientX < r.left + r.width / 2; step((left ? -1 : 1) * (C.dir === "rtl" ? -1 : 1));
  };
  if ($("#mrcm")) {
    let mounted = false; const cm = $("#mrc");
    $("#mrcm").onclick = () => { cm.hidden = !cm.hidden; if (!cm.hidden && !mounted) { mounted = true; mountCmt($("#mrcb"), `${kind}/${s.slug}/${c.ck || c.file || (c.pages && c.pages[0]) || c.t}`) } };
    $("#mrcx").onclick = () => { cm.hidden = true };
  }
  RDKEY = d => step(C.dir === "rtl" && C.mode !== "strip" ? -d : d);
  const onKey = e => {
    if (!mr.isConnected) return removeEventListener("keydown", onKey);
    if (e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "")) return;
    if (e.key === "m" || e.key === "M") panel(); else if (e.key === "Escape") { if (!$("#mrc").hidden) $("#mrc").hidden = true; else if (open) panel(false) }
    else if (e.key === " " && C.mode !== "strip") { e.preventDefault(); step(e.shiftKey ? -1 : 1) }
  };
  addEventListener("keydown", onKey);
  const onR = () => { if (!mr.isConnected) return removeEventListener("resize", onR); apply() }; addEventListener("resize", onR);
  mangaDispose = () => { disposed = true; io?.disconnect(); io = null; clearTimeout(resumeTimer); cancelAnimationFrame(restoreFrame); removeEventListener("keydown", onKey); removeEventListener("resize", onR) };
  apply(); draw(); mr.focus({ preventScroll: true });
  window.ReaderFullscreen?.attach({ root: mr, buttons: mr.querySelectorAll("[data-focus]"), notify: toast });
}
function mountCmt(box, term) { // gắn khung bình luận (ẩn danh hoặc giscus) vào một phần tử bất kỳ
  if (cmtMode() === "anon") return CMT.mount(box, term);
  const G = DATA.site.giscus; if (cmtMode() !== "giscus" || !G || !G.repo || !G.repoId || !G.category || !G.categoryId) return;
  const sc = document.createElement("script"); sc.src = "https://giscus.app/client.js";
  Object.entries({ "data-repo": G.repo, "data-repo-id": G.repoId, "data-category": G.category, "data-category-id": G.categoryId, "data-mapping": "specific", "data-term": term, "data-strict": "0", "data-reactions-enabled": "1", "data-emit-metadata": "0", "data-input-position": "top", "data-theme": "preferred_color_scheme", "data-lang": "vi", crossorigin: "anonymous" }).forEach(([k, v]) => sc.setAttribute(k, v));
  sc.async = true; box.appendChild(sc);
}
function stopReaderTools() {
  window.ST?.stopReader?.();
  window.ReaderProgress?.stop();
  window.ReaderFullscreen?.stop();
}
function mountFullscreen(root, buttons = []) {
  const desktop = document.createElement("button");
  desktop.type = "button"; desktop.id = "fsb"; desktop.className = "fab reader-fullscreen";
  desktop.setAttribute("data-focus", ""); desktop.setAttribute("aria-pressed", "false");
  desktop.setAttribute("aria-label", "Toàn màn hình"); desktop.title = "Toàn màn hình"; desktop.textContent = "⛶";
  app.appendChild(desktop);
  window.ReaderFullscreen?.attach({ root, buttons: [...buttons, desktop], notify: toast });
}
function mountReaderTools({ root, previous, next, onStep }) {
  const bar = document.createElement("nav"); bar.className = "mobile-reader-nav";
  bar.setAttribute("aria-label", "Điều hướng chương");
  bar.innerHTML = `<button type="button" ${previous ? "" : "disabled"} data-step="-1">‹ Trước</button><button type="button" data-settings aria-label="Tùy chỉnh đọc" aria-controls="rsp" aria-expanded="false">Aa</button><button type="button" data-focus aria-pressed="false" aria-label="Toàn màn hình">⛶</button><button type="button" ${next ? "" : "disabled"} data-step="1">Sau ›</button>`;
  bar.onclick = e => { const b = e.target.closest("button"); if (!b || b.disabled) return; if (b.hasAttribute("data-settings")) rsToggle(); else if (b.hasAttribute("data-step")) onStep(Number(b.dataset.step)); };
  root.after(bar); document.body.classList.add("mobile-reader-tools");
  mountFullscreen(root, [bar.querySelector("[data-focus]")]);
  return bar;
}
function mountReadingTime(root) {
  if (!root?.isConnected || !window.ReaderProgress) return;
  const outputs = [];
  for (const parent of [$("#meta"), $(".mobile-reader-nav")].filter(Boolean)) {
    const output = document.createElement("span"); output.className = "reader-remaining" + (parent.id === "meta" ? " reader-estimate" : "");
    output.title = "Ước tính từ phần văn bản còn lại, với tốc độ 220 từ/phút.";
    parent.appendChild(output); outputs.push(output);
  }
  const floating = document.createElement("span"); floating.className = "reader-remaining reader-floating-time";
  app.appendChild(floating); outputs.push(floating);
  window.ReaderProgress.attach({ root, outputs });
}
async function read(kind, s, i) {
  const c = s.chapters[i]; if (!c) { location.hash = `#${kind}/${s.slug}`; return }
  ls.set(kind + ":" + s.slug, i); ls.set("t:" + kind + ":" + s.slug, Date.now()); const rs = rdSet(kind, s); if (!rs.includes(i)) { rs.push(i); ls.set("r:" + kind + ":" + s.slug, JSON.stringify(rs)) }
  const base = `#${kind}/${s.slug}`, n = s.chapters.length;
  const goto = j => { if (j >= 0 && j < n) location.hash = `${base}/${j}` }; RDKEY = d => goto(i + d);
  const nav = `<div class="nv"><a class="btn" ${i > 0 ? `href="${base}/${i - 1}"` : "disabled"}>${ic(I.prev)}Chương trước</a><a class="btn pri" ${i < n - 1 ? `href="${base}/${i + 1}"` : "disabled"}>Chương sau${ic(I.next)}</a></div>`;
  const nx = s.chapters[i + 1], repU = DATA.site.report || (DATA.site.about || {}).discord, isU = u => /^https?:\/\//.test(u || "");
  const endc = `<section class="endc"><div class="endr">${i > 0 ? `<a class="btn" href="${base}/${i - 1}">${ic(I.prev)}Chương trước</a>` : ""}${nx ? `<a class="nxc" href="${base}/${i + 1}"><span>Chương tiếp theo${nx.vol && nx.vol !== c.vol ? ", " + esc(nx.vol) : ""}</span><b>${esc(nx.t)}</b>${ic(I.next)}</a>` : `<div class="nxc last"><span>Bạn đã đọc đến chương mới nhất</span><b>Chương mới sẽ hiện ở đây khi được đăng</b>${isFav(kind, s.slug) ? "" : `<button class="btn pri" id="fve" onclick="toggleFav('${kind}','${esc(s.slug)}')">${ic(I.bmark)}Theo dõi bộ này</button>`}</div>`}</div><div class="endf"><a href="${base}">Danh sách chương</a>${kind === "novel" && !isImgCh(c) ? TDLNK : ""}${isU(repU) ? `<a href="${esc(repU)}" target="_blank" rel="noopener">Báo lỗi chương này</a>` : ""}</div></section>`;
  const opts = (() => { const o = j => `<option value="${j}" ${j == i ? "selected" : ""}>${esc(s.chapters[j].t)}</option>`; if (!s.chapters.some(x => (x.vol || "").trim())) return s.chapters.map((_, j) => o(j)).join(""); const g = new Map(); s.chapters.forEach((x, j) => { const v = (x.vol || "").trim() || "Chương lẻ"; if (!g.has(v)) g.set(v, []); g.get(v).push(j) }); return [...g].map(([v, a]) => `<optgroup label="${esc(v)}">${a.map(o).join("")}</optgroup>`).join("") })();
  app.innerHTML = `<div class="rbar"><a class="t" href="${base}" title="Về trang truyện">${esc(s.title)}</a><select aria-label="Chọn chương" onchange="location.hash='${base}/'+this.value">${opts}</select>${canEdS(s) ? `<a class="btn" href="admin.html#editchap/${kind}/${s.slug}/${i}">${ic(I.edit)}Sửa</a>` : ""}</div>
<header class="rh"><a class="rs" href="${base}">${esc(s.title)}</a>${c.vol ? `<div class="rv">${esc(c.vol)}</div>` : ""}<h1>${esc(c.t)}</h1><p id="meta">${fmtD(c.date)}</p></header>${nav}<article id="rd" class="rd ${isImgCh(c) ? "gal" : kind} ${kind === "novel" && !isImgCh(c) ? RS.ff + " " + RS.bg : ""}"></article>${endc}
${isImgCh(c) ? "" : `<button class="fab" id="rsb" title="Tùy chỉnh đọc" aria-label="Tùy chỉnh đọc" aria-expanded="false" onclick="rsToggle()"><svg class="i" viewBox="0 0 24 24"><path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/></svg></button>
<div class="rsp" id="rsp" hidden data-kind="${kind}"></div>`}`;
  if (kind === "manga" && !isImgCh(c)) { const pg = pgList(c); if (pg.length) { mangaRead(kind, s, i, c, pg, base, repU); if (window.KGP) KGP.read({ key: `${kind}/${s.slug}/${i}`, series: `${kind}/${s.slug}`, genres: s.genres || [] }); if (window.KGC) KGC.read(`${kind}/${s.slug}/${i}`); return } }
  const rd = $("#rd");
  if (kind === "novel" && !isImgCh(c)) mountReaderTools({ root: rd, previous: i > 0, next: !!nx, onStep: d => goto(i + d) });
  else mountFullscreen(rd);
  if (isImgCh(c)) {
    rd.innerHTML = pgList(c).map((u, j) => `<button class="gi" onclick="lbShow(${j})" aria-label="Xem ảnh ${j + 1}"><img src="${esc(u)}" alt="Ảnh minh họa ${j + 1}" loading="lazy" decoding="async"></button>`).join("");
    LBL = pgList(c); $("#meta").textContent += " · " + c.pages.length + " ảnh";
  } else if (kind === "novel") {
    let t = c.text; if (t == null) { rd.textContent = "Đang tải chương..."; rd.classList.add("ldg"); try { const r = await fetch(c.file); if (!r.ok) throw 0; t = await r.text(); if (!rd.isConnected) return; rd.classList.remove("ldg") } catch (e) { if (!rd.isConnected) return; rd.classList.remove("ldg"); rd.innerHTML = "<p>Không tải được chương. Hãy mở web qua GitHub Pages (không mở file trực tiếp từ máy).</p>"; return } }
    // Warm only the next local text chapter, after the current chapter is rendered.
    if (nx && nx.text == null && typeof nx.file === "string") {
      const connection = navigator.connection;
      if (ls.get("mobilePerf") !== "lite" && !connection?.saveData && !/^(slow-2g|2g)$/.test(connection?.effectiveType || "") && navigator.serviceWorker?.controller) {
        const warm = () => {
          if (!rd.isConnected || document.hidden || ls.get("mobilePerf") === "lite") return;
          try {
            const url = new URL(nx.file, location.href);
            if (url.origin === location.origin && url.pathname.startsWith(new URL("./novels/", location.href).pathname) && /\.txt$/i.test(url.pathname)) fetch(url.href, { priority: "low" }).then(r => r.ok ? r.arrayBuffer() : null).catch(() => {});
          } catch (_) {}
        };
        if ("requestIdleCallback" in window) requestIdleCallback(warm, { timeout: 3000 }); else setTimeout(warm, 1500);
      }
    }
    if (RS.dq === "vn") t = DQV(t);
    const IL = [], IMR = /^\[img:\s*((?:novels|images)\/[\w./%-]+\.(?:webp|jpe?g|png|gif|avif)|https:\/\/[^\s|\]"'<>]+\.(?:webp|jpe?g|png|gif|avif)(?:\?[^\s|\]"'<>]*)?)\s*(?:\|\s*([^\]]*))?\]$/i;
    const FN = new Map(), ORD = new Map(), LN = [];
    for (const l of t.split(/\n+/).map(l => l.trim()).filter(Boolean)) { const m = FNDEF.exec(l); if (m) FN.set(m[1], (FN.has(m[1]) ? FN.get(m[1]) + " " : "") + m[2].trim()); else LN.push(l) }
    const fnBtn = k => { if (!ORD.has(k)) ORD.set(k, ORD.size + 1); const n = ORD.get(k); return `<button type="button" class="fn" data-fn="${esc(k)}" aria-label="Chú thích ${n}" aria-expanded="false">${n}</button>` };
    const fnLine = l => { let h = "", last = 0; for (const m of l.matchAll(/(\S*?)((?:\[\^[\w-]{1,20}\])+)/g)) { const ks = [...m[2].matchAll(/\[\^([\w-]{1,20})\]/g)].map(x => x[1]); if (!ks.some(k => FN.has(k))) continue; h += esc(l.slice(last, m.index)) + `<span class="fnw">${esc(m[1])}${ks.map(k => FN.has(k) ? fnBtn(k) : esc(`[^${k}]`)).join("")}</span>`; last = m.index + m[0].length } return h + esc(l.slice(last)) };
    rd.innerHTML = LN.map(l => { const m = IMR.exec(l); if (!m) return `<p>${FN.size ? fnLine(l) : esc(l)}</p>`; IL.push(m[1]); return `<figure class="rimg"><button type="button" onclick="LBL=RIMG;lbShow(${IL.length - 1})" aria-label="Phóng to ảnh minh họa"><img src="${esc(m[1])}" alt="${esc(m[2] || "Ảnh minh họa")}" loading="lazy" decoding="async"></button>${m[2] ? `<figcaption>${esc(m[2])}</figcaption>` : ""}</figure>` }).join(""); window.RIMG = IL;
    if (FN.size) { FN.forEach((v, k) => { if (!ORD.has(k)) ORD.set(k, ORD.size + 1) }); window.FNS = FN; const sec = document.createElement("section"); sec.className = "fns"; sec.id = "fns"; sec.setAttribute("aria-labelledby", "fnh"); sec.innerHTML = `<h2 id="fnh">Chú thích</h2><ol>${[...ORD].map(([k, n]) => `<li><button type="button" class="fnn" data-fnb="${esc(k)}" aria-label="Về chỗ có chú thích ${n}" title="Về chỗ có chú thích này">${n}</button><span>${fnText(FN.get(k))}</span></li>`).join("")}</ol>`; rd.after(sec) }
    if (window.TTS) TTS.attach({ root: rd, title: c.t, series: s.title, next: nx ? `${base}/${i + 1}` : "" });
    const words = Number(c.words) || W(t.replace(/^\[img:[^\]\n]*\]$/gm, "").replace(/^\[\^[\w-]{1,20}\]:.*$/gm, "").replace(/\[\^[\w-]{1,20}\]/g, ""));
    $("#meta").append(document.createTextNode(" · " + fmtN(words)));
    mountReadingTime(rd);
  } else {
    const pg = pgList(c);
    if (ls.get("mm") === "page") {
      let pi = 0; { const b = BM.get(`${kind}/${s.slug}`); if (b && String(b.c) === String(i) && b.p > 0 && b.p < pg.length) { pi = b.p; toast(`Đã mở lại trang ${pi + 1}/${pg.length} bạn đọc dở`) } } rd.innerHTML = `<div class="pgv"><img id="pgimg" alt=""><div class="pgn"></div></div>`;
      const show = () => { BM.page(`${kind}/${s.slug}`, i, pi, pg.length); $("#pgimg").src = pg[pi]; $(".pgn").textContent = `Trang ${pi + 1} / ${pg.length}`; if (pg[pi + 1] && ls.get("mobilePerf") !== "lite" && !navigator.connection?.saveData && !/^(slow-2g|2g)$/.test(navigator.connection?.effectiveType || "")) new Image().src = pg[pi + 1]; scrollTo({ top: Math.max(0, rd.offsetTop - 120) }) };
      const step = d => { const x = pi + d; if (x < 0) goto(i - 1); else if (x >= pg.length) goto(i + 1); else { pi = x; show() } };
      $(".pgv").onclick = e => { const r = e.currentTarget.getBoundingClientRect(); step(e.clientX < r.left + r.width / 2 ? -1 : 1) };
      RDKEY = step; if (pg.length) show();
    } else rd.innerHTML = pg.map(u => `<img src="${esc(u)}" alt="" loading="lazy" decoding="async">`).join("");
  }
  if (rd.isConnected && !$(".pgv")) { const u = isImgCh(c) ? "ảnh" : kind === "manga" ? "trang" : "đoạn"; BM.init(`${kind}/${s.slug}`, i, rd, u); BM.ui(`${kind}/${s.slug}`, i, c.t, `#${kind}/${s.slug}/${i}`, u) }
  if (!extrasOk && sbOn()) await loadExtras(); // chữ đã hiện, giờ mới cần tới điểm đọc và bình luận
  if (window.KGP && rd.isConnected) KGP.read({ key: `${kind}/${s.slug}/${i}`, series: `${kind}/${s.slug}`, genres: s.genres || [] });
  if (window.KGC && rd.isConnected) KGC.read(`${kind}/${s.slug}/${i}`);
  if (cmtMode() === "anon" && rd.isConnected) { const bx = document.createElement("section"); app.appendChild(bx); CMT.mount(bx, `${kind}/${s.slug}/${c.ck || c.file || (c.pages && c.pages[0]) || c.t}`) }
  const G = DATA.site.giscus;
  if (cmtMode() === "giscus" && G && G.repo && G.repoId && G.category && G.categoryId && rd.isConnected) {
    const box = document.createElement("section"); box.className = "sec rh"; box.innerHTML = '<div class="sh"><h2>Bình luận</h2></div>'; app.appendChild(box);
    const sc = document.createElement("script"); sc.src = "https://giscus.app/client.js";
    Object.entries({ "data-repo": G.repo, "data-repo-id": G.repoId, "data-category": G.category, "data-category-id": G.categoryId, "data-mapping": "specific", "data-term": `${kind}/${s.slug}/${c.ck || c.file || (c.pages && c.pages[0]) || c.t}`, "data-strict": "0", "data-reactions-enabled": "1", "data-emit-metadata": "0", "data-input-position": "top", "data-theme": "preferred_color_scheme", "data-lang": "vi", crossorigin: "anonymous" }).forEach(([k, v]) => sc.setAttribute(k, v));
    sc.async = true; box.appendChild(sc);
  }
}
/* ---------- Chú thích trong chương (kiểu Hako): [^1] trong đoạn văn, dòng "[^1]: lời giải thích" ở cuối chương ---------- */
const FNDEF = /^\[\^([\w-]{1,20})\]:\s*(.+)$/;
const fnText = v => esc(v).replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"”])/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');
const FNP = (() => {
  let pop = null, cur = null;
  function hide() { if (!pop || pop.hidden) return; pop.hidden = true; if (cur) { cur.setAttribute("aria-expanded", "false"); cur.classList.remove("on") } cur = null }
  function place() { if (!cur || !pop) return; const r = cur.getBoundingClientRect(), w = Math.min(380, innerWidth - 24); pop.style.width = w + "px"; let x = r.left + r.width / 2 - w / 2; x = Math.max(12, Math.min(x, innerWidth - w - 12)); const h = pop.offsetHeight, below = r.bottom + 10 + h < innerHeight || r.top < h + 20; pop.style.left = x + scrollX + "px"; pop.style.top = (below ? r.bottom + 8 : r.top - h - 8) + scrollY + "px"; pop.classList.toggle("up", !below); pop.style.setProperty("--ax", Math.max(14, Math.min(w - 14, r.left + r.width / 2 - x)) + "px") }
  function show(b) {
    if (cur === b && !pop.hidden) return hide(); hide();
    if (!pop) { pop = document.createElement("div"); pop.id = "fnpop"; pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", "Chú thích"); document.body.appendChild(pop) }
    const k = b.dataset.fn, v = (window.FNS && FNS.get(k)) || "";
    pop.innerHTML = `<div class="fph"><b>Chú thích ${esc(b.textContent)}</b><button type="button" class="fpx" aria-label="Đóng chú thích">×</button></div><p>${fnText(v)}</p>`;
    pop.hidden = false; cur = b; b.setAttribute("aria-expanded", "true"); b.classList.add("on"); place(); pop.querySelector(".fpx").focus({ preventScroll: true });
  }
  document.addEventListener("click", e => {
    const b = e.target.closest(".fn"); if (b) { e.preventDefault(); return show(b) }
    if (e.target.closest(".fpx")) { const c = cur; hide(); c?.focus({ preventScroll: true }); return }
    const n = e.target.closest(".fnn"); if (n) { const m = document.querySelector(`#rd .fn[data-fn="${CSS.escape(n.dataset.fnb)}"]`); if (m) { m.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); m.classList.add("hl"); setTimeout(() => m.classList.remove("hl"), 1600); m.focus({ preventScroll: true }) } return }
    if (pop && !pop.hidden && !e.target.closest("#fnpop")) hide();
  });
  addEventListener("keydown", e => { if (e.key === "Escape" && pop && !pop.hidden) { const c = cur; hide(); c?.focus({ preventScroll: true }) } });
  addEventListener("resize", () => place()); addEventListener("hashchange", hide);
  return { hide };
})();

/* ---------- Sidebar mode & top bar ---------- */
let reading_ = false;
function sideMode() { const ov = innerWidth < 1100 || reading_ || ls.get("sc") === "1"; document.body.classList.toggle("ov", ov); if (!ov) document.body.classList.remove("so") }
function setClear() { document.body.classList.toggle("clear", !!$("#hero, .tpb") && !$(".mobile-first-library") && scrollY < 40) }
$("#hb").onclick = () => { if (innerWidth >= 1100 && !reading_) { ls.set("sc", ls.get("sc") === "1" ? "0" : "1"); sideMode() } else document.body.classList.toggle("so") };
$("#sx").onclick = $("#scrim").onclick = () => document.body.classList.remove("so");
addEventListener("resize", sideMode);

/* ---------- Đánh dấu chỗ đọc: tự nhớ đoạn đang đọc của mỗi bộ, lần sau mở lại đúng chỗ ---------- */
const BM = (() => {
  let cur = null, T = 0, restoreTimer = 0;
  const K = k => "bm:" + k;
  const get = k => { try { return JSON.parse(ls.get(K(k)) || "null") } catch (e) { return null } };
  const top = () => { let h = $("#top") ? $("#top").offsetHeight : 56; const rb = $(".rbar"); if (rb && /sticky|fixed/.test(getComputedStyle(rb).position)) h += rb.offsetHeight; return h + 14 };
  function pos(rd) {
    const L = rd.children, n = L.length; if (!n) return null;
    const r = rd.getBoundingClientRect();
    if (r.bottom <= innerHeight + 4) return n; // đã đọc tới cuối chương
    if (r.top > top()) return 0;
    for (let j = 0; j < n; j++) if (L[j].getBoundingClientRect().bottom > top() + 8) return j;
    return n - 1;
  }
  const auto = () => ls.get("bmauto") !== "0"; // Tự lưu chỗ đang đọc (bật sẵn)
  function save() {
    if (!cur) return; if (!cur.rd.isConnected) return off(); if (!auto()) return;
    const p = pos(cur.rd); if (p == null || p === cur.p) return; cur.p = p;
    ls.set(K(cur.key), JSON.stringify({ c: cur.c, p, n: cur.rd.children.length, t: Date.now() }));
  }
  const onS = () => { clearTimeout(T); T = setTimeout(save, 350) };
  const onV = () => { if (document.visibilityState !== "visible") save() };
  const manual = () => { if (cur) cur.user = true };
  function bar(txt, back) {
    $("#bmbar")?.remove();
    const b = document.createElement("div"); b.id = "bmbar"; b.setAttribute("role", "status");
    b.innerHTML = `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg><span>${txt}</span><button type="button" class="bmb">Đọc từ đầu</button><button type="button" class="bmx" aria-label="Đóng">×</button>`;
    document.body.appendChild(b); requestAnimationFrame(() => b.classList.add("on"));
    const hide = () => { b.classList.remove("on"); setTimeout(() => b.remove(), 300) };
    b.querySelector(".bmb").onclick = () => { back(); hide() }; b.querySelector(".bmx").onclick = hide; setTimeout(hide, 9000);
  }
  function jump(p, unit) {
    if (!cur) return; const el = cur.rd.children[p]; if (!el) return;
    const go = () => scrollTo(0, Math.max(0, el.getBoundingClientRect().top + scrollY - top()));
    go(); el.classList.add("bmhit"); setTimeout(() => el.classList.remove("bmhit"), 2600);
    // Ảnh phía trên tải xong có thể đẩy chữ xuống: giữ đúng chỗ trong vài giây đầu, trừ khi người đọc tự cuộn
    const c0 = cur, t0 = Date.now(), fix = () => { if (cur === c0 && !c0.user && Date.now() - t0 < 4000) go() };
    cur.rd.addEventListener("load", fix, true); setTimeout(() => c0.rd.removeEventListener("load", fix, true), 4200);
    bar(`Đã mở lại chỗ bạn đọc dở, ${unit} ${p + 1}/${cur.rd.children.length}`, () => { scrollTo(0, 0); el.classList.remove("bmhit") });
  }
  function init(key, c, rd, unit = "đoạn") {
    off(); if (!rd || !rd.children.length) return;
    cur = { key, c: String(c), rd, p: null, user: false };
    addEventListener("scroll", onS, { passive: true }); document.addEventListener("visibilitychange", onV); addEventListener("pagehide", save);
    ["wheel", "touchstart", "keydown", "pointerdown"].forEach(e => addEventListener(e, manual, { passive: true }));
    // Vừa bấm "Tới dấu trang" từ chương khác: nhảy tới đúng đoạn đã đánh dấu
    let g = null; try { g = JSON.parse(sessionStorage.getItem("bmgo") || "null") } catch (e) {} sessionStorage.removeItem("bmgo");
    const current = cur;
    if (g && g.k === key && String(g.c) === cur.c && g.p < rd.children.length) { restoreTimer = setTimeout(() => { if (cur !== current || !rd.isConnected) return; jump(g.p, unit); $("#bmbar")?.remove(); toast(`Đã tới dấu trang: ${unit} ${g.p + 1}`) }, 80); return }
    const b = get(key);
    if (auto() && b && String(b.c) === cur.c && b.p > 0 && b.p < rd.children.length) { cur.p = b.p; restoreTimer = setTimeout(() => { if (cur === current && rd.isConnected) jump(b.p, unit) }, 80) }
  }
  /* Dấu trang tự đặt: mỗi bộ một dấu, đặt ở đoạn đang đọc; gỡ được; bật tắt tự lưu chỗ đọc */
  const MK = k => "bmm:" + k, getM = k => { try { return JSON.parse(ls.get(MK(k)) || "null") } catch (e) { return null } };
  const BMI = f => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"${f ? ' fill="currentColor"' : ""}/></svg>`;
  function ui(key, c, title, href, unit = "đoạn") {
    const rb = $(".rbar"); if (!rb || !cur) return; $("#bmk")?.remove();
    const btn = document.createElement("button"); btn.type = "button"; btn.id = "bmk"; btn.className = "btn ico bmk"; btn.setAttribute("aria-haspopup", "true"); btn.setAttribute("aria-expanded", "false");
    const paint = () => { const m = getM(key), here = m && String(m.c) === String(c); btn.innerHTML = BMI(!!m); btn.classList.toggle("on", !!here); btn.title = m ? "Dấu trang của bộ này" : "Đánh dấu chỗ đang đọc"; btn.setAttribute("aria-label", btn.title) };
    paint(); const sel = rb.querySelector("select"); (sel ? sel.nextSibling : null) ? rb.insertBefore(btn, sel.nextSibling) : rb.appendChild(btn);
    let outsideTimer = 0;
    const close = () => { clearTimeout(outsideTimer); $("#bmpop")?.remove(); btn.setAttribute("aria-expanded", "false"); removeEventListener("pointerdown", outside, true) }, outside = e => { if (!e.target.closest("#bmpop, #bmk")) close() };
    cur.closeUI = close;
    const markHere = () => { const p = Math.min(Math.max(0, pos(cur.rd) ?? 0), cur.rd.children.length - 1); ls.set(MK(key), JSON.stringify({ c: String(c), p, n: cur.rd.children.length, title, href, t: Date.now() })); paint(); close(); toast(`Đã đánh dấu ${unit} ${p + 1} của "${title}"`) };
    btn.onclick = () => { if ($("#bmpop")) return close(); const m = getM(key), here = m && String(m.c) === String(c);
      const d = document.createElement("div"); d.id = "bmpop"; d.className = "bmpop"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "Dấu trang");
      d.innerHTML = `${m ? `<p class="bmpt">${BMI(1)}<span>Dấu trang: <b>${esc(m.title || "")}</b>, ${unit} ${m.p + 1}</span></p><div class="bmpa"><button type="button" class="btn sm pri" data-b="go">Tới dấu trang</button><button type="button" class="btn sm" data-b="del">Gỡ dấu trang</button></div>` : `<p class="bmpt mu">Bộ này chưa có dấu trang.</p>`}
<button type="button" class="btn sm wide" data-b="mark">${BMI(0)}${m ? (here ? "Dời dấu trang tới chỗ đang đọc" : "Đặt dấu trang ở chương này") : "Đánh dấu chỗ đang đọc"}</button>
<label class="bmpo"><input type="checkbox" data-b="auto"${auto() ? " checked" : ""}> Tự lưu chỗ đang đọc <small>Mở lại chương sẽ về đúng chỗ bạn dừng.</small></label>`;
      document.body.appendChild(d); const r = btn.getBoundingClientRect(); d.style.top = (r.bottom + 8) + "px"; d.style.left = Math.max(8, Math.min(r.right - d.offsetWidth, innerWidth - d.offsetWidth - 8)) + "px"; btn.setAttribute("aria-expanded", "true");
      outsideTimer = setTimeout(() => addEventListener("pointerdown", outside, true), 0);
      d.onclick = e => { const b = e.target.closest("[data-b]"); if (!b) return; const k = b.dataset.b;
        if (k === "mark") return markHere();
        if (k === "del") { ls.set(MK(key), null); paint(); close(); toast("Đã gỡ dấu trang"); return }
        if (k === "go") { const m2 = getM(key); close(); if (!m2) return; if (String(m2.c) === String(c)) { jump(m2.p, unit); $("#bmbar")?.remove() } else { sessionStorage.setItem("bmgo", JSON.stringify({ k: key, c: m2.c, p: m2.p })); location.hash = m2.href } } };
      d.querySelector('[data-b="auto"]').onchange = e => { ls.set("bmauto", e.target.checked ? null : "0"); toast(e.target.checked ? "Đã bật tự lưu chỗ đang đọc" : "Đã tắt tự lưu chỗ đang đọc") };
    };
  }
  function off() {
    clearTimeout(restoreTimer); restoreTimer = 0;
    if (!cur) return; clearTimeout(T); if (cur.rd.isConnected) save();
    removeEventListener("scroll", onS); document.removeEventListener("visibilitychange", onV); removeEventListener("pagehide", save);
    ["wheel", "touchstart", "keydown", "pointerdown"].forEach(e => removeEventListener(e, manual)); cur.closeUI?.(); cur = null; $("#bmbar")?.remove();
  }
  // Chế độ lật từng trang của manga: lưu số trang thay cho vị trí cuộn
  const page = (key, c, p, n) => ls.set(K(key), JSON.stringify({ c: String(c), p: p >= n - 1 ? n : p, n, t: Date.now() }));
  // Phần trăm đã đọc của chương đang dở, để hiện trên nút Đọc tiếp
  const pct = (key, c) => { const b = get(key); return b && String(b.c) === String(c) && b.p > 0 && b.p < b.n ? Math.max(1, Math.round(b.p / b.n * 100)) : null };
  return { init, off, get, page, pct, ui, getM };
})();
window.BM = BM;
let readerRouteVersion = 0;
/* Trang đọc: điện thoại cuộn xuống thì ẩn hai thanh trên cho rộng chỗ đọc, cuộn lên là hiện lại;
   máy tính chỉ hiện ô "Còn khoảng X phút đọc" lúc đang cuộn để không đè lên chữ */
let RDY = 0, RFT = 0;
addEventListener("scroll", () => {
  const rd = document.getElementById("rd"), y = scrollY, b = document.body;
  if (!rd || b.classList.contains("reader-focus")) { if (b.classList.contains("rdh")) b.classList.remove("rdh"); RDY = y; return }
  b.classList.add("rft-on"); clearTimeout(RFT); RFT = setTimeout(() => b.classList.remove("rft-on"), 1600);
  if (!matchMedia("(max-width:760px)").matches || y < 160) { b.classList.remove("rdh"); RDY = y; return }
  const d = y - RDY; if (Math.abs(d) < 10) return;
  const open = $("#rsp") && !$("#rsp").hidden; b.classList.toggle("rdh", d > 0 && !open); RDY = y;
}, { passive: true });
addEventListener("hashchange", () => document.body.classList.remove("rdh", "rft-on"));
function route() {
  const renderVersion = ++readerRouteVersion, renderHash = location.hash;
  BM.off(); stopReaderTools(); stopManga(); if (window.TTS) TTS.route(); if (window.KTOOLS) KTOOLS.leave();
  try { if (location.hash && !/^#(viet\/(dang-nhap|dang-ky|quen-mat-khau)|viet$|access_token|error)/.test(location.hash)) sessionStorage.setItem("klast", location.hash) } catch (e) {}
  RDKEY = null; clearInterval(HT); HI = 0; document.body.classList.remove("so", "mrx", "mobile-reader-tools", "reader-focus"); if (window.KGP) KGP.stop();
  const [a, b, c] = routeHash().split("/");
  if (!extrasOk && sbOn() && !EARLY.has(a)) { // trang cần tài khoản: chờ tải xong rồi mở, trong lúc chờ hiện khung trống
    reading_ = false; sideMode(); app.replaceChildren(); setClear();
    loadExtras().then(() => { if (renderVersion === readerRouteVersion && renderHash === location.hash) route() }); return;
  }
  if (a === "gacha" || a === "suu-tam") { // Gacha chạy độc lập với Tu luyện (js/gacha.js)
    reading_ = false; sideMode(); document.body.classList.remove("rdg");
    document.querySelectorAll("#nv a").forEach(x => x.classList.toggle("on", x.dataset.k === "gacha"));
    scrollTo(0, 0); setClear(); setTitle(a);
    if (!window.KGC) { app.innerHTML = `<section class="sec"><p class="empty">${sbOn() ? "Chưa tải được file js/gacha.js. Hãy tải thư mục js lên GitHub rồi tải lại trang." : "Gacha cần bật tài khoản người đọc (Supabase) trước."}</p></section>`; return }
    SEI.wait(KGC.route(a, b)).then(() => setClear());
    return;
  }
  if (window.KGP && KGP.handles(a)) {
    reading_ = false; sideMode(); document.body.classList.remove("rdg");
    document.querySelectorAll("#nv a").forEach(x => x.classList.toggle("on", x.dataset.k === "tu-luyen"));
    scrollTo(0, 0); setClear(); setTitle(a);
    SEI.wait(KGP.route(a, b)).then(() => { setClear(); gcCount() });
    return;
  }
  if (!window.ST && ["sang-tac", "viet", "st", "tg", "noi-quy", "kiem-duyet", "blog"].includes(a)) { app.innerHTML = `<section class="sec"><p class="empty">${sbOn() ? "Chưa tải được file js/sangtac.js. Hãy tải thư mục js lên GitHub rồi tải lại trang." : "Khu Sáng tác và tài khoản chưa được bật. Quản trị viên cần kết nối Supabase trong trang quản trị."}</p></section>`; return }
  if (window.ST && ST.handles(a)) {
    reading_ = a === "st" && !!c; sideMode(); document.body.classList.toggle("rdg", reading_);
    document.querySelectorAll("#nv a").forEach(x => x.classList.toggle("on", (x.dataset.k === "sang-tac" && (a === "sang-tac" || a === "st")) || (x.dataset.k === "blog" && a === "blog") || (a === "kiem-duyet" && x.dataset.k === (b === "tai-khoan" || b === "tu-luyen" ? "kiem-duyet/" + b : "kiem-duyet"))));
    scrollTo(0, 0); setClear();
    SEI.wait(ST.route()).then(() => { if (renderVersion !== readerRouteVersion || renderHash !== location.hash) return; scrollTo(0, 0); setClear(); shArrows(); gcCount() });
    return;
  }
  const s = b && ({ novel: DATA.novels, manga: DATA.manga }[a] || []).find(x => x.slug === b);
  const k = a === "novel" ? (s && isWN(s) ? "webnovel" : "novels") : a === "fav" ? "library" : a === "projects" || a === "tools" ? "tien-ich" : a || "home"; // link cũ: #projects (Dự án), #tools (Công cụ)
  document.querySelectorAll("#nv a").forEach(x => x.classList.toggle("on", x.dataset.k === k));
  reading_ = !!s && c !== undefined; sideMode(); document.body.classList.toggle("rdg", reading_);
  if (a === "tim-kiem") { if (b === "g" && c) FS = { ...FS0, k: [], st: [], g: [(GREG().find(x => x.slug === c) || {}).name || c] }; app.innerHTML = P["tim-kiem"](); searchInit() }
  else if (a === "the-loai") app.innerHTML = P.genre(b, c);
  else if (a === "tac-gia") app.innerHTML = P.author(b || "");
  else if (s) { if (!ageOk(ageOf(s).a)) { app.innerHTML = ageGate(a, s); document.title = s.title + " | Kenrori" } else c !== undefined ? read(a, s, +c) : detail(a, s) }
  else app.innerHTML = (P[k] || P.home)();
  scrollTo(0, 0); setClear(); shArrows(); setTitle(a, b, c, s); gcCount(); if ($("#fpg")) fpInit(); if ($("#tibar")) tiInit(); if ($("#cdw")) cdInit(b); if ($("#kdw")) (window.KDICH ? Promise.resolve() : loadJs("js/dich.js")).then(() => { const w = $("#kdw"); if (w && window.KDICH) KDICH.mount(w) }).catch(() => { const w = $("#kdw"); if (w) w.innerHTML = '<p class="empty">Chưa tải được công cụ dịch. Kiểm tra mạng rồi tải lại trang.</p>' });
  if ($("#ktools")) (window.KTOOLS ? Promise.resolve() : loadJs("js/cong-cu.js")).then(() => { const w = $("#ktools"); if (w && renderHash === location.hash) KTOOLS.mount(w, b || "") }).catch(() => { const w = $("#ktools"); if (w) w.innerHTML = '<p class="empty">Chưa mở được bộ công cụ. Kiểm tra mạng rồi tải lại trang.</p>' });
  if ($("#st_home") && window.ST) ST.homeShelf();
  if ($("#bl_home") && window.ST && ST.homeBlog) ST.homeBlog();
  if (k === "library" && window.ST && ST.libRefresh && stFavs().length) ST.libRefresh();
  libInit();
  navBadge();
  if (document.querySelectorAll(".hs").length > 1) HT = setInterval(() => heroGo(1), 8000);
  muaPaint();
}
$("#q").addEventListener("input", e => {
  // Trình duyệt tự điền email đã lưu vào ô tìm kiếm (khi trang có ô mật khẩu): người dùng không gõ thì bỏ qua
  if (document.activeElement !== e.target) { e.target.value = ""; return }
  const f = e.target.value.trim().toLowerCase(); if (!f) return route();
  readerRouteVersion++;
  BM.off(); stopReaderTools(); stopManga(); if (window.TTS) TTS.route(); if (window.KGP) KGP.stop(); RDKEY = null;
  document.body.classList.remove("rdg", "mrx", "mobile-reader-tools", "reader-focus");
  clearInterval(HT); reading_ = false; sideMode();
  const m = d => JSON.stringify(d).toLowerCase().includes(f);
  const ss = allS().filter(x => m(x.s)).map(({ k, s }) => card(k, s)), pj = DATA.projects.filter(m).map(tiCard), oth = [...DATA.links.filter(m).map(R.links), ...(DATA.site.vid ? DATA.videos.filter(m).map(R.videos) : [])];
  const tl = DATA.site.tips === true ? DATA.tips.filter(m).map(R.tips).join("") : "";
  const body = (ss.length ? sec("Truyện", null, `<div class="series">${ss.join("")}</div>`) : "") + (pj.length ? sec("Tiện ích", null, `<div class="tig">${pj.join("")}</div>`) : "") + (tl ? sec("Mẹo game", null, tl) : "") + (oth.length ? sec("Liên kết và video", null, `<div class="grid">${oth.join("")}</div>`) : "");
  app.innerHTML = `<section class="sec"><div class="sh"><h2>Kết quả cho “${esc(e.target.value)}”</h2><a class="lnk" href="#tim-kiem" onclick="FS = { ...FS0, k: [], st: [], g: [], q: $('#q').value }; ls.set('fs', JSON.stringify(FS))">Lọc nâng cao</a></div></section>` + (body || '<p class="empty">Không tìm thấy kết quả. Thử từ khóa ngắn hơn hoặc tên khác của bộ truyện.</p>'); if (!body) SEI.flash("confused", 6000); tiMore();
  setClear();
});
let LBL = [], LBI = 0;
const lbOpen = () => $("#lb").style.display === "flex";
function lbShow(j) { LBI = (j + LBL.length) % LBL.length; $("#lb img").src = LBL[LBI]; $("#lb .lbc").textContent = LBL.length > 1 ? `${LBI + 1} / ${LBL.length}` : ""; $("#lb").classList.toggle("one", LBL.length < 2); $("#lb").style.display = "flex"; if (LBL[LBI + 1]) new Image().src = LBL[LBI + 1] }
const lbClose = () => $("#lb").style.display = "none";
app.addEventListener("click", e => { if (e.target.matches("details img")) { LBL = [e.target.src]; lbShow(0) } });
$("#lb").onclick = e => { if (e.target.closest(".lbp")) lbShow(LBI - 1); else if (e.target.closest(".lbn")) lbShow(LBI + 1); else if (e.target.closest(".lbx") || e.target.id === "lb") lbClose() };
let lbX = null; $("#lb").addEventListener("touchstart", e => lbX = e.touches[0].clientX, { passive: true });
$("#lb").addEventListener("touchend", e => { if (lbX == null) return; const dx = e.changedTouches[0].clientX - lbX; lbX = null; if (Math.abs(dx) > 50 && LBL.length > 1) lbShow(LBI + (dx < 0 ? 1 : -1)) });
// Giao diện: sáng, tối và các bộ màu khác. Mỗi bộ màu dựa trên nền sáng hoặc tối (data-theme) và có màu riêng (data-skin)
const THEMES = [
  ["auto", "Theo máy", "", "", ["#fbfaff", "#15131f", "#ff00ff"]],
  ["light", "Sáng", "light", "", ["#fbfaff", "#f0eef8", "#b800b8"]],
  ["dark", "Tối", "dark", "", ["#15131f", "#201d2d", "#ff00ff"]],
  ["oled", "Đen tuyền", "dark", "oled", ["#000000", "#0e0e12", "#ff4dff"]],
  ["jade", "Ngọc bích", "dark", "jade", ["#0f1b1a", "#162826", "#2fd3a0"]],
  ["indigo", "Đêm chàm", "dark", "indigo", ["#0f1426", "#171e36", "#ff8a5c"]],
  ["violet", "Tím mộng", "dark", "violet", ["#17122b", "#211a3b", "#ffb547"]],
  ["sepia", "Giấy cũ", "light", "sepia", ["#f4ecd8", "#ebe0c6", "#9c3d1c"]]];
const root = document.documentElement;
// Ảnh nền đầu trang (trang chủ, trang truyện) phủ kín bề ngang dù màn hình rộng hơn khung nội dung 1440px
const gutSet = () => { const m = $("#main"), a = $("#app"); if (m && a) root.style.setProperty("--gut", Math.max(0, Math.floor((m.clientWidth - a.offsetWidth) / 2)) + "px") };
try { new ResizeObserver(gutSet).observe($("#main")) } catch (e) { addEventListener("resize", gutSet) } gutSet();
function thApply(id) {
  const T = THEMES.find(x => x[0] === id) || THEMES[0];
  if (T[2]) root.dataset.theme = T[2]; else delete root.dataset.theme;
  if (T[3]) root.dataset.skin = T[3]; else delete root.dataset.skin;
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = T[0] === "auto" ? "#ff00ff" : T[4][0];
  document.querySelectorAll("#thm [data-th]").forEach(b => b.setAttribute("aria-checked", b.dataset.th === T[0]));
}
const thCur = () => ls.get("skin") || ls.get("theme") || "auto"; // "theme" cũ (light/dark) vẫn dùng được
thApply(thCur()); root.classList.toggle("rm", ls.get("rm") === "1"); document.body.classList.toggle("kkoff", ls.get("kk_hide") === "1");
$("#thm").innerHTML = THEMES.map(([id, name, , , c]) => `<button type="button" role="menuitemradio" data-th="${id}" aria-checked="${id === thCur()}"><span class="thsw" style="--a:${c[0]};--b:${c[1]};--c:${c[2]}"></span>${name}</button>`).join("");
/* Trang trí theo mùa: [mã, từ ngày, đến hết ngày, tên, lời chào của Seirin], ngày dạng tháng-ngày theo giờ máy người đọc. Phần vẽ nằm ở js/mua.js, chỉ tải khi đúng mùa.
   Chủ web tắt bằng site.mua = false, người đọc tắt trong nút đổi giao diện hoặc trang Cài đặt. Xem thử ngoài mùa: thêm ?mua=giang-sinh vào địa chỉ. */
const MUA_L = [["giang-sinh", "12-15", "12-25", "Giáng sinh", "Giáng sinh an lành nha"]];
const muaNow = () => { const q = new URLSearchParams(location.search).get("mua"), t = MUA_L.find(x => x[0] === q); if (t) return t; if (DATA.site && DATA.site.mua === false) return null; const d = new Date(), k = String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); return MUA_L.find(x => k >= x[1] && k <= x[2]) || null };
let muaP = null;
function muaPaint() {
  const m = muaNow(), on = !!m && ls.get("mua") !== "0", b = $("#thm [data-mua]"); if (b) { b.hidden = !m; b.setAttribute("aria-checked", on); if (m) b.querySelector("span").textContent = "Cảnh " + m[3] }
  if (!on) return window.KMUA && KMUA.clear();
  if (window.KMUA) return KMUA.paint(m[0]);
  muaP ??= Promise.all([loadJs("js/mua.js"), new Promise(ok => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "css/mua.css" + (VER ? "?v=" + VER : ""); l.onload = ok; l.onerror = ok; document.head.appendChild(l) })]).then(() => muaPaint(), () => { muaP = null });
}
const muaSet = on => { ls.set("mua", on ? "" : "0"); muaPaint(); if ($("#cd_mua")) $("#cd_mua").checked = on };
$("#thm").insertAdjacentHTML("beforeend", `<button type="button" role="menuitemcheckbox" class="thmua" data-mua hidden>${ic('<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5"/>')}<span></span></button>`);
$("#thm [data-mua]").addEventListener("click", e => { e.stopPropagation(); muaSet(ls.get("mua") === "0"); });
const thOpen = o => { $("#thm").hidden = !o; $("#th").setAttribute("aria-expanded", o); if (o) ($("#thm [aria-checked=true]") || $("#thm button")).focus() };
$("#th").onclick = e => { e.stopPropagation(); thOpen($("#thm").hidden) };
$("#thm").onclick = e => { const b = e.target.closest("[data-th]"); if (!b) return; const id = b.dataset.th; ls.set("skin", id); ls.set("theme", ""); thApply(id); thOpen(false); $("#th").focus() };
$("#thm").onkeydown = e => { const B = [...$("#thm").querySelectorAll("button")], i = B.indexOf(document.activeElement); if (e.key === "Escape") { thOpen(false); $("#th").focus() } else if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); B[(i + (e.key === "ArrowDown" ? 1 : B.length - 1)) % B.length].focus() } };
document.addEventListener("click", e => { if (!$("#thm").hidden && !e.target.closest(".thw")) thOpen(false) });
let scrollFrame = null;
addEventListener("scroll", () => {
  if (scrollFrame !== null) return;
  scrollFrame = requestAnimationFrame(() => {
    scrollFrame = null;
    const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
    const reading = !!$("#rd");
    $("#pg").style.width = (h > 0 ? y / h * 100 : 0) + "%";
    $("#pg").style.opacity = reading ? 1 : 0;
    $("#up").hidden = y < 600;
    setClear();
  });
}, { passive: true });
$("#up").onclick = () => scrollTo({ top: 0, behavior: "smooth" });
addEventListener("click", e => { const p = $("#rsp"), path = e.composedPath(); if (p && !p.hidden && !path.includes(p) && !path.some(n => n.matches?.("#rsb, .mobile-reader-nav [data-settings]"))) rsToggle(false) });
addEventListener("keydown", e => { if (lbOpen()) { if (e.key === "Escape") lbClose(); else if (e.key === "ArrowRight") lbShow(LBI + 1); else if (e.key === "ArrowLeft") lbShow(LBI - 1); return } if (e.key === "Escape" && $("#rsp") && !$("#rsp").hidden) { rsToggle(false); return } if (!RDKEY || e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "")) return; if (e.key === "ArrowRight") RDKEY(1); else if (e.key === "ArrowLeft") RDKEY(-1) });
addEventListener("hashchange", () => {
  const guard = window.KENRORI_PROFILE_GUARD;
  if (guard && location.hash !== guard.hash) {
    if (!guard.canLeave()) {
      history.replaceState(history.state, "", location.pathname + location.search + guard.hash);
      return;
    }
    guard.dispose();
  }
  $("#q").value = ""; route()
});
mobilePerfApply(); applyRS(); renderSide(); sideMode();
/* Phần Sáng tác, bình luận, Tu luyện và Gacha (khoảng 250 KB đã nén) tải ở nền khi đã kết nối Supabase.
   Trang trong EARLY vẽ ngay khi có danh sách truyện, không chờ phần này; các trang còn lại chờ tải xong. */
const EXTRAS = ["js/sangtac.js", "js/thu-vien.js", "js/game.js", "js/tuluyen.js", "js/gacha.js"];
const EARLY = new Set(["", "home", "novel", "novels", "webnovel", "tim-kiem", "the-loai", "tac-gia", "dich", "cong-cu", "tien-ich", "projects", "tools", "about", "links", "videos", "tips"]);
const loadJs = (src, low) => new Promise((ok, no) => { const s = document.createElement("script"); s.src = src + (VER ? "?v=" + VER : ""); s.async = false; if (low) s.fetchPriority = "low"; s.onload = ok; s.onerror = () => no(new Error("Không tải được " + src)); document.body.appendChild(s) });
// Đổi tên miền: địa chỉ cũ hiện thông báo, địa chỉ mới nhận dữ liệu (js/chuyen-nha.js). Dọn thanh địa chỉ ngay để dữ liệu không nằm lại trong lịch sử duyệt web
const MOVE = /^#chuyen-nha(?=[/=]|$)/.test(location.hash) ? location.hash : ""; if (MOVE) history.replaceState(null, "", location.pathname + location.search + "#home");
if (MOVE || location.origin === "https://kenrori.github.io") loadJs("js/chuyen-nha.js").then(() => CHUYEN.start(MOVE)).catch(() => {});
let extrasP = null, extrasOk = false;
const loadExtras = () => extrasP ??= Promise.all(EXTRAS.map(f => loadJs(f, true).catch(e => console.warn(e.message)))).then(() => { extrasOk = true });
const whenExtras = fn => extrasOk || !sbOn() ? fn() : loadExtras().then(fn);
if (ls.get("kx")) loadExtras(); // lần sau ghé lại thì tải song song với danh sách truyện
(async () => {
  // index.html đã xin data.json ngay từ dòng đầu; lượt đó hỏng thì xin lại một lần
  for (const get of [() => window.D0, () => fetch("data.json", { cache: "no-cache" })]) try { const r = await get(); if (r && r.ok) { Object.assign(DATA, await r.json()); break } } catch (e) {}
  window.D0 = null;
  DATA.site ??= {}; DATA.projects = (DATA.projects || []).filter(d => !d.hidden); applyTcap(); const had = extrasOk;
  const user = () => { if (window.KG && KG.addFonts) KG.addFonts(DATA.site.fonts); if (window.ST) ST.initBtn() };
  if (sbOn()) {
    ls.set("kx", "1"); 
    if (!had) loadExtras().then(() => { user(); renderSide(); if (window.ST) { if ($("#st_home")) ST.homeShelf(); if ($("#bl_home") && ST.homeBlog) ST.homeBlog() } });
  } else { ls.del("kx"); $("#stu").hidden = true } // index.html vẽ sẵn nút tài khoản để ô tìm kiếm không nhảy
  gcInit(); if (had || !sbOn()) user(); renderSide(); if (window.KTB) KTB.start(DATA.site);
  route(); muaPaint();
  if (seiOn() && ls.get("kk_hide") !== "1") setTimeout(() => loadJs("js/seirin.js").catch(() => {}), 500); // Seirin, đã ẩn thì không tải gì
})();

