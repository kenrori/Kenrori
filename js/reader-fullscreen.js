/* Fullscreen belongs to one reader session; late requests cannot revive it. */
(() => {
  "use strict";
  const doc = document, target = doc.documentElement;
  let active = null, operation = null, watching = false;
  const live = s => active === s && !s.disposed && s.root.isConnected && s.hash === location.hash;
  const fullscreen = () => doc.fullscreenElement || null;

  function watch() {
    const needed = !!(active || operation);
    if (needed === watching) return;
    watching = needed;
    for (const name of ["fullscreenchange", "fullscreenerror"]) {
      doc[needed ? "addEventListener" : "removeEventListener"](name, onFullscreen);
    }
  }
  function notify(s, text) { if (live(s) && typeof s.notify === "function") s.notify(text); }
  function paint(s, mode, preserve = true) {
    const wasOn = doc.body.classList.contains("reader-focus"), on = mode !== "off";
    const before = preserve && s.root.isConnected ? s.root.getBoundingClientRect().top : null;
    s.mode = mode;
    doc.body.classList.toggle("reader-focus", on);
    if (on) doc.body.dataset.readerFullscreen = mode;
    else delete doc.body.dataset.readerFullscreen;
    for (const button of s.buttons) {
      const label = mode === "native" ? "Thoát toàn màn hình" : mode === "focus" ? "Thoát chế độ tập trung" : "Toàn màn hình";
      button.setAttribute("aria-pressed", String(on));
      button.setAttribute("aria-label", label);
      button.title = label;
      const caption = button.querySelector("[data-fullscreen-label]");
      if (caption) caption.textContent = label;
    }
    // Hiding sticky headers must not move the paragraph currently being read.
    if (before !== null && wasOn !== on) {
      const delta = s.root.getBoundingClientRect().top - before;
      if (Math.abs(delta) > 0.5) window.scrollTo({ top: Math.max(0, window.scrollY + delta), behavior: "instant" });
    }
    window.ReaderProgress?.refresh();
  }
  function finish(op) {
    if (operation === op) operation = null;
    watch();
  }
  function exitOwned(op) {
    if (operation !== op || op.exiting || fullscreen() !== target) return;
    op.exiting = true;
    let result;
    try { result = doc.exitFullscreen(); }
    catch (error) { failedExit(op); return; }
    Promise.resolve(result).then(() => {
      op.exiting = false;
      if (!fullscreen()) finish(op);
      else if (fullscreen() === target) failedExit(op);
    }, () => failedExit(op));
  }
  function failedExit(op) {
    op.exiting = false;
    if (!fullscreen()) return finish(op);
    if (fullscreen() !== target) return;
    const s = op.session;
    if (live(s)) {
      s.wanted = true;
      paint(s, "native");
      notify(s, "Chưa thoát được toàn màn hình. Hãy dùng phím Esc hoặc nút thoát của trình duyệt.");
    }
  }
  function onFullscreen() {
    const op = operation;
    if (!op) return;
    const s = op.session;
    if (fullscreen() === target) {
      op.entered = true;
      if (live(s) && s.wanted && !op.exiting) paint(s, "native");
      else exitOwned(op);
    } else if (!fullscreen() && op.entered) {
      finish(op);
      if (live(s) && s.mode === "native") { s.wanted = false; paint(s, "off"); }
    }
  }
  function enter(s) {
    s.wanted = true;
    paint(s, "focus");
    // Never overlap requests from two chapters: a late completion targets the
    // same documentElement and could otherwise exit a newer reader's fullscreen.
    if (operation || fullscreen() || doc.fullscreenEnabled === false || typeof target.requestFullscreen !== "function") {
      notify(s, "Đã bật chế độ tập trung. Toàn màn hình hiện không khả dụng.");
      return;
    }
    const op = operation = { session: s, pending: true, entered: false, exiting: false };
    watch();
    const rejected = () => {
      op.pending = false;
      if (fullscreen() && op.entered) { onFullscreen(); return; }
      finish(op);
      if (live(s) && s.wanted) notify(s, "Trình duyệt không mở được toàn màn hình. Đã giữ chế độ tập trung.");
    };
    let request;
    // This call stays on the original click stack to retain user activation.
    try { request = target.requestFullscreen({ navigationUI: "hide" }); }
    catch (error) { rejected(); return; }
    Promise.resolve(request).then(() => {
      op.pending = false;
      if (operation !== op) return;
      if (fullscreen() === target) { op.entered = true; onFullscreen(); }
      else rejected();
    }, rejected);
  }
  function leave(s) {
    s.wanted = false;
    paint(s, "off");
    if (operation?.session === s) exitOwned(operation);
  }
  function stop() {
    const s = active;
    if (!s) return;
    active = null;
    s.disposed = true;
    s.wanted = false;
    for (const button of s.buttons) button.removeEventListener("click", s.click);
    doc.removeEventListener("keydown", s.key);
    paint(s, "off", false);
    if (operation?.session === s) exitOwned(operation);
    watch();
  }
  function attach({ root, buttons = [], notify: showMessage } = {}) {
    stop();
    if (!root?.isConnected) return () => {};
    const s = active = { root, buttons: Array.from(buttons).filter(Boolean), notify: showMessage, hash: location.hash, disposed: false, wanted: false, mode: "off" };
    s.click = () => { if (live(s)) s.wanted ? leave(s) : enter(s); else if (active === s) stop(); };
    s.key = e => { if (e.key === "Escape" && live(s) && s.wanted) leave(s); };
    for (const button of s.buttons) button.addEventListener("click", s.click);
    doc.addEventListener("keydown", s.key);
    paint(s, "off", false);
    watch();
    return () => { if (active === s) stop(); };
  }
  window.ReaderFullscreen = Object.freeze({ attach, stop });
})();
