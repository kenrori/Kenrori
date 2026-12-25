/* Kenrori: phần tính toán nặng của công cụ Chèn chữ vào ảnh, chạy ở luồng riêng để trang không bị đứng.
   - va: vá vùng đã tô. "min" loang màu từ mép vào (hợp nền mờ, trơn), "net" chép các mảng giống nhất ở xung quanh (hợp nền có nét vẽ).
   - khop: tìm cỡ và vị trí đặt ảnh thứ hai chồng khít lên ảnh đang sửa, kèm chỉnh màu cho giống.
   Không dùng AI, không gửi gì lên mạng. */
"use strict";
let seed = 7; const rnd = () => ((seed = Math.imul(seed ^ seed >>> 15, 1 | seed) + 0x6D2B79F5 | 0) >>> 0) / 4294967296;

/* ---------- Vùng cần vá ---------- */
// Chỉ lấy phần có màu giống màu chữ trong vùng tô, rồi nới ra để ăn hết viền và quầng sáng
function narrow(px, mask, W, H, c, tol, grow, lan, had) {
  const hit = had || new Uint8Array(W * H), t2 = tol * tol * 3;
  if (!had) for (let i = 0, j = 0; i < hit.length; i++, j += 4) if (mask[i]) { const a = px[j] - c[0], b = px[j + 1] - c[1], d = px[j + 2] - c[2]; if (a * a + b * b + d * d <= t2) hit[i] = 1 }
  // khoảng cách tới điểm chữ gần nhất (hai lượt quét), chỉ giữ phần nằm trong vùng tô
  const D = new Float32Array(W * H).fill(1e9), q = Math.SQRT2;
  for (let i = 0; i < D.length; i++) if (hit[i]) D[i] = 0;
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { if (x) D[i] = Math.min(D[i], D[i - 1] + 1); if (y) { D[i] = Math.min(D[i], D[i - W] + 1); if (x) D[i] = Math.min(D[i], D[i - W - 1] + q); if (x < W - 1) D[i] = Math.min(D[i], D[i - W + 1] + q) } }
  for (let y = H - 1, i = W * H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--, i--) { if (x < W - 1) D[i] = Math.min(D[i], D[i + 1] + 1); if (y < H - 1) { D[i] = Math.min(D[i], D[i + W] + 1); if (x < W - 1) D[i] = Math.min(D[i], D[i + W + 1] + q); if (x) D[i] = Math.min(D[i], D[i + W - 1] + q) } }
  let n = 0; if (lan && spill(px, mask, W, H, c, hit, D)) return narrow(px, mask, W, H, c, tol, grow, false, hit);
  for (let i = 0; i < D.length; i++) { hit[i] = mask[i] && D[i] <= grow ? 1 : 0; n += hit[i] } return n ? hit : null;
}

// Chữ ánh bạc, chữ đổi màu: từ chỗ chắc chắn là chữ, lan sang điểm kề có màu đổi từ từ, ít rực như màu chữ và giống chữ hơn giống nền
function spill(px, mask, W, H, c, hit, D) {
  let n = 0, k = 0; const s = [0, 0, 0]; for (let i = 0; i < D.length; i++) { if (hit[i]) n++; else if (mask[i] && D[i] > 5) { k++; for (let z = 0; z < 3; z++) s[z] += px[i * 4 + z] } } if (!n || k < 40) return false;
  const bg = s.map(v => v / k), sat = (a, b, d) => Math.max(a, b, d) - Math.min(a, b, d), sc = sat(...c); if (Math.abs(sat(...bg) - sc) < 50) return false; // nền cũng xám như chữ: không đủ chắc để lan
  const Q = []; for (let i = 0; i < hit.length; i++) if (hit[i]) Q.push(i); const n0 = Q.length;
  while (Q.length) { const i = Q.pop(), x = i % W, j = i * 4; for (const t of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) { if (t < 0 || t >= hit.length || hit[t] || !mask[t]) continue; const u = t * 4, r = px[u], g = px[u + 1], b = px[u + 2]; if (Math.max(Math.abs(r - px[j]), Math.abs(g - px[j + 1]), Math.abs(b - px[j + 2])) > 22 || Math.abs(sat(r, g, b) - sc) > 38) continue; const dc = (r - c[0]) ** 2 + (g - c[1]) ** 2 + (b - c[2]) ** 2, db = (r - bg[0]) ** 2 + (g - bg[1]) ** 2 + (b - bg[2]) ** 2; if (dc < db) { hit[t] = 1; n++; Q.push(t) } } }
  return n > n0;
}

