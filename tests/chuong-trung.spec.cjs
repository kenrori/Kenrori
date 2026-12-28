// Chương đăng hai lần: người đọc chỉ thấy một lần, Admin chọn giữ bản nào, nhập lại file không sinh thêm bản trùng
const {test,expect}=require('./khung.cjs');
const ten=['Mở màn','Gặp gỡ','Lời hứa','Cơn mưa','Trở về'],chu=(i,m)=>`Đoạn mở đầu chương ${i}.\nCậu ${m?'bước vào':'đi vào'} lớp học lúc trời ${m?'vừa':'mới'} sáng.\n"Chào ${m?'mọi người':'cả lớp'}!"`;
const mot=(i,o)=>({t:`Chương ${i}: ${ten[i-1]}`,file:`novels/bo-thu/c${i}_my7a3yg${i}.txt`,words:20,date:'2026-12-01',...o});
// Chương 3, 4, 5 đăng lần hai, tên viết hoa khác đi như khi web tự viết hoa
const boThu=()=>({slug:'bo-thu',title:'Bộ Thử',format:'Web Novel',status:'Đang dịch',genres:['Học đường'],desc:'Mô tả.',author:'Ai Đó',country:'Nhật Bản',cover:'',chapters:[1,2,3,4,5].map(i=>mot(i)).concat([3,4,5].map(i=>mot(i,{t:`Chương ${i}: ${ten[i-1].toUpperCase()}`,file:`novels/bo-thu/c${i+3}_my7bhb0${i}.txt`,words:22,date:'2026-12-28'})))});
const D=()=>({rev:1,site:{},novels:[boThu(),{...boThu(),slug:'bo-hai',title:'Bộ Hai',chapters:[mot(1),{t:'Chương 3',vol:'Tập 1',file:'a.txt',words:900},{t:'Chương 3',vol:'Tập 1',file:'b.txt',words:890}]}],manga:[],tips:[],links:[],videos:[],projects:[]});
async function doc(page,hash,truoc){page.errs=[];page.on('pageerror',e=>page.errs.push(e.message));await page.route('**/data.json*',r=>r.fulfill({json:D()}));await page.route('**/novels/bo-thu/*.txt',r=>{const m=/c(\d)_(my7[ab])/.exec(r.request().url()),lai=m[2]==='my7b';return r.fulfill({contentType:'text/plain; charset=utf-8',body:chu(lai?m[1]-3:m[1],lai)})});if(truoc)await page.addInitScript(truoc);await page.goto('/'+hash,{waitUntil:'load'})}
async function vao(page,{ok=true}={}){page.errs=[];page.hoi=[];page.ok=ok;page.on('pageerror',e=>page.errs.push(e.message));page.on('dialog',d=>{page.hoi.push(d.message());page.ok?d.accept():d.dismiss()});
 await page.goto('/admin.html',{waitUntil:'domcontentloaded'});
 await page.evaluate(({D})=>{window.LUU=[];window.GIT=[];cfg={u:'a',r:'b',b:'main',t:'x'};sessionPin='123456';data=D;window.save=async m=>{tcapAll();LUU.push(m)};window.put=async(p,b)=>{GIT.push(p)};window.flush=async()=>{};window.dcNotify=()=>{};
  window.getText=async f=>{const m=/c(\d)_(my7[ab])/.exec(f),lai=m[2]==='my7b',i=lai?m[1]-3:+m[1];return `Đoạn mở đầu chương ${i}.\nCậu ${lai?'bước vào':'đi vào'} lớp học lúc trời ${lai?'vừa':'mới'} sáng.\n"Chào ${lai?'mọi người':'cả lớp'}!"`};
  document.querySelector('#gate').hidden=true;document.querySelector('#app').hidden=false;fillSel();dash()},{D:D()})}
const L=page=>page.evaluate(()=>data.novels[0].chapters);
const mo=page=>page.evaluate(()=>{tab('ws');wsOpen('novels',0)});
const nhap=(page,cach,muc)=>page.evaluate(({cach,muc})=>{tab('imp');impFill();document.querySelector('#i_ser').value='0';document.querySelector('#i_res').hidden=false;document.querySelector('#i_opt').open=true;IMP=muc.map(m=>({type:'text',vol:'',imgs:[],body:['Nội dung mới của '+m.t],w:9,on:true,...m}));impRender();if(cach){const s=document.querySelector('#i_dup');s.value=cach;s.onchange()}},{cach,muc});

