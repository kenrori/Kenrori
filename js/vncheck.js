/* Soát chính tả tiếng Việt, chạy ngay trong trình duyệt, không cần mạng.
   Kiểm tra từng tiếng theo luật ghép vần tiếng Việt (âm đầu + vần + thanh), luật c/k, g/gh, ng/ngh,
   chỗ đặt dấu thanh, danh sách lỗi hay gặp (có lẽ/có lẻ, suy nghĩ/suy nghỉ...), dấu câu và khoảng trắng.
   VNC.check(text, { ignore: Set, freq: Map, style: "old"|"new" }) trả về danh sách lỗi
   { s, e, w, k, m, f: [cách sửa], sure, id }  với s..e là vị trí trong text. */
(function () {
  "use strict";
  const TM = { "́": 1, "̀": 2, "̉": 3, "̃": 4, "̣": 5 }, TC = ["", "́", "̀", "̉", "̃", "̣"];
  const TN = ["ngang", "sắc", "huyền", "hỏi", "ngã", "nặng"];
  const VOW = new Set("aăâeêioôơuưy"), SHAPED = new Set("ăâêôơư");
  const ONS = ["ngh", "ng", "gh", "gi", "kh", "nh", "ph", "th", "tr", "ch", "qu", "b", "c", "d", "đ", "g", "h", "k", "l", "m", "n", "p", "r", "s", "t", "v", "x"];
  const RH = new Set((
    "a ai ao au ay am an ang anh ap at ac ach ăm ăn ăng ăp ăt ăc âm ân âng âp ât âc âu ây " +
    "e eo em en eng ep et ec ê êu êm ên êng ênh êp êt êch " +
    "i ia iu im in inh ip it ich iêu iêm iên iêng iêp iêt iêc " +
    "o oi om on ong op ot oc oa oai oao oay oam oan oang oanh oap oat oac oach oăm oăn oăng oăt oăc oe oeo oem oen oet ooc oong " +
    "ô ôi ôm ôn ông ôp ôt ôc ơ ơi ơm ơn ơp ơt " +
    "u ua ui um un ung up ut uc uân uâng uât uây uê uêch uênh uơ uy uya uyên uyêt uych uynh uyt uyu uôi uôm uôn uông uôt uôc " +
    "ư ưa ưi ưu ưm ưn ưng ưt ưc ươi ươu ươm ươn ương ươp ươt ươc " +
    "y ya yêu yêm yên yêng yêt ynh yt ych yu").split(" "));
  const STOP = /(p|t|c|ch)$/;
  // Lỗi hay gặp: dạng sai → dạng đúng (so khớp cả cụm, không phân biệt hoa thường)
  const CONF = [
    ["có lẻ", "có lẽ"], ["lẻ ra", "lẽ ra"], ["lẻ nào", "lẽ nào"], ["lẻ dĩ nhiên", "lẽ dĩ nhiên"], ["lẻ phải", "lẽ phải"], ["lý lẻ", "lý lẽ"], ["lí lẻ", "lí lẽ"],
    ["suy nghỉ", "suy nghĩ"], ["nghỉ ngợi", "nghĩ ngợi"], ["nghĩ ngơi", "nghỉ ngơi"], ["nghỉ rằng", "nghĩ rằng"], ["ngẩm nghĩ", "ngẫm nghĩ"], ["ý nghỉ", "ý nghĩ"], ["nghỉ thầm", "nghĩ thầm"],
    ["vẩn còn", "vẫn còn"], ["vẩn là", "vẫn là"], ["vẩn chưa", "vẫn chưa"], ["vẩn không", "vẫn không"], ["vẩn đang", "vẫn đang"], ["vẩn vậy", "vẫn vậy"],
    ["củng là", "cũng là"], ["củng không", "cũng không"], ["củng có", "cũng có"], ["củng được", "cũng được"], ["củng đã", "cũng đã"], ["củng sẽ", "cũng sẽ"], ["củng vậy", "cũng vậy"], ["củng chẳng", "cũng chẳng"],
    ["nhửng", "những"], ["mổi", "mỗi"], ["giửa", "giữa"], ["hảy", "hãy"], ["sẳn", "sẵn"], ["rỏ ràng", "rõ ràng"], ["bổng nhiên", "bỗng nhiên"], ["bổng dưng", "bỗng dưng"], ["dỉ nhiên", "dĩ nhiên"],
    ["sợ hải", "sợ hãi"], ["sửng sờ", "sững sờ"], ["sửng sốt", "sững sốt"], ["sỡ dĩ", "sở dĩ"], ["sỡ hữu", "sở hữu"], ["sở thích", "sở thích"], ["bở ngỡ", "bỡ ngỡ"], ["hảnh diện", "hãnh diện"], ["rãnh rỗi", "rảnh rỗi"], ["giản dị", "giản dị"],
    ["xử dụng", "sử dụng"], ["sử lý", "xử lý"], ["sử lí", "xử lí"], ["chuẩn đoán", "chẩn đoán"], ["sáng lạng", "xán lạn"], ["xán lạng", "xán lạn"], ["bổ xung", "bổ sung"], ["sắc xảo", "sắc sảo"], ["sơ xuất", "sơ suất"], ["suất sắc", "xuất sắc"], ["suất hiện", "xuất hiện"], ["suất phát", "xuất phát"],
    ["chăm xóc", "chăm sóc"], ["chau chuốt", "trau chuốt"], ["chân trọng", "trân trọng"], ["chìu mến", "trìu mến"], ["triều chuộng", "chiều chuộng"], ["dành dật", "giành giật"], ["giành dụm", "dành dụm"], ["tranh dành", "tranh giành"],
    ["lãng mạng", "lãng mạn"], ["giáo giục", "giáo dục"], ["giữ dội", "dữ dội"], ["dãy dụa", "giãy giụa"], ["giãy dụa", "giãy giụa"], ["sấu hổ", "xấu hổ"], ["súc động", "xúc động"], ["xâu sắc", "sâu sắc"], ["xuyên xuốt", "xuyên suốt"],
    ["sinh đẹp", "xinh đẹp"], ["sinh xắn", "xinh xắn"], ["xung sướng", "sung sướng"], ["sung quanh", "xung quanh"], ["xắp xếp", "sắp xếp"], ["sắp sếp", "sắp xếp"], ["xẵn sàng", "sẵn sàng"], ["sẳn sàng", "sẵn sàng"], ["xơ suất", "sơ suất"],
    ["chở thành", "trở thành"], ["trờ đợi", "chờ đợi"], ["chiến chường", "chiến trường"], ["chí nhớ", "trí nhớ"], ["chí tuệ", "trí tuệ"], ["trú ý", "chú ý"], ["chuyện cổ tích", "chuyện cổ tích"],
    ["dữ gìn", "giữ gìn"], ["giữ dìn", "giữ gìn"], ["dàng buộc", "ràng buộc"], ["gìm giữ", "kìm giữ"], ["giận giữ", "giận dữ"], ["dận dữ", "giận dữ"], ["rung động", "rung động"], ["dung động", "rung động"],
    ["nghành", "ngành"], ["ngỉ", "nghỉ"], ["ngĩ", "nghĩ"], ["học xinh", "học sinh"], ["xinh viên", "sinh viên"], ["giành cho", "dành cho"], ["dành chiến thắng", "giành chiến thắng"], ["dành lấy", "giành lấy"],
    ["mất ngủ", "mất ngủ"], ["chậm dãi", "chậm rãi"], ["dải rác", "rải rác"], ["dõ ràng", "rõ ràng"], ["dực rỡ", "rực rỡ"], ["dạng rỡ", "rạng rỡ"], ["rạng dỡ", "rạng rỡ"], ["giả vờ", "giả vờ"], ["dả vờ", "giả vờ"],
    ["lạnh lẻo", "lạnh lẽo"], ["mạnh mẻ", "mạnh mẽ"], ["vui vẽ", "vui vẻ"], ["sạch sẻ", "sạch sẽ"], ["rỏ rệt", "rõ rệt"], ["kỷ càng", "kỹ càng"], ["dể dàng", "dễ dàng"], ["dể thương", "dễ thương"], ["dể chịu", "dễ chịu"], ["khó chiụ", "khó chịu"],
    ["vội vả", "vội vã"], ["mải mãi", "mãi mãi"], ["mãi mê", "mải mê"], ["giản dỉ", "giản dị"], ["gượng gạo", "gượng gạo"], ["ngở ngàng", "ngỡ ngàng"], ["bở ngở", "bỡ ngỡ"], ["sửng người", "sững người"], ["đở", "đỡ"], ["nghiêm chỉnh", "nghiêm chỉnh"],
    ["dư dả", "dư dả"], ["giúp đở", "giúp đỡ"], ["đỡ đần", "đỡ đần"], ["lở dở", "lỡ dở"], ["lở lời", "lỡ lời"], ["lở tay", "lỡ tay"], ["lở như", "lỡ như"], ["lở mất", "lỡ mất"], ["lở hẹn", "lỡ hẹn"], ["bỏ lở", "bỏ lỡ"],
    ["chỉ trỏ", "chỉ trỏ"], ["ngẩn ngơ", "ngẩn ngơ"], ["ngẫn ngơ", "ngẩn ngơ"], ["ngơ ngẩn", "ngơ ngẩn"], ["thẩn thờ", "thẫn thờ"], ["hớt hãi", "hớt hải"], ["bủn rũn", "bủn rủn"], ["sửa soạn", "sửa soạn"], ["sữa soạn", "sửa soạn"], ["sữa chữa", "sửa chữa"],
    ["chửa bệnh", "chữa bệnh"], ["chửa trị", "chữa trị"], ["dữ liệu", "dữ liệu"], ["giấu diếm", "giấu giếm"], ["dấu diếm", "giấu giếm"], ["che dấu", "che giấu"], ["dấu đi", "giấu đi"], ["cất dấu", "cất giấu"], ["giấu hiệu", "dấu hiệu"]
  ].filter(([a, b]) => a !== b);
  const CONFR = CONF.map(([a, b]) => [a, b, new RegExp(`(?<![\\p{L}\\p{M}])${a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{M}])`, "giu")]);
  const FUNCW = "của|là|và|thì|mà|đã|sẽ|đang|những|các|được|bị|với|trong|rằng|nhưng|cho";

  const REPRE = new RegExp(`(?<![\\p{L}])(${FUNCW})(\\s+)\\1(?![\\p{L}])`, "giu");
  const lc = x => x.toLowerCase();
  const rx = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const caseLike = (src, out) => src === src.toUpperCase() && src.length > 1 && src !== src.toLowerCase() ? out.toUpperCase() : src[0] !== src[0].toLowerCase() ? out[0].toUpperCase() + out.slice(1) : out;

  // Tách một tiếng thành chữ cái (không dấu thanh) + thanh + vị trí đặt dấu
  function split(word) {
    const L = []; let tone = 0, pos = -1, bad = false;
    for (const ch of word.normalize("NFD")) {
      if (TM[ch]) { if (tone) bad = true; tone = TM[ch]; pos = L.length - 1; continue }
      if (/\p{M}/u.test(ch)) { if (!L.length) { bad = true; continue } L[L.length - 1] = (L[L.length - 1] + ch).normalize("NFC"); continue }
      L.push(ch);
    }
    return { L, tone, pos, bad };
  }
  const join = (L, tone, at) => L.map((c, i) => i === at && tone ? (c + TC[tone]).normalize("NFC") : c).join("");

  // Phân tích một tiếng viết thường. Trả về { ok, on, rh, v0, v1, err, fix }
  function parse(L) {
    const s = L.join(""); let on = "", rest = s;
    if (s.startsWith("gi")) { const r = s.slice(2); if (!r || !VOW.has(r[0])) { on = "g"; rest = "i" + r } else { on = "gi"; rest = r } }
    else if (s.startsWith("qu")) { on = "qu"; rest = s.slice(2); if (!rest || rest[0] === "u" || rest[0] === "o") return { ok: false } }
    else if (s[0] === "q") return { ok: false };
    else for (const o of ONS) if (s.startsWith(o)) { on = o; rest = s.slice(o.length); break }
    if (!rest || !VOW.has(rest[0])) return { ok: false };
    if (!RH.has(rest)) return { ok: false, on, rh: rest };
    const v0 = on.length; let v1 = v0; while (v1 < L.length && VOW.has(L[v1])) v1++;
    const r = { ok: true, on, rh: rest, v0, v1, coda: L.slice(v1).join("") };
    const f = rest[0], fe = "ieêy".includes(f), fe2 = "ieê".includes(f);
    if (on === "c" && fe) r.fix = ["k", "Trước i, e, ê, y phải viết k"];
    else if (on === "k" && !fe) r.fix = ["c", "Chỉ viết k trước i, e, ê, y"];
    else if (on === "g" && fe2 && !(s.startsWith("gi"))) r.fix = ["gh", "Trước i, e, ê phải viết gh"];
    else if (on === "gh" && !fe2) r.fix = ["g", "Chỉ viết gh trước i, e, ê"];
    else if (on === "ng" && fe2) r.fix = ["ngh", "Trước i, e, ê phải viết ngh"];
    else if (on === "ngh" && !fe2) r.fix = ["ng", "Chỉ viết ngh trước i, e, ê"];
    return r;
  }
  // Chỗ đặt dấu thanh hợp lệ: { old, new }
  function tonePos(L, p) {
    const a = p.v0, b = p.v1, n = b - a; if (n <= 1) return { old: a, new: a };
    const V = L.slice(a, b); let sh = -1; V.forEach((c, i) => { if (SHAPED.has(c)) sh = i });
    if (sh >= 0) return { old: a + sh, new: a + sh };
    if (p.coda) return { old: b - 1, new: b - 1 };
    if (n === 2) { const pr = V.join(""); return ["oa", "oe", "uy"].includes(pr) ? { old: a, new: a + 1 } : { old: a, new: a } }
    return { old: a + 1, new: a + 1 };
  }
  const isVi = w => /[đăâêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/i.test(w.normalize("NFC"));

  // Kiểm tra một tiếng. Trả về null nếu đúng.
  function word(w, o) {
    const low = lc(w.normalize("NFC")); if (!isVi(low)) return null;
    const S = split(low);
    if (S.bad || /[fjwz0-9]/.test(low)) return { m: "Không phải tiếng Việt hợp lệ, có thể gõ thừa chữ", f: sugg(S, o) };
    const p = parse(S.L);
    if (!p.ok) return { m: "Viết sai vần hoặc gõ nhầm chữ", f: sugg(S, o) };
    if (p.fix) { const nw = p.fix[0] + S.L.join("").slice(p.on.length); const S2 = split(nw); const p2 = parse(S2.L); const tp = p2.ok ? tonePos(S2.L, p2)[o.style] : -1; return { m: p.fix[1], f: [caseLike(w, join(S2.L, S.tone, tp))], sure: true } }
    if (STOP.test(p.coda) && S.tone !== 1 && S.tone !== 5) { const tp = tonePos(S.L, p)[o.style]; return { m: `Vần tận cùng bằng ${p.coda} chỉ đi với dấu sắc hoặc nặng, không đi với dấu ${TN[S.tone]}`, f: ((c => rank(c, o).length ? rank(c, o) : c)([1, 5].map(t => join(S.L, t, tp)))).map(x => caseLike(w, x)) } }
    if (S.tone) {
      const tp = tonePos(S.L, p);
      if (S.pos !== tp.old && S.pos !== tp.new) return { m: "Đặt dấu thanh sai chỗ", f: [caseLike(w, join(S.L, S.tone, tp[o.style]))], sure: true, k: "dau" };
      if (tp.old !== tp.new) { const st = S.pos === tp.old ? "old" : "new"; return { style: st, alt: caseLike(w, join(S.L, S.tone, st === "old" ? tp.new : tp.old)) } }
    }
    return null;
  }
  // Gợi ý: sửa một chỗ (dấu thanh, chữ hay nhầm, bỏ một chữ), chỉ giữ từ đã xuất hiện trong văn bản
  const SWAP = { a: "ăâ", ă: "aâ", â: "aă", e: "ê", ê: "e", o: "ôơ", ô: "oơ", ơ: "oô", u: "ư", ư: "u", i: "y", y: "i", d: "đ", đ: "d", s: "x", x: "s", n: "m", m: "n", c: "t", t: "c" };
  function sugg(S, o) {
    const L = S.L.filter(c => /\p{L}/u.test(c) && !/[fjwz0-9]/.test(c)), C = new Set();
    const add = (L2, tone) => { const p = parse(L2); if (!p.ok || p.fix) return; const tp = tonePos(L2, p); if (STOP.test(p.coda) && tone !== 1 && tone !== 5) return; C.add(join(L2, tone, tp[o.style])); if (tp.old !== tp.new) C.add(join(L2, tone, tp[o.style === "old" ? "new" : "old"])) };
    const tones = [S.tone, 0, 1, 2, 3, 4, 5];
    for (const t of tones) add(L, t);
    for (let i = 0; i < L.length; i++) {
      for (const r of SWAP[L[i]] || "") { const L2 = [...L]; L2[i] = r; for (const t of tones) add(L2, t) }
      const L3 = [...L]; L3.splice(i, 1); for (const t of tones) add(L3, t);
      if (i < L.length - 1) { const L4 = [...L];[L4[i], L4[i + 1]] = [L4[i + 1], L4[i]]; add(L4, S.tone) }
    }
    return rank([...C], o).slice(0, 4);
  }
  const rank = (C, o) => { const F = o.freq || new Map(); return C.filter(x => (F.get(x) || 0) > 0).sort((a, b) => (F.get(b) || 0) - (F.get(a) || 0)) };

  const WRE = /[\p{L}\p{M}]+/gu;
  function freqOf(text, F = new Map()) { for (const m of text.normalize("NFC").matchAll(WRE)) { const w = lc(m[0]); F.set(w, (F.get(w) || 0) + 1) } return F }

  // Kiểu bỏ dấu đang dùng nhiều hơn trong văn bản: cũ (hòa, thủy) hay mới (hoà, thuỷ)
  function styleOf(text) {
    let o = 0, n = 0; for (const m of text.normalize("NFC").matchAll(/(?<![\p{L}])[\p{L}]*(?:ò|ó|ỏ|õ|ọ|ù|ú|ủ|ũ|ụ)(?:a|e|y)(?![\p{L}])|(?<![\p{L}])[\p{L}]*(?:o|u)(?:à|á|ả|ã|ạ|è|é|ẻ|ẽ|ẹ|ỳ|ý|ỷ|ỹ|ỵ)(?![\p{L}])/giu)) { const w = lc(m[0]); if (/(?:ò|ó|ỏ|õ|ọ|ù|ú|ủ|ũ|ụ)(?:a|e|y)$/.test(w)) o++; else n++ }
    return { old: o, new: n, main: n > o ? "new" : "old" };
  }

  function check(text, opt = {}) {
    const out = [], ign = opt.ignore || new Set();
    if (text !== text.normalize("NFC") || /[​-‍⁠﻿­]/.test(text)) return [{ s: 0, e: 0, w: "", k: "cau", m: "Văn bản có chữ bị tách dấu hoặc ký tự vô hình (thường do chép từ PDF, Word). Bấm Sửa để gộp lại, rồi soát tiếp.", f: ["(nfc)"], sure: true, id: "nfc" }];
    const F = opt.freq || freqOf(text), st = styleOf(text), style = opt.style || st.main, o = { freq: F, style }, cache = new Map();
    const lines = []; { let at = 0; for (const l of text.split("\n")) { lines.push([at, l]); at += l.length + 1 } }
    const push = x => { if (!ign.has(x.id)) out.push(x) };
    const styleHits = [];
    for (const [at, l] of lines) {
      if (/^\s*\[img:[^\]]*\]\s*$/i.test(l) || !l.trim()) continue;
      // 1. từng tiếng
      for (const m of l.matchAll(WRE)) {
        const w = m[0], s = at + m.index; if (/^\p{Lu}/u.test(w) && !isVi(w)) continue;
        if (l[m.index - 1] === "/" || l[m.index - 1] === "@" || /https?:|www\./i.test(l.slice(Math.max(0, m.index - 12), m.index))) continue;
        const key = lc(w); let r = cache.get(key); if (r === undefined) { r = word(w, o); cache.set(key, r) }
        if (!r) continue;
        if (r.style) { styleHits.push({ s, e: s + w.length, w, st: r.style, alt: caseLike(w, r.alt) }); continue }
        const f = r.f.map(x => caseLike(w, lc(x)));
        push({ s, e: s + w.length, w, k: r.k || "sai", m: r.m, f, sure: !!r.sure && f.length === 1, id: "w:" + key });
      }
      // 2. lỗi hay gặp
      const ll = lc(l);
      for (const [a, b, re] of CONFR) {
        if (!ll.includes(a)) continue;
        for (const m of l.matchAll(re)) { const s = at + m.index; if (out.some(x => x.s >= s && x.e <= s + m[0].length && x.k === "sai" && x.sure)) continue; push({ s, e: s + m[0].length, w: m[0], k: "sai", m: `Viết đúng là "${b}"`, f: [caseLike(m[0], b)], sure: true, id: "c:" + a }) }
      }
      // 3. dấu câu, khoảng trắng
      const P = (re, k, m, fix, sure = true, id) => { for (const x of l.matchAll(re)) { const s = at + x.index, f = typeof fix === "function" ? fix(x) : fix; if (f === null) continue; push({ s, e: s + x[0].length, w: x[0], k, m, f: [f], sure, id: id || "p:" + m }) } };
      P(/(?<=\S) +(?=[,.!?;:](?!\.)(?:\s|$|["”’)]))/g, "cau", "Thừa khoảng trắng trước dấu câu", "");
      P(/(?<=\S) {2,}(?=\S)/g, "cau", "Thừa khoảng trắng", " ");
      P(/^ +| +$/g, "cau", "Khoảng trắng thừa ở đầu hoặc cuối dòng", "");
      P(/[,;!?](?=[\p{L}])/gu, "cau", "Thiếu khoảng trắng sau dấu câu", x => x[0] + " ");
      P(/(?<=\p{Ll}{2})\.(?=\p{Lu}\p{Ll})/gu, "cau", "Thiếu khoảng trắng sau dấu chấm", ". ");
      P(/(?<![.…])([.!?])( +)(\p{Ll})/gu, "cau", "Sau dấu chấm câu nên viết hoa", x => { const pre = l.slice(0, x.index).match(/(\p{L}+)$/u); if (pre && pre[1].length <= 2 && x[1] === ".") return null; return x[1] + x[2] + x[3].toUpperCase() });
      P(REPRE, "khac", "Lặp từ", x => x[1], true, "rep");
      // 4. ngoặc kép lẻ, chữ Nhật/Trung còn sót
      const q1 = (l.match(/“/g) || []).length, q2 = (l.match(/”/g) || []).length, q0 = (l.match(/"/g) || []).length;
      if (q1 !== q2 || q0 % 2) push({ s: at, e: at + l.length, w: l, k: "khac", m: "Ngoặc kép không khớp (mở mà không đóng, hoặc ngược lại)", f: [], sure: false, id: "q@" + at, line: true });
      for (const x of l.matchAll(/[぀-ヿ㐀-鿿가-힯]+/g)) push({ s: at + x.index, e: at + x.index + x[0].length, w: x[0], k: "khac", m: "Còn sót chữ Nhật, Trung hoặc Hàn", f: [], sure: false, id: "cjk:" + x[0] });
    }
    // 5. kiểu bỏ dấu không đồng nhất (hòa / hoà)
    if (st.old && st.new) { const minor = style === "old" ? "new" : "old"; for (const h of styleHits) if (h.st === minor) push({ s: h.s, e: h.e, w: h.w, k: "dau", m: style === "old" ? `Văn bản chủ yếu bỏ dấu kiểu cũ (hòa, thủy). Nên viết "${h.alt}" cho đồng nhất` : `Văn bản chủ yếu bỏ dấu kiểu mới (hoà, thuỷ). Nên viết "${h.alt}" cho đồng nhất`, f: [h.alt], sure: false, id: "st:" + lc(h.w) }) }
    out.sort((a, b) => a.s - b.s || b.e - a.e);
    // bỏ lỗi trùng đúng một chỗ (các lỗi chồng lên nhau vẫn giữ, khi sửa hàng loạt chỉ sửa một, soát lại sẽ thấy cái còn lại)
    const res = []; for (const x of out) { if (res.some(p => p.s === x.s && p.e === x.e)) continue; res.push(x) }
    return res;
  }
  // Áp một lỗi vào văn bản
  const apply = (text, x, f) => f === "(nfc)" ? text.normalize("NFC").replace(/[​-‍⁠﻿­]/g, "") : text.slice(0, x.s) + f + text.slice(x.e);
  // Áp nhiều lỗi cùng lúc (từ cuối lên để không lệch vị trí)
  function applyAll(text, L) { const S = [...L].sort((a, b) => b.s - a.s); let last = Infinity; for (const x of S) { if (x.e > last || !x.f.length) continue; if (x.f[0] === "(nfc)") return apply(text, x, "(nfc)"); text = apply(text, x, x.f[0]); last = x.s } return text }

  // Gói lời nhắc soát lỗi bằng AI và đọc kết quả
  const aiPrompt = t => `Bạn là biên tập viên tiếng Việt. Soát lỗi CHÍNH TẢ trong đoạn truyện dịch dưới đây: sai dấu hỏi/ngã, sai phụ âm (s/x, ch/tr, d/gi/r, l/n), viết sai từ, gõ thiếu hoặc thừa chữ, dùng nhầm từ gần âm (dành/giành, sắc/sắt, xử/sử...).
KHÔNG sửa văn phong, KHÔNG đổi cách xưng hô, KHÔNG đổi tên riêng, KHÔNG sửa dấu câu, KHÔNG viết lại câu.
Mỗi lỗi một dòng, đúng dạng:
cụm sai => cụm đúng | lý do ngắn
Cụm sai phải chép NGUYÊN VĂN từ văn bản, gồm 2 đến 4 chữ để tìm được vị trí. Nếu không có lỗi, chỉ trả lời: KHÔNG CÓ LỖI

Văn bản:
${t}`;
  function aiParse(reply, text, base = 0) {
    const out = [];
    for (const l of String(reply).split("\n")) {
      const m = /^\s*(?:[-*\d.)]+\s*)?["“]?(.+?)["”]?\s*=>\s*["“]?(.+?)["”]?\s*(?:\|\s*(.*))?$/.exec(l); if (!m) continue;
      const a = m[1].trim().normalize("NFC"), b = m[2].trim().normalize("NFC"); if (!a || a === b || a.length > 80) continue;
      const lt = text.toLowerCase(), la = a.toLowerCase(); let i = -1; while ((i = lt.indexOf(la, i + 1)) >= 0) { const w = text.slice(i, i + a.length); out.push({ s: base + i, e: base + i + a.length, w, k: "ai", m: (m[3] || "AI đề xuất sửa").trim(), f: [caseLike(w, b)], sure: false, id: "ai:" + la }) }
    }
    return out;
  }
  window.VNC = { check, apply, applyAll, freqOf, styleOf, word: (w, o = {}) => word(w, { style: "old", ...o }), aiPrompt, aiParse, isVi };
})();
