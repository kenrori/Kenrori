/* Kenrori: đọc và tạo file EPUB ngay trên trình duyệt, không cần thư viện ngoài.
   window.KEPUB = { zip, build, read, save, imgData }
   - build(o): tạo EPUB 3 (kèm toc.ncx cho máy đọc cũ) từ danh sách chương, trả về Blob.
   - read(file): đọc EPUB cho Công cụ dịch, trả về { title, author, chapters, images, gal, cover }.
     chapters: [{ t, text, np, im: [{ i, p }] }]: ảnh images[i] nằm sau đoạn thứ p trong np đoạn (np, im chỉ có khi chương có ảnh).
     gal: [{ at, t, im: [i] }]: trang chỉ có ảnh, đứng trước chương thứ at. cover: số thứ tự ảnh bìa hoặc -1.
   - weave(L, B): ghép ảnh vào bản dịch để đưa cho build. Chương có k (số thứ tự trong bộ) thì trả lại k.
   - imgData(url): tải ảnh về để nhét vào EPUB; ảnh WebP/AVIF đổi sang JPEG cho máy đọc cũ mở được. */
(() => {
  const enc = new TextEncoder();
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0 } return t })();
  const crc32 = d => { let c = -1; for (let i = 0; i < d.length; i++) c = CRC[(c ^ d[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0 };
  const deflate = async d => { if (!window.CompressionStream) return null; try { return new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer()) } catch (e) { return null } };

  // Ghi file .zip (file đầu tiên "mimetype" không nén, đúng chuẩn EPUB)
  async function zip(files) {
    const parts = [], cd = []; let off = 0;
    for (const f of files) {
      const name = enc.encode(f.name), raw = typeof f.data === "string" ? enc.encode(f.data) : f.data, crc = crc32(raw), fl = f.name === "mimetype" ? 0 : 0x0800;
      let comp = raw, m = 0; if (!f.store) { const z = await deflate(raw); if (z && z.length < raw.length) { comp = z; m = 8 } }
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, fl, true); lh.setUint16(8, m, true); lh.setUint16(10, 0, true); lh.setUint16(12, 0x21, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, comp.length, true); lh.setUint32(22, raw.length, true); lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
      parts.push(new Uint8Array(lh.buffer), name, comp);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, fl, true); ch.setUint16(10, m, true); ch.setUint16(12, 0, true); ch.setUint16(14, 0x21, true);
      ch.setUint32(16, crc, true); ch.setUint32(20, comp.length, true); ch.setUint32(24, raw.length, true); ch.setUint16(28, name.length, true); ch.setUint32(42, off, true);
      cd.push(new Uint8Array(ch.buffer), name); off += 30 + name.length + comp.length;
    }
    const cds = cd.reduce((a, b) => a + b.length, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cds, true); e.setUint32(16, off, true);
    return new Blob([...parts, ...cd, new Uint8Array(e.buffer)], { type: "application/epub+zip" });
  }

  // Chữ an toàn cho XHTML (bỏ ký tự điều khiển mà XML không cho phép)
  const X = s => String(s == null ? "" : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  // Trình bày như sách in: số chương nằm riêng một dòng trên tên chương, dấu ngăn cảnh đứng giữa trang
  const book = h => h.replace(/^<h1>\s*((?:Chương|Hồi|Quyển|Phần|Tập|Chapter)\s+[\d.]+)\s*[:.–—-]\s*(?=\S)([^<]+)<\/h1>/i, '<h1><span class="no">$1</span><br/>$2</h1>').replace(/<p>\s*([*＊◆◇■□●○★☆※~～\-–—―_=.·•＿\s]{1,30})\s*<\/p>/g, (m, t) => /^[.…\s]+$/.test(t) ? m : `<p class="sb">${t.trim()}</p>`);
  const page = (title, body, lang) => `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${lang}" lang="${lang}">
<head><meta charset="utf-8"/><title>${X(title)}</title><link rel="stylesheet" type="text/css" href="../style.css"/></head>
<body>${book(body)}</body></html>`;
  const CSS = `body{font-family:serif;line-height:1.7;margin:0 4%;text-align:justify}
h1{font-size:1.4em;line-height:1.4;text-align:center;text-indent:0;margin:3em 0 2em;page-break-after:avoid}h1 .no{font-size:.7em;font-weight:normal;letter-spacing:.06em}h2.vol{font-size:1.8em;text-align:center;margin:30% 0 0}
p{margin:0;text-indent:1.4em;orphans:2;widows:2}h1+p,.sb+p,figure+p{text-indent:0}p.c{text-indent:0;text-align:center}p.sb{text-indent:0;text-align:center;margin:1.4em 0}.about p{margin:0 0 .8em}
figure{margin:1em 0;text-align:center;page-break-inside:avoid}figure img{max-width:100%;max-height:95vh}figcaption{font-size:.85em;opacity:.75}
sup a{text-decoration:none}aside.fn{font-size:.9em;margin:.4em 0;padding-left:1em;text-indent:-1em}hr.fnl{margin:2em 30% 1em;border:0;border-top:1px solid #999}
.cover{text-align:center;margin:0;padding:0}.cover img{max-width:100%;max-height:100vh}.about{font-size:.9em}.about p{text-indent:0}`;
  const extOf = t => ({ "image/jpeg": "jpg", "image/png": "png", "image/gif": "gif", "image/webp": "webp", "image/svg+xml": "svg", "image/avif": "avif" })[t] || "jpg";

  /* o = { title, author, lang, desc, publisher, source, cover: {data, type} | null,
          chapters: [{ t, vol, html, bare }]   (bare: trang ảnh, không in tên chương; html: phần thân chương, dùng <img src="img:N"> trỏ tới o.images[N])
          images: [{ data, type }] } */
  async function build(o) {
    const lang = o.lang || "vi", id = "urn:uuid:" + (crypto.randomUUID ? crypto.randomUUID() : Date.now() + "-" + Math.random().toString(16).slice(2));
    const now = new Date().toISOString().replace(/\.\d+Z$/, "Z"), F = [], man = [], spine = [], nav = [];
    F.push({ name: "mimetype", data: "application/epub+zip", store: true });
    F.push({ name: "META-INF/container.xml", data: `<?xml version="1.0" encoding="UTF-8"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>` });
    F.push({ name: "OEBPS/style.css", data: CSS }); man.push(`<item id="css" href="style.css" media-type="text/css"/>`);
    (o.images || []).forEach((im, i) => { if (!im) return; const n = `images/i${i}.${extOf(im.type)}`; im.href = n; F.push({ name: "OEBPS/" + n, data: im.data, store: true }); man.push(`<item id="i${i}" href="${n}" media-type="${im.type}"/>`) });
    if (o.cover) {
      const n = "images/cover." + extOf(o.cover.type); F.push({ name: "OEBPS/" + n, data: o.cover.data, store: true });
      man.push(`<item id="cover-img" href="${n}" media-type="${o.cover.type}" properties="cover-image"/>`);
      F.push({ name: "OEBPS/text/cover.xhtml", data: page(o.title, `<div class="cover"><img src="../${n}" alt="${X(o.title)}"/></div>`, lang) });
      man.push(`<item id="cover" href="text/cover.xhtml" media-type="application/xhtml+xml"/>`); spine.push(`<itemref idref="cover"/>`);
    }
    // Trang giới thiệu
    const about = `<h1>${X(o.title)}</h1>${o.author ? `<p class="c">${X(o.author)}</p>` : ""}<div class="about">${o.desc ? String(o.desc).split(/\n+/).filter(Boolean).map(x => `<p>${X(x)}</p>`).join("") : ""}${o.source ? `<p class="c"><small>${X(o.source)}</small></p>` : ""}</div>`;
    F.push({ name: "OEBPS/text/about.xhtml", data: page(o.title, about, lang) }); man.push(`<item id="about" href="text/about.xhtml" media-type="application/xhtml+xml"/>`); spine.push(`<itemref idref="about"/>`);
    let vol = null, vi = 0;
    o.chapters.forEach((c, i) => {
      if (c.vol && c.vol !== vol) { vol = c.vol; vi++; const n = `text/v${vi}.xhtml`; F.push({ name: "OEBPS/" + n, data: page(c.vol, `<h2 class="vol">${X(c.vol)}</h2>`, lang) }); man.push(`<item id="v${vi}" href="${n}" media-type="application/xhtml+xml"/>`); spine.push(`<itemref idref="v${vi}"/>`); nav.push({ t: c.vol, href: n, kids: [] }) }
      const n = `text/c${String(i + 1).padStart(4, "0")}.xhtml`;
      const body = String(c.html || "").replace(/src="img:(\d+)"/g, (m, k) => { const im = (o.images || [])[+k]; return im ? `src="../${im.href}"` : 'src=""' });
      F.push({ name: "OEBPS/" + n, data: page(c.t, (c.bare ? "" : `<h1>${X(c.t)}</h1>`) + body, lang) });
      man.push(`<item id="c${i + 1}" href="${n}" media-type="application/xhtml+xml"/>`); spine.push(`<itemref idref="c${i + 1}"/>`);
      const it = { t: c.t, href: n }; if (vol && nav.length && nav[nav.length - 1].kids) nav[nav.length - 1].kids.push(it); else nav.push(it);
    });
    const li = L => L.map(x => `<li><a href="${x.href}">${X(x.t)}</a>${x.kids && x.kids.length ? `<ol>${li(x.kids)}</ol>` : ""}</li>`).join("");
    F.push({ name: "OEBPS/nav.xhtml", data: `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${lang}" lang="${lang}"><head><meta charset="utf-8"/><title>Mục lục</title><link rel="stylesheet" type="text/css" href="style.css"/></head>
<body><nav epub:type="toc" id="toc"><h1>Mục lục</h1><ol>${li(nav).replace(/href="text\//g, 'href="text/')}</ol></nav></body></html>` });
    man.push(`<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>`);
    let po = 0; const np = L => L.map(x => { po++; return `<navPoint id="n${po}" playOrder="${po}"><navLabel><text>${X(x.t)}</text></navLabel><content src="${x.href}"/>${x.kids ? np(x.kids) : ""}</navPoint>` }).join("");
    F.push({ name: "OEBPS/toc.ncx", data: `<?xml version="1.0" encoding="UTF-8"?><ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1"><head><meta name="dtb:uid" content="${id}"/></head><docTitle><text>${X(o.title)}</text></docTitle><navMap>${np(nav)}</navMap></ncx>` });
    man.push(`<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>`);
    F.push({ name: "OEBPS/content.opf", data: `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bid" xml:lang="${lang}">
<metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="bid">${id}</dc:identifier><dc:title>${X(o.title)}</dc:title><dc:language>${lang}</dc:language>${o.author ? `<dc:creator>${X(o.author)}</dc:creator>` : ""}${o.publisher ? `<dc:publisher>${X(o.publisher)}</dc:publisher>` : ""}${o.desc ? `<dc:description>${X(String(o.desc).slice(0, 2000))}</dc:description>` : ""}<meta property="dcterms:modified">${now}</meta>${o.cover ? '<meta name="cover" content="cover-img"/>' : ""}</metadata>
<manifest>${man.join("")}</manifest>
<spine toc="ncx">${spine.join("")}</spine></package>` });
    return zip(F);
  }

  // Tải ảnh để nhét vào EPUB. Ảnh WebP/AVIF đổi sang JPEG (máy đọc cũ, Kindle không mở được WebP).
  async function imgData(url) {
    const r = await fetch(url); if (!r.ok) throw new Error("Không tải được ảnh");
    let b = await r.blob(), t = (b.type || "").split(";")[0];
    if (!/^image\/(jpeg|png|gif)$/.test(t)) {
      const bm = await createImageBitmap(b), W = Math.min(bm.width, 1600), H = Math.round(bm.height * W / bm.width);
      const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.drawImage(bm, 0, 0, W, H);
      b = await new Promise(ok => cv.toBlob(ok, "image/jpeg", .86)); t = "image/jpeg";
    }
    return { data: new Uint8Array(await b.arrayBuffer()), type: t };
  }

  function save(blob, name) {
    const a = document.createElement("a"), u = URL.createObjectURL(blob);
    a.href = u; a.download = String(name || "truyen").replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 150) + ".epub";
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000);
  }

  // ---------- Đọc EPUB (cho Công cụ dịch) ----------
  async function unzip(file) {
    const buf = new Uint8Array(await file.arrayBuffer()), dv = new DataView(buf.buffer); let e = buf.length - 22;
    while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error("File này không phải EPUB hợp lệ");
    const n = dv.getUint16(e + 10, true), out = new Map(); out.bin = new Map(); let p = dv.getUint32(e + 16, true);
    for (let i = 0; i < n; i++) {
      if (dv.getUint32(p, true) !== 0x02014b50) throw new Error("File EPUB bị hỏng");
      const meth = dv.getUint16(p + 10, true), csz = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
      const name = new TextDecoder().decode(buf.subarray(p + 46, p + 46 + nl)).replace(/\\/g, "/").replace(/^\/+/, ""); p += 46 + nl + xl + cl;
      if (name.endsWith("/")) continue;
      const load = async () => {
        const st = off + 30 + dv.getUint16(off + 26, true) + dv.getUint16(off + 28, true), raw = buf.slice(st, st + csz);
        if (meth === 0) return raw;
        if (meth === 8 && window.DecompressionStream) return new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
        throw new Error("Trình duyệt này không giải nén được EPUB. Hãy dùng Chrome hoặc Edge bản mới.");
      };
      if (/\.(x?html?|xml|opf|ncx)$/i.test(name)) out.set(name, new TextDecoder().decode(await load())); else out.bin.set(name, load); // chữ đọc luôn, ảnh chỉ đọc khi có trang dùng tới
    }
    return out;
  }
  async function read(file) {
    const M = await unzip(file), xml = (s, t = "application/xml") => new DOMParser().parseFromString(s, t);
    const dir = p => p.includes("/") ? p.slice(0, p.lastIndexOf("/") + 1) : "";
    const res = (b, h) => { try { return decodeURIComponent(new URL(h, "https://e/" + b).pathname.slice(1)) } catch (e) { return "" } };
    const cont = M.get("META-INF/container.xml"), rf = cont && xml(cont).querySelector("rootfile"), opfP = rf && rf.getAttribute("full-path");
    if (!opfP || !M.has(opfP)) throw new Error("File này không phải EPUB hợp lệ");
    const opf = xml(M.get(opfP)), man = {};
    opf.querySelectorAll("manifest > item").forEach(i => { man[i.getAttribute("id")] = { href: res(dir(opfP), i.getAttribute("href") || ""), type: i.getAttribute("media-type") || "", props: i.getAttribute("properties") || "" } });
    const toc = {}, add = (b, h, t) => { const k = res(b, h).split("#")[0]; t = String(t || "").replace(/\s+/g, " ").trim(); if (k && t && !toc[k]) toc[k] = t };
    const navI = Object.values(man).find(i => /\bnav\b/.test(i.props));
    if (navI && M.has(navI.href)) { const d = xml(M.get(navI.href), "text/html"); d.querySelectorAll("nav a[href]").forEach(a => add(dir(navI.href), a.getAttribute("href"), a.textContent)) }
    if (!Object.keys(toc).length) { const sp = opf.querySelector("spine"), nx = sp && man[sp.getAttribute("toc")]; if (nx && M.has(nx.href)) { const d = xml(M.get(nx.href)); [...d.getElementsByTagName("navPoint")].forEach(p => { const c = p.getElementsByTagName("content")[0], l = p.getElementsByTagName("text")[0]; if (c && l) add(dir(nx.href), c.getAttribute("src"), l.textContent) }) } }
    const spine = [...opf.querySelectorAll("spine > itemref")].map(r => man[r.getAttribute("idref")]).filter(i => i && M.has(i.href) && !/\bnav\b/.test(i.props));
    const title = (opf.querySelector("metadata > title, metadata title") || {}).textContent || "";
    const author = [...opf.querySelectorAll("metadata creator")].map(x => x.textContent.trim()).filter(Boolean).join(", ");
    // Ảnh: mỗi tệp chỉ đọc một lần dù được dùng ở nhiều trang
    const TY = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", svg: "image/svg+xml", avif: "image/avif" }, typeOf = {}, images = [], seen = new Map();
    Object.values(man).forEach(i => { if (/^image\//.test(i.type)) typeOf[i.href] = i.type });
    const pic = async h => {
      if (!h || !M.bin.has(h)) return -1; if (seen.has(h)) return seen.get(h);
      let i = -1; const type = typeOf[h] || TY[(/\.(\w+)$/.exec(h) || [])[1]?.toLowerCase()];
      if (type) try { const data = await M.bin.get(h)(); if (data.length) i = images.push({ data, type: type === "image/jpg" ? "image/jpeg" : type, name: h.split("/").pop() }) - 1 } catch (e) { /* một ảnh hỏng không làm hỏng cả bộ */ }
      seen.set(h, i); return i;
    };
    const cvId = opf.querySelector('metadata > meta[name="cover"]')?.getAttribute("content"), cvI = Object.values(man).find(i => /\bcover-image\b/.test(i.props)) || man[cvId];
    let cover = cvI ? await pic(cvI.href) : -1;
    const out = []; let cur = null;
    for (const it of spine) {
      const d = xml(M.get(it.href), "text/html"), b = d.body; if (!b) continue;
      b.querySelectorAll("rt, rp, script, style").forEach(x => x.remove());
      b.querySelectorAll("br").forEach(x => x.replaceWith("\n"));
      const L = [], IM = [];
      for (const x of b.querySelectorAll("p, h1, h2, h3, h4, h5, h6, li, blockquote, div:not(:has(p, div, h1, h2, h3, h4, li)), img, image")) {
        if (/^(img|image)$/i.test(x.tagName)) {
          const h = x.getAttribute("src") || x.getAttribute("xlink:href") || x.getAttribute("href") || "";
          if (/gaiji/i.test(h + " " + x.getAttribute("class"))) continue; // gaiji: ảnh thay cho một chữ hiếm, không phải minh họa
          const i = await pic(res(dir(it.href), h.split("#")[0])); if (i >= 0) IM.push({ i, p: L.length }); continue;
        }
        const t = x.textContent.replace(/[ \t ]+/g, " ").trim(); if (t) L.push(...t.split(/\n+/).map(s => s.trim()).filter(Boolean));
      }
      if (!L.length) { const t = b.textContent.trim(); if (t) L.push(...t.split(/\n+/).map(s => s.trim()).filter(Boolean)) }
      const tt = toc[it.href];
      if (tt || !cur) { cur = { t: tt || L[0] || "Phần " + (out.length + 1), lines: [], im: [] }; out.push(cur); if (L[0] && tt && L[0].replace(/\s/g, "") === tt.replace(/\s/g, "")) { L.shift(); IM.forEach(m => m.p && m.p--) } }
      IM.forEach(m => cur.im.push({ i: m.i, p: cur.lines.length + m.p })); cur.lines.push(...L);
    }
    if (cover < 0 && out[0]?.im[0]?.p === 0 && !out[0].lines.length) cover = out[0].im[0].i; // sách không khai báo bìa: ảnh mở đầu là bìa
    if (cover >= 0 && out[0]?.im[0]?.p === 0 && out[0].im[0].i === cover) out[0].im.shift(); // bìa có trang riêng, không lặp lại
    const chapters = [], gal = [];
    for (const c of out) {
      const text = c.lines.join("\n\n"), t = c.t.slice(0, 200);
      if (text.trim()) chapters.push(c.im.length ? { t, text, np: c.lines.length, im: c.im } : { t, text });
      else if (c.im.length) gal.push({ at: chapters.length, t, im: c.im.map(m => m.i) });
    }
    return { title: title.trim(), author, chapters, images, gal, cover };
  }

  // Tên trang ảnh hay gặp trong sách Nhật, Trung, Anh. Tên lạ còn chữ Hán, kana thì gọi chung là "Minh họa"
  const galName = t => /^(表紙|書影|封面|cover|bìa)/i.test(t) ? "Bìa" : /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]|^(Phần \d+$|illustration|insert|color|colour|image|gallery)/i.test(t) ? "Minh họa" : t;
  /* Ghép ảnh trở lại bản dịch. L: các chương đem xuất [{ t, text, k, np, im }] (k: số thứ tự trong sách). gal: các trang ảnh.
     Bản dịch có cùng số đoạn thì ảnh về đúng chỗ. Số đoạn lệch thì đặt theo tỉ lệ, không bao giờ bỏ ảnh. */
  function weave(L, gal = []) {
    const fig = i => `<figure><img src="img:${i}" alt="Minh họa"/></figure>`, out = [], has = new Set(L.map(c => c.k)), done = new Set();
    const pages = at => { if (done.has(at)) return; done.add(at); gal.filter(g => g.at === at).forEach(g => out.push({ t: galName(g.t), html: g.im.map(fig).join(""), bare: true })) };
    L.forEach(c => {
      if (c.k != null) pages(c.k);
      const T = String(c.text || "").split(/\n+/).map(x => x.trim()).filter(Boolean), n = T.length, at = Array.from({ length: n + 1 }, () => []);
      (c.im || []).forEach(m => at[m.p >= c.np ? n : c.np === n ? m.p : Math.round(m.p * n / c.np)].push(m.i));
      out.push({ t: c.t, html: at.map((a, j) => a.map(fig).join("") + (j < n ? `<p>${X(T[j])}</p>` : "")).join(""), ...(c.k != null && { k: c.k }) });
      if (c.k != null && !has.has(c.k + 1)) pages(c.k + 1); // trang ảnh sau chương cuối, hoặc trước một chương chưa dịch
    });
    return out;
  }

  // Tạo file Word (.docx) đơn giản: tiêu đề chương là Heading 1, mỗi đoạn một Paragraph
  async function docx(o) {
    const W = t => X(t), para = (t, st) => `<w:p>${st ? `<w:pPr><w:pStyle w:val="${st}"/>${st === "Heading1" ? '<w:pageBreakBefore/>' : ""}</w:pPr>` : ""}<w:r><w:t xml:space="preserve">${W(t)}</w:t></w:r></w:p>`;
    const body = [para(o.title, "Title"), ...o.chapters.flatMap(c => [para(c.t, "Heading1"), ...String(c.text || "").split(/\n+/).map(x => x.trim()).filter(Boolean).map(x => para(x))])].join("");
    const F = [
      { name: "[Content_Types].xml", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>` },
      { name: "_rels/.rels", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>` },
      { name: "word/_rels/document.xml.rels", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` },
      { name: "word/styles.xml", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman"/><w:sz w:val="26"/><w:lang w:val="vi-VN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="312" w:lineRule="auto"/><w:ind w:firstLine="425"/><w:jc w:val="both"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style><w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:pPr><w:ind w:firstLine="0"/><w:jc w:val="center"/><w:spacing w:before="2400" w:after="480"/></w:pPr><w:rPr><w:b/><w:sz w:val="48"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:ind w:firstLine="0"/><w:jc w:val="center"/><w:spacing w:before="240" w:after="360"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:sz w:val="32"/></w:rPr></w:style></w:styles>` },
      { name: "word/document.xml", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1418" w:right="1134" w:bottom="1418" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>` }];
    const b = await zip(F); return new Blob([b], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
  }
  function saveAs(blob, name) { const a = document.createElement("a"), u = URL.createObjectURL(blob); a.href = u; a.download = String(name).replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim(); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000) }

  window.KEPUB = { zip, build, read, weave, save, saveAs, docx, imgData, esc: X };
})();
