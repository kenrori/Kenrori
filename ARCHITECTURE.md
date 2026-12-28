# Bản đồ mã nguồn Kenrori

## Trước khi sửa nhiều module

Đọc [báo cáo Graphify](.github/graphify/output/GRAPH_REPORT.md) và [commit nguồn](.github/graphify/output/SOURCE_COMMIT.txt). So sánh với nhánh đang làm, chú ý các tệp nguồn đã thay đổi. Commit chỉ cập nhật đồ thị có thể làm hai mã commit khác nhau. Nếu đồ thị thiếu hoặc cũ, tra mã nguồn trực tiếp.

Đồ thị chỉ hỗ trợ định vị. Kiểm tra lại script nạp động, sự kiện DOM, global JavaScript và tương tác Supabase. HTML, CSS, SQL không nằm trong đồ thị. Không chỉnh tay đầu ra hay commit cache. Tuân thủ [phạm vi lập chỉ mục](.github/graphify/README.md).

## Điểm vào và ranh giới

| Phạm vi | Mã cần đọc | Cần kiểm tra |
| --- | --- | --- |
| Website tĩnh | [index.html](index.html), [app.js](js/app.js), [site.css](css/site.css) | Thứ tự script, chuyển trang và phiên bản tài nguyên |
| Quản trị | [admin.html](admin.html), [admin.js](js/admin.js) | Script và tham số riêng của trang quản trị |
| Biên dịch | [dich.js](js/dich.js), [translator.js](js/translator.js), [translator.css](css/translator.css) | translator.js chỉ xếp lại ô của dich.js thành ba bước và bảng Cài đặt, trang quản trị không dùng. Chuyển bước, lưu chương, ô thiếu khóa AI |
| Bộ nhớ và chất lượng | [story.js](js/story.js), [translation-quality.js](js/translation-quality.js) | Dự án hiện tại, khôi phục, xung đột khi đổi thiết bị |
| Dọn ngắt đoạn khi nhập | [doan-van.js](js/doan-van.js) | Chỉ đổi chỗ xuống dòng và bỏ số trang, không được thêm bớt chữ. File lành phải giữ nguyên |
| Chương đăng hai lần | [chuong-trung.js](js/chuong-trung.js), [app.js](js/app.js), [admin.js](js/admin.js) | `KCT.nhom` chỉ nhận trùng khi cùng tập, cùng số, cùng tên riêng và độ dài gần nhau, vì "Chương 3" hay "Minh họa" thường là các phần khác nhau. Trang đọc lọc bằng `KCT.loc` ngay khi có data.json, `c._i` là vị trí thật cho liên kết sang Admin. So tên không phân biệt hoa thường vì lúc lưu web tự viết hoa. Thay bản dịch phải qua `KCT.thay` để giữ `ck`, bình luận gắn theo mã này |
| Tải trang | [index.html](index.html), cuối [app.js](js/app.js) | `D0` xin data.json từ dòng đầu. Trang trong `EARLY` vẽ ngay, phần `EXTRAS` (Sáng tác, Tu luyện, Gacha) tải ở nền; mã nào cần chúng thì gọi `whenExtras` hoặc chờ `loadExtras()`. `stOn`, `blOn` trả lời được khi chưa tải xong |
| Ảnh bìa | `covTag` trong [app.js](js/app.js), `putCov` trong [admin.js](js/admin.js) | `images/x.jpg` có bản nhỏ `images/x.s.webp` rộng 320px, trình duyệt tự chọn, thiếu thì lùi về ảnh gốc |
| Thông báo | [thong-bao.js](js/thong-bao.js), [thong-bao.css](css/thong-bao.css), [admin-thong-bao.js](js/admin-thong-bao.js) | Tin nằm ở `site.notices` trong data.json. `KTB.row` vẽ một tin cho cả web đọc và phần xem trước ở quản trị. Tin đã đọc nhớ ở khóa `tb` trên máy người đọc |
| Trang trí theo mùa | [mua.js](js/mua.js), [mua.css](css/mua.css) | Chỉ tải đúng ngày lễ (bảng `MUA_L` trong app.js), không hiện ở trang đọc, tắt được ở cả hai phía. Xem thử: `?mua=giang-sinh` |
| Sáng tác | [sangtac.js](js/sangtac.js), [dich.js](js/dich.js) | Rà soát chung và bảo toàn nội dung sửa tay |
| Công cụ | [cong-cu.js](js/cong-cu.js), [cong-cu.css](css/cong-cu.css), [img/cong-cu](img/cong-cu) | Trang `#cong-cu` nạp động. Phóng ảnh lấy `engine.js`, `ui.js` từ kho Kenrori-Upscaler trên GitHub Pages, sửa cách gọi phải khớp README bên đó |
| Kho ảnh R2 | [admin.js](js/admin.js), [hàm r2](supabase/functions/r2/index.ts), [cách cài](docs/KHO-ANH-R2.md) | Hàm `r2` giữ khóa trên máy chủ, kiểm tra vai trò rồi cấp đường dẫn ghi đúng một ảnh trong 10 phút (`r2Srv`). Khóa lưu trên máy riêng (`r2k`) vẫn dùng được và được ưu tiên. `r2Way` hỏi trước khi đăng ảnh sang GitHub |
| Tiện ích | [tien-ich.js](js/tien-ich.js), [tien-ich.css](css/tien-ich.css), [the-web.js](js/the-web.js), [the-web.css](css/the-web.css), [admin-projects.js](js/admin-projects.js) | Nạp khi mở `#tien-ich` hoặc khi ô tìm kiếm ra tiện ích (`loadTi` trong app.js). `KTI.intro` đọc ô Giới thiệu thành câu mở đầu, danh sách, phím tắt, nhóm định dạng; `KTI.guide` đọc ô Hướng dẫn thành các bước, bước đã làm nhớ ở khóa `tih:<tên>`. Thẻ website do `window.KTW` dựng, Admin dùng chung để xem trước. Nhãn chính là `cat` và `projectGroups` (tên, màu), nhãn phụ là `tags` và `projectTags`; website có thêm `lang`, `pin`, `adult`. Bìa có sẵn ở `img/bia`. |
| Chèn chữ vào ảnh | [chen-chu.js](js/chen-chu.js), [chen-chu-va.js](js/chen-chu-va.js), [chen-chu.css](css/chen-chu.css), [fonts/chu](fonts/chu) | Nạp khi mở `#cong-cu/chen-chu`. Phần vá nền và khớp ảnh chạy trong Worker. Ảnh gốc không bị ghi đè. Chất kim loại (`mt`) và tia sáng (`tia`) là thuộc tính của từng khối chữ. Danh sách phông nằm ở `PHONG` trong `chen-chu.js`: thêm phông thì chép file vào `fonts/chu`, ghi nguồn vào [NGUON.md](fonts/chu/NGUON.md) rồi thêm một mục, phông chỉ tải khi cuộn tới hoặc khi được chọn. [chen-chu-ai.js](js/chen-chu-ai.js) gửi ảnh tới dịch vụ AI bằng khóa của người dùng, chỉ khi họ bấm Đọc và dịch |
| Thẻ trích dẫn | [trich-dan.js](js/trich-dan.js), [trich-dan.css](css/trich-dan.css), [fonts/chu](fonts/chu) | Nạp khi bấm "Tạo thẻ trích dẫn" ở cuối chương hoặc "Làm thẻ ảnh" khi bôi đen (nút nằm trong `js/app.js`). Vẽ bằng canvas trên máy người đọc, không gửi dữ liệu. |
| Ảnh trong EPUB | [epub.js](js/epub.js), [dich.js](js/dich.js) | Ảnh cất riêng ở IndexedDB `kenrori-dich`, khóa `img:<id>`, không nằm trong file dự án xuất ra. Sửa một ảnh đi qua `window.KTPASS` |
| Sửa văn phong truyện convert | [convert.js](js/convert.js), [dich.js](js/dich.js), [doc-bo.js](js/doc-bo.js) | Mở bằng `#dich/convert`, bảng ba bước chỉ hiện khi ngôn ngữ gốc là "bản convert". convert.js dọn file, gom tên và đọc bảng AI trả về, việc dịch và lưu vẫn ở dich.js. File nhập đổi so với bản gốc nên luôn phải có nút trả lại. Tên bộ, tác giả ở `BK.meta`, bìa tự chọn nằm chung kho ảnh `img:<id>`. Trang đọc dùng đúng kết quả `KEPUB.weave` của file EPUB |
| Mascot Seirin | [seirin.js](js/seirin.js), [img/seirin](img/seirin), [SEIRIN_CANON.md](docs/SEIRIN_CANON.md) | Một bản trên mỗi trang. Báo việc thật qua `window.SEI.task`, `window.SEI.flash` (khai báo trong app.js), chỗ đứng riêng là phần tử có `data-seirin`. Ảnh giữ nguyên bản gốc của bộ kit |
| Nghe truyện | [tts.js](js/tts.js), [hàm tts](supabase/functions/tts/index.ts), [cách cài](docs/NGHE-TRUYEN.md) | Ba nguồn giọng: trong máy, Piper chạy trong trình duyệt, Azure qua Supabase. Khóa Azure chỉ ở máy chủ. Giọng đang chọn lỗi thì tự chuyển sang giọng khác |
| Đồng bộ Thư viện | [thu-vien.js](js/thu-vien.js), [hàm SQL](sql/dong-bo-thu-vien.sql) | Web vẫn đọc ghi `localStorage`; `ls.onw` báo có thay đổi. Ghép ba bên: bản lần trước (`lbs`), trên máy, trên tài khoản. Thêm khóa mới cần đồng bộ thì sửa `keysOf`, `read`, `write`, `merge` cùng lúc. Không đồng bộ ở chế độ máy công cộng. |
| Sao lưu thành viên | [admin-sao-luu.js](js/admin-sao-luu.js), [hàm SQL](sql/sao-luu-thanh-vien.sql), [khôi phục](sql/khoi-phuc-thanh-vien.cjs) | Chỉ đọc. Hàm `member_backup` đòi cả mật khẩu kiểm duyệt lẫn tài khoản quản trị đang đăng nhập. Bảng mới tự có trong bản sao lưu; bảng chứa bí mật phải thêm vào `skip`. Không đưa bản sao lưu vào kho mã. |
| Thư viện để sẵn | [vendor](vendor/README.md) | Nạp khi cần, không sửa tay, đổi bản thì sửa SHA-256 trong README. |
| Đổi tên miền | [chuyen-nha.js](js/chuyen-nha.js) | Chỉ nạp ở `kenrori.github.io` (thông báo, gửi dữ liệu) và ở `kenrori.pages.dev/#chuyen-nha` (nhận). Hai trang nói chuyện bằng `postMessage`, kiểm đúng địa chỉ hai bên. Không gửi phiên đăng nhập. Thêm khóa `localStorage` hay kho IndexedDB mới thì xem lại hàm `merge` |
| Ứng dụng cài đặt | [sw.js](sw.js) | Tải lại và bộ nhớ đệm khi đổi phiên bản |

