# Codex · Kenrori

Đọc [quy trình chung](CONTRIBUTING.md) trước khi sửa. Mặc định Codex triển khai và kiểm thử. Nếu được giao review, chỉ đọc và báo phát hiện cho đến khi được giao sửa.

- Kiểm tra nhánh, commit gốc, thay đổi chưa commit và PR liên quan. Giữ nguyên phần việc đang làm của người khác. Dùng nhánh riêng cho công việc mới.
- Với thay đổi kiến trúc hoặc nhiều module, tra Graphify theo [hướng dẫn kiến trúc](ARCHITECTURE.md) trước. Khi có CLI, dùng `graphify query "tên hàm" --graph .github/graphify/output/graph.json`. Xác minh bằng mã và kiểm thử.
- Chạy kiểm thử liên quan, ghi rõ các lệnh, kết quả và giới hạn. Khi thiếu môi trường cục bộ, theo dõi GitHub Actions trên đúng commit của PR.
- Bàn giao theo [TASKS.md](TASKS.md). Khi nhận nhận xét từ Claude, đối chiếu với mã và thử tái hiện trước khi sửa. Không tự nhận Claude đã kiểm tra nếu chưa có kết quả.

Không lập chỉ mục hay đưa truyện, dữ liệu cá nhân, thông tin đăng nhập, webhook hoặc khóa bí mật vào báo cáo, commit hoặc Graphify.
