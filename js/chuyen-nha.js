/* Chuyển nhà: trang ở địa chỉ cũ (GitHub Pages) báo tên miền mới và gửi dữ liệu trên máy sang đó.
   Đường chính: trang cũ mở trang mới, hai trang nói chuyện thẳng với nhau trong trình duyệt (postMessage, chỉ đúng hai địa chỉ dưới đây).
   Đường dự phòng khi trình duyệt chặn cửa sổ: gửi riêng lịch sử đọc qua phần sau dấu # của liên kết, không có khóa hay tài khoản.
   Không có gì đi qua máy chủ. Dữ liệu ở trang cũ giữ nguyên. */
window.CHUYEN = (() => {
  "use strict";
  const OLD = "https://kenrori.github.io", NEW = "https://kenrori.pages.dev", TAG = "kenrori-chuyen-nha", MARK = "chuyen_nha", LATER = "chuyen_nha_sau";
  const DBS = { "kenrori-dich": "w", "kenrori-dich-tm": "p" };
  // Không gửi: phiên đăng nhập (dùng chung một phiên ở hai nơi sẽ bị đăng xuất cả hai), mã GitHub chưa khóa PIN kiểu cũ, PIN nhớ tạm và dấu của riêng máy
  const SKIP = /^(sb-|supabase\.|cfg$|admkeep$|chuyen_nha|kx$|lbs|kenrori-cafe)/;
  const J = (t, d = null) => { try { return JSON.parse(t) ?? d } catch (e) { return d } };
  const get = k => { try { return localStorage.getItem(k) } catch (e) { return null } };
  const all = () => { const o = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!SKIP.test(k)) o[k] = localStorage.getItem(k) } } catch (e) {} return o };
  const E = (h, on) => { const t = document.createElement("template"); t.innerHTML = h.trim(); const el = t.content.firstElementChild; if (on) el.onclick = on; return el };
  const back = h => { h = String(h || "").replace(/^#/, ""); return h.length < 400 && !/^(chuyen-nha|access_token|error)/.test(h) && !/[\s<>"]/.test(h) ? h || "home" : "home" };

  /* ---------- Kho dịch (IndexedDB) ---------- */
  const db = (name, mode, f) => new Promise((ok, no) => {
    const r = indexedDB.open(name, 1); r.onupgradeneeded = () => r.result.createObjectStore(DBS[name]); r.onerror = () => no(r.error);
    r.onsuccess = () => { const d = r.result; let out; try { const t = d.transaction(DBS[name], mode); out = f(t.objectStore(DBS[name])); t.oncomplete = () => { d.close(); ok(out) }; t.onabort = t.onerror = () => { d.close(); no(t.error) } } catch (e) { d.close(); no(e) } };
  });
  const dbAll = name => db(name, "readonly", s => { const L = []; s.openCursor().onsuccess = e => { const c = e.target.result; if (c) { L.push([c.key, c.value]); c.continue() } }; return L }).catch(() => []);
  const dbPut = (name, L) => L.length ? db(name, "readwrite", s => { L.forEach(([k, v]) => s.put(v, k)) }) : Promise.resolve();

  /* ---------- Trang cũ: gom dữ liệu ---------- */
  async function pack() { const D = {}; for (const n of Object.keys(DBS)) D[n] = await dbAll(n); return { L: all(), D } }
  const SLUG = "[a-z0-9-]{1,250}", RX = { at: new RegExp(`^(novel|manga):${SLUG}$`), t: new RegExp(`^t:(novel|manga):${SLUG}$`), r: new RegExp(`^r:(novel|manga):${SLUG}$`) };
  const isInt = (v, max) => /^\d{1,15}$/.test(v) && +v <= max, ints = v => { const a = J(v); return Array.isArray(a) && a.length <= 20000 && a.every(x => Number.isInteger(x) && x >= 0 && x < 1e5) ? a : null };
  // Phần nhẹ gửi qua liên kết. Bên nhận lọc lại đúng bằng hàm này vì ai cũng có thể tự viết ra một liên kết
  function light(L) {
    const o = {};
    for (const [k, v] of Object.entries(L || {})) { if (typeof v !== "string") continue;
      if (RX.at.test(k) ? isInt(v, 1e5) : RX.t.test(k) ? isInt(v, Date.now() + 864e5) : RX.r.test(k) ? ints(v) : /^(theme|skin)$/.test(k) && /^[a-z]{2,12}$/.test(v)) o[k] = v;
      else if (k === "favs") { const a = J(v); if (Array.isArray(a)) o.favs = JSON.stringify(a.filter(x => typeof x === "string" && RX.at.test(x)).slice(0, 2000)) } }
    return o;
  }
  const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const enc = s => { let o = ""; for (let i = 0; i < s.length; i += 6000) o += (i ? "." : "") + b64(s.slice(i, i + 6000)); return o };
  const dec = s => s.split(".").map(p => new TextDecoder().decode(Uint8Array.from(atob(p.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0)))).join("");
  function lightUrl() { let L = light(all()), s = JSON.stringify({ b: back(location.hash), L }); if (s.length > 3e5) { for (const k of Object.keys(L)) if (k.startsWith("r:")) delete L[k]; s = JSON.stringify({ b: back(location.hash), L }) } return NEW + "/#chuyen-nha=" + enc(s) }

  /* ---------- Trang mới: ghép vào dữ liệu đang có, không ghi đè cái mới hơn ---------- */
  // Web tự ghi cài đặt chữ mặc định ngay lần mở đầu tiên, nên giá trị này coi như chưa có gì
  const RS0 = JSON.stringify({ fs: 18, lh: 1.9, ff: "lora", bg: "", w: "m", dq: "" });
  const uni = (a, b) => JSON.stringify([...new Set([...(J(a, []) || []), ...(J(b, []) || [])])]);
  async function merge(p) {
    const L = {}; for (const [k, v] of Object.entries(p.L || {})) if (typeof v === "string" && k.length < 400 && !SKIP.test(k)) L[k] = v;
    const N = { doc: 0, theo: 0, da: 0, loi: 0 }, put = (k, v) => { try { localStorage.setItem(k, v); return true } catch (e) { N.loi++; return false } };
    const keys = Object.keys(L).filter(k => !/^kd_/.test(k)).sort((a, b) => a.length + L[a].length - b.length - L[b].length); // thứ nhỏ và quan trọng vào trước, phòng khi đầy bộ nhớ
    for (const k of keys) {
      const v = L[k], cur = k === "rs" && get(k) === RS0 ? null : get(k), prog = RX.at.test(k); if (prog || /^st:/.test(k)) N.doc++;
      if (/^t:(novel|manga):/.test(k) && L[k.slice(2)] != null) continue; // đi cùng chỗ đọc ở dòng dưới
      if (k === "favs") { put(k, uni(cur, v)); N.theo = (J(v, []) || []).length; continue }
      if (/^(r|str):/.test(k)) { put(k, uni(cur, v)); continue }
      if (cur == null) { if (put(k, v) && prog && L["t:" + k]) put("t:" + k, L["t:" + k]); continue }
      if (prog) { if (+(L["t:" + k] || 0) > +(get("t:" + k) || 0)) { put(k, v); put("t:" + k, L["t:" + k]) } continue }
      const a = J(cur), b = J(v); if (a && b && Number.isFinite(b.t) && Number.isFinite(a.t) && b.t > a.t) put(k, v);
    }
    await kho(L, p.D || {}, put, N).catch(() => { N.loi++ });
    return N;
  }
  // Tủ dự án dịch. Bên mới còn trống thì chép nguyên, đã có việc rồi thì thêm từng dự án vào tủ
  async function kho(L, D, put, N) {
    const arr = x => Array.isArray(x) ? x.filter(y => Array.isArray(y) && y.length === 2) : [], O = arr(D["kenrori-dich"]), pj = t => (J(t, []) || []).filter(x => x && x.id);
    const mine = await dbAll("kenrori-dich"), P = pj(get("kd_pjs")), Q = pj(L.kd_pjs), cu = O.find(x => x[0] === "bk")?.[1];
    for (const k of Object.keys(L)) if (/^kd_/.test(k) && !/^kd_(pjs?|set|gl|work)$/.test(k) && get(k) == null) put(k, L[k]);
    const blank = !get("kd_gl") && !get("kd_work") && !mine.length && P.every(x => !x.g && !x.t) && P.length < 2;
    if (Q.length || cu || L.kd_work || L.kd_gl) {
      if (blank) { await dbPut("kenrori-dich", O); for (const k of ["kd_pjs", "kd_pj", "kd_set", "kd_gl", "kd_work"]) if (L[k] != null) put(k, L[k]); N.da = Q.length || 1 }
      else { const add = Q.filter(x => !P.some(y => y.id === x.id)), W = [];
        for (const x of add) { const s = x.id === L.kd_pj ? { gl: L.kd_gl || "", st: J(L.kd_set, {}), BK: cu?.BK || null, CUR: cu?.CUR ?? -1, w: J(L.kd_work, null) } : O.find(y => y[0] === "pj:" + x.id)?.[1]; if (s) W.push(["pj:" + x.id, s]) }
        await dbPut("kenrori-dich", W); if (add.length) put("kd_pjs", JSON.stringify([...P, ...add])); N.da = add.length }
    }
    const tm = arr(D["kenrori-dich-tm"]).find(x => x[0] === "all")?.[1];
    if (Array.isArray(tm)) { const cur = (await dbAll("kenrori-dich-tm")).find(x => x[0] === "all")?.[1] || []; await dbPut("kenrori-dich-tm", [["all", [...new Map([...tm, ...cur])].slice(-4000)]]) }
  }

  /* ---------- Giao diện ---------- */
  function css() {
    if (document.getElementById("cn-css")) return; const s = document.createElement("style"); s.id = "cn-css"; s.textContent = `
#cnb{position:relative;z-index:2;display:flex;align-items:center;gap:4px 18px;margin:14px 24px;padding:0 20px 0 10px;border:1px solid #7d4fc4;border-radius:20px;background:#2a1259 url(img/cong-cu/dich-nen.webp) 0 30%/cover;color:#fff;overflow:hidden;isolation:isolate}#cnb::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,#1a0a3da6,#1a0a3de0 26%,#1a0a3dcc)}
#cnb[hidden],#cnb [hidden]{display:none!important}#cnb img{flex:none;align-self:end;width:138px;height:auto;margin:6px 0 -6px}#cnb .cnt{flex:1;min-width:0;padding:16px 0}#cnb h2{margin:0;font-size:1.22rem;line-height:1.35;color:#fff}#cnb p{margin:5px 0 0;max-width:62ch;color:#e6d8ff;font-size:.94rem;line-height:1.55}#cnb p a{color:#fff;font-weight:700;text-decoration:underline;text-underline-offset:3px}
#cnb .cna{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}#cnb .cna .btn{min-height:44px;border-radius:12px}#cnb .cna .btn:not(.pri){background:#ffffff24;color:#fff}#cnb .cna .btn:not(.pri):hover{background:#ffffff3d}
body.rdg #cnb,body.mrx #cnb{margin:0;border-width:0 0 1px;border-radius:0;padding:0 14px}body.rdg #cnb img,body.rdg #cnb .cnp{display:none}body.rdg #cnb .cnt{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px 14px;padding:8px 0}body.rdg #cnb h2{font-size:.95rem}body.rdg #cnb .cna{margin:0}body.mrx #cnb{display:none}
body:has(#cnb:not([hidden])):not(.rdg) .kk,body:has(#cnd) .kk{display:none}
#cnd{width:min(440px,calc(100vw - 32px));max-height:calc(100dvh - 32px);margin:auto;padding:0 24px 24px;border:1px solid var(--bd);border-radius:24px;background:var(--bg);color:var(--tx);text-align:center;overflow:auto}#cnd::backdrop{background:#12053599}#cnd img{display:block;width:190px;height:auto;margin:14px auto 0}#cnd h2{margin:6px 0 0;font-size:1.3rem;line-height:1.35}#cnd p{margin:8px 0 0;color:var(--mu);line-height:1.55}#cnd .cna{display:grid;gap:8px;margin-top:18px}#cnd .btn{min-height:48px;justify-content:center;border-radius:13px}
@media(max-width:600px){#cnb{align-items:flex-start;margin:10px 12px;padding:0 12px 0 2px;gap:4px 8px}#cnb img{width:98px}#cnb .cnt{padding:13px 0}#cnb h2{font-size:1.06rem}#cnb p{font-size:.87rem}#cnb .cna{gap:7px}#cnb .cna .btn{flex:1 1 auto;justify-content:center;padding-inline:9px;font-size:.92rem;white-space:nowrap}}`; document.head.appendChild(s);
  }
  const SEI = s => `<img src="img/seirin/seirin-${s}.webp" alt="" width="362" height="362">`;

  /* ---------- Trang cũ ---------- */
  function old() {
    if (window.K26?.cafe || document.getElementById("cnb")) return; // máy công cộng: không có gì để mang theo
    const force = /[?&]chuyen=1/.test(location.search), done = !!get(MARK); if (!force && Date.now() - +(get(LATER) || 0) < 864e5) return;
    css(); const b = E(`<section id="cnb" aria-label="Kenrori đổi địa chỉ">${SEI(done ? "happy" : "welcome")}<div class="cnt"><h2></h2><p class="cnp" role="status"></p><div class="cna"><button type="button" class="btn pri" data-a="go">Chuyển kèm dữ liệu</button><a class="btn" data-a="alt" hidden>Chỉ chuyển lịch sử đọc</a><button type="button" class="btn" data-a="later">Để sau</button></div></div></section>`);
    const q = s => b.querySelector(s), go = q('[data-a="go"]'), alt = q('[data-a="alt"]'), later = q('[data-a="later"]'), h = q("h2"), p = q("p"), img = q("img"), here = () => NEW + "/#" + back(location.hash);
    const say = (t, m, s) => { h.textContent = t; p.innerHTML = m; img.src = `img/seirin/seirin-${s}.webp` }, link = `<a href="${NEW}/">kenrori.pages.dev</a>`;
    const fin = () => { say("Đã mang dữ liệu sang nhà mới", `Từ giờ bạn đọc ở ${link} nhé. Dữ liệu ở trang này vẫn giữ nguyên.`, "happy"); go.hidden = false; go.disabled = false; go.textContent = "Mở trang mới"; go.onclick = () => { location.href = here() }; alt.hidden = true; later.textContent = "Đóng" };
    say("Kenrori đã chuyển nhà", `Địa chỉ mới là ${link}. Bấm nút dưới để mang theo chỗ đọc dở, truyện theo dõi và bản dịch. Tài khoản thì đăng nhập lại ở trang mới.`, "welcome");
    if (done) fin(); else go.onclick = () => {
      const w = window.open(`${NEW}/#chuyen-nha/${encodeURIComponent(back(location.hash))}`, "_blank"); let P = null, asked = false;
      const stuck = () => { say("Chưa nối được với trang mới", "Trình duyệt có thể đã chặn cửa sổ mới. Bạn thử lại, hoặc chỉ chuyển lịch sử đọc và truyện theo dõi. Cách này không mang theo bản dịch, khóa AI và truyện Sáng tác đang đọc.", "confused"); go.disabled = false; go.textContent = "Thử lại"; alt.hidden = false; alt.href = lightUrl() };
      removeEventListener("message", old.on); if (!w) return stuck();
      go.disabled = true; go.textContent = "Đang chuyển..."; say("Đang chuyển dữ liệu", "Trang mới vừa mở ở thẻ khác. Đừng đóng trang này cho đến khi xong.", "loading");
      const T = setTimeout(() => { if (!asked) stuck() }, 15000);
      old.on = async e => {
        if (e.origin !== NEW || e.source !== w || e.data?.tag !== TAG) return;
        if (e.data.ask) { asked = true; const d = await (P ??= pack()); try { w.postMessage({ tag: TAG, pack: d }, NEW) } catch (x) { stuck() } }
        if (e.data.ok) { clearTimeout(T); removeEventListener("message", old.on); try { localStorage.setItem(MARK, String(Date.now())) } catch (x) {} fin() }
      };
      addEventListener("message", old.on);
    };
    later.onclick = () => { try { localStorage.setItem(LATER, String(Date.now())) } catch (e) {} b.hidden = true };
    document.getElementById("top").before(b);
  }

  /* ---------- Trang mới ---------- */
  function fresh(hash) {
    css(); const m = /^#chuyen-nha=([\w.-]+)$/.exec(hash), src = window.opener; let to = "home", T = 0, busy = false;
    try { to = back(decodeURIComponent((/^#chuyen-nha\/(.*)$/.exec(hash) || [])[1] || "")) } catch (e) {}
    const d = E(`<dialog id="cnd" aria-labelledby="cndh">${SEI("loading")}<h2 id="cndh"></h2><p role="status"></p><div class="cna"></div></dialog>`), q = s => d.querySelector(s);
    const say = (s, t, p, B) => { q("img").src = `img/seirin/seirin-${s}.webp`; q("h2").textContent = t; q("p").textContent = p; q(".cna").replaceChildren(...B.map(([l, f, c]) => { const b = E(`<button type="button" class="btn ${c || ""}"></button>`, f); b.textContent = l; return b })); q(".cna button")?.focus() };
    const close = () => { clearInterval(T); removeEventListener("message", on); d.close(); d.remove() }, enter = () => { history.replaceState(null, "", location.pathname + location.search + "#" + to); location.reload() };
    const done = N => { const L = [N.doc && `${N.doc} truyện đang đọc`, N.theo && `${N.theo} truyện theo dõi`, N.da && `${N.da} dự án dịch`].filter(Boolean);
      say(N.loi ? "confused" : "celebrate", N.loi ? "Đã chuyển, nhưng thiếu một phần" : "Đã về nhà mới", (L.length ? `Đã nhận ${L.join(", ")}.` : "Không có lịch sử đọc nào cần chuyển, cài đặt đã được mang theo.") + (N.loi ? " Bộ nhớ trình duyệt không nhận hết, dữ liệu ở trang cũ vẫn còn nguyên." : " Bạn có tài khoản thì đăng nhập lại nhé."), [["Vào Kenrori", enter, "pri"]]) };
    const lost = () => say("confused", "Chưa nhận được dữ liệu", "Hãy quay lại thẻ của trang cũ rồi bấm Thử lại. Bạn vẫn dùng trang mới bình thường được.", [["Vào Kenrori", close, "pri"]]);
    async function on(e) {
      if (e.origin !== OLD || e.source !== src || e.data?.tag !== TAG || !e.data.pack || busy) return; busy = true; clearInterval(T);
      const N = await merge(e.data.pack).catch(() => null); if (!N) { busy = false; return lost() }
      src.postMessage({ tag: TAG, ok: 1 }, OLD); removeEventListener("message", on); done(N);
    }
    d.addEventListener("cancel", e => e.preventDefault()); document.body.appendChild(d); d.showModal();
    if (m) {
      let P = null; try { P = J(dec(m[1])) } catch (e) {} const L = light(P?.L), n = Object.keys(L).filter(k => RX.at.test(k)).length, f = (J(L.favs, []) || []).length; to = back(P?.b);
      if (!Object.keys(L).length) return lost();
      return say("welcome", "Nhận lịch sử đọc?", `Liên kết này mang theo ${n} truyện đang đọc và ${f} truyện theo dõi từ trang cũ. Chỉ nhận nếu chính bạn vừa bấm chuyển.`, [["Nhận", async () => done(await merge({ L })), "pri"], ["Bỏ qua", close]]);
    }
    if (!src) return lost();
    say("loading", "Đang chuyển dữ liệu", "Đang nhận chỗ đọc dở, truyện theo dõi và bản dịch từ trang cũ.", [["Bỏ qua", close]]);
    addEventListener("message", on); let n = 0; const ask = () => { if (busy) return; if (n++ > 50) { clearInterval(T); return lost() } try { src.postMessage({ tag: TAG, ask: 1 }, OLD) } catch (e) {} }; ask(); T = setInterval(ask, 400);
  }
  return { start(hash) { if (location.origin === OLD) old(); else if (hash) fresh(hash) }, OLD, NEW };
})();