// Điểm sát chỗ vá mà giống màu chữ hơn giống nền (đầu chữ khác, viền vàng, đốm sáng): không lấy màu của nó để loang, kẻo nền bị ố. Trả về chỗ trống tính cả các điểm đó
function stray(px, M, W, H, c) {
  const N = grow(M, W, H, 10), S = [[], [], []]; for (let i = 0; i < M.length; i++) if (N[i] && !M[i]) for (let z = 0; z < 3; z++) S[z].push(px[i * 4 + z]); if (S[0].length < 60) return null; const bg = S.map(a => a.sort((x, y) => x - y)[a.length >> 1]), Z = Uint8Array.from(M); let k = 0;
  for (let i = 0; i < M.length; i++) if (N[i] && !M[i]) { const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2]; if ((r - c[0]) ** 2 + (g - c[1]) ** 2 + (b - c[2]) ** 2 < (r - bg[0]) ** 2 + (g - bg[1]) ** 2 + (b - bg[2]) ** 2) { Z[i] = 1; k++ } }
  return k && k < S[0].length * .45 ? grow1(Z, M, N, W, H) : null;
}
// Quanh nét chữ phần lớn là một màu rực: đó là quầng sáng, loang màu cho mịn chứ không chép mảng tranh ở nơi khác vào
function halo(px, M, W, H) {
  const N = grow(M, W, H, 6), I = []; for (let i = 0; i < M.length; i++) if (N[i] && !M[i]) I.push(i * 4); if (I.length < 60) return false; const m = [0, 1, 2].map(z => { const a = I.map(j => px[j + z]).sort((x, y) => x - y); return a[a.length >> 1] });
  let k = 0; for (const j of I) if (Math.hypot(px[j] - m[0], px[j + 1] - m[1], px[j + 2] - m[2]) < 70) k++; return Math.max(...m) - Math.min(...m) > 100 && k > I.length * .75;
}
// Nới thêm một điểm để bỏ cả phần nhòe ở mép
function grow1(Z, M, N, W, H) { const O = grow(Z, W, H, 1); for (let i = 0; i < O.length; i++) if (!N[i] && !M[i]) O[i] = 0; return O }

