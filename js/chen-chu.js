/* Kenrori: Chèn chữ vào ảnh (#cong-cu/chen-chu). Xóa chữ cũ, ghép phần nền sạch từ bản khác, chèn chữ Việt có viền và quầng sáng.
   window.KCHU = { mount(el, files, book, o) } trả về { open(files), dispose() }
   - book: { key, i }: ảnh thứ i của một bộ đang dịch (js/dich.js cất ở IndexedDB "kenrori-dich"), sửa xong thay thẳng vào sách.
   - Ảnh gốc không bao giờ bị ghi đè: chỗ đã xóa hoặc ghép nằm ở lớp "vá" riêng, mỗi khối chữ là một lớp sửa lại được.
   - Phần tính nặng nằm ở js/chen-chu-va.js, chạy trên máy người dùng. Chỉ khi bấm "Đọc và dịch" thì ảnh mới được gửi tới dịch vụ AI
     mà người dùng đã cài khóa ở Dịch truyện (js/chen-chu-ai.js). */
(() => {
  const S = d => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const IC = {
    text: S('<path d="M5 7V4.5h14V7M12 4.5v15M9 19.5h6"/>'), wipe: S('<path d="m8.5 19.5-4.3-4.3a1.7 1.7 0 0 1 0-2.4l8.6-8.6a1.7 1.7 0 0 1 2.4 0l4.6 4.6a1.7 1.7 0 0 1 0 2.4l-8.3 8.3zM8.8 8.4l6.8 6.8M12 19.5h8"/>'), two: S('<rect x="3.5" y="3.5" width="12" height="12" rx="2"/><path d="M8.5 19a1.5 1.5 0 0 0 1.5 1.5h9a1.5 1.5 0 0 0 1.5-1.5v-9A1.5 1.5 0 0 0 19 8.5"/>'),
    undo: S('<path d="M8 5 4 9l4 4M4 9h10a5.5 5.5 0 0 1 0 11h-4"/>'), redo: S('<path d="m16 5 4 4-4 4M20 9H10a5.5 5.5 0 0 0 0 11h4"/>'), fit: S('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'), plus: S('<path d="M12 5v14M5 12h14"/>'), minus: S('<path d="M5 12h14"/>'), eye: S('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'), dl: S('<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>'), del: S('<path d="M4.5 6.5h15M9.5 6.5V4h5v2.5M6.5 6.5l.8 13h9.4l.8-13"/>'), copy: S('<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 5.5v-1h-11v11h1"/>'),
    pip: S('<path d="m13 7 4 4M4 20l1-4 9.5-9.5 3 3L8 19zM15 6l2-2a1.6 1.6 0 0 1 3 3l-2 2"/>'), img: S('<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.7"/><path d="m5 17 4.5-4 3 2.5 3-3 4 4"/>'), book: S('<path d="M12 6.5C10 5 7 4.5 4 4.8v13c3-.3 6 .2 8 1.7 2-1.5 5-2 8-1.7v-13c-3-.3-6 .2-8 1.7zM12 6.5v13"/>'), left: S('<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>'), mid: S('<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>'), right: S('<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>'), ai: S('<path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16M8.5 9h7M12 9v6.5"/>'), rot: S('<path d="M19 12a7 7 0 1 1-2.3-5.2M19 3.5V8h-4.5"/>')
  };
  // Phông tự lưu trong fonts/chu (giấy phép mở OFL, xem fonts/chu/NGUON.md), đều có đủ dấu tiếng Việt. [tên, tệp, nét thường, nét đậm, nhóm]
  const FONTS = [["Grenze Gotisch", "grenze-gotisch", 500, 800, "Gothic"], ["Texturina", "texturina", 500, 800, "Gothic"], ["Playfair Display", "playfair-display", 500, 800, "Trang trọng"], ["Cormorant", "cormorant", 500, 700, "Trang trọng"], ["Yeseva One", "yeseva-one", 400, 0, "Trang trọng"], ["Philosopher", "philosopher", 400, 700, "Trang trọng"], ["Vollkorn", "vollkorn", 500, 800, "Trang trọng"], ["Lora", "lora", 500, 700, "Dễ đọc"], ["Be Vietnam Pro", "be-vietnam-pro", 500, 800, "Dễ đọc"], ["Mali", "mali", 500, 700, "Dễ đọc"], ["Patrick Hand", "patrick-hand", 400, 0, "Dễ đọc"],
    ["Anton", "anton", 400, 0, "Mạnh"], ["Oswald", "oswald", 500, 700, "Mạnh"], ["Saira Condensed", "saira-condensed", 500, 800, "Mạnh"], ["Alfa Slab One", "alfa-slab-one", 400, 0, "Mạnh"], ["Bangers", "bangers", 400, 0, "Mạnh"], ["Paytone One", "paytone-one", 400, 0, "Mạnh"], ["Lalezar", "lalezar", 400, 0, "Mạnh"], ["Chakra Petch", "chakra-petch", 500, 700, "Mạnh"], ["Dancing Script", "dancing-script", 500, 700, "Viết tay"], ["Charm", "charm", 400, 700, "Viết tay"], ["Playball", "playball", 400, 0, "Viết tay"]];
  const RANGE = { latin: "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2212,U+2215,U+FEFF,U+FFFD", vi: "U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB" };
  // Kiểu chữ. Viền, quầng, bóng tính theo cỡ chữ nên đem sang chữ to nhỏ khác vẫn cân đối. c2: màu cuối khi chữ chuyển màu từ trên xuống
  const K0 = { c: "#ffffff", c2: "", sw: 0, sc: "#000000", gr: 0, gs: 2, gc: "#000000", dx: 0, dy: 0, db: 0, dc: "" };
  const KIEU = [["Quầng đen", { sw: .035, sc: "#120d0d", gr: .22, gs: 3 }], ["Quầng đỏ", { sw: .03, sc: "#b90f18", gr: .25, gs: 2.5, gc: "#d1121d" }], ["Quầng trắng", { c: "#141014", sw: .02, sc: "#ffffff", gr: .26, gs: 3, gc: "#ffffff" }], ["Đỏ, quầng trắng", { c: "#b3121a", sw: .02, sc: "#ffffff", gr: .26, gs: 3, gc: "#ffffff" }], ["Vàng kim", { c: "#fff6c9", c2: "#c98f24", sw: .035, sc: "#4a2806", gr: .16, gs: 2, gc: "#1d0f00" }], ["Băng", { c: "#ffffff", c2: "#a6dcff", sw: .035, sc: "#17518c", gr: .26, gs: 2, gc: "#4fb2ff" }], ["Tím", { c: "#ffffff", c2: "#e3c8ff", sw: .035, sc: "#4a1f86", gr: .28, gs: 2, gc: "#8d4dff" }], ["Viền đen", { sw: .1, sc: "#111111" }], ["Viền trắng", { c: "#141414", sw: .1, sc: "#ffffff" }], ["Đổ bóng", { dx: .05, dy: .06, db: .06, dc: "#000000" }], ["Trắng trơn", {}], ["Đen trơn", { c: "#141414" }]].map(([n, k]) => [n, { ...K0, ...k }]);
  const KEYS = Object.keys(K0), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mk = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c }, blobOf = (c, t, q) => new Promise(r => c.toBlob(r, t, q)), hex = v => /^#[0-9a-f]{6}$/i.test(v), rgb = v => [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16));
  const touch = matchMedia("(pointer:coarse)").matches, MAXPX = touch ? 16.7e6 : 40e6;

  /* ---------- Cất trên máy ---------- */
  const db = (name, store, op, key, v) => new Promise(ok => { try { if (window.K26?.cafe) return ok(null); const r = indexedDB.open(name, 1); r.onupgradeneeded = () => r.result.createObjectStore(store); r.onerror = () => ok(null); r.onsuccess = () => { const D = r.result, tx = D.transaction(store, op === "get" ? "readonly" : "readwrite"), o = tx.objectStore(store), q = op === "get" ? o.get(key) : op === "del" ? o.delete(key) : o.put(v, key); tx.oncomplete = () => { D.close(); ok(op === "get" ? q.result ?? null : true) }; tx.onabort = tx.onerror = () => { D.close(); ok(null) } } } catch (e) { ok(null) } });
  const kho = (op, key, v) => db("kenrori-chu", "kv", op, key, v), sach = (op, key, v) => db("kenrori-dich", "w", op, key, v);

  // Safari ở chế độ riêng tư không cất được Blob vào IndexedDB, nên ảnh cất ở dạng mảng byte
  const bytes = async b => ({ type: b.type, data: await b.arrayBuffer() }), unbytes = v => v instanceof Blob ? v : v?.data ? new Blob([v.data], { type: v.type || "image/png" }) : null;

  /* ---------- Phông ---------- */
  const got = new Map(); let mine = null;
  const fam = n => `KC ${n}`;
  const load = (n, bold) => { const f = FONTS.find(x => x[0] === n); if (!f) return Promise.resolve(); const w = bold && f[3] ? f[3] : f[2], k = f[1] + w; if (!got.has(k)) got.set(k, Promise.all(["latin", "vi"].map(s => { const F = new FontFace(fam(n), `url(fonts/chu/${f[1]}-${w}-${s}.woff2)`, { weight: String(w), unicodeRange: RANGE[s] }); document.fonts.add(F); return F.load().catch(e => { document.fonts.delete(F); throw e }) })).then(() => { got.gen = (got.gen || 0) + 1 }, e => { got.delete(k); throw e })); return got.get(k) };
  const addMine = async (n, data) => { const F = new FontFace(fam(n), data); await F.load(); document.fonts.add(F) };
  const mines = async () => { if (mine) return mine; const L = await kho("get", "fonts") || []; mine = []; for (const f of L) try { await addMine(f.n, f.data.slice(0)); mine.push(f) } catch (e) { } return mine };
  // Phông thiếu dấu tiếng Việt: chữ đó mượn phông khác, nên bề rộng thay đổi theo phông mượn
  const lack = n => { const x = mk(1, 1).getContext("2d"), w = (c, b) => { x.font = `80px "${fam(n)}",${b}`; return x.measureText(c).width }; return [..."ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ"].filter(c => Math.abs(w(c, "monospace") - w(c, "serif")) > .5) };
  const css = l => { const f = FONTS.find(x => x[0] === l.f); return `${f ? (l.b && f[3] ? f[3] : f[2]) : 400} ${l.s}px "${fam(l.f)}","M PLUS 1",sans-serif` };

  /* ---------- Vẽ một khối chữ ---------- */
  const seg = t => window.Intl?.Segmenter ? [...new Intl.Segmenter("vi").segment(t)].map(x => x.segment) : [...t];
  const rule = mk(1, 1).getContext("2d");
  function lay(l) {
    const x = rule; x.font = css(l); const ls = l.ls * l.s, wd = t => x.measureText(t).width + Math.max(0, seg(t).length - 1) * ls; let L = String(l.t).normalize("NFC").split("\n");
    if (l.m === "w") L = L.join(" ").split(/\s+/).filter(Boolean); else if (l.m === "c") L = seg(L.join(" ")).map(c => c.trim() ? c : "");
    else if (l.w > 0) L = L.flatMap(t => { const O = []; let cur = ""; for (const w of t.split(/ +/)) { const n = cur ? cur + " " + w : w; if (cur && wd(n) > l.w) { O.push(cur); cur = w } else cur = n } O.push(cur); return O });
    if (!L.length) L = [""]; const W = L.map(wd), m = x.measureText("Ấgị"), up = (m.fontBoundingBoxAscent || l.s * .95), dn = (m.fontBoundingBoxDescent || l.s * .3), lh = l.lh * l.s;
    let y = up; const P = L.map((t, i) => { const p = { t, w: W[i], y }; y += lh * (l.m === "c" && !t ? .5 : 1); return p });
    return { P, w: l.m === "n" && l.w > 0 ? Math.max(l.w, ...W) : Math.max(l.s * .3, ...W), h: Math.max(l.s * .5, P[P.length - 1].y + dn), ls };
  }
  function paint(l) {
    const G = lay(l), st = l.sw * l.s, gl = l.gr * l.s, sh = l.dc ? Math.max(Math.abs(l.dx), Math.abs(l.dy)) * l.s + l.db * l.s * 1.5 : 0, sk = Math.abs(l.sk) * G.h / 2, pad = Math.ceil(st + gl * 1.6 + sh + l.s * .25), pw = pad + Math.ceil(sk), W = Math.ceil(G.w) + pw * 2, H = Math.ceil(G.h) + pad * 2;
    const draw = (c, how) => { c.save(); c.translate(pw, pad); if (l.sk) c.transform(1, 0, -l.sk, 1, l.sk * G.h / 2, 0); c.font = css(l); c.lineJoin = "round"; c.miterLimit = 2; for (const p of G.P) { let x = l.a === "l" ? 0 : l.a === "r" ? G.w - p.w : (G.w - p.w) / 2; if (!G.ls) c[how](p.t, x, p.y); else { const g = seg(p.t); let s = ""; g.forEach((k, i) => { c[how](k, x + c.measureText(s).width + i * G.ls, p.y); s += k }) } } c.restore() };
    const cv = mk(W, H), c = cv.getContext("2d");
    if (gl > .5 || sh > .5) { // quầng và bóng: vẽ hình chữ ở ngoài khung, chỉ để bóng của nó rơi vào trong (Safari không có bộ lọc làm mờ)
      const f = mk(W, H), x = f.getContext("2d"); x.fillStyle = x.strokeStyle = "#000"; if (st > .2) { x.lineWidth = st * 2; draw(x, "strokeText") } draw(x, "fillText");
      const cast = (col, b, dx, dy, n) => { c.save(); c.shadowColor = col; c.shadowBlur = b; c.shadowOffsetX = W + dx; c.shadowOffsetY = dy; for (; n > .02; n--) { c.globalAlpha = Math.min(1, n); c.drawImage(f, -W, 0) } c.restore() };
      if (l.dc) cast(l.dc, l.db * l.s * 2, l.dx * l.s, l.dy * l.s, 1); if (gl > .5) cast(l.gc, gl * 1.5, 0, 0, l.gs);
    }
    if (st > .2) { c.strokeStyle = l.sc; c.lineWidth = st * 2; draw(c, "strokeText") }
    if (l.c2) { const g = c.createLinearGradient(0, pad, 0, pad + G.h); g.addColorStop(.12, l.c); g.addColorStop(.88, l.c2); c.fillStyle = g } else c.fillStyle = l.c;
    draw(c, "fillText"); return { cv, w: G.w, h: G.h };
  }
  const memo = new WeakMap(), art = l => { const { x, y, r, o, ...k } = l, key = JSON.stringify(k) + (got.gen || 0), m = memo.get(l); if (m && m.key === key) return m; const n = { key, ...paint(l) }; memo.set(l, n); return n };
  const L0 = () => ({ t: "Chữ mới", f: "Be Vietnam Pro", b: 1, s: 60, x: 0, y: 0, r: 0, w: 0, m: "n", a: "c", lh: 1.15, ls: 0, sk: 0, o: 1, ...KIEU[0][1] });
  // Dữ liệu mở lại từ máy có thể cũ hoặc hỏng: chỉ nhận đúng kiểu, thiếu thì lấy mặc định
  const clean = v => { const d = L0(), o = {}; for (const k in d) o[k] = typeof v?.[k] === typeof d[k] && (typeof d[k] !== "number" || isFinite(v[k])) ? v[k] : d[k]; for (const k of ["c", "sc", "gc"]) if (!hex(o[k])) o[k] = d[k]; for (const k of ["c2", "dc"]) if (!hex(o[k])) o[k] = ""; o.t = o.t.slice(0, 4000); o.s = clamp(o.s, 4, 4000); return o };

  function mount(el, files, book, opt = {}) {
    let doc = null, tab = "chu", sel = -1, dead = false, raf = 0, view = { z: 1, x: 0, y: 0 }, cw = 0, ch = 0, dpr = 1, orig = false, pickCb = null, busy = 0, hist = [], at = 0, last = "[]", saveT = 0, dirty = false, guide = null;
    const B = { tool: "co", size: 40, how: "auto", only: true, col: "", tol: 30, grow: 14, from: null, off: null }, T2 = { tool: "ve", op: .5, size: 60 };
    let AI = null, mask = null, hasMask = false, spare = null, comp = null, two = null, twoMap = null, cur = null;
    const EFF = (() => { try { return JSON.parse(ls.get("kc_kieu") || "null") } catch (e) { return null } })(), own = () => { try { const a = JSON.parse(ls.get("kc_mau") || "[]"); return Array.isArray(a) ? a.filter(x => x && x.n && x.k).slice(0, 24) : [] } catch (e) { return [] } };
    let lastStyle = EFF ? clean({ ...L0(), ...EFF }) : { ...L0(), f: "Grenze Gotisch" };

    /* ----- Màn hình chọn ảnh ----- */
    const start = async () => {
      doc = null; el.innerHTML = `<div class="kc0"><label class="bc-d" tabindex="0">${IC.img}<b>Chọn ảnh cần chèn chữ</b><span>Bìa truyện, trang màu, ảnh minh họa, ảnh chụp game. Thả vào đây hoặc dán bằng Ctrl+V.</span><input type="file" accept="image/png,image/jpeg,image/webp,image/avif,image/bmp"></label><p class="bc-x" role="alert" hidden></p><div class="kc-re" hidden></div></div>`;
      const i = el.querySelector("input"); i.onchange = () => { if (i.files[0]) open(i.files[0]) }; el.querySelector(".bc-d").onkeydown = e => { if ((e.key === "Enter" || e.key === " ") && e.target === e.currentTarget) { e.preventDefault(); i.click() } };
      const d = await kho("get", "draft"), re = el.querySelector(".kc-re"); const base = unbytes(d?.base); if (!base || !re || doc || dead) return; const u = URL.createObjectURL(base); re.hidden = false; re.innerHTML = `<img src="${u}" alt=""><span><b>${esc(d.name)}</b><small>Đang làm dở, đã tự lưu trên máy này</small></span><button type="button" class="btn pri">Làm tiếp</button><button type="button" class="lnk">Bỏ</button>`;
      const [a, b] = re.querySelectorAll("button"); a.onclick = () => { URL.revokeObjectURL(u); revive(d, base) }; b.onclick = () => { URL.revokeObjectURL(u); kho("del", "draft"); re.hidden = true };
    };
    const oops = m => { const x = el.querySelector(".bc-x"); if (x) { x.textContent = m; x.hidden = !m } else toast(m) };
    async function pixels(b) { // ảnh SVG hoặc trình duyệt cũ: đi qua thẻ img
      let im; try { im = await createImageBitmap(b) } catch (e) { const u = URL.createObjectURL(b); try { im = new Image(); im.src = u; await im.decode() } finally { setTimeout(() => URL.revokeObjectURL(u), 1000) } }
      const w = im.width || im.naturalWidth, h = im.height || im.naturalHeight; if (!w || !h) throw new Error("rỗng"); const k = Math.min(1, Math.sqrt(MAXPX / (w * h))), c = mk(w * k, h * k), x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(im, 0, 0, c.width, c.height); im.close?.(); return { c, small: k < 1 };
    }
    async function open(file, extra = {}) {
      let r; try { r = await pixels(file) } catch (e) { if (dead) return; if (!el.querySelector(".kc0")) await start(); return oops("Không mở được ảnh này. Hãy chọn ảnh PNG, JPG hoặc WebP.") } if (dead) return;
      const { c, small } = r; doc = { name: file.name || extra.name || "anh", file, type: file.type, w: c.width, h: c.height, base: c, patch: mk(c.width, c.height), L: [], book: extra.book || null };
      two = twoMap = AI = null; hist = []; at = 0; sel = -1; mask = mk(doc.w, doc.h); hasMask = false; B.size = Math.round(Math.max(doc.w, doc.h) / 45); T2.size = Math.round(Math.max(doc.w, doc.h) / 16); B.from = B.off = null;
      if (extra.patch) try { const p = await createImageBitmap(unbytes(extra.patch)); doc.patch.getContext("2d").drawImage(p, 0, 0); p.close() } catch (e) { }
      doc.L = (Array.isArray(extra.L) ? extra.L : []).map(clean); last = JSON.stringify(doc.L); await mines(); if (dead) return; await Promise.all(doc.L.map(l => load(l.f, l.b).catch(() => { }))); if (dead) return; dirty = !!extra.dirty; build(); if (small) say("Ảnh quá lớn cho máy này nên đã được thu nhỏ lại.");
    }
    const revive = (d, base) => open(new File([base], d.name, { type: base.type }), { L: d.L, patch: d.patch, book: d.book, name: d.name, dirty: true });
    async function openBook(b) { const A = await sach("get", b.key), x = Array.isArray(A) && A[b.i]; if (dead) return; if (!x) { await start(); return oops("Không tìm thấy ảnh này trong bộ đang dịch. Nhập lại EPUB rồi thử lại.") } const g = x.orig || x; await open(new File([g.data], x.name || `anh-${b.i + 1}`, { type: g.type }), { book: b, L: x.work?.L, patch: x.work?.patch }) }
    const keep = () => { dirty = true; clearTimeout(saveT); saveT = setTimeout(save, 1200) };
    async function save() { clearTimeout(saveT); if (!doc || !dirty) return; dirty = false; const d = doc, L = JSON.parse(JSON.stringify(d.L)), patch = await bytes(await blobOf(d.patch, "image/png")), base = await bytes(d.file); if (doc !== d && doc) return; await kho("put", "draft", { name: d.name, base, patch, L, book: d.book, at: Date.now() }) }

    /* ----- Khung làm việc ----- */
    const SL = (id, n, min, max, step = 1, unit = "") => `<div class="kc-r"><label for="kc_${id}">${n}</label><input type="range" id="kc_${id}" min="${min}" max="${max}" step="${step}"><output for="kc_${id}" data-u="${unit}"></output></div>`;
    const CO = (id, n) => `<div class="kc-c"><label for="kc_${id}">${n}</label><input type="color" id="kc_${id}"><button type="button" class="kc-ib" data-pip="${id}" aria-label="Hút màu từ ảnh cho ${n.toLowerCase()}" title="Hút màu từ ảnh">${IC.pip}</button></div>`;
    const SG = (id, L, lab) => `<div class="kc-sg" role="radiogroup" aria-label="${lab}" data-g="${id}">${L.map(([v, t, i]) => `<button type="button" role="radio" data-v="${v}"${i ? ` aria-label="${t}" title="${t}"` : ""}>${i || t}</button>`).join("")}</div>`;
    const $ = s => el.querySelector(s), $$ = s => [...el.querySelectorAll(s)];
    function build() {
      const png = /png/.test(doc.type), F = png ? "png" : /webp/.test(doc.type) ? "webp" : "jpeg";
      el.innerHTML = `<div class="kc"><div class="kc-st"><div class="kc-tb"><button type="button" class="kc-ib" data-a="undo" aria-label="Hoàn tác" title="Hoàn tác (Ctrl+Z)">${IC.undo}</button><button type="button" class="kc-ib" data-a="redo" aria-label="Làm lại" title="Làm lại (Ctrl+Y)">${IC.redo}</button><i></i><button type="button" class="kc-ib" data-a="out" aria-label="Thu nhỏ">${IC.minus}</button><button type="button" class="kc-z" data-a="fit" title="Xem cả ảnh"></button><button type="button" class="kc-ib" data-a="in" aria-label="Phóng to">${IC.plus}</button><i></i><button type="button" class="kc-tg" data-a="orig" aria-pressed="false" title="Giữ để xem ảnh gốc">${IC.eye}<span>Ảnh gốc</span></button></div>
<div class="kc-cv"><canvas tabindex="0" role="application" aria-label="Ảnh đang sửa. Dùng phím mũi tên để dời chữ đang chọn."></canvas><p class="kc-say" role="status" hidden></p></div></div>
<div class="kc-pn"><div class="kc-tabs" role="tablist" aria-label="Việc cần làm">${[["chu", "Chèn chữ", IC.text], ["xoa", "Xóa chữ cũ", IC.wipe], ["ghep", "Ghép bản khác", IC.two]].map(([k, n, i]) => `<button type="button" role="tab" id="kct_${k}" aria-controls="kcp_${k}" data-t="${k}">${i}<span>${n}</span></button>`).join("")}</div>
<section class="kc-p" role="tabpanel" id="kcp_chu" aria-labelledby="kct_chu"><div class="kc-ac"><button type="button" class="btn pri" data-a="add">${IC.plus}Thêm chữ</button><button type="button" class="btn" data-a="ai" aria-expanded="false" aria-controls="kc_ai">${IC.ai}AI dịch chữ</button></div><div class="kc-ai" id="kc_ai" hidden></div><ul class="kc-ls" aria-label="Các khối chữ"></ul>
<div class="kc-ed" hidden><textarea id="kc_t" rows="3" aria-label="Nội dung chữ" spellcheck="false"></textarea>
<div class="kc-fr"><button type="button" class="kc-fb" aria-expanded="false" aria-controls="kc_fl"></button><button type="button" class="kc-tg" data-k="b" aria-pressed="false">Đậm</button></div><div class="kc-fl" id="kc_fl" hidden></div>
<h3>Kiểu chữ</h3><div class="kc-ks"></div>
${SL("s", "Cỡ chữ", 8, 400)}${SL("r", "Xoay", -180, 180, 1, "°")}
<div class="kc-2">${SG("a", [["l", "Canh trái", IC.left], ["c", "Canh giữa", IC.mid], ["r", "Canh phải", IC.right]], "Canh lề")}<button type="button" class="kc-tg" data-a="r90">${IC.rot}<span>Xoay 90°</span></button></div>
${SG("m", [["n", "Ngang"], ["w", "Mỗi từ một dòng"], ["c", "Mỗi chữ một dòng"]], "Cách xếp chữ")}
<details><summary>Màu, viền và quầng sáng</summary><div class="kc-cs">${CO("c", "Màu chữ")}<label class="kc-ck"><input type="checkbox" id="kc_c2on">Chuyển sang màu khác ở chân chữ</label>${CO("c2", "Màu chân chữ")}</div>${SL("sw", "Viền", 0, 25, .5)}${CO("sc", "Màu viền")}${SL("gr", "Quầng", 0, 80)}${SL("gs", "Độ đậm quầng", 0, 5, .1)}${CO("gc", "Màu quầng")}<label class="kc-ck"><input type="checkbox" id="kc_dcon">Đổ bóng</label>${CO("dc", "Màu bóng")}${SL("dx", "Bóng ngang", -30, 30)}${SL("dy", "Bóng dọc", -30, 30)}${SL("db", "Bóng mờ", 0, 40)}</details>
<details><summary>Giãn cách, nghiêng, độ rõ</summary>${SL("lh", "Giãn dòng", 60, 220, 1, "%")}${SL("ls", "Giãn chữ", -10, 60)}${SL("sk", "Nghiêng", -45, 45)}${SL("o", "Độ rõ", 5, 100, 1, "%")}</details>
<div class="kc-ac"><button type="button" class="btn" data-a="dup">${IC.copy}Nhân đôi</button><button type="button" class="btn" data-a="del">${IC.del}Xóa khối</button><button type="button" class="btn" data-a="all">Dùng kiểu này cho mọi chữ</button><button type="button" class="btn" data-a="mau">Lưu kiểu này</button></div></div></section>
<section class="kc-p" role="tabpanel" id="kcp_xoa" aria-labelledby="kct_xoa">${SG("tool", [["co", "Cọ tô"], ["o", "Khoanh ô"], ["dau", "Đóng dấu"], ["tra", "Trả lại gốc"]], "Dụng cụ")}<p class="kc-n" data-n="tool"></p>${SL("bz", "Cỡ cọ", 2, 300)}
<div class="kc-va"><label class="kc-ck"><input type="checkbox" id="kc_only">Chỉ xóa đúng màu chữ, giữ nét vẽ xen giữa</label><div class="kc-on">${CO("col", "Màu chữ cũ")}<p class="kc-n" data-n="col"></p>${SL("tol", "Độ rộng màu", 5, 100)}${SL("grow", "Lan ra quanh chữ", 0, 60)}</div>
<h3>Cách vá nền</h3>${SG("how", [["auto", "Tự chọn"], ["min", "Mịn"], ["net", "Theo nét vẽ"]], "Cách vá nền")}<p class="kc-n">Nền mờ, trơn hợp với Mịn. Nền có tóc, hoa, vải hợp với Theo nét vẽ.</p><div class="kc-ac"><button type="button" class="btn pri kc-w" data-a="va" disabled>${IC.wipe}Xóa vùng đã tô</button><button type="button" class="btn kc-w" data-a="bo" disabled>Bỏ vùng tô</button></div></div></section>
<section class="kc-p" role="tabpanel" id="kcp_ghep" aria-labelledby="kct_ghep"><div class="kc-g0"><p class="kc-n">Bản Nhật bị tên truyện che, còn bản Anh lại để trống đúng chỗ đó? Mở thêm bản kia, máy tự đặt chồng khít, rồi bạn quét cọ để lấy phần nền sạch sang.</p><label class="btn pri kc-w kc-f">${IC.img}Chọn ảnh bản khác<input type="file" accept="image/png,image/jpeg,image/webp,image/avif,image/bmp"></label></div>
<div class="kc-g1" hidden><p class="kc-n" data-n="two"></p>${SG("two", [["ve", "Quét lấy nền"], ["doi", "Dời bản kia"]], "Thao tác ghép")}${SL("tz", "Cỡ cọ", 4, 600)}${SL("op", "Hiện bản kia", 0, 100, 1, "%")}<div class="kc-dz">${SL("sc2", "Phóng bản kia", 50, 200, .1, "%")}</div><div class="kc-ac"><button type="button" class="btn" data-a="khop">Tự khớp lại</button><label class="btn kc-f">Đổi ảnh khác<input type="file" accept="image/png,image/jpeg,image/webp,image/avif,image/bmp"></label></div></div></section>
<div class="kc-ex"><div class="kc-2"><select id="kc_fm" aria-label="Định dạng ảnh tải về"><option value="jpeg">JPG</option><option value="png">PNG</option><option value="webp">WebP</option></select><button type="button" class="btn${doc.book ? "" : " pri"}" data-a="dl">${IC.dl}Tải ảnh</button></div>${doc.book ? `<button type="button" class="btn pri kc-w" data-a="book">${IC.book}Thay vào sách</button><button type="button" class="lnk" data-a="back">Trả ảnh gốc về sách</button>` : ""}<div class="kc-xl"><button type="button" class="lnk" data-a="nen">Gửi sang Nén ảnh</button><button type="button" class="lnk" data-a="new">Mở ảnh khác</button></div></div></div></div>`;
      $("#kc_fm").value = F; wire(); setTab("chu"); size(); fit(); refresh();
    }

    /* ----- Vẽ lên màn hình ----- */
    const cvs = () => $("canvas"), redraw = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (!dead && doc) draw() }) };
    const size = () => { const b = $(".kc-cv"); if (!b) return; cw = b.clientWidth; ch = b.clientHeight; dpr = Math.min(3, devicePixelRatio || 1); const c = cvs(); c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr); redraw() };
    const fit = () => { const p = 14; view.z = Math.min((cw - p * 2) / doc.w, (ch - p * 2) / doc.h, 4); view.x = (cw - doc.w * view.z) / 2; view.y = (ch - doc.h * view.z) / 2; zs(); redraw() };
    const zoom = (k, px = cw / 2, py = ch / 2) => { const lo = Math.min((cw - 28) / doc.w, (ch - 28) / doc.h, 1) * .5, z = clamp(view.z * k, lo, 12); view.x = px - (px - view.x) * z / view.z; view.y = py - (py - view.y) * z / view.z; view.z = z; hold(); zs(); redraw() };
    const hold = () => { const m = 60; view.x = clamp(view.x, m - doc.w * view.z, cw - m); view.y = clamp(view.y, m - doc.h * view.z, ch - m) }, zs = () => { const z = $(".kc-z"); if (z) z.textContent = Math.round(view.z * 100) + "%" };
    const put = (c, l) => { const a = art(l); c.save(); c.translate(l.x, l.y); c.rotate(l.r * Math.PI / 180); c.globalAlpha = l.o; c.drawImage(a.cv, -a.cv.width / 2, -a.cv.height / 2); c.restore() };
    // Khung chữ và các nút kéo, tính theo điểm màn hình
    const box = l => { const a = art(l), r = l.r * Math.PI / 180, C = Math.cos(r), N = Math.sin(r), g = 8 / view.z, w = a.w / 2 + g, h = a.h / 2 + g, p = (x, y) => [view.x + (l.x + x * C - y * N) * view.z, view.y + (l.y + x * N + y * C) * view.z]; return { q: [p(-w, -h), p(w, -h), p(w, h), p(-w, h)], side: [p(-w, 0), p(w, 0)], top: p(0, -h), rot: (() => { const [x, y] = p(0, -h), d = 26; return [x + N * d, y - C * d] })() } };
    function draw() {
      const c = cvs().getContext("2d"), d = doc; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, c.canvas.width, c.canvas.height); c.setTransform(dpr * view.z, 0, 0, dpr * view.z, dpr * view.x, dpr * view.y); c.imageSmoothingEnabled = view.z < 3; c.imageSmoothingQuality = "high";
      c.drawImage(d.base, 0, 0); if (orig) return; c.drawImage(d.patch, 0, 0);
      if (tab === "ghep" && two && T2.op > 0) { c.globalAlpha = T2.op; c.drawImage(map2(), 0, 0); c.globalAlpha = 1 }
      if (tab === "chu") d.L.forEach(l => put(c, l)); else { c.globalAlpha = tab === "ghep" ? .0 : .22; if (c.globalAlpha) d.L.forEach(l => { const o = l.o; l.o = .22; put(c, l); l.o = o }); c.globalAlpha = 1 }
      if (tab === "xoa" && hasMask) { c.globalAlpha = .5; c.drawImage(mask, 0, 0); c.globalAlpha = 1 }
      c.setTransform(dpr, 0, 0, dpr, 0, 0); const ac = getComputedStyle(el).getPropertyValue("--ac").trim() || "#9b6bff", two2 = (f, w = 1.5) => { c.lineWidth = w + 2; c.strokeStyle = "#0009"; f(); c.stroke(); c.lineWidth = w; c.strokeStyle = "#fff"; f(); c.stroke() };
      if (guide) { c.strokeStyle = ac; c.lineWidth = 1; c.beginPath(); if (guide.x) { const x = view.x + d.w / 2 * view.z; c.moveTo(x, view.y); c.lineTo(x, view.y + d.h * view.z) } if (guide.y) { const y = view.y + d.h / 2 * view.z; c.moveTo(view.x, y); c.lineTo(view.x + d.w * view.z, y) } c.stroke() }
      if (tab === "chu" && AI?.R) AI.R.forEach((r, i) => { const x = view.x + r.x * view.z, y = view.y + r.y * view.z; c.globalAlpha = r.on ? 1 : .4; two2(() => { c.beginPath(); c.rect(x, y, r.w * view.z, r.h * view.z) }, i === AI.at ? 3 : 1.5); c.fillStyle = ac; c.beginPath(); c.arc(x, y, 12, 0, 7); c.fill(); c.fillStyle = "#fff"; c.font = "700 13px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(i + 1, x, y + .5); c.textAlign = "start"; c.textBaseline = "alphabetic"; c.globalAlpha = 1 });
      const l = tab === "chu" && !AI?.R && d.L[sel]; if (l) { const b = box(l); two2(() => { c.beginPath(); b.q.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.moveTo(...b.top); c.lineTo(...b.rot) }, 1.2); const dot = ([x, y], r, sq) => { c.beginPath(); sq ? c.rect(x - r * .6, y - r, r * 1.2, r * 2) : c.arc(x, y, r, 0, 7); c.fillStyle = "#fff"; c.fill(); c.lineWidth = 2; c.strokeStyle = ac; c.stroke() }; b.q.forEach(p => dot(p, touch ? 8 : 6)); if (l.m === "n") b.side.forEach(p => dot(p, touch ? 8 : 6, true)); dot(b.rot, touch ? 8 : 6) }
      if (cur && !busy && (tab === "xoa" && B.tool !== "o" || tab === "ghep" && two && T2.tool === "ve")) { const r = (tab === "xoa" ? B.size : T2.size) / 2 * view.z; two2(() => { c.beginPath(); c.arc(cur[0], cur[1], Math.max(2, r), 0, 7) }, 1.2) }
      if (tab === "xoa" && B.tool === "dau" && B.from) { const q = B.off && cur ? [cur[0] + B.off[0] * view.z, cur[1] + B.off[1] * view.z] : [view.x + B.from[0] * view.z, view.y + B.from[1] * view.z]; two2(() => { c.beginPath(); c.moveTo(q[0] - 8, q[1]); c.lineTo(q[0] + 8, q[1]); c.moveTo(q[0], q[1] - 8); c.lineTo(q[0], q[1] + 8) }) }
      if (drag?.k === "rect") { const [a, b] = [drag.a, drag.b]; two2(() => { c.beginPath(); c.rect(view.x + Math.min(a[0], b[0]) * view.z, view.y + Math.min(a[1], b[1]) * view.z, Math.abs(a[0] - b[0]) * view.z, Math.abs(a[1] - b[1]) * view.z) }) }
    }
    const flat = (solid) => { const c = mk(doc.w, doc.h), x = c.getContext("2d"); if (solid) { x.fillStyle = "#fff"; x.fillRect(0, 0, doc.w, doc.h) } x.drawImage(doc.base, 0, 0); x.drawImage(doc.patch, 0, 0); return c };
    const final = async type => { await Promise.all(doc.L.map(l => load(l.f, l.b).catch(() => { }))); const c = flat(type === "image/jpeg"), x = c.getContext("2d"); x.imageSmoothingQuality = "high"; doc.L.forEach(l => put(x, l)); const b = await blobOf(c, type, type === "image/png" ? undefined : .95); if (!b) throw new Error("Máy không đủ bộ nhớ để xuất ảnh"); return b };

    /* ----- Hoàn tác ----- */
    const push = e => { hist.length = at; hist.push(e); let n = 0; for (let i = hist.length - 1; i >= 0; i--) { n += hist[i].a?.data ? hist[i].a.data.length * 2 : 0; if (n > 260e6 || hist.length - i > 80) { hist.splice(0, i + 1); break } } at = hist.length; keep(); btns() };
    const commit = () => { const n = JSON.stringify(doc.L); if (n === last) return; push({ k: "L", a: last, b: n }); last = n };
    const step = d => { if (busy || drag) return; commit(); const e = d < 0 ? hist[at - 1] : hist[at]; if (!e) return; at += d; const v = d < 0 ? e.a : e.b; if (e.k === "L") { doc.L = JSON.parse(v); last = v; if (sel >= doc.L.length) sel = doc.L.length - 1; Promise.all(doc.L.map(l => load(l.f, l.b).catch(() => { }))).then(redraw) } else doc.patch.getContext("2d").putImageData(v, e.x, e.y); keep(); refresh() };
    const btns = () => { const u = $('[data-a="undo"]'); if (!u) return; u.disabled = !at; $('[data-a="redo"]').disabled = at >= hist.length; $('[data-a="va"]').disabled = $('[data-a="bo"]').disabled = !hasMask || !!busy; for (const k of ["dl", "nen", "book", "back", "khop", "new", "ai", "add", "aigo", "aiput", "aionly"]) { const b = $(`[data-a="${k}"]`); if (b) b.disabled = !!busy || /^aip|^aion/.test(k) && !AI?.R?.some(r => r.on) } };
    const say = m => { const p = $(".kc-say"); if (!p) return; p.textContent = m || ""; p.hidden = !m; clearTimeout(say.t); if (m && !busy) say.t = setTimeout(() => { p.hidden = true }, 4500) };

    /* ----- Cọ: đóng dấu, lấy nền từ bản khác, trả lại gốc ----- */
    // Safari vẽ gộp về sau và lúc đó mới đọc canvas nguồn, nên canvas nguồn bị sửa sớm quá là nét cọ sai hình. chot(): bắt vẽ xong ngay.
    // Vì vậy mỗi đoạn cọ dùng một canvas trong vòng 8 cái, không ghi đè cái vừa dùng
    const chot = c => c.getContext("2d").getImageData(0, 0, 1, 1), tips = Array.from({ length: 8 }, () => mk(1, 1)); let ti = 0;
    // Một đoạn cọ mép mềm đi qua các điểm P. src rỗng: tẩy lớp vá để lộ ảnh gốc
    const dabs = (P, r, src, ox, oy) => {
      const p = doc.patch.getContext("2d"), X = Math.floor(Math.min(...P.map(q => q[0])) - r) - 1, Y = Math.floor(Math.min(...P.map(q => q[1])) - r) - 1, w = Math.ceil(Math.max(...P.map(q => q[0])) + r) + 2 - X, h = Math.ceil(Math.max(...P.map(q => q[1])) + r) + 2 - Y;
      const spots = (c, dx, dy) => { for (const [x, y] of P) { const g = c.createRadialGradient(x - dx, y - dy, r * .55, x - dx, y - dy, r); g.addColorStop(0, "#000"); g.addColorStop(1, "#0000"); c.fillStyle = g; c.fillRect(x - dx - r - 1, y - dy - r - 1, r * 2 + 2, r * 2 + 2) } };
      if (!src) { p.save(); p.globalCompositeOperation = "destination-out"; spots(p, 0, 0); p.restore(); return }
      const tip = tips[ti = (ti + 1) % tips.length]; if (tip.width < w) tip.width = w; if (tip.height < h) tip.height = h; const t = tip.getContext("2d"); t.globalCompositeOperation = "source-over"; t.clearRect(0, 0, tip.width, tip.height); spots(t, X, Y); t.globalCompositeOperation = "source-in"; t.drawImage(src, -(X + ox), -(Y + oy)); p.drawImage(tip, 0, 0, w, h, X, Y, w, h);
    };
    const line = (a, b, r) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / Math.max(1, r / 4))); return Array.from({ length: n }, (_, i) => [a[0] + (b[0] - a[0]) * (i + 1) / n, a[1] + (b[1] - a[1]) * (i + 1) / n]) };
    const begin = () => { spare ??= mk(doc.w, doc.h); if (spare.width !== doc.w || spare.height !== doc.h) spare = mk(doc.w, doc.h); const s = spare.getContext("2d"); s.clearRect(0, 0, doc.w, doc.h); s.drawImage(doc.patch, 0, 0); chot(spare) };
    const done = (x0, y0, x1, y1) => { x0 = clamp(Math.floor(x0), 0, doc.w); y0 = clamp(Math.floor(y0), 0, doc.h); x1 = clamp(Math.ceil(x1), 0, doc.w); y1 = clamp(Math.ceil(y1), 0, doc.h); if (x1 <= x0 || y1 <= y0) return; push({ k: "P", x: x0, y: y0, a: spare.getContext("2d").getImageData(x0, y0, x1 - x0, y1 - y0), b: doc.patch.getContext("2d").getImageData(x0, y0, x1 - x0, y1 - y0) }) };

    /* ----- Luồng tính toán ----- */
    let W = null, jobs = new Map(), jid = 0;
    const work = (op, d, tr = [], onp) => new Promise((ok, no) => { if (!W) { W = new Worker("js/chen-chu-va.js" + (VER ? "?v=" + VER : "")); W.onmessage = e => { const j = jobs.get(e.data.id); if (!j) return; if (e.data.p != null) return j.onp?.(e.data.p); jobs.delete(e.data.id); e.data.err ? j.no(new Error(e.data.err)) : j.ok(e.data.r) }; W.onerror = () => { jobs.forEach(j => j.no(new Error("Không chạy được phần tính toán"))); jobs.clear(); W = null } } const id = ++jid; jobs.set(id, { ok, no, onp }); W.postMessage({ id, op, d }, tr) });
    const lock = (n, m) => { busy = Math.max(0, busy + n); $(".kc")?.classList.toggle("busy", !!busy); window.SEI?.task("anh", busy ? "thinking" : ""); say(busy ? m : ""); btns() };
    // Vá một vùng của ảnh. trong(x, y): điểm này có nằm trong vùng tô không. o: { how, c, tol, grow }, c rỗng là vá cả vùng. Trả về "ok", "none", "full"
    async function heal(d, b, trong, o, onp) {
      const mg = clamp(Math.max(b[2] - b[0], b[3] - b[1]) * .5, 60, 420) | 0, x0 = Math.max(0, b[0] - mg), y0 = Math.max(0, b[1] - mg), x1 = Math.min(d.w, b[2] + mg + 1), y1 = Math.min(d.h, b[3] + mg + 1), w = x1 - x0, h = y1 - y0, px = flat().getContext("2d").getImageData(x0, y0, w, h).data, m = new Uint8Array(w * h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) m[y * w + x] = trong(x + x0, y + y0) ? 1 : 0; let n = o.c;
      if (n === "auto") { let a = 0, k = 0; for (let i = 0, j = 0; i < m.length; i++, j += 4) if (m[i]) { const v = px[j] + px[j + 1] + px[j + 2]; if (v > 690) a++; else if (v < 90) k++ } n = k > a ? "#000000" : "#ffffff" } // chưa hút màu: chữ thường là trắng hoặc đen, bên nào nhiều hơn thì lấy
      const r = await work("va", { px, mask: m, W: w, H: h, how: o.how, only: n ? { c: rgb(n), tol: o.tol, grow: o.grow } : null }, [px.buffer, m.buffer], onp); if (dead || doc !== d) return "bo"; if (r.none) return "none"; if (r.full) return "full";
      const c = mk(w, h); c.getContext("2d").putImageData(new ImageData(r.out, w, h), 0, 0); d.patch.getContext("2d").drawImage(c, x0, y0); return "ok";
    }
    async function wipe() {
      if (!hasMask || busy) return; const d = doc, A = mask.getContext("2d").getImageData(0, 0, d.w, d.h).data; let x0 = d.w, y0 = d.h, x1 = 0, y1 = 0; for (let y = 0, i = 3; y < d.h; y++) for (let x = 0; x < d.w; x++, i += 4) if (A[i] > 100) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y } if (x1 < x0) return;
      lock(1, "Đang xóa chữ và vá nền..."); let m; try {
        begin(); const r = await heal(d, [x0, y0, x1, y1], (x, y) => A[(y * d.w + x) * 4 + 3] > 100, { how: B.how, c: B.only ? B.col || "auto" : "", tol: B.tol * 1.6, grow: B.grow * Math.max(d.w, d.h) / 1600 }, p => say(`Đang xóa chữ và vá nền... ${Math.round(p * 100)}%`)); if (r === "bo") return;
        if (r === "ok") { done(x0 - 1, y0 - 1, x1 + 2, y1 + 2); clearMask() }
        m = { ok: "Đã xóa. Chỗ nào chưa đẹp thì tô lại hoặc dùng Đóng dấu.", none: B.only ? "Không thấy màu chữ này trong vùng tô. Hút lại màu chữ hoặc tăng Độ rộng màu." : "Hãy tô lên chữ cần xóa trước.", full: "Vùng tô phủ kín cả ảnh, không còn nền để vá." }[r];
      } catch (e) { m = "Không xóa được: " + e.message } finally { if (!dead && doc === d) { lock(-1); say(m); redraw() } }
    }

    /* ----- AI đọc và dịch chữ trong ảnh. AI: { st: "hoi" | "doc" | "loi", R: các khối chữ, at: khối đang trỏ, ctx, gl, m } ----- */
    async function aiOpen() {
      if (AI) { AI = null; aiDraw(); return refresh() } AI = { st: "hoi" }; aiDraw(); const me = AI;
      try { if (!window.KDICH) await loadJs("js/dich.js"); if (!window.KCHUAI) await loadJs("js/chen-chu-ai.js") } catch (e) { if (AI === me) { AI = null; aiDraw(); say("Chưa tải được phần dịch. Kiểm tra mạng rồi bấm lại.") } return }
      if (dead || AI !== me) return; me.key = KDICH.myKey(); me.ctx = KDICH.context(); me.gl = !!doc.book && me.ctx.gl.length > 0; me.ok = true; aiDraw();
    }
    function aiDraw() {
      const b = $(".kc-ai"), o = $('[data-a="ai"]'); if (!b) return; b.hidden = !AI; o.setAttribute("aria-expanded", !!AI); if (!AI) { b.innerHTML = ""; return redraw() }
      if (!AI.ok) b.innerHTML = '<p class="kc-n">Đang mở phần dịch...</p>';
      else if (!AI.key) b.innerHTML = '<p class="kc-n">Cần khóa AI để đọc chữ trong ảnh. Vào Dịch truyện, bấm Cài khóa AI (Gemini có gói miễn phí) rồi quay lại đây. Ảnh đang làm đã được tự lưu.</p><button type="button" class="btn pri kc-w" data-a="aikey">Mở Dịch truyện</button>';
      else if (!AI.R) { const p = KDICH.PV[AI.key.type], n = AI.ctx.gl.length;
        b.innerHTML = `<p class="kc-n">Ảnh sẽ được gửi tới ${esc(p?.n || p?.name || "dịch vụ AI")}${AI.key.model ? ` (${esc(AI.key.model)})` : ""} bằng khóa của bạn. AI đọc chữ, dịch và chỉ ra vị trí, bạn xem lại trước khi chèn.</p>${n ? `<label class="kc-ck"><input type="checkbox" data-ai="gl"${AI.gl ? " checked" : ""}>Dùng bảng tên của dự án ${esc(AI.ctx.name || "đang mở")} (${n} tên)</label>` : ""}${AI.m ? `<p class="kc-er" role="alert">${esc(AI.m)}</p>` : ""}<button type="button" class="btn pri kc-w" data-a="aigo"${busy ? " disabled" : ""}>${IC.ai}Đọc và dịch</button>` }
      else { const n = AI.R.filter(r => r.on).length; b.innerHTML = `<p class="kc-n">Tìm thấy ${AI.R.length} khối chữ. Sửa bản dịch và bỏ tích khối không cần.</p><ol class="kc-al">${AI.R.map((r, i) => `<li data-i="${i}"><label><input type="checkbox" data-ai="on"${r.on ? " checked" : ""}><b>${i + 1}</b><span>${esc(r.src)}</span></label><textarea rows="${Math.min(5, Math.ceil(r.vi.length / 34) + (r.vi.match(/\n/g) || []).length || 1)}" data-ai="vi" aria-label="Bản dịch khối ${i + 1}" spellcheck="false">${esc(r.vi)}</textarea></li>`).join("")}</ol><div class="kc-ac"><button type="button" class="btn pri kc-w" data-a="aiput"${n && !busy ? "" : " disabled"}>Xóa chữ cũ và chèn ${n} khối</button><button type="button" class="btn" data-a="aionly"${n && !busy ? "" : " disabled"}>Chỉ chèn chữ</button><button type="button" class="btn" data-a="ai">Bỏ</button></div>` }
      redraw();
    }
    async function aiGo() {
      if (busy || !AI?.key) return; const d = doc, me = AI, k = Math.min(1, 1600 / Math.max(d.w, d.h)), c = mk(d.w * k, d.h * k), x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = "high"; x.drawImage(flat(), 0, 0, c.width, c.height);
      me.m = ""; lock(1, "Đang đọc chữ trong ảnh..."); aiDraw(); try {
        const u = new Uint8Array(await (await blobOf(c, "image/jpeg", .9)).arrayBuffer()); let b = ""; for (let i = 0; i < u.length; i += 32768) b += String.fromCharCode(...u.subarray(i, i + 32768));
        const R = await KCHUAI.read({ type: "image/jpeg", data: btoa(b) }, { p: me.key, tone: me.ctx.tone, gl: me.gl ? me.ctx.gl : [], w: c.width, h: c.height }); if (dead || doc !== d || AI !== me) return;
        if (R.length) { me.R = R.map(r => ({ ...r, x: r.x * d.w, y: r.y * d.h, w: r.w * d.w, h: r.h * d.h, em: KCHUAI.em(r.src, r.w * d.w, r.h * d.h), on: true })); sel = -1 } else me.m = "AI không thấy chữ nào cần dịch trong ảnh này.";
      } catch (e) { if (!dead && AI === me) me.m = KCHUAI.why(e, me.key) } finally { if (!dead && doc === d) { lock(-1); aiDraw(); refresh() } }
    }
    // Chọn cỡ chữ lớn nhất vừa khung cũ. Khung cao hẹp (chữ dọc) thì xếp mỗi từ một dòng hoặc nới ngang ra
    function fitIn(l, r) {
      const kin = r.look.tron; if (kin && r.look.giu) r = { ...r, x: r.x + r.w * .06, y: r.y + r.h * .06, w: r.w * .88, h: r.h * .88 }; // trong bong bóng: chừa mép, không nới ngang
      const words = l.t.split(/\s+/).filter(Boolean).length, lo = Math.max(9, Math.max(doc.w, doc.h) / 130), hi = Math.max(lo, r.em * 1.5), cx = clamp(r.x + r.w / 2, 0, doc.w), cy = r.y + r.h / 2, room = Math.min(cx, doc.w - cx) * 2 * .96, T = kin ? [["n", r.w]] : [["n", r.w], ["n", Math.min(room, r.w * 1.35)]];
      if (r.h > r.w * (kin ? 2.4 : 1.6)) { if (words <= 7 && !l.t.includes("\n")) T.unshift(["w", Math.min(room, r.w * 1.25)]); T.push(["n", Math.min(room, Math.max(r.w * 1.8, r.h * .45))]) } let best = null;
      for (const [m, w] of T) { const ok = s => { l.s = s; l.m = m; l.w = m === "n" ? w : 0; const g = lay(l); return g.w <= w * 1.02 && g.h <= r.h * (m === "w" ? 1.06 : 1.12) }; let a = lo, b = hi; for (let i = 0; i < 13; i++) { const s = (a + b) / 2; ok(s) ? a = s : b = s } const g = a * (m === "w" ? 1.15 : w > r.w * 1.5 ? .8 : 1); if (!best || g > best.g * 1.03) best = { g, s: a, m, w: m === "n" ? w : 0 } }
      l.s = Math.round(best.s * 10) / 10; l.m = best.m; l.w = best.w; let g = lay(l); if (l.w && g.P.length === 1) l.w = 0;
      // thu hẹp cho các dòng dài gần bằng nhau, không rớt một chữ lẻ
      if (l.w) { const n = g.P.length; let a = l.w * .45, b = l.w; for (let i = 0; i < 10; i++) { l.w = (a + b) / 2; g = lay(l); g.P.length > n || g.w > l.w * 1.001 ? a = l.w : b = l.w } l.w = Math.ceil(b); g = lay(l) }
      l.x = cx; l.y = clamp(cy, Math.min(g.h / 2, doc.h / 2), Math.max(doc.h - g.h / 2, doc.h / 2));
    }
    async function aiPut(clear) {
      const d = doc, me = AI, R = (me?.R || []).filter(r => r.on && r.vi.trim()); if (busy || !R.length) return; commit(); lock(1, clear ? "Đang xóa chữ cũ..." : "Đang chèn chữ..."); aiDraw(); let kept = 0, m; try {
        await Promise.all([load(lastStyle.f, lastStyle.b), load("Be Vietnam Pro", 0)].map(p => p.catch(() => { }))); const base = flat().getContext("2d"), box = [d.w, d.h, 0, 0]; begin();
        for (const r of R) { const g = Math.max(4, Math.min(r.w, r.h) * .1), b = [r.x - g, r.y - g, r.x + r.w + g, r.y + r.h + g].map((v, i) => clamp(Math.round(v), 0, i & 1 ? d.h : d.w)); r.b = b; r.look = KCHUAI.look(base.getImageData(b[0], b[1], Math.max(1, b[2] - b[0]), Math.max(1, b[3] - b[1])), r) }
        if (clear) for (const [i, r] of R.entries()) {
          const [x0, y0, x1, y1] = r.b, n = R.length > 1 ? ` ${i + 1}/${R.length}` : ""; say(`Đang xóa chữ cũ${n}...`); if (!r.look.c) { kept++; continue }
          const O = r.look.giu, q = await heal(d, r.b, (x, y) => x >= x0 && x < x1 && y >= y0 && y < y1 && !O?.[(y - y0) * (x1 - x0) + x - x0], { how: "auto", c: r.look.c, tol: 50, grow: r.look.grow }, p => say(`Đang xóa chữ cũ${n}... ${Math.round(p * 100)}%`)); if (q === "bo") return; if (q !== "ok") kept++; else { box[0] = Math.min(box[0], x0); box[1] = Math.min(box[1], y0); box[2] = Math.max(box[2], x1); box[3] = Math.max(box[3], y1) }
        }
        if (box[2]) done(...box); for (const r of R) { const l = clean({ ...lastStyle, ...(r.look.tron ? { f: "Be Vietnam Pro", b: 0 } : {}), ...K0, ...r.look.k, t: r.vi.trim(), r: 0, o: 1, sk: 0, ls: 0, a: "c", lh: 1.12 }); fitIn(l, r); d.L.push(l) }
        AI = null; sel = -1; commit(); m = kept ? `Đã chèn ${R.length} khối. ${kept} chỗ chưa xóa được chữ cũ, hãy dùng mục Xóa chữ cũ.` : `Đã chèn ${R.length} khối chữ. Bấm vào chữ để chỉnh, bấm Hoàn tác nếu muốn bỏ.`;
      } catch (e) { m = "Chưa chèn được: " + e.message } finally { if (!dead && doc === d) { lock(-1); say(m); aiDraw(); refresh() } }
    }
    const clearMask = () => { mask.getContext("2d").clearRect(0, 0, doc.w, doc.h); hasMask = false; btns(); redraw() };
    // Bản thứ hai đã đặt vào vị trí và chỉnh màu, cùng cỡ với ảnh đang sửa
    const map2 = () => { if (twoMap) return twoMap; const c = mk(doc.w, doc.h), x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.setTransform(two.sx, 0, 0, two.sy, two.tx, two.ty); x.drawImage(two.c, 0, 0); return twoMap = c };
    const tint = (c, fit) => { const o = mk(c.width, c.height), x = o.getContext("2d", { willReadFrequently: true }); x.drawImage(c, 0, 0); if (!fit) return o; const T = fit.map(([k, b]) => Uint8ClampedArray.from({ length: 256 }, (_, v) => v * k + b)); for (let y = 0; y < c.height; y += 512) { const d = x.getImageData(0, y, c.width, Math.min(512, c.height - y)), a = d.data; for (let i = 0; i < a.length; i += 4) { a[i] = T[0][a[i]]; a[i + 1] = T[1][a[i + 1]]; a[i + 2] = T[2][a[i + 2]] } x.putImageData(d, 0, y) } return o };
    async function openTwo(f) { let r; try { r = await pixels(f) } catch (e) { return say("Không mở được ảnh này.") } if (dead || !doc) return; two = { raw: r.c, c: r.c, sx: 1, sy: 1, tx: 0, ty: 0, how: "" }; twoMap = null; await match() }
    async function match() {
      if (!two || busy) return; const d = doc, t = two, sm = (c, n) => { const k = Math.min(1, n / Math.max(c.width, c.height)); let s = c; while (s.width * .5 > c.width * k) { const h = mk(s.width / 2, s.height / 2), x = h.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(s, 0, 0, h.width, h.height); s = h } const o = mk(c.width * k, c.height * k), x = o.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high"; x.drawImage(s, 0, 0, o.width, o.height); return x.getImageData(0, 0, o.width, o.height) };
      lock(1, "Đang đặt hai ảnh chồng khít..."); try {
        const L = [96, 256, 480].map(n => { const a = sm(d.base, n), b = sm(t.raw, n); return { a: a.data, aw: a.width, ah: a.height, b: b.data, bw: b.width, bh: b.height } }), r = await work("khop", { L }); if (dead || doc !== d || two !== t) return;
        if (r.score > 0) { const ax = d.w / r.aw, ay = d.h / r.ah; Object.assign(t, { sx: r.sx * ax * r.bw / t.raw.width, sy: r.sy * ay * r.bh / t.raw.height, tx: r.tx * ax, ty: r.ty * ay, c: tint(t.raw, r.fit), how: "ok" }); T2.tool = "ve" }
        else { const k = Math.min(d.w / t.raw.width, d.h / t.raw.height); Object.assign(t, { sx: k, sy: k, tx: (d.w - t.raw.width * k) / 2, ty: (d.h - t.raw.height * k) / 2, how: "tay" }); T2.tool = "doi" }
        t.s0 = t.sx; twoMap = null; lock(-1);
      } catch (e) { if (!dead) { lock(-1); say("Không khớp được: " + e.message) } } finally { if (!dead && doc) refresh() }
    }

    /* ----- Chuột, ngón tay ----- */
    let drag = null; const PT = new Map(); let pinch = null, space = false;
    const xy = e => { const r = cvs().getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }, img = p => [(p[0] - view.x) / view.z, (p[1] - view.y) / view.z], near = (a, b, r) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= r;
    const inside = (l, [x, y]) => { const a = art(l), r = -l.r * Math.PI / 180, X = x - l.x, Y = y - l.y, g = 6 / view.z; return Math.abs(X * Math.cos(r) - Y * Math.sin(r)) <= a.w / 2 + g && Math.abs(X * Math.sin(r) + Y * Math.cos(r)) <= a.h / 2 + g };
    const mdot = (a, b) => { const c = mask.getContext("2d"); c.lineCap = c.lineJoin = "round"; c.lineWidth = B.size; c.strokeStyle = "#ff2d55"; c.beginPath(); c.moveTo(...a); c.lineTo(b[0] + .01, b[1]); c.stroke(); hasMask = true };
    function down(e) {
      if (e.button > 1 || busy) return; const p = xy(e), q = img(p); cvs().setPointerCapture?.(e.pointerId); PT.set(e.pointerId, p); cur = p;
      if (PT.size === 2) { cancel(); const [a, b] = [...PT.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; return } if (PT.size > 2) return;
      e.preventDefault(); cvs().focus({ preventScroll: true });
      if (pickCb) { const f = pickCb; pickCb = null; el.classList.remove("kc-pk"); const x = clamp(q[0] | 0, 0, doc.w - 1), y = clamp(q[1] | 0, 0, doc.h - 1), d = mk(1, 1), c = d.getContext("2d"); c.drawImage(doc.base, -x, -y); c.drawImage(doc.patch, -x, -y); const v = c.getImageData(0, 0, 1, 1).data; say(""); f("#" + [v[0], v[1], v[2]].map(n => n.toString(16).padStart(2, "0")).join("")); return }
      const pan = () => { drag = { k: "pan", p } }; if (space || e.button === 1) return pan();
      if (tab === "chu" && AI?.R) { const i = AI.R.findIndex(r => q[0] >= r.x && q[1] >= r.y && q[0] <= r.x + r.w && q[1] <= r.y + r.h); if (i < 0) return pan(); AI.at = i; const t = $(`.kc-al li[data-i="${i}"] textarea`); t?.scrollIntoView({ block: "nearest" }); if (!touch) t?.focus({ preventScroll: true }); return redraw() }
      if (tab === "chu") {
        const l = doc.L[sel], R = touch || e.pointerType === "touch" ? 24 : 13;
        if (l) { const b = box(l); if (near(p, b.rot, R)) { drag = { k: "rot", l }; return } const i = b.q.findIndex(c => near(p, c, R)); if (i >= 0) { drag = { k: "size", l, d: Math.hypot(q[0] - l.x, q[1] - l.y), s: l.s, w: l.w }; return } if (l.m === "n" && b.side.some(c => near(p, c, R))) { drag = { k: "wide", l }; return } if (inside(l, q)) { drag = { k: "move", l, q, x: l.x, y: l.y }; return } }
        for (let i = doc.L.length - 1; i >= 0; i--) if (inside(doc.L[i], q)) { commit(); sel = i; refresh(); const l = doc.L[i]; drag = { k: "move", l, q, x: l.x, y: l.y }; return }
        drag = { k: "pan", p, tap: true }; return;
      }
      if (tab === "xoa") {
        if (B.tool === "co") { drag = { k: "mask", q }; mdot(q, q); redraw(); return } if (B.tool === "o") { drag = { k: "rect", a: q, b: q }; return }
        if (B.tool === "dau") { if (!B.from || e.altKey) { B.from = q; B.off = null; say("Đã lấy mẫu. Giờ quét lên chỗ cần che."); note(); redraw(); return } B.off ??= [B.from[0] - q[0], B.from[1] - q[1]]; comp = flat(); chot(comp) }
        begin(); drag = { k: "dab", q, x0: q[0], y0: q[1], x1: q[0], y1: q[1], r: B.size / 2, src: B.tool === "dau" ? comp : null, o: B.tool === "dau" ? B.off : [0, 0] }; dabs([q], drag.r, drag.src, drag.o[0], drag.o[1]); redraw(); return;
      }
      if (!two) return pan(); if (T2.tool === "doi") { drag = { k: "two", q, x: two.tx, y: two.ty }; return }
      begin(); drag = { k: "dab", q, x0: q[0], y0: q[1], x1: q[0], y1: q[1], r: T2.size / 2, src: map2(), o: [0, 0] }; dabs([q], drag.r, drag.src, 0, 0); redraw();
    }
    function move(e) {
      const p = xy(e); cur = p; if (PT.has(e.pointerId)) PT.set(e.pointerId, p);
      if (pinch && PT.size >= 2) { const [a, b] = [...PT.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; view.x += m[0] - pinch.m[0]; view.y += m[1] - pinch.m[1]; zoom(d / pinch.d, m[0], m[1]); pinch = { d, m }; return }
      if (!drag) { if (doc && tab !== "chu") redraw(); return } const q = img(p), D = drag, l = D.l; D.mv = true;
      if (D.k === "pan") { view.x += p[0] - D.p[0]; view.y += p[1] - D.p[1]; if (Math.hypot(p[0] - D.p[0], p[1] - D.p[1]) > 1) D.tap = false; D.p = p; hold() }
      else if (D.k === "move") { l.x = D.x + q[0] - D.q[0]; l.y = D.y + q[1] - D.q[1]; const s = 6 / view.z; guide = { x: Math.abs(l.x - doc.w / 2) < s, y: Math.abs(l.y - doc.h / 2) < s }; if (guide.x) l.x = doc.w / 2; if (guide.y) l.y = doc.h / 2 }
      else if (D.k === "size") { const k = clamp(Math.hypot(q[0] - l.x, q[1] - l.y) / D.d, 4 / D.s, 4000 / D.s); l.s = Math.round(D.s * k * 10) / 10; if (D.w) l.w = D.w * k }
      else if (D.k === "rot") { let r = Math.atan2(q[1] - l.y, q[0] - l.x) * 180 / Math.PI + 90; if (r > 180) r -= 360; const n = Math.round(r / 45) * 45; l.r = Math.round(Math.abs(r - n) < 4 ? n : r) }
      else if (D.k === "wide") { const r = -l.r * Math.PI / 180; l.w = Math.max(l.s, Math.abs((q[0] - l.x) * Math.cos(r) - (q[1] - l.y) * Math.sin(r)) * 2) }
      else if (D.k === "mask") { mdot(D.q, q); D.q = q } else if (D.k === "rect") D.b = q
      else if (D.k === "dab") { dabs(line(D.q, q, D.r), D.r, D.src, D.o[0], D.o[1]); D.q = q; D.x0 = Math.min(D.x0, q[0]); D.y0 = Math.min(D.y0, q[1]); D.x1 = Math.max(D.x1, q[0]); D.y1 = Math.max(D.y1, q[1]) }
      else if (D.k === "two") { two.tx = D.x + q[0] - D.q[0]; two.ty = D.y + q[1] - D.q[1]; twoMap = null }
      if (l) vals(); redraw();
    }
    // Đặt ngón thứ hai xuống là muốn phóng to: bỏ nét vừa chạm
    function cancel() { const D = drag; drag = null; guide = null; if (!D) return; if (D.k === "dab") { const p = doc.patch.getContext("2d"); p.clearRect(0, 0, doc.w, doc.h); p.drawImage(spare, 0, 0); chot(doc.patch); if (B.off && !D.mv) B.off = null } else if (D.k === "mask" && !D.mv) { const c = mask.getContext("2d"); c.save(); c.globalCompositeOperation = "destination-out"; c.beginPath(); c.arc(D.q[0], D.q[1], B.size / 2 + 1, 0, 7); c.fill(); c.restore() } else if (D.k === "move") { D.l.x = D.x; D.l.y = D.y } redraw() }
    function up(e) {
      PT.delete(e.pointerId); if (e.pointerType === "touch") cur = null; if (pinch) { if (PT.size < 2) pinch = null; return } const D = drag; drag = null; guide = null; if (!D) return;
      if (e.type === "pointercancel") { drag = D; cancel(); return }
      if (D.k === "rect") { const x = Math.min(D.a[0], D.b[0]), y = Math.min(D.a[1], D.b[1]), w = Math.abs(D.a[0] - D.b[0]), h = Math.abs(D.a[1] - D.b[1]); if (w > 2 && h > 2) { const c = mask.getContext("2d"); c.fillStyle = "#ff2d55"; c.fillRect(x, y, w, h); hasMask = true } }
      else if (D.k === "dab") { const r = D.r + 3; done(D.x0 - r, D.y0 - r, D.x1 + r, D.y1 + r); comp = null } else if (D.k === "pan" && D.tap && sel >= 0) { commit(); sel = -1; refresh() } else if (D.l) commit();
      btns(); redraw();
    }

    /* ----- Bảng bên phải ----- */
    // [thuộc tính, từ thanh kéo sang giá trị, ngược lại]
    const NUM = { s: [v => +v, v => v], r: [v => +v, v => v], sw: [v => v / 100, v => v * 100], gr: [v => v / 100, v => v * 100], gs: [v => +v, v => v], dx: [v => v / 100, v => v * 100], dy: [v => v / 100, v => v * 100], db: [v => v / 100, v => v * 100], lh: [v => v / 100, v => v * 100], ls: [v => v / 100, v => v * 100], sk: [v => v / 100, v => v * 100], o: [v => v / 100, v => v * 100] };
    const outp = i => { const o = i.nextElementSibling; if (o?.tagName === "OUTPUT") o.textContent = Math.round(i.value * 10) / 10 + (o.dataset.u || "") }, set = (id, v) => { const i = $("#kc_" + id); if (i && document.activeElement !== i || i?.type === "range") i.value = v; if (i?.type === "range") outp(i) };
    const radio = (g, v) => $$(`[data-g="${g}"] button`).forEach(b => { const on = b.dataset.v === v; b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1 });
    const vals = () => { const l = doc.L[sel]; if (!l) return; for (const k in NUM) set(k, NUM[k][1](l[k])) };
    function refresh() {
      if (!doc || !$(".kc")) return; const l = tab === "chu" && !AI?.R ? doc.L[sel] : null; $(".kc-ed").hidden = !l; btns();
      const ul = $(".kc-ls"); ul.hidden = !doc.L.length || !!AI?.R; ul.innerHTML = doc.L.map((x, i) => `<li><button type="button" data-l="${i}" aria-pressed="${i === sel}">${esc(x.t.replace(/\s+/g, " ").trim().slice(0, 60) || "(trống)")}</button></li>`).join("");
      if (l) {
        const f = FONTS.find(x => x[0] === l.f); if (document.activeElement !== $("#kc_t")) $("#kc_t").value = l.t; $("#kc_s").max = Math.max(60, Math.round(doc.h / 3), Math.ceil(l.s)); vals(); for (const k of ["c", "sc", "gc"]) set(k, l[k]); set("c2", l.c2 || l.c); set("dc", l.dc || "#000000"); $("#kc_c2on").checked = !!l.c2; $("#kc_dcon").checked = !!l.dc;
        $("#kc_c2").closest(".kc-c").hidden = !l.c2; for (const k of ["dc", "dx", "dy", "db"]) $("#kc_" + k).closest("div").hidden = !l.dc; radio("a", l.a); radio("m", l.m); const b = $('[data-k="b"]'); b.setAttribute("aria-pressed", !!l.b && !!f?.[3]); b.disabled = !f?.[3]; const fb = $(".kc-fb"); fb.textContent = l.f; fb.style.fontFamily = `"${fam(l.f)}"`; $$("[data-m]").forEach(k => { const v = kieu(k.dataset.m); k.setAttribute("aria-pressed", !!v && KEYS.every(n => v[n] === l[n])) });
      }
      set("bz", B.size); set("tol", B.tol); set("grow", B.grow); set("col", B.col || "#ffffff"); $("#kc_only").checked = B.only; $(".kc-on").hidden = !B.only; radio("tool", B.tool); radio("how", B.how); $(".kc-va").hidden = !["co", "o"].includes(B.tool); $("#kc_bz").closest("div").hidden = B.tool === "o";
      $(".kc-g0").hidden = !!two; $(".kc-g1").hidden = !two; radio("two", T2.tool); set("tz", T2.size); set("op", T2.op * 100); $("#kc_tz").closest("div").hidden = T2.tool !== "ve"; $(".kc-dz").hidden = T2.tool !== "doi"; if (two) set("sc2", two.sx / (two.s0 || two.sx) * 100); note(); redraw();
    }
    const note = () => { const n = $('[data-n="tool"]'); if (!n) return; n.textContent = { co: "Tô kín lên chữ cũ, tô được nhiều chỗ rồi xóa một lượt.", o: "Kéo một khung quanh chữ, khoanh được nhiều khung rồi xóa một lượt.", dau: B.from ? "Quét để chép nền từ chỗ đã lấy mẫu. Bấm Đóng dấu lần nữa để lấy mẫu chỗ khác." : "Bấm vào một chỗ nền đẹp để lấy mẫu, rồi quét lên chỗ cần che.", tra: "Quét để lấy lại ảnh gốc ở chỗ lỡ xóa." }[B.tool]; $('[data-n="col"]').textContent = B.col ? "" : "Đang tự nhận chữ trắng hoặc đen. Chữ màu khác thì bấm nút hút màu rồi bấm vào chữ."; $('[data-n="two"]').textContent = !two?.how ? "Đang đặt hai ảnh chồng khít..." : two.how === "tay" ? "Máy không tìm được vị trí khớp. Kéo bản kia cho trùng hình, rồi chọn Quét lấy nền." : "Đã đặt chồng khít. Quét lên chỗ có chữ để lấy nền từ bản kia, rồi kéo Hiện bản kia về 0 để xem kết quả." };
    const setTab = t => { commit(); tab = t; $$(".kc-tabs button").forEach(b => { const on = b.dataset.t === t; b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1 }); for (const k of ["chu", "xoa", "ghep"]) $("#kcp_" + k).hidden = k !== t; el.dataset.tab = t; refresh() };
    const kieu = id => id[0] === "m" ? own()[+id.slice(1)]?.k : KIEU[+id.slice(1)]?.[1];
    function chips() { // mỗi kiểu là một ảnh nhỏ vẽ bằng đúng hàm vẽ chữ
      const M = own(), box = $(".kc-ks"); if (!box) return; box.textContent = ""; [...M.map((m, i) => ["m" + i, m.n, m.k]), ...KIEU.map(([n, k], i) => ["k" + i, n, k])].forEach(([id, n, k]) => { const b = document.createElement("button"), c = mk(112, 88), x = c.getContext("2d"), g = x.createLinearGradient(0, 0, 112, 88), l = clean({ ...L0(), ...k, t: "Chữ", f: "Grenze Gotisch", b: 1, s: 46 }), a = paint(l); g.addColorStop(0, "#8d93a3"); g.addColorStop(1, "#5d6273"); x.fillStyle = g; x.fillRect(0, 0, 112, 88); x.drawImage(a.cv, 56 - a.cv.width / 2, 44 - a.cv.height / 2); b.type = "button"; b.dataset.m = id; const s = document.createElement("span"); s.textContent = n; b.append(c, s); if (id[0] === "m") { const d = document.createElement("i"); d.dataset.x = id.slice(1); d.title = "Xóa kiểu này"; d.innerHTML = S('<path d="M6 6l12 12M18 6 6 18"/>'); b.append(d) } box.append(b) });
    }
    async function fonts() {
      const b = $(".kc-fl"), M = await mines(), row = (n, g) => `<button type="button" data-f="${esc(n)}" style="font-family:'${esc(fam(n)).replace(/'/g, "")}',sans-serif" aria-pressed="${doc.L[sel]?.f === n}">${esc(n)}<small>Ấn Độ, chữ Việt</small></button>`; let g = "";
      b.innerHTML = `<label class="btn kc-w kc-f">${IC.plus}Tải phông của bạn<input type="file" accept=".ttf,.otf,.woff,.woff2" multiple></label>` + (M.length ? `<h4>Phông của bạn</h4>${M.map(f => row(f.n)).join("")}` : "") + FONTS.map(f => (f[4] !== g ? `<h4>${g = f[4]}</h4>` : "") + row(f[0])).join("");
      b.querySelector("input").onchange = async e => { let ok = "", bad = ""; for (const f of e.target.files) { const n = f.name.replace(/\.\w+$/, "").replace(/["'\\<>;{}]/g, " ").trim().slice(0, 60) || "Phông"; try { if (f.size > 25e6) throw 0; const data = await f.arrayBuffer(); await addMine(n, data.slice(0)); mine = [...mine.filter(x => x.n !== n), { n, data }]; ok = n } catch (x) { bad = f.name } } if (dead || !doc) return; if (ok) { const s = await kho("put", "fonts", mine); got.gen = (got.gen || 0) + 1; const m = lack(ok), l = doc.L[sel]; if (l) { l.f = ok; commit() } fonts(); refresh(); say(m.length ? `Phông ${ok} thiếu dấu tiếng Việt (${m.slice(0, 5).join(" ")}...), các chữ đó sẽ hiện bằng phông khác.` : s ? `Đã thêm phông ${ok}.` : `Đã thêm phông ${ok}, nhưng máy không cất được nên lần sau phải tải lại.`) } else if (bad) say(`Không đọc được phông ${bad}.`) };
      for (const f of FONTS) { if (dead || b.hidden) return; await load(f[0]).catch(() => { }) }
    }
    const ed = f => { const l = doc.L[sel]; if (!l) return; f(l); lastStyle = { ...l }; const { t, x, y, r, w, s, ...k } = l; ls.set("kc_kieu", JSON.stringify(k)); redraw() };
    const useFont = async (l, n, b) => { l.f = n; l.b = b; try { await load(n, b) } catch (e) { say("Chưa tải được phông này. Kiểm tra mạng rồi chọn lại.") } got.gen = (got.gen || 0) + 1; if (dead || !doc) return; ed(() => { }); commit(); refresh() };
    async function add(at) { commit(); const l = clean({ ...lastStyle, t: "Chữ mới", w: 0, r: 0, m: "n", s: Math.round(doc.L[sel]?.s || Math.max(doc.w, doc.h) / 18) }), c = at || img([cw / 2, ch / 2]); l.x = clamp(c[0], 0, doc.w); l.y = clamp(c[1], 0, doc.h); await load(l.f, l.b).catch(() => { }); if (dead || !doc) return; doc.L.push(l); sel = doc.L.length - 1; commit(); refresh(); const t = $("#kc_t"); t.value = l.t; if (!touch) { t.focus({ preventScroll: true }); t.select() } }
    const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }, stem = () => doc.name.replace(/\.[a-z0-9]{2,5}$/i, "") || "anh";
    async function out(go) { if (busy) return; commit(); lock(1, "Đang xuất ảnh..."); try { await go() } catch (e) { if (!dead) { busy = 1; lock(-1); say("Không xuất được ảnh: " + e.message) } return } if (!dead && busy) lock(-1) }
    const ACT = {
      undo: () => step(-1), redo: () => step(1), in: () => zoom(1.25), out: () => zoom(.8), fit, add: () => { if (AI) { AI = null; aiDraw() } add() }, ai: aiOpen, aigo: aiGo, aiput: () => aiPut(true), aionly: () => aiPut(false), aikey: async () => { commit(); dirty = true; await save(); if (!dead) location.hash = "#dich" }, va: wipe, bo: clearMask, khop: match,
      r90: () => { ed(l => { l.r = l.r + 90 > 180 ? l.r - 270 : l.r + 90 }); commit(); refresh() }, dup: () => { const l = doc.L[sel]; if (!l) return; commit(); doc.L.push({ ...l, x: l.x + l.s * .4, y: l.y + l.s * .4 }); sel = doc.L.length - 1; commit(); refresh() }, del: () => { if (sel < 0) return; commit(); doc.L.splice(sel, 1); sel = Math.min(sel, doc.L.length - 1); commit(); refresh() },
      all: () => { const l = doc.L[sel]; if (!l) return; doc.L.forEach(x => { for (const k of [...KEYS, "f", "b"]) x[k] = l[k] }); commit(); refresh(); say("Đã đổi kiểu cho mọi khối chữ.") },
      mau: () => { const l = doc.L[sel]; if (!l) return; const M = own(), n = `Kiểu của tôi ${M.length + 1}`; if (M.length >= 24) return say("Đã đủ 24 kiểu. Xóa bớt một kiểu rồi lưu lại."); M.unshift({ n, k: Object.fromEntries(KEYS.map(k => [k, l[k]])) }); ls.set("kc_mau", JSON.stringify(M)); chips(); refresh(); say("Đã lưu vào đầu hàng Kiểu chữ.") },
      dl: () => out(async () => { const b = await final("image/" + $("#kc_fm").value), a = document.createElement("a"); if (dead) return; a.href = URL.createObjectURL(b); a.download = `${stem()}-viet.${EXT[b.type] || "png"}`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); window.SEI?.flash("happy") }),
      nen: () => out(async () => { const b = await final("image/png"); await save(); opt.send?.("nen-anh", [new File([b], `${stem()}-viet.png`, { type: "image/png" })]) }),
      book: () => out(async () => { const t = EXT[doc.type] ? doc.type : "image/png", b = await final(t), k = doc.book, A = await sach("get", k.key); if (!Array.isArray(A) || !A[k.i]) throw new Error("bộ truyện này không còn trên máy. Hãy bấm Tải ảnh"); const o = A[k.i], patch = await bytes(await blobOf(doc.patch, "image/png")); A[k.i] = { data: new Uint8Array(await b.arrayBuffer()), type: b.type, name: o.name, orig: o.orig || { data: o.data, type: o.type }, work: { L: JSON.parse(JSON.stringify(doc.L)), patch } }; if (!await sach("put", k.key, A)) throw new Error("máy không đủ chỗ cất. Hãy bấm Tải ảnh"); dirty = false; clearTimeout(saveT); await kho("del", "draft"); toast("Đã thay ảnh vào sách. Tải .epub sẽ có ảnh mới."); location.hash = "#dich" }),
      back: async () => { const k = doc.book, A = await sach("get", k.key), o = Array.isArray(A) && A[k.i]; if (!o) return say("Bộ truyện này không còn trên máy."); if (o.orig) { A[k.i] = { ...o.orig, name: o.name }; if (!await sach("put", k.key, A)) return say("Chưa trả lại được ảnh gốc.") } dirty = false; clearTimeout(saveT); await kho("del", "draft"); toast("Sách đang dùng ảnh gốc."); location.hash = "#dich" },
      new: async () => { commit(); await save(); if (!dead) start() }
    };
    function wire() {
      const c = cvs(), root = $(".kc"); c.onpointerdown = down; c.onpointermove = move; c.onpointerup = c.onpointercancel = up; c.onpointerleave = () => { cur = null; redraw() }; c.addEventListener("wheel", e => { e.preventDefault(); const p = xy(e); zoom(Math.exp(-clamp(e.deltaY, -120, 120) * (e.ctrlKey ? .01 : .0018)), p[0], p[1]) }, { passive: false }); c.oncontextmenu = e => e.preventDefault();
      c.ondblclick = e => { if (tab !== "chu" || AI?.R) return; const q = img(xy(e)), hit = doc.L.findLastIndex ? doc.L.findLastIndex(l => inside(l, q)) : -1; if (hit < 0 && q[0] >= 0 && q[1] >= 0 && q[0] <= doc.w && q[1] <= doc.h) add(q); else $("#kc_t")?.focus() };
      const o = $('[data-a="orig"]'), see = v => { orig = v; o.setAttribute("aria-pressed", v); redraw() }; o.onpointerdown = e => { e.preventDefault(); see(true) }; o.onpointerup = o.onpointerleave = o.onpointercancel = () => see(false); o.onkeydown = e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); see(true) } }; o.onkeyup = o.onblur = () => see(false);
      root.onclick = e => {
        const t = e.target, x = t.closest("[data-x]"); if (x) { const M = own(); M.splice(+x.dataset.x, 1); ls.set("kc_mau", JSON.stringify(M)); chips(); refresh(); return }
        const m = t.closest("[data-m]"); if (m) { const k = kieu(m.dataset.m); if (k) { ed(l => Object.assign(l, clean({ ...l, ...k }))); commit(); refresh() } return } const li = t.closest("[data-l]"); if (li) { commit(); sel = +li.dataset.l; $("#kc_t").blur(); refresh(); return } const tb = t.closest("[data-t]"); if (tb) return setTab(tb.dataset.t); const f = t.closest("[data-f]"); if (f) { const l = doc.L[sel]; if (l) useFont(l, f.dataset.f, l.b); $(".kc-fl").hidden = true; $(".kc-fb").setAttribute("aria-expanded", false); $(".kc-fb").focus(); return }
        const g = t.closest("[data-g] button"); if (g) { const n = g.parentNode.dataset.g, v = g.dataset.v; if (n === "a" || n === "m") { ed(l => l[n] = v); commit() } else if (n === "tool") { if (v === "dau") B.from = B.off = null; B.tool = v } else if (n === "how") B.how = v; else T2.tool = v; refresh(); return }
        const p = t.closest("[data-pip]"); if (p) { const id = p.dataset.pip; el.classList.add("kc-pk"); say("Bấm vào ảnh để lấy màu ở chỗ đó."); pickCb = v => { if (id === "col") B.col = v; else { ed(l => l[id] = v); commit() } refresh() }; return }
        if (t.closest('[data-k="b"]')) { const l = doc.L[sel]; if (l) useFont(l, l.f, l.b ? 0 : 1); return } if (t.closest(".kc-fb")) { const b = $(".kc-fl"); b.hidden = !b.hidden; $(".kc-fb").setAttribute("aria-expanded", !b.hidden); if (!b.hidden) fonts(); return }
        const a = t.closest("[data-a]"); if (a && !a.disabled && ACT[a.dataset.a]) ACT[a.dataset.a]();
      };
      root.addEventListener("keydown", e => { const g = e.target.closest?.('[data-g],[role="tablist"]'), d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!g || !d) return; e.preventDefault(); e.stopPropagation(); const L = [...g.querySelectorAll("button")], b = L[(L.indexOf(document.activeElement) + d + L.length) % L.length]; b.click(); b.focus() });
      root.addEventListener("focusin", e => { const i = e.target.closest?.(".kc-al li")?.dataset.i; if (AI && i != null) { AI.at = +i; redraw() } });
      root.addEventListener("input", e => { const i = e.target, id = i.id?.slice(3); if (i.dataset.ai === "vi") { AI.R[+i.closest("li").dataset.i].vi = i.value; return } if (i.type === "range") outp(i); if (id === "t") { ed(l => l.t = i.value); const b = $(`[data-l="${sel}"]`); if (b) b.textContent = i.value.replace(/\s+/g, " ").trim().slice(0, 60) || "(trống)" } else if (NUM[id]) ed(l => { const v = NUM[id][0](i.value); if (id === "s" && l.w) l.w *= v / l.s; l[id] = v }); else if (["c", "c2", "sc", "gc", "dc"].includes(id)) ed(l => l[id] = i.value); else if (id === "bz") { B.size = +i.value; cur = null; redraw() } else if (id === "tol") B.tol = +i.value; else if (id === "grow") B.grow = +i.value; else if (id === "col") { B.col = i.value; note() } else if (id === "tz") { T2.size = +i.value; redraw() } else if (id === "op") { T2.op = i.value / 100; redraw() } else if (id === "sc2" && two) { const k = two.s0 * i.value / 100 / two.sx, m = [two.tx + two.raw.width * two.sx / 2, two.ty + two.raw.height * two.sy / 2]; two.sx *= k; two.sy *= k; two.tx = m[0] - two.raw.width * two.sx / 2; two.ty = m[1] - two.raw.height * two.sy / 2; twoMap = null; redraw() } });
      root.addEventListener("change", e => { const i = e.target; if (i.dataset.ai) { if (i.dataset.ai === "gl") AI.gl = i.checked; else if (i.dataset.ai === "on") { const n = +i.closest("li").dataset.i, y = $(".kc-al").scrollTop; AI.R[n].on = i.checked; aiDraw(); $(".kc-al").scrollTop = y; $(`.kc-al li[data-i="${n}"] input`).focus() } return } if (i.id === "kc_c2on") ed(l => l.c2 = i.checked ? "#c98f24" : ""); else if (i.id === "kc_dcon") ed(l => { l.dc = i.checked ? "#000000" : ""; if (i.checked && !l.dx && !l.dy && !l.db) Object.assign(l, { dx: .05, dy: .06, db: .06 }) }); else if (i.id === "kc_only") B.only = i.checked; else if (i.type === "file") { const f = i.files[0]; i.value = ""; if (f && i.closest("#kcp_ghep")) openTwo(f); return } else if (i.id === "kc_t" || i.type === "range" || i.type === "color") { commit(); if (i.type === "color") refresh(); return } else return; commit(); refresh() });
      load("Grenze Gotisch", 1).catch(() => { }).then(() => { if (!dead && doc) { chips(); refresh() } }); $("#kc_bz").max = Math.round(Math.max(doc.w, doc.h) / 6); $("#kc_tz").max = Math.round(Math.max(doc.w, doc.h) / 2.5);
    }
    const typing = () => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "") && !["range", "checkbox", "color"].includes(document.activeElement.type);
    const key = e => {
      if (!doc || dead || !$(".kc")) return; const m = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(); if (e.key === "Escape") { if (pickCb) { pickCb = null; el.classList.remove("kc-pk"); say("") } else if (!$(".kc-fl").hidden) { $(".kc-fl").hidden = true; $(".kc-fb").focus() } return } if (typing()) return;
      if (m && (k === "z" || k === "y")) { e.preventDefault(); step(k === "y" || e.shiftKey ? 1 : -1); return } if (e.key === " " && document.activeElement === cvs()) { e.preventDefault(); space = true; return } const l = tab === "chu" && doc.L[sel]; if (!l) return;
      if (m && k === "d") { e.preventDefault(); ACT.dup(); return } if (document.activeElement !== cvs()) return; if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); ACT.del(); return } const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) { e.preventDefault(); const s = (e.shiftKey ? 10 : 1) * Math.max(1, doc.w / 1200); l.x += d[0] * s; l.y += d[1] * s; redraw() }
    };
    const keyup = e => { if (e.key === " ") space = false; if (/^Arrow/.test(e.key) && doc && document.activeElement === cvs()) commit() };
    const has = e => [...(e.dataTransfer?.types || [])].includes("Files"), over = e => { if (has(e)) e.preventDefault() }, take = F => { const f = [...F].find(x => /^image\//.test(x.type)); if (!f) return toast("Hãy chọn tệp ảnh PNG, JPG hoặc WebP."); if (!doc) open(f); else if (tab === "ghep") openTwo(f); else toast("Muốn mở ảnh khác, bấm Mở ảnh khác ở cuối bảng.") }, drop = e => { if (e.dataTransfer?.files?.length) { e.preventDefault(); take(e.dataTransfer.files) } }, paste = e => { if (typing()) return; const F = [...(e.clipboardData?.files || [])]; if (F.length) { e.preventDefault(); take(F) } }, hide = () => { if (document.hidden && doc) { commit(); save() } };
    const RO = new ResizeObserver(() => { if (!doc || !$(".kc-cv")) return; const w = cw, h = ch, b = $(".kc-cv"); if (b.clientWidth === w && b.clientHeight === h) return; const c = img([w / 2, h / 2]); size(); view.x = cw / 2 - c[0] * view.z; view.y = ch / 2 - c[1] * view.z; if (!w) fit(); else { hold(); redraw() } }); RO.observe(el);
    addEventListener("keydown", key); addEventListener("keyup", keyup); addEventListener("dragover", over); addEventListener("drop", drop); addEventListener("paste", paste); document.addEventListener("visibilitychange", hide);
    if (book) openBook(book); else if (files?.[0]) open(files[0]); else start();
    return { open: f => open(f), dispose() { if (doc) { commit(); save() } dead = true; clearTimeout(saveT); cancelAnimationFrame(raf); RO.disconnect(); W?.terminate(); jobs.clear(); removeEventListener("keydown", key); removeEventListener("keyup", keyup); removeEventListener("dragover", over); removeEventListener("drop", drop); removeEventListener("paste", paste); document.removeEventListener("visibilitychange", hide); el.classList.remove("kc-pk"); delete el.dataset.tab } };
  }
  window.KCHU = { mount, FONTS, KIEU, paint: l => paint(clean(l)), load };
})();
