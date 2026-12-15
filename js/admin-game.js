/* Kenrori quản trị: Tu luyện (cấu hình, trình tạo danh hiệu, thành tựu, Buff, phát thưởng, nhật ký) và Quản lý thể loại.
   Chạy trong admin.html, sau script chính và game.js. Mọi thay đổi kinh tế đi qua hàm game_admin trên Supabase,
   được xác thực bằng mật khẩu kiểm duyệt của chủ web. */
(() => {
  const Q = s => document.querySelector(s), QA = (s, r = document) => [...r.querySelectorAll(s)];
  const sbc = () => (data && data.site && data.site.sb) || {}, pw = () => localStorage.getItem("cmtMod") || "";
  async function GA(act, a = {}) {
    if (window.KGA_RPC) return await window.KGA_RPC(act, a); // chạy trên web bằng tài khoản Quản trị viên
    const c = sbc(); if (!/^https:\/\//.test(c.url || "") || !c.key) throw new Error("Chưa kết nối Supabase. Điền Project URL và key trong Cài đặt trang web.");
    if (!pw()) throw new Error("Chưa nhập mật khẩu kiểm duyệt. Vào Cài đặt trang web › Bình luận để nhập.");
    const r = await fetch(c.url.replace(/\/+$/, "") + "/rest/v1/rpc/game_admin", { method: "POST", headers: { apikey: c.key, "Content-Type": "application/json" }, body: JSON.stringify({ p: pw(), act, a }) });
    const j = await r.json().catch(() => null);
    if (!r.ok) throw new Error(r.status === 404 ? "Máy chủ chưa có hệ thống Tu luyện. Hãy chạy file tu-luyen.sql trong Supabase." : (j && j.message) || "Supabase báo lỗi " + r.status);
    return j;
  }
  const slug = s => String(s || "").replace(/đ/g, "d").replace(/Đ/g, "D").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const n0 = v => (+v || 0).toLocaleString("vi-VN");
  const opt = (o, v) => Object.entries(o).map(([k, l]) => `<option value="${esc(k)}"${k === v ? " selected" : ""}>${esc(l)}</option>`).join("");
  const err = e => log("❌ " + (e && e.message || e));

  /* =================== TU LUYỆN =================== */
  let G = { tab: "cfg", items: null, achs: null, cfg: null, edit: null };
  function gmOpen() {
    const el = Q("#gm"); if (!el || el.dataset.ready) return; el.dataset.ready = 1;
    el.innerHTML = `<p class="mu">Hệ thống cấp độ, ${esc("Linh Thạch")}, danh hiệu và cửa hàng cho người đọc có tài khoản. ${window.KGA_SITE ? "Thay đổi ở đây có hiệu lực ngay cho mọi người đọc, không cần đăng lại web." : "Cần chạy <b>tu-luyen.sql</b> trong Supabase và nhập mật khẩu kiểm duyệt ở Cài đặt trang web."}</p>
${window.KGA_SITE ? "" : `<label class="ck"><input type="checkbox" id="gm_on"${data.site && data.site.game ? " checked" : ""}> Hiện hệ thống Tu luyện trên web (menu, cấp độ trong bình luận, cửa hàng)</label>`}
<div class="gtabs" role="tablist">${[["cfg", "Cấu hình"], ["items", "Danh hiệu và vật phẩm"], ["ach", "Thành tựu"], ["buff", "Buff và sự kiện"], ["give", "Phát thưởng"], ["log", "Nhật ký"]].map(([k, l]) => `<button type="button" data-g="${k}" class="chip${k === G.tab ? " on" : ""}">${l}</button>`).join("")}</div><div id="gmb"></div>`;
    if (Q("#gm_on")) Q("#gm_on").onchange = e => run(async () => { data.site.game = e.target.checked; await save(e.target.checked ? "Bật hệ thống Tu luyện" : "Tắt hệ thống Tu luyện"); log("✅ Đã lưu. Web cập nhật sau ít phút.") });
    el.querySelector(".gtabs").onclick = e => { const b = e.target.closest("[data-g]"); if (!b) return; G.tab = b.dataset.g; QA(".gtabs .chip").forEach(x => x.classList.toggle("on", x === b)); draw() };
    draw();
  }
  async function draw() {
    const b = Q("#gmb"); b.onclick = null; b.innerHTML = '<p class="mu">Đang tải...</p>';
    try { ({ cfg: dCfg, items: dItems, ach: dAch, buff: dBuff, give: dGive, log: dLog })[G.tab](b) } catch (e) { b.innerHTML = `<p class="aerr">${esc(e.message)}</p>` }
  }
  const fail = (b, e) => { b.innerHTML = `<p class="aerr">${esc(e.message)}</p>` };

  /* ---------- Gacha: thêm nhân vật từ AniList, MyAnimeList, VNDB, sửa độ hiếm, cấu hình vòng quay ---------- */
  // Gọi một hàm quản trị riêng (không qua gc_admin), cùng mật khẩu kiểm duyệt
  async function GCX(fn, a = {}) {
    if (window.KGA_GCX) return await window.KGA_GCX(fn, a);
    const c = sbc(); if (!/^https:\/\//.test(c.url || "") || !c.key) throw new Error("Chưa kết nối Supabase. Điền Project URL và key trong Cài đặt trang web.");
    if (!pw()) throw new Error("Chưa nhập mật khẩu kiểm duyệt. Vào Cài đặt trang web › Bình luận để nhập.");
    const r = await fetch(c.url.replace(/\/+$/, "") + "/rest/v1/rpc/" + fn, { method: "POST", headers: { apikey: c.key, "Content-Type": "application/json" }, body: JSON.stringify({ p: pw(), a }) });
    const j = await r.json().catch(() => null);
    if (!r.ok) throw new Error(r.status === 404 ? "Máy chủ chưa có chức năng này. Hãy chạy file SQL mới trong Supabase." : (j && j.message) || "Supabase báo lỗi " + r.status);
    return j;
  }
  async function GC(act, a = {}) {
    if (window.KGA_GC) return await window.KGA_GC(act, a);
    const c = sbc(); if (!/^https:\/\//.test(c.url || "") || !c.key) throw new Error("Chưa kết nối Supabase. Điền Project URL và key trong Cài đặt trang web.");
    if (!pw()) throw new Error("Chưa nhập mật khẩu kiểm duyệt. Vào Cài đặt trang web › Bình luận để nhập.");
    const r = await fetch(c.url.replace(/\/+$/, "") + "/rest/v1/rpc/gc_admin", { method: "POST", headers: { apikey: c.key, "Content-Type": "application/json" }, body: JSON.stringify({ p: pw(), act, a }) });
    const j = await r.json().catch(() => null);
    if (!r.ok) throw new Error(r.status === 404 ? "Máy chủ chưa có hệ thống Gacha. Hãy chạy file suu-tam.sql trong Supabase." : (j && j.message) || "Supabase báo lỗi " + r.status);
    return j;
  }
  async function AL(query, variables) {
    const r = await fetch("https://graphql.anilist.co", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ query, variables }) });
    const j = await r.json().catch(() => null);
    if (r.status === 429) throw new Error("AniList đang giới hạn lượt tìm, chờ một phút rồi thử lại.");
    if (!r.ok || !j || j.errors) throw new Error("AniList báo lỗi: " + ((j && j.errors && j.errors[0] && j.errors[0].message) || r.status));
    return j.data;
  }
  // MyAnimeList qua Jikan: tối đa 3 lượt mỗi giây, nên giãn các lượt gọi ra
  let jkT = 0;
  async function JK(path) {
    const w = Math.max(0, jkT + 450 - Date.now()); jkT = Date.now() + w; if (w) await new Promise(r => setTimeout(r, w));
    let r; try { r = await fetch("https://api.jikan.moe/v4" + path) } catch (e) { throw new Error("Không kết nối được MyAnimeList (Jikan). Thử lại sau ít phút.") }
    if (r.status === 429) throw new Error("MyAnimeList đang giới hạn lượt tìm, chờ vài giây rồi thử lại.");
    const j = await r.json().catch(() => null); if (!r.ok || !j) throw new Error("MyAnimeList báo lỗi " + r.status); return j;
  }
  async function VN(ep, body) {
    let r; try { r = await fetch("https://api.vndb.org/kana/" + ep, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }) } catch (e) { throw new Error("Không kết nối được VNDB. Thử lại sau ít phút.") }
    if (r.status === 429) throw new Error("VNDB đang giới hạn lượt tìm, chờ một phút rồi thử lại.");
    const j = await r.json().catch(() => null); if (!r.ok || !j) throw new Error("VNDB báo lỗi " + r.status); return j;
  }
  // Kitsu (JSON:API, không cần khóa)
  async function KT(path) {
    let r; try { r = await fetch("https://kitsu.io/api/edge" + path) } catch (e) { throw new Error("Không kết nối được Kitsu. Thử lại sau ít phút.") }
    if (r.status === 429) throw new Error("Kitsu đang giới hạn lượt tìm, chờ một phút rồi thử lại.");
    const j = await r.json().catch(() => null); if (!r.ok || !j) throw new Error("Kitsu báo lỗi " + r.status); return j;
  }
  // Bangumi (bgm.tv): mạnh về game và visual novel, tên gốc tiếng Nhật
  let bgT = 0;
  async function BG(path, body) {
    const w = Math.max(0, bgT + 260 - Date.now()); bgT = Date.now() + w; if (w) await new Promise(r => setTimeout(r, w));
    let r; try { r = await fetch("https://api.bgm.tv" + path, body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}) } catch (e) { throw new Error("Không kết nối được Bangumi. Thử lại sau ít phút.") }
    if (r.status === 429) throw new Error("Bangumi đang giới hạn lượt tìm, chờ một phút rồi thử lại.");
    const j = await r.json().catch(() => null); if (!r.ok || !j) throw new Error("Bangumi báo lỗi " + r.status); return j;
  }
  // Wiki (Fandom, wiki.gg và các trang MediaWiki khác): đọc qua api.php
  async function WK(api, params) {
    const u = api + "?" + new URLSearchParams({ format: "json", formatversion: "2", origin: "*", ...params });
    let r; try { r = await fetch(u) } catch (e) { throw new Error("Không đọc được wiki này. Có thể wiki chặn truy cập từ trình duyệt, hoặc địa chỉ chưa đúng.") }
    const j = await r.json().catch(() => null); if (!r.ok || !j) throw new Error("Wiki báo lỗi " + r.status); if (j.error) throw new Error("Wiki báo lỗi: " + (j.error.info || j.error.code)); return j;
  }
  async function wkApi(q) { // tìm api.php của wiki từ link người dùng dán
    let U; try { U = new URL(/^https?:\/\//i.test(q) ? q : "https://" + q) } catch (e) { throw new Error("Dán link wiki, ví dụ https://genshin-impact.fandom.com") }
    if (U.protocol !== "https:" || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(U.hostname)) throw new Error("Link wiki phải bắt đầu bằng https://");
    const m = /\/wiki\/(?:Category|Thể_loại|Danh_mục):(.+)$/i.exec(decodeURIComponent(U.pathname)), cat = m ? m[1].replace(/_/g, " ") : "";
    for (const pth of ["/api.php", "/w/api.php"]) { const api = "https://" + U.hostname + pth;
      try { const j = await WK(api, { action: "query", meta: "siteinfo", siprop: "general" }); return { api, host: U.hostname, cat, site: String(((j.query || {}).general || {}).sitename || U.hostname).replace(/\s+(Wiki|wiki|Fandom)$/, "") } } catch (e) { if (pth === "/w/api.php") throw e } }
  }
  const bgInfo = (ib, keys) => { for (const it of ib || []) { if (keys.includes(it.key) && typeof it.value === "string" && it.value.trim()) return it.value.trim();
      if (Array.isArray(it.value)) for (const v of it.value) if (v && keys.includes(v.k) && String(v.v || "").trim()) return String(v.v).trim() } return "" };
  const RN = ["N", "R", "SR", "SSR", "UR"], GCG = { f: "Nữ", m: "Nam", x: "Chưa rõ" };
  const rOf = f => f >= 10000 ? 5 : f >= 3000 ? 4 : f >= 800 ? 3 : f >= 150 ? 2 : 1;           // lượt thích AniList
  const rMal = f => f >= 30000 ? 5 : f >= 8000 ? 4 : f >= 2000 ? 3 : f >= 300 ? 2 : 1;        // lượt thích MyAnimeList (thường cao hơn AniList)
  const rBg = f => f >= 2500 ? 5 : f >= 800 ? 4 : f >= 200 ? 3 : f >= 40 ? 2 : 1;             // số người sưu tập trên Bangumi
  const WKW = ["characters", "playable characters", "operators", "agents", "servants", "students", "units", "heroes", "resonators", "valkyries", "shipgirls", "dolls", "nhân vật"];
  const wkStar = cs => { const m = /(\d{1,2})\s*[-‑ ]?\s*(?:★|☆|star|stars|sao)|(?:★|☆)\s*(\d{1,2})|\b(\d)\s*\*/i.exec(String(cs)); const v = m ? +(m[1] || m[2] || m[3]) : 0; return v >= 1 && v <= 10 ? v : 0 };
  const wkSex = cs => /\bfemale|\bnữ\b|\bgirls?\b|\bwomen\b/i.test(cs) ? "f" : /\bmale\b|\bnam\b|\bboys?\b|\bmen\b/i.test(cs) ? "m" : "x";
  const BGR = { "主角": "main", "配角": "side", "客串": "appears" };
  const rVn = role => ({ main: 4, primary: 3, side: 2 })[role] || 1;                           // VNDB không có lượt thích, dựa vào vai trò
  const gOf = g => /^female$/i.test(g || "") ? "f" : /^male$/i.test(g || "") ? "m" : "x";
  const malName = n => /, /.test(n || "") ? n.split(", ").reverse().join(" ") : n || "";
  const malImg = im => { const u = (im && ((im.webp && im.webp.image_url) || (im.jpg && im.jpg.image_url))) || ""; return /^https:\/\//.test(u) && !/questionmark|apple-touch/.test(u) ? u : "" };
  const vnSafe = im => !!(im && /^https:\/\//.test(im.url || "") && (im.sexual ?? 2) < 0.5 && (im.violence ?? 2) < 1); // bỏ ảnh gợi cảm hoặc bạo lực
  const okU = u => /^https:\/\//.test(u || "") && String(u).length <= 500;
  // gbf.wiki: gộp các bản của cùng một nhân vật (Beatrix, Beatrix (Summer)...) thành một thẻ
  const GBFW = /swimsuit|yukata|halloween/i, GBFLIM = /grand|fes|gala|zodiac|limited/i, GBFR = { R: 1, SR: 2, SSR: 3 };
  function gbfGroup(rows) { const M = new Map();
    for (const x of rows) { const link = String(x.link || "").trim(); if (!link) continue; const name = String(x.name || "").trim() || link.replace(/\s*\([^)]*\)\s*$/, ""), key = fold(name); if (!key) continue;
      const ob = String(x.obtain || ""), rr = GBFR[String(x.rarity || "").toUpperCase()] || 1, r = rr === 3 && GBFLIM.test(ob) ? 4 : rr;
      const gid = /^\d{10}$/.test(String(x.id || "").trim()) ? String(x.id).trim() : "";
      const v = { link, files: [...(gid ? [`Npc profile ${gid} 01.png`, `Npc zoom ${gid} 01.png`] : []), link + " A.png"], wait: GBFW.test(ob) || /\((summer|swimsuit|yukata|halloween)\)/i.test(link), base: link === name, g: /^f(emale)?$/i.test(String(x.gender || "").trim()) ? "f" : "x", r, alt: String(x.jpname || "").trim() };
      if (!M.has(key)) M.set(key, { key, name, vars: [] }); M.get(key).vars.push(v) }
    return [...M.values()].map(g => { g.vars.sort((a, b) => (b.base - a.base) || (a.wait - b.wait) || a.link.localeCompare(b.link)); const b0 = g.vars[0];
      return { ...g, alt: (g.vars.find(v => v.base && v.alt) || b0).alt, g: g.vars.every(v => v.g === "f") ? "f" : "x", r: Math.max(...g.vars.map(v => v.r)) } }) }
  // Thử tải ảnh trong trình duyệt (không gửi trang nguồn), quá 12 giây coi như không tải được
  const imgLoads = u => new Promise(ok => { const im = new Image(); im.referrerPolicy = "no-referrer"; const t = setTimeout(() => ok(false), 12000);
    im.onload = () => { clearTimeout(t); ok(im.naturalWidth > 0) }; im.onerror = () => { clearTimeout(t); ok(false) }; im.src = u });
  // Link dán vào thường là trang wiki (…/File:Ten.png, …#/media/File:Ten.png) chứ không phải file ảnh: hỏi api.php của wiki để lấy địa chỉ ảnh thật, rồi thử tải
  async function imgFix(u) {
    u = String(u || "").trim(); if (!okU(u)) throw new Error("Địa chỉ ảnh phải bắt đầu bằng https://");
    let U; try { U = new URL(u) } catch (e) { throw new Error("Địa chỉ ảnh không hợp lệ") }
    let path = U.pathname + U.search + U.hash; try { path = decodeURIComponent(path) } catch (e) { }
    const m = /(?:^|[/#:=?&])(?:File|Tập_tin|Tập tin|Tệp|Image|ファイル|文件):([^#?&]+)/i.exec(path);
    if (m) {
      const name = m[1].replace(/_/g, " ").trim(), w = await wkApi("https://" + U.hostname);
      const j = await WK(w.api, { action: "query", titles: "File:" + name, prop: "imageinfo", iiprop: "url" });
      const pg = ((j.query || {}).pages || [])[0], url = pg && pg.imageinfo && pg.imageinfo[0] && pg.imageinfo[0].url;
      if (!okU(url)) throw new Error(`Không tìm thấy ảnh "${name}" trên wiki này.`); u = url;
    }
    if (!await imgLoads(u)) throw new Error("Không tải được ảnh từ địa chỉ này. Có thể đây là link trang web chứ không phải link ảnh: mở ảnh lên, bấm chuột phải vào ảnh, chọn \"Sao chép địa chỉ hình ảnh\" rồi dán lại.");
    return u;
  }
  const fold = x => String(x || "").replace(/đ/g, "d").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9぀-ヿ一-鿿]+/g, "");
  const toks = x => String(x || "").replace(/đ/g, "d").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().split(/[^a-z0-9぀-ヿ一-鿿]+/).filter(Boolean);
  // Cùng một người? So tên không kể thứ tự họ tên (MyAnimeList ghi "Họ, Tên"), hoặc so tên gốc
  const sameName = (a, b) => { if (a.alt && b.alt && fold(a.alt) === fold(b.alt)) return true; const A = toks(a.name), B = toks(b.name); if (!A.length || !B.length) return false;
    const [s, l] = A.length <= B.length ? [A, B] : [B, A]; return (s.length >= 2 || s.length === l.length) && s.every(t => l.includes(t)) };
  const PV = {
    al: { n: "AniList", hint: "anime, manga, light novel",
      async find(q) { const d = await AL("query($s:String){Page(perPage:12){media(search:$s,sort:SEARCH_MATCH){id type format title{romaji english native} synonyms coverImage{medium}}}}", { s: q });
        return (d.Page.media || []).map(m => ({ id: m.id, t: m.title.english || m.title.romaji, names: [m.title.romaji, m.title.english, m.title.native, ...(m.synonyms || [])], sub: [m.format || m.type, m.title.native].filter(Boolean).join(", "), cov: m.coverImage && m.coverImage.medium })) },
      async chars(P, page) { const d = await AL("query($id:Int,$p:Int){Media(id:$id){characters(page:$p,perPage:25,sort:[FAVOURITES_DESC]){pageInfo{hasNextPage} nodes{id name{full native} image{large} gender favourites}}}}", { id: P.id, p: page });
        const cs = d.Media.characters; return { more: cs.pageInfo.hasNextPage, list: cs.nodes.filter(x => x.image && okU(x.image.large) && !/default\.jpg$/.test(x.image.large)).map(x => ({ sid: String(x.id), name: x.name.full, alt: x.name.native || "", img: x.image.large, fav: x.favourites || 0, r: rOf(x.favourites || 0), g: gOf(x.gender) })) } } },
    mal: { n: "MyAnimeList", hint: "anime, manga, light novel, một số game",
      async find(q) { const e = encodeURIComponent(q), a = await JK(`/anime?q=${e}&limit=8&sfw=true`), m = await JK(`/manga?q=${e}&limit=6&sfw=true`);
        const f = (x, k) => ({ id: k + "/" + x.mal_id, t: x.title_english || x.title, names: [x.title, x.title_english, x.title_japanese, ...(x.title_synonyms || [])], sub: [x.type || (k === "anime" ? "Anime" : "Manga"), x.title_japanese].filter(Boolean).join(", "), cov: malImg(x.images) });
        return [...(a.data || []).map(x => f(x, "anime")), ...(m.data || []).map(x => f(x, "manga"))] },
      async chars(P) { const d = await JK(`/${P.id}/characters`);
        return { more: false, list: (d.data || []).filter(x => x.character && malImg(x.character.images)).map(x => ({ sid: String(x.character.mal_id), name: malName(x.character.name), alt: "", img: malImg(x.character.images), fav: x.favorites || 0, r: x.favorites ? rMal(x.favorites) : x.role === "Main" ? 3 : 1, g: "x" })).sort((a, b) => b.fav - a.fav) } } },
    vndb: { n: "VNDB", hint: "visual novel, game",
      async find(q) { const d = await VN("vn", { filters: ["search", "=", q], fields: "title,alttitle,titles.title,image.url,image.sexual,image.violence", results: 12 });
        return (d.results || []).map(x => ({ id: x.id, t: x.title, names: [x.title, x.alttitle, ...(x.titles || []).map(t => t.title)], sub: ["Visual novel", x.alttitle].filter(Boolean).join(", "), cov: vnSafe(x.image) ? x.image.url : "" })) },
      async chars(P, page) { const d = await VN("character", { filters: ["vn", "=", ["id", "=", P.id]], fields: "name,original,sex,image.url,image.sexual,image.violence,vns.id,vns.role", results: 50, page, sort: "name" });
        return { more: !!d.more, list: (d.results || []).filter(x => vnSafe(x.image)).map(x => { const v = (x.vns || []).find(y => y.id === P.id) || {}, sx = (x.sex || [])[0];
          return { sid: x.id, name: x.name, alt: x.original || "", img: x.image.url, fav: 0, role: v.role, r: rVn(v.role), g: sx === "f" ? "f" : sx === "m" ? "m" : "x" } }).sort((a, b) => b.r - a.r) } } },
    kitsu: { n: "Kitsu", hint: "anime, manga, thêm ảnh",
      async find(q) { const e = encodeURIComponent(q), a = await KT(`/anime?filter[text]=${e}&page[limit]=8`), m = await KT(`/manga?filter[text]=${e}&page[limit]=6`);
        const f = (x, k) => { const t = x.attributes || {}, T = t.titles || {}; return { id: k + "/" + x.id, t: T.en || t.canonicalTitle || T.en_jp, names: [t.canonicalTitle, T.en, T.en_jp, T.ja_jp, ...(t.abbreviatedTitles || [])], sub: [t.subtype || k, T.ja_jp].filter(Boolean).join(", "), cov: ((t.posterImage || {}).small || (t.posterImage || {}).tiny || "") } };
        return [...(a.data || []).filter(x => !(x.attributes || {}).nsfw).map(x => f(x, "anime")), ...(m.data || []).map(x => f(x, "manga"))] },
      async chars(P, page) { const d = await KT(`/${P.id}/characters?include=character&page[limit]=20&page[offset]=${(page - 1) * 20}`);
        const inc = new Map((d.included || []).filter(x => x.type === "characters").map(x => [x.id, x.attributes || {}]));
        return { more: !!(d.links && d.links.next), list: (d.data || []).map(mc => { const cid = (((mc.relationships || {}).character || {}).data || {}).id, a = inc.get(cid); if (!a) return null; const im = a.image && (a.image.original || a.image.large || a.image.medium), role = (mc.attributes || {}).role;
          return okU(im) && !/missing/.test(im) ? { sid: String(cid), name: a.canonicalName || (a.names || {}).en || a.name, alt: (a.names || {}).ja_jp || "", img: im, fav: 0, role: role === "main" ? "main" : "side", r: role === "main" ? 3 : 1, g: "x" } : null }).filter(Boolean) } } },
    bgm: { n: "Bangumi", hint: "game, visual novel, anime",
      async find(q) { const d = await BG("/v0/search/subjects?limit=12", { keyword: q, filter: { type: [1, 2, 4] } }), TY = { 1: "Sách, manga", 2: "Anime", 4: "Game" };
        return (d.data || []).map(x => ({ id: x.id, t: x.name, names: [x.name, x.name_cn], sub: [TY[x.type], x.name_cn].filter(Boolean).join(", "), cov: (x.images || {}).small || (x.images || {}).grid || "" })) },
      async chars(P, page) { if (!P.all) P.all = (await BG(`/v0/subjects/${P.id}/characters`)).filter(x => x.type === 1 && x.images && okU(x.images.large));
        const part = P.all.slice((page - 1) * 24, page * 24), out = [];
        for (let i = 0; i < part.length; i += 4) await Promise.all(part.slice(i, i + 4).map(async x => { let d = {}; try { d = await BG(`/v0/characters/${x.id}`) } catch (e) { }
          const col = ((d.stat || {}).collects) || 0, en = bgInfo(d.infobox, ["英文名", "罗马字", "罗马音", "英文"]);
          out.push({ sid: String(x.id), name: en || x.name, alt: x.name, img: x.images.large, fav: col, note: col ? n0(col) + " người sưu tập" : "", role: BGR[x.relation] || "appears", r: col ? rBg(col) : x.relation === "主角" ? 3 : 1, g: gOf(d.gender) }) }));
        return { more: page * 24 < P.all.length, list: out.sort((a, b) => b.fav - a.fav) } } },
    wiki: { n: "Wiki game", hint: "Fandom, wiki.gg, gbf.wiki: dán link wiki",
      // Mỗi game gọi nhân vật một kiểu (Characters, Operators, Agents, Servants...), nên tìm danh mục theo nhiều từ rồi xếp theo số trang
      async find(q) { const W = await wkApi(q); let cats = W.cat ? [W.cat] : [];
        if (!cats.length) { const seen = new Set();
          for (const w of WKW) { let L = []; try { L = (await WK(W.api, { action: "query", list: "search", srnamespace: "14", srsearch: w, srlimit: "6" })).query.search || [] } catch (e) { }
            L.forEach(x => { const c = x.title.replace(/^[^:]+:/, ""); if (!seen.has(c.toLowerCase())) { seen.add(c.toLowerCase()); cats.push(c) } }) }
          cats = cats.filter(c => !/(image|icon|sprite|stub|template|navbox|quote|voice|skin|outfit|audio|gallery|file|by name|overview|talk|module)/i.test(c)) }
        let N = {}; try { for (let i = 0; i < cats.length; i += 50) { const j = await WK(W.api, { action: "query", prop: "categoryinfo", titles: cats.slice(i, i + 50).map(c => "Category:" + c).join("|") });
          ((j.query || {}).pages || []).forEach(x => { N[x.title.replace(/^[^:]+:/, "")] = ((x.categoryinfo || {}).pages) || 0 }) } } catch (e) { }
        if (!W.cat) cats = cats.filter(c => (N[c] ?? 1) >= 3).sort((x, y) => (N[y] || 0) - (N[x] || 0)).slice(0, 12);
        return cats.map(c => ({ id: { api: W.api, host: W.host, cat: c }, t: W.site, names: [W.site], sub: "Danh mục: " + c + (N[c] != null ? ` (${n0(N[c])} trang)` : "") + ", " + W.host, cov: "" })) },
      async chars(P, page) { if (page === 1) { P.wc = null; P.top = 0 } const pages = new Map(); let cont = P.wc || {}, j;
        do { j = await WK(P.id.api, { action: "query", generator: "categorymembers", gcmtitle: "Category:" + P.id.cat, gcmnamespace: "0", gcmlimit: "50", prop: "pageimages|categories", piprop: "thumbnail", pithumbsize: "480", cllimit: "max", clshow: "!hidden", ...cont });
          for (const pg of ((j.query || {}).pages || [])) { const o = pages.get(pg.pageid) || { ...pg, categories: [] }; o.thumbnail = o.thumbnail || pg.thumbnail; o.categories.push(...(pg.categories || [])); pages.set(pg.pageid, o) }
          cont = j.continue || null } while (cont && !j.batchcomplete);
        P.wc = cont;
        const L = [...pages.values()].filter(x => x.thumbnail && okU(x.thumbnail.source)).map(x => { const cs = x.categories.map(c => c.title).join(" | ");
          return { sid: P.id.host + "/" + x.pageid, title: x.title, name: x.title.replace(/\s*\([^)]*\)\s*$/, ""), alt: "", img: x.thumbnail.source, fav: 0, star: wkStar(cs), g: wkSex(cs) } });
        // Danh mục không ghi giới tính: đọc ô "gender/sex" trong khung thông tin của trang
        const unk = L.filter(x => x.g === "x");
        if (unk.length) try { const j2 = await WK(P.id.api, { action: "query", prop: "revisions", rvprop: "content", rvslots: "main", titles: unk.map(x => x.title).join("|") });
          const T = new Map(((j2.query || {}).pages || []).map(pg => [pg.title, ((((pg.revisions || [])[0] || {}).slots || {}).main || {}).content || ""]));
          unk.forEach(x => { const t = T.get(x.title) || "", m = /\|\s*(?:gender|sex)\s*=\s*\[*\s*(female|male|nữ|nam)\b/i.exec(t); if (m) x.g = /^(female|nữ)$/i.test(m[1]) ? "f" : "m"; if (!x.star) { const v = (/\|\s*(?:rarity|stars?)\s*=\s*([^|\n}]+)/i.exec(t) || [])[1] || ""; x.star = wkStar(v) || (/^\s*(\d{1,2})\s*$/.test(v) && +v <= 10 ? +v : 0) } }) } catch (e) { }
        // Độ hiếm theo số sao trong game, so với số sao cao nhất đã thấy: cao nhất là SSR, kém 1 sao là SR, kém 2 sao là R
        P.top = Math.max(P.top || 0, ...L.map(x => x.star || 0));
        const rr = x => !x.star || !P.top ? 2 : x.star >= P.top ? 4 : x.star === P.top - 1 ? 3 : x.star === P.top - 2 ? 2 : 1;
        L.forEach(x => { x.r = rr(x); x.note = x.star ? x.star + " sao trong game" : "" });
        (P.chars || []).forEach(x => { if (x.star && !x.rEdit) x.r = rr(x) }); // trang trước chưa biết số sao cao nhất thì xếp lại
        return { more: !!cont, list: L.sort((a, b) => b.r - a.r) } } }
  };
  const SRC = { al: "anilist", mal: "mal", vndb: "vndb", kitsu: "kitsu", bgm: "bangumi", wiki: "wiki" }; // tên nguồn lưu trong cơ sở dữ liệu
  const ROLE = { main: "vai chính", primary: "nhân vật chính", side: "nhân vật phụ", appears: "xuất hiện" };
  const PH = { wiki: "Link wiki, ví dụ https://arknights.wiki.gg, https://gbf.wiki hoặc link một danh mục …/wiki/Category:Operator" }; // gợi ý ô tìm theo nguồn
  const rSel = (v, attr) => `<select ${attr}>${RN.map((n, i) => `<option value="${i + 1}"${+v === i + 1 ? " selected" : ""}>${n}</option>`).join("")}</select>`;
  const gSel = (v, attr) => `<select ${attr}>${Object.entries(GCG).map(([k, l]) => `<option value="${k}"${v === k ? " selected" : ""}>${l}</option>`).join("")}</select>`;
  const thumb = u => `<img src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer">`;
  // Căn khung ảnh (không cắt file gốc): vị trí x, y (%), phóng to z, f = "fit" hiện trọn ảnh trên nền mờ
  const frSt = f => f ? `object-position:${+f.x}% ${+f.y}%;transform:scale(${+f.z || 1});transform-origin:${+f.x}% ${+f.y}%${f.f === "fit" ? ";object-fit:contain" : ""}` : "";
  // Ảnh nhỏ trong danh sách: có khung đã căn thì hiện đúng theo khung
  const thumbF = (u, fr) => { const f = fr && fr[u]; return f ? frBox(u, f, ' data-tf') : thumb(u) };
  const frBox = (u, f, extra = "") => `<span class="gcfrm${f && f.f === "fit" ? " fit" : ""}" style="--bg:url('${esc(u).replace(/'/g, "%27")}')"${extra}><img src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer" style="${frSt(f)}"></span>`;
  let GCV = "al";
  async function dGc(b) {
    let R; try { R = await GC("list") } catch (e) { return fail(b, e) }
    const C = R.cfg || {}, BY = R.by || [0, 0, 0, 0, 0];
    let CH = []; // nhân vật của trang danh sách đang xem (máy chủ chia trang, không tải cả kho)
    const LF = { q: "", r: 0, state: "all", import: "", page: 0, size: 50, total: 0 }, SEL = new Set(), BAD = new Set();
    const S = ser(); let PK = null, IMG = null, EDIT = null;
    const norm = x => ({ ...x, imgs: Array.isArray(x.imgs) ? x.imgs : [] });
    b.innerHTML = `<p class="mu">Người đọc quay bằng ${esc("Linh Thạch")} hoặc lượt miễn phí (mỗi ngày và khi đọc đủ chương) ở mục <b>Gacha</b> trên thanh bên của web. Gacha chạy riêng, vẫn hoạt động khi Tu luyện đang tắt. Kho có ${n0(R.total)} nhân vật (${n0(R.active)} đang mở), ${n0(R.players)} người đã quay ${n0(R.rolls)} lượt.</p>
<div class="gcpn gcoffp${C.on === false ? " off" : ""}"><div class="gclh"><h4>${C.on === false ? "Quay gacha đang tạm khóa" : "Quay gacha đang mở"}</h4><button type="button" class="${C.on === false ? "" : "sec "}sm" id="gco_t">${C.on === false ? "Mở lại quay" : "Tạm khóa quay"}</button></div>
<p class="mu">Tạm khóa khi đang sửa lỗi: người chơi không quay được và không thấy tab Quay, nhưng vẫn xem được bộ sưu tập, lịch sử và xếp hạng của mình. Lượt đọc chương vẫn được tính.</p>
<label>Lời nhắn cho người chơi khi tạm khóa</label><input id="gco_m" maxlength="200" placeholder="Ví dụ: Đang thêm nhân vật mới, khoảng 1 giờ nữa mở lại" value="${esc(C.off_msg || "")}"></div>
<div class="gcpn"><div class="gclh"><h4>Chưa rõ giới tính <small class="mu" id="gx_n"></small></h4></div><p class="mu">Nhân vật nguồn không ghi giới tính bị giữ ngoài Gacha cho tới khi bạn xác nhận. Đừng đoán theo tên hay ngoại hình: chưa chắc thì mở "Nguồn" để xem. Chọn Nữ thì vào Gacha ngay; chọn Nam thì chuyển sang mục Nhân vật nam chờ cho phép. Người chơi đã có nhân vật này thì vẫn giữ trong bộ sưu tập.</p>
<div id="gx_l" class="gxl"><p class="mu">Đang tải...</p></div><div class="acts" id="gx_a"></div></div>
<div class="gcpn"><div class="gclh"><h4>Biệt danh mới đặt <small class="mu" id="gnk_n"></small></h4></div><p class="mu">Biệt danh người chơi đặt cho nhân vật của họ, hiện công khai ở hồ sơ, bình luận và xếp hạng (luôn kèm tên thật). Xóa biệt danh tục tĩu, xúc phạm, hoặc mang tính gợi dục với nhân vật (nhất là nhân vật nhỏ tuổi). Người cố tình đặt bậy thì khóa quyền đặt biệt danh.</p>
<div id="gnk_l" class="gxl"><p class="mu">Đang tải...</p></div></div>
<div class="gcpn"><div class="gclh"><h4>Nhân vật nam chờ cho phép <small class="mu" id="gm_wn"></small></h4></div><p class="mu">Gacha mặc định chỉ có nhân vật nữ. Nhân vật nam chỉ vào khi bạn bấm "Cho vào Gacha" cho từng người; khi đó họ quay ra được, có trong Dex, Wishlist và thành tựu như mọi nhân vật khác. Rút ra lúc nào cũng được, ai đã có thì vẫn giữ. Không muốn cho vào thì bấm Xóa để bỏ khỏi kho (nhân vật đã có người sở hữu chỉ bị ẩn).</p>
<div id="gm_wl" class="gxl"><p class="mu">Đang tải...</p></div><div class="acts" id="gm_wa"></div></div>
<div class="gcpn"><h4>Người chơi</h4><p class="mu">Xem bộ sưu tập của từng thành viên, ban tặng nhân vật hoặc lượt quay miễn phí, lấy lại nhân vật, hoặc xóa toàn bộ nhân vật của một người.</p>
<div class="g2"><input id="gp_q" type="search" placeholder="Tìm theo tên hiển thị (để trống: người quay nhiều nhất)"><button type="button" class="sec" id="gp_go">Tìm người chơi</button></div><div id="gp_l" class="gpl"></div><div id="gp_v"></div></div>
<div class="gcpn"><h4>Thêm nhân vật</h4><p class="mu">Chọn nguồn, tìm tên bộ rồi tích nhân vật muốn thêm. Nhân vật đã có ở nguồn khác sẽ được gộp: ảnh mới thành ảnh phụ, người sở hữu tự chọn ảnh hiển thị. Ảnh lấy thẳng từ trang nguồn. Ảnh VNDB bị đánh dấu gợi cảm hoặc bạo lực sẽ tự bỏ qua. Kho chỉ nhận nhân vật nữ: nhân vật nam không nhập được; nhân vật nguồn không ghi giới tính (MyAnimeList, Kitsu) phải được bạn chọn Nữ sau khi đã kiểm tra.</p>
<div class="gcsrc" role="tablist" aria-label="Nguồn">${Object.entries(PV).map(([k, p]) => `<button type="button" role="tab" class="chip${GCV === k ? " on" : ""}" data-pv="${k}" aria-selected="${GCV === k}"><span><i class="gcd ${k}"></i>${p.n}</span><small>${p.hint}</small></button>`).join("")}</div>
<div class="g2"><input id="gc_q" placeholder="${esc(PH[GCV] || "Tên bộ, ví dụ: Zero no Tsukaima")}"><button type="button" class="sec" id="gc_go">Tìm trên ${PV[GCV].n}</button></div><div id="gc_sr" class="gcsr"></div><div id="gc_pk"></div></div>
<div class="gcpn"><h4>Nhập hàng loạt từ AniList</h4><p class="mu">Lấy nhân vật được yêu thích nhất trên AniList, từ cao xuống thấp, tự xếp độ hiếm theo thứ hạng: 0,5% đầu là UR, 2% tiếp là SSR, 7,5% tiếp là SR, 25% tiếp là R, còn lại là N. Nhân vật đã có được giữ nguyên, không bị ghi đè; nhân vật đã thêm từ nguồn khác (trùng tên và tên bộ) không bị tạo thêm bản thứ hai mà được thêm ảnh AniList làm ảnh phụ. AniList chỉ cho duyệt 5.000 nhân vật được yêu thích nhất; sau mốc đó công cụ tự lấy tiếp nhân vật theo các bộ anime rồi manga phổ biến, độ hiếm theo lượt thích. Muốn thêm nữa thì tăng số rồi bấm Chạy tiếp. Chỗ dừng được lưu trên máy chủ, nên tạm dừng, tải lại trang hay đổi sang máy khác đều chạy tiếp từ chỗ cũ, không quét lại từ đầu. Công cụ chạy chậm để không bị AniList chặn (khoảng 1.200 nhân vật mỗi phút trước khi lọc, 20.000 nhân vật nữ mất khoảng 40 phút). Cần để trang này mở trong lúc chạy.</p>
<div class="g2"><div><label>Số nhân vật muốn có</label><input type="number" id="gb_n" min="100" max="100000" step="100" value="20000"></div><div><p class="mu" style="margin-top:28px">Chỉ lấy nhân vật AniList ghi giới tính là nữ.</p></div></div>
<label class="ck"><input type="checkbox" id="gb_fresh"> Quét lại từ đầu <small class="mu">(chỉ khi muốn làm lại toàn bộ; bình thường công cụ tự chạy tiếp từ chỗ dừng lần trước, kể cả trên máy khác)</small></label>
<div class="acts"><button type="button" id="gb_go">Chạy</button><button type="button" class="sec" id="gb_stop" hidden>Tạm dừng</button><span class="mu" id="gb_st"></span></div><i class="gbbar"><i id="gb_pb"></i></i></div>
<div class="gcpn"><div class="gclh"><h4>Nhân vật trong kho <small class="mu" id="gl_tot">${n0(R.total)}</small></h4><span class="gcrs">${RN.map((n, i) => BY[i] ? `<em class="gcrt r${i + 1}">${n} ${n0(BY[i])}</em>` : "").join("")}</span></div>
<div class="glf"><input id="gc_f" type="search" placeholder="Tìm tên nhân vật hoặc tên bộ"><select id="gl_r"><option value="0">Mọi độ hiếm</option>${RN.map((n, i) => `<option value="${i + 1}">${n}</option>`).join("")}</select><select id="gl_s"><option value="all">Đang mở và đã ẩn</option><option value="on">Đang mở</option><option value="off">Đã ẩn</option><option value="myth">Thần thoại</option><option value="m_wait">Nhân vật nam chờ cho phép</option><option value="m_ok">Nam hoặc chưa rõ, đã cho vào Gacha</option></select></div>
<p class="mu" id="gl_imp" hidden></p>
<div class="glb" id="gl_b"><label class="ck"><input type="checkbox" id="gl_all"> Chọn cả trang</label><span id="gl_n" class="mu">Chưa chọn nhân vật nào</span>
<select id="gb_r" aria-label="Đặt độ hiếm"><option value="">Đặt độ hiếm...</option>${RN.map((n, i) => `<option value="${i + 1}">${n}</option>`).join("")}</select>
<select id="gb_g" aria-label="Đặt giới tính"><option value="">Đặt giới tính...</option>${Object.entries(GCG).map(([k, l]) => `<option value="${k}">${l}</option>`).join("")}</select>
<button type="button" class="sec sm" data-bk="series">Đổi tên bộ</button><button type="button" class="sec sm" data-bk="off">Ẩn</button><button type="button" class="sec sm" data-bk="on">Hiện</button><button type="button" class="dng sm" data-bk="del">Xóa</button></div>
<div id="gc_l" class="gcal"></div><div class="glp" id="gl_p"></div>
<div class="acts"><button type="button" class="sec sm" id="gl_img">Kiểm tra ảnh hỏng ở trang này</button><span class="mu" id="gl_imgs"></span></div></div>
<div class="gcpn" id="gu_p"><div class="gclh"><h4>Ảnh người dùng gửi <small class="mu" id="gu_n"></small></h4></div><p class="mu">Người chơi tự cắt ảnh 3:4 cho nhân vật họ đã có (tối đa 3 ảnh mỗi nhân vật). Duyệt thì ảnh được thêm vào nhân vật cho mọi người dùng, và người gửi tự được đặt ảnh đó làm ảnh hiển thị. Từ chối thì người gửi được trả lại lượt.</p>
<p class="gcrule"><b>Quy tắc duyệt ảnh:</b> từ chối ảnh gợi dục, khoe thân hoặc tư thế khiêu gợi, nhất là với nhân vật chưa đủ 18 tuổi (học sinh, trẻ em). Từ chối ảnh không đúng nhân vật, ảnh của người thật, ảnh có chữ quảng cáo.</p>
<div id="gu_l" class="gul"><p class="mu">Đang tải...</p></div><div class="acts" id="gu_a"></div></div>
<div class="gcpn"><h4>Nhân vật trùng</h4><p class="mu">Tìm nhân vật bị thêm hai lần từ các nguồn khác nhau: cùng tên (kể cả đảo họ và tên) hoặc cùng tên gốc. Chọn bản giữ lại rồi bấm Gộp. Ảnh, người sở hữu, số sao, nhân vật yêu thích, Wishlist và lịch sử quay của bản kia được chuyển sang bản giữ lại, nên người chơi không mất gì. Hai nhân vật khác nhau chỉ trùng tên thì bấm "Không phải trùng" để không hiện lại.</p>
<div class="acts"><button type="button" class="sec" id="gd_go">Tìm nhân vật trùng</button><span class="mu" id="gd_st"></span></div><div id="gd_l"></div><div class="acts" id="gd_more"></div></div>
<div class="gcpn"><h4>Nhật ký thêm nhân vật</h4><p class="mu">Mỗi lần thêm hoặc nhập hàng loạt là một dòng. Hoàn tác sẽ xóa nhân vật của lần đó; nhân vật đã có người sở hữu thì chỉ bị ẩn.</p><div id="gc_log">${(R.imports || []).length ? (R.imports || []).map(x => `<div class="gcil${x.undone ? " off" : ""}" data-imp="${x.id}"><i class="gcd ${({ anilist: "al", mal: "mal", vndb: "vndb", kitsu: "kitsu", bangumi: "bgm", wiki: "wiki" })[x.src] || ""}" aria-hidden="true"></i><b>${esc(x.note || x.src || "Nhập")}</b><small class="mu">${new Date(x.at).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" })}</small><small class="gcin">${n0(x.n)} nhân vật${x.undone ? ", đã hoàn tác" : ""}</small><button type="button" class="sec sm" data-ia="view">Xem</button>${x.undone ? "" : '<button type="button" class="dng sm" data-ia="undo">Hoàn tác</button>'}</div>`).join("") : '<p class="mu">Chưa có lần nhập nào.</p>'}</div></div>
<details><summary>Thêm thủ công một nhân vật</summary><div class="g2"><div><label>Tên</label><input id="gm_n"></div><div><label>Tên gốc <small>(không bắt buộc)</small></label><input id="gm_a"></div></div>
<div class="g2"><div><label>Thuộc bộ</label><input id="gm_s"></div><div><label>Gắn với bộ trên web <small>(không bắt buộc)</small></label><select id="gm_sl"><option value="">Không gắn</option>${S.map(([k, s]) => `<option value="${esc(s.slug)}">${esc(s.title)}</option>`).join("")}</select></div></div>
<div class="g2"><div><label>Giới tính</label>${gSel("f", 'id="gm_g"')}</div><div><label>Độ hiếm</label>${rSel(1, 'id="gm_r"')}</div></div><label>Địa chỉ ảnh (https)</label><input id="gm_i" placeholder="https://..."><div class="acts"><button type="button" class="" id="gm_add">Thêm nhân vật</button></div></details>
<details><summary>Cấu hình vòng quay</summary><label class="ck"><input type="checkbox" id="gcc_on"${C.on !== false ? " checked" : ""}> Mở quay gacha <small class="mu">(bỏ tích để tạm khóa quay; người chơi vẫn xem được bộ sưu tập)</small></label>
<div class="g2"><div><label>Giá quay 1 lượt</label><input type="number" min="0" id="gcc_c1" value="${+C.cost || 0}"></div><div><label>Giá quay 10 lượt</label><input type="number" min="0" id="gcc_c10" value="${+C.cost10 || 0}"></div></div>
<div class="g2"><div><label>Lượt miễn phí mỗi ngày</label><input type="number" min="0" id="gcc_df" value="${+C.daily_free || 0}"></div><div><label>Linh Thạch tặng mỗi ngày (từ, đến)</label><span class="g2"><input type="number" min="0" id="gcc_ds1" value="${+((C.daily_stones || [])[0] ?? 0)}" aria-label="Linh Thạch tặng mỗi ngày, ít nhất"><input type="number" min="0" id="gcc_ds2" value="${+((C.daily_stones || [])[1] ?? 0)}" aria-label="Linh Thạch tặng mỗi ngày, nhiều nhất"></span></div><div><label>Đọc bao nhiêu chương được 1 lượt</label><input type="number" min="1" id="gcc_rp" value="${+C.read_per_roll || 3}"></div></div>
<div class="g2"><div><label>Tối đa lượt nhận từ đọc mỗi ngày</label><input type="number" min="0" id="gcc_rm" value="${+C.read_max_day || 0}"></div><div><label>Chắc chắn ra UR sau bao nhiêu lượt</label><input type="number" min="1" id="gcc_pu" value="${+C.pity_ur || 90}"></div></div>
<label>Tỉ lệ ra mỗi độ hiếm (N, R, SR, SSR, UR), tính theo tỉ trọng</label><div class="g5">${RN.map((n, i) => `<label class="mu">${n}<input type="number" min="0" step="0.1" data-rate="${i}" value="${(C.rates || [])[i] ?? 0}"></label>`).join("")}</div>

<div class="g2"><div><label>Số sao tối đa</label><input type="number" min="1" max="10" id="gcc_ms" value="${+C.max_stars || 6}"></div><div><label class="ck" style="margin-top:28px"><input type="checkbox" id="gcc_ts"${C.ten_sr !== false ? " checked" : ""}> Quay 10 luôn có ít nhất một SR</label></div></div>
<h5 class="gcsh5">Chọn giữ nhân vật khi quay 10</h5><p class="mu">Quay 10 ra nhiều nhân vật mới thì người chơi chọn giữ một số, số còn lại tự đổi thành mảnh (bằng số mảnh khi thả nhân vật 1 sao). Nhân vật đã có vẫn lên sao như thường; độ hiếm cao hơn mức dưới đây và Thần thoại luôn được giữ.</p>
<div class="g4"><label class="ck" style="margin-top:28px"><input type="checkbox" id="gcc_kon"${C.keep_on !== false ? " checked" : ""}> Bật chọn giữ</label><div><label for="gcc_kmx">Giữ tối đa</label><input type="number" min="1" max="10" id="gcc_kmx" value="${+(C.keep_max ?? 5)}"></div><div><label for="gcc_kr">Áp dụng cho độ hiếm đến</label><select id="gcc_kr">${RN.map((n, i) => `<option value="${i + 1}"${+(C.keep_r ?? 3) === i + 1 ? " selected" : ""}>${n}</option>`).join("")}</select></div></div>
<h5 class="gcsh5">Biệt danh và bình luận</h5><label class="ck"><input type="checkbox" id="gcc_cf"${C.cmt_fav !== false ? " checked" : ""}> Hiện nhân vật yêu thích (kèm biệt danh) cạnh tên người bình luận trên toàn web</label>
<label for="gcc_nb">Từ cấm trong biệt danh <small class="mu">(mỗi dòng một từ; so theo từng từ nên "lồng", "đục" không bị chặn nhầm; từ nhiều chữ như "vãi lồn" thì so cả cụm)</small></label><textarea id="gcc_nb" rows="4">${esc((Array.isArray(C.nick_ban) ? C.nick_ban : (R.defaults && R.defaults.nick_ban) || []).join("\n"))}</textarea>
<div class="acts"><button type="button" class="" id="gcc_sv">Lưu cấu hình</button></div></details>
<details><summary>Mảnh nhân vật, đột phá, pha lê, Wishlist và thành tựu</summary>
<h5 class="gcsh5">Mảnh nhân vật</h5><p class="mu">Người chơi nhận mảnh mỗi lượt quay và khi trùng nhân vật, rồi đổi mảnh lấy nhân vật mình chọn (chưa có thì nhận 1 sao, đã có thì lên thêm 1 sao).</p>
<div class="g2"><label class="ck"><input type="checkbox" id="gcs_on"${C.shard_on !== false ? " checked" : ""}> Bật mảnh nhân vật</label><div><label>Mảnh mỗi lượt quay</label><input type="number" min="0" max="100" id="gcs_roll" value="${+(C.shard_roll ?? 1)}"></div></div>
<label>Mảnh thêm khi trùng theo số sao thẻ đang có (1 sao, 2 sao, 3 sao trở lên), cộng thêm vào mảnh theo độ hiếm bên dưới</label><div class="g3c">${[0, 1, 2].map(i => `<label class="mu">${i + 1} sao<input type="number" min="0" data-sstar="${i}" value="${+((C.shard_star || [2, 3, 4])[i] ?? 0)}"></label>`).join("")}</div>
<label>Mảnh thêm khi trùng nhân vật (N, R, SR, SSR, UR)</label><div class="g5">${RN.map((n, i) => `<label class="mu">${n}<input type="number" min="0" data-sdup="${i}" value="${+((C.shard_dup || [])[i] ?? 0)}"></label>`).join("")}</div>
<label>Giá đổi một nhân vật bằng mảnh <small class="mu">(0 = không cho đổi độ hiếm đó)</small></label><div class="g5">${RN.map((n, i) => `<label class="mu">${n}<input type="number" min="0" data-scost="${i}" value="${+((C.shard_cost || [])[i] ?? 0)}"></label>`).join("")}</div>
<label>Thả nhân vật: mảnh nhận được cho mỗi sao <small class="mu">(nên thấp hơn nhiều so với giá đổi, để không đổi qua đổi lại kiếm lời)</small></label><div class="g5">${RN.map((n, i) => `<label class="mu">${n}<input type="number" min="0" data-srel="${i}" value="${+((C.release || [])[i] ?? 0)}"></label>`).join("")}</div>
<h5 class="gcsh5">Đột phá bậc thẻ</h5><p class="mu">Thẻ đủ sao thì người chơi dùng mảnh để lên Bậc I, II, III: khung thẻ sáng hơn và tính thêm điểm. Độ hiếm gốc của nhân vật không đổi. Thả thẻ đã đột phá được trả lại một nửa số mảnh đã dùng để đột phá.</p>
<div class="g4"><label class="ck"><input type="checkbox" id="gct_on"${C.tier_on !== false ? " checked" : ""}> Bật đột phá</label><div><label>Số bậc tối đa (1–3)</label><input type="number" min="1" max="3" id="gct_max" value="${+(C.tier_max ?? 3)}"></div><div><label>Mỗi bậc tính thêm như bao nhiêu sao</label><input type="number" min="0" max="20" id="gct_pts" value="${+(C.tier_pts ?? 3)}"></div></div>
<label>Giá đột phá (mảnh) lên Bậc I, II, III theo độ hiếm</label><div class="gctc">${RN.map((n, i) => `<span class="mu">${n}</span>${[0, 1, 2].map(k => `<input type="number" min="0" data-tc="${i}-${k}" aria-label="${n} lên Bậc ${["I", "II", "III"][k]}" value="${+(((C.tier_cost || [])[i] || [])[k] ?? 0)}">`).join("")}`).join("")}</div>
<h5 class="gcsh5">Pha lê rơi khi quay</h5><p class="mu">Thỉnh thoảng màn kết quả rơi ra một viên pha lê, người chơi bấm vào để nhặt thêm mảnh (trong 15 phút). Máy chủ quyết định có rơi hay không và được bao nhiêu mảnh.</p>
<div class="g2"><label class="ck"><input type="checkbox" id="gcg_on"${C.gem_on !== false ? " checked" : ""}> Bật pha lê rơi</label><div><label>Cơ hội rơi mỗi lượt quay (%)</label><input type="number" min="0" max="50" step="0.5" id="gcg_ch" value="${+(C.gem_chance ?? 3)}"></div></div>
<label>Tỉ trọng ra từng loại (lam, lục, tím, vàng)</label><div class="g4">${["Lam", "Lục", "Tím", "Vàng"].map((n, i) => `<label class="mu">${n}<input type="number" min="0" data-gw="${i}" value="${+((C.gem_w || [])[i] ?? 0)}"></label>`).join("")}</div>
<label>Số mảnh mỗi loại</label><div class="g4">${["Lam", "Lục", "Tím", "Vàng"].map((n, i) => `<label class="mu">${n}<input type="number" min="1" data-gn="${i}" value="${+((C.gem_n || [])[i] ?? 1)}"></label>`).join("")}</div>
<h5 class="gcsh5">Wishlist</h5><div class="g2"><div><label>Cơ hội thêm ra waifu trong Wishlist mỗi lượt (%)</label><input type="number" min="0" max="20" step="0.5" id="gcw_b" value="${+(C.wish_boost ?? 2)}"></div><p class="mu" style="margin-top:26px">Chỉ chọn trong Wishlist ở đúng độ hiếm vừa quay ra, nên không làm tăng tỉ lệ SSR, UR. Tối đa 20%, nên để 1–3%.</p></div>
<h5 class="gcsh5">Thần thoại</h5><p class="mu">Mỗi lượt quay có một cửa riêng ra nhân vật Thần thoại đang mở quay mà người chơi chưa có. Không tính bảo hiểm, không đổi bằng mảnh, không vào Wishlist, không ban tặng được. Đặt nhân vật làm Thần thoại ở Kho nhân vật › Sửa.</p>
<div class="g2"><div><label for="gcm_r">Cơ hội ra Thần thoại mỗi lượt quay (%)</label><input type="number" min="0" max="5" step="0.001" id="gcm_r" value="${+(C.myth_rate ?? 0.02)}"><small class="mu" id="gcm_rx"></small></div><div><label for="gcm_p">Điểm bộ sưu tập của mỗi nhân vật Thần thoại</label><input type="number" min="0" id="gcm_p" value="${+(C.myth_pts ?? 500)}"></div></div>
<h5 class="gcsh5">Thành tựu</h5><p class="mu">Người chơi tự bấm nhận thưởng khi đạt mốc. Thưởng là lượt quay miễn phí, mảnh, và có thể kèm một vật phẩm Tu luyện như danh hiệu hay khung ảnh (tạo trong Tu luyện › Vật phẩm; nên đặt nguồn là thành tựu để không bán trong cửa hàng). Kiểu "Sở hữu nhân vật chỉ định" và "Đủ số lượng trong nhóm" cho bạn tự chọn nhân vật. Tích "Siêu hiếm" để thành tựu có khung đen vàng nổi bật.</p>
<label class="ck"><input type="checkbox" id="gca_on"${C.ach_on !== false ? " checked" : ""}> Bật thành tựu</label>
<div class="g4"><div><label>Bộ tối thiểu bao nhiêu waifu mới tính trọn bộ</label><input type="number" min="1" id="gca_min" value="${+((C.ach_ser || {}).min ?? 3)}"></div><div><label>Trọn bộ: 1 lượt quay cho mỗi bao nhiêu waifu</label><input type="number" min="1" id="gca_fp" value="${+((C.ach_ser || {}).free_per ?? 5)}"></div><div><label>Trọn bộ: tối đa bao nhiêu lượt</label><input type="number" min="0" id="gca_fm" value="${+((C.ach_ser || {}).free_max ?? 10)}"></div><div><label>Trọn bộ: mảnh cho mỗi waifu</label><input type="number" min="0" id="gca_sp" value="${+((C.ach_ser || {}).shard_per ?? 3)}"></div></div>
<label>Các mốc</label><div class="gcml" id="gca_l"></div>
<div class="acts"><button type="button" class="sec sm" id="gca_add">Thêm mốc</button><button type="button" class="sec sm" id="gca_def">Dùng lại các mốc mặc định</button></div>
<div class="acts"><button type="button" class="" id="gcs_sv">Lưu mảnh và thành tựu</button></div></details>
<style>.gmdel{color:#ff9db0}.gmdel.ask{background:#d81b4a;color:#fff}.gwbox{flex:1 1 100%;grid-column:1/-1;display:flex;flex-direction:column;gap:8px;padding:12px 14px;border-radius:12px;background:#ffffff08;box-shadow:inset 0 0 0 1px #ffffff1a}.gwbox p{margin:0;line-height:1.55}.gwbox .acts{margin:0}.gcsrc{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 10px}.gcsrc .chip{display:flex;flex-direction:column;align-items:flex-start;gap:1px;padding:7px 12px;line-height:1.25}.gcsrc .chip small{font-size:.74rem;opacity:.75;font-weight:400}.gcsr{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.gcsr button{display:flex;gap:8px;align-items:center;text-align:left;max-width:320px}.gcsr img{width:34px;height:48px;object-fit:cover;border-radius:4px}.gcpg{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin:10px 0}.gcpc{border:1px solid var(--bd);border-radius:10px;padding:8px;display:flex;flex-direction:column;gap:4px;font-size:.85rem}.gcpc img{width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:6px}.gcpc.off{opacity:.45}.gcpc.dup{outline:2px dashed var(--bd)}.gcpc.mg{outline:2px solid #2f9e6a}.gcpc .gcmg{font-size:.76rem;color:#1f7a50;font-weight:600}.gcpc select{padding:4px;font-size:.82rem}.gcal{display:flex;flex-direction:column;gap:6px;max-height:560px;overflow:auto;margin:8px 0 18px}.gcar{display:grid;grid-template-columns:40px minmax(0,1fr) 90px 100px auto auto auto;gap:8px;align-items:center;padding:6px 8px;border-radius:8px;background:var(--s1);font-size:.88rem}.gcar img{width:40px;height:54px;object-fit:cover;border-radius:4px}.gcfrm[data-tf]{width:40px;height:54px;border-radius:4px;flex:0 0 auto}.gcfrm[data-tf] img{border-radius:0}.gdc .gcfrm[data-tf]{width:48px;height:64px;border-radius:6px}.gcar.off{opacity:.55}.gcar select{padding:4px;font-size:.82rem;margin:0}.gcim{border:1px solid var(--bd);border-radius:10px;padding:12px;margin:-2px 0 6px;background:var(--bg)}.gcim h5{margin:0 0 8px;font-size:.92rem}.gcimg{display:flex;flex-wrap:wrap;gap:10px;margin:6px 0 10px}.gcimg figure{margin:0;width:96px;display:flex;flex-direction:column;gap:4px;font-size:.76rem}.gcimg figure img{width:96px;height:128px;object-fit:cover;border-radius:6px;display:block}
.gcfrm{position:relative;display:block;width:96px;height:128px;border-radius:6px;overflow:hidden;background:#1a1330}.gcfrm img{position:relative;z-index:1;width:100%!important;height:100%!important;border-radius:0!important;object-fit:cover}
.gcfrm.fit::before{content:"";position:absolute;inset:-12px;background:var(--bg) center/cover;filter:blur(10px) brightness(.55)}
.gcimg figure.main .gcfrm{outline:3px solid #c0f;outline-offset:-3px}.gcimg figure.main .gcfrm img{outline:0}
.gcfe{display:flex;flex-wrap:wrap;gap:16px;padding:12px;margin:8px 0 12px;border-radius:12px;background:#ffffff08;box-shadow:inset 0 0 0 1px #ffffff1f}
.gcfe-l{display:flex;flex-direction:column;gap:6px;align-items:center}.gcfe-l .gcfrm{width:210px;height:280px;border-radius:12px;cursor:grab;touch-action:none;box-shadow:0 0 0 2px #ffd36b}.gcfe-l .gcfrm:active{cursor:grabbing}.gcfe-l .gcfrm:focus-visible{outline:3px solid #fff;outline-offset:3px}
.gcfe-r{flex:1 1 260px;display:flex;flex-direction:column;gap:10px}.gcfe-r input[type=range]{width:100%}.gcfe-p{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.gcfe-p button{margin:0}.gcimg figure.main img{outline:3px solid #c0f;outline-offset:-3px}.gcimg figure button{padding:2px 6px;font-size:.76rem;margin:0}.gcimg label{cursor:pointer}.gcimg label.off img{opacity:.4}.gccd{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0}.gccd button{display:flex;gap:8px;align-items:center;text-align:left;max-width:300px;font-size:.82rem}.gccd img{width:32px;height:44px;object-fit:cover;border-radius:4px}.g5{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}.g3c{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;max-width:420px}
.gcsh5{margin:14px 0 4px;font-size:.95rem}.gcmx{display:flex;flex-wrap:wrap;align-items:flex-start;gap:6px;margin:-2px 0 6px;padding:6px 8px;border-radius:8px;background:var(--s1);font-size:.84rem;min-width:760px}.gcmx.sm{padding:0 8px;background:none}.gcmxl{color:var(--mu)}.gcmxc{display:inline-flex;align-items:center;gap:4px;padding:2px 4px 2px 9px;border-radius:999px;background:var(--bg);box-shadow:inset 0 0 0 1px var(--bd)}.gcmxc button{margin:0;padding:0 6px;min-height:0;line-height:1.4;background:none;color:var(--mu)}.gcmxs{position:relative;flex:1 1 220px;max-width:360px}.gcmxs input{margin:0;padding:5px 9px}.gcmxr{position:static;margin-top:4px;display:flex;flex-direction:column;max-height:260px;overflow:auto;border-radius:8px;background:var(--bg);box-shadow:0 8px 24px -8px #0006,inset 0 0 0 1px var(--bd)}.gcmxr button{display:flex;gap:8px;align-items:center;text-align:left;margin:0;border-radius:0;background:none;color:var(--tx);padding:6px 8px}.gcmxr button:hover{background:var(--s1)}.gcmxr img{width:28px;height:38px;object-fit:cover;border-radius:4px;flex:none}.gcmxr span{display:flex;flex-direction:column}.gcmxv{margin-left:auto}.gcmr.vip input[data-mf=name]{box-shadow:inset 0 0 0 1.5px #d6a43a}.gcmyk{display:inline-block;margin:2px 6px 0 0;font-style:normal;font-size:.72rem;font-weight:700;padding:1px 8px;border-radius:999px;color:#ffd98a;background:#20140a;box-shadow:inset 0 0 0 1px #d6a43a}.gcmyk.off{opacity:.7}.gcalw{margin:4px 0 0;padding:2px 9px;font-size:.78rem}.gcalw.on{border-color:#2f9e6a;color:#1f7a50}.gctc{display:grid;grid-template-columns:auto repeat(3,minmax(0,1fr));gap:6px 8px;align-items:center;max-width:520px;margin:6px 0 10px}.gctc input{margin:0}.gcml{display:flex;flex-direction:column;gap:6px;margin:6px 0 10px;overflow-x:auto}.gcmr{display:grid;grid-template-columns:minmax(150px,1.6fr) minmax(140px,1.3fr) 80px 70px 80px minmax(110px,1fr) auto;gap:6px;align-items:center;min-width:760px}.gcmr input,.gcmr select{margin:0;padding:6px 8px;font-size:.86rem}.gcmh span{font-size:.76rem;color:var(--mu);font-weight:600}
.gcpn{padding:16px 18px;margin:14px 0;border-radius:14px;background:var(--bg,#fff);box-shadow:inset 0 0 0 1px var(--bd)}.gcpn>h4,.gclh h4{margin:0 0 4px}
.gclh{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}.gcrs{display:flex;flex-wrap:wrap;gap:6px}
.gcrt{font-style:normal;font-weight:800;font-size:.72rem;padding:2px 8px;border-radius:6px;color:#fff;background:#8c95a8}
.gcrt.r2{background:#2f86f0}.gcrt.r3{background:#9b45f5}.gcrt.r4{background:linear-gradient(150deg,#ffe48c,#f2a300);color:#3b2300}.gcrt.r5{background:linear-gradient(90deg,#ff5ef0,#ffd84d,#5effe6,#8f7bff);color:#2a0a3a}
.gcsrc{gap:10px}.gcsrc .chip{min-width:180px;padding:10px 14px;border-radius:12px;background:var(--s1);box-shadow:inset 0 0 0 1px var(--bd);border:0}.gcsrc .chip span{display:flex;align-items:center;gap:7px;font-weight:700}
.gcsrc .chip.on{color:var(--tx);background:linear-gradient(var(--s1),var(--s1)) padding-box,linear-gradient(135deg,#8f7bff,#ff4fe6) border-box;border:2px solid transparent;box-shadow:0 6px 16px -10px #ff4fe6;padding:8px 12px}
.gcd{width:10px;height:10px;border-radius:50%;display:inline-block}.gcd.al{background:#3db4f2}.gcd.mal{background:#2e51a2}.gcd.vndb{background:#7a5af5}.gcd.kitsu{background:#f75239}.gcd.bgm{background:#f09199}.gcd.wiki{background:#00a86b}
.gctabs{display:flex;gap:4px;flex-wrap:wrap;margin:0 0 16px;padding:4px;border-radius:14px;background:var(--s1);border:1px solid var(--bd);position:sticky;top:0;z-index:3}
.gctabs button{margin:0;flex:1 1 auto;display:inline-flex;align-items:center;justify-content:center;gap:6px;background:none;color:var(--mu);font-weight:600;padding:9px 14px;border-radius:10px;white-space:nowrap}
.gctabs button:hover{color:var(--tx);background:var(--s2)}.gctabs button.on{background:var(--bg);color:var(--tx);box-shadow:0 1px 3px #0003,inset 0 -2px 0 var(--ac)}
.gcbd{font-style:normal;min-width:20px;height:20px;padding:0 6px;border-radius:10px;background:#e5484d;color:#fff;font-size:.72rem;display:inline-grid;place-items:center}
.gctp{display:flex;flex-direction:column;gap:14px}.gctp[hidden]{display:none}.gctp>.gcpn,.gctp>details{margin:0}
.gcov{display:flex;flex-direction:column;gap:12px}.gcst4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.gcst4>div{padding:14px 16px;border-radius:14px;background:var(--s1);border:1px solid var(--bd);display:flex;flex-direction:column;gap:2px}.gcst4 b{font-size:1.6rem;line-height:1.1}.gcst4 span{color:var(--mu);font-size:.85rem}
.gcrs2{display:flex;flex-wrap:wrap;gap:6px}.gctodo{padding:12px 14px;border-radius:12px;background:var(--s1);border:1px solid var(--bd);display:flex;flex-wrap:wrap;align-items:center;gap:8px}.gctodo button{margin:0 0 0 auto}.gcintro{margin:0;font-size:.86rem}
@media(max-width:700px){.gcst4{grid-template-columns:repeat(2,minmax(0,1fr))}.gctabs{flex-wrap:nowrap;overflow-x:auto}.gctabs button{flex:none}}
.gcoffp.off{border-color:#e0a800;background:#ffb81f14}.gpl{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.gpl .chip{display:flex;flex-direction:column;align-items:flex-start;gap:2px}
.gpv2{display:flex;flex-direction:column;gap:12px;margin-top:10px}.gpbox{border:1px solid var(--bd);border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:8px}.gpdanger{border-color:#e5484d66}
.gpcg{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px}.gpc{display:flex;gap:8px;align-items:center;padding:6px;border-radius:10px;background:var(--s1);cursor:pointer}.gpc input{width:auto;margin:0}
.gpc img,.gpgi img{width:40px;height:54px;object-fit:cover;border-radius:6px;flex:0 0 auto}.gpc span,.gpgi span{display:flex;flex-direction:column;min-width:0;font-size:.84rem}.gpc small,.gpgi small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gpgr{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:6px}.gpgi{display:flex;gap:8px;align-items:center;padding:6px;border-radius:10px;background:var(--s1)}.gpgi span{flex:1}
.gcgx{display:block;font-size:.72rem;color:#c27c00;line-height:1.35;margin:2px 0}.gcrule{font-size:.82rem;padding:8px 10px;border-radius:10px;background:#e5484d14;border:1px solid #e5484d40;margin:6px 0}
.gxl{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:8px}.gxi{display:flex;gap:8px;align-items:center;padding:6px;border-radius:10px;background:var(--s1)}.gxi img{width:40px;height:54px;object-fit:cover;border-radius:6px;flex:0 0 auto}
.gxi>span:first-of-type{display:flex;flex-direction:column;min-width:0;flex:1;font-size:.84rem}.gxi small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.gxi .acts{display:flex;gap:4px;flex:0 0 auto}
.gul{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:10px}.gui{display:flex;gap:10px;padding:10px;border-radius:12px;background:var(--s1);align-items:flex-start}
.gui .gup{display:flex;gap:6px;flex:0 0 auto}.gui .gup img{width:66px;height:88px;object-fit:cover;border-radius:8px;display:block}.gui .gup .new{box-shadow:0 0 0 2px var(--ac)}.gui .gup small{display:block;font-size:.66rem;text-align:center}
.gui .gum{display:flex;flex-direction:column;gap:4px;min-width:0;flex:1;font-size:.85rem}.gui .gum small{overflow:hidden;text-overflow:ellipsis}.gui .acts{margin-top:auto;display:flex;flex-direction:row;flex-wrap:wrap;gap:6px;align-items:center}.gui .acts>*{margin:0}
.gdg{border:1px solid var(--bd);border-radius:12px;padding:12px;margin:10px 0}.gdg.strong{border-color:#f0a020}.gdh{display:flex;gap:8px;align-items:baseline;margin-bottom:8px}
.gdm{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:8px}.gdc{display:flex;gap:10px;align-items:center;padding:8px;border-radius:10px;background:var(--s1);cursor:pointer;border:2px solid transparent}
.gdc:has(input:checked){border-color:var(--ac)}.gdc img{width:48px;height:64px;object-fit:cover;border-radius:6px;flex:0 0 auto}.gdc span{display:flex;flex-direction:column;min-width:0}.gdc small{overflow:hidden;text-overflow:ellipsis}
.gdc em{font-style:normal;font-size:.72rem;color:var(--ac);font-weight:700}.gdc input{width:auto;flex:0 0 auto;margin:0}.gdc span{flex:1 1 auto;text-align:left;font-size:.85rem;line-height:1.35}.gdc span b{font-size:.92rem}
.gcpc{--rb:#8c95a8;border:0;box-shadow:inset 0 0 0 1px var(--bd);border-top:4px solid var(--rb);background:var(--bg,#fff);transition:opacity .15s}.gcpc.r2{--rb:#2f86f0}.gcpc.r3{--rb:#9b45f5}.gcpc.r4{--rb:#f2a300}.gcpc.r5{--rb:#ff4fe6}
.gcpc.mg{outline:0;box-shadow:inset 0 0 0 2px #2f9e6a}.gcpc.dup{outline:0;box-shadow:inset 0 0 0 2px var(--bd);background:repeating-linear-gradient(45deg,transparent 0 8px,#8881 8px 16px)}
.gcar{border-left:4px solid #8c95a8}.gcar.r2{border-left-color:#2f86f0}.gcar.r3{border-left-color:#9b45f5}.gcar.r4{border-left-color:#f2a300}.gcar.r5{border-left-color:#ff4fe6}
.gcsr button{border-radius:10px}.gcsr button:hover{box-shadow:0 0 0 2px #ff4fe6}
.glf{display:grid;grid-template-columns:minmax(0,1fr) 150px 190px;gap:8px}.glf input,.glf select{margin:0}
.glb{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:10px 0 4px;padding:8px 10px;border-radius:10px;background:var(--s1)}.glb .ck{margin:0}.glb select{width:auto;margin:0;padding:5px 8px;font-size:.82rem}.glb button{margin:0}
.gcar{grid-template-columns:22px 40px minmax(0,1fr) 90px 100px auto auto auto auto}.gcar input[type=checkbox]{width:auto;margin:0}.gcar.bad{box-shadow:inset 0 0 0 2px #e5484d}.gcar.bad::after{content:"Ảnh hỏng";grid-column:3;color:#e5484d;font-size:.76rem}
.glp{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px 10px;margin:8px 0}.glpj{display:inline-flex;align-items:center;gap:6px;margin:0;font-size:.88rem;white-space:nowrap}.glpj input{width:70px;margin:0;padding:5px 8px;text-align:center}.glp select{width:auto;margin:0;padding:5px 8px;font-size:.85rem}.glp button{margin:0}
.gced{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;padding:12px;border-radius:10px;border:1px solid var(--bd);margin:-2px 0 6px}.gced label{margin:0;font-size:.8rem}.gced input,.gced select{margin:2px 0 0}.gced .acts{grid-column:1/-1;margin:0}
.gcil{display:grid;grid-template-columns:10px minmax(0,1fr) auto auto auto auto;align-items:center;gap:6px 12px;padding:7px 12px;border-radius:10px;background:var(--s1);margin-bottom:4px;font-size:.86rem}
.gcil b{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.gcil .gcin{font-weight:600;white-space:nowrap}.gcil small{white-space:nowrap}.gcil button{margin:0}.gcil.off{opacity:.55}.gcil .gcd{margin:0}
#gc_log{max-height:340px;overflow:auto;padding-right:4px;scrollbar-width:thin}
@media(max-width:700px){.gcil{grid-template-columns:10px minmax(0,1fr) auto auto;grid-template-areas:"d t t t" ". m v u" ". n v u"}.gcil>.gcd{grid-area:d}.gcil>b{grid-area:t;white-space:normal}.gcil>small.mu{grid-area:m}.gcil>.gcin{grid-area:n;font-weight:500}.gcil>[data-ia=view]{grid-area:v}.gcil>[data-ia=undo]{grid-area:u}}
.gbbar{display:block;height:8px;border-radius:9px;background:var(--s2);overflow:hidden;margin-top:8px}.gbbar>i{display:block;height:100%;width:0;background:linear-gradient(90deg,#8f7bff,#ff4fe6);transition:width .3s}
@media(max-width:700px){.gcar{grid-template-columns:22px 40px minmax(0,1fr) 80px;}.glf{grid-template-columns:1fr 1fr}.glf input{grid-column:1/-1}.g5{grid-template-columns:repeat(3,minmax(0,1fr))}.gcsrc .chip{min-width:0;flex:1 1 140px}}</style>`;

    /* ----- Chia trang Gacha thành các thẻ con (thêm thẻ mới: thêm một dòng vào GT) ----- */
    const GT = [
      ["tong", "Tổng quan", /^Quay gacha đang/],
      ["kho", "Kho nhân vật", /^Nhân vật trong kho/],
      ["them", "Thêm nhân vật", /^Thêm nhân vật|^Nhập hàng loạt|^Nhật ký thêm|^Thêm thủ công/],
      ["duyet", "Duyệt", /^Ảnh người dùng gửi|^Chưa rõ giới tính|^Biệt danh mới|^Nhân vật nam chờ|^Nhân vật trùng/],
      ["nguoi", "Người chơi", /^Người chơi/],
      ["cfg", "Cấu hình", /^(Cấu hình vòng quay|Mảnh nhân vật)/]];
    {
      const title = el => ((el.querySelector(":scope > h4, :scope > .gclh h4, :scope > summary") || {}).textContent || "").trim();
      const panes = Object.fromEntries(GT.map(([k]) => { const d = document.createElement("div"); d.className = "gctp"; d.dataset.tp = k; d.setAttribute("role", "tabpanel"); return [k, d] }));
      const intro = b.firstElementChild;
      [...b.children].forEach(el => { if (el.tagName === "STYLE" || el === intro) return; const t = title(el), hit = GT.find(([, , r]) => r.test(t)); (panes[hit ? hit[0] : "tong"]).append(el); if (el.tagName === "DETAILS" && hit && hit[0] === "cfg") el.open = true });
      // Tổng quan: số liệu nhanh và việc cần làm
      const ov = document.createElement("div"); ov.className = "gcov";
      ov.innerHTML = `<div class="gcst4"><div><b>${n0(R.total)}</b><span>nhân vật trong kho</span></div><div><b>${n0(R.active)}</b><span>đang mở</span></div><div><b>${n0(R.players)}</b><span>người đã quay</span></div><div><b>${n0(R.rolls)}</b><span>lượt quay</span></div>${R.achs != null ? `<div><b>${n0(R.achs)}</b><span>thành tựu đã nhận</span></div>` : ""}</div>
<div class="gcrs gcrs2">${RN.map((n, i) => `<em class="gcrt r${i + 1}">${n} ${n0(BY[i] || 0)}</em>`).join("")}</div>
<div class="gctodo" aria-live="polite"></div><p class="mu gcintro">${intro.innerHTML.replace(/\s*Kho có[^<]*$/, "")}</p>`;
      intro.remove(); panes.tong.prepend(ov);
      const bar = document.createElement("div"); bar.className = "gctabs"; bar.setAttribute("role", "tablist"); bar.setAttribute("aria-label", "Gacha");
      bar.innerHTML = GT.map(([k, l]) => `<button type="button" role="tab" data-gt="${k}">${l}<em class="gcbd" hidden></em></button>`).join("");
      b.prepend(bar); GT.forEach(([k]) => b.append(panes[k]));
      let cur = "tong"; try { const v = localStorage.getItem("gctab"); if (GT.some(([k]) => k === v)) cur = v } catch (x) { }
      const show = k => { cur = k; try { localStorage.setItem("gctab", k) } catch (x) { } GT.forEach(([g]) => { const on = g === k; panes[g].hidden = !on; const t = bar.querySelector(`[data-gt="${g}"]`); t.classList.toggle("on", on); t.setAttribute("aria-selected", on) }) };
      bar.onclick = e => { const t = e.target.closest("[data-gt]"); if (t) show(t.dataset.gt) };
      bar.onkeydown = e => { if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return; const i = GT.findIndex(([k]) => k === cur), n = GT[(i + (e.key === "ArrowRight" ? 1 : GT.length - 1)) % GT.length][0]; show(n); bar.querySelector(`[data-gt="${n}"]`).focus() };
      show(cur);
      // Số việc chờ duyệt: lấy từ ô đếm của từng khối khi chúng tải xong
      const num = id => { const m = (Q(id) ? Q(id).textContent : "").replace(/\./g, "").match(/\d+/); return m ? +m[0] : 0 };
      const badge = () => { const nu = num("#gu_n"), nx = num("#gx_n"), t = bar.querySelector('[data-gt="duyet"] .gcbd'); t.hidden = !(nu + nx); t.textContent = nu + nx;
        ov.querySelector(".gctodo").innerHTML = (nu || nx) ? `<b>Cần xử lý:</b> ${[nu ? `${n0(nu)} ảnh người dùng gửi chờ duyệt` : "", nx ? `${n0(nx)} nhân vật chưa rõ giới tính` : ""].filter(Boolean).join(", ")}. <button type="button" class="sm" data-go="duyet">Đi tới Duyệt</button>` : '<span class="mu">Không có việc nào đang chờ duyệt.</span>' };
      ov.querySelector(".gctodo").onclick = e => { if (e.target.closest("[data-go]")) show("duyet") };
      ["#gu_n", "#gx_n"].forEach(id => Q(id) && new MutationObserver(badge).observe(Q(id), { childList: true, characterData: true, subtree: true })); badge();
    }

    /* ----- Danh sách nhân vật trong kho: tìm và chia trang trên máy chủ ----- */
    const row = x => `<div class="gcar r${x.rarity}${x.active ? "" : " off"}${BAD.has(x.id) ? " bad" : ""}" data-id="${x.id}"><input type="checkbox" data-sel${SEL.has(x.id) ? " checked" : ""} aria-label="Chọn ${esc(x.name)}">${thumbF(x.img, x.fr)}<span><b>${esc(x.name)}</b>${x.name_alt ? ` <small class="mu">${esc(x.name_alt)}</small>` : ""}<br><small class="mu">${esc(x.series)}${x.owners ? `, ${n0(x.owners)} người có` : ""}${x.active ? "" : ", đã ẩn"}${x.gender !== "f" ? (x.allow ? ", đã cho vào Gacha" : x.gender === "m" ? ", nam, chưa cho vào Gacha" : ", chưa rõ giới tính nên chưa vào Gacha") : ""}</small>${x.myth ? `<em class="gcmyk${x.myth === 2 ? " off" : ""}">Thần thoại${x.myth === 2 ? ", tạm ngừng quay" : ""}</em>` : ""}${x.gender !== "f" ? `<button type="button" class="sec sm gcalw${x.allow ? "" : " on"}" data-act="allow">${x.allow ? "Rút khỏi Gacha" : "Cho vào Gacha"}</button>` : ""}</span>${rSel(x.rarity, 'data-k="r"')}${gSel(x.gender, 'data-k="g"')}<button type="button" class="sec sm" data-act="edit">Sửa</button><button type="button" class="sec sm" data-act="img">Ảnh (${1 + x.imgs.length})</button><button type="button" class="sec sm" data-act="${x.active ? "off" : "on"}">${x.active ? "Ẩn" : "Hiện"}</button><button type="button" class="dng sm" data-act="del">Xóa</button></div>${EDIT === x.id ? `<div class="gced" id="gc_ed"><label>Tên<input id="ge_n" value="${esc(x.name)}"></label><label>Tên gốc (Nhật, Trung, Hàn...)<input id="ge_a" value="${esc(x.name_alt || "")}"></label><label>Tên bộ<input id="ge_s" value="${esc(x.series)}"></label><label>Gắn với bộ trên web<select id="ge_sl"><option value="">Không gắn</option>${S.map(([k, s]) => `<option value="${esc(s.slug)}"${x.series_slug === s.slug ? " selected" : ""}>${esc(s.title)}</option>`).join("")}</select></label><label>Bậc Thần thoại<select id="ge_my"><option value="0"${x.myth ? "" : " selected"}>Không, nhân vật thường</option><option value="1"${x.myth === 1 ? " selected" : ""}>Thần thoại, đang mở quay</option><option value="2"${x.myth === 2 ? " selected" : ""}>Thần thoại, tạm ngừng quay (vẫn hiện cho mọi người)</option></select></label><div class="acts"><button type="button" data-ed="save">Lưu</button><button type="button" class="sec" data-ed="close">Đóng</button><span class="mu">Nguồn: ${esc(x.src)}${x.src_id ? " #" + esc(x.src_id) : ""}</span></div></div>` : ""}${IMG && IMG.id === x.id ? '<div class="gcim" id="gc_im"></div>' : ""}`;
    const list = () => { Q("#gc_l").innerHTML = CH.length ? CH.map(row).join("") : '<p class="mu">Không có nhân vật nào khớp.</p>';
      const pages = Math.max(1, Math.ceil(LF.total / LF.size));
      // Thanh chia trang: về đầu, trước, nhập số trang, sau, về cuối, số nhân vật mỗi trang
      const first = !LF.page, last = LF.page + 1 >= pages;
      Q("#gl_p").innerHTML = (LF.total > LF.size ? `<button type="button" class="sec sm" data-pgto="0"${first ? " disabled" : ""} aria-label="Trang đầu">« Đầu</button><button type="button" class="sec sm" data-pg="-1"${first ? " disabled" : ""}>Trang trước</button>
<label class="glpj">Trang <input type="number" id="gl_pj" min="1" max="${pages}" value="${LF.page + 1}" inputmode="numeric" aria-label="Đến trang số"> / ${n0(pages)}</label>
<button type="button" class="sec sm" data-pg="1"${last ? " disabled" : ""}>Trang sau</button><button type="button" class="sec sm" data-pgto="${pages - 1}"${last ? " disabled" : ""} aria-label="Trang cuối">Cuối »</button>` : "")
        + `<span class="mu">${n0(LF.total)} nhân vật</span>${LF.total > 50 ? `<select id="gl_ps" aria-label="Số nhân vật mỗi trang">${[50, 100, 200].map(v => `<option value="${v}"${LF.size === v ? " selected" : ""}>${v} mỗi trang</option>`).join("")}</select>` : ""}`;
      const off = [...SEL].filter(id => !CH.some(x => x.id === id)).length;
      Q("#gl_n").innerHTML = SEL.size ? `Đã chọn ${n0(SEL.size)} nhân vật${off ? `, trong đó ${n0(off)} ở trang khác` : ""} <button type="button" class="sec sm" id="gl_clr">Bỏ chọn</button>` : "Chưa chọn nhân vật nào";
      if (Q("#gl_clr")) Q("#gl_clr").onclick = () => { SEL.clear(); list() }; Q("#gl_all").checked = CH.length > 0 && CH.every(x => SEL.has(x.id));
      if (IMG) imDraw() };
    const lload = (page = LF.page) => run(async () => { LF.page = Math.max(0, page); Q("#gc_l").innerHTML = '<p class="mu">Đang tải...</p>';
      const r = await GC("search", { q: LF.q, r: LF.r, state: LF.state, import: LF.import, page: LF.page, size: LF.size }); CH = (r.items || []).map(norm); LF.total = r.total; list() });
    let ft = 0; Q("#gc_f").oninput = e => { LF.q = e.target.value; clearTimeout(ft); ft = setTimeout(() => { SEL.clear(); lload(0) }, 350) };
    Q("#gl_r").onchange = e => { LF.r = +e.target.value; SEL.clear(); lload(0) }; Q("#gl_s").onchange = e => { LF.state = e.target.value; SEL.clear(); lload(0) };
    const lpages = () => Math.max(1, Math.ceil(LF.total / LF.size)), lgo = k => lload(Math.min(lpages() - 1, Math.max(0, k)));
    Q("#gl_p").onclick = e => { const bt = e.target.closest("[data-pg],[data-pgto]"); if (!bt) return; lgo(bt.dataset.pgto != null ? +bt.dataset.pgto : LF.page + +bt.dataset.pg) };
    Q("#gl_p").onchange = e => { if (e.target.id === "gl_pj") { const v = Math.round(+e.target.value); if (v >= 1) lgo(v - 1); else e.target.value = LF.page + 1 } else if (e.target.id === "gl_ps") { LF.size = +e.target.value; lload(0) } };
    Q("#gl_p").onkeydown = e => { if (e.target.id === "gl_pj" && e.key === "Enter") { e.preventDefault(); e.target.blur() } };
    Q("#gl_all").onchange = e => { CH.forEach(x => e.target.checked ? SEL.add(x.id) : SEL.delete(x.id)); list() };
    const save1 = (x, ch) => run(async () => { await GC("upsert", { chars: [{ id: x.id, name: ch.name ?? x.name, alt: ch.alt ?? x.name_alt, series: ch.series ?? x.series, slug: ch.slug ?? x.series_slug, g: ch.g ?? x.gender, img: x.img, r: ch.r ?? x.rarity, active: ch.active ?? x.active }] });
      Object.assign(x, ch.name != null ? { name: ch.name, name_alt: ch.alt, series: ch.series, series_slug: ch.slug } : {}, ch.g ? { gender: ch.g } : {}, ch.r ? { rarity: ch.r } : {}, ch.active != null ? { active: ch.active } : {}); list(); log("✅ Đã lưu " + x.name) });
    Q("#gc_l").onchange = e => { if (e.target.closest("#gc_im") || e.target.closest("#gc_ed")) return; const rw = e.target.closest("[data-id]"); if (!rw) return; const x = CH.find(c => String(c.id) === rw.dataset.id);
      if (e.target.matches("[data-sel]")) { e.target.checked ? SEL.add(x.id) : SEL.delete(x.id); return list() }
      const k = e.target.dataset.k; if (k) save1(x, k === "r" ? { r: +e.target.value } : { g: e.target.value }) };
    Q("#gc_l").onclick = e => { if (e.target.closest("#gc_im")) return imClick(e);
      const ed = e.target.closest("[data-ed]"); if (ed) { const x = CH.find(c => c.id === EDIT); if (ed.dataset.ed === "close") { EDIT = null; return list() }
        const nm = Q("#ge_n").value.trim(); if (!nm) return log("❌ Tên không được trống"); const my = +Q("#ge_my").value || 0; EDIT = null;
        if (my !== (+x.myth || 0)) run(async () => { await GC("bulk_set", { ids: [x.id], myth: my }); x.myth = my; list(); log(my ? `✅ ${x.name} là nhân vật Thần thoại${my === 2 ? ", đang tạm ngừng quay" : ", đã mở quay"}.` : `✅ ${x.name} trở lại nhân vật thường.`) });
        return save1(x, { name: nm, alt: Q("#ge_a").value.trim(), series: Q("#ge_s").value.trim(), slug: Q("#ge_sl").value }) }
      const bt = e.target.closest("[data-act]"); if (!bt) return; const rw = bt.closest("[data-id]"), x = CH.find(c => String(c.id) === rw.dataset.id), a = bt.dataset.act;
      if (a === "edit") { EDIT = EDIT === x.id ? null : x.id; list() }
      else if (a === "allow") run(async () => { const on = !x.allow; await GC("bulk_set", { ids: [x.id], allow: on }); x.allow = on; list(); log(on ? `✅ Đã cho ${x.name} vào Gacha.` : `✅ Đã rút ${x.name} khỏi Gacha. Ai đã có vẫn giữ nguyên.`) })
      else if (a === "img") { IMG = IMG && IMG.id === x.id ? null : { id: x.id, cands: null, pick: null }; list() }
      else if (a === "del") { if (!confirm(`Xóa ${x.name}? Nếu đã có người sở hữu thì nhân vật chỉ bị ẩn khỏi vòng quay.`)) return; run(async () => { const r = await GC("delete", { id: x.id }); if (r.deleted) CH.splice(CH.indexOf(x), 1); else x.active = false; list(); log(r.deleted ? "✅ Đã xóa " + x.name : "✅ Đã ẩn " + x.name + " (có người đang sở hữu)") }) }
      else save1(x, { active: a === "on" }) };
    // Sửa hàng loạt các nhân vật đã chọn (có thể chọn qua nhiều trang)
    const bulk = (body, msg) => run(async () => { if (!SEL.size) return log("❌ Hãy chọn nhân vật trước."); const r = await GC("bulk_set", { ids: [...SEL], ...body }); SEL.clear(); log(`✅ ${msg}: ${n0(r.n)} nhân vật`); await lload() });
    Q("#gb_r").onchange = e => { const v = +e.target.value; e.target.value = ""; if (v) bulk({ r: v }, "Đã đổi độ hiếm") };
    Q("#gb_g").onchange = e => { const v = e.target.value; e.target.value = ""; if (v) bulk({ g: v }, "Đã đổi giới tính") };
    Q("#gl_b").onclick = e => { const bt = e.target.closest("[data-bk]"); if (!bt) return; const k = bt.dataset.bk;
      if (k === "series") { if (!SEL.size) return log("❌ Hãy chọn nhân vật trước."); const off = [...SEL].filter(id => !CH.some(x => x.id === id)).length; const t = prompt(`Tên bộ mới cho ${n0(SEL.size)} nhân vật đã chọn${off ? ` (có ${n0(off)} nhân vật ở trang khác cũng sẽ bị đổi)` : ""}:`); if (t && t.trim()) bulk({ series: t.trim() }, "Đã đổi tên bộ") }
      else if (k === "on" || k === "off") bulk({ active: k === "on" }, k === "on" ? "Đã hiện" : "Đã ẩn");
      else if (k === "del") { if (!SEL.size || !confirm(`Xóa ${n0(SEL.size)} nhân vật đã chọn? Nhân vật đã có người sở hữu chỉ bị ẩn.`)) return; run(async () => { const r = await GC("bulk_delete", { ids: [...SEL] }); SEL.clear(); log(`✅ Đã xóa ${n0(r.deleted)} nhân vật, số còn lại đã ẩn vì có người sở hữu.`); await lload() }) } };
    // Kiểm tra ảnh hỏng: thử tải ảnh chính của từng nhân vật trong trang
    Q("#gl_img").onclick = () => run(async () => { const st = Q("#gl_imgs"); let done = 0, bad = 0;
      const test = u => new Promise(res => { const im = new Image(); im.referrerPolicy = "no-referrer"; const t = setTimeout(() => res(false), 12000); im.onload = () => { clearTimeout(t); res(im.naturalWidth > 1) }; im.onerror = () => { clearTimeout(t); res(false) }; im.src = u });
      const q = [...CH]; await Promise.all(Array.from({ length: 6 }, async () => { while (q.length) { const x = q.shift(); const ok = await test(x.img); if (!ok) { BAD.add(x.id); bad++ } else BAD.delete(x.id); done++; st.textContent = `Đã kiểm tra ${done}/${CH.length}, ${bad} ảnh hỏng` } }));
      CH.filter(x => BAD.has(x.id)).forEach(x => SEL.add(x.id)); list(); log(bad ? `⚠️ ${bad} nhân vật có ảnh hỏng, đã được chọn sẵn để bạn ẩn, xóa hoặc đổi ảnh.` : "✅ Ảnh của trang này đều tải được.") });
    // Nhật ký nhập
    Q("#gc_log").onclick = e => { const bt = e.target.closest("[data-ia]"); if (!bt) return; const id = bt.closest("[data-imp]").dataset.imp;
      if (bt.dataset.ia === "view") { LF.import = id; SEL.clear(); const im = Q("#gl_imp"); im.hidden = false; im.innerHTML = `Đang xem nhân vật của lần nhập #${esc(id)}. <button type="button" class="sec sm" id="gl_impx">Xem tất cả</button>`; Q("#gl_impx").onclick = () => { LF.import = ""; SEL.clear(); im.hidden = true; lload(0) }; const tk = Q('.gctabs [data-gt="kho"]'); if (tk) tk.click(); Q("#gc_l").scrollIntoView({ block: "start" }); lload(0) }
      else if (confirm("Hoàn tác lần nhập này? Nhân vật chưa ai có sẽ bị xóa, nhân vật đã có người sở hữu sẽ bị ẩn.")) run(async () => { const r = await GC("import_undo", { id }); log(`✅ Đã hoàn tác: xóa ${n0(r.deleted)}, ẩn ${n0(r.hidden)} nhân vật.`); dGc(b) }) };
    lload(0);

    /* ----- Nhập hàng loạt từ AniList: nhân vật được yêu thích nhất, độ hiếm theo thứ hạng ----- */
    const BK = "gcbulk", bst = () => { try { return JSON.parse(localStorage.getItem(BK) || "null") } catch (e) { return null } };
    const rankR = (k, N) => k < N * .005 ? 5 : k < N * .025 ? 4 : k < N * .10 ? 3 : k < N * .35 ? 2 : 1;
    let BRUN = false;
    const bshow = () => { const st = bst(); Q("#gb_go").textContent = st ? "Chạy tiếp" : "Chạy";
      if (st) { Q("#gb_n").value = st.target; Q("#gb_pb").style.width = Math.min(100, st.rank / st.target * 100).toFixed(1) + "%";
        Q("#gb_st").textContent = st.done ? `Xong: đã xét ${n0(st.rank)} nhân vật, thêm mới ${n0(st.added)}.` : `Đã xét ${n0(st.rank)}/${n0(st.target)} nhân vật, thêm mới ${n0(st.added)}${st.merged ? `, gộp ảnh vào ${n0(st.merged)} nhân vật có sẵn` : ""}, ${st.phase === "media" ? `đang duyệt ${st.mt === "MANGA" ? "manga" : "anime"} phổ biến (trang ${n0(st.mp)})` : `đang ở trang ${n0(st.page)} của AniList`}.` } };
    bshow();
    Q("#gb_stop").onclick = () => { BRUN = false; Q("#gb_stop").hidden = true };
    // Không dùng run(): run() khóa mọi nút trong lúc chạy, mà nhập hàng loạt chạy lâu và cần nút Tạm dừng
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    async function alTry(q, v) { // thử lại khi AniList bận, chờ lâu dần
      for (let tries = 0; ; tries++) {
        try { return await AL(q, v) } catch (e) { if (tries >= (/giới hạn/.test(e.message) ? 6 : 3) || !BRUN) throw e; const ms = /giới hạn/.test(e.message) ? 65000 : 5000 * (tries + 1); Q("#gb_st").textContent = `AniList đang bận, chờ ${Math.round(ms / 1000)} giây rồi thử lại...`; await sleep(ms) } } }
    // Lần nhập cũ chưa lưu chỗ dừng: dò trang AniList có nhân vật ít lượt thích nhất đã nhập (khoảng chục lượt gọi thay vì quét lại cả trăm trang)
    const TOPMAX = 100;
    async function findPage(minfav) {
      const QF = "query($p:Int){Page(page:$p,perPage:50){characters(sort:FAVOURITES_DESC){favourites}}}";
      const last = async p => { Q("#gb_st").textContent = `Đang tìm chỗ dừng lần trước (xem trang ${n0(p)})...`; await sleep(2300); const L = (await alTry(QF, { p })).Page.characters || []; return L.length ? L[L.length - 1].favourites : -1 };
      // AniList chỉ cho duyệt 100 trang (5.000 nhân vật); đã quá trang 100 thì trả về 101 để chuyển sang duyệt theo bộ
      let lo = 1, hi = 2; while (BRUN && hi <= TOPMAX && (await last(hi)) >= minfav) { lo = hi; hi *= 2 }
      if (hi > TOPMAX) { if ((await last(TOPMAX)) >= minfav) return TOPMAX + 1; hi = TOPMAX }
      while (BRUN && hi - lo > 1) { const mid = (lo + hi) >> 1; if ((await last(mid)) >= minfav) lo = mid; else hi = mid }
      return lo }
    // Chỗ dừng được lưu cả trên máy chủ, nên đổi máy, đổi trình duyệt hay xóa dữ liệu trình duyệt vẫn chạy tiếp được
    Q("#gb_go").onclick = () => (async () => {
      const target = Math.max(100, Math.min(100000, +Q("#gb_n").value || 20000)), female = true, fresh = Q("#gb_fresh") && Q("#gb_fresh").checked;
      BRUN = true; Q("#gb_stop").hidden = false; Q("#gb_go").disabled = true;
      const Qy = "query($p:Int){Page(page:$p,perPage:50){pageInfo{hasNextPage} characters(sort:FAVOURITES_DESC){id name{full native} gender favourites image{large} media(perPage:1,sort:POPULARITY_DESC){nodes{title{romaji english}}}}}}";
      let st = null;
      try {
        if (!fresh) {
          const loc = bst(), S = await GC("bulk_info").catch(() => null) || {}, sv = S.state && S.state.page ? { ...S.state, imp: S.imp, added: S.n || S.state.added || 0 } : null;
          // Chỗ dừng trong trình duyệt chỉ dùng khi nó đi xa hơn những gì máy chủ biết (tránh quay về một lần quét lại dở dang)
          const locOk = loc && loc.imp === S.imp && loc.page > 1 && loc.rank >= (sv ? sv.rank : (S.have || 0));
          st = locOk ? loc : sv;
          if (!st && S.imp && S.have) { // lần nhập cũ chưa có chỗ dừng trên máy chủ
            log(`ℹ️ Đã có ${n0(S.have)} nhân vật nhập hàng loạt từ trước. Đang tìm trang AniList để chạy tiếp...`);
            const page = await findPage(S.minfav); if (!BRUN) return; // tạm dừng giữa chừng: chưa lưu chỗ dừng đoán dở
            st = { page, rank: S.have, added: S.n || S.have, merged: 0, imp: S.imp } }
        }
        if (st) { if (target <= st.rank) { log(`ℹ️ Đã xét ${n0(st.rank)} nhân vật, nhiều hơn số bạn nhập. Tăng "Số nhân vật muốn có" để lấy thêm.`); st.target = target; st.done = true; localStorage.setItem(BK, JSON.stringify(st)); return }
          st = { ...st, target, female, done: false }; log(`▶️ Chạy tiếp từ trang ${n0(st.page)} của AniList, đã xét ${n0(st.rank)} nhân vật.`) }
        else { const imp = (await GC("import_start", { src: "anilist", note: `Nhập hàng loạt AniList: ${n0(target)} nhân vật${female ? " nữ" : ""}` })).id;
          st = { target, female, page: 1, rank: 0, added: 0, merged: 0, imp, done: false } }
        localStorage.setItem(BK, JSON.stringify(st)); bshow();
        const QM = "query($p:Int,$t:MediaType){Page(page:$p,perPage:10){pageInfo{hasNextPage} media(type:$t,sort:POPULARITY_DESC,isAdult:false){title{romaji english} characters(perPage:25,sort:FAVOURITES_DESC){nodes{id name{full native} gender favourites image{large}}}}}}";
        const take = (c, series, r) => { const img = c.image && c.image.large; if (!okU(img) || /default\.(jpg|png)$/.test(img) || (st.female && c.gender !== "Female")) return null;
          st.rank++; return { src: "anilist", src_id: String(c.id), name: c.name.full, alt: c.name.native || "", series, g: gOf(c.gender), img, r, fav: c.favourites || 0 } };
        while (BRUN && st.rank < st.target) {
          let rows = [];
          if (st.phase !== "media" && st.page > TOPMAX) { st.phase = "media"; st.mt = "ANIME"; st.mp = 1; log("ℹ️ Đã hết 5.000 nhân vật được yêu thích nhất mà AniList cho duyệt. Chuyển sang lấy nhân vật theo các bộ anime, rồi manga phổ biến.") }
          if (st.phase !== "media") {
            const pg = (await alTry(Qy, { p: st.page })).Page;
            for (const c of pg.characters || []) { if (st.rank >= st.target) break; const m = ((c.media || {}).nodes || [])[0]; if (!m) continue; const x = take(c, m.title.english || m.title.romaji || "", rankR(st.rank, st.target)); if (x) rows.push(x) }
            st.page++; if (!pg.pageInfo.hasNextPage) st.page = TOPMAX + 1;
          } else {
            // Theo bộ: độ hiếm theo lượt thích của từng nhân vật (những nhân vật này ít nổi tiếng hơn nhóm 5.000 đầu)
            const pg = (await alTry(QM, { p: st.mp, t: st.mt })).Page;
            for (const m of pg.media || []) for (const c of ((m.characters || {}).nodes || [])) { if (st.rank >= st.target) break; const x = take(c, m.title.english || m.title.romaji || "", rOf(c.favourites || 0)); if (x) rows.push(x) }
            st.mp++;
            if (!pg.pageInfo.hasNextPage || st.mp > 500) { if (st.mt === "ANIME") { st.mt = "MANGA"; st.mp = 1 } else { st.done = true; log("ℹ️ Đã duyệt hết các bộ AniList cho phép tải.") } }
          }
          if (st.rank >= st.target) st.done = true;
          const { imp, ...keep } = st, r = await GC("bulk", { import_id: imp, chars: rows, state: keep }); // lưu chỗ dừng lên máy chủ cùng lúc
          st.added += r.n; st.merged = (st.merged || 0) + (r.merged || 0);
          localStorage.setItem(BK, JSON.stringify(st)); bshow(); if (st.done) break;
          await sleep(2500) }
        if (st.done) log(`✅ Nhập hàng loạt xong: thêm mới ${n0(st.added)} nhân vật. Xem và hoàn tác ở Nhật ký thêm nhân vật.`); else log(`⏸️ Đã tạm dừng. Bấm Chạy tiếp để làm tiếp, kể cả trên máy khác.`);
      } finally { BRUN = false; Q("#gb_stop").hidden = true; Q("#gb_go").disabled = false; if (Q("#gb_fresh")) Q("#gb_fresh").checked = false; bshow() }
      if (st && st.done) dGc(b) })().catch(e => log("❌ " + e.message));

    /* ----- Nhập nhân vật nữ từ gbf.wiki (bảng Cargo "characters") ----- */
    let GWRUN = false; const GWAPI = "https://gbf.wiki/api.php";
    const isGbf = q => { try { return /(^|\.)gbf\.wiki$/i.test(new URL(/^https?:\/\//i.test(q) ? q : "https://" + q).hostname) } catch (e) { return false } };
    const gwBox = () => `<div class="gwbox"><p><b>gbf.wiki có bảng dữ liệu nhân vật riêng</b>, nên không cần chọn danh mục: công cụ lấy mọi nhân vật nữ Granblue Fantasy theo giới tính chính thức trong game (không đoán theo ngoại hình). Nhân vật nam không lấy; nhân vật game ghi giới tính khác thành "Chưa rõ", chỉ vào vòng quay khi bạn cho phép.</p>
<p class="mu">Mỗi nhân vật một thẻ, các bản Grand, Holiday… thành ảnh phụ. Bản đồ bơi, yukata, halloween vào mục Duyệt › Ảnh người dùng gửi; nhân vật chỉ có bản như vậy được thêm ở trạng thái ẩn. Độ hiếm ban đầu: R thành N, SR thành R, SSR thành SR, SSR giới hạn (Grand, Gala, Zodiac) thành SSR. Nhân vật đã có được giữ nguyên, chỉ thêm ảnh còn thiếu; chạy lại lúc nào cũng được. Dữ liệu gbf.wiki theo CC BY-NC-SA 4.0, ảnh thuộc Cygames.</p>
<label class="ck"><input type="checkbox" id="gw_rep"> Cập nhật ảnh nhân vật GBF đã nhập <small class="mu">(thay ảnh gbf.wiki cũ bằng ảnh mới nét hơn; ảnh đã duyệt giữ trạng thái duyệt, ảnh đã từ chối không hiện lại; người sở hữu được đưa về ảnh chính)</small></label>
<div class="acts"><button type="button" id="gw_go">Nhập tất cả nhân vật nữ từ gbf.wiki</button><button type="button" class="sec" id="gw_stop" hidden>Dừng</button><span class="mu" id="gw_st"></span></div><i class="gbbar"><i id="gw_pb"></i></i></div>`;
    Q("#gc_sr").addEventListener("click", e => { if (e.target.closest("#gw_stop")) { GWRUN = false; Q("#gw_stop").hidden = true } else if (e.target.closest("#gw_go") && !GWRUN) gwRun() });
    const gwRun = () => (async () => {
      const st = t => { const e = Q("#gw_st"); if (e) e.textContent = t }, pb = v => { const e = Q("#gw_pb"); if (e) e.style.width = Math.min(100, v).toFixed(1) + "%" };
      const rep = !!(Q("#gw_rep") && Q("#gw_rep").checked); GWRUN = true; if (Q("#gw_go")) { Q("#gw_go").disabled = true; Q("#gw_stop").hidden = false }
      try {
        // 1. Danh sách nhân vật không phải nam, 500 dòng mỗi lần
        const rows = []; let fields = "_pageName=link,id,name,jpname,rarity,gender,obtain";
        for (let off = 0; GWRUN; off += 500) { st(`Đang đọc danh sách nhân vật gbf.wiki (${n0(rows.length)})...`);
          let j; try { j = await WK(GWAPI, { action: "cargoquery", tables: "characters", fields, where: 'gender<>"m" OR gender IS NULL', order_by: "_pageName", limit: "500", offset: String(off) }) }
          catch (e) { if (off === 0 && /jpname|obtain|field/i.test(e.message) && fields.includes("jpname")) { fields = "_pageName=link,id,name,rarity,gender"; off -= 500; continue } throw e }
          const L = (j.cargoquery || []).map(x => x.title || {}); rows.push(...L); if (L.length < 500) break; await sleep(1200) }
        if (!GWRUN) return log("⏸️ Đã dừng nhập gbf.wiki.");
        const G = gbfGroup(rows); st(`Có ${n0(G.length)} nhân vật (${n0(rows.length)} bản). Đang lấy ảnh...`);
        // 2. Ảnh "<trang> A.png" của từng bản, 50 ảnh mỗi lần, lấy ảnh thu nhỏ 360px
        const files = [...new Set(G.flatMap(g => g.vars.flatMap(v => v.files)))], URL0 = {}, pick = v => v.files.map(f => URL0[f]).find(Boolean);
        for (let i = 0; i < files.length && GWRUN; i += 50) { const part = files.slice(i, i + 50);
          const j = await WK(GWAPI, { action: "query", prop: "imageinfo", iiprop: "url", iiurlwidth: "720", titles: part.map(f => "File:" + f).join("|") });
          const norm = {}; for (const n of ((j.query || {}).normalized || [])) norm[n.to] = n.from;
          for (const pg of ((j.query || {}).pages || [])) { const ii = pg.imageinfo && pg.imageinfo[0], u = ii && (ii.thumburl || ii.url); if (!okU(u)) continue;
            const t = (norm[pg.title] || pg.title).replace(/^File:/, ""); URL0[t] = u; URL0[t.replace(/_/g, " ")] = u }
          pb(i / files.length * 50); st(`Đang lấy ảnh: ${n0(Math.min(files.length, i + 50))}/${n0(files.length)}...`); await sleep(900) }
        if (!GWRUN) return log("⏸️ Đã dừng nhập gbf.wiki.");
        // 3. Gửi lên máy chủ, 40 nhân vật mỗi lần
        const out = G.map(g => ({ key: g.key, name: g.name, alt: g.alt, g: g.g, r: g.r, imgs: g.vars.filter(v => !v.wait).map(pick).filter(Boolean), wait: g.vars.filter(v => v.wait).map(pick).filter(Boolean) })).filter(x => x.imgs.length || x.wait.length);
        const imp = (await GC("import_start", { src: "gbfwiki", note: `gbf.wiki: ${n0(out.length)} nhân vật Granblue Fantasy` })).id, S = { new: 0, merged: 0, wait: 0, hidden: 0 };
        for (let i = 0; i < out.length && GWRUN; i += 40) { const r = await GCX("gc_admin_gbf", { import_id: imp, replace: rep, chars: out.slice(i, i + 40) }); for (const k in S) S[k] += +r[k] || 0;
          pb(50 + (i + 40) / out.length * 50); st(`Đang thêm: ${n0(Math.min(out.length, i + 40))}/${n0(out.length)} nhân vật...`) }
        log(`${GWRUN ? "✅ Nhập gbf.wiki xong" : "⏸️ Đã dừng giữa chừng"}: thêm mới ${n0(S.new)} nhân vật${S.hidden ? ` (${n0(S.hidden)} đang ẩn chờ duyệt)` : ""}, ${rep ? "cập nhật ảnh" : "thêm ảnh"} cho ${n0(S.merged)} nhân vật có sẵn, ${n0(S.wait)} ảnh trang phục đặc biệt chờ duyệt.${G.length - out.length > 0 ? ` Bỏ qua ${n0(G.length - out.length)} nhân vật không có ảnh.` : ""}`);
        st(`Xong: thêm ${n0(S.new)} nhân vật, ${n0(S.wait)} ảnh chờ duyệt.`); pb(100); guLoad();
      } catch (e) { log("❌ gbf.wiki: " + e.message); st("") }
      finally { GWRUN = false; if (Q("#gw_go")) { Q("#gw_go").disabled = false; Q("#gw_stop").hidden = true } } })();

    /* ----- Quản lý ảnh của một nhân vật ----- */
    const imX = () => CH.find(c => c.id === IMG.id);
    function imDraw() { const x = imX(), el = Q("#gc_im"); if (!x || !el) return; const all = [x.img, ...x.imgs], P = IMG.pick;
      el.innerHTML = `<h5>Ảnh của ${esc(x.name)} <small class="mu">(${n0(all.length)} ảnh, ảnh có viền tím là ảnh chính)</small></h5>
${IMG.fe ? feHtml(x) : ""}
<div class="gcimg">${all.map((u, i) => `<figure${i ? "" : ' class="main"'}>${frBox(u, (x.fr || {})[u])}<button type="button" class="sec" data-im="frame" data-i="${i}">Căn khung${(x.fr || {})[u] ? " ✓" : ""}</button>${i ? `<button type="button" class="sec" data-im="main" data-i="${i}">Đặt làm ảnh chính</button>` : "<span class=\"mu\">Ảnh chính</span>"}${all.length > 1 ? `<button type="button" class="dng" data-im="rm" data-i="${i}">Xóa ảnh</button>` : ""}</figure>`).join("")}</div>
<div class="g2"><input id="gci_u" placeholder="Dán địa chỉ ảnh https://..."><button type="button" class="sec" data-im="url">Thêm ảnh này</button></div>
<div class="acts"><button type="button" class="sec sm" data-im="find">Tìm thêm ảnh trên AniList, MyAnimeList và VNDB</button><button type="button" class="sec sm" data-im="close">Đóng</button></div>
${IMG.cands ? `<div class="gccd">${IMG.cands.length ? IMG.cands.map((c, i) => `<button type="button" class="sec sm" data-im="cand" data-i="${i}">${c.img ? thumb(c.img) : ""}<span>${esc(c.name)}<br><small class="mu">${esc(PV[c.pv].n)}${c.sub ? ", " + esc(c.sub) : ""}</small></span></button>`).join("") : '<p class="mu">Không tìm thấy nhân vật trùng tên ở các nguồn.</p>'}${(IMG.errs || []).map(t => `<p class="mu">${esc(t)}</p>`).join("")}</div>` : ""}
${P ? `<p class="mu">${P.loading ? "Đang tải ảnh..." : P.imgs.length ? `Ảnh của ${esc(P.name)} trên ${esc(PV[P.pv].n)}. Bỏ tích ảnh không muốn.` : "Không có ảnh mới nào (ảnh đã có hoặc bị lọc)."}</p>${P.imgs.length ? `<div class="gcimg">${P.imgs.map((u, i) => `<label class="${P.on[i] ? "" : "off"}"><figure>${thumb(u)}<span><input type="checkbox" data-pk="${i}"${P.on[i] ? " checked" : ""}> Chọn</span></figure></label>`).join("")}</div><div class="acts"><button type="button" class="" data-im="add">Thêm ${n0(P.on.filter(Boolean).length)} ảnh</button></div>` : ""}` : ""}`;
      el.onchange = e => { const c = e.target.closest("[data-pk]"); if (!c) return; IMG.pick.on[+c.dataset.pk] = c.checked; imDraw() }; if (IMG.fe) feWire() }
    const imSave = (x, all, msg) => run(async () => { await GC("set_imgs", { id: x.id, imgs: all }); x.img = all[0]; x.imgs = all.slice(1);
      if (x.fr) x.fr = Object.fromEntries(Object.entries(x.fr).filter(([k]) => all.includes(k))); IMG.fe = null; list(); log("✅ " + msg) });
    // Khung căn ảnh: kéo ảnh trong khung 3:4 để chọn phần hiện trên thẻ, thanh trượt để phóng to, hoặc hiện trọn ảnh
    const feHtml = x => { const F = IMG.fe; return `<div class="gcfe"><div class="gcfe-l">${frBox(F.u, F, ' id="gcfe_box" title="Kéo để chọn phần ảnh hiện trên thẻ"')}<small class="mu">Kéo ảnh để chọn phần hiện trên thẻ</small></div>
<div class="gcfe-r"><b>Căn khung ảnh ${F.i ? F.i + 1 : "chính"} của ${esc(x.name)}</b>
<label>Phóng to <span id="gcfe_zv">${(+F.z).toFixed(2)}×</span><input type="range" id="gcfe_z" min="1" max="3" step="0.05" value="${F.z}"${F.f === "fit" ? " disabled" : ""}></label>
<label class="ck"><input type="checkbox" id="gcfe_f"${F.f === "fit" ? " checked" : ""}> Hiện trọn ảnh (hợp với ảnh toàn thân, phần thừa có nền mờ)</label>
<div class="gcfe-p"><span class="mu">Nhanh:</span><button type="button" class="sec sm" data-fe="top">Lấy phần đầu</button><button type="button" class="sec sm" data-fe="mid">Giữa ảnh</button><button type="button" class="sec sm" data-fe="face">Cận mặt</button></div>
<div class="acts"><button type="button" data-fe="save">Lưu khung</button><button type="button" class="sec" data-fe="reset">Về mặc định</button><button type="button" class="sec" data-fe="cancel">Hủy</button></div></div></div>` };
    const feApply = () => { const F = IMG.fe, b = Q("#gcfe_box"); if (!b) return; b.classList.toggle("fit", F.f === "fit"); b.querySelector("img").style.cssText = frSt(F);
      const zv = Q("#gcfe_zv"); if (zv) zv.textContent = (+F.z).toFixed(2) + "×"; const z = Q("#gcfe_z"); if (z) { z.value = F.z; z.disabled = F.f === "fit" } };
    function feWire() { const b = Q("#gcfe_box"); if (!b || b.wired) return; b.wired = 1; let st = null;
      b.onpointerdown = e => { st = { x: e.clientX, y: e.clientY, fx: IMG.fe.x, fy: IMG.fe.y }; b.setPointerCapture(e.pointerId); e.preventDefault() };
      b.onpointermove = e => { if (!st) return; const F = IMG.fe, r = b.getBoundingClientRect(), k = 160 / Math.max(1, F.f === "fit" ? 1 : F.z);
        F.x = Math.round(Math.min(100, Math.max(0, st.fx - (e.clientX - st.x) / r.width * k)) * 10) / 10; F.y = Math.round(Math.min(100, Math.max(0, st.fy - (e.clientY - st.y) / r.height * k)) * 10) / 10; feApply() };
      b.onpointerup = b.onpointercancel = () => { st = null };
      b.onkeydown = e => { const d = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key]; if (!d) return; e.preventDefault(); const F = IMG.fe; F.x = Math.min(100, Math.max(0, F.x + d[0])); F.y = Math.min(100, Math.max(0, F.y + d[1])); feApply() };
      b.tabIndex = 0;
      Q("#gcfe_z").oninput = e => { IMG.fe.z = +e.target.value; feApply() };
      Q("#gcfe_f").onchange = e => { IMG.fe.f = e.target.checked ? "fit" : ""; if (IMG.fe.f) IMG.fe.z = 1; feApply() } }
    function imClick(e) {
      const fb = e.target.closest("[data-fe]");
      if (fb && IMG && IMG.fe) { const x = imX(), F = IMG.fe, k = fb.dataset.fe;
        if (k === "cancel") { IMG.fe = null; return imDraw() }
        if (k === "top") Object.assign(F, { x: 50, y: 0, z: 1, f: "" }); else if (k === "mid") Object.assign(F, { x: 50, y: 50, z: 1, f: "" }); else if (k === "face") Object.assign(F, { x: 50, y: 8, z: 1.6, f: "" });
        if (k === "reset") Object.assign(F, { x: 50, y: 50, z: 1, f: "" });
        if (k === "save" || k === "reset") return run(async () => { const r = await GC("set_frame", { id: x.id, url: F.u, x: F.x, y: F.y, z: F.z, f: F.f }); x.fr = r.fr || {}; IMG.fe = null; list(); log(k === "save" ? "✅ Đã lưu khung ảnh của " + x.name : "✅ Ảnh của " + x.name + " đã về khung mặc định") });
        return feApply() }
      const bt = e.target.closest("[data-im]"); if (!bt) return; const x = imX(), all = [x.img, ...x.imgs], a = bt.dataset.im, i = +bt.dataset.i;
      if (a === "close") { IMG = null; list() }
      else if (a === "frame") { const u = all[i], f = (x.fr || {})[u] || {}; IMG.fe = { i, u, x: +(f.x ?? 50), y: +(f.y ?? 50), z: +(f.z || 1), f: f.f || "" }; imDraw(); feWire(); Q("#gcfe_box").scrollIntoView({ block: "nearest" }) }
      else if (a === "main") { if (x.owners && !confirm("Đổi ảnh chính sẽ đưa những người đang sở hữu về ảnh chính mới. Tiếp tục?")) return; imSave(x, [all[i], ...all.filter((_, k) => k !== i)], "Đã đổi ảnh chính của " + x.name) }
      else if (a === "rm") { if (!confirm("Xóa ảnh này khỏi " + x.name + "?" + (x.owners ? " Người đang chọn ảnh này sẽ về ảnh chính." : ""))) return; imSave(x, all.filter((_, k) => k !== i), "Đã xóa một ảnh của " + x.name) }
      else if (a === "url") run(async () => { bt.disabled = true; bt.textContent = "Đang kiểm tra ảnh...";
        try { const u = await imgFix(Q("#gci_u").value); if (all.includes(u)) throw new Error("Ảnh này đã có.");
          await GC("add_imgs", { items: [{ id: x.id, imgs: [u] }] }); x.imgs.push(u); list(); log("✅ Đã thêm ảnh cho " + x.name) }
        finally { bt.disabled = false; bt.textContent = "Thêm ảnh này" } })
      else if (a === "find") run(async () => { IMG.cands = []; IMG.errs = []; IMG.pick = null; const q = x.name, tgt = { name: x.name, alt: x.name_alt };
        const tryP = async (pv, f) => { try { (await f()).forEach(c => IMG.cands.push({ pv, ...c })) } catch (er) { IMG.errs.push(PV[pv].n + ": " + er.message) } };
        await tryP("al", async () => { const d = await AL("query($s:String){Page(perPage:6){characters(search:$s,sort:SEARCH_MATCH){id name{full native} image{large} media(perPage:1){nodes{title{romaji english}}}}}}", { s: q });
          return d.Page.characters.filter(c => c.image && okU(c.image.large) && !/default\.jpg$/.test(c.image.large)).map(c => ({ id: c.id, name: c.name.full, alt: c.name.native || "", img: c.image.large, sub: ((c.media.nodes[0] || {}).title || {}).english || ((c.media.nodes[0] || {}).title || {}).romaji || "" })) });
        await tryP("mal", async () => { const d = await JK(`/characters?q=${encodeURIComponent(q)}&limit=6&order_by=favorites&sort=desc`);
          return (d.data || []).filter(c => malImg(c.images)).map(c => ({ id: c.mal_id, name: malName(c.name), alt: c.name_kanji || "", img: malImg(c.images), sub: c.favorites ? n0(c.favorites) + " lượt thích" : "" })) });
        await tryP("vndb", async () => { const d = await VN("character", { filters: ["search", "=", q], fields: "name,original,image.url,image.sexual,image.violence,vns.title", results: 6 });
          return (d.results || []).filter(c => vnSafe(c.image)).map(c => ({ id: c.id, name: c.name, alt: c.original || "", img: c.image.url, sub: ((c.vns || [])[0] || {}).title || "" })) });
        await tryP("kitsu", async () => { const d = await KT(`/characters?filter[name]=${encodeURIComponent(q)}&page[limit]=6`);
          return (d.data || []).map(c => { const a = c.attributes || {}, im = a.image && (a.image.original || a.image.large); return okU(im) && !/missing/.test(im) ? { id: c.id, name: a.canonicalName || a.name, alt: (a.names || {}).ja_jp || "", img: im, sub: "" } : null }).filter(Boolean) });
        await tryP("bgm", async () => { const d = await BG("/v0/search/characters?limit=6", { keyword: x.name_alt || q });
          return (d.data || []).filter(c => c.images && okU(c.images.large)).map(c => ({ id: c.id, name: bgInfo(c.infobox, ["英文名", "罗马字"]) || c.name, alt: c.name, img: c.images.large, sub: "" })) });
        IMG.cands.sort((p, r) => sameName(r, tgt) - sameName(p, tgt)); imDraw() });
      else if (a === "cand") { const c = IMG.cands[i]; IMG.pick = { pv: c.pv, name: c.name, imgs: [], on: [], loading: true }; imDraw();
        run(async () => { let L = [c.img];
          if (c.pv === "mal") { const d = await JK(`/characters/${c.id}/pictures`); L = [c.img, ...(d.data || []).map(p => (p.webp && p.webp.image_url) || (p.jpg && p.jpg.image_url))] }
          L = [...new Set(L.filter(u => okU(u) && !/questionmark/.test(u) && !all.includes(u)))]; IMG.pick = { pv: c.pv, name: c.name, imgs: L, on: L.map(() => true) }; imDraw() }) }
      else if (a === "add") { const L = IMG.pick.imgs.filter((_, k) => IMG.pick.on[k]); if (!L.length) return; run(async () => { await GC("add_imgs", { items: [{ id: x.id, imgs: L }] }); x.imgs.push(...L.filter(u => !all.includes(u))); IMG.pick = null; list(); log(`✅ Đã thêm ${L.length} ảnh cho ${x.name}`) }) } }

    /* ----- Ảnh người dùng gửi: duyệt hoặc từ chối ----- */
    let GU = [];
    const guLoad = () => GC("uimg_list").then(R => { GU = R.items || []; Q("#gu_n").textContent = R.n ? `${n0(R.n)} ảnh chờ duyệt` : "";
      Q("#gu_l").innerHTML = GU.length ? GU.map(x => `<div class="gui" data-u="${x.id}"><div class="gup"><span>${thumb(x.char.img)}<small>Ảnh chính</small></span><span class="new">${thumb(x.url)}<small>Ảnh gửi</small></span></div>
<div class="gum"><b>${esc(x.char.name)}</b><small class="mu">${esc(x.char.series || "")}</small><small class="mu">${x.uid ? `Gửi bởi ${esc(x.who || "người dùng")}` : "Trang phục đặc biệt nhập từ gbf.wiki"}, ${new Date(x.at).toLocaleString("vi-VN")}</small>
<div class="acts"><button type="button" class="sm" data-gu="ok">Duyệt</button><button type="button" class="sec sm" data-gu="no">Từ chối</button><a class="sec sm" href="${esc(x.url)}" target="_blank" rel="noopener">Xem lớn</a></div></div></div>`).join("") : '<p class="mu">Không có ảnh nào đang chờ duyệt.</p>';
      Q("#gu_a").innerHTML = GU.length > 1 ? `<button type="button" class="sm" id="gu_all">Duyệt tất cả ${n0(GU.length)} ảnh đang hiện</button>` : "";
      if (Q("#gu_all")) Q("#gu_all").onclick = () => { if (confirm(`Duyệt cả ${GU.length} ảnh? Hãy xem qua từng ảnh trước.`)) guAct("uimg_ok", GU.map(x => x.id)) } }).catch(e => { Q("#gu_l").innerHTML = `<p class="aerr">${esc(e.message)}</p>` });
    const guAct = (act, ids) => run(async () => { const r = await GC(act, { ids }); log(`✅ ${act === "uimg_ok" ? "Đã duyệt" : "Đã từ chối"} ${n0(r.n)} ảnh.`); await guLoad() });
    Q("#gu_l").onclick = e => { const bt = e.target.closest("[data-gu]"); if (!bt) return; guAct(bt.dataset.gu === "ok" ? "uimg_ok" : "uimg_no", [+bt.closest("[data-u]").dataset.u]) };
    guLoad();

    /* ----- Nhân vật trùng ----- */
    const SRCN = { anilist: "AniList", mal: "MyAnimeList", vndb: "VNDB", kitsu: "Kitsu", bangumi: "Bangumi", wiki: "Wiki", gbfwiki: "gbf.wiki", local: "Thêm tay", perf: "Thử" };
    let DG = [], dpg = 0;
    const dRow = (G, i) => { const keep = [...G.chars].sort((p, q) => q.owners - p.owners || q.rarity - p.rarity || p.id - q.id)[0].id;
      return `<div class="gdg${G.strong ? " strong" : ""}" data-gi="${i}"><div class="gdh"><b>${G.strong ? "Rất có thể trùng" : "Có thể trùng"}</b><small class="mu">${G.strong ? "cùng tên và cùng tên gốc" : G.k.startsWith("a:") ? "cùng tên gốc" : "cùng tên"}</small></div>
<div class="gdm">${G.chars.map(c => `<label class="gdc"><input type="radio" name="gdk${i}" value="${c.id}"${c.id === keep ? " checked" : ""}>${thumbF(c.img, c.fr)}<span><b>${esc(c.name)}</b><small>${esc(c.series || "(không có bộ)")}</small><small class="mu">${esc(SRCN[c.src] || c.src)}, ${RN[c.rarity - 1]}, ${n0(c.owners)} người có, ${1 + (c.imgs || []).length} ảnh</small>${c.name_alt ? `<small class="mu">${esc(c.name_alt)}</small>` : ""}</span></label>`).join("")}</div>
<div class="acts"><button type="button" class="sm" data-gd="merge">Gộp vào bản đã chọn</button><button type="button" class="sec sm" data-gd="skip">Không phải trùng</button><span class="mu">Bản đã chọn được giữ lại.</span></div></div>` };
    const dLoad = pg => run(async () => { Q("#gd_st").textContent = "Đang tìm..."; const R = await GC("dups", { page: pg }); dpg = pg;
      if (pg === 0) { DG = []; Q("#gd_l").innerHTML = "" } const st = DG.length; DG.push(...(R.groups || []));
      Q("#gd_l").insertAdjacentHTML("beforeend", (R.groups || []).map((G, k) => dRow(G, st + k)).join(""));
      Q("#gd_st").textContent = R.total ? `${n0(R.total)} nhóm có thể trùng` : "Không thấy nhân vật nào bị trùng.";
      Q("#gd_more").innerHTML = DG.length < R.total ? `<button type="button" class="sec sm" id="gd_mb">Xem thêm</button>` : ""; if (Q("#gd_mb")) Q("#gd_mb").onclick = () => dLoad(dpg + 1) });
    Q("#gd_go").onclick = () => dLoad(0);
    Q("#gd_l").onclick = e => { const bt = e.target.closest("[data-gd]"); if (!bt) return; const box = bt.closest("[data-gi]"), G = DG[+box.dataset.gi];
      const gone = msg => { box.remove(); log(msg); const n = QA("#gd_l [data-gi]").length; Q("#gd_st").textContent = n ? `Còn ${n0(n)} nhóm trên trang này` : "Đã xử lý hết các nhóm đang hiện." };
      if (bt.dataset.gd === "skip") return run(async () => { await GC("dup_skip", { k: G.k }); gone("✅ Đã ghi nhớ: " + G.chars[0].name + " không phải trùng.") });
      const keep = +box.querySelector("input:checked").value, K = G.chars.find(c => c.id === keep), D = G.chars.filter(c => c.id !== keep);
      if (!confirm(`Gộp ${D.length} bản vào "${K.name}" (${K.series})? Bản thừa sẽ bị xóa, ảnh và người sở hữu chuyển sang bản giữ lại.`)) return;
      run(async () => { for (const c of D) await GC("merge", { keep, drop: c.id }); gone(`✅ Đã gộp ${D.length} bản vào ${K.name}.`); lload(LF.page) }) };

    /* ----- Tìm bộ và thêm nhân vật ----- */
    Q(".gcsrc").onclick = e => { const bt = e.target.closest("[data-pv]"); if (!bt) return; GCV = bt.dataset.pv; QA(".gcsrc .chip").forEach(x => { x.classList.toggle("on", x === bt); x.setAttribute("aria-selected", x === bt) }); Q("#gc_go").textContent = "Tìm trên " + PV[GCV].n; Q("#gc_q").placeholder = PH[GCV] || "Tên bộ, ví dụ: Zero no Tsukaima"; Q("#gc_sr").innerHTML = ""; PK = null; pkDraw() };
    let FOUND = [];
    const search = () => run(async () => { const q = Q("#gc_q").value.trim(); if (!q) return; const pv = GCV;
      if (pv === "wiki" && isGbf(q)) { FOUND = []; PK = null; pkDraw(); Q("#gc_sr").innerHTML = gwBox(); return }
      Q("#gc_sr").innerHTML = '<p class="mu">Đang tìm...</p>';
      FOUND = await PV[pv].find(q); FOUND.forEach(m => m.pv = pv);
      Q("#gc_sr").innerHTML = FOUND.length ? FOUND.map((m, i) => `<button type="button" class="sec sm" data-m="${i}">${m.cov ? thumb(m.cov) : ""}<span>${esc(m.t)}<br><small class="mu">${esc(m.sub || "")}</small></span></button>`).join("") : `<p class="mu">${pv === "wiki" ? "Wiki này không có danh mục nhân vật nào. Dán thẳng link danh mục, ví dụ …/wiki/Category:Characters" : `Không thấy bộ nào trên ${PV[pv].n}. Thử tên tiếng Nhật viết bằng chữ Latinh hoặc tên tiếng Anh.`}</p>` });
    Q("#gc_go").onclick = search; Q("#gc_q").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); search() } };
    const m_has = (c, u) => c.img === u || c.imgs.includes(u);
    // Cùng bộ? Gắn cùng bộ trên web, trùng tên bộ, hoặc tên bộ này bắt đầu bằng tên bộ kia (bản game, phần 2...)
    const inSeries = (c, P) => { const a = fold(c.series), t = [fold(P.title), ...P.names]; return !!(P.slug && c.series_slug === P.slug) || t.includes(a) || (a.length >= 6 && t.some(x => x.length >= 6 && (x.startsWith(a) || a.startsWith(x)))) };
    const mark = (x, P) => { const d = P.have.has(String(x.sid)); x.dup = d; x.m = null; if (!d) { const m = P.ex.find(c => inSeries(c, P) && sameName({ name: c.name, alt: c.name_alt }, x)); if (m) x.m = m } x.ok = !!x.m || x.g === "f" || x.g === "m"; // nữ nhập và vào Gacha ngay; nam phải tự tích, nhập xong chờ cho phép; chưa rõ giới tính thì chọn giới tính trước
      x.on = !x.dup && x.ok && !(x.m && m_has(x.m, x.img)) && (x.g === "m" && !x.m ? !!x.pk : !x.un) };
    function pkDraw() { if (!PK) { Q("#gc_pk").innerHTML = ""; return } PK.chars.forEach(x => mark(x, PK)); const sel = PK.chars.filter(x => x.on && !x.dup), nNew = sel.filter(x => !x.m).length, nMg = sel.length - nNew;
      Q("#gc_pk").innerHTML = `<div class="g2"><div><label>Tên bộ hiển thị</label><input id="gp_s" value="${esc(PK.title)}"></div><div><label>Gắn với bộ trên web <small>(không bắt buộc)</small></label><select id="gp_sl"><option value="">Không gắn</option>${S.map(([k, s]) => `<option value="${esc(s.slug)}"${PK.slug === s.slug ? " selected" : ""}>${esc(s.title)}</option>`).join("")}</select></div></div>
<div class="acts"><button type="button" class="sec sm" id="gp_all">Chọn hết</button><button type="button" class="sec sm" id="gp_none">Bỏ hết</button>${PK.more ? '<button type="button" class="sec sm" id="gp_more">Tải thêm nhân vật</button>' : ""}<span class="mu">${n0(PK.chars.length)} nhân vật từ ${PV[PK.pv].n}, đang chọn ${n0(sel.length)}${PK.chars.some(x => !x.dup && !x.ok) ? ", có nhân vật chưa rõ giới tính cần bạn chọn giới tính" : ""}${PK.chars.some(x => !x.dup && !x.m && x.g === "m") ? ", nhân vật nam không tự chọn" : ""}${PK.chars.some(x => x.dup) ? ", viền gạch là đã có" : ""}${PK.chars.some(x => x.m) ? ", viền xanh là đã có ở nguồn khác (sẽ thêm ảnh vào nhân vật đó)" : ""}</span></div>
${PK.chars.length ? "" : `<p class="mu">${PK.loading ? "Đang tải nhân vật..." : "Bộ này chưa có nhân vật nào có ảnh."}</p>`}
<div class="gcpg">${PK.chars.map((x, i) => `<label class="gcpc r${x.r}${x.on && !x.dup ? "" : " off"}${x.dup ? " dup" : ""}${x.m ? " mg" : ""}" data-i="${i}">${thumb(x.img)}<span><input type="checkbox" data-k="on"${x.on && !x.dup ? " checked" : ""}${x.dup || !x.ok ? " disabled" : ""}> <b>${esc(x.name)}</b></span>${!x.dup && !x.ok ? '<span class="gcgx">Chưa rõ giới tính: nguồn không ghi. Chỉ chọn Nữ hoặc Nam nếu bạn đã kiểm tra.</span>' : !x.dup && !x.m && x.g === "m" ? '<span class="gcgx">Nhân vật nam: tự tích nếu muốn nhập. Nhập xong chưa vào Gacha cho tới khi bạn bấm "Cho vào Gacha".</span>' : ""}${x.m ? `<span class="gcmg">Thêm ảnh vào ${esc(x.m.name)}${m_has(x.m, x.img) ? " (ảnh đã có)" : ""}</span>` : `<small class="mu">${x.note ? esc(x.note) : x.role ? esc(ROLE[x.role] || x.role) : PK.pv === "wiki" ? "" : n0(x.fav) + " lượt thích"}</small>${rSel(x.r, 'data-k="r"')}${gSel(x.g, 'data-k="g"')}`}</label>`).join("")}</div>
<div class="acts"><button type="button" class="" id="gp_add"${sel.length ? "" : " disabled"}>${[nNew ? `Thêm ${n0(nNew)} nhân vật` : "", nMg ? `Gộp ảnh cho ${n0(nMg)} nhân vật` : ""].filter(Boolean).join(" và ") || "Chưa chọn nhân vật nào"}</button></div>`;
      Q("#gp_all").onclick = () => { PK.chars.forEach(x => x.un = false); pkDraw() }; Q("#gp_none").onclick = () => { PK.chars.forEach(x => x.un = true); pkDraw() };
      if (Q("#gp_more")) Q("#gp_more").onclick = () => pkLoad(PK.page + 1);
      Q("#gp_s").oninput = e => PK.title = e.target.value; Q("#gp_s").onchange = () => pkRe(); Q("#gp_sl").onchange = e => { PK.slug = e.target.value; pkRe() };
      Q("#gc_pk .gcpg").onchange = e => { const c = e.target.closest("[data-i]"); if (!c) return; const x = PK.chars[+c.dataset.i], k = e.target.dataset.k; if (k === "on") { if (x.g === "m" && !x.m) x.pk = e.target.checked; else x.un = !e.target.checked; pkDraw() } else if (k === "r") { x.r = +e.target.value; x.rEdit = true; c.className = c.className.replace(/\br\d\b/, "r" + x.r) } else if (k === "g") { x.g = e.target.value; if (x.g === "f") x.un = false; pkDraw() } };
      Q("#gp_add").onclick = () => run(async () => { const L = PK.chars.filter(x => x.on && !x.dup); if (!L.length) return; const N = L.filter(x => !x.m), M = L.filter(x => x.m);
        const imp = N.length ? (await GC("import_start", { src: SRC[PK.pv], note: `${PV[PK.pv].n}: ${PK.title}` })).id : null;
        for (let i = 0; i < N.length; i += 50) await GC("upsert", { import_id: imp, chars: N.slice(i, i + 50).map(x => ({ src: SRC[PK.pv], src_id: x.sid, name: x.name, alt: x.alt, series: PK.title, slug: PK.slug, g: x.g, img: x.img, r: x.r, fav: x.fav })) });
        if (M.length) await GC("add_imgs", { items: M.map(x => ({ id: x.m.id, imgs: [x.img] })) });
        log(`✅ ${[N.length ? `Đã thêm ${N.length} nhân vật` : "", M.length ? `gộp ảnh cho ${M.length} nhân vật có sẵn` : ""].filter(Boolean).join(", ")} của ${PK.title}.`); PK = null; dGc(b) });
    }
    // Đổi tên bộ hoặc gắn bộ khác: hỏi lại máy chủ nhân vật có sẵn của bộ đó để đánh dấu trùng theo tên mới
    const pkRe = () => run(async () => { const cx = await GC("context", { src: SRC[PK.pv], ids: [], names: [PK.title, ...PK.raw], slug: PK.slug });
      (cx.chars || []).map(norm).forEach(c => { if (!PK.ex.some(y => y.id === c.id)) PK.ex.push(c) }); pkDraw() });
    // x.un: quản trị viên bỏ tích; mặc định chọn mọi nhân vật mới và mọi ảnh mới
    const pkLoad = page => run(async () => { PK.loading = true; if (page === 1) pkDraw(); const r = await PV[PK.pv].chars(PK, page);
      // Hỏi máy chủ: nhân vật nào đã có, và nhân vật có sẵn của bộ này để gộp ảnh khi trùng
      const cx = await GC("context", { src: SRC[PK.pv], ids: r.list.map(x => String(x.sid)), names: [PK.title, ...PK.raw], slug: PK.slug });
      (cx.have || []).forEach(v => PK.have.add(String(v))); (cx.chars || []).map(norm).forEach(c => { if (!PK.ex.some(y => y.id === c.id)) PK.ex.push(c) });
      if (page === 1 && !PK.hit && PK.ex.length) { const ex = PK.ex.find(c => inSeries(c, PK)); if (ex) { PK.title = ex.series; PK.slug = ex.series_slug || PK.slug } }
      PK.page = page; PK.more = r.more; PK.loading = false; PK.chars.push(...r.list); pkDraw() });
    Q("#gc_sr").onclick = e => { const m = e.target.closest("[data-m]"); if (!m) return; const M = FOUND[+m.dataset.m], names = M.names.map(fold).filter(Boolean);
      const hit = S.find(([, s]) => [s.title, s.orig, ...(Array.isArray(s.alts) ? s.alts : String(s.alts || "").split(/[,;\n]/))].some(x => x && names.includes(fold(x))));
      // bộ đã có nhân vật từ nguồn khác: pkLoad hỏi máy chủ rồi dùng chung tên bộ
      PK = { pv: M.pv, id: M.id, title: hit ? hit[1].title : M.t, slug: hit ? hit[1].slug : "", hit: !!hit, names, raw: M.names.filter(Boolean), chars: [], page: 0, have: new Set(), ex: [] }; pkLoad(1) };
    Q("#gm_add").onclick = () => run(async () => { const x = { name: Q("#gm_n").value.trim(), alt: Q("#gm_a").value.trim(), series: Q("#gm_s").value.trim(), slug: Q("#gm_sl").value, g: Q("#gm_g").value, r: +Q("#gm_r").value, img: Q("#gm_i").value.trim() };
      if (!x.name || !/^https:\/\//.test(x.img)) throw new Error("Cần có tên và địa chỉ ảnh bắt đầu bằng https://"); x.img = await imgFix(x.img); const imp = (await GC("import_start", { src: "local", note: "Thêm tay: " + x.name })).id; await GC("upsert", { import_id: imp, chars: [x] }); log("✅ Đã thêm " + x.name); dGc(b) });
    Q("#gco_t").onclick = () => run(async () => { const on = C.on === false; await GC("set_config", { cfg: { ...C, on, off_msg: Q("#gco_m").value.trim().slice(0, 200) } }); log(on ? "✅ Đã mở lại quay gacha." : "✅ Đã tạm khóa quay gacha. Người chơi vẫn xem được bộ sưu tập."); dGc(b) });
    Q("#gco_m").onchange = () => run(async () => { await GC("set_config", { cfg: { ...C, off_msg: Q("#gco_m").value.trim().slice(0, 200) } }); C.off_msg = Q("#gco_m").value.trim().slice(0, 200); log("✅ Đã lưu lời nhắn.") });

    /* ----- Hàng chờ duyệt giới tính ----- */
    const SRCURL = { anilist: id => "https://anilist.co/character/" + id, mal: id => "https://myanimelist.net/character/" + id, vndb: id => "https://vndb.org/" + id, kitsu: id => "https://kitsu.app/characters/" + id, bangumi: id => "https://bgm.tv/character/" + id, wiki: id => "https://" + String(id).split("/")[0] };
    let GX = [], gxp = 0;
    const gxLoad = pg => GC("search", { g: "x", state: "all", page: pg, size: 40 }).then(R => { GX = R.items || []; gxp = pg; Q("#gx_n").textContent = R.total ? `${n0(R.total)} nhân vật` : "";
      Q("#gx_l").innerHTML = GX.length ? GX.map(x => { const u = x.src_id && SRCURL[x.src] ? SRCURL[x.src](x.src_id) : ""; return `<div class="gxi" data-x="${x.id}">${thumb(x.img)}<span><b>${esc(x.name)}</b><small class="mu">${esc(x.series || "")}</small><small class="mu">${esc(x.src)}${x.owners ? `, ${n0(x.owners)} người có` : ""}${u ? `, <a href="${esc(u)}" target="_blank" rel="noopener">Nguồn</a>` : ""}</small></span>
<span class="acts"><button type="button" class="sm" data-gx="f">Nữ</button><button type="button" class="sec sm" data-gx="m">Nam</button></span></div>` }).join("") : '<p class="mu">Không có nhân vật nào chưa rõ giới tính.</p>';
      const pages = Math.ceil(R.total / 40); Q("#gx_a").innerHTML = pages > 1 ? `<button type="button" class="sec sm" data-gp="-1"${pg ? "" : " disabled"}>Trang trước</button><span class="mu">Trang ${pg + 1}/${pages}</span><button type="button" class="sec sm" data-gp="1"${pg + 1 < pages ? "" : " disabled"}>Trang sau</button>` : "";
      QA("#gx_a [data-gp]").forEach(b2 => b2.onclick = () => gxLoad(gxp + +b2.dataset.gp)) }).catch(e => { Q("#gx_l").innerHTML = `<p class="aerr">${esc(e.message)}</p>` });
    Q("#gx_l").onclick = e => { const bt = e.target.closest("[data-gx]"); if (!bt) return; const id = +bt.closest("[data-x]").dataset.x, g = bt.dataset.gx;
      run(async () => { await GC("bulk_set", { ids: [id], g }); log(g === "f" ? "✅ Đã xác nhận là nhân vật nữ, đã vào Gacha." : "✅ Đã đánh dấu là nhân vật nam, đang chờ bạn cho phép ở mục Nhân vật nam."); gxLoad(gxp); gmLoad(gmp) }) };
    gxLoad(0);
    /* ----- Nhân vật nam chờ cho phép ----- */
    let GM = [], gmp = 0;
    const gmLoad = pg => GC("search", { state: "m_wait", page: pg, size: 40 }).then(R => { GM = (R.items || []).filter(x => x.active !== false); gmp = pg; Q("#gm_wn").textContent = R.total ? `${n0(R.total)} nhân vật` : "";
      Q("#gm_wl").innerHTML = GM.length ? GM.map(x => { const u = x.src_id && SRCURL[x.src] ? SRCURL[x.src](x.src_id) : ""; return `<div class="gxi" data-x="${x.id}">${thumbF(x.img, x.fr)}<span><b>${esc(x.name)}</b><small class="mu">${esc(x.series || "")}</small><small class="mu">${esc(RN[x.rarity - 1] || "")}${x.owners ? `, ${n0(x.owners)} người có` : ""}${u ? `, <a href="${esc(u)}" target="_blank" rel="noopener">Nguồn</a>` : ""}</small></span>
<span class="acts"><button type="button" class="sm" data-gm="1">Cho vào Gacha</button><button type="button" class="sec sm gmdel" data-gmd>Xóa</button></span></div>` }).join("") : '<p class="mu">Không có nhân vật nam nào đang chờ. Thêm nhân vật nam ở phần Thêm nhân vật: tìm bộ rồi tự tích nhân vật nam muốn nhập.</p>';
      const pages = Math.ceil(R.total / 40); Q("#gm_wa").innerHTML = (pages > 1 ? `<button type="button" class="sec sm" data-gp="-1"${pg ? "" : " disabled"}>Trang trước</button><span class="mu">Trang ${pg + 1}/${pages}</span><button type="button" class="sec sm" data-gp="1"${pg + 1 < pages ? "" : " disabled"}>Trang sau</button>` : "")
        + (GM.length > 1 ? `<button type="button" class="sec sm gmdel" id="gm_dall">Xóa cả ${n0(GM.length)} nhân vật ${pages > 1 ? "ở trang này" : "đang chờ"}</button>` : "");
      if (Q("#gm_dall")) Q("#gm_dall").onclick = () => { if (!confirm(`Xóa ${GM.length} nhân vật nam này khỏi kho? Nhân vật đã có người sở hữu sẽ chỉ bị ẩn. Muốn có lại thì phải nhập lại.`)) return;
        run(async () => { const r = await GC("bulk_delete", { ids: GM.map(x => x.id) }); log(`🗑️ Đã xóa ${n0(r.deleted)} nhân vật nam khỏi kho${GM.length - r.deleted > 0 ? `, ẩn ${n0(GM.length - r.deleted)} nhân vật đã có người sở hữu` : ""}.`); gmLoad(0) }) };
      QA("#gm_wa [data-gp]").forEach(b2 => b2.onclick = () => gmLoad(gmp + +b2.dataset.gp)) }).catch(e => { Q("#gm_wl").innerHTML = `<p class="aerr">${esc(e.message)}</p>` });
    Q("#gm_wl").onclick = e => {
      const del = e.target.closest("[data-gmd]"); if (del) { const id = +del.closest("[data-x]").dataset.x, x = GM.find(y => y.id === id);
        // Bấm hai lần để tránh xóa nhầm
        if (!del.classList.contains("ask")) { del.classList.add("ask"); del.textContent = "Xóa thật?"; clearTimeout(del.t); del.t = setTimeout(() => { del.classList.remove("ask"); del.textContent = "Xóa" }, 4000); return }
        run(async () => { const r = await GC("delete", { id }); log(r.hidden ? `🙈 ${x ? x.name : "Nhân vật"} đã có người sở hữu nên chỉ bị ẩn khỏi kho, người đó vẫn giữ.` : `🗑️ Đã xóa ${x ? x.name : "nhân vật"} khỏi kho.`); gmLoad(gmp) }); return }
      const bt = e.target.closest("[data-gm]"); if (!bt) return; const id = +bt.closest("[data-x]").dataset.x, x = GM.find(y => y.id === id);
      run(async () => { await GC("bulk_set", { ids: [id], allow: true }); log(`✅ Đã cho ${x ? x.name : "nhân vật"} vào Gacha.`); gmLoad(gmp) }) };
    gmLoad(0);
    /* ----- Kiểm duyệt biệt danh ----- */
    let NK = [];
    const nkLoad = () => GC("nicks").then(R => { NK = R.items || []; Q("#gnk_n").textContent = NK.length ? `${n0(NK.length)} gần nhất` : "";
      Q("#gnk_l").innerHTML = NK.length ? NK.map((x, i) => `<div class="gxi" data-nk="${i}">${thumbF(x.img, x.fr)}<span><b>${esc(x.emo || "")} ${esc(x.nick || "")}</b><small class="mu">${esc(x.name)}, của ${esc(x.who || "(chưa đặt tên)")}</small><small class="mu">${x.at ? new Date(x.at).toLocaleString("vi-VN") : ""}${x.lock ? ", đã khóa đặt biệt danh" : ""}</small></span>
<span class="acts"><button type="button" class="sec sm" data-nka="clear">Xóa biệt danh</button><button type="button" class="dng sm" data-nka="${x.lock ? "unlock" : "lock"}">${x.lock ? "Mở khóa" : "Xóa hết và khóa"}</button></span></div>`).join("") : '<p class="mu">Chưa ai đặt biệt danh.</p>' }).catch(e => { Q("#gnk_l").innerHTML = `<p class="aerr">${esc(e.message)}</p>` });
    Q("#gnk_l").onclick = e => { const bt = e.target.closest("[data-nka]"); if (!bt) return; const x = NK[+bt.closest("[data-nk]").dataset.nk], a = bt.dataset.nka; if (!x) return;
      run(async () => {
        if (a === "clear") { await GC("nick_clear", { uid: x.uid, cid: x.cid }); log(`✅ Đã xóa biệt danh "${x.nick}" của ${x.who}.`) }
        else if (a === "lock") { if (!confirm(`Xóa mọi biệt danh của ${x.who} và khóa không cho đặt lại?`)) return; await GC("nick_clear", { uid: x.uid }); await GC("nick_lock", { uid: x.uid, on: true }); log(`✅ Đã xóa mọi biệt danh và khóa quyền đặt biệt danh của ${x.who}.`) }
        else { await GC("nick_lock", { uid: x.uid, on: false }); log(`✅ Đã mở khóa đặt biệt danh cho ${x.who}.`) }
        nkLoad() }) };
    nkLoad();

    /* ----- Người chơi: xem, ban tặng, lấy lại, xóa toàn bộ ----- */
    let PL = null, PP = null;
    const pFind = () => run(async () => { const R = await GC("players", { q: Q("#gp_q").value.trim() }); PL = R.items || [];
      Q("#gp_l").innerHTML = PL.length ? PL.map((x, i) => `<button type="button" class="chip${PP && PP.uid === x.id ? " on" : ""}" data-pl="${i}"><b>${esc(x.name || "(chưa đặt tên)")}</b><small>${n0(x.own)} nhân vật, ${n0(x.rolls)} lượt quay</small></button>`).join("") : '<p class="mu">Không tìm thấy người chơi nào.</p>' });
    Q("#gp_go").onclick = pFind; Q("#gp_q").onkeydown = e => { if (e.key === "Enter") pFind() };
    Q("#gp_l").onclick = e => { const bt = e.target.closest("[data-pl]"); if (!bt) return; const x = PL[+bt.dataset.pl]; PP = { uid: x.id, name: x.name, page: 0, q: "", sel: new Set() }; QA("#gp_l .chip").forEach(c => c.classList.toggle("on", c === bt)); pView() };
    const pView = () => run(async () => { const R = await GC("player", { uid: PP.uid, page: PP.page, q: PP.q }), S = R.state || {}; PP.items = R.items || []; PP.total = R.total;
      const pages = Math.max(1, Math.ceil(R.total / 60)), mx = +(C.max_stars || 6);
      Q("#gp_v").innerHTML = `<div class="gpv2"><div class="gclh"><h4>${esc(R.name || PP.name || "")}</h4><small class="mu">${n0(R.total)} nhân vật, ${n0(S.rolls || 0)} lượt đã quay, ${n0(S.free_rolls || 0)} lượt miễn phí đang có, bảo hiểm UR ${n0(S.pity || 0)}/${n0(C.pity_ur || 90)}, ${n0(S.shards || 0)} mảnh</small></div>
<div class="gpbox"><b>Ban tặng nhân vật</b><div class="g2"><input id="gpg_q" type="search" placeholder="Tìm nhân vật trong kho để tặng"><select id="gpg_s" aria-label="Số sao khi tặng">${Array.from({ length: mx }, (_, i) => `<option value="${i + 1}">${i + 1} sao</option>`).join("")}</select></div><div id="gpg_r" class="gpgr"></div></div>
<div class="gpbox"><b>Lượt quay miễn phí</b><div class="acts"><input id="gpr_n" type="number" min="-1000" max="1000" value="10" style="width:110px" aria-label="Số lượt"><button type="button" class="sm" id="gpr_go">Tặng lượt</button><small class="mu">Nhập số âm để trừ lượt.</small></div></div>
<div class="gpbox"><b>Mảnh nhân vật</b><div class="acts"><input id="gps_n" type="number" min="-100000" max="100000" value="50" style="width:110px" aria-label="Số mảnh"><button type="button" class="sm" id="gps_go">Tặng mảnh</button><small class="mu">Đang có ${n0(S.shards || 0)} mảnh. Nhập số âm để trừ.</small></div></div>
<div class="gpbox"><div class="gclh"><b>Bộ sưu tập</b><input id="gpc_q" type="search" placeholder="Lọc theo tên" value="${esc(PP.q)}" style="max-width:220px"></div>
<div class="gpcg">${PP.items.map(c => `<label class="gpc r${c.r}"><input type="checkbox" data-pc="${c.id}"${PP.sel.has(c.id) ? " checked" : ""}>${thumb(c.img)}<span><b>${esc(c.name)}</b><small class="mu">${esc(c.series || "")}</small><small>${RN[c.r - 1]}, ${c.stars} sao${c.tier ? `, Bậc ${["", "I", "II", "III"][c.tier] || c.tier}` : ""}, ${n0(c.copies)} bản</small></span></label>`).join("") || '<p class="mu">Chưa có nhân vật nào.</p>'}</div>
${pages > 1 ? `<div class="acts"><button type="button" class="sec sm" data-pg="-1"${PP.page ? "" : " disabled"}>Trang trước</button><span class="mu">Trang ${PP.page + 1}/${pages}</span><button type="button" class="sec sm" data-pg="1"${PP.page + 1 < pages ? "" : " disabled"}>Trang sau</button></div>` : ""}
<div class="acts"><button type="button" class="sec sm" id="gpc_take" disabled>Lấy lại nhân vật đã chọn</button></div></div>
<div class="gpbox gpdanger"><b>Xóa toàn bộ nhân vật</b><p class="mu">Người chơi mất hết nhân vật, nhân vật yêu thích trên hồ sơ bị bỏ. Không hoàn lại Linh Thạch đã tiêu. Không hoàn tác được.</p>
<label class="ck"><input type="checkbox" id="gpx_p"> Đưa bảo hiểm UR về 0</label><label class="ck"><input type="checkbox" id="gpx_l"> Xóa lịch sử quay</label><label class="ck"><input type="checkbox" id="gpx_w"> Xóa Wishlist</label><label class="ck"><input type="checkbox" id="gpx_a"> Xóa mảnh và thành tựu đã nhận</label>
<div class="acts"><button type="button" class="dng sm" id="gpx_go">Xóa toàn bộ nhân vật của ${esc(R.name || PP.name || "người này")}</button></div></div></div>`;
      const takeBtn = () => { Q("#gpc_take").disabled = !PP.sel.size; Q("#gpc_take").textContent = PP.sel.size ? `Lấy lại ${PP.sel.size} nhân vật đã chọn` : "Lấy lại nhân vật đã chọn" }; takeBtn();
      Q("#gp_v .gpcg").onchange = e => { const id = +e.target.dataset.pc; if (!id) return; e.target.checked ? PP.sel.add(id) : PP.sel.delete(id); takeBtn() };
      QA("#gp_v [data-pg]").forEach(x => x.onclick = () => { PP.page += +x.dataset.pg; pView() });
      let tq = 0; Q("#gpc_q").oninput = e => { clearTimeout(tq); tq = setTimeout(() => { PP.q = e.target.value.trim(); PP.page = 0; pView() }, 400) };
      Q("#gpc_take").onclick = () => { if (!confirm(`Lấy lại ${PP.sel.size} nhân vật khỏi bộ sưu tập của ${PP.name}?`)) return; run(async () => { const r = await GC("player_take", { uid: PP.uid, ids: [...PP.sel] }); PP.sel.clear(); log(`✅ Đã lấy lại ${n0(r.n)} nhân vật.`); pView() }) };
      Q("#gps_go").onclick = () => run(async () => { const k = Math.round(+Q("#gps_n").value || 0); const r = await GC("player_shards", { uid: PP.uid, n: k }); log(`✅ ${k > 0 ? "Đã tặng" : "Đã trừ"} ${n0(Math.abs(k))} mảnh. ${PP.name} còn ${n0(r.shards)} mảnh.`); pView() });
      Q("#gpr_go").onclick = () => run(async () => { const k = Math.round(+Q("#gpr_n").value || 0); const r = await GC("player_rolls", { uid: PP.uid, n: k }); log(`✅ ${k > 0 ? "Đã tặng" : "Đã trừ"} ${n0(Math.abs(k))} lượt. ${PP.name} còn ${n0(r.free)} lượt miễn phí.`); pView() });
      Q("#gpx_go").onclick = () => { const nm = PP.name || ""; const t = prompt(`Xóa toàn bộ ${n0(PP.total)} nhân vật của "${nm}". Không hoàn tác được.\nGõ lại tên người chơi để xác nhận:`); if (t === null) return; if (t.trim() !== nm.trim()) return log("❌ Tên không khớp, chưa xóa gì.");
        run(async () => { const r = await GC("player_reset", { uid: PP.uid, pity: Q("#gpx_p").checked, log: Q("#gpx_l").checked, wish: Q("#gpx_w").checked, ach: Q("#gpx_a").checked }); log(`✅ Đã xóa ${n0(r.n)} nhân vật của ${nm}.`); PP.page = 0; PP.sel.clear(); pView(); pFind() }) };
      let tg = 0; Q("#gpg_q").oninput = e => { clearTimeout(tg); const q = e.target.value.trim(); if (!q) { Q("#gpg_r").innerHTML = ""; return } tg = setTimeout(async () => { try { const S2 = await GC("search", { q, size: 12, state: "on", g: "f" });
        Q("#gpg_r").innerHTML = (S2.items || []).map(c => `<div class="gpgi r${c.rarity}">${thumbF(c.img, c.fr)}<span><b>${esc(c.name)}</b><small class="mu">${esc(c.series || "")}, ${RN[c.rarity - 1]}</small></span><button type="button" class="sm" data-give="${c.id}" data-nm="${esc(c.name)}">Tặng</button></div>`).join("") || '<p class="mu">Không thấy nhân vật nào.</p>' } catch (x) { log("❌ " + x.message) } }, 350) };
      Q("#gpg_r").onclick = e => { const bt = e.target.closest("[data-give]"); if (!bt) return; const st = +Q("#gpg_s").value;
        run(async () => { const r = await GC("player_give", { uid: PP.uid, ids: [+bt.dataset.give], stars: st }); if (r && r.myth_skip && !r.n) { log(`❌ ${bt.dataset.nm} là nhân vật Thần thoại, chỉ có được khi quay ra nên không tặng được.`); return } log(`🎁 Đã tặng ${bt.dataset.nm} (${st} sao) cho ${PP.name}.`); bt.textContent = "Đã tặng"; bt.disabled = true; pView() }) };
    });

    // Mốc thành tựu: sửa trực tiếp trong bảng, lưu cả danh sách
    const ATY = [["own", "Số waifu có"], ["ssr", "Số SSR trở lên"], ["ur", "Số UR"], ["ser", "Số bộ trọn vẹn"], ["max", "Số nhân vật đủ sao"], ["brk", "Số thẻ đã đột phá"], ["brk3", "Số thẻ đạt Bậc III"], ["rolls", "Số lượt đã quay"], ["char", "Sở hữu nhân vật chỉ định"], ["set", "Đủ số lượng trong nhóm"]];
    const IKN = { title: "Danh hiệu", frame: "Khung ảnh", badge: "Huy hiệu", name_color: "Màu tên", name_fx: "Hiệu ứng tên", avatar_fx: "Hiệu ứng ảnh đại diện", profile_bg: "Nền hồ sơ", banner: "Biểu ngữ", comment_frame: "Khung bình luận", card_fx: "Hiệu ứng thẻ", bundle: "Gói" };
    let ITEMS = null; const PICK = { i: -1, q: "", res: [] };
    const itSel = x => ITEMS ? `<select data-mf="item" aria-label="Vật phẩm Tu luyện trao kèm"><option value="">Không kèm</option>${Object.entries(IKN).map(([k, l]) => { const L = ITEMS.filter(it => it.kind === k); return L.length ? `<optgroup label="${esc(l)}">${L.map(it => `<option value="${esc(it.id)}"${x.item === it.id ? " selected" : ""}>${esc(it.name)}</option>`).join("")}</optgroup>` : "" }).join("")}${x.item && !ITEMS.some(it => it.id === x.item) ? `<option value="${esc(x.item)}" selected>${esc(x.item)} (không tìm thấy)</option>` : ""}</select>`
      : `<input data-mf="item" value="${esc(x.item || "")}" placeholder="không bắt buộc" aria-label="Mã vật phẩm Tu luyện">`;
    const mxHtml = (x, i) => { const ids = x.ids || [], lb = x.lbl || [];
      return `<div class="gcmx" data-mi="${i}"><span class="gcmxl">${x.t === "char" ? "Nhân vật:" : `Nhóm (${n0(ids.length)} nhân vật, cần đủ ${n0(+x.v || 1)}):`}</span>${ids.map((id, k) => `<span class="gcmxc">${esc(lb[k] || "#" + id)}<button type="button" data-mxd="${k}" aria-label="Bỏ ${esc(lb[k] || "")}">×</button></span>`).join("")}
${x.t === "char" && ids.length ? "" : `<span class="gcmxs"><input type="search" data-mxq placeholder="Tìm nhân vật để thêm" aria-label="Tìm nhân vật để thêm vào mốc" value="${PICK.i === i ? esc(PICK.q) : ""}">${PICK.i === i && PICK.res.length ? `<span class="gcmxr">${PICK.res.map((c, k) => `<button type="button" data-mxa="${k}">${thumbF(c.img, c.fr)}<span><b>${esc(c.name)}</b><small class="mu">${esc(c.series || "")}${c.myth ? ", Thần thoại" : ""}</small></span></button>`).join("")}</span>` : ""}</span>`}
<label class="ck gcmxv"><input type="checkbox" data-mf="vip"${x.vip ? " checked" : ""}> Siêu hiếm</label></div>` };
    let ML = (Array.isArray(C.ach) ? C.ach : (R.defaults && R.defaults.ach) || []).map(x => ({ ...x }));
    const mlDraw = () => { Q("#gca_l").innerHTML = ML.length ? `<div class="gcmr gcmh"><span>Tên mốc</span><span>Điều kiện</span><span>Đạt</span><span>Lượt</span><span>Mảnh</span><span>Vật phẩm kèm theo</span><span></span></div>` + ML.map((x, i) => `<div class="gcmr${x.vip ? " vip" : ""}" data-mi="${i}"><input data-mf="name" value="${esc(x.name || "")}" aria-label="Tên mốc" maxlength="60"><select data-mf="t" aria-label="Điều kiện">${ATY.map(([k, l]) => `<option value="${k}"${x.t === k ? " selected" : ""}>${l}</option>`).join("")}</select><input data-mf="v" type="number" min="1" value="${+x.v || 1}" aria-label="Đạt"><input data-mf="free" type="number" min="0" value="${+x.free || 0}" aria-label="Lượt quay thưởng"><input data-mf="shard" type="number" min="0" value="${+x.shard || 0}" aria-label="Mảnh thưởng">${itSel(x)}<button type="button" class="dng sm" data-mdel aria-label="Xóa mốc">Xóa</button></div>${x.t === "char" || x.t === "set" ? mxHtml(x, i) : ""}`).join("") : '<p class="mu">Chưa có mốc nào.</p>' };
    GA("items").then(L => { ITEMS = Array.isArray(L) ? L : []; mlDraw() }).catch(e => console.warn("Không tải được danh sách vật phẩm Tu luyện:", e && e.message));
    const mrx = () => { const v = +Q("#gcm_r").value || 0; Q("#gcm_rx").textContent = v > 0 ? `Khoảng 1 trên ${n0(Math.round(100 / v))} lượt quay` : "Đang tắt: không ai quay ra Thần thoại" }; mrx(); Q("#gcm_r").oninput = mrx;
    mlDraw();
    let mxT = 0;
    Q("#gca_l").oninput = e => { const r = e.target.closest("[data-mi]"); if (!r) return; const x = ML[+r.dataset.mi];
      if (e.target.matches("[data-mxq]")) { const q = e.target.value; PICK.i = +r.dataset.mi; PICK.q = q; clearTimeout(mxT); if (q.trim().length < 2) { PICK.res = []; return }
        mxT = setTimeout(() => GC("search", { q: q.trim(), size: 8 }).then(R => { if (PICK.q !== q) return; PICK.res = R.items || []; mlDraw(); const inp = Q(`#gca_l .gcmx[data-mi="${PICK.i}"] [data-mxq]`); if (inp) { inp.focus(); inp.setSelectionRange(q.length, q.length) } }).catch(er => log("❌ " + er.message)), 300); return }
      const f = e.target.dataset.mf; if (!f) return;
      x[f] = f === "vip" ? e.target.checked : ["v", "free", "shard"].includes(f) ? Math.max(0, Math.round(+e.target.value || 0)) : e.target.value;
      if (f === "t" || f === "vip") { if (f === "t" && x.t === "char") x.v = 1; mlDraw() } };
    Q("#gca_l").onclick = e => { const r = e.target.closest("[data-mi]"); if (!r) return; const x = ML[+r.dataset.mi];
      const a = e.target.closest("[data-mxa]"); if (a) { const c = PICK.res[+a.dataset.mxa]; x.ids = x.ids || []; x.lbl = x.lbl || []; if (c && !x.ids.includes(c.id)) { if (x.ids.length >= 50) return log("❌ Mỗi mốc chọn tối đa 50 nhân vật"); x.ids.push(c.id); x.lbl.push(c.name + (c.series ? " (" + c.series + ")" : "")) } PICK.res = []; PICK.q = ""; if (x.t === "char") x.v = 1; return mlDraw() }
      const dl = e.target.closest("[data-mxd]"); if (dl) { const k = +dl.dataset.mxd; x.ids.splice(k, 1); (x.lbl || []).splice(k, 1); return mlDraw() }
      if (e.target.closest("[data-mdel]")) { ML.splice(+r.dataset.mi, 1); mlDraw() } };
    Q("#gca_add").onclick = () => { ML.push({ id: "m" + Date.now().toString(36), t: "own", v: 100, name: "Mốc mới", free: 1, shard: 10 }); mlDraw(); const L2 = QA("#gca_l [data-mi]"); L2[L2.length - 1].querySelector("input").focus() };
    Q("#gca_def").onclick = () => { if (!confirm("Thay các mốc đang có bằng các mốc mặc định? Thành tựu người chơi đã nhận vẫn giữ nguyên.")) return; ML = ((R.defaults && R.defaults.ach) || []).map(x => ({ ...x })); mlDraw() };
    Q("#gcs_sv").onclick = () => run(async () => {
      const bad = ML.find(x => !String(x.name || "").trim() || !(+x.v >= 1)); if (bad) throw new Error("Mốc nào cũng cần tên và số cần đạt từ 1 trở lên");
      const bc = ML.find(x => (x.t === "char" || x.t === "set") && !(x.ids || []).length); if (bc) throw new Error(`Mốc "${bc.name}" chưa chọn nhân vật nào`);
      const bs = ML.find(x => x.t === "set" && +x.v > x.ids.length); if (bs) throw new Error(`Mốc "${bs.name}" cần đủ ${bs.v} nhân vật nhưng nhóm chỉ có ${bs.ids.length}`);
      const ids = new Set(); ML.forEach(x => { x.id = String(x.id || "m" + Math.random().toString(36).slice(2, 8)).replace(/[^\w-]/g, "").slice(0, 30) || "m" + Math.random().toString(36).slice(2, 8); while (ids.has(x.id)) x.id += "x"; ids.add(x.id) });
      const nn = v => Math.max(0, Math.round(+v || 0));
      const cfg = { ...C, shard_on: Q("#gcs_on").checked, shard_roll: nn(Q("#gcs_roll").value), shard_dup: QA("[data-sdup]", b).map(i => nn(i.value)), shard_star: QA("[data-sstar]", b).map(i => nn(i.value)), shard_cost: QA("[data-scost]", b).map(i => nn(i.value)), release: QA("[data-srel]", b).map(i => nn(i.value)),
        gem_on: Q("#gcg_on").checked, gem_chance: Math.min(50, Math.max(0, +Q("#gcg_ch").value || 0)), gem_w: QA("[data-gw]", b).map(i => nn(i.value)), gem_n: QA("[data-gn]", b).map(i => Math.max(1, nn(i.value))),
        wish_boost: Math.min(20, Math.max(0, +Q("#gcw_b").value || 0)),
        tier_on: Q("#gct_on").checked, tier_max: Math.min(3, Math.max(1, nn(Q("#gct_max").value))), tier_pts: Math.min(20, nn(Q("#gct_pts").value)),
        tier_cost: RN.map((_, i) => [0, 1, 2].map(k => nn(Q(`[data-tc="${i}-${k}"]`).value))),
        ach_on: Q("#gca_on").checked, ach_ser: { min: Math.max(1, nn(Q("#gca_min").value)), free_per: Math.max(1, nn(Q("#gca_fp").value)), free_max: nn(Q("#gca_fm").value), shard_per: nn(Q("#gca_sp").value) },
        myth_rate: Math.min(5, Math.max(0, +Q("#gcm_r").value || 0)), myth_pts: Math.min(100000, nn(Q("#gcm_p").value)),
        ach: ML.map(x => ({ id: x.id, t: x.t, v: x.t === "char" ? 1 : nn(x.v), name: String(x.name).trim().slice(0, 60), free: Math.min(1000, nn(x.free)), shard: Math.min(100000, nn(x.shard)), ...(String(x.item || "").trim() ? { item: String(x.item).trim().slice(0, 60) } : {}),
          ...(x.t === "char" || x.t === "set" ? { ids: (x.ids || []).slice(0, x.t === "char" ? 1 : 50), lbl: (x.lbl || []).slice(0, x.t === "char" ? 1 : 50).map(v => String(v).slice(0, 120)) } : {}), ...(x.vip ? { vip: true } : {}) })) };
      await GC("set_config", { cfg }); Object.assign(C, cfg); log("✅ Đã lưu mảnh nhân vật và thành tựu.") });
    Q("#gcc_sv").onclick = () => run(async () => { const cfg = { ...C, on: Q("#gcc_on").checked, cost: +Q("#gcc_c1").value, cost10: +Q("#gcc_c10").value, daily_free: +Q("#gcc_df").value, daily_stones: [Math.max(0, Math.round(+Q("#gcc_ds1").value || 0)), Math.max(0, Math.round(+Q("#gcc_ds2").value || 0))].sort((a, b) => a - b), read_per_roll: Math.max(1, +Q("#gcc_rp").value), read_max_day: +Q("#gcc_rm").value, pity_ur: Math.max(1, +Q("#gcc_pu").value), max_stars: Math.max(1, +Q("#gcc_ms").value), ten_sr: Q("#gcc_ts").checked, waifu_only: true, keep_on: Q("#gcc_kon").checked, keep_max: Math.min(10, Math.max(1, Math.round(+Q("#gcc_kmx").value || 5))), keep_r: Math.min(5, Math.max(1, +Q("#gcc_kr").value || 3)), cmt_fav: Q("#gcc_cf").checked, nick_ban: [...new Set(Q("#gcc_nb").value.split("\n").map(v => v.trim().toLowerCase()).filter(Boolean))].slice(0, 300).map(v => v.slice(0, 40)), rates: QA("[data-rate]", b).map(i => Math.max(0, +i.value || 0)) };
      if (!cfg.rates.some(v => v > 0)) throw new Error("Phải có ít nhất một độ hiếm có tỉ lệ lớn hơn 0"); await GC("set_config", { cfg }); log("✅ Đã lưu cấu hình Gacha.") });
  }

  /* ---------- Cấu hình ---------- */
  async function dCfg(b) {
    let R; try { R = await GA("get_config") } catch (e) { return fail(b, e) }
    const c = R.cfg; G.cfg = c;
    const f = (k, l, v, t = "number", x = "") => `<div><label>${l}</label><input data-c="${k}" type="${t}" value="${esc(v)}" ${x}></div>`;
    const need = lv => Math.max(10, Math.round(c.curve.base * Math.pow(lv, c.curve.growth) + c.curve.flat));
    const sum = to => { let s = 0; for (let i = 1; i < to; i++) s += need(i); return s };
    const perH = c.exp_per_min * 60 + c.exp_complete * 5;
    b.innerHTML = `<h4>Bật / tắt</h4><div class="g4">${[["on.level", "Cấp độ và EXP"], ["on.stones", c.currency], ["on.shop", "Cửa hàng"], ["on.encounter", "Kỳ ngộ"]].map(([k, l]) => `<label class="ck"><input type="checkbox" data-c="${k}"${k.split(".").reduce((o, x) => o[x], c) ? " checked" : ""}> ${esc(l)}</label>`).join("")}</div>
<h4>Tiền tệ và hiệu ứng</h4><div class="g4">${f("currency", "Tên tiền tệ", c.currency, "text")}<div><label>Mức hiệu ứng mặc định</label><select data-c="fx_default">${opt({ full: "Đầy đủ", simple: "Đơn giản", off: "Tắt" }, c.fx_default)}</select></div>${f("tz", "Múi giờ tính ngày", c.tz, "text")}</div>
<h4>Kinh nghiệm</h4><div class="g4">${f("exp_per_min", "EXP mỗi phút đọc", c.exp_per_min, "number", 'step="0.1" min="0"')}${f("exp_complete", "EXP hoàn thành chương", c.exp_complete)}${f("exp_new_series", "EXP đọc bộ mới", c.exp_new_series)}${f("exp_daily", "EXP đăng nhập mỗi ngày", c.exp_daily)}
${f("min_complete_sec", "Giây tối thiểu để tính hoàn thành", c.min_complete_sec)}${f("min_complete_ratio", "Phải đọc tới (0–1)", c.min_complete_ratio, "number", 'step="0.05" min="0" max="1"')}${f("idle_ticks", "Số nhịp 30 giây không tương tác vẫn tính", c.idle_ticks)}${f("tick_max", "Giây tối đa mỗi nhịp", c.tick_max)}
${f("daily_exp_cap", "Giới hạn EXP mỗi ngày (0 = không giới hạn)", c.daily_exp_cap)}${f("max_level", "Cấp tối đa", c.max_level)}</div>
<h4>Kinh nghiệm bình luận</h4><p class="mu">Chỉ tài khoản đã đăng nhập mới bình luận được. Bình luận bị ẩn hoặc xóa sẽ bị thu hồi kinh nghiệm.</p><div class="g4">${f("cmt.exp", "EXP mỗi bình luận", c.cmt ? c.cmt.exp : 5)}${f("cmt.min_chars", "Số chữ tối thiểu", c.cmt ? c.cmt.min_chars : 20)}${f("cmt.cooldown", "Giây chờ giữa hai lần được cộng", c.cmt ? c.cmt.cooldown : 60)}${f("cmt.daily", "Số lượt được cộng mỗi ngày", c.cmt ? c.cmt.daily : 10)}${f("cmt.per_thread", "Số lượt mỗi chương mỗi ngày", c.cmt ? c.cmt.per_thread : 2)}${f("cmt.creator_exp", "Văn Khí cho tác giả khi được bình luận", c.cmt ? c.cmt.creator_exp : 3)}</div>
<h4>Văn Khí (kinh nghiệm sáng tác)</h4><p class="mu">Tách riêng với cấp Tu luyện. Mỗi chương Sáng tác chỉ được tính một lần, khi truyện đang công khai. Văn Khí mỗi chương = gốc + (số chữ ÷ 100 × hệ số), phần cộng theo chữ có mức trần.</p><div class="g4">${f("cr.base", "Văn Khí gốc mỗi chương", c.cr ? c.cr.base : 10)}${f("cr.per100", "Văn Khí mỗi 100 chữ", c.cr ? c.cr.per100 : 1)}${f("cr.max_words_bonus", "Trần phần cộng theo chữ", c.cr ? c.cr.max_words_bonus : 40)}${f("cr.min_words", "Số chữ tối thiểu mỗi chương", c.cr ? c.cr.min_words : 300)}${f("cr.daily", "Giới hạn Văn Khí từ đăng chương mỗi ngày (0 = không)", c.cr ? c.cr.daily : 200)}</div>${c.cr && c.cr.ranks ? `<p class="mu">Cảnh giới sáng tác: ${c.cr.ranks.map(r => `${esc(r[0])} (${n0(r[1])})`).join(", ")}</p>` : ""}
<h4>Công thức lên cấp</h4><p class="mu">EXP cần để lên cấp tiếp = gốc × cấp<sup>hệ số</sup> + cộng thêm.</p><div class="g4">${f("curve.base", "Gốc", c.curve.base, "number", 'step="1"')}${f("curve.growth", "Hệ số", c.curve.growth, "number", 'step="0.05"')}${f("curve.flat", "Cộng thêm", c.curve.flat)}</div>
<div class="lst" id="gm_curve">${[1, 10, 20, 50, 100, 500].map(l => `<div class="li"><span class="lt">Cấp ${l} → ${l + 1}: <b>${n0(need(l))}</b> EXP</span><small>Từ cấp 1 tới cấp ${l}: ${n0(sum(l))} EXP, khoảng ${n0(Math.round(sum(l) / perH))} giờ đọc</small></div>`).join("")}</div>
<h4>${esc(c.currency)} rơi khi đọc</h4><div class="g4">${f("drop.chance", "Xác suất mỗi nhịp 30 giây (0–1)", c.drop.chance, "number", 'step="0.01" min="0" max="1"')}${f("drop.cooldown", "Giây chờ giữa hai lần rơi", c.drop.cooldown)}${f("stones_daily", "Quà đăng nhập mỗi ngày", c.stones_daily)}${f("daily_stone_cap", "Giới hạn nhặt mỗi ngày (0 = không)", c.daily_stone_cap)}</div>
<table class="gtb"><thead><tr><th>Mức</th><th>Trọng số</th><th>Từ</th><th>Đến</th><th></th></tr></thead><tbody id="gm_tiers">${c.drop.tiers.map(t => `<tr><td><input value="${esc(t.n)}"></td><td><input type="number" step="0.1" value="${t.w}"></td><td><input type="number" value="${t.min}"></td><td><input type="number" value="${t.max}"></td><td><button type="button" class="sec sm" data-rm>Xóa</button></td></tr>`).join("")}</tbody></table><button type="button" class="sec sm" id="gm_taddt">Thêm mức rơi</button>
<h4>Kỳ ngộ</h4><div class="g4">${f("encounter.chance", "Xác suất mỗi nhịp", c.encounter.chance, "number", 'step="0.001" min="0" max="1"')}${f("encounter.cooldown_h", "Giờ chờ giữa hai lần", c.encounter.cooldown_h)}${f("encounter.secret_chance", "Xác suất kèm danh hiệu bí mật", c.encounter.secret_chance, "number", 'step="0.05" min="0" max="1"')}<div><label>${esc(c.currency)} (từ, đến)</label><div class="kmr2"><input data-c="encounter.stones.0" type="number" value="${c.encounter.stones[0]}"><input data-c="encounter.stones.1" type="number" value="${c.encounter.stones[1]}"></div></div><div><label>EXP (từ, đến)</label><div class="kmr2"><input data-c="encounter.exp.0" type="number" value="${c.encounter.exp[0]}"><input data-c="encounter.exp.1" type="number" value="${c.encounter.exp[1]}"></div></div></div>
<h4>Phần thưởng lên cấp</h4><div class="g4">${f("level_reward.stones", `${esc(c.currency)} mỗi cấp`, c.level_reward.stones)}${f("level_reward.per10", "Cộng thêm mỗi 10 cấp", c.level_reward.per10)}${f("level_reward.after100_every", "Sau cấp 100, thưởng mỗi N cấp", c.level_reward.after100_every)}${f("level_reward.after100_stones", "Số thưởng đó", c.level_reward.after100_stones)}</div>
<table class="gtb"><thead><tr><th>Cấp</th><th>${esc(c.currency)}</th><th>Vật phẩm (mã)</th><th></th></tr></thead><tbody id="gm_ms">${c.level_reward.milestones.map(m => `<tr><td><input type="number" value="${m.lv}"></td><td><input type="number" value="${m.stones || 0}"></td><td><div class="kgp-pick"><input value="${esc(m.item || "")}" placeholder="Không thưởng vật phẩm" readonly><button type="button" class="sec sm" data-msp>Chọn</button></div></td><td><button type="button" class="sec sm" data-rm>Xóa</button></td></tr>`).join("")}</tbody></table><button type="button" class="sec sm" id="gm_madd">Thêm mốc</button>
<h4>Bảng xếp hạng</h4><label class="ck"><input type="checkbox" data-c="lb.exclude_admins"${c.lb.exclude_admins ? " checked" : ""}> Không xếp hạng tài khoản quản trị viên</label><label class="ck"><input type="checkbox" data-c="lb.exclude_granted"${c.lb.exclude_granted ? " checked" : ""}> Không xếp hạng tài khoản từng được cấp tài nguyên thủ công</label>
<h4>Tên chủ đề và phẩm chất</h4><div class="g4">${Object.entries(c.themes).map(([k, v]) => f("themes." + k, k, v, "text")).join("")}</div><div class="g4">${c.qualities.map((v, i) => f("qualities." + i, "Phẩm " + (i + 1), v, "text")).join("")}</div>
<div class="acts"><button type="button" id="gm_save">Lưu cấu hình</button><button type="button" class="sec" id="gm_reset">Khôi phục mặc định</button></div>`;
    b.onclick = async e => { if (e.target.closest("[data-rm]")) e.target.closest("tr").remove();
      const ms = e.target.closest("[data-msp]"); if (ms) { const inp = ms.previousElementSibling; G.items = G.items || await GA("items"); const id = await KG.pickItem({ items: G.items, title: "Chọn vật phẩm thưởng cho mốc cấp này", selected: [inp.value].filter(Boolean) }); if (id) inp.value = id } };
    Q("#gm_taddt").onclick = () => Q("#gm_tiers").insertAdjacentHTML("beforeend", '<tr><td><input value="Mới"></td><td><input type="number" value="1"></td><td><input type="number" value="1"></td><td><input type="number" value="10"></td><td><button type="button" class="sec sm" data-rm>Xóa</button></td></tr>');
    Q("#gm_madd").onclick = () => Q("#gm_ms").insertAdjacentHTML("beforeend", '<tr><td><input type="number" value="150"></td><td><input type="number" value="1000"></td><td><div class="kgp-pick"><input placeholder="Không thưởng vật phẩm" readonly><button type="button" class="sec sm" data-msp>Chọn</button></div></td><td><button type="button" class="sec sm" data-rm>Xóa</button></td></tr>');
    Q("#gm_save").onclick = () => run(async () => {
      const o = JSON.parse(JSON.stringify(c));
      QA("[data-c]", b).forEach(i => { const p = i.dataset.c.split("."); let t = o; for (const k of p.slice(0, -1)) t = t[k] || (t[k] = {}); const k = p[p.length - 1]; t[k] = i.type === "checkbox" ? i.checked : i.type === "number" ? +i.value : i.value });
      o.drop.tiers = QA("#gm_tiers tr").map(r => { const v = QA("input", r).map(x => x.value); return { n: v[0], w: +v[1], min: +v[2], max: Math.max(+v[2], +v[3]) } });
      o.level_reward.milestones = QA("#gm_ms tr").map(r => { const v = QA("input", r).map(x => x.value); const m = { lv: +v[0], stones: +v[1] }; if (v[2].trim()) m.item = v[2].trim(); return m }).filter(m => m.lv > 0);
      await GA("set_config", { cfg: o }); log("✅ Đã lưu cấu hình Tu luyện. Có hiệu lực ngay, không cần đăng lại web."); draw();
    });
    Q("#gm_reset").onclick = () => run(async () => { if (!confirm("Xóa mọi chỉnh sửa và dùng lại cấu hình mặc định?")) return; await GA("set_config", { cfg: {} }); log("✅ Đã khôi phục cấu hình mặc định."); draw() });
  }

  /* ---------- Danh sách vật phẩm ---------- */
  const STL = { draft: "Nháp", on: "Đang bán", off: "Ngừng bán", limited: "Giới hạn", hidden: "Ẩn" };
  const OBT = { shop: "Cửa hàng", level: "Mốc cấp độ", achievement: "Thành tựu", event: "Sự kiện", admin: "Admin trao tặng", encounter: "Kỳ ngộ", secret: "Bí mật" };
  const F = { q: "", kind: "title", th: "", ql: "", st: "" };
  async function dItems(b) {
    try { [G.items, G.achs] = await Promise.all([GA("items"), GA("achs")]) } catch (e) { return fail(b, e) }
    b.innerHTML = `<div class="gfl"><input id="gi_q" placeholder="Tìm theo tên hoặc mã" value="${esc(F.q)}"><select id="gi_k">${opt(KG.KINDS, F.kind)}</select><select id="gi_t"><option value="">Mọi chủ đề</option>${opt(KG.THEMES, F.th)}</select><select id="gi_ql"><option value="">Mọi phẩm chất</option>${KG.QN.map((l, i) => `<option value="${i + 1}"${+F.ql === i + 1 ? " selected" : ""}>${l}</option>`).join("")}</select><select id="gi_s"><option value="">Mọi trạng thái</option>${opt(STL, F.st)}</select><button type="button" id="gi_new">Tạo mới</button></div><div id="gi_l" class="gil"></div>`;
    const L = () => G.items.filter(x => x.kind === F.kind && (!F.th || x.theme === F.th) && (!F.ql || x.quality === +F.ql) && (!F.st || x.status === F.st) && (!F.q || (x.name + x.id).toLowerCase().includes(F.q.toLowerCase())));
    const list = () => { const R = L(); Q("#gi_l").innerHTML = R.length ? R.map(x => `<div class="gii"><div class="gpv">${x.kind === "title" ? KG.title({ ...x, q: x.quality, ex: x.exclusive }) : KG.preview({ ...x, q: x.quality })}</div><div class="gim"><b>${esc(x.name)}</b><small>${esc(x.id)} · ${KG.QN[x.quality - 1]} · ${esc(KG.THEMES[x.theme] || x.theme)} · ${n0(x.price)} · ${(x.obtain || []).map(o => OBT[o] || o).join(", ")} · ${n0(x.owners)} người có</small></div><span class="lc${x.status === "on" ? " ok" : ""}">${STL[x.status]}</span><button type="button" class="sec sm" data-e="${esc(x.id)}">Sửa</button><button type="button" class="sec sm" data-d="${esc(x.id)}">Nhân bản</button></div>`).join("") : '<p class="mu">Không có vật phẩm nào khớp.</p>' };
    list();
    Q("#gi_q").oninput = e => { F.q = e.target.value; list() }; Q("#gi_k").onchange = e => { F.kind = e.target.value; list() }; Q("#gi_t").onchange = e => { F.th = e.target.value; list() }; Q("#gi_ql").onchange = e => { F.ql = e.target.value; list() }; Q("#gi_s").onchange = e => { F.st = e.target.value; list() };
    Q("#gi_new").onclick = () => editor({ id: "", kind: F.kind, name: "", description: "", quote: "", theme: F.th || "tutien", quality: +F.ql || 3, exclusive: false, style: { preset: F.kind === "title" ? `${F.th || "tutien"}-${+F.ql || 3}` : `${F.kind}-${F.th || "tutien"}` }, price: 500, level_req: 1, obtain: ["shop"], status: "draft", bundle: [], sort: 0 }, true);
    Q("#gi_l").onclick = e => { const x = e.target.closest("[data-e],[data-d]"); if (!x) return; const it = G.items.find(i => i.id === (x.dataset.e || x.dataset.d)); if (x.dataset.e) editor(JSON.parse(JSON.stringify(it)), false); else { const c = JSON.parse(JSON.stringify(it)); c.id = it.id + "-ban-sao"; c.name = it.name + " (bản sao)"; c.status = "draft"; editor(c, true) } };
  }

  /* ---------- Trình tạo danh hiệu / vật phẩm ---------- */
  const dt = v => v ? new Date(v).toISOString().slice(0, 16) : "";
  function editor(it, isNew) {
    const b = Q("#gmb"), T = it.kind === "title";
    let st = T ? KG.resolve(it.style, "title") : { ...KG.resolve(it.style, it.kind), preset: (it.style || {}).preset || "" };
    if (T) st.preset = (it.style || {}).preset || `${it.theme}-${it.quality}`;
    const iconPick = (cur, name) => `<div class="gic" data-name="${name}"><button type="button" data-ic="" class="${cur ? "" : "on"}" title="Không biểu tượng">∅</button>${Object.keys(KG.IC).map(k => `<button type="button" data-ic="${k}" class="${k === cur ? "on" : ""}" title="${k}">${KG.icon(k)}</button>`).join("")}</div>`;
    const colors = (arr, id) => `<div class="ggr" id="${id}">${arr.map(c => `<span><input type="color" value="${c.length === 4 ? "#" + [...c.slice(1)].map(x => x + x).join("") : c.slice(0, 7)}"><button type="button" class="sec sm" data-gx>✕</button></span>`).join("")}<button type="button" class="sec sm" data-ga>Thêm màu</button></div>`;
    const partRow = p => `<div class="gpt"><select data-p="t">${opt(KG.PARTS, p.t)}</select><label>Số hạt<input data-p="n" type="range" min="0" max="16" value="${p.n}"></label><select data-p="dir">${opt(KG.DIRS, p.dir)}</select><label>Tốc độ<input data-p="spd" type="range" min="0.3" max="3" step="0.1" value="${p.spd}"></label><label>Cỡ<input data-p="sz" type="range" min="0.4" max="2.5" step="0.1" value="${p.sz}"></label><input data-p="c" type="color" value="${p.c.slice(0, 7)}"><button type="button" class="sec sm" data-px>✕</button></div>`;
    const presetOpts = T ? Object.keys(KG.THEMES).flatMap(th => KG.QN.map((q, i) => [`${th}-${i + 1}`, `${KG.THEMES[th]}, ${q}`])) : Object.keys(KG.THEMES).map(th => [`${it.kind}-${th}`, `${KG.KINDS[it.kind]} ${KG.THEMES[th]}`]);
    b.innerHTML = `<div class="ged"><div class="gef">
<div class="acts" style="margin-top:0"><button type="button" class="sec" id="ge_back">← Danh sách</button></div>
<h4>${isNew ? "Tạo" : "Sửa"} ${esc(KG.KINDS[it.kind].toLowerCase())}</h4>
<div class="g2"><div><label>Tên</label><input id="ge_name" maxlength="60" value="${esc(it.name)}"></div><div><label>Mã (không dấu, gạch ngang)</label><input id="ge_id" value="${esc(it.id)}" ${isNew ? "" : "readonly"}></div>
<div class="full"><label>Mô tả</label><textarea id="ge_desc" rows="2" maxlength="500">${esc(it.description)}</textarea></div><div class="full"><label>Câu trích dẫn</label><input id="ge_quote" maxlength="200" value="${esc(it.quote)}"></div>
<div><label>Loại</label><select id="ge_kind" ${isNew ? "" : "disabled"}>${opt(KG.KINDS, it.kind)}</select></div><div><label>Chủ đề</label><select id="ge_theme">${opt(KG.THEMES, it.theme)}</select></div>
<div><label>Phẩm chất</label><select id="ge_q">${KG.QN.map((l, i) => `<option value="${i + 1}"${it.quality === i + 1 ? " selected" : ""}>${l}</option>`).join("")}</select></div><div><label class="ck" style="margin-top:34px"><input type="checkbox" id="ge_ex"${it.exclusive ? " checked" : ""}> Độc quyền</label></div></div>
<h4>Thư viện hiệu ứng mẫu</h4><div class="g2"><div><label>Mẫu</label><select id="ge_pre">${presetOpts.map(([k, l]) => `<option value="${k}"${k === st.preset ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></div><div><label>Hoặc chép hiệu ứng từ</label><select id="ge_copy"><option value="">Chọn vật phẩm</option>${G.items.filter(x => x.kind === it.kind).map(x => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join("")}</select></div></div><button type="button" class="sec sm" id="ge_apply">Áp dụng mẫu (ghi đè các ô hiệu ứng bên dưới)</button>
${T ? `<h4>Chữ</h4><div class="g2"><div><label>Phông chữ <small>(${window.KGA_SITE ? "chủ web thêm phông mới trong trang quản trị" : "thêm phông ở Cài đặt trang web"})</small></label><select id="ge_font">${opt(Object.fromEntries(Object.entries(KG.FONTS).map(([k, v]) => [k, v[0]])), st.font)}</select></div>
<div><label>Độ đậm và kiểu chữ</label><div class="gfw"><select id="ge_fw" aria-label="Độ đậm"></select><select id="ge_fi" aria-label="Kiểu chữ">${opt({ "": "Mặc định", normal: "Đứng", italic: "Nghiêng" }, st.fi || "")}</select></div><small class="mu" id="ge_fwn"></small></div>
<div><label>Màu chữ chính</label><input type="color" id="ge_color" value="${st.color.slice(0, 7)}"></div>
<div class="full"><label>Chuyển sắc (nhiều điểm màu)</label>${colors(st.grad, "ge_grad")}<label class="ck"><input type="checkbox" id="ge_gm"${st.gmove ? " checked" : ""}> Chữ chuyển sắc động</label></div>
</div>
<div class="gfx2"><section class="gfxc"><h5>Viền chữ (stroke)</h5><p class="mu">Nét liền bám sát mép từng chữ. Giúp chữ rõ trên nền sáng hoặc nền nhiều màu.</p>
<div class="gfxs" id="pv_sk"></div>
<label for="ge_sw">Độ dày <output id="ge_swv"></output></label><input type="range" id="ge_sw" min="0" max="3" step="0.1" value="${st.stroke.w}">
<label for="ge_sc">Màu viền</label><input type="color" id="ge_sc" value="${st.stroke.c.slice(0, 7)}"></section>
<section class="gfxc"><h5>Phát sáng (glow)</h5><p class="mu">Quầng sáng mờ tỏa ra quanh chữ. Đẹp nhất trên nền tối.</p>
<div class="gfxs" id="pv_gw"></div>
<label for="ge_gi">Độ mạnh <output id="ge_giv"></output></label><input type="range" id="ge_gi" min="0" max="1" step="0.05" value="${st.glow.i}">
<label for="ge_gr">Độ lan <output id="ge_grv"></output></label><input type="range" id="ge_gr" min="1" max="16" step="1" value="${st.glow.r ?? Math.max(1, Math.round(st.glow.i * 7))}">
<label for="ge_gc">Màu phát sáng</label><input type="color" id="ge_gc" value="${st.glow.c.slice(0, 7)}"></section></div>
<h4>Biểu tượng</h4>${iconPick(st.icon, "icon")}<div class="g2"><div><label>Cỡ biểu tượng</label><input type="range" id="ge_isz" min="0.6" max="2.8" step="0.05" value="${st.isz}"></div><div><label>Màu biểu tượng</label><input type="color" id="ge_icc" value="${(st.iconc || "#ffffff").slice(0, 7)}"></div>
<div><label>Ảnh biểu tượng riêng (PNG, WebP, GIF, tối đa 300 KB)</label><input type="file" id="ge_img" accept="image/png,image/webp,image/gif,image/jpeg"><small class="mu" id="ge_imgv">${esc(st.img || "Chưa có")}</small> <button type="button" class="sec sm" id="ge_imgx">Bỏ ảnh</button></div>
<div><label>Nhân vật đi kèm</label><select id="ge_art"><option value="">Không</option>${[1, 2, 3, 4].map(n => `<option value="girl:${n}"${st.art === "girl:" + n ? " selected" : ""}>Nhân vật gốc ${n}</option>`).join("")}${st.art && !/^girl:/.test(st.art) ? `<option value="${esc(st.art)}" selected>Ảnh đã tải</option>` : ""}</select><input type="file" id="ge_artf" accept="image/png,image/webp,image/jpeg"></div></div>
<h4>Nền và đường viền</h4><div class="g2"><div><label>Kiểu nền</label><select id="ge_bg">${opt(KG.BGS, st.bg)}</select></div><div><label>Màu nền (2 màu)</label><div class="kmr2"><input type="color" id="ge_b1" value="${(st.bgc[0] || "#1b1630").slice(0, 7)}"><input type="color" id="ge_b2" value="${(st.bgc[1] || st.bgc[0] || "#2b2448").slice(0, 7)}"></div></div>
<div><label>Kiểu viền</label><select id="ge_bd">${opt(KG.BORDERS, st.border)}</select></div><div><label>Màu viền</label><input type="color" id="ge_bc" value="${st.bc.slice(0, 7)}"></div></div>
<h4>Lớp hiệu ứng (kết hợp nhiều lớp)</h4><div class="glay">${Object.entries(KG.LAYERS).filter(([k]) => k !== "gmove").map(([k, l]) => `<label class="ck"><input type="checkbox" data-ly="${k}"${st.layers.includes(k) ? " checked" : ""}> ${l}</label>`).join("")}</div>
<h4>Hạt hiệu ứng</h4><div id="ge_parts">${st.parts.map(partRow).join("")}</div><button type="button" class="sec sm" id="ge_padd">Thêm loại hạt</button>
<div class="g2"><div><label>Tốc độ chuyển động</label><input type="range" id="ge_spd" min="0.3" max="3" step="0.1" value="${st.spd}"></div><div><label>Độ đậm hiệu ứng</label><input type="range" id="ge_op" min="0.1" max="1" step="0.05" value="${st.op}"></div></div>`
      : `<h4>Màu và hiệu ứng</h4><div class="g2"><div class="full"><label>Màu chuyển sắc</label>${colors(st.grad || [], "ge_grad")}</div><div><label>Màu A</label><input type="color" id="ge_a" value="${st.a.slice(0, 7)}"></div><div><label>Màu B</label><input type="color" id="ge_b" value="${st.b.slice(0, 7)}"></div><div><label>Màu C</label><input type="color" id="ge_c" value="${st.c.slice(0, 7)}"></div>
<div><label>Hiệu ứng</label><select id="ge_fx">${opt({ glow: "Phát sáng", qi: "Linh khí", flame: "Lửa", stars: "Sao", cel: "Nét hoạt hình", sweep: "Ánh sáng chạy" }, st.fx)}</select></div><div><label>Chủ đề hiển thị</label><select id="ge_th2">${opt(KG.THEMES, st.th)}</select></div><div><label>Chữ trên huy hiệu</label><input id="ge_n" maxlength="4" value="${esc(st.n || "")}"></div></div>${iconPick(st.icon, "icon")}
<div><label>Ảnh riêng (huy hiệu)</label><input type="file" id="ge_img" accept="image/png,image/webp,image/gif,image/jpeg"><small class="mu" id="ge_imgv">${esc(st.img || "Chưa có")}</small> <button type="button" class="sec sm" id="ge_imgx">Bỏ ảnh</button></div>
${it.kind === "bundle" ? `<label>Các món trong gói</label><div class="kgp-pick"><div id="ge_bcs" class="gchs"></div><button type="button" class="sec sm" id="ge_bpk">Chọn các món</button></div>` : ""}`}
<h4>Bán và cách nhận</h4><div class="g2"><div><label>Giá (${esc((G.cfg && G.cfg.currency) || "Linh Thạch")})</label><input type="number" id="ge_price" min="0" value="${it.price}"></div><div><label>Cần cấp</label><input type="number" id="ge_lv" min="1" value="${it.level_req}"></div>
<div><label>Giá khuyến mãi</label><input type="number" id="ge_sp" min="0" value="${it.sale_price ?? ""}"></div><div><label>Khuyến mãi tới</label><input type="datetime-local" id="ge_su" value="${dt(it.sale_until)}"></div>
<div><label>Mở bán từ</label><input type="datetime-local" id="ge_sf" value="${dt(it.sell_from)}"></div><div><label>Mở bán tới</label><input type="datetime-local" id="ge_st" value="${dt(it.sell_until)}"></div>
<div><label>Giới hạn số người sở hữu</label><input type="number" id="ge_lim" min="1" value="${it.limit_count ?? ""}"></div><div><label>Số ngày sở hữu (trống = vĩnh viễn)</label><input type="number" id="ge_dur" min="1" value="${it.duration_days ?? ""}"></div>
<div><label>Cần thành tựu</label><select id="ge_ach"><option value="">Không</option>${G.achs.map(a => `<option value="${esc(a.id)}"${it.ach_req === a.id ? " selected" : ""}>${esc(a.name)}</option>`).join("")}</select></div><div><label>Thứ tự hiển thị</label><input type="number" id="ge_sort" value="${it.sort || 0}"></div>
<div class="full"><label>Cách nhận</label><div class="glay">${Object.entries(OBT).map(([k, l]) => `<label class="ck"><input type="checkbox" data-ob="${k}"${(it.obtain || []).includes(k) ? " checked" : ""}> ${l}</label>`).join("")}</div></div>
<div><label>Trạng thái</label><select id="ge_status">${opt(STL, it.status)}</select></div></div>
<div class="acts"><button type="button" id="ge_pub">Lưu và mở bán</button><button type="button" class="sec" id="ge_draft">Lưu nháp</button>${isNew ? "" : `<button type="button" class="sec" id="ge_off">Ngừng phát hành</button><button type="button" class="sec" id="ge_del">Xóa</button>`}</div><p class="aerr" id="ge_err"></p></div>
<div class="gep"><div class="gepb"><h4>Xem trước</h4><div class="gpn dark" id="pv_d"></div><div class="gpn light" id="pv_l"></div><div class="gpn dark" id="pv_c"></div><div class="gpn dark" id="pv_p"></div><div class="gpn mob" id="pv_m"></div><div id="pv_art"></div></div></div></div>`;
    const v = id => (Q(id) || {}).value;
    const grad = () => QA("#ge_grad input[type=color]").map(i => i.value);
    function collect() {
      const s = { preset: Q("#ge_pre").value };
      if (T) Object.assign(s, { font: v("#ge_font"), fw: +v("#ge_fw") || 0, fi: v("#ge_fi"), color: v("#ge_color"), grad: grad(), gmove: Q("#ge_gm").checked, stroke: { w: +v("#ge_sw"), c: v("#ge_sc") }, glow: { i: +v("#ge_gi"), r: +v("#ge_gr"), c: v("#ge_gc") },
        icon: (Q(".gic .on") || {}).dataset?.ic || "", isz: +v("#ge_isz"), iconc: v("#ge_icc"), img: st.img || "", art: v("#ge_art"), bg: v("#ge_bg"), bgc: [v("#ge_b1"), v("#ge_b2")], border: v("#ge_bd"), bc: v("#ge_bc"),
        layers: QA("[data-ly]").filter(x => x.checked).map(x => x.dataset.ly).concat(Q("#ge_gm").checked ? [] : []), parts: QA(".gpt").map(r => ({ t: r.querySelector("[data-p=t]").value, n: +r.querySelector("[data-p=n]").value, dir: r.querySelector("[data-p=dir]").value, spd: +r.querySelector("[data-p=spd]").value, sz: +r.querySelector("[data-p=sz]").value, c: r.querySelector("[data-p=c]").value })),
        spd: +v("#ge_spd"), op: +v("#ge_op") });
      else Object.assign(s, { grad: grad(), a: v("#ge_a"), b: v("#ge_b"), c: v("#ge_c"), fx: v("#ge_fx"), th: v("#ge_th2"), n: v("#ge_n"), icon: (Q(".gic .on") || {}).dataset?.ic || "", img: st.img || "", ...(st.d ? { d: st.d } : {}), ...(st.sh ? { sh: st.sh } : {}), ...(st.mt ? { mt: st.mt } : {}) });
      return { ...it, id: v("#ge_id").trim(), kind: v("#ge_kind"), name: v("#ge_name").trim(), description: v("#ge_desc").trim(), quote: v("#ge_quote").trim(), theme: v("#ge_theme"), quality: +v("#ge_q"), exclusive: Q("#ge_ex").checked, style: s,
        price: +v("#ge_price") || 0, level_req: +v("#ge_lv") || 1, sale_price: v("#ge_sp") === "" ? null : +v("#ge_sp"), sale_until: v("#ge_su") ? new Date(v("#ge_su")).toISOString() : "", sell_from: v("#ge_sf") ? new Date(v("#ge_sf")).toISOString() : "", sell_until: v("#ge_st") ? new Date(v("#ge_st")).toISOString() : "",
        limit_count: v("#ge_lim") || "", duration_days: v("#ge_dur") || "", ach_req: v("#ge_ach"), sort: +v("#ge_sort") || 0, obtain: QA("[data-ob]").filter(x => x.checked).map(x => x.dataset.ob), status: v("#ge_status"),
        bundle: it.bundle || [] };
    }
    function pv() {
      const x = collect(), I = { ...x, q: x.quality, ex: x.exclusive }, who = "Đạo hữu Kenrori";
      const tt = T ? KG.title(I, { size: "md" }) : KG.preview(I, who), sm = T ? KG.title(I) : "";
      Q("#pv_d").innerHTML = `<small>Nền tối</small>${tt}`; Q("#pv_l").innerHTML = `<small>Nền sáng</small>${tt}`;
      const eq = T ? { title: I } : { [x.kind]: I }, cf = KG.cframe(eq);
      Q("#pv_c").innerHTML = `<small>Trong bình luận</small><div class="gcm${cf.cls}" style="${cf.style}">${KG.avatar('<span class="kav" style="--s:34px">Đ</span>', eq, 34)}<div><div class="gch"><b>${KG.name(who, eq)}</b><em class="klvb">Lv.42</em>${T ? sm : ""}</div><p>Chương này hay quá, mong chương mới!</p></div></div>`;
      Q("#pv_p").innerHTML = `<small>Trang hồ sơ</small><div class="gpp ${x.kind === "profile_bg" || x.kind === "banner" ? KG.bgStyle(I) : ""}">${KG.avatar('<span class="kav" style="--s:64px">Đ</span>', eq, 64)}<div><b class="gpn2">${KG.name(who, eq)}</b>${T ? KG.title(I, { size: "lg" }) : x.kind === "badge" ? KG.badge(I, 34) : ""}</div></div>`;
      Q("#pv_m").innerHTML = `<small>Điện thoại</small><div class="gmob"><div class="gch">${KG.avatar('<span class="kav" style="--s:28px">Đ</span>', eq, 28)}<b>${KG.name(who, eq)}</b>${sm}</div><p>Danh hiệu dài có bị tràn không?</p></div>`;
      if (T && Q("#pv_sk")) { // mẫu riêng cho viền và phát sáng, dùng đúng phông và màu đang chọn
        const S2 = x.style, ff = (KG.FONTS[S2.font] || KG.FONTS.beaufort)[1].replace(/"/g, "'"), g = S2.grad && S2.grad.length > 1 ? `linear-gradient(90deg,${S2.grad.join(",")})` : S2.color, nm = esc(x.name || "Danh hiệu"), fm = (KG.FONTS[S2.font] || [])[2] || {}, it2 = S2.fi || (S2.font === "bold" || fm.it ? "italic" : "normal");
        const txt = (bg, ex) => `<span class="${bg}"><b style="font-family:${ff};font-style:${it2};font-weight:${S2.fw || (S2.font === "bold" ? 800 : fm.w || 700)};background:${g};-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;${ex}">${nm}</b></span>`;
        Q("#pv_sk").innerHTML = txt("d", `-webkit-text-stroke:${S2.stroke.w}px ${S2.stroke.c};paint-order:stroke fill`) + txt("l", `-webkit-text-stroke:${S2.stroke.w}px ${S2.stroke.c};paint-order:stroke fill`);
        const gc = S2.glow.c, a = Math.min(1, .25 + .85 * S2.glow.i), rr = S2.glow.r, hx = Math.round(a * 255).toString(16).padStart(2, "0"), gl = S2.glow.i > 0 ? `filter:drop-shadow(0 0 ${(rr * .35).toFixed(1)}px ${gc}${hx}) drop-shadow(0 0 ${rr}px ${gc}${hx})` : "";
        Q("#pv_gw").innerHTML = txt("d", gl) + txt("l", gl);
        Q("#ge_swv").textContent = S2.stroke.w ? S2.stroke.w + " px" : "tắt"; Q("#ge_giv").textContent = S2.glow.i ? Math.round(S2.glow.i * 100) + "%" : "tắt"; Q("#ge_grv").textContent = rr + " px";
      }
      Q("#pv_art").innerHTML = T && x.style.art ? `<small>Nhân vật đi kèm</small><div class="gart">${KG.art(x.style.art, 140)}</div>` : "";
    }
    if (Q("#ge_bpk")) { const drawB = () => { Q("#ge_bcs").innerHTML = (it.bundle || []).length ? it.bundle.map(i => KG.chosen(G.items.find(x => x.id === i))).join("") : KG.chosen(null) }; drawB();
      Q("#ge_bpk").onclick = async () => { const r = await KG.pickItem({ items: G.items.filter(x => x.kind !== "bundle"), multi: true, title: "Chọn các món trong gói", selected: it.bundle || [] }); if (r) { it.bundle = r; drawB() } } }
    pv();
    // Độ đậm: liệt kê mức có thật trong phông đang chọn, mức khác ghi rõ là giả lập
    const FWL = { 300: "Mảnh", 400: "Thường", 500: "Vừa", 600: "Hơi đậm", 700: "Đậm", 800: "Rất đậm", 900: "Đậm nhất" };
    const fwFill = (keep) => { const sel = Q("#ge_fw"); if (!sel) return; const k = v("#ge_font"), F = KG.FONTS[k] || [], dw = k === "bold" ? 800 : (F[2] || {}).w || 700, has = KG.weights ? KG.weights(k) : null, cur = keep != null ? keep : +sel.value || 0;
      sel.innerHTML = `<option value="">Theo phông (${FWL[dw] || dw})</option>` + Object.entries(FWL).map(([w, l]) => `<option value="${w}"${+w === cur ? " selected" : ""}>${l} (${w})${has && !has.includes(+w) ? ", giả lập" : ""}</option>`).join("");
      Q("#ge_fwn").textContent = !has ? "Phông tải lên từ file: độ đậm tùy file, mức không có sẽ được trình duyệt làm gần đúng." : has.length < 7 ? `Phông này có sẵn: ${has.map(w => FWL[w] || w).join(", ")}. Mức "giả lập" do trình duyệt tự làm đậm hoặc dùng mức gần nhất, nét có thể kém đẹp.` : "Phông này có đủ các độ đậm." };
    if (Q("#ge_fw")) { fwFill(st.fw || 0); Q("#ge_font").addEventListener("change", () => fwFill()); pv() }
    b.querySelector(".gef").addEventListener("input", pv); b.querySelector(".gef").addEventListener("change", pv);
    b.onclick = e => {
      const ic = e.target.closest("[data-ic]"); if (ic) { QA(".gic button").forEach(x => x.classList.toggle("on", x === ic)); pv() }
      if (e.target.closest("[data-gx]")) { e.target.closest("span").remove(); pv() }
      if (e.target.closest("[data-ga]")) { if (QA("#ge_grad input").length >= 6) return; e.target.insertAdjacentHTML("beforebegin", '<span><input type="color" value="#ffffff"><button type="button" class="sec sm" data-gx>✕</button></span>'); pv() }
      if (e.target.closest("[data-px]")) { e.target.closest(".gpt").remove(); pv() }
    };
    if (Q("#ge_padd")) Q("#ge_padd").onclick = () => { if (QA(".gpt").length >= 4) return log("Tối đa 4 loại hạt"); Q("#ge_parts").insertAdjacentHTML("beforeend", partRow({ t: "spark", n: 5, dir: "up", spd: 1, sz: 1, c: "#ffffff" })); pv() };
    Q("#ge_name").oninput = e => { if (isNew && !Q("#ge_id").dataset.touched) Q("#ge_id").value = (T ? "t-" : it.kind + "-") + slug(e.target.value).slice(0, 50) };
    Q("#ge_id").oninput = e => e.target.dataset.touched = 1;
    Q("#ge_back").onclick = draw;
    Q("#ge_apply").onclick = () => { const src = Q("#ge_copy").value ? G.items.find(x => x.id === Q("#ge_copy").value).style : { preset: Q("#ge_pre").value }; it = { ...collect(), style: { ...src, preset: src.preset || Q("#ge_pre").value } }; editor(it, isNew) };
    // Tải ảnh lên GitHub (images/fx/), vẽ lại qua canvas để loại bỏ mọi thứ ngoài điểm ảnh
    const upload = async (f, max) => {
      if (!/^image\/(png|webp|gif|jpeg)$/.test(f.type)) throw new Error("Chỉ nhận PNG, WebP, GIF hoặc JPG");
      if (f.size > 300 * 1024 && f.type === "image/gif") throw new Error("Ảnh GIF tối đa 300 KB");
      let blob = f, ext = "gif";
      if (f.type !== "image/gif") { const bm = await createImageBitmap(f), k = Math.min(1, max / Math.max(bm.width, bm.height)), c = document.createElement("canvas"); c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k); c.getContext("2d").drawImage(bm, 0, 0, c.width, c.height); blob = await new Promise(r => c.toBlob(r, "image/webp", .9)); ext = "webp"; if (!blob || blob.size > 300 * 1024) throw new Error("Ảnh sau khi nén vẫn lớn hơn 300 KB") }
      const path = `images/fx/${slug(v("#ge_id") || "fx")}-${rid()}.${ext}`, b64 = await new Promise(r => { const x = new FileReader(); x.onload = () => r(x.result.split(",")[1]); x.readAsDataURL(blob) });
      const u = await put(path, b64, "Ảnh hiệu ứng: " + v("#ge_name")); return typeof u === "string" && /^https:\/\//.test(u) ? u : path;
    };
    Q("#ge_img").onchange = e => run(async () => { const f = e.target.files[0]; if (!f) return; st.img = await upload(f, 160); Q("#ge_imgv").textContent = st.img; if (+v("#ge_isz") < 1.7) Q("#ge_isz").value = 1.7; pv(); log(window.KGA_SITE ? "✅ Đã tải ảnh lên." : "✅ Đã tải ảnh lên. Ảnh hiện trên web sau 1–2 phút.") });
    Q("#ge_imgx").onclick = () => { st.img = ""; Q("#ge_imgv").textContent = "Chưa có"; pv() };
    if (Q("#ge_artf")) Q("#ge_artf").onchange = e => run(async () => { const f = e.target.files[0]; if (!f) return; const p = await upload(f, 480); Q("#ge_art").insertAdjacentHTML("beforeend", `<option value="${esc(p)}" selected>Ảnh đã tải</option>`); Q("#ge_art").value = p; pv(); log("✅ Đã tải ảnh nhân vật lên.") });
    const saveIt = status => run(async () => {
      const x = collect(); if (status) x.status = status;
      if (!x.name) return Q("#ge_err").textContent = "Hãy nhập tên.";
      if (!/^[a-z0-9][a-z0-9-]{1,60}$/.test(x.id)) return Q("#ge_err").textContent = "Mã chỉ gồm chữ thường không dấu, số và gạch ngang.";
      if (x.status !== "draft" && !x.obtain.length) return Q("#ge_err").textContent = "Hãy chọn ít nhất một cách nhận.";
      if (isNew && G.items.some(i => i.id === x.id)) return Q("#ge_err").textContent = "Mã này đã có. Hãy đổi mã khác.";
      await GA("item_save", { item: x }); log(`✅ Đã lưu ${x.name} (${STL[x.status]}).`); G.items = await GA("items"); it = G.items.find(i => i.id === x.id); isNew = false; editor(JSON.parse(JSON.stringify(it)), false);
    });
    Q("#ge_pub").onclick = () => saveIt(Q("#ge_status").value === "draft" ? "on" : null); Q("#ge_draft").onclick = () => saveIt("draft");
    if (Q("#ge_off")) Q("#ge_off").onclick = () => saveIt("off");
    if (Q("#ge_del")) Q("#ge_del").onclick = () => run(async () => { if (!confirm(`Xóa ${it.name}? Nếu đã có người sở hữu, hãy chọn Ngừng phát hành thay vì xóa.`)) return; await GA("item_delete", { id: it.id }); log("✅ Đã xóa."); draw() });
  }

  /* ---------- Thành tựu ---------- */
  const RULE = { chapters: "Số chương đã đọc", read_hours: "Số giờ đọc", night_min: "Số phút đọc lúc 0–5 giờ", days: "Số ngày ghé web", genres: "Số thể loại đã đọc", series: "Số bộ đã đọc", level: "Đạt cấp", titles: "Số danh hiệu sở hữu", spent: "Linh Thạch đã tiêu", encounters: "Số lần gặp kỳ ngộ", comments: "Số bình luận được cộng EXP", cr_chapters: "Số chương Sáng tác đã đăng", cr_words: "Số chữ Sáng tác đã viết", cr_exp: "Văn Khí đạt được", joined_before: "Tham gia trước ngày", manual: "Admin tự trao" };
  async function dAch(b) {
    try { [G.achs, G.items] = await Promise.all([GA("achs"), GA("items")]) } catch (e) { return fail(b, e) }
    const row = a => `<div class="gii"><span class="kai2">${KG.icon(a.icon)}</span><div class="gim"><b>${esc(a.name)}</b><small>${esc(a.description)} · ${RULE[a.rule.t] || a.rule.t}${a.rule.v != null ? " " + n0(a.rule.v) : ""} · ${n0(a.owners)} người đạt${a.hidden ? " · ẩn" : ""}${a.active ? "" : " · đang tắt"}</small></div><button type="button" class="sec sm" data-a="${esc(a.id)}">Sửa</button></div>`;
    b.innerHTML = `<div class="acts" style="margin-top:0"><button type="button" id="ga_new">Thêm thành tựu</button></div><div class="gil">${G.achs.map(row).join("")}</div>`;
    const ed = (a, isNew) => {
      b.innerHTML = `<button type="button" class="sec" id="ga_back">← Danh sách</button><div class="g2"><div><label>Tên</label><input id="ga_n" value="${esc(a.name)}"></div><div><label>Mã</label><input id="ga_id" value="${esc(a.id)}" ${isNew ? "" : "readonly"}></div><div class="full"><label>Mô tả</label><input id="ga_d" value="${esc(a.description)}"></div>
<div><label>Điều kiện</label><select id="ga_t">${opt(RULE, a.rule.t)}</select></div><div><label>Giá trị</label><input id="ga_v" type="number" value="${a.rule.v ?? 1}"></div><div><label>Ngày (với điều kiện tham gia trước)</label><input id="ga_date" type="date" value="${(a.rule.date || "").slice(0, 10)}"></div><div><label>Biểu tượng</label><select id="ga_ic">${Object.keys(KG.IC).map(k => `<option${k === a.icon ? " selected" : ""}>${k}</option>`).join("")}</select></div>
<div><label>Thưởng EXP</label><input id="ga_e" type="number" value="${(a.reward || {}).exp || 0}"></div><div><label>Thưởng ${esc((G.cfg && G.cfg.currency) || "Linh Thạch")}</label><input id="ga_s" type="number" value="${(a.reward || {}).stones || 0}"></div>
<div class="full"><label>Thưởng vật phẩm</label><div class="kgp-pick"><div id="ga_cs" class="gchs"></div><button type="button" class="sec sm" id="ga_pk">Chọn vật phẩm thưởng</button></div></div>
<div><label class="ck"><input type="checkbox" id="ga_h"${a.hidden ? " checked" : ""}> Ẩn điều kiện tới khi mở khóa</label></div><div><label class="ck"><input type="checkbox" id="ga_on"${a.active ? " checked" : ""}> Đang bật</label></div><div><label>Thứ tự</label><input id="ga_so" type="number" value="${a.sort || 0}"></div></div>
<div class="acts"><button type="button" id="ga_save">Lưu thành tựu</button>${isNew ? "" : '<button type="button" class="sec" id="ga_del">Xóa</button>'}</div>`;
      let rwI = ((a.reward || {}).items || []).slice(); const drawRw = () => { Q("#ga_cs").innerHTML = rwI.length ? rwI.map(i => KG.chosen(G.items.find(x => x.id === i) || { id: i, name: i, kind: "title" })).join("") : KG.chosen(null) }; drawRw();
      Q("#ga_pk").onclick = async () => { const r = await KG.pickItem({ items: G.items, multi: true, title: "Chọn vật phẩm thưởng cho thành tựu này", selected: rwI }); if (r) { rwI = r; drawRw() } };
      Q("#ga_back").onclick = draw; Q("#ga_n").oninput = e => { if (isNew) Q("#ga_id").value = slug(e.target.value).slice(0, 50) };
      Q("#ga_save").onclick = () => run(async () => { const r = { t: Q("#ga_t").value, v: +Q("#ga_v").value }; if (Q("#ga_date").value) r.date = Q("#ga_date").value + "T00:00:00+07:00";
        const rw = { exp: +Q("#ga_e").value || 0, stones: +Q("#ga_s").value || 0, items: rwI };
        await GA("ach_save", { ach: { id: Q("#ga_id").value.trim(), name: Q("#ga_n").value.trim(), description: Q("#ga_d").value.trim(), icon: Q("#ga_ic").value, hidden: Q("#ga_h").checked, active: Q("#ga_on").checked, sort: +Q("#ga_so").value || 0, rule: r, reward: rw } }); log("✅ Đã lưu thành tựu."); draw() });
      if (Q("#ga_del")) Q("#ga_del").onclick = () => run(async () => { if (!confirm("Xóa thành tựu này? Người đã đạt sẽ mất thành tựu (phần thưởng đã nhận vẫn giữ).")) return; await GA("ach_delete", { id: a.id }); log("✅ Đã xóa."); draw() });
    };
    Q("#ga_new").onclick = () => ed({ id: "", name: "", description: "", icon: "star", hidden: false, active: true, sort: G.achs.length, rule: { t: "chapters", v: 50 }, reward: { stones: 100 } }, true);
    b.querySelector(".gil").onclick = e => { const x = e.target.closest("[data-a]"); if (x) ed(JSON.parse(JSON.stringify(G.achs.find(a => a.id === x.dataset.a))), false) };
  }

  /* ---------- Buff và sự kiện ---------- */
  const BK = { exp: "EXP", stones: "Lượng Linh Thạch", drop: "Tỷ lệ rơi", encounter: "Tỷ lệ kỳ ngộ" }, SK = { add: "Cộng phần tăng", mult: "Nhân với nhau", max: "Lấy mức cao nhất" };
  async function dBuff(b) {
    let L; try { L = await GA("buffs") } catch (e) { return fail(b, e) }
    b.innerHTML = `<p class="mu">Buff cho cả web dùng làm sự kiện (ví dụ nhân đôi EXP cuối tuần). Buff cho từng người cấp trong Kiểm duyệt › Thành viên › Tu luyện.</p>
<div class="g4"><div><label>Loại</label><select id="gb_k">${opt(BK)}</select></div><div><label>Hệ số</label><input id="gb_m" type="number" step="0.1" min="0.1" max="100" value="2"></div><div><label>Cộng dồn</label><select id="gb_s">${opt(SK)}</select></div><div><label>Ghi chú (tên sự kiện)</label><input id="gb_n" maxlength="100" placeholder="Nhân đôi EXP cuối tuần"></div>
<div><label>Bắt đầu</label><input id="gb_a" type="datetime-local"></div><div><label>Kết thúc (trống = vĩnh viễn)</label><input id="gb_b" type="datetime-local"></div></div><div class="acts"><button type="button" id="gb_go">Bật Buff cho cả web</button></div>
<h4>Buff đang có và gần đây</h4><div class="lst">${L.length ? L.map(x => `<div class="li"><span class="lt">${x.user_id ? esc(x.who || "Một người") : "<b>Cả web</b>"}: ${BK[x.kind]} x${x.mult} <em>${esc(x.note || "")}</em></span><small>${x.live ? "Đang chạy" : "Chưa tới hoặc đã hết"}, ${x.ends_at ? "tới " + new Date(x.ends_at).toLocaleString("vi-VN") : "vĩnh viễn"}</small><button type="button" class="sec sm" data-bx="${x.id}">Gỡ</button></div>`).join("") : '<p class="mu">Chưa có Buff nào.</p>'}</div>`;
    Q("#gb_go").onclick = () => run(async () => { const iso = x => x ? new Date(x).toISOString() : ""; if (!confirm("Bật Buff này cho toàn bộ người đọc?")) return;
      await GA("buff_add", { everyone: true, kind: Q("#gb_k").value, mult: +Q("#gb_m").value, stack: Q("#gb_s").value, starts_at: iso(Q("#gb_a").value), ends_at: iso(Q("#gb_b").value), note: Q("#gb_n").value }); log("✅ Đã bật Buff."); draw() });
    b.querySelector(".lst").onclick = e => { const x = e.target.closest("[data-bx]"); if (x) run(async () => { if (!confirm("Gỡ Buff này?")) return; await GA("buff_delete", { id: +x.dataset.bx }); log("✅ Đã gỡ."); draw() }) };
  }

  /* ---------- Phát thưởng cho toàn bộ thành viên ---------- */
  async function dGive(b) {
    try { G.items = G.items || await GA("items") } catch (e) { return fail(b, e) }
    b.innerHTML = `<p class="mu">Phát cho mọi tài khoản đang hoạt động. Muốn phát cho vài người, vào Kiểm duyệt › Thành viên, tick chọn rồi bấm Thao tác hàng loạt. Mọi lần phát đều ghi nhật ký.</p>
<div class="g4"><div><label>Phát gì</label><select id="gv_a"><option value="stones">${esc((G.cfg && G.cfg.currency) || "Linh Thạch")}</option><option value="exp">EXP</option><option value="grant">Vật phẩm hoặc danh hiệu</option></select></div><div><label>Số lượng</label><input id="gv_v" type="number" value="100"></div><div><label>Số ngày sở hữu (vật phẩm)</label><input id="gv_d" type="number" min="1" placeholder="trống = vĩnh viễn"></div></div>
<label>Vật phẩm (khi phát vật phẩm hoặc danh hiệu)</label><div class="kgp-pick"><span id="gv_cs">${KG.chosen(null)}</span><button type="button" class="sec sm" id="gv_pk">Chọn vật phẩm</button></div><input type="hidden" id="gv_i">
<label>Lý do (bắt buộc)</label><input id="gv_r" maxlength="300" placeholder="Quà sự kiện Tết"><div class="acts"><button type="button" id="gv_go">Phát cho toàn bộ thành viên</button></div>`;
    Q("#gv_pk").onclick = async () => { const id = await KG.pickItem({ items: G.items, title: "Chọn vật phẩm phát cho toàn bộ thành viên", selected: [Q("#gv_i").value].filter(Boolean) }); if (!id) return; Q("#gv_i").value = id; Q("#gv_cs").innerHTML = KG.chosen(G.items.find(x => x.id === id)); Q("#gv_a").value = "grant" };
    Q("#gv_go").onclick = () => run(async () => { const a = Q("#gv_a").value, why = Q("#gv_r").value.trim(); if (!why) return log("❌ Hãy ghi lý do"); if (a === "grant" && !Q("#gv_i").value) return log("❌ Hãy bấm Chọn vật phẩm trước"); if (!confirm("Phát cho TOÀN BỘ thành viên? Không hoàn tác tự động được.")) return;
      const r = a === "grant" ? await GA("grant", { all: true, item: Q("#gv_i").value, days: Q("#gv_d").value || null, reason: why }) : await GA("adjust", { all: true, [a]: +Q("#gv_v").value, reason: why }); log(`✅ Đã phát cho ${n0(r.n)} tài khoản.`) });
  }

  /* ---------- Nhật ký ---------- */
  async function dLog(b) {
    const SRC = { "": "Mọi nguồn", admin: "Quản trị", shop: "Cửa hàng", drop: "Rơi khi đọc", encounter: "Kỳ ngộ", level: "Thưởng cấp", achievement: "Thành tựu", daily: "Đăng nhập", complete: "Hoàn thành chương" };
    b.innerHTML = `<div class="gfl"><select id="gl_s">${opt(SRC, "admin")}</select><button type="button" class="sec" id="gl_go">Xem</button></div><div id="gl_l" class="lst"></div>`;
    const go = async () => { Q("#gl_l").innerHTML = '<p class="mu">Đang tải...</p>'; try { const L = await GA("logs", { source: Q("#gl_s").value, lim: 300 });
      Q("#gl_l").innerHTML = L.length ? L.map(l => `<div class="li"><span class="lt"><b>${esc(l.who)}</b> ${esc(l.kind)} ${l.delta > 0 ? "+" : ""}${n0(l.delta)} <em>${esc(l.reason)}</em></span><small>${esc(SRC[l.source] || l.source)}${l.before_v != null ? `, ${n0(l.before_v)} → ${n0(l.after_v)}` : ""}${l.actor_label ? `, bởi ${esc(l.actor_label)}` : ""}, ${new Date(l.at).toLocaleString("vi-VN")}</small></div>`).join("") : '<p class="mu">Không có dòng nào.</p>' } catch (e) { Q("#gl_l").innerHTML = `<p class="aerr">${esc(e.message)}</p>` } };
    Q("#gl_go").onclick = go; go();
  }

  /* =================== QUẢN LÝ THỂ LOẠI =================== */
  // Sổ thể loại lưu trong data.json (site.genres). Đổi tên, gộp, xóa sẽ cập nhật mọi bộ truyện dịch và truyện Sáng tác.
  const ser = () => [...data.novels.map((s, i) => ["novels", s, i]), ...data.manga.map((s, i) => ["manga", s, i])];
  function reg() {
    const R = (data.site.genres || []).map(g => ({ ...g })), have = new Set(R.map(g => g.name));
    ser().forEach(([, s]) => (s.genres || []).forEach(g => { if (g && !have.has(g)) { have.add(g); R.push({ name: g, slug: slug(g), desc: "", color: "", icon: "", parent: "", hidden: false, _new: 1 }) } }));
    return R.map((g, i) => ({ ...g, order: g.order ?? i })).sort((a, b) => a.order - b.order);
  }
  let GN = null, ST_COUNT = {};
  async function stCounts() {
    const c = sbc(); if (!/^https:\/\//.test(c.url || "") || !c.key) return {};
    try { const r = await fetch(c.url.replace(/\/+$/, "") + "/rest/v1/works?select=genres&visibility=eq.published&hidden=eq.false&limit=5000", { headers: { apikey: c.key } }); const L = await r.json(); const m = {}; (L || []).forEach(w => (w.genres || []).forEach(g => m[g] = (m[g] || 0) + 1)); return m } catch (e) { return {} }
  }
  async function gnOpen(force) {
    const el = Q("#gn"); if (!el || !data) return; if (el.dataset.ready && !force) return; el.dataset.ready = 1;
    GN = reg(); ST_COUNT = await stCounts(); const renames = [];
    const cnt = n => ser().filter(([, s]) => (s.genres || []).includes(n)).length;
    const draw2 = () => {
      const top = GN.filter(g => !g.parent || !GN.some(p => p.name === g.parent)), kids = p => GN.filter(g => g.parent === p.name);
      const row = (g, lvl) => `<tr data-n="${esc(g.name)}" class="${lvl ? "kid" : ""}${g.hidden ? " hid" : ""}"><td><input type="checkbox" data-sel></td><td><button type="button" class="sec sm" data-up>↑</button><button type="button" class="sec sm" data-dn>↓</button></td>
<td>${lvl ? "↳ " : ""}<input data-f="name" value="${esc(g.name)}"></td><td><input data-f="slug" value="${esc(g.slug || slug(g.name))}"></td><td><input data-f="desc" value="${esc(g.desc || "")}" placeholder="Mô tả ngắn"></td>
<td><input type="color" data-f="color" value="${g.color || "#8a8a99"}"></td><td><select data-f="icon"><option value="">Không</option>${Object.keys(KG.IC).map(k => `<option${k === g.icon ? " selected" : ""}>${k}</option>`).join("")}</select></td>
<td><select data-f="parent"><option value="">Thể loại chính</option>${GN.filter(p => p.name !== g.name && !p.parent).map(p => `<option${p.name === g.parent ? " selected" : ""}>${esc(p.name)}</option>`).join("")}</select></td>
<td><label class="ck"><input type="checkbox" data-f="hidden"${g.hidden ? " checked" : ""}> Ẩn</label></td><td>${cnt(g.name)}${ST_COUNT[g.name] ? ` + ${ST_COUNT[g.name]} Sáng tác` : ""}${g._new ? ' <span class="lc" title="Thể loại có trong truyện nhưng chưa có trong sổ thể loại">chưa lưu</span>' : ""}</td><td><button type="button" class="sec sm" data-del>Xóa</button></td></tr>`;
      el.innerHTML = `<p class="mu">Thứ tự, màu, biểu tượng và thể loại cha ở đây quyết định cách thể loại hiện trên trang chủ, bộ lọc tìm kiếm và trang đăng truyện Sáng tác. Đổi tên hoặc gộp sẽ cập nhật mọi bộ truyện đang dùng${sbc().url ? ", kể cả truyện Sáng tác (cần mật khẩu kiểm duyệt)" : ""}.</p>
<div class="gfl"><input id="gn_add" placeholder="Tên thể loại mới"><button type="button" id="gn_addb">Thêm</button><button type="button" class="sec" id="gn_merge">Gộp các thể loại đã chọn</button><button type="button" class="sec" id="gn_bulk">Gán cho nhiều bộ</button></div>
<div class="gtw"><table class="gtb gn"><thead><tr><th></th><th>Thứ tự</th><th>Tên</th><th>Đường dẫn</th><th>Mô tả</th><th>Màu</th><th>Biểu tượng</th><th>Thuộc</th><th>Hiển thị</th><th>Số truyện</th><th></th></tr></thead><tbody>${top.map(g => row(g, 0) + kids(g).map(k => row(k, 1)).join("")).join("")}</tbody></table></div>
<div class="acts"><button type="button" id="gn_save">Lưu thể loại</button></div><div id="gn_bk"></div>`;
    };
    const sync = () => QA("#gn tbody tr").forEach(tr => { const g = GN.find(x => x.name === tr.dataset.n); if (!g) return; QA("[data-f]", tr).forEach(i => { g["_" + i.dataset.f] = i.type === "checkbox" ? i.checked : i.value.trim() }) });
    draw2();
    el.onclick = e => {
      h2(e);
      const tr = e.target.closest("tr[data-n]"), g = tr && GN.find(x => x.name === tr.dataset.n);
      if (e.target.closest("[data-up],[data-dn]") && g) { sync(); const i = GN.indexOf(g), j = i + (e.target.closest("[data-up]") ? -1 : 1); if (j < 0 || j >= GN.length) return; [GN[i], GN[j]] = [GN[j], GN[i]]; GN.forEach((x, k) => x.order = k); apply(false); draw2() }
      if (e.target.closest("[data-del]") && g) { sync(); apply(false); draw2(); const n = cnt(g.name) + (ST_COUNT[g.name] || 0); let to = "";
        if (n) { to = prompt(`"${g.name}" đang có ${n} truyện. Nhập tên thể loại để chuyển các truyện đó sang (để trống để chỉ gỡ thể loại khỏi truyện):`, ""); if (to === null) return }
        else if (!confirm(`Xóa thể loại "${g.name}"?`)) return;
        g._delete = true; g._to = (to || "").trim(); renames.push({ from: [g.name], to: g._to }); GN = GN.filter(x => x !== g); if (g._to && !GN.some(x => x.name === g._to)) GN.push({ name: g._to, slug: slug(g._to), order: GN.length }); draw2(); log(`Đã đánh dấu xóa "${g.name}". Bấm Lưu thể loại để áp dụng.`) }
    };
    const h2 = e => {
      if (e.target.id === "gn_addb") { sync(); const n = Q("#gn_add").value.trim(); if (!n || GN.some(x => x.name.toLowerCase() === n.toLowerCase())) return log("❌ Tên trống hoặc đã có"); GN.push({ name: n, slug: slug(n), desc: "", color: "", icon: "", parent: "", hidden: false, order: GN.length }); apply(false); draw2() }
      if (e.target.id === "gn_merge") { sync(); const selO = QA("#gn tbody tr").filter(tr => tr.querySelector("[data-sel]").checked).map(tr => GN.find(x => x.name === tr.dataset.n)).filter(Boolean); apply(false); const sel = selO.map(g => g.name); if (sel.length < 2) return log("❌ Hãy chọn ít nhất 2 thể loại để gộp");
        const to = prompt(`Gộp ${sel.join(", ")} thành thể loại nào? (nhập một trong các tên trên hoặc tên mới)`, sel[0]); if (!to) return; renames.push({ from: sel.filter(x => x !== to.trim()), to: to.trim() });
        GN = GN.filter(x => !sel.includes(x.name) || x.name === to.trim()); if (!GN.some(x => x.name === to.trim())) GN.push({ name: to.trim(), slug: slug(to), order: GN.length }); draw2(); log("Đã gộp trong bảng. Bấm Lưu thể loại để áp dụng cho mọi bộ truyện.") }
      if (e.target.id === "gn_bulk") { sync(); const selO = QA("#gn tbody tr").filter(tr => tr.querySelector("[data-sel]").checked).map(tr => GN.find(x => x.name === tr.dataset.n)).filter(Boolean); apply(false); draw2(); const sel = selO.map(g => g.name); if (!sel.length) return log("❌ Tick chọn thể loại muốn gán trước");
        Q("#gn_bk").innerHTML = `<h4>Gán ${esc(sel.join(", "))} cho các bộ</h4><select id="gn_bs" multiple size="10">${ser().map(([k, s, i]) => `<option value="${k}|${i}">${esc(s.title)}</option>`).join("")}</select><div class="acts"><button type="button" id="gn_ba">Thêm vào các bộ đã chọn</button><button type="button" class="sec" id="gn_br">Gỡ khỏi các bộ đã chọn</button></div>`;
        const go = add => run(async () => { const S = [...Q("#gn_bs").selectedOptions].map(o => o.value.split("|")); if (!S.length) return log("❌ Chọn ít nhất một bộ"); S.forEach(([k, i]) => { const s = data[k][+i]; s.genres = add ? [...new Set([...(s.genres || []), ...sel])] : (s.genres || []).filter(g => !sel.includes(g)) }); await save(`Gán thể loại cho ${S.length} bộ`); log(`✅ Đã ${add ? "gán" : "gỡ"} thể loại cho ${S.length} bộ.`); gnOpen(true) });
        Q("#gn_ba").onclick = () => go(true); Q("#gn_br").onclick = () => go(false) }
      if (e.target.id === "gn_save") run(async () => { sync(); await apply(true); renames.length = 0; gnOpen(true) });
    };
    // Áp dụng: đổi tên trong mọi bộ, lưu sổ thể loại
    async function apply(persist, rn = renames) {
      sync();
      GN.forEach(g => { if (g._name && g._name !== g.name) { rn.push({ from: [g.name], to: g._name }); GN.forEach(x => { if (x.parent === g.name) x.parent = g._name }) } });
      GN.forEach((g, i) => { const n = { name: g._name || g.name, slug: slug(g._slug ?? g.slug ?? g.name) || slug(g.name), desc: g._desc ?? g.desc ?? "", color: (g._color ?? g.color ?? "") === "#8a8a99" ? "" : g._color ?? g.color ?? "", icon: g._icon ?? g.icon ?? "", parent: g._parent ?? g.parent ?? "", hidden: g._hidden ?? !!g.hidden, order: i };
        Object.keys(g).forEach(k => delete g[k]); Object.assign(g, n) });
      if (!persist) return;
      const slugs = GN.map(g => g.slug); if (new Set(slugs).size !== slugs.length) throw new Error("Có hai thể loại trùng đường dẫn. Hãy sửa cho khác nhau.");
      for (const r of rn) ser().forEach(([, s]) => { if ((s.genres || []).some(g => r.from.includes(g))) s.genres = [...new Set(s.genres.map(g => r.from.includes(g) ? r.to : g).filter(Boolean))] });
      data.site.genres = GN;
      await save("Cập nhật thể loại");
      let nst = 0; for (const r of rn) { try { nst += (await GA("genre_rename", { from: r.from, to: r.to })).n } catch (e) { log("⚠️ Chưa cập nhật được truyện Sáng tác: " + e.message) } }
      log(`✅ Đã lưu ${GN.length} thể loại${rn.length ? `, cập nhật tên trong các bộ truyện${nst ? ` và ${nst} truyện Sáng tác` : ""}` : ""}. Web cập nhật sau 1–2 phút.`);
    }
  }

  /* ---------- Gắn vào trang quản trị ---------- */
  const css = document.createElement("style");
  // Trên web, mọi quy tắc được gói trong .kga để không đè lên giao diện của trang
  const scope = t => window.KGA_SITE ? t.replace(/(^|[{}])([^{}@]+)\{/g, (m, a, sel) => a + sel.split(",").map(x => ".kga " + x.trim()).join(",") + "{") : t;
  css.textContent = scope(`.gtabs{display:flex;flex-wrap:wrap;gap:6px;margin:14px 0}.gtabs .chip{margin:0}
.gfl{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:10px 0}.gfl input,.gfl select{width:auto;flex:1 1 150px}.gfl button{margin:0}
.gil{display:flex;flex-direction:column;gap:6px}.gii{display:flex;align-items:center;gap:12px;padding:8px 10px;border-radius:8px;background:var(--s1)}.gii button{margin:0}
.gpv{width:240px;flex:none;display:grid;place-items:center;min-height:44px;border-radius:8px;background:#15131f;overflow:hidden}.gpv .kg-pv{min-height:60px;width:100%;padding:6px}
.gim{flex:1;min-width:0;display:flex;flex-direction:column}.gim small{color:var(--mu);font-size:.78rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kai2{display:grid;place-items:center;width:36px;height:36px;border-radius:8px;background:var(--s2)}.kai2 .kg-i{width:20px;height:20px}
.ged{display:grid;grid-template-columns:minmax(0,1fr) 380px;gap:22px;align-items:start}.gep{position:sticky;top:12px}.gepb{display:flex;flex-direction:column;gap:8px}.gepb h4{margin:0}
@media(max-width:1100px){.ged{grid-template-columns:minmax(0,1fr)}.gep{position:static}}
.gpn{border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:8px;align-items:flex-start}.gpn small{font-size:.72rem;opacity:.7}.gpn.dark{background:#15131f;color:#f3f2f8;--s1:#201d2d;--bg:#15131f;--mu:#a6a3b4}.gpn.light{background:#fbfaff;color:#14131a;--s1:#f0eef8;--bg:#fff;--mu:#6c6a7a}
.gpn.mob{background:#15131f;color:#f3f2f8;width:320px;max-width:100%;border:6px solid #2a2738;border-radius:22px}
.gcm{display:flex;gap:10px;width:100%}.gcm p{margin:4px 0 0;font-size:.88rem}.gch{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.gpp{display:flex;align-items:center;gap:12px;width:100%;padding:14px;border-radius:10px}.gpp>div{display:flex;flex-direction:column;gap:6px}.gpn2{font-size:1.2rem}
.gmob{width:100%}.gmob p{margin:4px 0 0;font-size:.85rem}.gart{width:140px;border-radius:10px;overflow:hidden;background:linear-gradient(160deg,#ffd6ea,#c9d6ff)}
.kav{display:grid;place-items:center;width:var(--s);height:var(--s);border-radius:50%;background:linear-gradient(160deg,#ff00ff,#5b1a6b);color:#fff;font-weight:700;font-size:calc(var(--s) * .4)}
.klvb{font-style:normal;font-size:.72rem;font-weight:700;color:#ff4dff;background:#3d1440;border-radius:4px;padding:0 5px}
.ggr{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.ggr span{display:inline-flex;align-items:center;gap:2px}.ggr input[type=color],.kmr2 input[type=color],input[type=color]{width:46px;height:34px;padding:2px}.ggr button{margin:0}
.kmr2{display:flex;gap:6px}
.gic{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0}.gic button{margin:0;width:36px;height:36px;padding:0;justify-content:center;background:var(--s1);color:var(--tx)}.gic button.on{background:var(--ac);color:#fff}.gic .kg-i{width:20px;height:20px}
.gfw{display:flex;gap:8px}.gfw select{flex:1;min-width:0}.gfw select:first-child{flex:1.6}.glay{display:flex;flex-wrap:wrap;gap:4px 16px}.glay .ck{margin:4px 0}
.gpt{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px;border-radius:8px;background:var(--s1);margin-bottom:6px}.gpt label{display:flex;flex-direction:column;margin:0;font-size:.75rem}.gpt select{width:auto}.gpt button{margin:0}
.gtw{overflow-x:auto}.gtb{width:100%;border-collapse:collapse;margin:8px 0;font-size:.88rem}.gtb th{text-align:left;font-weight:500;color:var(--mu);padding:4px 6px}.gtb td{padding:3px 4px;vertical-align:middle}.gtb input,.gtb select{padding:5px 8px;min-width:60px}
.gtb.gn td:nth-child(2){white-space:nowrap}.gtb.gn button{margin:0 2px}.gtb tr.kid td:nth-child(3){padding-left:22px}.gtb tr.hid{opacity:.55}.gtb input[type=checkbox]{width:auto;min-width:0}
.gchs{display:flex;flex-wrap:wrap;gap:6px}.gtb .kgp-pick input{min-width:150px}
.gtb.gn td:nth-child(3) input{min-width:140px}.gtb.gn td:nth-child(5) input{min-width:160px}`);
  document.head.appendChild(css);
  const watch = (id, fn) => { const el = Q(id); if (el) new MutationObserver(() => { if (el.classList.contains("on")) fn() }).observe(el, { attributes: true, attributeFilter: ["class"] }) };
  watch("#p-game", gmOpen); watch("#p-genre", () => gnOpen(true));
  // Gacha: mục riêng trên menu quản trị, không nằm trong Tu luyện
  const gcOpen = () => { const b = Q("#gcw"); if (b) dGc(b).catch(e => { b.innerHTML = `<p class="aerr">${esc(e.message)}</p>` }) };
  watch("#p-gacha", gcOpen);
  window.KGAME = { open: gmOpen, gacha: gcOpen };
})();
