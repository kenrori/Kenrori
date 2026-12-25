const test=require('node:test'),assert=require('node:assert/strict'),{build}=require('../sql/khoi-phuc-thanh-vien.cjs'),fs=require('node:fs');
const U='22222222-2222-2222-2222-222222222222',B=()=>({app:'kenrori-thanh-vien',v:1,at:'2026-12-26T00:00:00Z',users:[],tables:{
 chapters:[{id:'c1',work_id:'w1',author_id:U,content:"Có $kr$ và 'nháy'"},{id:'c2',work_id:'w2',author_id:'x',content:'b'}],
 comments:[{id:9,parent_id:3,user_id:U},{id:3,parent_id:null,user_id:null}],works:[{id:'w1',author_id:U},{id:'w2',author_id:'x'}],profiles:[{id:U},{id:'x'}],zz_moi:[{user_id:U,k:'a'}],buffs:[]}});
const names=o=>build(B(),o).map(f=>f.name);
test('Khôi phục: bảng cha trước bảng con, bảng rỗng bỏ qua, bảng lạ xếp cuối',()=>assert.deepEqual(names(),['profiles-1','works-1','chapters-1','comments-1','zz_moi-1']));
test('Khôi phục: chỉ thêm dòng thiếu, chữ trong truyện không phá được câu lệnh',()=>{
 const S=build(B());for(const f of S){assert.match(f.sql,/on conflict do nothing;/);assert.doesNotMatch(f.sql.split('$kr')[0],/delete|update|truncate|drop/i);assert.match(f.sql,/^-- .*\nbegin;[\s\S]*commit;\n$/)}
 const c=S.find(f=>f.name==='chapters-1').sql;assert.match(c,/\$kr0\$\[[\s\S]*\$kr\$[\s\S]*\]\$kr0\$::jsonb/);
 const m=S.find(f=>f.name==='comments-1').sql;assert.ok(m.indexOf('"id":3')<m.indexOf('"id":9'),'bình luận gốc trước câu trả lời')
});
test('Khôi phục: chọn bảng hoặc một người, từ chối tệp lạ và tên cột lạ',()=>{
 assert.deepEqual(names({bang:['works']}),['works-1']);const f=build(B(),{nguoi:U});assert.deepEqual(f.map(x=>x.rows),[1,1,1,1,1]);
 assert.throws(()=>build(B(),{bang:['khong_co']}));assert.throws(()=>build({app:'kenrori',data:{}}));const x=B();x.tables={works:[{'id") values (1); drop table works; --':1}]};assert.throws(()=>build(x),/Tên không hợp lệ/)
});
test('Hàm trên máy chủ: đòi hai điều kiện, không mở cho khách, chặn các bảng bí mật',()=>{
 const s=fs.readFileSync('sql/sao-luu-thanh-vien.sql','utf8');assert.match(s,/if not public\.owner_ok\(p\)/);assert.match(s,/if not public\.is_admin\(\)/);assert.match(s,/revoke all on function public\.member_backup\([^)]*\) from public, anon;/);
 for(const t of ['comment_secret','comment_bans','kenrori_discord','chapter_read_seen'])assert.ok(s.includes(`'${t}'`),t);assert.doesNotMatch(s,/encrypted_password/)
});
