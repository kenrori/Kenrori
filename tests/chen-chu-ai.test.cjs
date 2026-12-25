// Đọc câu trả lời của AI (chữ trong ảnh) và nhận màu chữ gốc. Chạy bằng node --test, không cần trình duyệt.
const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),vm=require('node:vm');
const c=vm.createContext({window:{}});vm.runInContext(fs.readFileSync('js/chen-chu-ai.js','utf8'),c);const A=c.window.KCHUAI,J=x=>JSON.parse(JSON.stringify(x));
test('Đọc JSON: có rào ```, bị cắt giữa chừng, tọa độ theo điểm ảnh hoặc 0 đến 1',()=>{
 const one={box_2d:[100,200,300,600],text:'星',vi:'Sao',color:'#FFFFFF'};
 const a=J(A.parse('Đây:\n```json\n'+JSON.stringify([one])+'\n```'));assert.deepEqual(a,[{x:.2,y:.1,w:.4,h:.2,src:'星',vi:'Sao',color:'#ffffff',font:''}].map(x=>({...x,w:a[0].w,h:a[0].h})));assert.ok(Math.abs(a[0].w-.4)<1e-9&&Math.abs(a[0].h-.2)<1e-9);
 assert.equal(A.parse(JSON.stringify([one,one,{...one,vi:'Hai',box_2d:[500,0,700,90]}]).slice(0,-20)).length,1,'khối cụt thì bỏ, khối trùng chỉ giữ một');
 const p=J(A.parse(JSON.stringify([{...one,box_2d:[160,320,480,1200]}]),1600,1600))[0];assert.ok(Math.abs(p.x-.2)<1e-9&&Math.abs(p.h-.2)<1e-9);
 const q=J(A.parse(JSON.stringify([{...one,box_2d:[.1,.2,.3,.6]}])))[0];assert.ok(Math.abs(q.w-.4)<1e-9);
});
test('Đọc JSON: khung hỏng, khung ngược, màu lạ, chữ rỗng, không có chữ',()=>{
 const L=[{box_2d:[1,2,3],vi:'a'},{box_2d:[1,2,'x',4],vi:'b'},{box_2d:[10,10,10,900],vi:'c'},{box_2d:[0,0,500,500],vi:' '},null,'x',{box_2d:[900,800,100,-50],text:5,vi:'<img src=x>',color:'red'}];
 const r=J(A.parse(JSON.stringify(L)));assert.equal(r.length,1);assert.deepEqual([r[0].x,r[0].y,r[0].src,r[0].vi,r[0].color],[0,.1,'','<img src=x>','']);assert.deepEqual(J(A.parse('[]')),[]);assert.deepEqual(J(A.parse('Không có chữ: [ ]')),[]);assert.throws(()=>A.parse('Xin lỗi, tôi không đọc được.'),e=>e.bad===true);
});
const anh=(W,H,f)=>{const d=new Uint8ClampedArray(W*H*4);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const p=f(x,y),i=(y*W+x)*4;d[i]=p[0];d[i+1]=p[1];d[i+2]=p[2];d[i+3]=255}return {data:d,width:W,height:H}},net=(x,y)=>x>20&&x<180&&y>20&&y<80&&x%20<6;
test('Nhận màu: thoại đen trên nền trắng để trơn và giữ viền khung, chữ trắng quầng đỏ giữ quầng đỏ, AI báo sai màu vẫn nhận đúng',()=>{
 const a=A.look(anh(200,100,(x,y)=>net(x,y)||y<3?[10,10,10]:[255,255,255]),{src:'あいうえおか',color:'#111111'});assert.equal(a.tron,true);assert.equal(a.k.gr,0);assert.equal(a.c,'#0a0a0a');assert.equal(a.giu[50],1);assert.equal(a.giu[50*200+22],0);
 const near=(x,y)=>{for(let u=-6;u<7;u++)if(net(x+u,y))return true;return false},b=A.look(anh(200,100,(x,y)=>net(x,y)?[255,255,255]:near(x,y)?[200,20,30]:[90,95+x%9*4,120]),{src:'あいうえおか',color:'#ff0000'});
 assert.equal(b.c,'#ffffff');const [r,g]=[1,3].map(i=>parseInt(b.k.gc.slice(i,i+2),16));assert.ok(r>120&&r>g*2,b.k.gc);assert.ok(b.k.gr>0);
 const z=A.look(anh(60,60,()=>[128,128,128]),{src:'あ',color:''});assert.equal(z.c,'');
 assert.ok(A.em('あいうえ',400,100)>70&&A.em('あいうえ',400,100)<=100);
});
// Bìa mạng: chữ trên băng đen có hai viền vàng, và chữ bạc trên quầng đỏ rộng
const chu=(x,y,W)=>x>24&&x<W-24&&x%26<9;
test('Băng đen viền vàng: chỉ gỡ nét chữ, giữ hai viền dù chữ sát viền, vá mịn',()=>{
 const W=300,H=60,a=A.look(anh(W,H,(x,y)=>y>0&&y<4||y>54&&y<58?[250,214,130]:y>10&&y<52&&chu(x,y,W)?[255,253,240]:[62,50,44]),{src:'反派女帝是',color:'#fffdf0'});
 assert.equal(a.how,'min');for(const x of [5,30,150,290])for(const y of [2,56])assert.equal(a.giu[y*W+x],1,`viền ${x},${y}`);assert.ok(!a.giu[30*W+30],'ruột chữ không được giữ');assert.ok(a.vach&&a.grow<9);
});
test('Chữ bạc trên quầng đỏ rộng: giữ quầng, nới màu tới phần xám, đổi sang kiểu bạc',()=>{
 const W=400,H=160,a=A.look(anh(W,H,(x,y)=>{if(y>20&&y<140&&chu(x,y,W)){const v=255-Math.max(0,y-60)*1.3;return [v,v,v]}return [170-Math.abs(y-80)*.3,18,20]}),{src:'我的剑鞘',color:'#ffffff'});
 assert.equal(a.how,'min');assert.ok(a.tol>60,a.tol);assert.ok(a.grow<14);assert.equal(a.k.mt,'bac');
});
test('Kiểu phông AI trả về: chỉ nhận loại đã biết',()=>{const o={box_2d:[0,0,100,100],vi:'a'};const f=v=>A.parse(JSON.stringify([{...o,font:v}]))[0].font;assert.equal(f('brush'),'brush');assert.equal(f('Comic <b>'),'');assert.equal(f(undefined),'')});