/* ---------- Loang màu ---------- */
// F: ảnh RGB dạng số thực, M: 1 là chỗ trống. Thu nhỏ dần cho tới khi hết chỗ trống rồi phóng ngược lên, mỗi tầng làm mượt vài lượt
function smooth(F, M, W, H) {
  let any = false, all = true; for (let i = 0; i < M.length; i++) if (M[i]) any = true; else all = false; if (!any || all) return;
  if (W < 3 || H < 3) { const A = [0, 0, 0]; let n = 0; for (let i = 0; i < M.length; i++) if (!M[i]) { n++; for (let c = 0; c < 3; c++) A[c] += F[i * 3 + c] } for (let i = 0; i < M.length; i++) if (M[i]) for (let c = 0; c < 3; c++) F[i * 3 + c] = A[c] / n; return }
  const w = W + 1 >> 1, h = H + 1 >> 1, f = new Float32Array(w * h * 3), m = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let n = 0, r = 0, g = 0, b = 0; for (let v = 0; v < 2; v++) for (let u = 0; u < 2; u++) { const X = x * 2 + u, Y = y * 2 + v; if (X >= W || Y >= H) continue; const i = Y * W + X; if (!M[i]) { n++; r += F[i * 3]; g += F[i * 3 + 1]; b += F[i * 3 + 2] } } const k = y * w + x; if (n) { f[k * 3] = r / n; f[k * 3 + 1] = g / n; f[k * 3 + 2] = b / n } else m[k] = 1 }
  smooth(f, m, w, h);
  const L = []; for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) if (M[i]) { L.push(i); const fx = Math.max(0, Math.min(w - 1, (x - .5) / 2)), fy = Math.max(0, Math.min(h - 1, (y - .5) / 2)), x0 = fx | 0, y0 = fy | 0, x1 = Math.min(w - 1, x0 + 1), y1 = Math.min(h - 1, y0 + 1), a = fx - x0, b = fy - y0; for (let c = 0; c < 3; c++) F[i * 3 + c] = (f[(y0 * w + x0) * 3 + c] * (1 - a) + f[(y0 * w + x1) * 3 + c] * a) * (1 - b) + (f[(y1 * w + x0) * 3 + c] * (1 - a) + f[(y1 * w + x1) * 3 + c] * a) * b }
  for (let t = 0; t < 12; t++) for (let k = 0; k < L.length; k++) { const i = L[t & 1 ? L.length - 1 - k : k], x = i % W, y = (i - x) / W; for (let c = 0; c < 3; c++) { let s = 0, n = 0; if (x) { s += F[(i - 1) * 3 + c]; n++ } if (x < W - 1) { s += F[(i + 1) * 3 + c]; n++ } if (y) { s += F[(i - W) * 3 + c]; n++ } if (y < H - 1) { s += F[(i + W) * 3 + c]; n++ } F[i * 3 + c] = s / n } }
}
// Độ gai của nền ngay quanh chỗ trống: chênh lệch giữa mỗi điểm và trung bình bốn điểm cạnh
function rough(F, M, W, H, R) {
  const near = grow(M, W, H, R); let s = 0, n = 0; const V = [];
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (!near[i] || M[i] || M[i - 1] || M[i + 1] || M[i - W] || M[i + W]) continue; const g = k => F[k * 3] * .3 + F[k * 3 + 1] * .59 + F[k * 3 + 2] * .11, d = g(i) - (g(i - 1) + g(i + 1) + g(i - W) + g(i + W)) / 4; s += d * d; n++; if (n % 5 === 0) V.push(Math.abs(d)) }
  V.sort((a, b) => a - b); return { rms: Math.sqrt(s / Math.max(1, n)), med: V.length ? V[V.length >> 1] : 0 };
}
function grow(M, W, H, r) { // nới vùng theo hình vuông, hai lượt
  const A = new Uint8Array(W * H), B = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0, n = -1e9; x < W; x++) { if (M[y * W + x]) n = x; if (x - n <= r) A[y * W + x] = 1 } for (let y = 0; y < H; y++) for (let x = W - 1, n = 1e9; x >= 0; x--) { if (M[y * W + x]) n = x; if (n - x <= r) A[y * W + x] = 1 }
  for (let x = 0; x < W; x++) { for (let y = 0, n = -1e9; y < H; y++) { if (A[y * W + x]) n = y; if (y - n <= r) B[y * W + x] = 1 } for (let y = H - 1, n = 1e9; y >= 0; y--) { if (A[y * W + x]) n = y; if (n - y <= r) B[y * W + x] = 1 } }
  return B;
}

