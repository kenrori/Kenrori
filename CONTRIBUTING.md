# Làm việc trên Kenrori

[Codex](AGENTS.md) và [Claude](CLAUDE.md) dùng chung quy trình này. Chỉ dẫn của chủ dự án quyết định phạm vi và vai trò. Hướng dẫn này không tự gọi AI, tạo phí API hay cấp quyền GitHub.

## Từ yêu cầu đến pull request

1. Tìm issue hoặc PR đang mở cùng phạm vi. Ghi mục tiêu, điều không thay đổi, người sửa chính và cách kiểm chứng theo [TASKS.md](TASKS.md). Với thay đổi nhiều module, đọc [kiến trúc](ARCHITECTURE.md) và kiểm tra Graphify.
2. Bắt đầu từ main mới nhất hoặc nhánh công việc đã giao. Dùng nhánh riêng như `feature/translator-memory` hoặc `fix/review-labels`. Mỗi PR có một người sửa chính. Hai người làm song song nên tách tệp và nêu thứ tự tích hợp. Không force-push lên nhánh chung.
3. Giữ kiến trúc trang tĩnh (Cloudflare Pages là địa chỉ chính, GitHub Pages dự phòng) và Supabase, tương thích dữ liệu cũ, PC và điện thoại trừ khi yêu cầu nói khác. Với UI, xem [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md). Khi sửa lỗi, thêm trường hợp tái hiện nếu có thể.
4. Mở PR theo [mẫu](.github/pull_request_template.md). Người review kiểm tra đúng diff, nêu chứng cứ và phân biệt lỗi với đề xuất. Người sửa trả lời từng phát hiện và bổ sung kiểm thử. Nếu có commit mới, kiểm tra lại phần thay đổi.
5. Khi được giao merge, xác nhận đúng nhánh đích, không còn lỗi chặn và cả hai nhóm kiểm thử đạt ở commit cuối. Nếu workflow bị bỏ qua, ghi rõ và chạy kiểm thử tương đương. Sau merge thay đổi web, xác nhận Pages triển khai thành công phiên bản chứa thay đổi. Nếu phát sinh lỗi, dùng PR hoàn tác và kiểm tra lại dữ liệu liên quan.

## Kiểm thử

Có thể theo dõi **Source checks** và **Browser regression tests** trên GitHub từ điện thoại. Khi có shell, chạy từ thư mục gốc trong bản sao sạch. Cần Node.js, npm và Python 3. Dưới đây là các lệnh đã dùng trong CI cho Translator 3.0. Nếu phiên bản khác, theo cấu hình trong `.github/workflows/`.

```sh
node tests/check-source.cjs
node --test tests/*.test.cjs
npm install --no-save @playwright/test@1.62.1
npx playwright install --with-deps chromium webkit firefox
npx playwright test --browser=all
```

[Playwright](playwright.config.cjs) tự mở máy chủ thử nghiệm tại 127.0.0.1 cổng 8080. Chạy nhanh một nhóm bằng `npx playwright test tests/translator3.spec.cjs --browser=chromium`. Không commit gói cài tạm, báo cáo trình duyệt hoặc ảnh chứa dữ liệu thật.

## Dữ liệu và tài liệu

- Dùng dữ liệu giả và mô phỏng dịch vụ có phí hoặc có thao tác ghi. Không gửi thông báo Discord thật trong kiểm thử. Không ghi vào Supabase đang phục vụ người dùng. Bài kiểm thử trình duyệt lấy `test` từ `tests/khung.cjs`, không gọi thẳng `@playwright/test`: khung này chặn mọi lượt gọi tới Supabase thật, kể cả lượt chỉ đọc.
- Không đưa API key, service role, webhook, token, bản thảo riêng hoặc dữ liệu cá nhân vào kho công khai, prompt, log, ảnh hay artifact. Khi phát hiện bí mật, che giá trị và báo chủ dự án để thu hồi.
- Chỉ cập nhật tài liệu liên quan. [ROADMAP.md](ROADMAP.md) ghi dự kiến, [CHANGELOG.md](CHANGELOG.md) ghi thay đổi đã phát hành. GitHub Issues và PR lưu tiến độ thực tế.
