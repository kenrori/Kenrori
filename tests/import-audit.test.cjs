const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), vm = require("node:vm"), path = require("node:path");
const K = require("../js/import-audit.js");
const row = (t, w = 1000, vol = "", extra = {}) => ({ t, w, vol, type: "text", ...extra });
test("missing, duplicated, reversed numbers and long chapters are flagged without mutation", () => {
  const rows = [row("Chương 1"), row("Chương 02"), row("Chương 03", 24000), row("Chương 05"), row("Chương 06"), row("Chương 06: extra"), row("Chương 02")];
  const before = JSON.stringify(rows), r = K.audit(rows);
  assert.match(r.messages.join(" "), /thiếu số 4/);
  assert.match(r.messages.join(" "), /trùng số 2, 6/);
  assert.match(r.messages.join(" "), /1 mục giảm số/);
  assert.ok(r.rows[2].some(x => x.includes("Dài bất thường")));
  assert.equal(JSON.stringify(rows), before);
});
test("volumes isolate numbering, no false gap before the first/after last, covers and fractional headings ignored", () => {
  const rows = [row("Chương 4", 1000, "Tập 1"), row("Chapter 5", 1000, "TẬP 1"), row("Chương 1", 1000, "Tập 2"), row("Chương 2", 1000, "Tập 2"), row("Chương 100", 0, "Tập 2", { cov: true }), row("Chương 1.5", 1000, "Tập 2"), row("STT 1: Chương 9", 1000, "Tập 2")];
  assert.deepEqual(K.audit(rows).messages, []);
  for (const label of ["Chương 5.1", "Chapter 34b", "Chương [Số]", "STT 4: Chương 12", "Chương 0"]) assert.equal(K.numberOf(label), null);
});
test("large gap summarized as range rather than allocating numbers", () => {
  assert.match(K.audit([row("Chương 1"), row("Chương 1000000000")]).messages[0], /2–999999999/);
});
test("split at paragraph start preserves ordered text and selection state", () => {
  const source = { t: "Chương 3", vol: "Tập 1", body: ["Đoạn thứ nhất.", "Đoạn thứ hai.", "Đoạn thứ ba."], imgs: [], w: 9, type: "text", on: true, vc: 2 };
  const old = JSON.stringify(source);
  const pos = source.body[0].length + 2;
  assert.equal(K.splitIndex(source.body, pos), 1);
  assert.equal(K.splitIndex(source.body, pos-1), 1);
  assert.equal(K.splitIndex(source.body, pos+1), -1);
  assert.equal(K.splitIndex(source.body, 0), -1);
  const [a,b] = K.split(source, 1, "Chương 4");
  assert.deepEqual([...a.body,...b.body], source.body);
  assert.equal(a.t, "Chương 3"); assert.equal(b.t, "Chương 4");
  assert.equal(a.w+b.w, 9); assert.equal(b.vol, source.vol);
  assert.equal(b.on, true); assert.equal(a.vc, undefined);
  assert.equal(JSON.stringify(source),old);
});
test("split rejects unsafe states, invalid split positions and missing name", () => {
  const source = { t: "Chương 3", vol: "", body: ["Line one", "Line two"], imgs: [], type: "text", on: false };
  for (const extra of [{imgs:["image"]},{orig:{}},{tr:1},{manual:"wait"},{resume26:{}},{externalLocked:true},{type:"img"},{body:["a\nb","c"]}]) assert.equal(K.split({...source,...extra},1,"New"),null);
  for (const idx of [0,2,1.5,NaN]) assert.equal(K.split(source,idx,"New"),null);
  assert.equal(K.split(source,1,""),null);
  assert.equal(K.split(source,1,"X".repeat(201)),null);
});
test("admin editor split handler uses the actual helper and preserves paragraphs on cancel and confirm", () => {
  const file = fs.readFileSync(path.join(__dirname,"../js/admin.js"),"utf8");
  const handler = file.slice(file.indexOf('$("#ie_split").onclick ='),file.indexOf('$("#ie_x").onclick ='));
  const source = { t: "Chương 3", vol: "", body: ["line one", "line two"], imgs: [], type: "text", on: true };
  const textarea = { selectionStart: 10, selectionEnd: 10 }, button = {};
  const sandbox = { IMP: [source], IE: { i: 0 }, impTrOn: false, ieDirty:()=>false, KImportAudit:K, $:s=>s==="#ie_text"?textarea:button, prompt:()=> "Chương 4", confirm:()=>false, log:()=>{}, alert:()=>{}, ieClose:()=>{}, impRender:()=>{}, impTrSync:()=>{}, import26:{soon:()=>{}} };
  vm.runInNewContext(handler,sandbox);
  button.onclick(); assert.equal(sandbox.IMP.length,1);
  sandbox.confirm=()=>true;
  button.onclick(); assert.equal(sandbox.IMP.length,2); assert.deepEqual(sandbox.IMP.flatMap(x=>x.body),source.body);
});
