/* Đồng bộ Thư viện theo tài khoản: bộ theo dõi, chỗ đọc dở, chương đã đọc, dấu trang.
   Web vẫn đọc và ghi localStorage như trước; tệp này chỉ so rồi ghép với bản trên máy chủ (sql/dong-bo-thu-vien.sql).
   Mỗi máy nhớ "bản lần trước" của từng bộ (lbs.b). So ba bên: lần trước, trên máy, trên tài khoản. Bên nào đổi thì lấy bên đó,
   cả hai cùng đổi thì ghép, nên bỏ theo dõi hay xóa lịch sử ở máy này không bị máy kia đưa trở lại.
   Dùng chung ls, DATA, favs, esc, $, toast... của js/app.js. */
(() => {
  "use strict";
  const KEY = "lbs", ID = /^(?:(novel|manga):[a-z0-9-]{1,200}|st:[0-9a-f-]{36})$/, MAXR = 1200;
  const J = (t, d = null) => { try { return JSON.parse(t) ?? d } catch (e) { return d } };
  const raw = { get: k => { try { return localStorage.getItem(k) } catch (e) { return null } }, set: (k, v) => { try { localStorage.setItem(k, v); return true } catch (e) { return false } }, del: k => { try { localStorage.removeItem(k) } catch (e) {} } };
  const same = (a, b) => canon(a) === canon(b);
  const canon = x => x === undefined ? "" : JSON.stringify(x, (k, v) => v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().filter(i => v[i] !== undefined).map(i => [i, v[i]])) : v);
  const cap = t => { t = +t || 0; return t > Date.now() + 864e5 ? 0 : t }; // máy chạy sai giờ không được thắng mãi
  // Cắt theo ký tự, bỏ nửa emoji và ký tự rỗng vì Postgres không nhận
  const tx = (x, n) => Array.from(String(x ?? "")).slice(0, n).filter(c => c !== "\0" && !/^[\uD800-\uDFFF]$/.test(c)).join("");

  /* ---------- Một bộ trong Thư viện, dạng gửi đi ----------
     f: đang theo dõi (1)   p: {l: chương đang đọc, t: lúc đọc, d: thông tin truyện Sáng tác}   r: chương đã đọc
     s: số chương đã biết (để báo chương mới)   b: chỗ đọc tự nhớ   m: dấu trang tự đặt   i: thông tin truyện Sáng tác đang theo dõi */
  const pack = L => { L = [...new Set(L)].sort((a, b) => a - b); const o = []; for (let i = 0; i < L.length;) { let j = i; while (L[j + 1] === L[j] + 1) j++; o.push(i === j ? L[i] : L[i] + "-" + L[j]); i = j + 1 } return o.join(",") };
  const unpack = s => { const o = []; for (const x of String(s || "").split(",")) { const m = /^(\d{1,5})(?:-(\d{1,5}))?$/.exec(x); if (!m) continue; const b = Math.min(+(m[2] ?? m[1]), 20000); for (let i = +m[1]; i <= b; i++) o.push(i) } return o };
  const ints = t => { const a = J(t); return Array.isArray(a) ? a.filter(x => Number.isInteger(x) && x >= 0 && x < 20000) : [] };
  const strs = t => { const a = J(t); return Array.isArray(a) ? [...new Set(a.filter(x => typeof x === "string" && /^[\w-]{1,60}$/.test(x)))].slice(-MAXR) : [] };
  const keysOf = k => { const st = k.startsWith("st:"), id = k.slice(k.indexOf(":") + 1), bk = (st ? "st" : k.slice(0, k.indexOf(":"))) + "/" + id;
    return st ? { l: "st:" + id, r: "str:" + id, d: "stl:" + id, i: "stm:" + id, b: "bm:" + bk, m: "bmm:" + bk } : { l: k, t: "t:" + k, r: "r:" + k, s: "seen:" + k, b: "bm:" + bk, m: "bmm:" + bk } };
  const mark = (t, m) => { const x = J(t); if (!x || x.c == null || !Number.isFinite(+x.p)) return; const o = { c: tx(x.c, 60), p: +x.p, n: +x.n || 0, t: cap(x.t) }; if (m) { o.title = tx(x.title, 300); o.href = tx(x.href, 400) } return o };
  function read(k, F) { // đọc một bộ từ localStorage
    const K = keysOf(k), st = k.startsWith("st:"), o = {}; if (F.has(k)) o.f = 1;
    const l = raw.get(K.l), d = st ? J(raw.get(K.d)) : null;
    if (st ? l || d : /^\d{1,5}$/.test(l || "")) o.p = st ? { l: l || undefined, t: cap(d?.at), d: d ? { t: tx(d.t, 300), c: tx(d.c, 500), a: tx(d.a, 100), ch: tx(d.ch, 400), n: +d.n || 0 } : undefined } : { l: +l, t: cap(raw.get(K.t)) };
    const r = st ? strs(raw.get(K.r)) : pack(ints(raw.get(K.r))); if (r.length) o.r = r;
    if (o.f && !st && /^\d{1,6}$/.test(raw.get(K.s) || "")) o.s = +raw.get(K.s);
    const b = mark(raw.get(K.b)), m = mark(raw.get(K.m), true); if (b) o.b = b; if (m) o.m = m;
    if (o.f && st) { const i = J(raw.get(K.i)); if (i) o.i = { t: tx(i.t, 300), c: tx(i.c, 500), a: tx(i.a, 100), n: +i.n || 0, s: +i.s || 0 } }
    return J(canon(o), {});
  }
  function write(k, o, F) { // ghi một bộ vào localStorage, F là danh sách theo dõi đang sửa
    const K = keysOf(k), st = k.startsWith("st:"), put = (key, v) => v == null ? raw.del(key) : raw.set(key, typeof v === "string" ? v : JSON.stringify(v));
    o.f ? F.add(k) : F.delete(k); put(K.l, o.p?.l == null ? null : String(o.p.l));
    if (st) put(K.d, o.p?.d ? { ...o.p.d, at: o.p.t } : null); else put(K.t, o.p ? String(o.p.t || 0) : null);
    put(K.r, o.r?.length ? (st ? o.r : unpack(o.r)) : null); put(K.b, o.b || null); put(K.m, o.m || null);
    if (st) { const old = J(raw.get(K.i)) || {}; put(K.i, o.f && o.i ? { u: "", l: "", ...old, ...o.i } : null) } else put(K.s, o.f && o.s != null ? String(o.s) : null);
  }
  const follow = () => new Set((J(raw.get("favs"), []) || []).filter(x => typeof x === "string"));
  function local() { // mọi bộ đang có gì đó trên máy
    const F = follow(), ids = new Set([...F].filter(x => ID.test(x))), o = {};
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); let m;
      if (ID.test(k)) ids.add(k); else if ((m = /^(?:t|r):((?:novel|manga):.+)$/.exec(k)) && ID.test(m[1])) ids.add(m[1]);
      else if ((m = /^(?:str|stl):(.+)$/.exec(k)) && ID.test("st:" + m[1])) ids.add("st:" + m[1]);
      else if ((m = /^bmm?:(novel|manga|st)\/(.+)$/.exec(k)) && ID.test(m[1] + ":" + m[2])) ids.add(m[1] + ":" + m[2]) }
    for (const k of ids) { const v = read(k, F); if (Object.keys(v).length) o[k] = v }
    return o;
  }

  /* ---------- Ghép ba bên ---------- */
  const three = (B, L, R, both) => same(L, B) ? R : same(R, B) || same(L, R) ? L : both(L, R);
  const newer = (a, b) => !a ? b : !b ? a : (a.t || 0) >= (b.t || 0) ? a : b; // bên còn đọc tiếp thắng bên vừa xóa
  function merge(k, B, L, R) {
    B ||= {}; L ||= {}; R ||= {}; const st = k.startsWith("st:"), o = {}, put = (n, v) => { if (v !== undefined && v !== null) o[n] = v };
    put("f", three(B.f, L.f, R.f, () => 1)); put("p", three(B.p, L.p, R.p, newer)); put("b", three(B.b, L.b, R.b, newer)); put("m", three(B.m, L.m, R.m, newer));
    const set = x => new Set(st ? x || [] : unpack(x)), b = set(B.r), l = set(L.r), r = set(R.r);
    for (const x of l) if (!b.has(x)) r.add(x); for (const x of b) if (!l.has(x)) r.delete(x);
    if (r.size) o.r = st ? [...r].slice(-MAXR) : pack([...r]);
    if (o.f) { if (st) put("i", three(B.i, L.i, R.i, (a, c) => !a || !c ? a || c : { ...(a.n >= c.n ? a : c), s: Math.max(a.s, c.s) }) || L.i || R.i); else put("s", three(B.s, L.s, R.s, (a, c) => Math.max(a ?? 0, c ?? 0)) ?? L.s ?? R.s) }
    return J(canon(o), {});
  }

  /* ---------- Trạng thái ---------- */
  let me = null, S = "off", when = 0, err = "", timer = 0, due = 0, busy = null, again = false, none = false;
  const cafe = () => !!window.K26?.cafe, off = () => raw.get("lbs_off") === "1";
  const load = () => { const s = J(raw.get(KEY)); return s && s.u && s.b ? s : { u: "", rev: 0, b: {} } };
  const can = () => !!me && !cafe() && !off() && !none;

  // Máy này đang giữ Thư viện của người khác: cất đi, lấy lại Thư viện đã cất của người vừa đăng nhập
  function swap(st) {
    const F = follow(), cur = local(); raw.set("lbs:" + st.u, JSON.stringify({ rev: st.rev, b: st.b, L: cur }));
    for (const k of Object.keys(cur)) write(k, {}, F);
    const old = J(raw.get("lbs:" + me.id)), n = { u: me.id, rev: old?.rev || 0, b: old?.b || {} };
    for (const [k, v] of Object.entries(old?.L || {})) if (ID.test(k)) write(k, v, F);
    raw.set("favs", JSON.stringify([...F])); raw.del("lbs:" + me.id); return n;
  }

  async function round(sb, uid) {
    let st = load(), touched = new Set(); if (st.u && st.u !== uid) { st = swap(st); touched.add("*") } st.u = uid;
    for (let i = 0; i < 40; i++) {
      const L = local(), dirty = [...new Set([...Object.keys(L), ...Object.keys(st.b)])].filter(k => !same(L[k] || {}, st.b[k]?.[1] || {}));
      if (i && !dirty.length) break;
      const send = []; let size = 0; for (const k of dirty) { const x = { k, v: L[k] || {}, b: st.b[k]?.[0] || 0 }; size += canon(x).length; if (send.length && (send.length >= 150 || size > 4e5)) break; send.push(x) }
      const { data: D, error } = await sb.rpc("library_sync", { since: st.rev, items: send }); if (error) throw error;
      if (!me || me.id !== uid) return touched; // đăng xuất giữa chừng
      if (D.rev < st.rev) { st = { u: uid, rev: 0, b: {} }; continue } // máy chủ vừa khôi phục bản cũ hơn: so lại từ đầu, không mất gì trên máy
      const bad = new Set(D.bad), got = new Map(D.rows.map(x => [x.k, x])), top = D.rev;
      for (const x of send) if (!bad.has(x.k)) st.b[x.k] = [top, x.v]; else if (!got.has(x.k)) delete st.b[x.k];
      const F = follow(), now = local(); let ch = false;
      for (const [k, x] of got) { if (!ID.test(k)) continue; const M = merge(k, st.b[k]?.[1], now[k], x.v); st.b[k] = [x.rev, x.v]; if (!same(M, now[k] || {})) { write(k, M, F); touched.add(k); ch = true } }
      if (ch) raw.set("favs", JSON.stringify([...F]));
      st.rev = top; if (!raw.set(KEY, JSON.stringify(st))) throw new Error("Bộ nhớ trình duyệt đã đầy nên không đồng bộ được.");
    }
    return touched;
  }
  async function sync() {
    if (!can()) return; if (busy) { again = true; return busy }
    clearTimeout(timer); timer = due = 0; const uid = me.id; if (S !== "ok") state("run");
    busy = (async () => {
      try {
        const sb = await ST.client(), go = () => round(sb, uid), ch = await (navigator.locks ? navigator.locks.request("kenrori-thu-vien", go) : go());
        when = Date.now(); state("ok"); if (ch.size) paint(ch);
      } catch (e) {
        if (e?.code === "PGRST202" || /could not find the function|schema cache/i.test(e?.message || "")) { none = true; state("none") }
        else { err = /failed to fetch|networkerror|load failed/i.test(e?.message || "") || !navigator.onLine ? "mất kết nối" : e?.message || "lỗi không rõ"; state("err"); plan(6e4) }
      } finally { busy = null; if (again) { again = false; plan(2e3) } }
    })();
    return busy;
  }
  function plan(ms) { const t = Date.now() + ms; if (!can() || timer && due <= t) return; clearTimeout(timer); due = t; timer = setTimeout(sync, ms) }
  // js/app.js gọi mỗi khi ghi localStorage. Chỗ cuộn đổi liên tục nên gom lâu hơn
  const HOT = /^(?:favs$|(?:novel|manga|st|r|str|stl|seen|bmm):)/;
  ls.onw = k => { if (me) HOT.test(k) ? plan(3e3) : /^(?:bm|t|stm):/.test(k) && plan(45e3) };

  /* ---------- Hiển thị ---------- */
  const name = () => esc(ST.prof?.()?.display_name || "của bạn");
  const ago1 = () => { const m = Math.floor((Date.now() - when) / 6e4); return !when ? "" : m < 1 ? "vừa xong" : m < 60 ? m + " phút trước" : Math.floor(m / 60) + " giờ trước" };
  function note() {
    if (!window.ST || !ST.acct() || none) return "Thư viện lưu trên trình duyệt này, không cần tài khoản. Xóa dữ liệu trình duyệt hoặc đổi máy thì thư viện sẽ trống.";
    if (cafe()) return "Bạn đang dùng chế độ máy công cộng nên Thư viện không đồng bộ, để không lưu lại trên máy này.";
    if (!me) return `Thư viện đang lưu trên trình duyệt này. <a class="al" href="#viet/dang-nhap">Đăng nhập</a> để dùng chung với điện thoại và máy tính khác.`;
    if (off()) return `Đồng bộ đang tắt, Thư viện chỉ lưu trên trình duyệt này. <button type="button" class="lnk" onclick="KLIB.toggle(true)">Bật đồng bộ</button>`;
    if (S === "err") return `Chưa đồng bộ được (${esc(err)}). Thư viện trên máy vẫn đủ, web sẽ tự thử lại. <button type="button" class="lnk" onclick="KLIB.sync()">Thử ngay</button>`;
    return S === "ok" ? `Đang đồng bộ theo tài khoản ${name()}, cập nhật ${ago1()}. <button type="button" class="lnk" onclick="KLIB.sync()">Đồng bộ ngay</button>` : "Đang đồng bộ Thư viện theo tài khoản...";
  }
  function state(s) { S = s; document.querySelectorAll("[data-lbs]").forEach(e => { e.innerHTML = note() }) }
  // Có thay đổi từ máy khác: vẽ lại đúng phần Thư viện, không kéo người đọc về đầu trang
  function paint(ch) {
    navBadge(); const h = location.hash.slice(1), y = scrollY, any = ch.has("*");
    if (h === "library" || h === "fav") { app.innerHTML = P.library(); libInit(); if (window.ST && stFavs().length) ST.libRefresh(); scrollTo(0, y) }
    else if (!h || h === "home") { const b = $("#hlib"); if (b) { const t = b.getBoundingClientRect(), H = t.height; b.innerHTML = libSec(reading(), follows()); shArrows(); if (t.top < 0) scrollTo({ top: y + b.getBoundingClientRect().height - H, behavior: "instant" }) } }
    else { const m = /^(novel|manga)\/([a-z0-9-]+)$/.exec(h); if (m && (any || ch.has(m[1] + ":" + m[2])) && y < 80 && $("#fvb")) route() }
  }
  window.KLIB = {
    note, sync: () => { if (S !== "run") state("run"); return sync() }, on: () => !off(), live: can, show: () => !!(window.ST && ST.acct() && !none), merge, pack, unpack,
    me(u) { const id = u?.id || null; if (id === (me?.id || null)) return; me = u || null; clearTimeout(timer); timer = due = 0; S = "off"; state(S); if (can()) sync() },
    toggle(on) { on ? raw.del("lbs_off") : raw.set("lbs_off", "1"); clearTimeout(timer); timer = due = 0; state("off"); if (on) sync(); toast(on ? "Đã bật đồng bộ Thư viện" : "Đã tắt đồng bộ trên máy này") },
  };
  document.addEventListener("visibilitychange", () => { if (!can()) return; if (document.visibilityState === "hidden") { if (timer) sync() } else if (Date.now() - when > 6e4) sync() });
  addEventListener("online", () => plan(1e3));
  if (window.ST?.me?.()) KLIB.me(ST.me());
})();
