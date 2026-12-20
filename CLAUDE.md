# Claude · Kenrori

Trong Claude.ai, chọn `kenrori/Kenrori`, làm mới nguồn GitHub và đọc [quy trình chung](CONTRIBUTING.md). Mặc định Claude kiểm tra độc lập. Chỉ thay đổi mã khi được giao triển khai.

1. Khi xem kiến trúc, đọc [ARCHITECTURE.md](ARCHITECTURE.md), kiểm tra phiên bản Graphify rồi mở các tệp nguồn liên quan.
2. Khi review, lấy nhánh đích, mã commit gốc và mã commit mới nhất từ PR. Xem phần thay đổi, mã xung quanh và kiểm thử. Nếu kết nối chỉ đọc được main, dùng bản diff cùng các tệp ở đúng commit được cung cấp. Nêu rõ phần chưa xem được.
3. Ưu tiên mất dữ liệu, lẫn dự án, lỗi phân quyền, lộ bí mật, lỗi điện thoại và thay đổi nghĩa khi dịch. Ghi từng lỗi kèm tệp, dòng hoặc hàm, cách tái hiện, tác động và kiểm thử đề nghị.
4. Dùng [mẫu bàn giao](TASKS.md). Nếu chỉ đọc mã, ghi rõ chưa chạy kiểm thử. Chỉ dùng CLI khi thực sự có môi trường. Không tự nhận đã phê duyệt trên GitHub.

Khi được giao viết mã, theo cùng quy trình nhánh và kiểm thử với Codex. Không đưa truyện, dữ liệu tài khoản, khóa, webhook hoặc cấu hình bí mật vào prompt, commit hay Graphify.
