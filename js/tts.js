/* Nghe truyện: đọc to chương bằng giọng có sẵn trong máy hoặc trình duyệt (Web Speech API).
   Không gửi chữ đi đâu, không cần khóa hay máy chủ. Chất lượng giọng tùy máy: Edge có giọng tiếng Việt
   tự nhiên (HoaiMy, NamMinh), Chrome có "Google Tiếng Việt", iPhone có "Linh", Android cần cài giọng Việt.
   Cài đặt lưu trên máy (localStorage "tts"). */
(() => {
  const SY = window.speechSynthesis, OK = !!(SY && window.SpeechSynthesisUtterance);
  const D = { on: true, voice: "", rate: 1, pitch: 1, next: true, follow: true, title: true, fn: false, sleep: 0 };
  const cfg = () => { try { return Object.assign({}, D, JSON.parse(localStorage.getItem("tts") || "{}")) } catch (e) { return { ...D } } };
  const set = (k, v) => { const c = cfg(); c[k] = v; try { localStorage.setItem("tts", JSON.stringify(c)) } catch (e) {} if (k === "rate" || k === "pitch" || k === "voice") restartChunk(); draw(); return c };
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const SS = { get: k => { try { return sessionStorage.getItem(k) } catch (e) {} }, set: (k, v) => { try { sessionStorage.setItem(k, v) } catch (e) {} }, del: k => { try { sessionStorage.removeItem(k) } catch (e) {} } };

  /* ----- Giọng đọc ----- */
  let VO = [];
  const loadV = () => { if (!OK) return; VO = SY.getVoices() || []; if (window.TTS && TTS.onVoices) TTS.onVoices() };
  if (OK) { loadV(); SY.addEventListener ? SY.addEventListener("voiceschanged", loadV) : (SY.onvoiceschanged = loadV) }
  const viVoices = () => VO.filter(v => /^vi(\b|[-_])/i.test(v.lang || "") || /vietnam|tiếng việt/i.test(v.name));
  const rank = v => (/natural|online|neural/i.test(v.name) ? 0 : /google/i.test(v.name) ? 1 : v.localService ? 2 : 3);
  const pickVoice = () => { const c = cfg(), L = viVoices(); return L.find(v => v.name === c.voice) || [...L].sort((a, b) => rank(a) - rank(b))[0] || null };

  /* ----- Chia chương thành từng đoạn, mỗi đoạn thành câu ngắn (một số trình duyệt tự dừng nếu một lần đọc quá dài) ----- */
  const split = t => { t = t.replace(/\s+/g, " ").trim(); if (!t) return []; const out = []; let cur = "";
    for (const s of t.match(/[^.!?…;:]+[.!?…;:]+["”’»)\]]*\s*|[^.!?…;:]+$/g) || [t]) { if ((cur + s).length > 180 && cur) { out.push(cur.trim()); cur = "" } if (s.length > 180) { for (const p of s.split(/(?<=[,，、])\s*/)) { if ((cur + p).length > 180 && cur) { out.push(cur.trim()); cur = "" } cur += p + " " } } else cur += s }
    if (cur.trim()) out.push(cur.trim()); return out };
  const textOf = el => { const c = el.cloneNode(true); c.querySelectorAll(".fn").forEach(b => { const k = b.dataset.fn, F = window.FNS; b.replaceWith(cfg().fn && F && F.get && F.get(k) ? ` (chú thích: ${F.get(k)}). ` : "") }); c.querySelectorAll("img,figure,button,script,style").forEach(x => x.remove()); return c.textContent };

  /* ----- Trạng thái ----- */
  let A = null; // { root, title, series, next, Q:[{el,parts}], i, j }
  let playing = false, tok = 0, sleepT = 0, sleepAt = 0, endStop = false, userScroll = 0;

  const build = () => { const r = A.root, Q = []; const h = cfg().title && document.querySelector(".rh h1"); if (h && h.textContent.trim()) Q.push({ el: h, parts: split(h.textContent) });
    r.querySelectorAll(":scope > p, :scope > h2, :scope > h3, :scope > h4, :scope > blockquote, :scope > ul > li, :scope > ol > li, :scope > figure > figcaption").forEach(el => { const parts = split(textOf(el)); if (parts.length) Q.push({ el, parts }) });
    A.Q = Q };
  const mark = () => { document.querySelectorAll(".tts-cur").forEach(x => x.classList.remove("tts-cur")); const q = A && A.Q[A.i]; if (!q) return; q.el.classList.add("tts-cur");
    if (cfg().follow && Date.now() - userScroll > 5000) { const b = q.el.getBoundingClientRect(); if (b.top < 90 || b.bottom > innerHeight - 140) { const rm = matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("rm"); scrollTo({ top: scrollY + b.top - innerHeight * .3, behavior: rm ? "auto" : "smooth" }); autoScroll = Date.now() } } };
  let autoScroll = 0; addEventListener("scroll", () => { if (playing && Date.now() - autoScroll > 900) userScroll = Date.now() }, { passive: true });

  const speak = () => {
    if (!A || !playing) return; const q = A.Q[A.i]; if (!q) return finish();
    const t = q.parts[A.j]; if (t == null) { A.i++; A.j = 0; return speak() }
    if (A.j === 0) mark(); draw();
    const my = ++tok, u = new SpeechSynthesisUtterance(t), c = cfg(), v = pickVoice(); u.lang = v ? v.lang : "vi-VN"; if (v) u.voice = v; u.rate = +c.rate || 1; u.pitch = +c.pitch || 1;
    u.onend = () => { if (my !== tok || !playing) return; A.j++; speak() };
    u.onerror = e => { if (my !== tok) return; if (e.error === "interrupted" || e.error === "canceled") return; playing = false; draw(`Không đọc được (${e.error || "lỗi giọng đọc"}). Thử chọn giọng khác trong Cài đặt.`) };
    SY.speak(u);
  };
  const restartChunk = () => { if (!playing || !A) return; tok++; SY.cancel(); setTimeout(speak, 60) };
  const finish = () => { playing = false; tok++; draw(); document.querySelectorAll(".tts-cur").forEach(x => x.classList.remove("tts-cur"));
    if (A && A.next && cfg().next && !endStop) { SS.set("tts_auto", "1"); draw("Đang chuyển sang chương sau..."); setTimeout(() => { location.hash = A.next }, 900) } else { endStop = false; draw("Đã đọc hết chương.") } };

  const firstVisible = () => { if (scrollY < 200) return 0; const i = A.Q.findIndex(q => q.el.getBoundingClientRect().bottom > 100); return Math.max(0, i) };
  function play(from) { if (!OK || !A) return; if (from != null) { A.i = Math.max(0, Math.min(A.Q.length - 1, from)); A.j = 0 } playing = true; userScroll = 0; tok++; SY.cancel(); bar(true); setTimeout(speak, 80) }
  function pause() { playing = false; tok++; SY.cancel(); draw() }
  function stop(keepBar) { playing = false; tok++; if (OK) SY.cancel(); clearTimeout(sleepT); sleepAt = 0; document.querySelectorAll(".tts-cur").forEach(x => x.classList.remove("tts-cur")); if (!keepBar) bar(false) }
  const jump = d => { if (!A) return; A.i = Math.max(0, Math.min(A.Q.length - 1, A.i + d)); A.j = 0; if (playing) { tok++; SY.cancel(); setTimeout(speak, 60) } else { mark(); draw() } };

  /* ----- Hẹn giờ tắt ----- */
  const SLEEPS = [0, 15, 30, 60, -1]; // -1: hết chương này
  const sleepLbl = m => m === 0 ? "Hẹn giờ" : m === -1 ? "Hết chương" : m + " phút";
  const sleepSet = m => { clearTimeout(sleepT); sleepAt = 0; endStop = m === -1; if (m > 0) { sleepAt = Date.now() + m * 6e4; sleepT = setTimeout(() => { pause(); draw("Đã hết giờ hẹn, dừng đọc.") }, m * 6e4) } SL = m; draw() };
  let SL = 0;

  /* ----- Thanh phát ----- */
  const ICO = { play: '<path d="M8 5v14l11-7z"/>', pause: '<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>', prev: '<path d="M6 5h2v14H6zM20 6v12l-9-6z"/>', next: '<path d="M16 5h2v14h-2zM4 6v12l9-6z"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>', head: '<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1v-6h3zM3 19a2 2 0 0 0 2 2h1v-6H3z"/>' };
  const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICO[k]}</svg>`;
  const RATES = [.75, 1, 1.25, 1.5, 1.75, 2];
  let B = null, msg = "";
  function bar(show) {
    document.body.classList.toggle("ttson", !!show);
    if (!show) { if (B) { B.remove(); B = null } return }
    if (!B) { B = document.createElement("div"); B.id = "ttsbar"; B.setAttribute("role", "region"); B.setAttribute("aria-label", "Nghe truyện"); document.body.appendChild(B);
      B.addEventListener("click", e => { const b = e.target.closest("[data-t]"); if (!b) return; const k = b.dataset.t;
        if (k === "pp") playing ? pause() : play(); else if (k === "pv") jump(-1); else if (k === "nx") jump(1); else if (k === "x") stop();
        else if (k === "rt") { const c = cfg(), i = RATES.indexOf(+c.rate); set("rate", RATES[(i + 1) % RATES.length]) }
        else if (k === "sl") sleepSet(SLEEPS[(SLEEPS.indexOf(SL) + 1) % SLEEPS.length]);
        else if (k === "st") { location.hash = "#cai-dat/nghe" } }) }
    draw();
  }
  function draw(m) {
    if (m !== undefined) msg = m; if (!B || !A) return; const n = A.Q.length, i = Math.min(A.i, n - 1), c = cfg(), v = pickVoice(), pct = n ? Math.round(((A.i + (A.Q[i] ? A.j / A.Q[i].parts.length : 0)) / n) * 100) : 0;
    const left = sleepAt ? Math.max(1, Math.round((sleepAt - Date.now()) / 6e4)) + " phút" : sleepLbl(SL);
    B.innerHTML = `<div class="ttsp" style="--p:${pct}%"></div><div class="ttsm"><span class="ttst"><b>${esc(A.title || "Chương này")}</b><small>${msg ? esc(msg) : playing ? `Đang đọc đoạn ${i + 1}/${n}` : `Tạm dừng ở đoạn ${i + 1}/${n}`}${!v ? ' · <a href="#cai-dat/nghe">Máy chưa có giọng tiếng Việt</a>' : ""}</small></span>
<button type="button" class="ttsi" data-t="x" title="Tắt nghe truyện" aria-label="Tắt nghe truyện">${svg("x")}</button></div>
<div class="ttsc"><button type="button" class="ttsch" data-t="rt" title="Tốc độ đọc" aria-label="Tốc độ đọc ${c.rate} lần">${(+c.rate).toString().replace(".", ",")}x</button>
<button type="button" class="ttsi" data-t="pv" title="Đoạn trước" aria-label="Đoạn trước">${svg("prev")}</button><button type="button" class="ttsi big" data-t="pp" title="${playing ? "Tạm dừng" : "Đọc tiếp"}" aria-label="${playing ? "Tạm dừng" : "Đọc tiếp"}">${svg(playing ? "pause" : "play")}</button><button type="button" class="ttsi" data-t="nx" title="Đoạn sau" aria-label="Đoạn sau">${svg("next")}</button>
<button type="button" class="ttsch" data-t="sl" title="Hẹn giờ tắt" aria-label="Hẹn giờ tắt: ${left}">${esc(left)}</button><button type="button" class="ttsi sm" data-t="st" title="Cài đặt nghe truyện" aria-label="Cài đặt nghe truyện">${svg("gear")}</button></div>`;
    msg = m !== undefined && /chuyển|hết giờ|hết chương/i.test(m) ? msg : "";
  }

  /* ----- Gắn vào trang đọc ----- */
  function attach(o) {
    stop(); A = null; if (!OK || !cfg().on || !o || !o.root || !o.root.isConnected) return;
    A = { root: o.root, title: o.title || "", series: o.series || "", next: o.next || "", Q: [], i: 0, j: 0 }; build(); if (!A.Q.length) { A = null; return }
    const meta = document.querySelector(".rh"); if (meta && !meta.querySelector(".ttsgo")) { const b = document.createElement("button"); b.type = "button"; b.className = "btn ttsgo"; b.innerHTML = `${svg("head")}<span>Nghe chương này</span>`; b.onclick = () => play(firstVisible()); meta.appendChild(b) }
    o.root.addEventListener("click", e => { if (!B || e.target.closest("a,button,img,figure") || String(getSelection && getSelection()).trim()) return; const p = e.target.closest(".tts-ok"); if (!p) return; const k = A.Q.findIndex(q => q.el === p); if (k >= 0) play(k) });
    A.Q.forEach(q => q.el.classList.add("tts-ok"));
    if (SS.get("tts_auto")) { SS.del("tts_auto"); setTimeout(() => { if (A && A.root === o.root) play(0) }, 700) }
  }
  function route() { if (SS.get("tts_auto")) { playing = false; tok++; return } stop() }
  addEventListener("pagehide", () => { if (OK) SY.cancel() });

  // Nghe thử (trang Cài đặt)
  const sample = () => { if (!OK) return; SY.cancel(); const c = cfg(), v = pickVoice(), u = new SpeechSynthesisUtterance("Xin chào, đây là giọng đọc truyện của Kenrori. Chúc bạn nghe truyện vui vẻ."); u.lang = v ? v.lang : "vi-VN"; if (v) u.voice = v; u.rate = +c.rate || 1; u.pitch = +c.pitch || 1; SY.speak(u) };

  const css = document.createElement("style"); css.textContent = `
.ttsgo{margin:14px auto 0;display:inline-flex;align-items:center;gap:8px;border-radius:999px;padding:8px 16px;background:var(--s1);color:var(--tx);border:1px solid var(--bd);font-weight:600}.ttsgo:hover{border-color:var(--ac);color:var(--ac)}.ttsgo svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#ttsbar{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:58;width:min(560px,calc(100vw - 24px));background:color-mix(in srgb,var(--bg) 88%,transparent);-webkit-backdrop-filter:blur(14px) saturate(1.3);backdrop-filter:blur(14px) saturate(1.3);border:1px solid var(--bd);border-radius:18px;box-shadow:0 18px 44px -16px #000c;overflow:hidden;padding:10px 12px 12px}
.ttsp{position:absolute;left:0;top:0;height:3px;width:var(--p);background:var(--ac);transition:width .4s}
.ttsm{display:flex;align-items:flex-start;gap:8px}.ttst{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.35;padding:2px 4px 0}.ttst b{font-size:.92rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ttst small{font-size:.78rem;color:var(--mu)}.ttst small a{color:var(--ac);text-decoration:underline}
.ttsc{display:flex;align-items:center;justify-content:center;gap:6px;margin-top:6px}
.ttsi{width:40px;height:40px;border-radius:50%;border:0;background:none;color:var(--tx);display:grid;place-items:center;cursor:pointer;flex:none}.ttsi:hover{background:var(--s1)}.ttsi svg{width:20px;height:20px;fill:currentColor}.ttsi[data-t=x] svg,.ttsi[data-t=st] svg{fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}.ttsi[data-t=x]{width:32px;height:32px}.ttsi[data-t=x] svg{width:17px;height:17px}
.ttsi.big{width:52px;height:52px;background:var(--ac);color:var(--aci,#fff);margin:0 4px}.ttsi.big:hover{background:var(--ach,var(--ac))}.ttsi.big svg{width:24px;height:24px}.ttsi.sm svg{width:19px;height:19px}
.ttsch{min-width:70px;height:32px;border-radius:999px;border:1px solid var(--bd);background:var(--s1);color:var(--tx);font:inherit;font-size:.8rem;font-weight:700;padding:0 10px;cursor:pointer;font-variant-numeric:tabular-nums}.ttsch:hover{border-color:var(--ac)}
#ttsbar button:focus-visible{outline:2px solid var(--ac);outline-offset:2px}
.rd .tts-cur{background:color-mix(in srgb,var(--ac) 14%,transparent);box-shadow:-10px 0 0 color-mix(in srgb,var(--ac) 14%,transparent),10px 0 0 color-mix(in srgb,var(--ac) 14%,transparent),inset 3px 0 0 var(--ac);border-radius:4px}
.rh h1.tts-cur{color:var(--ac)}body.ttson .rd .tts-ok{cursor:pointer}body.ttson .rd .tts-ok:hover:not(.tts-cur){background:color-mix(in srgb,var(--tx) 5%,transparent)}
body.ttson #app{padding-bottom:150px}body.ttson .fab,body.ttson #up{bottom:150px}body.ttson .rsp{bottom:206px}body.ttson .kk{bottom:136px}
@media(max-width:600px){#ttsbar{bottom:8px;border-radius:16px;padding:8px 8px 10px}.ttsi{width:38px;height:38px}.ttsi.big{width:48px;height:48px}.ttsch{min-width:58px;padding:0 8px}}
@media(prefers-reduced-motion:reduce){.ttsp{transition:none}}`;
  document.head.appendChild(css);

  window.TTS = { ok: OK, cfg, set, voices: () => viVoices(), all: () => VO, pick: pickVoice, attach, route, stop: () => stop(), sample, onVoices: null };
})();