/* ---------- Chép mảng giống nhất (PatchMatch nhiều tầng) ---------- */
const PR = 3; // mảng 7 x 7
function half(F, M, W, H) {
  const w = W >> 1, h = H >> 1, f = new Float32Array(w * h * 3), m = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let n = 0, r = 0, g = 0, b = 0, hole = 0; for (let v = 0; v < 2; v++) for (let u = 0; u < 2; u++) { const i = (y * 2 + v) * W + x * 2 + u; if (M[i]) hole++; else { n++; r += F[i * 3]; g += F[i * 3 + 1]; b += F[i * 3 + 2] } } const k = y * w + x; if (n) { f[k * 3] = r / n; f[k * 3 + 1] = g / n; f[k * 3 + 2] = b / n } if (hole === 4) m[k] = 1 } // còn một điểm thật là còn dùng được, nhờ vậy nét vẽ giữa các chữ không bị mất ở cỡ nhỏ
  return { F: f, M: m, W: w, H: h };
}
// V0: chỗ không nên chép (chữ còn lại ở ngoài vùng tô), kẻo vá xong lại mọc ra chữ
function synth(F0, M0, W0, H0, say, V0) {
  const P = [{ F: F0, M: M0, V: V0, W: W0, H: H0 }], halfV = p => { if (!p.V) return null; const w = p.W >> 1, h = p.H >> 1, v = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * 2 * p.W + x * 2; v[y * w + x] = p.V[i] | p.V[i + 1] | p.V[i + p.W] | p.V[i + p.W + 1] } return v }; let thick = () => { const p = P[P.length - 1]; let best = 0; const D = new Uint16Array(p.W * p.H); for (let y = 0, i = 0; y < p.H; y++) for (let x = 0; x < p.W; x++, i++) if (p.M[i]) { D[i] = Math.min(x ? D[i - 1] : 0, y ? D[i - p.W] : 0, x && y ? D[i - p.W - 1] : 0) + 1; if (D[i] > best) best = D[i] } return best };
  while (P.length < 7 && Math.min(P[P.length - 1].W, P[P.length - 1].H) >= 48 && thick() > 4) { const p = P[P.length - 1]; P.push({ ...half(p.F, p.M, p.W, p.H), V: halfV(p) }) }
  let N = null, ok = true;
  for (let l = P.length - 1; l >= 0; l--) {
    const { F, M, V, W, H } = P[l], T = grow(M, W, H, PR), src = new Uint8Array(W * H), S = [], Q = [], N0 = V && grow(V, W, H, PR);
    for (let y = PR; y < H - PR; y++) for (let x = PR; x < W - PR; x++) { const i = y * W + x; if (T[i]) Q.push(i); else if (!N0?.[i]) { src[i] = 1; S.push(i) } }
    if (S.length < 400 && N0) for (let y = PR; y < H - PR; y++) for (let x = PR; x < W - PR; x++) { const i = y * W + x; if (!T[i] && !src[i]) { src[i] = 1; S.push(i) } }
    if (S.length < 60) { if (l === P.length - 1) { ok = false; continue } break }
    const nn = new Int32Array(W * H).fill(-1), cost = new Float32Array(W * H);
    if (!N || !ok) { smooth(F, M, W, H); ok = true; for (const i of Q) nn[i] = S[rnd() * S.length | 0] }
    else { const p = P[l + 1]; for (const i of Q) { const x = i % W, y = i / W | 0, px = Math.min(p.W - 1, x >> 1), py = Math.min(p.H - 1, y >> 1), c = N[py * p.W + px]; let s = -1; if (c >= 0) { const sx = (c % p.W) * 2 + (x & 1), sy = (c / p.W | 0) * 2 + (y & 1), k = sy * W + sx; if (sx < W && sy < H && src[k]) s = k } nn[i] = s >= 0 ? s : S[rnd() * S.length | 0] } vote(F, M, W, H, Q, nn, null) }
    const dist = (a, b, cap) => { let s = 0; for (let v = -PR; v <= PR; v++) { let i = (a + v * W - PR) * 3, j = (b + v * W - PR) * 3; for (let u = 0; u < 21; u++, i++, j++) { const d = F[i] - F[j]; s += d * d } if (s > cap) return s } return s };
    // tầng lớn quá thì dò ít lượt hơn, vì vị trí đã được tầng nhỏ tìm sẵn
    const big = Q.length, em = big > 260000 ? 1 : big > 90000 ? 2 : l === 0 ? 3 : 5, pm = big > 90000 ? 1 : 2, far = big > 260000 ? 8 : Math.max(W, H);
    for (let e = 0; e < em; e++) {
      for (const i of Q) cost[i] = dist(i, nn[i], 1e12);
      for (let t = 0; t < pm; t++) {
        const fw = (t + e) % 2 === 0, d = fw ? 1 : -1;
        for (let k = 0; k < Q.length; k++) {
          const i = Q[fw ? k : Q.length - 1 - k]; let b = nn[i], c = cost[i]; const near = [i - d, i - d * W], step = [d, d * W];
          for (let z = 0; z < 2; z++) { const q = near[z]; if (nn[q] >= 0) { const s = nn[q] + step[z]; if (s >= 0 && s < src.length && src[s] && s !== b) { const v = dist(i, s, c); if (v < c) { c = v; b = s } } } }
          const bx = b % W, by = b / W | 0;
          for (let r = far; r >= 1; r >>= 1) { const x = bx + ((rnd() * 2 - 1) * r | 0), y = by + ((rnd() * 2 - 1) * r | 0); if (x < PR || y < PR || x >= W - PR || y >= H - PR) continue; const s = y * W + x; if (!src[s]) continue; const v = dist(i, s, c); if (v < c) { c = v; b = s } }
          nn[i] = b; cost[i] = c;
        }
      }
      vote(F, M, W, H, Q, nn, cost); say((P.length - 1 - l + (e + 1) / em) / P.length);
    }
    N = nn;
  }
  return N !== null;
}
// Mỗi điểm trống lấy trung bình có trọng số của các mảng phủ lên nó, mảng khớp hơn thì nặng hơn
function vote(F, M, W, H, Q, nn, cost) {
  const A = new Float32Array(W * H * 3), K = new Float32Array(W * H); let sg = 1;
  if (cost) { const v = []; for (let k = 0; k < Q.length; k += Math.max(1, Q.length / 2000 | 0)) v.push(cost[Q[k]]); v.sort((a, b) => a - b); sg = Math.max(30, v[v.length * .75 | 0] || 1) }
  for (const i of Q) { const s = nn[i], w = cost ? Math.exp(-cost[i] / (2 * sg)) + 1e-6 : 1; for (let v = -PR; v <= PR; v++) for (let u = -PR; u <= PR; u++) { const t = i + v * W + u; if (!M[t]) continue; const g = w * (u * u + v * v < 3 ? 6 : 1), f = (s + v * W + u) * 3, o = t * 3; A[o] += F[f] * g; A[o + 1] += F[f + 1] * g; A[o + 2] += F[f + 2] * g; K[t] += g } }
  for (let i = 0; i < K.length; i++) if (K[i] && M[i]) { F[i * 3] = A[i * 3] / K[i]; F[i * 3 + 1] = A[i * 3 + 1] / K[i]; F[i * 3 + 2] = A[i * 3 + 2] / K[i] }
}

