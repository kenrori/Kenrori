/* Kenrori: dọn cách ngắt đoạn của truyện chữ nhập từ EPUB, PDF, Word.
   Nhiều file chuyển từ PDF làm hỏng đoạn văn: lời thoại của nhiều người dính chung một đoạn, câu nói bị cắt đôi, "tôi nói" rớt xuống dòng riêng, số trang lọt vào giữa câu.
   window.KDOAN = { tidy(chapters) -> { chapters, split, join, pages, broken }, foreign(lines) }
   chapters là mảng chương, mỗi chương là mảng dòng. Chỉ đổi chỗ xuống dòng và bỏ số trang, không thêm bớt chữ nào khác. */
(() => {
  const OPEN = "“「『«", CLOSE = "”」』»", L = String.raw`\p{L}\p{N}`;
  const keep = s => !s || s[0] === "\u0000" || /^\[(img:|\^)/i.test(s) || !/[\p{L}\p{N}]/u.test(s); // ảnh, chú thích, dấu ngăn cảnh: để yên
  // Dấu " thẳng không ghi rõ mở hay đóng, nhìn ký tự hai bên để biết. Trả về 1 (mở), -1 (đóng), 0 (không rõ)
  function side(s, i) {
    const c = s[i]; if (OPEN.includes(c)) return 1; if (CLOSE.includes(c)) return -1; if (c !== '"') return 0;
    const a = i ? s[i - 1] : " ", b = i + 1 < s.length ? s[i + 1] : " ", l = /[\s(\[–—]/.test(a), r = /[\s)\],.;:!?–—]/.test(b);
    return l ? (/\s/.test(b) ? 0 : 1) : r || /[.!?,…]/.test(a) ? -1 : 0; // khoảng trắng đứng trước là mở, kể cả "...sao?"
  }
  const quotes = s => { const R = []; for (let i = 0; i < s.length; i++) { const d = side(s, i); if (d) R.push([i, d]) } return R };
  const openEnd = s => { const Q = quotes(s); return Q.length > 0 && Q[Q.length - 1][1] === 1 }; // đoạn kết thúc khi câu nói còn dang dở
  const endQ = s => { const Q = quotes(s), q = Q[Q.length - 1]; return !!q && q[1] === -1 && q[0] === s.length - 1 };

  const EN = "said|says|asked|asks|cried|yelled|shouted|replied|answered|whispered|muttered|murmured|mumbled|added|continued|explained|screamed|shrieked|agreed|snapped|growled|hissed|called|declared|exclaimed|admitted|insisted|demanded|repeated|groaned|gasped|told|announced|protested|suggested";
  const TAG = new RegExp(String.raw`^(?:(?:said|asked|cried|yelled|shouted|replied|whispered|muttered)\s|(?:I|[Hh]e|[Ss]he|[Tt]hey|[Ww]e|[Ii]t|\p{Lu}[${L}.'’-]*(?:\s\p{Lu}[${L}.'’-]*){0,2})\s(?:\p{L}+ly\s)?(?:${EN})(?![${L}]))`, "u");
  const tag = s => TAG.test(s) && !/^["“「『]/.test(s);

  // Số trang PDF lọt vào giữa câu: đứng sau dấu hết câu, trước chữ hoa. Chỉ bỏ khi cả cuốn có một dãy số tăng dần đều theo vị trí, để không đụng số thật trong truyện.
  const PG = /(^|[.!?…"”」』]\s)(\d{1,4})(?=\s["“「『]?\p{Lu}|$)/gu;
  function pages(chs) {
    const C = []; let off = 0;
    chs.forEach((ls, c) => ls.forEach((s, l) => { if (!keep(s) || /^\d{1,4}$/.test(s)) for (const m of s.matchAll(PG)) C.push({ c, l, i: m.index + m[1].length, n: +m[2], w: m[2].length, at: off + m.index }); off += s.length }));
    if (C.length < 5) return [];
    const best = C.map(() => 1), from = C.map(() => -1); let e = 0;
    for (let j = 0; j < C.length; j++) { for (let i = 0; i < j; i++) if (C[i].n < C[j].n && best[i] + 1 > best[j]) { best[j] = best[i] + 1; from[j] = i } if (best[j] > best[e]) e = j }
    let S = []; for (let j = e; j >= 0; j = from[j]) S.unshift(C[j]);
    if (S.length < 5 || S.length < C.length * .6) return [];
    // đường thẳng qua các cặp điểm (lấy trung vị) nên vài số lạc không kéo lệch
    const mid = a => a.sort((x, y) => x - y)[a.length >> 1], sl = []; for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) if (S[j].at > S[i].at) sl.push((S[j].n - S[i].n) / (S[j].at - S[i].at));
    if (!sl.length) return []; const k = mid(sl), b = mid(S.map(x => x.n - k * x.at)), tol = Math.max(3, (S[S.length - 1].n - S[0].n) * .05);
    S = S.filter(x => Math.abs(x.n - (k * x.at + b)) <= tol); return S.length >= 5 && k > 1 / 8000 && k < 1 / 300 ? S : []; // một trang sách có khoảng 300 đến 8.000 ký tự
  }

  function chapter(src, st, mend) {
    const J = [];
    for (let i = 0; i < src.length; i++) {
      const s = src[i], p = J[J.length - 1];
      if (!mend || keep(s) || p == null || keep(p)) { J.push(s); continue }
      // câu nói bị cắt giữa chừng: chỉ nối khi dấu ngoặc gặp đầu tiên ở các đoạn sau là dấu đóng
      if (openEnd(p) && p.length < 4000) { let f = 0; for (let j = i; j < Math.min(src.length, i + 5) && !f && !keep(src[j]); j++) f = (quotes(src[j])[0] || [])[1] || 0; if (f === -1) { J[J.length - 1] = p + " " + s; st.join++; continue } }
      if (/^\p{Ll}/u.test(s) && /[\p{L}\p{N},]$/u.test(p)) { J[J.length - 1] = p + " " + s; st.join++; continue }
      if (endQ(p) && tag(s)) { J[J.length - 1] = p + " " + s; st.join++; continue }
      J.push(s);
    }
    const out = [];
    for (const s of J) {
      if (keep(s)) { out.push(s); continue }
      const Q = quotes(s); let a = 0;
      for (let i = 1; i < Q.length; i++) if (Q[i - 1][1] === -1 && Q[i][1] === 1 && !s.slice(Q[i - 1][0] + 1, Q[i][0]).trim()) { out.push(s.slice(a, Q[i][0]).trim()); a = Q[i][0]; st.split++ }
      out.push(s.slice(a).trim());
    }
    return out;
  }

  const bare = chs => chs.map(c => c.join("")).join("").replace(/\s+/g, "");
  function tidy(chapters) {
    const C = chapters.map(c => c.map(s => String(s).trim()).filter(Boolean)), P = pages(C);
    for (const p of [...P].reverse()) { const s = C[p.c][p.l]; C[p.c][p.l] = (s.slice(0, p.i) + s.slice(p.i + p.w)).replace(/ {2,}/g, " ").trim() }
    const mid = C.map(c => c.filter(Boolean)), run = mend => { const st = { split: 0, join: 0, pages: P.length }; return [mid.map(c => chapter(c, st, mend)), st] };
    let [out, st] = run(false); const talk = out.flat().filter(s => side(s, 0) === 1).length;
    // Chỉ nối dòng khi file hỏng thật. Nhiều light novel cố ý để "Tôi nói." ở dòng riêng, file như vậy không được đụng vào.
    const broken = P.length > 0 || (st.split >= 10 && st.split >= talk * .08); if (broken) [out, st] = run(true);
    return bare(mid) === bare(out) ? { chapters: out, ...st, broken } : { chapters, split: 0, join: 0, pages: 0, broken: false }; // chốt an toàn: lệch một chữ là trả lại nguyên bản
  }

  // Nội dung chưa phải tiếng Việt: gần như không có chữ cái riêng của tiếng Việt
  const VN = /[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/giu;
  function foreign(lines) { const t = lines.filter(s => s[0] !== "\u0000").join(" ").normalize("NFC").slice(0, 20000), n = (t.match(/\p{L}/gu) || []).length; return n >= 200 && (t.match(VN) || []).length / n < .04 }

  const api = { tidy, foreign };
  if (typeof window !== "undefined") window.KDOAN = api; else module.exports = api;
})();
