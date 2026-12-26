/* Kenrori: Công cụ (#cong-cu). Trang chung và các công cụ chạy ngay trên máy người dùng.
   window.KTOOLS = { mount(el, id), leave(), send(id, files) }
   - Phóng to ảnh: giao diện và AI lấy từ kho Kenrori-Upscaler (KUpscaler.mount), trang này chỉ gắn vào.
   - Nén và đổi định dạng ảnh: viết ngay trong tệp này.
   - Chèn chữ vào ảnh: js/chen-chu.js, chỉ tải khi mở. Ảnh trong bộ đang dịch được gửi qua window.KTPASS (js/dich.js).
   - Dịch truyện: trang riêng #dich (js/dich.js, js/translator.js), ở đây chỉ có ô giới thiệu và lối "Dịch tiếp".
   - Sửa văn phong truyện convert: cũng ở trang dịch (#dich/convert, js/convert.js), ở đây chỉ nhận file rồi chuyển qua window.KTPASS.
   Thêm công cụ mới: thêm một mục vào T và một hàm mount trả về { open(files), dispose() }. */
(() => {
  const KUP = "https://kenrori.github.io/Kenrori-Upscaler/";
  const S = {
    up: '<path d="M4 14v6h6M20 10V4h-6M20 4l-7 7M4 20l7-7"/>', zip: '<path d="M4 9h6V3M20 15h-6v6M10 9 3 2M14 15l7 7"/>', trans: I.trans, img: I.img, x: '<path d="M6 6l12 12M18 6 6 18"/>', dl: I.dl, plus: I.plus, eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'
  };
  // Nhân vật trong tranh là Seirin, dùng thẳng ảnh gốc của bộ kit (docs/SEIRIN_CANON.md). "phong-truoc" là ảnh đó thu nhỏ còn 72 điểm ảnh
  const IMG = "img/cong-cu/", SE = "img/seirin/seirin-";
  const T = [
    { id: "phong-anh", t: "Phóng to ảnh", icon: S.up, pick: "Chọn ảnh", art: `<span class="bc-a up" aria-hidden="true"><img src="${SE}idle.webp" alt="" width="362" height="362"><img src="${IMG}phong-truoc.webp" alt="" width="72" height="72"><i></i></span>`, mount: mUp },
    { id: "nen-anh", t: "Nén và đổi định dạng ảnh", icon: S.zip, pick: "Chọn ảnh", many: true, art: `<span class="bc-a zip" aria-hidden="true">${["PNG", "JPG", "WebP"].map(n => `<span><img src="${SE}happy.webp" alt="" width="362" height="362"><b>${n}</b></span>`).join("")}</span>`, mount: mZip },
    { id: "chen-chu", t: "Chèn chữ vào ảnh", icon: '<path d="M5 7V4.5h14V7M12 4.5v15M9 19.5h6"/>', pick: "Chọn ảnh", art: `<span class="bc-a pen" aria-hidden="true"><img src="${SE}reading.webp" alt="" width="362" height="362"><i lang="ja">星の図書館</i><b>Thư viện<br>tinh tú</b></span>`, mount: mPen }
  ];
  // Cuốn sách mở: trang gốc viết dọc như sách Nhật, trang dịch hiện dần từng câu (câu mẫu tự viết)
  const PAIR = [["雨が降っていた。", "Trời đang mưa."], ["アリスは傘を閉じて、<br>静かにドアを開けた。", "Alice gập ô lại, khẽ khàng mở cửa."], ["「ただいま」", "“Em về rồi đây.”"]];
  // Bướm phát sáng, cùng họa tiết với nắp máy của Seirin
  const FLY = [1, 2, 3].map(n => `<svg class="bc-fly f${n}" viewBox="-20 -16 40 32" aria-hidden="true">${["", ' transform="scale(-1 1)"'].map(t => `<g${t}><g class="w"><path d="M1-1C4-14 16-17 18-10 19-4 10 1 1 1Z"/><path d="M1 1C9 1 14 5 11 10 8 14 2 9 1 2Z"/></g></g>`).join("")}<path class="b" d="M0-5V6"/></svg>`).join("");
  // Bộ đang dịch dở trên máy này, để quay lại làm tiếp bằng một lần bấm
  function doing() { try { const S = window.K26?.store || localStorage, a = JSON.parse(S.getItem("kd_pjs") || "[]"), p = a.find(x => x.id === S.getItem("kd_pj")); return p && p.t ? p : null } catch (e) { return null } }
  // Câu mẫu tự viết: trên là câu convert, dưới là câu đã viết lại
  const RAW = ["một cái thân mặc thanh sắc váy dài đích thiếu nữ đi đến.", "Một thiếu nữ mặc váy xanh bước vào."];
  let cur = null, pass = null, seq = 0, watch = 0;
  let cssP = null, cssOk = false; const css = () => cssP ??= new Promise(ok => { const l = document.createElement("link"); l.id = "ktcss"; l.rel = "stylesheet"; l.href = "css/cong-cu.css" + (VER ? "?v=" + VER : ""); l.onload = l.onerror = () => { cssOk = true; ok() }; document.head.appendChild(l) });
  const size = b => b < 1000 ? b + " B" : b < 1e6 ? Math.round(b / 1e3).toLocaleString("vi-VN") + " KB" : (b / 1e6).toFixed(b < 1e7 ? 2 : 1).replace(".", ",") + " MB";
  const saveBlob = (b, n) => { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = n; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000) };

  function leave() { seq++; clearInterval(watch); window.SEI?.task("anh"); const c = cur; cur = null; try { c?.dispose() } catch (e) { } }
  function send(id, files) { pass = { id, files }; location.hash = "#cong-cu/" + id }
  // Lần đầu chờ có kiểu dáng rồi mới vẽ, để các ô không nhảy chỗ
  function mount(el, id) {
    if (!cssOk) { const my = ++seq; css().then(() => { if (my === seq && el.isConnected) mount(el, id) }); return }
    leave(); const t = T.find(x => x.id === id);
    if (!t) {
      const p = doing(); document.title = "Công cụ | Kenrori";
      el.innerHTML = `<header class="bc-h"><h1>Công cụ</h1></header>
<div class="bc-g"><article class="bc-c big"><div class="bc-t"><h2><a href="#dich"><i class="bc-k">${ic(S.trans)}</i>Dịch truyện</a></h2>
${p ? `<p class="bc-go2"><b>${esc(p.name)}</b><span>${+p.d || 0}/${+p.t} chương</span><progress max="${+p.t}" value="${+p.d || 0}" aria-label="Tiến độ dịch"></progress></p>` : ""}<span class="btn pri" aria-hidden="true">${ic(I.play)}${p ? "Dịch tiếp" : "Bắt đầu dịch"}</span></div>
<img class="bc-ki" src="${SE}typing.webp" alt="" width="362" height="362">
<div class="bc-a tr" aria-hidden="true"><div lang="ja">${PAIR.map(x => `<span>${x[0]}</span>`).join("")}</div><div>${PAIR.map(x => `<span>${x[1]}</span>`).join("")}</div></div>${FLY}</article>
<article class="bc-c wide"><img class="bc-kv" src="${SE}thinking.webp" alt="" width="362" height="362"><div class="bc-t"><h2><a href="#dich/convert"><i class="bc-k">${ic('<path d="M4 6h9M4 11h6M4 16h5"/><path d="M12 20h3.5L21 14.5 17.5 11 12 16.5z"/>')}</i>Sửa văn phong truyện convert</a></h2><label class="btn">${ic('<path d="M13 3.5H6.5A1.5 1.5 0 0 0 5 5v14a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19V9.5zM13 3.5v6h6"/>')}Chọn file<input type="file" accept=".txt,.epub,.docx,text/plain,application/epub+zip" aria-label="Chọn file truyện convert để sửa văn phong"></label></div>
<div class="bc-cv" aria-hidden="true"><s>${RAW[0]}</s><b>${RAW[1]}</b></div></article>
${T.map(x => `<article class="bc-c" data-id="${x.id}">${x.art}<div class="bc-t"><h2><a href="#cong-cu/${x.id}"><i class="bc-k">${ic(x.icon)}</i>${x.t}</a></h2><label class="btn">${ic(S.img)}${x.pick}<input type="file" accept="image/png,image/jpeg,image/webp"${x.many ? " multiple" : ""} aria-label="${x.pick} để ${x.id === "chen-chu" ? "chèn chữ" : x.many ? "nén" : "phóng to"}"></label></div></article>`).join("")}</div>
<a class="bc-m" href="#tien-ich"><i class="bc-k">${ic(I.spark)}</i><b>Tiện ích</b>${ic('<path d="m9 6 6 6-6 6"/>')}</a>`;
      // Chọn hoặc thả ảnh ngay tại đây là vào thẳng công cụ, khỏi mở trang rồi mới chọn
      el.querySelectorAll("[data-id]").forEach(c => {
        const go = F => { const L = [...F].filter(f => /^image\//.test(f.type)); if (L.length) send(c.dataset.id, L); else toast("Hãy chọn tệp ảnh PNG, JPG hoặc WebP.") }, files = e => [...(e.dataTransfer?.types || [])].includes("Files");
        c.querySelector("input").onchange = e => { if (e.target.files.length) go(e.target.files) };
        c.ondragover = e => { if (files(e)) { e.preventDefault(); c.classList.add("over") } }; c.ondragleave = e => { if (!c.contains(e.relatedTarget)) c.classList.remove("over") }; c.ondrop = e => { c.classList.remove("over"); if (files(e)) { e.preventDefault(); go(e.dataTransfer.files) } };
      });
      { const c = el.querySelector(".wide"), files = e => [...(e.dataTransfer?.types || [])].includes("Files"), go = f => { if (!f) return; if (!/\.(txt|epub|docx)$/i.test(f.name)) return toast("Hãy chọn file .txt, .epub hoặc .docx."); window.KTPASS = { id: "dich", file: f }; location.hash = "#dich/convert" };
        c.querySelector("input").onchange = e => go(e.target.files[0]);
        c.ondragover = e => { if (files(e)) { e.preventDefault(); c.classList.add("over") } }; c.ondragleave = e => { if (!c.contains(e.relatedTarget)) c.classList.remove("over") }; c.ondrop = e => { c.classList.remove("over"); if (files(e)) { e.preventDefault(); go(e.dataTransfer.files[0]) } } }
      return;
    }
    document.title = `${t.t} | Kenrori`;
    el.innerHTML = `<header class="bc-h"><a class="bc-b" href="#cong-cu">${ic(I.prev)}Công cụ</a><h1>${t.t}</h1></header><div class="bc-w"></div>`;
    const k = window.KTPASS, p = pass && pass.id === id ? pass.files : null; pass = null; window.KTPASS = null; if (k?.id === id && k.book) { const b = el.querySelector(".bc-b"); b.href = "#dich"; b.lastChild.textContent = "Dịch truyện" } t.mount(el.querySelector(".bc-w"), p, ++seq, k?.id === id ? k.book : null);
  }

  /* ---------- Phóng to ảnh ---------- */
  let upP = null;
  const loadUp = () => upP ??= new Promise((ok, no) => {
    const l = document.createElement("link"); l.rel = "stylesheet"; l.href = KUP + "ui.css"; document.head.appendChild(l);
    const js = f => new Promise((a, b) => { const s = document.createElement("script"); s.src = KUP + f; s.onload = a; s.onerror = () => { s.remove(); b(new Error(f)) }; document.body.appendChild(s) });
    js("engine.js").then(() => js("ui.js")).then(() => window.KUpscaler ? ok() : no(new Error("ui.js"))).catch(no);
  }).catch(e => { upP = null; throw e });
  async function mUp(el, files, my) {
    el.innerHTML = '<p class="empty">Đang mở công cụ phóng ảnh...</p>';
    try { await loadUp(); if (my !== seq) return; el.replaceChildren(); cur = KUpscaler.mount(el, { base: KUP, sendLabel: "Nén ảnh này cho nhẹ", onSend: (b, n) => send("nen-anh", [new File([b], n, { type: b.type })]) }); if (files?.[0]) cur.open(files[0]); const tool = cur; let was = false; watch = setInterval(() => { const on = !!tool.busy?.(); if (on !== was) { was = on; window.SEI?.task("anh", on ? "thinking" : "") } }, 400) }
    catch (e) { if (my !== seq) return; el.innerHTML = '<div class="bc-e"><b>Chưa mở được công cụ phóng ảnh</b><p>Có thể mạng đang chập chờn hoặc công cụ đang được cập nhật.</p><button type="button" class="btn">Thử lại</button></div>'; el.querySelector("button").onclick = () => mUp(el, files, my) }
  }

  /* ---------- Chèn chữ vào ảnh ---------- */
  async function mPen(el, files, my, book) {
    el.innerHTML = '<p class="empty">Đang mở công cụ chèn chữ...</p>';
    try { if (!document.getElementById("kccss")) { const l = document.createElement("link"); l.id = "kccss"; l.rel = "stylesheet"; l.href = "css/chen-chu.css" + (VER ? "?v=" + VER : ""); await new Promise((ok, no) => { l.onload = ok; l.onerror = () => { l.remove(); no(new Error("css")) }; document.head.appendChild(l) }) } if (!window.KCHU) await loadJs("js/chen-chu.js"); if (my !== seq) return; el.replaceChildren(); cur = KCHU.mount(el, files, book, { send }) }
    catch (e) { if (my !== seq) return; el.innerHTML = '<div class="bc-e"><b>Chưa mở được công cụ chèn chữ</b><p>Kiểm tra mạng rồi thử lại.</p><button type="button" class="btn">Thử lại</button></div>'; el.querySelector("button").onclick = () => mPen(el, files, my, book) }
  }

  /* ---------- Nén và đổi định dạng ảnh ---------- */
  const EXT = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" }, MAXN = 100, MAXPX = 60e6;
  let webpOk = null;
  const canWebp = () => webpOk ??= new Promise(r => { const c = document.createElement("canvas"); c.width = c.height = 1; c.toBlob(b => r(!!b && b.type === "image/webp"), "image/webp", .8) });
  // Thu nhỏ dần từng nửa để ảnh không bị răng cưa
  function shrink(src, w, h) {
    let cv = src, cw = src.width, ch = src.height;
    while (cw / 2 > w) { const n = document.createElement("canvas"); n.width = Math.round(cw / 2); n.height = Math.round(ch / 2); const x = n.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(cv, 0, 0, n.width, n.height); cv = n; cw = n.width; ch = n.height }
    const o = document.createElement("canvas"); o.width = w; o.height = h; return [o, cv];
  }
  function mZip(el, files) {
    let L = [], run = 0, dead = false, tm = 0, drag = 0; const O = { f: "image/webp", q: 82, m: 0, ...(() => { try { return JSON.parse(ls.get("ktzip") || "{}") } catch (e) { return {} } })() };
    el.innerHTML = `<div class="bc-z"><div class="ktzl"><label class="bc-d" tabindex="0">${ic(S.img)}<b>Chọn ảnh cần nén</b><span>Chọn nhiều ảnh, thả vào đây hoặc dán bằng Ctrl+V. Tối đa ${MAXN} ảnh.</span><input type="file" accept="image/png,image/jpeg,image/webp,image/avif,image/bmp" multiple></label><p class="bc-x" role="alert" hidden></p><ul class="bc-l"></ul></div>
<div class="bc-s"><fieldset><legend>Định dạng</legend><div class="bc-seg" role="radiogroup" aria-label="Định dạng">${[["image/webp", "WebP"], ["image/jpeg", "JPG"], ["image/png", "PNG"], ["", "Như gốc"]].map(([v, l]) => `<button type="button" role="radio" data-f="${v}">${l}</button>`).join("")}</div><small class="bc-n"></small></fieldset>
<div class="bc-q"><label for="kt_q">Chất lượng <b></b></label><input id="kt_q" type="range" min="30" max="100" step="1"><span><i>Nhẹ hơn</i><i>Đẹp hơn</i></span></div>
<div><label for="kt_m">Kích thước</label><select id="kt_m"><option value="0">Giữ nguyên</option>${[2560, 2048, 1600, 1280, 1000, 800].map(n => `<option value="${n}">Cạnh dài tối đa ${n} px</option>`).join("")}</select></div>
<div class="bc-sum" role="status" aria-live="polite">Chưa có ảnh nào.</div><button type="button" class="btn pri bc-go" disabled>${ic(S.dl)}<span>Tải ảnh</span></button><button type="button" class="lnk bc-clr" hidden>Bỏ hết ảnh</button><p class="mu bc-p">Ảnh nén lại không còn thông tin vị trí, máy chụp kèm theo. Ảnh được giữ bản gốc thì còn nguyên.</p></div></div>`;
    const q = s => el.querySelector(s), ul = q(".bc-l"), inp = q(".bc-d input"), warn = m => { const x = q(".bc-x"); x.textContent = m || ""; x.hidden = !m };
    const NOTE = { "image/webp": "Nhẹ nhất, hợp để đăng web. Giữ được nền trong suốt.", "image/jpeg": "Mở được ở mọi nơi. Nền trong suốt sẽ thành nền trắng.", "image/png": "Không mất chi tiết nhưng thường nặng.", "": "Mỗi ảnh giữ định dạng cũ, chỉ làm nhẹ đi." };
    const paint = () => {
      el.querySelectorAll("[data-f]").forEach(b => b.setAttribute("aria-checked", b.dataset.f === O.f)); q(".bc-n").textContent = NOTE[O.f]; q(".bc-q").hidden = O.f === "image/png"; q("#kt_q").value = O.q; q(".bc-q b").textContent = O.q; q("#kt_m").value = O.m;
      const ok = L.filter(x => x.out), a = ok.reduce((n, x) => n + x.file.size, 0), b = ok.reduce((n, x) => n + x.out.size, 0), wait = L.some(x => !x.out && !x.err), pc = a ? Math.round((1 - b / a) * 100) : 0;
      q(".bc-sum").innerHTML = !L.length ? "Chưa có ảnh nào." : wait ? `Đang nén ${ok.length} / ${L.length} ảnh...` : ok.length ? `<b>${size(a)} còn ${size(b)}</b>${pc > 0 ? `Nhẹ đi ${pc}%` : "Không nhẹ hơn bản gốc"}` : "Không nén được ảnh nào.";
      const g = q(".bc-go"); g.disabled = wait || !ok.length; g.querySelector("span").textContent = ok.length > 1 ? `Tải ${ok.length} ảnh (ZIP)` : "Tải ảnh"; q(".bc-clr").hidden = !L.length; q(".bc-d").classList.toggle("sm", !!L.length);
    };
    const row = x => { const d = x.out ? Math.round((1 - x.out.size / x.file.size) * 100) : 0; x.li.innerHTML = `<img src="${x.url}" alt=""><span class="bc-r"><b title="${esc(x.file.name)}">${esc(x.name || x.file.name)}</b><small>${x.err ? `<em class="bad">${esc(x.err)}</em>` : x.out ? `${x.w} × ${x.h}, ${size(x.file.size)} → <b>${size(x.out.size)}</b> <em class="${d > 0 ? "ok" : ""}">${x.kept ? "giữ bản gốc vì đã nhẹ" : d > 0 ? `nhẹ đi ${d}%` : `nặng thêm ${-d}%`}</em>` : `${size(x.file.size)}, đang nén...`}</small></span><span class="bc-ra">${x.out ? `<a class="bc-i" href="${x.ou}" target="_blank" rel="noopener" title="Xem ảnh" aria-label="Xem ${esc(x.name)}">${ic(S.eye)}</a><button type="button" class="bc-i" data-a="up" title="Phóng to ảnh này" aria-label="Phóng to ${esc(x.name)}">${ic(S.up)}</button><button type="button" class="bc-i" data-a="dl" title="Tải ảnh này" aria-label="Tải ${esc(x.name)}">${ic(S.dl)}</button>` : ""}<button type="button" class="bc-i" data-a="rm" title="Bỏ ảnh này" aria-label="Bỏ ${esc(x.file.name)}">${ic(S.x)}</button></span>` };
    const drop = x => { URL.revokeObjectURL(x.url); if (x.ou) URL.revokeObjectURL(x.ou) };
    async function one(x) {
      const type = O.f || (EXT[x.file.type] ? x.file.type : "image/png"), bm = await createImageBitmap(x.file);
      try {
        if (bm.width * bm.height > MAXPX) throw new Error("Ảnh quá lớn, tối đa 60 triệu điểm ảnh");
        const k = O.m ? Math.min(1, O.m / Math.max(bm.width, bm.height)) : 1, w = Math.max(1, Math.round(bm.width * k)), h = Math.max(1, Math.round(bm.height * k)), [cv, src] = shrink(bm, w, h), c = cv.getContext("2d");
        if (type === "image/jpeg") { c.fillStyle = "#fff"; c.fillRect(0, 0, w, h) } c.imageSmoothingQuality = "high"; c.drawImage(src, 0, 0, w, h);
        const b = await new Promise(r => cv.toBlob(r, type, type === "image/png" ? undefined : O.q / 100)); cv.width = cv.height = 0;
        if (!b || b.type !== type) throw new Error("Trình duyệt không xuất được định dạng này");
        const kept = b.size >= x.file.size && k === 1 && type === x.file.type; // nén ra nặng hơn thì giữ nguyên tệp gốc
        return { out: kept ? x.file : b, w, h, kept, name: x.file.name.replace(/\.[a-z0-9]{2,5}$/i, "") + "." + EXT[type] };
      } finally { bm.close() }
    }
    async function go() {
      const my = ++run; if (L.length) window.SEI?.task("anh", "thinking"); L.forEach(x => { x.out = x.err = null; if (x.ou) { URL.revokeObjectURL(x.ou); x.ou = "" } row(x) }); paint();
      for (const x of L.slice()) { if (!L.includes(x)) continue; let r; try { r = await one(x) } catch (e) { r = { err: /decod|source|image/i.test(e.message) ? "Không mở được ảnh này" : e.message } } if (my !== run || dead) return; if (!L.includes(x)) continue; Object.assign(x, r); if (x.out) x.ou = URL.createObjectURL(x.out); row(x); paint() }
      window.SEI?.task("anh"); if (L.length) window.SEI?.flash(L.some(x => x.out) ? "happy" : "error");
    }
    const soon = () => { clearTimeout(tm); run++; tm = setTimeout(go, 220) };
    function add(F) {
      const A = [...F], G = A.filter(f => /^image\/(png|jpe?g|webp|avif|bmp)$/.test(f.type)), room = MAXN - L.length; if (!A.length) return;
      warn(G.length < A.length ? `Bỏ qua ${A.length - G.length} tệp không phải ảnh PNG, JPG, WebP.` : G.length > room ? `Chỉ nhận tối đa ${MAXN} ảnh một lần.` : "");
      G.slice(0, room).forEach(file => { const x = { file, url: URL.createObjectURL(file), li: document.createElement("li") }; x.li._x = x; L.push(x); ul.appendChild(x.li) }); if (G.length) soon(); L.forEach(x => x.out || row(x)); paint();
    }
    const keep = () => ls.set("ktzip", JSON.stringify(O));
    inp.onchange = () => { add(inp.files); inp.value = "" }; q(".bc-d").onkeydown = e => { if ((e.key === "Enter" || e.key === " ") && e.target === e.currentTarget) { e.preventDefault(); inp.click() } };
    el.onclick = e => {
      const f = e.target.closest("[data-f]"); if (f && !f.disabled) { O.f = f.dataset.f; keep(); paint(); if (L.length) soon(); return }
      const a = e.target.closest("[data-a]"), x = a && a.closest("li")?._x; if (!x) return;
      if (a.dataset.a === "rm") { L = L.filter(y => y !== x); drop(x); x.li.remove(); paint() } else if (a.dataset.a === "dl") saveBlob(x.out, x.name); else if (a.dataset.a === "up") send("phong-anh", [new File([x.out], x.name, { type: x.out.type })]);
    };
    q(".bc-seg").onkeydown = e => { const B = [...el.querySelectorAll("[data-f]:not(:disabled)")], i = B.indexOf(document.activeElement), d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d || i < 0) return; e.preventDefault(); const b = B[(i + d + B.length) % B.length]; b.focus(); b.click() };
    q("#kt_q").oninput = e => { O.q = +e.target.value; keep(); q(".bc-q b").textContent = O.q; if (L.length) soon() }; q("#kt_m").onchange = e => { O.m = +e.target.value; keep(); if (L.length) soon() };
    q(".bc-clr").onclick = () => { run++; clearTimeout(tm); L.forEach(drop); L = []; ul.replaceChildren(); warn(""); paint() };
    q(".bc-go").onclick = async e => {
      const ok = L.filter(x => x.out); if (ok.length === 1) return saveBlob(ok[0].out, ok[0].name); const b = e.currentTarget; b.disabled = true; b.querySelector("span").textContent = "Đang gói ZIP...";
      try { if (!window.KEPUB?.zip) await loadJs("js/epub.js"); const used = new Set(), F = []; for (const x of ok) { let n = x.name, i = 2; while (used.has(n.toLowerCase())) n = x.name.replace(/(\.[a-z]+)$/, ` (${i++})$1`); used.add(n.toLowerCase()); F.push({ name: n, data: new Uint8Array(await x.out.arrayBuffer()), store: true }) } saveBlob(new Blob([await KEPUB.zip(F)], { type: "application/zip" }), "kenrori-anh.zip") } catch (x) { warn("Không gói được ZIP, có thể do thiếu bộ nhớ. Hãy tải từng ảnh.") } paint();
    };
    const has = e => [...(e.dataTransfer?.types || [])].includes("Files"), over = e => { if (has(e)) { e.preventDefault(); q(".bc-d").classList.add("over") } }, out = e => { if (!e.relatedTarget) q(".bc-d").classList.remove("over") }, dp = e => { q(".bc-d").classList.remove("over"); if (e.dataTransfer?.files?.length) { e.preventDefault(); add(e.dataTransfer.files) } }, ps = e => { if (/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName) && document.activeElement.type !== "range") return; const F = [...(e.clipboardData?.files || [])]; if (F.length) { e.preventDefault(); add(F) } };
    addEventListener("dragover", over); addEventListener("dragleave", out); addEventListener("drop", dp); addEventListener("paste", ps);
    cur = { dispose() { dead = true; run++; clearTimeout(tm); L.forEach(drop); L = []; removeEventListener("dragover", over); removeEventListener("dragleave", out); removeEventListener("drop", dp); removeEventListener("paste", ps) } };
    canWebp().then(ok => { if (ok || dead) return; const b = q('[data-f="image/webp"]'); b.disabled = true; b.title = "Trình duyệt này chưa xuất được WebP"; if (O.f === "image/webp") { O.f = "image/jpeg"; paint(); if (L.length) soon() } });
    paint(); if (files) add(files);
  }
  window.KTOOLS = { mount, leave, send };
})();