function va({ px, mask, W, H, how, only }, say) {
  seed = 7; let M = mask; let V = null; if (only) { M = narrow(px, mask, W, H, only.c, only.tol, only.grow, only.lan); if (!M) return { none: true }; V = narrow(px, mask.map(v => v ? 0 : 1), W, H, only.c, only.tol, only.grow) }
  let n = 0; for (let i = 0; i < M.length; i++) n += M[i]; if (!n) return { none: true }; if (n === M.length) return { full: true };
  const F = new Float32Array(W * H * 3); for (let i = 0, j = 0, k = 0; i < W * H; i++, j += 4, k += 3) { F[k] = px[j]; F[k + 1] = px[j + 1]; F[k + 2] = px[j + 2] }
  const r = rough(F, M, W, H, 24); let kind = how; if (how === "auto" && only && halo(px, M, W, H)) kind = "min"; else if (how === "auto") { const a = half(F, M, W, H), b = half(a.F, a.M, a.W, a.H), q = rough(b.F, b.M, b.W, b.H, 12); kind = r.rms > 2.6 && r.med > .45 || q.rms > 2.8 ? "net" : "min" } // xem cả ở cỡ thu nhỏ: hình vẽ nét to nhìn gần vẫn trơn
  if (kind === "net" && !synth(F, M, W, H, say, V)) kind = "min";
  if (kind === "min") { const Z = only ? stray(px, M, W, H, only.c) : null, B = Z && F.slice(); if (Z) { smooth(F, Z, W, H); for (let i = 0; i < M.length; i++) if (!M[i] && Z[i]) for (let c = 0; c < 3; c++) F[i * 3 + c] = B[i * 3 + c] } else smooth(F, M, W, H); const g = Math.min(3, r.med * 1.2); if (g > .3) for (let i = 0; i < M.length; i++) if (M[i]) { const d = (rnd() + rnd() + rnd() - 1.5) * 1.6 * g; F[i * 3] += d; F[i * 3 + 1] += d; F[i * 3 + 2] += d } } // thêm chút hạt cho khớp nền
  const out = new Uint8ClampedArray(W * H * 4); for (let i = 0; i < M.length; i++) if (M[i]) { out[i * 4] = F[i * 3]; out[i * 4 + 1] = F[i * 3 + 1]; out[i * 4 + 2] = F[i * 3 + 2]; out[i * 4 + 3] = 255 }
  return { out, kind };
}

