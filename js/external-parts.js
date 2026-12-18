// Import-volume editor. Only missing parts are exported. Never execute imported markup.
(() => {
  const root=document.getElementById("external261");
  root.innerHTML='<details><summary style="cursor:pointer;font-weight:bold"></summary><p>Chỉ xuất các phần đang chờ. Giữ nguyên mã phần và mỗi dòng [img:n]. Bản đã ghép được khóa khi dịch lại, bỏ chọn để bạn đọc trước khi đăng.</p><div class="acts"><button data-do="json">Xuất JSON</button><button data-do="txt">Xuất TXT</button><button data-do="batch">Nhập hàng loạt</button><input type="file" hidden accept=".json,.txt"></div><select aria-label="Phần cần xử lý"></select><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(270px,100%),1fr));gap:12px"><label>Bản gốc<textarea readonly rows="12"></textarea></label><label>Bản dịch ngoài<textarea rows="12" placeholder="Dán bản dịch của riêng phần này"></textarea></label></div><div class="acts"><button data-do="source">Sao chép bản gốc</button><button data-do="context">Sao chép ngữ cảnh</button><button data-do="prompt">Sao chép kèm prompt dịch</button><button data-do="paste">Dán</button><button data-do="file">Nhập TXT</button><button data-do="check">Kiểm tra</button><button data-do="apply">Xác nhận và ghép</button></div><p role="status" style="white-space:pre-wrap;overflow-wrap:anywhere"></p></details>';
  const find=s=>root.querySelector(s),list=find("select"),[src,dst]=root.querySelectorAll("textarea"),file=find("input"),msg=find("p[role]");
  let rows=[],last,working=false;
  const report=t=>{msg.textContent=t};
  const original=x=>(x.orig||x).body.map(l=>l.replace(/^\u0000IMG(\d+)$/,"[img:$1]")).join("\n");
  function collect(){
    const result=[];
    for(const x of IMP){
      const state=x.resume26;
      if(!state||!x.manual||!state.C?.parts)continue;
      const {C,block}=state,cs=chunks(trPre(original(x)),block);
      // Recognize 2.6.0 checkpoints, but never infer missing translations from a chapter number alone.
      if(!C.external){
        const m=/phần (\d+)\/(\d+)/.exec(x.manual);
        if(!m||Number(m[2])!==cs.length||!cs[+m[1]-1]||C.parts[+m[1]-1]||x.ed)continue;
        C.external={[+m[1]-1]:{code:x.manual,draft:""}};
      }
      state.uid??=crypto.randomUUID();
      for(const [key,hole] of Object.entries(C.external)){
        const k=Number(key);
        if(!cs[k]||C.parts[k])continue;
        const id=state.uid+"-"+k+"-"+hashS(cs[k]);
        result.push({x,C,hole,k,id,source:cs[k],cs,label:[x.vol,x.t,"phần "+(k+1)+"/"+cs.length,hole.code].filter(Boolean).join(" · ")});
      }
    }
    return result;
  }
  function choose(){
    last=rows.find(r=>r.id===list.value);
    src.value=last?.source||"";dst.value=last?.hole.draft||"";report("");
  }
  function refresh(){
    const previous=list.value;
    rows=collect();root.hidden=!rows.length;
    find("summary").textContent="Xử lý phần bị lỗi · "+rows.length+" phần chờ nhập";
    list.replaceChildren(...rows.map(r=>new Option(r.label,r.id)));
    if(rows.some(r=>r.id===previous))list.value=previous;
    choose();
  }
  function validate(row,value){
    const text=value.trim();
    if(!text||text===row.source.trim()||text.includes("\u0000"))throw Error("Bản dịch trống, trùng bản gốc hoặc không hợp lệ.");
    const markers=s=>trParas(s).filter(l=>/^\[img:\d+\]$/.test(l)).join("|");
    if(markers(text)!==markers(row.source)||(text.match(/\[img:/g)||[]).length!==(row.source.match(/\[img:/g)||[]).length)
      throw Error(row.label+" · Cần giữ đúng mỗi dòng ảnh và thứ tự.");
    const issues=Q25.inspect(row.source,text).map(([i,,m])=>"Đoạn "+(i+1)+" · "+m);
    for(const [name,to] of trGl())if(row.source.includes(name)&&!text.includes(to))issues.push("Kiểm tra tên "+name+" → "+to);
    return issues;
  }
  function exportFile(format){
    const data=rows.map(r=>({id:r.id,label:r.label,source:r.source,translation:r.hole.draft||""}));
    const body=format==="json"?JSON.stringify(data,null,2):data.map(d=>"@@KEN "+d.id+"\n"+d.source+"\n@@VI\n"+d.translation+"\n@@END").join("\n\n");
    const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([body],{type:"text/plain;charset=utf-8"}));
    a.download="Kenrori-cho-dich."+format;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),20000);
    import26.soon();report("Điền translation trong JSON hoặc phần giữa @@VI và @@END trong TXT. Giữ nguyên nội dung nguồn.");
  }
  function parse(raw){
    const text=raw.replace(/^\uFEFF/,"").replace(/\r\n?/g,"\n").trim();
    if(text.startsWith("@@KEN ")){
      const items=text.split(/\n+(?=@@KEN )/).map(b=>/^@@KEN ([\w-]+)\n([\s\S]*?)\n@@VI\n([\s\S]*?)\n?@@END$/.exec(b));
      if(items.some(m=>!m))throw Error("Tệp TXT thiếu mã hoặc dấu phân cách.");
      return items.map(m=>({id:m[1],source:m[2],translation:m[3]}));
    }
    return JSON.parse(text);
  }
  async function apply(items){
    if(!Array.isArray(items)||!items.length)throw Error("Không có phần nào để nhập.");
    const current=collect(),seen=new Set(),updates=[],warnings=[];
    for(const item of items){
      const row=current.find(r=>r.id===item.id);
      if(!row||item.source!==row.source||seen.has(item.id)||typeof item.translation!=="string")throw Error("Sai kho, nguồn đã đổi, trùng mã hoặc phần đã ghép. Chưa nhập dữ liệu.");
      seen.add(item.id);
      if(!item.translation.trim())continue;
      warnings.push(...validate(row,item.translation));updates.push([row,item.translation.trim()]);
    }
    if(!updates.length)throw Error("Chưa điền bản dịch.");
    if(!confirm("Ghép và khóa "+updates.length+" phần? "+warnings.length+" cảnh báo.\n"+warnings.slice(0,6).join("\n")))return;
    const changed=new Map();
    for(const [r,text] of updates){
      r.C.parts[r.k]=text;r.C.locked=true;delete r.C.external[r.k];changed.set(r.x,r);
    }
    let remaining=0;
    for(const [x,r] of changed){
      if(Object.keys(r.C.external).length){x.manual="Còn "+Object.keys(r.C.external).length+" phần chờ nhập";continue}
      if(r.cs.every((_,k)=>r.C.parts[k]))await finish261(x,original(x),r.C);
      else {delete x.manual;x.on=true;remaining++}
    }
    impRender();impTrSync();await import26.save();
    const m="Đã nhập "+updates.length+" phần. "+(remaining?"Bấm Dịch các chương đã chọn để hoàn tất các phần còn thiếu.":"Kiểm tra bản dịch trước khi chọn đăng.");
    report(m);iProg(m);
  }
  const draft=()=>{if(last){last.hole.draft=dst.value;import26.soon()}};
  list.onchange=choose;dst.oninput=draft;
  function guard(fn){
    return async()=>{
      if(impTrOn||working)return report("Chờ dịch xong hoặc bấm Dừng trước.");
      working=true;
      try{await fn()}catch(e){report(e.message)}finally{working=false}
    };
  }
  for(const b of root.querySelectorAll("button")){
    b.type="button";b.className=b.dataset.do==="apply"?"":"sec";
    b.onclick=guard(async()=>{
      const r=last,k=b.dataset.do;
      if(!r)return;
      if(k==="txt"||k==="json")return exportFile(k);
      if(k==="batch"||k==="file"){
        file.value="";file.accept=k==="batch"?".txt,.json":".txt";
        file.onchange=guard(async()=>{
          const f=file.files[0];if(!f)return;
          if(f.size>33554432)throw Error("Tệp quá lớn.");
          const raw=await f.text();
          if(k==="batch")return apply(parse(raw));
          if(last!==r)throw Error("Hãy chọn lại phần cần nhập.");
          dst.value=raw;draft();
        });
        return file.click();
      }
      if(k==="check")return report(validate(r,dst.value).join("\n")||"Chưa thấy lỗi qua kiểm tra tại máy.");
      if(k==="apply")return apply([{id:r.id,source:r.source,translation:dst.value}]);
      if(k==="paste"){const t=await navigator.clipboard.readText();if(last===r){dst.value=t;draft()}return}
      const ctx=(r.C.parts[r.k-1]||"").slice(-900);
      let value=r.source;
      if(k!=="source"){
        impTrSync();
        const info=[r.label,import26.prompt(r.source,r.x.t),r.C.brief,ctx].filter(Boolean).join("\n");
        if(k==="context")value=info;
        else{
          const prior=$("#t_brief").value;
          try{$("#t_brief").value=r.C.brief||"";value=trSys(iq,r.x.t,r.source)+"\n"+import26.prompt(r.source,r.x.t)+"\n"+trUser(r.source,ctx)}
          finally{$("#t_brief").value=prior}
        }
      }
      await navigator.clipboard.writeText(value);report("Đã sao chép.");
    });
  }
  window.parts261={refresh,parse,apply};refresh();
})();
