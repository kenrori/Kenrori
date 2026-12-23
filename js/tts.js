/* Nghe truyện: đọc to chương truyện chữ. Có ba nguồn giọng:
   - "sys": giọng có sẵn trong máy hoặc trình duyệt (Web Speech API). Không tải gì, không gửi chữ đi đâu.
   - "web": giọng nữ của web (Piper vi_VN-vais1000-medium, giấy phép MIT), chạy ngay trong trình duyệt.
            Tải khoảng 63 MB một lần rồi lưu trong máy, sau đó dùng được cả khi mất mạng.
   - "cloud": giọng HoaiMy (nữ) và NamMinh (nam) của Microsoft, tạo trên máy chủ qua hàm Supabase "tts" (khóa giữ ở máy chủ).
            Chỉ có khi quản trị viên bật và cài theo docs/NGHE-TRUYEN.md, người nghe phải đăng nhập.
   Cài đặt lưu trên máy (localStorage "tts"). */
(() => {
  const SY = window.speechSynthesis, SOK = !!(SY && window.SpeechSynthesisUtterance);
  const D = { on: true, voice: "", rate: 1, pitch: 1, next: true, follow: true, title: true, fn: false, sleep: 0, dlok: false };
  const cfg = () => { try { return Object.assign({}, D, JSON.parse(localStorage.getItem("tts") || "{}")) } catch (e) { return { ...D } } };
  const set = (k, v) => { const c = cfg(); c[k] = v; try { localStorage.setItem("tts", JSON.stringify(c)) } catch (e) {} if (k === "voice") { FB = ""; if (A) { AU.pause(); AU.dataset.k = "" } restartChunk(true) } else if (k === "rate" || k === "pitch") restartChunk(); draw(); return c };
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const SS = { get: k => { try { return sessionStorage.getItem(k) } catch (e) {} }, set: (k, v) => { try { sessionStorage.setItem(k, v) } catch (e) {} }, del: k => { try { sessionStorage.removeItem(k) } catch (e) {} } };
  const LS = { get: k => { try { return localStorage.getItem(k) } catch (e) {} }, set: (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k) } catch (e) {} } };

  /* ----- Giọng trong máy ----- */
  let VO = [];
  const loadV = () => { if (!SOK) return; VO = SY.getVoices() || []; if (window.TTS && TTS.onVoices) TTS.onVoices() };
  if (SOK) { loadV(); SY.addEventListener ? SY.addEventListener("voiceschanged", loadV) : (SY.onvoiceschanged = loadV) }
  const viVoices = () => VO.filter(v => /^vi(\b|[-_])/i.test(v.lang || "") || /vietnam|tiếng việt/i.test(v.name));
  const rank = v => (/natural|online|neural/i.test(v.name) ? 0 : /google/i.test(v.name) ? 1 : v.localService ? 2 : 3);
  const sysVoice = () => { const c = cfg(), L = viVoices(); return L.find(v => v.name === c.voice) || [...L].sort((a, b) => rank(a) - rank(b))[0] || null };

  /* ----- Giọng của web ----- */
  const site = () => { try { return DATA.site || {} } catch (e) { return {} } };
  const PIPER = { id: "vi_VN-vais1000-medium", mb: 63, src: ["https://cdn.jsdelivr.net/npm/@diffusionstudio/vits-web@1.0.3/+esm", "https://esm.sh/@diffusionstudio/vits-web@1.0.3"] };
  const piperOk = () => typeof WebAssembly === "object" && !!(navigator.storage && navigator.storage.getDirectory) && !!window.isSecureContext;
  const piperReady = () => LS.get("tts_pv") === PIPER.id;
  let CDEAD = false; // máy chủ báo chưa cài xong: cả phiên này coi như không có giọng máy chủ
  const cloudOn = () => { const s = site(); return !CDEAD && !!(s.tts && s.tts.cloud) && /^https:\/\//.test((s.sb || {}).url || "") };
  const loggedIn = () => !!(window.ST && ST.me && ST.me());
  const WEBV = [{ id: "web:hoaimy", eng: "cloud", v: "vi-VN-HoaiMyNeural", s: "HoaiMy", name: "HoaiMy, giọng nữ tự nhiên" }, { id: "web:namminh", eng: "cloud", v: "vi-VN-NamMinhNeural", s: "NamMinh", name: "NamMinh, giọng nam tự nhiên" }, { id: "web:piper", eng: "web", name: "Giọng nữ của web" }];
  const cloudV = () => WEBV.find(v => v.eng === "cloud" && v.id === cfg().voice) || WEBV[0]; // chưa chọn thì dùng HoaiMy
  const webVoices = () => WEBV.filter(v => v.eng === "cloud" ? cloudOn() : piperOk());
  let FB = ""; // giọng dự phòng trong lần nghe này (khi giọng đang chọn lỗi hoặc hết lượt)
  const engine = () => {
    if (FB) return FB; const v = cfg().voice;
    if (/^web:(hoaimy|namminh)$/.test(v) && cloudOn() && loggedIn()) return "cloud";
    if (v === "web:piper" && piperOk()) return "web";
    if (v && !/^web:/.test(v) && viVoices().some(x => x.name === v)) return "sys";
    if (viVoices().some(x => rank(x) === 0)) return "sys"; // Edge có sẵn giọng tự nhiên, không tốn lượt máy chủ
    if (cloudOn() && loggedIn()) return "cloud";
    if (viVoices().length || !piperOk()) return "sys";
    return "web";
  };
  const engName = e => e === "cloud" ? cloudV().s : e === "web" ? "Giọng nữ của web" : ((sysVoice() || {}).name || "Giọng của máy").replace(/^Microsoft |^Google /, "").replace(/\s*Online \(Natural\)/i, "").replace(/\s*-\s*Vietnamese.*$/i, "");
  const OK = () => SOK || piperOk() || cloudOn();

  // Thư viện Piper chỉ tải khi cần
  let PL = null;
  const piperLib = () => PL || (PL = (async () => { let err; for (const u of PIPER.src) { try { const m = await import(u); if (m && m.predict) return m } catch (e) { err = e } } PL = null; throw err || new Error("Không tải được bộ đọc") })());
  let DL = null, dlPct = -1;
  const piperGet = () => DL || (DL = (async () => {
    const L = await piperLib(); if (piperReady()) return L;
    dlPct = 0; status(`Đang tải giọng đọc (${PIPER.mb} MB, chỉ tải lần đầu)...`);
    await L.download(PIPER.id, p => { if (!p || !p.total || p.total < 1e6) return; const n = Math.min(100, Math.round(p.loaded * 100 / p.total)); if (n !== dlPct) { dlPct = n; status(`Đang tải giọng đọc ${n}% (${PIPER.mb} MB, chỉ tải lần đầu)`) } });
    LS.set("tts_pv", PIPER.id); dlPct = -1; status(""); return L;
  })().catch(e => { DL = null; dlPct = -1; throw e }));
  const piperRemove = async () => { try { const L = await piperLib(); await L.remove(PIPER.id) } catch (e) {} LS.set("tts_pv", ""); DL = null; clips.clear() };

  // Giọng máy chủ: trả file đã lưu nếu đoạn này từng có người nghe, chưa có thì tạo mới.
  // Đoạn âm thanh: giữ tối đa 40 đoạn gần nhất, tạo lần lượt từng đoạn (Piper nặng, chạy song song sẽ chậm)
  const clips = new Map(); let pq = Promise.resolve();
  const keep = (k, p) => { clips.set(k, p); while (clips.size > 40) { const [k0, p0] = clips.entries().next().value; clips.delete(k0); p0.then(u => { if (/^blob:/.test(u)) URL.revokeObjectURL(u) }, () => {}) } return p };
  const CERR = { login: "Cần đăng nhập để dùng giọng này.", user: "Bạn đã dùng hết lượt giọng tự nhiên hôm nay.", month: "Giọng tự nhiên đã hết lượt miễn phí của tháng này.", busy: "Máy chủ giọng đọc đang bận.", banned: "Tài khoản đang bị khóa.", setup: "Giọng tự nhiên chưa được cài xong trên máy chủ.", azure: "Máy chủ giọng đọc gặp lỗi.", bad: "Đoạn này không đọc được." };
  const cloudErr = c => { if (c === "setup") CDEAD = true; return Object.assign(new Error(CERR[c] || CERR.azure), { code: c }) };
  const cloudClip = async (t, n = 0) => {
    if (!loggedIn()) throw cloudErr("login");
    const sb = await ST.client(); const { data, error } = await sb.functions.invoke("tts", { body: { text: t, voice: cloudV().v } });
    if (error) throw cloudErr(error.context && error.context.status === 404 ? "setup" : "azure");
    if (data && data.url) return data.url;
    if (data && data.error === "busy" && n < 2) { await new Promise(z => setTimeout(z, 4000 * (n + 1))); return cloudClip(t, n + 1) } // gói miễn phí giới hạn số lần mỗi phút
    throw cloudErr((data && data.error) || "azure");
  };
  const clip = (e, t) => { const k = (e === "cloud" ? cloudV().id : e) + "|" + t; if (clips.has(k)) return clips.get(k);
    const p = e === "cloud" ? cloudClip(t) : (pq = pq.catch(() => {}).then(async () => { const L = await piperGet(); return URL.createObjectURL(await L.predict({ text: t, voiceId: PIPER.id })) }));
    p.catch(() => { if (clips.get(k) === p) clips.delete(k) }); return keep(k, p) };

  const AU = new Audio(); AU.preload = "auto"; try { AU.preservesPitch = true } catch (e) {}
  let unlocked = false;
  const unlock = () => { if (unlocked) return; unlocked = true; // mở khóa phát âm thanh trên iPhone trong lúc người dùng vừa bấm
    try { const n = 800, b = new ArrayBuffer(44 + n * 2), v = new DataView(b), w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
      w(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); w(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 16000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, n * 2, true);
      AU.src = URL.createObjectURL(new Blob([b], { type: "audio/wav" })); AU.dataset.k = ""; const p = AU.play(); if (p) p.catch(() => {}) } catch (e) {} };

  /* ----- Chia chương thành từng đoạn, mỗi đoạn thành câu ngắn ----- */
  const LIM = { sys: 180, web: 220, cloud: 450 };
  const split = (t, L = 180) => { t = String(t || "").replace(/\s+/g, " ").trim(); if (!t) return []; const out = []; let cur = "";
    const add = s => { if ((cur + s).length > L && cur.trim()) { out.push(cur); cur = "" } cur += s + " " };
    for (const s of t.match(/[^.!?…;:]+[.!?…;:]+["”’»)\]]*\s*|[^.!?…;:]+$/g) || [t]) {
      if (s.length <= L) { add(s.trim()); continue }
      for (const p of s.split(/(?<=[,，、])\s*/)) { if (p.length <= L) { add(p.trim()); continue } for (const w of p.split(" ")) add(w) } }
    if (cur.trim()) out.push(cur); return out.map(x => x.replace(/\s+/g, " ").trim()).filter(Boolean) };
  const textOf = el => { const c = el.cloneNode(true); c.querySelectorAll(".fn").forEach(b => { const k = b.dataset.fn, F = window.FNS; b.replaceWith(cfg().fn && F && F.get && F.get(k) ? ` (chú thích: ${F.get(k)}). ` : "") }); c.querySelectorAll("img,figure,button,script,style").forEach(x => x.remove()); return c.textContent.replace(/\s+/g, " ").trim() };

  /* ----- Trạng thái ----- */
  let A = null; // { root, title, series, next, Q:[{el,text,c:{}}], i, j, eng }
  let playing = false, tok = 0, sleepT = 0, sleepAt = 0, endStop = false, userScroll = 0, need = false;
  const parts = q => q ? (q.c[A.eng] || (q.c[A.eng] = split(q.text, LIM[A.eng] || 180))) : [];

  const build = () => { const r = A.root, Q = []; const h = cfg().title && document.querySelector(".rh h1"); if (h && h.textContent.trim()) Q.push({ el: h, text: h.textContent.replace(/\s+/g, " ").trim(), c: {} });
    r.querySelectorAll(":scope > p, :scope > h2, :scope > h3, :scope > h4, :scope > blockquote, :scope > ul > li, :scope > ol > li, :scope > figure > figcaption").forEach(el => { const text = textOf(el); if (/[\p{L}\p{N}]/u.test(text)) Q.push({ el, text, c: {} }) });
    A.Q = Q };
  const mark = () => { document.querySelectorAll(".tts-cur").forEach(x => x.classList.remove("tts-cur")); const q = A && A.Q[A.i]; if (!q) return; q.el.classList.add("tts-cur");
    if (cfg().follow && Date.now() - userScroll > 5000) { const b = q.el.getBoundingClientRect(); if (b.top < 90 || b.bottom > innerHeight - 140) { const rm = matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("rm"); scrollTo({ top: scrollY + b.top - innerHeight * .3, behavior: rm ? "auto" : "smooth" }); autoScroll = Date.now() } } };
  let autoScroll = 0; addEventListener("scroll", () => { if (playing && Date.now() - autoScroll > 900) userScroll = Date.now() }, { passive: true });

  const posKey = () => A ? `${A.eng}:${A.i}:${A.j}` : "";
  // Lấy trước 2 câu kế tiếp để không bị ngắt quãng
  const ahead = () => { let i = A.i, j = A.j, n = 0; while (n < 2) { j++; if (!A.Q[i]) return; if (j >= parts(A.Q[i]).length) { i++; j = 0; if (!A.Q[i]) return } const t = parts(A.Q[i])[j]; if (t) { clip(A.eng, t).catch(() => {}); n++ } } };
  const cutAll = () => { tok++; if (SOK) SY.cancel(); AU.pause(); AU.dataset.k = "" };

  const speak = () => {
    if (!A || !playing) return; const q = A.Q[A.i]; if (!q) return finish();
    const t = parts(q)[A.j]; if (t == null) { A.i++; A.j = 0; return speak() }
    if (A.j === 0) mark();
    const my = ++tok, c = cfg();
    if (A.eng === "sys") {
      draw(); const u = new SpeechSynthesisUtterance(t), v = sysVoice(); u.lang = v ? v.lang : "vi-VN"; if (v) u.voice = v; u.rate = +c.rate || 1; u.pitch = +c.pitch || 1;
      u.onend = () => { if (my !== tok || !playing) return; A.j++; speak() };
      u.onerror = e => { if (my !== tok) return; if (e.error === "interrupted" || e.error === "canceled") return; playing = false; draw(`Không đọc được (${e.error || "lỗi giọng đọc"}). Thử chọn giọng khác trong Cài đặt.`) };
      SY.speak(u); return;
    }
    const k = posKey();
    if (AU.dataset.k === k && AU.currentTime > 0 && !AU.ended) { setRate(); AU.play().then(() => draw(""), () => {}); draw(); return } // đọc tiếp chỗ vừa tạm dừng
    const slow = setTimeout(() => { if (my === tok && dlPct < 0) draw(A.eng === "web" ? "Đang tạo giọng đọc..." : "Đang tải giọng đọc...") }, 900);
    const p = clip(A.eng, t); ahead(); draw();
    p.then(url => { clearTimeout(slow); if (my !== tok || !playing) return;
      AU.src = url; AU.dataset.k = k; setRate();
      return AU.play().then(() => { if (my === tok) draw("") });
    }).catch(err => { clearTimeout(slow); if (my !== tok) return; fail(err) });
  };
  AU.addEventListener("ended", () => { if (!A || !playing || AU.dataset.k !== posKey()) return; A.j++; speak() });
  const setRate = () => { const r = +cfg().rate || 1; AU.defaultPlaybackRate = r; AU.playbackRate = r };
  // Giọng đang dùng bị lỗi: chuyển sang giọng khác còn dùng được, nếu không có thì dừng và báo
  const fail = err => {
    const was = A.eng, why = was === "cloud" ? (err && err.message) || CERR.azure : was === "web" ? "Không tải được giọng của web" + (navigator.onLine === false ? " vì máy đang mất mạng." : ". Thử tải lại trang.") : "Không đọc được.";
    if (err && err.name === "NotAllowedError") { playing = false; draw("Trình duyệt chặn tự phát âm thanh. Bấm nút phát để nghe tiếp."); return }
    const alt = was === "cloud" ? (viVoices().length ? "sys" : piperOk() && (piperReady() || cfg().dlok) ? "web" : "") : was === "web" && viVoices().length ? "sys" : "";
    if (!alt && was === "cloud" && piperOk()) { FB = "web"; A.eng = "web"; A.j = 0; playing = false; need = true; draw(); return } // hỏi tải giọng của web thay vì dừng hẳn
    if (alt) { FB = alt; A.eng = alt; A.j = 0; draw(`${why} Chuyển sang ${engName(alt)}.`); setTimeout(speak, 300); setTimeout(() => { if (playing && A) draw("") }, 7000); return }
    playing = false; draw(why);
  };
  const restartChunk = voice => { if (!A) return; const e = engine();
    if (!voice && A.eng !== "sys") { setRate(); return }
    if (voice && e !== A.eng) { A.eng = e; A.j = 0 }
    if (!playing) return; cutAll(); setTimeout(speak, 60) };
  const finish = () => { playing = false; tok++; draw(); document.querySelectorAll(".tts-cur").forEach(x => x.classList.remove("tts-cur"));
    if (A && A.next && cfg().next && !endStop) { SS.set("tts_auto", "1"); draw("Đang chuyển sang chương sau..."); setTimeout(() => { location.hash = A.next }, 900) } else { endStop = false; draw("Đã đọc hết chương.") } };

  const firstVisible = () => { if (scrollY < 200) return 0; const i = A.Q.findIndex(q => q.el.getBoundingClientRect().bottom > 100); return Math.max(0, i) };
  function play(from) {
    if (!OK() || !A) return; const e = engine(); if (e !== A.eng) { A.eng = e; A.j = 0 }
    if (from != null) { A.i = Math.max(0, Math.min(A.Q.length - 1, from)); A.j = 0 }
    if (A.eng !== "sys") unlock();
    if (A.eng === "web" && !piperReady() && !cfg().dlok) { need = true; bar(true); draw(); return } // hỏi trước khi tải 63 MB
    need = false; playing = true; userScroll = 0; tok++; if (SOK) SY.cancel(); bar(true); setTimeout(speak, 80);
  }
  function pause() { playing = false; tok++; if (SOK) SY.cancel(); AU.pause(); draw() }
  function stop(keepBar) { playing = false; need = false; cutAll(); clearTimeout(sleepT); sleepAt = 0; document.querySelectorAll(".tts-cur").forEach(x => x.classList.remove("tts-cur")); if (!keepBar) bar(false); tell() }
  const jump = d => { if (!A) return; A.i = Math.max(0, Math.min(A.Q.length - 1, A.i + d)); A.j = 0; if (playing) { cutAll(); setTimeout(speak, 60) } else { AU.dataset.k = ""; mark(); draw() } };

  /* ----- Hẹn giờ tắt ----- */
  const SLEEPS = [0, 15, 30, 60, -1]; // -1: hết chương này
  const sleepLbl = m => m === 0 ? "Hẹn giờ" : m === -1 ? "Hết chương" : m + " phút";
  const sleepSet = m => { clearTimeout(sleepT); sleepAt = 0; endStop = m === -1; if (m > 0) { sleepAt = Date.now() + m * 6e4; sleepT = setTimeout(() => { pause(); draw("Đã hết giờ hẹn, dừng đọc.") }, m * 6e4) } SL = m; draw() };
  let SL = 0;

  /* ----- Thông báo trạng thái (thanh phát và trang Cài đặt) ----- */
  const status = m => { if (A && B) draw(m); if (window.TTS && TTS.onStatus) TTS.onStatus(m) };

  /* ----- Thanh phát ----- */
  const ICO = { play: '<path d="M8 5v14l11-7z"/>', pause: '<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>', prev: '<path d="M6 5h2v14H6zM20 6v12l-9-6z"/>', next: '<path d="M16 5h2v14h-2zM4 6v12l9-6z"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>', head: '<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1v-6h3zM3 19a2 2 0 0 0 2 2h1v-6H3z"/>' };
  const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICO[k]}</svg>`;
  const RATES = [.75, 1, 1.25, 1.5, 1.75, 2];
  let B = null, msg = "", dockCleanup = null, dockRefresh = null;
  // Keep the player above the reader's mobile controls, including wrapped text
  // and safe-area padding. The settings panel uses the player's measured top.
  function watchDock() {
    dockCleanup?.();
    const player = B, body = document.body;
    let frame = 0, nav = null, ended = false;
    const style = (name, value) => { if (body.style.getPropertyValue(name) !== value) body.style.setProperty(name, value); };
    const update = () => {
      frame = 0;
      if (ended || B !== player || !player.isConnected) return;
      const next = document.querySelector(".mobile-reader-nav");
      if (next !== nav) { if (nav) observer?.unobserve(nav); nav = next; if (nav) observer?.observe(nav); }
      const height = nav && getComputedStyle(nav).position === "fixed" ? Math.ceil(nav.getBoundingClientRect().height) : 0;
      style("--tts-reader-nav-height", Math.max(0, height) + "px");
      style("--tts-settings-bottom", Math.ceil(Math.max(74, innerHeight - player.getBoundingClientRect().top + 12)) + "px");
    };
    const schedule = () => { if (!ended && !frame) frame = requestAnimationFrame(update); };
    const observer = window.ResizeObserver ? new ResizeObserver(schedule) : null;
    observer?.observe(player);
    addEventListener("resize", schedule, { passive: true });
    addEventListener("hashchange", schedule);
    document.addEventListener("fullscreenchange", schedule);
    window.visualViewport?.addEventListener("resize", schedule, { passive: true });
    dockRefresh = schedule;
    dockCleanup = () => {
      ended = true; if (frame) cancelAnimationFrame(frame); observer?.disconnect();
      removeEventListener("resize", schedule); removeEventListener("hashchange", schedule);
      document.removeEventListener("fullscreenchange", schedule);
      window.visualViewport?.removeEventListener("resize", schedule);
      body.style.removeProperty("--tts-reader-nav-height"); body.style.removeProperty("--tts-settings-bottom");
      dockCleanup = dockRefresh = null;
    };
    schedule();
  }
  const media = on => { const M = navigator.mediaSession; if (!M) return; try {
    if (!on) { M.metadata = null; ["play", "pause", "previoustrack", "nexttrack"].forEach(a => M.setActionHandler(a, null)); return }
    if (window.MediaMetadata) M.metadata = new MediaMetadata({ title: A.title || "Nghe truyện", artist: A.series || "", album: document.title });
    M.setActionHandler("play", () => play()); M.setActionHandler("pause", () => pause()); M.setActionHandler("previoustrack", () => jump(-1)); M.setActionHandler("nexttrack", () => jump(1)) } catch (e) {} };
  function bar(show) {
    document.body.classList.toggle("ttson", !!show); media(show && A);
    if (!show) { dockCleanup?.(); if (B) { B.remove(); B = null } return }
    if (!B) { B = document.createElement("div"); B.id = "ttsbar"; B.setAttribute("role", "region"); B.setAttribute("aria-label", "Nghe truyện"); document.body.appendChild(B);
      B.addEventListener("click", e => { const b = e.target.closest("[data-t]"); if (!b) return; const k = b.dataset.t;
        if (k === "pp") playing ? pause() : play(); else if (k === "pv") jump(-1); else if (k === "nx") jump(1); else if (k === "x") stop();
        else if (k === "dl") { set("dlok", true); play() }
        else if (k === "rt") { const c = cfg(), i = RATES.indexOf(+c.rate); set("rate", RATES[(i + 1) % RATES.length]) }
        else if (k === "sl") sleepSet(SLEEPS[(SLEEPS.indexOf(SL) + 1) % SLEEPS.length]);
        else if (k === "st" || k === "voice") { location.hash = "#cai-dat/nghe" } }); watchDock() }
    draw();
  }
  const tell = () => window.SEI?.task("nghe", playing ? "listening" : ""); // Seirin đeo tai nghe khi đang đọc thành tiếng
  function draw(m) {
    tell();
    if (m !== undefined) msg = m; if (!B || !A) return; const n = A.Q.length, i = Math.min(A.i, n - 1), c = cfg(), pc = parts(A.Q[i]).length || 1, pct = n ? Math.round(((A.i + (A.Q[i] ? A.j / pc : 0)) / n) * 100) : 0;
    const left = sleepAt ? Math.max(1, Math.round((sleepAt - Date.now()) / 6e4)) + " phút" : sleepLbl(SL);
    const noVi = A.eng === "sys" && !sysVoice();
    const sub = need ? `${cloudOn() || CDEAD ? "Chưa dùng được giọng tự nhiên" : "Máy chưa có giọng tiếng Việt"}. Tải giọng nữ của web (${PIPER.mb} MB, chỉ tải một lần) để nghe?`
      : msg ? esc(msg) : `${playing ? "Đang đọc" : "Tạm dừng ở"} đoạn ${i + 1}/${n} · ${esc(engName(A.eng))}${noVi ? ' · <a href="#cai-dat/nghe">Máy chưa có giọng tiếng Việt</a>' : ""}`;
    const markup = `<div class="ttsp" style="--p:${dlPct >= 0 ? dlPct : pct}%"></div><div class="ttsm"><span class="ttst"><b>${esc(A.title || "Chương này")}</b><small>${sub}</small></span>
<button type="button" class="ttsi" data-t="x" title="Tắt nghe truyện" aria-label="Tắt nghe truyện">${svg("x")}</button></div>
${need ? `<div class="ttsc"><button type="button" class="btn ttsdl" data-t="dl">Tải giọng và nghe</button><button type="button" class="ttsch" data-t="st">Chọn giọng khác</button></div>` : `<div class="ttsc"><button type="button" class="ttsch ttsvoice" data-t="voice" title="Chọn giọng đọc" aria-label="Đổi giọng đọc">${esc(engName(A.eng))}</button><button type="button" class="ttsch" data-t="rt" title="Tốc độ đọc" aria-label="Tốc độ đọc ${c.rate} lần">${(+c.rate).toString().replace(".", ",")}x</button>
<button type="button" class="ttsi" data-t="pv" title="Đoạn trước" aria-label="Đoạn trước">${svg("prev")}</button><button type="button" class="ttsi big" data-t="pp" title="${playing ? "Tạm dừng" : "Đọc tiếp"}" aria-label="${playing ? "Tạm dừng" : "Đọc tiếp"}">${svg(playing ? "pause" : "play")}</button><button type="button" class="ttsi" data-t="nx" title="Đoạn sau" aria-label="Đoạn sau">${svg("next")}</button>
<button type="button" class="ttsch" data-t="sl" title="Hẹn giờ tắt" aria-label="Hẹn giờ tắt: ${left}">${esc(left)}</button><button type="button" class="ttsi sm" data-t="st" title="Cài đặt nghe truyện" aria-label="Cài đặt nghe truyện">${svg("gear")}</button></div>`}`;
    // Preserve the voice button and focus across progress redraws.
    const controls = B.querySelector?.(".ttsc");
    if (!need && controls?.querySelector('[data-t="voice"]')) {
      const next = document.createElement("div");
      next.innerHTML = markup;
      B.querySelector(".ttsp").style.cssText = next.querySelector(".ttsp").style.cssText;
      B.querySelector(".ttst").innerHTML = next.querySelector(".ttst").innerHTML;
      for (const btn of next.querySelectorAll(".ttsc button")) {
        const old = controls.querySelector('[data-t="' + btn.dataset.t + '"]');
        if (!old) continue;
        if (old.innerHTML !== btn.innerHTML) old.innerHTML = btn.innerHTML;
        for (const a of btn.attributes) if(old.getAttribute(a.name)!==a.value) old.setAttribute(a.name,a.value);
      }
    } else B.innerHTML = markup;
    dockRefresh?.();
    msg = m !== undefined && /chuyển|hết giờ|hết chương|đăng nhập|hết lượt|bận|lỗi|chặn|không/i.test(m) ? msg : dlPct >= 0 ? msg : "";
    try { if (navigator.mediaSession) navigator.mediaSession.playbackState = playing ? "playing" : "paused" } catch (e) {}
  }

  /* ----- Gắn vào trang đọc ----- */
  function attach(o) {
    stop(); A = null; if (!OK() || !cfg().on || !o || !o.root || !o.root.isConnected) return;
    A = { root: o.root, title: o.title || "", series: o.series || "", next: o.next || "", Q: [], i: 0, j: 0, eng: engine() }; build(); if (!A.Q.length) { A = null; return }
    const meta = document.querySelector(".rh"); if (meta && !meta.querySelector(".ttsgo")) { const b = document.createElement("button"); b.type = "button"; b.className = "btn ttsgo"; b.innerHTML = `${svg("head")}<span>Nghe chương này</span>`; b.onclick = () => play(firstVisible()); meta.appendChild(b) }
    o.root.addEventListener("click", e => { if (!B || need || e.target.closest("a,button,img,figure") || String(getSelection && getSelection()).trim()) return; const p = e.target.closest(".tts-ok"); if (!p) return; const k = A.Q.findIndex(q => q.el === p); if (k >= 0) play(k) });
    A.Q.forEach(q => q.el.classList.add("tts-ok"));
    if (SS.get("tts_auto")) { SS.del("tts_auto"); setTimeout(() => { if (A && A.root === o.root) play(0) }, 700) }
  }
  function route() { if (SS.get("tts_auto")) { playing = false; tok++; if (SOK) SY.cancel(); AU.pause(); tell(); return } stop() }
  addEventListener("pagehide", () => { if (SOK) SY.cancel(); AU.pause() });

  /* ----- Nghe thử (trang Cài đặt) ----- */
  const SAMPLE = "Xin chào, đây là giọng đọc truyện của Kenrori. Chúc bạn nghe truyện vui vẻ.";
  const sample = async () => {
    const e = engine(), c = cfg(); if (SOK) SY.cancel(); AU.pause();
    if (e === "sys") { if (!SOK) return; const v = sysVoice(), u = new SpeechSynthesisUtterance(SAMPLE); u.lang = v ? v.lang : "vi-VN"; if (v) u.voice = v; u.rate = +c.rate || 1; u.pitch = +c.pitch || 1; SY.speak(u); return }
    unlock(); if (e === "web") set("dlok", true);
    const t = setTimeout(() => { if (dlPct < 0) status(e === "web" ? "Đang tạo giọng đọc..." : "Đang tải giọng đọc...") }, 500);
    try { const url = await clip(e, SAMPLE); clearTimeout(t); AU.src = url; AU.dataset.k = "thu"; setRate(); await AU.play(); status("") }
    catch (err) { clearTimeout(t); status(e === "cloud" ? (err && err.message) || CERR.azure : "Không tải được giọng của web. Kiểm tra mạng rồi thử lại.") }
  };
  const prefetch = async () => { set("dlok", true); try { await piperGet(); status("Đã tải xong, nghe được cả khi mất mạng.") } catch (e) { status("Không tải được giọng của web. Kiểm tra mạng rồi thử lại.") } };

  const css = document.createElement("style"); css.textContent = `
.ttsgo{margin:14px auto 0;display:inline-flex;align-items:center;gap:8px;border-radius:999px;padding:8px 16px;background:var(--s1);color:var(--tx);border:1px solid var(--bd);font-weight:600}.ttsgo:hover{border-color:var(--ac);color:var(--ac)}.ttsgo svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#ttsbar{position:fixed;left:50%;bottom:calc(var(--tts-reader-nav-height,0px) + 14px);transform:translateX(-50%);z-index:58;width:min(560px,calc(100vw - 24px));background:color-mix(in srgb,var(--bg) 88%,transparent);-webkit-backdrop-filter:blur(14px) saturate(1.3);backdrop-filter:blur(14px) saturate(1.3);border:1px solid var(--bd);border-radius:18px;box-shadow:0 18px 44px -16px #000c;overflow:hidden;padding:10px 12px 12px}
.ttsp{position:absolute;left:0;top:0;height:3px;width:var(--p);background:var(--ac);transition:width .4s}
.ttsm{display:flex;align-items:flex-start;gap:8px}.ttst{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.35;padding:2px 4px 0}.ttst b{font-size:.92rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ttst small{font-size:.78rem;color:var(--mu)}.ttst small a{color:var(--ac);text-decoration:underline}
.ttsc{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:6px;margin-top:6px}
.ttsi{width:40px;height:40px;border-radius:50%;border:0;background:none;color:var(--tx);display:grid;place-items:center;cursor:pointer;flex:none}.ttsi:hover{background:var(--s1)}.ttsi svg{width:20px;height:20px;fill:currentColor}.ttsi[data-t=x] svg,.ttsi[data-t=st] svg{fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}.ttsi[data-t=x]{width:32px;height:32px}.ttsi[data-t=x] svg{width:17px;height:17px}
.ttsi.big{width:52px;height:52px;background:var(--ac);color:var(--aci,#fff);margin:0 4px}.ttsi.big:hover{background:var(--ach,var(--ac))}.ttsi.big svg{width:24px;height:24px}.ttsi.sm svg{width:19px;height:19px}
.ttsvoice{max-width:145px;overflow:hidden;text-overflow:ellipsis}.ttsch{flex:none;min-width:70px;height:32px;border-radius:999px;border:1px solid var(--bd);background:var(--s1);color:var(--tx);font:inherit;font-size:.8rem;font-weight:700;padding:0 10px;cursor:pointer;white-space:nowrap;font-variant-numeric:tabular-nums}.ttsch:hover{border-color:var(--ac)}
#ttsbar .ttsdl{height:36px;border-radius:999px;padding:0 16px;background:var(--ac);color:var(--aci,#fff);border:0;font-weight:700}
#ttsbar button:focus-visible{outline:2px solid var(--ac);outline-offset:2px}
.rd .tts-cur{background:color-mix(in srgb,var(--ac) 14%,transparent);box-shadow:-10px 0 0 color-mix(in srgb,var(--ac) 14%,transparent),10px 0 0 color-mix(in srgb,var(--ac) 14%,transparent),inset 3px 0 0 var(--ac);border-radius:4px}
.rh h1.tts-cur{color:var(--ac)}body.ttson .rd .tts-ok{cursor:pointer}body.ttson .rd .tts-ok:hover:not(.tts-cur){background:color-mix(in srgb,var(--tx) 5%,transparent)}
body.ttson #app{padding-bottom:150px}body.ttson .fab,body.ttson #up{bottom:150px}body.ttson .rsp{--rsp-bottom:var(--tts-settings-bottom,206px)}body.ttson .kk{bottom:136px}
@media(max-width:600px){#ttsbar{bottom:calc(var(--tts-reader-nav-height,0px) + 8px);border-radius:16px;padding:8px 8px 10px}.ttsi{width:38px;height:38px}.ttsi.big{width:48px;height:48px}.ttsch{min-width:58px;padding:0 8px}}
@media(prefers-reduced-motion:reduce){.ttsp{transition:none}}`;
  document.head.appendChild(css);

  window.TTS = {
    get ok() { return OK() }, get playing() { return !!(playing && A) }, sysOk: SOK, cfg, set, voices: () => viVoices(), all: () => VO, pick: sysVoice, engine, engName, webVoices,
    piper: { ok: piperOk, ready: piperReady, mb: PIPER.mb, busy: () => dlPct >= 0, get: prefetch, remove: piperRemove },
    cloud: { on: cloudOn, login: loggedIn },
    attach, route, stop: () => stop(), sample, onVoices: null, onStatus: null, _split: split
  };
})();
