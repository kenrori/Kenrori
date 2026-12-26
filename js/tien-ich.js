/* Kenrori: trang Tiện ích (#tien-ich). Tải khi mở trang này hoặc khi ô tìm kiếm ra tiện ích (loadTi trong js/app.js).
   window.KTI = { page(), init(), card(d), how(i), guide(chữ) }
   - Công cụ Kenrori làm: thẻ có cảnh minh họa động (SC), chọn theo mô tả hoặc theo d.art đặt trong trang quản trị.
   - Hướng dẫn: guide() đọc chữ gõ tay hoặc dán từ Gemini, ChatGPT thành các bước; how() mở hộp có nút bấm, đánh dấu bước đã làm và nhớ trên máy. */
(() => {
  /* ---------- Chữ có định dạng kiểu Markdown: đoạn, gạch đầu dòng, **đậm**, *nghiêng*, `mã`, [chữ](link), link trần, phím tắt Ctrl+C ---------- */
  const inl = t => esc(t)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, a, u) => `<a href="${u}" target="_blank" rel="noopener">${a}</a>`)
    .replace(/(^|[\s(])(https?:\/\/[^\s<)]+[^\s<).,;:!?])/g, (_, a, u) => `${a}<a href="${u}" target="_blank" rel="noopener">${u.replace(/^https?:\/\//, "").slice(0, 48)}${u.length > 56 ? "…" : ""}</a>`)
    .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/(^|[^*\w])\*([^*\s][^*]*)\*(?!\w)/g, "$1<i>$2</i>")
    .replace(/<[^>]*>|\b(?:Ctrl|Alt|Shift|Cmd|Win)(?:\s?\+\s?(?:Ctrl|Alt|Shift|Enter|Space|Tab|Esc|F\d{1,2}|[A-Z0-9])(?!\w))+/g, k => k[0] === "<" ? k : `<kbd>${k.replace(/\s/g, "")}</kbd>`); // bỏ qua chữ nằm trong thẻ, như link có "Ctrl+C"
  const cap = t => { t = t.trim(); return t && t[0].toLocaleUpperCase("vi") + t.slice(1) };
  function md(src) {
    const out = []; let ul = null; const end = () => { if (ul) out.push(`<ul>${ul.map(x => `<li>${x}</li>`).join("")}</ul>`); ul = null };
    for (const raw of String(src || "").replace(/\r/g, "").split("\n")) { const l = raw.trim(), m = /^[-*•+]\s+(.+)$/.exec(l); if (m) { (ul ||= []).push(inl(m[1])); continue } end(); if (l) out.push(/^#{1,6}\s/.test(l) ? `<b>${inl(l.replace(/^#+\s*/, "").replace(/\*\*/g, ""))}</b>` : `<p>${inl(l)}</p>`) }
    end(); return out.join("");
  }

  /* ---------- Đọc hướng dẫn thành các bước ----------
     Nhận: "1. Tải Tampermonkey|https://..." (thành nút bấm), "[chữ](link)", và chữ chép từ chat AI bị mất xuống dòng:
     "...cài đặt.2.Giải nén:1 phút.Nếu tải file .zip...Verification: Cửa sổ mở ra."
     Trả { intro: [đoạn], steps: [{ head, note, acts: [{ t, u }], body: [đoạn hoặc { list }], check }], end } */
  const SITE = { "chromewebstore.google.com": "Chrome Web Store", "addons.mozilla.org": "Firefox Add-ons", "microsoftedge.microsoft.com": "Edge Add-ons", "greasyfork.org": "Greasy Fork", "github.com": "GitHub", "gitlab.com": "GitLab", "play.google.com": "Google Play", "apps.apple.com": "App Store", "drive.google.com": "Google Drive", "docs.google.com": "Google Docs", "tampermonkey.net": "trang Tampermonkey", "youtube.com": "YouTube", "youtu.be": "YouTube", "discord.gg": "Discord", "discord.com": "Discord" };
  const host = u => { try { return new URL(u).hostname.replace(/^www\./, "") } catch (e) { return "" } }, site = u => SITE[host(u)] || host(u);
  const TIME = /^(?:khoảng\s*)?(\d+)(?:\s*[-–]\s*(\d+))?\s*phút$/i, ENDW = /^(enjoy|xong|done|hoàn tất|hoàn thành|chúc |tận hưởng|vậy là xong)/i;
  function guide(src) {
    const U = [], back = s => s.replace(/\uE000(\d+)\uE001/g, (_, i) => U[i]); // link được cất đi để dấu chấm, dấu hai chấm trong link không bị coi là hết câu
    let t = String(src || "").normalize("NFC").replace(/\r/g, "").replace(/\u00a0/g, " ").replace(/https?:\/\/[^\s<>()\[\]"]+/g, u => { const e = /[.,;:!?]+$/.exec(u), v = e ? u.slice(0, e.index) : u; U.push(v); return `\uE000${U.length - 1}\uE001${e ? e[0] : ""}` });
    t = t.replace(/[ \t]*\bVerification[ \t]*:[ \t]*/gi, "\n\uE002");
    let want = 1; // số bước nằm giữa dòng chỉ tính khi đúng thứ tự, để "phiên bản 3.Mở" không thành bước 3
    t = t.replace(/(^|\n)([ \t]*(?:[Bb]ước[ \t]*)?)(\d{1,2})[.):]|([.!?:)\]\uE001])[ \t]*(\d{1,2})[.)][ \t]*(?=[\p{Lu}*])/gu, (m, nl, sp, a, end, b) => { if (a) { want = +a + 1; return m } if (+b !== want) return m; want++; return `${end}\n${b}. ` });
    const glue = l => l.replace(/([\p{Ll}\d)"”\uE001])([.:;!?])(?=\p{Lu}(?:\p{Ll}|\s))/gu, "$1$2\n").split("\n").map(x => x.trim()).filter(Boolean); // câu dính nhau: "...thông thường.Mở ứng dụng"
    const act = l => { const m = /^(?:(.{1,90}?)\s*\|\s*)?\uE000(\d+)\uE001$/.exec(l) || /^\[([^\]]+)\]\(\uE000(\d+)\uE001\)$/.exec(l); return m && { t: (m[1] || "").replace(/\*\*/g, "").trim(), u: U[+m[2]] } };
    const G = { intro: [], steps: [], end: "" }; let S = null;
    const add = l => { const B = S ? S.body : G.intro, a = act(l), b = /^[-*•+]\s+(.+)$/.exec(l); let c;
      if (S && (l[0] === "\uE002" || (c = /^(?:kiểm tra|kết quả|xong khi)\s*:\s*(.+)$/i.exec(l)))) { S.check = [S.check, back(c ? c[1] : l.slice(1))].filter(Boolean).join(" "); return }
      if (S && a) { S.acts.push(a); return }
      if (b) { const e = B[B.length - 1]; e && e.list ? e.list.push(back(b[1])) : B.push({ list: [back(b[1])] }); return }
      B.push(back(l)) };
    for (const raw of t.split("\n")) {
      const l = raw.trim(); if (!l) continue; const m = /^(?:bước\s*)?(\d{1,2})[.):]\s*(.+)$/i.exec(l);
      if (!m) { if (l[0] === "\uE002") add(l); else glue(l).forEach(add); continue }
      S = { head: "", note: "", acts: [], body: [], check: "" }; G.steps.push(S); let h = m[2], rest = "", x;
      if ((x = act(h))) { S.acts.push({ t: "", u: x.u }); h = x.t || "Mở " + site(x.u) }
      else if ((x = /^(.{4,90}?):([^\s.:][^.\n:]{1,38})\.\s*(.*)$/.exec(h)) || (x = /^(.{4,90}?):\s+((?:khoảng\s*)?\d+[^.\n:]{0,8}phút)\.?\s*(.*)$/i.exec(h))) { h = x[1]; S.note = x[2].trim(); rest = x[3] } // "Tên bước:2 phút.Nội dung"
      else if (h.length > 70 && (x = /^(.{8,}?[.!?])\s+(?=\S)(.+)$/.exec(h))) { h = x[1]; rest = x[2] } // bước dài: câu đầu làm tên bước
      else { const p = glue(h); h = p.shift() || h; rest = p.join("\n") }
      S.head = cap(back(h).replace(/\*\*/g, "").replace(/\s*[.:]$/, "")); if (rest) rest.split("\n").forEach(r => glue(r).forEach(add));
    }
    for (const s of G.steps) { // từ hai dòng "Tên: nội dung" liền nhau trở lên thì thành danh sách
      const B = []; for (const b of s.body) { const m = typeof b === "string" && /^([\p{Lu}][^:.\n]{2,44}):\s+(\S.{7,})$/u.exec(b), e = B[B.length - 1]; if (m) { const y = `**${m[1]}:** ${m[2]}`; e && e.auto ? e.list.push(y) : B.push({ list: [y], auto: b }) } else B.push(b) }
      s.body = B.map(b => b.auto && b.list.length < 2 ? b.auto : b.list ? { list: b.list } : b);
    }
    const z = G.steps[G.steps.length - 1]; if (G.steps.length > 1 && ENDW.test(z.head) && z.head.length <= 60 && !z.acts.length && !z.body.length && !z.check) { G.end = z.head; G.steps.pop(); const p = G.steps[G.steps.length - 1]; p.body = p.body.filter(b => typeof b !== "string" || b.toLowerCase() !== z.head.toLowerCase()) }
    return G;
  }

  /* ---------- Hộp hướng dẫn ---------- */
  const X = '<path d="M6 6l12 12M18 6 6 18"/>', GO = '<path d="M14 5h5v5M19 5l-8 8M10 5H6a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-4"/>';
  const icon = d => { const c = esc([...d.title][0] || "?"); return d.icon ? `<img src="${esc(d.icon)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.nextElementSibling.hidden=false;this.remove()"><span hidden>${c}</span>` : c };
  const blocks = L => L.map(b => b.list ? `<ul>${b.list.map(x => `<li>${inl(x)}</li>`).join("")}</ul>` : `<p>${inl(b)}</p>`).join("");
  function how(i) {
    const d = DATA.projects[i]; if (!d || !d.howto) return; const G = guide(d.howto), N = G.steps.length, key = "tih:" + d.title; let on = new Set();
    try { const v = JSON.parse(ls.get(key) || "null"); if (v && v.n === N) on = new Set(v.d.filter(x => x >= 0 && x < N)) } catch (e) {} // hướng dẫn đổi số bước thì làm lại từ đầu
    const mins = G.steps.map(s => TIME.exec(s.note)).filter(Boolean), sum = mins.reduce((a, m) => a + +(m[2] || m[1]), 0);
    let g = $("#tidlg"); if (!g) { g = document.createElement("dialog"); g.id = "tidlg"; g.className = "tidlg"; g.setAttribute("aria-labelledby", "tidn"); document.body.appendChild(g) }
    g.innerHTML = `<div class="thh"><span class="tiic" style="--h:${hueOf(d)}">${icon(d)}</span><div><h2 id="tidn" tabindex="-1" autofocus>${esc(d.title)}</h2><p>Hướng dẫn${N ? ` ${N} bước${sum && mins.length * 2 >= N ? `, khoảng ${sum} phút` : ""}` : ""}</p></div><button type="button" class="thx" data-h="x" aria-label="Đóng">${ic(X)}</button></div>
${N ? '<div class="thp" aria-hidden="true"><i></i></div>' : ""}<div class="thb md">${blocks(G.intro)}${N ? `<ol class="ths">${G.steps.map((s, k) => `<li class="thi"><button type="button" class="thn" data-k="${k}" aria-pressed="false" aria-label="Đánh dấu xong bước ${k + 1}"><b>${k + 1}</b>${ic(I.check)}</button><div class="thc"><h3>${inl(s.head)}${s.note ? `<small>${esc(s.note)}</small>` : ""}</h3>${s.acts.length ? `<p class="tha">${s.acts.map(a => `<a class="btn" href="${esc(a.u)}" target="_blank" rel="noopener">${esc(a.t || "Mở " + site(a.u))}${ic(GO)}</a>`).join("")}</p>` : ""}${blocks(s.body)}${s.check ? `<p class="thk"><b>Xong khi:</b> ${inl(s.check)}</p>` : ""}</div></li>`).join("")}</ol>` : ""}${G.end ? `<p class="the">${ic(I.spark)}${esc(G.end)}</p>` : ""}</div>
${N > 1 ? '<div class="thf"><span role="status"></span><button type="button" class="lnk" data-h="re">Làm lại từ đầu</button></div>' : ""}`;
    const li = [...g.querySelectorAll(".thi")], paint = () => {
      const now = li.findIndex((_, k) => !on.has(k)); li.forEach((x, k) => { x.classList.toggle("done", on.has(k)); x.classList.toggle("now", k === now); x.querySelector(".thn").setAttribute("aria-pressed", on.has(k)) });
      const b = g.querySelector(".thp i"), f = g.querySelector(".thf"); if (b) b.style.width = on.size / N * 100 + "%"; g.classList.toggle("all", !!N && on.size === N);
      if (f) { f.firstElementChild.textContent = !on.size ? "Bấm vào số để đánh dấu bước đã làm." : on.size === N ? `Xong cả ${N} bước.` : `Đã xong ${on.size}/${N} bước.`; f.lastElementChild.hidden = !on.size } return now };
    g.onclick = e => { const h = e.target.closest("[data-h]")?.dataset.h, n = e.target.closest(".thn");
      if (e.target === g || h === "x") return g.close();
      if (h === "re") { on.clear(); ls.del(key); paint(); g.querySelector(".thb").scrollTo({ top: 0, behavior: "smooth" }); return li[0].querySelector(".thn").focus({ preventScroll: true }) }
      if (!n) return; const k = +n.dataset.k, add = !on.has(k); add ? on.add(k) : on.delete(k); ls.set(key, JSON.stringify({ n: N, d: [...on] })); const now = paint(); if (add && now >= 0) li[now].scrollIntoView({ block: "nearest", behavior: "smooth" }) };
    paint(); g.showModal(); g.querySelector(".thb").scrollTop = 0; const at = li.findIndex((_, k) => !on.has(k)); if (at > 0) li[at].scrollIntoView({ block: "center" });
  }

  /* ---------- Cảnh minh họa cho công cụ Kenrori làm: vẽ bằng SVG, màu theo --h của thẻ, chuyển động ở css/tien-ich.css ---------- */
  const R = (x, y, w, h, r, c, a = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" class="${c}"${a}/>`, L = (x, y, ...W) => W.map((w, i) => R(x, y + i * 14, w, 6, 3, "v-ln")).join("");
  const at = (x, y, s, r = 0) => `<g transform="translate(${x} ${y})${r ? ` rotate(${r})` : ""}">${s}</g>`, mv = (c, s, n = 0) => `<g class="${c}"${n ? ` style="--n:${n}"` : ""}>${s}</g>`;
  const cardS = (w, h, s) => R(3, 5, w, h, 9, "v-sh") + R(0, 0, w, h, 9, "v-pp") + s, key = (w, t) => R(0, 5, w, 26, 7, "v-kd") + mv("v-ky", R(0, 0, w, 26, 7, "v-kt") + `<text x="${w / 2}" y="18" class="v-tx" text-anchor="middle">${t}</text>`);
  const win = (w, h, s) => R(4, 6, w, h, 12, "v-sh") + R(0, 0, w, h, 12, "v-pp") + `<path d="M0 22h${w}" class="v-hr"/><circle cx="14" cy="11" r="3" class="v-d1"/><circle cx="25" cy="11" r="3" class="v-d2"/><circle cx="36" cy="11" r="3" class="v-d3"/>` + s;
  const SC = {
    copy: at(74, 20, win(196, 150, R(12, 47, 150, 34, 5, "v-yl v-sel") + L(18, 34, 128, 138, 116, 150, 96, 132, 80))) + at(262, 34, mv("v-lk", `<path d="M-9 2v-8a9 9 0 0 1 18 0v8" class="v-sk"/>` + R(-15, 0, 30, 24, 7, "v-ac") + `<circle cx="0" cy="11" r="3" class="v-dk"/>`)) + at(318, 26, mv("v-fl", cardS(110, 52, R(9, 10, 92, 32, 5, "v-yl") + L(15, 16, 80, 62))), 6) + at(306, 100, key(50, "Ctrl")) + at(364, 100, key(34, "C")) + at(232, 78, mv("v-cu", '<path d="M0 0v19l5-4 3.500 8 4-1.700-3.400-7.700 6.500-.4z" class="v-cr"/>')),
    sach: [[52, 24, -9], [30, 74, 6], [92, 88, -4]].map(([x, y, r], i) => at(x, y, mv("v-sheet", cardS(44, 54, R(8, 9, 18, 5, 2.5, "v-ac") + L(8, 20, 28, 24, 28).replace(/y="34"/, 'y="30"').replace(/y="48"/, 'y="40"')), i + 1), r)).join("") + at(236, 34, `<path d="M0 98C-28 84-64 84-88 92V14C-64 6-28 6 0 20 28 6 64 6 88 14v78C64 84 28 84 0 98Z" class="v-cv"/><path d="M0 90C-26 77-58 76-80 83V8C-58 1-26 2 0 15Z" class="v-pp"/><path d="M0 90C26 77 58 76 80 83V8C58 1 26 2 0 15Z" class="v-pq"/><path d="M-66 22c18-4 38-2 54 5M-66 36c18-4 38-2 54 5M-66 50c18-4 38-2 54 5M-66 64c14-3 26-2 36 1M66 22c-18-4-38-2-54 5M66 36c-18-4-38-2-54 5M66 50c-18-4-38-2-54 5" class="v-wl"/><g class="v-flip"><path d="M0 90C20 72 34 60 46 62V-6C34-8 20 2 0 15Z" class="v-pp"/></g><path d="M0 15v75" class="v-hr"/>`) + [["EPUB", 350, 20, 60], ["PDF", 392, 56, 48], ["TXT", 346, 78, 48], ["DOCX", 382, 112, 62]].map(([t, x, y, w], i) => at(x, y, mv("v-tag", R(0, 4, w, 24, 7, "v-kd") + R(0, 0, w, 24, 7, i % 2 ? "v-kt" : "v-ac") + `<text x="${w / 2}" y="16.500" class="v-tx${i % 2 ? "" : " v-tw"}" text-anchor="middle">${t}</text>`, i + 1))).join(""),
    dich: at(66, 24, cardS(136, 104, `<text x="68" y="56" class="v-big" text-anchor="middle" lang="ja">あ</text>` + L(24, 74, 88, 62)), -4) + at(278, 24, mv("v-fl", cardS(136, 104, `<text x="68" y="56" class="v-big v-bi" text-anchor="middle">Ă</text>` + R(24, 74, 88, 6, 3, "v-ac") + R(24, 88, 62, 6, 3, "v-ac"))), 4) + at(240, 76, mv("v-sw", '<circle r="24" class="v-ac"/><path d="M-11-5h20l-6-6M11 5h-20l6 6" class="v-wk"/>')),
    anh: at(64, 46, cardS(74, 60, `<g class="v-px">${[0, 1, 2, 3, 4].flatMap(a => [0, 1, 2, 3].map(b => R(7 + a * 12, 6 + b * 12, 12, 12, 0, (a + b * 2) % 3 ? ((a * b) % 2 ? "v-ac" : "v-kt") : "v-yl"))).join("")}</g>`)) + at(172, 76, mv("v-sw2", '<path d="M0 0h44m-12-12 12 12-12 12" class="v-wk v-wl2"/>')) + at(244, 14, mv("v-fl", cardS(168, 122, `<clipPath id="tiscA"><rect x="8" y="8" width="152" height="106" rx="5"/></clipPath><g clip-path="url(#tiscA)">${R(8, 8, 152, 106, 0, "v-kt")}<circle cx="122" cy="38" r="15" class="v-yl"/><path d="M8 114 58 52l38 46 22-24 42 40z" class="v-ac"/><path d="M8 114 40 82l30 32z" class="v-dk"/></g>`))) + at(424, 34, mv("v-spk", '<path d="M0-13 3-3 13 0 3 3 0 13-3 3-13 0-3-3Z" class="v-yl"/>')),
    game: at(82, 18, win(236, 150, R(16, 36, 92, 9, 4.5, "v-ln") + R(16, 36, 92, 9, 4.5, "v-ac v-hp") + R(16, 50, 60, 6, 3, "v-ln") + [0, 1, 2, 3].map(i => at(34 + i * 46, 92, mv("v-dm", `<path d="M0-19 19 0 0 19-19 0Z" class="${["v-ac", "v-kt", "v-yl", "v-ac"][i]}"/><path d="M0-9 9 0 0 9-9 0Z" class="v-pp"/>`, i + 1))).join(""))) + at(362, 72, mv("v-sw", '<circle r="34" class="v-ac"/><path d="M-9-15 17 0-9 15Z" class="v-wf"/>')),
    khac: at(98, 20, win(190, 150, L(18, 38, 120, 146, 92, 134, 76, 110))) + at(322, 74, mv("v-gear", `<path d="${Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4, p = (r, d) => (r * Math.cos(a + d)).toFixed(1) + " " + (r * Math.sin(a + d)).toFixed(1); return `${i ? "L" : "M"}${p(33, -.3)}L${p(43, -.17)}L${p(43, .17)}L${p(33, .3)}` }).join("")}Z" class="v-ac"/><circle r="14" class="v-dk"/>`)) + at(384, 38, mv("v-spk", '<path d="M0-13 3-3 13 0 3 3 0 13-3 3-13 0-3-3Z" class="v-yl"/>'))
  };
  const HUE = { copy: 268, sach: 24, dich: 204, anh: 158, game: 348, khac: 232 };
  const fold = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
  const artOf = d => { if (SC[d.art]) return d.art; const t = fold([d.title, d.cat, d.desc].join(" ")); return /\bcopy\b|sao chep|boi den|clipboard/.test(t) ? "copy" : /\bepub\b|novel|\bsach\b|ebook|tai truyen/.test(t) ? "sach" : /\bgames?\b|\bgbf\b|granblue|\braid\b|\bfarm\b/.test(t) ? "game" : /\bdich\b|translat|\bocr\b/.test(t) ? "dich" : /\banh\b|image|photo|upscale/.test(t) ? "anh" : "khac" };
  const own = d => d.own ?? !d.cat, cat = d => d.cat || d.type || "Khác", hueOf = d => own(d) && !web(d) ? HUE[artOf(d)] : hue(d.title); // mục cũ (thời còn là "Dự án") là đồ Kenrori tự làm
  const web = d => d.kind === "website" || (!d.kind && /^(trang web|website)$/i.test(cat(d)));

  /* ---------- Thẻ ---------- */
  const okLinks = d => (d.links || []).filter(l => /^https?:\/\//i.test(l.url) && host(l.url));
  const label = l => /^(tool|link|web|script|trang|here|ở đây)$/i.test(l.label.trim()) ? (/greasyfork\.org|\.user\.js/i.test(l.url) ? "Cài từ " : "Mở ") + site(l.url) : l.label; // "Tool" không cho biết bấm vào sẽ được gì
  const isMonkey = l => /tampermonkey|violentmonkey|greasemonkey/i.test(l.label + " " + l.url);
  const more = d => `${d.desc ? `<div class="tid md">${md(cap(d.desc))}</div><button type="button" class="lnk timore" hidden>Xem thêm</button>` : ""}${d.why ? `<div class="tiw md"><b>Vì sao nên dùng:</b> ${md(d.why)}</div>` : ""}`;
  function card(d) {
    if (web(d) && okLinks(d).length) return siteCard(d);
    const o = own(d), P = d.plat || [], A = okLinks(d), need = A.length > 1 ? A.filter(isMonkey) : [], go = A.filter(l => !need.includes(l)), n = DATA.projects.indexOf(d);
    const info = [cat(d), (d.price || "").toLowerCase()].filter(Boolean).join(", ") + (P.length ? `, chạy trên ${P.join(", ")}` : "");
    const acts = go.length || d.howto ? `<div class="acts">${go.map((l, j) => `<a class="btn${j ? "" : " pri"}" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(label(l))}</a>`).join("")}${d.howto ? `<button type="button" class="btn tihow" onclick="KTI.how(${n})">Hướng dẫn</button>` : ""}</div>` : "";
    const st = o && (d.status || d.version || d.date) ? `<p class="tiv">${d.status ? `<span class="st ${STC(d.status)}">${esc(d.status)}</span>` : ""}${d.version ? `<span>Bản ${esc(d.version)}</span>` : ""}${d.date ? `<span>Cập nhật ${fmtD(d.date)}</span>` : ""}</p>` : "";
    const data = `data-c="${esc(cat(d))}" data-o="${o ? 1 : 0}" data-q="${esc([d.title, cat(d), d.desc, d.why, ...P].join(" ").toLowerCase())}" style="--h:${hueOf(d)}"`, pic = d.img ? `<img class="tiimg" src="${esc(d.img)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : "";
    if (o) return `<article class="ti tik" ${data}>${pic || `<div class="tisc" aria-hidden="true"${artOf(d) === "sach" ? ' style="--g:-38"' : ""}><svg viewBox="0 0 480 150" preserveAspectRatio="xMidYMid slice">${SC[artOf(d)]}</svg></div>`}<div class="tikb"><div class="tih">${d.icon ? `<span class="tiic">${icon(d)}</span>` : ""}<div class="tin"><h4>${esc(d.title)}</h4><p class="tim">${esc(info)}</p></div></div>${more(d)}${acts}${need.length ? `<p class="tinq">Cần cài trước: ${need.map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join(", ")}</p>` : ""}${st}</div></article>`;
    return `<article class="ti tix" ${data}>${pic}<div class="tih"><span class="tiic">${icon(d)}</span><div class="tin"><h4>${esc(d.title)}</h4><p class="tim">${esc(info)}</p></div></div>${more(d)}${need.length ? `<p class="tinq">Cần cài trước: ${need.map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join(", ")}</p>` : ""}${acts}</article>`;
  }
  function siteCard(d) {
    const A = okLinks(d), h = host(A[0].url);
    return `<article class="ti ti-site" data-c="${esc(cat(d))}" data-q="${esc([d.title, h, cat(d), d.desc, d.why, ...(d.tags || []), ...A.map(l => l.label)].join(" "))}" data-o="${+own(d)}">
    <a class="ti-visit" href="${esc(A[0].url)}" target="_blank" rel="noopener noreferrer"><span class="tiic" style="--h:${hue(d.title)}">${icon(d)}</span><span class="ti-name"><strong>${esc(d.title)}</strong><small>${esc(h)}</small></span><span aria-hidden="true">↗</span></a>
    ${more(d)}${d.tags?.length ? `<p class="tipl">${d.tags.map(x => `<span>${esc(x)}</span>`).join("")}</p>` : ""}
    <div class="ti-extra">${d.price ? `<span>${esc(d.price)}</span>` : ""}${A.slice(1).map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)}</a>`).join("")}${d.howto ? `<button class="lnk" type="button" onclick="KTI.how(${DATA.projects.indexOf(d)})">Hướng dẫn</button>` : ""}</div></article>`;
  }

  /* ---------- Trang ---------- */
  function page() {
    const w = routeHash().split("/")[1] === "website", S = DATA.projects.filter(web), T = DATA.projects.filter(d => !web(d)), list = w ? S : T, C = new Map(); for (const d of list) C.set(cat(d), [...(C.get(cat(d)) || []), d]);
    const mine = list.filter(own), rest = list.filter(d => !own(d)), lay = DATA.projectGroups || [], tab = (h, t, n, on) => `<a href="#tien-ich${h}" ${on ? 'aria-current="page"' : ""}>${t} <small>${n}</small></a>`;
    const grp = (t, L, x = "") => `<section class="ti-group"${x}><h3>${esc(t)} <small>${L.length}</small></h3><div class="tig">${L.map(card).join("")}</div></section>`;
    return sec("Tiện ích", null, `<nav class="ti-tabs" aria-label="Thư viện tiện ích">${tab("", "Công cụ", T.length, !w)}${tab("/website", "Website", S.length, w)}</nav>
  <div class="tibar" id="tibar"><label class="tis">${ic(I.search)}<input id="tiq" type="search" aria-label="Tìm tiện ích" placeholder="${w ? "Tìm website, tên miền hoặc chủ đề" : "Tìm theo tên hoặc công dụng"}"></label>
  <div class="tich" role="group" aria-label="Lọc theo loại"><button type="button" class="fpc on" aria-pressed="true" data-tc="">Tất cả <span>${list.length}</span></button>${[...C].map(([c, L]) => `<button type="button" class="fpc" aria-pressed="false" data-tc="${esc(c)}">${esc(c)} <span>${L.length}</span></button>`).join("")}${mine.length && rest.length ? `<button type="button" class="fpc" aria-pressed="false" data-to="1">Kenrori làm <span>${mine.length}</span></button>` : ""}</div></div>
  <div id="tig" class="ti-groups">${w ? [...C].map(([c, L]) => grp(c, L, ` data-layout="${esc(lay.find(g => g.name === c)?.layout || "card")}"`)).join("") : (mine.length ? grp("Kenrori làm", mine, ' data-own="1"') : "") + (rest.length ? grp(mine.length ? "Phần mềm và công cụ khác" : "Công cụ", rest) : "")}</div>
  <p class="empty" id="ti0" role="status" ${list.length ? "hidden" : ""}>${list.length ? "Không có kết quả phù hợp. Thử đổi từ khóa hoặc chọn Tất cả." : "Chưa có mục nào trong nhóm này."}</p>`);
  }
  const clamp = () => document.querySelectorAll(".ti .tid").forEach(el => { const b = el.nextElementSibling; if (!b || !b.classList.contains("timore")) return; b.hidden = !el.classList.contains("open") && el.scrollHeight <= el.clientHeight + 2; b.onclick = () => { const o = el.classList.toggle("open"); b.textContent = o ? "Thu gọn" : "Xem thêm" } }); // mô tả dài: thu gọn, có nút Xem thêm
  let io = null;
  const LAP = 4000; // một lượt diễn, khớp thời lượng trong css/tien-ich.css. Chỉ dừng ở cuối lượt, lúc hình đã về đúng bản vẽ đứng yên
  function play(x, n) { if (x.classList.contains("live")) return; x.classList.add("live"); const next = () => --n > 0 || (x.isConnected && x.closest(".ti").matches(":hover")) ? setTimeout(next, LAP) : x.classList.remove("live"); setTimeout(next, LAP) }
  function init() {
    clamp(); io?.disconnect(); // cảnh minh họa tự diễn hai lượt khi lướt tới, sau đó chỉ diễn lại khi rê chuột hoặc đi tới bằng bàn phím
    io = "IntersectionObserver" in window ? new IntersectionObserver(E => E.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); play(e.target, 2) } }), { threshold: .6 }) : null;
    document.querySelectorAll(".tisc").forEach(x => { io?.observe(x); const c = x.closest(".ti"); c.onpointerenter = e => { if (e.pointerType === "mouse") play(x, 1) }; c.addEventListener("focusin", () => play(x, 1)) });
    const q = $("#tiq"); if (!q) return; let c = "", o = false;
    const go = () => { const t = fold(q.value.trim()); let n = 0; document.querySelectorAll("#tig .ti").forEach(x => { const v = (!c || x.dataset.c === c) && (!o || x.dataset.o === "1") && (!t || fold(x.dataset.q).includes(t)); x.hidden = !v; if (v) n++ }); $("#ti0").hidden = n > 0; document.querySelectorAll("#tig .ti-group").forEach(g => { const k = g.querySelectorAll(".ti:not([hidden])").length; g.hidden = !k; g.querySelector("h3 small").textContent = k }); clamp() };
    q.oninput = go; $("#tibar").onclick = e => { const b = e.target.closest(".fpc"); if (!b) return; c = b.dataset.tc || ""; o = !!b.dataset.to; document.querySelectorAll("#tibar .fpc").forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", String(x === b)) }); go() };
  }
  window.KTI = { page, init, card, how, guide };
})();
