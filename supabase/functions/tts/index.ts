// Hàm "tts": tạo giọng đọc tiếng Việt bằng Azure Speech cho phần Nghe truyện.
// Mỗi đoạn chỉ tạo một lần rồi lưu vào kho "tts", ai nghe sau dùng lại tệp đó và không tốn lượt.
// Khóa nằm ở Supabase › Edge Functions › Secrets: AZURE_SPEECH_KEY, AZURE_SPEECH_REGION (ví dụ japaneast).
// Có thể đặt thêm: TTS_USER_DAY (chữ mỗi người mỗi ngày), TTS_MONTH (chữ cả web mỗi tháng), TTS_STORE_MB (dung lượng kho).
import { createClient } from "npm:@supabase/supabase-js@2";

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store"
};
const reply = (data, status = 200) => Response.json(data, { headers, status });
const VOICES = { "vi-VN-HoaiMyNeural": "hm", "vi-VN-NamMinhNeural": "nm" };
const MAX = 600;
const env = (k, d) => { const n = Number(Deno.env.get(k)); return Number.isFinite(n) && n > 0 ? n : d; };
const xml = s => s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[c]));
const sha = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, "0")).join("");

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response(null, { headers });
  if (req.method !== "POST") return reply({ error: "method" }, 405);
  const token = req.headers.get("authorization")?.match(/^Bearer ([^\s]+)$/i)?.[1];
  if (!token) return reply({ error: "login" });
  try {
    const db = createClient(Deno.env.get("SUPABASE_URL"), Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: { user }, error } = await db.auth.getUser(token);
    if (error || !user) return reply({ error: "login" });
    const body = await req.json().catch(() => null);
    const voice = body?.voice, text = typeof body?.text === "string" ? body.text.replace(/[\u0000-\u001f\u007f\ufffe\uffff]/g, " ").replace(/\s+/g, " ").trim() : "";
    if (!Object.hasOwn(VOICES, voice) || !text || text.length > MAX || !/[\p{L}\p{N}]/u.test(text)) return reply({ error: "bad" });

    const h = await sha(voice + "\n" + text), path = `${VOICES[voice]}/${h.slice(0, 2)}/${h}.mp3`, box = db.storage.from("tts"), url = box.getPublicUrl(path).data.publicUrl;
    const old = await db.from("tts_files").select("path").eq("path", path).maybeSingle();
    if (old.data) return reply({ url, hit: true });

    const key = Deno.env.get("AZURE_SPEECH_KEY"), region = Deno.env.get("AZURE_SPEECH_REGION");
    if (!key || !/^[a-z0-9]{3,30}$/.test(region || "") || old.error) return reply({ error: "setup" });

    const take = n => db.rpc("tts_take", { p_uid: user.id, p_chars: n, p_user_cap: env("TTS_USER_DAY", 40000), p_month_cap: env("TTS_MONTH", 480000) });
    const got = await take(text.length);
    if (got.error) return reply({ error: "setup" });
    if (got.data !== "ok") return reply({ error: ["banned", "user", "month"].includes(got.data) ? got.data : "azure" });

    let audio = null, why = "azure";
    try {
      const r = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
        method: "POST", signal: AbortSignal.timeout(20000), redirect: "error",
        headers: { "Ocp-Apim-Subscription-Key": key, "Content-Type": "application/ssml+xml", "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3", "User-Agent": "kenrori" },
        body: `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="vi-VN"><voice name="${voice}">${xml(text)}</voice></speak>`
      });
      if (r.ok) { const b = await r.arrayBuffer(); if (b.byteLength > 400) audio = b; }
      else why = r.status === 429 ? "busy" : r.status === 401 ? "setup" : r.status === 403 ? "month" : "azure";
    } catch { why = "azure"; }
    if (!audio) { await take(-text.length); return reply({ error: why }); } // không tạo được thì trả lại lượt

    const up = await box.upload(path, audio, { contentType: "audio/mpeg", cacheControl: "31536000", upsert: true });
    if (up.error) return reply({ error: "azure" });
    await db.from("tts_files").upsert({ path, bytes: audio.byteLength });
    await tidy(db, box, env("TTS_STORE_MB", 600) * 1048576).catch(() => {});
    return reply({ url });
  } catch { return reply({ error: "azure" }); }
});

// Kho miễn phí có hạn: vượt mức thì bỏ dần các đoạn cũ nhất, lần sau có người nghe sẽ tạo lại
async function tidy(db, box, cap) {
  const { data: used } = await db.rpc("tts_bytes"); if (!(Number(used) > cap)) return;
  const { data: L } = await db.from("tts_files").select("path").order("created_at", { ascending: true }).limit(100);
  const P = (L || []).map(x => x.path); if (!P.length) return;
  const gone = await box.remove(P); if (!gone.error) await db.from("tts_files").delete().in("path", P);
}
