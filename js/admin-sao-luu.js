/* Trang quản trị: tải dữ liệu thành viên trên Supabase về máy thành một tệp zip.
   Chỉ đọc. Máy chủ cần hàm member_backup (sql/sao-luu-thanh-vien.sql), đòi cả mật khẩu kiểm duyệt lẫn tài khoản quản trị đang đăng nhập.
   Khôi phục: sql/khoi-phuc-thanh-vien.cjs. Dùng chung $, ls, log, esc, cfg, data, client26 của js/admin.js. */
window.KSAOLUU = (() => {
  const st = { busy: false, msg: "", bad: false };
  const store = () => window.K26?.store || localStorage, pw = () => store().getItem("cmtMod") || "";
  const on = () => { const S = data?.site?.sb; return !cfg.acct && !!S?.key && /^https:\/\//.test(S.url || "") };
  const last = () => { const t = +ls.get("bkm_last") || 0; if (!t) return "Bạn chưa tải dữ liệu thành viên lần nào trên máy này."; const d = Math.floor((Date.now() - t) / 864e5); return d ? `Lần tải gần nhất: ${d} ngày trước.` : "Lần tải gần nhất: hôm nay." };
  const html = () => on() ? `<h4 id="d_tv">Dữ liệu thành viên</h4><p class="bkln">${last()} Gồm tài khoản, Sáng tác, Blog, bình luận, Tu luyện, Gacha và ảnh thành viên tải lên. Tệp có email và bản nháp riêng của mọi người, hãy cất kín, đừng gửi hay đăng lên đâu.</p><div class="acts"><button type="button" id="bkm_go" onclick="KSAOLUU.run()"${st.busy ? " disabled" : ""}>Tải dữ liệu thành viên</button></div><p class="bkln bkm${st.bad ? " bad" : ""}" id="bkm_st" role="status">${esc(st.msg)}</p>` : "";
  const say = (m, bad = false) => { st.msg = m; st.bad = bad; const p = $("#bkm_st"), b = $("#bkm_go"); if (p) { p.textContent = m; p.classList.toggle("bad", bad) } if (b) b.disabled = st.busy };
  const why = e => { const m = String(e?.message || e || "");
    if (e?.code === "PGRST202" || /could not find the function|schema cache/i.test(m)) return "Máy chủ chưa có phần sao lưu thành viên. Hãy chạy tệp sql/sao-luu-thanh-vien.sql trong SQL Editor của Supabase một lần.";
    if (e?.code === "42501" || /permission denied|JWT/i.test(m)) return "Hãy đăng nhập web bằng tài khoản quản trị rồi thử lại.";
    if (/failed to fetch|networkerror|load failed/i.test(m)) return "Mất kết nối tới máy chủ. Kiểm tra mạng rồi thử lại."; return m || "Lỗi không rõ" };
  const zipLib = () => window.KEPUB ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement("script"); s.src = "js/epub.js?v=20261226bk1"; s.onload = ok; s.onerror = () => { s.remove(); no(new Error("Không tải được phần nén tệp. Kiểm tra mạng rồi thử lại.")) }; document.head.append(s) });

  // Đọc hết các bảng theo từng lượt nhỏ
  async function read(call, step = () => {}) {
    const I = await call({}), B = { app: "kenrori-thanh-vien", v: 1, at: I.at, users: I.users, skip: I.skip, tables: {} }, thieu = [];
    const all = I.tables.reduce((a, x) => a + x.n, 0); let got = 0;
    for (const { t, n } of I.tables) {
      const R = []; for (let off = 0; ;) { const r = await call({ t, off }); if (r.next == null) break; if (r.next <= off) throw new Error("Máy chủ trả dữ liệu lặp ở bảng " + t); R.push(...r.rows); off = r.next; step(got + R.length, all) }
      if (R.length < n) thieu.push(`${t} (${R.length}/${n})`); B.tables[t] = R; got += R.length;
    }
    return { B, files: I.files, rows: got, thieu };
  }
  // Tải ảnh, mỗi lần 4 tệp, tệp lỗi thử lại một lần
  async function pics(files, url, step) {
    const out = [], loi = []; let k = 0, n = 0;
    const one = async f => { const u = `${url}/storage/v1/object/public/${encodeURIComponent(f.b)}/${f.n.split("/").map(encodeURIComponent).join("/")}`;
      for (let i = 0; ; i++) try { const r = await fetch(u, { cache: "no-store" }); if (!r.ok) throw new Error(r.status); return new Uint8Array(await r.arrayBuffer()) } catch (e) { if (i) throw e } };
    await Promise.all(Array.from({ length: 4 }, async () => { while (k < files.length) { const f = files[k++], name = `anh/${f.b}/${f.n}`; try { out.push({ name, data: await one(f), store: true }) } catch (e) { loi.push(name) } step(++n, files.length) } }));
    return { out: out.sort((a, b) => a.name < b.name ? -1 : 1), loi };
  }
  const doc = (B, rows, P, thieu) => `SAO LƯU DỮ LIỆU THÀNH VIÊN KENRORI
Lúc: ${new Date(B.at).toLocaleString("vi-VN")}
Số dòng: ${rows}. Số tài khoản: ${B.users.length}. Số ảnh: ${P.out.length}.${P.loi.length ? `\nẢnh không tải được (${P.loi.length}):\n${P.loi.join("\n")}` : ""}${thieu.length ? `\nBảng có thể thiếu dòng vì dữ liệu đổi trong lúc tải: ${thieu.join(", ")}` : ""}

Tệp này có email và bản nháp riêng của thành viên. Hãy cất kín, đừng gửi cho ai hay đăng lên GitHub.

du-lieu.json   toàn bộ dữ liệu
anh/           ảnh thành viên tải lên

Không có trong tệp: mật khẩu đăng nhập, mật khẩu kiểm duyệt, webhook Discord, dấu vết IP.

KHÔI PHỤC
Cần người biết dùng Supabase, xem sql/khoi-phuc-thanh-vien.cjs trong kho mã của web. Công cụ đó chỉ thêm dòng bị thiếu, không đè lên dòng đang có. Nếu mất cả máy chủ thì phải tạo lại tài khoản theo email trước.
`;

  async function run() {
    if (st.busy) return; if (!on()) return;
    st.busy = true; say("Đang kết nối máy chủ...");
    try {
      const p = pw(); if (!p) throw new Error("Hãy nhập mật khẩu kiểm duyệt trong Cài đặt trang web trước.");
      const sb = await client26(), ses = (await sb.auth.getSession()).data.session;
      if (!ses) throw new Error("Hãy đăng nhập web bằng tài khoản quản trị trên trình duyệt này rồi thử lại.");
      await zipLib();
      const { B, files, rows, thieu } = await read(async a => { const { data: r, error } = await sb.rpc("member_backup", { p, ...a }); if (error) throw error; return r }, (n, all) => say(`Đang tải dữ liệu: ${n.toLocaleString("vi-VN")}/${all.toLocaleString("vi-VN")} dòng...`));
      const P = await pics(files, data.site.sb.url.replace(/\/+$/, ""), (n, all) => say(`Đang tải ảnh: ${n}/${all}...`));
      say("Đang nén tệp...");
      const z = await KEPUB.zip([{ name: "DOC-TRUOC.txt", data: "\ufeff" + doc(B, rows, P, thieu).replace(/\n/g, "\r\n") }, { name: "du-lieu.json", data: JSON.stringify(B) }, ...P.out]);
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([z], { type: "application/zip" })); a.download = `kenrori-thanh-vien-${new Date().toLocaleDateString("sv-SE")}.zip`;
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      ls.set("bkm_last", String(Date.now())); st.busy = false;
      say(`Đã tải ${rows.toLocaleString("vi-VN")} dòng của ${B.users.length} tài khoản và ${P.out.length} ảnh (${(z.size / 1048576).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} MB).${P.loi.length ? ` ${P.loi.length} ảnh không tải được, tên ghi trong DOC-TRUOC.txt.` : ""}${thieu.length ? ` Có bảng thiếu dòng: ${thieu.join(", ")}. Nên tải lại lần nữa.` : ""}`, !!(P.loi.length || thieu.length));
    } catch (e) { st.busy = false; say("Chưa tải được. " + why(e), true) }
  }
  return { html, run };
})();
