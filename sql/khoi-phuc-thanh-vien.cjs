#!/usr/bin/env node
/* Đổi bản sao lưu thành viên (du-lieu.json trong tệp zip) thành các tệp SQL để khôi phục.
   Chỉ thêm dòng đang thiếu, không ghi đè và không xóa dòng nào đang có.

     node sql/khoi-phuc-thanh-vien.cjs du-lieu.json thu-muc-ra [--bang comments,chapters] [--nguoi <id tài khoản>]

   Chạy các tệp theo đúng số thứ tự trong SQL Editor của Supabase. Mỗi tệp là một giao dịch: lỗi thì tệp đó không đổi gì.
   Tài khoản đăng nhập (auth.users) không tạo lại được bằng SQL này. Mất cả project thì tạo lại tài khoản theo email trong du-lieu.json trước. */
const fs = require("node:fs"), path = require("node:path");
// Bảng cha đứng trước bảng con. Bảng mới chưa có tên ở đây thì xếp cuối
const ORDER = ["profiles", "game_config", "achievements", "items", "gc_chars", "gc_imports", "gc_dup_skip", "works", "chapters", "posts", "comments"];
// Cột chỉ tài khoản sở hữu dòng đó, dùng khi khôi phục cho một người
const WHO = ["user_id", "author_id", "owner", "reporter_id"];
const ident = s => { if (!/^[a-z_][a-z0-9_]*$/.test(s)) throw new Error("Tên không hợp lệ: " + s); return '"' + s + '"' };

function build(B, o = {}) {
  if (!B || B.app !== "kenrori-thanh-vien" || !B.tables) throw new Error("Đây không phải du-lieu.json của bản sao lưu thành viên");
  const max = o.max || 900000, out = [], names = Object.keys(B.tables).sort((a, b) => (ORDER.indexOf(a) + 1 || 99) - (ORDER.indexOf(b) + 1 || 99) || a.localeCompare(b));
  for (const t of o.bang || []) if (!B.tables[t]) throw new Error("Bản sao lưu không có bảng " + t);
  for (const t of names) {
    if (o.bang && !o.bang.includes(t)) continue;
    let R = B.tables[t];
    if (o.nguoi) R = R.filter(r => t === "profiles" ? r.id === o.nguoi : WHO.some(k => r[k] === o.nguoi));
    // Bình luận gốc phải có trước câu trả lời
    if (t === "comments") R = [...R].sort((a, b) => (a.parent_id != null) - (b.parent_id != null) || a.id - b.id);
    if (!R.length) continue;
    const cols = Object.keys(R[0]).map(ident).join(", "), T = "public." + ident(t);
    for (let i = 0, n = 1; i < R.length; n++) {
      const part = []; let size = 0; do { const s = JSON.stringify(R[i]); part.push(s); size += Buffer.byteLength(s); i++ } while (i < R.length && size < max);
      const js = "[" + part.join(",\n") + "]"; let tag = "$kr$"; for (let k = 0; js.includes(tag); k++) tag = `$kr${k}$`;
      out.push({ name: `${t}-${n}`, rows: part.length, sql: `-- ${t}: ${part.length} dòng, sao lưu lúc ${String(B.at).replace(/[^\w:.+-]/g, "")}
begin;
alter table ${T} disable trigger user;
insert into ${T} (${cols}) overriding system value
select ${cols} from jsonb_populate_recordset(null::${T}, ${tag}${js}${tag}::jsonb)
on conflict do nothing;
alter table ${T} enable trigger user;
${typeof R[0].id === "number" ? `select setval(pg_get_serial_sequence('${T}', 'id'), (select max(id) from ${T})) where pg_get_serial_sequence('${T}', 'id') is not null;\n` : ""}commit;
` });
    }
  }
  return out;
}
module.exports = { build };

if (require.main === module) {
  const a = process.argv.slice(2), opt = k => { const i = a.indexOf("--" + k); return i < 0 ? undefined : a.splice(i, 2)[1] }, bang = opt("bang"), nguoi = opt("nguoi"), [src, dir] = a;
  if (!src || !dir) { console.error("Cách dùng: node sql/khoi-phuc-thanh-vien.cjs du-lieu.json thu-muc-ra [--bang a,b] [--nguoi id]"); process.exit(1) }
  const F = build(JSON.parse(fs.readFileSync(src, "utf8")), { bang: bang && bang.split(","), nguoi });
  fs.mkdirSync(dir, { recursive: true }); F.forEach((f, i) => fs.writeFileSync(path.join(dir, String(i + 1).padStart(3, "0") + "-" + f.name + ".sql"), f.sql));
  console.log(`Đã tạo ${F.length} tệp, ${F.reduce((n, f) => n + f.rows, 0)} dòng.`);
}