/* ---------- Đặt ảnh thứ hai chồng khít ảnh thứ nhất ---------- */
const lum = (d, n) => { const g = new Float32Array(n); for (let i = 0, j = 0; i < n; i++, j += 4) g[i] = d[j] * .3 + d[j + 1] * .59 + d[j + 2] * .11; return g };
// Chuẩn hóa theo vùng nhỏ quanh mỗi điểm: chữ trắng chói của hai bản khác nhau không còn lấn át hình vẽ
function flatten(g, W, H) {
  const r = Math.max(3, Math.round(Math.max(W, H) / 16)), I = new Float64Array((W + 1) * (H + 1)), J = new Float64Array((W + 1) * (H + 1)), o = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0, a = 0, b = 0; x < W; x++) { const v = g[y * W + x]; a += v; b += v * v; const k = (y + 1) * (W + 1) + x + 1; I[k] = I[k - W - 1] + a; J[k] = J[k - W - 1] + b }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const x0 = Math.max(0, x - r), x1 = Math.min(W, x + r + 1), y0 = Math.max(0, y - r) * (W + 1), y1 = Math.min(H, y + r + 1) * (W + 1), n = (x1 - x0) * (y1 - y0) / (W + 1), s = K => K[y1 + x1] - K[y0 + x1] - K[y1 + x0] + K[y0 + x0], m = s(I) / n, d = Math.sqrt(Math.max(0, s(J) / n - m * m)) + 6; o[y * W + x] = Math.max(-1.3, Math.min(1.3, (g[y * W + x] - m) / d)) * 60 }
  return o;
}
// Độ giống nhau (tương quan) khi đặt B vào A: điểm x của B nằm ở x * sx + tx của A
function ncc(A, aw, ah, B, bw, bh, sx, sy, tx, ty, st) {
  let n = 0, sa = 0, sb = 0, aa = 0, bb = 0, ab = 0, all = 0;
  for (let y = 0; y < ah; y += st) { const v = (y - ty) / sy; for (let x = 0; x < aw; x += st) { all++; const u = (x - tx) / sx; if (u < 0 || v < 0 || u >= bw - 1 || v >= bh - 1) continue; const x0 = u | 0, y0 = v | 0, p = u - x0, q = v - y0, k = y0 * bw + x0, b = (B[k] * (1 - p) + B[k + 1] * p) * (1 - q) + (B[k + bw] * (1 - p) + B[k + bw + 1] * p) * q, a = A[y * aw + x]; n++; sa += a; sb += b; aa += a * a; bb += b * b; ab += a * b } }
  if (n < all * .45) return -1; const c = ab / n - sa / n * (sb / n), va = aa / n - (sa / n) ** 2, vb = bb / n - (sb / n) ** 2; return va < 1 || vb < 1 ? -1 : c / Math.sqrt(va * vb);
}
// L: các cỡ ảnh từ nhỏ tới lớn [{ a, aw, ah, b, bw, bh }]
function khop({ L }) {
  const G = L.map(l => ({ ...l, A: flatten(lum(l.a, l.aw * l.ah), l.aw, l.ah), B: flatten(lum(l.b, l.bw * l.bh), l.bw, l.bh) })), g = G[0], C = [];
  for (let r = .55; r < 1.85; r *= 1.025) { const s = r * g.aw / g.bw, w = g.bw * s, h = g.bh * s; for (let ty = Math.min(0, g.ah - h) - g.ah * .3; ty <= Math.max(0, g.ah - h) + g.ah * .3; ty += 2) for (let tx = Math.min(0, g.aw - w) - g.aw * .3; tx <= Math.max(0, g.aw - w) + g.aw * .3; tx += 2) { const v = ncc(g.A, g.aw, g.ah, g.B, g.bw, g.bh, s, s, tx, ty, 3); if (v > .1) C.push([v, s, s, tx, ty]) } }
  if (!C.length) return { score: 0 }; C.sort((a, b) => b[0] - a[0]); const top = []; for (const c of C) { if (top.length > 11) break; if (!top.some(t => Math.abs(t[3] - c[3]) + Math.abs(t[4] - c[4]) < 8 && Math.abs(t[1] / c[1] - 1) < .05)) top.push(c) }
  const climb = (g, c, st, d) => { let b = [ncc(g.A, g.aw, g.ah, g.B, g.bw, g.bh, c[1], c[2], c[3], c[4], st), ...c.slice(1)]; for (; d > .12; d /= 2) for (let go = true, k = 0; go && k < 40; k++) { go = false; for (const [ds, dy, x, y] of [[d, d, 0, 0], [-d, -d, 0, 0], [d, 0, 0, 0], [-d, 0, 0, 0], [0, d, 0, 0], [0, -d, 0, 0], [0, 0, d, 0], [0, 0, -d, 0], [0, 0, 0, d], [0, 0, 0, -d]]) { const sx = b[1] + ds / g.bw, sy = b[2] + dy / g.bh, tx = b[3] + x - ds / 2, ty = b[4] + y - dy / 2, v = ncc(g.A, g.aw, g.ah, g.B, g.bw, g.bh, sx, sy, tx, ty, st); if (v > b[0] + 1e-6) { b = [v, sx, sy, tx, ty]; go = true } } } return b };
  let b = top.map(c => climb(g, c, 1, 3)).sort((x, y) => y[0] - x[0])[0];
  for (let k = 1; k < G.length; k++) { const p = G[k - 1], q = G[k], fa = q.aw / p.aw, fb = q.bw / p.bw, fy = q.ah / p.ah, fz = q.bh / p.bh; b = climb(q, [0, b[1] * fa / fb, b[2] * fy / fz, b[3] * fa, b[4] * fy], k > 1 ? 2 : 1, 2) }
  if (b[0] < .33 || Math.abs(b[1] / b[2] * G[G.length - 1].aw / G[G.length - 1].bw / (G[G.length - 1].ah / G[G.length - 1].bh) / (G[0].aw / G[0].bw / (G[0].ah / G[0].bh)) - 1) > .12) return { score: 0 }; // giống quá ít hoặc bị kéo méo: không phải cùng một tranh
  // Chỉnh màu: so từng kênh ở phần chồng nhau, bỏ dần chỗ khác hẳn (chữ, logo)
  const q = G[G.length - 1], [score, sx, sy, tx, ty] = b, R = []; for (let y = 0; y < q.ah; y += 3) for (let x = 0; x < q.aw; x += 3) { const u = Math.round((x - tx) / sx), v = Math.round((y - ty) / sy); if (u >= 0 && v >= 0 && u < q.bw && v < q.bh) R.push([(y * q.aw + x) * 4, (v * q.bw + u) * 4]) }
  let keep = R, fit = [[1, 0], [1, 0], [1, 0]]; for (let t = 0; t < 4 && keep.length > 200; t++) { fit = [0, 1, 2].map(c => { let n = 0, X = 0, Y = 0, XX = 0, XY = 0; for (const [i, j] of keep) { const x = q.b[j + c], y = q.a[i + c]; n++; X += x; Y += y; XX += x * x; XY += x * y } const d = n * XX - X * X, k = d > 1 ? Math.max(.6, Math.min(1.6, (n * XY - X * Y) / d)) : 1; return [k, (Y - k * X) / n] }); const E = keep.map(([i, j]) => Math.max(...[0, 1, 2].map(c => Math.abs(q.b[j + c] * fit[c][0] + fit[c][1] - q.a[i + c])))), s = E.slice().sort((a, b) => a - b)[E.length * .7 | 0]; keep = keep.filter((_, k) => E[k] <= Math.max(6, s)) }
  return { score, sx, sy, tx, ty, aw: q.aw, ah: q.ah, bw: q.bw, bh: q.bh, fit };
}

self.onmessage = e => {
  const { id, op, d } = e.data;
  try { const r = (op === "va" ? va : khop)(d, p => self.postMessage({ id, p })); self.postMessage({ id, r }, r.out ? [r.out.buffer] : []) } catch (x) { self.postMessage({ id, err: String(x && x.message || x) }) }
};
