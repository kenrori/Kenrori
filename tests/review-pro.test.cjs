const test = require("node:test");
const assert = require("node:assert/strict");
const window = {};
require("node:vm").runInNewContext(require("node:fs").readFileSync("js/dich.js", "utf8"), {
  window, document: { createElement: () => ({}), head: { appendChild() {} } }
});
const K = window.KDICH;
test("Soát nhanh bắt lỗi thường gặp, bỏ qua tên riêng và đoạn ổn", () => {
  const L = K.rvQuick([
    "Anh ấy đi một cách chậm rãi. Anh ấy cảm thấy rất buồn. Anh ấy nhìn ánh mắt cô, ánh mắt ấy rất lạnh, rất xa lạ!!!",
    "Hà Nội đẹp, Hà Nội vui.",
    "Gió lùa qua khe cửa."
  ], ["Hà Nội"]);
  const kinds = L[0].map(x => x.k);
  for (const k of ["Lặp từ", "Đầu câu lặp", "Văn cứng", "Đại từ lặp", "Từ mức độ", "Kể thay vì tả", "Dấu câu"]) assert.ok(kinds.includes(k), k);
  assert.equal(L[1].length, 0);
  assert.equal(L[2].length, 0);
});
test("Soát nhanh: câu quá dài và dẫn thoại lặp", () => {
  const long = Array.from({ length: 60 }, (_, i) => "chữ" + "abcdefghij"[i % 10]).join(" ") + ".";
  const L = K.rvQuick([long, '"Đi thôi," Lan nói.', '"Ừ," Minh đáp.', '"Nhanh lên," Lan nói.']);
  assert.ok(L[0].some(x => x.k === "Câu dài"));
  assert.ok(L[3].some(x => x.k === "Dẫn thoại lặp"));
});
test("Biên tập chuyên nghiệp trả bản sửa kèm lý do, lời dặn giữ cốt truyện", async () => {
  let sys = "";
  const R = await K.rvRun({ Q: ["Cô cảm thấy rất sợ."], o: { lv: "pro", focus: "Cảm xúc và điểm nhìn" }, prog() {}, stopped: () => false,
    ai: async (m, o) => { sys = o.sys; return "[1] Tay cô run lên. ||| Thay 'cảm thấy sợ' bằng bàn tay run." } });
  assert.equal(R[0].s, "Tay cô run lên.");
  assert.match(R[0].why, /bàn tay run/);
  assert.match(sys, /BIÊN TẬP CHUYÊN NGHIỆP/);
  assert.match(sys, /Không thêm sự kiện/);
  assert.match(sys, /Ưu tiên: Cảm xúc và điểm nhìn/);
  assert.equal(K.RVL.pro, "Biên tập chuyên nghiệp");
});
