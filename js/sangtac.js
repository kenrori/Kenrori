/* =====================================================================
   Kenrori: khu Sáng tác (tác giả tự đăng truyện), dùng Supabase.
   File này dùng chung các hàm của index.html ($, esc, app, sec, ic, I, ...).
   ===================================================================== */
(() => {
  const ST_ROUTES = ["sang-tac", "st", "tg", "viet", "kiem-duyet", "noi-quy", "blog"];
  const GENRES0 = ["Hành động", "Phiêu lưu", "Lãng mạn", "Học đường", "Fantasy", "Isekai", "Hài hước", "Kinh dị", "Slice of Life", "Drama", "Sci-fi", "Võ thuật", "Tu tiên", "Trinh thám", "Đời thường", "Bi kịch"];
  // Danh sách thể loại lấy từ sổ thể loại trong trang quản trị nếu có
  const GENRES = new Proxy([], { get: (t, k) => { const L = (() => { try { const R = (DATA.site.genres || []).filter(g => !g.hidden).map(g => g.name); return R.length ? R : GENRES0 } catch (e) { return GENRES0 } })(); const v = L[k]; return typeof v === "function" ? v.bind(L) : v } });
  const STS = { ongoing: ["Đang ra", "on"], completed: ["Hoàn thành", "done"], hiatus: ["Tạm ngưng", "pause"] };
  let WSEL = "id,title,summary,cover_url,genres,status,mature,updated_at,created_at,author_id,author:profiles(display_name),chapters(count)", FAN = false, NOTE = false; // NOTE: đã chạy sang-tac-them.sql (lời tác giả, thích chương) // FAN: máy chủ đã chạy dong-nhan.sql
  const PG = 24, MAXC = 120000;
  let sb = null, me = null, prof = null, initP = null;

  const cfg = () => { try { return (DATA.site && DATA.site.sb) || {} } catch (e) { return {} } };
  const sbOk = () => /^https:\/\//.test(cfg().url || "") && !!cfg().key;
  const enabled = () => { try { return sbOk() && DATA.site.st === true } catch (e) { return false } };
  // Tài khoản dùng chung cho khu Sáng tác và hệ thống Tu luyện
  const acct = () => { try { return sbOk() && (DATA.site.st === true || DATA.site.game === true) } catch (e) { return false } };
  const kauth = () => setTimeout(() => dispatchEvent(new CustomEvent("kauth")), 0);
  const isMod = () => !!(prof && !prof.banned && (prof.role === "mod" || prof.role === "admin"));
  const ss = { get: k => { try { return sessionStorage.getItem(k) } catch (e) {} }, set: (k, v) => { try { sessionStorage.setItem(k, v) } catch (e) {} }, del: k => { try { sessionStorage.removeItem(k) } catch (e) {} } };
  const day = t => lday(t);
  const stS = s => { const [l, c] = STS[s] || STS.ongoing; return `<span class="st ${c}">${l}</span>` };
  const cnt = w => (w.chapters && w.chapters[0] && w.chapters[0].count) || 0;
  const aName = w => (w.author && w.author.display_name) || "Tác giả";
  /* Ảnh minh họa trong chương: mỗi ảnh một dòng [img:đường-dẫn|chú thích]. Chỉ nhận ảnh tải lên kho ảnh Supabase của web. */
  const lines = t => String(t || "").normalize("NFC").split(/\n+/).map(x => x.trim()).filter(Boolean);
  const SBI = () => String(cfg().url || "").replace(/\/+$/, "") + "/storage/v1/object/public/covers/";
  const IMTOK = /^\[img:[^\]]*\]$/i, IMRE = /^\[img:\s*(https:\/\/[^\s|\]"'<>]+)\s*(?:\|\s*([^\]]*))?\]$/i;
  const imgOf = l => { const m = IMRE.exec(l); return m && m[1].startsWith(SBI()) && /\.(webp|jpe?g|png)$/i.test(m[1]) ? { u: m[1], c: (m[2] || "").trim() } : null };
  const imgsIn = t => lines(t).map(imgOf).filter(Boolean);
  const onlyImgs = t => { const L = lines(t); return L.length > 0 && L.every(imgOf) };
  const words = t => (lines(t).filter(l => !IMTOK.test(l)).join(" ").match(/\S+/g) || []).length;
  const paras = t => lines(t).map(x => `<p>${esc(x)}</p>`).join("");
  function rbody(t, prev) { // trả về { gal, html, n }; gal = chương chỉ có ảnh (hiện dạng lưới)
    const L = lines(t), IL = [];
    if (L.length && L.every(imgOf)) { const G = L.map(imgOf); window.RIMG = G.map(x => x.u); return { gal: true, n: G.length, html: G.map((x, j) => `<button class="gi" type="button" onclick="LBL=RIMG;lbShow(${j})" aria-label="Xem ảnh ${j + 1}"><img src="${esc(x.u)}" alt="${esc(x.c || "Ảnh minh họa " + (j + 1))}" loading="lazy"></button>`).join("") } }
    const html = L.map(l => { const m = imgOf(l); if (!m) return IMTOK.test(l) ? (prev ? '<p class="stbadimg">Ảnh này không hiện được: chỉ dùng ảnh tải lên bằng nút "Chèn ảnh minh họa".</p>' : "") : `<p>${esc(l)}</p>`; IL.push(m.u); return `<figure class="rimg"><button type="button" onclick="LBL=RIMG;lbShow(${IL.length - 1})" aria-label="Phóng to ảnh minh họa"><img src="${esc(m.u)}" alt="${esc(m.c || "Ảnh minh họa")}" loading="lazy"></button>${m.c ? `<figcaption>${esc(m.c)}</figcaption>` : ""}</figure>` }).join("");
    window.RIMG = IL; return { gal: false, n: IL.length, html };
  }
  const isCover = u => /^https:\/\//.test(u || "");
  const avHtml = (p, cls = "") => `<span class="avs ${cls}" style="--h:${hue((p && p.display_name) || "?")}" aria-hidden="true">${p && isCover(p.avatar_url) ? `<img src="${esc(p.avatar_url)}" alt="" loading="lazy">` : esc([...((p && p.display_name) || "?")][0] || "?")}</span>`;
  const LINKT = [["facebook", "Facebook"], ["discord", "Discord"], ["x", "X (Twitter)"], ["youtube", "YouTube"], ["tiktok", "TikTok"], ["web", "Trang web"], ["khac", "Khác"]];
  const linksOf = p => (Array.isArray(p && p.links) ? p.links : []).filter(l => l && /^https:\/\/[^\s"<>]{3,300}$/.test(l.u || ""));
  const linkLabel = l => (LINKT.find(x => x[0] === l.k) || [])[1] || l.t || "Liên kết";
  async function shrinkImg(f, w, h) { // cắt giữa theo tỉ lệ w:h rồi thu nhỏ
    const bm = await createImageBitmap(f), r = w / h, sw = Math.min(bm.width, bm.height * r), sh = sw / r, sx = (bm.width - sw) / 2, sy = (bm.height - sh) / 2, k = Math.min(1, w / sw), c = document.createElement("canvas");
    c.width = Math.round(sw * k); c.height = Math.round(sh * k); c.getContext("2d").drawImage(bm, sx, sy, sw, sh, 0, 0, c.width, c.height); bm.close?.();
    let b = await new Promise(z => c.toBlob(z, "image/webp", .86)); if (!b || b.type !== "image/webp") b = await new Promise(z => c.toBlob(z, "image/jpeg", .86)); return b;
  }
  const IMGOK = f => /^image\/(jpeg|png|webp|gif|avif|bmp)$/.test(f.type);
  /* Hộp chỉnh ảnh: kéo để dời, lăn chuột hoặc chụm hai ngón để phóng to. o = { r: tỉ lệ rộng/cao, W, H: cỡ ảnh xuất, round, title }
     Mặc định: ảnh gần đúng tỉ lệ thì lấp đầy khung; lệch nhiều thì lấy hết ảnh, phần thừa phủ nền mờ từ chính ảnh đó. Trả về Blob hoặc null nếu bấm Hủy. */
  function cropImg(src, o) {
    return new Promise(async done => {
      const img = new Image(); img.crossOrigin = "anonymous"; img.decoding = "async";
      const url = typeof src === "string" ? src + (src.includes("?") ? "&" : "?") + "crop=1" : URL.createObjectURL(src);
      try { img.src = url; await img.decode() } catch (e) { toast("Không mở được ảnh này. Hãy chọn ảnh khác."); return done(null) }
      const IW = img.naturalWidth, IH = img.naturalHeight, R = o.r;
      const d = document.createElement("div"); d.className = "kcr"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-label", o.title || "Chỉnh ảnh");
      d.innerHTML = `<div class="kcrp"><div class="kcrh"><b>${esc(o.title || "Chỉnh ảnh")}</b><small>Kéo ảnh để dời, lăn chuột hoặc chụm hai ngón để phóng to, thu nhỏ.</small></div>
<div class="kcrs"><canvas class="kcrc"></canvas>${o.round ? '<i class="kcrm" aria-hidden="true"></i>' : ""}</div>
<div class="kcrz"><button type="button" data-z="-1" aria-label="Thu nhỏ">−</button><input type="range" min="0" max="1000" step="1" aria-label="Độ phóng"><button type="button" data-z="1" aria-label="Phóng to">+</button></div>
<div class="kcrq"><button type="button" class="btn sm" data-q="fit">Lấy hết ảnh</button><button type="button" class="btn sm" data-q="fill">Lấp đầy khung</button><button type="button" class="btn sm" data-q="reset">Đặt lại</button></div>
<div class="kcra"><button type="button" class="btn" data-q="no">Hủy</button><button type="button" class="btn pri" data-q="ok">Dùng ảnh này</button></div></div>`;
      document.body.appendChild(d); document.body.classList.add("kcron");
      const cv = d.querySelector("canvas"), cx = cv.getContext("2d"), rg = d.querySelector("input[type=range]");
      let FW = 0, FH = 0, s = 1, x = 0, y = 0, sFit = 1, sFill = 1, sMax = 1;
      // nền mờ: thu nhỏ ảnh thật nhỏ rồi phóng lên lại
      const bl = document.createElement("canvas"); bl.width = 24; bl.height = Math.max(1, Math.round(24 / R)); { const b = bl.getContext("2d"), k = Math.max(bl.width / IW, bl.height / IH); b.drawImage(img, (bl.width - IW * k) / 2, (bl.height - IH * k) / 2, IW * k, IH * k) }
      const paint = (c, w, h, k) => { c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; c.drawImage(bl, -w * .05, -h * .05, w * 1.1, h * 1.1); c.fillStyle = "rgba(0,0,0,.18)"; c.fillRect(0, 0, w, h); c.drawImage(img, x * k, y * k, IW * s * k, IH * s * k) };
      const lim = () => { const w = IW * s, h = IH * s; x = w <= FW ? Math.min(Math.max(x, 0), FW - w) : Math.min(Math.max(x, FW - w), 0); y = h <= FH ? Math.min(Math.max(y, 0), FH - h) : Math.min(Math.max(y, FH - h), 0) };
      const toR = v => Math.round(Math.log(v / sFit) / Math.log(sMax / sFit) * 1000), frR = v => sFit * Math.pow(sMax / sFit, v / 1000);
      const draw = () => { const dpr = devicePixelRatio || 1; cv.width = Math.round(FW * dpr); cv.height = Math.round(FH * dpr); paint(cx, cv.width, cv.height, dpr); rg.value = toR(s) };
      const zoomAt = (ns, px, py) => { ns = Math.min(sMax, Math.max(sFit, ns)); x = px - (px - x) * ns / s; y = py - (py - y) * ns / s; s = ns; lim(); draw() };
      const setMode = m => { s = m === "fill" ? sFill : sFit; x = (FW - IW * s) / 2; y = (FH - IH * s) / 2; lim(); draw() };
      const def = () => { const q = (IW / IH) / R; setMode(o.round || (q > .86 && q < 1.16) ? "fill" : "fit") };
      const stg = d.querySelector(".kcrs"), msk = d.querySelector(".kcrm");
      const size = (keep) => { const aw = stg.clientWidth - 20, ah = Math.min(innerHeight * .58, 520), ow = FW; if (aw <= 0) return; FW = Math.floor(Math.min(aw, ah * R)); FH = Math.floor(FW / R); cv.style.width = FW + "px"; cv.style.height = FH + "px"; if (msk) { msk.style.width = FH + "px"; msk.style.height = FH + "px" } sFit = Math.min(FW / IW, FH / IH); sFill = Math.max(FW / IW, FH / IH); sMax = sFill * 5; if (keep && ow) { const k = FW / ow; s *= k; x *= k; y *= k; lim(); draw() } else def() };
      requestAnimationFrame(() => size(false)); const ro = new ResizeObserver(() => size(true)); ro.observe(stg);
      // kéo, chụm
      const P = new Map(); let pin = 0;
      cv.addEventListener("pointerdown", e => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 2) { const [a, b] = [...P.values()]; pin = Math.hypot(a[0] - b[0], a[1] - b[1]) } });
      cv.addEventListener("pointermove", e => { if (!P.has(e.pointerId)) return; const [ox, oy] = P.get(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]);
        if (P.size === 1) { x += e.clientX - ox; y += e.clientY - oy; lim(); draw() }
        else if (P.size === 2) { const [a, b] = [...P.values()], dd = Math.hypot(a[0] - b[0], a[1] - b[1]), r0 = cv.getBoundingClientRect(); if (pin) zoomAt(s * dd / pin, (a[0] + b[0]) / 2 - r0.left, (a[1] + b[1]) / 2 - r0.top); pin = dd } });
      const up = e => { P.delete(e.pointerId); if (P.size < 2) pin = 0 }; cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
      cv.addEventListener("wheel", e => { e.preventDefault(); const r0 = cv.getBoundingClientRect(); zoomAt(s * Math.exp(-e.deltaY * .0015), e.clientX - r0.left, e.clientY - r0.top) }, { passive: false });
      rg.oninput = () => zoomAt(frR(+rg.value), FW / 2, FH / 2);
      const fin = v => { ro.disconnect(); removeEventListener("keydown", key); d.remove(); document.body.classList.remove("kcron"); if (typeof src !== "string") URL.revokeObjectURL(url); done(v) };
      const key = e => { if (e.key === "Escape") fin(null); else if (e.key === "+" || e.key === "=") zoomAt(s * 1.15, FW / 2, FH / 2); else if (e.key === "-") zoomAt(s / 1.15, FW / 2, FH / 2); else if (/^Arrow/.test(e.key) && document.activeElement === cv) { e.preventDefault(); x += e.key === "ArrowLeft" ? 10 : e.key === "ArrowRight" ? -10 : 0; y += e.key === "ArrowUp" ? 10 : e.key === "ArrowDown" ? -10 : 0; lim(); draw() } };
      addEventListener("keydown", key); cv.tabIndex = 0;
      d.addEventListener("click", async e => { const z = e.target.closest("[data-z]"), q = e.target.closest("[data-q]");
        if (z) return zoomAt(s * (z.dataset.z === "1" ? 1.2 : 1 / 1.2), FW / 2, FH / 2);
        if (!q) { if (e.target === d) fin(null); return } const k = q.dataset.q;
        if (k === "fit" || k === "fill") setMode(k); else if (k === "reset") def(); else if (k === "no") fin(null);
        else if (k === "ok") { q.disabled = true; const out = document.createElement("canvas"); out.width = o.W; out.height = o.H; paint(out.getContext("2d"), o.W, o.H, o.W / FW);
          let b = await new Promise(z2 => out.toBlob(z2, "image/webp", .88)); if (!b || b.type !== "image/webp") b = await new Promise(z2 => out.toBlob(z2, "image/jpeg", .88)); fin(b) } });
      setTimeout(() => d.querySelector('[data-q="ok"]').focus(), 50);
    });
  }

  async function fitImg(f, mw = 1280, mh = 1920) { // thu nhỏ ảnh minh họa, không cắt; giảm chất lượng đến khi dưới 1,9 MB
    const bm = await createImageBitmap(f), k = Math.min(1, mw / bm.width, mh / bm.height), c = document.createElement("canvas");
    c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k); c.getContext("2d").drawImage(bm, 0, 0, c.width, c.height); bm.close?.();
    let b = null; for (const q of [.86, .76, .64, .5]) { b = await new Promise(z => c.toBlob(z, "image/webp", q)); if (!b || b.type !== "image/webp") b = await new Promise(z => c.toBlob(z, "image/jpeg", q)); if (b && b.size < 1.9e6) break }
    if (!b || b.size >= 2e6) throw new Error("Ảnh quá lớn, hãy chọn ảnh nhỏ hơn"); return b;
  }
  async function upIll(files, step) { const out = []; for (let i = 0; i < files.length; i++) { step && step(i + 1, files.length); out.push(await upImg(await fitImg(files[i]), "ill")) } return out }
  const VCMP = (a, b) => a.localeCompare(b, "vi", { numeric: true });
  const volsOf = ch => [...new Set(ch.map(c => (c.vol || "").trim()).filter(Boolean))];
  async function shiftOrd(wid, from, list) { // dời các chương có ord >= from xuống một bậc
    const r = await sb.rpc("shift_chapters", { wid, from_ord: from }); if (!r.error) return;
    for (const c of list.filter(c => (c.ord || 0) >= from).sort((a, b) => (b.ord || 0) - (a.ord || 0))) { const x = await sb.from("chapters").update({ ord: (c.ord || 0) + 1 }).eq("id", c.id); if (x.error) throw x.error }
  }
  async function upImg(blob, name) { const ext = blob.type === "image/webp" ? "webp" : "jpg", path = `${me.id}/${name}-${Date.now()}${Math.random().toString(36).slice(2, 6)}.${ext}`, up = await sb.storage.from("covers").upload(path, blob, { contentType: blob.type, upsert: false }); if (up.error) throw up.error; return sb.storage.from("covers").getPublicUrl(path).data.publicUrl }
  async function rmImg(url) { try { const m = /\/storage\/v1\/object\/public\/covers\/(.+)$/.exec(url || ""); if (m && m[1].startsWith(me.id + "/")) await sb.storage.from("covers").remove([decodeURIComponent(m[1])]) } catch (e) {} }
  const busy = (b, on) => { if (b) { b.disabled = on; b.dataset.l ??= b.textContent; b.textContent = on ? "Đang xử lý..." : b.dataset.l } };
  const go = h => { if (location.hash === h) route(); else location.hash = h };
  const viMsg = e => {
    const m = String((e && (e.message || e.error_description || e.msg)) || e || "");
    if (/Invalid login credentials/i.test(m)) return "Email hoặc mật khẩu không đúng.";
    if (/Email not confirmed/i.test(m)) return "Email chưa được xác nhận. Hãy mở thư xác nhận trong hộp thư của bạn.";
    if (/already registered|already been registered/i.test(m)) return "Email này đã có tài khoản. Hãy đăng nhập.";
    if (/rate limit|too many/i.test(m)) return "Thao tác quá nhiều lần. Đợi vài phút rồi thử lại.";
    if (/Password should be/i.test(m)) return "Mật khẩu quá ngắn hoặc quá đơn giản.";
    if (/row-level security/i.test(m)) return "Bạn không có quyền làm việc này (tài khoản có thể đã bị khóa).";
    if (/Failed to fetch|NetworkError/i.test(m)) return "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.";
    return m || "Đã có lỗi xảy ra.";
  };
  const errBox = e => { window.SEI?.flash("error", 6000); return `<p class="empty">${esc(viMsg(e))}</p>` };
  const notice = m => { if (/^Không tìm thấy/.test(m)) window.SEI?.flash("confused", 6000); return `<section class="sec"><p class="empty">${m}</p></section>` };

  /* ---------- Kết nối Supabase ---------- */
  function init() {
    if (initP) return initP;
    initP = (async () => {
      if (!(window.supabase && window.supabase.createClient)) await new Promise((res, rej) => { const s = document.createElement("script"); s.src = "vendor/supabase-js-2.121.0.js"; s.onload = res; s.onerror = () => rej(new Error("Không tải được phần đăng nhập của web. Kiểm tra mạng rồi thử lại.")); document.head.appendChild(s) });
      sb = window.supabase.createClient(cfg().url, cfg().key, { auth: { flowType: "implicit", detectSessionInUrl: true, persistSession: true, ...(window.K26?.auth||{}), autoRefreshToken: true } });
      const { data } = await sb.auth.getSession(); me = (data.session && data.session.user) || null;
      const fanP = (async () => { if (ss.get("stfan2") === "1") FAN = true; else { const { error } = await sb.from("works").select("kind,fandom").limit(1); FAN = !error; if (FAN) ss.set("stfan2", "1") } if (FAN) WSEL += ",kind,fandom" })().catch(() => {}); // chỉ nhớ khi đã có cột, chưa có thì lần sau kiểm tra lại
      const noteP = (async () => { if (ss.get("stnote") === "1") NOTE = true; else { const { error } = await sb.from("chapters").select("note").limit(1); NOTE = !error; if (NOTE) ss.set("stnote", "1") } })().catch(() => {});
      await Promise.all([loadProf(), fanP, noteP]);
      sb.auth.onAuthStateChange((ev, s) => {
        if(ev==="SIGNED_OUT"&&window.K26?.cafe) K26.exit();
        const u = (s && s.user) || null;
        if ((u && u.id) !== (me && me.id)) { me = u; setTimeout(() => loadProf().then(authBtn).then(kauth), 0) }
        if (ev === "PASSWORD_RECOVERY") setTimeout(() => go("#viet/doi-mat-khau"), 0);
      });
      authBtn(); kauth();
    })().catch(e => { initP = null; throw e });
    return initP;
  }
  let TRS = []; // các bộ truyện dịch được giao: hiện link Quản trị và nút sửa ở đúng các bộ đó
  async function loadProf() { if (!me) { prof = null; TRS = []; return } const { data } = await sb.from("profiles").select("*").eq("id", me.id).maybeSingle(); prof = data || null
    try { const { data: te, error } = await sb.from("tr_edit").select("slug").eq("user_id", me.id); const L = error ? [] : (te || []).map(x => x.slug).sort(); if (L.join("|") !== TRS.join("|")) { TRS = L; if (typeof renderSide === "function") renderSide(); if (L.length && typeof window.route === "function") setTimeout(() => { if ((document.querySelector(".tpa2") && !document.querySelector(".admb")) || (document.querySelector(".rbar") && /^#(novel|manga)\//.test(location.hash) && !document.querySelector('.rbar a[href*="editchap"]'))) window.route() }, 0) } } catch (e) {} }
  function authBtn() {
    const el = $("#stu"); if (!el) return; el.hidden = !acct();
    el.title = prof ? (enabled() ? "Góc tác giả: " : "Tài khoản: ") + prof.display_name : "Đăng nhập";
    el.innerHTML = prof ? avHtml(prof) : ic('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>');
    if (window.KLIB) KLIB.me(me); // js/thu-vien.js đồng bộ Thư viện theo người đang đăng nhập
    const k = (prof && prof.role) || ""; if (authBtn.k !== k) { authBtn.k = k; try { if (typeof renderSide === "function") renderSide() } catch (e) {} } // hiện hoặc ẩn mục Quản lý trên menu
  }

  /* ---------- Thẻ truyện ---------- */
  const wCard = w => `<a class="sc" href="#st/${esc(w.id)}"><div class="cover" style="--h:${hue(w.title)}">${isCover(w.cover_url) ? imgTag(w.cover_url) : ""}<b>${esc(w.title)}</b><i class="kd${w.kind === "fanfic" ? " kdn" : ""}">${w.kind === "fanfic" ? "Đồng nhân" : "Sáng tác"}</i>${w.mature ? '<i class="agb a18" title="Dành cho người từ 18 tuổi">18+</i>' : ""}</div><div class="ct" title="${esc(w.title)}">${esc(w.title)}</div><small>${stS(w.status)}<span>${cnt(w)} chương</span></small></a>`;
  /* Hàng truyện ở trang Sáng tác: truyện tự viết chưa ai biết trước nên hiện cả tác giả và phần giới thiệu */
  const wRow = w => `<article class="swr"><a class="cover" href="#st/${esc(w.id)}" style="--h:${hue(w.title)}" aria-label="${esc(w.title)}">${isCover(w.cover_url) ? imgTag(w.cover_url) : ""}<b>${esc(w.title)}</b>${w.mature ? '<i class="agb a18" title="Dành cho người từ 18 tuổi">18+</i>' : ""}</a>
<div class="swb"><h3><a href="#st/${esc(w.id)}">${esc(w.title)}</a></h3><a class="swa" href="#tg/${esc(w.author_id)}">${esc(aName(w))}</a><p>${esc(w.summary) || "Tác giả chưa viết giới thiệu."}</p>
${w.kind === "fanfic" || (w.genres || []).length ? `<div class="swg">${w.kind === "fanfic" ? '<span class="dn">Đồng nhân</span>' : ""}${(w.genres || []).slice(0, 3).map(g => `<span>${esc(g)}</span>`).join("")}</div>` : ""}<div class="swm">${stS(w.status)}<span>${cnt(w)} chương</span><span>${ago(day(w.updated_at)).toLowerCase()}</span></div></div></article>`;
  const profs = async ids => { ids = [...new Set(ids)].slice(0, 12); if (!ids.length) return []; const { data } = await sb.from("profiles").select("*").in("id", ids); return ids.map(i => (data || []).find(p => p.id === i)).filter(p => p && !p.banned) };
  /* Cuối trang truyện: giới thiệu tác giả và vài truyện khác của họ */
  async function authorBox(w) {
    try {
      const [[p], { data }] = await Promise.all([profs([w.author_id]), sb.from("works").select(WSEL).eq("author_id", w.author_id).eq("visibility", "published").eq("hidden", false).order("updated_at", { ascending: false }).limit(7)]);
      const el = $("#awb"); if (!el || !p || ST._w !== w) return; const O = (data || []).filter(x => x.id !== w.id).slice(0, 6);
      el.innerHTML = `<div class="awc"><a class="awp" href="#tg/${esc(p.id)}">${avHtml(p)}<span><small>Tác giả</small><b>${esc(p.display_name)}</b></span></a>${p.bio ? `<p>${esc(p.bio)}</p>` : ""}<a class="btn" href="#tg/${esc(p.id)}">Xem trang tác giả</a></div>${O.length ? `<h2>Truyện khác của ${esc(p.display_name)}</h2><div class="series">${O.map(wCard).join("")}</div>` : ""}`; el.hidden = false;
    } catch (e) {}
  }
  const gate = w => w.mature && !ss.get("st18") ? `<section class="sec stgate"><h2>Truyện dành cho người từ 18 tuổi</h2><p>"${esc(w.title)}" được tác giả đánh dấu có nội dung chỉ phù hợp với người từ 18 tuổi trở lên.</p><div class="acts"><button class="btn pri" onclick="ST.ok18()">Tôi đủ 18 tuổi, tiếp tục</button><a class="btn" href="#sang-tac">Quay lại</a></div></section>` : "";

  /* ---------- Danh sách Sáng tác ---------- */
  async function pList() {
    document.title = "Sáng tác | Kenrori";
    app.innerHTML = `<section class="sec swp"><div class="sh"><h2>Sáng tác</h2><a class="more all" href="#viet">${me ? "Góc tác giả" : "Đăng truyện của bạn"}</a></div><p class="lead">Truyện do các tác giả tự viết và đăng tại Kenrori. Trước khi đăng, hãy đọc <a class="al" href="#noi-quy">nội quy</a>.</p>
<div class="flt swf">${FAN ? `<div class="utabs fstabs stk" role="group" aria-label="Loại truyện" style="--tc:#8b6cff"><button type="button" data-k="" class="on">Tất cả</button><button type="button" data-k="original">Sáng tác gốc</button><button type="button" data-k="fanfic">Đồng nhân</button></div>` : ""}
<input id="sq" type="search" placeholder="Tìm theo tên truyện" aria-label="Tìm theo tên truyện"><select id="ssort" aria-label="Sắp xếp"><option value="updated_at">Mới cập nhật</option><option value="created_at">Mới đăng</option><option value="title">Tên A đến Z</option></select><button type="button" class="btn fpo" id="sfo" aria-expanded="false" aria-controls="sfm" onclick="this.setAttribute('aria-expanded',this.parentNode.classList.toggle('open'))">Thể loại<em id="sfn" hidden></em></button>
${FAN ? '<div class="swn" id="sdnr" hidden><span>Nguyên tác</span><div id="sdn"></div></div>' : ""}<div class="swn swgs" id="sfm"><div id="sgen">${GENRES.map(g => `<button type="button" class="fc" data-g="${esc(g)}" aria-pressed="false">${esc(g)}</button>`).join("")}</div></div></div>
<div id="slist"><p class="empty">Đang tải...</p></div><div class="acts" style="justify-content:center;margin-top:18px"><button class="btn" id="smore" hidden>Xem thêm</button></div></section>`;
    (async () => { try { const { data } = await sb.from("works").select(WSEL).eq("visibility", "published").eq("hidden", false).order("updated_at", { ascending: false }).limit(12); await heroAdd(data); } catch (e) {} })();
    (async () => { try { const { data } = await sb.from("works").select("genres").eq("visibility", "published").eq("hidden", false).limit(1000); const C = new Map(), base = new Set(GENRES.map(g => g.toLocaleLowerCase("vi"))); (data || []).forEach(w => (w.genres || []).forEach(g => { if (!base.has(g.toLocaleLowerCase("vi"))) C.set(g, (C.get(g) || 0) + 1) }));
      const box = $("#sgen"); if (box && C.size) box.insertAdjacentHTML("beforeend", [...C].sort((a, b) => b[1] - a[1]).slice(0, 30).map(([g]) => `<button type="button" class="fc" data-g="${esc(g)}" aria-pressed="false">${esc(g)}</button>`).join("")) } catch (e) {} })();
    let page = 0, gs = [], q = "", tmr = null, all = [], kd = "", dn = ss.get("stdn") || ""; ss.del("stdn"); if (dn) kd = "fanfic";
    const kdSet = () => { document.querySelectorAll(".stk button").forEach(b => b.classList.toggle("on", b.dataset.k === kd)); const r = $("#sdnr"); if (r) r.hidden = kd !== "fanfic"; document.querySelectorAll("#sdn .fc").forEach(b => b.classList.toggle("on", b.dataset.f === dn)) };
    if (FAN) (async () => { try { const { data } = await sb.rpc("st_fandoms", {}); const box = $("#sdn"); if (!box) return; const L = data || []; if (dn && !L.some(x => x.fandom.toLowerCase() === dn.toLowerCase())) L.unshift({ fandom: dn, n: 0 });
      box.innerHTML = L.length ? L.map(x => `<button class="fc" data-f="${esc(x.fandom)}">${esc(x.fandom)}${x.n ? ` <small>${x.n}</small>` : ""}</button>`).join("") : '<small class="mu">Chưa có truyện đồng nhân nào.</small>'; kdSet() } catch (e) {} })();
    const load = async more => {
      page = more ? page + 1 : 0; if (!more) all = [];
      let qy = sb.from("works").select(WSEL).eq("visibility", "published").eq("hidden", false);
      if (q) qy = qy.ilike("title", `%${q.replace(/[%_\\]/g, m => "\\" + m)}%`);
      if (gs.length) qy = qy.contains("genres", gs);
      if (FAN && kd) qy = qy.eq("kind", kd); if (FAN && kd === "fanfic" && dn) qy = qy.ilike("fandom", dn.replace(/[%_\\]/g, m => "\\" + m));
      const so = $("#ssort").value; qy = so === "title" ? qy.order("title", { ascending: true }) : qy.order(so, { ascending: false });
      const { data, error } = await qy.range(page * PG, page * PG + PG - 1);
      if (error) { $("#slist").innerHTML = errBox(error); return }
      all = all.concat(data || []);
      $("#slist").innerHTML = all.length ? `<div class="swl">${all.map(wRow).join("")}</div>` : `<p class="empty">${q || gs.length || kd ? "Không có truyện nào khớp bộ lọc." : "Chưa có truyện sáng tác nào. Hãy là người đầu tiên đăng truyện!"}</p>`;
      $("#smore").hidden = (data || []).length < PG;
    };
    $("#sq").oninput = e => { clearTimeout(tmr); tmr = setTimeout(() => { q = e.target.value.trim(); load() }, 350) };
    $("#ssort").onchange = () => load();
    $(".flt").onclick = e => { const k = e.target.closest(".stk button"); if (k) { kd = k.dataset.k; if (kd !== "fanfic") dn = ""; kdSet(); load(); return }
      const f = e.target.closest("#sdn .fc"); if (f) { dn = dn === f.dataset.f ? "" : f.dataset.f; kdSet(); load(); return }
      const b = e.target.closest(".fc"); if (!b) return; const g = b.dataset.g; gs = gs.includes(g) ? gs.filter(x => x !== g) : [...gs, g]; b.classList.toggle("on", gs.includes(g)); b.setAttribute("aria-pressed", gs.includes(g)); $("#sfn").textContent = gs.length; $("#sfn").hidden = !gs.length; load() };
    $("#smore").onclick = () => load(true);
    kdSet(); await load();
  }

  /* ---------- Trang truyện ---------- */
  const readSet = id => { try { return JSON.parse(ls.get("str:" + id) || "[]") } catch (e) { return [] } };
  // Đổi thứ tự mà ghi ít chương nhất: L là các chương theo thứ tự mới. Giữ số của dãy chương dài nhất đang đúng chỗ, chỉ đánh lại số các chương còn lại. Trả về [chương, số mới]
  function ordDiff(L) {
    const B = L.map((c, i) => (c.ord || 0) - i), T = [], P = [], keep = new Set();
    B.forEach((b, i) => { let lo = 0, hi = T.length; while (lo < hi) { const m = (lo + hi) >> 1; if (B[T[m]] <= b) lo = m + 1; else hi = m } P[i] = lo ? T[lo - 1] : -1; T[lo] = i });
    for (let i = T.length ? T[T.length - 1] : -1; i >= 0; i = P[i]) keep.add(i);
    const f = Math.min(...keep), out = []; let o = 0;
    L.forEach((c, i) => { if (keep.has(i)) o = c.ord || 0; else { o = i < f ? (L[f].ord || 0) - (f - i) : o + 1; out.push([c, o]) } }); return out }
  // Ghi số thứ tự mới; hỏng giữa chừng thì trả các chương đã ghi về số cũ rồi báo lỗi
  async function ordSave(up) { const set = (c, ord) => sb.from("chapters").update({ ord }).eq("id", c.id), done = [];
    try { for (let i = 0; i < up.length; i += 8) { const X = up.slice(i, i + 8), R = await Promise.all(X.map(([c, o]) => set(c, o))); R.forEach((r, j) => { if (!r.error) done.push(X[j][0]) }); const e = R.find(r => r.error); if (e) throw e.error } }
    catch (e) { try { await Promise.all(done.map(c => set(c, c.ord || 0))) } catch (x) {} throw e }
    up.forEach(([c, o]) => c.ord = o) }
  async function getChapters(wid) { const { data, error } = await sb.from("chapters").select("id,title,ord,vol,words,published,updated_at,created_at").eq("work_id", wid).order("ord").order("created_at"); if (error) throw error; return data || [] }
  async function illMap(ch) { // ảnh của các chương chỉ có ảnh (0 chữ): id -> [url]
    const ids = ch.filter(c => !c.words).map(c => c.id); if (!ids.length) return {};
    const { data } = await sb.from("chapters").select("id,content").in("id", ids); const M = {};
    (data || []).forEach(c => { if (onlyImgs(c.content)) M[c.id] = imgsIn(c.content).map(x => x.u) }); return M;
  }
  /* Ảnh bìa riêng của từng tập: works.vol_covers = { tên tập: url }. Tập chưa có bìa riêng thì dùng ảnh minh họa đầu tiên của tập */
  const vcGet = async (id, ch) => { if (!ch.some(c => (c.vol || "").trim())) return {}; try { const { data, error } = await sb.from("works").select("vol_covers").eq("id", id).maybeSingle(); return (!error && data && data.vol_covers) || {} } catch (e) { return {} } };
  const vcOf = (M, v) => M && isCover(M[v]) ? M[v] : "";
  // f nhận bản mới nhất trên máy chủ rồi sửa, để không ghi đè bìa vừa đổi ở máy khác
  async function vcSet(id, f) { const { data, error } = await sb.from("works").select("vol_covers").eq("id", id).maybeSingle(); if (error) throw error; if (!data) throw new Error("Không tìm thấy truyện."); const M = { ...(data.vol_covers || {}) }; f(M);
    const r = await sb.from("works").update({ vol_covers: M }).eq("id", id); if (r.error) throw r.error; if (ST._vcw === id) ST._vc = M }
  async function pWork(id) {
    const { data: w, error } = await sb.from("works").select(WSEL.replace(",chapters(count)", "") + ",visibility,hidden").eq("id", id).maybeSingle();
    if (error) { app.innerHTML = errBox(error); return } if (!w) { app.innerHTML = notice("Không tìm thấy truyện. Có thể truyện đã bị xóa, đang ở chế độ nháp hoặc đã bị ẩn."); return }
    document.title = `${w.title} | Kenrori`; ST._w = w;
    if (gate(w)) { app.innerHTML = gate(w); return }
    const ch = volOrder(await getChapters(id)), own = me && me.id === w.author_id, pub = ch.filter(c => c.published), last = ls.get("st:" + id), rs = readSet(id);
    const [IM, VCV] = await Promise.all([illMap(ch), vcGet(id, ch)]);
    const LK = NOTE ? await likeMap(id) : {}, lkTot = Object.values(LK).reduce((a, x) => a + x.n, 0);
    const row = c => `<div class="chr"><a class="ch${rs.includes(c.id) ? " done" : ""}${c.id === last ? " cur" : ""}" href="#st/${esc(id)}/${esc(c.id)}"><span class="eye"></span><span class="cht">${IM[c.id] ? `<span class="ill">${ic(I.img)}</span>` : ""}${esc(c.title)}${c.published ? "" : ' <em class="drf">Nháp</em>'}</span><small class="cw">${IM[c.id] ? IM[c.id].length + " ảnh" : fmtN(c.words) || ""}</small><small>${LK[c.id] && LK[c.id].n ? `<span class="chlk${LK[c.id].mine ? " on" : ""}" title="${LK[c.id].n} lượt thích">${HEART}${LK[c.id].n}</span>` : ""}${ago(day(c.updated_at))}</small></a></div>`;
    let desc = ls.get("cdesc") === "1", allOpen = false;
    const chList = (q = "") => { const M = chMatch(q); let F = ch.filter(c => M(c.title, c.vol)); if (!F.length && /^\d+$/.test(q.trim())) F = ch.filter(c => c.title.includes(q.trim()));
      if (!F.length) return '<p class="empty">Không có chương nào khớp với từ khóa.</p>';
      if (!ch.some(c => (c.vol || "").trim())) return (desc ? [...F].reverse() : F).map(row).join("");
      const g = new Map(); F.forEach(c => { const v = (c.vol || "").trim() || "Chương lẻ"; if (!g.has(v)) g.set(v, []); g.get(v).push(c) }); let G = [...g]; if (desc) G = G.reverse().map(([v, a]) => [v, [...a].reverse()]);
      const cur0 = F.some(c => c.id === last), mob = isMob();
      return G.map(([v, a], j) => { const at = a.findIndex(c => c.id === last), open = q || allOpen || (cur0 ? at >= 0 : j === 0), ic0 = a.find(c => IM[c.id]), cv = vcOf(VCV, v) || (ic0 ? IM[ic0.id][0] : ""), cut = !q && !allOpen && a.length > 6 && !(mob && at >= 6 && a.length <= VOL_ALL);
        return `<section class="vblk${open ? "" : " fold"}"><div class="vhd">${volBtn(v, open)}${cv ? `<img class="vmini" src="${esc(cv)}" alt="" loading="lazy" onerror="this.remove()">` : ""}<b>${esc(v)}</b><span>${a.length} chương</span></div><div class="vbd${cv ? "" : " nocv"}">${cv ? `<button class="vcv" style="--h:${hue(w.title + v)}" onclick="LBL=[this.querySelector('img').src];lbShow(0)" aria-label="Xem bìa ${esc(v)}"><img src="${esc(cv)}" alt="Bìa ${esc(v)}" loading="lazy"></button>` : ""}<div class="vlw"><div class="vls${cut ? " cut" : ""}">${a.map(row).join("")}</div>${cut ? `<button class="vmore" data-n="${a.length - 6}" onclick="const c=this.previousElementSibling.classList.toggle('cut');this.textContent=c?'Xem tiếp ('+this.dataset.n+' chương)':'Thu gọn'">Xem tiếp (${a.length - 6} chương)</button>` : ""}</div></div></section>` }).join("") };
    const newest = pub.reduce((a, c) => !a || new Date(c.created_at || c.updated_at) > new Date(a.created_at || a.updated_at) ? c : a, null), bmm = window.BM && BM.getM("st/" + id);
    const lc = newest, fav = isFav("st", id), lu = (lc && lc.updated_at) || w.updated_at;
    const meta = { t: w.title, c: w.cover_url, a: aName(w), n: pub.length, s: pub.length, u: w.updated_at, l: lc ? ((lc.vol || "").trim() ? lc.vol.trim() + " - " : "") + lc.title : "" };
    ST._meta = [id, meta]; if (fav) ls.set("stm:" + id, JSON.stringify(meta));
    const upd = `<div class="cr cru${(Date.now() - new Date(lu)) / 864e5 < 3 ? " fresh" : ""}" title="Cập nhật ngày ${fmtD(day(lu))}"><span>Cập nhật</span><b>${ago(day(lu))}</b></div>`;
    const lastOk = last && pub.some(c => c.id === last), tw = pub.reduce((a, c) => a + (c.words || 0), 0), bg = isCover(w.cover_url) ? `;background-image:url(&quot;${esc(w.cover_url)}&quot;)` : "";
    app.innerHTML = `<div class="tpb"><div class="hb" style="--h:${hue(w.title)}${bg}"></div></div>
<div class="tp"><div class="tph"><div class="cover tpcv" style="--h:${hue(w.title)}">${isCover(w.cover_url) ? imgTag(w.cover_url) : ""}<b>${esc(w.title)}</b></div>
<div class="tpt"><h1>${esc(w.title)}</h1><div class="crs"><a class="cr" href="#tg/${esc(w.author_id)}"><span>Tác giả</span><b>${esc(aName(w))}</b></a>${upd}</div></div>
<div class="tpm"><div class="acts tpa2">${pub.length ? `<a class="btn pri big" href="#st/${esc(id)}/${esc(lastOk ? last : pub[0].id)}">${ic(I.play)}${lastOk ? "Đọc tiếp" : "Đọc từ đầu"}</a>` : ""}<button class="btn flw${fav ? " on" : ""}" id="fvb" title="${fav ? "Bỏ theo dõi" : "Theo dõi để biết khi có chương mới"}" aria-pressed="${fav}" onclick="ST.follow()">${favLabel(fav)}</button><button class="btn ico" title="Chia sẻ" aria-label="Chia sẻ" onclick="ST.share()">${ic(I.share)}<span class="mlb">Chia sẻ</span></button>${pub.length > 1 ? `<span class="subl">${lastOk ? `<a href="#st/${esc(id)}/${esc(pub[0].id)}">Đọc từ đầu</a>` : ""}<a href="#st/${esc(id)}/${esc(newest.id)}">Chương mới nhất</a>${bmm ? `<a href="${esc(bmm.href)}" onclick="sessionStorage.setItem('bmgo',${esc(JSON.stringify(JSON.stringify({ k: "st/" + id, c: bmm.c, p: bmm.p })))})">Tới dấu trang</a>` : ""}</span>` : ""}<span class="admb">${own ? `<a class="btn" href="#viet/w/${esc(id)}">${ic(I.edit)}Sửa truyện</a>` : me ? `<button class="btn" onclick="ST.report('${esc(id)}')">${ic(I.flag)}Báo cáo</button>` : ""}</span></div>
<div class="tptg">${w.kind === "fanfic" ? `<a class="pill dnp" href="#sang-tac" onclick="sessionStorage.setItem('stdn', ${esc(JSON.stringify(w.fandom || ""))})" title="Xem truyện đồng nhân cùng nguyên tác">Đồng nhân: ${esc(w.fandom || "")}</a>` : ""}${stS(w.status)}${w.mature ? '<span class="pill m18p">18+</span>' : ""}${(w.genres || []).map(g => `<span class="pill">${esc(g)}</span>`).join("")}</div>${own && (w.visibility !== "published" || w.hidden) ? `<div class="prog"><span><i>Trạng thái</i>${w.hidden ? "Đã bị ban kiểm duyệt ẩn" : "Bản nháp, chỉ bạn thấy được"}</span></div>` : ""}</div></div>
<div class="tpd"><p class="sum clamp" id="dsc">${esc(w.summary) || "Chưa có tóm tắt."}</p><button class="lnk" id="dmore" hidden>Xem thêm</button></div>
<div class="tpc"><div class="tpl"><div class="sh"><h2>Danh sách chương</h2></div>${ch.length > 1 ? `<div class="bar2"><input id="cq" type="search" placeholder="Tìm chương: gõ số (vd 120) hoặc tên" enterkeyhint="go" aria-label="Tìm chương"><button id="cs" title="Đổi thứ tự">${desc ? "Mới nhất trước" : "Từ chương đầu"}</button>${ch.some(c => (c.vol || "").trim()) ? '<button id="cx">Hiện tất cả chương</button>' : ""}</div>` : ""}<div id="cl">${ch.length ? chList() : '<p class="empty">Truyện chưa có chương nào.</p>'}</div></div>
<aside class="tpx">${infoHtml([["Tác giả", `<a class="al" href="#tg/${esc(w.author_id)}">${esc(aName(w))}</a>`], ["Loại", "Sáng tác"], ["Tình trạng", stS(w.status)], ["Số chương", pub.length], ["Tổng số chữ", fmtN(tw) || "Chưa có"], NOTE ? ["Lượt thích", lkTot.toLocaleString("vi-VN")] : null, ["Ngày đăng", fmtD(day(w.created_at))], ["Cập nhật", fmtD(day(w.updated_at))]].filter(Boolean))}</aside></div><section class="awb" id="awb" hidden></section></div>`;
    authorBox(w);
    if ($("#cq")) { const dr = () => $("#cl").innerHTML = chList($("#cq").value); $("#cq").oninput = dr; $("#cq").onkeydown = e => { if (e.key === "Enter") { const a = $("#cl a.ch"); if (a) location.hash = a.getAttribute("href") } };
      $("#cs").onclick = e => { desc = !desc; ls.set("cdesc", desc ? 1 : 0); e.target.textContent = desc ? "Mới nhất trước" : "Từ chương đầu"; dr() };
      if ($("#cx")) $("#cx").onclick = e => { allOpen = !allOpen; e.target.textContent = allOpen ? "Thu gọn danh sách" : "Hiện tất cả chương"; dr() } }
    if (w.visibility === "published" && !w.hidden && window.CMT) { const bx = document.createElement("section"); bx.className = "wcm"; $(".tp").appendChild(bx); CMT.mount(bx, "sw/" + id, "Bình luận về truyện") }
    const dsc = $("#dsc"); if (dsc.scrollHeight > dsc.clientHeight + 2) { $("#dmore").hidden = false; $("#dmore").onclick = e => { const c = dsc.classList.toggle("clamp"); e.target.textContent = c ? "Xem thêm" : "Thu gọn" } }
  }

  // Thứ tự đọc theo tập: chương cùng tập đứng liền nhau (theo thứ tự xuất hiện của tập).
  // Chương không thuộc tập nào nằm xen giữa (vd "Nhân vật") được dồn về nhóm "Chương lẻ" ở cuối; chương lẻ đứng trước mọi tập thì giữ ở đầu.
  const volOrder = L => { if (!L.some(c => (c.vol || "").trim())) return L.slice(); const lead = [], tail = [], G = new Map(); let seen = false;
    L.forEach(c => { const v = (c.vol || "").trim(); if (!v) (seen ? tail : lead).push(c); else { seen = true; if (!G.has(v)) G.set(v, []); G.get(v).push(c) } });
    return [...lead, ...[...G.values()].flat(), ...tail] };
  /* ---------- Danh sách chương trong trang Sửa truyện, gom theo tập ---------- */
  const chGroups = ch => { if (!ch.some(c => (c.vol || "").trim())) return [{ k: "all", kind: "all", L: ch }]; const lead = [], tail = [], G = new Map(); let seen = false;
    ch.forEach(c => { const v = (c.vol || "").trim(); if (!v) (seen ? tail : lead).push(c); else { seen = true; if (!G.has(v)) G.set(v, []); G.get(v).push(c) } });
    return [...(lead.length ? [{ k: "lead", kind: "lead", L: lead }] : []), ...[...G].map(([v, L]) => ({ k: "v:" + v, kind: "vol", v, L })), ...(tail.length ? [{ k: "tail", kind: "tail", L: tail }] : [])] };
  /* ---------- Tự sắp xếp chương theo số trong tên ---------- */
  const HANS = { 零: 0, 〇: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
  const hanNum = s => { if (/^\d+$/.test(s)) return +s; let t = 0, n = 0; for (const c of s) { if (c in HANS) n = HANS[c]; else { const u = { 十: 10, 百: 100, 千: 1000 }[c]; if (!u) return NaN; t += (n || 1) * u; n = 0 } } return t + n };
  const VWORD = { một: 1, hai: 2, ba: 3, bốn: 4, tư: 4, năm: 5, sáu: 6, bảy: 7, tám: 8, chín: 9, mười: 10 };
  const fw = s => s.replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 65248));
  // Trả về [nhóm, số, số phụ]: nhóm 0 mở đầu, 1 chương có số, 2 ngoại truyện, 3 lời bạt; null = không nhận ra, giữ nguyên chỗ
  const chKey = title => { const t = fw(String(title || "")).toLowerCase().trim(); let m;
    const sub = r => { const x = t.slice(r).match(/(?:phần|part|kỳ|\(|-\s*)\s*(\d+)/); return x ? +x[1] : 0 };
    if (/^(lời mở đầu|mở đầu|mở màn|tiền truyện|khai mạc|prologue|序章|序幕|序言|プロローグ)/.test(t)) return [0, 0, 0];
    if ((m = t.match(/^(?:ngoại truyện|phiên ngoại|extra|side ?story|番外|外传|外伝)\s*(\d+)?/))) return [2, m[1] ? +m[1] : 9e9, m[1] ? sub(m[0].length) : 0];
    if (/^(lời bạt|hậu ký|lời cuối|vĩ thanh|epilogue|afterword|终章|終章|后记|後記|あとがき|エピローグ)/.test(t)) return [3, 0, 0];
    if ((m = t.match(/^(?:chương|chapter|chap\.?|ch\.?|hồi|tiết|episode|ep\.?|tập truyện|#)\s*(\d+(?:[.,]\d+)?)/))) return [1, +m[1].replace(",", "."), sub(m[0].length)];
    if ((m = t.match(/^第\s*([0-9一二三四五六七八九十百千零〇两]+)\s*[章话話节節回幕]/))) { const n = hanNum(m[1]); if (!isNaN(n)) return [1, n, sub(m[0].length)] }
    if ((m = t.match(/^(?:chương|hồi)\s+(một|hai|ba|bốn|tư|năm|sáu|bảy|tám|chín|mười)\b/))) return [1, VWORD[m[1]], 0];
    if ((m = t.match(/^(\d+(?:\.\d+)?)(?=[\s.:\-)]|$)/))) return [1, +m[1], sub(m[0].length)];
    return null };
  const volKey = v => { const m = fw(String(v || "")).toLowerCase().match(/(?:tập|quyển|vol\.?|volume|book|phần|卷|第)\s*(\d+)/); return m ? +m[1] : null };
  // Sắp các mục có khóa vào đúng những ô mà chúng đang chiếm; mục không có khóa đứng yên
  const slotSort = (L, key, cmp) => { const K = L.map(key), idx = L.map((_, i) => i).filter(i => K[i] != null), S = idx.map(i => [L[i], K[i], i]).sort((a, b) => cmp(a[1], b[1]) || a[2] - b[2]), R = L.slice(); idx.forEach((i, j) => R[i] = S[j][0]); return R };
  const autoOrder = ch => { const Gs = chGroups(ch); if (Gs[0].kind === "all") return slotSort(ch, c => chKey(c.title), cmpK);
    const lead = Gs.filter(g => g.kind === "lead"), tail = Gs.filter(g => g.kind === "tail"), vols = slotSort(Gs.filter(g => g.kind === "vol"), g => volKey(g.v), (a, b) => a - b);
    return [...lead, ...vols, ...tail].flatMap(g => slotSort(g.L, c => chKey(c.title), cmpK)) };
  const cmpK = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
  const chList = (id, ch) => { const Gs = chGroups(ch), grp = Gs[0].kind !== "all"; let open = {}; try { open = JSON.parse(ls.get("stvo:" + id) || "{}") } catch (e) {}
    const lastVol = [...Gs].reverse().find(g => g.kind === "vol"), VG = Gs.filter(g => g.kind === "vol"); let n = 0;
    const row = (c, L, i, kind) => { n++; const pv = L[i - 1], nx = L[i + 1];
      return `<div class="stli" data-cid="${esc(c.id)}"><button type="button" class="stn stnb" title="Bấm để đổi số thứ tự" aria-label="Chương số ${n}, bấm để đổi số thứ tự" onclick="ST.pos('${esc(id)}','${esc(c.id)}',this)">${n}</button><a class="stb" href="#viet/c/${esc(id)}/${esc(c.id)}" title="Sửa chương này"><b>${!grp && (c.vol || "").trim() ? `<em class="vtag">${esc(c.vol)}</em>` : ""}<span class="stt">${esc(c.title)}</span></b><small>${c.published ? '<em class="okb">Đã đăng</em>' : '<em class="drf">Nháp</em>'} ${fmtN(c.words) || "0 chữ"}, <span class="stsu">sửa </span>${ago(day(c.updated_at)).toLowerCase()}</small></a><button type="button" class="btn sm stmr" aria-expanded="false" aria-label="Thao tác khác với ${esc(c.title)}" onclick="this.setAttribute('aria-expanded',this.parentNode.classList.toggle('op'))">⋯</button><button class="btn sm" onclick="ST.mvc('${esc(id)}','${esc(c.id)}','${pv ? esc(pv.id) : ""}')" ${pv ? "" : "disabled"} title="Chuyển lên" aria-label="Chuyển ${esc(c.title)} lên">↑</button><button class="btn sm" onclick="ST.mvc('${esc(id)}','${esc(c.id)}','${nx ? esc(nx.id) : ""}')" ${nx ? "" : "disabled"} title="Chuyển xuống" aria-label="Chuyển ${esc(c.title)} xuống">↓</button>${grp ? `<button class="btn sm" onclick="ST.chVol('${esc(id)}','${esc(c.id)}')" title="Chuyển chương này sang tập khác">Tập</button>` : ""}${kind === "tail" || kind === "lead" ? `<button class="btn sm" onclick="ST.toEdge('${esc(id)}','${esc(c.id)}',${kind === "tail"})" title="${kind === "tail" ? "Đưa chương này lên đầu mục lục, trước tập đầu tiên" : "Đưa chương này xuống cuối mục lục, sau tập cuối"}">${kind === "tail" ? "Lên đầu" : "Xuống cuối"}</button>` : ""}<a class="btn sm" href="#viet/c/${esc(id)}/${esc(c.id)}">Sửa</a><button class="btn sm dngb" onclick="ST.delCh('${esc(c.id)}','${esc(id)}')">Xóa</button></div>` };
    if (!grp) return `<div class="stl">${ch.map((c, i) => row(c, ch, i)).join("")}</div>`;
    return `<div class="stvgs">${Gs.map(g => { const w = g.L.reduce((a, c) => a + (c.words || 0), 0), dr = g.L.filter(c => !c.published).length, op = g.k in open ? open[g.k] : Gs.length <= 2 || g === lastVol || g.kind !== "vol";
      const nm = g.kind === "vol" ? esc(g.v) : g.kind === "lead" ? "Chương mở đầu, chưa thuộc tập nào" : "Ngoài tập";
      const hint = g.kind === "tail" ? '<p class="stvh">Các chương này không thuộc tập nào nên hiện ở cuối mục lục, sau tập cuối. Hợp với trang Nhân vật, Lời bạt. Bấm "Lên đầu" để đưa lên trước tập đầu tiên, hoặc "Tập" để đưa vào một tập.</p>' : g.kind === "lead" ? '<p class="stvh">Các chương này hiện ở đầu mục lục, trước tập đầu tiên. Bấm "Xuống cuối" để đưa xuống sau tập cuối.</p>' : "";
      return `<details class="stvg${g.kind === "vol" ? "" : " nov"}" data-g="${esc(g.k)}"${op ? " open" : ""}><summary>${g.kind === "vol" ? `<img class="stvth" alt="" loading="lazy" onerror="this.hidden=true"${vcOf(ST._vc, g.v) ? ` src="${esc(vcOf(ST._vc, g.v))}"` : " hidden"}>` : ""}<span class="stvgt"><b>${nm}</b><small>${g.L.length} chương, ${fmtN(w) || "0 chữ"}${dr ? `, ${dr} nháp` : ""}</small></span>${g.kind === "vol" && VG.length > 1 ? `<span class="stvgm"><button type="button" class="btn sm" onclick="event.preventDefault();ST.vMv(this,-1,event)"${g === VG[0] ? " disabled" : ""} title="Đưa tập này lên trên" aria-label="Đưa ${esc(g.v)} lên trên">↑</button><button type="button" class="btn sm" onclick="event.preventDefault();ST.vMv(this,1,event)"${g === lastVol ? " disabled" : ""} title="Đưa tập này xuống dưới" aria-label="Đưa ${esc(g.v)} xuống dưới">↓</button></span>` : ""}${g.kind === "vol" ? `<span class="stvga"><button type="button" class="btn sm" onclick="event.preventDefault();ST.vRen('${esc(id)}',this)" data-v="${esc(g.v)}">Đổi tên</button>${ST._vc ? `<button type="button" class="btn sm stvcb" onclick="event.preventDefault();ST.vCov('${esc(id)}',this)" data-v="${esc(g.v)}">${vcOf(ST._vc, g.v) ? "Đổi bìa" : "Ảnh bìa"}</button>` : ""}<a class="btn sm" href="#viet/c/${esc(id)}/moi" onclick="ST.newIn(this.dataset.v)" data-v="${esc(g.v)}">${ic(I.plus)}Thêm chương</a></span>` : ""}</summary>${hint}<div class="stl">${g.L.map((c, i) => row(c, g.L, i, g.kind)).join("")}</div></details>` }).join("")}</div>` };
  /* ---------- Tìm chương ở trang Sửa truyện và trong khung sửa chương ---------- */
  let WQ = null; // { id, q }: trang Sửa truyện vẽ lại sau mỗi lần chuyển chỗ hay xóa chương nên giữ từ khóa lại, sang trang khác thì bỏ
  addEventListener("hashchange", () => WQ = null);
  // Vừa đổi thứ tự một tập mà trang không cuộn theo được thì dưới con trỏ là nút của tập khác hoặc một dòng chương: bấm tiếp ngay tại chỗ vẫn tính cho tập vừa chuyển
  document.addEventListener("click", e => { const m = window.ST?._vm; if (!m || !e.detail || !m.btn.isConnected || Date.now() - m.t > 1500 || Math.hypot(e.clientX - m.x, e.clientY - m.y) >= 24 || m.btn.contains(e.target)) return;
    e.preventDefault(); e.stopPropagation(); if (!m.btn.disabled) ST.vMv(m.btn, m.d, e) }, true);
  const kdau = t => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
  // L: các chương theo đúng thứ tự đang hiện. Gõ số: chương có số đó trong tên, không có thì chương đứng ở vị trí đó. Gõ chữ: tên chương, tên tập, không cần gõ dấu
  const chHits = (L, q) => { const t = q.trim(), M = chMatch(t); let F = L.filter(c => M(c.title, c.vol)); if (F.length) return F;
    if (/^\d+$/.test(t)) return L[+t - 1] ? [L[+t - 1]] : L.filter(c => c.title.includes(t)); const k = kdau(t); return L.filter(c => kdau(c.title).includes(k) || kdau(c.vol).includes(k)) };
  // Nút Tìm chương trong khung sửa chương: mở danh sách để nhảy thẳng sang chương khác. leave() lưu nháp đang gõ trước khi đi
  function chJump(btn, panel, { wid, cid, chs, leave }) {
    const L = chGroups(chs).flatMap(g => g.L), N = new Map(L.map((c, i) => [c.id, i + 1])), q = panel.querySelector("input"), box = panel.querySelector("div");
    const draw = () => { const F = q.value.trim() ? chHits(L, q.value) : L;
      box.innerHTML = F.map(c => `<a href="#viet/c/${esc(wid)}/${esc(c.id)}"${c.id === cid ? ' aria-current="page"' : ""}><i>${N.get(c.id)}</i><span>${esc(c.title)}</span><small>${esc((c.vol || "").trim())}${c.published ? "" : '<em class="drf">Nháp</em>'}</small></a>`).join("") || '<p class="mu" role="status">Không có chương nào khớp.</p>';
      const x = !q.value.trim() && box.querySelector("[aria-current]"); box.scrollTop = x ? x.offsetTop - box.clientHeight / 2 + x.offsetHeight / 2 : 0 };
    const show = on => { panel.hidden = !on; btn.setAttribute("aria-expanded", on); if (on) { draw(); q.focus() } };
    btn.onclick = () => show(panel.hidden); q.oninput = draw;
    panel.onkeydown = e => { if (e.key === "Escape") { e.preventDefault(); if (q.value) { q.value = ""; draw(); q.focus() } else { show(false); btn.focus() } } else if (e.key === "Enter" && e.target === q && !e.isComposing) { e.preventDefault(); if (q.value.trim()) box.querySelector("a")?.click() } };
    box.onclick = e => { const a = e.target.closest("a"); if (!a) return; if (a.hasAttribute("aria-current")) { e.preventDefault(); return show(false) } leave() };
  }
  const fdBtn = `<button type="button" class="btn sm" id="c_fd" aria-expanded="false" aria-controls="c_fdp">${ic(I.search)}Tìm chương</button>`, fdBox = `<div class="stcfd" id="c_fdp" hidden><input type="search" placeholder="Gõ số (vd 120) hoặc tên chương" aria-label="Tìm chương để sửa" enterkeyhint="go"><div></div></div>`;
  /* ---------- Đọc chương ---------- */
  let readerRequest = 0, readerRoute = 0;
  function stopReader() { readerRequest++; readerRoute++ }
  async function pRead(wid, cid) {
    const request = ++readerRequest, target = app, marker = target.firstChild, hash = location.hash;
    const current = () => request === readerRequest && target.isConnected && document.getElementById("app") === target && target.firstChild === marker && location.hash === hash;
    let result;
    try { result = await Promise.all([sb.from("works").select("id,title,cover_url,mature,genres,author_id,author:profiles(display_name)").eq("id", wid).maybeSingle(), getChapters(wid), sb.from("chapters").select("id,title,vol,content,words,updated_at,published" + (NOTE ? ",note" : "")).eq("id", cid).maybeSingle()]) }
    catch (e) { if (current()) app.innerHTML = errBox(e); return }
    if (!current()) return;
    const [{ data: w }, ch, { data: c, error }] = result;
    if (error) { app.innerHTML = errBox(error); return } if (!w || !c) { app.innerHTML = notice("Không tìm thấy chương này."); return }
    if (gate(w)) { app.innerHTML = gate(w); return }
    document.title = `${c.title}, ${w.title} | Kenrori`; ST._w = w;
    ls.set("st:" + wid, cid); const rs = readSet(wid); { const m = stMeta(wid), np = ch.filter(x => x.published).length; if (m && isFav("st", wid)) { m.n = Math.max(m.n || 0, np); m.s = m.n; ls.set("stm:" + wid, JSON.stringify(m)); navBadge() } } if (!rs.includes(cid)) { rs.push(cid); ls.set("str:" + wid, JSON.stringify(rs)) }
    const L = volOrder(ch.filter(x => x.published || x.id === cid)), i = L.findIndex(x => x.id === cid), base = `#st/${esc(wid)}`, prv = L[i - 1], nx = L[i + 1];
    { const tk = "srd:" + cid, td = new Date().toDateString(); if (!ss.get("nord") && ls.get(tk) !== td && !(me && me.id === w.author_id)) sb.rpc("st_read", { cid }).then(({ error }) => { if (!error) ls.set(tk, td); else if (/st_read|schema cache|Could not find/i.test(error.message || "")) ss.set("nord", "1") }, () => {}) } // đếm lượt đọc (goc-tac-gia.sql)
    try { ls.set("stl:" + wid, JSON.stringify({ t: w.title, c: w.cover_url || "", a: aName(w), ch: ((c.vol || "").trim() ? c.vol.trim() + " - " : "") + c.title, n: ch.filter(x => x.published).length, at: Date.now() })) } catch (e) { }
    RDKEY = d => { const t = L[i + d]; if (t) location.hash = `#st/${wid}/${t.id}` };
    const B = isK(c.content) ? kBody(c.content) : rbody(c.content), op = x => `<option value="${esc(x.id)}" ${x.id === cid ? "selected" : ""}>${esc(x.title)}</option>`;
    const opts = L.some(x => (x.vol || "").trim()) ? (() => { const g = new Map(); L.forEach(x => { const v = (x.vol || "").trim() || "Chương lẻ"; if (!g.has(v)) g.set(v, []); g.get(v).push(x) }); return [...g].map(([v, a]) => `<optgroup label="${esc(v)}">${a.map(op).join("")}</optgroup>`).join("") })() : L.map(op).join("");
    const nav = `<div class="nv"><a class="btn" ${prv ? `href="${base}/${esc(prv.id)}"` : "disabled"}>${ic(I.prev)}Chương trước</a><a class="btn pri" ${nx ? `href="${base}/${esc(nx.id)}"` : "disabled"}>Chương sau${ic(I.next)}</a></div>`;
    app.innerHTML = `<div class="rbar"><a class="t" href="${base}" title="Về trang truyện">${esc(w.title)}</a><select aria-label="Chọn chương" onchange="location.hash='${base}/'+this.value">${opts}</select>${me && me.id === w.author_id ? `<a class="btn" href="#viet/c/${esc(wid)}/${esc(cid)}">${ic(I.edit)}Sửa</a>` : ""}</div>
<header class="rh"><a class="rs" href="${base}">${esc(w.title)}</a>${(c.vol || "").trim() ? `<div class="rv">${esc(c.vol)}</div>` : ""}<h1>${esc(c.title)}</h1><p id="meta">${esc(aName(w))} · ${fmtD(day(c.updated_at))} · ${B.gal ? B.n + " ảnh" : (fmtN(c.words) || "0 chữ") + (B.n ? ", " + B.n + " ảnh" : "")}${c.published ? "" : " · Bản nháp"}</p></header>${nav}
<article id="rd" class="${B.gal ? "rd gal" : `rd novel ${RS.ff} ${RS.bg}${B.k ? " kdx" : ""}`}">${B.html || '<p class="mu">Chương chưa có nội dung.</p>'}</article>${c.note ? `<aside class="anote"><div class="anh">${ic('<path d="M4 20l4-1L19 8l-3-3L5 16z"/><path d="M14 7l3 3"/>')}<b>Lời tác giả</b><a href="#tg/${esc(w.author_id)}">${esc(aName(w))}</a></div><div class="anb">${esc(c.note).split(/\n{2,}/).map(x => `<p>${x.replace(/\n/g, "<br>")}</p>`).join("")}</div></aside>` : ""}${NOTE && c.published ? `<div class="lkr"><button type="button" class="btn lkb" id="lkb" aria-pressed="false"${me && me.id === w.author_id ? ' disabled title="Không thể tự thích chương của mình"' : ""}>${HEART}<span class="lkt">${me && me.id === w.author_id ? "Lượt thích" : "Thích chương này"}</span><b id="lkn"></b></button></div>` : ""}
<section class="endc"><div class="endr">${prv ? `<a class="btn" href="${base}/${esc(prv.id)}">${ic(I.prev)}Chương trước</a>` : ""}${nx ? `<a class="nxc" href="${base}/${esc(nx.id)}"><span>Chương tiếp theo</span><b>${esc(nx.title)}</b>${ic(I.next)}</a>` : `<div class="nxc last"><span>Bạn đã đọc đến chương mới nhất</span><b>Hãy quay lại sau để đọc chương mới</b></div>`}</div><div class="endf"><a href="${base}">Danh sách chương</a>${B.gal || !window.theTrich ? "" : '<button type="button" class="lnk" onclick="theTrich()">Tạo thẻ trích dẫn</button>'}<a href="#tg/${esc(w.author_id)}">Truyện khác của ${esc(aName(w))}</a>${me && me.id !== w.author_id ? `<a href="javascript:void 0" onclick="ST.report('${esc(wid)}','${esc(cid)}')">Báo cáo vi phạm</a>` : ""}</div></section>
<button class="fab" id="rsb" title="Tùy chỉnh đọc" aria-label="Tùy chỉnh đọc" aria-expanded="false" onclick="rsToggle()"><svg class="i" viewBox="0 0 24 24"><path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/></svg></button><div class="rsp" id="rsp" hidden data-kind="novel"></div>`;    if (window.KGP && c.published) KGP.read({ key: `st/${wid}/${cid}`, series: `st/${wid}`, genres: w.genres || [] });
    if (B.k && $("#rd")) { kAdapt($("#rd")); $("#rd").addEventListener("click", e => { const im = e.target.closest("img.kz"); if (im) { LBL = window.RIMG || []; lbShow(+im.dataset.z) } }) }
    if (window.BM && $("#rd") && !B.gal) { BM.init("st/" + wid, cid, $("#rd")); BM.ui("st/" + wid, cid, c.title, `#st/${wid}/${cid}`) }
    if (window.TTS && $("#rd") && !B.gal) TTS.attach({ root: $("#rd"), title: c.title, series: w.title, next: nx ? `#st/${wid}/${nx.id}` : "" });
    if (!B.gal && $("#rd")) {
      if (typeof mountReaderTools === "function") mountReaderTools({ root: $("#rd"), previous: !!prv, next: !!nx, onStep: d => { const t = L[i + d]; if (t) location.hash = `#st/${wid}/${t.id}` } });
      if (typeof mountReadingTime === "function") mountReadingTime($("#rd"));
    }
    if (c.published && (DATA.site.cmt || "anon") === "anon") { const bx = document.createElement("section"); $("#rsb").before(bx); CMT.mount(bx, "st/" + cid) }
    if (NOTE && $("#lkb")) likeInit(wid, cid);
  }
  /* ---------- Thích chương ---------- */
  const HEART = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-9.2-8.6C1.2 8.2 3.1 4.5 6.7 4.5c2.1 0 3.5 1.2 4.3 2.5.8-1.3 2.2-2.5 4.3-2.5 3.6 0 5.5 3.7 3.9 6.9C19 15.6 12 20 12 20z"/></svg>';
  const likeMap = async wid => { try { const { data, error } = await sb.rpc("like_counts", { wid }); if (error) return {}; const M = {}; (data || []).forEach(r => { M[r.chapter_id] = { n: +r.n || 0, mine: !!r.mine } }); return M } catch (e) { return {} } };
  async function likeInit(wid, cid) {
    const b = $("#lkb"); if (!b) return; const M = await likeMap(wid), x = M[cid] || { n: 0, mine: false };
    const paint = (n, on) => { if (!$("#lkb")) return; $("#lkn").textContent = n ? n.toLocaleString("vi-VN") : ""; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); if (!b.disabled) b.querySelector(".lkt").textContent = on ? "Đã thích" : "Thích chương này" };
    paint(x.n, x.mine);
    b.onclick = async () => { if (!me) { toast("Đăng nhập để thích chương"); location.hash = "#viet/dang-nhap"; return } b.disabled = true;
      try { const { data, error } = await sb.rpc("like_toggle", { cid }); if (error) throw error; b.disabled = false; paint(+data.n || 0, !!data.liked); if (data.liked) { b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop") } } catch (e) { toast(viMsg(e)) } finally { b.disabled = false } };
  }

  /* ---------- Trang hồ sơ (tác giả và thành viên) ----------
     Bố cục: phần đầu (ảnh bìa, ảnh đại diện, tên, danh hiệu) rồi hai cột: bên trái số liệu, giới thiệu, truyện;
     bên phải thẻ Tu luyện (js/tuluyen.js điền vào #tg_game). Trên điện thoại xếp thành một cột. */
  const tgDate = (...xs) => { for (const x of xs) { const d = x && new Date(x); if (d && !isNaN(d)) return d } return null };
  const tgN = n => (n || 0).toLocaleString("vi-VN");
  async function pWriter(uid) {
    const [{ data: p }, { data: ws, error }] = await Promise.all([sb.from("profiles").select("*").eq("id", uid).maybeSingle(), sb.from("works").select(WSEL + ",wc:chapters(words,published)").eq("author_id", uid).eq("visibility", "published").eq("hidden", false).order("updated_at", { ascending: false })]);
    if (error) { app.innerHTML = errBox(error); return } if (!p) { app.innerHTML = notice("Không tìm thấy tác giả."); return }
    document.title = `${p.display_name} | Kenrori`;
    const W = ws || [], nch = W.reduce((a, w) => a + cnt(w), 0), words = W.reduce((a, w) => a + (w.wc || []).filter(c => c.published !== false).reduce((x, c) => x + (c.words || 0), 0), 0),
      done = W.filter(w => w.status === "completed").length, joined = tgDate(p.created_at), last = W.length ? tgDate(W[0].updated_at) : null, L = linksOf(p), mine = me && me.id === p.id,
      gm = new Map(); W.forEach(w => (w.genres || []).forEach(g => gm.set(g, (gm.get(g) || 0) + 1))); const topG = [...gm].sort((x, y) => y[1] - x[1]).slice(0, 5).map(x => x[0]);
    const role = { admin: "Quản trị viên", mod: "Kiểm duyệt viên" }[p.role], kind = W.length ? "Tác giả Sáng tác" : "Thành viên";
    const meta = [`<span class="tgk">${kind}</span>`, role ? `<span class="tgk tgr">${role}</span>` : "", joined ? `<span>Tham gia tháng ${joined.getMonth() + 1}/${joined.getFullYear()}</span>` : '<span class="tgj"></span>', last ? `<span>Cập nhật truyện ${ago(day(W[0].updated_at)).toLowerCase()}</span>` : "", p.banned ? '<span class="bad">Tài khoản đang bị khóa</span>' : ""].filter(Boolean).join("");
    const stats = W.length ? `<div class="tgst">${[["Truyện", W.length], ["Chương", nch], ["Chữ", words], ["Hoàn thành", done]].map(([l, v]) => `<div><b>${tgN(v)}</b><span>${l}</span></div>`).join("")}</div>` : "";
    const about = `<div class="tgcard tgab"><h2>Giới thiệu</h2>${p.bio ? `<p class="tgbio">${esc(p.bio)}</p>` : `<p class="tgbio mu">${mine ? 'Bạn chưa viết giới thiệu. <a class="al" href="#viet/ho-so">Thêm vài dòng về mình</a>.' : "Người này chưa viết giới thiệu."}</p>`}
${topG.length ? `<div class="tggn"><span>Hay viết</span>${topG.map(g => `<span class="pill">${esc(g)}</span>`).join("")}</div>` : ""}
${L.length ? `<div class="tgl">${L.map(l => `<a class="btn sm" href="${esc(l.u)}" target="_blank" rel="noopener nofollow ugc">${ic('<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>')}${esc(linkLabel(l))}</a>`).join("")}</div>` : ""}</div>`;
    const works = !W.length && (!mine || !enabled()) ? "" : `<div class="tgcard tgws"><h2>Truyện đã đăng${W.length ? ` <small>${W.length}</small>` : ""}</h2>${W.length ? `<div class="series">${W.map(wCard).join("")}</div>` : `<p class="empty">${mine ? 'Bạn chưa đăng truyện công khai nào. <a class="al" href="#viet/moi">Viết truyện mới</a>' : "Chưa đăng truyện công khai nào."}</p>`}</div>`;
    const acts = `${mine ? `<a class="btn" href="#viet/ho-so">${ic(I.edit)}Sửa hồ sơ</a>` : ""}<button class="btn" id="tg_share" title="Sao chép liên kết trang này">${ic(I.link)}<span>Chia sẻ</span></button>`;
    app.innerHTML = `<section class="tgp${W.length ? "" : " tgnw"}"><div class="tgb" style="--h:${hue(p.display_name)}">${isCover(p.banner_url) ? `<img src="${esc(p.banner_url)}" alt="">` : ""}</div>
<div class="tgh"><div class="tgav">${avHtml(p, "tga")}</div><div class="tgi"><h1>${esc(p.display_name)}</h1><div class="tgtt" id="tg_tt"></div><p class="tgm">${meta}</p></div><div class="tgact">${acts}</div></div>
<div class="tgbody">${stats}${about}<aside class="tgside" id="tg_game"></aside>${works}</div></section>`;
    $("#tg_share").onclick = () => { if (window.shareBox) shareBox(location.href, p.display_name) };
  }

  /* ---------- Góc tác giả: đăng nhập, đăng ký ---------- */
  const afterWriter = async uid => { const pg = $(".tgp"); if (!pg) return; try { if (window.KGP && KGP.on()) await KGP.profile(uid, $("#tg_game"), pg); else { const x = $("#tg_game"); if (x) x.replaceChildren() } } catch { }
    try { const gs = $("#tg_game"); if (gs && window.KGC) await KGC.profileCard(uid, gs); if (gs && !gs.children.length) gs.remove() } catch { }
    if (!$("#tg_game")) pg.classList.add("tgng"); const j = pg.querySelector(".tgj"); if (j) j.remove() };
  function pAuth(mode) {
    document.title = "Góc tác giả | Kenrori";
    const T = { login: "Đăng nhập", reg: "Tạo tài khoản", forgot: "Quên mật khẩu" }[mode] || "Đăng nhập", em = mode === "forgot";
    app.innerHTML = `<section class="authw"><div class="authc stf"><h2>${T}</h2>${mode === "reg" ? `<p class="mu">Một tài khoản dùng chung cho bình luận, Tu luyện và đăng truyện Sáng tác. Tên hiển thị sẽ hiện bên cạnh bình luận và trên truyện bạn đăng.</p>
<label for="a_name">Tên hiển thị</label><input id="a_name" maxlength="40" autocomplete="nickname">` : mode === "forgot" ? `<p class="mu">Nhập email tài khoản, chúng tôi sẽ gửi link đặt lại mật khẩu.</p>` : `<p class="mu">Đăng nhập bằng email và mật khẩu bạn đã đăng ký.</p>`}
<label for="a_email">Email</label><input id="a_email" type="email" autocomplete="email">
${mode === "forgot" ? "" : `<label for="a_pw">Mật khẩu${mode === "reg" ? " <small>(ít nhất 8 ký tự)</small>" : ""}</label><input id="a_pw" type="password" autocomplete="${mode === "reg" ? "new-password" : "current-password"}">`}
${mode === "reg" ? `<label class="ck"><input type="checkbox" id="a_ok"> Tôi đã đọc và đồng ý với <a class="al" href="#noi-quy" target="_blank">nội quy</a></label>` : ""}
<p class="aerr" id="a_err" role="alert"></p><button class="btn pri wide" id="a_go">${mode === "reg" ? "Tạo tài khoản" : mode === "forgot" ? "Gửi link đặt lại" : "Đăng nhập"}</button>
<div class="alinks">${mode === "login" || !mode ? `<a href="#viet/dang-ky">Chưa có tài khoản? Tạo tài khoản</a><a href="#viet/quen-mat-khau">Quên mật khẩu?</a>` : `<a href="#viet/dang-nhap">Đã có tài khoản? Đăng nhập</a>`}</div></div></section>`;
    const err = m => { $("#a_err").textContent = m };
    $("#a_go").onclick = async e => {
      const b = e.currentTarget, email = $("#a_email").value.trim(), pw = $("#a_pw") ? $("#a_pw").value : "";
      if (!/^\S+@\S+\.\S+$/.test(email)) return err("Email không hợp lệ.");
      busy(b, true); err("");
      try {
        const redirectTo = location.origin + location.pathname;
        if (mode === "reg") {
          const name = $("#a_name").value.trim();
          if (name.length < 2) throw new Error("Tên hiển thị cần ít nhất 2 ký tự."); if (pw.length < 8) throw new Error("Mật khẩu cần ít nhất 8 ký tự."); if (!$("#a_ok").checked) throw new Error("Bạn cần đồng ý với nội quy.");
          const { data, error } = await sb.auth.signUp({ email, password: pw, options: { data: { display_name: name }, emailRedirectTo: redirectTo } }); if (error) throw error;
          if (data.session) { me = data.user; await loadProf(); authBtn(); go("#viet") }
          else app.innerHTML = notice(`Đã gửi email xác nhận tới <b>${esc(email)}</b>. Mở thư và bấm link xác nhận để kích hoạt tài khoản, sau đó quay lại đây đăng nhập.`);
        } else if (mode === "forgot") {
          const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo }); if (error) throw error;
          app.innerHTML = notice(`Nếu <b>${esc(email)}</b> có tài khoản, link đặt lại mật khẩu đã được gửi tới hộp thư.`);
        } else {
          const { data, error } = await sb.auth.signInWithPassword({ email, password: pw }); if (error) throw error;
          me = data.user; await loadProf(); authBtn(); const nx = ss.get("stnext"); if (nx) { ss.set("stnext", ""); location.hash = nx } else route();
        }
      } catch (x) { err(viMsg(x)); busy(b, false) }
    };
    app.querySelectorAll("input").forEach(i => i.addEventListener("keydown", e => { if (e.key === "Enter") $("#a_go").click() }));
  }
  function pNewPw() {
    if (!me) return pAuth("login");
    app.innerHTML = `<section class="authw"><div class="authc stf"><h2>Đặt mật khẩu mới</h2><label for="n_pw">Mật khẩu mới <small>(ít nhất 8 ký tự)</small></label><input id="n_pw" type="password" autocomplete="new-password"><p class="aerr" id="a_err" role="alert"></p><button class="btn pri wide" id="n_go">Lưu mật khẩu</button></div></section>`;
    $("#n_go").onclick = async e => { const pw = $("#n_pw").value; if (pw.length < 8) { $("#a_err").textContent = "Mật khẩu cần ít nhất 8 ký tự."; return } busy(e.currentTarget, true); const { error } = await sb.auth.updateUser({ password: pw }); if (error) { $("#a_err").textContent = viMsg(error); busy(e.currentTarget, false); return } toast("Đã đổi mật khẩu"); go("#viet") };
  }

  /* ---------- Góc tác giả: truyện của tôi ----------
     Bố cục: lời chào và lối tắt ở trên; cột trái là số liệu, "Viết tiếp" và danh sách truyện có bộ lọc;
     cột phải là chuỗi ngày viết (lịch 4 tuần) và mốc chữ tiếp theo. */
  async function pMine() {
    document.title = "Góc tác giả | Kenrori"; await loadProf(); authBtn();
    const seen = ls.get("adseen:" + me.id) || null, nil = () => ({ data: null, error: { message: "skip" } });
    const [{ data: ws, error }, sR, cR, dR] = await Promise.all([sb.from("works").select("id,title,cover_url,visibility,hidden,status,mature,updated_at,chapters(count),chs:chapters(id,title,words,published,created_at,updated_at)").eq("author_id", me.id).order("updated_at", { ascending: false }),
      sb.rpc("author_stats", { p_since: seen }).then(r => r, nil), sb.rpc("author_comments", { p_lim: 6 }).then(r => r, nil), sb.rpc("author_daily", { p_days: 14 }).then(r => r, nil)]);
    // Thống kê cần goc-tac-gia.sql; chưa chạy thì trang vẫn như cũ và có một dòng nhắc
    const SM = sR.error || !Array.isArray(sR.data) ? null : Object.fromEntries(sR.data.map(x => [x.work_id, x])), noSql = sR.error && /author_stats|schema cache|Could not find|does not exist/i.test(sR.error.message || "");
    const CM = cR.error ? [] : cR.data || [], DY = dR.error ? [] : dR.data || [], isNew = t => seen && new Date(t) > new Date(seen);
    ls.set("adseen:" + me.id, new Date().toISOString());
    const W = ws || [], allC = W.flatMap(w => (w.chs || []).map(c => Object.assign({ w }, c))), S = error ? new Set() : await stDays(allC), st = streakOf(S), twords = allC.reduce((a, c) => a + (c.words || 0), 0), pubC = allC.filter(c => c.published).length,
      pubW = W.filter(w => w.visibility === "published" && !w.hidden).length, can = prof && !prof.banned, N = n => (n || 0).toLocaleString("vi-VN");
    const nxM = MILES.find(m => m > twords), pvM = [...MILES].reverse().find(m => m <= twords) || 0, mp = nxM ? Math.round((twords - pvM) / (nxM - pvM) * 100) : 100;
    const days = (() => { const D = [], t = new Date(); t.setHours(0, 0, 0, 0); for (let k = 27; k >= 0; k--) { const d = new Date(t); d.setDate(d.getDate() - k); D.push({ on: S.has(dkey(d)), t: d.toLocaleDateString("vi-VN", { weekday: "long", day: "numeric", month: "numeric" }), today: k === 0 }) } return D })();
    const n28 = days.filter(x => x.on).length, lastC = [...allC].sort((x, y) => new Date(y.updated_at) - new Date(x.updated_at))[0];
    const wkd = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"], off = (new Date().getDay() + 6) % 7; // cột cuối là hôm nay
    const wkHead = Array.from({ length: 7 }, (_, i) => wkd[(off + 1 + i) % 7]);
    const pName = esc(prof ? prof.display_name : ""), tabs = [["all", "Tất cả", W.length], ["pub", "Đang đăng", pubW], ["drf", "Nháp", W.filter(w => w.visibility !== "published").length], ...(W.some(w => w.hidden) ? [["hid", "Bị ẩn", W.filter(w => w.hidden).length]] : [])];
    const row = w => { const ch = w.chs || [], pc = ch.filter(c => c.published).length, dc = ch.length - pc, wd = ch.reduce((a, c) => a + (c.words || 0), 0), k = w.hidden ? "hid" : w.visibility === "published" ? "pub" : "drf", ss = STS[w.status];
      return `<div class="adw" data-k="${k}"><a class="adcv th" href="#viet/w/${esc(w.id)}" style="--h:${hue(w.title)}" aria-label="Sửa ${esc(w.title)}">${isCover(w.cover_url) ? imgTag(w.cover_url) : `<span>${esc([...w.title][0] || "?")}</span>`}</a>
<div class="adwb"><a class="adwt" href="#viet/w/${esc(w.id)}">${esc(w.title)}</a><div class="adwc">${k === "hid" ? '<em class="bad">Bị ẩn bởi kiểm duyệt</em>' : k === "pub" ? '<em class="okb">Đã đăng</em>' : '<em class="drf">Nháp</em>'}${ss ? `<em class="adst ${ss[1]}">${ss[0]}</em>` : ""}${w.mature ? '<em class="adm">18+</em>' : ""}</div>
<p class="adwm"><span><b>${N(pc)}</b> chương đã đăng${dc ? `, ${N(dc)} nháp` : ""}</span><span><b>${N(wd)}</b> chữ</span><span>Cập nhật ${ago(day(w.updated_at)).toLowerCase()}</span></p>${SM && k === "pub" ? (x => `<p class="adws">${[["Lượt đọc", '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', x.reads, x.reads7 ? `+${N(x.reads7)} tuần này` : ""], ["Lượt thích", '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>', x.likes, ""], ["Bình luận", '<path d="M4 5h16v11H9l-5 4z"/>', x.cmts, x.new_cmts ? `<em class="adnw">${N(x.new_cmts)} mới</em>` : ""], ["Văn Khí", '<path d="M12 3c2 3 5 5 5 9a5 5 0 0 1-10 0c0-4 3-6 5-9z"/>', x.cexp, ""]].map(([l, i, v, sm]) => `<span title="${l}">${ic(i)}<b>${N(v)}</b><i class="sr">${l}</i>${sm ? `<small>${sm}</small>` : ""}</span>`).join("")}</p>`)(SM[w.id] || { reads: 0, reads7: 0, likes: 0, cmts: 0, new_cmts: 0, cexp: 0 }) : ""}</div>
<div class="adwa">${can ? `<a class="btn sm pri" href="#viet/c/${esc(w.id)}/moi" title="Thêm chương mới cho truyện này">${ic(I.plus)}Chương mới</a>` : ""}<a class="btn sm" href="#viet/w/${esc(w.id)}">${ic(I.edit)}Sửa</a><a class="btn sm" href="#st/${esc(w.id)}" title="Xem như người đọc">${ic('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>')}Xem</a></div></div>` };
    const links = [[`#tg/${esc(me.id)}`, "Trang hồ sơ công khai", '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'], ["#viet/ho-so", "Sửa hồ sơ", null, I.edit], ...(blogOn() ? [["#blog/cua-toi", "Bài blog của tôi", '<path d="M4 4h12l4 4v12H4z"/><path d="M8 12h8M8 16h5"/>']] : []), ...(isMod() ? [["#kiem-duyet", "Kiểm duyệt", null, I.shield || '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>']] : []), ["#noi-quy", "Nội quy Sáng tác", '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M9 9h6M9 13h6"/>']];
    app.innerHTML = `<section class="sec adp">
<header class="adh"><div class="adhi">${avHtml(prof, "adav")}<div><h1>Xin chào, ${pName}</h1><p>${W.length ? `${N(W.length)} truyện, ${N(pubC)} chương đã đăng${st.n ? `, chuỗi ${N(st.n)} ngày viết` : ""}` : "Đây là nơi bạn viết và quản lý truyện của mình."}</p></div></div>
<div class="adha">${can ? `<a class="btn pri" href="#viet/moi">${ic(I.plus)}Viết truyện mới</a>` : ""}</div></header>
<nav class="adnav" aria-label="Lối tắt">${links.map(([h, l, path, raw]) => `<a href="${h}">${ic(raw || path)}${l}</a>`).join("")}<button type="button" onclick="ST.logout()">${ic('<path d="M14 4H6v16h8M10 12h11M17 8l4 4-4 4"/>')}Đăng xuất</button></nav>
${prof && prof.banned ? '<p class="stwarn">Tài khoản của bạn đang bị khóa nên không thể đăng hoặc sửa truyện. Liên hệ ban quản trị nếu bạn nghĩ đây là nhầm lẫn.</p>' : ""}
${error ? errBox(error) : !W.length ? `<div class="adempty"><h2>Bắt đầu truyện đầu tiên</h2><ol><li><b>Tạo truyện</b><span>Đặt tên, viết tóm tắt, chọn thể loại và ảnh bìa.</span></li><li><b>Viết chương</b><span>Chương lưu dạng nháp, chỉ bạn thấy cho tới khi bấm Đăng.</span></li><li><b>Đăng công khai</b><span>Chuyển truyện sang "Đăng công khai" để mọi người đọc và bình luận.</span></li></ol>${can ? `<a class="btn pri" href="#viet/moi">${ic(I.plus)}Viết truyện mới</a>` : ""}</div>` : `<div class="adg"><div class="adm">
${lastC ? `<a class="adcont" href="#viet/c/${esc(lastC.w.id)}/${esc(lastC.id)}"><span class="adci">${ic(I.edit)}</span><span class="adct"><small>Viết tiếp chỗ bạn đang dở</small><b>${esc(lastC.title || "Chương chưa đặt tên")}</b><span>${esc(lastC.w.title)}, ${lastC.published ? "đã đăng" : "bản nháp"}, sửa ${ago(day(lastC.updated_at)).toLowerCase()}</span></span>${ic(I.next)}</a>` : ""}
${SM ? (() => { const T = Object.values(SM), sum = k => T.reduce((a, x) => a + (+x[k] || 0), 0), nc = sum("new_cmts");
  return `<div class="adstat adstat4">${[["Lượt đọc", sum("reads"), sum("reads7") ? `+${N(sum("reads7"))} tuần này` : ""], ["Lượt thích", sum("likes"), ""], ["Bình luận", sum("cmts"), nc ? `<em class="adnw">${N(nc)} mới</em>` : ""], ["Văn Khí", sum("cexp"), ""]].map(([l, v, sm]) => `<div><span>${l}</span><b>${N(v)}</b><small>${sm}</small></div>`).join("")}</div>` })()
  : `<div class="adstat">${[["Truyện", W.length, `${N(pubW)} đang đăng công khai`], ["Chương đã đăng", pubC, allC.length - pubC ? `${N(allC.length - pubC)} chương nháp` : "không có nháp"], ["Tổng số chữ", twords, `trung bình ${N(pubC ? Math.round(allC.filter(c => c.published).reduce((a, c) => a + (c.words || 0), 0) / pubC) : 0)} chữ mỗi chương`]].map(([l, v, sm]) => `<div><span>${l}</span><b>${N(v)}</b><small>${sm}</small></div>`).join("")}</div>${noSql ? '<p class="adsql">Muốn xem lượt đọc, lượt thích, bình luận và Văn Khí của từng truyện, quản trị viên cần chạy file <b>goc-tac-gia.sql</b> trong Supabase.</p>' : ""}`}
<div class="adlh"><h2>Truyện của bạn</h2>${W.length > 2 ? `<div class="adtabs" role="tablist">${tabs.map(([k, l, n], i) => `<button type="button" role="tab" data-f="${k}" aria-selected="${i ? "false" : "true"}"${n || !i ? "" : " disabled"}>${l} <small>${N(n)}</small></button>`).join("")}</div>` : ""}</div>
<div class="adl">${W.map(row).join("")}</div><p class="adhint">Truyện nháp chỉ bạn thấy. Mở truyện, chọn "Đăng công khai" để mọi người đọc được.</p>
${CM.length ? `<div class="adcm"><div class="adlh"><h2>Bình luận gần đây</h2></div><ul>${CM.map(c => `<li${isNew(c.created_at) ? ' class="nw"' : ""}><a href="#st/${esc(c.work_id)}${c.chapter_id ? "/" + esc(c.chapter_id) : ""}"><span class="adcmh"><b>${esc(c.name)}</b>${isNew(c.created_at) ? '<em class="adnw">mới</em>' : ""}<small>${esc(rel(c.created_at))}</small></span><span class="adcmb">${esc(c.body)}</span><small class="adcmw">${c.chapter_title ? esc(c.chapter_title) + ", " : "Bình luận về truyện, "}${esc(c.work_title)}</small></a></li>`).join("")}</ul></div>` : ""}</div>
<aside class="ads">${DY.length && SM ? (() => { const mx = Math.max(1, ...DY.map(x => +x.n)), tot = DY.reduce((a, x) => a + +x.n, 0); return `<div class="adc adrd"><h3>Lượt đọc 14 ngày</h3><div class="admb"><b>${N(tot)}</b><span>lượt đọc</span></div><div class="adbars" role="img" aria-label="${N(tot)} lượt đọc trong 14 ngày">${DY.map(x => `<i style="--v:${Math.round(+x.n / mx * 100)}%" title="${esc(new Date(x.d).toLocaleDateString("vi-VN", { day: "numeric", month: "numeric" }))}: ${N(+x.n)} lượt"></i>`).join("")}</div><p class="adfs mu">Mỗi người đọc được tính một lượt mỗi chương mỗi ngày. Bạn tự đọc truyện mình thì không tính.</p></div>` })() : ""}<div class="adc adfire${st.n >= 2 ? " hot" : ""}"><div class="adfh"><span class="adfl">${ic('<path d="M12 22c4 0 7-2.8 7-7 0-3.5-2.2-6-4.2-8.2-.4 2-1.6 3.4-3.1 3.9C12.3 7.5 11 4.6 8.6 2.5 8.9 6 5 8.9 5 15c0 4.2 3 7 7 7z"/>')}</span><div><b>${N(st.n)}</b><span>ngày viết liên tiếp</span></div></div>
<p class="adfs">${st.today ? "Hôm nay bạn đã viết. Giữ nhịp nhé." : st.n ? "Viết vài dòng hôm nay để giữ chuỗi." : "Viết hôm nay để bắt đầu chuỗi mới."}</p>
<div class="adcal" role="img" aria-label="Có viết ${n28} trong 28 ngày qua">${wkHead.map(d => `<span class="adwd">${d}</span>`).join("")}${days.map(x => `<i class="${x.on ? "on" : ""}${x.today ? " td" : ""}" title="${esc(x.t)}${x.on ? ": có viết" : ""}"></i>`).join("")}</div>
<p class="adfs mu">${N(n28)} trên 28 ngày gần đây có viết</p></div>
<div class="adc admile"><h3>Mốc chữ tiếp theo</h3>${nxM ? `<div class="admb"><b>${N(twords)}</b><span>/ ${N(nxM)} chữ</span></div><div class="kxb"><i style="width:${mp}%"></i></div><p class="adfs mu">Còn ${N(nxM - twords)} chữ nữa</p>` : `<p class="adfs">Bạn đã vượt mọi cột mốc, ${N(twords)} chữ.</p>`}</div></aside></div>`}</section>`;
    const tb = $(".adtabs"); if (tb) tb.onclick = e => { const b = e.target.closest("button[data-f]"); if (!b || b.disabled) return; tb.querySelectorAll("button").forEach(x => x.setAttribute("aria-selected", x === b ? "true" : "false")); const f = b.dataset.f; app.querySelectorAll(".adw").forEach(r => { r.hidden = f !== "all" && r.dataset.k !== f }) };
  }

  /* ---------- Sửa truyện ---------- */
  async function resizeCover(f) {
    const bm = await createImageBitmap(f), k = Math.min(1, 700 / bm.width), c = document.createElement("canvas"); c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k); c.getContext("2d").drawImage(bm, 0, 0, c.width, c.height);
    let b = await new Promise(r => c.toBlob(r, "image/webp", .85)); if (!b || b.type !== "image/webp") b = await new Promise(r => c.toBlob(r, "image/jpeg", .85)); return b;
  }
  // Tạo hoặc cập nhật trang chia sẻ (ảnh bìa, tên, tóm tắt khi dán link) qua hàm "gh" trên máy chủ. Lỗi thì bỏ qua.
  async function stPage(id) { try { await init(); const { data, error } = await sb.functions.invoke("gh", { body: { a: "stpage", id } }); return !error && data && data.ok ? data.url || true : false } catch (e) { return false } }
  async function pWorkEdit(id) {
    let w = { title: "", summary: "", genres: [], status: "ongoing", visibility: "draft", mature: false, cover_url: null }, ch = [];
    if (id) { const { data, error } = await sb.from("works").select("*").eq("id", id).maybeSingle(); if (error || !data) { app.innerHTML = notice("Không tìm thấy truyện."); return } if (data.author_id !== me.id && !isMod()) { app.innerHTML = notice("Bạn không phải tác giả của truyện này."); return } w = data; ch = await getChapters(id) }
    ST._vcw = id; ST._vc = id && "vol_covers" in w ? w.vol_covers || {} : null; ST._vi = {}; // _vc: null khi máy chủ chưa có cột vol_covers thì không hiện nút Ảnh bìa
    document.title = (id ? "Sửa truyện" : "Viết truyện mới") + " | Kenrori";
    const gsel = new Set(w.genres || []);
    app.innerHTML = `<section class="sec stf wed">${id ? `<div class="sh wedhd"><a class="cover" href="#st/${esc(id)}" style="--h:${hue(w.title)}" aria-label="Xem truyện">${isCover(w.cover_url) ? imgTag(w.cover_url) : ""}<b>${esc(w.title)}</b></a><div><a class="wedbk" href="#viet">${ic(I.prev)}Góc tác giả</a><h2>${esc(w.title)}</h2><p>${w.hidden ? '<em class="bad">Bị ẩn</em>' : w.visibility === "published" ? '<em class="okb">Đã đăng</em>' : '<em class="drf">Nháp</em>'}<span>${ch.filter(c => c.published).length} chương đã đăng</span><span>${fmtN(ch.reduce((a, c) => a + (c.words || 0), 0)) || "0 chữ"}</span></p></div></div>` : `<div class="sh"><h2>Viết truyện mới</h2><a class="more all" href="#viet">Về Góc tác giả</a></div>`}
<div class="wedg${id ? "" : " new"}"><div class="wedi blsc"><h3>Thông tin truyện</h3><label for="w_t">Tên truyện</label><input id="w_t" maxlength="150" value="${esc(w.title)}" placeholder="Tên truyện của bạn">
${FAN ? `<label>Loại truyện</label><div class="seg wkd" role="radiogroup" aria-label="Loại truyện"><button type="button" role="radio" data-k="original" aria-checked="${w.kind !== "fanfic"}" class="${w.kind !== "fanfic" ? "on" : ""}">Sáng tác gốc</button><button type="button" role="radio" data-k="fanfic" aria-checked="${w.kind === "fanfic"}" class="${w.kind === "fanfic" ? "on" : ""}">Đồng nhân</button></div>
<div id="w_fdw" ${w.kind === "fanfic" ? "" : "hidden"}><label for="w_fd">Nguyên tác <small>truyện, game hay anime mà bạn viết tiếp</small></label><input id="w_fd" maxlength="100" list="w_fdl" value="${esc(w.fandom || "")}" placeholder="Ví dụ: Đấu La Đại Lục, Naruto, Genshin Impact"><datalist id="w_fdl"></datalist><small class="mu">Nhân vật và thế giới thuộc về tác giả nguyên tác. Hãy viết câu chuyện của riêng bạn, không chép lại nội dung gốc.</small></div>` : ""}
<label for="w_s">Tóm tắt <small id="w_sn"></small></label><textarea id="w_s" maxlength="3000" rows="6" placeholder="Giới thiệu ngắn để người đọc biết truyện nói về gì">${esc(w.summary)}</textarea>
<label>Thể loại <small id="w_gc"></small></label><div class="stchips">${[...new Set([...GENRES, ...(w.genres || [])])].map(g => `<button type="button" class="fc${gsel.has(g) ? " on" : ""}" data-g="${esc(g)}" aria-pressed="${gsel.has(g)}">${esc(g)}</button>`).join("")}</div>
<div class="stgadd"><input id="w_gn" maxlength="30" placeholder="Thể loại khác, ví dụ: Xuyên không" aria-label="Thêm thể loại khác"><button type="button" class="btn sm" id="w_ga">${ic(I.plus)}Thêm</button></div></div>
<aside class="weds"><div class="blsc wedp"><div class="wedcv"><label class="stcv" for="w_cv" title="Bấm để chọn ảnh bìa"><img id="w_prev" alt="" onerror="this.hidden=true;document.getElementById('w_ph').hidden=false" ${isCover(w.cover_url) ? `src="${esc(w.cover_url)}"` : "hidden"}><span id="w_ph" ${isCover(w.cover_url) ? "hidden" : ""}>${ic(I.img)}Chọn ảnh</span></label><input id="w_cv" type="file" accept="image/png,image/jpeg,image/webp" hidden>
<div class="wedcvt"><b>Ảnh bìa</b><small>Chọn ảnh xong có thể kéo, phóng to để chọn phần đẹp nhất. Khung bìa tỉ lệ 7:10.</small><span class="wedcvb"><label class="btn sm" for="w_cv">${isCover(w.cover_url) ? "Đổi ảnh" : "Chọn ảnh"}</label><button type="button" class="btn sm" id="w_cva"${isCover(w.cover_url) ? "" : " hidden"}>Chỉnh lại</button></span></div></div>
<label for="w_v">Hiển thị</label><select id="w_v"><option value="draft" ${w.visibility !== "published" ? "selected" : ""}>Bản nháp, chỉ mình tôi thấy</option><option value="published" ${w.visibility === "published" ? "selected" : ""}>Đăng công khai</option></select>
<label for="w_st">Tình trạng</label><select id="w_st">${Object.entries(STS).map(([k, [l]]) => `<option value="${k}" ${w.status === k ? "selected" : ""}>${l}</option>`).join("")}</select>
<label class="blsw wedsw"><input type="checkbox" id="w_m" ${w.mature ? "checked" : ""}><span class="blswt" aria-hidden="true"></span><span><b>Truyện 18+</b><small>Có nội dung chỉ dành cho người từ 18 tuổi</small></span></label>
<label class="ck wedok" id="w_okw" ${w.visibility === "published" ? "hidden" : ""}><input type="checkbox" id="w_ok"><span>Tôi xác nhận đây là truyện do tôi tự viết (đồng nhân thì đã ghi đúng nguyên tác) và tuân thủ <a class="al" href="#noi-quy" target="_blank">nội quy</a></span></label>
<p class="aerr" id="w_err" role="alert"></p><div class="blpa${id ? "" : " one"}"><button class="btn pri" id="w_save">${id ? "Lưu thay đổi" : "Tạo truyện"}</button>${id ? `<a class="btn" href="#st/${esc(id)}">Xem truyện</a>` : ""}</div></div></aside>
${id ? `<div class="wedr"><div class="blsc wedc"><div class="wedh"><h3>Chương <small>${ch.length}</small></h3><a class="btn sm pri" href="#viet/c/${esc(id)}/moi">${ic(I.plus)}Thêm chương</a></div>${ch.length ? `${ch.length > 5 ? '<div class="wqb"><input id="wq" type="search" placeholder="Tìm chương: gõ số (vd 120) hoặc tên" aria-label="Tìm chương trong truyện này" enterkeyhint="go"><span id="wqn" role="status"></span></div>' : ""}${chList(id, ch)}
<details class="stvd" id="so_box"><summary>Tự sắp xếp lại chương</summary><p class="mu">Xếp lại theo số trong tên chương (Chương 12, Chapter 12, 第12章…), trong từng tập, và xếp các tập theo số tập. Mở đầu lên đầu, Ngoại truyện và Lời bạt xuống cuối tập. Chương không có số (ví dụ NHÂN VẬT) giữ nguyên chỗ. Xem trước rồi mới áp dụng.</p><div class="soa"><button class="btn" id="so_pv" type="button">Xem trước</button>${ss.get("soundo:" + id) ? '<button class="btn" id="so_un" type="button">Hoàn tác lần sắp xếp trước</button>' : ""}</div><div id="so_out"></div></details><details class="stvd"><summary>Chia chương vào tập</summary><p class="mu">Gán một dãy chương vào cùng một tập. Để trống tên tập nếu muốn bỏ các chương đó ra khỏi tập.</p><div class="stg4"><div><label for="v_n">Tên tập</label><input id="v_n" list="w_vl" maxlength="100" placeholder="Tập 1"></div><div><label for="v_a">Từ chương số</label><input id="v_a" type="number" min="1" max="${ch.length}" value="1"></div><div><label for="v_b">Đến chương số</label><input id="v_b" type="number" min="1" max="${ch.length}" value="${ch.length}"></div><div><button class="btn" id="v_go">Gán tập</button></div></div></details>
<details class="stvd frd"><summary>Tìm và thay trong cả bộ <small class="mu">đổi tên nhân vật, sửa một từ viết sai ở mọi chương</small></summary>
<div class="frg"><div><label for="fr_f">Tìm</label><input id="fr_f" maxlength="200" placeholder="Ví dụ: Tạ Vân Trầm"></div><div><label for="fr_r">Thay bằng</label><input id="fr_r" maxlength="200" placeholder="Để trống nếu muốn xóa chữ đó"></div></div>
<div class="fro"><label><input type="checkbox" id="fr_w" checked> Chỉ thay nguyên từ <small class="mu">(tìm "An" không đụng tới "Anh")</small></label><label><input type="checkbox" id="fr_c"> Phân biệt chữ hoa, chữ thường</label><label><input type="checkbox" id="fr_t" checked> Thay cả trong tên chương</label><label><input type="checkbox" id="fr_s"> Thay cả trong tóm tắt truyện</label></div>
<div class="fra"><button class="btn" id="fr_go">Tìm thử</button><button class="btn pri" id="fr_do" disabled>Thay tất cả</button><button class="btn" id="fr_undo" hidden>Hoàn tác lần thay vừa rồi</button><span class="mu" id="fr_st" role="status" aria-live="polite"></span></div>
<ol class="frl" id="fr_l"></ol></details>` : '<p class="empty">Chưa có chương nào. Bấm "Thêm chương" để viết chương đầu tiên.</p>'}</div>
<div class="blsc" id="w_ill"><div class="wedh"><h3>Ảnh minh họa theo tập</h3></div><p class="mu">Chọn tập rồi chọn ảnh (chọn được nhiều ảnh một lúc). Ảnh được đăng thành chương "Minh họa" đứng đầu tập đó, và nếu tập chưa có ảnh bìa riêng thì ảnh đầu tiên làm ảnh bìa của tập. Muốn chèn ảnh vào giữa chương, mở chương đó và bấm "Chèn ảnh minh họa".</p>
<div class="stg4 stil2"><div><label for="i_v">Tập</label><input id="i_v" list="w_vl" maxlength="100" placeholder="Để trống nếu truyện không chia tập"></div><div><button class="btn pri" id="i_go">${ic(I.img)}Chọn ảnh và đăng</button><input id="i_f" type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple hidden></div></div>
<div id="i_ls"></div></div>
<div class="weddz"><span><b>Xóa truyện</b><small>Xóa cả truyện và mọi chương, không khôi phục được.</small></span><button class="btn sm dngb" id="w_del">Xóa truyện</button></div></div>` : ""}</div></section>
${id ? `<datalist id="w_vl">${volsOf(ch).map(v => `<option value="${esc(v)}">`).join("")}</datalist>` : ""}`;
    ST._ch = ch;
    if (id) { // chia trang Sửa truyện thành 3 thẻ: Chương / Thông tin truyện / Công cụ
      const G = $(".wedg"), R = $(".wedr"), tl = document.createElement("div"); tl.className = "blsc wedtl"; tl.innerHTML = '<div class="wedh"><h3>Công cụ cho cả bộ</h3></div>';
      document.querySelectorAll(".wedc details.stvd").forEach(d => tl.appendChild(d)); if (tl.children.length > 1) R.insertBefore(tl, $("#w_ill"));
      $(".wedi").appendChild($(".weddz"));
      const tb = document.createElement("div"); tb.className = "utabs wedt"; tb.setAttribute("role", "tablist"); tb.setAttribute("aria-label", "Phần cần sửa");
      tb.innerHTML = [["ch", `Chương <em class="libn q">${ch.length}</em>`], ["info", "Thông tin truyện"], ["tool", "Công cụ"]].map(([k, l]) => `<button type="button" role="tab" data-t="${k}">${l}</button>`).join("");
      $(".wed .sh").after(tb);
      const tab = t => { G.dataset.tab = t; ss.set("wedt", t); tb.querySelectorAll("button").forEach(b => { const on = b.dataset.t === t; b.classList.toggle("on", on); b.setAttribute("aria-selected", on) }) };
      tb.onclick = e => { const b = e.target.closest("[data-t]"); if (b) { tab(b.dataset.t); scrollTo(0, 0) } };
      tab(["ch", "info", "tool"].includes(ss.get("wedt")) ? ss.get("wedt") : "ch");
      if ($("#so_box") && ch.length > 1) { const h = $(".wedc .wedh"), bt = document.createElement("button"); bt.type = "button"; bt.className = "btn sm"; bt.textContent = "Tự sắp xếp"; bt.title = "Xếp lại chương theo số trong tên, xem trước rồi mới áp dụng";
        if (h) { h.insertBefore(bt, h.lastElementChild); bt.onclick = () => { tab("tool"); $("#so_box").open = true; $("#so_pv").click(); $("#so_box").scrollIntoView({ block: "start", behavior: "smooth" }) } } }
      // Tìm chương: ẩn bớt dòng ngay trên danh sách nên các nút chuyển chỗ, đổi tập, xóa vẫn dùng được trên kết quả
      const wq = $("#wq"), gs = [...document.querySelectorAll(".wedc .stvg")], was = new Map(gs.map(d => [d, d.open]));
      if (wq) { const rows = [...document.querySelectorAll(".wedc .stli")];
        const find = () => { const q = wq.value.trim(), H = q ? new Set(chHits(chGroups(ch).flatMap(g => g.L), q).map(c => c.id)) : null; $(".wedc .stvgs")?.classList.toggle("tim", !!H); WQ = q ? { id, q: wq.value } : null;
          rows.forEach(x => x.hidden = !!H && !H.has(x.dataset.cid)); gs.forEach(d => { const co = !H || !!d.querySelector(".stli:not([hidden])"); d.hidden = !co; d.open = H ? co : was.get(d) });
          $("#wqn").textContent = !H ? "" : H.size ? `${H.size} chương khớp` : "Không có chương nào khớp" };
        wq.oninput = find; wq.onkeydown = e => { if (e.key === "Enter" && !e.isComposing) { const x = wq.value.trim() && rows.find(x => !x.hidden); if (x) location.hash = x.querySelector("a.stb").getAttribute("href") } };
        if (WQ?.id === id) { wq.value = WQ.q; find() } }
      gs.forEach(d => d.addEventListener("toggle", () => { if (wq?.value.trim() || was.get(d) === d.open) return; was.set(d, d.open); let o = {}; try { o = JSON.parse(ls.get("stvo:" + id) || "{}") } catch (e) {} o[d.dataset.g] = d.open; ls.set("stvo:" + id, JSON.stringify(o)) }));
    }
    if (id) {
      const IM = await illMap(ch), IL = ch.filter(c => IM[c.id]);
      IL.forEach(c => { const v = (c.vol || "").trim(); if (v) ST._vi[v] ??= IM[c.id][0] }); // tập chưa có bìa riêng: ảnh nhỏ cạnh tên là ảnh minh họa mà người đọc đang thấy
      document.querySelectorAll(".wedc .stvg").forEach(d => { const im = d.querySelector(".stvth"), u = im?.hidden && ST._vi[d.dataset.g.slice(2)]; if (u && !im.src) { im.src = u; im.hidden = false } });
      $("#i_ls").innerHTML = IL.length ? IL.map(c => `<div class="stil"><div class="stilh"><b>${esc((c.vol || "").trim() || "Không thuộc tập nào")}</b><small>${esc(c.title)}, ${IM[c.id].length} ảnh${c.published ? "" : ", bản nháp"}</small><a class="btn sm" href="#viet/c/${esc(id)}/${esc(c.id)}">Sửa, xếp lại ảnh</a></div><div class="stth">${IM[c.id].map(u => `<img src="${esc(u)}" alt="" loading="lazy">`).join("")}</div></div>`).join("") : '<p class="empty">Chưa có ảnh minh họa nào.</p>';
      $("#i_go").onclick = () => $("#i_f").click();
      $("#i_f").onchange = async e => {
        const fs = [...e.target.files].filter(IMGOK), b = $("#i_go"); e.target.value = ""; if (!fs.length) return toast("Hãy chọn ảnh JPG, PNG, WebP hoặc GIF"); if (fs.length > 30) return toast("Mỗi lần đăng tối đa 30 ảnh");
        const vol = $("#i_v").value.trim(); b.disabled = true;
        try {
          const urls = await upIll(fs, (i, n) => { b.textContent = `Đang tải ảnh ${i}/${n}...` }), add = urls.map(u => `[img:${u}]`).join("\n"), ex = IL.find(c => (c.vol || "").trim() === vol);
          let r;
          if (ex) { const { data: o } = await sb.from("chapters").select("content").eq("id", ex.id).maybeSingle(); r = await sb.from("chapters").update({ content: ((o && o.content) || "").trim() + "\n" + add }).eq("id", ex.id).select("id").single() }
          else {
            const inV = ch.filter(c => (c.vol || "").trim() === vol); let ord = ch.reduce((a, x) => Math.max(a, x.ord || 0), 0) + 1;
            if (vol && inV.length) { ord = Math.min(...inV.map(c => c.ord || 0)); await shiftOrd(id, ord, ch) }
            r = await sb.from("chapters").insert({ work_id: id, title: "Minh họa", vol, ord, content: add, published: true }).select("id").single();
          }
          if (r.error) throw r.error; toast(`Đã đăng ${urls.length} ảnh minh họa${vol ? " cho " + vol : ""}`); route();
        } catch (x) { toast(viMsg(x)); b.disabled = false; b.innerHTML = `${ic(I.img)}Chọn ảnh và đăng` }
      };
      if (ch.length) frInit(id);
      if ($("#so_pv")) $("#so_pv").onclick = () => { const cur = chGroups(ch).flatMap(g => g.L), nw = autoOrder(ch), mv = nw.filter((c, i) => cur[i] !== c).length, box = $("#so_out");
        if (!mv) { box.innerHTML = '<p class="sook">Thứ tự chương đã đúng, không cần đổi gì.</p>'; return }
        const unk = ch.filter(c => !chKey(c.title)).length;
        box.innerHTML = `<p class="mu"><b>Sẽ đổi chỗ ${mv} chương.</b>${unk ? ` ${unk} chương không có số trong tên được giữ nguyên chỗ.` : ""} Chương có nhãn màu là chương bị dời.</p><ol class="sol">${nw.map((c, i) => { const o = cur.indexOf(c); return `<li${o !== i ? ' class="mv"' : ""}><span class="stn">${i + 1}</span><span>${(c.vol || "").trim() ? `<em class="vtag">${esc(c.vol.trim())}</em>` : ""}${esc(c.title)}</span>${o !== i ? `<small>trước đây ở vị trí ${o + 1}</small>` : ""}</li>` }).join("")}</ol><div class="soa"><button class="btn pri" id="so_ok" type="button">Áp dụng thứ tự mới</button><button class="btn" id="so_no" type="button">Hủy</button></div>`;
        $("#so_no").onclick = () => box.innerHTML = "";
        $("#so_ok").onclick = async e => { const b = e.target; b.disabled = true; const old = ch.map(c => [c.id, c.ord || 0]), ch2 = nw.map((c, i) => [c, i + 1]).filter(([c, o]) => (c.ord || 0) !== o); let k = 0;
          for (const [c, o] of ch2) { b.textContent = `Đang lưu ${++k}/${ch2.length}...`; const { error } = await sb.from("chapters").update({ ord: o }).eq("id", c.id); if (error) { b.disabled = false; b.textContent = "Áp dụng thứ tự mới"; return toast(viMsg(error)) } }
          ss.set("soundo:" + id, JSON.stringify(old)); toast(`Đã sắp xếp lại ${mv} chương`); route() } };
      if ($("#so_un")) $("#so_un").onclick = async e => { let old = []; try { old = JSON.parse(ss.get("soundo:" + id) || "[]") } catch (x) {} if (!old.length || !confirm("Trả các chương về thứ tự trước lần sắp xếp vừa rồi?")) return; e.target.disabled = true;
        for (const [cid, o] of old) { const c = ch.find(x => x.id === cid); if (c && (c.ord || 0) !== o) { const { error } = await sb.from("chapters").update({ ord: o }).eq("id", cid); if (error) { e.target.disabled = false; return toast(viMsg(error)) } } }
        ss.del("soundo:" + id); toast("Đã trả về thứ tự cũ"); route() };
      if (ch.length) $("#v_go").onclick = async e => {
        const a = Math.max(1, +$("#v_a").value || 1), z = Math.min(ch.length, +$("#v_b").value || ch.length), vol = $("#v_n").value.trim();
        if (a > z) return toast("Số chương bắt đầu phải nhỏ hơn số chương kết thúc");
        busy(e.currentTarget, true); const { error } = await sb.from("chapters").update({ vol }).in("id", chGroups(ch).flatMap(g => g.L).slice(a - 1, z).map(c => c.id)); // số chương theo đúng số đang hiện trong danh sách
        if (error) { busy(e.currentTarget, false); return toast(viMsg(error)) } toast(vol ? `Đã gán chương ${a} đến ${z} vào ${vol}` : `Đã bỏ chương ${a} đến ${z} khỏi tập`); route();
      };
    }
    let cvFile = null;
    let cvSrc = isCover(w.cover_url) ? w.cover_url : null; // ảnh gốc để chỉnh lại nhiều lần mà không mờ dần
    const cvEdit = async src => { const b = await cropImg(src, { r: .7, W: 700, H: 1000, title: "Chỉnh ảnh bìa truyện" }); if (!b) return; cvSrc = src; cvFile = b; $("#w_prev").src = URL.createObjectURL(b); $("#w_prev").hidden = false; $("#w_ph").hidden = true; const lb = $(".wedcvt label.btn"); if (lb) lb.textContent = "Đổi ảnh"; $("#w_cva").hidden = false };
    $("#w_cv").onchange = e => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; if (!IMGOK(f)) return toast("Hãy chọn ảnh JPG, PNG hoặc WebP"); cvEdit(f) };
    $("#w_cva").onclick = () => { if (cvSrc) cvEdit(cvSrc) };
    const gCnt = () => { $("#w_gc").textContent = `(đã chọn ${gsel.size}/10)` }, sCnt = () => { $("#w_sn").textContent = `(${$("#w_s").value.length.toLocaleString("vi-VN")}/3.000 ký tự)` }; gCnt(); sCnt(); $("#w_s").addEventListener("input", sCnt);
    $(".stchips").onclick = e => { const b = e.target.closest(".fc"); if (!b) return; const g = b.dataset.g; if (gsel.has(g)) gsel.delete(g); else if (gsel.size < 10) gsel.add(g); else return toast("Chọn tối đa 10 thể loại"); b.classList.toggle("on", gsel.has(g)); b.setAttribute("aria-pressed", gsel.has(g)); gCnt() };
    const gAdd = () => { let g = $("#w_gn").value.replace(/\s+/g, " ").replace(/[<>#,]/g, "").trim().slice(0, 30); if (g.length < 2) return toast("Tên thể loại cần ít nhất 2 ký tự"); g = g[0].toLocaleUpperCase("vi") + g.slice(1);
      const ex = [...document.querySelectorAll(".stchips .fc")].find(b => b.dataset.g.toLocaleLowerCase("vi") === g.toLocaleLowerCase("vi"));
      if (gsel.size >= 10 && !(ex && gsel.has(ex.dataset.g))) return toast("Chọn tối đa 10 thể loại");
      if (ex) { gsel.add(ex.dataset.g); ex.classList.add("on"); ex.setAttribute("aria-pressed", "true") } else { const b = document.createElement("button"); b.type = "button"; b.className = "fc on"; b.dataset.g = g; b.textContent = g; b.setAttribute("aria-pressed", "true"); $(".stchips").appendChild(b); gsel.add(g) } gCnt();
      $("#w_gn").value = ""; toast(`Đã chọn thể loại "${ex ? ex.dataset.g : g}"`) };
    $("#w_ga").onclick = gAdd; $("#w_gn").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); gAdd() } };
    $("#w_v").onchange = e => { $("#w_okw").hidden = e.target.value !== "published" || w.visibility === "published" };
    let WK = w.kind === "fanfic" ? "fanfic" : "original";
    if (FAN) { $(".wkd").onclick = e => { const b = e.target.closest("[data-k]"); if (!b) return; WK = b.dataset.k; document.querySelectorAll(".wkd button").forEach(x => { const on = x.dataset.k === WK; x.classList.toggle("on", on); x.setAttribute("aria-checked", on) }); $("#w_fdw").hidden = WK !== "fanfic"; if (WK === "fanfic") $("#w_fd").focus() };
      sb.rpc("st_fandoms", {}).then(({ data }) => { const d = $("#w_fdl"); if (d && data) d.innerHTML = data.map(x => `<option value="${esc(x.fandom)}">`).join("") }, () => {}) }
    $("#w_save").onclick = async e => {
      const b = e.currentTarget, err = m => { $("#w_err").textContent = m }, title = $("#w_t").value.trim(), vis = $("#w_v").value;
      if (!title) return err("Hãy nhập tên truyện."); if (FAN && WK === "fanfic" && !$("#w_fd").value.trim()) { $("#w_fd").focus(); return err("Truyện đồng nhân cần ghi tên nguyên tác.") } if (vis === "published" && w.visibility !== "published" && !$("#w_ok").checked) return err("Hãy xác nhận truyện do bạn tự viết và tuân thủ nội quy trước khi đăng công khai.");
      busy(b, true); err("");
      try {
        let cover_url = w.cover_url || null;
        if (cvFile) { const blob = await resizeCover(cvFile), ext = blob.type === "image/webp" ? "webp" : "jpg", path = `${me.id}/${Date.now()}.${ext}`; const up = await sb.storage.from("covers").upload(path, blob, { contentType: blob.type, upsert: false }); if (up.error) throw up.error; cover_url = sb.storage.from("covers").getPublicUrl(path).data.publicUrl }
        const row = { title, summary: $("#w_s").value.trim(), genres: [...gsel], status: $("#w_st").value, visibility: vis, mature: $("#w_m").checked, cover_url };
        if (FAN) { row.kind = WK; row.fandom = WK === "fanfic" ? $("#w_fd").value.trim() : null }
        const r = id ? await sb.from("works").update(row).eq("id", id).select("id").single() : await sb.from("works").insert(row).select("id").single();
        if (r.error) throw r.error; stPage(r.data.id); toast(id ? "Đã lưu thay đổi" : "Đã tạo truyện. Giờ hãy thêm chương đầu tiên."); if (!id) ss.set("wedt", "ch"); id ? route() : go("#viet/w/" + r.data.id);
      } catch (x) { err(viMsg(x)); busy(b, false) }
    };
    if (id) $("#w_del").onclick = async () => { if (!confirm(`Xóa truyện "${w.title}" cùng toàn bộ ${ch.length} chương? Không thể khôi phục.`)) return; const { error } = await sb.from("works").delete().eq("id", id); if (error) return toast(viMsg(error)); toast("Đã xóa truyện"); go("#viet") };
  }

  /* ---------- Sửa chương ---------- */
  async function pChapEdit(wid, cid) {
    const { data: w } = await sb.from("works").select("id,title,author_id,genres").eq("id", wid).maybeSingle();
    if (!w) { app.innerHTML = notice("Không tìm thấy truyện."); return } if (w.author_id !== me.id && !isMod()) { app.innerHTML = notice("Bạn không phải tác giả của truyện này."); return }
    let c = { title: "", content: "", published: true, vol: "" }, isNew = cid === "moi";
    const chs = await getChapters(wid);
    if (!isNew) { const { data } = await sb.from("chapters").select("*").eq("id", cid).maybeSingle(); if (!data) { app.innerHTML = notice("Không tìm thấy chương."); return } c = data }
    else { const nv = ss.get("newvol"); ss.del("newvol"); if (nv !== null && nv !== undefined) c.vol = nv; else if (chs.length) c.vol = chs[chs.length - 1].vol || "" }
    if (isK(c.content) || !onlyImgs(c.content)) return pChapEditK(w, wid, cid, c, isNew, chs); // chương chỉ có ảnh minh họa vẫn dùng khung cũ để xếp ảnh
    const dk = `stdr:${wid}:${cid}`; let dr = null; try { dr = JSON.parse(ls.get(dk) || "null") } catch (e) {}
    const hasDr = dr && (dr.t !== c.title || dr.c !== c.content || (dr.v ?? c.vol ?? "") !== (c.vol || ""));
    document.title = (isNew ? "Thêm chương" : "Sửa chương") + " | Kenrori";
    app.innerHTML = `<section class="sec stf"><div class="sh"><h2>${isNew ? "Thêm chương" : "Sửa chương"}</h2>${chs.length > 1 ? fdBtn : ""}<a class="more all" href="#viet/w/${esc(wid)}">Về truyện</a></div>${chs.length > 1 ? fdBox : ""}<p class="lead">${esc(w.title)}</p>
${hasDr ? `<p class="stwarn" id="c_dr">Có bản nháp chưa lưu trên máy này (${esc(new Date(dr.at).toLocaleString("vi-VN"))}). <button class="lnk" id="c_rs">Khôi phục</button> · <button class="lnk" id="c_rx">Bỏ qua</button></p>` : ""}
<div class="stg2b"><div><label for="c_t">Tên chương</label><input id="c_t" maxlength="200" value="${esc(c.title)}" placeholder="Chương 1: ..."></div><div><label for="c_v">Tập <small>(không bắt buộc)</small></label><input id="c_v" list="c_vl" maxlength="100" value="${esc(c.vol || "")}" placeholder="Tập 1"><datalist id="c_vl">${volsOf(chs).map(v => `<option value="${esc(v)}">`).join("")}</datalist></div></div>
<label for="c_c">Nội dung <small id="c_n"></small></label>
<div class="sttb"><button type="button" class="btn sm" id="c_img">${ic(I.img)}Chèn ảnh minh họa</button><input id="c_if" type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple hidden><button type="button" class="btn sm" id="c_rvb" aria-expanded="false" title="AI đề xuất cách viết hay hơn, bạn duyệt từng đoạn">Rà soát văn phong AI</button><button type="button" class="btn sm" id="c_fc" title="Ẩn mọi thứ khác, chỉ còn trang viết (Esc để thoát)">${ic(I.book)}Tập trung</button><span class="stgl"><label for="c_goal">Mục tiêu</label><select id="c_goal">${[0, 500, 1000, 1500, 2000, 3000, 5000].map(n => `<option value="${n}">${n ? n.toLocaleString("vi-VN") + " chữ" : "Không đặt"}</option>`).join("")}</select></span><small>Ảnh được chèn ngay sau đoạn có con trỏ. Có thể kéo thả hoặc dán ảnh vào ô nội dung. Thêm chú thích: <code>[img:...|chú thích]</code></small></div>
<div class="stgb" id="c_gb" hidden><div class="stgbt"><span id="c_gt"></span><span id="c_gs"></span></div><div class="stgbb"><i id="c_gi"></i></div></div>
<textarea id="c_c" class="stbig" maxlength="${MAXC}" placeholder="Mỗi đoạn một dòng. Để một dòng trống hoặc xuống dòng giữa các đoạn.">${esc(c.content)}</textarea>
<div class="stims" id="c_ims" hidden></div><div id="c_rvw" hidden></div>
<label class="ck"><input type="checkbox" id="c_p" ${c.published ? "checked" : ""}> Đăng công khai <small>(bỏ chọn để lưu nháp, chỉ bạn thấy)</small></label>
<p class="aerr" id="c_err" role="alert"></p><div class="acts"><button class="btn pri" id="c_save" title="Ctrl+S">Lưu chương</button><button class="btn" id="c_pv">Xem trước</button>${isNew ? "" : `<a class="btn" href="#st/${esc(wid)}/${esc(cid)}">Xem trên web</a>`}<small class="stas" id="c_as" aria-live="polite"></small></div></section>
<section class="sec" id="c_pvw" hidden><div class="sh"><h2>Xem trước</h2></div><header class="rh"><h1 id="c_pvt"></h1></header><article class="rd novel ${RS.ff} ${RS.bg}" id="c_pvc"></article></section>`;
    const ta = $("#c_c"), fresh = new Set();
    const ims = () => { const L = imgsIn(ta.value), bx = $("#c_ims"); bx.hidden = !L.length; bx.innerHTML = L.length ? `<b>Ảnh trong chương (${L.length})</b><div>${L.map((x, j) => `<span class="stim"><button type="button" data-go="${j}" title="Tìm ảnh này trong nội dung"><img src="${esc(x.u)}" alt="" loading="lazy"></button><button type="button" class="x" data-rm="${j}" title="Gỡ ảnh khỏi chương" aria-label="Gỡ ảnh ${j + 1}">✕</button></span>`).join("")}</div>` : "" };
    const w0s = words(c.content || ""); let gHit = false;
    const gUpd = () => { if (!$("#c_goal")) return; const g = +($("#c_goal").value || 0), wn = words(ta.value), d = wn - w0s, bx = $("#c_gb"); bx.hidden = !g && !d; if (bx.hidden) return; const pc = g ? Math.min(100, wn / g * 100) : 0;
      $("#c_gt").textContent = g ? (wn >= g ? `Đạt mục tiêu ${g.toLocaleString("vi-VN")} chữ` : `${wn.toLocaleString("vi-VN")} / ${g.toLocaleString("vi-VN")} chữ, còn ${(g - wn).toLocaleString("vi-VN")}`) : "";
      $("#c_gs").textContent = d ? `${d > 0 ? "+" : ""}${d.toLocaleString("vi-VN")} chữ trong lần viết này` : ""; $("#c_gi").style.width = pc + "%"; bx.classList.toggle("ok", !!g && wn >= g); bx.querySelector(".stgbb").hidden = !g;
      if (g && wn >= g && !gHit && d > 0) { gHit = true; toast(`Đạt mục tiêu ${g.toLocaleString("vi-VN")} chữ cho chương này`) } if (g && wn < g) gHit = false; const fz = $("#stfz .stfzn"); if (fz) fz.textContent = `${wn.toLocaleString("vi-VN")} chữ${g ? ` / ${g.toLocaleString("vi-VN")}` : ""}` };
    const upd = () => { const n = ta.value.length, k = imgsIn(ta.value).length; $("#c_n").textContent = `(${words(ta.value).toLocaleString("vi-VN")} chữ${k ? `, ${k} ảnh` : ""}, ${n.toLocaleString("vi-VN")}/${MAXC.toLocaleString("vi-VN")} ký tự)`; ims(); gUpd() };
    $("#c_goal").value = String(+ls.get("stgoal") || 0); upd();
    $("#c_goal").onchange = e => { ls.set("stgoal", e.target.value); gHit = words(ta.value) >= +e.target.value; gUpd() };
    $("#c_fc").onclick = () => stFocus(true, ta, gUpd);
    // Rà soát văn phong: dùng khung chung trong js/dich.js, khóa AI là khóa người dùng đã lưu ở Công cụ dịch
    let RVW = null; const gnr = (w.genres || []).join(" ").toLowerCase(), g0 = /tu tiên|tiên hiệp|kiếm hiệp|võ thuật|cổ đại|huyền huyễn|cung đấu/.test(gnr) ? "tienhiep" : /isekai|fantasy|dị giới/.test(gnr) ? "isekai" : /đô thị|ngôn tình|hiện đại/.test(gnr) ? "dothi" : /học đường|slice|hài hước|romcom|đời thường/.test(gnr) ? "ln" : "auto";
    $("#c_rvb").onclick = async () => { const b = $("#c_rvb"); if (!ta.value.trim()) return toast("Chương chưa có nội dung để rà soát");
      if (!RVW) { b.disabled = true; try { if (!window.KDICH) await loadJs("js/dich.js") } catch (e) { b.disabled = false; return toast("Không tải được công cụ rà soát, thử lại sau") } b.disabled = false;
        RVW = KDICH.rvMount($("#c_rvw"), { what: "chương", author:true, genre: g0, getText: () => ta.value, setText: v => { ta.value = v; ta.dispatchEvent(new Event("input")) }, skip: l => !!imgOf(l) || /^([*\-–—=~·•]\s*){3,}$/.test(l), onClose: () => { b.classList.remove("on"); b.setAttribute("aria-expanded", false) } }) }
      const on = RVW.toggle(); b.classList.toggle("on", on); b.setAttribute("aria-expanded", on) };
    let tmr = 0; const eT = $("#c_t"), eV = $("#c_v"), keepNow = () => { clearTimeout(tmr); tmr = 0; ls.set(dk, JSON.stringify({ t: eT.value, c: ta.value, v: eV.value, at: Date.now() })) };
    if ($("#c_fd")) chJump($("#c_fd"), $("#c_fdp"), { wid, cid, chs, leave: () => { if (tmr) keepNow(); if (keep.n && ls.get(dk)) toast("Đã giữ nháp chương vừa sửa trên máy này") } });
    const keep = () => { keep.n = 1; clearTimeout(tmr); tmr = setTimeout(() => { keepNow(); const a = $("#c_as"); if (a && eT.isConnected) a.textContent = "Bản nháp tự lưu trên máy này lúc " + new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) }, 800) };
    ["c_t", "c_c", "c_v"].forEach(i => $("#" + i).addEventListener("input", () => { upd(); keep() }));
    if (hasDr) { $("#c_rs").onclick = () => { $("#c_t").value = dr.t; ta.value = dr.c; if (dr.v != null) $("#c_v").value = dr.v; upd(); $("#c_dr").remove() }; $("#c_rx").onclick = () => { ls.del(dk); $("#c_dr").remove() } }
    const lineAt = (v, j) => { const L = v.split("\n"); let n = -1, pos = 0; for (let i = 0; i < L.length; i++) { if (imgOf(L[i].trim()) && ++n === j) return [pos, pos + L[i].length]; pos += L[i].length + 1 } return null };
    const insImgs = urls => { // chèn sau dòng đang có con trỏ, mỗi ảnh một dòng riêng
      const v = ta.value; let p = ta.selectionStart ?? v.length; if (p > 0 && v[p - 1] !== "\n") { const e = v.indexOf("\n", p); p = e < 0 ? v.length : e }
      const pre = v.slice(0, p), post = v.slice(p), add = urls.map(u => `[img:${u}]`).join("\n"), A = (pre && !pre.endsWith("\n") ? "\n" : "") + add + (post && !post.startsWith("\n") ? "\n" : "");
      ta.value = pre + A + post; const q = pre.length + A.length; ta.focus(); ta.setSelectionRange(q, q); upd(); keep();
    };
    const doUp = async files => {
      files = [...files].filter(IMGOK); if (!files.length) return toast("Hãy chọn ảnh JPG, PNG, WebP hoặc GIF"); if (files.length > 20) return toast("Mỗi lần chèn tối đa 20 ảnh");
      const b = $("#c_img"); if (b.disabled) return; b.disabled = true;
      try { const urls = await upIll(files, (i, n) => { b.textContent = `Đang tải ảnh ${i}/${n}...` }); urls.forEach(u => fresh.add(u)); insImgs(urls); toast(`Đã chèn ${urls.length} ảnh. Nhớ bấm Lưu chương.`) } catch (x) { toast(viMsg(x)) }
      b.disabled = false; b.innerHTML = `${ic(I.img)}Chèn ảnh minh họa`;
    };
    $("#c_img").onclick = () => $("#c_if").click(); $("#c_if").onchange = e => { const f = [...e.target.files]; e.target.value = ""; doUp(f) };
    ta.addEventListener("paste", e => { const f = [...((e.clipboardData && e.clipboardData.files) || [])]; if (f.some(IMGOK)) { e.preventDefault(); doUp(f) } });
    ta.addEventListener("dragover", e => { if ([...e.dataTransfer.types].includes("Files")) { e.preventDefault(); ta.classList.add("drop") } });
    ta.addEventListener("dragleave", () => ta.classList.remove("drop"));
    ta.addEventListener("drop", e => { ta.classList.remove("drop"); const f = [...e.dataTransfer.files]; if (f.length) { e.preventDefault(); doUp(f) } });
    $("#c_ims").onclick = e => { const g = e.target.closest("[data-go]"), r = e.target.closest("[data-rm]"); const k = g ? +g.dataset.go : r ? +r.dataset.rm : -1; if (k < 0) return; const at = lineAt(ta.value, k); if (!at) return;
      if (g) { ta.focus(); ta.setSelectionRange(at[0], at[1]); const lh = parseFloat(getComputedStyle(ta).lineHeight) || 24; ta.scrollTop = Math.max(0, ta.value.slice(0, at[0]).split("\n").length * lh - ta.clientHeight / 2); return }
      ta.value = ta.value.slice(0, at[0]) + ta.value.slice(at[1] + (ta.value[at[1]] === "\n" ? 1 : 0)); upd(); keep() };
    $("#c_pv").onclick = () => { $("#c_pvw").hidden = false; $("#c_pvt").textContent = $("#c_t").value || "Chưa có tên chương"; const B = rbody(ta.value, true); $("#c_pvc").className = B.gal ? "rd gal" : `rd novel ${RS.ff} ${RS.bg}`; $("#c_pvc").innerHTML = B.html || '<p class="mu">Chưa có nội dung.</p>'; $("#c_pvw").scrollIntoView({ behavior: "smooth" }) };
    $("#c_save").onclick = async e => {
      const b = e.currentTarget, err = m => { $("#c_err").textContent = m }, title = $("#c_t").value.trim(), content = $("#c_c").value.normalize("NFC");
      if (!title) return err("Hãy nhập tên chương."); if (!content.trim()) return err("Chương chưa có nội dung.");
      busy(b, true); err("");
      try {
        const row = { title, content, vol: $("#c_v").value.trim(), published: $("#c_p").checked }; if (NOTE && $("#c_note")) row.note = $("#c_note").value.trim() || null;
        let r;
        if (isNew) { const ch = await getChapters(wid); row.work_id = wid; row.ord = ch.reduce((a, x) => Math.max(a, x.ord || 0), 0) + 1; r = await sb.from("chapters").insert(row).select("id").single() }
        else r = await sb.from("chapters").update(row).eq("id", cid).select("id").single();
        if (r.error) throw r.error; ls.del(dk);
        const keepU = new Set(imgsIn(content).map(x => x.u)); [...fresh].filter(u => !keepU.has(u)).forEach(u => { fresh.delete(u); rmImg(u) }); // ảnh vừa tải rồi gỡ ra thì xóa khỏi kho
        clearTimeout(tmr); tmr = 0; stDayLog(); stFocus(false);
        await pDone({ wid, wt: w.title, cid: r.data.id, title, pub: row.published, isNew, wasPub: !isNew && !!c.published, w0: isNew ? 0 : (c.words || 0), content });
      } catch (x) { err(viMsg(x)); busy(b, false) }
    };
  }

  /* ---------- Công cụ xử lý chữ cho khung soạn có định dạng (giống trang quản trị): tách dấu, dọn, nối dòng, tìm và thay, soát chính tả ----------
     Làm việc trên từng đoạn của khung soạn, giữ nguyên chữ đậm, màu chữ, ảnh. Mỗi lần dùng đều Hoàn tác được. */
  const KTB = "p,h1,h2,h3,h4,li,blockquote,figcaption,td,th";
  const KTPUNC = /[.!?…:;"”’»」』）)\]~\-—–]$/;
  function kTools(E, host, kopt = {}) {
    const ed = E.el; let undo = null;
    host.innerHTML = `<div class="ktl" role="toolbar" aria-label="Công cụ xử lý chữ"><button type="button" class="btn sm" data-t="nfc" title="Gộp dấu bị tách rời (chữ chép từ PDF, Word), xóa ký tự vô hình">Sửa lỗi tách dấu</button><button type="button" class="btn sm" data-t="clean" title="Xóa khoảng trắng thừa, gộp các dòng trống liền nhau">Dọn văn bản</button><button type="button" class="btn sm" data-t="join" title="Nối đoạn bị ngắt giữa câu (chép từ PDF, ảnh chụp). Đoạn kết thúc bằng dấu câu được giữ nguyên">Nối dòng bị ngắt</button><button type="button" class="btn sm" data-t="rp" aria-expanded="false">Tìm và thay</button><button type="button" class="btn sm" data-t="vc" aria-expanded="false" title="Tìm từ viết sai, đặt dấu sai chỗ, lỗi dấu câu. Chạy ngay trên máy, không cần mạng">Soát chính tả</button><button type="button" class="btn sm" data-t="rv" aria-expanded="false" title="AI đề xuất cách viết hay hơn, bạn duyệt từng đoạn. Dùng khóa AI bạn đã lưu ở Công cụ dịch">Rà soát văn phong</button><span class="ktm" role="status" aria-live="polite"></span><button type="button" class="lnk ktu" data-t="undo" hidden>Hoàn tác</button></div>
<div class="ktp ktrp" hidden><div class="ktrg"><input id="kt_f" placeholder="Tìm chữ..." aria-label="Chữ cần tìm"><input id="kt_r" placeholder="Thay bằng..." aria-label="Thay bằng"></div><div class="ktro"><label class="ck"><input type="checkbox" id="kt_c"> Phân biệt hoa thường</label><label class="ck"><input type="checkbox" id="kt_w"> Chỉ cả từ</label><small class="mu" id="kt_n"></small></div><div class="ktra"><button type="button" class="btn sm" data-t="fnext">Tìm tiếp</button><button type="button" class="btn sm" data-t="rone">Thay chỗ này</button><button type="button" class="btn sm pri" data-t="rall">Thay tất cả</button></div></div>
<div class="ktp ktvc" hidden></div><div class="ktp ktrv" hidden></div>`;
    const $h = s => host.querySelector(s), msg = m => { $h(".ktm").textContent = m || "" };
    const snap = () => { undo = E.get(); $h(".ktu").hidden = false };
    const fire = () => { ed.querySelectorAll("b,i,u,s,em,strong,span,a,sub,sup").forEach(x => { if (!x.textContent && !x.querySelector("img,br")) x.remove() }); ed.normalize(); ed.dispatchEvent(new Event("input", { bubbles: true })) };
    // các đoạn lá (không chứa đoạn khác) và chữ bên trong, kèm vị trí để đổi ngược ra vùng chọn
    const blocks = () => [...ed.querySelectorAll(KTB)].filter(b => !b.querySelector(KTB) && !b.closest(".kemb")).map(b => { const N = []; let t = ""; const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { if (n.parentElement.closest(".kemb")) continue; N.push({ n, s: t.length }); t += n.data } return { b, N, t } });
    const pos = (B, i, end) => { for (let k = B.N.length - 1; k >= 0; k--) if (end && i > 0 ? B.N[k].s < i : B.N[k].s <= i) return [B.N[k].n, Math.min(i - B.N[k].s, B.N[k].n.data.length)]; return [B.b, 0] };
    const rng = (B, s, e) => { const r = document.createRange(), a = pos(B, s), z = e > s ? pos(B, e, true) : a; r.setStart(a[0], a[1]); r.setEnd(z[0], z[1]); return r };
    const put = (B, s, e, txt) => { const r = rng(B, s, e); r.deleteContents(); if (txt) r.insertNode(document.createTextNode(txt)) }; // sửa từ cuối lên đầu nên vị trí phía trước không lệch
    const show = r => { ed.focus({ preventScroll: true }); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); const el = r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentElement; el && el.scrollIntoView({ block: "center", behavior: "smooth" }) };
    const texts = () => { const L = []; const w = document.createTreeWalker(ed, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (!n.parentElement.closest(".kemb")) L.push(n); return L };
    const TF = {
      nfc: () => { let c = 0; texts().forEach(n => { const v = n.data.normalize("NFC").replace(/[\u200B-\u200D\u2060\uFEFF\u00AD]/g, ""); if (v !== n.data) { n.data = v; c++ } }); return c },
      clean: () => { let c = 0; texts().forEach(n => { const v = n.data.replace(/[ \t\u00A0]{2,}/g, " "); if (v !== n.data) { n.data = v; c++ } });
        blocks().forEach(B => { const f = B.N[0], l = B.N[B.N.length - 1]; if (f && /^\s+/.test(f.n.data)) { f.n.data = f.n.data.replace(/^\s+/, ""); c++ } if (l && /\s+$/.test(l.n.data) && l.n.data.trim()) { l.n.data = l.n.data.replace(/\s+$/, ""); c++ } });
        const empty = el => el.tagName === "P" && !el.textContent.trim() && !el.querySelector("img,.kemb,figure,hr");
        [...ed.children].forEach(el => { if (empty(el) && (!el.previousElementSibling || empty(el.previousElementSibling))) { el.remove(); c++ } });
        while (ed.lastElementChild && empty(ed.lastElementChild) && ed.children.length > 1) { ed.lastElementChild.remove(); c++ }
        return c },
      join: () => { let c = 0; for (let a = ed.firstElementChild; a; ) { const b = a.nextElementSibling; if (!b) break; const ta = a.textContent.trim(), tb = b.textContent.trim();
          if (a.tagName === "P" && b.tagName === "P" && ta && tb && !a.querySelector("img,.kemb") && !b.querySelector("img,.kemb") && !KTPUNC.test(ta) && /^[\p{Ll}\d,(“"'‘«]/u.test(tb)) { a.append(" ", ...b.childNodes); b.remove(); a.normalize(); c++ } else a = b }
        return c }
    };
    const run = k => { if (!ed.textContent.trim()) return msg("Chưa có nội dung để xử lý."); const before = E.get(); const c = TF[k](); if (!c || E.get() === before) return msg("Không có gì cần sửa."); undo = before; $h(".ktu").hidden = false; fire(); msg(k === "join" ? `Đã nối ${c} chỗ bị ngắt.` : "Đã xử lý xong.") };
    // Tìm và thay
    const esc2 = t => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = () => { const f = $h("#kt_f").value; if (!f) return null; const w = $h("#kt_w").checked; return new RegExp(w ? `(?<![\\p{L}\\p{N}_])${esc2(f)}(?![\\p{L}\\p{N}_])` : esc2(f), "gu" + ($h("#kt_c").checked ? "" : "i")) };
    const hits = () => { const R = re(); if (!R) return []; const H = []; blocks().forEach(B => { for (const m of B.t.matchAll(R)) H.push({ B, s: m.index, e: m.index + m[0].length }) }); return H };
    const cnt = () => { const n = hits().length; $h("#kt_n").textContent = $h("#kt_f").value ? (n ? `${n} kết quả` : "Không tìm thấy") : "" };
    let cur = -1;
    const fnext = () => { const H = hits(); if (!H.length) { cnt(); return null } cur = (cur + 1) % H.length; show(rng(H[cur].B, H[cur].s, H[cur].e)); $h("#kt_n").textContent = `${cur + 1}/${H.length} kết quả`; return H[cur] };
    $h("#kt_f").addEventListener("input", () => { cur = -1; cnt() }); ["kt_c", "kt_w"].forEach(i => $h("#" + i).addEventListener("change", () => { cur = -1; cnt() }));
    $h("#kt_f").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); fnext() } });
    // Soát chính tả
    const vcIgn = new Set(), dictK = "vcd:st", dict = () => { const S = new Set(vcIgn); try { JSON.parse(ls.get(dictK) || "[]").forEach(w => S.add("w:" + w)) } catch (e) {} return S };
    let VL = [], VB = [];
    const vcRun = async () => { const p = $h(".ktvc"); if (!window.VNC) { p.innerHTML = '<p class="mu">Đang tải bộ soát chính tả...</p>'; try { await loadJs("js/vncheck.js") } catch (e) { p.innerHTML = '<p class="aerr">Không tải được bộ soát chính tả. Kiểm tra mạng rồi thử lại.</p>'; return } }
      VB = blocks(); const all = VB.map(B => B.t).join("\n"), F = VNC.freqOf(all); let at = 0; const offs = VB.map(B => { const o = at; at += B.t.length + 1; return o });
      VL = VNC.check(all, { ignore: dict(), freq: F }).map(x => { if (x.id === "nfc") return x; let k = offs.length - 1; while (k > 0 && offs[k] > x.s) k--; return { ...x, bi: k, bs: x.s - offs[k], be: Math.min(x.e - offs[k], VB[k].t.length) } }); vcDraw() };
    const ctx = x => { const t = VB[x.bi].t, a = Math.max(0, x.bs - 40), b = Math.min(t.length, x.be + 40), w = t.slice(x.bs, x.be); return (a ? "…" : "") + esc(t.slice(a, x.bs)) + `<mark>${w.trim() ? esc(w) : "␣"}</mark>` + esc(t.slice(x.be, b)) + (b < t.length ? "…" : "") };
    const vcDraw = () => { const p = $h(".ktvc"); if (VL.length === 1 && VL[0].id === "nfc") { p.innerHTML = `<div class="ktvh"><b>Có chữ bị tách dấu hoặc ký tự vô hình</b><button type="button" class="btn sm pri" data-t="nfc">Sửa lỗi tách dấu</button></div><p class="mu">Thường do chép từ PDF, Word. Sửa xong web sẽ soát tiếp.</p>`; return }
      const sure = VL.filter(x => x.sure && x.f.length);
      p.innerHTML = `<div class="ktvh"><b>${VL.length ? `Tìm thấy ${VL.length} chỗ cần xem` : "Không thấy lỗi nào"}</b>${sure.length ? `<button type="button" class="btn sm pri" data-t="vsure" title="Chỉ sửa các lỗi chắc chắn: lỗi hay gặp, c/k, g/gh, ng/ngh, dấu đặt sai chỗ, khoảng trắng">Sửa nhanh ${sure.length} lỗi chắc chắn</button>` : ""}<button type="button" class="btn sm" data-t="vre">Soát lại</button></div>
<div class="ktvl">${VL.slice(0, 150).map((x, i) => `<div class="ktvi"><button type="button" class="ktvc2" data-vg="${i}" title="Tới chỗ này">${ctx(x)}</button><div class="ktvb"><small>${esc(x.m)}</small><span>${x.f.slice(0, 3).map((f, j) => `<button type="button" class="btn sm" data-vf="${i}:${j}">${f === "" ? "Xóa" : esc(f.trim() ? f : "␣")}</button>`).join("")}${/^w:/.test(x.id) ? `<button type="button" class="lnk" data-vd="${i}" title="Từ này đúng (tên riêng, từ địa phương). Không báo nữa trên máy này">Từ đúng</button>` : ""}<button type="button" class="lnk" data-vi="${i}">Bỏ qua</button></span></div></div>`).join("")}${VL.length > 150 ? `<p class="mu">Còn ${VL.length - 150} chỗ nữa. Sửa bớt rồi bấm Soát lại.</p>` : ""}</div>` };
    const vcFix = (L) => { snap(); [...L].sort((a, b) => b.bi - a.bi || b.bs - a.bs).forEach(x => { if (x.f.length) put(VB[x.bi], x.bs, x.be, x.f[0]) }); fire(); vcRun() };
    // Rà soát văn phong: mỗi đoạn lá trong khung soạn là một đoạn; nhận sửa thì thay chữ của đoạn đó
    const beforeReview=new WeakMap();
    let RVW = null; const rvItems = () => blocks().filter(B => B.t.trim() && !B.b.querySelector("img,figure,.kemb") && !/^([*\-–—=~·•]\s*){3,}$/.test(B.t.trim())).map(B => ({ B, t: B.t.replace(/\s+/g, " ").trim(), fmt: !!B.b.querySelector("b,strong,i,em,u,s,a,mark,font,span[style],sub,sup,br") }));
    const rvOpen = async b => { const p = $h(".ktrv"); if (!RVW) { if (!ed.textContent.trim()) return msg("Chưa có nội dung để rà soát."); b.disabled = true; try { if (!window.KDICH) await loadJs("js/dich.js") } catch (x) { b.disabled = false; return msg("Không tải được công cụ rà soát, thử lại sau.") } b.disabled = false;
        RVW = KDICH.rvMount(p, { what: "chương", author:true, genre: kopt.genre || "auto", items: () => rvItems().map(x => ({ t: x.t, fmt: x.fmt })), put: (i, v,undo) => {
          const it=rvItems()[i];if(!it)return;
          const node=it.B.b;
          if(undo&&beforeReview.has(node)){
            node.replaceChildren(...beforeReview.get(node));beforeReview.delete(node);
          }else{
            beforeReview.set(node,Array.from(node.childNodes));
            node.textContent=v;
          }
          fire();
        }, onClose: () => { p.hidden = true; $("#c_style_ai")?.setAttribute("aria-expanded","false"); b.setAttribute("aria-expanded", false) } }) }
      const on = RVW.toggle(); p.hidden = !on; $("#c_style_ai")?.setAttribute("aria-expanded",String(on)); b.setAttribute("aria-expanded", on) };
    host.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const t = b.dataset.t; if (b.closest(".ktrv") && t !== "rv") return; if (t === "rv") return rvOpen(b);
      if (t === "nfc" || t === "clean" || t === "join") { run(t); if (!$h(".ktvc").hidden) vcRun(); return }
      if (t === "undo") { if (undo != null) { E.set(isK(undo) ? kClean(undo.slice(KHTML.length)) : ""); undo = null; b.hidden = true; fire(); msg("Đã hoàn tác."); if (!$h(".ktvc").hidden) vcRun() } return }
      if (t === "rp" || t === "vc") { const p = $h(t === "rp" ? ".ktrp" : ".ktvc"), open = p.hidden; p.hidden = !open; b.setAttribute("aria-expanded", open); if (open) { if (t === "rp") { const s = String(getSelection()).trim(); if (s && s.length < 60 && ed.contains(getSelection().anchorNode)) $h("#kt_f").value = s; $h("#kt_f").focus(); cnt() } else vcRun() } return }
      if (t === "fnext") return fnext();
      if (t === "rone") { const H = hits(); if (!H.length) return cnt(); const h = H[Math.max(0, cur)] || H[0]; snap(); put(h.B, h.s, h.e, $h("#kt_r").value); fire(); cur--; fnext() || cnt(); return }
      if (t === "rall") { const H = hits(); if (!H.length) return cnt(); snap(); [...H].reverse().forEach(h => put(h.B, h.s, h.e, $h("#kt_r").value)); fire(); cur = -1; cnt(); msg(`Đã thay ${H.length} chỗ.`); return }
      if (t === "vsure") return vcFix(VL.filter(x => x.sure && x.f.length));
      if (t === "vre") return vcRun();
      if (b.dataset.vg != null) { const x = VL[+b.dataset.vg]; return show(rng(VB[x.bi], x.bs, x.be)) }
      if (b.dataset.vf) { const [i, j] = b.dataset.vf.split(":").map(Number), x = VL[i]; snap(); put(VB[x.bi], x.bs, x.be, x.f[j]); fire(); return vcRun() }
      if (b.dataset.vi != null) { vcIgn.add(VL[+b.dataset.vi].id); return vcRun() }
      if (b.dataset.vd != null) { const w = VL[+b.dataset.vd].w.toLowerCase().normalize("NFC"); let L = []; try { L = JSON.parse(ls.get(dictK) || "[]") } catch (e) {} if (!L.includes(w)) L.push(w); ls.set(dictK, JSON.stringify(L.slice(-2000))); toast(`Đã thêm "${w}" vào từ điển trên máy này`); return vcRun() } });
  }

  /* ---------- Soạn chương có định dạng (màu chữ, cỡ chữ, căn lề, ảnh...) bằng khung soạn giống Blog ---------- */
  const MAXK = 200000;
  const kBody = t => { const R = kRender(t); window.RIMG = R.imgs; return { gal: false, k: true, n: R.imgs.length, html: R.html } };
  const kWords = t => (kText(t).match(/\S+/g) || []).length;
  const txtToK = t => lines(t).map(l => { const m = imgOf(l); if (m) return `<figure class="kimg"><img src="${esc(m.u)}" alt="">${m.c ? `<figcaption>${esc(m.c)}</figcaption>` : ""}</figure>`; return IMTOK.test(l) ? "" : `<p>${esc(l)}</p>` }).join("");
  const toK = t => isK(t) ? kClean(String(t).slice(KHTML.length)) : txtToK(t);
  async function pChapEditK(w, wid, cid, c, isNew, chs) {
    const dk = `stdr:${wid}:${cid}`; let dr = null; try { dr = JSON.parse(ls.get(dk) || "null") } catch (e) {}
    const hasDr = dr && (dr.t !== c.title || dr.c !== c.content || (dr.v ?? c.vol ?? "") !== (c.vol || ""));
    const fresh = new Set(), wasTxt = !isNew && !!String(c.content || "").trim() && !isK(c.content);
    document.title = (isNew ? "Thêm chương" : "Sửa chương") + " | Kenrori";
    const tlOpen = ls.get("stcetl") === "1";
    app.innerHTML = `<section class="sec stf stce stce2"><div class="stceh"><a class="stceback" href="#viet/w/${esc(wid)}" title="Về trang truyện">${ic(I.prev)}<span>${esc(w.title)}</span></a><span class="stcehr"><h2>${isNew ? "Chương mới" : "Sửa chương"}</h2>${chs.length > 1 ? fdBtn : ""}</span></div>${chs.length > 1 ? fdBox : ""}
${hasDr ? `<p class="stwarn" id="c_dr">Có bản nháp chưa lưu trên máy này (${esc(new Date(dr.at).toLocaleString("vi-VN"))}). <button class="lnk" id="c_rs">Khôi phục</button> · <button class="lnk" id="c_rx">Bỏ qua</button></p>` : ""}
<input id="c_t" class="stct" maxlength="200" value="${esc(c.title)}" placeholder="Tên chương, ví dụ Chương 1: Khởi đầu" aria-label="Tên chương">
<div class="stcem"><label class="stcev"><span>Tập</span><input id="c_v" list="c_vl" maxlength="100" value="${esc(c.vol || "")}" placeholder="không bắt buộc" aria-label="Tập (không bắt buộc)"><datalist id="c_vl">${volsOf(chs).map(v => `<option value="${esc(v)}">`).join("")}</datalist></label><span class="stgl"><label for="c_goal">Mục tiêu</label><select id="c_goal">${[0, 500, 1000, 1500, 2000, 3000, 5000].map(n => `<option value="${n}">${n ? n.toLocaleString("vi-VN") + " chữ" : "Không đặt"}</option>`).join("")}</select></span><button type="button" class="btn sm" id="c_style_ai" aria-expanded="false" aria-controls="c_kt">Rà soát văn phong AI</button><button type="button" class="btn sm stctlb" id="c_tlb" aria-expanded="${tlOpen}" aria-controls="c_tl">Công cụ<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button></div>
<div class="stctl" id="c_tl"${tlOpen ? "" : " hidden"}><div class="stctlr"><button type="button" class="btn sm" id="c_gdo" aria-expanded="false" aria-controls="c_gw">${ic(I.dl)}Nhập từ Google Docs hoặc Word</button></div><div id="c_kt"></div></div>
<div class="blembw" id="c_gw" hidden><input id="c_gu" type="url" placeholder="Dán link Google Docs, ví dụ https://docs.google.com/document/d/..." aria-label="Link Google Docs"><button type="button" class="btn sm pri" id="c_ggo">Lấy nội dung</button><span class="mu">hoặc</span><button type="button" class="btn sm" id="c_gfb">Chọn file Word (.docx)</button><input type="file" id="c_gf" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" hidden><button type="button" class="btn sm" id="c_gx">Đóng</button>
<small id="c_gk" class="mu">Tài liệu cần bật chia sẻ "Bất kỳ ai có đường liên kết". Giữ được chữ đậm, nghiêng, màu chữ, màu tô, cỡ chữ, căn lề, danh sách và ảnh. Nội dung lấy về được chèn vào chỗ con trỏ, sửa tiếp thoải mái.</small></div>
<div class="stgb" id="c_gb" hidden><div class="stgbt"><span id="c_gt"></span><span id="c_gs"></span></div><div class="stgbb"><i id="c_gi"></i></div></div>
<div id="c_ed"></div>${NOTE ? `<details class="stnote"${c.note ? " open" : ""}><summary>Lời tác giả <small class="mu">hiện ở cuối chương, tách khỏi nội dung truyện</small></summary><textarea id="c_note" maxlength="3000" rows="3" placeholder="Nhắn gửi người đọc: lời cảm ơn, lịch ra chương, giải thích thêm...">${esc(c.note || "")}</textarea></details>` : ""}
${wasTxt ? '<p class="mu stcen">Chương này viết trước khi có khung soạn mới, đã được chuyển sang để bạn tô màu, đổi cỡ chữ. Nội dung không đổi cho đến khi bạn bấm Lưu.</p>' : ""}
<p class="aerr" id="c_err" role="alert"></p><div class="acts stcebar"><small class="stas" id="c_as" aria-live="polite">Nháp tự lưu trên máy khi bạn gõ</small><label class="ck stcepub" title="Bỏ chọn để lưu nháp, chỉ bạn thấy"><input type="checkbox" id="c_p" ${c.published ? "checked" : ""}> Đăng công khai</label><span class="stcebtn"><button class="btn" id="c_pv">Xem trước</button>${isNew ? "" : `<a class="btn stcevw" href="#st/${esc(wid)}/${esc(cid)}">Xem trên web</a>`}<button class="btn pri" id="c_save" title="Ctrl+S">Lưu chương</button></span></div></section>
<section class="sec" id="c_pvw" hidden><div class="sh"><h2>Xem trước</h2><button class="btn sm" id="c_pvx">Đóng xem trước</button></div><header class="rh"><h1 id="c_pvt"></h1></header><article class="rd novel ${RS.ff} ${RS.bg} kdx" id="c_pvc"></article></section>`;
    let tmr = 0; const eT = $("#c_t"), eV = $("#c_v"), keepNow = () => { clearTimeout(tmr); tmr = 0; ls.set(dk, JSON.stringify({ t: eT.value, c: E.get(), v: eV.value, at: Date.now() })) }; // giữ sẵn hai ô: sang chương khác ngay sau khi gõ thì vẫn lưu đúng nháp của chương này
    const keep = () => { gUpd(); keep.n = 1; clearTimeout(tmr); tmr = setTimeout(() => { keepNow(); const a = $("#c_as"); if (a && eT.isConnected) a.textContent = `Đã lưu nháp lúc ${new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}, ${E.words().toLocaleString("vi-VN")} chữ` }, 900) };
    const E = kEditor($("#c_ed"), toK(c.content), { label: "Nội dung chương", ph: "Bắt đầu viết chương ở đây...", folder: "ill", docs: () => gdToggle(), onChange: keep, onUpload: u => fresh.add(u) });
    { const gn = (w.genres || []).join(" ").toLowerCase(); kTools(E, $("#c_kt"), { genre: /tu tiên|tiên hiệp|kiếm hiệp|võ thuật|cổ đại|huyền huyễn|cung đấu/.test(gn) ? "tienhiep" : /isekai|fantasy|dị giới/.test(gn) ? "isekai" : /đô thị|ngôn tình|hiện đại/.test(gn) ? "dothi" : /học đường|slice|hài hước|romcom|đời thường/.test(gn) ? "ln" : "auto" }) }
    $("#c_style_ai").onclick=()=>{
      if($("#c_tl").hidden)$("#c_tlb").click();
      $('#c_kt [data-t="rv"]').click();
    };
    const w0s = isNew ? 0 : (c.words ?? 0); let gHit = false;
    function gUpd() { if (!$("#c_goal")) return; const g = +($("#c_goal").value || 0), wn = E.words(), d = wn - w0s, bx = $("#c_gb"); bx.hidden = !g && !d; if (bx.hidden) return; const pc = g ? Math.min(100, wn / g * 100) : 0;
      $("#c_gt").textContent = g ? (wn >= g ? `Đạt mục tiêu ${g.toLocaleString("vi-VN")} chữ` : `${wn.toLocaleString("vi-VN")} / ${g.toLocaleString("vi-VN")} chữ, còn ${(g - wn).toLocaleString("vi-VN")}`) : "";
      $("#c_gs").textContent = d ? `${d > 0 ? "+" : ""}${d.toLocaleString("vi-VN")} chữ trong lần viết này` : ""; $("#c_gi").style.width = pc + "%"; bx.classList.toggle("ok", !!g && wn >= g); bx.querySelector(".stgbb").hidden = !g;
      if (g && wn >= g && !gHit && d > 0) { gHit = true; toast(`Đạt mục tiêu ${g.toLocaleString("vi-VN")} chữ cho chương này`) } if (g && wn < g) gHit = false }
    $("#c_goal").value = String(+ls.get("stgoal") || 0); gUpd();
    { const a = $("#c_as"); if (a && !isNew) a.textContent = `${E.words().toLocaleString("vi-VN")} chữ, nháp tự lưu khi bạn gõ` }
    $("#c_tlb").onclick = () => { const x = $("#c_tl"), o = x.hidden; x.hidden = !o; $("#c_tlb").setAttribute("aria-expanded", o); ls.set("stcetl", o ? "1" : "0") };
    $("#c_goal").onchange = e => { ls.set("stgoal", e.target.value); gHit = E.words() >= +e.target.value; gUpd() };
    ["c_t", "c_v"].forEach(i => $("#" + i).addEventListener("input", keep));
    if (hasDr) { $("#c_rs").onclick = () => { $("#c_t").value = dr.t; E.set(toK(dr.c)); if (dr.v != null) $("#c_v").value = dr.v; gUpd(); $("#c_dr").remove() }; $("#c_rx").onclick = () => { ls.del(dk); $("#c_dr").remove() } }
    // Nhập từ Google Docs hoặc Word
    const gdToggle = force => { const x = $("#c_gw"), open = force ?? x.hidden; x.hidden = !open; $("#c_gdo").setAttribute("aria-expanded", open); if (open) { E.save(); $("#c_gu").focus() } };
    $("#c_gdo").onclick = () => gdToggle(); $("#c_gx").onclick = () => gdToggle(false);
    const gdBusy = (on, m) => { ["c_ggo", "c_gfb", "c_gu"].forEach(i => $("#" + i).disabled = on); if (m != null) $("#c_gk").textContent = m };
    const gdErr = e => { gdBusy(false); $("#c_gk").textContent = "❌ " + viMsg(e) };
    const gdUse = async (html, src) => { const box = document.createElement("div"); box.innerHTML = kClean(html, { ext: true, data: true }); const L = [...box.querySelectorAll("img")];
      for (let k = 0; k < L.length; k++) { if (k >= 40) { (L[k].closest("figure") || L[k]).remove(); continue } $("#c_gk").textContent = `Đang chép ảnh ${k + 1}/${Math.min(40, L.length)} sang kho của web...`; let u = null; try { u = await gdImg(L[k].getAttribute("src")) } catch (e) {} if (u) { if (u.includes("/storage/v1/object/public/covers/")) fresh.add(u); L[k].setAttribute("src", u) } else (L[k].closest("figure") || L[k]).remove() }
      if (!box.textContent.trim() && !box.querySelector("img")) throw new Error("Tài liệu không có nội dung đọc được.");
      E.insertClean(box.innerHTML); gdToggle(false); $("#c_gu").value = ""; gdBusy(false, ""); toast(`Đã lấy nội dung từ ${src}. Sửa thoải mái rồi bấm Lưu chương.`); keep() };
    const gdGet = async (html, src) => { if (!E.get()) return gdUse(html, src); gdBusy(true, "Đang so với nội dung đang có...");
      const C = await gdSync(E, html, { src, fresh }); gdBusy(false, ""); if (!C) return; gdToggle(false); $("#c_gu").value = ""; toast(`Đã cập nhật theo ${src}: ${gdSum(C)}.`); keep() };
    $("#c_ggo").onclick = async () => { const u = $("#c_gu").value.trim(), pid = (/\/document\/d\/([\w-]{20,})/.exec(u) || [])[1]; if (!pid || /\/d\/e\//.test(u)) { $("#c_gk").textContent = "Link Google Docs cần có dạng https://docs.google.com/document/d/.../edit"; return }
      gdBusy(true, "Đang tải tài liệu từ Google..."); try { await gdGet(await gdFetch(pid), "Google Docs") } catch (e) { gdErr(e) } };
    $("#c_gu").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); $("#c_ggo").click() } };
    $("#c_gfb").onclick = () => $("#c_gf").click();
    $("#c_gf").onchange = async e => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; gdBusy(true, "Đang đọc file Word...");
      try { if (!window.mammoth) await new Promise((ok, no) => { const sc = document.createElement("script"); sc.src = "https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.13.0/mammoth.browser.min.js"; sc.onload = ok; sc.onerror = () => no(new Error("Không tải được bộ đọc file Word. Kiểm tra mạng rồi thử lại.")); document.head.appendChild(sc) });
        const r = await mammoth.convertToHtml({ arrayBuffer: await f.arrayBuffer() }); await gdGet(r.value, "file Word") } catch (x) { gdErr(x) } };
    // Xem trước đúng như trang đọc
    $("#c_pv").onclick = () => { $("#c_pvw").hidden = false; $("#c_pvt").textContent = $("#c_t").value || "Chưa có tên chương"; const t = E.get(), B = t ? kBody(t) : { html: "" }, pv = $("#c_pvc"); pv.className = `rd novel ${RS.ff} ${RS.bg} kdx`; pv.innerHTML = B.html || '<p class="mu">Chưa có nội dung.</p>'; kAdapt(pv); $("#c_pvw").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }) };
    $("#c_pvx").onclick = () => { $("#c_pvw").hidden = true; E.focus() };
    $("#c_pvc").addEventListener("click", e => { const im = e.target.closest("img.kz"); if (im) { LBL = window.RIMG || []; lbShow(+im.dataset.z) } });
    $("#c_save").onclick = async e => {
      const b = e.currentTarget, err = m => { const x = $("#c_err"); if (x) x.textContent = m }; busy(b, true); const ok = await E.ready(err); busy(b, false); if (!ok) return;
      const title = $("#c_t").value.trim(), content = E.get().normalize("NFC");
      if (!title) { $("#c_t").focus(); return err("Hãy nhập tên chương.") } if (!content) { E.focus(); return err("Chương chưa có nội dung.") }
      if (content.length > MAXK) return err(`Chương quá dài (${content.length.toLocaleString("vi-VN")} ký tự kể cả định dạng, tối đa ${MAXK.toLocaleString("vi-VN")}). Hãy tách thành hai chương.`);
      busy(b, true); err("");
      try {
        const row = { title, content, vol: $("#c_v").value.trim(), published: $("#c_p").checked }; if (NOTE && $("#c_note")) row.note = $("#c_note").value.trim() || null;
        let r;
        if (isNew) { const ch = await getChapters(wid); row.work_id = wid; row.ord = ch.reduce((a, x) => Math.max(a, x.ord || 0), 0) + 1; r = await sb.from("chapters").insert(row).select("id,words").single() }
        else r = await sb.from("chapters").update(row).eq("id", cid).select("id,words").single();
        if (r.error) throw r.error; ls.del(dk);
        const keepU = new Set([...content.matchAll(/src="([^"]+)"/g)].map(m => m[1].replace(/&amp;/g, "&"))); [...fresh].filter(u => !keepU.has(u)).forEach(u => { fresh.delete(u); rmImg(u) });
        clearTimeout(tmr); tmr = 0; stDayLog(); document.body.classList.remove("stfoc");
        await pDone({ wid, wt: w.title, cid: r.data.id, title, pub: row.published, isNew, wasPub: !isNew && !!c.published, w0: isNew ? 0 : (c.words || 0), content });
      } catch (x) { err(/content_check|check constraint/i.test(x.message || "") ? "Chương dài hơn giới hạn của máy chủ. Chủ web cần chạy file sang-tac-dinh-dang.sql trong Supabase một lần." : viMsg(x)); busy(b, false) }
    };
    if ($("#c_fd")) chJump($("#c_fd"), $("#c_fdp"), { wid, cid, chs, leave: () => { if (tmr) keepNow(); if (keep.n && ls.get(dk)) toast("Đã giữ nháp chương vừa sửa trên máy này") } });
    if (isNew && !hasDr) $("#c_t").focus();
  }

  /* ---------- Blog: ai có tài khoản cũng đăng được bài (dịch linh tinh, chia sẻ, ghi chép) ---------- */
  const blogOn = () => { try { return acct() && DATA.site.blog !== false } catch (e) { return false } };
  const BMETA = "id,title,cover_url,tags,published,hidden,pinned,created_at,updated_at,author_id,author:profiles(id,display_name,avatar_url)", BSEL = "content," + BMETA, BPG = 12, BMAX = 200000;
  const BA = async (act, a = {}) => { const r = await sb.rpc("blog_admin", { p: modPw() || null, act, a }); if (r.error && /blog_admin|schema cache|Could not find/i.test(r.error.message || "")) r.error = { message: "Máy chủ chưa có phần Blog: chủ web cần chạy file blog.sql trong Supabase." }; return r };
  const bErr = e => /posts|relation .* does not exist|schema cache|Could not find/i.test((e && e.message) || "") ? notice("Khu Blog chưa sẵn sàng trên máy chủ. Chủ web cần chạy file <b>blog.sql</b> trong Supabase (SQL Editor) một lần.") : errBox(e);
  function needLogin(h) { ss.set("stnext", h); toast("Hãy đăng nhập hoặc tạo tài khoản để viết bài"); go("#viet") }
  const REL = 'target="_blank" rel="noopener noreferrer nofollow ugc"';
  const YTR = /^https?:\/\/(?:www\.|m\.|music\.)?(?:youtube\.com\/(?:watch\?(?:[^#\s]*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([\w-]{11})/i;
  function bEmbed(u) {
    let m;
    if ((m = YTR.exec(u))) { const t = /[?&#]t=(\d+)/.exec(u); return { f: `https://www.youtube-nocookie.com/embed/${m[1]}${t ? "?start=" + t[1] : ""}`, r: "16/9", n: "YouTube", th: `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg` } }
    if ((m = /^https?:\/\/(?:www\.)?vimeo\.com\/(\d+)/i.exec(u))) return { f: `https://player.vimeo.com/video/${m[1]}`, r: "16/9", n: "Vimeo" };
    if ((m = /^https?:\/\/open\.spotify\.com\/(?:intl-[\w-]+\/)?(track|album|playlist|episode|show|artist)\/(\w+)/i.exec(u))) return { f: `https://open.spotify.com/embed/${m[1]}/${m[2]}`, h: /track|episode/.test(m[1]) ? 152 : 352, n: "Spotify" };
    if (/^https?:\/\/(?:www\.|m\.)?soundcloud\.com\/[\w-]+\/[\w-]+/i.test(u)) return { f: `https://w.soundcloud.com/player/?url=${encodeURIComponent(u.split("?")[0])}&visual=false&show_comments=false`, h: 166, n: "SoundCloud" };
    if ((m = /^https?:\/\/(?:www\.)?tiktok\.com\/@[\w.-]+\/video\/(\d+)/i.exec(u))) return { f: `https://www.tiktok.com/embed/v2/${m[1]}`, r: "9/16", mw: 340, n: "TikTok" };
    if ((m = /^https?:\/\/drive\.google\.com\/file\/d\/([\w-]+)/i.exec(u))) return { f: `https://drive.google.com/file/d/${m[1]}/preview`, r: "4/3", n: "Google Drive" };
    if ((m = /^https?:\/\/docs\.google\.com\/(document|spreadsheets|presentation)\/d\/e\/([\w-]+)\/pub(?:html)?/i.exec(u))) return { f: `https://docs.google.com/${m[1]}/d/e/${m[2]}/${m[1] === "spreadsheets" ? "pubhtml?widget=true&headers=false" : m[1] === "presentation" ? "embed" : "pub?embedded=true"}`, h: m[1] === "document" ? "doc" : 0, r: m[1] === "document" ? "" : "16/10", n: "Google Docs" };
    if ((m = /^https?:\/\/docs\.google\.com\/(document|spreadsheets|presentation)\/d\/([\w-]+)/i.exec(u))) return { f: `https://docs.google.com/${m[1]}/d/${m[2]}/preview`, r: "4/3", n: "Google Docs" };
    if ((m = /^https?:\/\/(?:www\.)?bilibili\.com\/video\/(BV\w+)/i.exec(u))) return { f: `https://player.bilibili.com/player.html?bvid=${m[1]}&autoplay=0`, r: "16/9", n: "Bilibili" };
    if (/^https:\/\/\S+\.(?:jpe?g|png|webp|gif|avif)(?:\?\S*)?$/i.test(u)) return { img: u };
    return null;
  }
  const bHost = u => { try { return new URL(u).hostname.replace(/^www\./, "") } catch (e) { return "" } };
  const SITEN = { "x.com": "Bài đăng trên X", "twitter.com": "Bài đăng trên X", "facebook.com": "Facebook", "fb.watch": "Facebook", "discord.gg": "Lời mời Discord", "discord.com": "Discord", "reddit.com": "Reddit", "pixiv.net": "Pixiv", "github.com": "GitHub", "docln.net": "Hako", "ln.hako.vn": "Hako", "syosetu.com": "Syosetu", "ncode.syosetu.com": "Syosetu", "kakuyomu.jp": "Kakuyomu", "novelupdates.com": "NovelUpdates", "instagram.com": "Instagram", "threads.net": "Threads" };
  function bCard(u) { const h = bHost(u), n = SITEN[h] || SITEN[h.split(".").slice(-2).join(".")] || h; let path = ""; try { const x = new URL(u); path = decodeURIComponent(x.pathname + x.search).replace(/\/$/, "") } catch (e) {} return `<a class="blk" href="${esc(u)}" ${REL}><span class="blki" style="--h:${hue(h)}">${esc((h[0] || "?").toUpperCase())}</span><span class="blkt"><b>${esc(n)}</b><small>${esc(h + (path.length > 1 ? path : "")).slice(0, 120)}</small></span><span class="blkg">${ic(I.next)}</span></a>` }
  const LRX = /\[([^\]\n]{1,200})\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>"']*[^\s<>"'.,;:!?)\]}])/g;
  const emph = h => h.replace(/\*\*\*(?=\S)([^*\n]+?)\*\*\*/g, "<b><i>$1</i></b>").replace(/\*\*(?=\S)([^*\n]+?)\*\*/g, "<b>$1</b>").replace(/(^|[^*\w])\*(?=\S)([^*\n]+?)\*(?![*\w])/g, "$1<i>$2</i>").replace(/~~(?=\S)([^~\n]+?)~~/g, "<s>$1</s>");
  function bInl(s) { // link trước (giữ chỗ bằng ký tự đặc biệt), rồi đậm/nghiêng trên cả dòng, nên **[chữ](link)** vẫn đậm được
    s = String(s).replace(/\u0001/g, ""); const A = []; let t = "", last = 0;
    for (const m of s.matchAll(LRX)) { t += s.slice(last, m.index); const u = m[2] || m[3], bare = u.replace(/^https?:\/\/(www\.)?/, ""), tx = m[1] || (bare.length > 60 ? bare.slice(0, 57) + "..." : bare); A.push([u, tx]); t += `\u0001${A.length - 1}\u0001`; last = m.index + m[0].length }
    t += s.slice(last);
    return emph(esc(t)).replace(/\u0001(\d+)\u0001/g, (x, j) => { const [u, tx] = A[+j]; return `<a class="al" href="${esc(u)}" ${REL}>${emph(esc(tx))}</a>` });
  }
  function bHtml(t) {
    const out = [], IL = []; let list = null, q = [];
    const close = () => { if (list) { out.push(`</${list}>`); list = null } if (q.length) { out.push(`<blockquote>${q.map(bInl).join("<br>")}</blockquote>`); q = [] } };
    for (let l of String(t || "").replace(/\r/g, "").split("\n")) {
      l = l.trim(); let m; if (!l) { close(); continue }
      if ((m = /^\[img:\s*(https:\/\/[^\s|\]]+)\s*(?:\|\s*([^\]]*))?\]$/i.exec(l))) { close(); IL.push(m[1]); out.push(`<figure class="blim"><button type="button" onclick="LBL=window.BLI||[];lbShow(${IL.length - 1})" aria-label="Phóng to ảnh"><img src="${esc(m[1])}" alt="${esc(m[2] || "Ảnh trong bài")}" loading="lazy"></button>${m[2] ? `<figcaption>${esc(m[2])}</figcaption>` : ""}</figure>`); continue }
      if (/^https?:\/\/\S+$/.test(l)) { close(); const e = bEmbed(l); if (e && e.img) { IL.push(e.img); out.push(`<figure class="blim"><button type="button" onclick="LBL=window.BLI||[];lbShow(${IL.length - 1})" aria-label="Phóng to ảnh"><img src="${esc(e.img)}" alt="Ảnh trong bài" loading="lazy" referrerpolicy="no-referrer"></button></figure>`) } else if (e) out.push(`<div class="bemb${e.h === "doc" ? " bdoc" : ""}" style="${e.r ? `aspect-ratio:${e.r};` : e.h === "doc" ? "" : `height:${e.h}px;`}${e.mw ? `max-width:${e.mw}px;` : ""}"><iframe src="${esc(e.f)}" title="${esc(e.n)}" loading="lazy" allow="autoplay; encrypted-media; picture-in-picture; fullscreen; clipboard-write" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`); else out.push(bCard(l)); continue }
      if ((m = /^(#{1,3})\s+(.+)$/.exec(l))) { close(); const n = m[1].length + 1; out.push(`<h${n}>${bInl(m[2])}</h${n}>`); continue }
      if (/^(-{3,}|\*{3,}|_{3,})$/.test(l)) { close(); out.push("<hr>"); continue }
      if ((m = /^>\s?(.*)$/.exec(l))) { if (list) { out.push(`</${list}>`); list = null } q.push(m[1]); continue }
      if ((m = /^[-*•]\s+(.+)$/.exec(l))) { if (q.length || list !== "ul") { close(); out.push("<ul>"); list = "ul" } out.push(`<li>${bInl(m[1])}</li>`); continue }
      if ((m = /^(\d{1,3})[.)]\s+(.+)$/.exec(l))) { if (q.length || list !== "ol") { close(); out.push(`<ol start="${+m[1]}">`); list = "ol" } out.push(`<li>${bInl(m[2])}</li>`); continue }
      close(); out.push(`<p>${bInl(l)}</p>`);
    }
    close(); return { html: out.join(""), imgs: IL };
  }
  const bTextMd = t => String(t || "").split("\n").map(l => l.trim()).filter(l => l && !/^\[img:/i.test(l) && !/^https?:\/\/\S+$/.test(l)).join(" ").replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, "$1").replace(/[*_~>#]+/g, "").replace(/\s+/g, " ").trim();
  const bThumb = b => { if (isCover(b.cover_url)) return b.cover_url; if (isK(b.content)) return kThumb(b.content); for (const l of String(b.content || "").split("\n")) { const x = l.trim(), m = /^\[img:\s*(https:\/\/[^\s|\]]+)/i.exec(x); if (m) return m[1]; if (/^https?:\/\/\S+$/.test(x)) { const e = bEmbed(x); if (e && (e.img || e.th)) return e.img || e.th } } return "" };
  const bText = t => isK(t) ? kText(t) : bTextMd(t);
  const bWords = t => (bText(t).match(/\S+/g) || []).length;
  /* Danh sách bài chỉ tải phần đầu bài (BMETA). Ảnh, đoạn mở đầu và số chữ nằm trong nội dung nên phải tải nội dung một lần,
     rút gọn thành b.dg rồi nhớ trên máy; bài sửa lại (updated_at đổi) thì tải lại đúng bài đó. Bản nháp và bài bị ẩn chỉ nhớ trong phiên. */
  let BDG = null;
  const bDg = b => { const t = bText(b.content); return { u: b.updated_at, th: bThumb(b), ex: t.slice(0, 280), n: (t.match(/\S+/g) || []).length } };
  async function bFill(L, need = () => true) {
    if (!BDG) { BDG = new Map(); try { for (const [k, v] of JSON.parse(ls.get("bldg") || "[]")) if (v && typeof v.ex === "string") BDG.set(k, v) } catch (e) {} }
    const miss = []; for (const b of L) { const g = BDG.get(b.id); if (g && g.u === b.updated_at) b.dg = g; else if (need(b)) miss.push(b) }
    if (!miss.length) return L;
    const { data } = await sb.from("posts").select("id,content").in("id", miss.map(b => b.id)), C = new Map((data || []).map(x => [x.id, x.content]));
    let keep = false; for (const b of miss) if (C.has(b.id)) { b.dg = bDg({ ...b, content: C.get(b.id) }); BDG.delete(b.id); BDG.set(b.id, b.dg); if (b.published && !b.hidden) keep = true; else b.dg.tam = 1 }
    if (keep) ls.set("bldg", JSON.stringify([...BDG].filter(x => !x[1].tam).slice(-60)));
    return L;
  }
  /* ---------- Bài dạng định dạng sẵn (soạn kiểu Google Docs): lưu HTML đã lọc, chỉ giữ thẻ và kiểu chữ an toàn ---------- */
  const KHTML = "<!--kr1-->", isK = t => String(t || "").startsWith(KHTML);
  const COLOK = v => /^#[0-9a-f]{3,8}$/i.test(v) || /^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*(,\s*[\d.]+\s*)?\)$/i.test(v);
  function cLum(v) { let m, r, g, b; if ((m = /^#([0-9a-f]{3,8})$/i.exec(v))) { let h = m[1]; if (h.length < 6) h = h.slice(0, 3).split("").map(c => c + c).join(""); r = parseInt(h.slice(0, 2), 16); g = parseInt(h.slice(2, 4), 16); b = parseInt(h.slice(4, 6), 16) } else if ((m = /(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?/.exec(v))) { if (m[4] != null && +m[4] === 0) return -2; [r, g, b] = [+m[1], +m[2], +m[3]] } else return -1; return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 }
  const fsCls = v => { v = String(v || "").trim(); const px = /pt$/i.test(v) ? parseFloat(v) * 4 / 3 : /px$/i.test(v) ? parseFloat(v) : /em$/i.test(v) ? parseFloat(v) * 16 : /^[1-7]$/.test(v) ? [0, 10, 13, 16, 18, 24, 32, 40][+v] : 0; if (!px) return ""; return px < 13.5 ? "fs-s" : px < 17.5 ? "" : px < 22 ? "fs-l" : px < 30 ? "fs-xl" : "fs-xxl" };
  const KSKIP = /^(SCRIPT|STYLE|META|LINK|TITLE|HEAD|IFRAME|OBJECT|EMBED|SVG|INPUT|BUTTON|FORM|NOSCRIPT|TEMPLATE|SELECT|TEXTAREA|CANVAS|VIDEO|AUDIO|MATH)$/;
  const KBLOCK = /^(P|DIV|H[1-6]|BLOCKQUOTE|UL|OL|LI|TABLE|THEAD|TBODY|TFOOT|TR|TD|TH|FIGURE|FIGCAPTION|HR|PRE|SECTION|ARTICLE|HEADER|FOOTER|ASIDE|NAV|MAIN|DL|DT|DD|ADDRESS|CENTER)$/;
  const realUrl = h => { try { const u = new URL(h); if (/(^|\.)google\.[a-z.]+$/.test(u.hostname) && u.pathname === "/url" && u.searchParams.get("q")) return u.searchParams.get("q") } catch (e) {} return h };
  // Lọc HTML: o.ext = nội dung từ ngoài (dán, Google Docs, Word): dời bậc tiêu đề, bỏ màu đen/trắng mặc định; o.data = cho phép ảnh data: (sẽ tải lên kho ngay sau đó)
  function kClean(src, o = {}) {
    src = String(src || ""); const doc = new DOMParser().parseFromString(/<body[\s>]/i.test(src) ? src : "<!doctype html><body>" + src, "text/html"), M = {};
    for (const st of doc.querySelectorAll("style")) for (const m of st.textContent.matchAll(/([^{}]+)\{([^}]*)\}/g)) for (const sel of m[1].split(",")) { const c = /^\s*(?:[a-z0-9]+)?\.([\w-]+)\s*$/i.exec(sel); if (c) M[c[1]] = (M[c[1]] || "") + ";" + m[2] }
    const sty = el => { let s = ""; for (const c of el.classList || []) if (M[c]) s += ";" + M[c]; return s + ";" + (el.getAttribute("style") || "") };
    const get = (s, p) => { let v = ""; for (const m of s.matchAll(new RegExp("(?:^|;)\\s*" + p + "\\s*:\\s*([^;]+)", "gi"))) v = m[1].trim().replace(/\s*!important$/i, ""); return v };
    const out = document.createElement("div");
    const blockOf = tg => /^H1$/.test(tg) ? (o.ext ? "H2" : "H2") : /^H2$/.test(tg) ? (o.ext ? "H3" : "H2") : /^H3$/.test(tg) ? (o.ext ? "H4" : "H3") : /^H[4-6]$/.test(tg) ? "H4" : tg;
    const align = s => { const a = get(s, "text-align").toLowerCase(); return /^(center|right|justify)$/.test(a) ? a : "" };
    const indent = s => { const v = get(s, "margin-left") || get(s, "padding-left"); const px = /pt$/.test(v) ? parseFloat(v) * 4 / 3 : parseFloat(v) || 0; return Math.max(0, Math.min(4, Math.round(px / 36))) };
    const inlineWrap = (el, s, P, parent) => { // trả về phần tử con sâu nhất để chèn nội dung
      const tg = el.tagName, fw = get(s, "font-weight"), fsty = get(s, "font-style"), td = get(s, "text-decoration") + " " + get(s, "text-decoration-line"), va = get(s, "vertical-align");
      let b = /^(B|STRONG)$/.test(tg) && !/^(normal|[1-4]00)$/.test(fw) || /^(bold|bolder|[6-9]00)$/.test(fw), i = /^(I|EM|CITE|DFN)$/.test(tg) || /italic|oblique/.test(fsty), u = tg === "U" || /underline/.test(td) && tg !== "A", st = /^(S|STRIKE|DEL)$/.test(tg) || /line-through/.test(td);
      if (/^(normal|[1-4]00)$/.test(fw)) b = false;
      let col = get(s, "color"), bg = get(s, "background-color") || (tg === "MARK" ? "#fff176" : ""); if (tg === "FONT" && el.getAttribute("color")) col = el.getAttribute("color");
      if (!COLOK(col) || (() => { const l = cLum(col); return l < 0 || l < .13 || l > .93 })()) col = "";
      if (!COLOK(bg) || (() => { const l = cLum(bg); return l === -2 || l < 0 || l > .97 })()) bg = "";
      // Nền xám hoặc rất tối thường là màu khung của trang chat AI (DeepSeek, ChatGPT...), không phải bút dạ quang: bỏ đi
      if (bg) { const c = kRGB(bg); if (c && !/^(#e0e0e0|rgb\(224, ?224, ?224\))$/i.test(bg.trim()) && (kHSL(c)[1] < .15 || kRL(c) < .06)) bg = "" }
      let fc = fsCls(get(s, "font-size") || (tg === "FONT" ? el.getAttribute("size") : "")); [...(el.classList || [])].forEach(c => { if (/^fs-(s|l|xl|xxl)$/.test(c)) fc = c });
      const sub = tg === "SUB" || /^sub$/.test(va), sup = tg === "SUP" || /^super$/.test(va);
      let cur = parent; const add = n => { cur.appendChild(n); cur = n };
      if (b && !P.b) add(document.createElement("b")); if (i && !P.i) add(document.createElement("i")); if (u && !P.u) add(document.createElement("u")); if (st && !P.s) add(document.createElement("s"));
      if (sub) add(document.createElement("sub")); else if (sup) add(document.createElement("sup"));
      if ((col && col !== P.c) || (bg && bg !== P.bg) || (fc && fc !== P.fs)) { const sp = document.createElement("span"); if (col && col !== P.c) sp.style.color = col; if (bg && bg !== P.bg) { sp.style.backgroundColor = bg; sp.className = "hl" } if (fc && fc !== P.fs) sp.classList.add(fc); add(sp) }
      return { cur, Q: { b: P.b || b, i: P.i || i, u: P.u || u, s: P.s || st, c: col || P.c, bg: bg || P.bg, fs: fc || P.fs } };
    };
    const img = (el, parent, inl) => { let s = el.getAttribute("src") || ""; if (!(/^https:\/\//.test(s) || (o.data && /^data:image\/(png|jpe?g|gif|webp|avif|bmp);base64,/.test(s)))) return; const im = document.createElement("img"); im.src = s; const a = (el.getAttribute("alt") || "").trim(); if (a && a.length < 150) im.alt = a; else im.alt = "";
      const w = parseFloat(get(sty(el), "width")) || parseFloat(el.getAttribute("width")) || 0; [...(el.classList || [])].forEach(c => { if (/^w-(s|m)$/.test(c)) im.className = c }); if (!im.className && w && o.ext) im.className = w < 300 ? "w-s" : w < 520 ? "w-m" : "";
      if (inl) parent.appendChild(im); else { const f = document.createElement("figure"); f.className = "kimg" + ([...(el.closest("figure") || { classList: [] }).classList].find(c => /^w-(s|m)$/.test(c)) ? " " + [...el.closest("figure").classList].find(c => /^w-(s|m)$/.test(c)) : ""); f.appendChild(im); parent.appendChild(f); return f } };
    const walk = (node, parent, P, inBlock) => {
      for (const n of [...node.childNodes]) {
        if (n.nodeType === 3) { let t = n.nodeValue; if (o.ext) t = t.replace(/[\r\n\t ]+/g, " "); if (!t) continue; if (!inBlock) { if (!t.trim()) continue; const p = document.createElement("p"); p.textContent = t.replace(/^\s+/, ""); parent.appendChild(p); continue } parent.appendChild(document.createTextNode(t)); continue }
        if (n.nodeType !== 1) continue; const tg = n.tagName; if (KSKIP.test(tg)) continue;
        const s = sty(n);
        if (tg === "DIV" && n.classList.contains("kemb")) { const u = n.getAttribute("data-url") || ""; if (/^https?:\/\/\S+$/.test(u)) { const d = document.createElement("div"); d.className = "kemb"; d.setAttribute("data-url", u); (inBlock ? out : parent).appendChild(d) } continue }
        if (tg === "BR") { parent.appendChild(document.createElement("br")); continue }
        if (tg === "IMG") { img(n, parent, inBlock); continue }
        if (tg === "HR") { if (!inBlock) parent.appendChild(document.createElement("hr")); continue }
        if (tg === "A") { const h = realUrl(n.getAttribute("href") || ""); if (/^(https?:\/\/|mailto:)/i.test(h) && inBlock) { const { cur, Q } = inlineWrap(n, s, P, parent); const a = document.createElement("a"); a.href = h; cur.appendChild(a); walk(n, a, Q, true); if (!a.textContent.trim() && !a.querySelector("img")) a.remove(); } else walk(n, parent, P, inBlock); continue }
        if (KBLOCK.test(tg) || (tg === "B" && !inBlock && [...n.children].some(c => KBLOCK.test(c.tagName)))) {
          if (tg === "B" || /^(DIV|SECTION|ARTICLE|HEADER|FOOTER|ASIDE|NAV|MAIN|CENTER|ADDRESS|DL)$/.test(tg)) { if ([...n.children].some(c => KBLOCK.test(c.tagName)) || !n.textContent.trim() && !n.querySelector("img")) { walk(n, inBlock ? parent : parent, P, inBlock); continue } }
          if (inBlock && /^(UL|OL)$/.test(tg) && parent.closest && parent.closest("li")) { const li = parent.closest("li"), el = document.createElement(tg); li.appendChild(el); walk(n, el, P, false); if (!el.children.length) el.remove(); continue }
          if (inBlock) { walk(n, parent, P, true); if (/^(P|DIV|H[1-6]|LI|DT|DD|TR)$/.test(tg)) parent.appendChild(document.createElement("br")); continue }
          let t2 = /^(DIV|SECTION|ARTICLE|HEADER|FOOTER|ASIDE|NAV|MAIN|CENTER|ADDRESS|DT|DD|PRE)$/.test(tg) ? "P" : blockOf(tg);
          if (o.ext && /\btitle\b/.test(n.className)) t2 = "H2"; else if (o.ext && /\bsubtitle\b/.test(n.className)) t2 = "H3";
          if (/^(THEAD|TBODY|TFOOT)$/.test(tg)) { walk(n, parent, P, false); continue }
          if (t2 === "FIGCAPTION") { if (parent.tagName === "FIGURE") { const fc = document.createElement("figcaption"); parent.appendChild(fc); walk(n, fc, {}, true); if (!fc.textContent.trim()) fc.remove() } continue }
          if (t2 === "FIGURE") { const imgEl = n.querySelector("img"); if (imgEl) { const f = img(imgEl, parent, false); const cap = n.querySelector("figcaption"); if (f && cap) { const fc = document.createElement("figcaption"); f.appendChild(fc); walk(cap, fc, {}, true); if (!fc.textContent.trim()) fc.remove() } } continue }
          const el = document.createElement(t2); if (t2 === "OL") { const st0 = parseInt(n.getAttribute("start")); if (st0 > 1 && st0 < 1e4) el.setAttribute("start", st0) }
          if (/^(TD|TH)$/.test(t2)) { const cs = parseInt(n.getAttribute("colspan")), rs = parseInt(n.getAttribute("rowspan")); if (cs > 1 && cs < 20) el.setAttribute("colspan", cs); if (rs > 1 && rs < 50) el.setAttribute("rowspan", rs) }
          const al = align(s); if (al && /^(P|H2|H3|H4|LI|BLOCKQUOTE|TD|TH)$/.test(t2)) el.style.textAlign = al;
          const ind = /^(P|H2|H3|H4)$/.test(t2) ? (Math.max(indent(s), +(([...(n.classList || [])].find(c => /^ind-[1-4]$/.test(c)) || "ind-0").slice(4)))) : 0; if (ind) el.className = "ind-" + ind;
          if (t2 === "TABLE") { if (parent.closest && parent.closest("table")) continue; parent.appendChild(el); walk(n, el, P, false); if (!el.querySelector("td,th")) el.remove(); continue }
          if (t2 === "TR") { parent.appendChild(el); walk(n, el, P, false); continue }
          if (/^(UL|OL)$/.test(t2)) { const host = parent.tagName === "UL" || parent.tagName === "OL" ? (parent.lastElementChild || parent) : parent; host.appendChild(el); walk(n, el, P, false); if (!el.children.length) el.remove(); continue }
          if (t2 === "LI" && !/^(UL|OL)$/.test(parent.tagName)) { const ul = document.createElement("ul"); parent.appendChild(ul); ul.appendChild(el) } else parent.appendChild(el);
          const { cur, Q } = inlineWrap(n, s, P, el); walk(n, cur, Q, true);
          continue;
        }
        // phần tử nội dòng: b, i, span, font...
        if (!inBlock) { const p = document.createElement("p"); parent.appendChild(p); const { cur, Q } = inlineWrap(n, s, P, p); walk(n, cur, Q, true); continue }
        const { cur, Q } = inlineWrap(n, s, P, parent); walk(n, cur, Q, true);
      }
    };
    walk(doc.body, out, {}, false);
    // dọn: bỏ thẻ nội dòng rỗng, gộp nhiều dòng trống, bỏ dòng trống đầu và cuối
    for (let k = 0; k < 3; k++) out.querySelectorAll("b,i,u,s,span,sub,sup,a").forEach(x => { if (!x.textContent && !x.querySelector("img,br")) x.remove() });
    out.querySelectorAll("p,h2,h3,h4,li,blockquote,td,th").forEach(x => { while (x.lastChild && x.lastChild.nodeName === "BR" && x.childNodes.length > 1) x.lastChild.remove() });
    const empty = x => x && /^(P|H2|H3|H4)$/.test(x.tagName) && !x.textContent.trim() && !x.querySelector("img");
    [...out.children].forEach(x => { if (empty(x) && empty(x.previousElementSibling)) x.remove() });
    while (empty(out.firstElementChild)) out.firstElementChild.remove(); while (empty(out.lastElementChild)) out.lastElementChild.remove();
    out.querySelectorAll("p,h2,h3,h4").forEach(x => { if (!x.childNodes.length) x.appendChild(document.createElement("br")) });
    out.querySelectorAll("a").forEach(a => { a.setAttribute("target", "_blank"); a.setAttribute("rel", "noopener noreferrer nofollow ugc") });
    return out.innerHTML;
  }
  /* ----- Màu chữ theo giao diện: màu chép từ Google Docs/Word (thường là chữ xám đậm cho nền trắng) được chỉnh
     độ sáng cho đủ tương phản với nền đang dùng, giữ nguyên sắc màu. Màu gốc giữ trong data-kc/data-kb nên lưu bài vẫn là màu gốc. ----- */
  const kRGB = v => { const m = /^#([0-9a-f]{3,8})$/i.exec(v = String(v || "").trim()); if (m) { let h = m[1]; if (h.length < 6) h = h.slice(0, 3).split("").map(c => c + c).join(""); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)).concat(h.length >= 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1) } const r = /rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?/i.exec(v); return r ? [+r[1], +r[2], +r[3], r[4] == null ? 1 : +r[4]] : null };
  const kRL = c => { const f = x => (x /= 255) <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]) };
  const kCR = (a, b) => { const x = kRL(a) + .05, y = kRL(b) + .05; return x > y ? x / y : y / x };
  const kHSL = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s2 = 0; if (mx !== mn) { const d = mx - mn; s2 = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6 } return [h, s2, l] };
  const kFromHSL = (h, s2, l) => { if (!s2) return [l, l, l].map(x => Math.round(x * 255)); const q = l < .5 ? l * (1 + s2) : l + s2 - l * s2, p2 = 2 * l - q, t = x => { x = (x + 1) % 1; return x < 1 / 6 ? p2 + (q - p2) * 6 * x : x < .5 ? q : x < 2 / 3 ? p2 + (q - p2) * (2 / 3 - x) * 6 : p2 }; return [t(h + 1 / 3), t(h), t(h - 1 / 3)].map(x => Math.round(x * 255)) };
  const kBgOf = el => { for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const c = kRGB(getComputedStyle(e).backgroundColor); if (c && c[3] > .5) return c } return kRGB(getComputedStyle(document.body).backgroundColor) || [255, 255, 255, 1] };
  function kAdapt(root) {
    if (!root || !root.isConnected) return; root.classList.add("kadp"); const bg = kBgOf(root), dark = kRL(bg) < .25;
    root.querySelectorAll("[style],[data-kc],[data-kb]").forEach(el => {
      const oc = el.dataset.kc || el.style.color;
      if (oc && !(el.dataset.ka && el.style.color && el.style.color !== el.dataset.ka)) { const c = kRGB(oc); if (c) { el.dataset.kc = oc; let [h, s2, l] = kHSL(c), o2 = c.slice(0, 3), k = 0; const need = s2 < .15 ? 7 : 4.5; while (kCR(o2, bg) < need && k++ < 24) { l = dark ? Math.min(1, l + .04) : Math.max(0, l - .04); o2 = kFromHSL(h, s2, l) } el.style.color = `rgb(${o2.join(",")})`; el.dataset.ka = el.style.color } }
      const ob = el.dataset.kb || el.style.backgroundColor;
      if (ob && !(el.dataset.kab && el.style.backgroundColor && el.style.backgroundColor !== el.dataset.kab)) { const c = kRGB(ob); if (c) { el.dataset.kb = ob; el.style.backgroundColor = dark && kRL(c) > .2 ? `rgba(${c.slice(0, 3).join(",")},.3)` : !dark && kRL(c) < .2 ? `rgba(${c.slice(0, 3).join(",")},.25)` : ob; el.dataset.kab = el.style.backgroundColor } }
    });
  }
  // Trả màu gốc trước khi lưu (màu người dùng tự đổi sau đó thì giữ)
  const kUnadapt = root => { const c = root.cloneNode(true); c.querySelectorAll("[data-kc],[data-kb]").forEach(el => { if (el.dataset.kc && el.style.color === el.dataset.ka) el.style.color = el.dataset.kc; if (el.dataset.kb && el.style.backgroundColor === el.dataset.kab) el.style.backgroundColor = el.dataset.kb; ["kc", "ka", "kb", "kab"].forEach(k => delete el.dataset[k]) }); return c.innerHTML };
  // Các khung soạn thảo đang mở. Cả web chỉ nghe "đổi vùng chọn" và "nhấn chuột" một lần, khung đã rời trang thì bỏ khỏi danh sách để trả lại bộ nhớ
  const EDS = new Map(), edLive = () => { for (const e of EDS.keys()) if (!e.isConnected) EDS.delete(e) };
  for (const [ev, k] of [["selectionchange", "sel"], ["mousedown", "down"], ["paste", "paste"]]) document.addEventListener(ev, x => { for (const [e, h] of EDS) e.isConnected ? h[k]?.(x) : EDS.delete(e) });
  { let t = 0; new MutationObserver(() => { clearTimeout(t); t = setTimeout(() => document.querySelectorAll(".kadp").forEach(kAdapt), 60) }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-skin", "class", "style"] }) }
  // Bài theo Google Docs: dấu <!--gd:ID--> nằm ngay sau KHTML
  const gdOf = t => (/^<!--kr1--><!--gd:([\w-]{20,})-->/.exec(String(t || "")) || [])[1] || "";
  const gdMark = (c, id) => !c ? c : id ? KHTML + `<!--gd:${id}-->` + c.slice(KHTML.length).replace(/^<!--gd:[\w-]+-->/, "") : KHTML + c.slice(KHTML.length).replace(/^<!--gd:[\w-]+-->/, "");
  // Hiển thị bài dạng định dạng sẵn: lọc lại rồi đổi khối nhúng thành trình phát hoặc thẻ link
  function kRender(t) {
    const box = document.createElement("div"); box.innerHTML = kClean(String(t).slice(KHTML.length)); const IL = [];
    box.querySelectorAll(".kemb").forEach(d => { const u = d.getAttribute("data-url"), e = bEmbed(u), w = document.createElement("div");
      w.innerHTML = e && e.img ? `<figure class="kimg"><img src="${esc(e.img)}" alt="" loading="lazy" referrerpolicy="no-referrer"></figure>` : e ? `<div class="bemb${e.h === "doc" ? " bdoc" : ""}" style="${e.r ? `aspect-ratio:${e.r};` : e.h === "doc" ? "" : `height:${e.h}px;`}${e.mw ? `max-width:${e.mw}px;` : ""}"><iframe src="${esc(e.f)}" title="${esc(e.n)}" loading="lazy" allow="autoplay; encrypted-media; picture-in-picture; fullscreen; clipboard-write" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>` : bCard(u);
      d.replaceWith(...w.childNodes) });
    box.querySelectorAll("img").forEach(im => { IL.push(im.getAttribute("src")); im.setAttribute("loading", "lazy"); im.dataset.z = IL.length - 1; im.className = (im.className + " kz").trim() });
    return { html: box.innerHTML, imgs: IL };
  }
  const kText = t => { const d = new DOMParser().parseFromString(kClean(String(t).slice(KHTML.length)), "text/html"); d.querySelectorAll("p,h2,h3,h4,li,blockquote,td,th,br,figcaption").forEach(x => x.append(" ")); return d.body.textContent.replace(/\s+/g, " ").trim() };
  const kThumb = t => { const m = /<img[^>]+src="(https:\/\/[^"]+)"/i.exec(String(t)); if (m) return m[1].replace(/&amp;/g, "&"); const e = /class="kemb"[^>]*data-url="([^"]+)"/i.exec(String(t)); if (e) { const x = bEmbed(e[1].replace(/&amp;/g, "&")); if (x && (x.img || x.th)) return x.img || x.th } return "" };

  /* ---------- Khung soạn thảo kiểu Google Docs ---------- */
  const KCOL = ["#e53935", "#fb8c00", "#f9a825", "#43a047", "#00acc1", "#1e88e5", "#5e35b1", "#d81b60", "#8d6e63", "#757575",
    "#b71c1c", "#e65100", "#f57f17", "#1b5e20", "#006064", "#0d47a1", "#4a148c", "#880e4f", "#4e342e", "#424242",
    "#ef9a9a", "#ffcc80", "#fff176", "#a5d6a7", "#80deea", "#90caf9", "#b39ddb", "#f48fb1", "#bcaaa4", "#bdbdbd"];
  const KHL = ["#fff176", "#ffcc80", "#ef9a9a", "#f48fb1", "#ce93d8", "#90caf9", "#80deea", "#a5d6a7", "#e6ee9c", "#e0e0e0"];
  const KI = {
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>', redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/>',
    b: '<path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z" stroke-width="2.4"/>', i: '<path d="M14 5h-4M14 19h-4M14 5l-4 14"/>', u: '<path d="M7 4v7a5 5 0 0 0 10 0V4M5 20h14"/>', s: '<path d="M5 12h14M16 7a4 3 0 0 0-8 0c0 4 8 2 8 7a4 3 0 0 1-8 0"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>', img: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 17-5-5-9 8"/>',
    emb: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/>', al: '<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>', ac: '<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>', ar: '<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>', aj: '<path d="M4 6h16M4 10h16M4 14h16M4 18h16"/>',
    ul: '<circle cx="5" cy="7" r="1.3"/><circle cx="5" cy="12" r="1.3"/><circle cx="5" cy="17" r="1.3"/><path d="M10 7h10M10 12h10M10 17h10"/>', ol: '<path d="M4 5h2v4M4 9h3M4 14.5a1.5 1.5 0 0 1 3 0c0 1-3 2-3 3h3M10 7h10M10 12h10M10 17h10"/>',
    out: '<path d="M4 6h16M11 10h9M11 14h9M4 18h16M8 9l-3 3 3 3"/>', ind: '<path d="M4 6h16M11 10h9M11 14h9M4 18h16M5 9l3 3-3 3"/>', hr: '<path d="M3 12h18"/><path d="M7 7h10M7 17h10" opacity=".35"/>',
    clr: '<path d="M5 5h11M10 5 7 19M15 13l6 6M21 13l-6 6"/>', q: '<path d="M7 7H4v5h3l-2 5M17 7h-3v5h3l-2 5"/>', full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', docs: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
    hl: '<path d="m14 4 6 6-8 8H6v-6z"/><path d="M4 21h8"/>', tc: '<path d="M6 17 12 4l6 13M8.5 12h7"/>', unl: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7M4 4l16 16"/>'
  };
  const kic = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${KI[k]}</svg>`;
  const kembLabel = u => { const e = bEmbed(u); return `<span class="kemt">${kic(e && !e.img ? "emb" : e && e.img ? "img" : "link")}<b>${esc(e ? (e.img ? "Ảnh" : e.n) : (SITEN[bHost(u)] || bHost(u) || "Link"))}</b><small>${esc(u)}</small></span>` };
  function kPrep(root) { root.querySelectorAll(".kemb").forEach(d => { d.contentEditable = "false"; d.innerHTML = kembLabel(d.getAttribute("data-url")) }); root.querySelectorAll("figure.kimg").forEach(f => { f.contentEditable = "false"; const c = f.querySelector("figcaption"); if (c) c.contentEditable = "true" }) }
  function mdToK(t) { // bài cũ viết bằng dấu ** → HTML cho khung soạn mới
    const o = []; for (let l of String(t || "").replace(/\r/g, "").split("\n")) { l = l.trim(); if (!l) continue; let m;
      if ((m = /^\[img:\s*(https:\/\/[^\s|\]]+)\s*(?:\|\s*([^\]]*))?\]$/i.exec(l))) { o.push(`<figure class="kimg"><img src="${esc(m[1])}" alt="">${m[2] ? `<figcaption>${esc(m[2])}</figcaption>` : ""}</figure>`); continue }
      if (/^https?:\/\/\S+$/.test(l)) { o.push(`<div class="kemb" data-url="${esc(l)}"></div>`); continue }
      o.push(bHtml(l).html) }
    return kClean(o.join("").replace(/<\/ul><ul>/g, "").replace(/<\/ol><ol(?: start="\d+")?>/g, "").replace(/<\/blockquote><blockquote>/g, "<br>"));
  }
  function kEditor(host, html0, o = {}) {
    host.innerHTML = `<div class="ked"><div class="ktb" role="toolbar" aria-label="Định dạng">
<button type="button" data-k="undo" title="Hoàn tác (Ctrl+Z)" aria-label="Hoàn tác">${kic("undo")}</button><button type="button" data-k="redo" title="Làm lại (Ctrl+Y)" aria-label="Làm lại">${kic("redo")}</button><i class="ksep"></i>
<select data-k="blk" title="Kiểu đoạn" aria-label="Kiểu đoạn"><option value="p">Văn bản thường</option><option value="h2">Tiêu đề 1</option><option value="h3">Tiêu đề 2</option><option value="h4">Tiêu đề 3</option><option value="blockquote">Trích dẫn</option></select>
<select data-k="fs" title="Cỡ chữ" aria-label="Cỡ chữ"><option value="s">Nhỏ</option><option value="" selected>Thường</option><option value="l">Lớn</option><option value="xl">Rất lớn</option><option value="xxl">Cực lớn</option></select><i class="ksep"></i>
<button type="button" data-k="bold" title="Đậm (Ctrl+B)" aria-label="Đậm" aria-pressed="false">${kic("b")}</button><button type="button" data-k="italic" title="Nghiêng (Ctrl+I)" aria-label="Nghiêng" aria-pressed="false">${kic("i")}</button><button type="button" data-k="underline" title="Gạch chân (Ctrl+U)" aria-label="Gạch chân" aria-pressed="false">${kic("u")}</button><button type="button" data-k="strikeThrough" title="Gạch ngang" aria-label="Gạch ngang" aria-pressed="false">${kic("s")}</button>
<button type="button" data-k="tc" class="kcol" title="Màu chữ" aria-label="Màu chữ" aria-haspopup="true">${kic("tc")}<i class="kbar" style="--c:var(--tx)"></i></button><button type="button" data-k="hl" class="kcol" title="Màu tô nền chữ" aria-label="Màu tô nền chữ" aria-haspopup="true">${kic("hl")}<i class="kbar" style="--c:#fff176"></i></button><i class="ksep"></i>
<button type="button" data-k="link" title="Chèn link (Ctrl+K)" aria-label="Chèn link">${kic("link")}</button><button type="button" data-k="img" title="Chèn ảnh" aria-label="Chèn ảnh">${kic("img")}</button><button type="button" data-k="emb" title="Nhúng YouTube, Spotify, TikTok, link..." aria-label="Nhúng">${kic("emb")}</button>${o.docs ? `<button type="button" data-k="docs" title="Nhập từ Google Docs hoặc file Word" aria-label="Nhập từ Google Docs">${kic("docs")}</button>` : ""}<i class="ksep"></i>
<button type="button" data-k="justifyLeft" title="Căn trái" aria-label="Căn trái">${kic("al")}</button><button type="button" data-k="justifyCenter" title="Căn giữa" aria-label="Căn giữa">${kic("ac")}</button><button type="button" data-k="justifyRight" title="Căn phải" aria-label="Căn phải">${kic("ar")}</button><button type="button" data-k="justifyFull" title="Căn đều hai bên" aria-label="Căn đều hai bên">${kic("aj")}</button><i class="ksep"></i>
<button type="button" data-k="insertUnorderedList" title="Danh sách dấu đầu dòng" aria-label="Danh sách dấu đầu dòng">${kic("ul")}</button><button type="button" data-k="insertOrderedList" title="Danh sách đánh số" aria-label="Danh sách đánh số">${kic("ol")}</button><button type="button" data-k="outdent" title="Giảm thụt lề" aria-label="Giảm thụt lề">${kic("out")}</button><button type="button" data-k="indent" title="Tăng thụt lề" aria-label="Tăng thụt lề">${kic("ind")}</button><i class="ksep"></i>
<button type="button" data-k="hr" title="Đường kẻ ngang" aria-label="Đường kẻ ngang">${kic("hr")}</button><button type="button" data-k="clear" title="Xóa định dạng (Ctrl+\\)" aria-label="Xóa định dạng">${kic("clr")}</button><span class="kfill"></span><button type="button" data-k="full" title="Toàn màn hình (Esc để thoát)" aria-label="Toàn màn hình" aria-pressed="false">${kic("full")}</button>
<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple hidden data-kf></div>
<div class="kpop" hidden role="dialog"></div>
<div class="kpage"><div class="kwrite kdx" contenteditable="true" role="textbox" aria-multiline="true" aria-label="${esc(o.label || "Nội dung")}" data-ph="${esc(o.ph || "Bắt đầu viết...")}" spellcheck="true"></div><div class="kimgbar" hidden role="toolbar" aria-label="Ảnh"><button type="button" data-im="s">Nhỏ</button><button type="button" data-im="m">Vừa</button><button type="button" data-im="">Toàn khổ</button><button type="button" data-im="cap">Chú thích</button><button type="button" data-im="re">Tải lại ảnh</button><button type="button" data-im="del" class="dng">Xóa ảnh</button></div></div>
<div class="kfoot"><span class="kedwc"></span><span class="kedst">${esc(o.hint || "Ctrl+V để dán ảnh vào chỗ con trỏ. Gõ # rồi dấu cách để tạo tiêu đề, - để tạo danh sách, > để trích dẫn. Dán từ Google Docs, Word giữ nguyên chữ đậm, màu chữ.")}</span></div></div>`;
    const W = host.querySelector(".ked"), ed = W.querySelector(".kwrite"), tb = W.querySelector(".ktb"), pop = W.querySelector(".kpop"), ib = W.querySelector(".kimgbar"); let R = null, imSel = null; const JOB = new Set(), UP = new Map(); // JOB: ảnh đang tải lên; UP: địa chỉ tạm trên máy → tệp ảnh, hoặc địa chỉ trên web khi đã tải xong
    ed.innerHTML = html0 || "<p><br></p>"; kPrep(ed); setTimeout(() => kAdapt(ed), 0); try { document.execCommand("defaultParagraphSeparator", false, "p") } catch (e) {}
    const norm = () => { // Chrome hay lồng danh sách vào trong <p> và tạo <div> cho dòng mới: dọn lại, giữ nguyên chỗ con trỏ
      const s = getSelection(), r = s.rangeCount ? s.getRangeAt(0) : null, b = r && inEd(r.startContainer) ? [r.startContainer, r.startOffset, r.endContainer, r.endOffset] : null, MAP = new Map(); let moved = false;
      const toP = d => { const np = document.createElement("p"); for (const a of ["style", "class"]) if (d.getAttribute(a)) np.setAttribute(a, d.getAttribute(a)); np.append(...d.childNodes); if (!np.childNodes.length) np.innerHTML = "<br>"; d.replaceWith(np); MAP.set(d, np); moved = true };
      ed.querySelectorAll(":scope > p").forEach(p => { if (p.querySelector(":scope > ul, :scope > ol, :scope > div, :scope > h2, :scope > h3, :scope > h4, :scope > blockquote, :scope > p, :scope > figure, :scope > hr")) { [...p.children].forEach(k => { if (k.tagName === "DIV" && !k.classList.contains("kemb")) toP(k) }); const kids = [...p.childNodes]; p.replaceWith(...kids); MAP.set(p, kids[0] || ed); moved = true } });
      ed.querySelectorAll(":scope > div:not(.kemb)").forEach(toP);
      if (moved && b) { const fix = n => MAP.get(n) || n; const sc = fix(b[0]), ec = fix(b[2]); if (sc.isConnected && ec.isConnected) { try { const r2 = document.createRange(); r2.setStart(sc, Math.min(b[1], sc.nodeType === 3 ? sc.length : sc.childNodes.length)); r2.setEnd(ec, Math.min(b[3], ec.nodeType === 3 ? ec.length : ec.childNodes.length)); s.removeAllRanges(); s.addRange(r2) } catch (e) {} } }
    };
    const inEd = n => n && (n === ed || ed.contains(n));
    const save = () => { const s = getSelection(); if (s.rangeCount && inEd(s.anchorNode)) R = s.getRangeAt(0).cloneRange() };
    const restore = () => { const s = getSelection(); if (s.rangeCount && inEd(s.anchorNode)) { if (document.activeElement !== ed) ed.focus({ preventScroll: true }); return } ed.focus({ preventScroll: true }); if (R && R.startContainer.isConnected) { s.removeAllRanges(); s.addRange(R) } };
    // Chưa bấm vào khung lần nào thì chèn ở cuối bài; đang chọn một ảnh thì chèn ngay sau ảnh đó
    const stand = () => { const s = getSelection(), r = document.createRange(); if (imSel && imSel.isConnected) { r.setStartAfter(imSel); imSel.classList.remove("sel"); imSel = null; ib.hidden = true } else if (s.rangeCount && inEd(s.anchorNode) || R && R.startContainer.isConnected) return restore(); else { r.selectNodeContents(ed); r.collapse(false) } ed.focus({ preventScroll: true }); s.removeAllRanges(); s.addRange(r); save() };
    const exec = (c, v = null) => { restore(); document.execCommand("styleWithCSS", false, /^(foreColor|hiliteColor|backColor)$/.test(c)); const r = document.execCommand(c, false, v); document.execCommand("styleWithCSS", false, false); norm(); changed(); return r };
    const blockAt = () => { const s = getSelection(); let n = s.anchorNode; while (n && n !== ed) { if (n.nodeType === 1 && /^(P|H2|H3|H4|BLOCKQUOTE|LI|DIV|FIGURE)$/.test(n.tagName) && n.parentNode === ed || n.nodeType === 1 && n.tagName === "LI") return n; n = n.parentNode } return null };
    const topBlocks = () => { const s = getSelection(); if (!s.rangeCount) return []; const r = s.getRangeAt(0); return [...ed.children].filter(c => r.intersectsNode(c)) };
    let tmr = null; const changed = () => { clearTimeout(tmr); tmr = setTimeout(() => { settle(); wc(); kAdapt(ed); o.onChange && o.onChange() }, 250) };
    const wc = () => { const t = ed.innerText.replace(/\s+/g, " ").trim(), n = t ? t.split(" ").length : 0; W.querySelector(".kedwc").textContent = `${n.toLocaleString("vi-VN")} chữ, khoảng ${Math.max(1, Math.round(n / 230))} phút đọc`; ed.classList.toggle("kempty", !t && !ed.querySelector("img,.kemb,hr,li")) };
    const state = () => { const s = getSelection(); if (!s.rangeCount || !inEd(s.anchorNode)) return; save();
      for (const k of ["bold", "italic", "underline", "strikeThrough", "insertUnorderedList", "insertOrderedList"]) { const b = tb.querySelector(`[data-k="${k}"]`); let on = false; try { on = document.queryCommandState(k) } catch (e) {} b.classList.toggle("on", on); b.setAttribute("aria-pressed", on) }
      const bl = blockAt(), tg = bl ? (bl.tagName === "LI" ? "p" : bl.tagName.toLowerCase()) : "p"; tb.querySelector('[data-k="blk"]').value = /^(p|h2|h3|h4|blockquote)$/.test(tg) ? tg : "p";
      const al = bl ? getComputedStyle(bl).textAlign : "start"; ["justifyLeft", "justifyCenter", "justifyRight", "justifyFull"].forEach((k, j) => tb.querySelector(`[data-k="${k}"]`).classList.toggle("on", [/(left|start)/, /center/, /(right|end)/, /justify/][j].test(al)));
      let n = s.anchorNode; n = n && n.nodeType === 3 ? n.parentNode : n; let fs = ""; while (n && n !== ed) { const c = [...(n.classList || [])].find(x => /^fs-/.test(x)); if (c) { fs = c.slice(3); break } n = n.parentNode } tb.querySelector('[data-k="fs"]').value = fs;
      const cc = s.anchorNode && (s.anchorNode.nodeType === 3 ? s.anchorNode.parentNode : s.anchorNode), col = cc ? getComputedStyle(cc).color : ""; tb.querySelector('[data-k="tc"] .kbar').style.setProperty("--c", col || "var(--tx)");
    };
    edLive(); const hear = { sel: () => { if (inEd(getSelection().anchorNode)) state() } }; EDS.set(ed, hear);
    tb.addEventListener("mousedown", e => { if (e.target.closest("button")) e.preventDefault() });
    pop.addEventListener("mousedown", e => { if (e.target.closest("button")) e.preventDefault() });
    ib.addEventListener("mousedown", e => e.preventDefault());
    const closePop = () => { pop.hidden = true; pop.innerHTML = ""; tb.querySelectorAll("[aria-expanded]").forEach(b => b.setAttribute("aria-expanded", "false")) };
    const openPop = (btn, html) => { const was = !pop.hidden && pop.dataset.for === btn.dataset.k; closePop(); if (was) return null; pop.innerHTML = html; pop.dataset.for = btn.dataset.k; pop.hidden = false; btn.setAttribute("aria-expanded", "true"); const r = btn.getBoundingClientRect(), h = W.getBoundingClientRect(); pop.style.left = Math.max(0, Math.min(r.left - h.left, h.width - pop.offsetWidth - 4)) + "px"; pop.style.top = (r.bottom - h.top + 6) + "px"; return pop };
    const fsApply = v => { restore(); const s = getSelection(); if (!s.rangeCount || s.isCollapsed) return toast("Hãy bôi đen chữ cần đổi cỡ"); document.execCommand("styleWithCSS", false, false); document.execCommand("fontSize", false, "7");
      ed.querySelectorAll('font[size="7"]').forEach(f => { const sp = document.createElement("span"); if (v) sp.className = "fs-" + v; sp.append(...f.childNodes); f.replaceWith(sp); sp.querySelectorAll("[class*='fs-']").forEach(x => [...x.classList].filter(c => /^fs-/.test(c)).forEach(c => x.classList.remove(c))); if (!v && !sp.className) sp.replaceWith(...sp.childNodes) }); changed() };
    const colApply = (cmd, v) => { if (v === "") { exec(cmd, cmd === "foreColor" ? "#010203" : "transparent"); ed.querySelectorAll("[style]").forEach(x => { if (cmd === "foreColor" && /rgb\(1, 2, 3\)|#010203/i.test(x.style.color)) x.style.removeProperty("color"); if (cmd !== "foreColor" && /transparent|rgba\(0, 0, 0, 0\)/.test(x.style.backgroundColor)) x.style.removeProperty("background-color"); if (!x.getAttribute("style")) x.removeAttribute("style") }) } else exec(cmd, v); };
    const colPop = (btn, cmd) => { const L = cmd === "foreColor" ? KCOL : KHL; const p = openPop(btn, `<div class="kcp"><button type="button" class="kcdef" data-c="">${cmd === "foreColor" ? "Màu mặc định" : "Không tô màu"}</button><div class="kcg">${L.map(c => `<button type="button" class="kedsw" data-c="${c}" style="--c:${c}" title="${c}" aria-label="Màu ${c}"></button>`).join("")}</div><label class="kcc">Màu khác <input type="color" value="${cmd === "foreColor" ? "#e53935" : "#fff176"}"></label></div>`); if (!p) return;
      p.onclick = e => { const b = e.target.closest("[data-c]"); if (!b) return; colApply(cmd, b.dataset.c); if (b.dataset.c) btn.querySelector(".kbar").style.setProperty("--c", b.dataset.c); closePop() };
      p.querySelector("input[type=color]").onchange = e => { colApply(cmd, e.target.value); btn.querySelector(".kbar").style.setProperty("--c", e.target.value); closePop() } };
    const linkPop = btn => { restore(); const s = getSelection(); let a = s.anchorNode; a = a && (a.nodeType === 3 ? a.parentNode : a); a = a && a.closest ? a.closest("a") : null; if (a && !inEd(a)) a = null;
      const p = openPop(btn, `<div class="klp"><input type="url" placeholder="Dán link, ví dụ https://..." value="${esc(a ? a.getAttribute("href") : "")}" aria-label="Địa chỉ link"><button type="button" class="kbtn pri" data-l="ok">Áp dụng</button>${a ? `<button type="button" class="kbtn" data-l="rm">Bỏ link</button>` : ""}</div>`); if (!p) return; const inp = p.querySelector("input"); setTimeout(() => inp.focus(), 0);
      const ok = () => { let u = inp.value.trim(); if (!u) return; if (!/^(https?:\/\/|mailto:)/i.test(u)) u = "https://" + u; restore(); if (a) a.setAttribute("href", u); else if (getSelection().isCollapsed) document.execCommand("insertHTML", false, `<a href="${esc(u)}">${esc(u.replace(/^https?:\/\/(www\.)?/, ""))}</a>&nbsp;`); else document.execCommand("createLink", false, u); closePop(); changed() };
      p.onclick = e => { const b = e.target.closest("[data-l]"); if (!b) return; if (b.dataset.l === "ok") ok(); else { restore(); const r = document.createRange(); r.selectNodeContents(a); const s2 = getSelection(); s2.removeAllRanges(); s2.addRange(r); document.execCommand("unlink"); closePop(); changed() } };
      inp.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); ok() } if (e.key === "Escape") { closePop(); restore() } } };
    const insertBlock = html => { restore(); document.execCommand("insertHTML", false, html + "<p><br></p>"); kPrep(ed); changed() };
    const embPop = btn => { const p = openPop(btn, `<div class="klp"><input type="url" placeholder="Link YouTube, Spotify, TikTok, Google Drive, X, Facebook..." aria-label="Link cần nhúng"><button type="button" class="kbtn pri" data-l="ok">Nhúng</button><small class="kph">Dán link rồi bấm Nhúng.</small></div>`); if (!p) return; const inp = p.querySelector("input"); setTimeout(() => inp.focus(), 0);
      inp.oninput = () => { const u = inp.value.trim(), e = bEmbed(u); p.querySelector(".kph").textContent = !/^https?:\/\/\S+\.\S+/.test(u) ? "Link cần bắt đầu bằng https://" : e ? (e.img ? "Sẽ hiện thành ảnh." : `Sẽ hiện trình phát ${e.n}.`) : `Sẽ hiện thành thẻ link tới ${SITEN[bHost(u)] || bHost(u)}.` };
      const ok = () => { const u = inp.value.trim(); if (!/^https?:\/\/\S+\.\S+/.test(u)) return; closePop(); insertBlock(`<div class="kemb" data-url="${esc(u)}"></div>`) };
      p.onclick = e => { if (e.target.closest('[data-l="ok"]')) ok() }; inp.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); ok() } if (e.key === "Escape") { closePop(); restore() } } };
    /* Ảnh chèn vào hiện ngay ở chỗ con trỏ bằng địa chỉ tạm (blob:), tải lên ở nền rồi mới đổi sang địa chỉ trên web.
       kClean bỏ mọi địa chỉ tạm nên bản nháp và bài lưu không bao giờ dính địa chỉ chết; nút Lưu gọi ready() để chờ tải xong. */
    const pics = u => [...ed.querySelectorAll("img")].filter(x => x.getAttribute("src") === u);
    const mark = (u, c) => pics(u).forEach(x => { const f = x.closest("figure"); if (f) { f.classList.remove("kup", "kerr"); if (c) f.classList.add(c) } });
    const settle = () => { for (const [u, v] of UP) if (typeof v === "string") pics(u).forEach(x => { mark(u, ""); x.src = v }) }; // cả ảnh vừa được Làm lại (Ctrl+Y) đưa về
    const sendUp = u => { const f = UP.get(u); if (!f || typeof f === "string") return; mark(u, "kup");
      const job = (async () => { try { const w = await upImg(await fitImg(f, 1600, 2400), o.folder || "blog"); o.onUpload && o.onUpload(w); UP.set(u, w); settle(); URL.revokeObjectURL(u) } catch (x) { mark(u, "kerr"); if (pics(u).length) toast("Chưa tải được ảnh lên: " + viMsg(x)) } })();
      JOB.add(job); return job.then(() => { JOB.delete(job); changed() }) };
    const upImgs = async files => { files = [...files].filter(IMGOK); if (!files.length) return toast("Hãy chọn ảnh JPG, PNG, WebP hoặc GIF"); if (files.length > 20) return toast("Mỗi lần chèn tối đa 20 ảnh");
      const L = files.map(f => { const u = URL.createObjectURL(f); UP.set(u, f); return u }), st = W.querySelector(".kedst"), old = st.dataset.t ??= st.textContent;
      stand(); insertBlock(L.map(u => `<figure class="kimg kup"><img src="${u}" alt=""></figure>`).join(""));
      for (let k = 0; k < L.length; k++) { st.textContent = `Đang tải ảnh ${k + 1}/${L.length} lên...`; await sendUp(L[k]) } if (!JOB.size) st.textContent = old };
    // Trước khi lưu: chờ ảnh tải xong. Còn ảnh hỏng thì không lưu thiếu, báo để người viết tải lại hoặc xóa
    const ready = async err => { if (JOB.size) err("Đang tải nốt ảnh lên, xong sẽ lưu ngay..."); while (JOB.size) await Promise.all(JOB); if (!ed.isConnected) return false; settle(); const n = ed.querySelectorAll("figure.kerr").length; err(n ? `Có ${n} ảnh chưa tải lên được. Bấm vào ảnh rồi chọn Tải lại ảnh hoặc Xóa ảnh, sau đó lưu lại.` : ""); return !n };
    const rehost = async () => { // ảnh dán từ ngoài: chép về kho của web
      const L = [...ed.querySelectorAll("img")].filter(im => !/^blob:|\/storage\/v1\/object\/public\/covers\//.test(im.src)); if (!L.length) return; const st = W.querySelector(".kedst"), old = st.textContent; let k = 0;
      for (const im of L) { k++; st.textContent = `Đang chép ảnh ${k}/${L.length} về kho của web...`; let u = null; try { u = await gdImg(im.getAttribute("src")) } catch (e) {} if (u && /\/storage\/v1\/object\/public\/covers\//.test(u)) { o.onUpload && o.onUpload(u); im.src = u } else if (/^data:/.test(im.getAttribute("src"))) (im.closest("figure") || im).remove() }
      st.textContent = old; changed() };
    const pasteHtml = (html, ext = true) => { const c = kClean(html, { ext, data: true }); if (!c.trim()) return false; restore(); document.execCommand("insertHTML", false, c); kPrep(ed); changed(); rehost(); return true };
    tb.addEventListener("click", e => { const b = e.target.closest("button[data-k]"); if (!b) return; const k = b.dataset.k;
      if (k === "undo" || k === "redo") return exec(k);
      if (/^justify/.test(k)) { const want = { justifyLeft: "", justifyCenter: "center", justifyRight: "right", justifyFull: "justify" }[k]; exec(k); const sel = getSelection(); if (sel.rangeCount) { const r = sel.getRangeAt(0), C = [...ed.querySelectorAll("p,h2,h3,h4,li,blockquote,figure")].filter(x => r.intersectsNode(x) && !x.querySelector("li,p")); C.forEach(x => { const cur = (x.style.textAlign || "").replace(/^(left|start)$/, ""); if (cur !== want) { if (want) x.style.textAlign = want; else x.style.removeProperty("text-align"); if (!x.getAttribute("style")) x.removeAttribute("style") } }); changed() } return state() }
      if (/^(bold|italic|underline|strikeThrough|insertUnorderedList|insertOrderedList)$/.test(k)) { exec(k); return state() }
      if (k === "indent" || k === "outdent") { restore(); const bl = blockAt(); if (bl && bl.tagName === "LI") exec(k); else topBlocks().filter(x => /^(P|H2|H3|H4)$/.test(x.tagName)).forEach(x => { const n = +(([...x.classList].find(c => /^ind-/.test(c)) || "ind-0").slice(4)) + (k === "indent" ? 1 : -1); [...x.classList].filter(c => /^ind-/.test(c)).forEach(c => x.classList.remove(c)); if (n > 0) x.classList.add("ind-" + Math.min(4, n)); if (!x.className) x.removeAttribute("class") }); return changed() }
      if (k === "tc") return colPop(b, "foreColor"); if (k === "hl") return colPop(b, "hiliteColor");
      if (k === "link") return linkPop(b); if (k === "emb") return embPop(b); if (k === "img") { save(); return tb.querySelector("[data-kf]").click() } if (k === "docs") return o.docs && o.docs();
      if (k === "hr") return insertBlock("<hr>");
      if (k === "clear") { exec("removeFormat"); restore(); topBlocks().forEach(x => { x.removeAttribute("style"); x.removeAttribute("class") }); ed.querySelectorAll("span:not([class]):not([style])").forEach(sp => sp.replaceWith(...sp.childNodes)); return changed() }
      if (k === "full") { const on = W.classList.toggle("kfull"); b.setAttribute("aria-pressed", on); document.body.classList.toggle("stfoc", on); restore(); return }
    });
    tb.addEventListener("change", e => { const s = e.target.closest("select"); if (!s) return; if (s.dataset.k === "blk") { exec("formatBlock", "<" + s.value + ">"); state() } else if (s.dataset.k === "fs") fsApply(s.value); ed.focus({ preventScroll: true }); if (R && R.startContainer.isConnected) { const g = getSelection(); g.removeAllRanges(); g.addRange(R) } });
    tb.querySelector("[data-kf]").onchange = e => { const f = [...e.target.files]; e.target.value = ""; upImgs(f) };
    hear.down = e => { if (!pop.hidden && !pop.contains(e.target) && !e.target.closest(".ktb")) closePop(); if (!ib.hidden && !ib.contains(e.target) && !(e.target.closest && e.target.closest("figure.kimg"))) { ib.hidden = true; imSel && imSel.classList.remove("sel"); imSel = null } };
    hear.paste = e => { const t = e.target; if (e.defaultPrevented || inEd(t) || t.closest && t.closest("input,textarea,select,[contenteditable=true]") || !e.clipboardData) return; const f = clip(e.clipboardData); if (f.length) { e.preventDefault(); upImgs(f) } };
    W.addEventListener("keydown", e => { if (e.key === "Escape" && !pop.hidden) { closePop(); restore(); return } if (e.key === "Escape" && W.classList.contains("kfull") && pop.hidden) { W.classList.remove("kfull"); document.body.classList.remove("stfoc"); tb.querySelector('[data-k="full"]').setAttribute("aria-pressed", "false") } });
    ed.addEventListener("keydown", e => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === "k") { e.preventDefault(); save(); return linkPop(tb.querySelector('[data-k="link"]')) }
      if (mod && e.key === "\\") { e.preventDefault(); return tb.querySelector('[data-k="clear"]').click() }
      if (mod && e.shiftKey && (e.key === "7" || e.key === "&")) { e.preventDefault(); return exec("insertOrderedList") }
      if (mod && e.shiftKey && (e.key === "8" || e.key === "*")) { e.preventDefault(); return exec("insertUnorderedList") }
      if (e.key === "Tab") { e.preventDefault(); return tb.querySelector(`[data-k="${e.shiftKey ? "outdent" : "indent"}"]`).click() }
      if (e.key === " ") { const s = getSelection(); if (!s.isCollapsed) return; const bl = blockAt(); if (!bl || bl.tagName === "LI") return; const r = document.createRange(); r.setStart(bl, 0); r.setEnd(s.anchorNode, s.anchorOffset); const t = r.toString(); const map = { "#": ["formatBlock", "<h2>"], "##": ["formatBlock", "<h3>"], "###": ["formatBlock", "<h4>"], "-": ["insertUnorderedList"], "*": ["insertUnorderedList"], "1.": ["insertOrderedList"], "1)": ["insertOrderedList"], ">": ["formatBlock", "<blockquote>"] }; if (!map[t]) return; e.preventDefault(); r.deleteContents(); if (!bl.textContent) bl.innerHTML = "<br>"; const r2 = document.createRange(); r2.setStart(bl, 0); r2.collapse(true); s.removeAllRanges(); s.addRange(r2); exec(...map[t]); state() }
      if (e.key === "Enter" && !e.shiftKey) { const bl = blockAt(); if (bl && /^(H2|H3|H4|BLOCKQUOTE)$/.test(bl.tagName)) { const s = getSelection(), r = document.createRange(); r.selectNodeContents(bl); r.setStart(s.anchorNode, s.anchorOffset); if (!r.toString().length) { e.preventDefault(); const p = document.createElement("p"); p.innerHTML = "<br>"; bl.after(p); const r2 = document.createRange(); r2.setStart(p, 0); s.removeAllRanges(); s.addRange(r2); changed() } } }
    });
    ["keyup", "mouseup", "input"].forEach(ev => ed.addEventListener(ev, save));
    // Xóa hết bài rồi gõ lại: Firefox để chữ nằm trần trong khung, không có đoạn. Gói chữ vào <p>, không được xóa chữ vừa gõ
    const lone = e => { if (e.isComposing || [...ed.children].some(x => /^(P|H\d|DIV|BLOCKQUOTE|UL|OL|FIGURE|HR|TABLE|PRE)$/.test(x.tagName))) return;
      if (!ed.textContent) { if (!ed.firstElementChild) ed.innerHTML = "<p><br></p>"; return }
      const s = getSelection(), n = s.anchorNode, k = s.anchorOffset; try { document.execCommand("formatBlock", false, "<p>") } catch (x) {}
      if (!ed.querySelector(":scope > p")) { const p = document.createElement("p"); p.append(...ed.childNodes); ed.append(p); if (n && n !== ed && ed.contains(n)) s.collapse(n, k); else { s.selectAllChildren(p); s.collapseToEnd() } } };
    ed.addEventListener("input", e => { norm(); lone(e); changed() });
    // Chép ảnh từ trang web, Discord: bộ nhớ tạm có tệp ảnh kèm một đoạn HTML chỉ gồm thẻ <img>, dùng tệp ảnh. HTML có chữ (Word, Excel gửi kèm ảnh chụp vùng chọn) thì giữ chữ.
    const clip = cd => { const F = [...(cd.files || [])]; return (F.length ? F : [...(cd.items || [])].filter(x => x.kind === "file").map(x => x.getAsFile()).filter(Boolean)).filter(IMGOK) };
    const look = h => { const d = new DOMParser().parseFromString(h, "text/html"); d.querySelectorAll("style,script,title").forEach(x => x.remove()); return { t: d.body.textContent.trim(), n: d.images.length, bad: [...d.images].filter(x => !/^(https:|data:image\/)/i.test(x.getAttribute("src") || "")).length } };
    ed.addEventListener("paste", e => { const cd = e.clipboardData; if (!cd) return; const f = clip(cd), h = cd.getData("text/html"), H = h ? look(h) : null; e.preventDefault();
      if (f.length && (!H || !H.t && H.n <= f.length)) return upImgs(f);
      if (h) { const ok = pasteHtml(h); if (!ok && f.length) return upImgs(f); if (H.bad) toast(`${H.bad} ảnh trong phần vừa dán nằm trên máy nên web không lấy được. Hãy chép riêng từng ảnh rồi dán.`); if (ok || H.bad) return }
      const t = cd.getData("text/plain"); if (!t) return; const L = t.replace(/\r/g, "").split(/\n/); if (L.length === 1 && !/^https?:\/\/\S+$/.test(t.trim())) { document.execCommand("insertText", false, t); return }
      pasteHtml(L.map(l => l.trim() ? (/^https?:\/\/\S+$/.test(l.trim()) ? `<p><a href="${esc(l.trim())}">${esc(l.trim())}</a></p>` : `<p>${esc(l)}</p>`) : "").join(""), false) });
    ed.addEventListener("dragover", e => { if ([...e.dataTransfer.types].includes("Files")) { e.preventDefault(); ed.classList.add("drop") } }); ed.addEventListener("dragleave", () => ed.classList.remove("drop"));
    ed.addEventListener("drop", e => { ed.classList.remove("drop"); const f = [...e.dataTransfer.files]; if (!f.some(IMGOK)) return; e.preventDefault(); let r = document.caretRangeFromPoint ? document.caretRangeFromPoint(e.clientX, e.clientY) : null; if (!r && document.caretPositionFromPoint) { const q = document.caretPositionFromPoint(e.clientX, e.clientY); if (q) { r = document.createRange(); r.setStart(q.offsetNode, q.offset) } } if (r && inEd(r.startContainer)) { const s = getSelection(); s.removeAllRanges(); s.addRange(r); save() } upImgs(f) });
    ed.addEventListener("click", e => { const f = e.target.closest("figure.kimg"); if (!f || e.target.closest("figcaption")) return; imSel && imSel.classList.remove("sel"); imSel = f; f.classList.add("sel"); ib.querySelector('[data-im="re"]').hidden = !f.classList.contains("kerr"); const r = f.getBoundingClientRect(), pr = W.querySelector(".kpage").getBoundingClientRect(); ib.hidden = false; ib.style.top = (r.top - pr.top + 8) + "px"; ib.style.left = Math.max(8, r.left - pr.left + r.width / 2 - ib.offsetWidth / 2) + "px" });
    ib.onclick = e => { const b = e.target.closest("[data-im]"); if (!b || !imSel) return; const v = b.dataset.im, im = imSel.querySelector("img");
      if (v === "re") { ib.hidden = true; return im && sendUp(im.getAttribute("src")) }
      if (v === "del") { const nx = imSel.nextElementSibling; imSel.remove(); imSel = null; ib.hidden = true; if (nx) { const r = document.createRange(); r.setStart(nx, 0); const s = getSelection(); s.removeAllRanges(); s.addRange(r) } return changed() }
      if (v === "cap") { let c = imSel.querySelector("figcaption"); if (!c) { c = document.createElement("figcaption"); c.contentEditable = "true"; c.textContent = "Chú thích ảnh"; imSel.appendChild(c) } ib.hidden = true; c.focus(); const r = document.createRange(); r.selectNodeContents(c); const s = getSelection(); s.removeAllRanges(); s.addRange(r); return changed() }
      imSel.classList.remove("w-s", "w-m"); if (v) imSel.classList.add("w-" + v); if (im) im.className = ""; changed() };
    wc();
    return {
      el: ed, focus: () => ed.focus(),
      get: () => { const c = kClean(kUnadapt(ed)); return c.trim() ? KHTML + c : "" },
      set: h => { ed.innerHTML = h || "<p><br></p>"; kPrep(ed); wc(); kAdapt(ed) },
      insert: h => { pasteHtml(h) }, insertClean: h => { restore(); if (!ed.textContent.trim() && !ed.querySelector("img,.kemb")) { ed.innerHTML = h; kPrep(ed) } else { document.execCommand("insertHTML", false, h); kPrep(ed) } changed() },
      text: () => ed.innerText, words: () => (ed.innerText.match(/\S+/g) || []).length, save, rehost, ready
    };
  }

  const bAuthor = b => (b.author && b.author.display_name) || "Thành viên";
  const bWhen = b => { const c = fmtD(day(b.created_at)), u = new Date(b.updated_at) - new Date(b.created_at) > 6e5; return `<time datetime="${esc(b.created_at)}" title="${esc(new Date(b.created_at).toLocaleString("vi-VN"))}">${ago(day(b.created_at))}</time>${u ? `<span class="mu" title="Sửa lần cuối ${esc(new Date(b.updated_at).toLocaleString("vi-VN"))}">, đã sửa</span>` : ""}` };
  const bMin = n => Math.max(1, Math.round(n / 230)), bMins = b => bMin(bWords(b.content));
  const bTags = (b, n) => (b.tags || []).length ? `<div class="bltg">${b.tags.slice(0, n || 8).map(g => `<a class="pill" href="#blog/the/${encodeURIComponent(g)}">${esc(g)}</a>`).join("")}</div>` : "";
  // Thẻ bài trong lưới. big: bài nổi bật đầu trang
  const bTile = (b, big) => { const g = b.dg, th = g ? g.th : bThumb(b), ex = g ? g.ex.slice(0, big ? 280 : 160) : "";
    return `<article class="blt${big ? " big" : ""}${b.pinned ? " pin" : ""}"><a class="blca" href="#blog/${esc(b.id)}" aria-label="${esc(b.title)}"></a>
<div class="bltv" style="--h:${hue(b.title)}">${th ? `<img src="${esc(th)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ""}<span class="bltvn" aria-hidden="true">${esc((b.tags || [])[0] || "Blog")}</span>${b.pinned ? '<em class="blpin2">Ghim</em>' : ""}</div>
<div class="bltx">${bTags(b, big ? 3 : 2)}<h3>${esc(b.title)}</h3>${ex ? `<p>${esc(ex)}</p>` : ""}
<div class="blau"><a href="#tg/${esc(b.author_id)}">${avHtml(b.author, "sm")}<span>${esc(bAuthor(b))}</span></a><span class="mu">${ago(day(b.created_at))}${g ? `, ${bMin(g.n)} phút đọc` : ""}</span></div></div></article>` };
  // Dòng bài trong "Bài của tôi": có trạng thái và nút sửa
  const bRow = b => { const g = b.dg, th = g ? g.th : bThumb(b); return `<div class="adw blr"><a class="adcv" href="#blog/${esc(b.id)}" style="--h:${hue(b.title)}" aria-label="${esc(b.title)}">${th ? `<img src="${esc(th)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ""}</a>
<div class="adwb"><a class="adwt" href="#blog/${esc(b.id)}">${esc(b.title)}</a><div class="adwc">${b.published ? '<em class="okb">Đã đăng</em>' : '<em class="drf">Nháp</em>'}${b.hidden ? '<em class="bad">Bị ẩn bởi kiểm duyệt</em>' : ""}${b.pinned ? "<em>Ghim</em>" : ""}${(b.tags || []).slice(0, 3).map(g => `<em>${esc(g)}</em>`).join("")}</div>
<p class="adwm">${g ? `<span><b>${g.n.toLocaleString("vi-VN")}</b> chữ</span>` : ""}<span>Đăng ${ago(day(b.created_at)).toLowerCase()}</span>${new Date(b.updated_at) - new Date(b.created_at) > 6e5 ? `<span>Sửa ${ago(day(b.updated_at)).toLowerCase()}</span>` : ""}</p></div>
<div class="adwa"><a class="btn sm" href="#blog/sua/${esc(b.id)}">${ic(I.edit)}Sửa</a><a class="btn sm" href="#blog/${esc(b.id)}">Xem</a></div></div>` };

  async function pBlog(mode, tag0) {
    const mine = mode === "mine"; document.title = (mine ? "Bài của tôi" : tag0 ? tag0 + ", Blog" : "Blog") + " | Kenrori";
    app.innerHTML = `<section class="sec blw"><header class="blhd"><div><h1>${mine ? "Bài blog của tôi" : "Blog"}</h1><p>${mine ? "Gồm cả bài nháp, chỉ bạn thấy." : "Bài dịch ngắn, tin tức, ghi chép và link hay do thành viên đăng. Ai có tài khoản cũng viết được."}</p></div><div class="acts">${me ? `<a class="btn pri" href="#blog/viet">${ic(I.edit)}Viết bài</a>${mine ? `<a class="btn" href="#blog">Tất cả bài</a>` : `<a class="btn" href="#blog/cua-toi">Bài của tôi</a>`}` : `<button class="btn pri" onclick="ST.blogLogin()">${ic(I.edit)}Đăng nhập để viết bài</button>`}</div></header>
${mine ? "" : `<div class="bltool"><label class="blq">${ic(I.search)}<input id="bq" type="search" placeholder="Tìm bài theo tiêu đề" aria-label="Tìm bài"></label><div class="bltags" id="btags" role="group" aria-label="Lọc theo thẻ"></div></div>`}
<div id="bll" class="bll"><p class="empty">Đang tải...</p></div><div class="acts" style="justify-content:center;margin-top:18px"><button class="btn" id="bmore" hidden>Xem thêm</button></div></section>`;
    let page = 0, q = "", tag = tag0 || "", all = [], tmr = null, lan = 0; const box = $("#bll");
    const load = async more => {
      const L = ++lan; page = more ? page + 1 : 0; if (!more) all = []; // lan: gõ tìm nhanh thì chỉ nhận kết quả của lần cuối
      let qy = sb.from("posts").select(BMETA);
      qy = mine ? qy.eq("author_id", me.id) : qy.eq("published", true).eq("hidden", false);
      if (q) qy = qy.ilike("title", `%${q.replace(/[%_\\]/g, m => "\\" + m)}%`);
      if (tag) qy = qy.contains("tags", [tag]);
      if (!mine) qy = qy.order("pinned", { ascending: false });
      const { data, error } = await qy.order("created_at", { ascending: false }).range(page * BPG, page * BPG + BPG - 1);
      if (!error) await bFill(data || []);
      if (L !== lan || !box.isConnected) return; // đã gõ tìm khác hoặc đã sang trang khác
      if (error) { box.innerHTML = bErr(error); return }
      all = all.concat(data || []);
      const feat = !mine && !q && !tag && all.length > 2;
      box.innerHTML = all.length ? (mine ? `<div class="adl">${all.map(bRow).join("")}</div>` : (feat ? bTile(all[0], true) : "") + `<div class="blgrid">${all.slice(feat ? 1 : 0).map(b => bTile(b)).join("")}</div>`) : `<p class="empty">${q || tag ? "Không có bài nào khớp." : mine ? 'Bạn chưa viết bài nào. Bấm "Viết bài" để bắt đầu.' : "Chưa có bài nào. Hãy là người đầu tiên đăng bài!"}</p>`;
      $("#bmore").hidden = (data || []).length < BPG;
    };
    $("#bmore").onclick = () => load(true);
    if (!mine) {
      $("#bq").oninput = e => { clearTimeout(tmr); tmr = setTimeout(() => { q = e.target.value.trim(); load() }, 350) };
      const drawTags = T => { $("#btags").innerHTML = T.length ? `<button class="fc${tag ? "" : " on"}" data-t="">Tất cả</button>` + T.map(g => `<button class="fc${g === tag ? " on" : ""}" data-t="${esc(g)}">${esc(g)}</button>`).join("") : "" };
      $("#btags").onclick = e => { const b = e.target.closest("[data-t]"); if (!b) return; tag = b.dataset.t; history.replaceState(null, "", tag ? `#blog/the/${encodeURIComponent(tag)}` : "#blog"); $("#btags").querySelectorAll(".fc").forEach(x => x.classList.toggle("on", x === b)); load() };
      (async () => { try { const { data } = await sb.from("posts").select("tags").eq("published", true).eq("hidden", false).order("created_at", { ascending: false }).limit(300); const C = new Map(); (data || []).forEach(b => (b.tags || []).forEach(g => C.set(g, (C.get(g) || 0) + 1))); let T = [...C].sort((a, b) => b[1] - a[1]).slice(0, 18).map(x => x[0]); if (tag && !T.includes(tag)) T = [tag, ...T]; drawTags(T) } catch (e) {} })();
    }
    await load();
  }

  /* Bài gắn Google Docs: hiện bản đã lưu ngay, rồi lấy bản mới nhất của tài liệu để thay vào (không cần sửa bài).
     Bản lấy về được lọc như mọi bài. Ảnh của Google lỗi thì dùng ảnh đã lưu cùng vị trí. Giữ 3 phút trong phiên để đỡ tải lại. */
  async function gdLive(b, gid, bd, IL0, off, canSave) {
    const note = document.createElement("p"); note.className = "blgdn"; note.innerHTML = `${ic('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>')}<span>Bài này tự cập nhật theo Google Docs. Đang kiểm tra bản mới...</span>`; bd.before(note);
    const say = h => { const x = note.querySelector("span"); if (x) x.innerHTML = h };
    let html = null; const ck = "gdc:" + gid; try { const c = JSON.parse(ss.get(ck) || "null"); if (c && Date.now() - c.t < 18e4) html = c.h } catch (e) {}
    if (html == null) { try { html = kClean(await gdFetch(gid), { ext: true }); ss.set(ck, JSON.stringify({ t: Date.now(), h: html })) } catch (e) { say(`Bài này theo Google Docs. Chưa lấy được bản mới nên đang hiện bản đã lưu.${canSave ? " " + esc(viMsg(e)) : ""}`); return } }
    if (!$(".blbody") || $(".blbody") !== bd) return;
    const cur = kClean(String(b.content).slice(KHTML.length)), txt = h => { const d = document.createElement("div"); d.innerHTML = h; return d.textContent.replace(/\s+/g, " ").trim() };
    if (txt(cur) === txt(html)) { say("Bài này tự cập nhật theo Google Docs. Đang khớp với tài liệu."); return }
    const R = kRender(KHTML + html); bd.innerHTML = R.html; window.BLI = [...(isCover(b.cover_url) ? [b.cover_url] : []), ...R.imgs];
    bd.querySelectorAll("img.kz").forEach((im, i) => { im.addEventListener("error", () => { if (IL0[i] && im.getAttribute("src") !== IL0[i]) { im.src = IL0[i]; window.BLI[i + off] = IL0[i] } }, { once: true }) });
    kAdapt(bd); say(`Bài này tự cập nhật theo Google Docs. Vừa lấy bản mới nhất lúc ${new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}.${canSave ? ' <button type="button" class="lnk" id="gd_keep">Lưu bản này vào web</button>' : ""}`);
    const kb = $("#gd_keep"); if (kb) kb.onclick = async () => { kb.disabled = true; kb.textContent = "Đang lưu, chép ảnh sang kho của web...";
      try { const box = document.createElement("div"); box.innerHTML = html; const L = [...box.querySelectorAll("img")]; for (let k = 0; k < L.length && k < 40; k++) { let u = null; try { u = await gdImg(L[k].getAttribute("src")) } catch (e) {} if (u) L[k].setAttribute("src", u) }
        const content = KHTML + `<!--gd:${gid}-->` + kClean(box.innerHTML); const { error } = await sb.from("posts").update({ content }).eq("id", b.id); if (error) throw error; b.content = content; ss.del(ck); toast("Đã lưu bản mới nhất vào web"); kb.remove() } catch (x) { toast(viMsg(x)); kb.disabled = false; kb.textContent = "Lưu bản này vào web" } };
  }
  async function pPost(id) {
    const { data: b, error } = await sb.from("posts").select(BSEL).eq("id", id).maybeSingle();
    if (error) { app.innerHTML = bErr(error); return } if (!b) { app.innerHTML = notice('Không tìm thấy bài này. Có thể bài đã bị xóa, là bản nháp hoặc đã bị ẩn. <a class="al" href="#blog">Về Blog</a>'); return }
    document.title = `${b.title} | Blog Kenrori`;
    const own = me && me.id === b.author_id, mod = isMod() || !!modPw(), B = isK(b.content) ? kRender(b.content) : bHtml(b.content); window.BLI = [...(isCover(b.cover_url) ? [b.cover_url] : []), ...B.imgs];
    if (isCover(b.cover_url)) B.html = B.html.replace(/lbShow\((\d+)\)/g, (m, n) => `lbShow(${+n + 1})`);
    app.innerHTML = `<article class="blp"><a class="blbk" href="#blog">${ic(I.prev)}Blog</a>
<header class="blph">${bTags(b)}<h1>${esc(b.title)}</h1>
<div class="blby"><a class="blbya" href="#tg/${esc(b.author_id)}" aria-label="Trang của ${esc(bAuthor(b))}">${avHtml(b.author)}</a><div class="blbyt"><a href="#tg/${esc(b.author_id)}">${esc(bAuthor(b))}</a><span>${bWhen(b)}<i aria-hidden="true">·</i>${bMins(b)} phút đọc</span></div><button class="btn sm" onclick="ST.share()">${ic(I.share)}Chia sẻ</button></div>
${!b.published || b.hidden ? `<p class="stwarn">${b.hidden ? "Bài này đang bị ban kiểm duyệt ẩn, chỉ người đăng và kiểm duyệt thấy." : "Đây là bản nháp, chỉ bạn thấy."}</p>` : ""}</header>
${isCover(b.cover_url) ? `<button type="button" class="blcv" onclick="LBL=window.BLI;lbShow(0)" aria-label="Phóng to ảnh bìa"><img src="${esc(b.cover_url)}" alt=""></button>` : ""}
<div class="blbody kdx">${B.html || '<p class="mu">Bài chưa có nội dung.</p>'}</div>
<footer class="blft">${bTags(b)}
<div class="blfa"><button class="btn" onclick="ST.share()">${ic(I.share)}Chia sẻ bài</button>${me && !own ? `<button class="btn" onclick="ST.bReport('${esc(b.id)}')">Báo cáo vi phạm</button>` : ""}</div>
${own || mod ? `<div class="blmg"><span>${own ? "Bài của bạn" : "Kiểm duyệt"}</span><a class="btn sm" href="#blog/sua/${esc(b.id)}">${ic(I.edit)}Sửa bài</a>${mod ? `<button class="btn sm" onclick="ST.bPin('${esc(b.id)}',${!b.pinned})">${b.pinned ? "Bỏ ghim" : "Ghim lên đầu"}</button><button class="btn sm" onclick="ST.bHide('${esc(b.id)}',${!b.hidden})">${b.hidden ? "Bỏ ẩn" : "Ẩn bài"}</button>` : ""}<button class="btn sm dngb" onclick="ST.bDel('${esc(b.id)}')">Xóa</button></div>` : ""}
<a class="blab" href="#tg/${esc(b.author_id)}">${avHtml(b.author)}<span class="blabt"><small>Viết bởi</small><b>${esc(bAuthor(b))}</b></span><em>Xem trang hồ sơ${ic(I.next)}</em></a></footer>
<section class="blrel" id="blrel" hidden aria-labelledby="blrelh"><h2 id="blrelh">Đọc thêm</h2><div class="blgrid"></div></section></article>`;
    (async () => { try { const { data } = await sb.from("posts").select(BMETA).eq("published", true).eq("hidden", false).neq("id", b.id).order("created_at", { ascending: false }).limit(24); const T = new Set(b.tags || []), L = (data || []).map(x => [x, (x.tags || []).filter(g => T.has(g)).length]).sort((x, y) => y[1] - x[1]).slice(0, 3).map(x => x[0]); await bFill(L); const r = $("#blrel"); if (r && L.length) { r.querySelector(".blgrid").innerHTML = L.map(x => bTile(x)).join(""); r.hidden = false } } catch (e) {} })();
    { const bd = app.querySelector(".blbody"), off = isCover(b.cover_url) ? 1 : 0; if (bd) { bd.addEventListener("click", e => { const im = e.target.closest("img.kz"); if (im) { LBL = window.BLI; lbShow(+im.dataset.z + off) } }); kAdapt(bd); const gid = gdOf(b.content); if (gid) gdLive(b, gid, bd, B.imgs, off, own || mod) } }
    if (b.published && !b.hidden && (DATA.site.cmt || "anon") === "anon" && window.CMT) { const bx = document.createElement("section"); bx.className = "blcm"; app.appendChild(bx); CMT.mount(bx, "bl/" + b.id) }
  }

  /* ----- Nhập bài từ Google Docs (link) hoặc file Word: giữ tiêu đề, đậm, nghiêng, gạch, link, danh sách, ảnh ----- */
  const metaFn = () => { try { return String(DATA.site.metaFn || "meta").replace(/[^a-z0-9_-]/gi, "") || "meta" } catch (e) { return "meta" } };
  async function metaGet(url, bin) { const c = cfg(); if (!/^https:\/\//.test(c.url || "") || !c.key) throw new Error("no-sb");
    const r = await fetch(c.url.replace(/\/+$/, "") + "/functions/v1/" + metaFn(), { method: "POST", headers: { apikey: c.key, Authorization: "Bearer " + c.key, "Content-Type": "application/json" }, body: JSON.stringify({ url, bin: !!bin }) });
    const j = await r.json().catch(() => null); if (!r.ok || !j || j.error) throw new Error((j && j.error) || "meta " + r.status); return j }
  async function gdFetch(id) {
    const url = `https://docs.google.com/document/d/${id}/export?format=html`; let html = null, st = 0;
    try { const r = await fetch(url, { credentials: "omit" }); st = r.status; if (r.ok) html = await r.text() } catch (e) {}
    if (html == null) { try { const j = await metaGet(url); st = j.status; if (j.status === 200) html = j.text } catch (e) { if (!st) st = -1 } }
    const login = h => /accounts\.google\.com/i.test(h) && /ServiceLogin|signin|identifier/i.test(h) && !/lst-kix|doc-content|\.c\d+\s*\{/.test(h);
    if (html == null || login(html)) {
      throw new Error(st === 401 || st === 403 || st === 404 || (html && /accounts\.google\.com/.test(html)) ? 'Google không cho tải tài liệu này. Trong Google Docs bấm Chia sẻ, đổi "Quyền truy cập chung" thành "Bất kỳ ai có đường liên kết" rồi thử lại.' : 'Không tải được từ Google. Cách chắc chắn: trong Google Docs chọn Tệp → Tải xuống → Microsoft Word (.docx), rồi bấm "Chọn file Word" ở đây.') }
    return html;
  }
  function gdToLines(html) { // HTML (Google Docs hoặc file Word) → các dòng theo định dạng Blog; ảnh để dạng \u0000IMGn\u0000
    const doc = new DOMParser().parseFromString(html, "text/html"), M = {}, IMG = [], out = [];
    for (const stl of doc.querySelectorAll("style")) for (const m of stl.textContent.matchAll(/\.([\w-]+)\s*\{([^}]*)\}/g)) M[m[1]] = { b: /font-weight:\s*(bold|[6-9]00)/i.test(m[2]), i: /font-style:\s*italic/i.test(m[2]), s: /line-through/i.test(m[2]) };
    const fl = el => { const f = { b: /^(B|STRONG)$/.test(el.tagName), i: /^(I|EM)$/.test(el.tagName), s: /^(S|DEL|STRIKE)$/.test(el.tagName) }; for (const c of el.classList || []) { const x = M[c]; if (x) { f.b ||= x.b; f.i ||= x.i; f.s ||= x.s } } const sa = el.getAttribute && el.getAttribute("style") || ""; if (/font-weight:\s*(bold|[6-9]00)/i.test(sa)) f.b = true; if (/font-weight:\s*(normal|[1-4]00)/i.test(sa) && el.tagName === "B") f.b = false; if (/font-style:\s*italic/i.test(sa)) f.i = true; if (/line-through/i.test(sa)) f.s = true; return f };
    const real = h => { try { const u = new URL(h); if (/(^|\.)google\.com$/.test(u.hostname) && u.pathname === "/url" && u.searchParams.get("q")) return u.searchParams.get("q") } catch (e) {} return h };
    const wrap = (s, w) => { const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s); return m[2] ? m[1] + w + m[2] + w + m[3] : s };
    const inl = (n, P) => {
      if (n.nodeType === 3) return n.nodeValue.replace(/[\s ]+/g, " ");
      if (n.nodeType !== 1) return ""; const tg = n.tagName;
      if (tg === "BR") return "\n"; if (tg === "IMG") { const src = n.getAttribute("src") || ""; if (!src) return ""; IMG.push({ src, alt: (n.getAttribute("alt") || n.getAttribute("title") || "").trim() }); return `\n\u0000IMG${IMG.length - 1}\u0000\n` }
      if (/^(SCRIPT|STYLE|SUP)$/.test(tg) && tg !== "SUP") return "";
      const f = fl(n), Q = { b: P.b || f.b, i: P.i || f.i, s: P.s || f.s }; let t = [...n.childNodes].map(c => inl(c, Q)).join("");
      if (tg === "A") { const h = real(n.getAttribute("href") || ""); if (/^https?:\/\//.test(h)) { const tx = t.trim(); t = !tx || tx === h ? h : `[${tx.replace(/[\[\]]/g, "")}](${h})` } }
      if (f.s && !P.s) t = wrap(t, "~~"); if (f.i && !P.i) t = wrap(t, "*"); if (f.b && !P.b) t = wrap(t, "**"); return t;
    };
    const push = (s, pre = "") => { for (const part of s.split("\n")) { const x = part.replace(/\s+/g, " ").trim(); if (!x || /^(\*\*|\*|~~)+$/.test(x)) continue; out.push(/^\u0000IMG\d+\u0000$/.test(x) ? x : pre + x) } };
    const walk = el => { for (const n of el.children) {
      const tg = n.tagName, cls = n.className || "";
      if (/^H[1-6]$/.test(tg) || /\btitle\b/.test(cls)) { const lv = /\btitle\b/.test(cls) ? 1 : +tg[1]; push(inl(n, { b: true }), "#".repeat(Math.min(3, lv)) + " "); continue }
      if (/\bsubtitle\b/.test(cls)) { push(inl(n, {}), "## "); continue }
      if (tg === "UL" || tg === "OL") { let k = +(n.getAttribute("start") || 1); for (const li of n.children) if (li.tagName === "LI") push(inl(li, {}), tg === "OL" ? `${k++}. ` : "- "); continue }
      if (tg === "TABLE") { for (const tr of n.querySelectorAll("tr")) { const cells = [...tr.children].map(td => inl(td, {}).replace(/\s+/g, " ").trim()).filter(Boolean); if (cells.length) push(cells.join(" | ")) } continue }
      if (tg === "HR") { out.push("---"); continue }
      if (tg === "DIV" || tg === "SECTION" || tg === "ARTICLE" || tg === "BLOCKQUOTE") { if (tg === "BLOCKQUOTE") { push(inl(n, {}), "> "); continue } walk(n); continue }
      push(inl(n, {}));
    } };
    walk(doc.body || doc.documentElement);
    return { title: ((doc.querySelector("title") || {}).textContent || "").trim(), lines: out, imgs: IMG };
  }
  async function gdImg(src) { // lấy ảnh về rồi tải lên kho của web
    let blob = null;
    if (/^data:image\//.test(src)) blob = await (await fetch(src)).blob();
    else if (/^https:\/\//.test(src)) { try { const r = await fetch(src, { credentials: "omit" }); if (r.ok) blob = await r.blob() } catch (e) {} if (!blob) { try { const j = await metaGet(src, true); if (j.b64) blob = new Blob([Uint8Array.from(atob(j.b64), c => c.charCodeAt(0))], { type: j.type }) } catch (e) {} } }
    if (!blob || !/^image\//.test(blob.type)) return /^https:\/\//.test(src) ? src : null;
    return await upImg(await fitImg(blob, 1600, 2400), "blog");
  }

  /* ----- Cập nhật theo Google Docs (hoặc file Word): so với nội dung đang có, cho xem chỗ khác rồi mới áp dụng.
     Đoạn không đổi giữ nguyên (kể cả ảnh đã chép về kho, không chép lại); chỉ ảnh mới mới phải chép. ----- */
  function gdSync(E, raw, o = {}) {
    const XD = document.implementation.createHTMLDocument(""); // tài liệu riêng: ảnh trong đó không bị trình duyệt tải về
    const nb = XD.createElement("div"); nb.innerHTML = kClean(kClean(raw, { ext: true, data: true }), { data: true }); // lọc 2 lần cho giống lúc lưu, để so cho đúng
    const cur = E.get(), ob = XD.createElement("div"); ob.innerHTML = cur ? cur.slice(KHTML.length) : "";
    const N = [...nb.children], O = [...ob.children];
    if (!N.length) return Promise.reject(new Error("Tài liệu không có nội dung đọc được."));
    const key = el => { const t = el.textContent.replace(/\s+/g, " ").trim(); return (t || "") + (el.querySelector("img") ? "\u0001" + el.querySelectorAll("img").length : el.tagName === "HR" ? "\u0002" : "") };
    const shape = el => el.outerHTML.replace(/\ssrc="[^"]*"/g, "").replace(/\s(alt|data-[\w-]+)="[^"]*"/g, "");
    const KO = O.map(key), KN = N.map(key), n = KO.length, m = KN.length;
    // LCS theo từng khối (đoạn, tiêu đề, ảnh...)
    const W = m + 1, T = new Uint16Array((n + 1) * W);
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) T[i * W + j] = KO[i] === KN[j] ? T[(i + 1) * W + j + 1] + 1 : Math.max(T[(i + 1) * W + j], T[i * W + j + 1]);
    const ops = []; let i = 0, j = 0;
    while (i < n || j < m) { if (i < n && j < m && KO[i] === KN[j]) { ops.push({ t: shape(O[i]) === shape(N[j]) ? "eq" : "fmt", o: O[i], n: N[j] }); i++; j++ } else if (j < m && (i >= n || T[i * W + j + 1] >= T[(i + 1) * W + j])) { ops.push({ t: "add", n: N[j++] }) } else ops.push({ t: "del", o: O[i++] }) }
    // Ghép xóa + thêm liền nhau thành "sửa" để dễ xem
    const view = []; for (let k = 0; k < ops.length;) { if (ops[k].t === "eq" || ops[k].t === "fmt") { view.push(ops[k++]); continue } const D = [], A = []; while (k < ops.length && (ops[k].t === "del" || ops[k].t === "add")) (ops[k].t === "del" ? D : A).push(ops[k++]); const q = Math.min(D.length, A.length); for (let x = 0; x < q; x++) view.push({ t: "mod", o: D[x].o, n: A[x].n }); D.slice(q).forEach(x => view.push(x)); A.slice(q).forEach(x => view.push(x)) }
    const C = { add: 0, del: 0, mod: 0, fmt: 0 }; view.forEach(v => { if (C[v.t] != null) C[v.t]++ });
    const txt = el => el.textContent.replace(/\s+/g, " ").trim() || (el.querySelector("img") ? "[Ảnh]" : el.tagName === "HR" ? "[Đường kẻ]" : "[Dòng trống]");
    const wdiff = (a, b) => { const A = a.split(/(\s+)/), B = b.split(/(\s+)/); if (A.length * B.length > 4e5) return `<del>${esc(a)}</del> <ins>${esc(b)}</ins>`;
      const w = B.length + 1, L = new Uint16Array((A.length + 1) * w); for (let x = A.length - 1; x >= 0; x--) for (let y = B.length - 1; y >= 0; y--) L[x * w + y] = A[x] === B[y] ? L[(x + 1) * w + y + 1] + 1 : Math.max(L[(x + 1) * w + y], L[x * w + y + 1]);
      if (L[0] < .5 * Math.max(A.length, B.length)) return `<del>${esc(a)}</del><br><ins>${esc(b)}</ins>`; let x = 0, y = 0, h = ""; while (x < A.length || y < B.length) { if (x < A.length && y < B.length && A[x] === B[y]) { h += esc(A[x]); x++; y++ } else if (y < B.length && (x >= A.length || L[x * w + y + 1] >= L[(x + 1) * w + y])) h += `<ins>${esc(B[y++])}</ins>`; else h += `<del>${esc(A[x++])}</del>` } return h.replace(/<\/ins><ins>/g, "").replace(/<\/del><del>/g, "") };
    const LB = { add: "Thêm", del: "Xóa", mod: "Sửa", fmt: "Đổi định dạng" };
    const ch = view.filter(v => v.t !== "eq"), none = !ch.length;
    const items = ch.slice(0, 300).map(v => `<li class="gdx-${v.t}"><b>${LB[v.t]}</b><p>${v.t === "add" ? `<ins>${esc(txt(v.n))}</ins>` : v.t === "del" ? `<del>${esc(txt(v.o))}</del>` : v.t === "fmt" ? esc(txt(v.n)) + (v.n.textContent.trim() ? ' <small class="mu">(chữ giữ nguyên, đổi đậm, màu, cỡ chữ hoặc căn lề)</small>' : ' <small class="mu">(giữ ảnh đã có, chỉ đổi cỡ hoặc căn lề)</small>') : wdiff(txt(v.o), txt(v.n))}</p></li>`).join("");
    return new Promise((ok, no) => {
      const d = document.createElement("div"); d.id = "shbx"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-labelledby", "gdx_h");
      d.innerHTML = `<div class="shbp trg gdx"><div class="shbh"><b id="gdx_h">So với bản trên ${esc(o.src || "Google Docs")}</b><button type="button" class="shbc" data-a="x" aria-label="Đóng">×</button></div>
<p class="gdxs">${none ? "Nội dung đang có giống hệt bản mới. Không có gì để cập nhật." : [C.mod && `<span class="gdx-mod">${C.mod} đoạn sửa</span>`, C.add && `<span class="gdx-add">${C.add} đoạn thêm</span>`, C.del && `<span class="gdx-del">${C.del} đoạn xóa</span>`, C.fmt && `<span class="gdx-fmt">${C.fmt} đoạn đổi định dạng</span>`].filter(Boolean).join("")}</p>
${none ? "" : `<ol class="gdxl">${items}</ol>${ch.length > 300 ? `<p class="mu">Còn ${ch.length - 300} thay đổi nữa không hiện hết.</p>` : ""}<p class="mu gdxn">Đoạn không đổi giữ nguyên, ảnh đã có không phải chép lại. Chỗ bạn tự sửa ở đây mà trong tài liệu không có sẽ bị thay theo tài liệu.</p>`}
<div class="trga"><span class="mu trgc" id="gdx_st"></span><button type="button" class="btn" data-a="x">${none ? "Đóng" : "Hủy"}</button>${none ? "" : '<button type="button" class="btn pri" data-a="ok">Cập nhật theo bản mới</button>'}</div></div>`;
      document.body.appendChild(d);
      let busy = false; const close = r => { if (busy) return; d.remove(); removeEventListener("keydown", key); ok(r) }, key = e => { if (e.key === "Escape") close(null) }; addEventListener("keydown", key);
      d.addEventListener("click", async e => { if (e.target === d) return close(null); const b = e.target.closest("[data-a]"); if (!b || busy) return; if (b.dataset.a === "x") return close(null);
        busy = true; d.querySelectorAll("button").forEach(x => x.disabled = true); const st = d.querySelector("#gdx_st");
        try {
          const out = XD.createElement("div"), up = [];
          for (const v of ops) { if (v.t === "del") continue; if (v.t === "eq") { out.appendChild(v.o.cloneNode(true)); continue }
            const el = v.n.cloneNode(true); if (v.t === "fmt") { const oi = [...v.o.querySelectorAll("img")], ni = [...el.querySelectorAll("img")]; if (oi.length === ni.length) ni.forEach((x, k) => { x.setAttribute("src", oi[k].getAttribute("src")); x.dataset.kold = "1" }) }
            el.querySelectorAll("img").forEach(x => { if (x.dataset.kold) delete x.dataset.kold; else if (!/\/storage\/v1\/object\/public\//.test(x.getAttribute("src") || "")) up.push(x) }); out.appendChild(el) }
          for (let k = 0; k < up.length; k++) { st.textContent = `Đang chép ảnh mới ${k + 1}/${up.length}...`; let u = null; try { u = await gdImg(up[k].getAttribute("src")) } catch (x) {} if (u) { if (o.fresh && u.includes("/storage/v1/object/public/")) o.fresh.add(u); up[k].setAttribute("src", u) } else (up[k].closest("figure") || up[k]).remove() }
          E.set(out.innerHTML); busy = false; close(C);
        } catch (x) { busy = false; d.querySelectorAll("button").forEach(y => y.disabled = false); st.textContent = "❌ " + viMsg(x) }
      });
    });
  }
  const gdSum = C => [C.mod && C.mod + " đoạn sửa", C.add && C.add + " đoạn thêm", C.del && C.del + " đoạn xóa", C.fmt && C.fmt + " đoạn đổi định dạng"].filter(Boolean).join(", ");

  /* ---------- Tìm và thay trong cả bộ (chỉ thay chữ, không đụng định dạng, màu, ảnh) ---------- */
  function frInit(wid) {
    let PLAN = null, UNDO = null;
    const st = t => { $("#fr_st").textContent = t }, rxEsc = t => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const mk = () => { const f = $("#fr_f").value; if (!f.trim()) return null; let p = rxEsc(f); if ($("#fr_w").checked) p = `(?<![\\p{L}\\p{N}_])${p}(?![\\p{L}\\p{N}_])`; return new RegExp(p, "gu" + ($("#fr_c").checked ? "" : "i")) };
    const XD = document.implementation.createHTMLDocument("");
    // Thay trong một nội dung chương. Trả về [nội dung mới, số chỗ, các đoạn trích]
    const swap = (txt, rx, rep) => { let n = 0; const out = String(txt || "").replace(rx, () => (n++, rep)); return [out, n] };
    const inContent = (c, rx, rep) => {
      if (!isK(c)) { const [o, n] = swap(c, rx, rep); return [o, n, String(c || "")] }
      const box = XD.createElement("div"); box.innerHTML = c.slice(KHTML.length); let n = 0;
      const W = XD.createTreeWalker(box, NodeFilter.SHOW_TEXT); const L = []; while (W.nextNode()) L.push(W.currentNode);
      L.forEach(t => { const [o, k] = swap(t.nodeValue, rx, rep); if (k) { n += k; t.nodeValue = o } });
      return [KHTML + box.innerHTML, n, box.textContent] };
    const snip = (plain, rx, max = 3) => { const S = []; rx.lastIndex = 0; let m; while ((m = rx.exec(plain)) && S.length < max) { const a = Math.max(0, m.index - 40), b = Math.min(plain.length, m.index + m[0].length + 40); S.push(`${a ? "…" : ""}${esc(plain.slice(a, m.index))}<mark>${esc(m[0])}</mark>${esc(plain.slice(m.index + m[0].length, b))}${b < plain.length ? "…" : ""}`); if (!m[0]) rx.lastIndex++ } return S };
    const reset = () => { PLAN = null; $("#fr_do").disabled = true; $("#fr_do").textContent = "Thay tất cả" };
    ["fr_f", "fr_r", "fr_w", "fr_c", "fr_t", "fr_s"].forEach(k => $("#" + k).addEventListener("input", reset));
    $("#fr_f").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); $("#fr_go").click() } });
    $("#fr_go").onclick = async () => {
      const rx = mk(); if (!rx) { st("Nhập chữ cần tìm."); $("#fr_f").focus(); return } const rep = $("#fr_r").value;
      st("Đang tìm trong các chương..."); $("#fr_l").innerHTML = "";
      const { data, error } = await sb.from("chapters").select("id,title,content,ord").eq("work_id", wid).order("ord").order("created_at"); if (error) { st("Lỗi: " + viMsg(error)); return }
      const P = []; let tot = 0;
      (data || []).forEach((c, i) => { const [nc, n, plain] = inContent(c.content, rx, rep); let nt = c.title, k = 0; if ($("#fr_t").checked) [nt, k] = swap(c.title, rx, rep);
        if (n || k) { P.push({ id: c.id, i, t0: c.title, c0: c.content, t1: nt.slice(0, 200), c1: nc, n: n + k, sn: snip((k ? c.title + " | " : "") + plain, rx) }); tot += n + k } });
      let sum = null; if ($("#fr_s").checked) { const s0 = $("#w_s").value, [s1, k] = swap(s0, rx, rep); if (k) { sum = { s0, s1, n: k }; tot += k } }
      PLAN = { P, sum, rep };
      if (!tot) { st(`Không thấy "${$("#fr_f").value}" ở chương nào.`); reset(); return }
      $("#fr_l").innerHTML = (sum ? `<li><b>Tóm tắt truyện</b> <small class="mu">${sum.n} chỗ</small></li>` : "") + P.map(p => `<li><b>Chương ${p.i + 1}: ${esc(p.t0)}</b> <small class="mu">${p.n} chỗ</small>${p.sn.map(x => `<p>${x}</p>`).join("")}</li>`).join("");
      st(`Thấy ${tot.toLocaleString("vi-VN")} chỗ trong ${P.length} chương${sum ? " và tóm tắt" : ""}. Xem lại rồi bấm "Thay tất cả".`);
      $("#fr_do").disabled = false; $("#fr_do").textContent = `Thay tất cả ${tot.toLocaleString("vi-VN")} chỗ`;
    };
    $("#fr_do").onclick = async () => { if (!PLAN) return; const { P, sum, rep } = PLAN, f = $("#fr_f").value;
      if (!confirm(`Thay "${f}" bằng "${rep}" trong ${P.length} chương${sum ? " và tóm tắt" : ""}?\nSau khi thay vẫn bấm được "Hoàn tác" ngay bên dưới.`)) return;
      const b = $("#fr_do"); b.disabled = true; $("#fr_go").disabled = true; const done = [];
      try {
        for (let k = 0; k < P.length; k++) { const p = P[k]; st(`Đang lưu chương ${k + 1}/${P.length}...`);
          const { error } = await sb.from("chapters").update({ title: p.t1, content: p.c1 }).eq("id", p.id); if (error) throw error; done.push(p) }
        if (sum) { const { error } = await sb.from("works").update({ summary: sum.s1 }).eq("id", wid); if (error) throw error; $("#w_s").value = sum.s1; $("#w_s").dispatchEvent(new Event("input")) }
        UNDO = { P: done, sum }; $("#fr_undo").hidden = false; st(`Đã thay xong trong ${done.length} chương${sum ? " và tóm tắt" : ""}.`); toast("Đã thay xong"); $("#fr_l").innerHTML = "";
        done.forEach(p => { if (p.t1 !== p.t0) { const a = document.querySelectorAll(".wedc .stli")[p.i]; const t = a && a.querySelector(".stt"); if (t) t.textContent = p.t1 } });
      } catch (x) { UNDO = { P: done, sum: null }; if (done.length) $("#fr_undo").hidden = false; st(`Dừng ở chương ${done.length + 1}: ${viMsg(x)}. ${done.length} chương đã thay, bấm Hoàn tác nếu muốn trả lại.`) }
      finally { PLAN = null; $("#fr_go").disabled = false; b.textContent = "Thay tất cả" } };
    $("#fr_undo").onclick = async () => { if (!UNDO || !confirm("Trả lại nội dung như trước lần thay vừa rồi?")) return; const b = $("#fr_undo"); b.disabled = true;
      try { for (let k = 0; k < UNDO.P.length; k++) { const p = UNDO.P[k]; st(`Đang hoàn tác ${k + 1}/${UNDO.P.length}...`); const { error } = await sb.from("chapters").update({ title: p.t0, content: p.c0 }).eq("id", p.id); if (error) throw error }
        if (UNDO.sum) { const { error } = await sb.from("works").update({ summary: UNDO.sum.s0 }).eq("id", wid); if (error) throw error; $("#w_s").value = UNDO.sum.s0; $("#w_s").dispatchEvent(new Event("input")) }
        UNDO.P.forEach(p => { const a = document.querySelectorAll(".wedc .stli")[p.i]; const t = a && a.querySelector(".stt"); if (t) t.textContent = p.t0 });
        UNDO = null; b.hidden = true; st("Đã hoàn tác."); toast("Đã hoàn tác") } catch (x) { st("Lỗi khi hoàn tác: " + viMsg(x)) } finally { b.disabled = false } };
  }

  async function pBlogEdit(id) {
    let b = { title: "", content: "", tags: [], cover_url: null, published: true };
    if (id) { const { data, error } = await sb.from("posts").select(BSEL).eq("id", id).maybeSingle(); if (error) { app.innerHTML = bErr(error); return } if (!data) { app.innerHTML = notice("Không tìm thấy bài."); return } if (data.author_id !== me.id && !isMod()) { app.innerHTML = notice("Bạn chỉ sửa được bài của mình."); return } b = data }
    else { const { error } = await sb.from("posts").select("id").limit(1); if (error) { app.innerHTML = bErr(error); return } }
    if (prof && prof.banned) { app.innerHTML = notice("Tài khoản của bạn đang bị khóa nên không thể đăng bài."); return }
    const dk = "bldr:" + (id || "moi"); let dr = null; try { dr = JSON.parse(ls.get(dk) || "null") } catch (e) {}
    const hasDr = dr && dr.c != null && (dr.t !== b.title || dr.c !== b.content);
    let tags = [...(b.tags || [])], cover = b.cover_url || null, gdId = gdOf(b.content); const fresh = new Set();
    document.title = (id ? "Sửa bài" : "Viết bài") + " | Blog Kenrori";
    app.innerHTML = `<section class="sec stf blf2w ble"><div class="sh"><h2>${id ? "Sửa bài" : "Viết bài mới"}</h2><a class="more all" href="${id ? "#blog/" + esc(id) : "#blog"}">${id ? "Về bài viết" : "Về Blog"}</a></div>
${hasDr ? `<p class="stwarn" id="b_dr">Có bản nháp chưa lưu trên máy này (${esc(new Date(dr.at).toLocaleString("vi-VN"))}). <button class="lnk" id="b_rs">Khôi phục</button> <button class="lnk" id="b_rx">Bỏ qua</button></p>` : ""}
<div class="bleg"><div class="blem">
<input id="b_t" class="bltit" maxlength="200" value="${esc(b.title)}" placeholder="Tiêu đề bài viết" aria-label="Tiêu đề">
<div class="blembw blgd" id="b_gw" hidden><input id="b_gu" type="url" placeholder="Dán link Google Docs, ví dụ https://docs.google.com/document/d/..." aria-label="Link Google Docs"><button type="button" class="btn sm pri" id="b_ggo">${b.content ? "Cập nhật nội dung" : "Lấy nội dung"}</button><span class="mu">hoặc</span><button type="button" class="btn sm" id="b_gfb">Chọn file Word (.docx)</button><button type="button" class="btn sm" id="b_gx" aria-label="Đóng">Đóng</button><input type="file" id="b_gf" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" hidden>
<small id="b_gk" class="mu">Tài liệu cần bật chia sẻ "Bất kỳ ai có đường liên kết". Giữ được tiêu đề, chữ đậm, nghiêng, gạch chân, màu chữ, màu tô, cỡ chữ, căn lề, danh sách, bảng và ảnh. Phông chữ riêng sẽ đổi về phông của web. Lấy xong vẫn sửa được trước khi đăng.</small></div>
<div id="b_ed"></div></div>
<aside class="bles">
<div class="blsc blpub"><h3>Đăng bài</h3><label class="blsw"><input type="checkbox" id="b_p" ${b.published ? "checked" : ""}><span class="blswt" aria-hidden="true"></span><span><b>Đăng công khai</b><small id="b_ps">${b.published ? "Mọi người đọc được ngay khi lưu." : "Đang là nháp, chỉ bạn thấy."}</small></span></label>
<p class="aerr" id="b_err" role="alert"></p><div class="blpa"><button class="btn pri" id="b_save" title="Ctrl+S"></button><button class="btn" id="b_pv">Xem trước</button></div><small class="stas" id="b_as" aria-live="polite">Bản nháp tự lưu trên máy này khi bạn gõ. Ctrl+S để lưu nhanh.</small></div>
<div class="blsc"><h3>Ảnh bìa <small>không bắt buộc</small></h3><div class="blcvd" id="b_cvz" role="button" tabindex="0" aria-label="Chọn ảnh bìa"><img id="b_cvp" alt="" ${isCover(cover) ? `src="${esc(cover)}"` : "hidden"}><span class="blcvph">${ic(I.img)}<span>Bấm để chọn ảnh<small>Ảnh ngang đẹp nhất, tỉ lệ 16:9</small></span></span></div><div class="acts blcva"><button type="button" class="btn sm" id="b_cvb">${ic(I.img)}${cover ? "Đổi ảnh bìa" : "Chọn ảnh bìa"}</button><button type="button" class="btn sm" id="b_cvx"${cover ? "" : " hidden"}>Bỏ ảnh bìa</button></div><input type="file" id="b_cvf" accept="image/png,image/jpeg,image/webp,image/gif" hidden></div>
<div class="blsc"><h3><label for="b_tg">Thẻ</label> <small>tối đa 8</small></h3><div class="bltgi" id="b_tgw"><span id="b_tgl"></span><input id="b_tg" maxlength="24" list="b_tgs"><datalist id="b_tgs"></datalist></div><small class="mu">Gõ tên thẻ rồi bấm Enter. Thẻ giúp người đọc lọc bài.</small></div>
<div class="blsc"><h3>Nhập nội dung có sẵn</h3><p class="mu">Chép bài từ Google Docs hoặc file Word, giữ màu chữ, cỡ chữ và ảnh, rồi sửa tiếp ở đây.</p><button type="button" class="btn sm" id="b_gdo" aria-expanded="false" aria-controls="b_gw">${ic(I.dl)}Nhập từ Google Docs hoặc Word</button>
<div id="b_gdlw"${gdId ? "" : " hidden"}><label class="blsw gdsw"><input type="checkbox" id="b_gdl"${gdId ? " checked" : ""}><span class="blswt" aria-hidden="true"></span><span><b>Tự cập nhật theo Google Docs</b><small>Sửa trong Google Docs là bài trên web đổi theo, không cần đăng lại.</small></span></label><p class="mu gdnote" id="b_gdi"></p></div></div>
</aside></div></section>
<section class="sec blp" id="b_pvw" hidden aria-label="Xem trước"><div class="sh"><h2>Xem trước</h2><button class="btn sm" id="b_pvx">Đóng xem trước</button></div><header class="blph"><h1 id="b_pvt"></h1></header><div class="blbody kdx" id="b_pvc"></div></section>`;
    let tmr = null; const keep = () => { clearTimeout(tmr); tmr = setTimeout(() => { if (!$("#b_t")) return; ls.set(dk, JSON.stringify({ t: $("#b_t").value, c: E.get(), at: Date.now() })); $("#b_as").textContent = "Bản nháp tự lưu trên máy này lúc " + new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) }, 900) };
    const html0 = isK(b.content) ? kClean(b.content.slice(KHTML.length)) : b.content ? mdToK(b.content) : "";
    const E = kEditor($("#b_ed"), html0, { label: "Nội dung bài", ph: "Bắt đầu viết bài ở đây...", docs: () => gdToggle(), onChange: keep, onUpload: u => fresh.add(u) });
    const gdToggle = force => { const w = $("#b_gw"), open = force ?? w.hidden; w.hidden = !open; $("#b_gdo").setAttribute("aria-expanded", open); if (open) { E.save(); if (gdId && !$("#b_gu").value) $("#b_gu").value = `https://docs.google.com/document/d/${gdId}/edit`; $("#b_gu").focus(); w.scrollIntoView({ block: "nearest" }) } };
    $("#b_gdo").onclick = () => gdToggle();
    $("#b_t").addEventListener("input", keep);
    const drawTags = () => { $("#b_tgl").innerHTML = tags.map((g, j) => `<span class="pill bltgx">${esc(g)}<button type="button" data-tx="${j}" aria-label="Bỏ thẻ ${esc(g)}">×</button></span>`).join(""); $("#b_tg").placeholder = tags.length ? (tags.length >= 8 ? "Đủ 8 thẻ" : "Thêm thẻ") : "Ví dụ: Dịch, Tin tức, Light Novel"; $("#b_tg").disabled = tags.length >= 8 };
    drawTags();
    (async () => { try { const { data } = await sb.from("posts").select("tags").eq("published", true).eq("hidden", false).limit(300); const C = new Map(); (data || []).forEach(x => (x.tags || []).forEach(g => C.set(g, (C.get(g) || 0) + 1))); $("#b_tgs").innerHTML = [...C].sort((a, c) => c[1] - a[1]).slice(0, 40).map(([g]) => `<option value="${esc(g)}">`).join("") } catch (e) {} })();
    if (hasDr) { $("#b_rs").onclick = () => { $("#b_t").value = dr.t; E.set(isK(dr.c) ? kClean(dr.c.slice(KHTML.length)) : mdToK(dr.c)); $("#b_dr").remove() }; $("#b_rx").onclick = () => { ls.del(dk); $("#b_dr").remove() } }
    const addTag = () => { let g = $("#b_tg").value.replace(/\s+/g, " ").replace(/[<>#,]/g, "").trim().slice(0, 24); if (!g) return; if (tags.length >= 8) return toast("Tối đa 8 thẻ"); if (!tags.some(x => x.toLocaleLowerCase("vi") === g.toLocaleLowerCase("vi"))) tags.push(g); $("#b_tg").value = ""; drawTags(); $("#b_tg").focus() };
    $("#b_tg").onkeydown = e => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addTag() } else if (e.key === "Backspace" && !e.target.value && tags.length) { tags.pop(); drawTags() } };
    $("#b_tg").onblur = () => { if ($("#b_tg").value.trim()) addTag() };
    $("#b_tgl").onclick = e => { const x = e.target.closest("[data-tx]"); if (x) { tags.splice(+x.dataset.tx, 1); drawTags() } };
    $("#b_tgw").onclick = e => { if (e.target.id === "b_tgw") $("#b_tg").focus() };
    $("#b_cvb").onclick = () => $("#b_cvf").click();
    $("#b_cvz").onclick = () => $("#b_cvf").click(); $("#b_cvz").onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); $("#b_cvf").click() } };
    const pubLbl = () => { const on = $("#b_p").checked; $("#b_save").textContent = on ? (id && b.published ? "Lưu bài" : "Đăng bài") : "Lưu nháp"; $("#b_ps").textContent = on ? "Mọi người đọc được ngay khi lưu." : "Đang là nháp, chỉ bạn thấy." };
    $("#b_p").onchange = pubLbl; pubLbl();
    $("#b_cvf").onchange = async e => { const f = e.target.files[0]; e.target.value = ""; if (!f || !IMGOK(f)) return; const bt = $("#b_cvb"); bt.disabled = true; bt.textContent = "Đang tải ảnh...";
      try { const u = await upImg(await fitImg(f, 1600, 1600), "blog"); fresh.add(u); cover = u; $("#b_cvp").src = u; $("#b_cvp").hidden = false; $("#b_cvx").hidden = false } catch (x) { toast(viMsg(x)) } bt.disabled = false; bt.innerHTML = `${ic(I.img)}Đổi ảnh bìa` };
    $("#b_cvx").onclick = () => { cover = null; $("#b_cvp").hidden = true; $("#b_cvx").hidden = true; $("#b_cvb").innerHTML = `${ic(I.img)}Chọn ảnh bìa` };
    // Nhập từ Google Docs hoặc Word: giữ màu chữ, cỡ chữ, căn lề
    const gdBusy = (on, m) => { ["b_ggo", "b_gfb", "b_gu"].forEach(i => $("#" + i).disabled = on); if (m) $("#b_gk").textContent = m };
    const gdErr = e => { gdBusy(false); $("#b_gk").textContent = "❌ " + viMsg(e) };
    const gdUse = async (html, src, name) => { const doc = new DOMParser().parseFromString(html, "text/html"), title = ((doc.querySelector("title") || {}).textContent || name || "").trim();
      const box = document.createElement("div"); box.innerHTML = kClean(html, { ext: true, data: true }); const L = [...box.querySelectorAll("img")];
      for (let k = 0; k < L.length; k++) { if (k >= 40) { (L[k].closest("figure") || L[k]).remove(); continue } $("#b_gk").textContent = `Đang chép ảnh ${k + 1}/${Math.min(40, L.length)} sang kho của web...`; let u = null; try { u = await gdImg(L[k].getAttribute("src")) } catch (e) {} if (u) { if (u.includes("/storage/v1/object/public/covers/")) fresh.add(u); L[k].setAttribute("src", u) } else (L[k].closest("figure") || L[k]).remove() }
      if (!box.textContent.trim() && !box.querySelector("img")) throw new Error("Tài liệu không có nội dung đọc được.");
      if (!$("#b_t").value.trim() && title) $("#b_t").value = title.slice(0, 200);
      E.insertClean(box.innerHTML); gdToggle(false); $("#b_gu").value = ""; gdBusy(false, ""); toast(`Đã lấy nội dung từ ${src}. Sửa thoải mái rồi bấm Xem trước.`); keep() };
    // Đã có nội dung thì so sánh và cập nhật, chưa có thì lấy cả bài
    const gdGet = async (html, src, name) => { if (!E.get()) return gdUse(html, src, name); gdBusy(true, "Đang so với nội dung đang có...");
      const C = await gdSync(E, html, { src, fresh }); gdBusy(false, ""); if (!C) return; gdToggle(false); toast(`Đã cập nhật theo ${src}: ${gdSum(C)}.`); keep() };
    const gdInfo = () => { const on = $("#b_gdl").checked && gdId; $("#b_gdi").innerHTML = gdId ? (on ? `Đang theo <a class="al" href="https://docs.google.com/document/d/${esc(gdId)}/edit" target="_blank" rel="noopener">tài liệu này</a>. Phần sửa trong khung soạn ở đây chỉ là bản lưu dự phòng, người đọc sẽ thấy nội dung mới nhất của tài liệu.` : "Đã tắt: bài giữ nguyên như khi lưu, không đổi theo tài liệu nữa.") : "" };
    $("#b_gdl").onchange = gdInfo; gdInfo();
    $("#b_gx").onclick = () => gdToggle(false);
    $("#b_ggo").onclick = async () => { const u = $("#b_gu").value.trim(), pid = (/\/document\/d\/([\w-]{20,})/.exec(u) || [])[1]; if (!pid || /\/d\/e\//.test(u)) { $("#b_gk").textContent = /\/d\/e\//.test(u) ? 'Đây là link "Xuất bản lên web". Hãy dán link sửa tài liệu (dạng https://docs.google.com/document/d/.../edit). Muốn nhúng nguyên trang thì dùng nút Nhúng.' : "Link Google Docs cần có dạng https://docs.google.com/document/d/..."; return }
      gdBusy(true, "Đang tải tài liệu từ Google..."); try { await gdGet(await gdFetch(pid), "Google Docs"); gdId = pid; $("#b_gdlw").hidden = false; $("#b_gdl").checked = true; gdInfo() } catch (e) { return gdErr(e) } };
    $("#b_gu").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); $("#b_ggo").click() } };
    $("#b_gfb").onclick = () => $("#b_gf").click();
    $("#b_gf").onchange = async e => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; gdBusy(true, "Đang đọc file Word...");
      try { if (!window.mammoth) await new Promise((ok, no) => { const sc = document.createElement("script"); sc.src = "https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.13.0/mammoth.browser.min.js"; sc.onload = ok; sc.onerror = () => no(new Error("Không tải được bộ đọc file Word. Kiểm tra mạng rồi thử lại.")); document.head.appendChild(sc) });
        const r = await mammoth.convertToHtml({ arrayBuffer: await f.arrayBuffer() }); await gdGet(r.value, "file Word", f.name.replace(/\.docx$/i, "")) } catch (x) { return gdErr(x) } };
    const show = () => { $("#b_pvw").hidden = false; $("#b_pvt").textContent = $("#b_t").value || "Chưa có tiêu đề"; const c = E.get(), B = c ? kRender(c) : { html: "", imgs: [] }; window.BLI = B.imgs; $("#b_pvc").innerHTML = (isCover(cover) ? `<img class="blcvi" src="${esc(cover)}" alt="">` : "") + (B.html || '<p class="mu">Chưa có nội dung.</p>'); kAdapt($("#b_pvc")); $("#b_pvw").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }) };
    $("#b_pv").onclick = show; $("#b_pvx").onclick = () => { $("#b_pvw").hidden = true; E.focus() };
    $("#b_pvc").addEventListener("click", e => { const im = e.target.closest("img.kz"); if (im) { LBL = window.BLI || []; lbShow(+im.dataset.z) } });
    $("#b_save").onclick = async e => {
      const bt = e.currentTarget, err = m => { const x = $("#b_err"); if (x) x.textContent = m }; busy(bt, true); const ok = await E.ready(err); busy(bt, false); if (!ok) return;
      const title = $("#b_t").value.trim(), content = E.get().normalize("NFC");
      if ($("#b_tg").value.trim()) addTag();
      if (!title) { $("#b_t").focus(); return err("Hãy nhập tiêu đề.") } if (!content && !cover) { E.focus(); return err("Bài chưa có nội dung.") }
      if (content.length > BMAX) return err(`Bài quá dài (${content.length.toLocaleString("vi-VN")} ký tự, tối đa ${BMAX.toLocaleString("vi-VN")}). Hãy tách thành nhiều bài.`);
      busy(bt, true); err("");
      try {
        const row = { title, content: gdMark(content, $("#b_gdl").checked ? gdId : ""), tags, cover_url: cover, published: $("#b_p").checked };
        const r = id ? await sb.from("posts").update(row).eq("id", id).select("id").single() : await sb.from("posts").insert(row).select("id").single();
        if (r.error) throw r.error; clearTimeout(tmr); ls.del(dk);
        const keepU = new Set([...[...content.matchAll(/src="([^"]+)"/g)].map(m => m[1].replace(/&amp;/g, "&")), cover]); [...fresh].filter(u => !keepU.has(u)).forEach(u => rmImg(u));
        if (id && b.cover_url && b.cover_url !== cover && b.author_id === me.id) rmImg(b.cover_url);
        toast(row.published ? (id ? "Đã lưu bài" : "Đã đăng bài") : "Đã lưu nháp"); go("#blog/" + r.data.id);
      } catch (x) { err(/posts|schema cache|does not exist/i.test(x.message || "") ? "Máy chủ chưa có phần Blog: chủ web cần chạy file blog.sql trong Supabase." : /content_check|check constraint/i.test(x.message || "") ? "Bài dài hơn giới hạn của máy chủ. Chủ web hãy chạy lại file blog.sql mới để nâng giới hạn." : viMsg(x)); busy(bt, false) }
    };
    if (!id && !hasDr) $("#b_t").focus();
  }

  /* ---------- Chuỗi ngày viết, chế độ tập trung, màn hình sau khi đăng ---------- */
  const dkey = t => { const d = new Date(t); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate() };
  function stDayLog() { if (!me) return; const k = "stday:" + me.id; let L = []; try { L = JSON.parse(ls.get(k) || "[]") } catch (e) {} L.push(Date.now()); ls.set(k, JSON.stringify(L.slice(-120))) }
  async function stDays(rows) { // ngày có viết: ngày tạo, ngày sửa chương trên máy chủ, cộng nhật ký trên máy này
    let L = []; try { L = JSON.parse(ls.get("stday:" + me.id) || "[]") } catch (e) {}
    if (!rows) { const { data } = await sb.from("chapters").select("created_at,updated_at").eq("author_id", me.id).order("updated_at", { ascending: false }).limit(500); rows = data || [] }
    rows.forEach(r => { L.push(r.created_at, r.updated_at) }); return new Set(L.filter(Boolean).map(dkey));
  }
  function streakOf(S) { const d = new Date(); let n = 0; const today = S.has(dkey(d)); if (!today) d.setDate(d.getDate() - 1); while (S.has(dkey(d))) { n++; d.setDate(d.getDate() - 1) } return { n, today } }
  const MILES = [1000, 5000, 10000, 20000, 30000, 50000, 75000, 100000, 150000, 200000, 300000, 500000, 1000000];
  function stFocus(on, ta, cb) {
    const z = $("#stfz");
    if (!on) { if (!z) return; const t = z.querySelector("textarea"), ph = $("#stfz_ph"); if (t && ph) ph.replaceWith(t); z.remove(); document.body.classList.remove("stfoc"); t && t.focus(); return }
    if (z || !ta) return; const ph = document.createElement("span"); ph.id = "stfz_ph"; ta.replaceWith(ph);
    const d = document.createElement("div"); d.id = "stfz"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "Chế độ tập trung");
    d.innerHTML = `<div class="stfzh"><span class="stfzt">${esc($("#c_t") ? $("#c_t").value || "Chương mới" : "")}</span><span class="stfzn"></span><button type="button" class="btn sm" id="stfz_x">Thoát (Esc)</button></div><div class="stfzb"></div>`;
    d.querySelector(".stfzb").appendChild(ta); document.body.appendChild(d); document.body.classList.add("stfoc"); ta.focus(); cb && cb();
    d.querySelector("#stfz_x").onclick = () => stFocus(false);
    const esc_ = e => { if (e.key === "Escape" && $("#stfz")) { e.preventDefault(); stFocus(false) } if (!$("#stfz")) removeEventListener("keydown", esc_) }; addEventListener("keydown", esc_);
  }
  addEventListener("hashchange", () => { stFocus(false); setTimeout(edLive, 1500) });
  // Ctrl+S (hoặc Cmd+S) ở trang viết chương và viết blog. Chỉ gắn một lần cho cả web: gắn theo từng lần mở chương thì một lần bấm lưu nhiều lần và khung cũ kẹt lại trong bộ nhớ
  addEventListener("keydown", e => { if (!(e.ctrlKey || e.metaKey) || e.altKey || e.key.toLowerCase() !== "s") return; const b = $("#c_save") || $("#b_save"); if (b) { e.preventDefault(); b.click() } });
  const countUp = (el, to) => { if (!el) return; if (matchMedia("(prefers-reduced-motion: reduce)").matches || to < 10) { el.textContent = to.toLocaleString("vi-VN"); return } const t0 = performance.now(), D = 900; const f = t => { const k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(to * e).toLocaleString("vi-VN"); if (k < 1 && el.isConnected) requestAnimationFrame(f) }; requestAnimationFrame(f) };
  async function pDone(o) {
    let chs = [], S = new Set();
    try { [chs, S] = await Promise.all([getChapters(o.wid), stDays()]) } catch (e) {}
    const c = chs.find(x => x.id === o.cid) || {}, cw = c.words ?? (isK(o.content) ? kWords(o.content) : words(o.content)), pub = chs.filter(x => x.published), tot = chs.reduce((a, x) => a + (x.words || 0), 0), before = tot - cw + o.w0;
    const mile = MILES.filter(m => before < m && tot >= m).pop(), st = streakOf(S), no = pub.findIndex(x => x.id === o.cid) + 1;
    const head = !o.pub ? "Đã lưu bản nháp" : o.isNew || !o.wasPub ? "Chương mới đã lên trang" : "Đã lưu thay đổi";
    const sub = !o.pub ? "Chỉ bạn thấy chương này. Khi sẵn sàng, mở lại và tích Đăng công khai." : o.isNew || !o.wasPub ? `Đây là chương thứ ${no || pub.length} đã đăng của truyện. Bạn đọc có thể đọc ngay bây giờ.` : "Bạn đọc sẽ thấy bản mới khi mở lại chương.";
    const link = location.href.split("#")[0] + `#st/${o.wid}/${o.cid}`;
    history.replaceState(null, "", `#viet/c/${o.wid}/${o.cid}`); document.title = head + " | Kenrori";
    app.innerHTML = `<section class="sec stdone${o.pub ? "" : " draft"}" aria-labelledby="sd_h">
<div class="sdbadge" aria-hidden="true"><svg viewBox="0 0 96 96"><circle class="sdr" cx="48" cy="48" r="40" pathLength="100"/><path class="sdc" d="M30 49l12 12 25-26" pathLength="100"/></svg>${o.pub ? Array.from({ length: 10 }, (_, k) => `<i style="--a:${k * 36}deg;--d:${(k % 3) * 60}ms"></i>`).join("") : ""}</div>
<h2 id="sd_h" tabindex="-1">${head}</h2><p class="sdt"><b>${esc(o.title)}</b><span>${esc(o.wt)}</span></p><p class="lead">${sub}</p>
<div class="sdst"><div><span>Chương này</span><b data-n="${cw}">0</b><small>chữ${o.w0 && cw !== o.w0 ? `, ${cw > o.w0 ? "thêm" : "bớt"} ${Math.abs(cw - o.w0).toLocaleString("vi-VN")} so với trước` : ""}</small></div><div><span>Cả truyện</span><b data-n="${tot}">0</b><small>chữ, ${pub.length} chương đã đăng</small></div><div class="sdfire${st.n >= 2 ? " hot" : ""}"><span>Chuỗi ngày viết</span><b data-n="${st.n}">0</b><small>${st.n >= 2 ? "ngày liên tiếp. Giữ lửa nhé!" : "ngày. Mai viết tiếp để nối chuỗi."}</small></div></div>
${mile ? `<div class="sdmile">${ic(I.spark)}<span>Cột mốc mới: cả truyện vượt <b>${mile.toLocaleString("vi-VN")} chữ</b>.</span></div>` : ""}
<div class="acts sdac"><a class="btn pri big" href="#viet/c/${esc(o.wid)}/moi">${ic(I.plus)}Viết chương tiếp theo</a><a class="btn" href="#st/${esc(o.wid)}/${esc(o.cid)}">${ic(I.book)}${o.pub ? "Đọc trên web" : "Xem bản nháp"}</a>${o.pub ? `<button class="btn" id="sd_cp">${ic(I.link)}Sao chép link</button>` : ""}<a class="btn" href="#viet/c/${esc(o.wid)}/${esc(o.cid)}" id="sd_ed">${ic(I.edit)}Sửa tiếp chương này</a></div>
<p class="sdft"><a href="#viet/w/${esc(o.wid)}">Về trang quản lý truyện</a><a href="#viet">Góc tác giả</a></p></section>`;
    app.querySelectorAll(".sdst b[data-n]").forEach((b, k) => setTimeout(() => countUp(b, +b.dataset.n), 350 + k * 120));
    $("#sd_ed").onclick = e => { e.preventDefault(); route() };
    if ($("#sd_cp")) $("#sd_cp").onclick = () => { if (window.shareBox) shareBox(link, o.title) };
    scrollTo({ top: 0 }); $("#sd_h").focus?.();
  }

  /* ---------- Hồ sơ ---------- */
  function pProfile() {
    document.title = "Hồ sơ | Kenrori";
    const P = prof || {}, L = linksOf(P).slice(), st = { av: null, bn: null, avDel: false, bnDel: false };
    const linkRow = (l, i) => `<div class="pfl" data-i="${i}"><select aria-label="Loại liên kết">${LINKT.map(([k, n]) => `<option value="${k}" ${k === (l.k || "khac") ? "selected" : ""}>${n}</option>`).join("")}</select><input type="url" placeholder="https://..." value="${esc(l.u || "")}" aria-label="Địa chỉ liên kết"><button type="button" class="btn sm" data-lx="${i}" aria-label="Bỏ liên kết này">✕</button></div>`;
    const gOn = window.KGP && KGP.on && KGP.on();
    app.innerHTML = `<section class="sec stf ble pfe"><div class="sh"><h2>Sửa hồ sơ</h2><a class="more all" href="#viet">Về Góc tác giả</a></div>
<div class="bleg"><div class="blem"><div class="blsc pfm"><h3>Ảnh bìa và ảnh đại diện</h3>
<div class="pfh"><label class="pfb" style="--h:${hue(P.display_name || "?")}" title="Đổi ảnh bìa"><img id="pf_bimg" alt="" ${isCover(P.banner_url) ? `src="${esc(P.banner_url)}"` : "hidden"}><span class="pfc">${ic('<path d="M4 7h3l2-3h6l2 3h3v13H4z"/><circle cx="12" cy="13" r="4"/>')}Đổi ảnh bìa</span><input type="file" id="pf_bin" accept="image/jpeg,image/png,image/webp" hidden></label>
<label class="pfa" title="Đổi ảnh đại diện">${avHtml(P, "tga")}<span class="pfc">${ic('<path d="M4 7h3l2-3h6l2 3h3v13H4z"/><circle cx="12" cy="13" r="4"/>')}</span><input type="file" id="pf_ain" accept="image/jpeg,image/png,image/webp" hidden></label></div>
<div class="pfx"><button type="button" class="lnk" id="pf_adel" ${isCover(P.avatar_url) ? "" : "hidden"}>Bỏ ảnh đại diện</button><button type="button" class="lnk" id="pf_bdel" ${isCover(P.banner_url) ? "" : "hidden"}>Bỏ ảnh bìa</button><small class="mu pfbn">Có ảnh bìa thì ảnh bìa hiện thay cho Biểu ngữ đang trang bị. Bỏ ảnh bìa để hiện lại Biểu ngữ.</small><button type="button" class="lnk" id="pf_aadj" ${isCover(P.avatar_url) ? "" : "hidden"}>Chỉnh lại ảnh đại diện</button><button type="button" class="lnk" id="pf_badj" ${isCover(P.banner_url) ? "" : "hidden"}>Chỉnh lại ảnh bìa</button><small class="mu">Bấm vào ảnh để đổi. Chọn ảnh xong có thể kéo, phóng to để chọn phần muốn hiện. Ảnh JPG, PNG hoặc WebP.</small></div></div>
<div class="blsc"><h3>Thông tin</h3><label for="p_n">Tên hiển thị</label><input id="p_n" maxlength="40" value="${esc(P.display_name || "")}">
<label for="p_b">Giới thiệu bản thân <small id="p_bc">(hiện trên trang hồ sơ)</small></label><textarea id="p_b" maxlength="1000" rows="6" placeholder="Bạn thích đọc hoặc viết thể loại gì, lịch đăng chương, lời nhắn cho người đọc...">${esc(P.bio || "")}</textarea></div>
<div class="blsc"><h3>Liên kết <small>Facebook, Discord, trang web... tối đa 6</small></h3><div id="pf_ls"></div><button type="button" class="btn sm" id="pf_ladd">${ic(I.plus)}Thêm liên kết</button></div></div>
<aside class="bles"><div class="blsc blpub"><h3>Lưu thay đổi</h3><small id="pf_status" class="pf-status" role="status" aria-live="polite">Chưa có thay đổi</small><p class="mu">Tên, ảnh và giới thiệu hiện trên trang hồ sơ, cạnh bình luận và trên truyện bạn đăng.</p><p class="aerr" id="p_err" role="alert"></p><div class="blpa"><button class="btn pri" id="p_save">Lưu hồ sơ</button><a class="btn" href="#tg/${esc(me.id)}">Xem hồ sơ</a></div></div>
${gOn ? `<div class="blsc"><h3>Trang trí hồ sơ</h3><p class="mu">Khung ảnh đại diện, màu tên, nền hồ sơ, biểu ngữ và danh hiệu lấy từ Tu luyện.</p><div class="acts pfq"><a class="btn sm" href="#kho-do">Kho đồ</a><a class="btn sm" href="#cua-hang">Cửa hàng</a></div></div>` : ""}
<div class="blsc"><h3>Tài khoản</h3><div class="acts pfq"><a class="btn sm" href="#viet/doi-mat-khau">Đổi mật khẩu</a><button type="button" class="btn sm" onclick="ST.logout()">Đăng xuất</button></div></div></aside></div></section>`;
    const drawL = () => { $("#pf_ls").innerHTML = L.map(linkRow).join(""); $("#pf_ladd").hidden = L.length >= 6 };
    const syncL = () => document.querySelectorAll("#pf_ls .pfl").forEach(r => { const i = +r.dataset.i; L[i] = { k: r.querySelector("select").value, u: r.querySelector("input").value.trim() } });
    drawL();
    $("#pf_ladd").onclick = () => { syncL(); L.push({ k: "facebook", u: "" }); drawL(); document.querySelector("#pf_ls .pfl:last-child input").focus() };
    $("#pf_ls").onclick = e => { const b = e.target.closest("[data-lx]"); if (!b) return; syncL(); L.splice(+b.dataset.lx, 1); drawL() };
    const CR = { av: { r: 1, W: 400, H: 400, round: true, title: "Chỉnh ảnh đại diện" }, bn: { r: 3, W: 1500, H: 500, title: "Chỉnh ảnh bìa hồ sơ" } };
    const pick = (inp, key, show) => inp.onchange = async () => { const f = inp.files[0]; inp.value = ""; if (!f) return; if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { $("#p_err").textContent = "Chỉ dùng ảnh JPG, PNG hoặc WebP."; return } const b = await cropImg(f, CR[key]); if (!b) return; st[key] = b; st[key + "Src"] = f; st[key + "Del"] = false; markProfileDirty(); show(URL.createObjectURL(b)) };
    pick($("#pf_ain"), "av", u => { $(".pfa .avs").innerHTML = `<img src="${u}" alt="">`; $("#pf_adel").hidden = false; $("#pf_aadj").hidden = false });
    pick($("#pf_bin"), "bn", u => { const im = $("#pf_bimg"); im.src = u; im.hidden = false; $("#pf_bdel").hidden = false; $("#pf_badj").hidden = false });
    const adj = (key, cur, show) => async () => { const src = st[key + "Src"] || cur; if (!src) return; const b = await cropImg(src, CR[key]); if (!b) return; st[key] = b; st[key + "Src"] = src; st[key + "Del"] = false; markProfileDirty(); show(URL.createObjectURL(b)) };
    $("#pf_aadj").onclick = adj("av", isCover(P.avatar_url) ? P.avatar_url : null, u => { $(".pfa .avs").innerHTML = `<img src="${u}" alt="">`; $("#pf_adel").hidden = false });
    $("#pf_badj").onclick = adj("bn", isCover(P.banner_url) ? P.banner_url : null, u => { const im = $("#pf_bimg"); im.src = u; im.hidden = false; $("#pf_bdel").hidden = false });
    $("#pf_adel").onclick = () => { st.av = null; st.avDel = true; $(".pfa .avs").textContent = [...($("#p_n").value.trim() || "?")][0]; $("#pf_adel").hidden = true };
    $("#pf_bdel").onclick = () => { st.bn = null; st.bnDel = true; $("#pf_bimg").hidden = true; $("#pf_bimg").removeAttribute("src"); $("#pf_bdel").hidden = true };
    $("#p_b").oninput = () => { const n = $("#p_b").value.length; $("#p_bc").textContent = n > 800 ? `(${n}/1000)` : "(hiện trên trang tác giả)" };
    let profileDirty = false;
    const guard = {
      hash: location.hash,
      canLeave: () => !profileDirty || confirm("Hồ sơ có thay đổi chưa lưu. Rời trang và bỏ những thay đổi này?"),
      dispose() { if (window.KENRORI_PROFILE_GUARD === guard) window.KENRORI_PROFILE_GUARD = null; removeEventListener("beforeunload", warnBeforeUnload) }
    };
    const warnBeforeUnload = e => { if (!profileDirty) return; e.preventDefault(); e.returnValue = "" };
    if (window.KENRORI_PROFILE_GUARD) window.KENRORI_PROFILE_GUARD.dispose();
    window.KENRORI_PROFILE_GUARD = guard;
    addEventListener("beforeunload", warnBeforeUnload);
    const markProfileDirty = () => { profileDirty = true; const state = $("#pf_status"); if (state) state.textContent = "Có thay đổi chưa lưu"; };
    app.querySelector(".pfe").addEventListener("input", e => { if (e.target.closest("#p_n,#p_b,#pf_ls")) markProfileDirty() });
    app.querySelector(".pfe").addEventListener("change", e => { if (e.target.closest("#pf_ls")) markProfileDirty() });
    $("#pf_ls").addEventListener("click", e => { if (e.target.closest("[data-lx]")) markProfileDirty() });
    for (const id of ["pf_adel","pf_bdel","pf_aadj","pf_badj","pf_ladd"]) { const b = $("#"+id); if (b) b.addEventListener("click",markProfileDirty) }
    $("#p_save").onclick = async e => {
      const n = $("#p_n").value.trim(), er = m => $("#p_err").textContent = m; if (n.length < 2) return er("Tên hiển thị cần ít nhất 2 ký tự.");
      syncL(); const links = L.filter(l => l.u).map(l => ({ k: l.k, u: l.u })); const bad = links.find(l => !/^https:\/\/[^\s"<>]{3,300}$/.test(l.u)); if (bad) return er("Liên kết phải bắt đầu bằng https://, ví dụ https://facebook.com/ten-ban");
      busy(e.currentTarget, true); er(""); if ($("#pf_status")) $("#pf_status").textContent = "Đang lưu...";
      try {
        const row = { display_name: n, bio: $("#p_b").value.trim(), links }, old = { a: P.avatar_url, b: P.banner_url };
        if (st.av) row.avatar_url = await upImg(await shrinkImg(st.av, 400, 400), "avatar"); else if (st.avDel) row.avatar_url = null;
        if (st.bn) row.banner_url = await upImg(await shrinkImg(st.bn, 1500, 500), "banner"); else if (st.bnDel) row.banner_url = null;
        const { error } = await sb.from("profiles").update(row).eq("id", me.id); if (error) throw error;
        if ("avatar_url" in row && old.a) rmImg(old.a); if ("banner_url" in row && old.b) rmImg(old.b);
        await loadProf(); authBtn(); profileDirty = false; if ($("#pf_status")) $("#pf_status").textContent = "Đã lưu"; toast("Đã lưu hồ sơ"); go("#tg/" + me.id);
      } catch (x) { er(/column .* does not exist|schema cache/i.test(x.message || "") ? "Máy chủ chưa có chỗ lưu ảnh đại diện. Quản trị viên cần chạy lại file supabase-setup.sql mới." : viMsg(x)); busy(e.currentTarget, false); if ($("#pf_status")) $("#pf_status").textContent = "Lưu chưa thành công" }
    };
  }


  /* ---------- Kiểm duyệt ---------- */
  const modHelp = adm => { const open = !ls.get("modhelp"); return `<details class="modhelp"${open ? " open" : ""} ontoggle="if(!this.open)localStorage.setItem('modhelp','1')"><summary>Bạn làm được gì ở đây? (bấm để ${open ? "thu gọn" : "xem"})</summary><ul>
<li><b>Thẻ "Báo cáo và truyện bị ẩn"</b>: xử lý báo cáo vi phạm về truyện Sáng tác và bài Blog, ẩn hoặc bỏ ẩn truyện và bài, mở khóa tài khoản.</li>
<li><b>Thẻ "Thành viên"</b>: tìm thành viên${adm ? " (thấy cả email)" : ""}, ${adm ? "đổi vai trò, " : ""}khóa tài khoản, ẩn hết truyện của một người.${window.KGP && KGP.on && KGP.on() && adm ? ' Nút <b>Tu luyện</b> cạnh mỗi thành viên để cộng, trừ điểm, phát hoặc thu vật phẩm; nút <b>Phát cho toàn bộ thành viên</b> ở đầu danh sách.' : ""}</li>
<li><b>Ngay trên trang</b>: cuối mỗi bài Blog có nút Sửa, Xóa, Ẩn, Ghim; dưới mỗi bình luận có nút ẩn hoặc xóa; truyện Sáng tác của người khác cũng mở trang sửa được.</li>
${adm && gTab() ? '<li><b>Thẻ "Tu luyện"</b> (chỉ Quản trị viên): sửa cửa hàng, danh hiệu và vật phẩm, thành tựu, Buff và sự kiện, cấu hình điểm; phát thưởng cho toàn bộ thành viên và xem nhật ký. Thay đổi có hiệu lực ngay.</li>' : ""}${adm ? '<li>Bật hoặc tắt cả hệ thống Tu luyện, thể loại truyện và cài đặt trang web vẫn chỉ chủ web chỉnh được, trong trang quản trị.</li>' : ""}</ul></details>` };
  const isAdm = () => !!(prof && !prof.banned && prof.role === "admin") || !!modPw();
  const gTab = () => DATA.site.game === true && isAdm(); // thẻ Tu luyện: chỉ Quản trị viên, khi hệ thống Tu luyện đang bật
  const modTabs = cur => `<div class="utabs mtabs" role="tablist"><a role="tab" class="${cur === "bc" ? "on" : ""}" href="#kiem-duyet">Báo cáo và truyện bị ẩn</a><a role="tab" class="${cur === "tk" ? "on" : ""}" href="#kiem-duyet/tai-khoan">Thành viên</a>${gTab() ? `<a role="tab" class="${cur === "tl" ? "on" : ""}" href="#kiem-duyet/tu-luyen">Tu luyện</a>` : ""}</div>`;
  const RL = { user: "Thành viên", mod: "Kiểm duyệt viên", admin: "Quản trị viên" };
  // Mọi thao tác kiểm duyệt đi qua hàm st_admin: mod/admin đã đăng nhập, hoặc chủ web có mật khẩu kiểm duyệt
  const A = async (act, a = {}) => { const r = await sb.rpc("st_admin", { p: modPw() || null, act, a }); if (r.error && /st_admin|function|schema cache/i.test(r.error.message || "")) r.error = { message: "Máy chủ chưa có bảng điều khiển kiểm duyệt. Hãy chạy lại file supabase-setup.sql mới trong Supabase." }; return r };
  const noMod = () => `<section class="sec"><div class="stmodg"><h2>Trang dành cho ban kiểm duyệt</h2>${ADM ? `<p>Bạn đang mở trang quản trị trên máy này nhưng chưa nhập mật khẩu kiểm duyệt, hoặc mật khẩu chưa đúng.</p><ol><li>Trong Supabase › SQL Editor, chạy <code>select public.set_comment_password('mật-khẩu-của-bạn');</code> (cần chạy binh-luan.sql trước).</li><li>Mở <a class="al" href="admin.html#site/mk">Quản trị › Cài đặt</a>, nhập đúng mật khẩu đó vào ô Mật khẩu kiểm duyệt và lưu.</li><li>Quay lại trang này.</li></ol>` : `<p>Đăng nhập bằng tài khoản đã được cấp quyền kiểm duyệt hoặc quản trị để tiếp tục.</p>`}<div class="acts">${me ? "" : '<a class="btn pri" href="#viet/dang-nhap">Đăng nhập</a>'}<a class="btn" href="#home">Về trang chủ</a></div></div></section>`;
  /* ---------- Quản lý Tu luyện trên web (chỉ Quản trị viên) ----------
     Dùng lại đúng màn hình của trang quản trị (js/admin-game.js). Mọi thao tác đi qua hàm game_admin trên Supabase,
     máy chủ tự kiểm tra tài khoản có phải Quản trị viên không, nên không cần token GitHub. */
  let kgaP = null;
  const kgaLog = m => { m = String(m || ""); const el = $("#kga_log"), t = m.replace(/^(✅|❌|⚠️)\s*/, ""); if (!el) return toast(t); el.textContent = t; el.className = "kgalog" + (/^✅/.test(m) ? " ok" : /^❌/.test(m) ? " err" : ""); el.hidden = false; clearTimeout(kgaLog.t); kgaLog.t = setTimeout(() => { el.hidden = true }, /^✅/.test(m) ? 4000 : /^❌/.test(m) ? 9000 : 6000) };
  const kgaRun = async fn => { const bs = [...document.querySelectorAll(".kga button")].filter(b => !b.disabled); bs.forEach(b => b.disabled = true); try { await fn() } catch (e) { kgaLog("❌ " + viMsg(e)) } finally { bs.forEach(b => b.disabled = false) } };
  const kgaPut = async (path, b64) => { // ảnh hiệu ứng: lưu vào kho ảnh Supabase của chính tài khoản
    if (/\.gif$/i.test(path)) throw new Error("Trên web chỉ tải được ảnh PNG, WebP hoặc JPG. Ảnh GIF hãy nhờ chủ web tải trong trang quản trị.");
    const bin = atob(b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return await upImg(new Blob([u8], { type: /\.jpe?g$/i.test(path) ? "image/jpeg" : "image/webp" }), "fx");
  };
  const kgaLoad = () => window.KGAME ? Promise.resolve() : (kgaP = kgaP || (async () => {
    if (!window.KG) throw new Error("Chưa tải được js/game.js. Hãy tải đủ thư mục js lên GitHub rồi tải lại trang.");
    const r = await fetch("js/admin-game.js" + (VER ? "?v=" + VER : "")); if (!r.ok) throw new Error("Chưa có file js/admin-game.js trên web. Hãy tải đủ thư mục js lên GitHub.");
    const src = await r.text();
    window.KGA_SITE = true;
    window.KGA_RPC = async (act, a) => { const x = await sb.rpc("game_admin", { p: modPw() || null, act, a }); if (x.error) throw new Error(/game_admin|schema cache|Could not find/i.test(x.error.message || "") ? "Máy chủ chưa có hệ thống Tu luyện: chủ web cần chạy file tu-luyen.sql trong Supabase." : viMsg(x.error)); return x.data };
    window.KGA_GC = async (act, a) => { const x = await sb.rpc("gc_admin", { p: modPw() || null, act, a }); if (x.error) throw new Error(/gc_admin|schema cache|Could not find/i.test(x.error.message || "") ? "Máy chủ chưa có hệ thống Gacha: chủ web cần chạy file suu-tam.sql trong Supabase." : viMsg(x.error)); return x.data };
    const noSave = async () => { throw new Error("Phần này chỉ chủ web chỉnh được, trong trang quản trị.") };
    new Function("data", "log", "run", "save", "put", "rid", src)({ site: DATA.site, novels: [], manga: [] }, kgaLog, kgaRun, noSave, kgaPut, () => Date.now().toString(36));
    if (!window.KGAME) throw new Error("Không mở được màn hình Tu luyện.");
  })().catch(e => { kgaP = null; throw e }));
  async function pGameAdm() {
    document.title = "Quản lý Tu luyện | Kenrori";
    await loadProf(); if (!isMod() && !modPw()) { app.innerHTML = noMod(); return }
    const who = await A("whoami"); if (who.error) { app.innerHTML = /mật khẩu|kiểm duyệt/i.test(who.error.message || "") ? noMod() : errBox(who.error); return }
    if (!who.data.admin) { app.innerHTML = `<section class="sec"><div class="stmodg"><h2>Chỉ dành cho Quản trị viên</h2><p>Cửa hàng, thành tựu và cấu hình Tu luyện ảnh hưởng tới điểm của mọi người, nên chỉ tài khoản có vai trò Quản trị viên mới chỉnh được. Kiểm duyệt viên vẫn xử lý báo cáo và bình luận như bình thường.</p><div class="acts"><a class="btn" href="#kiem-duyet">Về trang Kiểm duyệt</a></div></div></section>`; return }
    if (DATA.site.game !== true) { app.innerHTML = `<section class="sec"><div class="stmodg"><h2>Hệ thống Tu luyện đang tắt</h2><p>Chủ web cần bật Tu luyện trong trang quản trị trước. Sau đó thẻ Tu luyện sẽ hiện ở đây.</p><div class="acts"><a class="btn" href="#kiem-duyet">Về trang Kiểm duyệt</a></div></div></section>`; return }
    app.innerHTML = `<section class="sec"><div class="sh"><h2>Kiểm duyệt</h2>${enabled() ? '<a class="more all" href="#viet">Về Góc tác giả</a>' : ""}</div>${modTabs("tl")}<div class="kga"><div id="gm"><p class="mu">Đang tải...</p></div></div><div id="kga_log" class="kgalog" role="status" aria-live="polite" hidden></div></section>`;
    try { await kgaLoad() } catch (e) { const g = $("#gm"); if (g) g.innerHTML = errBox(e); return }
    const g = $("#gm"); if (!g) return; g.innerHTML = ""; KGAME.open();
  }
  const relT = ts => { if (!ts) return "chưa đăng nhập lần nào"; const d = (Date.now() - new Date(ts)) / 864e5; return d < 1 ? "hoạt động hôm nay" : d < 2 ? "hoạt động hôm qua" : d < 30 ? `hoạt động ${Math.floor(d)} ngày trước` : `hoạt động ${new Date(ts).toLocaleDateString("vi-VN")}` };
  // Hộp chọn bộ truyện dịch giao cho một thành viên
  function trGive(u, TRE, done) {
    const L = [...(DATA.novels || []).map(x => ["novel", x]), ...(DATA.manga || []).map(x => ["manga", x])].filter(([, x]) => x && x.slug), cur = new Set(TRE.get(u.id) || []);
    const d = document.createElement("div"); d.id = "shbx"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-labelledby", "trg_h");
    d.innerHTML = `<div class="shbp trg"><div class="shbh"><b id="trg_h">Giao truyện dịch cho ${esc(u.display_name)}</b><button type="button" class="shbc" data-a="x" aria-label="Đóng">×</button></div>
<p class="mu trgn">Người này đăng nhập trang quản trị bằng tài khoản web, chỉ thấy và chỉ sửa được các bộ bạn chọn: thêm, sửa chương, dịch chương, đổi bìa. Họ không xóa được bộ và không sửa được bộ khác.</p>
<input type="search" class="trgq" placeholder="Tìm bộ truyện" aria-label="Tìm bộ truyện"><div class="trgl">${L.map(([k, x]) => `<label class="trgi" data-t="${esc((x.title + " " + (x.orig || "")).toLowerCase())}"><input type="checkbox" value="${esc(x.slug)}"${cur.has(x.slug) ? " checked" : ""}><span><b>${esc(x.title)}</b><small>${k === "manga" ? "Manga" : x.format === "Đồng Nhân" ? "Đồng Nhân" : x.format === "wn" || /web/i.test(x.format || "") ? "Web Novel" : "Light Novel"}, ${(x.chapters || []).length} chương</small></span></label>`).join("") || '<p class="mu">Chưa có bộ truyện dịch nào.</p>'}</div>
<div class="trga"><span class="mu trgc"></span><button type="button" class="btn" data-a="x">Hủy</button><button type="button" class="btn pri" data-a="ok">Lưu</button></div></div>`;
    document.body.appendChild(d);
    const cnt = () => { d.querySelector(".trgc").textContent = `Đã chọn ${d.querySelectorAll(".trgl input:checked").length} bộ` }; cnt();
    const close = () => { d.remove(); removeEventListener("keydown", key) }, key = e => { if (e.key === "Escape") close() }; addEventListener("keydown", key);
    d.querySelector(".trgq").oninput = e => { const q = e.target.value.trim().toLowerCase(); d.querySelectorAll(".trgi").forEach(x => x.hidden = q && !x.dataset.t.includes(q)) };
    d.addEventListener("change", cnt);
    d.addEventListener("click", async e => { if (e.target === d) return close(); const b = e.target.closest("[data-a]"); if (!b) return; if (b.dataset.a === "x") return close();
      const S = [...d.querySelectorAll(".trgl input:checked")].map(x => x.value); b.disabled = true;
      const { error } = await sb.rpc("tr_edit_set", { p_user: u.id, p_slugs: S, p_pw: modPw() || null }); b.disabled = false;
      if (error) return toast(/tr_edit|schema cache|Could not find/i.test(error.message || "") ? "Máy chủ chưa có phần này: chạy file quyen-sua-truyen.sql trong Supabase." : viMsg(error));
      if (S.length) TRE.set(u.id, S); else TRE.delete(u.id); toast(S.length ? `Đã giao ${S.length} bộ cho ${u.display_name}` : `Đã bỏ quyền sửa truyện dịch của ${u.display_name}`); close(); done && done() });
    setTimeout(() => d.querySelector(".trgq").focus(), 30);
  }
  async function pAccounts() {
    document.title = "Quản lý tài khoản | Kenrori";
    await loadProf(); if (!isMod() && !modPw()) { app.innerHTML = noMod(); return }
    const who = await A("whoami"); if (who.error) { app.innerHTML = /mật khẩu|kiểm duyệt/i.test(who.error.message || "") ? noMod() : errBox(who.error); return }
    const adm = !!who.data.admin, ref = (/^https:\/\/([a-z0-9-]+)\.supabase\.(co|in)/.exec(cfg().url || "") || [])[1];
    let q = "", f = "all", page = 0, rows = [], total = 0, tmr = null;
    app.innerHTML = `<section class="sec"><div class="sh"><h2>Kiểm duyệt</h2>${enabled() ? '<a class="more all" href="#viet">Về Góc tác giả</a>' : ""}</div>${modTabs("tk")}${modHelp(adm)}
<div class="acf"><input id="ac_q" type="search" placeholder="${adm ? "Tìm theo tên hoặc email" : "Tìm theo tên hiển thị"}" aria-label="Tìm tài khoản"><div class="acc" role="group" aria-label="Lọc">${[["all", "Tất cả"], ["writers", "Đã viết truyện"], ["new", "Mới 7 ngày"], ["mod", "Ban kiểm duyệt"], ["banned", "Bị khóa"]].map(([k, l]) => `<button type="button" class="fc${k === "all" ? " on" : ""}" data-af="${k}">${l}</button>`).join("")}</div></div>
<p class="mu" id="ac_n"></p>${adm && window.KGP && KGP.on() ? `<div class="acbulk"><span id="ac_sc">Chưa chọn tài khoản nào</span><button class="btn sm" id="ac_bk" disabled>Thao tác hàng loạt</button><button class="btn sm" id="ac_ball">Phát cho toàn bộ thành viên</button></div>` : ""}<div id="ac_l" class="acl"><p class="mu">Đang tải...</p></div><div class="acts" style="justify-content:center;margin-top:14px"><button class="btn" id="ac_more" hidden>Xem thêm</button></div>
<p class="mu acnote">${who.data.owner ? "Bạn đang quản lý bằng mật khẩu kiểm duyệt của chủ web: có toàn quyền, đổi được vai trò và thấy email. " : adm ? "Bạn là quản trị viên: đổi được vai trò và thấy email. " : "Kiểm duyệt viên khóa được tài khoản và ẩn truyện; chỉ quản trị viên đổi được vai trò. "}Muốn xóa hẳn một tài khoản, vào Supabase › Authentication › Users${ref ? ` (<a class="al" href="https://supabase.com/dashboard/project/${esc(ref)}/auth/users" target="_blank" rel="noopener">mở trang đó</a>)` : ""}.</p></section>`;
    const G = adm && window.KGP && KGP.on(), SEL = new Set();
    // Giao bộ truyện dịch cho thành viên (cần file quyen-sua-truyen.sql). Chỉ Quản trị viên đang đăng nhập mới giao được.
    const TRA = adm, TRE = new Map(); let treErr = "";
    if (TRA) { const { data: te, error: tee } = await sb.rpc("tr_edit_list", { p_pw: modPw() || null }); if (tee) treErr = /tr_edit|schema cache|Could not find|does not exist/i.test(tee.message || "") ? "Máy chủ chưa có phần giao truyện dịch: chạy file quyen-sua-truyen.sql (bản mới) trong Supabase › SQL Editor." : viMsg(tee); else (te || []).forEach(x => { if (!TRE.has(x.user_id)) TRE.set(x.user_id, []); TRE.get(x.user_id).push(x.slug) }) }
    const AIC = { tr: '<path d="M4 5h7M7.5 3v2M5 5c.5 3 2.5 5.5 5 6.5M10 5c-.6 2.6-2.6 5.2-5.5 6.5"/><path d="M12 20l3.5-9 3.5 9M13.2 17h4.6"/>', game: '<path d="M12 3l1.8 4.6L18.5 9l-4.7 1.6L12 15l-1.8-4.4L5.5 9l4.7-1.4z"/><path d="M18 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>', hide: '<path d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 8.5 4.5 9.5 6-.5.8-1.6 2.2-3.1 3.5M6.6 7.6C4.6 8.9 3.1 10.8 2.5 12c1 1.5 4.5 6 9.5 6 1.6 0 3-.4 4.3-1"/><path d="M9.9 10a3 3 0 0 0 4.2 4.2"/>', ban: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', unban: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.6-1.7"/>' };
    const aic = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${AIC[k]}</svg>`;
    // Chủ web (đã nhập mật khẩu kiểm duyệt) đổi được vai trò của chính mình; Quản trị viên thường thì không, để không lỡ tay tự bỏ quyền
    const row = u => { const self = !!me && u.id === me.id, isAdm = u.role === "admin", nTr = (TRE.get(u.id) || []).length; return `<div class="acr r-${u.role}${u.banned ? " ban" : ""}" data-u="${esc(u.id)}">${G ? `<input type="checkbox" class="acsel" data-asel aria-label="Chọn ${esc(u.display_name)}"${SEL.has(u.id) ? " checked" : ""}>` : ""}${avHtml(u, "acav")}<div class="acb"><div class="act"><a href="#tg/${esc(u.id)}"><b>${esc(u.display_name)}</b></a>${u.role !== "user" ? `<em class="acrb">${RL[u.role]}</em>` : ""}${u.banned ? '<em class="acbn">Bị khóa</em>' : ""}${self ? '<em class="acme">Bạn</em>' : ""}</div><small class="acm">${u.email ? esc(u.email) + ", " : ""}tham gia ${new Date(u.created_at).toLocaleDateString("vi-VN")}, ${relT(u.last_sign_in_at)}</small><small class="acs"><span><b>${u.works}</b> truyện</span><span><b>${u.published}</b> công khai</span><span><b>${u.chapters}</b> chương</span></small></div>
<div class="aca">${adm && (!self || who.data.owner) ? `<select class="acrole" data-arole aria-label="Vai trò của ${esc(u.display_name)}">${Object.entries(RL).map(([k, l]) => `<option value="${k}" ${k === u.role ? "selected" : ""}>${l}</option>`).join("")}</select>` : ""}${TRA && u.role !== "admin" ? `<button class="acbt${nTr ? " on" : ""}" data-atr title="Chọn các bộ truyện dịch người này được sửa trong trang quản trị">${aic("tr")}<span>${nTr ? `Đã giao ${nTr} bộ` : "Giao truyện dịch"}</span></button>` : ""}${G ? `<button class="acbt" data-agame title="Cộng, trừ điểm, phát hoặc thu vật phẩm">${aic("game")}<span>Tu luyện</span></button>` : ""}${!self && u.published ? `<button class="acbt" data-ahide title="Ẩn toàn bộ truyện công khai của người này">${aic("hide")}<span>Ẩn truyện</span></button>` : ""}${!self && (adm || !isAdm) ? `<button class="acbt${u.banned ? " unb" : " dngb"}" data-aban="${u.banned ? 0 : 1}">${aic(u.banned ? "unban" : "ban")}<span>${u.banned ? "Mở khóa" : "Khóa"}</span></button>` : ""}</div></div>` };
    const load = async more => {
      page = more ? page + 1 : 0; const { data, error } = await A("users", { q, f, lim: 30, off: page * 30 });
      if (error) { $("#ac_l").innerHTML = errBox(error); return }
      rows = more ? rows.concat(data || []) : (data || []); total = (data && data[0] && +data[0].total) || (more ? total : 0);
      $("#ac_n").textContent = total ? `${total.toLocaleString("vi-VN")} tài khoản` : ""; $("#ac_l").innerHTML = rows.map(row).join("") || '<p class="empty">Không có tài khoản nào khớp.</p>'; $("#ac_more").hidden = rows.length >= total;
    };
    $("#ac_q").oninput = e => { clearTimeout(tmr); tmr = setTimeout(() => { q = e.target.value.trim(); load(false) }, 400) };
    document.querySelector(".acc").onclick = e => { const b = e.target.closest("[data-af]"); if (!b) return; f = b.dataset.af; document.querySelectorAll(".acc .fc").forEach(x => x.classList.toggle("on", x === b)); load(false) };
    $("#ac_more").onclick = () => load(true);
    $("#ac_l").addEventListener("change", async e => { const s = e.target.closest("[data-arole]"); if (!s) return; const id = s.closest(".acr").dataset.u, u = rows.find(x => x.id === id), nr = s.value;
      const mine = !!me && id === me.id; if (!confirm(`Đổi vai trò của ${mine ? "chính bạn (" + u.display_name + ")" : u.display_name} thành ${RL[nr]}?${nr === "admin" ? "\nQuản trị viên có toàn quyền, kể cả đổi vai trò của người khác." : ""}`)) { s.value = u.role; return }
      const { error } = await A("set_role", { id, role: nr }); if (error) { s.value = u.role; return toast(viMsg(error)) } u.role = nr; if (mine && prof) prof.role = nr; toast(mine && nr === "admin" ? "Bạn đã là Quản trị viên. Mở lại trang quản trị để dùng." : "Đã đổi vai trò"); s.closest(".acr").outerHTML = row(u) });
    const selUpd = () => { if (!$("#ac_sc")) return; $("#ac_sc").textContent = SEL.size ? `Đã chọn ${SEL.size} tài khoản` : "Chưa chọn tài khoản nào"; $("#ac_bk").disabled = !SEL.size };
    if ($("#ac_bk")) { $("#ac_bk").onclick = () => KGP.bulk([...SEL]); $("#ac_ball").onclick = () => KGP.bulk("all") }
    $("#ac_l").addEventListener("change", e => { const c = e.target.closest("[data-asel]"); if (!c) return; const id = c.closest(".acr").dataset.u; c.checked ? SEL.add(id) : SEL.delete(id); selUpd() });
    $("#ac_l").addEventListener("click", async e => {
      const tb = e.target.closest("[data-atr]"); if (tb && treErr) return toast(treErr); if (tb) { const id = tb.closest(".acr").dataset.u, u = rows.find(x => x.id === id); return trGive(u, TRE, () => { const r = $(`.acr[data-u="${CSS.escape(id)}"]`); if (r) r.outerHTML = row(u) }) }
      const gb = e.target.closest("[data-agame]"); if (gb) { const id = gb.closest(".acr").dataset.u, u = rows.find(x => x.id === id); return KGP.member(id, u ? u.display_name : "") }
      const b = e.target.closest("[data-aban],[data-ahide]"); if (!b) return; const id = b.closest(".acr").dataset.u, u = rows.find(x => x.id === id);
      if (b.dataset.aban != null) { const on = b.dataset.aban === "1"; if (on && !confirm(`Khóa tài khoản ${u.display_name}? Họ không đăng, sửa truyện hay bình luận được, và truyện của họ bị ẩn khỏi web.`)) return; const { error } = await A("set_ban", { id, on }); if (error) return toast(viMsg(error)); u.banned = on; toast(on ? "Đã khóa tài khoản" : "Đã mở khóa tài khoản") }
      else { if (!confirm(`Ẩn toàn bộ ${u.published} truyện công khai của ${u.display_name}? Bạn bỏ ẩn lại được ở tab Báo cáo và truyện bị ẩn.`)) return; const { error } = await A("hide_author", { id }); if (error) return toast(viMsg(error)); u.published = 0; toast("Đã ẩn các truyện của tài khoản này") }
      b.closest(".acr").outerHTML = row(u);
    });
    await load(false);
  }
  async function pMod() {
    document.title = "Kiểm duyệt | Kenrori";
    await loadProf(); if (!isMod() && !modPw()) { app.innerHTML = noMod(); return }
    const rp = await A("queue"); if (rp.error && /mật khẩu|kiểm duyệt/i.test(rp.error.message || "") && !/Máy chủ/.test(rp.error.message)) { app.innerHTML = noMod(); return }
    const bq = blogOn() ? await BA("queue").catch(() => ({})) : {}, BQ = (bq && !bq.error && bq.data) || null, bids = new Set(((BQ && BQ.reports) || []).map(r => r.id));
    const Q = rp.data || {}, R = (Q.reports || []).filter(r => !bids.has(r.id)).map(r => ({ ...r, reporter: { display_name: r.reporter }, work: r.work_id ? { id: r.work_id, title: r.work, hidden: r.work_hidden, author_id: r.author_id } : null, chapter: r.chapter_id ? { id: r.chapter_id, title: r.chapter } : null })), H = (Q.hidden || []).map(w => ({ ...w, author: { display_name: w.author } })), B = Q.banned || [];
    app.innerHTML = `<section class="sec"><div class="sh"><h2>Kiểm duyệt</h2>${enabled() ? '<a class="more all" href="#viet">Về Góc tác giả</a>' : ""}</div>${modTabs("bc")}${modHelp((prof && prof.role === "admin") || !!modPw())}${rp.error ? errBox(rp.error) : ""}
<h3>Báo cáo chưa xử lý (${R.length})</h3>${R.length ? `<div class="stl">${R.map(r => `<div class="stli col"><span class="stb"><b>${r.work ? `<a class="al" href="#st/${esc(r.work.id)}${r.chapter ? "/" + esc(r.chapter.id) : ""}" target="_blank">${esc(r.work.title)}${r.chapter ? ", " + esc(r.chapter.title) : ""}</a>` : "Truyện đã bị xóa"}</b><small>${esc((r.reporter && r.reporter.display_name) || "Ẩn danh")} báo cáo ${ago(day(r.created_at)).toLowerCase()}: ${esc(r.reason)}</small></span><span class="acts" style="margin:0">${r.work ? (r.work.hidden ? `<button class="btn sm" onclick="ST.hide('${esc(r.work.id)}',false)">Bỏ ẩn truyện</button>` : `<button class="btn sm dngb" onclick="ST.hide('${esc(r.work.id)}',true)">Ẩn truyện</button>`) + `<button class="btn sm dngb" onclick="ST.ban('${esc(r.work.author_id)}',true)">Khóa tác giả</button>` : ""}<button class="btn sm" onclick="ST.resolve(${+r.id})">Đã xử lý</button></span></div>`).join("")}</div>` : '<p class="mu">Không có báo cáo nào.</p>'}
<h3>Truyện đang bị ẩn (${H.length})</h3>${H.length ? `<div class="stl">${H.map(w => `<div class="stli"><span class="stb"><b><a class="al" href="#st/${esc(w.id)}">${esc(w.title)}</a></b><small>${esc(aName(w))}</small></span><button class="btn sm" onclick="ST.hide('${esc(w.id)}',false)">Bỏ ẩn</button></div>`).join("")}</div>` : '<p class="mu">Không có truyện nào bị ẩn.</p>'}
${BQ ? `<h3>Blog: báo cáo chưa xử lý (${BQ.reports.length})</h3>${BQ.reports.length ? `<div class="stl">${BQ.reports.map(r => `<div class="stli col"><span class="stb"><b>${r.post_id ? `<a class="al" href="#blog/${esc(r.post_id)}" target="_blank">${esc(r.title || "Bài viết")}</a>${r.hidden ? ' <em class="bad">Đang ẩn</em>' : ""}` : "Bài đã bị xóa"}</b><small>${esc(r.reporter || "")}: ${esc(r.reason)}</small></span>${r.post_id ? `<button class="btn sm" onclick="ST.bHide('${esc(r.post_id)}',${!r.hidden})">${r.hidden ? "Bỏ ẩn" : "Ẩn bài"}</button><button class="btn sm dngb" onclick="ST.bDel('${esc(r.post_id)}')">Xóa bài</button>` : ""}<button class="btn sm" onclick="ST.bResolve(${+r.id})">Đã xử lý</button></div>`).join("")}</div>` : '<p class="mu">Không có báo cáo nào về bài blog.</p>'}
<h3>Bài blog đang bị ẩn (${BQ.hidden.length})</h3>${BQ.hidden.length ? `<div class="stl">${BQ.hidden.map(w => `<div class="stli"><span class="stb"><b><a class="al" href="#blog/${esc(w.id)}">${esc(w.title)}</a></b><small>${esc(w.author || "")}</small></span><button class="btn sm" onclick="ST.bHide('${esc(w.id)}',false)">Bỏ ẩn</button></div>`).join("")}</div>` : '<p class="mu">Không có bài nào bị ẩn.</p>'}` : ""}
<h3>Tài khoản bị khóa (${B.length})</h3>${B.length ? `<div class="stl">${B.map(p => `<div class="stli"><span class="stb"><b><a class="al" href="#tg/${esc(p.id)}">${esc(p.display_name)}</a></b></span><button class="btn sm" onclick="ST.ban('${esc(p.id)}',false)">Mở khóa</button></div>`).join("")}</div>` : '<p class="mu">Không có tài khoản nào bị khóa.</p>'}</section>`;
  }

  /* ---------- Nội quy ---------- */
  const RULES = `Chỉ đăng truyện do chính bạn viết. Không đăng lại truyện, bản dịch hay tác phẩm của người khác.
Không đăng nội dung tình dục liên quan đến người dưới 18 tuổi, nội dung kích động bạo lực, thù ghét hoặc vi phạm pháp luật.
Truyện có cảnh bạo lực mạnh hoặc nội dung tình dục giữa người trưởng thành phải bật đánh dấu 18+.
Không spam, không quảng cáo, không đăng thông tin cá nhân của người khác.
Tôn trọng độc giả và tác giả khác.
Ban quản trị có quyền ẩn truyện hoặc khóa tài khoản vi phạm mà không cần báo trước.`;
  function pRules() {
    document.title = "Nội quy Sáng tác | Kenrori";
    const t = ((DATA.site && DATA.site.rules) || RULES).split(/\n+/).map(x => x.trim()).filter(Boolean);
    app.innerHTML = sec("Nội quy Sáng tác", null, `<ol class="strules">${t.map(x => `<li>${esc(x)}</li>`).join("")}</ol><p class="lead">Thấy truyện vi phạm? Đăng nhập rồi bấm "Báo cáo vi phạm" trên trang truyện hoặc cuối chương.</p><div class="acts"><a class="btn pri" href="#viet">Vào Góc tác giả</a><a class="btn" href="#sang-tac">Xem truyện Sáng tác</a></div>`);
  }

  /* ---------- Định tuyến ---------- */
  async function route() {
    stopReader();
    const request = readerRoute, hash = location.hash, target = app;
    const current = () => request === readerRoute && location.hash === hash && target.isConnected && document.getElementById("app") === target;
    const parts = (typeof routeHash === "function" ? routeHash() : decodeURIComponent(hash.slice(1))).split("/"), a = parts[0];
    if (a === "noi-quy") return pRules();
    if (a === "blog" && !blogOn()) { document.title = "Blog | Kenrori"; app.innerHTML = notice("Khu Blog chưa được bật."); return }
    const stOnly = a === "sang-tac" || a === "st" || (a === "viet" && ["moi", "w", "c"].includes(parts[1]));
    if (!acct() || (stOnly && !enabled())) { document.title = "Sáng tác | Kenrori"; app.innerHTML = ADM ? `<section class="sec" style="max-width:640px"><h2>Khu Sáng tác chưa được bật</h2><p>Chỉ bạn (quản trị viên) thấy mục này. Người đọc sẽ thấy mục Sáng tác và nút đăng ký sau khi bạn làm xong. Bình luận ẩn danh không cần bật khu này.</p><ol style="line-height:1.8"><li>Chạy file supabase-setup.sql rồi binh-luan.sql trong SQL Editor của Supabase.</li><li>Vào <a class="al" href="admin.html">trang quản trị</a>, mục Cài đặt trang web, điền Project URL và Publishable key của Supabase, tích ô Bật khu Sáng tác, bấm Lưu cài đặt.</li><li>Đợi 1–2 phút rồi tải lại trang này bằng Ctrl+F5.</li></ol></section>` : notice("Khu Sáng tác chưa được bật."); return }
    app.innerHTML = '<p class="empty">Đang tải...</p>';
    const marker = target.firstChild;
    try { await init() } catch (e) { if (current() && target.firstChild === marker) app.innerHTML = errBox(e); return }
    if (!current() || target.firstChild !== marker) return;
    try {
      if (/^(access_token|error|type)=|&access_token=/.test(location.hash.slice(1))) return authCallback();
      if (a === "sang-tac") return await pList();
      if (a === "blog") { const s1 = parts[1]; if (!s1 || s1 === "the") return await pBlog("all", s1 === "the" ? parts[2] : ""); if (s1 === "viet" || s1 === "sua" || s1 === "cua-toi") { if (!me) return needLogin(location.hash); if (s1 === "cua-toi") return await pBlog("mine"); return await pBlogEdit(s1 === "sua" ? parts[2] : null) } return await pPost(s1) }
      if (a === "st") return parts[2] ? await pRead(parts[1], parts[2]) : await pWork(parts[1]);
      if (a === "tg") { await pWriter(parts[1]); return afterWriter(parts[1]) }
      if (a === "kiem-duyet") return parts[1] === "tai-khoan" ? await pAccounts() : parts[1] === "tu-luyen" ? await pGameAdm() : await pMod();
      if (a === "viet") {
        const sub = parts[1];
        if (!me) return pAuth(sub === "dang-ky" ? "reg" : sub === "quen-mat-khau" ? "forgot" : "login");
        if (sub === "doi-mat-khau") return pNewPw();
        if (sub === "moi") return await pWorkEdit(null);
        if (sub === "w") return await pWorkEdit(parts[2]);
        if (sub === "c") return await pChapEdit(parts[2], parts[3]);
        if (sub === "ho-so") return pProfile();
        if (!enabled()) { location.replace(isMod() ? "#kiem-duyet" : DATA.site.game === true ? "#tu-luyen" : "#home"); return }
        return await pMine();
      }
    } catch (e) { if (current()) app.innerHTML = errBox(e) }
  }
  // Quay về từ link trong email (xác nhận tài khoản, đặt lại mật khẩu): chờ đăng nhập xong rồi đưa người dùng về trang đang xem trước đó
  async function authCallback() {
    const h = location.hash.slice(1), err = /error_description=([^&]+)/.exec(h);
    let back = ""; try { back = sessionStorage.getItem("kret") || ""; sessionStorage.removeItem("kret") } catch (e) {}
    if (!back || /^#(viet\/(dang-nhap|dang-ky)|access_token|error)/.test(back)) back = enabled() ? "#viet" : DATA.site.game === true ? "#tu-luyen" : "#home";
    if (err) { history.replaceState(null, "", location.pathname + "#viet/dang-nhap"); app.innerHTML = notice("Đăng nhập không thành công: " + esc(decodeURIComponent(err[1].replace(/\+/g, " "))) + `. <a class="al" href="#viet/dang-nhap">Thử lại</a>`); return }
    await new Promise(r => setTimeout(r, 300)); const { data } = await sb.auth.getSession(); me = (data.session && data.session.user) || null; await loadProf(); authBtn(); kauth();
    if (me && prof) toast("Xin chào " + prof.display_name);
    location.replace(location.pathname + (/type=recovery/.test(h) ? "#viet/doi-mat-khau" : back));
  }


  /* ---------- Khung lớn đầu trang, chỉ ở tab Sáng tác (trang chủ không trộn truyện Sáng tác) ---------- */
  async function heroAdd(ws) {
    ws = (ws || []).slice(0, 10); if (!ws.length) return;
    const { data: cs } = await sb.from("chapters").select("id,work_id,title,vol,ord").in("work_id", ws.map(w => w.id)).eq("published", true);
    const H0 = ws.map(w => ({ w, L: (cs || []).filter(c => c.work_id === w.id).sort((a, b) => (a.ord || 0) - (b.ord || 0)) })); // truyện mới chưa có chương vẫn hiện, ghi "Sắp ra mắt"
    if (!H0.length || location.hash !== "#sang-tac" || $("#hero")) return;
    let hero = $("#hero"), fresh = false;
    if (!hero) { app.insertAdjacentHTML("afterbegin", '<section class="hero" id="hero" aria-label="Truyện mới cập nhật"></section>'); hero = $("#hero"); fresh = true }
    let hn = hero.querySelector(".hn"); if (!hn) { hero.insertAdjacentHTML("beforeend", '<div class="hn" role="tablist" aria-label="Chọn truyện nổi bật"></div>'); hn = hero.querySelector(".hn") }
    const S0 = [...hero.querySelectorAll(".hs")], D0 = [...hn.querySelectorAll(".hdot")], dm = new Map(); S0.forEach((x, i) => { if (D0[i]) dm.set(x, D0[i]) });
    for (const { w, L } of H0) {
      const id = esc(w.id), t = esc(w.title), cov = isCover(w.cover_url) ? w.cover_url : "", lc = L[L.length - 1], cont = ls.get("st:" + w.id), goId = cont && L.some(c => c.id === cont) ? cont : L.length ? L[0].id : "", u = String(w.updated_at || w.created_at || "");
      const sl = document.createElement("div"); sl.className = "hs" + (w.mature ? " h18" : ""); sl.dataset.u = u;
      sl.innerHTML = `<div class="hb" style="--h:${hue(w.title)}${cov ? `;background-image:url(&quot;${esc(cov)}&quot;)` : ""}"></div><div class="hw"><a class="book" href="#st/${id}" aria-label="${t}"><span class="cover" style="--h:${hue(w.title)}">${cov ? imgTag(cov) : ""}<b>${t}</b></span>${lc ? `<span class="obi"><small>Mới nhất</small><b>${esc(((lc.vol || "").trim() ? lc.vol.trim() + " - " : "") + lc.title)}</b></span>` : '<span class="obi soon"><b>Sắp ra mắt</b></span>'}</a><div class="hi"><a href="#st/${id}" title="${t}"><h2${hLen(w.title)}>${t}</h2></a><div class="hau"><span>Tác giả</span><b>${esc(aName(w))}</b></div><div class="htg"><span class="hst">${w.kind === "fanfic" ? "Đồng nhân" : "Sáng tác"}</span>${w.kind === "fanfic" && w.fandom ? `<span class="hdn">${esc(w.fandom)}</span>` : ""}${w.mature ? '<span class="h18t">18+</span>' : ""}${(w.genres || []).slice(0, 5).map(g => `<span>${esc(g)}</span>`).join("")}</div><p>${esc(w.summary)}</p><div class="hcta">${goId ? `<a class="btn pri" href="#st/${id}/${esc(goId)}">${ic(I.play)}${cont ? "Đọc tiếp" : "Đọc ngay"}</a>` : ""}<a class="btn hsec" href="#st/${id}">Xem chi tiết</a></div></div></div>`;
      const dt = document.createElement("button"); dt.className = "hdot"; dt.setAttribute("role", "tab"); dt.setAttribute("aria-selected", "false"); dt.title = w.title; dt.setAttribute("aria-label", w.title); dt.style.setProperty("--h", hue(w.title)); dt.setAttribute("onclick", "heroTo([...this.parentNode.children].indexOf(this))"); dt.innerHTML = cov ? imgTag(cov) : "";
      const at = [...hero.querySelectorAll(".hs")].find(x => (x.dataset.u || "") < u); hero.insertBefore(sl, at || hn); dm.set(sl, dt);
    }
    let all = [...hero.querySelectorAll(".hs")];
    while (all.length > 10) { const x = [...all].reverse().find(y => !y.classList.contains("on")); x.remove(); dm.get(x)?.remove(); all = [...hero.querySelectorAll(".hs")] }
    all.forEach(x => { const d = dm.get(x); if (d) hn.appendChild(d) });
    if (!all.some(x => x.classList.contains("on"))) all[0].classList.add("on");
    HI = all.findIndex(x => x.classList.contains("on")); [...hn.children].forEach((d, i) => { d.classList.toggle("on", i === HI); d.setAttribute("aria-selected", i === HI) });
    hn.hidden = all.length < 2; if (all.length > 1) { heroTo(HI); clearInterval(HT); HT = setInterval(() => heroGo(1), 8000) } if (fresh && typeof setClear === "function") setClear();
  }

  /* ---------- Hành động gọi từ nút ---------- */
  window.ST = {
    enabled, acct, kAdapt: el => kAdapt(el), trEdit: () => TRS.length, trSlugs: () => TRS, client: async () => { await init(); return sb }, me: () => me, prof: () => prof, modPw: () => modPw(), isMod: () => isMod(), isAdmin: () => isAdm(),
    handles: a => ST_ROUTES.includes(a) || /^(access_token|error|type)=/.test(a || ""), route, stopReader,
    async homeShelf() {
      const el = $("#st_home"); if (!el) return; if (!enabled()) return el.remove();
      try { await init(); const { data } = await sb.from("works").select(WSEL).eq("visibility", "published").eq("hidden", false).order("updated_at", { ascending: false }).limit(18); if (!$("#st_home")) return; if (!(data || []).length) return el.remove(); el.outerHTML = shelfSec("Sáng tác mới", "sang-tac", data.map(wCard)); shArrows() } catch (e) { const x = $("#st_home"); if (x) x.remove() }
      if (stFavs().length) ST.libRefresh();
    },
    async homeBlog() { // dải nhỏ "Từ Blog" trên trang chủ: 3 bài mới, một hàng
      const el = $("#bl_home"); if (!el) return; if (!blogOn()) return el.remove();
      try { await init(); const { data } = await sb.from("posts").select(BMETA).eq("published", true).eq("hidden", false).order("created_at", { ascending: false }).limit(3); await bFill(data || [], b => !isCover(b.cover_url)); const x = $("#bl_home"); if (!x) return; if (!(data || []).length) return x.remove();
        x.outerHTML = `<section class="sec blhm" aria-labelledby="blhm-h"><div class="sh"><h2 id="blhm-h">Từ Blog</h2><a class="more all" href="#blog">Xem Blog</a></div><div class="blhml">${data.map(b => { const th = b.dg ? b.dg.th : bThumb(b); return `<a class="blhi" href="#blog/${esc(b.id)}"><span class="blhv" style="--h:${hue(b.title)}">${th ? `<img src="${esc(th)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ""}</span><span class="blht"><b>${esc(b.title)}</b><small>${esc(bAuthor(b))}, ${ago(day(b.created_at)).toLowerCase()}</small></span></a>` }).join("")}</div></section>` } catch (e) { const x = $("#bl_home"); if (x) x.remove() }
    },
    follow() { const [id, m] = ST._meta || []; if (id) toggleFav("st", id, m) },
    async libRefresh() { // cập nhật số chương của truyện Sáng tác đang theo dõi
      const F = stFavs(); if (!F.length || !enabled()) return;
      try {
        await init(); const ids = F.map(x => x.id);
        const [{ data: ws }, { data: cs }] = await Promise.all([sb.from("works").select("id,title,cover_url,updated_at,author:profiles(display_name)").in("id", ids), sb.from("chapters").select("work_id,title,vol,ord,published").in("work_id", ids).eq("published", true)]);
        let ch = false;
        for (const { id, m } of F) { const w = (ws || []).find(x => x.id === id); if (!w) continue; const L = (cs || []).filter(c => c.work_id === id).sort((a, b) => (a.ord || 0) - (b.ord || 0)), lc = L[L.length - 1];
          const nm = { ...m, t: w.title, c: w.cover_url, a: aName(w), n: L.length, u: w.updated_at, l: lc ? ((lc.vol || "").trim() ? lc.vol.trim() + " - " : "") + lc.title : "" };
          if (JSON.stringify(nm) !== JSON.stringify(m)) { ls.set("stm:" + id, JSON.stringify(nm)); ch = true } }
        if (ch) { navBadge(); if (location.hash === "#library") { app.innerHTML = P.library(); if (window.libInit) libInit() } }
      } catch (e) {}
    },
    initBtn() { authBtn(); if (acct()) { try { if (Object.keys(localStorage).some(k => /^sb-.*-auth-token$/.test(k))) init().catch(() => {}) } catch (e) {} } },
    ok18() { ss.set("st18", "1"); route() },
    async share() {
      const m = /^#st\/([0-9a-f-]{36})(?:\/([0-9a-f-]{36}))?/i.exec(location.hash), title = document.title.replace(/ \| .*$/, "");
      if (!m || !window.shareBox) return window.shareBox && shareBox(location.href, title);
      const pg = new URL(`truyen/st-${m[1]}.html`, location.href).href, url = pg + (m[2] ? "?c=" + m[2] : "");
      let ok = false; try { ok = (await fetch(pg, { method: "HEAD", cache: "no-store" })).ok } catch (e) {}
      if (ok) return shareBox(url, title);
      // chưa có trang xem trước: tác giả hoặc ban kiểm duyệt bấm thì tạo luôn
      const au = (ST._w && ST._w.id === m[1] && me && ST._w.author_id === me.id) || isMod();
      if (au && await stPage(m[1])) { shareBox(url, title); toast("Đang tạo ảnh xem trước cho link. Khoảng 1 đến 2 phút sau dán link sẽ hiện ảnh bìa và tóm tắt."); return }
      shareBox(location.href, title);
    },
    async report(wid, cid) {
      if (!me) return go("#viet"); const reason = prompt("Lý do báo cáo (ví dụ: đạo văn, nội dung 18+ không đánh dấu, spam):"); if (!reason || reason.trim().length < 3) return;
      const { error } = await sb.from("reports").insert({ work_id: wid, chapter_id: cid || null, reason: reason.trim().slice(0, 1000) }); toast(error ? viMsg(error) : "Đã gửi báo cáo. Cảm ơn bạn!");
    },
    blogOn, blogLogin() { needLogin(location.hash === "#blog" || location.hash.startsWith("#blog/the") ? "#blog/viet" : location.hash) },
    async bReport(pid) { if (!me) return needLogin(location.hash); const reason = prompt("Lý do báo cáo (ví dụ: spam, nội dung phản cảm, lấy bài người khác):"); if (!reason || reason.trim().length < 3) return; const { error } = await sb.from("reports").insert({ post_id: pid, reason: reason.trim().slice(0, 1000) }); toast(error ? viMsg(error) : "Đã gửi báo cáo. Cảm ơn bạn!") },
    async bDel(pid) { if (!confirm("Xóa bài này? Không thể khôi phục.")) return; const { data: b } = await sb.from("posts").select("author_id,content,cover_url").eq("id", pid).maybeSingle(); const own = b && me && b.author_id === me.id;
      const r = own || isMod() ? await sb.from("posts").delete().eq("id", pid) : await BA("delete", { id: pid }); if (r.error) return toast(viMsg(r.error));
      if (own) [...imgsIn(b.content || "").map(x => x.u), b.cover_url].filter(Boolean).forEach(u => rmImg(u)); toast("Đã xóa bài"); go("#blog") },
    async bHide(pid, on) { const { error } = await BA("set_hidden", { id: pid, on }); toast(error ? viMsg(error) : on ? "Đã ẩn bài" : "Đã bỏ ẩn bài"); if (!error) route() },
    async bPin(pid, on) { const { error } = await BA("set_pinned", { id: pid, on }); toast(error ? viMsg(error) : on ? "Đã ghim bài lên đầu Blog" : "Đã bỏ ghim"); if (!error) route() },
    async bResolve(id) { const { error } = await BA("resolve", { id }); toast(error ? viMsg(error) : "Đã đánh dấu đã xử lý"); if (!error) route() },
    async logout() { await sb.auth.signOut(); me = null; prof = null; authBtn(); toast("Đã đăng xuất"); go("#sang-tac") },
    async mv(wid, j, d) {
      const L = ST._ch || [], a = L[j], b = L[j + d]; if (!a || !b) return;
      const oa = a.ord === b.ord ? j + 1 : a.ord, ob = a.ord === b.ord ? j + 1 + d : b.ord;
      const r1 = await sb.from("chapters").update({ ord: ob }).eq("id", a.id), r2 = await sb.from("chapters").update({ ord: oa }).eq("id", b.id);
      if (r1.error || r2.error) return toast(viMsg(r1.error || r2.error)); route();
    },
    pos(wid, cid, btn) { // bấm vào số thứ tự rồi gõ số mới để chuyển chương tới vị trí đó (trong cùng tập)
      const L = ST._ch || [], c = L.find(x => x.id === cid); if (!c || !btn || btn.disabled) return;
      const Gs = chGroups(L), flat = Gs.flatMap(g => g.L), g = Gs.find(x => x.L.includes(c)), s0 = flat.indexOf(g.L[0]), lo = s0 + 1, hi = s0 + g.L.length, cur = flat.indexOf(c) + 1;
      if (g.L.length < 2) return toast(Gs.length > 1 ? "Phần này chỉ có một chương, không có chỗ nào để đổi" : "Truyện mới có một chương");
      const inp = document.createElement("input"); inp.type = "number"; inp.className = "stni"; inp.min = lo; inp.max = hi; inp.value = cur; inp.inputMode = "numeric";
      inp.setAttribute("aria-label", `Số thứ tự mới cho ${c.title}, từ ${lo} đến ${hi}`); inp.title = `Gõ số từ ${lo} đến ${hi} rồi bấm Enter`;
      btn.replaceWith(inp); inp.focus(); inp.select(); let done = false;
      const back = () => { if (inp.isConnected) inp.replaceWith(btn) };
      const commit = async () => { if (done) return; done = true; const v = Math.round(Number(inp.value));
        if (!inp.value.trim() || !Number.isFinite(v) || v === cur) return back();
        if (v < lo || v > hi) { back(); return toast(Gs.length > 1 ? `Chương này chỉ đổi được trong khoảng ${lo}–${hi} của phần đang chứa nó. Muốn chuyển sang tập khác, bấm nút "Tập".` : `Hãy gõ số từ ${lo} đến ${hi}`) }
        inp.disabled = true;
        const L2 = g.L.filter(x => x !== c); L2.splice(v - lo, 0, c);
        const olds = g.L.map(x => x.ord || 0).sort((a, b) => a - b), uniq = new Set(olds).size === olds.length, up = [];
        if (uniq) L2.forEach((x, i) => { if ((x.ord || 0) !== olds[i]) up.push([x, olds[i]]) });
        else Gs.flatMap(x => x === g ? L2 : x.L).forEach((x, i) => { if ((x.ord || 0) !== i + 1) up.push([x, i + 1]) }); // số thứ tự cũ bị trùng: đánh số lại cả bộ
        try { for (let i = 0; i < up.length; i += 8) { const R = await Promise.all(up.slice(i, i + 8).map(([x, o]) => sb.from("chapters").update({ ord: o }).eq("id", x.id))); const e = R.find(r => r.error); if (e) throw e.error } }
        catch (e) { toast(viMsg(e)); return route() }
        toast(`Đã chuyển "${c.title}" tới vị trí ${v}`); route() };
      inp.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); commit() } if (e.key === "Escape") { done = true; back() } };
      inp.onblur = () => commit();
    },
    async mvc(wid, a, b) { // đổi chỗ 2 chương cạnh nhau trong cùng một tập
      const L = ST._ch || [], A1 = L.find(c => c.id === a), B1 = L.find(c => c.id === b); if (!A1 || !B1) return;
      let oa = A1.ord || 0, ob = B1.ord || 0; if (oa === ob) { oa = L.indexOf(A1) + 1; ob = L.indexOf(B1) + 1 }
      const r1 = await sb.from("chapters").update({ ord: ob }).eq("id", A1.id), r2 = await sb.from("chapters").update({ ord: oa }).eq("id", B1.id);
      if (r1.error || r2.error) return toast(viMsg(r1.error || r2.error)); route();
    },
    async toEdge(wid, cid, top) { const L = ST._ch || [], O = L.map(x => x.ord || 0); const ord = top ? Math.min(...O) - 1 : Math.max(...O) + 1;
      const { error } = await sb.from("chapters").update({ ord }).eq("id", cid); if (error) return toast(viMsg(error)); toast(top ? "Đã đưa lên đầu mục lục" : "Đã đưa xuống cuối mục lục"); route() },
    async vMv(btn, d, e) { // đưa cả tập lên hoặc xuống một bậc, lưu ngay. Không vẽ lại trang nên chữ đang gõ ở phần thông tin truyện và chỗ đang xem còn nguyên
      const L = ST._ch || [], box = btn.closest("details"), all = box.parentNode, Gs = chGroups(L), V = Gs.filter(g => g.kind === "vol"), i = V.findIndex(g => g.k === box.dataset.g), g = V[i], t = V[i + d]; if (!g || !t || all.getAttribute("aria-busy")) return;
      const a = Gs.indexOf(g), b = Gs.indexOf(t); [Gs[a], Gs[b]] = [Gs[b], Gs[a]]; const nw = Gs.flatMap(x => x.L);
      all.setAttribute("aria-busy", "true");
      try { await ordSave(ordDiff(nw)) } catch (e) { return toast(viMsg(e)) } finally { all.removeAttribute("aria-busy") }
      L.splice(0, L.length, ...nw); const D = k => [...all.children].find(x => x.dataset.g === k), td = D(t.k), y0 = box.getBoundingClientRect().top; if (d < 0) td.before(box); else td.after(box);
      nw.forEach((c, j) => { const x = all.querySelector(`.stli[data-cid="${c.id}"] .stnb`); if (x) { x.textContent = j + 1; x.setAttribute("aria-label", `Chương số ${j + 1}, bấm để đổi số thứ tự`) } });
      const M = [...all.querySelectorAll(".stvgm")]; M.forEach((m, j) => { m.children[0].disabled = j === 0; m.children[1].disabled = j === M.length - 1 });
      (btn.disabled ? btn.parentNode.querySelector(":enabled") : btn)?.focus({ preventScroll: true }); scrollBy({ top: box.getBoundingClientRect().top - y0, behavior: "instant" }); // tập vừa chuyển đứng yên dưới con trỏ
      ST._vm = e?.detail ? { btn, d, x: e.clientX, y: e.clientY, t: Date.now() } : null;
      box.classList.add("vua"); setTimeout(() => box.classList.remove("vua"), 1400); toast(`Đã đưa "${g.v}" ${d < 0 ? "lên trên" : "xuống dưới"} "${t.v}"`) },
    async vCov(wid, btn) { // ảnh bìa riêng của tập: chưa có thì chọn ảnh ngay, có rồi thì hỏi đổi hay gỡ. Không vẽ lại trang
      const v = btn.dataset.v, box = btn.closest("details"), old = box.querySelector(".stvc"); if (old) return old.remove();
      const show = () => { const u = vcOf(ST._vc, v), im = box.querySelector(".stvth"), src = u || (ST._vi || {})[v] || ""; im.hidden = !src; if (src) im.src = src; btn.textContent = u ? "Đổi bìa" : "Ảnh bìa"; box.querySelector(".stvc")?.remove() };
      const save = async (blob, b) => { if (b) busy(b, true); else btn.disabled = true; let url = "";
        try { if (blob) url = await upImg(blob, "vol"); let cu = ""; await vcSet(wid, M => { cu = vcOf(M, v); if (url) M[v] = url; else delete M[v] }); if (cu) rmImg(cu); show(); toast(url ? `Đã lưu ảnh bìa cho "${v}"` : `Đã gỡ ảnh bìa của "${v}"`) }
        catch (e) { if (url) rmImg(url); toast(viMsg(e)); if (b) busy(b, false) } finally { btn.disabled = false } };
      const pick = b => { const f = document.createElement("input"); f.type = "file"; f.accept = "image/png,image/jpeg,image/webp"; f.hidden = true; f.className = "stvcf"; document.querySelector(".stvcf")?.remove(); document.body.append(f);
        f.onchange = async () => { const x = f.files[0]; f.remove(); if (!x) return; if (!IMGOK(x)) return toast("Hãy chọn ảnh JPG, PNG hoặc WebP"); const k = await cropImg(x, { r: .7, W: 700, H: 1000, title: `Ảnh bìa của "${v}"` }); if (k) save(k, b) }; f.click() };
      const u = vcOf(ST._vc, v); if (!u) return pick();
      box.open = true; const d = document.createElement("div"); d.className = "stvr stvc"; d.innerHTML = `<label>Ảnh bìa của "${esc(v)}"</label><div><img src="${esc(u)}" alt="Ảnh bìa hiện tại"><button class="btn sm pri" type="button">Đổi ảnh</button><button class="btn sm dngb" type="button">Gỡ bìa</button><button class="btn sm" type="button">Đóng</button></div><small class="mu">Gỡ bìa thì web lấy ảnh minh họa đầu tiên của tập, nếu có.</small>`;
      box.querySelector("summary").after(d); const [a, g, x] = d.querySelectorAll("button"); a.onclick = () => pick(a); g.onclick = () => { if (confirm(`Gỡ ảnh bìa của "${v}"?`)) save(null, g) }; x.onclick = () => { d.remove(); btn.focus() }; a.focus() },
    newIn(v) { ss.set("newvol", v || "") },
    vRen(wid, btn) { // đổi tên cả tập: sửa tên tập ở mọi chương trong tập đó
      const d = btn.closest("details"), old = btn.dataset.v; if (d.querySelector(".stvr")) return; d.open = true;
      const f = document.createElement("div"); f.className = "stvr"; f.innerHTML = `<label for="vr_i">Tên mới cho "${esc(old)}"</label><div><input id="vr_i" maxlength="100" value="${esc(old)}"><button class="btn sm pri" type="button">Lưu</button><button class="btn sm" type="button">Hủy</button></div>`;
      d.querySelector("summary").after(f); const inp = f.querySelector("input"), [ok, no] = f.querySelectorAll("button"); inp.focus(); inp.select();
      no.onclick = () => f.remove(); inp.onkeydown = e => { if (e.key === "Enter") ok.click(); if (e.key === "Escape") f.remove() };
      ok.onclick = async () => { const nv = inp.value.trim(); if (!nv) return toast("Tên tập không được để trống"); if (nv === old) return f.remove();
        const ids = (ST._ch || []).filter(c => (c.vol || "").trim() === old).map(c => c.id); ok.disabled = true;
        const { error } = await sb.from("chapters").update({ vol: nv }).in("id", ids); if (error) { ok.disabled = false; return toast(viMsg(error)) }
        try { const o = JSON.parse(ls.get("stvo:" + wid) || "{}"); if (("v:" + old) in o) { o["v:" + nv] = o["v:" + old]; delete o["v:" + old]; ls.set("stvo:" + wid, JSON.stringify(o)) } } catch (e) {}
        const k = nv.replace(/\s+/g, " ").slice(0, 100); let hg = ""; // k: tên sau khi máy chủ gộp khoảng trắng. Ảnh bìa đi theo tên mới, nhập vào tập đã có bìa thì giữ bìa của tập đó
        if (k !== old && vcOf(ST._vc, old)) try { let bo = ""; await vcSet(wid, M => { if (vcOf(M, k)) bo = vcOf(M, old); else M[k] = M[old]; delete M[old] }); if (bo) rmImg(bo) } catch (e) { hg = ", nhưng chưa chuyển được ảnh bìa. Hãy chọn lại ảnh bìa cho tập này" }
        toast(`Đã đổi tên tập cho ${ids.length} chương${hg}`); route() } },
    chVol(wid, cid) { // chuyển một chương sang tập khác (hoặc ra ngoài tập)
      const r = document.querySelector(`.stli[data-cid="${cid}"]`), c = (ST._ch || []).find(x => x.id === cid); if (!r || !c || r.nextElementSibling?.classList.contains("stvr")) return;
      const f = document.createElement("div"); f.className = "stvr"; f.innerHTML = `<label for="cv_i">Chuyển "${esc(c.title)}" sang tập</label><div><input id="cv_i" list="w_vl" maxlength="100" value="${esc((c.vol || "").trim())}" placeholder="Để trống: không thuộc tập nào"><button class="btn sm pri" type="button">Chuyển</button><button class="btn sm" type="button">Hủy</button></div><small class="mu">Chương sẽ nằm cuối tập mới. Dùng nút ↑ ↓ để xếp lại vị trí trong tập.</small>`;
      r.after(f); const inp = f.querySelector("input"), [ok, no] = f.querySelectorAll("button"); inp.focus(); inp.select();
      no.onclick = () => f.remove(); inp.onkeydown = e => { if (e.key === "Enter") ok.click(); if (e.key === "Escape") f.remove() };
      ok.onclick = async () => { const nv = inp.value.trim(); if (nv === (c.vol || "").trim()) return f.remove(); ok.disabled = true;
        const L = ST._ch || [], inV = L.filter(x => (x.vol || "").trim() === nv && x.id !== cid), mx = L.reduce((a, x) => Math.max(a, x.ord || 0), 0);
        const ord = nv && inV.length ? Math.max(...inV.map(x => x.ord || 0)) : mx; // xếp cuối tập mới
        const upd = { vol: nv }; if (nv && inV.length && ord !== (c.ord || 0)) { await shiftOrd(wid, ord + 1, L.filter(x => x.id !== cid)); upd.ord = ord + 1 }
        const { error } = await sb.from("chapters").update(upd).eq("id", cid); if (error) { ok.disabled = false; return toast(viMsg(error)) }
        toast(nv ? `Đã chuyển sang ${nv}` : "Đã đưa chương ra ngoài tập"); route() } },
    async delCh(cid, wid) { if (!confirm("Xóa chương này? Không thể khôi phục.")) return; const { error } = await sb.from("chapters").delete().eq("id", cid); if (error) return toast(viMsg(error)); toast("Đã xóa chương"); route() },
    async hide(wid, on) { const { error } = await A("set_hidden", { id: wid, on }); toast(error ? viMsg(error) : on ? "Đã ẩn truyện" : "Đã bỏ ẩn truyện"); if (!error) route() },
    async ban(uid, on) { if (on && !confirm("Khóa tài khoản này? Người dùng sẽ không đăng hoặc sửa được truyện, và truyện của họ bị ẩn khỏi web.")) return; const { error } = await A("set_ban", { id: uid, on }); toast(error ? viMsg(error) : on ? "Đã khóa tài khoản" : "Đã mở khóa tài khoản"); if (!error) route() },
    async resolve(id) { const { error } = await A("resolve", { id }); toast(error ? viMsg(error) : "Đã đánh dấu đã xử lý"); if (!error) route() }
  };


  /* ---------- Bình luận ẩn danh ---------- */
  const CSEL = "id,parent_id,name,body,user_id,hidden,created_at", CPAGE = 20;
  const EMO = {
    "Mặt cười": "😀 😁 😂 🤣 😊 😍 🥰 😘 😎 🤩 🥳 😏 😴 🤔 🤨 😐 🙄 😮 😱 😭 😢 😤 😡 🤬 🥺 😳 🤯 😇 🤗 🤭 🫣 😅 😆 🙃 😋 😜 🤪 😬 🫠 🤡 💀 👻",
    "Cử chỉ": "👍 👎 👏 🙌 🙏 💪 👌 ✌️ 🤞 🫶 👀 ❤️ 🧡 💛 💚 💙 💜 🖤 💔 💯 🔥 ✨ ⭐ 🎉 💢 💤 💦 🌸 🍿 ☕ 🍜 🐱 🐶",
    "Kaomoji": "(◕‿◕)|(｡♥‿♥｡)|(≧▽≦)|ヾ(≧▽≦*)o|(ﾉ◕ヮ◕)ﾉ*:･ﾟ✧|(๑•̀ㅂ•́)و✧|(ง •̀_•́)ง|(￣▽￣)|(¬‿¬)|(⊙_⊙)|(・_・;)|(；一_一)|(╥﹏╥)|(ಥ﹏ಥ)|(｡•́︿•̀｡)|(*/ω＼*)|(´｡• ω •｡`)|ʕ•ᴥ•ʔ|(=^･ω･^=)|(っ˘ω˘ς )|ヽ(°〇°)ﾉ|¯\\_(ツ)_/¯|(╯°□°）╯︵ ┻━┻|┬─┬ノ( º _ ºノ)"
  };
  const emoList = k => k === "Kaomoji" ? EMO[k].split("|") : EMO[k].split(" ");
  const STK = "stickers\\/[A-Za-z0-9._-]+\\.(?:gif|png|webp|jpg|svg)|https:\\/\\/cdn\\.discordapp\\.com\\/emojis\\/\\d{15,21}\\.(?:png|gif|webp)";
  const stickers = () => { try { const re = new RegExp("^(?:" + STK + ")$"); return (DATA.site.stickers || []).filter(x => re.test(x.p || "")) } catch (e) { return [] } };
  const packs = () => { const m = new Map(); stickers().forEach(x => { const g = (x.g || "Nhãn dán").trim() || "Nhãn dán"; if (!m.has(g)) m.set(g, []); m.get(g).push(x) }); return m };
  const recent = () => { try { return JSON.parse(ls.get("cmtRecent") || "[]") } catch (e) { return [] } };
  const useRecent = (k, v) => { const L = [{ k, v }, ...recent().filter(x => !(x.k === k && x.v === v))].slice(0, 24); ls.set("cmtRecent", JSON.stringify(L)) };
  const gkey = () => { try { return (DATA.site.giphy || "").trim() } catch (e) { return "" } };
  const modPw = () => { try { return ADM ? ls.get("cmtMod") || "" : "" } catch (e) { return "" } };
  const MRE = /\[s:(stickers\/[A-Za-z0-9._-]+\.(?:gif|png|webp|jpg|svg)|https:\/\/cdn\.discordapp\.com\/emojis\/\d{15,21}\.(?:png|gif|webp))\]|(https:\/\/media\.giphy\.com\/media\/[A-Za-z0-9]+\/(?:200|giphy)\.gif|https:\/\/media\d*\.tenor\.com\/(?:m\/)?[A-Za-z0-9_-]+\/[A-Za-z0-9._-]+\.gif)/g;
  const BIG = /^(?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|‍|️|\s){1,24}$/u;
  function cBody(t) {
    let out = "", last = 0, n = 0, txt = ""; t = String(t);
    for (const m of t.matchAll(MRE)) {
      const seg = t.slice(last, m.index); out += esc(seg); txt += seg; last = m.index + m[0].length;
      if (n >= 4) { out += esc(m[0]); continue } n++;
      out += m[1] ? `<img class="cms" src="${esc(m[1])}" alt="Nhãn dán" loading="lazy">` : `<img class="cmg" src="${esc(m[2])}" alt="GIF" loading="lazy">`;
    }
    out += esc(t.slice(last)); txt += t.slice(last);
    // Dòng bắt đầu bằng "> " là câu trích từ truyện: hiện thành khung trích dẫn
    const L = out.replace(/\n{3,}/g, "\n\n").split("\n"), R = []; let q = null;
    L.forEach(l => { if (/^&gt; ?/.test(l)) { (q = q || []).push(l.replace(/^&gt; ?/, "")); return } if (q) { R.push(`<blockquote class="cmq">${q.join("\n")}</blockquote>`); q = null; if (!l.trim()) return } R.push(l) });
    if (q) R.push(`<blockquote class="cmq">${q.join("\n")}</blockquote>`);
    return { html: R.reduce((a, l, i) => a + (i && !R[i - 1].startsWith("<blockquote") ? "\n" : "") + l, ""), big: !n && !/^\s*>/m.test(txt) && txt.trim().length > 0 && BIG.test(txt.trim()) };
  }
  // Đổi link GIF người dùng dán thành link chuẩn (chỉ nhận GIPHY, Tenor)
  function gifUrl(u) {
    u = String(u || "").trim().split(/[?#]/)[0];
    let m = /^https?:\/\/(?:www\.)?giphy\.com\/(?:gifs|embed)\/(?:[\w-]*-)?([A-Za-z0-9]+)\/?$/.exec(u) || /^https?:\/\/(?:media\d*|i)\.giphy\.com\/media\/(?:v1\.[^/]+\/)?([A-Za-z0-9]+)\/[\w.-]+\.(?:gif|webp|mp4)$/.exec(u);
    if (m) return `https://media.giphy.com/media/${m[1]}/200.gif`;
    m = /^https:\/\/(media\d*\.tenor\.com\/(?:m\/)?[A-Za-z0-9_-]+\/[A-Za-z0-9._-]+\.gif)$/.exec(u);
    return m ? "https://" + m[1] : "";
  }
  const mine = () => { try { return JSON.parse(ls.get("cmtMine") || "{}") } catch (e) { return {} } };
  const rel = ts => { const d = new Date(ts), m = Math.round((Date.now() - d) / 6e4); return m < 1 ? "Vừa xong" : m < 60 ? m + " phút trước" : m < 1440 ? Math.floor(m / 60) + " giờ trước" : m < 10080 ? Math.floor(m / 1440) + " ngày trước" : d.toLocaleDateString("vi-VN") };
  const sha = async t => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, "0")).join("");
  const newTok = () => { const a = new Uint8Array(24); crypto.getRandomValues(a); return btoa(String.fromCharCode(...a)).replace(/[+/=]/g, c => ({ "+": "-", "/": "_", "=": "" })[c]) };
  const AVM = {};
  const cItem = (c, M, mod, reply) => { const b = cBody(c.body), u = c.user_id && AVM[c.user_id], g = c.user_id && window.KGP && KGP.card(c.user_id), eq = (g && g.eq) || {}, cf = g && window.KG ? KG.cframe(eq) : { cls: "", style: "" }, av = `<span class="cav" style="--h:${hue(c.name)}" aria-hidden="true">${u && isCover(u.avatar_url) ? `<img src="${esc(u.avatar_url)}" alt="" loading="lazy">` : esc([...c.name][0] || "?")}</span>`, nm = g && window.KG ? KG.name(c.name, eq) : esc(c.name); return `<article class="cmi${c.hidden ? " cmhid" : ""}" data-cid="${c.id}">${g && window.KG ? KG.avatar(av, eq, reply ? 30 : 36) : av}<div class="cmc${cf.cls}" style="${cf.style}"><div class="cmh">${u ? `<a href="#tg/${esc(c.user_id)}"><b>${nm}</b></a>` : `<b>${esc(c.name)}</b>`}${g ? `<em class="klvb" title="Cấp độ">Lv.${(+g.level || 1).toLocaleString("vi-VN")}</em>${window.KGP && KGP.crChip ? KGP.crChip(g) : ""}${eq.title && window.KG ? KG.title(eq.title) : ""}` : c.user_id ? '<em class="cmu" title="Đã đăng nhập tài khoản Kenrori">Thành viên</em>' : ""}${c.user_id && window.KGC && KGC.chip ? KGC.chip(c.user_id, c.name) : ""}<time datetime="${esc(c.created_at)}" title="${esc(new Date(c.created_at).toLocaleString("vi-VN"))}">${rel(c.created_at)}</time>${c.hidden ? '<em class="cmu cmx2">Đã ẩn</em>' : ""}</div><div class="cmt${b.big ? " big" : ""}">${b.html}</div><div class="cma">${reply ? "" : '<button type="button" data-crep>Trả lời</button>'}${M[c.id] && !mod ? '<button type="button" data-cdel>Xóa</button>' : ""}${mod ? `<button type="button" data-cmod="${c.hidden ? "show" : "hide"}">${c.hidden ? "Hiện lại" : "Ẩn"}</button><button type="button" data-cmod="delete">Xóa</button><button type="button" data-cmod="ban">Chặn người này</button>` : ""}</div>${reply ? "" : '<div class="cmrs"></div><div class="cmrf"></div>'}</div></article>` };
  const SMILE = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01"/></svg>';
  const cForm = reply => `<form class="cmf${reply ? " cmf2" : ""}" novalidate><div class="cmr"><input name="n" maxlength="40" placeholder="Tên của bạn" aria-label="Tên của bạn" autocomplete="nickname" required><input name="w" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true"></div><textarea name="b" maxlength="2000" rows="${reply ? 2 : 3}" placeholder="${reply ? "Viết câu trả lời" : "Viết bình luận của bạn"}" aria-label="Nội dung bình luận" required></textarea><div class="cmtb"><button type="button" class="cmtool" data-cpick="emo" aria-expanded="false" aria-label="Chèn biểu cảm">${SMILE}<span class="cmtl">Biểu cảm</span></button><button type="button" class="cmtool" data-cpick="gif" aria-expanded="false" aria-label="Chèn GIF"><b class="gifb">GIF</b></button><span class="cmk"></span>${reply ? '<button type="button" class="btn sm" data-ccancel>Hủy</button>' : ""}<button class="btn pri${reply ? " sm" : ""}">${reply ? "Trả lời" : "Gửi bình luận"}</button></div><div class="cmp" hidden></div>${reply ? "" : '<small class="cmhint">Hãy lịch sự và đừng tiết lộ nội dung chương sau. Bình luận có nội dung được cộng kinh nghiệm Tu luyện.</small>'}<p class="cme" role="alert"></p></form>`;
  const insertAt = (ta, t, own) => { const s = ta.selectionStart ?? ta.value.length, e = ta.selectionEnd ?? s, pre = ta.value.slice(0, s), post = ta.value.slice(e); const ins = own ? (pre && !/\n$/.test(pre) ? "\n" : "") + t + "\n" : t; ta.value = (pre + ins + post).slice(0, 2000); const p = Math.min(2000, pre.length + ins.length); ta.focus(); ta.setSelectionRange(p, p); ta.dispatchEvent(new Event("input", { bubbles: true })) };
  function emoPanel(pn) {
    const P = packs(), stOk = new Set(stickers().map(x => x.p)), R = recent().filter(x => x.k === "e" || stOk.has(x.v));
    const tabs = [...(R.length ? [{ id: "\u0001recent", l: "Hay dùng" }] : []), ...Object.keys(EMO).map(k => ({ id: k, l: k })), ...[...P].map(([g, a]) => ({ id: "\u0002" + g, l: g, ic: a[0].p }))];
    const cur = tabs.some(t => t.id === pn.dataset.tab) ? pn.dataset.tab : (tabs.find(t => t.id === ls.get("cmtTab")) || tabs[0]).id;
    pn.dataset.tab = cur; ls.set("cmtTab", cur);
    const stBtn = x => `<button type="button" data-cstk="${esc(x.p)}" title="${esc(x.n || "")}" aria-label="Emote ${esc(x.n || "")}"><img src="${esc(x.p)}" alt="" loading="lazy"></button>`, emBtn = x => `<button type="button" data-cemo="${esc(x)}">${esc(x)}</button>`;
    let body, cls;
    if (cur === "\u0001recent") { cls = "mix"; body = R.map(x => x.k === "e" ? emBtn(x.v) : stBtn(stickers().find(s => s.p === x.v))).join("") }
    else if (cur[0] === "\u0002") { cls = "stk"; body = (P.get(cur.slice(1)) || []).map(stBtn).join("") }
    else { cls = cur === "Kaomoji" ? "kao" : "emo"; body = emoList(cur).map(emBtn).join("") }
    pn.innerHTML = `<div class="cmpt" role="tablist">${tabs.map(t => `<button type="button" role="tab" aria-selected="${t.id === cur}" class="${t.id === cur ? "on" : ""}" data-ctab="${esc(t.id)}" title="${esc(t.l)}">${t.ic ? `<img src="${esc(t.ic)}" alt="">` : ""}<span>${esc(t.l)}</span></button>`).join("")}</div><div class="cmpg ${cls}">${body}</div>`;
  }
  const gcache = {};
  async function gifSearch(pn, q) {
    const g = $(".cmgg", pn); if (!g) return; const k = gkey(); if (!k) return;
    const key = q || "\u0000trend"; g.innerHTML = '<p class="mu">Đang tìm GIF...</p>';
    try {
      let L = gcache[key];
      if (!L) { const u = q ? `https://api.giphy.com/v1/gifs/search?api_key=${encodeURIComponent(k)}&q=${encodeURIComponent(q)}&limit=18&rating=pg-13&lang=vi` : `https://api.giphy.com/v1/gifs/trending?api_key=${encodeURIComponent(k)}&limit=18&rating=pg-13`; const r = await fetch(u); if (r.status === 429) throw new Error("Đã hết lượt tìm GIF trong giờ này. Bạn vẫn dán được link GIF bên dưới."); if (!r.ok) throw new Error("Không tìm được GIF lúc này. Bạn vẫn dán được link GIF bên dưới."); L = ((await r.json()).data || []).filter(x => /^[A-Za-z0-9]+$/.test(x.id)).map(x => ({ id: x.id, t: x.title || "GIF" })); gcache[key] = L }
      if (!g.isConnected) return;
      g.innerHTML = L.length ? L.map(x => `<button type="button" data-cgif="${esc(x.id)}" title="${esc(x.t)}" aria-label="${esc(x.t)}"><img src="https://media.giphy.com/media/${esc(x.id)}/200w.gif" alt="" loading="lazy"></button>`).join("") : '<p class="mu">Không có GIF nào khớp.</p>';
    } catch (e) { if (g.isConnected) g.innerHTML = `<p class="mu">${esc(e.message)}</p>` }
  }
  function gifPanel(pn) {
    const k = gkey();
    pn.innerHTML = `${k ? '<input type="search" class="cmgq" placeholder="Tìm GIF, ví dụ: anime, cười, khóc" aria-label="Tìm GIF"><div class="cmpg gif cmgg"></div><p class="cmpw">Powered by GIPHY</p>' : ""}<div class="cmgl"><input type="url" class="cmgu" placeholder="Dán link GIF từ giphy.com hoặc tenor.com" aria-label="Link GIF"><button type="button" class="btn sm" data-cgadd>Thêm GIF</button></div><small class="mu">Trên GIPHY hoặc Tenor, bấm chuột phải vào GIF rồi chọn Sao chép địa chỉ hình ảnh, rồi dán vào đây.</small>`;
    if (k) gifSearch(pn, "");
  }
  // Báo kết quả cộng kinh nghiệm của bình luận vừa gửi (và lý do nếu không được cộng)
  async function rewardMsg(cid, parent) {
    const ok = parent ? "Đã gửi câu trả lời" : "Đã gửi bình luận";
    try { const { data: r, error } = await sb.rpc("cmt_reward", { cid }); if (error || !r) return ok;
      if (r.exp > 0) { if (window.KGP && KGP.refresh) KGP.refresh(); return `${ok}, +${r.exp} kinh nghiệm (${r.today}/${r.daily} lượt hôm nay)` }
      return ok + ". " + ({ short: `Bình luận từ ${r.min_chars} chữ trở lên mới được cộng kinh nghiệm.`, spam: "Bình luận lặp ký tự không được cộng kinh nghiệm.", dup: "Bình luận giống bình luận trước của bạn nên không được cộng kinh nghiệm.", cooldown: `Mỗi ${r.cooldown} giây chỉ được cộng kinh nghiệm một lần.`, daily: `Hôm nay bạn đã nhận đủ ${r.daily} lượt kinh nghiệm từ bình luận.`, thread: "Mỗi chương chỉ được cộng kinh nghiệm 2 lần một ngày.", own: "Bình luận ở truyện của chính mình không được cộng kinh nghiệm.", self: "Tự trả lời bình luận của mình không được cộng kinh nghiệm." }[r.reason] || "") } catch (e) { return ok }
  }
  // Đưa câu đang chọn trong chương vào ô bình luận (nút hiện khi bôi đen nằm ở js/app.js)
  function cmtQuote(t) { if (t.length > 300) t = t.slice(0, 297).replace(/\s+\S*$/, "") + "…";
    const box = document.querySelector(".cmw[data-th]"), ta = box && box.querySelector("form.cmf:not(.cmf2) textarea[name=b]");
    if (!ta) { try { navigator.clipboard.writeText(`"${t}"`); toast("Đã chép câu này, dán vào khung bình luận nhé") } catch (e) {} return }
    ta.value = (ta.value.trim() ? ta.value.trimEnd() + "\n\n" : "") + "> " + t + "\n\n"; ta.dispatchEvent(new Event("input", { bubbles: true }));
    box.scrollIntoView({ block: "center", behavior: "smooth" });
    if (!me) { ss.set("cmq", JSON.stringify({ th: box.dataset.th, q: ta.value })); toast("Đã giữ câu trích. Đăng nhập xong quay lại chương này là câu vẫn còn trong ô bình luận"); return }
    setTimeout(() => { ta.focus({ preventScroll: true }); ta.setSelectionRange(ta.value.length, ta.value.length) }, 350) }
  window.CMT = {
    enabled: sbOk, quote: cmtQuote,
    mount(box, thread, title) {
      box.classList.add("cmw"); box.dataset.th = thread; box.innerHTML = `<div class="sh"><h2>${esc(title || "Bình luận")} <span class="cmn"></span></h2></div><div class="cmlog"><p>Đăng nhập để bình luận và nhận kinh nghiệm Tu luyện.</p><a class="btn pri" href="#viet/dang-nhap">Đăng nhập hoặc tạo tài khoản</a></div>${cForm(false)}<div class="cml"><p class="mu">Đang tải bình luận...</p></div><div class="acts cmmw"><button type="button" class="btn" data-cmore hidden>Xem thêm bình luận</button></div>`;
      let page = 0, last = 0, gt = null;
      const nameOf = () => (prof && prof.display_name) || ls.get("cmtName") || "";
      const isMd = () => isMod() || !!modPw();
      box.querySelectorAll('input[name="n"]').forEach(i => i.value = nameOf());
      try { const q = JSON.parse(ss.get("cmq") || "null"); if (q && q.th === thread) { box.querySelector("form.cmf textarea").value = q.q; ss.del("cmq") } } catch (e) {} // câu trích còn giữ từ trước khi đăng nhập
      const gate = () => { box.classList.toggle("cmno", !me); box.classList.toggle("cmin", !!me) };
      const draw = async more => {
        await init(); if (!box.isConnected) return; gate();
        page = more ? page + 1 : 0;
        const [{ data: top, error }, { count }] = await Promise.all([sb.from("comments").select(CSEL).eq("thread", thread).is("parent_id", null).order("created_at", { ascending: false }).range(page * CPAGE, page * CPAGE + CPAGE - 1), sb.from("comments").select("id", { count: "exact", head: true }).eq("thread", thread)]);
        if (error) { $(".cml", box).innerHTML = `<p class="mu">${esc(/comments|relation|schema cache/i.test(error.message || "") ? "Bình luận chưa được bật trên máy chủ. Quản trị viên cần chạy file binh-luan.sql trong Supabase." : viMsg(error))}</p>`; return }
        const ids = (top || []).map(c => c.id), { data: reps } = ids.length ? await sb.from("comments").select(CSEL).in("parent_id", ids).order("created_at", { ascending: true }) : { data: [] };
        const uids = [...new Set([...(top || []), ...(reps || [])].map(c => c.user_id).filter(Boolean))];
        if (uids.length) { try { const { data: ps } = await sb.from("profiles").select("id,display_name,avatar_url").in("id", uids); (ps || []).forEach(p => AVM[p.id] = p) } catch (e) {} if (window.KGP) await KGP.cards(uids); if (window.KGC && KGC.prefetch) await KGC.prefetch(uids) }
        const M = mine(), mod = isMd(), html = (top || []).map(c => cItem(c, M, mod, false)).join("");
        if (!box.isConnected) return; const L = $(".cml", box);
        if (more) L.insertAdjacentHTML("beforeend", html); else L.innerHTML = html || '<p class="mu cm0">Chưa có bình luận nào. Hãy là người đầu tiên.</p>';
        (reps || []).forEach(r => { const host = L.querySelector(`.cmi[data-cid="${r.parent_id}"] .cmrs`); if (host) host.insertAdjacentHTML("beforeend", cItem(r, M, mod, true)) });
        $(".cmn", box).textContent = count ? `(${count})` : ""; $("[data-cmore]", box).hidden = (top || []).length < CPAGE;
        box.querySelectorAll('input[name="n"]').forEach(i => { if (!i.value) i.value = nameOf() });
      };
      const closePick = f => { const pn = $(".cmp", f); if (pn) { pn.hidden = true; pn.dataset.kind = "" } f.querySelectorAll("[data-cpick]").forEach(b => b.setAttribute("aria-expanded", "false")) };
      const send = async (f, parent) => {
        await init(); gate(); if (!me) { location.hash = "#viet/dang-nhap"; return }
        const n = ((prof && prof.display_name) || f.n.value.trim() || "Thành viên").replace(/\s+/g, " ").slice(0, 40), b = f.b.value.trim(), er = $(".cme", f), btn = f.querySelector("button.pri");
        er.textContent = "";
        if (f.w.value) { f.reset(); return }
        if (!n) { er.textContent = "Hãy nhập tên để bình luận."; f.n.focus(); return }
        if (!b) { er.textContent = "Hãy viết nội dung, chọn biểu cảm hoặc GIF."; f.b.focus(); return }
        if (Date.now() - last < 8000) { er.textContent = "Bạn gửi hơi nhanh, đợi vài giây rồi thử lại."; return }
        btn.disabled = true;
        try {
          await init(); const tok = newTok(), row = { thread, name: n, body: b, token_hash: await sha(tok) }; if (parent) row.parent_id = parent;
          const { data, error } = await sb.from("comments").insert(row).select("id").single();
          if (error) { er.textContent = viMsg(error); return }
          last = Date.now(); ls.set("cmtName", n); const M = mine(); M[data.id] = tok; const k = Object.keys(M); if (k.length > 300) k.slice(0, k.length - 300).forEach(x => delete M[x]); ls.set("cmtMine", JSON.stringify(M));
          f.b.value = ""; $(".cmk", f).textContent = ""; closePick(f); toast(await rewardMsg(data.id, parent)); await draw(false);
        } catch (e) { er.textContent = viMsg(e) } finally { btn.disabled = false }
      };
      box.addEventListener("submit", e => { e.preventDefault(); const f = e.target, it = f.closest(".cmi"); send(f, it ? +it.dataset.cid : null) });
      box.addEventListener("input", e => {
        if (e.target.name === "b") { const k = $(".cmk", e.target.form), n = e.target.value.length; k.textContent = n > 1500 ? `${n}/2000` : "" }
        if (e.target.classList.contains("cmgq")) { const pn = e.target.closest(".cmp"), q = e.target.value.trim(); clearTimeout(gt); gt = setTimeout(() => gifSearch(pn, q), 600) }
      });
      box.addEventListener("keydown", e => { if (e.key === "Escape") { const f = e.target.closest && e.target.closest(".cmf"); if (f && !$(".cmp", f).hidden) { closePick(f); f.b.focus() } } if (e.key === "Enter" && e.target.classList.contains("cmgu")) { e.preventDefault(); e.target.closest(".cmp").querySelector("[data-cgadd]").click() } });
      box.addEventListener("click", async e => {
        const t = e.target, it = t.closest(".cmi"), id = it && +it.dataset.cid, f = t.closest(".cmf");
        if (t.closest("[data-cmore]")) return draw(true).catch(err => toast(viMsg(err)));
        if (t.closest("[data-ccancel]")) { t.closest(".cmrf").innerHTML = ""; return }
        const pk = t.closest("[data-cpick]");
        if (pk) { const pn = $(".cmp", f), kind = pk.dataset.cpick, open = !pn.hidden && pn.dataset.kind === kind; closePick(f); if (open) return; pn.dataset.kind = kind; kind === "emo" ? emoPanel(pn) : gifPanel(pn); pn.hidden = false; pk.setAttribute("aria-expanded", "true"); return }
        const tb = t.closest("[data-ctab]"); if (tb) { const pn = tb.closest(".cmp"); pn.dataset.tab = tb.dataset.ctab; emoPanel(pn); return }
        const em = t.closest("[data-cemo]"); if (em) { useRecent("e", em.dataset.cemo); return insertAt(f.b, em.dataset.cemo, false) }
        const sk = t.closest("[data-cstk]"); if (sk) { useRecent("s", sk.dataset.cstk); insertAt(f.b, `[s:${sk.dataset.cstk}]`, true); return closePick(f) }
        const gf = t.closest("[data-cgif]"); if (gf) { insertAt(f.b, `https://media.giphy.com/media/${gf.dataset.cgif}/200.gif`, true); return closePick(f) }
        if (t.closest("[data-cgadd]")) { const pn = t.closest(".cmp"), u = gifUrl($(".cmgu", pn).value); if (!u) { $(".cme", f).textContent = "Chỉ nhận link GIF từ GIPHY hoặc Tenor (link kết thúc bằng .gif, hoặc link trang giphy.com/gifs/...)."; return } $(".cme", f).textContent = ""; insertAt(f.b, u, true); return closePick(f) }
        if (t.closest("[data-crep]")) { const h = $(".cmrf", it); if (!h.innerHTML) { h.innerHTML = cForm(true); h.querySelector('input[name="n"]').value = nameOf() || ($('input[name="n"]', box) || {}).value || "" } h.querySelector("textarea").focus(); return }
        if (t.closest("[data-cdel]")) { if (!confirm("Xóa bình luận này?")) return; const M = mine(), { data, error } = await sb.rpc("delete_my_comment", { cid: id, tok: M[id] }); if (error || !data) return toast(error ? viMsg(error) : "Không xóa được bình luận này"); delete M[id]; ls.set("cmtMine", JSON.stringify(M)); toast("Đã xóa bình luận"); return draw(false) }
        const md = t.closest("[data-cmod]");
        if (md) {
          const act = md.dataset.cmod, ask = { delete: "Xóa hẳn bình luận này (và các câu trả lời của nó)?", ban: "Chặn người viết bình luận này? Mọi bình luận của họ sẽ bị ẩn và họ không bình luận được nữa." }[act];
          if (ask && !confirm(ask)) return;
          const { data, error } = await sb.rpc("mod_comment", { cid: id, p: modPw(), act });
          toast(error ? viMsg(error) : { hide: "Đã ẩn bình luận", show: "Đã hiện lại bình luận", delete: "Đã xóa bình luận", ban: `Đã chặn, ẩn ${data} bình luận` }[act]); return draw(false);
        }
      });
      const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { io.disconnect(); draw(false).catch(err => { if (box.isConnected) $(".cml", box).innerHTML = `<p class="mu">${esc(viMsg(err))}</p>` }) } }, { rootMargin: "600px" });
      io.observe(box);
    }
  };

  /* ---------- Giao diện: viết, tập trung, sau khi đăng ---------- */
  { const st2 = document.createElement("style"); st2.textContent = `
.stgl{display:inline-flex;align-items:center;gap:6px;font-size:.86rem;color:var(--mu)}.stgl label{margin:0;font-weight:500}.stgl select{width:auto;padding:6px 28px 6px 10px;font-size:.86rem;min-height:0}
.stgb{margin:2px 0 8px;display:flex;flex-direction:column;gap:6px}.stgbt{display:flex;justify-content:space-between;gap:12px;font-size:.84rem;color:var(--mu)}.stgbt span:first-child{color:var(--tx);font-weight:600}
.stgbb{height:6px;border-radius:999px;background:var(--s2);overflow:hidden}.stgbb i{display:block;height:100%;width:0;border-radius:inherit;background:#8b6cff;transition:width .4s cubic-bezier(.2,.8,.2,1),background .3s}.stgb.ok .stgbb i{background:var(--on,#2bb673)}.stgb.ok .stgbt span:first-child{color:var(--on,#2bb673)}
.stas{color:var(--mu);font-size:.82rem;align-self:center}
body.stfoc{overflow:hidden}
#stfz{position:fixed;inset:0;z-index:95;background:var(--bg);display:flex;flex-direction:column}
.stfzh{display:flex;align-items:center;gap:14px;padding:10px 18px;border-bottom:1px solid var(--bd);font-size:.88rem;color:var(--mu)}.stfzt{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--tx);font-weight:700}
.stfzb{flex:1;min-height:0;display:flex;justify-content:center;padding:24px 18px 0}
#stfz textarea{width:100%;max-width:760px;height:100%;min-height:0;resize:none;border:0;background:transparent;box-shadow:none;outline:none;font-size:18px;line-height:1.9;padding:0 4px 40vh}
.stdone{max-width:760px;margin:28px auto 0;text-align:center;padding:34px 22px 26px;border-radius:18px;background:var(--s1);position:relative}
.stdone h2{margin:14px 0 6px;font-size:1.45rem}
.sdt{margin:0 0 8px;display:flex;flex-direction:column;gap:2px}.sdt b{font-size:1.1rem}.sdt span{color:var(--mu);font-size:.9rem}
.stdone .lead{max-width:520px;margin:0 auto}
.sdbadge{position:relative;width:96px;height:96px;margin:0 auto}
.sdbadge svg{width:96px;height:96px;display:block}
.sdr{fill:color-mix(in srgb,#8b6cff 14%,transparent);stroke:#8b6cff;stroke-width:5;stroke-dasharray:100;stroke-dashoffset:100;transform:rotate(-90deg);transform-origin:48px 48px;animation:sddraw .7s cubic-bezier(.2,.8,.2,1) forwards}
.sdc{fill:none;stroke:#8b6cff;stroke-width:7;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:100;stroke-dashoffset:100;animation:sddraw .45s .55s cubic-bezier(.2,.8,.2,1) forwards}
.stdone.draft .sdr,.stdone.draft .sdc{stroke:var(--mu)}.stdone.draft .sdr{fill:var(--s2)}
@keyframes sddraw{to{stroke-dashoffset:0}}
.sdbadge i{position:absolute;left:50%;top:50%;width:8px;height:8px;margin:-4px;border-radius:50%;background:var(--ac);opacity:0;transform:rotate(var(--a)) translateY(0);animation:sdpop .8s calc(.75s + var(--d)) cubic-bezier(.2,.8,.2,1) forwards}
.sdbadge i:nth-child(odd){background:#8b6cff;width:6px;height:6px}.sdbadge i:nth-child(3n){background:#ffd84d}
@keyframes sdpop{0%{opacity:0;transform:rotate(var(--a)) translateY(-30px) scale(.4)}25%{opacity:1}100%{opacity:0;transform:rotate(var(--a)) translateY(-66px) scale(1)}}
.sdst{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:22px 0 4px;text-align:left}
.sdst>div{background:var(--bg);border:1px solid var(--bd);border-radius:14px;padding:12px 14px;display:flex;flex-direction:column;gap:2px}
.sdst span{font-size:.82rem;color:var(--mu)}.sdst b{font-size:1.7rem;font-weight:800;line-height:1.15;font-variant-numeric:tabular-nums}.sdst small{font-size:.8rem;color:var(--mu)}
.sdfire.hot{border-color:color-mix(in srgb,#ff8a3d 55%,var(--bd));background:color-mix(in srgb,#ff8a3d 9%,var(--bg))}.sdfire.hot b{color:#e8650f}[data-theme=dark] .sdfire.hot b{color:#ffa45c}
.sdmile{display:flex;align-items:center;gap:10px;justify-content:center;margin:14px auto 0;padding:10px 14px;border-radius:12px;background:color-mix(in srgb,#ffd84d 22%,var(--bg));border:1px solid color-mix(in srgb,#ffd84d 60%,var(--bd));max-width:520px;font-size:.92rem}.sdmile .i{color:#c79200;flex:none}[data-theme=dark] .sdmile .i{color:#ffd84d}
.sdac{justify-content:center;margin-top:22px;flex-wrap:wrap}
.sdft{display:flex;gap:18px;justify-content:center;margin:16px 0 0;font-size:.9rem}.sdft a{color:var(--mu)}.sdft a:hover{color:var(--ac)}
/* Góc tác giả */
.adp{max-width:1200px}
.adh{display:flex;align-items:center;justify-content:space-between;gap:14px 20px;flex-wrap:wrap}.adhi{display:flex;align-items:center;gap:16px;min-width:0}.avs.adav{width:64px;height:64px;font-size:1.6rem}
.adh h1{margin:0;font-family:var(--fd,inherit);font-size:clamp(1.4rem,2.6vw,1.9rem);font-weight:800;line-height:1.2;overflow-wrap:anywhere}.adh p{margin:3px 0 0;color:var(--mu);font-size:.92rem}.adha{display:flex;gap:8px;flex-wrap:wrap}
.adnav{display:flex;flex-wrap:wrap;gap:2px;margin:18px 0 22px;padding:5px;background:var(--s1);border-radius:12px}.adnav a{display:inline-flex;align-items:center;gap:7px;padding:7px 12px;border-radius:8px;font-size:.9rem;color:var(--tx);font-weight:500}.adnav a:hover{background:var(--bg);color:var(--ac)}.adnav svg{width:17px;height:17px;color:var(--mu)}.adnav a:hover svg{color:var(--ac)}
.adg{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:22px;align-items:start}.adm{min-width:0}
.adstat{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.adstat div{background:var(--s1);border-radius:14px;padding:14px 16px;display:flex;flex-direction:column;gap:2px;min-width:0}.adstat span{font-size:.82rem;color:var(--mu)}.adstat b{font-size:1.65rem;font-weight:800;line-height:1.2;font-variant-numeric:tabular-nums}.adstat small{font-size:.8rem;color:var(--mu)}
.adcont{display:flex;align-items:center;gap:14px;margin-top:12px;padding:13px 16px;border-radius:14px;background:color-mix(in srgb,var(--ac) 10%,var(--s1));border:1px solid color-mix(in srgb,var(--ac) 32%,transparent);color:var(--tx);transition:border-color .15s}.adcont:hover{border-color:var(--ac)}.adcont>svg{width:20px;height:20px;color:var(--ac);flex:none}
.adci{width:40px;height:40px;border-radius:11px;background:var(--ac);color:var(--aci,#fff);display:grid;place-items:center;flex:none}.adci svg{width:19px;height:19px}
.adct{flex:1;min-width:0;display:flex;flex-direction:column}.adct small{font-size:.78rem;color:var(--mu)}.adct b,.adct>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.adct>span{font-size:.84rem;color:var(--mu)}
.adlh{display:flex;align-items:center;justify-content:space-between;gap:10px 14px;flex-wrap:wrap;margin:26px 0 10px}.adlh h2{margin:0;font-size:1.15rem}
.adtabs{display:flex;gap:2px;background:var(--s1);padding:4px;border-radius:10px;flex-wrap:wrap}.adtabs button{border:0;background:none;color:var(--mu);font:inherit;font-size:.86rem;font-weight:600;padding:6px 12px;border-radius:7px;cursor:pointer}.adtabs button[aria-selected=true]{background:var(--bg);color:var(--tx)}.adtabs button small{opacity:.7;margin-left:2px}.adtabs button:disabled{opacity:.4;cursor:default}
.adl{display:flex;flex-direction:column;gap:8px}.adw{display:grid;grid-template-columns:56px minmax(0,1fr) auto;align-items:center;gap:16px;padding:12px 14px;background:var(--s1);border-radius:14px}.adw[hidden]{display:none}
a.adcv{width:56px;height:75px;border-radius:8px;overflow:hidden;display:grid;place-items:center;background:linear-gradient(150deg,hsl(var(--h) 60% 48%),hsl(calc(var(--h) + 50) 55% 30%));color:#fff;font-weight:800;font-size:1.3rem}a.adcv img{width:100%;height:100%;object-fit:cover;display:block}
.adwb{min-width:0}.adwt{font-weight:700;font-size:1rem;color:var(--tx);display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.adwt:hover{color:var(--ac)}
.adwc{display:flex;flex-wrap:wrap;gap:6px;margin-top:5px}.adwc em{font-style:normal;font-weight:700;font-size:.74rem;padding:1px 8px;border-radius:4px;margin:0;background:var(--s2);color:var(--mu)}.adwc em.okb{background:#04a74b22;color:#04a74b}.adwc em.bad{background:#e5484d22;color:#e5484d}
.adwc em.adst.on{color:var(--on,#2fc46b)}.adwc em.adst.done{color:var(--done,#5b9cf0)}.adwc em.adst.pause{color:var(--pause,#f0a92a)}.adwc em.adm{background:#e5484d22;color:#e5484d}
.adwm{display:flex;flex-wrap:wrap;gap:2px 14px;margin:6px 0 0;font-size:.84rem;color:var(--mu)}.adwm b{color:var(--tx);font-weight:700;font-variant-numeric:tabular-nums}
.adwa{display:flex;gap:6px}.adwa .btn{white-space:nowrap}.adw .btn.sm:not(.pri){background:var(--bg)}.adw .btn.sm:not(.pri):hover{background:var(--s2)}.adhint{font-size:.84rem;color:var(--mu);margin:12px 0 0}
.ads{display:flex;flex-direction:column;gap:14px;position:sticky;top:80px}.adc{background:var(--s1);border-radius:16px;padding:18px}
.adfh{display:flex;align-items:center;gap:14px}.adfl{width:50px;height:50px;border-radius:14px;display:grid;place-items:center;background:var(--bg);color:var(--mu);flex:none}.adfl svg{width:26px;height:26px}
.adfire.hot .adfl{background:linear-gradient(160deg,#ffb347,#ff5e3a);color:#fff;box-shadow:0 8px 20px -8px #ff5e3acc}.adfh b{font-size:2.1rem;font-weight:800;line-height:1;display:block;font-variant-numeric:tabular-nums}.adfh div>span{font-size:.86rem;color:var(--mu)}
.adfs{margin:12px 0 0;font-size:.88rem}.adfs.mu{color:var(--mu);font-size:.82rem;margin-top:10px}
.adcal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px;margin-top:14px}.adwd{font-size:.7rem;color:var(--mu);text-align:center;padding-bottom:2px}.adcal i{aspect-ratio:1;border-radius:6px;background:var(--bg)}.adcal i.on{background:var(--ac)}.adcal i.td{outline:2px solid var(--tx);outline-offset:1px}
.admile h3{margin:0 0 8px;font-size:.95rem}.admb{display:flex;align-items:baseline;gap:6px}.admb b{font-size:1.45rem;font-weight:800;font-variant-numeric:tabular-nums}.admb span{color:var(--mu);font-size:.88rem}
.admile .kxb{height:10px;border-radius:5px;background:var(--bg);overflow:hidden;margin-top:10px}.admile .kxb i{display:block;height:100%;border-radius:5px;background:linear-gradient(90deg,var(--ac),#ffd84d)}
.adempty{background:var(--s1);border-radius:16px;padding:24px 26px;max-width:720px}.adempty h2{margin:0;font-size:1.3rem}.adempty ol{list-style:none;counter-reset:s;padding:0;margin:18px 0 22px;display:grid;gap:14px}
.adempty li{display:grid;grid-template-columns:34px 1fr;column-gap:12px;counter-increment:s}.adempty li::before{content:counter(s);grid-row:span 2;width:34px;height:34px;border-radius:50%;background:var(--acs);color:var(--ac);display:grid;place-items:center;font-weight:800}.adempty li span{color:var(--mu);font-size:.9rem}
@media(max-width:980px){.adg{grid-template-columns:minmax(0,1fr)}.ads{position:static;display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));align-items:start}}
.adstat.adstat4{grid-template-columns:repeat(4,minmax(0,1fr))}.adnw{font-style:normal;font-weight:700;font-size:.74rem;color:var(--aci,#fff);background:var(--ac);padding:1px 7px;border-radius:999px;white-space:nowrap}
.adws{display:flex;flex-wrap:wrap;gap:4px 16px;margin:8px 0 0;font-size:.84rem;color:var(--mu)}.adws>span{display:inline-flex;align-items:center;gap:5px}.adws .i{width:15px;height:15px;opacity:.75}.adws b{color:var(--tx);font-variant-numeric:tabular-nums}.adws small{font-size:.76rem}
.adsql{margin:10px 0 0;padding:10px 14px;border-radius:10px;border:1px dashed var(--bd);font-size:.86rem;color:var(--mu)}
.adcm{margin-top:22px}.adcm ul{list-style:none;margin:0;padding:0;display:grid;gap:8px}.adcm li a{display:flex;flex-direction:column;gap:3px;padding:12px 14px;border-radius:12px;background:var(--s1);color:var(--tx);border:1px solid transparent}.adcm li a:hover{border-color:var(--ac)}
.adcm li.nw a{border-color:color-mix(in srgb,var(--ac) 45%,transparent)}.adcmh{display:flex;align-items:center;gap:8px}.adcmh small{margin-left:auto;color:var(--mu);font-size:.78rem}.adcmb{font-size:.92rem;line-height:1.5;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.adcmw{color:var(--mu);font-size:.78rem}
.adbars{display:grid;grid-template-columns:repeat(14,1fr);gap:4px;align-items:end;height:64px;margin:10px 0 4px}.adbars i{display:block;height:max(3px,var(--v));background:var(--ac);border-radius:3px 3px 1px 1px;opacity:.85}.adbars i:last-child{opacity:1}.adrd h3{margin:0 0 6px}
@media(max-width:900px){.adstat.adstat4{grid-template-columns:repeat(2,minmax(0,1fr))}.adstat.adstat4 small{display:block}}
@media(max-width:600px){.adha{width:100%}.adha .btn.pri{flex:1;justify-content:center}.adnav{margin:14px 0 18px;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}.adnav::-webkit-scrollbar{display:none}.adnav a{padding:7px 10px;font-size:.86rem;white-space:nowrap;flex:none}.adcal{max-width:320px}.adwa .btn{padding:7px 8px;gap:5px}.adstat{gap:6px}.adstat div{padding:11px 12px}.adstat b{font-size:1.25rem}.adstat small{display:none}
.adw{grid-template-columns:48px minmax(0,1fr);gap:8px 12px;padding:12px}a.adcv{width:48px;height:64px}.adwa{grid-column:1/-1}.adwa .btn{flex:1;justify-content:center}.avs.adav{width:52px;height:52px;font-size:1.3rem}}
.stdash{margin:4px 0 18px}.stdash .sdst{margin:10px 0 10px}
.stwk{display:flex;align-items:center;gap:5px;flex-wrap:wrap}.stwkl{font-size:.82rem;color:var(--mu);margin-right:6px}
.stwk i{width:16px;height:16px;border-radius:4px;background:var(--s2)}.stwk i.on{background:#8b6cff}.stwk i.td{outline:2px solid var(--tx);outline-offset:1px}
.stdone h2:focus{outline:none}
.stgl{white-space:nowrap}
.stli .stb{flex:1 1 200px;min-width:0}.stli>.btn{flex:none}
@media (max-width:600px){.stli>.btn{flex:1 1 auto;justify-content:center}.stwk{gap:4px}.stwk i{width:14px;height:14px}.stwkl{flex-basis:100%;margin:0 0 2px}}
.stgadd{display:flex;gap:8px;margin:8px 0 4px;flex-wrap:wrap}.stgadd input{flex:1 1 240px;min-width:0}.stgadd .btn{flex:none}
.bltags{display:flex;flex-wrap:wrap;gap:6px}.bltags:empty{display:none}.bltags .fc{background:var(--bg)}.bltags .fc.on{background:var(--ac);color:var(--aci,#fff)}
.blca{position:absolute;inset:0;z-index:1;border-radius:inherit}.blca:focus-visible{outline:2px solid var(--ac);outline-offset:2px}
.blau{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:.85rem}.blau a{position:relative;z-index:2;display:inline-flex;align-items:center;gap:7px;color:var(--tx);font-weight:600}.blau a:hover span{color:var(--ac)}
.blau .avs.sm{width:24px;height:24px;font-size:.75rem}
.bltg{display:flex;flex-wrap:wrap;gap:6px}.bltg .pill{position:relative;z-index:2}.bltg a.pill:hover{background:var(--ac);color:var(--aci,#fff)}
.blpin{background:color-mix(in srgb,#8b6cff 18%,transparent);color:#6b4fe0}[data-theme=dark] .blpin{color:#b8a6ff}
.blp{max-width:760px;margin:24px auto 0}
.blbk{display:inline-flex;align-items:center;gap:4px;color:var(--mu);font-size:.9rem;margin-bottom:12px}.blbk:hover{color:var(--ac)}
.blph{display:flex;flex-direction:column;gap:12px;margin-bottom:18px}.blph h1{margin:0;font-size:clamp(1.5rem,3.2vw,2.1rem);line-height:1.25}
.blcv{all:unset;display:block;cursor:zoom-in;margin:0 0 20px;border-radius:14px;overflow:hidden;background:var(--s1)}.blcv img{display:block;width:100%;max-height:460px;object-fit:cover}.blcv:focus-visible{outline:2px solid var(--ac);outline-offset:2px}
.blcvi{display:block;width:100%;max-height:360px;object-fit:cover;border-radius:14px;margin-bottom:16px}
.blbody{font-size:1.06rem;line-height:1.8;overflow-wrap:anywhere}
.blbody p{margin:0 0 1em}.blbody h2{font-size:1.35rem;margin:1.6em 0 .5em}.blbody h3{font-size:1.15rem;margin:1.4em 0 .4em}.blbody h4{font-size:1.02rem;margin:1.2em 0 .4em}
.blbody blockquote{margin:0 0 1em;padding:10px 16px;border-left:3px solid #8b6cff;background:var(--s1);border-radius:0 10px 10px 0;color:var(--tx)}
.blbody ul,.blbody ol{margin:0 0 1em;padding-left:1.5em}.blbody li{margin:.2em 0}.blbody hr{border:0;border-top:1px solid var(--bd);margin:1.6em 0}
.blbody .al{color:var(--ac)}
.blim{margin:0 0 1.2em}.blim button{all:unset;display:block;cursor:zoom-in;border-radius:10px;overflow:hidden}.blim button:focus-visible{outline:2px solid var(--ac);outline-offset:2px}.blim img{display:block;max-width:100%;max-height:80vh;margin:0 auto;border-radius:10px}.blim figcaption{text-align:center;font-size:.86rem;color:var(--mu);margin-top:6px}
.bemb.bdoc{height:80vh;background:#fff;border:1px solid var(--bd)}
.bemb{width:100%;margin:0 auto 1.2em;border-radius:12px;overflow:hidden;background:var(--s1)}.bemb iframe{width:100%;height:100%;border:0;display:block}
.blk{display:flex;align-items:center;gap:12px;padding:10px 14px;margin:0 0 1.2em;border:1px solid var(--bd);border-radius:12px;background:var(--s1);color:var(--tx);text-decoration:none;transition:background .15s,border-color .15s}
.blk:hover{background:var(--s2);border-color:color-mix(in srgb,var(--ac) 40%,var(--bd))}.blk:focus-visible{outline:2px solid var(--ac);outline-offset:2px}
.blki{flex:none;width:38px;height:38px;border-radius:10px;display:grid;place-items:center;font-weight:800;color:#fff;background:linear-gradient(160deg,hsl(var(--h) 55% 52%),hsl(calc(var(--h) + 40) 55% 40%))}
.blkt{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.35}.blkt b{font-size:.95rem}.blkt small{color:var(--mu);font-size:.8rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.blkg{flex:none;color:var(--mu)}
.blcm{max-width:760px;margin:20px auto 0}
.bltgi{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:6px 8px;border:1px solid var(--bd);border-radius:10px;background:var(--s1);cursor:text}.bltgi input{flex:1 1 140px;border:0;background:transparent;padding:4px;min-width:0;box-shadow:none}.bltgi input:focus{outline:none}.bltgi:focus-within{outline:2px solid var(--ac);outline-offset:1px}
#b_tgl{display:contents}.bltgx{display:inline-flex;align-items:center;gap:4px}.bltgx button{all:unset;cursor:pointer;padding:0 2px;font-size:1rem;line-height:1;color:var(--mu)}.bltgx button:hover{color:var(--tx)}.bltgx button:focus-visible{outline:2px solid var(--ac)}
.bltb{flex-wrap:wrap;gap:6px}.bltsep{width:1px;height:22px;background:var(--bd);margin:0 2px}
.blembw{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 8px;padding:10px;background:var(--s1);border-radius:10px}.blembw input{flex:1 1 300px;min-width:0}.blembw small{flex-basis:100%}
.stf input#b_t.bltit{width:100%;font-size:1.6rem;font-weight:800;padding:10px 4px;border:0;border-bottom:2px solid var(--bd);background:transparent;border-radius:0;margin:4px 0 14px;color:var(--tx)}.stf input#b_t.bltit:focus{outline:none;box-shadow:none;border-bottom-color:var(--ac)}
/* Blog: danh sách */
.blhd{display:flex;align-items:flex-end;justify-content:space-between;gap:12px 20px;flex-wrap:wrap;margin-bottom:18px}.blhd h1{margin:0;font-family:var(--fd,inherit);font-size:clamp(1.6rem,3vw,2.1rem);font-weight:800}.blhd p{margin:4px 0 0;color:var(--mu);max-width:60ch}.blhd .acts{margin:0}
.bltool{display:flex;align-items:center;gap:10px 14px;flex-wrap:wrap;margin-bottom:22px}.blq{flex:0 1 320px;display:flex;align-items:center;gap:8px;padding:0 12px;background:var(--s1);border-radius:10px;border:1px solid transparent}.blq:focus-within{border-color:var(--ac)}.blq svg{width:18px;height:18px;color:var(--mu);flex:none}.blq input{flex:1;min-width:0;border:0;background:none;padding:10px 0;font:inherit;color:var(--tx);outline:none}
.bltool .bltags{flex:1 1 300px;display:flex;flex-wrap:nowrap;gap:6px;overflow-x:auto;scrollbar-width:none;padding:2px 0;-webkit-mask:linear-gradient(90deg,#000 92%,transparent);mask:linear-gradient(90deg,#000 92%,transparent)}.bltags::-webkit-scrollbar{display:none}.bltags:empty{display:none}.bltags .fc{flex:none;background:var(--s1)}.bltags .fc.on{background:var(--ac);color:var(--aci,#fff)}
.blgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:18px}
.blt{position:relative;display:flex;flex-direction:column;background:var(--s1);border-radius:16px;overflow:hidden;transition:transform .2s,box-shadow .2s}.blt:hover{transform:translateY(-3px);box-shadow:0 14px 30px -18px #000c}.blt:hover h3{color:var(--ac)}
.blca{position:absolute;inset:0;z-index:1;border-radius:inherit}.blca:focus-visible{outline:2px solid var(--ac);outline-offset:2px}
.bltv{position:relative;aspect-ratio:16/9;overflow:hidden;display:grid;place-items:center;background:linear-gradient(135deg,hsl(var(--h) 55% 46%),hsl(calc(var(--h) + 55) 60% 28%))}.bltv img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;transition:transform .4s}.blt:hover .bltv img{transform:scale(1.04)}
.bltvn{font-family:var(--fd,inherit);font-weight:800;font-size:1.6rem;color:#fff;opacity:.92;padding:0 18px;text-align:center;text-shadow:0 2px 12px #0005}.bltv img+.bltvn{display:none}
.blpin2{position:absolute;top:10px;left:10px;font-style:normal;font-size:.75rem;font-weight:700;padding:3px 9px;border-radius:999px;background:#000a;color:#fff;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.bltx{display:flex;flex-direction:column;gap:8px;padding:14px 16px 16px;flex:1;min-width:0}.bltx h3{margin:0;font-size:1.08rem;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;transition:color .15s}
.bltx p{margin:0;color:var(--mu);font-size:.9rem;line-height:1.55;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.bltx .blau{margin-top:auto;padding-top:4px}
.blt.big{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);margin-bottom:18px}.blt.big .bltv{aspect-ratio:auto;min-height:300px}.blt.big .bltx{padding:26px 28px;justify-content:center;gap:12px}.blt.big h3{font-size:clamp(1.35rem,2.4vw,1.85rem);-webkit-line-clamp:3;line-height:1.25}.blt.big p{-webkit-line-clamp:4;font-size:.98rem}.blt.big .bltvn{font-size:2.4rem}
.blt .bltg .pill{position:relative;z-index:2;font-size:.76rem;background:var(--bg)}
.blau{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:.84rem}.blau a{position:relative;z-index:2;display:inline-flex;align-items:center;gap:7px;color:var(--tx);font-weight:600}.blau a:hover span{color:var(--ac)}
.blr a.adcv{width:96px;height:60px;font-size:0}.blr .adwc em{max-width:12em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
/* Blog: trang đọc */
.blby{display:flex;align-items:center;gap:12px}.blbya{flex:none}.blby .avs{width:44px;height:44px;font-size:1.1rem}.blbyt{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.35}.blbyt>a{font-weight:700;color:var(--tx)}.blbyt>a:hover{color:var(--ac)}.blbyt>span{font-size:.86rem;color:var(--mu)}.blbyt i{font-style:normal;margin:0 6px}.blby .btn{flex:none}
.blp footer.blft{display:flex;flex-direction:column;flex-wrap:nowrap;gap:14px;margin-top:32px;padding:20px 0 0;border-top:1px solid var(--bd);color:var(--tx);font-size:1rem}.blfa{display:flex;gap:8px;flex-wrap:wrap}
.blmg{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:10px 12px;border-radius:12px;background:var(--s1)}.blmg>span{font-size:.82rem;color:var(--mu);font-weight:600;margin-right:6px}.blmg .btn{background:var(--bg)}.blmg .btn:hover{background:var(--s2)}.blmg .btn.dngb{margin-left:auto}
.blab{display:flex;align-items:center;gap:14px;padding:14px 16px;border-radius:14px;border:1px solid var(--bd);color:var(--tx);transition:border-color .15s}.blab:hover{border-color:var(--ac)}.blab .avs{width:52px;height:52px;font-size:1.3rem}.blab .blabt{flex:1;min-width:0;display:flex;flex-direction:column}.blab .avs{flex:none}.blab small{color:var(--mu);font-size:.8rem}.blab b{font-size:1.05rem}.blab em{font-style:normal;display:inline-flex;align-items:center;gap:4px;color:var(--ac);font-size:.88rem;font-weight:600}.blab em svg{width:16px;height:16px}
.blrel{margin-top:36px}.blrel h2{font-size:1.2rem;margin:0 0 14px}.blrel .blgrid{grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:14px}.blrel .bltx p{display:none}.blrel .blau .mu{width:100%}
.rd.novel.kdx{font-size:var(--fs,18px);line-height:var(--lh,1.9)}.rd.novel.kdx p{margin:0 0 1em}.rd.kdx span:not(.hl){color:inherit}.rd.kdx h2,.rd.kdx h3,.rd.kdx h4{font-family:inherit}.rd.kdx blockquote{background:color-mix(in srgb,currentColor 6%,transparent)}
.stceb{margin:14px 0 8px}.stcel{font-weight:600;margin-right:auto}.stce #c_gw{margin-bottom:10px}.stce .stgb{margin-bottom:10px}.stcen{font-size:.85rem;margin:8px 0 0}
.wed .wedg{display:grid;grid-template-columns:minmax(0,1fr) 320px;grid-template-areas:"i s" "r s";grid-template-rows:auto 1fr;gap:20px;align-items:start}
.wedi{grid-area:i;min-width:0}.weds{grid-area:s;position:sticky;top:76px;min-width:0}.wedr{grid-area:r;display:flex;flex-direction:column;gap:20px;min-width:0}
.wed .blsc{padding:20px 22px;border-radius:16px}.wed .blsc input:not([type=checkbox]):not([type=file]),.wed .blsc textarea,.wed .blsc select{background:var(--bg)}.wed .blsc .fc:not(.on){background:var(--bg)}
.wed .blsc>label:not(.blsw):not(.ck){margin-top:14px}.wed .blsc h3+label{margin-top:4px!important}.wed label small{font-weight:400;color:var(--mu);font-size:.78rem}
.wed .stchips{gap:7px;margin:2px 0 6px}.wed .fc{padding:6px 12px;border-radius:999px;border:1px solid var(--bd);font-weight:600;transition:background .15s,border-color .15s}.wed .fc:hover:not(.on){border-color:var(--ac)}
.wed .fc.on{background:var(--ac);color:var(--aci,#fff);border-color:var(--ac)}.wed .fc.on::before{content:"✓ ";font-weight:800}
.wed .stgadd{margin-top:10px}.wed textarea#w_s{min-height:150px;resize:vertical;line-height:1.6}
.wedcv{display:grid;grid-template-columns:96px minmax(0,1fr);gap:14px;align-items:center;padding-bottom:16px;margin-bottom:2px;border-bottom:1px solid var(--bd)}
.wed .stcv{width:96px;max-width:none;margin:0!important;border-radius:10px;border-width:1.5px;gap:4px;padding:6px;font-size:.78rem}.wed .stcv svg{width:20px;height:20px;display:block;margin:0 auto 4px}
.wedcvt{display:flex;flex-direction:column;gap:4px;align-items:flex-start;min-width:0}.wedcvt b{font-size:.95rem}.wedcvt small{color:var(--mu);font-size:.8rem;line-height:1.45}.wed .wedcvt .btn{margin:6px 0 0!important;background:var(--bg);cursor:pointer;font-weight:600!important}
.wed .wedp label.blsw.wedsw{margin:18px 0 14px;align-items:center}.wed .blswt{background:color-mix(in srgb,var(--tx) 22%,transparent)}.wed .stf label.ck.wedok,.wed label.ck.wedok{align-items:flex-start}.wed .wedok{display:flex;align-items:flex-start;gap:8px}.wed .wedok input{margin-top:3px;flex:none}.wedsw>span:last-child b{font-size:.92rem}.wedsw>span:last-child small{color:var(--mu);font-size:.8rem}
.wed .wedok{font-size:.85rem;line-height:1.5;margin:0 0 10px}.wed .blpa{margin-top:6px}.wed .aerr:empty{display:none}
.wedh{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px}.wedh h3{margin:0!important;font-size:1.05rem!important}.wedh h3 small{font-size:.8rem;padding:1px 8px;border-radius:999px;background:var(--bg);color:var(--mu)}.wedh .btn{margin:0}
.wed .stl{gap:8px}.wed .stli{background:var(--bg);border-radius:10px;padding:10px 12px}.wed .stli .btn{background:var(--s1)}.wed .stvd{margin-top:12px;background:var(--bg);border-radius:10px}
.stvgs{display:grid;gap:10px}.stvg{border-radius:12px;background:color-mix(in srgb,var(--bg) 55%,transparent);border:1px solid var(--bd)}.stvg>summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:12px}.stvg>summary::-webkit-details-marker{display:none}
.stvg>summary::before{content:"";width:8px;height:8px;border-right:2px solid var(--mu);border-bottom:2px solid var(--mu);transform:rotate(-45deg);transition:transform .2s;flex:none;margin:0 2px}.stvg[open]>summary::before{transform:rotate(45deg)}
.stvg>summary:hover{background:var(--s1)}.stvg>summary:focus-visible{outline:2px solid var(--ac);outline-offset:-2px}.stvgt{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1}.stvgt b{font-size:1rem;color:var(--ac)}.stvg.nov .stvgt b{color:var(--tx)}.stvgt small{color:var(--mu);font-size:.8rem}
.stvga,.stvgm{display:flex;gap:6px;flex:none}.stvga .btn,.stvgm .btn{background:var(--s1)}.stvgm .btn{min-width:38px;justify-content:center}.stvth{width:32px;height:46px;object-fit:cover;border-radius:4px;flex:none;background:var(--s2)}.stvth[hidden]{display:none}.stvga .stvcb{min-width:68px;justify-content:center}.stvc>div{align-items:center}.stvc img{width:56px;height:80px;object-fit:cover;border-radius:6px;background:var(--s2)}.stvgs.tim .stvgm{display:none}@media(max-width:600px){.stvgm .btn{min-width:40px;min-height:40px}}.stvgs[aria-busy]{opacity:.6;pointer-events:none}.stvg.vua{border-color:var(--ac)}.stvg>.stl{padding:0 10px 10px}.stvh{margin:0 14px 10px;font-size:.84rem;color:var(--mu)}
.stvr{display:flex;flex-direction:column;gap:6px;padding:10px 14px;margin:0 10px 8px;border-radius:10px;background:var(--s1);border:1px dashed var(--ac)}.stvr label{font-size:.85rem;font-weight:600}.stvr>div{display:flex;gap:8px;flex-wrap:wrap}.stvr input{flex:1;min-width:180px}.stvr small{font-size:.78rem}
.stl>.stvr{margin:0}
.wqb{display:flex;align-items:center;gap:6px 14px;flex-wrap:wrap;margin:0 0 12px}.stf div.wqb input[type=search]{flex:1 1 240px;width:auto;min-width:0;margin:0;background:var(--bg)}.wqb span{color:var(--mu);font-size:.88rem}.wqb span:empty{display:none}.wedc :is(.stli,.stvg)[hidden]{display:none}
.stcehr{display:flex;align-items:center;gap:12px;flex:none}.stf .stceh .btn,.stf .sh #c_fd{margin:0;gap:6px;white-space:nowrap}#c_fd .i{width:16px;height:16px}.stcfd{margin:0 0 14px;padding:10px;border:1px solid var(--bd);border-radius:12px;background:var(--s1)}.stcfd[hidden]{display:none}.stf div.stcfd input[type=search]{margin:0 0 8px;background:var(--bg);border-color:var(--bd)}.stf div.stcfd input[type=search]:focus{border-color:var(--ac)}.stcfd>div{position:relative;max-height:min(46vh,400px);overflow:auto;overscroll-behavior:contain}
.stcfd a{display:grid;grid-template-columns:42px minmax(0,1fr) auto;align-items:center;gap:10px;min-height:44px;padding:6px 10px;border-radius:9px;color:var(--tx)}.stcfd a:hover{background:var(--s2)}.stcfd a:focus-visible{outline:2px solid var(--ac);outline-offset:-2px}.stcfd a[aria-current]{background:color-mix(in srgb,var(--ac) 14%,var(--bg));font-weight:700}.stcfd i{font-style:normal;color:var(--mu);font-size:.86rem;text-align:right;font-variant-numeric:tabular-nums}.stcfd span{overflow-wrap:anywhere}.stcfd small{display:flex;align-items:center;gap:8px;color:var(--mu);font-size:.82rem;font-weight:400}.stcfd p{margin:6px 10px}
.wedc>.wedh>.btn.sm:not(.pri){margin-left:auto;margin-right:8px}.soa{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}.sook{color:#1f8a5b;font-weight:600;margin:8px 0}.sol{list-style:none;margin:8px 0;padding:0;max-height:420px;overflow:auto;display:grid;gap:4px;border:1px solid var(--bd);border-radius:10px;padding:6px}.sol li{display:flex;align-items:center;gap:10px;padding:6px 10px;border-radius:8px;font-size:.9rem}.sol li span:nth-child(2){flex:1;min-width:0}.sol li.mv{background:color-mix(in srgb,var(--ac) 10%,transparent)}.sol li small{color:var(--ac);font-size:.78rem;white-space:nowrap}
@media(prefers-reduced-motion:reduce){.stvg>summary::before{transition:none}}
@media(max-width:600px){.wed .stvg .stli{grid-template-columns:40px repeat(5,auto) 1fr}.wed .stvg.nov .stli{grid-template-columns:40px repeat(6,auto) 1fr}.wed .stvg.nov .stli .btn[disabled]{display:none}.wed .stvg .stli .btn{white-space:nowrap}.stvg>.stl{padding:0 6px 6px}.stvg>summary{flex-wrap:wrap}.stvga{width:100%;padding-left:20px}.stvga .btn{flex:1;justify-content:center}}
.wed #w_ill>p.mu{margin:0 0 4px;font-size:.88rem;line-height:1.6}
.weddz{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:14px 18px;border-radius:14px;border:1px dashed color-mix(in srgb,#e5484d 45%,transparent)}.weddz span{display:flex;flex-direction:column;gap:2px}.weddz b{font-size:.92rem}.weddz small{color:var(--mu);font-size:.82rem}.weddz .btn{margin:0}
.wed .wedg.new{grid-template-areas:"i s";grid-template-rows:auto}
@media(max-width:980px){.wed .wedg,.wed .wedg.new{grid-template-columns:minmax(0,1fr);grid-template-areas:"i" "s" "r";grid-template-rows:auto}.weds{position:static}}
.wedt{margin:0 0 18px;width:max-content}.wedt button{display:inline-flex;align-items:center;gap:6px;font-size:.95rem;padding:7px 16px}.wedt .libn{margin:0}
.wed .wedg[data-tab]{grid-template-rows:auto}.wed .wedg[data-tab=ch],.wed .wedg[data-tab=tool]{grid-template-columns:minmax(0,1fr);grid-template-areas:"r"}
.wedg[data-tab=ch]>.wedi,.wedg[data-tab=ch]>.weds,.wedg[data-tab=tool]>.wedi,.wedg[data-tab=tool]>.weds,.wedg[data-tab=info]>.wedr,.wedg[data-tab=ch] .wedr>:not(.wedc),.wedg[data-tab=tool] .wedr>.wedc{display:none}
.wedtl .stvd:first-of-type{margin-top:0}.wedi .weddz{margin-top:22px}
@media(max-width:600px){.wedt{width:100%}.wedt button{flex:1;justify-content:center;padding:7px 8px;font-size:.88rem}}
@media(max-width:600px){.wed .blsc{padding:16px}.wedh{flex-wrap:wrap}.wed .stli{display:grid;grid-template-columns:40px repeat(4,auto) 1fr;gap:8px 6px;align-items:center}.wed .stli .stb{grid-column:2/-1}.wed .stli>:nth-child(3){grid-column-start:2}}
.kcr{position:fixed;inset:0;z-index:1000;display:grid;place-items:center;padding:14px;background:color-mix(in srgb,#000 62%,transparent)}body.kcron{overflow:hidden}
.kcrp{width:min(560px,100%);max-height:calc(100dvh - 28px);overflow:auto;background:var(--bg);color:var(--tx);border:1px solid var(--bd);border-radius:18px;padding:18px;box-shadow:0 30px 70px -20px #000b;display:flex;flex-direction:column;gap:12px}
.kcrh{display:flex;flex-direction:column;gap:2px}.kcrh b{font-size:1.08rem}.kcrh small{color:var(--mu);font-size:.84rem}
.kcrs{position:relative;display:grid;place-items:center;background:repeating-conic-gradient(var(--s1) 0 25%,var(--s2) 0 50%) 0 0/18px 18px;border-radius:12px;padding:10px;overflow:hidden}
.kcrc{display:block;border-radius:6px;cursor:grab;touch-action:none;box-shadow:0 0 0 2px #fff,0 8px 30px #0006;outline:none}.kcrc:active{cursor:grabbing}.kcrc:focus-visible{box-shadow:0 0 0 3px var(--ac)}
.kcrm{position:absolute;pointer-events:none;inset:0;margin:auto;border-radius:50%;box-shadow:0 0 0 9999px #0006}
.kcrz{display:flex;align-items:center;gap:10px}.kcrz input{flex:1;accent-color:var(--ac)}.kcrz button{width:34px;height:34px;border-radius:50%;border:1px solid var(--bd);background:var(--s1);color:var(--tx);font-size:1.15rem;cursor:pointer;flex:none}
.kcrq{display:flex;flex-wrap:wrap;gap:8px}.kcrq .btn{margin:0;background:var(--s1)}.kcra{display:grid;grid-template-columns:1fr 1fr;gap:8px}.kcra .btn{margin:0;justify-content:center}
.wedcvb{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.wed .wedcvt .wedcvb .btn{margin:0!important}
.ktl{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0 0 8px}.ktl .btn{margin:0;background:var(--s1)}.ktl .btn[aria-expanded=true]{border-color:var(--ac);color:var(--ac)}.ktm{font-size:.84rem;color:var(--mu)}.ktu{font-size:.84rem}
.ktp{background:var(--s1);border-radius:12px;padding:12px 14px;margin:0 0 10px}.ktrg{display:grid;grid-template-columns:1fr 1fr;gap:8px}.stf .ktp input:not([type=checkbox]){margin:0;background:var(--bg)}
.ktro{display:flex;flex-wrap:wrap;align-items:center;gap:6px 16px;margin:8px 0}.stf .ktro label.ck{margin:0;font-size:.86rem}.ktra{display:flex;flex-wrap:wrap;gap:6px}.ktra .btn{margin:0}.ktra .btn:not(.pri){background:var(--bg)}
.ktvh{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:8px}.ktvh b{margin-right:auto;font-size:.95rem}.ktvh .btn{margin:0}.ktvh .btn:not(.pri){background:var(--bg)}
.ktvl{display:flex;flex-direction:column;gap:6px;max-height:420px;overflow:auto;padding-right:4px}.ktvi{background:var(--bg);border-radius:10px;padding:8px 10px}
.ktvc2{all:unset;display:block;cursor:pointer;font-size:.9rem;line-height:1.55;overflow-wrap:anywhere}.ktvc2 mark{background:color-mix(in srgb,#e5484d 22%,transparent);color:inherit;border-radius:3px;padding:0 2px;text-decoration:underline wavy #e5484d 1px;text-underline-offset:3px}.ktvc2:focus-visible{outline:2px solid var(--ac);border-radius:4px}
.ktvb{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 10px;margin-top:4px}.ktvb small{color:var(--mu);font-size:.8rem}.ktvb span{display:flex;flex-wrap:wrap;align-items:center;gap:6px}.ktvb .btn{margin:0;padding:3px 10px;font-weight:700;background:var(--s1)}.ktvb .lnk{font-size:.8rem}
@media(max-width:600px){.ktrg{grid-template-columns:1fr}}
.shbp.trg{width:min(560px,calc(100vw - 32px));max-height:calc(100dvh - 32px);display:flex;flex-direction:column}.trgq{background:var(--s1);color:var(--tx);border:1px solid var(--bd);border-radius:10px;padding:0 12px;height:40px;font:inherit;box-sizing:border-box}.trgn{font-size:.86rem;line-height:1.55;margin:8px 0 10px}.trgq{width:100%;margin:0 0 8px}
.trgl{flex:1 1 auto;min-height:120px;max-height:min(52dvh,420px);overflow:auto;display:flex;flex-direction:column;gap:4px;padding-right:4px}
.trgi{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:10px;background:var(--s1);cursor:pointer}.trgi:hover{background:var(--s2)}.trgi[hidden]{display:none}.trgi input{flex:none;width:18px;height:18px;accent-color:var(--ac)}
.trgi span{display:flex;flex-direction:column;min-width:0}.trgi b{font-size:.92rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.trgi small{color:var(--mu);font-size:.78rem}
.trga{display:flex;align-items:center;gap:8px;margin-top:12px}.trga .trgc{margin-right:auto;font-size:.85rem}.trga .btn{margin:0}

.blgdn{display:flex;align-items:flex-start;gap:8px;margin:0 0 18px;padding:9px 12px;border-radius:10px;background:var(--s1);color:var(--mu);font-size:.85rem;line-height:1.5}.blgdn svg{width:17px;height:17px;flex:none;margin-top:1px;color:#1a73e8}.blgdn .lnk{font-size:.85rem;margin-left:4px}
#b_gdlw{margin-top:14px;padding-top:12px;border-top:1px solid var(--bd)}.stf label.gdsw{margin-bottom:6px}.gdnote{font-size:.8rem!important;margin:0!important}
/* Blog: trang viết */
.ble{max-width:1240px}.bleg{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:22px;align-items:start}.blem{min-width:0}.bles{display:flex;flex-direction:column;gap:14px}
.blsc{background:var(--s1);border-radius:14px;padding:16px}.blsc h3{margin:0 0 10px;font-size:.95rem;display:flex;align-items:baseline;gap:8px}.blsc h3 small{font-weight:500;color:var(--mu);font-size:.78rem}.blsc h3 label{margin:0;font:inherit}.blsc>p.mu{margin:0 0 10px;font-size:.86rem;line-height:1.5}.blsc>small.mu{display:block;margin-top:8px;font-size:.8rem}
.blpub{border:1px solid color-mix(in srgb,var(--ac) 30%,transparent)}.blpa{display:grid;grid-template-columns:1fr 1fr;gap:8px}.blpa .btn{justify-content:center;margin:0}.blpub .aerr:empty{display:none}.blpub .stas{display:block;margin-top:10px;font-size:.78rem;color:var(--mu);line-height:1.45}
.stf label.blsw{display:flex;align-items:flex-start;gap:12px;margin:0 0 14px;cursor:pointer;font-weight:400;font-size:.92rem;position:relative}.blsw input{position:absolute;opacity:0;width:1px;height:1px}.blswt{flex:none;width:40px;height:24px;border-radius:12px;background:var(--s2);position:relative;transition:background .2s;margin-top:1px}.blswt::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 3px #0005;transition:transform .2s}
.blsw input:checked+.blswt{background:var(--ac)}.blsw input:checked+.blswt::after{transform:translateX(16px)}.blsw input:focus-visible+.blswt{outline:2px solid var(--ac);outline-offset:2px}.blsw>span:last-child{display:flex;flex-direction:column}.blsw small{color:var(--mu);font-size:.8rem}
.blcvd{position:relative;display:block;aspect-ratio:16/9;border-radius:10px;overflow:hidden;cursor:pointer;background:var(--bg);border:1px dashed var(--bd)}.blcvd:hover,.blcvd:focus-visible{border-color:var(--ac);outline:none}.blcvd img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.blcvph{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;color:var(--mu);font-size:.86rem;text-align:center;padding:8px}.blcvph svg{width:26px;height:26px}.blcvph>span{display:flex;flex-direction:column}.blcvph small{font-size:.74rem}#b_cvp:not([hidden])+.blcvph{display:none}
.blcva{margin:10px 0 0!important;gap:6px}.blsc .bltgi{background:var(--bg);border-color:transparent}.stf .blsc .bltgi input:not([type=checkbox]){background:none;border:0;padding:4px;width:auto}.blsc .btn:not(.pri){background:var(--bg)}.blsc .btn:not(.pri):hover{background:var(--s2)}
.stf input#b_t.bltit{margin-top:0}
.blpa.one{grid-template-columns:1fr}.stf .blsc h3+label{margin-top:0}.blsc>p.mu+.aerr:empty{display:none}.blsc .ck{font-size:.88rem}.wdz{border:1px solid color-mix(in srgb,#e5484d 30%,transparent)}.pfq{margin:0!important;gap:6px}
.blem{display:flex;flex-direction:column;gap:14px}.blem>.blsc{padding:18px 20px}.ble .stcv{width:100%;max-width:220px;margin:0 auto}.ble .blsc .stchips{margin-bottom:4px}
.pf-status{display:block;margin:0 0 8px;color:var(--mu);font-size:.82rem}
@media(max-width:760px){.pfe .blpub{position:sticky;bottom:calc(64px + env(safe-area-inset-bottom));z-index:12;box-shadow:0 6px 28px #0005;border:1px solid var(--ac)}.pfe .blpub .btn{min-height:44px}.pfe .blpub p.mu{display:none}.pfe .blem>.blsc{padding:14px}.pfe .pfh{max-width:100%}.pfe .pfl{grid-template-columns:minmax(88px,110px) minmax(0,1fr) 38px}.pfe .pfl input{min-width:0}.pfe .pfx{gap:8px}}
.pfe .pfm .pfh{margin:2px 0 62px}.pfe .pfm .pfx{margin-bottom:0}.pfe #pf_ls{margin-bottom:6px}.pfe .blsc textarea{resize:vertical}
.ble .blsc input:not([type=checkbox]):not([type=file]):not([type=radio]),.ble .blsc textarea,.ble .blsc select{background:var(--bg)}.ble .blsc input:focus,.ble .blsc textarea:focus{background:var(--bg)}.ble .blsc .fc:not(.on){background:var(--bg)}.stli .btn{background:var(--bg)}.stli .btn:hover{background:var(--s2)}
@media(max-width:980px){.bles .blpub{order:-1}}
@media(max-width:980px){.bleg{grid-template-columns:minmax(0,1fr)}.bles{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));align-items:start}.blpub{grid-column:1/-1}}
@media(max-width:760px){.blt.big{grid-template-columns:minmax(0,1fr)}.blt.big .bltv{min-height:0;aspect-ratio:16/9}.blt.big .bltx{padding:16px}.blgrid{grid-template-columns:minmax(0,1fr);gap:14px}.blrel .blgrid{grid-template-columns:minmax(0,1fr)}.blq{flex:1 1 100%}.bltool .bltags{flex-basis:100%}.blw .blgrid .blt{display:grid;grid-template-columns:112px minmax(0,1fr)}.blw .blgrid .bltv{aspect-ratio:auto;min-height:100%}.blw .blgrid .bltvn{font-size:.95rem;padding:0 8px}.blw .blgrid .bltx{padding:12px 14px;gap:6px}.blw .blgrid .bltx p{display:none}.blw .blgrid .bltx h3{font-size:1rem}.blw .blgrid .bltg .pill:nth-child(n+2){display:none}.blt:hover{transform:none}
.blr{grid-template-columns:84px minmax(0,1fr)}.blr a.adcv{width:84px;height:54px}
.blp{margin-top:12px}.blbody{font-size:1rem}.blby .btn span,.blby .btn{font-size:0;gap:0;padding:8px}.blby .btn svg{width:18px;height:18px}.blmg .btn.dngb{margin-left:0}}
.ked{position:relative;border:1px solid var(--bd);border-radius:14px;background:var(--s1);margin:6px 0 12px}
.ktb{position:sticky;top:var(--top,56px);z-index:6;display:flex;flex-wrap:wrap;align-items:center;gap:2px;padding:6px 8px;background:var(--s1);border-bottom:1px solid var(--bd);border-radius:14px 14px 0 0}
.ktb button{all:unset;box-sizing:border-box;width:32px;height:32px;display:inline-grid;place-items:center;border-radius:7px;color:var(--tx);cursor:pointer;position:relative}
.ktb button:hover{background:var(--s2)}.ktb button.on{background:color-mix(in srgb,var(--ac) 18%,transparent);color:var(--ac)}.ktb button:focus-visible{outline:2px solid var(--ac);outline-offset:1px}
.ktb .i{width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.ked .ktb select{width:auto;min-height:0;height:32px;padding:0 26px 0 8px;font-size:.86rem;border-radius:7px;border:0;background-color:transparent;color:var(--tx);cursor:pointer}.ked .ktb select:hover{background-color:var(--s2)}
.ked .ktb select[data-k=blk]{width:158px}.ked .ktb select[data-k=fs]{width:104px}
.ksep{width:1px;height:20px;background:var(--bd);margin:0 4px}.kfill{flex:1}
.kcol .kbar{position:absolute;left:7px;right:7px;bottom:5px;height:3px;border-radius:2px;background:var(--c)}
.kpop{position:absolute;z-index:8;background:var(--bg);border:1px solid var(--bd);border-radius:12px;box-shadow:0 10px 30px rgb(0 0 0/.22);padding:10px}
.kcp{display:flex;flex-direction:column;gap:8px;width:250px}.kcg{display:grid;grid-template-columns:repeat(10,1fr);gap:4px}
.kedsw{all:unset;cursor:pointer;aspect-ratio:1;border-radius:50%;background:var(--c);box-shadow:inset 0 0 0 1px rgb(0 0 0/.15)}.kedsw:hover{transform:scale(1.18)}.kedsw:focus-visible{outline:2px solid var(--ac);outline-offset:1px}
.kcdef{all:unset;cursor:pointer;font-size:.86rem;padding:6px 8px;border-radius:7px}.kcdef:hover{background:var(--s2)}
.kcc{display:flex;align-items:center;gap:8px;font-size:.84rem;color:var(--mu)}.stf .ked .kcc input[type=color]{width:44px;height:28px;padding:0;border:0;background:none;cursor:pointer}
.klp{display:flex;flex-wrap:wrap;gap:6px;align-items:center;width:min(420px,80vw)}.ked .klp input{flex:1 1 220px;min-width:0}.kph{flex-basis:100%;color:var(--mu);font-size:.8rem}
.kbtn{all:unset;cursor:pointer;padding:6px 12px;border-radius:8px;background:var(--s2);font-size:.86rem;font-weight:600}.kbtn.pri{background:var(--ac);color:var(--aci,#fff)}
.kpage{position:relative;padding:28px 20px;background:color-mix(in srgb,var(--s2) 55%,var(--s1));border-radius:0 0 0 0}
/* Ô viết. Đừng đặt trùng tên lớp với css/translator.css: tệp đó nạp ở mọi trang (.kdoc là khung đọc cả bộ, js/doc-bo.js) */
.kwrite{max-width:780px;min-height:62vh;margin:0 auto;background:var(--bg);padding:52px 60px;border-radius:4px;box-shadow:0 1px 3px rgb(0 0 0/.12),0 0 0 1px var(--bd);outline:none;caret-color:var(--ac)}
.kwrite.kempty::before{content:attr(data-ph);position:absolute;color:var(--mu);pointer-events:none}
.kwrite.drop{box-shadow:0 0 0 3px var(--ac)}
.kfoot{display:flex;gap:14px;justify-content:space-between;flex-wrap:wrap;padding:8px 12px;font-size:.8rem;color:var(--mu);border-top:1px solid var(--bd)}
.kemb{display:block;margin:0 0 1em;padding:12px 14px;border:1px dashed color-mix(in srgb,var(--ac) 50%,var(--bd));border-radius:10px;background:var(--s1);user-select:none}
.kemt{display:flex;align-items:center;gap:10px;min-width:0}.kemt .i{width:22px;height:22px;stroke:var(--ac);fill:none;stroke-width:2;flex:none}.kemt b{flex:none}.kemt small{color:var(--mu);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.kwrite figure.kimg{cursor:pointer}.kwrite figure.kimg.sel img{outline:3px solid var(--ac);outline-offset:2px}
.kwrite figure:is(.kup,.kerr){position:relative}.kwrite figure:is(.kup,.kerr) img{opacity:.55}
.kwrite figure:is(.kup,.kerr)::after{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);max-width:calc(100% - 16px);padding:6px 14px;border-radius:999px;background:#15131fe6;color:#fff;font-size:.86rem;font-weight:600;line-height:1.4;text-align:center}
.kwrite figure.kup::after{content:"Đang tải ảnh lên..."}.kwrite figure.kerr::after{content:"Chưa tải lên được, bấm để tải lại";background:#b3261e}
.kimgbar{position:absolute;z-index:7;display:flex;gap:2px;padding:4px;background:var(--bg);border:1px solid var(--bd);border-radius:10px;box-shadow:0 8px 20px rgb(0 0 0/.2)}
.kimgbar button{all:unset;cursor:pointer;padding:5px 10px;border-radius:7px;font-size:.84rem;font-weight:600}.kimgbar button:hover{background:var(--s2)}.kimgbar .dng{color:var(--err,#d93636)}
.ked.kfull{position:fixed;inset:0;z-index:96;margin:0;border-radius:0;display:flex;flex-direction:column}.ked.kfull .ktb{position:static;border-radius:0}.ked.kfull .kpage{flex:1;overflow:auto}.ked.kfull .kfoot{border-radius:0}
.kdx{font-size:1.06rem;line-height:1.8;overflow-wrap:anywhere}
.kdx p{margin:0 0 .9em}.kdx h2{font-size:1.5rem;margin:1.4em 0 .5em;line-height:1.3}.kdx h3{font-size:1.25rem;margin:1.3em 0 .45em}.kdx h4{font-size:1.08rem;margin:1.2em 0 .4em}
.kdx>:first-child{margin-top:0}
.kdx blockquote{margin:0 0 1em;padding:10px 16px;border-left:3px solid #8b6cff;background:var(--s1);border-radius:0 10px 10px 0}
.kdx ul,.kdx ol{margin:0 0 1em;padding-left:1.6em}.kdx li{margin:.2em 0}.kdx li>ul,.kdx li>ol{margin:.2em 0}
.kdx hr{border:0;border-top:1px solid var(--bd);margin:1.6em 0}.kdx a{color:var(--ac);text-decoration:underline;text-underline-offset:2px}
.kdx figure.kimg{margin:0 auto 1.2em;text-align:center}.kdx figure.kimg img{max-width:100%;height:auto;border-radius:8px;display:block;margin:0 auto}.kdx figure.kimg figcaption{font-size:.86rem;color:var(--mu);margin-top:6px;outline:none}
.kdx figure.w-s{max-width:40%}.kdx figure.w-m{max-width:68%}.kdx img{max-width:100%;height:auto;border-radius:6px;vertical-align:middle}.kdx img.w-s{max-width:40%}.kdx img.w-m{max-width:68%}.kdx p>img:only-child{display:inline-block}
.kdx img.kz{cursor:zoom-in}
.kdx .fs-s{font-size:.85em}.kdx .fs-l{font-size:1.25em}.kdx .fs-xl{font-size:1.6em;line-height:1.35}.kdx .fs-xxl{font-size:2.1em;line-height:1.25}
.kdx .ind-1{margin-left:2em}.kdx .ind-2{margin-left:4em}.kdx .ind-3{margin-left:6em}.kdx .ind-4{margin-left:8em}
.kdx span.hl{color:#16141f;border-radius:2px;padding:0 1px;box-decoration-break:clone;-webkit-box-decoration-break:clone}
.kdx table{border-collapse:collapse;margin:0 0 1.2em;width:100%;display:block;overflow-x:auto}.kdx td,.kdx th{border:1px solid var(--bd);padding:6px 10px;vertical-align:top}.kdx th{background:var(--s1)}
.kdx sub,.kdx sup{font-size:.75em}
@media (max-width:700px){.blmeta{grid-template-columns:1fr}.kpage{padding:10px 6px}.kwrite{padding:22px 16px;min-height:55vh}.ked .ktb select[data-k=blk]{width:130px}.stf input#b_t.bltit{font-size:1.3rem}.ked .ktb{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:thin}.ked .ktb button,.ked .ktb select{flex:none}.kdx .ind-3,.kdx .ind-4{margin-left:4em}.kdx figure.w-s{max-width:60%}}
.modhelp{background:var(--s1);border-radius:12px;padding:10px 14px;margin:0 0 16px;font-size:.92rem}.modhelp summary{cursor:pointer;font-weight:700}.modhelp ul{margin:8px 0 2px;padding-left:1.2em;display:flex;flex-direction:column;gap:6px;line-height:1.55}
@media (prefers-reduced-motion:reduce){.sdr,.sdc{animation:none;stroke-dashoffset:0}.sdbadge i{display:none}.stgbb i{transition:none}}
@media (max-width:600px){.stdone .sdst{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.stdone .sdst>div{padding:10px}.stdone .sdst b{font-size:1.25rem}.stdone .sdst small{font-size:.74rem}.stdone{padding:26px 14px 20px;margin-top:14px}.sdac .btn{flex:1 1 100%;justify-content:center}.sdst b{font-size:1.45rem}}
`; document.head.appendChild(st2) }
  /* ---------- Giao diện riêng ---------- */
  const css = document.createElement("style");
  css.textContent = `.avs{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;color:#fff;font-weight:800;font-size:.9rem;background:linear-gradient(160deg,hsl(var(--h) 55% 50%),hsl(calc(var(--h) + 50) 55% 32%))}
.m18{left:auto;right:6px;background:#d93636}
.mu.sm{font-size:.82rem;margin:0 0 6px}

.acbulk{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px 12px;border-radius:10px;background:var(--s1);margin-bottom:10px}.acbulk span{margin-right:auto;font-size:.88rem;color:var(--mu)}.acsel{width:auto;flex:none;margin:0 4px 0 0;accent-color:var(--ac)}
.htg span.hst{background:var(--ac);color:#fff}
.stmodg{max-width:640px;border:1px solid var(--bd);border-radius:12px;padding:22px 24px;background:var(--s1)}.stmodg h2{margin:0 0 8px}.stmodg ol{padding-left:20px;line-height:1.7}.stmodg code{background:var(--bg);padding:1px 6px;border-radius:4px;font-size:.85em}
#c_rvb.on{background:var(--ac);color:var(--aci,#fff)}#c_rvw{margin:12px 0}.sttb{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;margin:0 0 8px}.sttb small{color:var(--mu);font-size:.82rem}.sttb code{font-size:.8rem;background:var(--s1);padding:0 4px;border-radius:3px}
.stbig.drop{outline:2px dashed var(--ac);outline-offset:2px}
.stims{margin-top:10px;background:var(--s1);border-radius:8px;padding:10px 12px}.stims>b{display:block;font-size:.85rem;margin-bottom:8px}.stims>div{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px}
.stim{position:relative;flex:none}.stim button{border:0;padding:0;background:none;cursor:pointer;display:block}.stim img{display:block;height:84px;width:auto;max-width:120px;object-fit:cover;border-radius:4px}
.stim .x{position:absolute;top:3px;right:3px;width:22px;height:22px;border-radius:50%;background:#000000b0;color:#fff;font-size:.7rem;display:grid;place-items:center}.stim .x:hover{background:#d93636}
.stbadimg{color:#d93636;font-size:.9rem;border-left:3px solid #d93636;padding-left:10px}
.stg2b{display:grid;grid-template-columns:minmax(0,1fr) 220px;gap:0 14px}.stg4{display:grid;grid-template-columns:minmax(0,1.4fr) repeat(2,minmax(0,1fr)) auto;gap:0 12px;align-items:end}.stg4.stil2{grid-template-columns:minmax(0,1fr) auto}.stg4 .btn{margin-bottom:1px}
.stvd{margin-top:14px;background:var(--s1);border-radius:8px;padding:10px 14px}.stvd summary{cursor:pointer;font-weight:500}.stvd input{background:var(--bg)}
em.vtag{font-style:normal;font-size:.75rem;background:var(--acs);color:var(--ac);padding:1px 7px;border-radius:4px;margin-right:6px}
.stil{border:1px solid var(--bd);border-radius:8px;padding:10px 12px;margin-top:12px}.stilh{display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;margin-bottom:8px}.stilh small{color:var(--mu);flex:1}
.stth{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px}.stth img{height:110px;width:auto;border-radius:4px;flex:none}
@media(max-width:700px){.stg2b,.stg4,.stg4.stil2{grid-template-columns:minmax(0,1fr)}.stg4 .btn{margin-top:12px}}.m18p{background:#d93636;color:#fff}
.stgate{max-width:560px;margin:60px auto;text-align:center}.stgate .acts{justify-content:center}
.stf label{display:block;margin:14px 0 5px;font-weight:600;font-size:.9rem}.stf label small{font-weight:400;color:var(--mu)}
.stf input:not([type=checkbox]):not([type=file]),.stf textarea,.stf select{width:100%;font:inherit;color:var(--tx);background:var(--s1);border:1px solid transparent;border-radius:6px;padding:9px 12px;outline:none}
.stf input:focus,.stf textarea:focus,.stf select:focus{border-color:var(--ac);background:var(--bg)}
.stf textarea{resize:vertical;line-height:1.6}.stf .stbig{min-height:55vh;font-size:16px;line-height:1.8}
.stf .ck{display:flex;align-items:center;gap:8px;font-weight:500}.stf .ck input{accent-color:var(--ac)}
.authw{display:grid;place-items:center;padding:40px 0}.authc{width:min(420px,100%);border:1px solid var(--bd);border-radius:12px;padding:26px}.authc h2{margin:0 0 4px}
.btn.wide{width:100%;justify-content:center;margin-top:16px}.aerr{color:#d93636;font-size:.9rem;margin:10px 0 0;min-height:1px}
.alinks{display:flex;justify-content:space-between;gap:10px;margin-top:16px;font-size:.9rem}.alinks a{color:var(--ac);font-weight:600}
.stl{display:flex;flex-direction:column;gap:6px}.stli{display:flex;align-items:center;gap:10px;padding:10px;background:var(--s1);border-radius:6px}.stli.col{flex-wrap:wrap}.stli .th{width:40px}
.stb{flex:1;min-width:0;display:flex;flex-direction:column}.stb b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.stb small{color:var(--mu);font-size:.82rem}
.stn{color:var(--mu);width:24px;text-align:right;font-size:.85rem}.stnb{background:none;border:1px dashed var(--bd);border-radius:6px;padding:2px 4px;min-width:30px;width:auto;cursor:pointer;font:inherit;font-size:.85rem;color:var(--mu);text-align:center}.stnb:hover,.stnb:focus-visible{border-color:var(--ac);color:var(--ac);outline:none}.stli input.stni.stni.stni:not([type=checkbox]){width:64px;min-width:0;flex:none;padding:3px 6px;font-size:.85rem;margin:0;text-align:center;border:1px solid var(--ac);background:var(--bg)}@media(max-width:600px){.stli input.stni.stni.stni:not([type=checkbox]){width:100%;padding:3px 2px}.wed .stli .stnb{min-width:0;width:100%;padding:2px 0}}.btn.sm{padding:5px 11px;font-size:.85rem}.btn.dngb{color:#d93636}.btn.dngb:hover{background:#d93636;color:#fff}
em.okb,em.drf,em.bad{font-style:normal;font-weight:700;font-size:.75rem;padding:1px 7px;border-radius:4px;margin-right:4px}em.okb{background:#04a74b22;color:#04a74b}em.drf{background:var(--s2);color:var(--mu)}em.bad{background:#d9363622;color:#d93636}
.stwarn{background:#e89a0022;border-radius:8px;padding:10px 14px;font-size:.92rem}
.stg2{display:grid;grid-template-columns:180px minmax(0,1fr);gap:24px}.stg3{display:grid;grid-template-columns:1fr 1fr;gap:0 16px}
.stcv{display:grid;place-items:center;aspect-ratio:7/10;border:2px dashed var(--s2);border-radius:6px;background:var(--s1);overflow:hidden;position:relative;cursor:pointer;color:var(--mu);font-size:.85rem;text-align:center;padding:8px;margin:0!important;font-weight:500!important}
.stcv img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.stcv:hover{border-color:var(--ac)}
.stchips{display:flex;flex-wrap:wrap;gap:6px}.stchips .fc{background:var(--s1)}.stchips .fc.on{background:var(--ac)}
.strules{max-width:72ch;line-height:1.8;padding-left:22px}.strules li{margin-bottom:8px}
#stu{text-decoration:none}.mtabs{margin:0 0 18px;width:max-content}.mtabs a{padding:6px 14px;border-radius:6px;font-weight:600;font-size:.9rem;color:var(--mu)}.mtabs a.on{background:var(--bg);color:var(--tx);box-shadow:0 1px 3px #0002}
.acf{display:flex;flex-direction:column;gap:10px;margin-bottom:8px}.acf input{width:min(420px,100%);border:0;background:var(--s1);border-radius:8px;padding:9px 12px;color:var(--tx);font:inherit;outline:none}.acf input:focus{box-shadow:0 0 0 2px var(--ac)}.acc{display:flex;flex-wrap:wrap;gap:6px}.acc .fc{background:var(--s1)}.acc .fc.on{background:var(--ac);color:#fff}
.htg .h18t{background:#e5484d;color:#fff;border-color:#e5484d}
.gdx{width:min(720px,calc(100vw - 32px))}.gdxs{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0;font-size:.9rem}.gdxs span{padding:3px 10px;border-radius:99px;font-weight:700;font-size:.8rem}
.gdxs .gdx-mod{background:#f5a52422;color:color-mix(in srgb,#e8a33c 75%,var(--tx))}.gdxs .gdx-add{background:#2fb67c22;color:#2fb67c}.gdxs .gdx-del{background:#e5484d22;color:#e5484d}.gdxs .gdx-fmt{background:color-mix(in srgb,var(--ac) 15%,transparent);color:var(--ac)}
.gdxl{list-style:none;margin:0;padding:0 4px 0 0;flex:1 1 auto;min-height:80px;max-height:min(55dvh,480px);overflow:auto;display:flex;flex-direction:column;gap:6px}
.gdxl li{background:var(--s1);border-radius:10px;padding:8px 12px;border-left:3px solid var(--bd)}.gdxl li>b{font-size:.72rem;font-weight:700;color:var(--mu)}.gdxl li p{margin:2px 0 0;font-size:.9rem;line-height:1.55;overflow-wrap:anywhere}
.gdxl .gdx-mod{border-left-color:#e8a33c}.gdxl .gdx-add{border-left-color:#2fb67c}.gdxl .gdx-del{border-left-color:#e5484d}.gdxl .gdx-fmt{border-left-color:var(--ac)}
.gdx ins{text-decoration:none;background:#2fb67c33;color:inherit;border-radius:3px;padding:0 2px}.gdx del{background:#e5484d2e;color:var(--mu);border-radius:3px;padding:0 2px}.gdxn{font-size:.8rem;margin:8px 0 0}
.frd .frg{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}.frd .frg label{display:block;font-weight:700;font-size:.88rem;margin-bottom:4px}
.frd .fro{display:flex;flex-wrap:wrap;gap:6px 18px;margin:10px 0}.frd .fro label{display:flex;align-items:center;gap:6px;font-size:.88rem;cursor:pointer}
.frd .fra{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.frd .fra .mu{font-size:.85rem}
.frl{list-style:none;margin:10px 0 0;padding:0;max-height:360px;overflow:auto;display:flex;flex-direction:column;gap:6px}.frl li{background:var(--bg);border-radius:8px;padding:8px 12px}.frl li p{margin:4px 0 0;font-size:.85rem;color:var(--mu);overflow-wrap:anywhere}.frl mark{background:#f5c54266;color:var(--tx);border-radius:3px;padding:0 2px}
@media(max-width:700px){.frd .frg{grid-template-columns:1fr}}
.stnote{margin:12px 0 4px;background:var(--s1);border:1px solid var(--bd);border-radius:10px;padding:10px 14px}.stnote summary{cursor:pointer;font-weight:700}.stnote textarea{width:100%;margin-top:8px}
.anote{max-width:var(--rw,720px);margin:28px auto 8px;padding:14px 18px;border-radius:12px;background:color-mix(in srgb,var(--ac) 7%,var(--s1));border:1px solid color-mix(in srgb,var(--ac) 25%,var(--bd));font-size:.95rem}
.anote .anh{display:flex;align-items:center;gap:8px;margin-bottom:6px}.anote .anh .i{width:16px;height:16px;color:var(--ac)}.anote .anh a{margin-left:auto;font-size:.85rem;color:var(--mu)}.anote .anb p{margin:0 0 8px;line-height:1.7}.anote .anb p:last-child{margin:0}
.lkr{display:flex;justify-content:center;margin:22px 0 6px}.lkb{gap:8px;border-radius:99px;padding:10px 22px}.lkb .i{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2}.lkb b:empty{display:none}
.lkb.on{color:#ff4d7a;border-color:#ff4d7a;background:color-mix(in srgb,#ff4d7a 12%,transparent)}.lkb.on .i{fill:currentColor}.lkb.pop .i{animation:lkp .5s cubic-bezier(.2,.8,.2,1)}@keyframes lkp{0%{transform:scale(1)}40%{transform:scale(1.35)}100%{transform:scale(1)}}
.lkb:disabled{opacity:1;cursor:default}
.chlk{display:inline-flex;align-items:center;gap:3px;margin-right:8px;font-size:.75rem;color:var(--mu);vertical-align:middle}.chlk .i{width:12px;height:12px;fill:none;stroke:currentColor;stroke-width:2.2}.chlk.on{color:#ff4d7a}.chlk.on .i{fill:currentColor}
.wcm{margin-top:28px}
@media(prefers-reduced-motion:reduce){.lkb.pop .i{animation:none}}
.acl{display:flex;flex-direction:column;gap:8px}
.acr{--rc:transparent;position:relative;display:flex;align-items:center;gap:14px;padding:12px 14px 12px 16px;background:var(--s1);border:1px solid var(--bd);border-radius:12px;transition:border-color .15s}
.acr::before{content:"";position:absolute;left:0;top:12px;bottom:12px;width:3px;border-radius:0 3px 3px 0;background:var(--rc)}
.acr:hover{border-color:color-mix(in srgb,var(--ac) 35%,var(--bd))}
.acr.r-admin{--rc:#2fb67c}.acr.r-mod{--rc:#4b8cf5}.acr.ban{--rc:#e5484d;background:color-mix(in srgb,#e5484d 6%,var(--s1))}.acr.ban .acb,.acr.ban .acav{opacity:.65}
.avs.acav{width:46px;height:46px;font-size:1.1rem}
.acb{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.act{display:flex;flex-wrap:wrap;align-items:center;gap:6px}.act b{font-size:1rem}.act a:hover b{color:var(--ac)}
.act em{font-style:normal;font-size:.72rem;font-weight:700;padding:2px 8px;border-radius:99px;line-height:1.4}
.acrb{background:color-mix(in srgb,var(--rc) 18%,transparent);color:var(--rc)}.acbn{background:#e5484d22;color:#e5484d}.acme{background:var(--bg);color:var(--mu);border:1px solid var(--bd)}
.acb small{color:var(--mu);font-size:.82rem;overflow-wrap:anywhere}
.acs{display:flex;flex-wrap:wrap;gap:4px 14px}.acs b{color:var(--tx);font-weight:700}
.aca{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:flex-end}
.acrole{height:34px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);border-radius:8px;padding:0 8px;font:inherit;font-size:.85rem;font-weight:600;cursor:pointer}
.acrole:focus-visible,.acbt:focus-visible{outline:2px solid var(--ac);outline-offset:1px}
.acbt{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:34px;padding:0 12px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);border-radius:8px;font:inherit;font-size:.85rem;font-weight:600;white-space:nowrap;cursor:pointer;transition:background .15s,border-color .15s,color .15s}
.acbt svg{width:16px;height:16px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;opacity:.85}
.acbt:hover{background:var(--s2);border-color:color-mix(in srgb,var(--tx) 25%,var(--bd))}
.acbt.on{border-color:var(--ac);color:var(--ac);background:color-mix(in srgb,var(--ac) 10%,var(--bg))}
.acbt.dngb{color:#e5484d}.acbt.dngb:hover{background:#d93636;border-color:#d93636;color:#fff}
.acbt.unb{color:#2fb67c}.acbt.unb:hover{background:#2fb67c;border-color:#2fb67c;color:#fff}
.acnote{margin-top:18px;font-size:.85rem}
.acbulk .btn{background:var(--bg);border:1px solid var(--bd);justify-content:center}.acbulk .btn:hover{background:var(--s2)}.acbulk .btn:disabled{opacity:.45;cursor:not-allowed}
.acl{container-type:inline-size}
@container (min-width:1000px){.aca{display:grid;grid-template-columns:152px 158px 106px 112px 96px;flex:none}.aca>*{grid-row:1;width:100%}.aca [data-arole]{grid-column:1}.aca [data-atr]{grid-column:2}.aca [data-agame]{grid-column:3}.aca [data-ahide]{grid-column:4}.aca [data-aban]{grid-column:5}}
@container (max-width:999px){.acr{flex-wrap:wrap}.aca{width:100%;justify-content:flex-start;padding-left:60px}}
@media(max-width:560px){.aca{padding-left:0}.acbt{padding:0 10px}}
.avs{overflow:hidden;flex:none}.avs img{width:100%;height:100%;object-fit:cover;display:block}.cav{overflow:hidden}.cav img{width:100%;height:100%;object-fit:cover;display:block}.cmh a:hover b{color:var(--ac)}
/* Trang hồ sơ */
.tgp{margin:0 0 10px;--tgo:64px}
.tgb{position:relative;aspect-ratio:4/1;max-height:250px;min-height:130px;width:100%;border-radius:16px;overflow:hidden;background:linear-gradient(120deg,hsl(var(--h) 60% 42%),hsl(calc(var(--h) + 60) 60% 26%))}.tgb img{width:100%;height:100%;object-fit:cover;display:block}
.tgh{display:grid;grid-template-columns:auto minmax(0,1fr) auto;grid-template-areas:"av inf act";align-items:end;gap:8px 22px;padding:0 26px;margin-top:calc(-1 * var(--tgo));position:relative;isolation:isolate}
.tgav{grid-area:av;line-height:0}.tgav .kfr.dz{margin:0}.avs.tga{width:128px;height:128px;font-size:3rem;border:5px solid var(--bg);box-shadow:0 10px 28px -12px #000a}
.tgi{grid-area:inf;min-width:0;padding-top:calc(var(--tgo) + 10px)}.tgi h1{margin:0;font-family:var(--fd,inherit);font-size:clamp(1.55rem,3vw,2.2rem);font-weight:800;line-height:1.15;overflow-wrap:anywhere}
.tgtt{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:8px}.tgtt:empty{display:none}.tgtt .kbdg{display:inline-flex;gap:4px}
.tgm{display:flex;flex-wrap:wrap;align-items:center;gap:4px 16px;margin:8px 0 0;color:var(--mu);font-size:.88rem}.tgm .tgk{color:var(--tx);font-weight:700}.tgm .tgr{color:var(--ac)}.tgm .bad{color:#e5484d;font-weight:600}
.tgact{grid-area:act;display:flex;gap:8px;padding-bottom:6px}.tgact .btn{background:var(--s1)}.tgact .btn:hover{background:var(--s2)}
.tgbody{display:grid;grid-template-columns:minmax(0,1fr) 340px;grid-template-areas:"st side" "ab side" "ws side";grid-template-rows:auto auto 1fr;gap:16px 20px;margin-top:24px;align-items:start}
.tgnw .tgbody{grid-template-areas:"ab side" "ws side";grid-template-rows:auto 1fr}
.tgng .tgbody{grid-template-columns:minmax(0,1fr);grid-template-areas:"st" "ab" "ws";grid-template-rows:none}.tgng.tgnw .tgbody{grid-template-areas:"ab" "ws"}
.tgst{grid-area:st;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.tgst div{background:var(--s1);border-radius:14px;padding:14px 16px;display:flex;flex-direction:column-reverse;gap:2px}
.tgst b{font-size:1.55rem;font-weight:800;line-height:1.15;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}.tgst span{font-size:.82rem;color:var(--mu)}
.tgab{grid-area:ab}.tgws{grid-area:ws}.tgside{grid-area:side;display:flex;flex-direction:column;gap:16px;min-width:0}.tgside:empty{display:none}
.tgcard{background:var(--s1);border-radius:16px;padding:18px 20px;min-width:0}.tgcard>h2{font-size:1.05rem;font-weight:800;margin:0 0 12px;display:flex;align-items:baseline;gap:8px}.tgcard>h2 small{font-size:.85rem;color:var(--mu);font-weight:600}
.tgbio{margin:0;max-width:72ch;white-space:pre-line;line-height:1.75}.tgbio.mu{color:var(--mu)}
.tggn{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:14px}.tggn>span:first-child{font-size:.82rem;color:var(--mu);margin-right:4px}
.tgl{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}.tgl svg{width:16px;height:16px}.tgl .btn{background:var(--bg)}.tgl .btn:hover{background:var(--s2)}
.tgws .series{grid-template-columns:repeat(auto-fill,minmax(140px,1fr))}.tgws .empty{margin:0;padding:6px 0}
/* Vật phẩm "Nền hồ sơ": nền phủ cả trang, các khung hơi trong để vẫn thấy nền mà chữ vẫn dễ đọc */
.tgp.kprof{padding:12px 12px 18px;border-radius:22px;margin-top:0}
.tgp.kprof .tgcard,.tgp.kprof .tgst div{background:color-mix(in srgb,var(--bg) 88%,transparent);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
.tgp.kprof .tgh::before{content:"";position:absolute;z-index:-1;left:0;right:0;top:var(--tgo);bottom:-12px;border-radius:0 0 16px 16px;background:color-mix(in srgb,var(--bg) 88%,transparent);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
.tgp.kprof .tgb{border-radius:14px}
/* Thẻ Tu luyện trên hồ sơ */
.kpro2{display:block}.klv2{display:flex;align-items:center;gap:16px}.kpro2.kcd{display:block;padding:18px 20px;border-radius:16px}.kpro2.kcd>.klv2{flex-direction:row;align-items:center;gap:16px}.kpro2.kcd::before{border-radius:17.5px}.kpro2.kcd::after{border-radius:15px}.kpro2.kcd .kst2 div{background:color-mix(in srgb,var(--bg) 70%,transparent)}
.kring{--sz:88px;position:relative;width:var(--sz);height:var(--sz);flex:none;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;background:color-mix(in srgb,var(--ac) 10%,transparent)}
.kring::before{content:"";position:absolute;inset:0;border-radius:50%;background:conic-gradient(var(--ac) 0,#ffd84d calc(var(--p) * 1%),var(--s2) 0);-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 8px),#000 calc(100% - 7px));mask:radial-gradient(farthest-side,transparent calc(100% - 8px),#000 calc(100% - 7px))}
.kring b{font-family:var(--fd,inherit);font-size:1.9rem;font-weight:800;line-height:1;font-variant-numeric:tabular-nums}.kring span{font-size:.72rem;color:var(--mu);margin-top:2px}
.klx{flex:1;min-width:0;display:flex;flex-direction:column;gap:7px}.klx>b{font-size:.95rem;font-variant-numeric:tabular-nums}.klx small{color:var(--mu);font-size:.8rem}
.cmw .cmlog{display:none;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;background:var(--s1);border:1px dashed var(--bd);border-radius:12px;padding:14px 16px;margin:0 0 14px}.cmw .cmlog p{margin:0}
.cmw.cmno .cmlog{display:flex}.cmw.cmno .cmf,.cmw.cmno [data-crep]{display:none}.cmw.cmin .cmf .cmr{display:none}
.kcrb{display:inline-flex;align-items:center;gap:4px;font-style:normal;font-size:.72rem;font-weight:700;padding:2px 8px 2px 6px;border-radius:99px;background:color-mix(in srgb,var(--c,#c9a227) 16%,transparent);color:var(--c,#c9a227);border:1px solid color-mix(in srgb,var(--c,#c9a227) 40%,transparent);white-space:nowrap}
.kcrb svg{width:12px;height:12px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.kcr1{--c:#8fa3b8}.kcr2{--c:#4fae7b}.kcr3{--c:#3d9ad9}.kcr4{--c:#8b6cff}.kcr5{--c:#d4a017}.kcr6{--c:#e8743b}.kcr7{--c:#e5484d}.kcr8{--c:#ff4fd8}
.kcrr{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-top:6px}.kcrr .kcrb{font-size:.95rem;padding:6px 14px 6px 10px}.kcrr .kcrb svg{width:16px;height:16px}.kcrr .klx{flex:1;min-width:200px}
.kst2{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:18px 0 0}.kst2 div{background:var(--bg);border-radius:10px;padding:9px 12px;min-width:0}.kst2 dt{font-size:.76rem;color:var(--mu)}.kst2 dd{margin:1px 0 0;font-weight:700;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.tgp.kprof .kst2 div{background:color-mix(in srgb,var(--s1) 80%,transparent)}
.ksm{margin:12px 0 0;font-size:.82rem;color:var(--mu)}
.kach2 ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:2px}.kach2 li{display:flex;align-items:center;gap:12px;padding:6px 4px}.kach2 li[hidden]{display:none}
.kach2 li>.kg-i,.kach2 li>svg{width:34px;height:34px;padding:7px;flex:none;border-radius:10px;color:#c98a00;background:color-mix(in srgb,#ffd84d 22%,transparent)}[data-theme=dark] .kach2 li>.kg-i,[data-theme=dark] .kach2 li>svg{color:#ffd84d}
.kach2 li span{min-width:0;display:flex;flex-direction:column}.kach2 li b{font-size:.9rem;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.kach2 li small{font-size:.76rem;color:var(--mu)}
.kach2 .kmore{margin-top:8px;font-size:.88rem}
@media(max-width:980px){.tgbody{grid-template-columns:minmax(0,1fr);grid-template-areas:"st" "ab" "side" "ws";grid-template-rows:none}.tgnw .tgbody{grid-template-areas:"ab" "side" "ws"}.tgside{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));align-items:start}}
.pfw{max-width:720px}.pfh{position:relative;margin:6px 0 64px}.pfb{position:relative;display:block;aspect-ratio:3/1;border-radius:12px;overflow:hidden;cursor:pointer;background:linear-gradient(120deg,hsl(var(--h) 60% 42%),hsl(calc(var(--h) + 60) 60% 26%));margin:0!important}.pfb img{width:100%;height:100%;object-fit:cover;display:block}
.pfc{position:absolute;display:inline-flex;align-items:center;gap:6px;background:#000000a6;color:#fff;font-size:.82rem;font-weight:600;padding:6px 11px;border-radius:999px;pointer-events:none}.pfc svg{width:16px;height:16px}.pfb .pfc{right:12px;bottom:12px}
.pfa{position:absolute;left:20px;bottom:-56px;cursor:pointer;margin:0!important;border-radius:50%}.pfa .pfc{right:2px;bottom:4px;padding:7px;border-radius:50%}.pfa:hover .avs,.pfb:hover img{filter:brightness(.88)}
.pfx{display:flex;flex-wrap:wrap;gap:6px 16px;align-items:center;margin:0 0 4px 156px;min-height:24px}.pfbn{flex-basis:100%;font-size:.8rem}.pfx small{flex-basis:100%}.lnk{border:0;background:none;color:var(--ac);font-weight:600;padding:0;cursor:pointer}
.pfl{display:grid;grid-template-columns:150px minmax(0,1fr) auto;gap:8px;margin-bottom:8px}.pfl .btn{margin:0}
@media(max-width:700px){.tgp{--tgo:44px}.tgb{aspect-ratio:2.6/1;min-height:0;border-radius:12px}.tgh{grid-template-columns:auto minmax(0,1fr);grid-template-areas:"av act" "inf inf";padding:0 12px;gap:10px}.tgact{justify-self:end;padding:0}.tgact .btn{padding:8px 12px}
.avs.tga{width:92px;height:92px;font-size:2.2rem;border-width:4px}.tgav .kfr{--fs:92px!important}.tgi{padding-top:0}.tgst{grid-template-columns:1fr 1fr;gap:8px}.tgst div{padding:12px 14px}.tgst b{font-size:1.3rem}.tgcard{padding:16px}.tgbody{margin-top:16px;gap:12px}
.tgav .kfr.dz{margin-bottom:12px}.tgp.kprof{padding:8px 8px 14px;border-radius:16px}.tgp.kprof .tgh::before{top:0;bottom:-10px;border-radius:14px}.tgp.kprof .tgh{padding-top:10px;margin-top:-34px}.tgws .series{grid-template-columns:repeat(auto-fill,minmax(110px,1fr))}
.pfx{margin-left:0;margin-top:8px}.pfl{grid-template-columns:110px minmax(0,1fr) auto}}
.cmw{max-width:var(--rw,760px);margin:40px auto 10px}.cmw .sh h2 .cmn{color:var(--mu);font-weight:600;font-size:1rem}
.cmf{position:relative;display:flex;flex-direction:column;gap:8px;background:var(--s1);border-radius:12px;padding:12px}
.cmf input,.cmf textarea{width:100%;font:inherit;color:var(--tx);background:var(--bg);border:1px solid transparent;border-radius:8px;padding:8px 11px;outline:none}.cmf input:focus,.cmf textarea:focus{border-color:var(--ac)}
.cmf textarea{resize:vertical;min-height:44px;line-height:1.55}.cmr{display:flex;gap:8px}.cmr input{max-width:260px}
.cmf .hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}
.cmtb{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.cmk{margin-left:auto;color:var(--mu);font-size:.8rem}
.cmtool{display:inline-flex;align-items:center;gap:6px;border:0;background:var(--bg);color:var(--tx);border-radius:8px;padding:6px 10px;font-weight:600;font-size:.85rem;cursor:pointer}.cmtool:hover,.cmtool[aria-expanded=true]{background:var(--acs);color:var(--ac)}.cmtool svg{width:18px;height:18px}
.gifb{font-size:.66rem;font-weight:800;border:1.6px solid currentColor;border-radius:4px;padding:1px 4px;line-height:1.3}
.cmhint{color:var(--mu);font-size:.8rem}
.cmp{background:var(--bg);border:1px solid var(--bd);border-radius:10px;padding:8px}
.cmpt{display:flex;gap:4px;overflow-x:auto;margin-bottom:6px;scrollbar-width:none}.cmpt button{border:0;background:none;color:var(--mu);font-weight:700;font-size:.82rem;padding:5px 10px;border-radius:999px;white-space:nowrap;cursor:pointer}.cmpt button.on{background:var(--acs);color:var(--ac)}.cmpt button{display:inline-flex;align-items:center;gap:5px}.cmpt img{width:20px;height:20px;object-fit:contain}
.cmpg{display:grid;gap:2px;max-height:216px;overflow-y:auto}.cmpg button{border:0;background:none;border-radius:8px;cursor:pointer;color:var(--tx)}.cmpg button:hover{background:var(--s1)}
.cmpg.emo{grid-template-columns:repeat(auto-fill,minmax(40px,1fr))}.cmpg.emo button{font-size:1.45rem;height:42px}
.cmpg.kao{grid-template-columns:repeat(auto-fill,minmax(130px,1fr))}.cmpg.kao button{font-size:.92rem;padding:8px 6px;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cmpg.stk,.cmpg.mix{grid-template-columns:repeat(auto-fill,minmax(68px,1fr))}.cmpg.mix button{font-size:1.6rem;height:72px;display:grid;place-items:center}.cmpg.mix img{max-width:60px;max-height:60px}.cmpg.stk button{height:72px;display:grid;place-items:center}.cmpg.stk img{max-width:60px;max-height:60px}
.cmpg.gif{grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:6px;margin-top:8px}.cmpg.gif button{padding:0;height:90px;overflow:hidden;background:var(--s1)}.cmpg.gif img{width:100%;height:100%;object-fit:cover;display:block}
.cmpw{margin:6px 0 0;text-align:right;font-size:.7rem;font-weight:700;color:var(--mu)}
.cmgl{display:flex;gap:6px;margin:8px 0 4px}.cmgl input{flex:1;background:var(--s1)!important}.cmp small{font-size:.78rem}
.cme{margin:0;color:#d93636;font-size:.88rem}.cme:empty{display:none}
.cml{display:flex;flex-direction:column;gap:18px;margin-top:20px}
.cmi{display:flex;gap:12px}.cav{flex:none;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;color:#fff;font-weight:800;background:linear-gradient(160deg,hsl(var(--h) 55% 50%),hsl(calc(var(--h) + 50) 55% 32%))}
.cmc{flex:1;min-width:0}.cmh{display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px;min-height:28px}.cmh>a,.cmh>b{line-height:1.3}.cmh .klvb{line-height:1.5}.cmh>.kt{flex:none;max-width:100%}.cmh time{color:var(--mu);font-size:.8rem}
.cmu{font-style:normal;font-size:.7rem;font-weight:700;background:var(--acs);color:var(--ac);padding:1px 7px;border-radius:999px}.cmx2{background:#d9363622;color:#d93636}
.cmt{margin:3px 0 4px;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.6}.cmt.big{font-size:2.1rem;line-height:1.25}
.cmq{margin:4px 0 6px;padding:6px 12px;border-left:3px solid var(--ac);border-radius:0 8px 8px 0;background:color-mix(in srgb,var(--ac) 7%,transparent);color:var(--mu);font-style:italic;white-space:pre-wrap}.cmq+br{display:none}
.cmg{display:block;max-width:min(260px,100%);max-height:220px;border-radius:8px;margin:6px 0;background:var(--s1)}.cms{display:inline-block;width:80px;height:80px;object-fit:contain;vertical-align:bottom;margin:2px 2px 2px 0}
.cma{display:flex;gap:14px;flex-wrap:wrap}.cma button{border:0;background:none;padding:4px 0;color:var(--mu);font-weight:600;font-size:.84rem;cursor:pointer}.cma button:hover{color:var(--ac)}
.cmrs{display:flex;flex-direction:column;gap:14px;margin-top:10px}.cmrs .cav{width:28px;height:28px;font-size:.8rem}.cmrf .cmf{margin-top:10px}
.cmhid{opacity:.55}.cmmw{justify-content:center;margin-top:16px}
@media(max-width:700px){.cmr input{max-width:none}.cmtl{display:none}}
@media(max-width:700px){.stg2,.stg3{grid-template-columns:1fr}.stcv{width:140px}.stli{flex-wrap:wrap}.authc{padding:20px}}
/* ===== Làm mới Sáng tác (20261222) ===== */
.swp .swf{background:none;padding:0;border-radius:0;display:grid;grid-template-columns:auto minmax(0,1fr) auto auto;gap:10px;align-items:center;margin-bottom:18px}
.swf #sq{height:42px;padding:0 14px;border-radius:10px;background:var(--s1);min-width:0}.swf #ssort{height:42px;padding:0 12px;border-radius:10px;background:var(--s1);color:var(--tx);font:inherit;font-weight:600}
.swf .stk{padding:4px;border-radius:12px}.swf .stk button{min-height:34px;cursor:pointer}.swf .stk button.on{color:var(--tx);background:color-mix(in srgb,var(--tc) 28%,var(--s1));box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--tc) 60%,transparent)}
.swf .fpo{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:42px;margin:0;padding:0 16px;border-radius:10px}.swf .fpo::after{content:"";width:7px;height:7px;border:solid currentColor;border-width:0 2px 2px 0;transform:translateY(-2px) rotate(45deg);transition:transform .2s}.swf.open .fpo::after{transform:translateY(2px) rotate(225deg)}
.swf .fpo em{font-style:normal;font-size:.75rem;font-weight:700;min-width:20px;padding:1px 5px;border-radius:10px;text-align:center;background:var(--ac);color:var(--aci)}.swf .fpo em[hidden]{display:none}
.swn{grid-column:1/-1;padding:12px 14px;border-radius:12px;background:var(--s1)}.swn[hidden],.swf:not(.open) .swgs{display:none}.swn>span{display:block;margin-bottom:8px;font-size:.86rem;color:var(--mu)}.swn>div{display:flex;flex-wrap:wrap;gap:6px}
.swl{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,400px),1fr));gap:14px}
.swr{display:grid;grid-template-columns:112px minmax(0,1fr);gap:16px;padding:14px;border-radius:14px;background:var(--s1);border:1px solid transparent;transition:border-color .15s}.swr:hover{border-color:color-mix(in srgb,#8b6cff 55%,transparent)}.swr>.cover{width:100%;display:block;align-self:start}
.swb{min-width:0;display:flex;flex-direction:column;align-items:flex-start}.swb h3{margin:0;font-size:1.05rem;line-height:1.35;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}.swb h3 a{color:inherit}.swb h3 a:hover{color:var(--ac)}
.swa{margin-top:3px;font-size:.88rem;font-weight:600;color:color-mix(in srgb,#8b6cff 60%,var(--tx))}.swa:hover{text-decoration:underline}
.swb p{margin:7px 0 0;color:var(--mu);font-size:.88rem;line-height:1.5;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.swg{display:flex;flex-wrap:wrap;gap:5px;margin-top:9px;height:22px;overflow:hidden}.swg span{font-size:.75rem;line-height:22px;padding:0 8px;border-radius:5px;background:var(--bg);color:var(--mu);white-space:nowrap}.swg .dn{background:color-mix(in srgb,#8b6cff 24%,transparent);color:color-mix(in srgb,#8b6cff 45%,var(--tx))}
.swm{display:flex;flex-wrap:wrap;gap:2px 12px;margin-top:auto;padding-top:9px;font-size:.8rem;color:var(--mu)}
.awb{margin-top:32px}.awb[hidden]{display:none}.awc{display:grid;grid-template-columns:minmax(0,auto) minmax(0,1fr) auto;align-items:center;gap:10px 24px;padding:16px 18px;border-radius:14px;background:var(--s1)}
.awp{display:flex;align-items:center;gap:12px;color:var(--tx);min-width:0}.awp .avs{width:52px;height:52px;font-size:1.3rem;flex:none}.awp span:last-child{display:flex;flex-direction:column;min-width:0}.awp small{color:var(--mu);font-size:.8rem}.awp b{font-size:1.05rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.awp:hover b{color:var(--ac)}
.awc p{margin:0;color:var(--mu);font-size:.9rem;line-height:1.5;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}.awc>.btn{grid-column:3;background:var(--bg);margin:0}.awb h2{margin:24px 0 12px;font-size:1.15rem}.awb .series{grid-template-columns:repeat(auto-fill,minmax(130px,150px))}
.adp{display:flex;flex-direction:column}.adnav button{display:inline-flex;align-items:center;gap:7px;padding:7px 12px;border:0;background:none;border-radius:8px;font:inherit;font-size:.9rem;font-weight:500;color:var(--mu);cursor:pointer;margin-left:auto}.adnav button:hover{background:var(--bg);color:var(--ac)}
.adcont{margin:0 0 12px}.adlh{margin-top:24px}
.adstat,.adstat.adstat4{gap:0;background:var(--s1);border-radius:14px;padding:14px 4px}.adstat div,.adstat.adstat4 div{background:none;border-radius:0;padding:0 14px}.adstat div+div{border-left:1px solid var(--bd)}.adstat b{font-size:1.45rem}.adstat small:empty{display:none}
.adw{grid-template-columns:76px minmax(0,1fr);gap:4px 16px;align-items:start;padding:14px}a.adcv{width:76px;height:108px;grid-row:1/3}.adwb{grid-column:2}.adwa{grid-column:2;margin-top:8px;flex-wrap:wrap}.adwt{white-space:normal;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-height:1.35}.adws{gap:4px 18px}
.adw .btn.sm.pri{background:color-mix(in srgb,var(--ac) 16%,var(--bg));color:var(--tx);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ac) 55%,transparent)}.adw .btn.sm.pri:hover{background:var(--ac);color:var(--aci)}
.adcal{max-width:240px}
.wedhd{display:grid;grid-template-columns:72px minmax(0,1fr);gap:16px;align-items:center;margin-bottom:16px}.wedhd .cover{width:72px;display:block}.wedhd .cover b{font-size:.6rem}.wedhd h2{margin:2px 0 6px;font-size:1.35rem;line-height:1.3;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.wedbk{display:inline-flex;align-items:center;gap:4px;font-size:.86rem;color:var(--mu)}.wedbk .i{width:15px;height:15px}.wedbk:hover{color:var(--ac)}.wedhd p{display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;margin:0;font-size:.86rem;color:var(--mu)}.wedhd em{margin:0}
a.stb{color:var(--tx)}a.stb:hover b{color:var(--ac)}.stmr{display:none}
@media(max-width:760px){
  .swp .swf{grid-template-columns:minmax(0,1fr) auto;gap:8px}.swf .stk,.swf #sq{grid-column:1/-1}.swf .stk button{flex:1 0 auto;padding:6px 8px}.swf #sq,.swf #ssort{border:1px solid var(--bd)}
  .swl{gap:10px}.swr{grid-template-columns:96px minmax(0,1fr);gap:12px;padding:12px}.swb h3{font-size:1rem}
  .awc{display:flex;flex-wrap:wrap;gap:12px}.awc .awp{flex:1 1 auto}.awc p{order:2;flex:1 1 100%;-webkit-line-clamp:3}.awc>.btn{flex:none;font-size:.84rem}.awp small{white-space:nowrap}.awb .series{grid-template-columns:repeat(3,minmax(0,1fr));gap:16px 10px}
  .tgws .series{grid-template-columns:repeat(3,minmax(0,1fr));gap:16px 10px}
}
@media(max-width:600px){
  .adh{margin-bottom:14px}.adp>.adnav{order:9;margin:22px 0 0;display:grid;grid-template-columns:1fr 1fr;gap:4px}.adnav a,.adnav button{white-space:normal;padding:10px;margin:0;text-align:left;font-size:.86rem}
  .adstat div,.adstat.adstat4 div{padding:0 10px}.adstat,.adstat.adstat4{display:flex;flex-wrap:wrap;gap:12px 0}.adstat div,.adstat.adstat4 div{flex:1 0 auto}.adstat span,.adstat b,.adstat small{white-space:nowrap}.adstat b{font-size:1.15rem}.adstat span{font-size:.74rem}.adstat.adstat4 small{font-size:.7rem}
  .adw{grid-template-columns:64px minmax(0,1fr);gap:0 12px;padding:12px}a.adcv{width:64px;height:91px;grid-row:1}.adwa{grid-column:1/-1;margin-top:10px;flex-wrap:wrap}.adwa .btn{flex:1 1 auto}.adws{justify-content:space-between;gap:4px 6px;font-size:.78rem}.adws .adnw{font-size:.68rem;padding:0 5px}.adws small:not(:has(em)){display:none}
  .wedhd{grid-template-columns:60px minmax(0,1fr);gap:12px}.wedhd .cover{width:60px}.wedhd h2{font-size:1.15rem}
  .wed.wed .stl .stli.stli{display:flex;flex-wrap:wrap;gap:8px;padding:8px 8px 8px 10px;align-items:center}.wed .stli .stb.stb{flex:1 1 0;width:0}.wed .stli .stmr.stmr{display:inline-flex;order:0;flex:none;width:40px;height:40px;justify-content:center;align-items:center;font-size:1.15rem;background:none}
  .wed .stli .stnb.stnb{width:34px;flex:none;padding:5px 0}.wed .stli input.stni.stni.stni:not([type=checkbox]){width:56px;flex:none}
  .wedc>.wedh{flex-wrap:wrap;gap:8px}.wedc>.wedh h3{margin-right:auto!important}.wedc>.wedh>.btn.sm:not(.pri){margin:0}.wedc>.wedh .btn{padding:7px 10px;white-space:nowrap}
  .stsu{display:none}.wedc>.wedh h3 small{display:none}.wed .stli .stb small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.stvga .btn{white-space:nowrap}.stvgs,.stvg>.stl{grid-template-columns:minmax(0,1fr)}.stvga{flex-wrap:wrap;min-width:0}
  .wed .stli>.btn{order:2}.wed .stli:not(.op)>.btn:not(.stmr){display:none}.wed .stli.op .stb.stb{flex:1 1 calc(100% - 110px)}.wed .stli.op>.btn:not(.stmr){flex:1 1 auto;min-height:40px;justify-content:center}
  .stvg:not([open]) .stvga{display:none}.stvg>summary{padding:12px}
  .tgst{display:flex;flex-wrap:wrap;gap:12px 0;background:var(--s1);border-radius:14px;padding:12px 4px}.tgst div,.tgp.kprof .tgst div{background:none;-webkit-backdrop-filter:none;backdrop-filter:none;padding:0 10px;border-radius:0}.tgst div+div{border-left:1px solid var(--bd)}.tgst>div{flex:1 0 auto}.tgst b{font-size:1.15rem}.tgst span{font-size:.74rem;white-space:nowrap}
  .tgp.kprof .tgst{background:color-mix(in srgb,var(--bg) 88%,transparent)}
}
@media(max-width:380px){.adws{font-size:.72rem;gap:4px}.adws>span{gap:3px}.adws .i{width:12px;height:12px}}`;
  document.head.appendChild(css);
})();
