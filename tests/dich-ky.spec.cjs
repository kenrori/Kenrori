const {test,expect}=require('./khung.cjs');
// AI giả: trả lời theo từng bước của Dịch kỹ, ghi lại mọi yêu cầu
async function open(page,{type='gemini',model='gemini-3.6-flash',set,answers={}}={}){
  await page.goto('/');
  await page.setContent('<div id="kdw"></div>');
  for(const path of ['js/story.js','js/translation-quality.js','js/translator.js','js/dich.js'])await page.addScriptTag({path});
  await page.evaluate(({type,model,set,answers})=>{
    localStorage.setItem('kd_prov',JSON.stringify({type,key:'mock',model}));
    if(set)localStorage.setItem('kd_set',JSON.stringify(set));
    window.calls=[];window.answers=answers;
    const original=window.fetch;
    window.fetch=async(url,init)=>{
      if(!/generativelanguage/.test(String(url)))return original(url,init);
      const b=JSON.parse(init.body),sys=b.systemInstruction?.parts[0].text||'',t=b.contents[0].parts[0].text;
      const step=/đang đọc trước/.test(sys)?'doc':/^Đối chiếu lại/.test(t)?'sua':/^Bản dịch nháp dưới đây lệch/.test(t)?'xep':/BẢN DỊCH NHÁP/.test(t)?'bientap':/^\[\[/.test(t)?'soat':'dich';
      calls.push({step,sys,t,cfg:b.generationConfig});
      let a=answers[step]; if(Array.isArray(a))a=a[Math.min(calls.filter(c=>c.step===step).length,a.length)-1];
      if(a===429)return new Response('{}',{status:429});
      const j={candidates:[{content:{parts:[{text:a??'[]'}]},finishReason:'STOP'}]};
      return /stream/.test(url)?new Response('data: '+JSON.stringify(j)+'\n\n',{headers:{'content-type':'text/event-stream'}}):new Response(JSON.stringify(j),{headers:{'content-type':'application/json'}});
    };
    KDICH.mount(document.querySelector('#kdw'));
  },{type,model,set,answers});
  await expect(page.locator('#kd_pj option').first()).toBeAttached();
}
const steps=page=>page.evaluate(()=>calls.map(c=>c.step));
const go=async page=>{await page.click('#kd_go');await expect(page.locator('#kd_go')).toBeEnabled()};
const A='「春人くん、待ってよ」と美咲は言った。'.repeat(20), B='春人は振り返らなかった。';
const NOTES='KỂ | ngôi ba, gọi Haruto là cậu\nTÊN | 春人 = Haruto | nam\nTÊN | 美咲 = Misaki | nữ\nXƯNG | Misaki → Haruto | tớ – cậu | ở trường\nKHÓ | 待ってよ = lời gọi với theo, hơi dỗi';
const dai='"Haruto, chờ tớ với!" Misaki gọi với theo. '.repeat(20).trim();

test('Dịch kỹ: đọc trước, dịch, biên tập; ghi chú đi vào từng bước và được nhớ',async({page})=>{
  await open(page,{answers:{doc:NOTES,dich:dai+'\n\nCậu ấy đã không quay đầu lại.',bientap:dai+'\n\nHaruto không ngoảnh lại.'}});
  await expect(page.locator('#kd_rev')).toBeChecked();
  await page.fill('#kd_in',A+'\n'+B);await go(page);
  await expect(page.locator('#kd_out')).toHaveValue(dai+'\n\nHaruto không ngoảnh lại.');
  const c=await page.evaluate(()=>calls);
  expect(c.map(x=>x.step)).toEqual(['doc','dich','bientap']);
  for(const x of c.slice(1)){expect(x.sys).toContain('XƯNG | Misaki → Haruto | tớ – cậu');expect(x.sys).toContain('KHÓ | 待ってよ')}
  for(const x of c){expect(x.cfg.thinkingConfig.thinkingLevel).toBe('medium');expect(x.cfg.temperature).toBeUndefined()}
  expect(c[1].sys).toContain('Dịch hay:');
  await expect(page.locator('[data-kq-cast]')).toHaveValue('TÊN | 春人 = Haruto | nam\nTÊN | 美咲 = Misaki | nữ\nXƯNG | Misaki → Haruto | tớ – cậu | ở trường');
  // Dịch lại y nguyên thì lấy bản đã có, không tốn lượt
  await go(page);expect(await steps(page)).toHaveLength(3);
});

test('Dịch kỹ: sửa hồ sơ AI ghi thì dòng đó được khóa và bản dịch được làm lại theo',async({page})=>{
  await open(page,{answers:{doc:NOTES,dich:dai+'\n\nHaruto không ngoảnh lại.',bientap:dai+'\n\nHaruto không ngoảnh lại.'}});
  await page.fill('#kd_in',A+'\n'+B);await go(page);
  await page.locator('.ktr-top [data-kd-open="style"]').click();
  const cast=page.locator('[data-kq-cast]');
  await cast.fill((await cast.inputValue()).replace('tớ – cậu','em – anh'));await cast.blur();
  await expect(cast).toHaveValue(/Misaki → Haruto \| em – anh \| ở trường \| khóa/);
  await expect(cast).toHaveValue(/TÊN \| 春人 = Haruto \| nam\n/);
  await page.keyboard.press('Escape');
  const n=(await steps(page)).length;await go(page);
  const c=await page.evaluate(()=>calls);expect(c.length).toBeGreaterThan(n);
  expect(c.at(-1).sys).toContain('em – anh | ở trường | khóa');expect(c.at(-1).sys).not.toContain('tớ – cậu');
});

test('Dịch kỹ: chương sau nhận hồ sơ và đoạn cuối của chương trước',async({page})=>{
  await open(page,{answers:{doc:[NOTES,'KỂ | ngôi ba'],dich:dai,bientap:dai}});
  await page.setInputFiles('#kd_file',{name:'Bo.txt',mimeType:'text/plain',buffer:Buffer.from('第1話\n'+A+'\n第2話\n'+A)});
  await expect(page.locator('#kd_bk .tdxbl li')).toHaveCount(2);
  await go(page);await page.locator('#kd_bk [data-v="1"]').click();await go(page);
  const c=(await page.evaluate(()=>calls)).filter(x=>x.step==='doc'||x.step==='dich');
  expect(c[2].step).toBe('doc');expect(c[2].sys).toContain('HỒ SƠ ĐANG CÓ:\nTÊN | 春人 = Haruto');
  expect(c.at(-1).t).toContain('CUỐI CHƯƠNG TRƯỚC');expect(c.at(-1).t).toContain('chờ tớ với');
  expect(c.at(-1).sys).toContain('XƯNG | Misaki → Haruto');expect(c.at(-1).sys).not.toContain('KHÓ | 待ってよ');
});

test('Dịch kỹ: AI gộp đoạn thì xếp lại, đoạn sai số được dịch lại',async({page})=>{
  await open(page,{answers:{dich:'Hắn trả ba đồng. Rồi bỏ đi.',xep:'[1] Hắn trả ba đồng.\n[2] Rồi bỏ đi.',bientap:'Hắn trả ba đồng.\n\nRồi bỏ đi.',sua:'[1] Hắn trả 300 đồng.'}});
  await page.fill('#kd_in','He paid 300 coins.\nThen he left.');await go(page);
  await expect(page.locator('#kd_out')).toHaveValue('Hắn trả 300 đồng.\n\nRồi bỏ đi.');
  expect(await steps(page)).toEqual(['dich','xep','bientap','sua']); // đoạn ngắn thì khỏi đọc trước
});

test('Dịch kỹ: hết lượt ở bước biên tập thì giữ bản nháp, báo rõ, lần sau dịch lại',async({page})=>{
  await open(page,{answers:{doc:NOTES,dich:dai,bientap:[429,dai.replace('Misaki gọi','Misaki réo')]}});
  await page.fill('#kd_in',A);await go(page);
  await expect(page.locator('#kd_out')).toHaveValue(dai);await expect(page.locator('#kd_p')).toContainText('1/1 phần chưa được biên tập lại');
  await go(page);await expect(page.locator('#kd_out')).toHaveValue(/^"Haruto, chờ tớ với!" Misaki réo/);
});

test('Tắt Dịch kỹ: mỗi phần một lượt, suy nghĩ ít, lựa chọn được nhớ',async({page})=>{
  await open(page,{set:{rev:false},answers:{dich:dai}});
  await expect(page.locator('#kd_rev')).not.toBeChecked();
  await page.fill('#kd_in',A);await go(page);
  const c=await page.evaluate(()=>calls);expect(c.map(x=>x.step)).toEqual(['dich']);expect(c[0].cfg.thinkingConfig.thinkingLevel).toBe('low');
});
