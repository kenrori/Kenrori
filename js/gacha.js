/* Kenrori: Gacha. Quay waifu bằng Linh Thạch hoặc lượt miễn phí, bộ sưu tập, bảng xếp hạng, nhân vật yêu thích trên hồ sơ.
   Chạy độc lập với Tu luyện: trang riêng #gacha, tự đếm chương đã đọc, chỉ cần tài khoản (js/sangtac.js) và các hàm gc_* trên Supabase (suu-tam.sql). */
(() => {
  const $ = s => document.querySelector(s), app = document.getElementById("app");
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const n0 = v => (+v || 0).toLocaleString("vi-VN");
  const okImg = u => /^https:\/\/[^\s"'<>]+$/.test(String(u || ""));
  const RN = ["N", "R", "SR", "SSR", "UR"], GN = { f: "Waifu", m: "Husbando", x: "Khác" };
  const RM = matchMedia("(prefers-reduced-motion: reduce)");
  // Đá Linh Thạch: tự mang gradient riêng để hiện đúng màu cả khi Tu luyện tắt
  const STONE = '<svg class="kst" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="kgcst" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#c4fcff"/><stop offset=".45" stop-color="#7a8cff"/><stop offset="1" stop-color="#c25cff"/></linearGradient></defs><path d="M12 1.5 19.5 7.5 17 20 12 22.5 7 20 4.5 7.5z" fill="url(#kgcst)"/><path d="M12 1.5 9 7.5h6z" fill="#ffffff66"/><path d="M4.5 7.5h15M12 1.5 9 7.5l3 15 3-15z" fill="none" stroke="#ffffffa8" stroke-width=".8" stroke-linejoin="round"/></svg>';
  let sb = null;
  // Mảnh nhân vật: viên pha lê hồng tím, khác viên Linh Thạch xanh
  const SHARD = '<svg class="kgsd" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="kgcsd" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#ffe6f7"/><stop offset=".5" stop-color="#ff7ad9"/><stop offset="1" stop-color="#8f5cff"/></linearGradient></defs><path d="M9.5 1.8 15.6 4.6 18.6 12.4 13.6 22.2 6.8 16.4 5.6 7.6z" fill="url(#kgcsd)"/><path d="M9.5 1.8 11.4 11 5.6 7.6M11.4 11 15.6 4.6M11.4 11 18.6 12.4M11.4 11 13.6 22.2M11.4 11 6.8 16.4" fill="none" stroke="#ffffffb0" stroke-width=".75" stroke-linejoin="round"/><path d="M9.5 1.8 11.4 11 5.6 7.6z" fill="#ffffff55"/></svg>';
  const K = {
    me: () => (window.ST && ST.me && ST.me()) || null,
    rpc: async (fn, a) => { if (!sb) sb = await ST.client(); const r = await sb.rpc(fn, a || {}); if (r.error) throw r.error; return r.data },
    cur: () => (window.KGP && KGP.state && KGP.state() && KGP.state().cfg && KGP.state().cfg.currency) || "Linh Thạch",
    STONE, nav: () => "",
    toast: t => (window.toast ? toast(t) : alert(t)),
    refresh: () => { if (window.KGP && KGP.refresh) KGP.refresh() },
    gate: () => `<section class="sec gcgate"><h2>Gacha</h2><p>Đăng nhập để quay waifu bằng Linh Thạch hoặc lượt miễn phí (mỗi ngày và khi đọc truyện), xây bộ sưu tập và đặt nhân vật yêu thích lên hồ sơ.</p><div class="acts"><a class="btn pri" href="#viet/dang-nhap">Đăng nhập</a><a class="btn" href="#viet/dang-ky">Tạo tài khoản</a></div></section>`
  };
  const acctOn = () => { try { return !!(window.ST && ST.acct && ST.acct()) } catch (e) { return false } };
  let ME = null, FAV = null, F = { g: "", r: 0, q: "", view: "mine", sort: "r", ser: "", ssort: "mine" }; const WMAX = 30;
  const rpc = (fn, a) => K.rpc(fn, a);
  const err = e => { const m = String((e && (e.message || e.error_description)) || e || ""); return /gc_[a-z_]+|schema cache|does not exist|404/i.test(m) ? "Máy chủ chưa có hệ thống Gacha. Chủ web cần chạy file suu-tam.sql trong Supabase." : m || "Có lỗi xảy ra, hãy thử lại." };
  const stars = n => `<span class="gcs" aria-label="${n} sao">${"★".repeat(Math.min(n, 6))}</span>`;
  const WO = () => true; // Kenrori Gacha chỉ có nhân vật nữ
  const rn = r => (ME && ME.cfg && ME.cfg.names && ME.cfg.names[r - 1]) || RN[r - 1];
  // Nhãn trên thẻ: nhân vật Thần thoại có nhãn riêng thay cho độ hiếm
  const rl = c => c && c.m ? "Thần thoại" : rn(c.r);
  // Biệt danh người sở hữu đặt: emoji + biệt danh, luôn kèm tên thật ở chỗ khác
  const EMOJIS = "💖 💕 💘 💝 🌸 🌹 🌺 🌙 ⭐ 🌟 ✨ 🔥 ❄️ ⚡ 🌈 🍀 🍓 🍰 🍵 🎀 👑 💎 🗡️ 🛡️ 🏹 🔮 📖 🎵 🎮 🐱 🐰 🦊 🐉 🦋 🐧 🌊 ☀️ 🍁 🌻 🕊️ 😊 😎 🥰 😈 😇 🤍 🖤 💜".split(" ");
  const nkTxt = c => c && (c.nick || c.emo) ? `${c.emo ? esc(c.emo) + " " : ""}${esc(c.nick || "")}`.trim() : "";
  // Tỉ lệ Thần thoại (%) viết dễ hiểu: 0,02% (1/5.000)
  const myRate = v => { v = +v || 0; return v > 0 ? `${v.toLocaleString("vi-VN", { maximumFractionDigits: 4 })}% (1/${n0(Math.round(100 / v))})` : "0%" };
  // Thẻ nhân vật: khung kim loại theo độ hiếm, tên nằm trong thẻ, ánh holo cho SSR và UR
  // Căn khung ảnh do quản trị viên đặt (theo từng ảnh): vị trí, phóng to, hoặc hiện trọn ảnh trên nền mờ
  const frOf = c => (c && c.fr && c.img && c.fr[c.img]) || null;
  const imgSt = c => { const f = frOf(c); return f ? `object-position:${+f.x}% ${+f.y}%;--z:${+f.z || 1};transform-origin:${+f.x}% ${+f.y}%${f.f === "fit" ? ";object-fit:contain" : ""}` : "" };
  const gin = c => { const f = frOf(c); return f && f.f === "fit" ? `<span class="gcin gcfit" style="--bg:url('${esc(c.img).replace(/'/g, "%27")}')">` : '<span class="gcin">' };
  const ROM = ["", "I", "II", "III"];
  const tierB = t => t > 0 ? `<em class="gcti t${t}" title="Bậc ${ROM[t]}">${ROM[t]}</em>` : "";
  const tierFx = t => t > 0 ? '<i class="gctx" aria-hidden="true"></i>' : "";
  const card = (c, o = {}) => `<button type="button" class="gcc r${c.r}${c.m ? " my" : ""}${o.lock ? " lock" : ""}${o.lock && o.buy ? " buy" : ""}${o.fav ? " fav" : ""}${!o.lock && c.tier > 0 ? " tr" + Math.min(3, c.tier) : ""}" data-gc="${c.id}" aria-label="${esc(c.name)}, ${esc(rl(c))}${o.lock ? ", chưa có" : ""}${o.lock && o.buy ? ", đủ mảnh để đổi" : ""}${c.stars ? `, ${c.stars} sao` : ""}"><span class="gcim">${gin(c)}${okImg(c.img) ? `<img src="${esc(c.img)}" alt="" loading="lazy" referrerpolicy="no-referrer" style="${imgSt(c)}">` : ""}${c.r >= 4 && !o.lock ? '<i class="gcho" aria-hidden="true"></i>' : ""}${c.m && !o.lock ? '<i class="gcmyx" aria-hidden="true"></i>' : ""}${o.lock ? "" : tierFx(c.tier)}${o.lock && o.buy ? `<em class="gcbyb">${SHARD}Đủ mảnh đổi</em>` : ""}${o.lock ? '<i class="gclk" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></i>' : ""}<em class="gcr${c.m ? " my" : ""}">${esc(rl(c))}</em>${o.fav ? '<em class="gcfv" title="Nhân vật yêu thích">♥</em>' : c.wish ? '<em class="gcwi" title="Trong Wishlist">♡</em>' : ""}<span class="gcft">${c.stars || c.tier ? `<span class="gcsr">${c.stars ? stars(c.stars) : ""}${o.lock ? "" : tierB(c.tier)}</span>` : ""}${!o.lock && nkTxt(c) ? `<span class="gcn gcnk" title="${esc((c.nick || "") + " (" + c.name + ")")}">${nkTxt(c)}</span><span class="gcse">${esc(c.name)}</span>` : `<span class="gcn" title="${esc(c.name)}">${esc(c.name)}</span>`}</span></span></span></button>`;
  // Tạm khóa quay (quản trị viên đang sửa): ẩn tab Quay, vẫn xem được bộ sưu tập, lịch sử, xếp hạng
  const OFF = () => !!(ME && ME.cfg && ME.cfg.on === false);
  // Chỉ hiện khi máy chủ đã có mảnh và thành tựu (gc_me trả về shards, ach_n), để web không lỗi khi SQL chưa chạy
  const SHON = () => !!(ME && ME.cfg && ME.cfg.shard_on !== false && ME.shards != null), ACHON = () => !!(ME && ME.cfg && ME.cfg.ach_on !== false && ME.ach_n != null);
  // Pha lê rơi khi quay: 4 màu, càng hiếm càng nhiều mảnh
  const GEMN = ["Pha lê lam", "Pha lê lục", "Pha lê tím", "Pha lê vàng"], GEMC = [["#d6f0ff", "#5ab4ff", "#2a5bd8"], ["#dcffe9", "#3fd68a", "#14805a"], ["#f1e0ff", "#b26bff", "#6a2bd1"], ["#fff6cf", "#ffcc33", "#d27a00"]];
  const gemSvg = t => { const [a, b, d] = GEMC[Math.min(3, Math.max(0, t - 1))], id = "gcg" + (++gemSvg.n);
    return `<svg viewBox="0 0 64 72" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".45" stop-color="${b}"/><stop offset="1" stop-color="${d}"/></linearGradient></defs><path d="M32 2 54 20 47 58 32 70 17 58 10 20z" fill="url(#${id})"/><path d="M32 2 25 20h14zM10 20h44M25 20l7 50 7-50M10 20l15 0-8 38M54 20H39l8 38" fill="none" stroke="#ffffffb5" stroke-width="1.4" stroke-linejoin="round"/><path d="M32 2 25 20 10 20z" fill="#ffffff70"/><path d="M47 58 39 20 54 20z" fill="#00000022"/></svg>` };
  gemSvg.n = 0;
  const WB = () => Math.max(0, +(ME && ME.cfg && ME.cfg.wish_boost) || 0);
  const sCost = r => SHON() ? Math.max(0, +((ME.cfg.shard_cost || [])[r - 1]) || 0) : 0;
  const canAfford = x => !!(x && x.lock && !x.m && SHON() && sCost(x.r) > 0 && +ME.shards >= sCost(x.r));
  // Có thể đổi được bao nhiêu nhân vật mỗi độ hiếm với số mảnh hiện có
  const buyHead = () => { const n = buyN(), any = n.some(x => x > 0);
    return `<div class="gcbh"><span class="gcbhi" aria-hidden="true">${SHARD}</span><div class="gcbhx"><b>Bạn có ${n0(ME.shards)} mảnh${any ? "" : ", chưa đủ đổi nhân vật nào"}</b><span>Bấm vào nhân vật chưa có, rồi bấm <b>Đổi mảnh lấy nhân vật này</b>. Thẻ có nhãn <em>Đủ mảnh đổi</em> là đổi được ngay. Thần thoại không đổi bằng mảnh.</span>
<div class="gcbhr" role="group" aria-label="Giá đổi theo độ hiếm, bấm để lọc">${RN.map((_, i) => sCost(i + 1) > 0 ? `<button type="button" data-br="${i + 1}" aria-pressed="${F.r === i + 1}" class="${n[i] > 0 ? "ok" : ""}"><em class="gcr r${i + 1}">${esc(rn(i + 1))}</em>${SHARD}${n0(sCost(i + 1))}<small>${n[i] > 0 ? `đổi được ${n0(n[i])}` : `thiếu ${n0(sCost(i + 1) - (+ME.shards || 0))}`}</small></button>` : "").join("")}</div></div></div>` };
  // Sau khi đổi mảnh: cập nhật thẻ vừa đổi, nhãn "Đủ mảnh đổi" và phần đầu mục Đổi mảnh mà không tải lại trang
  function afterBuy(nc) { const g = $("#gc_g"); if (!g) return;
    const el = g.querySelector(`.gcc[data-gc="${nc.id}"]`); if (el) { if (F.view === "buy") el.remove(); else el.outerHTML = card(nc, { fav: nc.id === FAV }) }
    g.querySelectorAll(".gcc.lock").forEach(e => { const r = +((e.className.match(/\br(\d)\b/) || [])[1] || 0), ok = canAfford({ lock: true, m: e.classList.contains("my"), r }), bd = e.querySelector(".gcbyb");
      e.classList.toggle("buy", ok); if (!ok && bd) bd.remove(); else if (ok && !bd) e.querySelector(".gclk")?.insertAdjacentHTML("beforebegin", `<em class="gcbyb">${SHARD}Đủ mảnh đổi</em>`) });
    const bh = $("#gcb .gcbh"); if (bh) { const t = document.createElement("div"); t.innerHTML = buyHead(); bh.replaceChildren(...t.firstElementChild.childNodes) } }
  const buyN = () => RN.map((_, i) => { const k = sCost(i + 1); return k > 0 ? Math.floor((+ME.shards || 0) / k) : 0 });
  const offNote = () => OFF() ? `<p class="gcoff" role="status"><b>Quay gacha đang tạm khóa.</b> ${esc((ME.cfg.off_msg || "").trim() || "Quản trị viên đang sửa, bạn quay lại sau nhé.")} Bạn vẫn xem được bộ sưu tập của mình.</p>` : "";
  const tabs = cur => offNote() + `<div class="gctb" role="tablist" aria-label="Gacha">${[["", "Quay"], ["bo-suu-tap", "Bộ sưu tập"], ["thanh-tuu", "Thành tựu"], ["lich-su", "Lịch sử"], ["xep-hang", "Xếp hạng"]].filter(([h]) => (h || !OFF()) && (h !== "thanh-tuu" || ACHON())).map(([h, l]) => `<a role="tab" href="#gacha${h ? "/" + h : ""}"${h === cur ? ' class="on" aria-selected="true"' : ' aria-selected="false"'}>${l}${h === "thanh-tuu" && ME.ach_n > 0 ? `<em class="gcbd2" aria-label="${ME.ach_n} phần thưởng chờ nhận">${ME.ach_n > 99 ? "99+" : ME.ach_n}</em>` : ""}</a>`).join("")}</div>`;
  const shell = (cur, body) => { app.innerHTML = K.nav("suu-tam") + `<section class="sec gcp"><div class="gchd"><h2>Gacha</h2>${ME ? `<span class="gcbals">${SHON() ? `<span class="gcbal sd" title="Mảnh nhân vật">${SHARD}<b>${n0(ME.shards)}</b></span>` : ""}<span class="gcbal" title="${esc(K.cur())}">${K.STONE}<b>${n0(ME.stones)}</b></span></span>` : ""}</div>${tabs(cur)}<div id="gcb">${body}</div></section>` };
  const price = (n, free, c) => { const cur = `${K.STONE}<b>${n0(n)}</b>`; return free ? `<span class="gcpr">${free} lượt miễn phí${n ? ` + ${cur}` : ""}</span>` : `<span class="gcpr">${cur}</span>` };
  const back = r => `<span class="gcbk r${r}" aria-hidden="true"><span class="gcbkm"><svg viewBox="0 0 48 48"><path d="M24 3 41 13v22L24 45 7 35V13z"/><path d="M24 11 34 17v14l-10 6-10-6V17z"/><path d="M19 16v16M19 24l9-8M22 22l7 10"/></svg></span></span>`;

  /* ---------- Trang Quay ---------- */
  // Ba nhân vật nổi bật trên sân khấu: máy chủ chọn ngẫu nhiên trong nhóm hiếm nhất (không tải cả kho về máy)
  let FEAT = null, MY = null;
  const feature = () => FEAT;
  // Khu Thần thoại: ai cũng xem được nhân vật, tỉ lệ, tình trạng mở quay và những người đã sở hữu
  const avaS = (u, nm) => okImg(u) ? `<img src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<b>${esc((nm || "?").trim().charAt(0).toUpperCase() || "?")}</b>`;
  const mythHtml = () => { const L = (MY && MY.items) || []; if (!L.length) return "";
    return `<section class="gcmyp" aria-labelledby="gcmyh"><i class="gcmyaur" aria-hidden="true"></i><div class="gcmyhd"><h3 id="gcmyh">Thần thoại</h3><p>Mỗi lượt quay có <b>${myRate(MY.rate)}</b> cơ hội ra một nhân vật Thần thoại bạn chưa có. Không có bảo hiểm, không đổi bằng mảnh, không vào Wishlist: chỉ có được nhờ may mắn. Mỗi người chỉ sở hữu mỗi nhân vật một lần.</p></div>
<div class="gcmyl">${L.map(c => { const O = c.owners || [], first = O[0];
      return `<div class="gcmyi${c.on ? "" : " off"}"><span class="gcmyc">${card(c)}</span><div class="gcmyt"><span class="gcmyst${c.on ? " on" : ""}">${c.on ? "Đang mở quay" : "Tạm ngừng quay"}</span><b>${esc(c.name)}</b>${c.series ? `<small>${esc(c.series)}</small>` : ""}
<p class="gcmyn">${c.n ? `<b>${n0(c.n)}</b> người đã sở hữu` : "Chưa ai sở hữu. Người đầu tiên sẽ được ghi tên ở đây."}${c.mine ? '<em class="gcmym">Bạn đã có</em>' : ""}</p>
${O.length ? `<ol class="gcmyo">${O.slice(0, 8).map((u, i) => `<li title="${esc(u.name || "Một người chơi")}, ${new Date(u.at).toLocaleDateString("vi-VN")}"><span class="gcmya">${avaS(u.avatar, u.name)}</span>${i === 0 ? `<span class="gcmyf">Người đầu tiên: <b>${esc(u.name || "Một người chơi")}</b>, ${new Date(u.at).toLocaleDateString("vi-VN")}</span>` : ""}</li>`).join("")}${c.n > 8 ? `<li class="gcmymore">+${n0(c.n - 8)}</li>` : ""}</ol>` : ""}</div></div>` }).join("")}</div></section>` };
  const stage = () => { const F = feature();
    return `<div class="gcsh" aria-hidden="true"><i class="gcry"></i>${F && F.length ? F.map((c, i) => `<span class="gcfx f${i}${F.length === 1 ? " solo" : ""}">${card(c)}</span>`).join("") : [0, 1, 2].map(i => `<span class="gcfx f${i}">${back(3 + i % 3)}</span>`).join("")}</div>` };
  function pRoll() {
    const c = ME.cfg, free = ME.free, pu = +c.pity_ur || 90, pityLeft = Math.max(0, pu - ME.pity), tot = (c.rates || []).reduce((a, b) => a + +b, 0) || 1, own = ME.own_pool ?? ME.owned, pct = ME.total ? Math.round(own / ME.total * 100) : 0;
    const per = +c.read_per_roll || 5, done = Math.max(0, per - (ME.read_left || per));
    const f1 = Math.min(free, 1), f10 = Math.min(free, 10), c10 = f10 ? (10 - f10) * c.cost : c.cost10;
    shell("", `<div class="gcst"><i class="gcsk" aria-hidden="true"></i><div class="gcstx"><p class="gcey">${n0(ME.total)} ${WO() ? "waifu" : "nhân vật"} trong vòng quay</p><h3>${WO() ? "Vòng quay waifu" : "Vòng quay nhân vật"}</h3>
<p class="gcsub">Quay bằng ${esc(K.cur())} hoặc lượt miễn phí. Mỗi nhân vật là một tấm thẻ, trùng thẻ thì lên sao.</p>
<div class="gcmt"><div class="gcm"><span>Bộ sưu tập</span><b>${n0(own)}<small>/${n0(ME.total)}</small></b><i class="gcbar"><i style="width:${pct}%"></i></i></div>
<div class="gcm"><span>Chắc chắn ra ${esc(rn(5))}</span><b>${n0(pityLeft)}<small> lượt nữa</small></b><i class="gcbar pity"><i style="width:${Math.min(100, ME.pity / pu * 100).toFixed(1)}%"></i></i></div></div>
<div class="gcbtn"><button type="button" class="gcgo" data-n="1"><b>Quay 1</b>${price(f1 ? 0 : c.cost, f1, c)}</button><button type="button" class="gcgo gold" data-n="10"><b>Quay 10</b>${price(c10, f10, c)}</button></div>
${free > 0 ? `<p class="gcfree"><i aria-hidden="true">✦</i> Bạn có <b>${n0(free)}</b> lượt miễn phí, được dùng trước.</p>` : ""}${c.ten_sr ? `<p class="gcnote">Quay 10 luôn có ít nhất một thẻ ${esc(rn(3))} trở lên.</p>` : ""}</div>${stage()}</div>
${ME.pend && ME.pend.items && ME.pend.items.length ? `<div class="gckpr"><span class="gckpi" aria-hidden="true">${ME.pend.items.slice(0, 3).map(c => okImg(c.img) ? `<img src="${esc(c.img)}" alt="" referrerpolicy="no-referrer" style="${imgSt(c)}">` : "<i></i>").join("")}</span><div><b>Còn ${n0(ME.pend.items.length)} nhân vật mới chờ bạn chọn</b><span>Từ lần quay 10 vừa rồi. Giữ tối đa ${n0(ME.pend.max)}, số còn lại đổi thành mảnh. Chọn xong mới quay tiếp được.</span></div><button type="button" class="btn pri" data-keepn>Chọn ngay</button></div>` : ""}
<div class="gcrow"><div class="gccol"><div class="gcread"><span class="gcbk2" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/></svg></span><div>${ME.read_avail > 0 ? `<b>Có ${n0(ME.read_avail)} lượt quay từ chương đã đọc</b><span>Bấm nhận để cộng vào lượt miễn phí.</span>` : `<b>Đọc truyện để nhận lượt quay</b><span>Còn ${n0(ME.read_left)} chương nữa được 1 lượt, tối đa ${n0(c.read_max_day)} lượt mỗi ngày. Mỗi ngày vào trang cũng được ${n0(c.daily_free)} lượt${Array.isArray(c.daily_stones) && +c.daily_stones[1] ? ` và ${n0(c.daily_stones[0])}–${n0(c.daily_stones[1])} ${esc(K.cur())}` : ""}.</span>`}<i class="gcdots" aria-label="Đã đọc ${done} trên ${per} chương">${Array.from({ length: Math.min(per, 12) }, (_, i) => `<i${i < done ? ' class="on"' : ""}></i>`).join("")}</i></div>${ME.read_avail > 0 ? `<button type="button" class="btn pri" id="gc_claim">Nhận ${n0(ME.read_avail)} lượt</button>` : ""}</div>
${SHON() ? (() => { const n = buyN(), top = n.reduce((a, x, i) => x > 0 ? i : a, -1);
  return `<div class="gcread gcsdc${top >= 0 ? " hot" : ""}"><span class="gcbk2 sd" aria-hidden="true">${SHARD}</span><div><b>${n0(ME.shards)} mảnh nhân vật</b><span>${top >= 0 ? `Đủ đổi ngay 1 nhân vật <em class="gcr r${top + 1}">${esc(rn(top + 1))}</em> bạn chưa có, chọn ai tùy bạn.` : `Mỗi lượt quay được ${n0(c.shard_roll)} mảnh, trùng nhân vật được thêm. Gom đủ để đổi lấy nhân vật bạn chọn (rẻ nhất ${n0(Math.min(...RN.map((_, i) => sCost(i + 1)).filter(x => x > 0)))} mảnh).`}</span></div><button type="button" class="btn${top >= 0 ? " pri" : ""}" data-go="buy">Đổi mảnh</button></div>` })() : ""}
${SHON() && ME.gem ? `<div class="gcread gcgemc"><button type="button" class="gcgem t${ME.gem.t} mini" data-gem aria-label="Nhặt ${esc(GEMN[ME.gem.t - 1] || "pha lê")}"><span class="gcgm">${gemSvg(ME.gem.t)}</span><span class="gcgtx">Bấm để nhặt</span></button><div><b>${esc(GEMN[ME.gem.t - 1] || "Pha lê")} chưa nhặt</b><span>Viên pha lê ở lần quay vừa rồi. Nhặt trong 15 phút kẻo tan mất.</span></div></div>` : ""}
${ACHON() && ME.ach_n > 0 ? `<a class="gcread gcachc" href="#gacha/thanh-tuu"><span class="gcbk2 ac" aria-hidden="true">${medal("own", 2)}</span><div><b>Có ${n0(ME.ach_n)} phần thưởng thành tựu</b><span>Nhận lượt quay miễn phí và mảnh nhân vật.</span></div><span class="btn pri">Nhận</span></a>` : ""}</div>
<div id="gcmy">${mythHtml()}</div>
<details class="gcrate"><summary>Tỉ lệ và luật quay</summary><ul>${RN.map((_, i) => { const v = +c.rates[i] / tot * 100; return `<li><em class="gcr r${i + 1}">${esc(rn(i + 1))}</em><i class="gcrb r${i + 1}"><i style="width:${Math.max(1.5, v)}%"></i></i><span>${v.toLocaleString("vi-VN", { maximumFractionDigits: 2 })}%</span></li>` }).join("")}</ul>
${MY && (MY.items || []).some(x => x.on) ? `<p>Thần thoại: mỗi lượt quay có thêm một cửa riêng ${myRate(MY.rate)} ra nhân vật Thần thoại đang mở quay mà bạn chưa có. Cửa này không tính vào bảo hiểm ${esc(rn(5))}.</p>` : ""}
<p>Trùng nhân vật đã có thì nhân vật đó lên thêm một sao, tối đa ${n0(c.max_stars)} sao. Đủ sao rồi mà trùng nữa thì được hoàn ${esc(K.cur())}: ${RN.map((_, i) => `${esc(rn(i + 1))} ${n0((c.refund || [])[i])}`).join(", ")}.</p>
${SHON() ? `<p>Mảnh nhân vật: mỗi lượt quay được ${n0(c.shard_roll)} mảnh, nhân vật trùng được thêm ${RN.map((_, i) => `${esc(rn(i + 1))} ${n0((c.shard_dup || [])[i])}`).join(", ")}${Array.isArray(c.shard_star) && c.shard_star.some(v => +v) ? `, cộng thêm theo số sao thẻ đang có: ${c.shard_star.map((v, i) => `${i + 1} sao ${n0(v)}`).join(", ")}${c.shard_star.length > 1 ? " (từ đó trở lên)" : ""}` : ""}. Đổi mảnh lấy nhân vật mình chọn: ${RN.map((_, i) => `${esc(rn(i + 1))} ${+(c.shard_cost || [])[i] ? n0(c.shard_cost[i]) : "không đổi được"}`).join(", ")}. Thả nhân vật mình có thì được mảnh theo mỗi sao: ${RN.map((_, i) => `${esc(rn(i + 1))} ${n0((c.release || [])[i])}`).join(", ")}.${c.gem_on !== false && +c.gem_chance ? ` Mỗi lượt quay có ${n0(c.gem_chance)}% cơ hội rơi pha lê, bấm vào để nhặt thêm mảnh.` : ""}</p>` : ""}
${SHON() && c.tier_on !== false && Array.isArray(c.tier_cost) ? `<p>Đột phá: thẻ đủ ${n0(c.max_stars)} sao thì dùng mảnh để lên Bậc I, II, III. Thẻ đột phá có khung sáng hơn và tính thêm điểm bộ sưu tập; độ hiếm gốc của nhân vật không đổi.</p>` : ""}
${WB() ? `<p>Wishlist: mỗi lượt quay có thêm ${n0(WB())}% cơ hội ra một waifu trong Wishlist của bạn, cùng độ hiếm vừa quay ra. Tỉ lệ các độ hiếm và bảo hiểm UR không đổi.</p>` : ""}
<p>Điểm bộ sưu tập: mỗi nhân vật tính điểm theo độ hiếm (${RN.map((_, i) => `${esc(rn(i + 1))} ${n0((c.points || [])[i])}`).join(", ")}) nhân số sao.</p>
<p class="gcnote">Nhân vật và hình ảnh thuộc về tác giả, nhà phát hành của từng bộ. Một phần dữ liệu nhân vật Granblue Fantasy lấy từ <a href="https://gbf.wiki/" target="_blank" rel="noopener">gbf.wiki</a> (CC BY-NC-SA 4.0), hình ảnh © Cygames.</p></details></div>`);
    app.querySelectorAll(".gcgo").forEach(b => b.onclick = () => ME.pend && ME.pend.items && ME.pend.items.length ? pickKeep(ME.pend, () => pRoll()) : roll(+b.dataset.n));
    const kn = app.querySelector("[data-keepn]"); if (kn) kn.onclick = () => pickKeep(ME.pend, () => pRoll());
    const gp = app.querySelector(".gcgemc [data-gem]"); if (gp) gp.onclick = async () => { await takeGem(gp); setTimeout(() => { if (location.hash.replace(/\/$/, "") === "#gacha") pRoll() }, 1700) };
    const gw = app.querySelector('[data-go="buy"]'); if (gw) gw.onclick = () => { F.view = "buy"; F.ser = ""; F.q = ""; F.r = buyN().reduce((a, x, i) => x > 0 ? i + 1 : a, 0); location.hash = "#gacha/bo-suu-tap" };
    const cl = $("#gc_claim"); if (cl) cl.onclick = async () => { cl.disabled = true; try { ME = await rpc("gc_claim"); K.toast(`Đã nhận ${ME.claimed} lượt quay miễn phí`); pRoll() } catch (e) { K.toast(err(e)); cl.disabled = false } };
    if (!MY) rpc("gc_myth").then(x => { MY = x || { items: [] }; const el = $("#gcmy"); if (el && location.hash.replace(/\/$/, "") === "#gacha") { el.innerHTML = mythHtml(); wireMy() } }).catch(() => { MY = { items: [] } }); else wireMy();
    if (!FEAT) rpc("gc_feature").then(x => { FEAT = x || []; const sh = app.querySelector(".gcsh"); if (sh && location.hash.replace(/\/$/, "") === "#gacha") sh.outerHTML = stage() }).catch(() => {});
  }

  function wireMy() { const el = $("#gcmy"); if (!el) return; el.onclick = e => { const b = e.target.closest("[data-gc]"); if (!b) return; const L = (MY && MY.items) || [], c = L.find(x => String(x.id) === b.dataset.gc); if (c) detail({ ...c, lock: !c.mine, myv: 1 }, L.map(x => ({ ...x, lock: !x.mine, myv: 1 }))) } }
  let busy = false;
  async function roll(n) {
    if (busy) return; busy = true; app.querySelectorAll(".gcgo").forEach(b => b.disabled = true);
    let R; try { R = await rpc("gc_roll", { n, use_free: true }) } catch (e) { busy = false; app.querySelectorAll(".gcgo").forEach(b => b.disabled = false); K.toast(err(e)); return }
    ME = R; K.refresh && K.refresh();
    if ((R.got || []).some(x => x.m)) MY = null;
    busy = false; show(R, n);
  }

  /* Màn mở thẻ: sao băng mang màu độ hiếm cao nhất, chớp sáng, rồi lật từng thẻ úp */
  function show(R, n) {
    const G = R.got || [], top = Math.max(...G.map(x => x.r)), nw = G.filter(x => x.new).length, up = G.filter(x => !x.new && !x.refund).length;
    const MYG = G.filter(x => x.m);
    const d = document.createElement("div"); d.className = "gcov gcrv t" + top + (MYG.length ? " my" : ""); d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-label", "Kết quả quay");
    // Có Thần thoại: màn mở dài hơn, có dải chữ Thần thoại và vầng sáng vàng đen trước khi lật thẻ
    const T0 = MYG.length ? 2.3 : 1.25, ST = G.length > 1 ? .17 : 0, END = T0 + G.length * ST + (MYG.length ? 1.2 : .7);
    d.innerHTML = `<i class="gcsk" aria-hidden="true"></i><i class="gcmtr" aria-hidden="true"></i><i class="gcfl" aria-hidden="true"></i><i class="gcry big" aria-hidden="true"></i>
${MYG.length ? '<i class="gcmysm" aria-hidden="true"></i><i class="gcmyem" aria-hidden="true"></i><i class="gcmyem b" aria-hidden="true"></i><div class="gcmyb" aria-hidden="true"><i></i><span>Thần thoại</span><i></i></div>' : ""}
<div class="gcres${G.length > 1 ? " ten" : ""}">${G.map((c, i) => `<div class="gcw r${c.r}${c.m ? " my" : ""}${c.wish ? " wish" : ""}" style="--d:${(T0 + i * ST).toFixed(2)}s"><div class="gcfp">${back(c.m ? "my" : c.r)}<span class="gcfr">${card(c)}</span></div>${c.m ? '<b class="gcmyn2">Thần thoại</b>' : c.pend ? `<b class="gcpnd">${c.wish ? "Mong muốn, chờ chọn" : "Chờ chọn"}</b>` : c.wish ? '<b class="gcwsh">Mong muốn</b>' : c.new ? '<b class="gcnew">Mới</b>' : c.refund ? `<b class="gcref">+${n0(c.refund)}</b>` : '<b class="gcup">+1 sao</b>'}</div>`).join("")}</div>
<div class="gcsum">${R.pend && R.pend.items && R.pend.items.length ? `<div class="gckpb"><p><b>${n0(R.pend.items.length)} nhân vật mới chờ bạn chọn.</b> Giữ tối đa ${n0(R.pend.max)}, số còn lại tự đổi thành mảnh.</p><button type="button" class="gcgo gold sm" data-keep><b>Chọn nhân vật giữ lại</b></button></div>` : ""}${MYG.length ? `<p class="gcmyy">✦ Bạn sở hữu nhân vật Thần thoại ${MYG.map(x => `<b>${esc(x.name)}</b>`).join(", ")}! Tên bạn đã được ghi vào bảng người sở hữu.</p>` : ""}${R.gem ? `<button type="button" class="gcgem t${R.gem.t}" data-gem aria-label="Nhặt ${esc(GEMN[R.gem.t - 1] || "pha lê")}"><span class="gcgm">${gemSvg(R.gem.t)}</span><span class="gcgtx">${esc(GEMN[R.gem.t - 1] || "Pha lê")} rơi ra! Bấm để nhặt</span></button>` : ""}${G.some(x => x.wish) ? `<p class="gcwy">♥ Bạn nhận được ${G.filter(x => x.wish).map(x => esc(x.name)).join(", ")} trong Wishlist!</p>` : ""}<p>${nw ? `<b>${nw}</b> nhân vật mới` : "Không có nhân vật mới"}${up ? `, ${up} nhân vật lên sao` : ""}${R.refund ? `, hoàn ${n0(R.refund)} ${esc(K.cur())}` : ""}${R.shard ? `, nhận <span class="gcsdi">${SHARD}${n0(R.shard)} mảnh</span>` : ""}.</p>
<div class="acts"><button type="button" class="btn" data-x>Đóng</button>${R.pend && R.pend.items && R.pend.items.length ? "" : `<button type="button" class="gcgo gold sm" data-again><b>Quay tiếp ${n}</b></button>`}</div><button type="button" class="gcskip" data-skip>Xem hết ngay</button></div>
`;
    document.body.append(d); document.body.classList.add("gcopen");
    let tm = 0; const fin = () => { clearTimeout(tm); d.classList.add("done") };
    if (RM.matches) fin(); else { requestAnimationFrame(() => d.classList.add("go")); tm = setTimeout(fin, END * 1000) }
    const close = () => { clearTimeout(tm); d.remove(); document.body.classList.remove("gcopen"); document.removeEventListener("keydown", key); if (location.hash.startsWith("#gacha")) pRoll() };
    const key = e => { if (e.key === "Escape") close() };
    document.addEventListener("keydown", key);
    d.onclick = e => { const gb = e.target.closest("[data-gem]"); if (gb) { if (d.classList.contains("done")) takeGem(gb); else fin(); return }
      if (e.target.closest("[data-keep]")) { if (!d.classList.contains("done")) return fin(); pickKeep(R.pend, () => { close() }); return }
      if (e.target.closest("[data-x]")) close(); else if (e.target.closest("[data-skip]")) fin(); else if (e.target.closest("[data-again]")) { close(); roll(n) } else { const c = e.target.closest("[data-gc]"); if (c && d.classList.contains("done")) detail(G.find(x => String(x.id) === c.dataset.gc), G.filter((x, k) => G.findIndex(y => y.id === x.id) === k)); else if (!d.classList.contains("done")) fin() } };
    setTimeout(() => d.querySelector("[data-skip]")?.focus(), 50);
  }

  /* Chọn giữ nhân vật sau quay 10: chọn sẵn những thẻ hiếm nhất (Wishlist trước), bấm thẻ để chọn hoặc bỏ */
  function pickKeep(P, done) {
    if (!P || !P.items || !P.items.length) return done && done();
    const L = P.items, max = Math.max(1, +P.max || 5), sel = new Set(L.slice(0, max).map(c => c.id));
    const d = document.createElement("div"); d.className = "gcov gckp"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-labelledby", "gckp_h");
    let cf = false;   // đang hỏi xác nhận rã hết
    const draw = () => { const drop = L.filter(c => !sel.has(c.id)), sh = drop.reduce((a, c) => a + (+c.drop || 0), 0), all = L.reduce((a, c) => a + (+c.drop || 0), 0);
      d.innerHTML = `<i class="gcsk" aria-hidden="true"></i><div class="gckpw"><h3 id="gckp_h">Chọn tối đa ${n0(max)} nhân vật để giữ</h3><p>Bấm vào thẻ để chọn hoặc bỏ chọn. Thẻ không chọn sẽ đổi thành mảnh.</p>
<div class="gckpg">${L.map(c => `<div role="button" tabindex="0" class="gckpc${sel.has(c.id) ? " on" : ""}" data-kc="${c.id}" aria-pressed="${sel.has(c.id)}" aria-label="${esc(c.name)}, ${esc(rl(c))}, ${sel.has(c.id) ? "đang giữ" : "đổi thành mảnh"}"><span class="gckpx" aria-hidden="true">${sel.has(c.id) ? "✓" : ""}</span>${card(c).replace(/^<button type="button"/, '<span aria-hidden="true"').replace(/<\/button>$/, "</span>")}${c.wish ? '<b class="gcwsh">Mong muốn</b>' : ""}<small>${sel.has(c.id) ? "Giữ" : `${SHARD}+${n0(c.drop)}`}${+c.copies > 1 ? ` · ${n0(c.copies)} bản` : ""}</small></div>`).join("")}</div>
<div class="gckpf${cf ? " cf" : ""}">${cf ? `<p class="gckpq" role="alert"><b>Rã cả ${n0(L.length)} nhân vật thành ${SHARD}${n0(all)} mảnh?</b> Bạn sẽ không giữ lại nhân vật nào. Không hoàn tác được.</p><div class="gckpbt"><button type="button" class="btn" data-kno>Quay lại</button><button type="button" class="gcgo red" data-kall><b>Rã hết</b></button></div>` : `<span>Đã chọn <b>${n0(sel.size)}/${n0(max)}</b>${drop.length ? ` · đổi ${n0(drop.length)} thẻ thành <b>${SHARD}${n0(sh)} mảnh</b>` : ""}</span><div class="gckpbt"><button type="button" class="btn gckpd" data-kdel>Rã hết</button><button type="button" class="gcgo gold" data-kok${sel.size ? "" : " disabled"}><b>${sel.size ? `Giữ ${n0(sel.size)} nhân vật` : "Chọn ít nhất 1"}</b></button></div>`}</div></div>` };
    draw(); document.body.append(d); document.body.classList.add("gcopen");
    d.onclick = async e => { const b = e.target.closest("[data-kc]");
      if (b) { const id = +b.dataset.kc; if (sel.has(id)) sel.delete(id); else if (sel.size < max) sel.add(id); else return K.toast(`Chỉ giữ được tối đa ${max} nhân vật. Bỏ chọn một nhân vật khác trước.`); const y = d.querySelector(".gckpg").scrollTop; draw(); d.querySelector(".gckpg").scrollTop = y; return }
      if (e.target.closest("[data-kdel]")) { cf = true; draw(); d.querySelector("[data-kno]")?.focus(); return }
      if (e.target.closest("[data-kno]")) { cf = false; draw(); d.querySelector("[data-kdel]")?.focus(); return }
      const ok = e.target.closest("[data-kok],[data-kall]"); if (!ok) return; const ids = ok.matches("[data-kall]") ? [] : [...sel]; if (!ids.length && !ok.matches("[data-kall]")) return; ok.disabled = true;
      try { const R = await rpc("gc_keep", { ids }); const k = R.keep || {}; ME = { ...ME, ...R }; delete ME.keep; K.toast(k.kept ? `Đã giữ ${n0(k.kept)} nhân vật${k.dropped ? `, đổi ${n0(k.dropped)} nhân vật thành ${n0(k.shard)} mảnh` : ""}` : `Đã rã ${n0(k.dropped)} nhân vật thành ${n0(k.shard)} mảnh`); d.remove(); if (!document.querySelector(".gcov")) document.body.classList.remove("gcopen"); done && done() }
      catch (x) { K.toast(err(x)); ok.disabled = false } };
    d.onkeydown = e => { if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-kc]")) { e.preventDefault(); const id = e.target.dataset.kc; e.target.click(); d.querySelector(`[data-kc="${id}"]`)?.focus() } };
    setTimeout(() => d.querySelector("[data-kok]")?.focus(), 50);
  }

  // Nhặt pha lê: máy chủ cộng mảnh, viên pha lê vỡ ra và hiện số mảnh
  async function takeGem(b) {
    if (b.disabled) return; b.disabled = true;
    try { const R = await rpc("gc_gem_take"); ME = { ...ME, ...R }; delete ME.took;
      if (R.gone) { b.querySelector(".gcgtx").textContent = "Pha lê đã tan mất"; b.classList.add("gone"); return }
      b.classList.add("pop"); b.querySelector(".gcgtx").innerHTML = `+${n0(R.took)} mảnh`; ME.gem = null;
      const hb = app.querySelector(".gcbal.sd b"); if (hb) hb.textContent = n0(ME.shards);
      setTimeout(() => b.classList.add("bye"), 1500) } catch (e) { K.toast(err(e)); b.disabled = false }
  }

  /* ---------- Bộ sưu tập: tìm, lọc và chia trang trên máy chủ (gc_dex), tải thêm khi cuộn ---------- */
  const SORTS = [["r", "Độ hiếm"], ["pop", "Phổ biến"], ["name", "Tên A-Z"], ["new", "Mới thêm"]];
  const skel = n => Array.from({ length: n }, () => '<span class="gcc gcsk2" aria-hidden="true"><span class="gcim"><span class="gcin"></span></span></span>').join("");
  const VIEWS = [["mine", "Của tôi"], ["all", "Tất cả"], ["series", "Theo bộ"], ["wish", "Wishlist"]];
  const VW = () => SHON() ? [VIEWS[0], VIEWS[1], ["buy", "Đổi mảnh"], ...VIEWS.slice(2)] : VIEWS;
  const SSORT = [["mine", "Đang sưu tập"], ["big", "Nhiều nhân vật"], ["name", "Tên A-Z"]];
  let SMIN = 0, JUSTUP = 0;
  const serReady = x => !!(ACHON() && SMIN && x && !x.got && x.total >= SMIN && x.have >= x.total);
  async function pCol() {
    shell("bo-suu-tap", "");
    if (WO()) F.g = "";
    if (F.view === "buy" && !SHON()) F.view = "all";
    const inSer = F.view === "series" && F.ser, serList = F.view === "series" && !F.ser;
    $("#gcb").innerHTML = `<div class="gcvw" role="tablist" aria-label="Xem">${VW().map(([k, l]) => `<button type="button" role="tab" data-vw="${k}"${F.view === k ? ' class="on" aria-selected="true"' : ' aria-selected="false"'}>${l}${k === "wish" ? ' <small id="gc_wn"></small>' : ""}</button>`).join("")}</div>
${inSer ? `<div class="gcsb"><button type="button" class="gcbk3" id="gc_sback">‹ Tất cả các bộ</button><h3>${esc(F.ser)}</h3>${F.si && F.si.s === F.ser && serReady(F.si) ? `<button type="button" class="btn pri gcsclm" id="gc_sclm">Nhận thưởng trọn bộ</button>` : F.si && F.si.s === F.ser && F.si.got ? '<span class="gcsok">Đã nhận thưởng trọn bộ</span>' : ""}</div>` : ""}
${serList || F.view === "wish" || F.view === "buy" ? "" : `<div class="gccp"><div><b id="gc_ct">Đang tải...</b><i class="gcbar"><i id="gc_pb"></i></i></div><div class="gcrc" id="gc_rc"></div></div>`}
${F.view === "buy" ? buyHead() : ""}
${F.view === "wish" ? `<p class="gcwh">Đánh dấu tối đa ${WMAX} waifu bạn mong muốn bằng nút ♡ trong cửa sổ chi tiết. Quay trúng sẽ có thông báo riêng. ${WB() ? `Mỗi lượt quay có thêm ${n0(WB())}% cơ hội ra waifu trong Wishlist (cùng độ hiếm vừa quay ra), không làm thay đổi tỉ lệ độ hiếm.` : "Wishlist không làm thay đổi tỉ lệ quay."}${SHON() ? ` Gom đủ mảnh thì mở nhân vật và bấm <b>Đổi mảnh</b> để nhận ngay. Bạn đang có ${SHARD}<b>${n0(ME.shards)}</b> mảnh.` : ""}</p>` : ""}
<div class="gcf">${serList ? `<input type="search" id="gc_q" placeholder="Tìm tên bộ" value="${esc(F.sq || "")}" aria-label="Tìm tên bộ"><select id="gc_so" aria-label="Sắp xếp">${SSORT.map(([k, l]) => `<option value="${k}"${F.ssort === k ? " selected" : ""}>${l}</option>`).join("")}</select>`
  : `${WO() ? "" : `<div class="gcseg" role="tablist" aria-label="Lọc">${[["", "Tất cả"], ["f", "Waifu"], ["m", "Husbando"]].map(([k, l]) => `<button type="button" role="tab" data-fg="${k}"${F.g === k ? ' class="on"' : ""}>${l}</button>`).join("")}</div>`}
<input type="search" id="gc_q" placeholder="${inSer ? "Tìm tên nhân vật" : "Tìm tên nhân vật hoặc tên bộ"}" value="${esc(F.q)}" aria-label="Tìm">
<select id="gc_r" aria-label="Độ hiếm"><option value="0">Mọi độ hiếm</option>${RN.map((_, i) => `<option value="${i + 1}"${F.r === i + 1 ? " selected" : ""}>${esc(rn(i + 1))}</option>`).join("")}</select>
<select id="gc_so" aria-label="Sắp xếp">${SORTS.map(([k, l]) => `<option value="${k}"${F.sort === k ? " selected" : ""}>${l}</option>`).join("")}</select>`}</div>
<div class="${serList ? "gcsg" : "gcg"}" id="gc_g">${serList ? '<div class="gcse gcsk2"></div>'.repeat(6) : skel(12)}</div><div class="gcmore" id="gc_more"></div>`;
    let VIS = [], page = 0, total = 0, busy = false, gen = 0;
    const wn = n => { const e = $("#gc_wn"); if (e && n != null) e.textContent = `${n}/${WMAX}` };
    const io = "IntersectionObserver" in window ? new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) load(page + 1) }, { rootMargin: "600px" }) : null;
    const more = () => { const m = $("#gc_more"); if (!m) return; m.innerHTML = VIS.length < total ? `<button type="button" class="btn" id="gc_mb">Xem thêm (còn ${n0(total - VIS.length)})</button>` : ""; const b = $("#gc_mb"); if (b) { b.onclick = () => load(page + 1); io && io.observe(b) } };
    const serCard = x => { const p = x.total ? x.have / x.total * 100 : 0;
      return `<button type="button" class="gcse${x.have >= x.total ? " done" : ""}" data-ser="${esc(x.s)}"><span class="gcst3">${(x.imgs || []).slice(0, 3).map(u => okImg(u) ? `<img src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : "<i></i>").join("")}</span><span class="gcsn">${esc(x.s)}</span><span class="gcsp"><i class="gcbar"><i style="width:${p.toFixed(1)}%"></i></i><small>${n0(x.have)}/${n0(x.total)}${x.have >= x.total ? ", hoàn thành" : ""}</small></span>${serReady(x) ? '<em class="gcsrw">Có thưởng</em>' : x.got ? '<em class="gcsok">Đã nhận thưởng</em>' : ""}</button>` };
    async function load(pg) {
      if (busy && pg > 0) return; busy = true; const my = ++gen;
      if (pg === 0) { io && io.disconnect() } else { const b = $("#gc_mb"); if (b) { b.disabled = true; b.textContent = "Đang tải..." } }
      let R; try {
        R = serList ? await rpc("gc_series", { fq: (F.sq || "").trim(), fsort: F.ssort, fpage: pg, fsize: 40 })
          : await rpc("gc_dex", { fq: F.q.trim(), fown: F.view === "mine" ? "mine" : F.view === "wish" ? "wish" : F.view === "buy" ? "missing" : "all", fr: F.r, fg: F.g, fser: inSer ? F.ser : "", fsort: F.sort, fpage: pg, fsize: 60, fstats: pg === 0 && F.view !== "wish" && F.view !== "buy" })
      } catch (e) { busy = false; if (my === gen) $("#gc_g").innerHTML = `<p class="empty">${esc(err(e))}</p>`; return }
      busy = false; if (my !== gen || !$("#gc_g")) return;
      page = pg; total = R.total; const L = R.items || []; VIS = pg === 0 ? L : VIS.concat(L); if (serList) SMIN = R.smin || 0;
      if (!serList) { FAV = R.fav ?? FAV; wn(R.wn);
        if (R.stats) { const S = R.stats; $("#gc_ct").textContent = inSer ? `Đã có ${n0(S.have)} trên ${n0(S.total)} waifu của bộ này` : `Đã có ${n0(S.have)} trên ${n0(S.total)} nhân vật`; $("#gc_pb").style.width = (S.total ? S.have / S.total * 100 : 0).toFixed(1) + "%";
          $("#gc_rc").innerHTML = S.by.map(([t, h], i) => t ? `<span class="r${i + 1}"><em class="gcr r${i + 1}">${esc(rn(i + 1))}</em>${n0(h)}/${n0(t)}</span>` : "").join("") } }
      const html = serList ? L.map(serCard).join("") : L.map(x => card(x, { lock: x.lock, fav: x.id === FAV, buy: canAfford(x) })).join("");
      const empty = serList ? "Không có bộ nào khớp." : F.view === "buy" ? (F.q || F.r ? "Không có nhân vật chưa có nào khớp." : "Bạn đã có hết nhân vật trong vòng quay.") : F.view === "wish" ? "Wishlist đang trống. Mở một nhân vật trong mục Tất cả rồi bấm ♡ để thêm." : F.q || F.r ? "Không có nhân vật nào khớp." : F.view === "mine" ? 'Bạn chưa có nhân vật nào. Qua mục <a href="#gacha">Quay</a> để bắt đầu.' : "Chưa có nhân vật nào.";
      if (pg === 0) $("#gc_g").innerHTML = html || `<p class="empty">${empty}</p>`; else $("#gc_g").insertAdjacentHTML("beforeend", html);
      more();
    }
    let qt = 0; const reload = () => { page = 0; if (!serList) $("#gc_g").innerHTML = skel(12); load(0) };
    const bh = $("#gcb").querySelector(".gcbh"); if (bh) bh.onclick = e => { const b = e.target.closest("[data-br]"); if (!b) return; F.r = F.r === +b.dataset.br ? 0 : +b.dataset.br; const sl = $("#gc_r"); if (sl) sl.value = F.r; bh.querySelectorAll("[data-br]").forEach(x => x.setAttribute("aria-pressed", String(+x.dataset.br === F.r))); reload() };
    $("#gcb").querySelector(".gcvw").onclick = e => { const b = e.target.closest("[data-vw]"); if (!b) return; if (b.dataset.vw === "buy" && F.view !== "buy") F.r = buyN().reduce((a, x, i) => x > 0 ? i + 1 : a, 0); F.view = b.dataset.vw; F.ser = ""; pCol() };
    const sb2 = $("#gc_sback"); if (sb2) sb2.onclick = () => { F.ser = ""; pCol() };
    const scl = $("#gc_sclm"); if (scl) scl.onclick = async () => { scl.disabled = true; try { const R = await rpc("gc_ach_claim", { fk: "s:" + F.ser }); ME = { ...ME, ...R }; F.si.got = true; K.toast(rwText(R.reward)); pCol() } catch (e) { K.toast(err(e)); scl.disabled = false } };
    const sg = $("#gcb").querySelector(".gcseg"); if (sg) sg.onclick = e => { const b = e.target.closest("[data-fg]"); if (!b) return; F.g = b.dataset.fg; $("#gcb").querySelectorAll("[data-fg]").forEach(x => x.classList.toggle("on", x === b)); reload() };
    if (serList) { $("#gc_q").oninput = e => { F.sq = e.target.value; clearTimeout(qt); qt = setTimeout(reload, 350) }; $("#gc_so").onchange = e => { F.ssort = e.target.value; reload() } }
    else { $("#gc_r").onchange = e => { F.r = +e.target.value; reload() }; $("#gc_so").onchange = e => { F.sort = e.target.value; reload() }; $("#gc_q").oninput = e => { F.q = e.target.value; clearTimeout(qt); qt = setTimeout(reload, 350) } }
    $("#gc_g").onclick = e => {
      const sc = e.target.closest("[data-ser]"); if (sc) { F.ser = sc.dataset.ser; F.si = VIS.find(x => x.s === F.ser) || null; F.q = ""; F.r = 0; pCol(); return }
      const c = e.target.closest("[data-gc]"); if (!c) return; const id = +c.dataset.gc; detail(VIS.find(x => x.id === id), VIS) };
    load(0);
  }

  /* ---------- Lịch sử quay ---------- */
  async function pHist() {
    shell("lich-su", `<div id="gc_h">${'<div class="gchr gcsk2"></div>'.repeat(4)}</div><div class="gcmore" id="gc_hm"></div>`);
    let page = 0, ALL = [];
    const row = l => { const top = Math.max(...(l.got || []).map(x => x.r), 1);
      return `<div class="gchr t${top}"><div class="gchh"><b>${l.up ? `Đột phá lên Bậc ${ROM[Math.min(3, +((l.got || [])[0] || {}).tier || 0)] || ""}` : l.rel ? "Thả nhân vật" : l.shop ? "Đổi bằng mảnh" : l.gift ? "Quà từ quản trị viên" : "Quay " + l.n}</b><span>${new Date(l.at).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" })}</span><small>${l.up ? `${SHARD}${n0(-(l.got || []).reduce((a, x) => a + (+x.shard || 0), 0))} mảnh` : l.rel ? `${SHARD}+${n0((l.got || []).reduce((a, x) => a + (+x.shard || 0), 0))} mảnh` : l.shop ? `${SHARD}${n0(-(l.got || []).reduce((a, x) => a + (+x.shard || 0), 0))} mảnh` : `${l.free ? `${l.free} lượt miễn phí` : ""}${l.free && l.paid ? " + " : ""}${l.paid ? `${STONE}${n0(l.paid)}` : ""}`}</small></div>
<div class="gchg">${(l.got || []).map(c => `<button type="button" class="gchc r${c.r}${c.drop ? " drop" : ""}" data-gc="${c.id}" title="${esc(c.name)}">${okImg(c.img) ? `<img src="${esc(c.img)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ""}<em class="gcr r${c.r}">${esc(rn(c.r))}</em>${c.drop ? `<b class="gcdrp">${SHARD}+${n0(c.shard)}</b>` : c.pend ? '<b class="gcpnd">Chờ chọn</b>' : c.new ? '<b class="gcnew">Mới</b>' : ""}</button>`).join("")}</div></div>` };
    async function load(pg) {
      let L; try { L = await rpc("gc_history", { fpage: pg }) } catch (e) { $("#gc_h").innerHTML = `<p class="empty">${esc(err(e))}</p>`; return }
      if (!$("#gc_h")) return; page = pg; ALL = ALL.concat(L);
      const html = L.map(row).join(""); if (pg === 0) $("#gc_h").innerHTML = html || '<p class="empty">Bạn chưa quay lần nào. Qua mục <a href="#gacha">Quay</a> để bắt đầu.</p>'; else $("#gc_h").insertAdjacentHTML("beforeend", html);
      $("#gc_hm").innerHTML = L.length === 20 ? '<button type="button" class="btn" id="gc_hb">Xem cũ hơn</button>' : ""; const b = $("#gc_hb"); if (b) b.onclick = () => { b.disabled = true; load(page + 1) };
    }
    $("#gc_h").onclick = e => { const c = e.target.closest("[data-gc]"); if (!c) return; const all = ALL.flatMap(l => l.got || []), x = all.find(y => String(y.id) === c.dataset.gc); if (x) detail({ ...x, view: true }, null) };
    load(0);
  }

  /* Cửa sổ chi tiết: nền mờ từ ảnh nhân vật, thẻ lớn nghiêng theo chuột, chữ độ hiếm chìm phía sau,
     dãy sao tiến độ, các ô thông tin, dải ảnh để chọn, chuyển qua lại giữa các nhân vật trong danh sách */
  const RD = ["Thường", "Hiếm", "Rất hiếm", "Siêu hiếm", "Cực hiếm"], GI = { f: "♀", m: "♂", x: "✦" };
  const IC = {
    book: '<svg viewBox="0 0 24 24"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/></svg>',
    copy: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h2"/></svg>',
    cal: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
    heart: '<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.5-9.3C1.1 8.4 3.2 4.5 7 4.5c2.1 0 3.6 1.2 5 3 1.4-1.8 2.9-3 5-3 3.8 0 5.9 3.9 4.5 7.2C19.5 16.4 12 21 12 21z"/></svg>',
    share: '<svg viewBox="0 0 24 24"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    img: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/></svg>',
    l: '<svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg>', r: '<svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg>', x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>'
  };
  function detail(c, list, ch0) {
    if (!c) return; const mine = c.stars && !c.lock, fav = FAV === c.id, s = c.slug && window.DATA ? [...(DATA.novels || []), ...(DATA.manga || [])].find(x => x.slug === c.slug) : null;
    const L = (list || []).filter(Boolean), at = L.findIndex(x => x.id === c.id), many = L.length > 1 && at >= 0;
    const ms = Math.max(1, +(ME && ME.cfg && ME.cfg.max_stars) || 6), st = mine ? Math.min(c.stars, ms) : 0;
    const ref = ME && ME.cfg && ME.cfg.refund ? +ME.cfg.refund[c.r - 1] || 0 : 0;
    const tier = Math.min(3, +c.tier || 0), tmax = Math.min(3, Math.max(0, +(ME && ME.cfg && ME.cfg.tier_max) || 0));
    const tierOn = mine && !c.view && SHON() && ME.cfg.tier_on !== false && Array.isArray(ME.cfg.tier_cost) && tmax > 0;
    const upCost = tierOn && st >= ms && tier < tmax ? Math.max(0, +((ME.cfg.tier_cost[c.r - 1] || [])[tier]) || 0) : 0;
    if (JUSTUP === c.id) setTimeout(() => { JUSTUP = 0 }, 0);
    const my = !!c.m, relv = mine && !c.view && !my && SHON() ? Math.max(0, +((ME.cfg.release || [])[c.r - 1]) || 0) : 0;
    const cost = c.view || my ? 0 : sCost(c.r), canBuy = cost > 0 && (!mine || st < ms), have = +(ME && ME.shards) || 0;
    const d = document.createElement("div"); d.className = `gcov gcdt r${c.r}${my ? " my" : ""}${c.lock ? " lock" : ""}`; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-label", c.name); if (ch0) d.dataset.ch = "1";
    const bg = okImg(c.img) ? ` style="background-image:url(&quot;${esc(c.img)}&quot;)"` : "";
    d.innerHTML = `<i class="gcbgi"${bg} aria-hidden="true"></i><i class="gcsk" aria-hidden="true"></i><i class="gcry big" aria-hidden="true"></i>
<button type="button" class="gcdxx" data-x aria-label="Đóng">${IC.x}</button>
${many ? `<button type="button" class="gcnav pv" data-nav="-1" aria-label="Nhân vật trước">${IC.l}</button><button type="button" class="gcnav nx" data-nav="1" aria-label="Nhân vật sau">${IC.r}</button>` : ""}
<div class="gcdb">
 <div class="gcdl"><span class="gcwm" aria-hidden="true">${esc(rl(c))}</span>
  <div class="gcdi gcc r${c.r}${my ? " my" : ""}${c.lock && !c.myv ? " lock" : ""}${!c.lock && c.tier > 0 ? " tr" + Math.min(3, c.tier) : ""}${JUSTUP === c.id ? " gcupfx" : ""}"><span class="gcim">${gin(c)}${okImg(c.img) ? `<img src="${esc(c.img)}" alt="${esc(c.name)}" referrerpolicy="no-referrer" style="${imgSt(c)}">` : ""}${c.r >= 4 && (!c.lock || c.myv) ? '<i class="gcho" aria-hidden="true"></i>' : ""}${my && (!c.lock || c.myv) ? '<i class="gcmyx" aria-hidden="true"></i>' : ""}${c.lock ? "" : tierFx(c.tier)}${c.lock && !c.myv ? '<i class="gclk" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></i>' : ""}<i class="gcgl" aria-hidden="true"></i></span></span></div>
  ${mine && (c.imgs || []).length > 1 ? `<div class="gcpkw"><span class="gcpk-l">${IC.img}Ảnh hiển thị <b>${(c.pic || 0) + 1}/${c.imgs.length}</b></span><div class="gcpk">${c.imgs.map((u, i) => okImg(u) ? `<button type="button" data-pic="${i}"${(c.pic || 0) === i ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"'} aria-label="Ảnh ${i + 1}"><img src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer"></button>` : "").join("")}</div></div>` : ""}
 ${mine && !c.view ? `<div class="gcuw"><button type="button" class="gcuwb" data-up>${IC.plus}<span>Thêm ảnh của bạn</span></button><small class="gcuwn" aria-live="polite"></small><div class="gcuwl"></div></div>` : ""}
 </div>
 <div class="gcdx">
  <div class="gcdtop"><em class="gcr r${c.r}${my ? " my" : ""}">${esc(rl(c))}</em><span class="gcrn">${esc(my ? "Độc nhất, chỉ có nhờ may mắn" : RD[c.r - 1] || "")}</span>${fav ? `<span class="gcfvb">${IC.heart}Yêu thích</span>` : ""}</div>
  ${(mine || c.pv) && nkTxt(c) ? `<p class="gcnkd">${nkTxt(c)}</p>` : ""}<h3>${esc(c.name)}</h3>${c.alt ? `<p class="gcalt" lang="ja">${esc(c.alt)}</p>` : ""}
  ${c.series ? (s ? `<a class="gcser" href="#${(DATA.manga || []).includes(s) ? "manga" : "novel"}/${esc(s.slug)}">${IC.book}<span>${esc(c.series)}</span><small>Đọc trên web</small></a>` : `<span class="gcser">${IC.book}<span>${esc(c.series)}</span></span>`) : ""}
  ${c.pv ? `<div class="gcstw"><p>Nhân vật yêu thích của <b>${esc(c.pv)}</b>${nkTxt(c) ? `, được đặt biệt danh ${nkTxt(c)}` : ""}.</p></div>` : c.view ? `<div class="gcstw"><p>Nhân vật bạn nhận được ở lần quay này. Mở <a href="#gacha/bo-suu-tap" style="color:var(--ac2)">Bộ sưu tập</a> để xem số sao, đổi ảnh và đặt yêu thích.</p></div>` : `<div class="gcstw">${my ? "" : `<div class="gcbig" aria-label="${st} trên ${ms} sao">${Array.from({ length: ms }, (_, k) => `<i class="${k < st ? "on" : ""}" style="--k:${k}">★</i>`).join("")}</div>`}
   <p>${c.lock ? (my ? `Chưa sở hữu. ${c.on === false ? "Nhân vật này đang tạm ngừng quay." : `Mỗi lượt quay có ${myRate(MY && MY.rate || ME && ME.cfg && ME.cfg.myth_rate)} cơ hội ra một nhân vật Thần thoại bạn chưa có.`}` : "Chưa sở hữu. Quay để có cơ hội nhận nhân vật này.") : my ? "Nhân vật Thần thoại của bạn. Mỗi người chỉ có một bản, không thả và không đổi bằng mảnh được." : st >= ms ? `Đã đạt tối đa ${ms} sao. Trùng thêm sẽ được hoàn ${n0(ref)} ${esc(K.cur())}.` : `Trùng thêm ${ms - st} lần nữa để đạt tối đa ${ms} sao.`}</p></div>`}
  ${canBuy ? `<div class="gcbuy${have >= cost ? " ok" : ""}"><button type="button" data-buy${have >= cost ? "" : " disabled"}>${SHARD}<span>${mine ? "Đổi mảnh lấy thêm 1 sao" : "Đổi mảnh lấy nhân vật này"}</span><b>${n0(cost)}</b></button><small>${have >= cost ? `Bạn có ${n0(have)} mảnh, đổi xong còn ${n0(have - cost)}.` : `Bạn có ${n0(have)} mảnh, còn thiếu ${n0(cost - have)}. Mỗi lượt quay đều được thêm mảnh.`}</small></div>` : ""}
  ${tierOn ? `<div class="gctier t${tier}"><div class="gctih">${tier ? tierB(tier) : '<em class="gcti t0">–</em>'}<div><b>${tier ? `Bậc ${ROM[tier]}` : "Chưa đột phá"}</b><small>${tier >= tmax ? "Đã đạt bậc cao nhất. Khung thẻ sáng rực nhất rồi." : st < ms ? `Đủ ${ms} sao để mở đột phá lên Bậc ${ROM[tier + 1]}.` : `Lên Bậc ${ROM[tier + 1]}: khung thẻ đẹp hơn, điểm bộ sưu tập tính thêm như ${n0(+ME.cfg.tier_pts || 0)} sao.`}</small></div></div>
  ${upCost ? `<div class="gcbuy up${have >= upCost ? " ok" : ""}"><button type="button" data-tup${have >= upCost ? "" : " disabled"}>${SHARD}<span>Đột phá lên Bậc ${ROM[tier + 1]}</span><b>${n0(upCost)}</b></button><small>${have >= upCost ? `Bạn có ${n0(have)} mảnh, đột phá xong còn ${n0(have - upCost)}.` : `Bạn có ${n0(have)} mảnh, còn thiếu ${n0(upCost - have)}.`}</small></div>` : ""}</div>` : ""}
  <div class="gcchips"><span class="g${c.g}"><b>${GI[c.g] || "✦"}</b>${esc(GN[c.g] || "Khác")}</span>${mine ? `<span>${IC.copy}Đã nhận ${n0(c.copies)} lần</span>${c.at ? `<span>${IC.cal}Từ ${new Date(c.at).toLocaleDateString("vi-VN")}</span>` : ""}` : ""}</div>
  <div class="gcdact">${mine ? `<button type="button" class="gcfvbtn${fav ? " on" : ""}" data-fv>${IC.heart}<span>${fav ? "Bỏ khỏi hồ sơ" : "Đặt làm nhân vật yêu thích"}</span></button>` : ""}${c.view || my || c.pv ? "" : `<button type="button" class="gcwbtn${c.wish ? " on" : ""}" data-wish aria-pressed="${!!c.wish}">${c.wish ? "♥ Trong Wishlist" : "♡ Thêm vào Wishlist"}</button>`}<button type="button" class="gcshr" data-share aria-label="Chia sẻ nhân vật này">${IC.share}</button></div>
  ${mine ? `<p class="gcfvh">Nhân vật yêu thích hiện trên hồ sơ của bạn, ở bảng xếp hạng và trong bình luận.</p>${fav && ME && ME.cmt_show != null ? `<label class="gccmt"><input type="checkbox" data-cmt${ME.cmt_show ? " checked" : ""}> Hiện nhân vật này cạnh tên tôi trong bình luận</label>` : ""}` : ""}
  ${mine && !c.view ? `<details class="gcnke"><summary>${IC.plus}<span>${nkTxt(c) ? "Sửa biệt danh" : "Đặt biệt danh và emoji"}</span></summary>${ME && ME.nick_lock ? '<p class="gcnkx">Bạn đang bị quản trị viên khóa quyền đặt biệt danh.</p>' : `<label class="gcnkl" for="gcnk_i">Biệt danh <small>(tối đa 20 ký tự, luôn hiện kèm tên thật)</small></label><input id="gcnk_i" maxlength="20" value="${esc(c.nick || "")}" placeholder="Ví dụ: Bé Lửa" autocomplete="off">
   <span class="gcnkl">Emoji</span><div class="gcemo" role="radiogroup" aria-label="Chọn emoji">${["", ...EMOJIS].map(e => `<button type="button" role="radio" data-emo="${e}" aria-checked="${(c.emo || "") === e}" aria-label="${e || "Không dùng emoji"}"${(c.emo || "") === e ? ' class="on"' : ""}>${e || "–"}</button>`).join("")}</div>
   <div class="gcnka"><button type="button" class="btn pri sm" data-nks>Lưu biệt danh</button>${nkTxt(c) ? '<button type="button" class="btn sm" data-nkc>Xóa biệt danh</button>' : ""}<small class="gcnkp" aria-live="polite">${nkTxt(c) ? `Đang hiện: ${nkTxt(c)} (${esc(c.name)})` : ""}</small></div>`}</details>` : ""}
  ${relv ? `<details class="gcrel"><summary>Thả nhân vật này để lấy mảnh</summary><p>${fav ? "Đây là nhân vật yêu thích trên hồ sơ của bạn. Bỏ yêu thích trước rồi mới thả được." : `Bạn nhận ${SHARD}<b>${n0(relv * st)}</b> mảnh (${n0(relv)} mảnh mỗi sao, ${st} sao). Thả rồi thì ${esc(c.name)} rời khỏi bộ sưu tập; muốn có lại phải quay hoặc đổi mảnh.`}</p>${fav ? "" : `<button type="button" class="gcrelb" data-rel>Thả ${esc(c.name)}</button>`}</details>` : ""}
 </div>
</div>${many ? `<p class="gcdn">${at + 1} / ${L.length}</p>` : ""}`;
    document.body.append(d); document.body.classList.add("gcopen");
    requestAnimationFrame(() => d.classList.add("in"));
    const off = () => { d.remove(); window.removeEventListener("keydown", key, true); document.body.classList.remove("gcopen") };
    const close = () => { off(); if (document.querySelector(".gcrv")) document.body.classList.add("gcopen"); if (d.dataset.ch && location.hash.startsWith("#gacha/bo-suu-tap")) pCol(); else if (d.dataset.ch && location.hash.startsWith("#gacha/thanh-tuu")) pAch() };
    const go = k => { off(); detail(L[(at + k + L.length) % L.length], L, d.dataset.ch) };
    const key = e => { if (document.querySelector(".gccr")) return; if (["Escape", "ArrowLeft", "ArrowRight"].includes(e.key)) e.stopPropagation(); if (e.key === "Escape") close(); else if (many && e.key === "ArrowLeft") go(-1); else if (many && e.key === "ArrowRight") go(1) };
    window.addEventListener("keydown", key, true);
    // Vuốt ngang trên điện thoại để chuyển nhân vật
    let sx = null; d.addEventListener("touchstart", e => { sx = e.touches[0].clientX }, { passive: true }); d.addEventListener("touchend", e => { if (sx == null || !many) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 60 && !e.target.closest(".gcpk")) go(dx < 0 ? 1 : -1) });
    d.onclick = async e => {
      if (e.target.closest("a[href]")) { off(); return } // mở trang khác thì đóng cửa sổ
      if (e.target === d || e.target.classList.contains("gcbgi") || e.target.closest("[data-x]")) return close();
      const nv = e.target.closest("[data-nav]"); if (nv) return go(+nv.dataset.nav);
      const pk = e.target.closest("[data-pic]");
      if (pk) { const i = +pk.dataset.pic; if (i === (c.pic || 0)) return; d.querySelectorAll("[data-pic]").forEach(x => x.disabled = true);
        try { await rpc("gc_set_pic", { cid: c.id, i }); c.pic = i; c.img = c.imgs[i]; const im = d.querySelector(".gcdi .gcin img"); if (im) { im.src = c.img; im.style.cssText = imgSt(c); const gi = im.parentNode, f = frOf(c); gi.classList.toggle("gcfit", !!(f && f.f === "fit")); gi.style.setProperty("--bg", `url('${String(c.img).replace(/'/g, "%27")}')`) } const bi = d.querySelector(".gcbgi"); if (bi) bi.style.backgroundImage = `url("${c.img}")`;
          d.querySelectorAll("[data-pic]").forEach(x => { const on = +x.dataset.pic === i; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on) }); const lb = d.querySelector(".gcpk-l b"); if (lb) lb.textContent = `${i + 1}/${c.imgs.length}`;
          if (fav && ME && ME.fav) ME.fav.img = c.img; d.dataset.ch = "1"; K.toast("Đã đổi ảnh của " + c.name) } catch (x) { K.toast(err(x)) }
        d.querySelectorAll("[data-pic]").forEach(x => x.disabled = false); return }
      if (e.target.closest("[data-up]")) { // người dùng tự cắt ảnh 3:4 rồi gửi
        const U = d.UM || {}; if (!U.admin && (U.used || 0) >= 3) return K.toast("Bạn đã gửi đủ 3 ảnh cho nhân vật này. Rút lại ảnh đang chờ duyệt để gửi ảnh khác.");
        const blob = await cropper(c, !!U.admin); if (!blob) return;
        const ub = d.querySelector("[data-up]"); ub.disabled = true; ub.querySelector("span").textContent = "Đang gửi ảnh...";
        try { const r = await upImg(c, blob); d.dataset.ch = "1";
          if (r.status === "ok") { K.toast("Đã thêm ảnh cho " + c.name); const nc = await rpc("gc_char", { cid: c.id }); off(); detail({ ...c, ...nc }, L, "1"); return }
          K.toast("Đã gửi ảnh. Quản trị viên duyệt xong thì ảnh sẽ được thêm vào nhân vật và tự đặt làm ảnh hiển thị của bạn.") } catch (x) { K.toast(err(x)) }
        ub.disabled = false; ub.querySelector("span").textContent = "Thêm ảnh của bạn"; upList(d, c); return }
      const cm = e.target.closest("[data-cmt]");
      if (cm) { cm.disabled = true; try { const r = await rpc("gc_set_cmt", { f_on: cm.checked }); ME.cmt_show = r.cmt_show; K.toast(r.cmt_show ? "Nhân vật yêu thích sẽ hiện trong bình luận" : "Đã ẩn nhân vật yêu thích khỏi bình luận") } catch (x) { K.toast(err(x)); cm.checked = !cm.checked } cm.disabled = false; return }
      const eb = e.target.closest("[data-emo]");
      if (eb) { d.querySelectorAll("[data-emo]").forEach(x => { const on = x === eb; x.classList.toggle("on", on); x.setAttribute("aria-checked", on) }); return }
      const ns = e.target.closest("[data-nks],[data-nkc]");
      if (ns) { const clr = ns.hasAttribute("data-nkc"), nick = clr ? "" : (d.querySelector("#gcnk_i") || {}).value || "", emo = clr ? "" : ((d.querySelector("[data-emo].on") || {}).dataset || {}).emo || "";
        ns.disabled = true;
        try { const r = await rpc("gc_nick_set", { cid: c.id, fnick: nick, femo: emo }); c.nick = r.nick; c.emo = r.emo; d.dataset.ch = "1";
          if (fav && ME && ME.fav && ME.fav.id === c.id) { ME.fav.nick = r.nick; ME.fav.emo = r.emo }
          K.toast(r.nick || r.emo ? `Đã đặt biệt danh: ${(r.emo ? r.emo + " " : "") + (r.nick || "")}` : "Đã xóa biệt danh"); off(); detail(c, L, "1") } catch (x) { K.toast(err(x)); ns.disabled = false }
        return }
      const ud = e.target.closest("[data-udel]");
      if (ud) { ud.disabled = true; try { const r = await rpc("gc_uimg_del", { fid: +ud.dataset.udel }); try { (await ST.client()).storage.from("gc-img").remove([r.path]) } catch (x) { } K.toast("Đã rút lại ảnh") } catch (x) { K.toast(err(x)) } upList(d, c); return }
      const rb = e.target.closest("[data-rel]");
      if (rb) { // bấm hai lần để chắc chắn
        if (!rb.classList.contains("ask")) { rb.classList.add("ask"); rb.textContent = `Bấm lần nữa để thả, nhận ${n0(relv * st)} mảnh`; clearTimeout(rb.t); rb.t = setTimeout(() => { rb.classList.remove("ask"); rb.textContent = `Thả ${c.name}` }, 4000); return }
        clearTimeout(rb.t); rb.disabled = true;
        try { const R = await rpc("gc_release", { cid: c.id }); ME = { ...ME, ...R }; K.toast(`Đã thả ${c.name}, nhận ${n0(R.released)} mảnh. Bạn có ${n0(R.shards)} mảnh.`); d.dataset.ch = "1"; close() } catch (x) { K.toast(err(x)); rb.disabled = false; rb.classList.remove("ask") }
        return }
      const ub = e.target.closest("[data-tup]");
      if (ub) { // bấm hai lần để chắc chắn
        const lb = ub.querySelector("span");
        if (!ub.classList.contains("ask")) { ub.classList.add("ask"); lb.textContent = `Bấm lần nữa để dùng ${n0(upCost)} mảnh`; clearTimeout(ub.t); ub.t = setTimeout(() => { ub.classList.remove("ask"); lb.textContent = `Đột phá lên Bậc ${ROM[tier + 1]}` }, 4000); return }
        clearTimeout(ub.t); ub.disabled = true;
        try { const R = await rpc("gc_tier_up", { cid: c.id }); ME = { ...ME, ...R }; delete ME.got; window.SEI?.flash("celebrate", 6000); K.toast(`${c.name} đã đột phá lên Bậc ${ROM[R.tier]}! Còn ${n0(R.shards)} mảnh.`);
          const nc = { ...c, ...(R.got || {}), tier: R.tier, lock: false, view: false }, i = L.indexOf(c); if (i >= 0) L[i] = nc; JUSTUP = c.id; off(); detail(nc, L, "1") } catch (x) { K.toast(err(x)); ub.disabled = false; ub.classList.remove("ask") }
        return }
      const bb = e.target.closest("[data-buy]");
      if (bb) { // bấm hai lần để chắc chắn, tránh đổi nhầm
        if (!bb.classList.contains("ask")) { bb.classList.add("ask"); bb.querySelector("span").textContent = `Bấm lần nữa để đổi ${n0(cost)} mảnh`; clearTimeout(bb.t); bb.t = setTimeout(() => { bb.classList.remove("ask"); bb.querySelector("span").textContent = mine ? "Đổi mảnh lấy thêm 1 sao" : "Đổi mảnh lấy nhân vật này" }, 4000); return }
        clearTimeout(bb.t); bb.disabled = true;
        try { const R = await rpc("gc_shard_buy", { cid: c.id }); ME = { ...ME, ...R }; delete ME.got; const g = R.got || {};
          if (g.new) window.SEI?.flash("celebrate", 6000);
          K.toast(g.new ? `Đã nhận ${c.name}! Còn ${n0(R.shards)} mảnh.` : `${c.name} lên ${g.stars} sao. Còn ${n0(R.shards)} mảnh.`);
          const nc = { ...c, ...g, lock: false, view: false }, i = L.indexOf(c); if (i >= 0) L[i] = nc; afterBuy(nc); off(); detail(nc, L, "1") } catch (x) { K.toast(err(x)); bb.disabled = false; bb.classList.remove("ask") }
        return }
      const wb = e.target.closest("[data-wish]");
      if (wb) { wb.disabled = true; try { const r = await rpc("gc_wish_set", { cid: c.id, f_on: !c.wish }); c.wish = !c.wish; wb.classList.toggle("on", c.wish); wb.setAttribute("aria-pressed", c.wish); wb.textContent = c.wish ? "♥ Trong Wishlist" : "♡ Thêm vào Wishlist"; d.dataset.ch = "1"; K.toast(c.wish ? `Đã thêm ${c.name} vào Wishlist (${r.n}/${WMAX})` : `Đã bỏ ${c.name} khỏi Wishlist`) } catch (x) { K.toast(err(x)) } wb.disabled = false; return }
      if (e.target.closest("[data-share]")) { // link riêng của nhân vật
        const url = location.href.split("#")[0] + "#gacha/nv/" + c.id;
        try { if (navigator.share && matchMedia("(pointer:coarse)").matches) await navigator.share({ title: c.name, url }); else { await navigator.clipboard.writeText(url); K.toast("Đã sao chép link của " + c.name) } } catch (x) { if (x && x.name !== "AbortError") K.toast(url) }
        return }
      const b = e.target.closest("[data-fv]"); if (!b) return; b.disabled = true;
      try { ME = await rpc("gc_set_fav", { cid: fav ? null : c.id }); FAV = fav ? null : c.id; K.toast(fav ? "Đã bỏ nhân vật yêu thích" : `Đã đặt ${c.name} lên hồ sơ`); d.dataset.ch = "1"; off(); detail(c, L, "1") } catch (x) { K.toast(err(x)); b.disabled = false } };
    // Nghiêng thẻ theo chuột cho cảm giác thẻ thật
    const tc = d.querySelector(".gcdi");
    if (!RM.matches && matchMedia("(hover:hover)").matches) { tc.onpointermove = e => { const r = tc.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; tc.style.setProperty("--rx", (-y * 12).toFixed(2) + "deg"); tc.style.setProperty("--ry", (x * 14).toFixed(2) + "deg"); tc.style.setProperty("--gx", (x * 100 + 50).toFixed(1) + "%"); tc.style.setProperty("--gy", (y * 100 + 50).toFixed(1) + "%") }; tc.onpointerleave = () => { tc.style.removeProperty("--rx"); tc.style.removeProperty("--ry") } }
    if (d.querySelector(".gcuw")) upList(d, c);
    setTimeout(() => d.querySelector(".gcdxx").focus(), 30);
  }

  /* ---------- Ảnh người dùng tự thêm: cắt 3:4, nén WebP, gửi lên Supabase Storage, chờ duyệt ---------- */
  async function upList(d, c) {
    const box = d.querySelector(".gcuw"); if (!box) return;
    let U; try { U = await rpc("gc_uimg_mine", { cid: c.id }) } catch (e) { box.querySelector(".gcuwn").textContent = ""; return }
    d.UM = U; const left = Math.max(0, 3 - (U.used || 0));
    box.querySelector(".gcuwn").textContent = U.admin ? "Quản trị viên: ảnh được thêm ngay, không giới hạn." : `Còn ${left}/3 lượt gửi ảnh. Ảnh cần quản trị viên duyệt trước khi mọi người thấy.`;
    box.querySelector("[data-up]").disabled = !U.admin && left <= 0;
    box.querySelector(".gcuwl").innerHTML = (U.items || []).map(x => `<figure class="${x.status}"><img src="${esc(x.url)}" alt="" loading="lazy"><figcaption>${x.status === "no" ? "Bị từ chối" : "Chờ duyệt"}</figcaption><button type="button" data-udel="${x.id}" aria-label="${x.status === "no" ? "Xóa ảnh bị từ chối" : "Rút lại ảnh đang chờ duyệt"}">${IC.x}</button></figure>`).join("");
  }
  async function upImg(c, blob) {
    const me = K.me(); if (!me) throw new Error("Cần đăng nhập");
    const sb = await ST.client(), ext = blob.type === "image/webp" ? "webp" : blob.type === "image/png" ? "png" : "jpg";
    const path = `${me.id}/${c.id}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const up = await sb.storage.from("gc-img").upload(path, blob, { contentType: blob.type, cacheControl: "31536000", upsert: false });
    if (up.error) throw new Error(/row-level|policy/i.test(up.error.message || "") ? "Bạn đã tải lên quá nhiều ảnh. Rút lại vài ảnh cũ rồi thử lại." : "Không tải được ảnh lên: " + up.error.message);
    const url = sb.storage.from("gc-img").getPublicUrl(path).data.publicUrl;
    try { return await rpc("gc_uimg_add", { cid: c.id, furl: url, fpath: path }) } catch (e) { sb.storage.from("gc-img").remove([path]).catch(() => { }); throw e }
  }
  // Khung cắt: kéo để dời ảnh, lăn chuột, chụm hai ngón hoặc kéo thanh để phóng to. Xuất 600x800.
  function cropper(c, admin) {
    return new Promise(done => {
      const o = document.createElement("div"); o.className = "gccr"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", "Cắt ảnh cho " + c.name);
      o.innerHTML = `<div class="gccrb"><h4>Ảnh mới cho ${esc(c.name)}</h4>
<label class="gccrf"><input type="file" accept="image/*" hidden><span>${IC.img}Chọn ảnh từ máy</span></label>
<div class="gccrs" hidden><canvas width="600" height="800" aria-label="Khung cắt ảnh, kéo để dời ảnh"></canvas><i class="gccrg" aria-hidden="true"></i></div>
<div class="gccrz" hidden><span aria-hidden="true">−</span><input type="range" min="1" max="4" step="0.01" value="1" aria-label="Phóng to"><span aria-hidden="true">+</span></div>
<p class="gccrh">Ảnh được cắt theo khung dọc 3:4 giống thẻ nhân vật. Kéo để chọn phần muốn giữ, phóng to để lấy cận mặt. Không gửi ảnh gợi dục hoặc khoe thân; ảnh như vậy sẽ bị từ chối.${admin ? "" : " Quản trị viên duyệt xong thì mọi người mới thấy ảnh này."}</p>
<div class="gccra"><button type="button" class="gccrx" data-c="no">Hủy</button><button type="button" class="gcgo" data-c="ok" disabled><b>Gửi ảnh</b></button></div></div>`;
      document.body.append(o);
      const cv = o.querySelector("canvas"), g = cv.getContext("2d"), fi = o.querySelector("input[type=file]"), zr = o.querySelector("input[type=range]"), W = 600, H = 800;
      let im = null, base = 1, z = 1, ox = 0, oy = 0;
      const clamp = () => { const s = base * z, w = im.width * s, h = im.height * s; ox = Math.min(0, Math.max(W - w, ox)); oy = Math.min(0, Math.max(H - h, oy)) };
      const draw = () => { if (!im) return; clamp(); g.fillStyle = "#000"; g.fillRect(0, 0, W, H); g.imageSmoothingQuality = "high"; g.drawImage(im, ox, oy, im.width * base * z, im.height * base * z) };
      const zoomAt = (nz, cx = W / 2, cy = H / 2) => { nz = Math.min(4, Math.max(1, nz)); const k = nz / z; ox = cx - (cx - ox) * k; oy = cy - (cy - oy) * k; z = nz; zr.value = z; draw() };
      const fin = v => { window.removeEventListener("keydown", key, true); o.remove(); done(v) };
      const key = e => { if (e.key === "Escape") { e.stopPropagation(); fin(null) } else if (im && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key) && document.activeElement === cv) { e.preventDefault(); ox += e.key === "ArrowLeft" ? 20 : e.key === "ArrowRight" ? -20 : 0; oy += e.key === "ArrowUp" ? 20 : e.key === "ArrowDown" ? -20 : 0; draw() } };
      window.addEventListener("keydown", key, true);
      fi.onchange = () => { const f = fi.files && fi.files[0]; if (!f) return; if (!/^image\//.test(f.type)) return K.toast("Hãy chọn một tệp ảnh");
        const u = URL.createObjectURL(f), x = new Image(); x.onload = () => { URL.revokeObjectURL(u); if (x.width < 240 || x.height < 320) return K.toast("Ảnh quá nhỏ. Cần ảnh rộng ít nhất 240 và cao ít nhất 320 điểm ảnh.");
          im = x; base = Math.max(W / x.width, H / x.height); z = 1; zr.value = 1; ox = (W - x.width * base) / 2; oy = (H - x.height * base) / 2;
          o.querySelector(".gccrs").hidden = o.querySelector(".gccrz").hidden = false; o.querySelector(".gccrf span").lastChild.textContent = "Chọn ảnh khác"; o.querySelector("[data-c=ok]").disabled = false; cv.tabIndex = 0; draw() };
        x.onerror = () => { URL.revokeObjectURL(u); K.toast("Không đọc được ảnh này. Thử ảnh JPG, PNG hoặc WebP.") }; x.src = u };
      zr.oninput = () => zoomAt(+zr.value);
      const pts = new Map(); let pinch = 0;
      const sc = () => W / cv.getBoundingClientRect().width;
      cv.onpointerdown = e => { if (!im) return; cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y) } };
      cv.onpointermove = e => { const p = pts.get(e.pointerId); if (!p) return; const k = sc();
        if (pts.size === 1) { ox += (e.clientX - p.x) * k; oy += (e.clientY - p.y) * k; pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); draw() }
        else { pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); const [a, b] = [...pts.values()], dd = Math.hypot(a.x - b.x, a.y - b.y), r = cv.getBoundingClientRect(); if (pinch) zoomAt(z * dd / pinch, ((a.x + b.x) / 2 - r.left) * k, ((a.y + b.y) / 2 - r.top) * k); pinch = dd } };
      cv.onpointerup = cv.onpointercancel = e => { pts.delete(e.pointerId); pinch = 0 };
      cv.onwheel = e => { if (!im) return; e.preventDefault(); const r = cv.getBoundingClientRect(), k = sc(); zoomAt(z * (e.deltaY < 0 ? 1.08 : 1 / 1.08), (e.clientX - r.left) * k, (e.clientY - r.top) * k) };
      o.onclick = async e => { const b = e.target.closest("[data-c]"); if (e.target === o) return fin(null); if (!b) return; if (b.dataset.c === "no") return fin(null);
        b.disabled = true; const enc = (t, q) => new Promise(r => cv.toBlob(r, t, q));
        let q = .86, bl = await enc("image/webp", q); if (!bl || bl.type !== "image/webp") { q = .88; bl = await enc("image/jpeg", q) }
        while (bl && bl.size > 560000 && q > .5) { q -= .08; bl = await enc(bl.type, q) }
        fin(bl) };
      setTimeout(() => o.querySelector(".gccrf").focus && o.querySelector(".gccrf input").focus(), 30);
    });
  }

  /* ---------- Thành tựu: mốc sưu tập và thưởng trọn bộ. Máy chủ tự kiểm tra, người chơi bấm nhận ---------- */
  // Huy chương: dây đeo + mặt tròn, màu theo bậc (đồng, bạc, vàng, tím, cầu vồng), biểu tượng theo loại mốc
  const MG = {
    own: '<path d="M24 42s-8.5-5.2-8.5-11c0-3.1 2.3-5.2 4.8-5.2 1.6 0 2.9.8 3.7 2.1.8-1.3 2.1-2.1 3.7-2.1 2.5 0 4.8 2.1 4.8 5.2 0 5.8-8.5 11-8.5 11z"/>',
    ssr: '<path d="M19.5 26h9l4 5.2L24 42.5l-8.5-11.3z"/><path d="M15.5 31.2h17M19.5 26l4.5 16.5L28.5 26" fill="none" stroke="var(--mc)" stroke-width="1.1" stroke-linejoin="round"/>',
    ur: '<path d="M15 41h18l1.6-12.5-5.8 4.6L24 25.5l-4.8 7.6-5.8-4.6z"/><circle cx="24" cy="24.5" r="1.8"/><circle cx="14.6" cy="27.8" r="1.6"/><circle cx="33.4" cy="27.8" r="1.6"/>',
    ser: '<path d="M15.5 27.5c3-1 6-.6 7.5.9v13.6c-1.5-1.5-4.5-1.9-7.5-.9zM32.5 27.5c-3-1-6-.6-7.5.9v13.6c1.5-1.5 4.5-1.9 7.5-.9z"/>',
    max: '<path d="M24 24.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.4L24 39.3l-5.8 3 1.1-6.4-4.7-4.6 6.5-.9z"/>',
    brk: '<path d="M26.5 24 17 35h6l-2.5 8L31 31.5h-6z"/>',
    brk3: '<path d="M24 24.5 30 30l-6 5.5-6-5.5z"/><path d="M17 35.5 21 39l-4 3.5-4-3.5zM31 35.5l4 3.5-4 3.5-4-3.5z"/>',
    rolls: '<path d="M24 25.2a8.8 8.8 0 1 0 8.5 6.5h-3.3a5.7 5.7 0 1 1-5.2-3.4v3.2l5.4-4.8-5.4-4.8z"/>',
    char: '<circle cx="24" cy="29.5" r="4.2"/><path d="M15.5 42.5c.8-4.9 4.3-7.6 8.5-7.6s7.7 2.7 8.5 7.6z"/><path d="M24 21.5l1.1 2.2 2.4.3-1.8 1.6.5 2.4-2.2-1.2-2.2 1.2.5-2.4-1.8-1.6 2.4-.3z"/>',
    set: '<circle cx="18" cy="30" r="3.2"/><circle cx="30" cy="30" r="3.2"/><circle cx="24" cy="27" r="3.6"/><path d="M12.5 42c.5-3.8 2.8-6 5.5-6 1.3 0 2.5.5 3.4 1.4M35.5 42c-.5-3.8-2.8-6-5.5-6-1.3 0-2.5.5-3.4 1.4"/><path d="M17.5 42.5c.7-4.6 3.3-7.2 6.5-7.2s5.8 2.6 6.5 7.2z"/>'
  };
  const MT = [["#e9a46a", "#a8572a", "#5a3a8a"], ["#eef2f8", "#9aa6b8", "#3b5b9c"], ["#ffe07a", "#d99a00", "#c0392b"], ["#e3c2ff", "#9b45f5", "#6c2bd9"], ["#ffd1f6", "#ff5ef0", "#2bb7c9"]];
  function medal(t, tier) { const [a, b, rb] = MT[Math.min(4, Math.max(0, tier))], id = "gcm" + (++medal.n);
    return `<svg class="gcmd${tier >= 4 ? " rb" : ""}" viewBox="0 0 48 56" aria-hidden="true" style="--mc:${b}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><path d="M11 1h9l8.5 19h-9zM37 1h-9l-8.5 19h9z" fill="${rb}"/><path d="M28 1h9l-8.5 19h-9z" fill="#0000002e"/><path d="M15.5 1 24 20M32.5 1 24 20" stroke="#ffffff40" stroke-width="1"/><circle cx="24" cy="34" r="19" fill="url(#${id})"/><circle cx="24" cy="34" r="15.2" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.4" stroke-dasharray="2.2 2.2"/><g fill="#fff" fill-opacity=".95">${MG[t] || MG.max}</g><path d="M10 27a16 16 0 0 1 12-11" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2.2" stroke-linecap="round"/></svg>` }
  medal.n = 0;
  const AT = () => ({ own: ["Bộ sưu tập", v => `Có ${n0(v)} waifu`], ssr: [`${rn(4)} trở lên`, v => `Có ${n0(v)} nhân vật ${rn(4)} hoặc ${rn(5)}`], ur: [rn(5), v => `Có ${n0(v)} nhân vật ${rn(5)}`],
    ser: ["Số bộ trọn vẹn", v => `Sưu tập đủ ${n0(v)} bộ`], max: ["Đủ sao", v => `${n0(v)} nhân vật đạt tối đa sao`], brk: ["Đột phá", v => `${n0(v)} thẻ đã đột phá`], brk3: ["Bậc III", v => `${n0(v)} thẻ đạt Bậc III`], rolls: ["Lượt quay", v => `Quay tổng cộng ${n0(v)} lượt`],
    char: ["Nhân vật đặc biệt", (v, x) => x && x.chars && x.chars.length === 1 ? `Sở hữu ${x.chars[0].name}` : "Sở hữu nhân vật được chọn"],
    set: ["Nhóm nhân vật", (v, x) => `Có đủ ${n0(v)}${x && x.chars ? ` trong ${n0(x.chars.length)}` : ""} nhân vật của nhóm`] });
  const IKN = { title: "Danh hiệu", frame: "Khung ảnh", badge: "Huy hiệu", name_color: "Màu tên", name_fx: "Hiệu ứng tên", avatar_fx: "Hiệu ứng ảnh đại diện", profile_bg: "Nền hồ sơ", banner: "Biểu ngữ", comment_frame: "Khung bình luận", card_fx: "Hiệu ứng thẻ" };
  const rwChips = x => `${+x.free ? `<span class="gcrw">+${n0(x.free)} lượt quay</span>` : ""}${+x.shard ? `<span class="gcrw sd">${SHARD}+${n0(x.shard)}</span>` : ""}${x.item ? `<span class="gcrw it">${x.it_name ? `${esc(IKN[x.it_kind] || "Vật phẩm")}: ${esc(x.it_name)}` : "Kèm vật phẩm Tu luyện"}</span>` : ""}`;
  const rwText = r => r ? (r.n ? `Đã nhận ${n0(r.n)} phần thưởng: ` : `${r.name}: `) + [+r.free ? `${n0(r.free)} lượt quay` : "", +r.shard ? `${n0(r.shard)} mảnh` : "", r.it_name ? `"${r.it_name}"` : r.items || r.item ? "vật phẩm Tu luyện" : ""].filter(Boolean).join(", ") : "Đã nhận thưởng";
  const day = t => new Date(t).toLocaleDateString("vi-VN");
  let JUST = new Set();
  async function pAch() {
    shell("thanh-tuu", `<div class="gcah gcsk2" style="height:150px"></div>${'<div class="gcat gcsk2"></div>'.repeat(3)}`);
    let A, NEAR = []; try { [A, NEAR] = await Promise.all([rpc("gc_ach"), rpc("gc_series", { fq: "", fsort: "mine", fpage: 0, fsize: 12 }).then(r => r.items || []).catch(() => [])]) } catch (e) { $("#gcb").innerHTML = `<p class="empty">${esc(err(e))}</p>`; return }
    if (!$("#gcb")) return;
    const T = AT(), S = A.stats || {}, items = A.items || [], ser = A.ser || [];
    const ready = items.filter(x => !x.got && x.prog >= x.v).length + ser.filter(x => !x.got).length, gotN = items.filter(x => x.got).length;
    ME.ach_n = ready; ME.shards = A.shards;
    const groups = ["char", "set", ...Object.keys(T).filter(t => t !== "char" && t !== "set")].map(t => [t, items.filter(x => x.t === t).sort((a, b) => (b.vip ? 1 : 0) - (a.vip ? 1 : 0) || a.v - b.v)]).filter(([, L]) => L.length);
    const tile = (x, i) => { const st = x.got ? "got" : x.prog >= x.v ? "ready" : "lock", k = "m:" + x.id, cs = x.chars || [];
      return `<div class="gcat ${st}${x.vip ? " vip" : ""}${cs.length ? " wc" : ""}${JUST.has(k) ? " pop" : ""}">${x.vip ? '<i class="gcvipa" aria-hidden="true"></i>' : ""}${medal(x.t, x.vip ? 4 : i)}<div class="gcatx">${x.vip ? '<em class="gcvipt">Siêu hiếm</em>' : ""}<b>${esc(x.name)}</b><small>${esc(T[x.t][1](x.v, x))}${x.n_got != null ? `, ${+x.n_got ? `${n0(x.n_got)} người đã đạt` : "chưa ai đạt"}` : ""}</small>
${cs.length ? `<span class="gcatc">${cs.slice(0, 10).map(c => `<button type="button" class="gcatci${c.own ? " own" : ""}${c.m ? " my" : ""}" data-acc="${c.id}" title="${esc(c.name)}${c.own ? ", đã có" : ", chưa có"}" aria-label="${esc(c.name)}${c.own ? ", đã có" : ", chưa có"}">${okImg(c.img) ? `<img src="${esc(c.img)}" alt="" loading="lazy" referrerpolicy="no-referrer" style="${imgSt(c)}">` : ""}${c.own ? '<i aria-hidden="true">✓</i>' : ""}</button>`).join("")}${cs.length > 10 ? `<em>+${n0(cs.length - 10)}</em>` : ""}</span>` : ""}
<span class="gcatp"><i class="gcbar"><i style="width:${Math.min(100, x.prog / x.v * 100).toFixed(1)}%"></i></i><em>${n0(x.prog)}/${n0(x.v)}</em></span>
<span class="gcrwr"><span class="gcrws">${rwChips(x)}</span>${st === "got" ? `<span class="gcatd">Đã nhận ${day(x.got)}</span>` : st === "ready" ? `<button type="button" class="btn pri sm" data-ac="${esc(k)}">Nhận</button>` : ""}</span></div></div>` };
    const near = NEAR.filter(x => x.have > 0 && x.have < x.total && x.total >= (A.smin || 1)).slice(0, 6);
    $("#gcb").innerHTML = `<div class="gcah"><span class="gcahm" aria-hidden="true">${medal("ur", 2)}</span><div class="gcahx"><h3>Thành tựu sưu tập</h3><p>Đã nhận ${n0(gotN)}/${n0(items.length)} mốc và ${n0(ser.filter(x => x.got).length)} bộ trọn vẹn. Thưởng là lượt quay miễn phí và mảnh nhân vật.</p></div>
<div class="gcaha">${ready ? `<button type="button" class="gcgo gold" data-ac="*"><b>Nhận tất cả</b><span class="gcpr">${n0(ready)} phần thưởng</span></button>` : '<span class="gcahn">Chưa có phần thưởng mới</span>'}</div></div>
${A.on === false ? '<p class="gcoff">Thành tựu đang tạm tắt.</p>' : ""}
<section class="gcag"><div class="gcagh"><h3>Bộ đã sưu tập đủ</h3><small>Bộ có từ ${n0(A.smin || 3)} waifu trở lên. Đủ hết waifu của bộ là nhận thưởng.</small></div>
${ser.length ? `<div class="gcsr2">${ser.map(x => `<div class="gcsrr${x.got ? " got" : ""}${JUST.has("s:" + x.s) ? " pop" : ""}">${medal("ser", Math.min(4, Math.floor(x.total / 10)))}<div class="gcatx"><b>${esc(x.s)}</b><small>Đủ ${n0(x.total)}/${n0(x.total)} waifu</small><span class="gcrwr"><span class="gcrws">${rwChips(x)}</span>${x.got ? `<span class="gcatd">Đã nhận ${day(x.got)}</span>` : `<button type="button" class="btn pri sm" data-ac="${esc("s:" + x.s)}">Nhận</button>`}</span></div></div>`).join("")}</div>` : '<p class="gcahe">Chưa trọn bộ nào. Mở Bộ sưu tập, chọn "Theo bộ" để xem bộ nào sắp đủ.</p>'}
${near.length ? `<h4 class="gcnh">Sắp trọn bộ</h4><div class="gcnr">${near.map(x => `<button type="button" class="gcnri" data-ns="${esc(x.s)}"><span class="gcst3">${(x.imgs || []).slice(0, 2).map(u => okImg(u) ? `<img src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : "<i></i>").join("")}</span><span><b>${esc(x.s)}</b><i class="gcbar"><i style="width:${(x.have / x.total * 100).toFixed(1)}%"></i></i><small>Còn thiếu ${n0(x.total - x.have)} waifu</small></span></button>`).join("")}</div>` : ""}</section>
${groups.map(([t, L]) => `<section class="gcag"><div class="gcagh"><h3>${esc(T[t][0])}</h3><small>${t === "char" || t === "set" ? "Do quản trị viên chọn. Bấm vào ảnh để xem nhân vật." : `Hiện tại: ${n0(S[t])}`}</small></div><div class="gcal2">${L.map(tile).join("")}</div></section>`).join("")}`;
    JUST = new Set();
    $("#gcb").onclick = async e => {
      const ac = e.target.closest("[data-acc]"); if (ac) { const all = items.flatMap(x => x.chars || []), c = all.find(y => String(y.id) === ac.dataset.acc); if (c) { try { const full = await rpc("gc_char", { cid: c.id }); detail(full ? { ...full, myv: full.m && full.lock ? 1 : 0 } : { ...c, lock: !c.own, myv: c.m ? 1 : 0 }) } catch (x) { detail({ ...c, lock: !c.own }) } } return }
      const ns = e.target.closest("[data-ns]"); if (ns) { const x = near.find(y => y.s === ns.dataset.ns); F.view = "series"; F.ser = ns.dataset.ns; F.si = x || null; location.hash = "#gacha/bo-suu-tap"; return }
      const b = e.target.closest("[data-ac]"); if (!b) return; const k = b.dataset.ac; $("#gcb").querySelectorAll("[data-ac]").forEach(x => x.disabled = true);
      try { const R = k === "*" ? await rpc("gc_ach_claim_all") : await rpc("gc_ach_claim", { fk: k });
        ME = { ...ME, ...R }; delete ME.reward; K.toast(rwText(R.reward));
        JUST = new Set(k === "*" ? [...items.filter(x => !x.got && x.prog >= x.v).map(x => "m:" + x.id), ...ser.filter(x => !x.got).map(x => "s:" + x.s)] : [k]);
        const y = scrollY; await pAch(); scrollTo(0, y) } catch (x) { K.toast(err(x)); $("#gcb").querySelectorAll("[data-ac]").forEach(z => z.disabled = false) } };
  }

  /* ---------- Xếp hạng ---------- */
  async function pBoard() {
    shell("xep-hang", '<p class="empty">Đang tải...</p>');
    let L; try { L = await rpc("gc_board", { lim: 50 }) } catch (e) { $("#gcb").innerHTML = `<p class="empty">${esc(err(e))}</p>`; return }
    const uid = K.me() && K.me().id;
    const P = (ME && ME.cfg && ME.cfg.points) || [1, 3, 10, 30, 100];
    $("#gcb").innerHTML = `<details class="gcpth"><summary>Điểm được tính thế nào?</summary><p>Mỗi thẻ tính điểm theo độ hiếm nhân với số sao: ${RN.map((_, i) => `${esc(rn(i + 1))} ${n0(P[i])}`).join(", ")}${ME && ME.cfg && +ME.cfg.myth_pts ? `, Thần thoại ${n0(ME.cfg.myth_pts)}` : ""}. Thẻ đã đột phá được cộng thêm như ${n0((ME && ME.cfg && ME.cfg.tier_pts) || 3)} sao mỗi bậc. Vì thế người có ít nhân vật nhưng nhiều thẻ hiếm vẫn có thể đứng trên.</p></details>` + (L.length ? `<ol class="gclb">${L.map((x, i) => `<li class="${[i < 3 ? "top t" + (i + 1) : "", x.id === uid ? "me" : ""].join(" ").trim()}"><span class="gcrk">${i + 1}</span><span class="gcav">${okImg(x.avatar) ? `<img src="${esc(x.avatar)}" alt="" referrerpolicy="no-referrer">` : esc([...(x.name || "?")][0])}</span><a class="gcnm" href="#tg/${esc(x.id)}">${esc(x.name || "Ẩn danh")}</a>${x.fav ? `<span class="gcfm r${x.fav.r}${x.fav.m ? " my" : ""}" title="${esc((x.fav.nick || x.fav.emo ? ((x.fav.emo || "") + " " + (x.fav.nick || "")).trim() + " (" + x.fav.name + ")" : x.fav.name))}">${okImg(x.fav.img) ? `<img src="${esc(x.fav.img)}" alt="" referrerpolicy="no-referrer" style="${imgSt(x.fav)}">` : ""}${x.fav.emo ? `<i class="gcfme">${esc(x.fav.emo)}</i>` : ""}</span>` : '<span class="gcfm none" title="Chưa chọn nhân vật yêu thích">Chưa chọn</span>'}<span class="gcsc"><b>${n0(x.score)} <small class="gcpt">điểm</small></b><small>${n0(x.owned)} nhân vật</small></span></li>`).join("")}</ol>` : '<p class="empty">Chưa có ai sưu tầm. Bạn sẽ là người đầu tiên!</p>');
  }

  /* ---------- Vào trang ---------- */
  const ROUTES = ["gacha", "suu-tam"];
  async function route(a, b) {
    if (a === "suu-tam") { location.replace("#gacha" + (b ? "/" + b : "")); return } // địa chỉ cũ
    if (!acctOn()) { app.innerHTML = '<section class="sec"><p class="empty">Gacha cần bật tài khoản người đọc (Supabase) trước.</p></section>'; return }
    app.innerHTML = '<section class="sec"><p class="empty">Đang tải...</p></section>';
    try { if (!sb) sb = await ST.client() } catch (e) { app.innerHTML = `<section class="sec"><p class="empty">${esc(err(e))}</p></section>`; return } // chờ phiên đăng nhập sẵn sàng
    if (!K.me()) { app.innerHTML = K.gate(); return }
    try { ME = await rpc("gc_me") } catch (e) { app.innerHTML = `<section class="sec"><p class="empty">${esc(err(e))}</p></section>`; return }
    if (ME.daily_gift) { const g = ME.daily_gift; K.toast(`Quà Gacha hôm nay: ${[+g.free ? `${n0(g.free)} lượt quay miễn phí` : "", +g.stones ? `${n0(g.stones)} ${K.cur()}` : ""].filter(Boolean).join(" và ")}`); delete ME.daily_gift; K.refresh && K.refresh() }
    if (OFF() && (!b || b === "")) { F.view = "mine"; history.replaceState(null, "", "#gacha/bo-suu-tap"); return pCol() }
    FAV = ME.fav ? ME.fav.id : null;
    if (b === "nv") { // link riêng của một nhân vật: mở Bộ sưu tập phía sau rồi mở cửa sổ chi tiết
      const id = +(location.hash.split("/")[2] || 0); F.view = "all"; F.ser = ""; pCol();
      try { const c = await rpc("gc_char", { cid: id }); if (c) detail(c, null); else K.toast("Không tìm thấy nhân vật này") } catch (e) { K.toast(err(e)) }
      history.replaceState(null, "", "#gacha/bo-suu-tap"); return }
    if (b === "bo-suu-tap") return pCol(); if (b === "thanh-tuu") return pAch(); if (b === "lich-su") return pHist(); if (b === "xep-hang") return pBoard(); return pRoll();
  }

  /* Đếm chương đã đọc cho Gacha: ở lại một chương đủ 40 giây thì tính, mỗi chương chỉ tính một lần.
     Web gọi KGC.read(khóa chương) khi mở chương; rời chương trước 40 giây thì không tính. */
  let RT = 0;
  function read(k, tries = 0) {
    clearTimeout(RT); if (!k) return;
    // Mở thẳng một chương khi tài khoản chưa tải xong: đợi rồi thử lại, để chương đầu tiên vẫn được tính
    if (!acctOn() || !K.me()) { if (tries < 8) RT = setTimeout(() => read(k, tries + 1), 1500); return }
    const h = location.hash, seen = (() => { try { return JSON.parse(sessionStorage.getItem("kgcr") || "[]") } catch (e) { return [] } })();
    if (seen.includes(k)) return;
    RT = setTimeout(async () => {
      if (location.hash !== h || document.hidden) return;
      try { await rpc("gc_read", { k }); seen.push(k); sessionStorage.setItem("kgcr", JSON.stringify(seen.slice(-300))) } catch (e) {}
    }, 40000);
  }

  /* Thẻ nhân vật yêu thích trên trang hồ sơ */
  async function profileCard(uid, box) {
    if (!box || !acctOn()) return;
    let P; try { P = await rpc("gc_public", { ids: [uid] }) } catch (e) { return }
    const x = P && P[uid]; if (!x || (!x.fav && !x.owned)) return;
    const el = document.createElement("div"); el.className = "tgcard gcpf";
    el.innerHTML = `<h2>Gacha <small>${n0(x.owned)} nhân vật, ${n0(x.score)} điểm</small></h2>${x.fav ? `<div class="gcpfx">${card(x.fav, { fav: true })}<p class="mu">Nhân vật yêu thích</p></div>` : ""}`;
    box.append(el);
  }

  const css = document.createElement("style");
  css.textContent = `
@property --ga{syntax:"<angle>";inherits:false;initial-value:0deg}
.gcp,.gcov,.gcpf{--r1:#9aa3b5;--r2:#3f97ff;--r3:#b25cff;--r4:#ffb81f;--r5:#ff4fe6;
 --f1:linear-gradient(150deg,#eef1f6,#8c95a8 45%,#dfe3ea 70%,#7a8396);
 --f2:linear-gradient(150deg,#d4ecff,#2f86f0 45%,#a9d6ff 70%,#1c5fc4);
 --f3:linear-gradient(150deg,#f0dcff,#9b45f5 45%,#e2c0ff 70%,#6a1fc9);
 --f4:linear-gradient(150deg,#fff4c4,#f2a300 40%,#ffe48c 62%,#b86c00 85%,#ffd35a);
 --f5:conic-gradient(from var(--ga),#ff5ef0,#ffd84d,#5effe6,#8f7bff,#ff5ef0);
 --gold:linear-gradient(180deg,#fff0a8 0%,#ffc93d 45%,#f19c00 100%);--night:#100926}
.gcgate{text-align:center;padding:40px 20px}.gcgate p{max-width:52ch;margin:8px auto 16px;color:var(--mu)}.gcgate .acts{justify-content:center}
.gchd{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 10px}.gchd h2{margin:0;font-family:var(--fd);font-size:1.45rem}
.gcbal{display:inline-flex;align-items:center;gap:6px;padding:6px 14px 6px 10px;border-radius:999px;background:var(--s1);font-size:.95rem;box-shadow:inset 0 0 0 1px var(--bd)}.gcbal .kst{width:20px;height:20px}
.gctb{display:flex;gap:4px;margin:0 0 18px;padding:4px;border-radius:14px;background:var(--s1);width:max-content;max-width:100%;overflow-x:auto}
.gctb a{padding:8px 18px;border-radius:10px;font-weight:600;font-size:.92rem;color:var(--mu);text-decoration:none;white-space:nowrap}
.gctb a.on{background:var(--bg);color:var(--tx);box-shadow:0 1px 3px #0002,inset 0 -2px 0 var(--ac)}
/* ---- Sân khấu vòng quay ---- */
.gcst{position:relative;isolation:isolate;overflow:hidden;border-radius:24px;color:#fff;min-height:330px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,440px);align-items:center;
 background:radial-gradient(60% 80% at 74% 46%,#7a2bbf 0,#4a1780 30%,transparent 65%),radial-gradient(50% 70% at 8% 110%,#2048a8aa,transparent 65%),linear-gradient(165deg,#170b38,#100926 55%,#0a0619);box-shadow:0 20px 40px -24px #4a1780}
.gcsk{position:absolute;inset:0;z-index:-1;pointer-events:none;background-image:radial-gradient(1.2px 1.2px at 12% 18%,#fff,transparent),radial-gradient(1px 1px at 32% 72%,#fff,transparent),radial-gradient(1.4px 1.4px at 58% 22%,#ffe9a8,transparent),radial-gradient(1px 1px at 82% 64%,#fff,transparent),radial-gradient(1.2px 1.2px at 46% 46%,#d6c4ff,transparent),radial-gradient(1px 1px at 92% 12%,#fff,transparent),radial-gradient(1px 1px at 6% 58%,#fff,transparent),radial-gradient(1.3px 1.3px at 68% 88%,#fff,transparent);background-size:260px 220px;animation:gctw 5s ease-in-out infinite alternate;opacity:.85}
@keyframes gctw{to{opacity:.35;background-position:6px -4px}}
.gcstx{padding:30px 10px 30px 32px;position:relative}
.gcey{margin:0 0 4px;font-size:.82rem;color:#ffd97a;font-weight:600}
.gcst h3{margin:0 0 8px;font-family:var(--fd);font-size:clamp(1.6rem,3vw,2.2rem);line-height:1.15;background:linear-gradient(180deg,#fff 30%,#ffd6fb);-webkit-background-clip:text;background-clip:text;color:transparent;text-shadow:0 0 30px #ff4fe644}
.gcsub{margin:0 0 18px;color:#dcd3f5;max-width:46ch;line-height:1.55;font-size:.95rem}
.gcmt{display:grid;grid-template-columns:repeat(2,minmax(0,220px));gap:12px;margin:0 0 20px}
.gcm{padding:10px 12px;border-radius:14px;background:#ffffff12;box-shadow:inset 0 0 0 1px #ffffff1f;backdrop-filter:blur(4px)}
.gcm span{display:block;font-size:.76rem;color:#cbbff0}.gcm b{display:block;font-size:1.25rem;margin:2px 0 6px}.gcm b small{font-size:.8rem;font-weight:500;color:#cbbff0}
.gcbar{display:block;height:6px;border-radius:9px;background:#ffffff1f;overflow:hidden}.gcbar>i{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,#8f7bff,#ff4fe6)}.gcbar.pity>i{background:linear-gradient(90deg,#ffb81f,#ff4fe6,#5effe6)}
.gcbtn{display:flex;gap:12px;flex-wrap:wrap}
.gcgo{position:relative;overflow:hidden;display:inline-flex;flex-direction:column;align-items:center;gap:3px;min-width:170px;padding:12px 22px;margin:0;border:0;border-radius:16px;cursor:pointer;font:inherit;color:#fff;background:linear-gradient(180deg,#ffffff2e,#ffffff14);box-shadow:inset 0 0 0 1px #ffffff47,0 8px 20px -10px #000;transition:transform .15s,box-shadow .15s}
.gcgo b{font-size:1.08rem;letter-spacing:.01em}.gcpr{display:inline-flex;align-items:center;gap:4px;font-size:.8rem;opacity:.92}.gcpr .kst{width:15px;height:15px}
.gcgo.gold{color:#3b2300;background:var(--gold);box-shadow:inset 0 1px 0 #fffbe0,inset 0 -3px 0 #c97800,0 10px 24px -10px #ffb81f}
.gcgo::after{content:"";position:absolute;inset:0;background:linear-gradient(110deg,transparent 35%,#fff9 50%,transparent 65%);transform:translateX(-120%);transition:transform .6s}
.gcgo:hover::after{transform:translateX(120%)}.gcgo:hover{transform:translateY(-2px)}.gcgo:active{transform:translateY(1px)}
.gcgo:disabled{opacity:.6;cursor:wait;transform:none}.gcgo:focus-visible{outline:3px solid #fff;outline-offset:3px}
.gcgo.sm{min-width:0;padding:10px 18px}
.gcfree{margin:14px 0 0;font-size:.9rem;color:#fff0b8}.gcfree i{font-style:normal;color:#ffd84d}.gcnote{margin:6px 0 0;font-size:.82rem;color:#b9addb}
.gcsh{position:relative;height:330px}
.gcry{position:absolute;left:50%;top:50%;width:640px;height:640px;margin:-320px 0 0 -320px;pointer-events:none;background:repeating-conic-gradient(from 0deg,#ffffff1c 0 6deg,transparent 6deg 18deg);-webkit-mask:radial-gradient(closest-side,#000 20%,transparent 75%);mask:radial-gradient(closest-side,#000 20%,transparent 75%);animation:gcspin 60s linear infinite}
@keyframes gcspin{to{transform:rotate(1turn)}}
.gcfx{position:absolute;left:50%;top:50%;width:150px;margin:-104px 0 0 -75px;animation:gcfloat 5s ease-in-out infinite alternate}
.gcfx .gcc{width:100%;pointer-events:none}.gcfx .gcbk{width:150px;aspect-ratio:3/4}
.gcfx.f0{--t:translate(-112px,16px) rotate(-12deg) scale(.86);z-index:1}.gcfx.f2{--t:translate(112px,16px) rotate(11deg) scale(.88);z-index:1;animation-delay:-2.5s}.gcfx.f1{--t:translateY(-6px) scale(1.06);z-index:2;animation-delay:-1.2s}.gcfx.solo{--t:scale(1.1)}
.gcfx{transform:var(--t)}@keyframes gcfloat{from{transform:var(--t) translateY(-5px)}to{transform:var(--t) translateY(7px)}}
.gcfx.f1 .gcim{box-shadow:0 18px 40px -10px #ff4fe6aa}
.gcrow{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;margin-top:16px;align-items:start}
.gcread{display:flex;align-items:center;gap:14px;padding:14px 16px;border-radius:16px;background:var(--s1);box-shadow:inset 0 0 0 1px var(--bd)}
.gcread>div{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px;font-size:.88rem}.gcread>div span{color:var(--mu)}.gcread .btn{margin:0;white-space:nowrap}
.gcbk2{flex:0 0 42px;height:42px;border-radius:12px;display:grid;place-items:center;background:linear-gradient(135deg,#8f7bff,#ff4fe6);color:#fff}.gcbk2 svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linejoin:round}
.gcdots{display:flex;gap:4px;margin-top:6px}.gcdots i{width:14px;height:5px;border-radius:3px;background:var(--s2)}.gcdots i.on{background:linear-gradient(90deg,#8f7bff,#ff4fe6)}
.gcrate{padding:14px 16px;border-radius:16px;background:var(--s1);box-shadow:inset 0 0 0 1px var(--bd);font-size:.88rem}.gcrate summary{cursor:pointer;font-weight:700}
.gcrate ul{list-style:none;padding:0;margin:12px 0;display:flex;flex-direction:column;gap:7px}.gcrate li{display:grid;grid-template-columns:44px minmax(0,1fr) 56px;align-items:center;gap:10px}.gcrate li span{text-align:right;font-variant-numeric:tabular-nums}.gcrate p{color:var(--mu);line-height:1.55}
.gcrb{display:block;height:8px;border-radius:9px;background:var(--s2);overflow:hidden}.gcrb>i{display:block;height:100%;border-radius:inherit;background:var(--rcol)}
.gcrb.r1{--rcol:var(--f1)}.gcrb.r2{--rcol:var(--f2)}.gcrb.r3{--rcol:var(--f3)}.gcrb.r4{--rcol:var(--f4)}.gcrb.r5{--rcol:linear-gradient(90deg,#ff5ef0,#ffd84d,#5effe6,#8f7bff)}
/* ---- Nhãn độ hiếm ---- */
.gcr{display:inline-block;font-style:normal;font-weight:900;font-size:.7rem;letter-spacing:.06em;padding:2px 8px 2px;border-radius:6px;color:#fff;background:var(--f1);text-shadow:0 1px 1px #0006;box-shadow:inset 0 0 0 1px #ffffff55}
.gcr.r2,.r2 .gcim .gcr{background:var(--f2)}.gcr.r3,.r3 .gcim .gcr{background:var(--f3)}.gcr.r4,.r4 .gcim .gcr{background:var(--f4);color:#3b2300;text-shadow:0 1px 0 #fff8}.gcr.r5,.r5 .gcim .gcr{background:linear-gradient(90deg,#ff5ef0,#ffd84d,#5effe6,#8f7bff);color:#2a0a3a;text-shadow:0 1px 0 #fff9}
/* ---- Thẻ nhân vật ---- */
.gcg{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:16px}
.gcc{all:unset;box-sizing:border-box;cursor:pointer;display:block;min-width:0;--fr:var(--f1);--gw:#0000}
.gcc.r2{--fr:var(--f2)}.gcc.r3{--fr:var(--f3);--gw:#b25cff55}.gcc.r4{--fr:var(--f4);--gw:#ffb81f77}.gcc.r5{--fr:var(--f5);--gw:#ff4fe688}
.gcim{position:relative;display:block;aspect-ratio:3/4;padding:3px;border-radius:14px;background:var(--fr);box-shadow:0 8px 22px -12px var(--gw),0 2px 6px -2px #0005;transition:transform .2s,box-shadow .2s}
.gcc.r5 .gcim{animation:gcrot 6s linear infinite}@keyframes gcrot{to{--ga:1turn}}
.gcin{position:relative;display:block;width:100%;height:100%;border-radius:11px;overflow:hidden;background:#1a1330}
.gcin img{width:100%;height:100%;object-fit:cover;display:block;transform:scale(var(--z,1));transition:transform .35s}
.gcc:hover .gcim{transform:translateY(-3px);box-shadow:0 14px 28px -12px var(--gw),0 4px 10px -4px #0006}.gcc:hover .gcin img{transform:scale(calc(var(--z,1) * 1.04))}
.gcin.gcfit::before{content:"";position:absolute;inset:-14px;z-index:0;background:var(--bg) center/cover;filter:blur(14px) brightness(.55)}.gcin.gcfit img{position:relative;z-index:1}
.gcin::before{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;border-radius:inherit;box-shadow:inset 0 0 0 1px #ffffff40,inset 0 0 18px #0004}
.gcho{position:absolute;inset:0;z-index:1;pointer-events:none;background:linear-gradient(115deg,transparent 30%,#ffffff70 45%,#fff0 55%) 0 0/260% 100%;mix-blend-mode:overlay;animation:gcsheen 4s ease-in-out infinite}
.gcc.r5 .gcho{background:linear-gradient(115deg,transparent 25%,#ffffff80 42%,transparent 55%) 0 0/260% 100%,linear-gradient(135deg,#ff5ef033,#5effe633,#ffd84d33,#8f7bff33);mix-blend-mode:screen;opacity:.8}
@keyframes gcsheen{0%{background-position:120% 0}55%,100%{background-position:-60% 0}}
.gcim .gcr{position:absolute;left:7px;top:7px;z-index:2}
.gcfv{position:absolute;right:7px;top:5px;z-index:2;font-style:normal;color:#ff5c9b;font-size:1.15rem;text-shadow:0 1px 4px #000a}
.gcft{position:absolute;left:0;right:0;bottom:0;z-index:2;display:flex;flex-direction:column;align-items:flex-start;gap:3px;padding:28px 10px 9px;background:linear-gradient(180deg,transparent 0,#0b062066 40%,#0b0620d9 82%);color:#fff;text-align:left}
.gcn{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;max-width:100%;font-family:var(--fd);font-weight:700;font-size:.92rem;line-height:1.22;letter-spacing:.005em;text-wrap:balance;overflow-wrap:anywhere;text-shadow:0 1px 3px #000c}
.gcse{display:block;max-width:100%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:.7rem;line-height:1.3;color:#e2daf7d9}.gcse::before{content:"";display:inline-block;vertical-align:middle;width:14px;height:2px;margin:0 6px 2px 0;border-radius:2px;background:var(--fr)}
.gcs{display:block;color:#ffd35a;font-size:.74rem;line-height:1;letter-spacing:1.5px;text-shadow:0 0 6px #ffb81fb3,0 1px 2px #000}
.gcim .gcr{font-size:.74rem;padding:3px 9px;border-radius:7px;box-shadow:inset 0 0 0 1px #ffffff66,0 2px 6px -1px #0008}
.gcc.lock .gcim{background:linear-gradient(150deg,#4a4560,#2c283c);box-shadow:none}.gcc.lock .gcin img{filter:grayscale(1) brightness(.3) blur(1px)}.gcc.lock .gcn{color:#bdb6d4}
.gclk{position:absolute;inset:0;z-index:1;display:grid;place-items:center}.gclk svg{width:30px;height:30px;fill:none;stroke:#fff;stroke-width:2;opacity:.75}
.gcc:focus-visible .gcim{outline:3px solid var(--ac);outline-offset:3px}
/* Mặt sau thẻ */
.gcbk{position:relative;display:block;border-radius:14px;padding:3px;background:var(--fr,var(--f1))}
.gcbk.r2{--fr:var(--f2)}.gcbk.r3{--fr:var(--f3)}.gcbk.r4{--fr:var(--f4)}.gcbk.r5{--fr:var(--f5);animation:gcrot 6s linear infinite}
.gcbkm{display:grid;place-items:center;width:100%;height:100%;border-radius:11px;background:radial-gradient(circle at 50% 45%,#3a1d6e,#140a2c 70%),#140a2c;background-image:radial-gradient(circle at 50% 45%,#3a1d6e,#140a2c 70%),repeating-linear-gradient(45deg,#ffffff0a 0 6px,transparent 6px 12px);box-shadow:inset 0 0 0 1px #ffffff26,inset 0 0 0 6px #140a2c,inset 0 0 0 7px #ffffff1a}
.gcbkm svg{width:44%;fill:none;stroke:#ffd97a;stroke-width:1.6;stroke-linejoin:round;filter:drop-shadow(0 0 6px #ffb81f88)}
/* ---- Bộ sưu tập ---- */
.gccp{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 20px;padding:14px 16px;margin:0 0 12px;border-radius:16px;background:var(--s1);box-shadow:inset 0 0 0 1px var(--bd)}
.gccp>div:first-child{flex:1 1 260px;display:flex;flex-direction:column;gap:7px}.gccp b{font-size:.95rem}.gccp .gcbar{background:var(--s2);height:8px}
.gcrc{display:flex;flex-wrap:wrap;gap:6px 12px;font-size:.82rem;font-variant-numeric:tabular-nums}.gcrc span{display:inline-flex;align-items:center;gap:6px}
.gcf{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;margin-bottom:16px}.gcf select,.gcf input[type=search]{width:auto;min-width:0;flex:0 1 190px;margin:0;border-radius:999px;padding:8px 14px}.gcf .ck{margin:0 0 0 4px}
.gcseg{display:flex;gap:3px;padding:3px;border-radius:999px;background:var(--s1);box-shadow:inset 0 0 0 1px var(--bd)}.gcseg button{all:unset;cursor:pointer;padding:7px 15px;border-radius:999px;font-size:.88rem;font-weight:600;color:var(--mu)}.gcseg button.on{background:var(--tx);color:var(--bg)}.gcseg button:focus-visible{outline:2px solid var(--ac)}
/* ---- Lớp phủ: mở thẻ và chi tiết ---- */
body.gcopen{overflow:hidden}
.gcov{position:fixed;inset:0;z-index:300;isolation:isolate;display:flex;flex-direction:column;align-items:center;justify-content:center;justify-content:safe center;gap:22px;padding:24px;overflow:auto;color:#fff;background:radial-gradient(70% 60% at 50% 45%,#3a1670 0,#170b38 55%,#07040f 100%)}
.gcov .gcsk{position:fixed}
.gcrv{--fc:#7fb4ff}.gcrv.t3{--fc:#c48bff}.gcrv.t4{--fc:#ffc93d}.gcrv.t5{--fc:#ff5ef0}
.gcmtr{position:fixed;left:50%;top:44%;width:240px;height:4px;margin:-2px 0 0 -120px;border-radius:9px;pointer-events:none;opacity:0;background:linear-gradient(90deg,transparent,var(--fc) 70%,#fff);filter:drop-shadow(0 0 10px var(--fc)) drop-shadow(0 0 22px var(--fc));transform:translate(-60vw,-40vh) rotate(33deg)}
.gcfl{position:fixed;inset:0;pointer-events:none;opacity:0;background:radial-gradient(circle at 50% 44%,#fff 0,var(--fc) 18%,transparent 60%)}
.gcry.big{position:fixed;top:44%;width:1400px;height:1400px;margin:-700px 0 0 -700px;opacity:0;background:repeating-conic-gradient(from 0deg,color-mix(in srgb,var(--fc) 30%,transparent) 0 5deg,transparent 5deg 15deg)}
.gcov.go .gcmtr{animation:gcmet .75s cubic-bezier(.4,0,.6,1) forwards}
@keyframes gcmet{0%{opacity:0;transform:translate(-60vw,-40vh) rotate(33deg) scaleX(.6)}15%{opacity:1}88%{opacity:1;transform:translate(0,0) rotate(33deg) scaleX(.15)}100%{opacity:0;transform:translate(0,0) rotate(33deg) scaleX(.05)}}
.gcov.go .gcfl{animation:gcfl 1.1s ease-out .7s forwards}
@keyframes gcfl{0%{opacity:0;transform:scale(.2)}25%{opacity:1}100%{opacity:0;transform:scale(1.8)}}
.gcov.go .gcry.big,.gcov.done .gcry.big{animation:gcrayin .8s ease-out .85s forwards,gcspin 50s linear infinite}
.gcov.done .gcry.big{animation:gcspin 50s linear infinite;opacity:.55}
@keyframes gcrayin{to{opacity:.55}}
.gcres{position:relative;display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,210px));justify-content:center;gap:18px;width:min(1080px,100%);perspective:1200px}
.gcres.ten{grid-template-columns:repeat(5,minmax(0,160px))}
.gcw{position:relative;opacity:0;transform:translateY(24px) scale(.9)}
.gcfp{position:relative;display:grid;transform-style:preserve-3d;transform:rotateY(180deg)}
.gcfp>*{grid-area:1/1;backface-visibility:hidden;-webkit-backface-visibility:hidden}
.gcfp>.gcbk{transform:rotateY(180deg);aspect-ratio:3/4;box-shadow:0 0 26px -4px var(--gw,#0000)}
.gcw.r3 .gcbk{--gw:#b25cffaa}.gcw.r4 .gcbk{--gw:#ffb81fcc}.gcw.r5 .gcbk{--gw:#ff4fe6dd}
.gcfr{display:block}.gcfr>.gcc{display:block;width:100%}
.gcov.go .gcw{animation:gcin .4s cubic-bezier(.2,.8,.2,1) forwards;animation-delay:calc(var(--d) - .3s)}
.gcov.go .gcfp{animation:gcflip .6s cubic-bezier(.3,.7,.2,1) forwards;animation-delay:calc(var(--d) + .25s)}
.gcov.go .gcw.r4::after,.gcov.go .gcw.r5::after{content:"";position:absolute;left:50%;top:42%;width:100%;aspect-ratio:1;margin-left:-50%;border-radius:50%;pointer-events:none;border:3px solid var(--fc2);opacity:0;animation:gcburst .8s ease-out forwards;animation-delay:calc(var(--d) + .55s)}
.gcw.r4{--fc2:#ffc93d}.gcw.r5{--fc2:#ff5ef0}
@keyframes gcin{to{opacity:1;transform:none}}
@keyframes gcflip{to{transform:rotateY(0)}}
@keyframes gcburst{0%{opacity:1;transform:scale(.3)}100%{opacity:0;transform:scale(1.7)}}
.gcov.done .gcw{opacity:1;transform:none;animation:none}.gcov.done .gcfp{transform:none;animation:none}.gcov.done .gcw::after{display:none}
.gcw>b{position:absolute;right:-6px;top:-9px;z-index:3;font-size:.72rem;padding:3px 9px;border-radius:999px;color:#fff;box-shadow:0 4px 10px -3px #000a;opacity:0}
.gcov.done .gcw>b{opacity:1;transition:opacity .3s}
.gcnew{background:linear-gradient(180deg,#ff5c8a,#e0185a)}.gcup{background:linear-gradient(180deg,#5aa8ff,#2a6fe0)}.gcref{background:linear-gradient(180deg,#38c47a,#1a8f50)}
.gcsum{position:relative;text-align:center}.gcsum p{margin:0 0 14px;color:#e6defa}.gcsum .acts{justify-content:center;align-items:center;margin:0;gap:10px}
.gcov .btn{background:#ffffff1f;color:#fff;border-color:#ffffff40}.gcov .btn:hover{background:#ffffff33}
.gcskip{all:unset;cursor:pointer;margin-top:12px;font-size:.85rem;color:#cfc4ee;text-decoration:underline;text-underline-offset:3px}.gcskip:focus-visible{outline:2px solid #fff}.gcov.done .gcskip{visibility:hidden}
.gcov:not(.done) .gcsum .acts,.gcov:not(.done) .gcsum p{visibility:hidden}
/* ---- Cửa sổ chi tiết ---- */
.gcdt{--ac2:#b9a6ff;background:#0b0618;overflow-x:hidden}
.gcdt.r1{--ac2:#c9d0dc}.gcdt.r2{--ac2:#6fb2ff}.gcdt.r3{--ac2:#c68bff}.gcdt.r4{--ac2:#ffc93d}.gcdt.r5{--ac2:#ff7ef0}
.gcbgi{position:fixed;inset:-40px;z-index:-2;background:#1a0f33 center/cover no-repeat;filter:blur(38px) saturate(1.3) brightness(.45);transform:scale(1.15)}
.gcdt::before{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;background:radial-gradient(60% 70% at 30% 50%,color-mix(in srgb,var(--ac2) 28%,transparent),transparent 70%),linear-gradient(180deg,#0b061866,#0b0618e6)}
.gcdt .gcry.big{left:30%;top:50%;opacity:.5;background:repeating-conic-gradient(from 0deg,color-mix(in srgb,var(--ac2) 22%,transparent) 0 5deg,transparent 5deg 15deg);animation:gcspin 70s linear infinite}
.gcdt.lock .gcry.big,.gcdt.r1 .gcry.big{opacity:.25}
.gcdb{position:relative;display:grid;grid-template-columns:minmax(0,360px) minmax(0,420px);gap:44px;align-items:center;max-width:100%;padding:10px}
.gcdl{position:relative;display:flex;flex-direction:column;align-items:center;gap:16px}
.gcwm{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%) rotate(-8deg);z-index:-1;pointer-events:none;font-family:var(--fd);font-weight:900;font-size:min(19rem,40vw);line-height:1;letter-spacing:-.04em;color:color-mix(in srgb,var(--ac2) 8%,transparent);-webkit-text-stroke:2px color-mix(in srgb,var(--ac2) 55%,transparent);opacity:.85;white-space:nowrap}
.gcdi{perspective:1000px;cursor:default;width:min(320px,100%)}
.gcdi .gcim{transform:rotateX(var(--rx,0)) rotateY(var(--ry,0));transition:transform .2s ease-out;border-radius:20px;padding:5px;box-shadow:0 30px 60px -22px var(--gw),0 0 70px -20px var(--ac2),0 12px 28px -12px #000}
.gcdi .gcin{border-radius:15px}.gcdi:hover .gcim{transform:rotateX(var(--rx,0)) rotateY(var(--ry,0))}.gcdi:hover .gcin img{transform:scale(var(--z,1))}
.gcgl{position:absolute;inset:0;z-index:1;pointer-events:none;background:radial-gradient(circle at var(--gx,30%) var(--gy,20%),#ffffff45,transparent 45%);mix-blend-mode:soft-light}
.gcuw{display:flex;flex-direction:column;align-items:center;gap:6px;margin-top:10px;max-width:100%}
.gcuwb{display:inline-flex;align-items:center;gap:6px;padding:8px 14px;border:0;border-radius:12px;cursor:pointer;font:inherit;font-weight:600;font-size:.86rem;color:#fff;background:#ffffff1a;box-shadow:inset 0 0 0 1px #ffffff33}
.gcuwb:hover:not(:disabled){background:#ffffff2b}.gcuwb:disabled{opacity:.5;cursor:default}.gcuwb svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2}.gcuwb:focus-visible{outline:2px solid #fff;outline-offset:2px}
.gcuwn{font-size:.74rem;color:#cfc6ea;text-align:center;max-width:280px;line-height:1.4}
.gcuwl{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}.gcuwl figure{position:relative;margin:0;width:54px}.gcuwl img{width:54px;height:72px;object-fit:cover;border-radius:8px;display:block}
.gcuwl figure.no img{filter:grayscale(1) brightness(.6)}.gcuwl figcaption{font-size:.62rem;color:#ffd98a;text-align:center;margin-top:2px}.gcuwl figure.no figcaption{color:#ff9a9a}
.gcuwl button{position:absolute;top:-6px;right:-6px;width:22px;height:22px;border-radius:50%;border:0;padding:0;cursor:pointer;background:#000c;color:#fff;display:grid;place-items:center}.gcuwl button svg{width:12px;height:12px;stroke:currentColor;stroke-width:2.4}
.gccr{position:fixed;inset:0;z-index:10050;background:#05030ccc;backdrop-filter:blur(6px);display:grid;place-items:center;padding:16px;overflow:auto}
.gccrb{width:min(380px,100%);background:#1b1530;color:#fff;border-radius:20px;padding:18px;box-shadow:0 30px 80px -20px #000,inset 0 0 0 1px #ffffff1f;display:flex;flex-direction:column;gap:12px}
.gccrb h4{margin:0;font-size:1.05rem}.gccrf{align-self:flex-start;cursor:pointer}.gccrf span{display:inline-flex;align-items:center;gap:6px;padding:9px 14px;border-radius:12px;background:#ffffff1a;box-shadow:inset 0 0 0 1px #ffffff33;font-weight:600;font-size:.88rem}
.gccrf span svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.8}.gccrf:focus-within span{outline:2px solid #fff;outline-offset:2px}
.gccrs{position:relative;width:100%;aspect-ratio:3/4;border-radius:14px;overflow:hidden;box-shadow:0 0 0 2px #ffd36b,0 12px 40px -10px #000;touch-action:none}
.gccrs canvas{width:100%;height:100%;display:block;cursor:grab}.gccrs canvas:active{cursor:grabbing}.gccrs canvas:focus-visible{outline:3px solid #fff;outline-offset:-3px}
.gccrg{position:absolute;inset:0;pointer-events:none;background:linear-gradient(#ffffff26,#ffffff26) 33.33% 0/1px 100% no-repeat,linear-gradient(#ffffff26,#ffffff26) 66.66% 0/1px 100% no-repeat,linear-gradient(#ffffff26,#ffffff26) 0 33.33%/100% 1px no-repeat,linear-gradient(#ffffff26,#ffffff26) 0 66.66%/100% 1px no-repeat}
.gccrz{display:flex;align-items:center;gap:10px}.gccrz input{flex:1;accent-color:#ffd36b}.gccrz span{font-weight:700;opacity:.7}
.gccrh{margin:0;font-size:.78rem;color:#cfc6ea;line-height:1.45}.gccra{display:flex;justify-content:flex-end;align-items:center;gap:10px}.gccrx{border:0;cursor:pointer;font:inherit;font-weight:600;color:#fff;background:#ffffff1a;box-shadow:inset 0 0 0 1px #ffffff33;padding:12px 18px;border-radius:14px}.gccrx:hover{background:#ffffff2b}.gccrx:focus-visible{outline:2px solid #fff;outline-offset:2px}.gccra .gcgo{min-width:120px}.gccra .gcgo:disabled{opacity:.5}
.gcpkw{display:flex;flex-direction:column;align-items:center;gap:8px;max-width:100%}
.gcpk-l{display:inline-flex;align-items:center;gap:6px;font-size:.8rem;color:#d9cff5}.gcpk-l svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.8}.gcpk-l b{color:#fff}
.gcpk{display:flex;gap:8px;overflow-x:auto;padding:4px 4px 8px;max-width:340px;scrollbar-width:thin}
.gcpk button{flex:0 0 46px;height:62px;padding:0;border:2px solid #ffffff2e;border-radius:10px;overflow:hidden;background:#1a1330;cursor:pointer;opacity:.7;transition:transform .15s,border-color .15s,opacity .15s}.gcpk button:hover{opacity:1;transform:translateY(-2px)}
.gcpk button.on{opacity:1;border-color:var(--ac2);box-shadow:0 0 14px -2px var(--ac2)}.gcpk button:focus-visible{outline:2px solid #fff;outline-offset:2px}.gcpk img{width:100%;height:100%;object-fit:cover;display:block}
.gcdx{display:flex;flex-direction:column;align-items:flex-start;gap:14px;color:#fff;min-width:0}
.gcdtop{display:flex;align-items:center;flex-wrap:wrap;gap:10px}.gcdtop .gcr{font-size:.85rem;padding:4px 12px;border-radius:8px}
.gcrn{font-size:.9rem;font-weight:600;color:var(--ac2)}
.gcfvb{display:inline-flex;align-items:center;gap:5px;font-size:.78rem;font-weight:600;padding:3px 10px;border-radius:999px;background:#ff5c9b26;color:#ff8fbf}.gcfvb svg{width:13px;height:13px;fill:currentColor}
.gcdx h3{margin:0;font-family:var(--fd);font-size:clamp(1.7rem,3.2vw,2.5rem);line-height:1.12;text-wrap:balance;background:linear-gradient(180deg,#fff 35%,color-mix(in srgb,var(--ac2) 55%,#fff));-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 10px #0009)}
.gcalt{margin:-6px 0 0;font-size:1.05rem;color:#cfc4ee;letter-spacing:.06em}
.gcser{display:inline-flex;align-items:center;gap:10px;max-width:100%;padding:9px 14px;border-radius:12px;background:#ffffff12;box-shadow:inset 0 0 0 1px #ffffff1f;color:#fff;text-decoration:none;font-size:.92rem}
.gcser svg{flex:0 0 18px;width:18px;height:18px;fill:none;stroke:var(--ac2);stroke-width:1.8;stroke-linejoin:round}.gcser span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.gcser small{flex:0 0 auto;color:var(--ac2);font-size:.76rem;font-weight:600}
a.gcser:hover{background:#ffffff1f}
.gcstw{display:flex;flex-direction:column;gap:6px}.gcstw p{margin:0;font-size:.84rem;color:#cfc4ee}
.gcbig{display:flex;gap:4px}.gcbig i{font-style:normal;font-size:1.7rem;line-height:1;color:#ffffff26;text-shadow:none}
.gcbig i.on{color:#ffd35a;text-shadow:0 0 12px #ffb81fcc,0 2px 2px #0008}
.gcdt.in .gcbig i.on{animation:gcstar .45s cubic-bezier(.2,1.4,.4,1) both;animation-delay:calc(.25s + var(--k) * .07s)}
@keyframes gcstar{from{transform:scale(0) rotate(-40deg);opacity:0}}
.gcchips{display:flex;flex-wrap:wrap;gap:8px}
.gcchips span{display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:999px;background:#ffffff12;box-shadow:inset 0 0 0 1px #ffffff1a;font-size:.82rem;color:#eae4fb}
.gcchips svg{width:15px;height:15px;fill:none;stroke:#cfc4ee;stroke-width:1.8;stroke-linejoin:round}.gcchips b{font-size:.95rem}.gcchips .gf b{color:#ff8fbf}.gcchips .gm b{color:#7fbcff}
.gcdact{display:flex;gap:10px;margin-top:4px}
.gcfvbtn{display:inline-flex;align-items:center;gap:9px;padding:12px 20px;border:0;border-radius:14px;cursor:pointer;font:inherit;font-weight:700;color:#3b2300;background:var(--gold);box-shadow:inset 0 1px 0 #fffbe0,inset 0 -3px 0 #c97800,0 10px 24px -12px #ffb81f;transition:transform .15s}
.gcfvbtn svg{width:18px;height:18px;fill:#e0185a}.gcfvbtn:hover{transform:translateY(-2px)}.gcfvbtn:focus-visible{outline:3px solid #fff;outline-offset:3px}
.gcfvbtn.on{color:#fff;background:#ffffff1f;box-shadow:inset 0 0 0 1px #ffffff40}.gcfvbtn.on svg{fill:#ff8fbf}
.gcfvh{margin:-6px 0 0;font-size:.78rem;color:#a99dcc}
.gcdxx,.gcnav{position:fixed;z-index:2;display:grid;place-items:center;border:0;border-radius:50%;cursor:pointer;color:#fff;background:#ffffff1a;box-shadow:inset 0 0 0 1px #ffffff2e;backdrop-filter:blur(6px);transition:background .15s}
.gcdxx{top:18px;right:18px;width:44px;height:44px}.gcnav{top:50%;width:52px;height:52px;margin-top:-26px}.gcnav.pv{left:22px}.gcnav.nx{right:22px}
.gcdxx:hover,.gcnav:hover{background:#ffffff33}.gcdxx:focus-visible,.gcnav:focus-visible{outline:2px solid #fff;outline-offset:2px}
.gcdxx svg,.gcnav svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.gcdn{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);margin:0;font-size:.82rem;color:#b9addb;font-variant-numeric:tabular-nums}
.gcdt .gcdl,.gcdt .gcdx>*{opacity:0}
.gcdt.in .gcdl{animation:gcdin .5s cubic-bezier(.2,.8,.2,1) forwards}
.gcdt.in .gcdx>*{animation:gcdup .45s cubic-bezier(.2,.8,.2,1) forwards}
.gcdt.in .gcdx>:nth-child(2){animation-delay:.05s}.gcdt.in .gcdx>:nth-child(3){animation-delay:.1s}.gcdt.in .gcdx>:nth-child(4){animation-delay:.15s}.gcdt.in .gcdx>:nth-child(5){animation-delay:.2s}.gcdt.in .gcdx>:nth-child(n+6){animation-delay:.25s}
@keyframes gcdin{from{opacity:0;transform:translateX(-24px) scale(.94)}to{opacity:1;transform:none}}
@keyframes gcdup{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.gcdt.lock .gcdx h3{background:linear-gradient(180deg,#fff,#bdb6d4);-webkit-background-clip:text;background-clip:text}
/* ---- Chế độ xem, theo bộ, Wishlist ---- */
.gcoff{margin:0 0 12px;padding:10px 14px;border-radius:12px;background:#ffb81f1f;box-shadow:inset 0 0 0 1px #ffb81f55;font-size:.9rem;line-height:1.45}.gcoff b{color:var(--tx)}
.gcvw{display:flex;gap:4px;padding:4px;margin:0 0 14px;border-radius:14px;background:var(--s1);box-shadow:inset 0 0 0 1px var(--bd);overflow-x:auto}
.gcvw button{all:unset;cursor:pointer;flex:1 0 auto;text-align:center;padding:9px 14px;border-radius:10px;font-weight:600;font-size:.9rem;color:var(--mu);white-space:nowrap}
.gcvw button.on{background:var(--bg);color:var(--tx);box-shadow:0 1px 3px #0002}.gcvw button:focus-visible{outline:2px solid var(--ac)}.gcvw small{font-weight:500;opacity:.8}
.gcsb{display:flex;align-items:center;gap:12px;margin:0 0 12px}.gcsb h3{margin:0;font-family:var(--fd);font-size:1.25rem;line-height:1.2}
.gcbk3{all:unset;cursor:pointer;flex:0 0 auto;padding:7px 12px;border-radius:10px;background:var(--s1);box-shadow:inset 0 0 0 1px var(--bd);font-size:.85rem;font-weight:600}.gcbk3:focus-visible{outline:2px solid var(--ac)}
.gcwh{margin:-4px 0 12px;font-size:.85rem;color:var(--mu)}
.gcsg{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px}
.gcse{all:unset;box-sizing:border-box;cursor:pointer;text-align:left;display:flex;flex-direction:column;gap:8px;padding:10px;border-radius:16px;background:var(--s1);box-shadow:inset 0 0 0 1px var(--bd);transition:transform .15s,box-shadow .15s}
.gcse:hover{transform:translateY(-2px);box-shadow:inset 0 0 0 1px var(--bd),0 10px 22px -14px #000}.gcse:focus-visible{outline:2px solid var(--ac);outline-offset:2px}
.gcse.done{box-shadow:inset 0 0 0 2px #ffc93d}.gcse.gcsk2{height:178px}
.gcst3{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;aspect-ratio:9/4;border-radius:11px;overflow:hidden}.gcst3 img,.gcst3 i{width:100%;height:100%;object-fit:cover;display:block;background:var(--s2)}
.gcsn{font-weight:700;font-size:.92rem;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:2.6em}
.gcsp{display:flex;flex-direction:column;gap:5px;margin-top:auto}.gcsp .gcbar{background:var(--s2)}.gcsp small{font-size:.78rem;color:var(--mu)}.gcse.done .gcsp .gcbar>i{background:var(--gold)}
.gcwi{position:absolute;right:7px;top:5px;z-index:2;font-style:normal;color:#ffd0e6;font-size:1.05rem;text-shadow:0 1px 4px #000c}
.gcwbtn,.gcshr{display:inline-flex;align-items:center;gap:7px;padding:12px 16px;border:0;border-radius:14px;cursor:pointer;font:inherit;font-weight:600;color:#fff;background:#ffffff1a;box-shadow:inset 0 0 0 1px #ffffff33;transition:background .15s}
.gcwbtn:hover,.gcshr:hover{background:#ffffff2b}.gcwbtn.on{color:#ffd0e6;background:#ff5c9b2b;box-shadow:inset 0 0 0 1px #ff8fbf66}.gcwbtn:focus-visible,.gcshr:focus-visible{outline:2px solid #fff;outline-offset:2px}
.gcshr{padding:12px}.gcshr svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8}.gcdact{flex-wrap:wrap}
.gcwsh{background:linear-gradient(180deg,#ff7eb6,#e0185a)}.gcov.done .gcw.wish .gcim{box-shadow:0 0 0 3px #ff8fbf,0 0 30px -2px #ff5c9b}
.gcwy{color:#ffc2dc!important;font-weight:700}
.gcg>.empty,.gcsg>.empty{grid-column:1/-1;text-align:center;padding:40px 12px}
/* ---- Khung chờ, tải thêm, lịch sử ---- */
.gcsk2 .gcim,.gchr.gcsk2{background:linear-gradient(100deg,var(--s1) 30%,var(--s2) 50%,var(--s1) 70%) 0 0/300% 100%;animation:gcshim 1.3s linear infinite;box-shadow:none}
.gcsk2 .gcin{background:transparent}.gchr.gcsk2{height:120px;margin-bottom:10px;border-radius:16px}
@keyframes gcshim{to{background-position:-150% 0}}
.gcmore{display:flex;justify-content:center;margin:18px 0 4px}.gcmore .btn{min-width:220px}
.gchr{padding:12px 14px;margin-bottom:10px;border-radius:16px;background:var(--s1);box-shadow:inset 0 0 0 1px var(--bd);border-left:4px solid #8c95a8}
.gchr.t2{border-left-color:#3f97ff}.gchr.t3{border-left-color:#b25cff}.gchr.t4{border-left-color:#ffb81f}.gchr.t5{border-left-color:#ff4fe6}
.gchh{display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;margin-bottom:10px;font-size:.88rem}.gchh span{color:var(--mu)}.gchh small{display:inline-flex;align-items:center;gap:4px;color:var(--mu)}.gchh .kst{width:15px;height:15px}
.gchg{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:8px}
.gchc{all:unset;box-sizing:border-box;position:relative;cursor:pointer;aspect-ratio:3/4;border-radius:9px;overflow:hidden;background:#1a1330;padding:2px;background:var(--f1)}
.gchc.r2{background:var(--f2)}.gchc.r3{background:var(--f3)}.gchc.r4{background:var(--f4)}.gchc.r5{background:linear-gradient(135deg,#ff5ef0,#ffd84d,#5effe6,#8f7bff)}
.gchc img{width:100%;height:100%;object-fit:cover;border-radius:7px;display:block}.gchc .gcr{position:absolute;left:4px;top:4px;font-size:.56rem;padding:1px 5px}
.gchc .gcnew{position:absolute;right:3px;bottom:3px;font-size:.56rem;padding:1px 5px;border-radius:99px;color:#fff}.gchc:focus-visible{outline:2px solid var(--ac);outline-offset:2px}
/* ---- Xếp hạng ---- */
.gclb{list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:8px}
.gclb li{display:grid;grid-template-columns:38px 42px minmax(0,1fr) 46px auto;align-items:center;gap:12px;padding:9px 14px;border-radius:14px;background:var(--s1);box-shadow:inset 0 0 0 1px var(--bd)}
.gclb li.me{box-shadow:inset 0 0 0 2px var(--ac)}
.gcrk{display:grid;place-items:center;width:32px;height:32px;border-radius:50%;font-weight:800;color:var(--mu);font-variant-numeric:tabular-nums}
.gclb li.top .gcrk{color:#3b2300;box-shadow:inset 0 -2px 0 #0003,0 3px 8px -3px #0006}.gclb li.t1 .gcrk{background:var(--gold)}.gclb li.t2 .gcrk{background:linear-gradient(180deg,#fff,#c4cbd8 50%,#8d96a8);color:#26292f}.gclb li.t3 .gcrk{background:linear-gradient(180deg,#ffd9b0,#d88a4a 50%,#9a5523);color:#2b1404}
.gclb li.t1{background:linear-gradient(90deg,#ffc93d22,var(--s1) 60%)}
.gcav{width:42px;height:42px;border-radius:50%;overflow:hidden;background:var(--s2);display:grid;place-items:center;font-weight:700}.gcav img{width:100%;height:100%;object-fit:cover}
.gcnm{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--tx)}
.gcfm{width:46px;height:60px;border-radius:9px;overflow:hidden;background:var(--s2);padding:2px}.gcfm img{width:100%;height:100%;object-fit:cover;border-radius:7px;display:block}
.gcfm.r3{background:var(--f3)}.gcfm.r4{background:var(--f4)}.gcfm.r5{background:linear-gradient(135deg,#ff5ef0,#ffd84d,#5effe6,#8f7bff)}.gcfm.r2{background:var(--f2)}.gcfm.r1{background:var(--f1)}
.gcsc{text-align:right;display:flex;flex-direction:column}.gcsc b{font-size:1.05rem}.gcsc small{color:var(--mu);font-size:.75rem}
.gcpf h2 small{font-weight:500;color:var(--mu);font-size:.8rem;margin-left:6px}.gcpfx{display:flex;align-items:flex-end;gap:12px}.gcpfx .gcc{width:140px}
.gcbals{display:inline-flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}.gcbal .kgsd{width:20px;height:20px}.gcbal.sd b{color:inherit}
.kgsd{display:inline-block;vertical-align:-4px;width:18px;height:18px;filter:drop-shadow(0 0 4px #ff7ad966)}
.gctb a{position:relative}.gcbd2{font-style:normal;display:inline-grid;place-items:center;min-width:18px;height:18px;margin-left:6px;padding:0 5px;border-radius:9px;background:#ff4d8d;color:#fff;font-size:.7rem;font-weight:700;vertical-align:1px}
.gccol{display:flex;flex-direction:column;gap:12px;min-width:0}
.gcsdc.hot{background:linear-gradient(120deg,#ff7ad922,#8f7bff1a 60%,transparent),var(--s1);box-shadow:inset 0 0 0 1px #ff7ad977,0 8px 24px -14px #ff4fc9aa}.gcsdc.hot .gcbk2.sd .kgsd{animation:gcsdp 2.4s ease-in-out infinite}.gcsdc .gcr{position:static;font-size:.66rem;padding:1px 6px;vertical-align:1px}
@keyframes gcsdp{0%,100%{transform:scale(1) rotate(0)}50%{transform:scale(1.12) rotate(-6deg);filter:drop-shadow(0 0 10px #ff7ad9)}}
.gcc.buy .gcim{box-shadow:0 0 0 2px #ff7ad9,0 8px 22px -8px #ff4fc9aa}.gcc.buy .gcin img{filter:grayscale(.55) brightness(.6)}
.gcbyb{position:absolute;left:50%;bottom:44px;transform:translateX(-50%);z-index:3;display:inline-flex;align-items:center;gap:3px;white-space:nowrap;font-style:normal;font-weight:700;font-size:.68rem;padding:3px 8px 3px 5px;border-radius:999px;color:#fff;background:linear-gradient(180deg,#ff6fc8,#c12a9a);box-shadow:0 2px 8px -2px #0009,inset 0 0 0 1px #ffffff55}.gcbyb .kgsd{width:14px;height:14px;vertical-align:0}
.gcbh{display:flex;gap:14px;align-items:flex-start;padding:14px 16px;margin:0 0 12px;border-radius:16px;background:linear-gradient(120deg,#ff7ad91c,transparent 70%),var(--s1);box-shadow:inset 0 0 0 1px #ff7ad966}.gcbhi .kgsd{width:34px;height:34px}.gcbhx{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px}.gcbhx>span{font-size:.86rem;color:var(--mu,#9a92b5);line-height:1.5}.gcbhx>span em{font-style:normal;font-weight:700;color:#ff6fc8}
.gcbhr{display:flex;flex-wrap:wrap;gap:6px;margin-top:2px}.gcbhr button{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;gap:5px;padding:5px 10px 5px 6px;border-radius:999px;font-size:.82rem;font-weight:700;background:var(--s2);box-shadow:inset 0 0 0 1px var(--bd);opacity:.75}.gcbhr button.ok{opacity:1;box-shadow:inset 0 0 0 1px #ff7ad988}.gcbhr button[aria-pressed="true"]{background:#ff7ad933;box-shadow:inset 0 0 0 2px #ff6fc8}.gcbhr button:focus-visible{outline:2px solid var(--ac);outline-offset:2px}.gcbhr .gcr{position:static;font-size:.64rem;padding:1px 6px}.gcbhr .kgsd{width:14px;height:14px;vertical-align:0}.gcbhr small{font-weight:500;opacity:.8;margin-left:2px}
@media(max-width:600px){.gcbh{padding:12px;gap:10px}.gcbhi .kgsd{width:26px;height:26px}.gcbhx>span{font-size:.8rem}.gcbhr button{font-size:.76rem}.gcbyb{bottom:38px;font-size:.6rem}}
@media(prefers-reduced-motion:reduce){.gcsdc.hot .gcbk2.sd .kgsd{animation:none}}
.gcbk2.sd,.gcbk2.ac{background:none;box-shadow:none}.gcbk2.sd .kgsd{width:34px;height:34px}.gcbk2.ac .gcmd{width:34px;height:40px}
a.gcachc{color:inherit;text-decoration:none;box-shadow:inset 0 0 0 1.5px #ffc93d}a.gcachc:hover{background:color-mix(in srgb,#ffc93d 8%,var(--s1))}a.gcachc .btn{margin:0}
.gcsdi{white-space:nowrap}.gcsdi .kgsd{width:16px;height:16px;margin-right:2px}
.gcsrw,.gcsok{align-self:flex-start;font-style:normal;font-size:.72rem;font-weight:700;padding:3px 9px;border-radius:999px}
.gcsrw{background:#ffc93d;color:#3b2300;animation:gcpulse 2.4s ease-in-out infinite}.gcsok{background:var(--bg);color:var(--mu);box-shadow:inset 0 0 0 1px var(--bd)}
@keyframes gcpulse{50%{box-shadow:0 0 0 5px #ffc93d33}}
.gcsb .gcsclm,.gcsb .gcsok{margin-left:auto}
@media(max-width:760px){.gcsb{flex-wrap:wrap}.gcsb .gcsclm{order:3;flex:1 0 100%;margin:4px 0 0}}
/* Đổi mảnh trong cửa sổ chi tiết */
.gcbuy{display:flex;flex-direction:column;gap:6px;align-items:flex-start}
.gcbuy button{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;gap:10px;padding:11px 16px;border-radius:14px;color:#fff;font-weight:700;font-size:.95rem;background:linear-gradient(135deg,#ff7ad94d,#8f5cff4d);box-shadow:inset 0 0 0 1.5px #ff9be6aa,0 8px 24px -12px #ff7ad9;transition:transform .15s,background .2s}
.gcbuy button:hover:not(:disabled){transform:translateY(-1px);background:linear-gradient(135deg,#ff7ad980,#8f5cff80)}.gcbuy button:focus-visible{outline:2px solid #fff;outline-offset:2px}
.gcbuy button:disabled{cursor:not-allowed;opacity:.55;box-shadow:inset 0 0 0 1px #ffffff40}
.gcbuy button .kgsd{width:22px;height:22px}.gcbuy button b{padding:2px 9px;border-radius:8px;background:#0006;font-size:.88rem}
.gcbuy button.ask{background:linear-gradient(135deg,#ff7ad9,#8f5cff);animation:gcask .5s ease}
@keyframes gcask{30%{transform:scale(1.04)}}
.gcbuy small{font-size:.8rem;color:#d9cff5}
/* Trang Thành tựu */
.gcah{position:relative;overflow:hidden;isolation:isolate;display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:18px;padding:22px 24px;border-radius:22px;color:#fff;margin:0 0 22px;
 background:radial-gradient(70% 120% at 0% 0%,#5b2bb066,transparent 60%),radial-gradient(60% 120% at 100% 100%,#ff5ec455,transparent 60%),linear-gradient(135deg,#1a0f33,#120a24)}
.gcah::after{content:"";position:absolute;inset:0;z-index:-1;background:repeating-conic-gradient(from 0deg at 8% 50%,#ffffff0a 0 6deg,transparent 6deg 18deg)}
.gcahm .gcmd{width:72px;height:84px;filter:drop-shadow(0 10px 18px #000a)}
.gcahx h3{margin:0 0 4px;font-family:var(--fd);font-size:1.4rem}.gcahx p{margin:0;color:#d9cff5;font-size:.9rem;max-width:56ch}
.gcaha .gcgo{margin:0}.gcahn{font-size:.85rem;color:#cbbff0;padding:8px 12px;border-radius:999px;background:#ffffff12}
.gcag{margin:0 0 26px}.gcagh{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 12px;margin:0 0 10px}.gcagh h3{margin:0;font-family:var(--fd);font-size:1.12rem}.gcagh small{color:var(--mu);font-size:.82rem}
.gcal2{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:10px}
.gcat,.gcsrr{position:relative;display:grid;grid-template-columns:52px minmax(0,1fr);align-items:center;gap:12px;padding:12px 14px;border-radius:16px;background:var(--s1);box-shadow:inset 0 0 0 1px var(--bd)}
.gcat.gcsk2{height:92px}
.gcmd{width:48px;height:56px;display:block;overflow:visible}
.gcat.lock .gcmd{filter:grayscale(1) brightness(.85);opacity:.45}
.gcat.ready{box-shadow:inset 0 0 0 1.5px #ffc93d,0 10px 26px -18px #ffc93d}.gcat.ready .gcmd{animation:gcbob 2.6s ease-in-out infinite}
.gcat.got .gcmd,.gcsrr.got .gcmd{filter:drop-shadow(0 3px 6px #0005)}
@keyframes gcbob{50%{transform:translateY(-3px) rotate(-4deg)}}
.gcmd.rb circle:first-of-type{animation:gchue 6s linear infinite}@keyframes gchue{to{filter:hue-rotate(360deg)}}
.gcatx{display:flex;flex-direction:column;gap:3px;min-width:0}.gcatx b{font-size:.95rem;line-height:1.25}.gcatx>small{color:var(--mu);font-size:.8rem}
.gcatp{display:flex;align-items:center;gap:8px;margin-top:2px}.gcatp .gcbar{flex:1;margin:0}.gcatp em{font-style:normal;font-size:.74rem;color:var(--mu);white-space:nowrap}
.gcat.got .gcatp{display:none}
.gcrws{display:flex;flex-wrap:wrap;gap:5px;margin-top:3px}.gcrw{white-space:nowrap;display:inline-flex;align-items:center;gap:3px;font-size:.74rem;font-weight:600;padding:2px 8px;border-radius:999px;background:var(--bg);box-shadow:inset 0 0 0 1px var(--bd)}
.gcrw .kgsd{width:14px;height:14px}.gcrw.it{color:#c08a00}
.gcrwr{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 8px;margin-top:2px}.gcrwr .gcrws{margin:0}.gcatd{font-size:.76rem;font-weight:700;color:#2f9e6a;white-space:nowrap}
.gcat .btn,.gcsrr .btn{margin:0}
.gcat.pop,.gcsrr.pop{animation:gcpop .7s cubic-bezier(.2,.8,.2,1)}.gcat.pop::after,.gcsrr.pop::after{content:"";position:absolute;left:38px;top:50%;width:10px;height:10px;margin:-5px;border-radius:50%;pointer-events:none;box-shadow:0 0 0 0 #ffc93d;animation:gcring .8s ease-out forwards}
@keyframes gcpop{0%{transform:scale(.96)}45%{transform:scale(1.03)}}@keyframes gcring{to{box-shadow:0 0 0 60px #ffc93d00;opacity:0}from{box-shadow:0 0 0 0 #ffc93dcc}}
.gcsr2{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:10px}.gcsrr:not(.got){box-shadow:inset 0 0 0 1.5px #ffc93d}
.gcahe{margin:0;padding:14px 16px;border-radius:14px;background:var(--s1);color:var(--mu);font-size:.88rem}
.gcnh{margin:16px 0 8px;font-size:.92rem}
.gcnr{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px}
.gcnri{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:14px;background:var(--s1);box-shadow:inset 0 0 0 1px var(--bd)}
.gcnri:hover{box-shadow:inset 0 0 0 1px var(--ac)}.gcnri:focus-visible{outline:2px solid var(--ac)}
.gcnri .gcst3{flex:0 0 auto;display:flex;width:auto}.gcnri .gcst3 img,.gcnri .gcst3 i{width:30px;height:40px;object-fit:cover;border-radius:6px;margin-left:-8px;box-shadow:0 0 0 2px var(--s1)}.gcnri .gcst3 :first-child{margin-left:0}
.gcnri>span:last-child{display:flex;flex-direction:column;gap:4px;min-width:0;flex:1}.gcnri b{font-size:.86rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.gcnri small{font-size:.74rem;color:var(--mu)}.gcnri .gcbar{margin:0}
@media(max-width:760px){.gcah{grid-template-columns:auto minmax(0,1fr);padding:16px}.gcaha{grid-column:1/-1}.gcaha .gcgo{width:100%}.gcahm .gcmd{width:54px;height:63px}.gcahx h3{font-size:1.2rem}
 .gcal2,.gcsr2{grid-template-columns:1fr}.gcat,.gcsrr{grid-template-columns:44px minmax(0,1fr);padding:10px 12px;gap:10px}.gcmd{width:42px;height:49px}.gcbals .gcbal{padding:5px 10px 5px 8px;font-size:.88rem}}
@media(prefers-reduced-motion:reduce){.gcat.ready .gcmd,.gcmd.rb circle,.gcsrw,.gcat.pop,.gcsrr.pop,.gcat.pop::after,.gcsrr.pop::after{animation:none!important}}
/* Pha lê rơi */
.gcgem{all:unset;box-sizing:border-box;cursor:pointer;position:relative;z-index:3;display:flex;flex-direction:column;align-items:center;gap:6px;width:max-content;margin:0 auto 12px;opacity:0;pointer-events:none}
.gcov.done .gcgem{opacity:1;pointer-events:auto;animation:gcgdrop .9s cubic-bezier(.3,1.4,.5,1) both}
.gcgem .gcgm{display:block;width:54px;height:61px;filter:drop-shadow(0 0 14px var(--gc)) drop-shadow(0 6px 10px #0008);animation:gcgfl 2.2s ease-in-out .9s infinite}
.gcgem .gcgm svg{width:100%;height:100%;display:block}
.gcgem .gcgtx{font-size:.8rem;font-weight:700;color:#fff;padding:4px 12px;border-radius:999px;background:#0009;box-shadow:inset 0 0 0 1px var(--gc);white-space:nowrap}
.gcgem:focus-visible .gcgm{outline:2px solid #fff;outline-offset:4px;border-radius:8px}
.gcgem.t1{--gc:#5ab4ff}.gcgem.t2{--gc:#3fd68a}.gcgem.t3{--gc:#b26bff}.gcgem.t4{--gc:#ffcc33}
.gcgem.t4 .gcgm{animation:gcgfl 2.2s ease-in-out .9s infinite,gcgsh 1.6s linear infinite}
.gcgem.pop .gcgm{animation:gcgpop .5s ease-out forwards}.gcgem.pop .gcgtx{font-size:1rem;background:var(--gc);color:#1a0f33;box-shadow:0 0 24px var(--gc)}
.gcgem.bye{transition:opacity .5s;opacity:0!important;pointer-events:none}.gcgem.gone{opacity:.6}
@keyframes gcgdrop{from{transform:translateY(-55vh) rotate(-25deg)}to{transform:none}}
@keyframes gcgfl{50%{transform:translateY(-6px) rotate(4deg)}}
@keyframes gcgsh{50%{filter:drop-shadow(0 0 26px var(--gc)) drop-shadow(0 6px 10px #0008) brightness(1.2)}}
@keyframes gcgpop{40%{transform:scale(1.35);opacity:1}100%{transform:scale(.2) translateY(-30px);opacity:0}}
.gcgem.mini{position:relative;margin:0;opacity:1;pointer-events:auto;transform:none;animation:none;flex:0 0 auto}.gcgem.mini .gcgm{width:38px;height:43px}.gcgem.mini .gcgtx{display:none}.gcgem.mini.pop .gcgtx{display:block;position:absolute;top:-6px;left:50%;transform:translateX(-50%);font-size:.75rem}
.gcgemc{box-shadow:inset 0 0 0 1.5px #b26bff88}
/* Thả nhân vật */
.gcrel{margin-top:4px;font-size:.85rem;color:#cfc4ee;max-width:460px}.gcrel summary{cursor:pointer;color:#bfb2e8;font-size:.82rem;width:max-content}.gcrel summary:hover{color:#fff}
.gcrel p{margin:8px 0}.gcrel .kgsd{width:15px;height:15px}
.gcrelb{all:unset;box-sizing:border-box;cursor:pointer;padding:8px 14px;border-radius:10px;font-weight:700;font-size:.86rem;color:#ffb3c7;box-shadow:inset 0 0 0 1.5px #ff6b8f99}
.gcrelb:hover:not(:disabled){background:#ff6b8f22}.gcrelb.ask{background:#e0244f;color:#fff;box-shadow:none}.gcrelb:focus-visible{outline:2px solid #fff;outline-offset:2px}
@media(prefers-reduced-motion:reduce){.gcgem,.gcgem .gcgm,.gcov.done .gcgem{animation:none!important}}
/* Đột phá bậc thẻ: vòng sáng chạy quanh khung, ánh quét trong ảnh, huy hiệu bậc */
@property --gcta{syntax:'<angle>';inherits:false;initial-value:0deg}
.gcc.tr1{--t1:#e6f4ff;--t2:#7fb4ff;--t3:#b9c7ff}.gcc.tr2{--t1:#fff4c2;--t2:#ffb81f;--t3:#ff7a1a}.gcc.tr3{--t1:#ff5ef0;--t2:#5effe6;--t3:#ffd84d}
.gcc.tr1 .gcim::before,.gcc.tr2 .gcim::before,.gcc.tr3 .gcim::before{content:"";position:absolute;inset:-4px;border-radius:17px;padding:2.5px;pointer-events:none;z-index:2;
 background:conic-gradient(from var(--gcta),var(--t1),var(--t2),var(--t3),var(--t2),var(--t1));-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;animation:gctra 5s linear infinite}
.gcc.tr2 .gcim::before{padding:3px;filter:drop-shadow(0 0 5px var(--t2));animation-duration:3.5s}
.gcc.tr3 .gcim::before{padding:3.5px;filter:drop-shadow(0 0 8px var(--t1)) drop-shadow(0 0 3px var(--t2));animation-duration:2.6s}
.gcc.tr3 .gcim{box-shadow:0 0 0 1px #fff3,0 10px 30px -10px #ff5ef0aa}
.gcdi.gcc.tr1 .gcim::before,.gcdi.gcc.tr2 .gcim::before,.gcdi.gcc.tr3 .gcim::before{inset:-6px;border-radius:25px;padding:3.5px}.gcdi.gcc.tr3 .gcim::before{padding:4.5px}
@keyframes gctra{to{--gcta:360deg}}
.gctx{position:absolute;inset:0;pointer-events:none;background:linear-gradient(112deg,transparent 35%,#ffffff55 48%,transparent 60%) -120% 0/250% 100% no-repeat;animation:gcsheen 4.5s ease-in-out infinite;mix-blend-mode:screen}
.tr2 .gctx{animation-duration:3.2s}
.tr3 .gctx{animation-duration:2.8s}
.tr3 .gctx::after{content:"";position:absolute;inset:0;background:radial-gradient(circle at 16% 22%,#fff 0 1.4px,transparent 2.6px),radial-gradient(circle at 78% 14%,#fff 0 1.1px,transparent 2.2px),radial-gradient(circle at 64% 48%,#ffe9a8 0 1.3px,transparent 2.4px),radial-gradient(circle at 24% 66%,#c9fff6 0 1.1px,transparent 2.2px),radial-gradient(circle at 86% 74%,#fff 0 1.4px,transparent 2.6px);filter:drop-shadow(0 0 2px #fff);animation:gctwk 2.4s ease-in-out infinite}
.tr3 .gctx::before{content:"";position:absolute;inset:0;background:radial-gradient(circle at 42% 30%,#fff 0 1.1px,transparent 2.2px),radial-gradient(circle at 12% 84%,#ffd1f6 0 1.3px,transparent 2.4px),radial-gradient(circle at 56% 86%,#fff 0 1px,transparent 2px);filter:drop-shadow(0 0 2px #fff);animation:gctwk 2.4s ease-in-out 1.2s infinite}
@keyframes gcsheen{0%,40%{background-position:-120% 0}80%,100%{background-position:220% 0}}
@keyframes gctwk{0%,100%{opacity:.15}50%{opacity:1}}
.gcsr{display:flex;align-items:center;gap:5px}
.gcti{font-style:normal;display:inline-grid;place-items:center;min-width:20px;height:17px;padding:0 5px;border-radius:5px;font-size:.66rem;font-weight:800;letter-spacing:.04em;line-height:1;color:#1a1030;clip-path:polygon(4px 0,calc(100% - 4px) 0,100% 50%,calc(100% - 4px) 100%,4px 100%,0 50%)}
.gcti.t1{background:linear-gradient(135deg,#f2f8ff,#8fbaff)}.gcti.t2{background:linear-gradient(135deg,#fff4c2,#ffb81f)}.gcti.t3{background:linear-gradient(90deg,#ff5ef0,#ffd84d,#5effe6);background-size:200% 100%;animation:gcrb 3s linear infinite}.gcti.t0{background:#ffffff26;color:#cfc4ee}
@keyframes gcrb{to{background-position:200% 0}}
.gctier{display:flex;flex-direction:column;gap:10px;padding:12px 14px;border-radius:14px;background:#ffffff0d;box-shadow:inset 0 0 0 1px #ffffff1f;max-width:460px}
.gctier.t1{box-shadow:inset 0 0 0 1px #8fbaff66}.gctier.t2{box-shadow:inset 0 0 0 1px #ffb81f77}.gctier.t3{box-shadow:inset 0 0 0 1.5px #ff5ef099,0 0 24px -10px #ff5ef0}
.gctih{display:flex;align-items:center;gap:10px;text-align:left}.gctih .gcti{min-width:34px;height:26px;font-size:.9rem}.gctih b{display:block;font-size:.95rem}.gctih small{display:block;font-size:.8rem;color:#cfc4ee}
.gcbuy.up button{background:linear-gradient(135deg,#ffd84d4d,#ff5ef04d);box-shadow:inset 0 0 0 1.5px #ffd84daa,0 8px 24px -12px #ffb81f}
.gcbuy.up button.ask{background:linear-gradient(135deg,#ffb81f,#ff5ef0)}
.gcupfx .gcim{animation:gcupf 1.1s cubic-bezier(.2,.8,.2,1)}
.gcupfx .gcim::after{content:"";position:absolute;inset:-10px;border-radius:30px;pointer-events:none;box-shadow:0 0 0 0 #ffd84d;animation:gcupr 1.1s ease-out forwards}
@keyframes gcupf{0%{filter:brightness(2.2) saturate(1.4)}100%{filter:none}}
@keyframes gcupr{from{box-shadow:0 0 0 0 #ffd84dcc}to{box-shadow:0 0 0 46px #ffd84d00}}
@media(max-width:760px){.gctier{width:100%}.gctih{justify-content:flex-start}}
@media(prefers-reduced-motion:reduce){.gcc .gcim::before,.gctx,.gctx::before,.gctx::after,.gcti.t3,.gcupfx .gcim,.gcupfx .gcim::after{animation:none!important}}
@media(max-width:900px){.gcst{grid-template-columns:1fr}.gcsh{height:250px;order:-1}.gcstx{padding:4px 20px 24px}.gcrow{grid-template-columns:1fr}}
@media(max-width:760px){.gcov{justify-content:flex-start;padding:18px 12px calc(18px + env(safe-area-inset-bottom))}
 .gcfx{width:120px;margin:-84px 0 0 -60px}.gcfx .gcbk{width:120px}.gcfx.f0{--t:translate(-78px,12px) rotate(-11deg) scale(.86)}.gcfx.f2{--t:translate(78px,12px) rotate(11deg) scale(.86)}
 .gcmt{grid-template-columns:1fr 1fr;gap:8px}.gcm{padding:9px 10px}.gcm b{font-size:1.1rem}.gcbtn .gcgo{flex:1 1 0;min-width:0;padding:12px 10px}
 .gcres.ten{grid-template-columns:repeat(4,minmax(0,1fr));gap:12px 8px}.gcres.ten .gcse,.gcres.ten .gcs{display:none}.gcres.ten .gcn{font-size:.68rem;-webkit-line-clamp:1}.gcres.ten .gcft{padding:16px 5px 5px}.gcres.ten .gcim .gcr{font-size:.58rem;padding:1px 5px;left:4px;top:4px}.gcres.ten .gcw>b{font-size:.6rem;padding:2px 6px;right:-3px;top:-7px}.gcres{grid-template-columns:repeat(auto-fit,minmax(120px,160px))}
 .gcg{grid-template-columns:repeat(auto-fill,minmax(106px,1fr));gap:10px}.gcn{font-size:.8rem;line-height:1.18}.gcse{font-size:.62rem}.gcse::before{width:8px;margin-right:4px}.gcft{padding:24px 7px 7px;gap:2px}.gcim .gcr{font-size:.64rem;padding:2px 6px;left:5px;top:5px}
 .gcdb{grid-template-columns:1fr;padding:46px 4px 40px;gap:20px}.gcdi{width:min(230px,60vw)}.gcwm{font-size:42vw;top:40%}.gcdx{align-items:center;text-align:center;gap:12px}.gcdtop,.gcchips,.gcbig,.gcdact{justify-content:center}.gcstw{align-items:center}.gcdx h3{font-size:1.6rem}.gcnav{top:auto;bottom:14px;margin:0;width:44px;height:44px}.gcnav.pv{left:14px}.gcnav.nx{right:14px}.gcdn{bottom:26px}.gcdxx{top:12px;right:12px}.gcser{max-width:92vw}.gcfvh{text-align:center}
 .gclb li{grid-template-columns:30px 34px minmax(0,1fr) 38px auto;gap:8px;padding:8px 10px}.gcrk{width:28px;height:28px}.gcfm{width:38px;height:50px}.gcav{width:34px;height:34px}
 .gcf select,.gcf input[type=search]{flex:1 1 140px}.gcf input[type=search]{flex-basis:100%}.gcsg{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.gcse{padding:8px;border-radius:13px}.gcsn{font-size:.82rem}.gcvw button{padding:8px 10px;font-size:.84rem}.gchg{grid-template-columns:repeat(5,minmax(0,1fr))}.gctb a{padding:8px 12px}.gchd h2{font-size:1.25rem}}
@media(prefers-reduced-motion:reduce){.gcdt .gcdl,.gcdt .gcdx>*{opacity:1!important;animation:none!important}.gcbig i.on{animation:none!important}.gcsk,.gcry,.gcfx,.gcho,.gcc.r5 .gcim,.gcbk.r5{animation:none!important}.gcov.go .gcw,.gcov.go .gcfp,.gcov.go .gcmtr,.gcov.go .gcfl{animation:none}.gcw{opacity:1;transform:none}.gcfp{transform:none}.gcin img,.gcim,.gcgo,.gcgo::after{transition:none}}
/* ---- Thần thoại: ánh xà cừ hologram (tím nhạt, xanh bạc hà, hồng, vàng bơ), sóng sáng chạy trên ảnh ---- */
.gcc.my,.gcdi.my{--fr:radial-gradient(70% 55% at 28% 18%,#ffffffc0,transparent 62%),radial-gradient(60% 45% at 78% 88%,#ffffff90,transparent 60%),conic-gradient(from var(--ga),#f7f2ff,#d8c6ff 12%,#bfeee6 25%,#fff1c2 38%,#ffd1ea 52%,#c4d4ff 66%,#e9fff8 80%,#d8c6ff 90%,#f7f2ff);--gw:#d8c6ffcc}
.gcc.my .gcim,.gcdi.my .gcim{animation:gcrot 5s linear infinite;box-shadow:0 0 0 1px #ffffffcc,0 12px 30px -10px #b79cffcc,0 0 26px -6px #bfeee6aa}
.gcmyx{position:absolute;inset:0;z-index:1;pointer-events:none;border-radius:inherit;mix-blend-mode:screen;background:radial-gradient(circle at 18% 14%,#fff 0 1px,transparent 2.2px),radial-gradient(circle at 80% 26%,#fff 0 1.3px,transparent 2.6px),radial-gradient(circle at 64% 68%,#fff 0 1px,transparent 2px),radial-gradient(circle at 28% 80%,#fff 0 1.5px,transparent 2.8px),linear-gradient(115deg,transparent 22%,#ffd1ea55 34%,#bfeee666 44%,#fff1c255 54%,#d8c6ff66 64%,transparent 78%) 0 0/260% 260%;animation:gcmyho 5s ease-in-out infinite alternate}
@keyframes gcmyho{from{background-position:0 0,0 0,0 0,0 0,100% 0}to{background-position:0 0,0 0,0 0,0 0,0 100%}}
.gcr.my,.my .gcim .gcr,.gcim .gcr.my{background:linear-gradient(115deg,#f7f2ff,#d8c6ff 12%,#bfeee6 25%,#fff1c2 38%,#ffd1ea 52%,#c4d4ff 66%,#e9fff8 80%,#d8c6ff 90%,#f7f2ff) 0 0/220% 100%;color:#3b2d63;text-shadow:0 1px 0 #fffc;box-shadow:inset 0 0 0 1px #fff,0 0 12px -2px #d8c6ffd0;letter-spacing:.03em;animation:gcmylb 4s linear infinite alternate}
@keyframes gcmylb{to{background-position:100% 0}}
.gcc.my.lock .gcim{background:linear-gradient(150deg,#8a7fa8,#4a4460)}
/* Màn mở Thần thoại: nền đen đỏ hắc ám, khói, tàn lửa bay lên, thẻ Thần thoại nổi bật, thẻ khác mờ đi */
.gcbk.rmy{--fr:conic-gradient(from var(--ga),#f7f2ff,#d8c6ff 12%,#bfeee6 25%,#fff1c2 38%,#ffd1ea 52%,#c4d4ff 66%,#e9fff8 80%,#d8c6ff 90%,#f7f2ff);animation:gcrot 1.8s linear infinite;box-shadow:0 0 30px -4px #d8c6ff}
.gcbk.rmy .gcbkm{background-image:radial-gradient(circle at 50% 45%,#2a1d40,#08060d 70%),repeating-linear-gradient(45deg,#d8c6ff14 0 6px,transparent 6px 12px)}.gcbk.rmy .gcbkm svg{stroke:#e9dcff;filter:drop-shadow(0 0 6px #bfeee6) drop-shadow(0 0 10px #ffd1ea)}
.gcw.my .gcbk{--gw:#ff1a2e}.gcw.my{--fc2:#ff2a3d;z-index:2}
.gcov.go .gcw.my::after{content:"";position:absolute;left:50%;top:42%;width:100%;aspect-ratio:1;margin-left:-50%;border-radius:50%;pointer-events:none;border:3px solid #f3e8ff;box-shadow:0 0 30px #d8c6ff,0 0 60px #ff1a2e99,inset 0 0 30px #bfeee6;opacity:0;animation:gcburst 1.2s ease-out forwards;animation-delay:calc(var(--d) + .55s)}
.gcw.my::before{content:"";position:absolute;inset:-14%;z-index:-1;border-radius:30%;pointer-events:none;opacity:0;background:radial-gradient(closest-side,#f3e8ffcc,#d8c6ff77 35%,#ff1a2e66 65%,transparent);filter:blur(8px)}
.gcov.my.done .gcw.my::before{opacity:1;animation:gcmypu 1.6s ease-in-out infinite alternate}
@keyframes gcmypu{from{transform:scale(.92);opacity:.65}to{transform:scale(1.08);opacity:1}}
.gcov.my.done .gcw.my{scale:1.1;transition:scale .5s cubic-bezier(.2,.8,.2,1)}
.gcrv.my .gcw.my .gcc.my .gcim{box-shadow:0 0 0 1px #fff,0 0 34px -2px #e9dcff,0 0 60px -10px #ff1a2e,0 14px 30px -10px #000}
.gcov.my.done .gcw:not(.my){filter:grayscale(.7) brightness(.45);transition:filter .6s}
.gcov.my.done .gcw:not(.my):hover{filter:none}
.gcmyn2{background:linear-gradient(115deg,#f7f2ff,#d8c6ff 12%,#bfeee6 25%,#fff1c2 38%,#ffd1ea 52%,#c4d4ff 66%,#e9fff8 80%,#d8c6ff 90%,#f7f2ff);color:#3b2d63!important;box-shadow:inset 0 0 0 1px #fff,0 4px 16px -2px #d8c6ff}
.gcrv.my{--fc:#ff2a3d;background:radial-gradient(60% 55% at 50% 44%,#5a000c 0,#240004 42%,#080001 75%,#000 100%)}
.gcrv.my .gcsk{opacity:.35}
.gcrv.my .gcry.big{background:repeating-conic-gradient(from 0deg,#ff1a2e3a 0 3deg,transparent 3deg 12deg)}
.gcrv.my .gcmtr{background:linear-gradient(90deg,transparent,#ff2a3d 70%,#fff)}
.gcov.my.go .gcfl{background:radial-gradient(circle at 50% 44%,#fff 0,#ff2a3d 16%,#3a0006 45%,transparent 65%);animation:gcfl 1.8s ease-out .7s forwards}
.gcmysm{position:fixed;inset:0;z-index:-1;pointer-events:none;opacity:0;background:radial-gradient(120% 60% at 50% 115%,#ff1a2e40,transparent 60%),radial-gradient(70% 45% at 15% 100%,#000c,transparent 70%),radial-gradient(70% 45% at 85% 100%,#000c,transparent 70%),radial-gradient(130% 90% at 50% 50%,transparent 55%,#000 100%)}
.gcov.my.go .gcmysm,.gcov.my.done .gcmysm{animation:gcmysm 1s ease-out .6s forwards,gcmybr 3.2s ease-in-out 1.6s infinite alternate}
@keyframes gcmysm{to{opacity:1}}@keyframes gcmybr{from{filter:brightness(1)}to{filter:brightness(1.35)}}
.gcmyem{position:fixed;left:0;right:0;bottom:-10vh;height:120vh;z-index:-1;pointer-events:none;opacity:0;background-image:radial-gradient(circle,#ff6a3d 0 1.5px,transparent 2.5px),radial-gradient(circle,#ff2a3d 0 1px,transparent 2px),radial-gradient(circle,#ffb38a 0 1px,transparent 2px);background-size:180px 220px,120px 160px,260px 300px;background-position:10px 0,70px 40px,30px 90px;filter:drop-shadow(0 0 4px #ff2a3d)}
.gcmyem.b{background-size:230px 260px,150px 190px,310px 340px;background-position:90px 20px,20px 120px,160px 60px;opacity:0}
.gcov.my.go .gcmyem,.gcov.my.done .gcmyem{animation:gcmyin .8s ease-out 1s forwards,gcmyup 7s linear infinite}.gcov.my.go .gcmyem.b,.gcov.my.done .gcmyem.b{animation:gcmyin .8s ease-out 1.2s forwards,gcmyup 11s linear infinite}
@keyframes gcmyin{to{opacity:.85}}@keyframes gcmyup{from{transform:translateY(0)}to{transform:translateY(-300px)}}
.gcmyb{position:relative;display:flex;align-items:center;gap:16px;opacity:0;pointer-events:none;font-family:var(--fd);font-weight:800;font-size:clamp(2.2rem,7vw,4rem);line-height:1;letter-spacing:.03em}
.gcmyb span{background:linear-gradient(100deg,#f7f2ff,#d8c6ff 12%,#bfeee6 25%,#fff1c2 38%,#ffd1ea 52%,#c4d4ff 66%,#e9fff8 80%,#d8c6ff 90%,#f7f2ff) 0 0/220% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 2px #fff8) drop-shadow(0 0 14px #ff1a2e) drop-shadow(0 0 30px #8a000f);animation:gcmylb 3s linear infinite alternate}
.gcmyb i{display:block;width:clamp(40px,14vw,150px);height:2px;background:linear-gradient(90deg,transparent,#bfeee6,#ffd1ea,#f7f2ff);box-shadow:0 0 10px #d8c6ff}.gcmyb i:last-child{transform:scaleX(-1)}
.gcov.my.go .gcmyb{animation:gcmyb 1.3s cubic-bezier(.2,.8,.2,1) .85s forwards,gcmysh .45s linear 1.35s 2}.gcov.my.done .gcmyb{opacity:1}
@keyframes gcmyb{0%{opacity:0;transform:scale(2.2);filter:blur(12px)}55%{opacity:1;filter:none}100%{opacity:1;transform:none}}
@keyframes gcmysh{0%,100%{translate:0 0}20%{translate:-3px 1px}40%{translate:3px -1px}60%{translate:-2px -1px}80%{translate:2px 1px}}
.gcmyy{color:#ff9aa4!important;font-weight:700;text-shadow:0 0 12px #ff1a2e88}.gcmyy b{color:#fff}
/* Khu Thần thoại trên trang Quay: nền tím đen, chữ và điểm nhấn hologram */
.gcmyp{position:relative;isolation:isolate;overflow:hidden;margin:16px 0;padding:20px;border-radius:20px;color:#efe8ff;background:linear-gradient(160deg,#171126,#0b0912 55%,#1a1128);box-shadow:inset 0 0 0 1px #d8c6ff55,0 18px 40px -24px #b79cff}
.gcmyaur{position:absolute;inset:-40%;z-index:-1;background:conic-gradient(from 0deg at 70% 30%,transparent,#d8c6ff26,transparent 22%,#bfeee622,transparent 45%,#ffd1ea22,transparent 68%,#fff1c21c,transparent);animation:gcspin 40s linear infinite;pointer-events:none}
.gcmyhd h3{margin:0 0 6px;font-family:var(--fd);font-size:1.5rem;background:linear-gradient(100deg,#f7f2ff,#d8c6ff 12%,#bfeee6 25%,#fff1c2 38%,#ffd1ea 52%,#c4d4ff 66%,#e9fff8 80%,#d8c6ff 90%,#f7f2ff) 0 0/220% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:gcmylb 5s linear infinite alternate}
.gcmyhd p{margin:0 0 14px;max-width:68ch;font-size:.9rem;line-height:1.6;color:#e4dcf5cc}.gcmyhd p b{color:#f3e8ff}
.gcmyl{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px}
.gcmyi{display:grid;grid-template-columns:128px minmax(0,1fr);gap:14px;align-items:start;padding:12px;border-radius:16px;background:#ffffff08;box-shadow:inset 0 0 0 1px #d8c6ff33}
.gcmyi.off .gcmyc{filter:saturate(.55) brightness(.8)}.gcmyc .gcc{width:100%}
.gcmyt{display:flex;flex-direction:column;gap:4px;min-width:0}.gcmyt>b{font-family:var(--fd);font-size:1.08rem;line-height:1.25;color:#f7f2ff}.gcmyt>small{color:#e4dcf5b0;font-size:.8rem}
.gcmyst{align-self:flex-start;font-size:.72rem;font-weight:700;padding:2px 9px;border-radius:999px;color:#d6cde8;background:#ffffff14}.gcmyst.on{color:#3b2d63;background:linear-gradient(115deg,#f7f2ff,#d8c6ff 12%,#bfeee6 25%,#fff1c2 38%,#ffd1ea 52%,#c4d4ff 66%,#e9fff8 80%,#d8c6ff 90%,#f7f2ff)}
.gcmyn{margin:4px 0 0;font-size:.86rem;color:#e4dcf5cc;display:flex;flex-wrap:wrap;gap:6px;align-items:center}.gcmyn b{color:#f3e8ff}
.gcmym{font-style:normal;font-size:.72rem;font-weight:700;padding:2px 8px;border-radius:999px;color:#3b2d63;background:linear-gradient(115deg,#f7f2ff,#d8c6ff 12%,#bfeee6 25%,#fff1c2 38%,#ffd1ea 52%,#c4d4ff 66%,#e9fff8 80%,#d8c6ff 90%,#f7f2ff)}
.gcmyo{list-style:none;margin:6px 0 0;padding:0;display:flex;flex-wrap:wrap;align-items:center;gap:6px}.gcmyo li{display:flex;align-items:center;gap:8px}
.gcmya{width:28px;height:28px;border-radius:50%;overflow:hidden;display:grid;place-items:center;background:#2a2140;box-shadow:0 0 0 2px #d8c6ff88;font-size:.8rem;color:#f3e8ff}.gcmya img{width:100%;height:100%;object-fit:cover}
.gcmyo li:first-child .gcmya{box-shadow:0 0 0 2px #f3e8ff,0 0 10px #bfeee6}
.gcmyf{font-size:.78rem;color:#e4dcf5cc}.gcmyf b{color:#f7f2ff}.gcmymore{font-size:.78rem;color:#e4dcf5b0}
@media(max-width:600px){.gcmyp{padding:16px}.gcmyl{grid-template-columns:1fr}.gcmyi{grid-template-columns:104px minmax(0,1fr)}}
.gcdt.my .gcwm{font-size:min(10rem,20vw);color:#d8c6ff10;-webkit-text-stroke:1.5px #d8c6ff80}.gcdt.my .gcrn{color:#e9dcff}
/* Thành tựu theo nhân vật và nhóm, thành tựu siêu hiếm */
.gcat.wc{align-items:start}
.gcatc{display:flex;flex-wrap:wrap;gap:5px;margin:4px 0 2px}.gcatc em{font-style:normal;font-size:.74rem;color:var(--mu);align-self:center}
.gcatci{all:unset;cursor:pointer;position:relative;width:30px;height:40px;border-radius:6px;overflow:hidden;background:var(--s2);box-shadow:inset 0 0 0 1px var(--bd)}
.gcatci img{width:100%;height:100%;object-fit:cover;display:block;filter:grayscale(1) brightness(.6)}.gcatci.own img{filter:none}
.gcatci.own{box-shadow:0 0 0 2px #2fbf71}.gcatci.my{box-shadow:0 0 0 2px #d8c6ff}.gcatci.my.own{box-shadow:0 0 0 2px #e9dcff,0 0 8px #bfeee6}
.gcatci i{position:absolute;right:1px;bottom:1px;font-style:normal;font-size:.62rem;line-height:1;padding:2px 3px;border-radius:4px;color:#fff;background:#2fbf71}
.gcatci:focus-visible{outline:2px solid var(--ac);outline-offset:2px}
.gcat.vip{overflow:hidden;isolation:isolate;background:linear-gradient(160deg,#1c1208,#0d0806 60%,#1a0b16);color:#f5ead2;box-shadow:inset 0 0 0 1px #ffd27a77,0 12px 28px -18px #ffb81f}
.gcat.vip .gcatx>small,.gcat.vip .gcatp em{color:#e6d8bcc0}.gcat.vip .gcatx b{color:#fff3d6}
.gcvipa{position:absolute;inset:-60%;z-index:-1;background:conic-gradient(from 0deg,transparent,#ffb81f30,transparent 25%,#8a183030,transparent 55%,#4a146030,transparent 80%);animation:gcspin 18s linear infinite;pointer-events:none}
.gcvipt{align-self:flex-start;font-style:normal;font-size:.68rem;font-weight:800;padding:1px 8px;border-radius:999px;color:#1d1204;background:linear-gradient(180deg,#ffe7a6,#ffc24a)}
.gcat.vip.got .gcmd{filter:drop-shadow(0 0 8px #ffb81f)}.gcat.vip .gcrw{background:#ffffff14;color:#ffe2a0;box-shadow:inset 0 0 0 1px #ffd27a44}.gcat.vip .gcatd{color:#8fe3b4}.gcat.vip .gcatci{box-shadow:inset 0 0 0 1px #ffd27a55}
@media(prefers-reduced-motion:reduce){.gcc.my .gcim,.gcr.my,.gcmyb span,.gcmyhd h3,.gcbk.rmy,.gcmyx,.gcmyaur,.gcvipa,.gcmyem,.gcmysm,.gcw.my::before{animation:none}.gcov.my .gcmyem,.gcov.my .gcmysm,.gcov.my .gcmyb{opacity:1}}
/* Biệt danh */
.gcnk{font-size:.9rem}.gcc .gcse{font-size:.68rem;opacity:.85}
.gcnkd{margin:0 0 -4px;font-family:var(--fd);font-size:1.05rem;font-weight:700;color:#ffd6f0}
.gcnke{margin:10px 0 4px;border-radius:14px;background:#ffffff0d;box-shadow:inset 0 0 0 1px #ffffff1f}.gcnke>summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:8px;padding:10px 14px;font-weight:600;font-size:.9rem}.gcnke>summary::-webkit-details-marker{display:none}.gcnke>summary svg{width:16px;height:16px;flex:none}
.gcnke[open]>summary{border-bottom:1px solid #ffffff1a}.gcnke>:not(summary){margin-left:14px;margin-right:14px}.gcnke>.gcnka{margin-bottom:12px}
.gcnkl{display:block;margin-top:10px;font-size:.82rem;font-weight:600;color:#e9e3ff}.gcnkl small{font-weight:400;color:#c9c0e8}
.gcnke input{width:calc(100% - 28px);box-sizing:border-box;margin-top:5px;padding:8px 12px;border-radius:10px;border:1px solid #ffffff33;background:#0d0820;color:#fff;font:inherit}
.gcemo{display:grid;grid-template-columns:repeat(auto-fill,minmax(34px,1fr));gap:4px;margin-top:6px;max-height:150px;overflow:auto}
.gcemo button{all:unset;cursor:pointer;display:grid;place-items:center;height:34px;border-radius:8px;font-size:1.15rem;background:#ffffff0f}.gcemo button:hover{background:#ffffff24}.gcemo button.on{background:#ff5ef044;box-shadow:inset 0 0 0 2px #ff9ff3}.gcemo button:focus-visible{outline:2px solid #fff}
.gcnka{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:10px}.gcnkp{color:#c9c0e8;font-size:.78rem}.gcnkx{color:#ffb4c4;font-size:.86rem;padding:8px 0}
.gccmt{display:flex;align-items:center;gap:8px;margin:2px 0 6px;font-size:.84rem;color:#e9e3ff;cursor:pointer}.gccmt input{width:auto;margin:0}
/* Bảng xếp hạng: chữ điểm, ô chưa chọn nhân vật */
.gcpt{font-size:.72rem;font-weight:600;opacity:.75}
.gcfm.none{display:grid;place-items:center;background:none;box-shadow:inset 0 0 0 1px var(--bd);font-size:.68rem;color:var(--mu);text-align:center;line-height:1.2;padding:2px}
.gcfm{position:relative}.gcfme{position:absolute;right:-6px;bottom:-6px;font-style:normal;font-size:1rem;filter:drop-shadow(0 1px 2px #0008)}
.gcpth{margin:0 0 12px;padding:10px 14px;border-radius:12px;background:var(--s1);box-shadow:inset 0 0 0 1px var(--bd);font-size:.86rem}.gcpth summary{cursor:pointer;font-weight:600}.gcpth p{margin:8px 0 0;color:var(--mu);line-height:1.55}
/* Nhân vật yêu thích trong bình luận */
.kgcc{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;gap:6px;max-width:220px;padding:2px 9px 2px 2px;border-radius:999px;background:var(--s1);box-shadow:inset 0 0 0 1px var(--bd);font-size:.76rem;line-height:1.2;vertical-align:middle;color:var(--tx)}
.kgcc:hover{box-shadow:inset 0 0 0 1px var(--ac)}.kgcc:focus-visible{outline:2px solid var(--ac);outline-offset:2px}
.kgci{flex:none;width:22px;height:22px;border-radius:50%;overflow:hidden;background:#2a2140;box-shadow:0 0 0 1.5px var(--kgc,#8c95a8)}.kgci img{width:100%;height:100%;object-fit:cover;display:block}
.kgcc.r2{--kgc:#2f86f0}.kgcc.r3{--kgc:#9b45f5}.kgcc.r4{--kgc:#f2a300}.kgcc.r5{--kgc:#ff5ef0}.kgcc.my{--kgc:#d8c6ff;background:linear-gradient(115deg,#f7f2ff22,#bfeee622,#ffd1ea22),var(--s1)}
.kgcc.my .kgci{box-shadow:0 0 0 1.5px #fff,0 0 8px #d8c6ff}
.kgct{display:flex;align-items:baseline;gap:4px;min-width:0;overflow:hidden;white-space:nowrap}.kgct i{font-style:normal}.kgct b{overflow:hidden;text-overflow:ellipsis;font-weight:700}.kgct small{color:var(--mu);overflow:hidden;text-overflow:ellipsis}
/* Chọn giữ nhân vật sau quay 10 */
.gcpnd{background:linear-gradient(180deg,#8f7bff,#5b45d8)!important;color:#fff}
.gcdrp{position:absolute;right:3px;bottom:3px;display:inline-flex;align-items:center;gap:2px;font-size:.56rem;padding:1px 5px;border-radius:99px;color:#fff;background:#00000099}.gcdrp .kgsd{width:10px;height:10px}
.gchc.drop img{filter:grayscale(1) brightness(.55)}
.gckpb{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:10px 14px;margin:0 0 10px;padding:12px 16px;border-radius:14px;background:#8f7bff26;box-shadow:inset 0 0 0 1px #b9a8ff66}.gckpb p{margin:0!important}
.gckpr{display:flex;align-items:center;gap:14px;margin:16px 0 0;padding:14px 16px;border-radius:16px;background:linear-gradient(135deg,#8f7bff22,#ff4fe61a);box-shadow:inset 0 0 0 1.5px #8f7bff88}.gckpr>div{flex:1;display:flex;flex-direction:column;gap:2px;min-width:0}.gckpr span{font-size:.86rem;color:var(--mu)}.gckpr .btn{flex:none}
.gckpi{display:flex;flex:none}.gckpi img,.gckpi i{width:34px;height:46px;object-fit:cover;border-radius:7px;margin-left:-12px;box-shadow:0 0 0 2px var(--bg);background:var(--s2)}.gckpi>:first-child{margin-left:0}
@media(max-width:600px){.gckpr{flex-wrap:wrap}.gckpr .btn{width:100%;justify-content:center}}
.gckp{justify-content:flex-start;padding:20px 14px 0}
.gckpw{position:relative;width:min(980px,100%);display:flex;flex-direction:column;gap:10px;min-height:100%}
.gckpw h3{margin:0;font-family:var(--fd);font-size:1.4rem;text-align:center}.gckpw>p{margin:0;text-align:center;color:#d8d0f0;font-size:.9rem}
.gckpg{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:14px;padding:8px 2px 12px}
.gckpc{all:unset;box-sizing:border-box;cursor:pointer;position:relative;display:flex;flex-direction:column;gap:6px;align-items:stretch;padding:6px;border-radius:16px;transition:background .2s,box-shadow .2s}
.gckpc .gcc{pointer-events:none;width:100%}.gckpc small{text-align:center;font-size:.78rem;color:#d8d0f0;display:flex;align-items:center;justify-content:center;gap:3px}.gckpc small .kgsd{width:13px;height:13px}
.gckpc:not(.on) .gcim{filter:grayscale(.75) brightness(.6)}
.gckpc.on{background:#ffffff14;box-shadow:inset 0 0 0 2px #ffd35a}.gckpc.on small{color:#ffe7a6;font-weight:700}
.gckpc:focus-visible{outline:3px solid #fff;outline-offset:2px}
.gckpx{position:absolute;right:2px;top:2px;z-index:3;display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:#0008;box-shadow:inset 0 0 0 2px #fff8;color:#1d1204;font-weight:900}
.gckpc.on .gckpx{background:#ffd35a;box-shadow:0 0 0 2px #fff,0 2px 8px #0008}
.gckpc>.gcwsh{position:absolute;left:10px;top:-6px;z-index:3;font-size:.62rem;padding:2px 7px;border-radius:99px;color:#fff;background:linear-gradient(180deg,#ff6aa8,#e0185a)}
.gckpf{position:sticky;bottom:0;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin:0 -14px;padding:14px 18px calc(14px + env(safe-area-inset-bottom));background:linear-gradient(180deg,#120a2ccc,#0b0620f2);backdrop-filter:blur(8px);border-top:1px solid #ffffff1f}
.gckpf span{display:inline-flex;align-items:center;gap:4px;flex-wrap:wrap;font-size:.92rem}.gckpf .kgsd{width:15px;height:15px}
.gckpbt{display:flex;gap:8px;align-items:center;margin-left:auto}.gckpbt .gcgo{min-width:0;padding:10px 18px}.gckpbt .gcgo[disabled]{opacity:.55;cursor:not-allowed}
.gckpd{color:#ffb4c2;box-shadow:inset 0 0 0 1px #ff7b9a66}
.gckpf.cf{background:linear-gradient(180deg,#3a0d22ee,#1d0612f7);border-top-color:#ff7b9a55}.gckpq{margin:0;flex:1 1 260px;font-size:.9rem;color:#ffd9e1}.gckpq b{color:#fff}
.gcgo.red{background:linear-gradient(180deg,#ff6a86,#d81b4a);color:#fff;box-shadow:0 6px 18px -6px #d81b4aaa}
@media(max-width:600px){.gckp{padding:12px 10px 0}.gckpw{gap:6px}.gckpw h3{font-size:1.08rem}.gckpw>p{font-size:.78rem;line-height:1.35}
.gckpg{grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding:6px 0 10px}
.gckpc{padding:3px;gap:3px;border-radius:12px}.gckpc .gcim{border-radius:10px;padding:2px}.gckpc .gcn{font-size:.72rem}.gckpc .gcr{font-size:.6rem;padding:1px 5px}.gckpc .gcse{display:none}
.gckpc small{font-size:.7rem}.gckpx{width:20px;height:20px;font-size:.72rem;right:0;top:0}.gckpc>.gcwsh{left:4px;top:-5px;font-size:.55rem;padding:1px 5px}
.gckpf{margin:0 -10px;padding:10px 12px calc(10px + env(safe-area-inset-bottom));gap:8px}.gckpf span{font-size:.8rem}.gckpq{font-size:.8rem}
.gckpbt{width:100%}.gckpbt>*{flex:1;justify-content:center;min-height:42px;font-size:.88rem}.gckpbt .gckpd{flex:0 0 auto;padding-inline:14px}
.gckpb{padding:10px 12px;gap:8px;border-radius:12px}.gckpb p{font-size:.84rem;line-height:1.4}.gckpb .gcgo{font-size:.9rem;padding:9px 18px;min-height:0}}
`;
  document.head.append(css);
  /* Nhân vật yêu thích cạnh tên trong bình luận: mỗi trang bình luận hỏi máy chủ một lần cho mọi người bình luận */
  const PUB = {};
  async function prefetch(uids) { const need = [...new Set(uids || [])].filter(u => u && !(u in PUB)); if (!need.length || !acctOn()) return;
    try { const P = await rpc("gc_public", { ids: need.slice(0, 200) }); need.forEach(u => { PUB[u] = (P && P[u]) || null }) } catch (e) { need.forEach(u => { PUB[u] = null }) } }
  function chip(uid, who) { const x = PUB[uid]; if (!x || !x.cmt || !x.fav) return ""; const f = x.fav;
    return `<button type="button" class="kgcc r${f.r}${f.m ? " my" : ""}" data-kgc="${esc(uid)}" data-kgn="${esc(who || "")}" title="Nhân vật yêu thích: ${esc(f.name)}${f.nick ? ", biệt danh " + esc(f.nick) : ""}"><span class="kgci">${okImg(f.img) ? `<img src="${esc(f.img)}" alt="" loading="lazy" referrerpolicy="no-referrer" style="${imgSt(f)}">` : ""}</span><span class="kgct">${f.emo ? `<i>${esc(f.emo)}</i>` : ""}<b>${esc(f.nick || f.name)}</b>${f.nick ? `<small>${esc(f.name)}</small>` : ""}</span></button>` }
  document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-kgc]"); if (!b) return; e.preventDefault(); e.stopPropagation(); const x = PUB[b.dataset.kgc]; if (x && x.fav) detail({ ...x.fav, pv: b.dataset.kgn || "người này" }) });
  window.KGC = { handles: a => ROUTES.includes(a), route, read, profileCard, prefetch, chip };
  // Gacha tải sau trang chương (mở thẳng link chương): tự tính chương đang mở
  { const m = /^#(novel|manga)\/([A-Za-z0-9._~-]+)\/(\d+)$/.exec(location.hash); if (m && document.getElementById("rd")) read(`${m[1]}/${m[2]}/${m[3]}`) }
})();
