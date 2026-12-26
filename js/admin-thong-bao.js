/* Trang quản trị: mục Thông báo. Danh sách nằm ở data.site.notices, cách hiện ra nằm ở js/thong-bao.js (dùng chung để xem trước giống hệt trên web).
   Mỗi lần đăng, ghim, gỡ là lưu ngay, theo đúng cách lưu chung (báo khi có người khác vừa lưu, không ghi đè). */
(() => {
  const E = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const box = $("#p-tb"), MAX = 30, DRAFT = "tbdraft"; let edit = null; // mã tin đang sửa, null là tin mới
  const f = id => $("#tb_" + id), norm = () => KTB.all(data.site).map(n => ({ ...n }));
  box.innerHTML = `<h3>Thông báo</h3><p class="mu">Các tin thay nhau hiện trong dải một dòng ở trên cùng web, và nằm lại trong nút chuông để người đọc xem lại. Tiêu đề ngắn thì đọc trọn trong một dòng, dài thì chữ tự trôi ngang.</p>
<form id="tb_f"><h4 id="tb_ft">Tin mới</h4>
<div class="g2"><div class="full"><span class="tbl0" id="tb_kl">Loại tin</span><div class="tbk" role="radiogroup" aria-labelledby="tb_kl">${Object.entries(KTB.TYPES).map(([k, [n, p]], i) => `<label class="ntc ntc-${k}"><input type="radio" name="tb_k" value="${k}"${i ? "" : " checked"}><span><svg class="i" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>${n}</span></label>`).join("")}</div></div>
<div class="full"><label for="tb_t">Tiêu đề</label><input id="tb_t" maxlength="300" placeholder="Ví dụ: Jorge Joestar ra chương 17"><button type="button" class="sec sm tblk" id="tb_lk">Gắn link vào chữ</button></div>
<div class="full"><label for="tb_b">Nội dung <small>(không bắt buộc; bấm Xem thêm mới hiện)</small></label><textarea id="tb_b" rows="4" maxlength="2000"></textarea></div>
<div><label for="tb_u">Link <small>(không bắt buộc)</small></label><input id="tb_u" list="tb_us" placeholder="https://... hoặc chọn một bộ truyện"><datalist id="tb_us"></datalist></div><div><label for="tb_ul">Chữ trên nút link</label><input id="tb_ul" maxlength="30" placeholder="Xem thêm"></div>
<div><label for="tb_d">Hiện từ ngày</label><input id="tb_d" type="date"></div><div><label for="tb_end">Tự ẩn sau ngày <small>(để trống thì hiện mãi)</small></label><input id="tb_end" type="date"></div></div>
<label class="ck"><input type="checkbox" id="tb_pin"> Ghim để hiện đầu tiên</label><label class="ck"><input type="checkbox" id="tb_bell"> Chỉ để trong chuông, không hiện ở dải trên cùng</label>
<div class="tbpv"><small>Dải trên cùng</small><div id="tb_pb"></div><small>Trong chuông</small><ul class="ntc-l" id="tb_pv"></ul></div>
<div class="acts"><button id="tb_go">Đăng thông báo</button><button type="button" class="sec" id="tb_x" hidden>Hủy sửa</button></div></form>
<h4>Đã đăng <span class="cnt" id="tb_n"></span></h4><div class="lst" id="tb_l"></div>
<h4>Dải trên cùng</h4><div class="tbh"><label for="tb_s">Tự ẩn sau</label><select id="tb_s">${[[10, "10 giây"], [20, "20 giây"], [30, "30 giây"], [60, "1 phút"], [0, "Không tự ẩn"]].map(([v, t]) => `<option value="${v}">${t}</option>`).join("")}</select></div><p class="mu">Chỉ đếm lúc dải đang nằm trên màn hình. Người đọc bấm ✕ thì các tin đó không hiện lại ở dải nữa.</p>`;

  const sec = () => Number.isFinite(data.site?.noticeHide) ? data.site.noticeHide : 20;
  const form = () => { const b = f("b").value.replace(/\r/g, "").trim(), n = { id: edit || "t" + Date.now().toString(36), k: box.querySelector("[name=tb_k]:checked").value, t: f("t").value.replace(/\s+/g, " ").trim(), d: f("d").value || KTB.today() };
    if (b) n.b = b; const u = f("u").value.trim(); if (u) { n.u = u; const l = f("ul").value.trim(); if (l) n.ul = l } if (f("end").value) n.end = f("end").value; if (f("pin").checked) n.pin = true; if (f("bell").checked) n.bell = true; return n };
  const fill = n => { box.querySelector(`[name=tb_k][value="${KTB.TYPES[n.k] ? n.k : "tin"}"]`).checked = true; f("t").value = n.t || ""; f("b").value = n.b || ""; f("u").value = n.u || ""; f("ul").value = n.ul || ""; f("d").value = n.d || KTB.today(); f("end").value = n.end || ""; f("pin").checked = !!n.pin; f("bell").checked = !!n.bell; view() };
  function view() {
    const n = form(), o = f("pv").querySelector(".open"), x = { ...n, t: n.t || "Tiêu đề sẽ hiện ở đây" }; f("pv").innerHTML = KTB.row(x, !!o, true); f("pb").innerHTML = n.bell ? '<p class="mu">Tin này không hiện ở dải trên cùng.</p>' : `<div class="ntct-demo ntc ntc-${KTB.TYPES[x.k] ? x.k : "tin"}"><div class="ntct-w"><div class="ntct-l">${KTB.line(x)}</div></div><span class="ntct-x" aria-hidden="true">✕</span></div>`;
    f("go").textContent = edit ? "Lưu thay đổi" : n.d > KTB.today() ? "Hẹn ngày đăng" : "Đăng thông báo"; f("x").hidden = !edit; f("ft").textContent = edit ? "Sửa tin" : "Tin mới";
    if (!edit) n.t || n.b || n.u ? ls.set(DRAFT, JSON.stringify(n)) : ls.del(DRAFT);
  }
  const reset = () => { edit = null; ls.del(DRAFT); fill({ k: "tin" }) };
  const state = n => { const T = KTB.today(); return n.d && n.d > T ? ["Hẹn " + n.d.split("-").reverse().join("/"), "wait"] : n.end && n.end < T ? ["Đã hết hạn", "off"] : ["Đang hiện", "on"] };
  function draw() {
    const L = norm(); f("s").value = [10, 20, 30, 60, 0].includes(sec()) ? sec() : 20; f("n").textContent = L.length ? L.length + " tin" : "";
    f("us").innerHTML = (data.novels || []).slice(0, 400).map(s => `<option value="#novel/${E(s.slug)}">${E(s.title)}</option>`).join("");
    f("l").innerHTML = L.length ? L.map(n => { const [t, c] = state(n), k = KTB.TYPES[n.k] || KTB.TYPES.tin; return `<div class="li tbi" data-id="${E(n.id)}"><span class="lt">${E(KTB.plain(n.t))}<span class="tbs"><em class="tbs-${c}">${t}</em>${n.pin ? "<em>Đang ghim</em>" : ""}${n.bell ? "<em>Chỉ trong chuông</em>" : ""}<small>${k[0]}${n.end && c !== "off" ? `, đến ${n.end.split("-").reverse().join("/")}` : ""}</small></span></span><span class="isa"><button type="button" class="sec sm" data-a="pin">${n.pin ? "Bỏ ghim" : "Ghim"}</button><button type="button" class="sec sm" data-a="edit">Sửa</button><button type="button" class="sec sm" data-a="del">Gỡ</button></span></div>` }).join("") : '<p class="mu">Chưa có tin nào. Dải thông báo và nút chuông đang ẩn trên web.</p>';
  }
  // Đổi trên bản sao rồi mới lưu: lưu lỗi thì danh sách trở về như cũ
  const commit = async (L, msg) => { const old = [data.site.notices, data.site.announce]; data.site.notices = L; data.site.announce = { text: "", url: "" };
    try { await save(msg) } catch (e) { [data.site.notices, data.site.announce] = old; if (old[0] === undefined) delete data.site.notices; if (old[1] === undefined) delete data.site.announce; throw e } finally { draw() } };
  f("f").addEventListener("input", view); f("f").addEventListener("change", view);
  f("pv").addEventListener("click", e => { const b = e.target.closest("button.ntc-r"); if (b) KTB.flip(b); if (e.target.closest("a")) e.preventDefault() });
  f("f").onsubmit = e => { e.preventDefault(); run(async () => {
    const n = form(), L = norm(), i = L.findIndex(x => x.id === edit); if (!n.t) throw new Error("Hãy nhập tiêu đề thông báo."); if (n.u && !KTB.link(n.u)) throw new Error("Link phải bắt đầu bằng https:// hoặc là địa chỉ trong web dạng #novel/ten-bo.");
    if (n.u) n.u = KTB.link(n.u); if (n.end && n.end < n.d) throw new Error("Ngày tự ẩn phải sau ngày bắt đầu hiện."); if (i < 0 && L.length >= MAX) throw new Error(`Tối đa ${MAX} tin. Hãy gỡ bớt tin cũ.`);
    i < 0 ? L.unshift(n) : L[i] = n; await commit(L, (i < 0 ? "Thông báo: " : "Sửa thông báo: ") + n.t.slice(0, 60)); reset(); log(n.d > KTB.today() ? "✅ Đã hẹn. Tin tự hiện vào ngày bạn chọn." : "✅ Đã lưu thông báo. Web cập nhật sau 1–2 phút.") }) };
  f("x").onclick = reset; f("pb").addEventListener("click", e => { if (e.target.closest("a,button")) e.preventDefault() });
  f("s").onchange = () => { const v = +f("s").value, old = data.site.noticeHide; data.site.noticeHide = v; run(async () => { try { await save("Đổi thời gian tự ẩn thông báo") } catch (e) { data.site.noticeHide = old; if (old === undefined) delete data.site.noticeHide; throw e } finally { draw(); view() } log("✅ Đã lưu.") }) };
  // Gắn link vào chữ đang chọn ở tiêu đề hoặc nội dung (ô vừa gõ sau cùng)
  let last = f("t"), pos = [0, 0]; for (const x of [f("t"), f("b")]) for (const ev of ["select", "keyup", "pointerup", "blur"]) x.addEventListener(ev, () => { last = x; pos = [x.selectionStart, x.selectionEnd] });
  f("lk").onclick = () => { const [a, b] = pos, c = last.value.slice(a, b), w = c || prompt("Chữ sẽ gắn link, ví dụ: tại đây"); if (!w) return; const raw = prompt(`Link cho "${w}" (bắt đầu bằng https://)`, "https://"), u = KTB.link(raw); if (raw == null) return; if (!u || /[()]/.test(u)) return log("❌ Link phải bắt đầu bằng https:// và không có dấu ngoặc.");
    const v = `[${w.replace(/[\[\]\n]/g, " ").trim()}](${u})`, at = c ? a : last.value.length, gap = !c && last.value && !/\s$/.test(last.value) ? " " : ""; last.value = last.value.slice(0, at) + gap + v + last.value.slice(c ? b : at); last.focus(); pos = [last.value.length, last.value.length]; view() };
  f("l").onclick = e => { const b = e.target.closest("[data-a]"); if (!b) return; const id = b.closest("[data-id]").dataset.id, L = norm(), i = L.findIndex(x => x.id === id); if (i < 0) return;
    if (b.dataset.a === "edit") { edit = id; fill(L[i]); $("#tb_f").scrollIntoView({ block: "start" }); return f("t").focus({ preventScroll: true }) }
    if (b.dataset.a === "del") { if (!confirm(`Gỡ thông báo "${L[i].t}"?`)) return; const [n] = L.splice(i, 1); return run(async () => { await commit(L, "Gỡ thông báo: " + n.t.slice(0, 60)); if (edit === id) reset(); log("✅ Đã gỡ thông báo.") }) }
    L[i].pin ? delete L[i].pin : L[i].pin = true; run(async () => { await commit(L, (L[i].pin ? "Ghim" : "Bỏ ghim") + " thông báo: " + L[i].t.slice(0, 60)); log(L[i].pin ? "✅ Đã ghim." : "✅ Đã bỏ ghim.") }) };
  window.tbOpen = () => { draw(); if (box.dataset.on) return; box.dataset.on = "1"; let d = null; try { d = JSON.parse(ls.get(DRAFT) || "null") } catch (e) {} fill(d && typeof d === "object" ? d : { k: "tin" }) };
})();