## Luồng Translator

Trang `#dich` tạo `#kdw`. Bộ định tuyến nạp `js/dich.js` rồi gọi `KDICH.mount`. Công cụ công khai gắn `KTranslator` khi module có mặt. Cả ba chế độ đọc cùng `#kd_in` và `#kd_out`. Khi ghi từ chế độ Kiểm duyệt, phát sự kiện input để cập nhật lưu bản dịch. Dấu duyệt theo phiên khác với nội dung dự án đã lưu.

Dịch kỹ (`#kd_rev`, bật sẵn) chạy trong `runTr`: `readAhead` đọc cả chương, dịch từng phần, `KQuality.align` khi lệch đoạn, lượt biên tập qua `KQuality.choose` xét từng đoạn, rồi `repair` và `mend` sửa riêng đoạn nghi sai. Hồ sơ AI ghi nằm ở ô thứ sáu của bảng Chất lượng, lưu cùng `kt25:<dự án>`. Người dùng sửa hồ sơ thì dấu ở ô thứ bảy đổi, khóa bộ nhớ đoạn đổi theo và chương được dịch lại. AI tự thêm hồ sơ thì khóa giữ nguyên.

Biên tập dùng `rvMount` và `rvRun` chung với Sáng tác và quản trị. Sửa bộ phân tích phản hồi cần thử cả ba nơi. Kiểm tra các đường dẫn nạp trực tiếp và nạp động trước khi đổi tham số phiên bản.

## Kiểm thử theo phạm vi

- [Chuyển chế độ](tests/translator3.spec.cjs), [giao diện nhỏ và lưu chương](tests/ux-translation.spec.cjs).
- [Khôi phục sau lỗi dịch](tests/translation-failure.spec.cjs), [đồng bộ giữa hai máy](tests/story.spec.cjs).
- [Sáng tác và Discord](tests/author-discord.spec.cjs), [lọc ngôn ngữ](tests/review-vietnamese.test.cjs).
