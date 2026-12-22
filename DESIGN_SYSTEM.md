# Giao diện Kenrori

Dùng [CSS chung](css/site.css) và quy ước của màn hình đang sửa. Đối chiếu [giao diện Translator](css/translator.css) khi cần ví dụ về bố cục nhiều chế độ.

- Dùng biến màu hiện có như `--bg`, `--s1`, `--tx`, `--mu`, `--bd`, `--ac` và `--aci`. Kiểm tra theme sáng, tối và màu nhấn khác mặc định. Giới hạn CSS theo vùng để tránh ảnh hưởng trang đọc và Admin.
- Giữ nhãn tiếng Việt ngắn, nêu hành động cụ thể. Kèm chữ cho trạng thái lỗi, đang chạy, đã lưu và chưa đồng bộ. Không chỉ dựa vào màu.
- Trên PC, ưu tiên đối chiếu hai cột khi đủ chỗ. Trên màn hình nhỏ, dùng tab hoặc xếp dọc. Nút thao tác chính nên cao ít nhất 44 px. Tránh thanh cố định che ô nhập và nút Dừng.
- Dùng button thật, label cho ô nhập, trạng thái chọn có thể đọc bằng công nghệ hỗ trợ. Kiểm tra thao tác Tab, Enter, vùng focus, phóng to và bàn phím ảo.
- Khi đổi chế độ, giữ nội dung người dùng đã sửa. Phân biệt rõ lưu trên máy, lưu trên kho và dữ liệu theo phiên. Lỗi giữa chừng cần chỉ ra phần chưa xong và cách tiếp tục.

## Trước khi giao

Thử 320, 390, 768 và 1360 px với tên chương dài, nội dung rỗng, đang xử lý và báo lỗi. Kiểm tra tràn ngang, mục lục, đổi chương, nút nhận sửa và hoàn tác nếu liên quan. Ghi rõ đâu là giả lập và đâu là thiết bị thật.

## Mascot

Mascot của Kenrori là Seirin (星鈴). Đọc [SEIRIN_CANON.md](docs/SEIRIN_CANON.md) trước khi dùng hoặc tạo hình mới. Dùng thẳng ảnh trong `img/seirin`, không vẽ lại, không lật ngang, không đổi màu mắt, nơ, trang phục hoặc tên.
