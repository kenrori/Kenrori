/* Kenrori: trang trí theo mùa. Chỉ tải trong những ngày có lễ (bảng ngày MUA_L ở js/app.js), ngoài mùa web không tải gì thêm.
   window.KMUA = { paint(id), clear() }
   Thêm một mùa mới: thêm dòng ngày vào MUA_L, rồi thêm một mục vào SCENE bên dưới.
   - Hình vẽ bằng SVG ngay trong mã, không dùng ảnh ngoài. Seirin giữ nguyên trang phục theo docs/SEIRIN_CANON.md.
   - Trang đọc chương không có trang trí. */
(() => {
  // Số "ngẫu nhiên" cố định theo hạt giống, để cảnh vẽ lần nào cũng giống nhau
  const rnd = s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x6d2b79f5 | 0, ((s ^ s >>> 14) >>> 0) / 4294967296);
  const f1 = n => +n.toFixed(1);

  /* ---------- Cây thông xếp bằng sách ---------- */
  function bookTree(x, base, n, W, seed) {
    const R = rnd(seed), H = 15, C = ["#1c6a4d", "#23805c", "#155340", "#2f9470", "#1f6467"], out = [], L = [];
    out.push(`<rect x="${f1(x - W * .07)}" y="${base - 16}" width="${f1(W * .14)}" height="20" rx="2" fill="#5b3a2a"/>`);
    let y = base - 16;
    for (let i = 0; i < n; i++) {
      const w = W * (1 - i / (n + .35)), dx = (R() - .5) * 7, a = f1((R() - .5) * 3.2), h = H - (i > n - 3 ? 3 : 0), l = x - w / 2 + dx, c = C[Math.floor(R() * C.length)], left = R() < .5; y -= h;
      // Quyển quay gáy ra ngoài thì xanh đậm có vạch vàng, quyển quay mép giấy ra thì thấy trang
      const spine = i === 0 || R() < .62, face = spine
        ? `<path d="M${f1(l + w * .12)} ${y + 1}v${h - 2}M${f1(l + w * .88)} ${y + 1}v${h - 2}" stroke="#e8c46a" stroke-width="2"/><path d="M${f1(l + w * .3)} ${f1(y + h / 2 + 1)}h${f1(w * .4)}" stroke="#e8c46a" stroke-opacity=".55" stroke-width="1.4"/>`
        : `<rect x="${f1(left ? l + 7 : l)}" y="${y + 3.4}" width="${f1(w - 7)}" height="${f1(h - 6.4)}" rx="1" fill="#efe6d2"/><path d="M${f1(left ? l + 9 : l + 2)} ${f1(y + h / 2)}h${f1(w - 11)}" stroke="#c4b48f" stroke-width=".9"/>`;
      out.push(`<g transform="rotate(${a} ${f1(x)} ${y})"><rect x="${f1(l)}" y="${y}" width="${f1(w)}" height="${h}" rx="2.5" fill="${c}"/>${face}`
        + `<path d="M${f1(l - 1)} ${y + 1}q${f1(w * .14)} -4.6 ${f1(w * .3)} -2.6t${f1(w * .3)} -.4q${f1(w * .08)} 1 ${f1(w * .1)} 3q-3 3 -7 .2t-${f1(w * .2)} .6t-${f1(w * .22)} -.4q-5 2.4 -8 -.4z" fill="#fff"/></g>`);
      if (i % 2 === 0 && w > 26) L.push([l + w * (.18 + R() * .2), y + h + 1], [l + w * (.62 + R() * .2), y + h + 1]);
    }
    const B = ["#ffd36b", "#ff8a7a", "#8fd6ff", "#ffd36b"];
    // Đèn chia hai dây nhấp nháy so le: ít hiệu ứng chạy cùng lúc nên nhẹ máy
    for (const k of [0, 1]) out.push(`<g class="mu-b" style="--d:-${f1(k * 1.6 + seed % 3 * .5)}s">${L.map(([bx, by], i) => i % 2 !== k ? "" : `<g fill="${B[(i + seed) % 4]}"><circle cx="${f1(bx)}" cy="${f1(by)}" r="7" opacity=".28"/><circle cx="${f1(bx)}" cy="${f1(by)}" r="3.6"/></g>`).join("")}</g>`);
    const sy = y - 9; // ngôi sao trên ngọn
    out.push(`<circle cx="${x}" cy="${sy}" r="26" fill="url(#mu-star)"/><path d="M${x} ${sy - 12}l3.4 8.1 8.7.7-6.6 5.7 2 8.5-7.5-4.5-7.5 4.5 2-8.5-6.6-5.7 8.7-.7z" fill="#ffd45e"/>`);
    return out.join("");
  }
  // Cảnh rộng 1600, neo bên phải: màn hình hẹp vẫn thấy cây
  const pines = `<svg class="mu-land" viewBox="0 0 1600 200" preserveAspectRatio="xMaxYMax slice" aria-hidden="true"><defs><radialGradient id="mu-star"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".75"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient>
<linearGradient id="mu-far" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfd3f2" stop-opacity=".5"/><stop offset="1" stop-color="#cfd3f2" stop-opacity="0"/></linearGradient><linearGradient id="mu-near" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#e6e6fa"/><stop offset="1" stop-color="var(--bg)"/></linearGradient></defs>
<path d="M0 176C240 150 420 172 640 158S1010 112 1220 122s260-22 380-34V200H0z" fill="url(#mu-far)"/>${bookTree(1262, 150, 6, 74, 5)}${bookTree(1392, 157, 10, 116, 11)}${bookTree(1522, 150, 7, 86, 23)}
<path d="M0 192C180 180 380 190 600 182S980 160 1160 150s170 14 300 2 100-10 140-14V200H0z" fill="url(#mu-near)"/></svg>`;
  const hat = `<svg class="mu-hat" viewBox="0 0 48 40" aria-hidden="true"><path d="M8 29C10 14 20 4 33 6c7 1 11 7 11 14-4-4-7-4-9-2 2 4 3 7 3 11z" fill="#d92f3a"/><path d="M33 6c7 1 11 7 11 14-4-4-7-4-9-2-1-5-1-8-2-12z" fill="#b3202b"/><rect x="4" y="27" width="38" height="9" rx="4.5" fill="#fff"/><circle cx="43" cy="22" r="4.8" fill="#fff"/></svg>`;

  /* ---------- Tuyết rơi trong banner: ba lớp xa, giữa, gần trôi bằng transform, card đồ họa tự lo nên không chạy JS mỗi khung hình.
     Mỗi lớp lát từ một ô w x 3w và trôi đúng một ô rồi lặp lại, nhờ vậy không thấy chỗ nối. ---------- */
  const flakes = [[200, 9, .7, 1.1, .5, 30], [260, 8, 1.2, 1.9, .7, 23], [340, 5, 2.1, 3, .85, 19]].map(([w, n, a, b, o, t], k) => {
    const R = rnd(41 + k), h = w * 3, c = Array.from({ length: n }, (_, i) => { const r = a + R() * (b - a); return `<circle cx="${f1(4 + R() * (w - 8))}" cy="${f1(4 + (i + R() * .9) * (h - 8) / n)}" r="${f1(r)}"/>` }).join("");
    return `<i style="--w:${w}px;--t:${t}s;background-image:url(&quot;data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" fill="#fff" fill-opacity="${o}">${c}</svg>`)}&quot;)"></i>`;
  }).join("");
  const snow = `<div class="mu-snow" aria-hidden="true"><div>${flakes}</div></div>`;

  /* ---------- Các mùa ---------- */
  const SCENE = { "giang-sinh": { land: pines, hat, fall: snow } };
  function clear() { delete document.body.dataset.mua; document.querySelectorAll(".mu-land,.mu-hat,.mu-snow").forEach(x => x.remove()) }
  // Gọi lại sau mỗi lần đổi trang: gọi nhiều lần cũng chỉ có một bản trang trí
  function paint(id) {
    const S = SCENE[id]; if (!S) return clear(); if (document.body.dataset.mua !== id) clear(); document.body.dataset.mua = id;
    document.querySelectorAll(".logo .lgw").forEach(l => { if (!l.querySelector(".mu-hat")) l.insertAdjacentHTML("beforeend", S.hat) });
    const h = document.getElementById("hero"); if (h && !h.querySelector(".mu-land")) h.insertAdjacentHTML("beforeend", S.land + S.fall);
  }
  window.KMUA = { paint, clear };
})();
