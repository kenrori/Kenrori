const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
test('Thư viện để sẵn đúng mã SHA-256 đã ghi, và mọi tệp đều có trong bảng',()=>{
 const doc=read('vendor/README.md');for(const f of fs.readdirSync(path.join(root,'vendor')).filter(f=>f!=='README.md')){
  const h=crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'vendor',f))).digest('hex');assert.ok(doc.includes('`'+f+'`')&&doc.includes('`'+h+'`'),f)}
});
test('Web và trang quản trị nạp thư viện đăng nhập từ chính web, tệp có thật',()=>{
 for(const f of ['js/sangtac.js','js/admin.js']){const s=read(f);assert.ok(!/jsdelivr\.net\/npm\/@supabase/.test(s),f);const m=s.match(/vendor\/supabase-js-[\d.]+\.js/g);assert.ok(m&&m.length===1,f);assert.ok(fs.existsSync(path.join(root,m[0])),m[0])}
});
