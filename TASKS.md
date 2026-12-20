# Nhận việc và bàn giao

Xem [issue đang mở](https://github.com/kenrori/Kenrori/issues) và [PR đang mở](https://github.com/kenrori/Kenrori/pulls) trước khi nhận việc. Dùng issue hoặc phần mô tả PR để theo dõi một nhiệm vụ. Không cần duy trì thêm danh sách trạng thái thủ công tại đây.

## Mẫu dùng trong issue hoặc PR

- Mục tiêu và cách xác nhận hoàn thành
- Phần không thay đổi
- Người triển khai và người kiểm tra
- Nhánh đích, nhánh làm việc, commit gốc và commit đang kiểm tra
- Tệp hoặc module liên quan, PR có thể xung đột
- Đã hoàn thành, việc còn lại và rủi ro
- Kiểm thử đã chạy, kết quả, liên kết Actions và phần chưa kiểm tra
- Bước tiếp theo và người nhận

## Khi đổi máy hoặc chuyển AI

Mở lại PR, đối chiếu commit mới nhất với bản bàn giao. Nếu có thay đổi, đọc phần diff mới trước khi tiếp tục. Phần chưa push sẽ không có trên máy khác. Dùng dữ liệu giả để mô tả lỗi.

**Lời nhắn ngắn cho Claude**

> Đọc CLAUDE.md và CONTRIBUTING.md. Review PR được chỉ định trên đúng commit mới nhất. Kiểm tra mất dữ liệu, sai nghĩa, quyền truy cập, mobile và các ca kiểm thử còn thiếu. Nêu vị trí, cách tái hiện, mức ảnh hưởng. Chỉ review.

**Lời nhắn ngắn cho Codex**

> Đọc AGENTS.md và CONTRIBUTING.md. Tiếp tục nhánh trong PR, kiểm chứng các nhận xét, sửa lỗi tái hiện được và chạy kiểm thử. Ghi rõ kết quả, giới hạn và commit mới nhất.
