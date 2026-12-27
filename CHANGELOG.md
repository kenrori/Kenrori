# Lịch sử cập nhật Kenrori

Danh sách chọn lọc các thay đổi gần đây. Xem [lịch sử GitHub](https://github.com/kenrori/Kenrori/commits/main/) để tra các commit khác.

## Dịch kỹ

- Dịch truyện có chế độ Dịch kỹ, bật sẵn: AI đọc trước cả chương để ghi nhân vật và xưng hô, dịch từng phần ngắn, rồi đọc lại cùng bản gốc để sửa. Tắt đi thì mỗi phần chỉ tốn một lượt như trước.
- Tên và xưng hô AI ghi được nhớ theo dự án, xem và sửa ở Cài đặt, mục Văn phong. Dòng người dùng sửa được khóa lại.
- Bản dịch lệch số đoạn được xếp lại. Đoạn sai số, mất phủ định, thiếu câu hoặc chưa dịch được dịch lại riêng thay vì chỉ cảnh báo.
- Lời dặn dịch có ví dụ câu cứng và câu hay cho tiếng Nhật, Trung, Anh, Hàn. Gemini 3 trở lên dùng nhiệt độ mặc định theo khuyến nghị của Google.

## Dịch liền mạch

- Các phần của một chương được dịch lần lượt ở mọi tốc độ. Phần sau luôn nhận khoảng 1.500 ký tự bản dịch của phần trước để giữ xưng hô.
- Đoạn dịch lẫn chữ lạ (Trung, Ả Rập, Thái, Nga...) được dịch lại riêng, tối đa hai lượt. Đoạn vẫn còn lỗi thì hiện cảnh báo.

## Translator 3.0

- [PR #19](https://github.com/kenrori/Kenrori/pull/19) tích hợp Biên dịch, Biên tập và Kiểm duyệt trên PC và điện thoại. Bản dịch dùng chung giữa các chế độ. Dấu duyệt chỉ tồn tại trong phiên làm việc.
- Giữ bản dịch nhập tay khi đổi chương và cảnh báo khi số đoạn gốc và dịch không khớp.

## Rà soát văn phong trước 3.0

- [PR #18](https://github.com/kenrori/Kenrori/pull/18) lọc nhãn số đoạn bị lặp và bảo toàn chú thích.
- [PR #17](https://github.com/kenrori/Kenrori/pull/17) kiểm tra ngôn ngữ của nhận xét và đề xuất, thử lại phần lỗi.
