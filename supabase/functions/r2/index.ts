// Hàm "r2" chạy trên Supabase Edge Functions: cấp đường dẫn tạm để trang quản trị đăng ảnh chương lên Cloudflare R2.
// Khóa R2 nằm trong Secrets của Supabase, không bao giờ gửi về trình duyệt, nên dùng được cả trên máy công cộng.
// Mỗi đường dẫn chỉ ghi được đúng một ảnh và hết hạn sau 10 phút. Cách cài: docs/KHO-ANH-R2.md.
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const J = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" } });
const env = (k) => (Deno.env.get(k) || "").trim();
const MIME = { webp: "image/webp", png: "image/png", gif: "image/gif", avif: "image/avif", jpg: "image/jpeg", jpeg: "image/jpeg" };
const TEST = /^_kiemtra\/kenrori-[a-z0-9]{4,20}\.png$/;
const LIFE = 600;

// Chỉ ảnh trong thư mục truyện. only: các bộ được giao (null = Quản trị viên, mọi bộ)
function okPath(p, only) {
  if (typeof p !== "string" || p.length > 300) return false;
  if (TEST.test(p)) return !only;
  const m = /^(?:novels|manga)\/([a-z0-9][a-z0-9-]*)\/(?:[\w-][\w.-]*\/)*[\w-][\w.-]*\.(?:jpe?g|png|webp|gif|avif)$/i.exec(p);
  return !!m && !p.includes("..") && (!only || only.has(m[1]));
}

const te = new TextEncoder(), hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const uri = (x) => encodeURIComponent(x).replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());
const mac = async (k, m) => new Uint8Array(await crypto.subtle.sign("HMAC", await crypto.subtle.importKey("raw", typeof k === "string" ? te.encode(k) : k, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]), te.encode(m)));
// Đường dẫn ký sẵn kiểu AWS SigV4, vùng "auto", dịch vụ "s3". Tiêu đề trong headers phải được gửi đúng y như lúc ký
async function presign(C, method, key, headers, at = new Date()) {
  const host = `${C.acc}.r2.cloudflarestorage.com`, path = "/" + uri(C.bucket) + "/" + key.split("/").map(uri).join("/"), amz = at.toISOString().replace(/[:-]|\.\d{3}/g, ""), scope = `${amz.slice(0, 8)}/auto/s3/aws4_request`;
  const H = { ...headers, host }, names = Object.keys(H).sort(), signed = names.join(";");
  const Q = Object.entries({ "X-Amz-Algorithm": "AWS4-HMAC-SHA256", "X-Amz-Credential": `${C.kid}/${scope}`, "X-Amz-Date": amz, "X-Amz-Expires": String(LIFE), "X-Amz-SignedHeaders": signed }).map(([k, v]) => uri(k) + "=" + uri(v)).sort().join("&");
  const canon = [method, path, Q, names.map((n) => `${n}:${H[n]}\n`).join(""), signed, "UNSIGNED-PAYLOAD"].join("\n");
  const sts = ["AWS4-HMAC-SHA256", amz, scope, hex(await crypto.subtle.digest("SHA-256", te.encode(canon)))].join("\n");
  let k = await mac("AWS4" + C.sec, amz.slice(0, 8)); for (const x of ["auto", "s3", "aws4_request"]) k = await mac(k, x);
  return `https://${host}${path}?${Q}&X-Amz-Signature=${hex(await mac(k, sts))}`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return J({ error: "bad" }, 405);
  try {
    const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: u } = await db.auth.getUser((req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, ""));
    if (!u || !u.user) return J({ error: "login" }, 401);
    const { data: pf } = await db.from("profiles").select("role,banned").eq("id", u.user.id).maybeSingle();
    if (!pf || pf.banned) return J({ error: "role" }, 403);
    let only = null;
    if (pf.role !== "admin") {
      const { data: t } = await db.from("tr_edit").select("slug").eq("user_id", u.user.id);
      if (!t || !t.length) return J({ error: "role" }, 403);
      only = new Set(t.map((x) => x.slug));
    }
    const b = await req.json().catch(() => null); if (!b) return J({ error: "bad" }, 400);

    const C = { acc: (/(?:^|[^0-9a-f])([0-9a-f]{32})(?![0-9a-f])/i.exec(env("R2_ENDPOINT")) || [])[1], bucket: env("R2_BUCKET"), kid: env("R2_ACCESS_KEY_ID"), sec: env("R2_SECRET_ACCESS_KEY") };
    // Chỉ nói tên ô còn thiếu, không bao giờ nói giá trị
    const missing = [["R2_ENDPOINT", C.acc], ["R2_BUCKET", /^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(C.bucket)], ["R2_ACCESS_KEY_ID", C.kid], ["R2_SECRET_ACCESS_KEY", C.sec]].filter((x) => !x[1]).map((x) => x[0]);
    if (b.a === "info") return J({ ready: !missing.length, missing });
    if (missing.length) return J({ error: "setup", missing }, 503);

    if (b.a === "put") {
      if (!okPath(b.p, only)) return J({ error: "path" }, 403);
      const headers = { "cache-control": TEST.test(b.p) ? "no-store" : "public, max-age=31536000, immutable", "content-type": MIME[b.p.split(".").pop().toLowerCase()] };
      return J({ url: await presign(C, "PUT", b.p, headers), headers });
    }
    if (b.a === "clean") { // xóa ảnh thử sau khi kiểm tra; ảnh truyện không xóa được bằng hàm này
      if (!TEST.test(b.p) || only) return J({ error: "path" }, 403);
      const r = await fetch(await presign(C, "DELETE", b.p, {}), { method: "DELETE" }); return J({ ok: r.ok || r.status === 404 });
    }
    return J({ error: "bad" }, 400);
  } catch { return J({ error: "server" }, 500) } // không trả chi tiết lỗi, tránh lộ cấu hình
});
