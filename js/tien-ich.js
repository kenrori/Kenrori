/* Kenrori: trang Tiện ích (#tien-ich). Tải khi mở trang này hoặc khi ô tìm kiếm ra tiện ích (loadTi trong js/app.js).
   window.KTI = { page(), init(), card(d), how(i), guide(chữ), intro(chữ) }
   - Giới thiệu: intro() đọc ô Mô tả thành câu mở đầu, danh sách việc làm được, phím tắt và các nhóm như "Xuất ra: EPUB, PDF".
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
  const COPY = '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>';
  const glyph = d => { const t = fold([d.title, d.cat, d.desc].join(" ")); return /\bcopy\b|sao chep|boi den/.test(t) ? COPY : /\bepub\b|novel|\bsach\b|ebook|tai truyen/.test(t) ? I.book : /\bgames?\b|\bgbf\b|granblue|\braid\b/.test(t) ? I.game : /\bdich\b|translat|\bocr\b/.test(t) ? I.trans : /\banh\b|image|photo/.test(t) ? I.img : I.tool };
  const icon = d => { const c = own(d) && !web(d) ? ic(glyph(d)) : esc([...d.title][0] || "?"); return d.icon ? `<img src="${esc(d.icon)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.nextElementSibling.hidden=false;this.remove()"><span hidden>${c}</span>` : c };
  const tile = d => `<span class="tiic${own(d) && !web(d) && !d.icon ? " tiig" : ""}" style="--h:${hue(d.title)}">${icon(d)}</span>`;
  const blocks = L => L.map(b => b.list ? `<ul>${b.list.map(x => `<li>${inl(x)}</li>`).join("")}</ul>` : `<p>${inl(b)}</p>`).join("");
  function how(i) {
    const d = DATA.projects[i]; if (!d || !d.howto) return; const G = guide(d.howto), N = G.steps.length, key = "tih:" + d.title; let on = new Set();
    try { const v = JSON.parse(ls.get(key) || "null"); if (v && v.n === N) on = new Set(v.d.filter(x => x >= 0 && x < N)) } catch (e) {} // hướng dẫn đổi số bước thì làm lại từ đầu
    const mins = G.steps.map(s => TIME.exec(s.note)).filter(Boolean), sum = mins.reduce((a, m) => a + +(m[2] || m[1]), 0);
    let g = $("#tidlg"); if (!g) { g = document.createElement("dialog"); g.id = "tidlg"; g.className = "tidlg"; g.setAttribute("aria-labelledby", "tidn"); document.body.appendChild(g) }
    g.innerHTML = `<div class="thh">${tile(d)}<div><h2 id="tidn" tabindex="-1" autofocus>${esc(d.title)}</h2><p>Hướng dẫn${N ? ` ${N} bước${sum && mins.length * 2 >= N ? `, khoảng ${sum} phút` : ""}` : ""}</p></div><button type="button" class="thx" data-h="x" aria-label="Đóng">${ic(X)}</button></div>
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

  /* ---------- Loại mục và hình đại diện ---------- */
  const fold = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
  const own = d => d.own ?? !d.cat, cat = d => d.cat || d.type || "Khác"; // mục cũ (thời còn là "Dự án") là đồ Kenrori tự làm
  const web = d => d.kind === "website" || (!d.kind && /^(trang web|website)$/i.test(cat(d)));

  /* ---------- Thẻ ---------- */
  const okLinks = d => (d.links || []).filter(l => /^https?:\/\//i.test(l.url) && host(l.url));
  const label = l => /^(tool|link|web|script|trang|here|ở đây)$/i.test(l.label.trim()) ? (/greasyfork\.org|\.user\.js/i.test(l.url) ? "Cài từ " : "Mở ") + site(l.url) : l.label; // "Tool" không cho biết bấm vào sẽ được gì
  const isMonkey = l => /tampermonkey|violentmonkey|greasemonkey/i.test(l.label + " " + l.url);

  /* Đọc ô Mô tả. Mỗi ý một dòng là đẹp nhất, chữ viết liền một khối thì tách theo câu:
       Copy được chữ trên những trang khóa chuột phải.     -> câu mở đầu
       - Lọc bỏ chữ rác ẩn khi copy                        -> việc làm được
       Alt+C: copy phần bôi đen                            -> phím tắt
       Xuất ra: EPUB, Word, PDF                            -> nhóm thẻ nhỏ */
  const KEYL = /^((?:(?:Ctrl|Alt|Shift|Cmd|Win)\s?\+\s?)+(?:Enter|Space|Tab|Esc|F\d{1,2}|[A-Z0-9])|F\d{1,2})\s*:\s*(.+)$/, dot = t => t.replace(/\.$/, "");
  function intro(src) {
    const D = { lead: "", list: [], keys: [], tags: [], rest: [] }, P = [];
    for (const raw of String(src || "").normalize("NFC").replace(/\r/g, "").split("\n")) {
      const l = raw.trim(), b = /^[-*•+]\s+(.+)$/.exec(l); if (!l) continue; if (b) { D.list.push(cap(dot(b[1]))); continue }
      for (const c of l.replace(/([.!?…])\s+(?=\p{Lu})/gu, "$1\n").split("\n")) { let m;
        if ((m = KEYL.exec(c))) { D.keys.push({ k: m[1].replace(/\s/g, ""), t: cap(dot(m[2])) }); continue }
        if ((m = /^(\p{Lu}[^:.,]{1,23}):\s+([^:]+)$/u.exec(c))) { const T = dot(m[2]).split(/\s*[,;]\s*/).filter(Boolean); if (T.length > 1 && T.every(x => x.length <= 26)) { D.tags.push({ h: m[1], t: T }); continue } }
        D.lead ? P.push(c) : D.lead = cap(c) }
    }
    if (P.length && P.length < 5 && P.every(x => x.length <= 120)) D.list.unshift(...P.map(x => cap(dot(x)))); else D.rest = P; // vài câu ngắn thành danh sách, văn dài giữ nguyên đoạn
    return D;
  }
  const more = (h, why) => `${h ? `<div class="tid md">${h}</div><button type="button" class="lnk timore" hidden>Xem thêm</button>` : ""}${why ? `<div class="tiw md"><b>Vì sao nên dùng:</b> ${md(why)}</div>` : ""}`;
  function card(d) {
    if (web(d) && okLinks(d).length) return siteCard(d);
    const o = own(d), P = d.plat || [], A = okLinks(d), need = A.length > 1 ? A.filter(isMonkey) : [], go = A.filter(l => !need.includes(l)), n = DATA.projects.indexOf(d), D = intro(d.desc);
    const info = [cat(d), (d.price || "").toLowerCase()].filter(Boolean).join(", ") + (P.length ? `, chạy trên ${P.join(", ")}` : "");
    const head = `<div class="tih">${tile(d)}<div class="tin"><h4>${esc(d.title)}</h4><p class="tim">${esc(info)}</p></div></div>${more(D.lead ? `<p>${inl(D.lead)}</p>${D.rest.length ? `<p>${inl(D.rest.join(" "))}</p>` : ""}` : "", d.why)}`;
    const det = (D.list.length ? `<ul class="til">${D.list.map(x => `<li>${ic(I.check)}<span class="md">${inl(x)}</span></li>`).join("")}</ul>` : "")
      + (D.keys.length ? `<dl class="tik-k">${D.keys.map(x => `<div><dt>${x.k.split("+").map(k => `<kbd>${esc(k)}</kbd>`).join("+")}</dt><dd>${inl(x.t)}</dd></div>`).join("")}</dl>` : "")
      + D.tags.map(g => `<div class="tit"><b>${esc(g.h)}</b><ul>${g.t.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>`).join("");
    const foot = (go.length || d.howto ? `<div class="acts">${go.map((l, j) => `<a class="btn${j ? "" : " pri"}" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(label(l))}</a>`).join("")}${d.howto ? `<button type="button" class="btn tihow" onclick="KTI.how(${n})">Hướng dẫn</button>` : ""}</div>` : "")
      + (need.length ? `<p class="tinq">Cần cài trước: ${need.map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join(", ")}</p>` : "")
      + (o && (d.status || d.version || d.date) ? `<p class="tiv">${d.status ? `<span class="st ${STC(d.status)}">${esc(d.status)}</span>` : ""}${d.version ? `<span>Bản ${esc(d.version)}</span>` : ""}${d.date ? `<span>Cập nhật ${fmtD(d.date)}</span>` : ""}</p>` : "");
    return `<article class="ti ${o ? "tik" : "tix"}${det ? "" : " tio"}" data-c="${esc(cat(d))}" data-o="${o ? 1 : 0}" data-q="${esc([d.title, cat(d), d.desc, d.why, ...P].join(" ").toLowerCase())}">${d.img ? `<img class="tiimg" src="${esc(d.img)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : ""}<div class="tia">${head}</div>${det ? `<div class="tie">${det}</div>` : ""}<div class="tif">${foot}</div></article>`;
  }
  function siteCard(d) {
    const A = okLinks(d), h = host(A[0].url);
    return `<article class="ti ti-site" data-c="${esc(cat(d))}" data-q="${esc([d.title, h, cat(d), d.desc, d.why, ...(d.tags || []), ...A.map(l => l.label)].join(" "))}" data-o="${+own(d)}">
    <a class="ti-visit" href="${esc(A[0].url)}" target="_blank" rel="noopener noreferrer">${tile(d)}<span class="ti-name"><strong>${esc(d.title)}</strong><small>${esc(h)}</small></span><span aria-hidden="true">↗</span></a>
    ${more(d.desc ? md(cap(d.desc)) : "", d.why)}${d.tags?.length ? `<p class="tipl">${d.tags.map(x => `<span>${esc(x)}</span>`).join("")}</p>` : ""}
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
  function init() {
    clamp();
    const q = $("#tiq"); if (!q) return; let c = "", o = false;
    const go = () => { const t = fold(q.value.trim()); let n = 0; document.querySelectorAll("#tig .ti").forEach(x => { const v = (!c || x.dataset.c === c) && (!o || x.dataset.o === "1") && (!t || fold(x.dataset.q).includes(t)); x.hidden = !v; if (v) n++ }); $("#ti0").hidden = n > 0; document.querySelectorAll("#tig .ti-group").forEach(g => { const k = g.querySelectorAll(".ti:not([hidden])").length; g.hidden = !k; g.querySelector("h3 small").textContent = k }); clamp() };
    q.oninput = go; $("#tibar").onclick = e => { const b = e.target.closest(".fpc"); if (!b) return; c = b.dataset.tc || ""; o = !!b.dataset.to; document.querySelectorAll("#tibar .fpc").forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", String(x === b)) }); go() };
  }
  window.KTI = { page, init, card, how, guide, intro };
})();
