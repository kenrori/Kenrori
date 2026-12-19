# Kenrori – hướng dẫn Claude

- Với Claude.ai kết nối GitHub, chọn repository kenrori/Kenrori, nhánh main và thêm file này cùng `.github/graphify/output/GRAPH_REPORT.md` vào ngữ cảnh trước khi phân tích kiến trúc. Chọn phần liên quan trong `graph.json` khi cần. Chỉ dùng CLI nếu phiên làm việc thực sự có shell và Graphify.
- Kiểm tra `.github/graphify/output/SOURCE_COMMIT.txt` và đối chiếu với mã nguồn hiện tại. Nếu sơ đồ cũ hoặc chưa có, đọc mã nguồn trực tiếp; không giả định Graphify đã cập nhật.
- Dùng sơ đồ để định vị module, quan hệ gọi hàm và phạm vi tác động; mở mã nguồn và kiểm thử để xác nhận, đặc biệt với global JavaScript, event handler, DOM và Supabase. Cạnh suy luận không phải bằng chứng chắc chắn.
- Không xem dữ liệu truyện, dữ liệu người dùng, API key, webhook bí mật hoặc cấu hình database là đầu vào Graphify. Không đưa bí mật vào báo cáo, prompt hoặc commit.
- Giữ nguyên kiến trúc website tĩnh GitHub Pages/Supabase và chức năng hiện hành trừ khi người dùng yêu cầu thay đổi. Xem `README.md` và các kiểm thử trong `tests/`.
- Hướng dẫn vận hành: `.github/graphify/README.md`.
