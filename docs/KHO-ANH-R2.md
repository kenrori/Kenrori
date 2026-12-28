# Cài khóa kho ảnh R2 trên máy chủ

Ảnh chương đăng lên Cloudflare R2. Khóa R2 nằm trong Secrets của Supabase, trình duyệt không bao giờ thấy, nên đăng được từ mọi máy, kể cả máy ở quán net.

## Các bước

1. Đưa hàm [r2](../supabase/functions/r2/index.ts) lên Supabase, giữ bật kiểm tra JWT.
2. Trên Cloudflare, mở **R2 Object Storage › Manage API tokens › Create Account API token**. Chọn quyền **Object Read & Write**, chỉ cho đúng kho ảnh.
3. Trên Supabase, mở **Edge Functions › Secrets**, thêm bốn dòng:
   - `R2_ENDPOINT`: đường dẫn S3 endpoint, dạng `https://….r2.cloudflarestorage.com`.
   - `R2_BUCKET`: tên kho ảnh.
   - `R2_ACCESS_KEY_ID`: Access Key ID.
   - `R2_SECRET_ACCESS_KEY`: Secret Access Key.
4. Trong trang quản trị, mở **Dung lượng và lịch sử**, mục Kho ảnh Cloudflare R2, bấm **Kiểm tra**. Trình duyệt phải đang đăng nhập tài khoản web có vai trò Quản trị viên.

Không dán khóa vào chat, vào kho GitHub hay gửi cho ai.

## Cách hoạt động

- Trang quản trị gửi tên ảnh cho hàm `r2`. Hàm kiểm tra tài khoản rồi trả về một đường dẫn chỉ ghi được đúng ảnh đó, hết hạn sau 10 phút.
- Quản trị viên ghi được mọi bộ. Người được giao truyện chỉ ghi được vào bộ của mình.
- Hàm không xóa được ảnh truyện, chỉ xóa ảnh thử của nút Kiểm tra.
- Mỗi ảnh tốn một lượt gọi hàm.

## Ở máy công cộng

Mở trang quản trị, bấm **Mở phiên máy công cộng**, đăng nhập tài khoản web. Xong việc bấm **Thoát máy công cộng**. Phiên này không cần mã GitHub, PIN hay khóa R2. Nó không chống được máy bị cài phần mềm ghi bàn phím.
