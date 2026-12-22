/* Kenrori service worker: cài như ứng dụng và đọc lại chương đã mở khi mất mạng. */
const SHELL = "kenrori-shell-v8", READ = "kenrori-read-v1", MAX_READ = 400;
const SHELL_FILES = ["./", "./css/site.css", "./js/app.js", "./js/reader-fullscreen.js", "./js/reader-progress.js", "./js/tts.js", "./data.json", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png", "./fonts/beaufort-medium.woff", "./fonts/beaufort-bold.woff"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(SHELL_FILES)));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("kenrori-shell-") && k !== SHELL).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

async function trim() {
  const c = await caches.open(READ), ks = await c.keys();
  for (let i = 0; i < ks.length - MAX_READ; i++) await c.delete(ks[i]);
}
// Trang và dữ liệu: lấy bản mới trên mạng trước, mất mạng thì dùng bản đã lưu.
async function networkFirst(req, key, fallback) {
  const c = await caches.open(SHELL);
  try {
    const res = await fetch(req);
    if (res.ok) { try { await c.put(key, res.clone()); } catch (_) { /* Cache quota must not break online reading. */ } }
    return res;
  } catch (e) {
    return (await c.match(key, { ignoreSearch: true })) || (fallback && (await c.match(fallback))) || Response.error();
  }
}
// Chương và ảnh: hiện ngay bản đã lưu, đồng thời tải bản mới ở nền.
function staleWhileRevalidate(e) {
  const task = readAndRefresh(e.request);
  e.waitUntil(task.then(x => x.net).catch(() => {}));
  return task.then(x => x.hit || x.net);
}
async function readAndRefresh(request) {
  const c = await caches.open(READ), hit = await c.match(request);
  const net = fetch(request).then(async res => {
    if (res.ok || res.type === "opaque") { try { await c.put(request, res.clone()); await trim(); } catch (_) { /* Keep the network response even if storage is full. */ } }
    return res;
  }).catch(() => hit || Response.error());
  return { hit, net };
}

self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    if (/\/admin(\.html)?$/.test(u.pathname) || /\/(js\/(admin|emotes)|css\/admin)/.test(u.pathname) || u.pathname.includes("/truyen/")) return;
    // Code và giao diện: lấy bản mới trước, mất mạng thì dùng bản đã lưu
    if (/\.(js|css)$/.test(u.pathname)) { e.respondWith(networkFirst(r, u.origin + u.pathname)); return }
    // Cloudflare đổi /index.html thành /, nên chỉ giữ một bản ở "./"
    if (r.mode === "navigate") { e.respondWith(networkFirst(r, u.origin + u.pathname.replace(/\/index\.html$/, "/"), "./")); return }
    if (/\/(data|glossary)\.json$/.test(u.pathname)) { e.respondWith(networkFirst(r, u.origin + u.pathname)); return }
    if (/\.(txt|jpe?g|png|webp|gif|avif|vtt|woff2?)$/i.test(u.pathname)) { e.respondWith(staleWhileRevalidate(e)); return }
    return;
  }
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname) || u.hostname === "i.ytimg.com") e.respondWith(staleWhileRevalidate(e));
});
