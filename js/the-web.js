/* Kenrori: thẻ website, dùng chung cho trang Tiện ích (js/tien-ich.js) và Admin (js/admin-projects.js), nên bản xem trước trong Admin luôn giống trang người đọc.
   window.KTW = { MAU, BIA, card(d, o), groups(D), subs(D), cat, tags, ten, links, host, bia, web, fold, cap }
   - Nhãn chính là d.cat, mỗi website có đúng một. Tên và màu nằm ở data.projectGroups [{ name, color }].
   - Nhãn phụ là d.tags, bao nhiêu cũng được. data.projectTags giữ tên các nhãn phụ, kể cả nhãn chưa trang nào dùng.
   - Ô riêng của website: lang (ngôn ngữ), pin (ghim đầu trang), adult (18+, ẩn cho tới khi người đọc tự bật), img (ảnh riêng hoặc một bìa trong img/bia). */
(() => {
  const esc = s => String(s ?? "").normalize("NFC").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fold = s => String(s || "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
  const cap = t => { t = String(t || "").trim(); return t && !/\d/.test(t.split(/\s/)[0]) ? t[0].toLocaleUpperCase("vi") + t.slice(1) : t }; // "p2p", "18+" giữ nguyên
  const MAU = { ngoc: ["#2fd0b4", "Ngọc"], lam: ["#4a94f0", "Lam"], hong: ["#ff4dff", "Hồng"], vang: ["#ffc53d", "Vàng"], cam: ["#ff8a3d", "Cam"], do: ["#ff5c6c", "Đỏ"], la: ["#5fd068", "Lá"], xam: ["#a7a3b8", "Xám"] };
  // Bìa có sẵn: [tên, màu nền biểu tượng, nét biểu tượng, chữ gợi ra bìa này khi trang chưa có ảnh]. Thứ tự là thứ tự dò.
  const BIA = {
    "pho-dem": ["Visual novel", "#8f3f97", '<path d="M4 5h16a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-8l-4 4v-4H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/><path d="M7.5 9h9M7.5 12h5"/>', /visual novel|\bvn(db)?\b/],
    "dia-cai": ["Đĩa cài", "#cf4d1b", '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.6"/><path d="M12 6a6 6 0 0 1 6 6"/>', /linux|ubuntu|he dieu hanh|bo cai/],
    "ke-sach": ["Kệ sách", "#a8562f", '<path d="M12 6.5C10 5 7 4.5 3.5 4.7V18c3.5-.2 6.5.3 8.5 1.8 2-1.5 5-2 8.5-1.8V4.7C17 4.5 14 5 12 6.5zM12 6.5v13.3"/>', /novel|truyen|sach|book|tieu thuyet/],
    "nam-cham": ["Nam châm", "#a92b27", '<path d="M4 4h5v8a3 3 0 0 0 6 0V4h5v8a8 8 0 0 1-16 0zM4 8h5M15 8h5"/>', /torrent|magnet/],
    "the-anime": ["Thẻ anime", "#2467cf", '<path d="M9 6h11M9 12h11M9 18h11"/><path d="m3 6 1 1 2-2.4M3 12l1 1 2-2.4M3 18l1 1 2-2.4"/>', /anime|manga|phim|game/],
    "chip": ["Chip máy", "#b91c47", '<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4"/>', /phan mem|cong nghe|lap trinh|\bapi\b|\bai\b/],
    "mang-luoi": ["Mạng chia sẻ", "#0c8277", '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M4 19.5h16"/>', /./],
    "tuoi-18": ["18+", "#6d2fbd", "", null]
  };
  const DAU = { mui: '<path d="M7 17 17 7M9 7h8v8"/>', cau: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>', ghim: '<path d="M9 4h6l-1 6 4 4H6l4-4zM12 14v7"/>' };
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;

  const web = d => d.kind === "website" || (!d.kind && /^(trang web|website)$/i.test(d.cat || d.type || ""));
  const cat = d => String(d.cat || d.type || "Khác").trim();
  const host = u => { try { return new URL(u).hostname.replace(/^www\./, "") } catch (e) { return "" } };
  const links = d => (d.links || []).filter(l => l && /^https?:\/\//i.test(l.url) && host(l.url));
  const ten = d => { const t = String(d.title || "").trim(); return /^(https?:\/\/|www\.)\S+$/i.test(t) ? t.replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/+$/, "") : t }; // tên là cả đường link thì bỏ phần thừa
  const tags = d => { const seen = new Set([fold(cat(d))]), out = []; for (const t of d.tags || []) { const x = cap(t), k = fold(x); if (k && !seen.has(k)) { seen.add(k); out.push(x) } } return out }; // bỏ nhãn trùng và nhãn trùng với nhãn chính

  function groups(D) { // nhãn chính, giữ thứ tự đã lưu; nhóm chưa chọn màu thì lấy màu chưa ai dùng
    const out = [], seen = new Set(), add = g => { const k = fold(g.name); if (k && !seen.has(k)) { seen.add(k); out.push({ ...g, name: String(g.name).trim(), color: MAU[g.color] ? g.color : "" }) } };
    for (const g of D.projectGroups || []) if (g) add(g);
    for (const d of D.projects || []) if (web(d)) add({ name: cat(d) });
    const K = Object.keys(MAU), used = new Set(out.map(g => g.color).filter(Boolean));
    out.forEach((g, i) => { if (!g.color) used.add(g.color = K.find(m => !used.has(m)) || K[i % K.length]) });
    return out;
  }
  function subs(D) { // nhãn phụ kèm số trang đang dùng
    const M = new Map(), at = t => { const k = fold(t); if (!M.has(k)) M.set(k, { key: k, name: cap(t), n: 0 }); return M.get(k) };
    for (const t of D.projectTags || []) if (fold(t)) at(t);
    for (const d of D.projects || []) if (web(d)) for (const t of tags(d)) at(t).n++;
    return [...M.values()];
  }

  const RE = /^img\/bia\/([\w-]+)\.webp$/, src = k => `img/bia/${k}.webp`;
  function bia(d) { // { key: bìa có sẵn hoặc "", src }
    const m = RE.exec(d.img || ""); if (m && BIA[m[1]]) return { key: m[1], src: d.img }; if (d.img) return { key: "", src: d.img };
    const t = fold([d.title, cat(d), (d.tags || []).join(" "), d.desc].join(" ")), key = d.adult ? "tuoi-18" : Object.keys(BIA).find(k => BIA[k][3]?.test(t));
    return { key, src: src(key) };
  }
  function icon(d) {
    const k = bia(d).key, h = [...ten(d)].reduce((a, c) => a + c.charCodeAt(0), 0) % 360, thay = k ? `<span class="twi" style="background:${BIA[k][1]}" aria-hidden="true">${BIA[k][2] ? svg(BIA[k][2]) : "18+"}</span>` : `<span class="twi" style="background:hsl(${h} 45% 40%)" aria-hidden="true">${esc([...ten(d)][0] || "?")}</span>`;
    // logo hỏng thì hiện biểu tượng thay thế; logo quá nhỏ (favicon 16px) thì để nguyên cỡ giữa ô thay vì phóng mờ
    return d.icon ? `<span class="twi twl0"><img src="${esc(d.icon)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onload="this.parentNode.classList.toggle('nho',this.naturalWidth<40)" onerror="this.parentNode.nextElementSibling.hidden=false;this.parentNode.remove()"></span>${thay.replace("<span", "<span hidden")}` : thay;
  }
  /* o: { color: khóa màu của nhãn chính, desc: mô tả đã thành HTML, why: HTML, more: HTML đặt ở chân thẻ, pin: có nút ghim, on: đang ghim, i: số thứ tự } */
  function card(d, o = {}) {
    const A = links(d), u = A[0]?.url || "", t = ten(d);
    return `<article class="tw${d.adult ? " tw18" : ""}" style="--k:${(MAU[o.color] || MAU.xam)[0]}"${o.i == null ? "" : ` data-i="${o.i}"`}><div class="twa"><img src="${esc(bia(d).src)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()"></div>
<div class="twt"><div class="twn">${icon(d)}<div><h3>${u ? `<a class="twl" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)}</a>` : esc(t)}${d.adult ? ' <em class="tw8n">18+</em>' : ""}</h3><small>${esc(host(u))}</small></div>${o.pin ? `<button type="button" class="twp" aria-pressed="${!!o.on}" aria-label="Ghim ${esc(t)} lên đầu" title="Ghim lên đầu, nhớ trên máy này">${svg(DAU.ghim)}</button>` : o.on ? `<span class="twp on" title="Ghim đầu trang">${svg(DAU.ghim)}</span>` : ""}</div>
${o.desc ? `<div class="tid md">${o.desc}</div><button type="button" class="lnk timore" hidden>Xem thêm</button>` : ""}${o.why || ""}<p class="twg"><b>${esc(cat(d))}</b>${tags(d).map(x => `<span>${esc(x)}</span>`).join("")}</p>
<div class="twf">${d.lang ? `<span>${svg(DAU.cau)}${esc(d.lang)}</span>` : ""}${d.price ? `<span>${esc(d.price)}</span>` : ""}${A.slice(1).map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label || host(l.url))}</a>`).join("")}${o.more || ""}<span class="twm" aria-hidden="true">Mở${svg(DAU.mui)}</span></div></div></article>`;
  }
  window.KTW = { MAU, BIA, card, icon, groups, subs, cat, tags, ten, links, host, bia, src, web, fold, cap };
})();
