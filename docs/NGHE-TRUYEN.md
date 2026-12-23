# Cài giọng tự nhiên cho Nghe truyện

Nghe truyện có sẵn hai nguồn giọng không cần cài gì: giọng trong máy người đọc và giọng nữ của web (tải khoảng 63 MB một lần, nghe được khi mất mạng). Tài liệu này chỉ dành cho giọng tự nhiên HoaiMy (nữ) và NamMinh (nam) của Microsoft, tạo trên máy chủ.

## Cần có

- Tài khoản Azure. Microsoft yêu cầu số điện thoại và thẻ tín dụng hoặc thẻ ghi nợ, không nhận thẻ trả trước.
- Quyền quản trị dự án Supabase của web.

## Các bước

1. Chạy [nghe-truyen.sql](../sql/nghe-truyen.sql) trên Supabase.
2. Đưa hàm [tts](../supabase/functions/tts/index.ts) lên Supabase, giữ bật kiểm tra JWT.
3. Trên Azure, tạo tài nguyên Speech: vùng **Japan East**, gói giá **Free F0**. Chọn đúng F0, gói S0 có tính tiền.
4. Mở tài nguyên vừa tạo, vào **Keys and Endpoint**, chép **KEY 1**.
5. Trên Supabase, mở **Edge Functions › Secrets**, thêm hai dòng:
   - `AZURE_SPEECH_KEY`: khóa vừa chép.
   - `AZURE_SPEECH_REGION`: `japaneast`.
6. Trong trang quản trị, Cài đặt trang web, bật "Giọng tự nhiên cho Nghe truyện" rồi lưu.

Không dán khóa vào chat, vào kho GitHub hay vào trang quản trị.

## Hạn mức

- Gói F0 cho 500.000 chữ cái mỗi tháng và 20 lần gọi mỗi phút. Mỗi đoạn truyện chỉ tạo một lần rồi lưu lại, người nghe sau không tốn thêm lượt.
- Hàm tự giới hạn 480.000 chữ cái mỗi tháng cho cả web và 40.000 chữ cái mỗi người mỗi ngày. Đổi bằng `TTS_MONTH`, `TTS_USER_DAY`.
- Kho âm thanh giữ tối đa 600 MB, đầy thì bỏ đoạn cũ nhất. Đổi bằng `TTS_STORE_MB`.
- Hết lượt hoặc máy chủ lỗi: trình phát tự chuyển sang giọng khác và báo lý do.
