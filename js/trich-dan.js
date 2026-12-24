/* Kenrori: Thẻ trích dẫn. Người đọc chọn một câu trong chương, web vẽ thành ảnh để đăng Facebook, Discord.
   window.KTRICH = { grab(vùng chọn), suggest(rd), open({ range } hoặc { q, before, after } hoặc bỏ trống) }
   - q, before, after: mảng đoạn văn. before và after là phần chữ quanh câu trích, dùng cho mẫu Trang sách.
   - Mọi thứ vẽ bằng canvas trên máy người đọc, không gửi gì lên mạng. Phông lấy trong fonts/chu. */
(() => {
  const MAX = 420, S = d => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mk = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c };
  const RATIO = [["doc", "Dọc", 1080, 1350], ["vuong", "Vuông", 1080, 1080], ["ngang", "Ngang", 1200, 675], ["story", "Story", 1080, 1920]];

  /* ---------- Lấy câu và chữ xung quanh ---------- */
  const tidy = t => t.replace(/[ \t\u00a0\n]+/g, " ").trim();
  const text = n => { const c = n.cloneNode(true); c.querySelectorAll?.("button,.fn,img,figure,script,style,.kemb").forEach(x => x.remove()); return c.textContent }; // bỏ số chú thích và ảnh
  const blocks = rd => [...rd.querySelectorAll("p,h2,h3,h4,li,blockquote")].filter(p => !p.closest("figure,.kemb") && !p.querySelector("p,li") && tidy(text(p)));
  function grab(r) {
    const rd = document.getElementById("rd"); if (!rd || !r || r.collapsed || !rd.contains(r.startContainer) || !rd.contains(r.endContainer)) return null;
    const B = blocks(rd), I = B.map((p, i) => r.intersectsNode(p) ? i : -1).filter(i => i >= 0), q = []; if (!I.length) return null; let head = "", tail = "";
    for (const i of I) { const p = B[i], a = document.createRange(); a.selectNodeContents(p); const pre = a.cloneRange(), post = a.cloneRange(); if (p.contains(r.startContainer)) { a.setStart(r.startContainer, r.startOffset); pre.setEnd(r.startContainer, r.startOffset); head = text(pre.cloneContents()) } if (p.contains(r.endContainer)) { a.setEnd(r.endContainer, r.endOffset); post.setStart(r.endContainer, r.endOffset); tail = text(post.cloneContents()) } const t = tidy(text(a.cloneContents())); if (t) q.push(t) }
    return q.length ? { q, ...around(B, I[0], I[I.length - 1], head, tail) } : null;
  }
  // Chữ dính liền trước và sau câu trích trong cùng một đoạn được đánh dấu bằng \u0001 để vẽ tiếp trên cùng dòng
  const around = (B, a, z, head = "", tail = "") => ({ before: [...B.slice(Math.max(0, a - 6), a).map(p => tidy(text(p))), ...(tidy(head) ? [tidy(head) + "\u0001"] : [])], after: [...(tidy(tail) ? ["\u0001" + tidy(tail)] : []), ...B.slice(z + 1, z + 8).map(p => tidy(text(p)))] });
  // Gợi ý câu: lời thoại hoặc câu văn có độ dài vừa thẻ, rải đều trong chương
  function suggest(rd) {
    const B = blocks(rd), L = B.map((p, i) => { const t = tidy(text(p)), n = t.length; let s = n >= 40 && n <= 220 ? 3 - Math.abs(n - 110) / 60 : -9; if (/^["“「–—-]/.test(t)) s += 1.2; if (/[!?…]["”」]?$/.test(t)) s += .4; if (/https?:|\[|www\.|chương \d|dịch giả|trans/i.test(t)) s -= 9; return { i, t, s } }).filter(x => x.s > 0);
    const n = Math.min(12, L.length), out = []; for (let k = 0; k < n; k++) { const part = L.slice(Math.floor(k * L.length / n), Math.floor((k + 1) * L.length / n)); out.push(part.sort((a, b) => b.s - a.s)[0]) }
    return out.filter(Boolean).sort((a, b) => b.s - a.s).map(x => ({ q: [x.t], ...around(B, x.i, x.i) }));
  }
  function info() {
    const [k, a, b] = location.hash.slice(1).split("/").map(x => { try { return decodeURIComponent(x) } catch (e) { return x } }), t = s => document.querySelector(s)?.textContent.trim() || "", o = { title: t(".rh .rs"), vol: t(".rh .rv"), ch: t(".rh h1"), author: "", covers: [], file: "trich-dan" };
    if (k === "novel") { const s = (DATA.novels || []).find(x => x.slug === a); if (s) { o.author = s.author || ""; o.covers = [s.vc?.[o.vol], s.cover]; o.file = s.slug } }
    else if (k === "st") try { const m = JSON.parse(ls.get("stl:" + a) || "{}"); o.author = m.a || ""; o.covers = [m.c] } catch (e) { }
    o.covers = o.covers.filter(Boolean); return o;
  }

  /* ---------- Phông và ảnh ---------- */
  const FT = { "TD Lora": ["lora", 500, 700], "TD Playfair": ["playfair-display", 500, 800], "TD Vollkorn": ["vollkorn", 500, 800], "TD Gotisch": ["grenze-gotisch", 500, 800], "TD Be": ["be-vietnam-pro", 500, 800] };
  let fontsP = null; const fonts = () => fontsP ??= Promise.all(Object.entries(FT).flatMap(([n, [f, ...W]]) => W.flatMap(w => [["latin", "U+0000-00FF,U+0131,U+0152-0153,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122"], ["vi", "U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303,U+0309,U+0323,U+1EA0-1EF9"]].map(([s, unicodeRange]) => { const F = new FontFace(n, `url(fonts/chu/${f}-${w}-${s}.woff2)`, { weight: String(w), unicodeRange }); return F.load().then(() => document.fonts.add(F)) })))).catch(e => { fontsP = null; throw e });
  const pic = u => new Promise(ok => { const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => ok(im.naturalWidth ? im : null); im.onerror = () => ok(null); im.src = u });
  // Bìa để ở kho ảnh ngoài có thể không cho vẽ lại lên canvas: khi đó dùng bìa của cả bộ
  const cover = async L => { for (const u of L) { const im = await pic(u); if (im) try { const c = mk(24, 24), x = c.getContext("2d"); x.drawImage(im, 0, 0, 24, 24); return { im, px: x.getImageData(0, 0, 24, 24).data } } catch (e) { } } return null };
  function hue(px) { // màu nổi nhất của bìa, bỏ qua vùng xám, trắng, đen
    const H = new Float32Array(24), C = Array.from({ length: 24 }, () => [0, 0]); let best = -1; if (px) for (let i = 0; i < px.length; i += 4) { const [r, g, b] = [px[i] / 255, px[i + 1] / 255, px[i + 2] / 255], M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2; if (d < .12 || l < .12 || l > .92) continue; const h = (M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60, s = d / (1 - Math.abs(2 * l - 1)), k = Math.floor(h / 15) % 24; H[k] += s * d; C[k][0] += h * s * d; C[k][1] += s * s * d }
    for (let k = 0; k < 24; k++) if (H[k] > 0 && (best < 0 || H[k] > H[best])) best = k; return best < 0 ? { h: 300, s: .5 } : { h: C[best][0] / H[best], s: clamp(C[best][1] / H[best], .3, .9) };
  }
  const blur = (im, n = 20) => { let c = mk(n, n * im.height / im.width), x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(im, 0, 0, c.width, c.height); while (c.width < 420) { const d = mk(c.width * 2, c.height * 2), y = d.getContext("2d"); y.imageSmoothingQuality = "high"; y.drawImage(c, 0, 0, d.width, d.height); c = d } return c }; // thu nhỏ rồi phóng dần: mờ mịn, Safari không có bộ lọc mờ

  /* ---------- Dụng cụ vẽ ---------- */
  const fill = (x, im, X, Y, W, H, ay = .5) => { const k = Math.max(W / im.width, H / im.height), w = im.width * k, h = im.height * k; x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip(); x.drawImage(im, X + (W - w) / 2, Y + (H - h) * ay, w, h); x.restore() };
  const grad = (x, x0, y0, x1, y1, ...st) => { const g = x.createLinearGradient(x0, y0, x1, y1); st.forEach(([p, c]) => g.addColorStop(p, c)); return g };
  // Chuỗi không có dấu cách dài hơn khung (tiếng Nhật, địa chỉ web) thì cắt theo ký tự
  const cut = (x, k, w) => { if (x.measureText(k).width <= w) return [k]; const O = []; let c = ""; for (const g of k) { if (c && x.measureText(c + g).width > w) { O.push(c); c = g } else c += g } return c ? [...O, c] : O };
  const wrap = (x, t, w) => { const O = []; let cur = ""; for (const k of t.split(" ").flatMap(k => cut(x, k, w))) { const n = cur ? cur + " " + k : k; if (cur && x.measureText(n).width > w) { O.push(cur); cur = k } else cur = n } if (cur) O.push(cur); return O };
  // Cỡ chữ lớn nhất vừa khung, rồi thu hẹp bề ngang cho các dòng dài gần bằng nhau
  function fit(x, P, font, w, h, max, min, lh = 1.4) {
    const run = (s, W) => { x.font = font(s); const L = P.map(p => wrap(x, p, W)); return { L, n: L.flat().length, wide: Math.max(...L.flat().map(l => x.measureText(l).width), ...P.flatMap(p => p.split(" ")).filter(k => k.length <= 24).map(k => x.measureText(k).width)), h: (L.flat().length + (L.length - 1) * .45) * s * lh } }; let a = min, b = max; for (let i = 0; i < 12; i++) { const s = (a + b) / 2, r = run(s, w); r.h <= h && r.wide <= w ? a = s : b = s }
    const s = Math.floor(a), n = run(s, w).n; let lo = w * .5, hi = w; for (let i = 0; i < 8; i++) { const m = (lo + hi) / 2, r = run(s, m); r.n <= n && r.wide <= m ? hi = m : lo = m } return { s, ...run(s, hi), lh: s * lh, font: font(s) };
  }
  const put = (x, F, X, Y, al = "left", draw = (t, a, b) => x.fillText(t, a, b)) => { x.font = F.font; x.textAlign = al; x.textBaseline = "alphabetic"; let y = Y + F.lh * .74; F.L.forEach((L, i) => { if (i) y += F.lh * .45; for (const l of L) { draw(l, X, y); y += F.lh } }); x.textAlign = "left"; return y - F.lh * .74 };
  const clip = (x, t, w) => { if (x.measureText(t).width <= w) return t; while (t && x.measureText(t + "…").width > w) t = t.slice(0, -1); return t.trimEnd() + "…" };
  const lines = (x, t, w, n) => { const L = wrap(x, t, w); if (L.length <= n) return L; const O = L.slice(0, n); O[n - 1] = clip(x, L.slice(n - 1).join(" "), w); return O };
  // Nguồn: tên truyện (tối đa 2 dòng), tập và chương. Trả về chiều cao đã dùng, dry = true thì chỉ đo
  function from(x, D, X, Y, w, u, col, sub, al = "left", dry = false) {
    x.textAlign = al; x.textBaseline = "alphabetic"; let y = Y; x.font = `800 ${32 * u}px "TD Be",sans-serif`; for (const l of lines(x, D.title, w, 2)) { y += 38 * u; if (!dry) { x.fillStyle = col; x.fillText(l, X, y - 8 * u) } }
    const s = [D.vol, D.ch].filter(Boolean).join(" · "); x.font = `500 ${24 * u}px "TD Be",sans-serif`; if (s) { y += 34 * u; if (!dry) { x.fillStyle = sub; x.fillText(clip(x, s, w), X, y - 8 * u) } } x.textAlign = "left"; return y - Y;
  }
  const site = (x, X, Y, u, col, al = "right") => { x.font = `800 ${24 * u}px "TD Be",sans-serif`; x.textAlign = al; x.fillStyle = col; x.fillText("kenrori.pages.dev", X, Y); x.textAlign = "left" };

  /* ---------- Các mẫu. d(x, W, H, D): x là bút vẽ, D: nội dung đã sẵn sàng ---------- */
  const KIEU = [
    { id: "sach", t: "Trang sách", d(x, W, H, D) { // trang in có tô bút dạ quang, chữ xung quanh là chữ thật trong chương
      const wide = W > H, u = Math.min(W, H) / 1080, foot = (wide ? 200 : 168) * u, len = D.q.join("").length, s = clamp((wide ? 40 : 54) - len / (wide ? 18 : 13), 27, 50) * (wide ? 1.3 : 1) * u, lh = s * 1.66, mx = (wide ? 200 : 104) * u, w = W - mx * 2, sp = [], add = (t, h) => t.split(" ").filter(Boolean).forEach(k => sp[sp.length - 1].push({ k, h }));
      x.fillStyle = "#f7f5f1"; x.fillRect(0, 0, W, H); const g = x.createRadialGradient(W * .3, H * .2, 0, W * .4, H * .4, Math.max(W, H)); g.addColorStop(0, "#fff"); g.addColorStop(1, "#e4e0da"); x.fillStyle = g; x.fillRect(0, 0, W, H);
      D.before.forEach(t => { sp.push([]); add(t.replace("\u0001", ""), 0) }); D.q.forEach((t, i) => { if (i || !D.before.at(-1)?.endsWith("\u0001")) sp.push([]); add(t, 1) }); D.after.forEach(t => { if (t[0] !== "\u0001") sp.push([]); add(t.replace("\u0001", ""), 0) });
      x.font = `500 ${s}px "TD Vollkorn",serif`; const gap = x.measureText(" ").width, L = []; for (const p of sp) { let cur = [], cw = s * 1.4; const end = last => { if (cur.length) L.push({ W: cur, w: cw, last, ind: cur.ind }); cur = []; cw = 0 }; cur.ind = true; for (const k of p.flatMap(k => cut(x, k.k, w * .8).map(c => ({ k: c, h: k.h })))) { const kw = x.measureText(k.k).width; if (cur.length && cw + gap + kw > w) { end(false); cur.ind = false } cw += (cur.length ? gap : 0) + kw; cur.push({ ...k, w: kw }) } end(true) }
      const hi = L.map((l, i) => l.W.some(k => k.h) ? i : -1).filter(i => i >= 0), mid = (hi[0] + hi[hi.length - 1] + 1) / 2, page = H - foot; let top = page * .5 - mid * lh; const low = page * .88 - top - L.length * lh; if (low > 0) top += Math.min(low, page * .2); else if (top > page * .16) top -= Math.min(top - page * .16, page * .2); x.save(); x.beginPath(); x.rect(0, 0, W, H - foot); x.clip(); x.translate(W / 2, H / 2); x.rotate(-.022); x.translate(-W / 2, -H / 2); x.textBaseline = "alphabetic";
      const pos = L.map(l => { const free = l.last ? 0 : (w - l.w) / Math.max(1, l.W.length - 1); let X = mx + (l.ind ? s * 1.4 : 0); return l.W.map(k => { const a = X; X += k.w + gap + free; return a }) });
      L.forEach((l, i) => { const y = top + i * lh; if (y > H || y < -lh * 2) return; const h = l.W.map((k, j) => k.h ? j : -1).filter(j => j >= 0); if (h.length) { const a = pos[i][h[0]] - s * .16, b = pos[i][h[h.length - 1]] + l.W[h[h.length - 1]].w + s * .16; x.fillStyle = `hsl(${D.hue.h} 95% 78% / .82)`; x.beginPath(); const o = (i % 3 - 1) * s * .03; x.moveTo(a, y + lh * .17 + o); x.lineTo(b + s * .05, y + lh * .14 - o); x.lineTo(b, y + lh * .87 + o); x.lineTo(a - s * .06, y + lh * .9 - o); x.closePath(); x.fill() } });
      L.forEach((l, i) => { const y = top + i * lh + lh * .68; if (y > H + lh || y < -lh) return; l.W.forEach((k, j) => { x.fillStyle = k.h ? "#17131c" : "#5c5662"; x.fillText(k.k, pos[i][j], y) }) }); x.restore();
      const f = clamp(top + hi[0] * lh, 1, page * .24), e = clamp(page - top - (hi[hi.length - 1] + 1) * lh, 1, page * .24); x.fillStyle = grad(x, 0, 0, 0, f, [0, "#f7f5f1"], [1, "#f7f5f100"]); x.fillRect(0, 0, W, f); x.fillStyle = grad(x, 0, page - e, 0, page, [0, "#edeae500"], [1, "#edeae5"]); x.fillRect(0, page - e, W, e); /* chỉ làm mờ chữ xung quanh, không phủ lên câu trích */ x.fillStyle = grad(x, 0, 0, W * .1, 0, [0, "#2a203322"], [1, "#2a203300"]); x.fillRect(0, 0, W * .1, H);
      const c = `hsl(${D.hue.h} ${D.hue.s * 60}% 17%)`, v = foot / 168; x.fillStyle = c; x.fillRect(0, H - foot, W, foot); let X = 48 * v; if (D.cover) { const h = foot - 44 * v, k = h * D.cover.width / D.cover.height; x.drawImage(D.cover, X, H - foot + 22 * v, k, h); X += k + 28 * v } x.font = `800 ${24 * v}px "TD Be",sans-serif`; const rw = x.measureText("kenrori.pages.dev").width, tw = W - X - rw - 96 * v, h = from(x, D, X, 0, tw, v, "", "", "left", true); from(x, D, X, H - foot / 2 - h / 2 - 2 * v, tw, v, "#fff", "#ffffffb8"); site(x, W - 48 * v, H - foot / 2 + 9 * v, v, `hsl(${D.hue.h} 90% 82%)`);
    } },
    { id: "bia", t: "Bìa truyện", d(x, W, H, D) {
      const wide = W > H, u = Math.min(W, H) / 1080 * (wide ? 1.35 : 1), h = D.hue.h, ink = `hsl(${h} ${D.hue.s * 55}% 9%)`; x.fillStyle = ink; x.fillRect(0, 0, W, H);
      if (wide) { const cw = D.cover ? H * .72 : 0; if (D.cover) { fill(x, D.cover, W - cw, 0, cw, H, .3); x.fillStyle = grad(x, W - cw, 0, W - cw + 90 * u, 0, [0, ink], [1, `hsl(${h} ${D.hue.s * 55}% 9% / 0)`]); x.fillRect(W - cw - 1, 0, 92 * u, H) } const w = W - cw - 100 * u, F = fit(x, D.q, s => `500 ${s}px "TD Lora",serif`, w, H - 260 * u, 62 * u, 20 * u); x.fillStyle = "#fff"; put(x, F, 60 * u, 56 * u + (H - 260 * u - F.h) / 2); const th = from(x, D, 0, 0, w, u, "", "", "left", true); from(x, D, 60 * u, H - 78 * u - th, w, u, `hsl(${h} 90% 84%)`, "#ffffffb8"); site(x, 60 * u, H - 42 * u, u * .85, "#ffffff99", "left"); return }
      const F = fit(x, D.q, s => `500 ${s}px "TD Lora",serif`, W - 144 * u, H * .42, 66 * u, 25 * u), bot = 206 * u, y = H - bot - F.h - 34 * u; if (D.cover) fill(x, D.cover, 0, 0, W, Math.max(H * .72, y + 120 * u), .22); const a = Math.max(0, y - H * .3); x.fillStyle = grad(x, 0, a, 0, y + 10 * u, [0, `hsl(${h} ${D.hue.s * 55}% 9% / 0)`], [.72, `hsl(${h} ${D.hue.s * 55}% 9% / .9)`], [1, ink]); x.fillRect(0, a, W, H - a);
      x.fillStyle = "#fff"; put(x, F, 72 * u, y); const th = from(x, D, 0, 0, W - 420 * u, u, "", "", "left", true); from(x, D, 72 * u, H - 66 * u - th, W - 420 * u, u, `hsl(${h} 90% 84%)`, "#ffffffb8"); site(x, W - 72 * u, H - 74 * u, u, "#ffffffa6");
    } },
    { id: "phim", t: "Phụ đề phim", d(x, W, H, D) { // khung phim có hai dải đen, câu trích là phụ đề
      const wide = W > H, u = Math.min(W, H) / 1080 * (wide ? 1.35 : 1), bar = wide ? H * .15 : H > W * 1.5 ? H * .2 : H * .14; x.fillStyle = "#08070a"; x.fillRect(0, 0, W, H); const h = H - bar * 2; if (D.cover) { if (wide) { fill(x, D.blur, 0, bar, W, h); x.fillStyle = "#0004"; x.fillRect(0, bar, W, h) } fill(x, D.cover, 0, bar, W, h, .16) } else { x.fillStyle = `hsl(${D.hue.h} 40% 28%)`; x.fillRect(0, bar, W, h) }
      x.fillStyle = grad(x, 0, H - bar - h * .62, 0, H - bar, [0, "#0000"], [1, "#000c"]); x.fillRect(0, H - bar - h * .62, W, h * .62); const F = fit(x, D.q, s => `500 ${s}px "TD Be",sans-serif`, W - 130 * u, h * .46, 50 * u, 22 * u, 1.38); x.lineJoin = "round"; x.lineWidth = F.s * .17; x.strokeStyle = "#0b0a0e"; x.fillStyle = "#fff6d8"; put(x, F, W / 2, H - bar - F.h - 34 * u, "center", (t, a, b) => { x.strokeText(t, a, b); x.fillText(t, a, b) });
      const k = u * Math.min(1, bar / (150 * u)), hh = from(x, D, 0, 0, W - 420 * k, k, "", "", "left", true); from(x, D, 60 * k, H - bar / 2 - hh / 2, W - 420 * k, k, "#fff", "#ffffff99"); site(x, W - 60 * k, H - bar / 2 + 8 * k, k, "#ffffff99");
    } },
    { id: "gothic", t: "Gothic", d(x, W, H, D) {
      const wide = W > H, u = Math.min(W, H) / 1080 * (wide ? 1.35 : 1), h = D.hue.h; x.fillStyle = "#0d0a10"; x.fillRect(0, 0, W, H); if (D.cover) { fill(x, D.cover, 0, 0, W, H, .25); x.fillStyle = "#0c0910b8"; x.fillRect(0, 0, W, H) } const g = x.createRadialGradient(W / 2, H * .45, 0, W / 2, H * .45, Math.hypot(W, H) * .56); g.addColorStop(0, "#0c091000"); g.addColorStop(1, "#0a070d"); x.fillStyle = g; x.fillRect(0, 0, W, H);
      const F = fit(x, D.q, s => `500 ${s}px "TD Gotisch",serif`, W - 170 * u, H - (wide ? 280 : 400) * u, 92 * u, 28 * u, 1.24), y = (H - (wide ? 160 : 170) * u - F.h) / 2 + (wide ? 0 : 20) * u; x.save(); x.fillStyle = "#fff"; for (const [b, a] of [[F.s * .5, .95], [F.s * .22, 1], [F.s * .08, 1]]) { x.shadowColor = `hsl(${h} 88% 44% / ${a})`; x.shadowBlur = b; put(x, F, W / 2, y, "center") } x.restore();
      const th = from(x, D, 0, 0, W - 160 * u, u, "", "", "left", true); from(x, D, W / 2, H - (wide ? 66 : 88) * u - th, W - 160 * u, u, "#fff", "#ffffffa6", "center"); site(x, W / 2, H - (wide ? 32 : 50) * u, u * .85, `hsl(${h} 90% 76%)`, "center");
    } },
    { id: "mau", t: "Màu bìa", d(x, W, H, D) {
      const wide = W > H, u = Math.min(W, H) / 1080 * (wide ? 1.35 : 1), h = D.hue.h, s = Math.max(.6, D.hue.s); x.fillStyle = `hsl(${h} ${Math.round(s * 88)}% 80%)`; x.fillRect(0, 0, W, H); const ink = `hsl(${h} ${Math.round(s * 70)}% 15%)`, cw = (wide ? 190 : 210) * u, ch = D.cover ? cw * D.cover.height / D.cover.width : 0, bot = Math.max(ch, 190 * u), px = 76 * u, F = fit(x, D.q, k => `800 ${k}px "TD Playfair",serif`, W - px * 2, H - bot - px * 2.5, 104 * u, 25 * u, 1.3);
      x.fillStyle = ink; put(x, F, px, px + Math.max(0, H - bot - px * 2.5 - F.h) * .42); if (D.cover) { x.save(); x.shadowColor = `hsl(${h} 60% 20% / .45)`; x.shadowBlur = 34 * u; x.shadowOffsetY = 14 * u; x.drawImage(D.cover, px, H - px - ch, cw, ch); x.restore() } const X = px + (D.cover ? cw + 36 * u : 0), w = W - X - px, th = from(x, D, X, 0, w, u, "", "", "left", true); from(x, D, X, H - px - th - 44 * u, w, u, ink, `hsl(${h} ${Math.round(s * 45)}% 24%)`); site(x, X, H - px, u, `hsl(${h} ${Math.round(s * 80)}% 26%)`, "left");
    } },
    { id: "seirin", t: "Seirin kể", d(x, W, H, D) { // dùng thẳng hình Seirin và nền trong bộ mascot, không vẽ lại
      const wide = W > H, u = Math.min(W, H) / 1080 * (wide ? 1.35 : 1); if (D.night) fill(x, D.night, 0, 0, W, H, .5); else { x.fillStyle = "#2a1a56"; x.fillRect(0, 0, W, H) } x.fillStyle = grad(x, 0, 0, 0, H, [0, "#160c36d9"], [.6, "#1b1040b0"], [1, "#160c36f2"]); x.fillRect(0, 0, W, H);
      const z = (wide ? 400 : H > W * 1.5 ? 620 : 450) * u, F = fit(x, D.q, s => `500 ${s}px "TD Lora",serif`, wide ? W - z - 90 * u : W - 150 * u, wide ? H - 270 * u : H - z - 260 * u, 64 * u, 24 * u), y = wide ? (H - 170 * u - F.h) / 2 + 10 * u : 96 * u + Math.max(0, H - z - 260 * u - F.h) * .4;
      if (D.seirin) x.drawImage(D.seirin, W - z * (wide ? 1.02 : .98), H - z * .97, z, z); x.fillStyle = "#fff"; put(x, F, 75 * u, y); const w = W - z - 85 * u, th = from(x, D, 0, 0, w, u, "", "", "left", true); from(x, D, 75 * u, H - 90 * u - th, w, u, "#ffd9f4", "#ffffffb8"); site(x, 75 * u, H - 48 * u, u * .9, "#ff9be6", "left");
    } }
  ];
  const render = (k, W, H, D, scale = 1) => { const c = mk(W * scale, H * scale), x = c.getContext("2d"); x.scale(scale, scale); x.imageSmoothingQuality = "high"; k.d(x, W, H, D); return c };

  /* ---------- Hộp làm thẻ ---------- */
  let shut = null;
  async function open(o) {
    shut?.(); const back = document.activeElement, rd = document.getElementById("rd"), I = info(), url = location.href, R = rd ? suggest(rd) : [];
    const pick = o?.range ? grab(o.range) : o?.q ? o : null; let cur = pick || R[0] || null, at = pick ? -1 : 0, D = null, kieu = KIEU.find(k => k.id === ls.get("td_kieu")) || KIEU[0], ti = RATIO.find(r => r[0] === ls.get("td_ti")) || RATIO[0], tm = 0, dead = false;
    const d = document.createElement("div"); d.id = "tdbx"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-labelledby", "td_h");
    d.innerHTML = `<div class="tdp"><div class="tdh"><b id="td_h">Thẻ trích dẫn</b><button type="button" class="tdx" data-a="x" aria-label="Đóng">${S('<path d="M6 6l12 12M18 6 6 18"/>')}</button></div>
<div class="tdv"><canvas role="img" aria-label="Xem trước thẻ trích dẫn"></canvas><p class="tdw" role="status">Đang vẽ thẻ...</p></div>
<div class="tds"><h3>Mẫu thẻ</h3><div class="tdk" role="radiogroup" aria-label="Mẫu thẻ">${KIEU.map(k => `<button type="button" role="radio" data-k="${k.id}"><canvas aria-hidden="true"></canvas><span>${k.t}</span></button>`).join("")}</div>
<h3>Khổ ảnh</h3><div class="tdr" role="radiogroup" aria-label="Khổ ảnh">${RATIO.map(r => `<button type="button" role="radio" data-r="${r[0]}">${r[1]}</button>`).join("")}</div>
<div class="tdq"><label for="td_q">Câu trích</label>${R.length > 1 ? `<button type="button" class="lnk" data-a="next">${S('<path d="M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5"/>')}Gợi ý câu khác</button>` : ""}</div><textarea id="td_q" rows="4" maxlength="${MAX}" spellcheck="false"></textarea>
<div class="tda"><button type="button" class="btn pri" data-a="dl">${S('<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>')}<span>Tải ảnh</span></button><button type="button" class="btn" data-a="share" hidden>${S('<path d="M12 15V4M8 7.5 12 3.5l4 4M5 12v7.5h14V12"/>')}<span>Chia sẻ</span></button><button type="button" class="btn" data-a="cp" title="Chép ảnh" hidden>${S('<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 5.5v-1h-11v11h1"/>')}<span>Chép ảnh</span></button><button type="button" class="btn" data-a="link" title="Chép link chương">${S('<path d="M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1"/>')}<span>Chép link chương</span></button></div></div></div>`;
    document.body.append(d); document.documentElement.classList.add("tdon"); const $$ = s => d.querySelector(s), ta = $$("textarea");
    const key = e => { if (e.key === "Escape") { e.stopPropagation(); close() } else if (e.key === "Tab") { const F = [...d.querySelectorAll("button,textarea")].filter(b => !b.disabled && b.tabIndex >= 0 && b.offsetParent), a = F[0], z = F[F.length - 1]; if (!d.contains(document.activeElement)) { e.preventDefault(); a.focus() } else if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus() } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus() } } else if (!d.contains(e.target)) e.stopPropagation() }; // phím mũi tên của trang đọc không được chuyển chương khi hộp đang mở
    const close = shut = () => { if (dead) return; dead = true; shut = null; clearTimeout(tm); d.remove(); document.documentElement.classList.remove("tdon"); removeEventListener("keydown", key, true); removeEventListener("hashchange", close); back?.focus?.({ preventScroll: true }) };
    addEventListener("keydown", key, true); addEventListener("hashchange", close); const load = q => { cur = q; ta.value = (q?.q.join("\n") || "").slice(0, MAX) }; load(cur);
    const words = () => ta.value.split("\n").map(tidy).filter(Boolean), mark = () => { d.querySelectorAll("[data-k],[data-r]").forEach(b => { const on = b.dataset.k ? b.dataset.k === kieu.id : b.dataset.r === ti[0]; b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1 }) };
    const data = () => ({ ...D, q: words(), before: cur?.before || [], after: cur?.after || [] });
    const draw = () => { if (dead || !D) return; const v = data(), no = !v.q.length, w = $$(".tdw"); w.hidden = !no; if (no) w.textContent = "Hãy nhập một câu."; d.querySelectorAll('.tda [data-a]:not([data-a="link"])').forEach(b => b.disabled = no); const c = $$(".tdv canvas"); c.hidden = no; if (no) return; const m = render(kieu, ti[2], ti[3], v); c.width = m.width; c.height = m.height; c.getContext("2d").drawImage(m, 0, 0); c.setAttribute("aria-label", "Xem trước: " + v.q.join(" ")); clearTimeout(draw.t); draw.t = setTimeout(() => { if (!dead) KIEU.forEach(k => { const t = $$(`[data-k="${k.id}"] canvas`), n = render(k, 1080, 1350, v, .17); t.width = n.width; t.height = n.height; t.getContext("2d").drawImage(n, 0, 0) }) }, 60) };
    const file = () => new Promise((ok, no) => render(kieu, ti[2], ti[3], data()).toBlob(b => b ? ok(new File([b], `${I.file}-trich-dan.png`, { type: "image/png" })) : no(new Error("Máy không đủ bộ nhớ")), "image/png"));
    ta.oninput = () => { clearTimeout(tm); tm = setTimeout(draw, 160) };
    d.addEventListener("keydown", e => { e.stopPropagation(); const g = e.target.closest('[role="radiogroup"]'), n = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!g || !n) return; e.preventDefault(); const L = [...g.children], b = L[(L.indexOf(document.activeElement) + n + L.length) % L.length]; b.click(); b.focus() });
    d.addEventListener("click", async e => {
      if (e.target === d) return close(); const b = e.target.closest("[data-a],[data-k],[data-r]"); if (!b) return; if (b.dataset.k) { kieu = KIEU.find(k => k.id === b.dataset.k); ls.set("td_kieu", kieu.id); mark(); return draw() } if (b.dataset.r) { ti = RATIO.find(r => r[0] === b.dataset.r); ls.set("td_ti", ti[0]); mark(); return draw() }
      const a = b.dataset.a; if (a === "x") return close(); if (a === "next") { at = (at + 1) % R.length; load(R[at]); return draw() } if (a === "link") { toast(await copyText(url) ? "Đã chép link chương" : "Trình duyệt chặn sao chép"); return }
      try {
        if (a === "cp") { await navigator.clipboard.write([new ClipboardItem({ "image/png": file() })]); return toast("Đã chép ảnh, dán vào Discord hoặc Facebook được rồi") }
        const f = await file(); if (a === "share") return await navigator.share({ files: [f], title: I.title, text: `${I.title}\n${url}` }); const l = document.createElement("a"); l.href = URL.createObjectURL(f); l.download = f.name; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(l.href), 60000); window.SEI?.flash?.("happy");
      } catch (x) { if (x?.name !== "AbortError") toast(a === "cp" ? "Trình duyệt không cho chép ảnh. Hãy bấm Tải ảnh." : "Chưa làm được: " + (x?.message || "lỗi không rõ")) }
    });
    try { $$('[data-a="share"]').hidden = !navigator.canShare?.({ files: [new File([""], "a.png", { type: "image/png" })] }) } catch (e) { } $$('[data-a="cp"]').hidden = !(window.ClipboardItem && navigator.clipboard?.write); mark(); $$('[data-a="dl"]').focus({ preventScroll: true });
    try { const [, c, night, seirin] = await Promise.all([fonts().catch(() => toast("Chưa tải được phông, thẻ tạm dùng phông của máy")), cover(I.covers), pic("img/cong-cu/dich-nen.webp"), pic("img/seirin/seirin-reading.webp")]); if (dead) return; D = { ...I, cover: c?.im, blur: c && blur(c.im), hue: hue(c?.px), night, seirin }; draw() } catch (e) { if (!dead) $$(".tdw").textContent = "Không vẽ được thẻ: " + e.message }
  }
  window.KTRICH = { grab, suggest, open, KIEU: KIEU.map(k => k.id) };
})();
