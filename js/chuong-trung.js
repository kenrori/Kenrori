/* Chương đăng hai lần. Dùng chung cho trang đọc (mỗi chương chỉ hiện một lần) và Admin (chọn giữ bản nào).
   Chỉ coi là trùng khi chắc chắn: cùng tập, cùng số và cùng tên riêng, độ dài gần nhau. "Chương 3" đứng một mình hay "Minh họa"
   thường là các phần khác nhau của một tập nên không bao giờ bị ẩn. Chương có nd: 1 là Admin đã chọn giữ cả hai. */
(() => {
  // Khi lưu, web tự viết hoa tên chương, nên phải so tên không phân biệt hoa thường
  const gon = t => String(t || "").normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
  const khoa = (vol, t) => gon(vol) + "|" + gon(t);
  const anh = c => c.type === "img" || !!c.pages;
  const RIENG = /^(?:chương|chapter|chap|ch|hồi|phần)\.?\s*\d+(?:[.,]\d+)?\s*[:.\-–—|]?\s*(.*)$/;
  const coTen = t => { const m = RIENG.exec(gon(t)); return !!m && (m[1].match(/\p{L}/gu) || []).length >= 4 };
  const gan = (a, b) => !a.words || !b.words || Math.min(a.words, b.words) / Math.max(a.words, b.words) >= .75;
  // Các nhóm trùng: dau là vị trí bản đứng trước, sau là vị trí các bản đăng lại
  function nhom(L) {
    const m = new Map(), out = [];
    (L || []).forEach((c, i) => {
      if (anh(c) || !coTen(c.t)) return; const k = khoa(c.vol, c.t), g = m.get(k);
      if (!g) return void m.set(k, { dau: i, sau: [] });
      if (!c.nd && gan(L[g.dau], c)) { if (!g.sau.length) out.push(g); g.sau.push(i) }
    });
    return out;
  }
  // Danh sách cho người đọc: bỏ các bản đăng lại. Chương bị dời chỗ là bản sao có thêm _i, vị trí thật trong data.json; không sửa vào danh sách gốc
  function loc(L) {
    const g = nhom(L); if (!g.length) return L; const bo = new Set(g.flatMap(x => x.sau)), out = [];
    L.forEach((c, i) => { if (!bo.has(i)) out.push(out.length === i ? c : { ...c, _i: i }) });
    return out;
  }
  // Lúc đăng, lấy từ mã thời gian trong tên tệp (c61_my7a3yg9.txt)
  function luc(c) { const m = /_([0-9a-z]{8})(?:\.txt$|\/)/.exec(c.file || (c.pages && c.pages[0]) || ""), t = m ? parseInt(m[1], 36) : NaN; return t > 1.6e12 && t < 4.1e12 ? t : 0 }
  // Mã gắn với bình luận và báo chương mới: đổi bản dịch vẫn phải giữ mã này
  const ma = c => c.ck || c.file || (c.pages && c.pages[0]) || c.t;
  // Đưa nội dung bản mới vào chỗ của bản cũ: giữ vị trí, tập, ngày đăng và bình luận
  function thay(cu, moi) { const { date, vol, nd, ck, ...m } = moi, r = { ...m, ck: ma(cu) }; if (cu.date) r.date = cu.date; if (cu.vol) r.vol = cu.vol; return r }
  // Bản cũ và bản mới của một nhóm, theo lúc đăng rồi tới vị trí
  function haiBan(L, g) { const A = [g.dau, ...g.sau].sort((a, b) => luc(L[a]) - luc(L[b]) || a - b); return { cu: A[0], moi: A[A.length - 1] } }
  // chon: khóa -> "cu" | "moi" | "ca2"; nhóm không có trong chon thì để nguyên
  function gop(L, chon) {
    const bo = new Set(), doi = new Map();
    for (const g of nhom(L)) {
      const y = chon[khoa(L[g.dau].vol, L[g.dau].t)]; if (!y) continue;
      if (y === "ca2") { g.sau.forEach(i => doi.set(i, { ...L[i], nd: 1 })); continue }
      const j = haiBan(L, g)[y]; if (j !== g.dau) doi.set(g.dau, thay(L[g.dau], L[j])); g.sau.forEach(i => bo.add(i));
    }
    return L.map((c, i) => doi.get(i) || c).filter((c, i) => !bo.has(i));
  }
  // Xếp đoạn văn của hai bản dịch cạnh nhau theo chữ chung, để một bên tách hay gộp đoạn vẫn không lệch
  function xep(a, b) {
    const tu = p => new Set(gon(p).match(/[\p{L}\p{N}]+/gu) || []), A = a.map(tu), B = b.map(tu), n = a.length, m = b.length;
    const giong = (x, y) => { let k = 0; for (const w of x) if (y.has(w)) k++; return x.size + y.size ? 2 * k / (x.size + y.size) : 0 };
    const S = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
    for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) S[i][j] = Math.max(S[i - 1][j], S[i][j - 1], S[i - 1][j - 1] + Math.max(0, giong(A[i - 1], B[j - 1]) - .15));
    const out = []; let i = n, j = m;
    while (i && j) { const d = giong(A[i - 1], B[j - 1]) - .15; if (d > 0 && Math.abs(S[i][j] - S[i - 1][j - 1] - d) < 1e-9) out.push([a[--i], b[--j]]); else if (S[i - 1][j] >= S[i][j - 1]) out.push([a[--i], ""]); else out.push(["", b[--j]]) }
    while (i) out.push([a[--i], ""]); while (j) out.push(["", b[--j]]);
    return out.reverse();
  }
  // Hai phần cùng tên trong một file là hai nửa của một chương hay là một chương bị chép hai lần: so các cặp chữ liền nhau
  function khacNoi(a, b) {
    const cap = t => { const w = gon(t).match(/[\p{L}\p{N}]+/gu) || [], s = new Set(); for (let i = 1; i < w.length; i++) s.add(w[i - 1] + " " + w[i]); return s }, x = cap(a), y = cap(b);
    let k = 0; for (const w of x) if (y.has(w)) k++; return x.size + y.size > 0 && 2 * k / (x.size + y.size) < .35;
  }
  const K = { khacNoi, khoa, coTen, nhom, loc, luc, ma, thay, haiBan, gop, xep };
  if (typeof module === "object" && module.exports) module.exports = K; else window.KCT = K;
})();
