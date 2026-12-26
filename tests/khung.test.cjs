// Kiểm thử trình duyệt phải đi qua tests/khung.cjs để không gọi vào Supabase thật
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const L=fs.readdirSync(__dirname).filter(f=>f.endsWith('.spec.cjs')),read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
test('mọi bài *.spec.cjs lấy test từ khung chung, không gọi thẳng @playwright/test',()=>{
 assert.ok(L.length>40);
 for(const f of L){const s=read(f);assert.match(s,/require\((['"])\.\/khung\.cjs\1\)/,f);assert.ok(!/require\((['"])@playwright\/test\1\)/.test(s),f+' còn gọi thẳng @playwright/test')}
});
test('địa chỉ Supabase trong data.json và địa chỉ mới đều nằm trong phần chặn, trang của web thì không',()=>{
 const re=eval(read('khung.cjs').match(/MAY_CHU = (\/.+?\/i),/)[1]),u=JSON.parse(fs.readFileSync(path.join(__dirname,'../data.json'),'utf8')).site.sb.url;
 for(const x of [u,u+'/rest/v1/works?select=id','https://moi.supabase.co/functions/v1/x'])assert.match(x,re);
 for(const x of ['http://127.0.0.1:8080/vendor/supabase-js-2.121.0.js','https://kenrori.pages.dev/?a=https://x.supabase.co/'])assert.doesNotMatch(x,re);
});