test('Trang đọc: đếm, liệt kê và chuyển chương chỉ tính mỗi chương một lần',async({page})=>{
 await doc(page,'#home');await expect(page.locator('#app .obi',{hasText:/^5 chương/}).first()).toBeAttached();expect(await page.locator('#app').innerText()).not.toMatch(/8 chương/);
 await page.goto('/#novel/bo-thu');await expect(page.locator('.chr')).toHaveCount(5);await page.goto('/#novel/bo-thu/4');await expect(page.locator('.endc')).toContainText('chương mới nhất');await expect(page.locator('#app')).toContainText('đi vào lớp học');
 await page.goto('/#novel/bo-hai');await expect(page.locator('.chr')).toHaveCount(3);expect(page.errs).toEqual([]);
});
test('Bộ đang theo dõi vừa bớt chương: chương mới sau đó vẫn được báo',async({page})=>{
 await doc(page,'#home');expect(await page.evaluate(()=>{const s=DATA.novels[0];ls.set(seenK('novel','bo-thu'),8);const a=newOf('novel',s);s.chapters.push({t:'Chương 6: Mới'});return [a,newOf('novel',s)]})).toEqual([0,1]);
});
test('Tổng quan báo và mở thẳng tới chỗ xử lý; giữ bản mới rồi lưu ngay tại đó',async({page})=>{
 await vao(page);await page.evaluate(()=>tab('dash'));const dong=page.locator('.isr',{hasText:'Bộ Thử'});await expect(dong).toContainText('3 chương đăng hai lần');await expect(page.locator('.isr',{hasText:'Bộ Hai'})).not.toContainText('đăng hai lần');
 await dong.getByRole('button',{name:'Chọn bản giữ lại'}).click();await expect(page.locator('#dup_h')).toHaveText('3 chương đang đăng hai lần');await expect(page.locator('#ws_m')).toContainText('5 chương');await expect(page.locator('#ws_list .wsv .dpt')).toHaveCount(3);
 await page.click('[data-dup="moi"]');await expect(page.locator('#ws_dup')).toContainText('Đã bỏ 3 bản trùng, bộ còn 5 chương');expect(await L(page)).toHaveLength(8);await expect(page.locator('[data-dupl="ws_save"]')).toBeFocused();
 await page.click('[data-dupl="ws_save"]');await expect.poll(()=>page.evaluate(()=>LUU)).toEqual(['Bỏ 3 chương đăng trùng: Bộ Thử']);const c=await L(page);expect(c).toHaveLength(5);expect(c.map(x=>x.t.match(/\d/)[0])).toEqual(['1','2','3','4','5']);
 expect(c[2]).toEqual({t:'Chương 3: LỜI HỨA',file:'novels/bo-thu/c6_my7bhb03.txt',words:22,ck:'novels/bo-thu/c3_my7a3yg3.txt',date:'2026-12-01'});expect(c[1]).toEqual({t:'Chương 2: Gặp Gỡ',file:'novels/bo-thu/c2_my7a3yg2.txt',words:20,date:'2026-12-01'});await expect(page.locator('#ws_dup')).toBeHidden();expect(page.errs).toEqual([]);
});
test('Giữ bản cũ rồi Hoàn tác: không đổi gì; đang có thay đổi khác vẫn xử lý được',async({page})=>{
 await vao(page);await mo(page);await page.click('[data-dup="cu"]');await page.click('[data-dupl="ws_undo"]');await expect(page.locator('#dup_h')).toHaveText('3 chương đang đăng hai lần');expect(await L(page)).toHaveLength(8);expect(await page.evaluate(()=>LUU)).toEqual([]);
 await page.locator('[data-wrm="0"]').click();await page.click('[data-dup="cu"]');await page.click('#ws_save');await expect.poll(()=>page.evaluate(()=>LUU.length)).toBe(1);expect((await L(page)).map(x=>x.file)).toEqual([2,3,4,5].map(i=>`novels/bo-thu/c${i}_my7a3yg${i}.txt`));
});
for(const w of [1200,390])test(`So sánh hai bản và chọn từng chương, bề ngang ${w}`,async({page})=>{
 await page.setViewportSize({width:w,height:800});await vao(page);await mo(page);await page.click('#dup_o');await expect(page.locator('#dup_ap')).toBeDisabled();await page.click('[data-dsoi="0"]');
 const k=page.locator('#dpw');await expect(k).toBeVisible();await expect(page.locator('#dpw_x')).toBeFocused();await expect(page.locator('#dpw_n')).toHaveText('1/3');await expect(page.locator('#dpw_p')).toBeDisabled();await expect(page.locator('.dqr')).toHaveCount(3);await expect(page.locator('.dqr').nth(1)).toContainText('đi vào');await expect(page.locator('.dqr').nth(1)).toContainText('bước vào');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0);
 await page.click('[data-dg="moi"]');await expect(page.locator('#dpw_n')).toHaveText('2/3');await page.click('#dpw_p');await expect(page.locator('[data-dg="moi"]')).toHaveText('Đang chọn');await page.click('#dpw_s');await expect(page.locator('#dpw_n')).toHaveText('2/3');await page.click('[data-dg="cu"]');await expect(page.locator('#dpw_n')).toHaveText('3/3');await expect(page.locator('#dpw_s')).toBeDisabled();
 await page.keyboard.press('Escape');await expect(k).toBeHidden();await expect(page.locator('[data-dsoi="2"]')).toBeFocused();await page.locator('input[name="dup2"][value="ca2"]').check();await expect(page.locator('#dup_ap')).toHaveText('Áp dụng cho 3 chương đã chọn');
 await page.click('#dup_ap');await expect(page.locator('#ws_dup')).toContainText('Giữ cả hai bản của 1 chương');await page.click('#ws_save');await expect.poll(()=>page.evaluate(()=>LUU.length)).toBe(1);const c=await L(page);expect(c.map(x=>x.file.slice(14,16))).toEqual(['c1','c2','c6','c4','c5','c8']);expect(c[5].nd).toBe(1);await expect(page.locator('#ws_dup')).toBeHidden();expect(page.errs).toEqual([]);
});
test('Nhập lại file: tên khác kiểu viết hoa vẫn nhận ra, mặc định bỏ qua',async({page})=>{
 await vao(page);await page.evaluate(()=>{data.novels[0].chapters.length=5});await nhap(page,null,[{t:'Chương 4: cơn mưa'},{t:'Chương 5: trở về'},{t:'Chương 6: chuyến đi'}]);
 await expect(page.locator('#i_dupn')).toHaveText('2 chương đã chọn đã có trong bộ');await expect(page.locator('#i_list .co:visible')).toHaveCount(2);await page.click('#i_pub');await expect.poll(()=>page.evaluate(()=>LUU)).toEqual(['Nhập 1 chương: Bộ Thử']);expect(page.hoi[0]).toContain('Bỏ qua 2 chương trùng tên');const c=await L(page);expect(c).toHaveLength(6);expect(c[5].t).toBe('Chương 6: Chuyến Đi');
 // sửa tên trong danh sách thì số chương trùng đổi theo
 await nhap(page,null,[{t:'Chương 1: Khác hẳn'}]);await expect(page.locator('#i_dupw')).toBeHidden();await page.locator('[data-it="0"]').fill('Chương 1: MỞ màn');await expect(page.locator('#i_dupw')).toBeVisible();expect(page.errs).toEqual([]);
});
test('Nhập lại file, chọn Thay: nội dung mới vào chỗ cũ, không thêm chương, bình luận giữ mã',async({page})=>{
 await vao(page);await page.evaluate(()=>{data.novels[0].chapters.length=5});await nhap(page,'thay',[{t:'Chương 4: cơn mưa'},{t:'Chương 5: trở về'},{t:'Chương 6: chuyến đi'}]);await expect(page.locator('#i_dupg')).toContainText('nhận nội dung mới');await page.click('#i_pub');
 await expect.poll(()=>page.evaluate(()=>LUU)).toEqual(['Nhập 1 chương, Thay 2 chương: Bộ Thử']);expect(page.hoi[0]).toContain('bản mới của 2 chương đã có');const c=await L(page),g=await page.evaluate(()=>GIT);expect(c).toHaveLength(6);expect(c[3]).toMatchObject({t:'Chương 4: Cơn Mưa',file:g[0],ck:'novels/bo-thu/c4_my7a3yg4.txt',date:'2026-12-01'});expect(c[4].file).toBe(g[1]);
});
test('Nhập một chương chia hai phần cùng tên: cả hai vẫn hiện; vẫn đăng thêm bản trùng thì Admin báo',async({page})=>{
 await vao(page);await page.evaluate(()=>{data.novels[0].chapters.length=5});const p='Cậu bước vào lớp học, đặt cặp xuống bàn rồi nhìn ra cửa sổ.',q='Đêm đó mưa rơi không ngớt, tiếng sấm vọng từ phía núi xa.';await nhap(page,null,[{t:'Chương 7: Dài',body:[p]},{t:'Chương 7: Dài quá trời',body:[p]},{t:'Chương 7: Dài quá trời',body:[q]}]);await page.click('#i_pub');await expect.poll(async()=>(await L(page)).length).toBe(8);
 expect((await L(page)).map(x=>x.nd||0)).toEqual([0,0,0,0,0,0,0,1]);expect(await page.evaluate(()=>KCT.loc(data.novels[0].chapters).length)).toBe(8);
 await page.evaluate(()=>{data.novels[0].chapters.length=5;data.novels[0].chapters.forEach(c=>delete c.words)});await nhap(page,'them',[{t:'Chương 5: trở về'}]);await page.click('#i_pub');await expect.poll(async()=>(await L(page)).length).toBe(6);expect(page.hoi.at(-1)).toContain('đăng thêm bản thứ hai');expect(await page.evaluate(()=>KCT.nhom(data.novels[0].chapters).length)).toBe(1);
});
test('Thêm chương lẻ và đăng bản dịch: chương đã có thì hỏi thay, Hủy là không đăng',async({page})=>{
 await vao(page,{ok:false});await page.evaluate(()=>{data.novels[0].chapters.length=5});await mo(page);await page.locator('#ws_addb').evaluate(b=>b.click());await page.fill('#c_title','Chương 2: gặp gỡ');await page.fill('#c_text','Bản dịch lại.');await page.locator('#p-chap').evaluate(f=>f.requestSubmit());await expect.poll(()=>page.hoi.length).toBe(1);expect(page.hoi[0]).toContain('đã có');expect(await page.evaluate(()=>[GIT,LUU])).toEqual([[],[]]);
 page.ok=true;await page.locator('#p-chap').evaluate(f=>f.requestSubmit());await expect.poll(()=>page.evaluate(()=>LUU)).toEqual(['Thay chương: Bộ Thử - Chương 2: gặp gỡ']);let c=await L(page);expect(c).toHaveLength(5);expect(c[1].ck).toBe('novels/bo-thu/c2_my7a3yg2.txt');
 await page.evaluate(()=>{trRV=false;document.querySelector('#t_ser').value='0';document.querySelector('#t_title').value='Chương 2: Gặp Gỡ';document.querySelector('#t_vol').value='';document.querySelector('#t_out').value='Bản dịch thứ ba.';document.querySelector('#t_pub').onclick()});await expect.poll(()=>page.evaluate(()=>LUU.length)).toBe(2);c=await L(page);expect(c).toHaveLength(5);expect(c[1].ck).toBe('novels/bo-thu/c2_my7a3yg2.txt');expect(c[1].file).toBe(await page.evaluate(()=>GIT.at(-1)));
});
test('RSS và báo Discord không nhắc bản trùng, liên kết trỏ đúng chương người đọc thấy',async({page})=>{
 await vao(page);const r=await page.evaluate(()=>{const s=data.novels[0];s.chapters.push({t:'Chương 6: Mới tinh',file:'novels/bo-thu/c9_my7c0000.txt',words:20,date:'2026-12-29'});return [feedXml(),JSON.stringify(data)]});expect(r[0]).toContain('#novel/bo-thu/5</link>');expect(r[0]).not.toContain('my7bhb0');expect(r[0]).not.toContain('#novel/bo-thu/8<');expect(r[1]).not.toContain('"_i"');
});
