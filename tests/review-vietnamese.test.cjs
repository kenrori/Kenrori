const test = require("node:test");
const assert = require("node:assert/strict");
const window = {};
require("node:vm").runInNewContext(require("node:fs").readFileSync("js/dich.js", "utf8"), {
  window, document: { createElement: () => ({}), head: { appendChild() {} } }
});
async function run(lv, replies, opts = {}) {
  const calls = [];
  let used = 0;
  const result = await window.KDICH.rvRun({
    Q: ["Cô đi về."], o: {lv}, prog() {}, stopped: () => false,
    onUse() { used++ }, ai: async (msg, {sys}) => {
      calls.push({msg, sys});
      const value = replies.shift();
      if (value instanceof Error) throw value;
      return value;
    }, ...opts
  });
  return {result, calls, used};
}
test("coach retries only bad IDs, including a mixed-language reason", async () => {
  const {result, calls, used} = await run("coach", [
    "[1] Cô về. ||| Bỏ từ thừa.\n[2] Anh đi. ||| Cải thiện pacing.\n[3] 他走了 ||| Câu gọn hơn.",
    "[2] Anh đi. ||| Lược từ lặp.\n[3] Cậu về. ||| Bỏ từ thừa."
  ], {Q:["Cô đi về.", "Anh đi đi.", "Cậu đi về."]});
  assert.equal(used, 2);
  assert.doesNotMatch(calls[1].msg, /\[1\]/);
  assert.match(calls[1].sys, /tiếng Việt dễ hiểu/);
  assert.equal(result[0].s,"Cô về.");
  assert.equal(result[1].why,"Lược từ lặp.");
  assert.equal(result[2].s,"Cậu về.");
});
test("foreign source does not exempt English and Chinese output", async () => {
  for (const mode of ["light","polish","note"]) {
    const {result,calls} = await run(mode, ["[1] She went home.", "[1] 她回家了。"], {P:["She went home. 她回家了。"]});
    assert.equal(calls.length, 2);
    assert.deepEqual(Object.keys(result[0]), ["e"]);
  }
});
test("preserve names, approved terms, short Vietnamese and unchanged drafts", async () => {
  const Q = ["王明 ở New York.", "Anh tin em.", "Em ăn no."];
  const {result,used} = await run("light", ["[1] 王明 ở New York cùng White Knight.\n[2] Anh tin em.\n[3] Em no."], {Q,o:{lv:"light",gl:"A = White Knight"}});
  assert.equal(used,1);
  assert.ok(result.every(r=>r.s));
});
test("note accepts no issues, detects unnumbered English", async () => {
  const {result,used} = await run("note", ["No issues.", "KHÔNG CÓ"]);
  assert.equal(used,2);
  assert.equal(Object.keys(result[0]).length,0);
});
test("stop, service failures and truncated lines never overwrite draft", async () => {
  for (const replies of [[new Error("service unavailable")],["[1] Cô về\nnhà.",new Error("failed")]]) {
    const expected = replies.length;
    const {result,calls} = await run("light",replies);
    assert.equal(calls.length,expected);
    assert.ok(result[0].e && !result[0].s);
  }
  let count=0;
  const {calls}=await run("light",["[1] 她走了"],{stopped:()=>++count>1});
  assert.equal(calls.length,1);
});
test("paragraph 51: repeated label alone is not an edit", async () => {
  const Q = Array(51).fill("Cô nhìn ra cửa.");
  const reply = Q.map((q,i)=> "["+(i+1)+"] "+(i===50?"[51][51] ":"")+q).join("\n");
  const {result,used} = await run("polish",[reply],{Q});
  assert.equal(used,1);
  assert.equal(result[50].s,Q[50]);
});
test("preserve real references, reject invented and missing references", async () => {
  const Q = ["[1] Cô đi.", "Anh đến.[12]", "Em về."];
  const {result} = await run("light",["[1] [1] Cô về.\n[2] Anh về.\n[3] [9] Em đi.","[2] Anh về.\n[3] Em đi.[3]"],{Q});
  assert.equal(result[0].s,"[1] Cô về.");
  assert.ok(result[1].e && result[2].e);
});
