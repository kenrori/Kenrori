/* Kiểm tra cấu trúc danh sách nhập: chỉ cảnh báo, không tự đổi tên/chia nội dung. */
(function (root) {
  "use strict";
  const numberOf = t => {
    const m = /^(?:chương|chapter|chap\.?|hồi)\s+(\d+)(?![\d\p{L}]|[.,]\d)/iu.exec(String(t || "").trim().normalize("NFC"));
    if (!m) return null;
    const n = Number(m[1]);
    return Number.isSafeInteger(n) && n > 0 ? n : null;
  };
  const median = a => {
    const b = [...a].sort((x, y) => x - y), i = Math.floor(b.length / 2);
    return b.length % 2 ? b[i] : (b[i - 1] + b[i]) / 2;
  };
  function audit(items) {
    const groups = new Map(), rows = items.map(() => []), messages = [];
    const add = (i, msg) => { if (!rows[i].includes(msg)) rows[i].push(msg); };
    items.forEach((x, i) => {
      if (x.cov || x.type !== "text") return;
      const n = numberOf(x.t);
      if (n === null) return;
      const vol = String(x.vol || "").trim().normalize("NFC").toLocaleLowerCase("vi");
      if (!groups.has(vol)) groups.set(vol, { label: String(x.vol || "").trim() || "Chưa gán tập", list: [] });
      groups.get(vol).list.push({ i, n, w: Number(x.w) || 0 });
    });
    for (const { label, list } of groups.values()) {
      const byNo = new Map(), gaps = [];
      for (const p of list) {
        if (!byNo.has(p.n)) byNo.set(p.n, []);
        byNo.get(p.n).push(p.i);
      }
      const ns = [...byNo.keys()].sort((a, b) => a - b);
      for (let j = 1; j < ns.length; j++) {
        if (ns[j] - ns[j - 1] <= 1) continue;
        const a = ns[j - 1] + 1, b = ns[j] - 1, range = a === b ? String(a) : a + "–" + b;
        gaps.push(range);
        for (const i of byNo.get(ns[j - 1])) add(i, "Thiếu số tiếp theo: " + range);
      }
      const dups = [...byNo].filter(([, ix]) => ix.length > 1);
      for (const [n, ix] of dups) for (const i of ix) add(i, "Trùng số chương " + n);
      let disorder = 0, long = 0;
      for (let j = 0; j < list.length; j++) {
        const p = list[j];
        if (j && p.n < list[j - 1].n) { disorder++; add(p.i, "Số chương giảm so với mục trước"); }
        const neighbours = list.slice(Math.max(0, j - 2), j + 3).filter(x => x !== p && x.w > 0).map(x => x.w);
        if (neighbours.length >= 2) {
          const normal = median(neighbours);
          if (p.w >= 3000 && p.w >= normal * 1.8) { long++; add(p.i, "Dài bất thường, có thể gộp nhiều chương"); }
        }
      }
      const brief = a => a.slice(0, 12).join(", ") + (a.length > 12 ? "…" : "");
      const notes = [gaps.length && "thiếu số " + brief(gaps), dups.length && "trùng số " + brief(dups.map(([n]) => n)), disorder && disorder + " mục giảm số", long && long + " chương dài bất thường"].filter(Boolean);
      if (notes.length) messages.push(label + ": " + notes.join("; "));
    }
    return { rows, messages };
  }
  // Con trỏ ở đầu một đoạn (hoặc dòng trống ngay trước đoạn), không cắt giữa câu.
  function splitIndex(body, pos) {
    if (!Number.isSafeInteger(pos) || pos < 0) return -1;
    let start = 0;
    for (let i = 0; i < body.length; i++) {
      if (i && pos >= start - 1 && pos <= start) return i;
      start += body[i].length + 2;
    }
    return -1;
  }
  const canSplit = x => !!x && x.type === "text" && !x.cov && !x.manual && !x.resume26 && !x.externalLocked && !x.orig && !x.tr && !x.trp && !x.imgs?.length && x.body?.length > 1 && x.body.every(p => p && !p.includes("\n") && p[0] !== "\u0000");
  function split(x, index, title) {
    title = String(title || "").trim();
    if (!canSplit(x) || !Number.isSafeInteger(index) || index < 1 || index >= x.body.length || !title || title.length > 200) return null;
    const left = x.body.slice(0, index), right = x.body.slice(index), words = b => b.join(" ").trim().split(/\s+/).filter(Boolean).length;
    const first = { ...x, body: left, w: words(left), ed: 1 };
    delete first.vc;
    const second = { t: title, vol: x.vol || "", body: right, imgs: [], w: words(right), type: "text", on: x.on, titleDone: true, ed: 1 };
    return [first, second];
  }
  const api = { numberOf, audit, splitIndex, canSplit, split };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.KImportAudit = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
