# Graphify cho Kenrori

Workflow GitHub Actions **Graphify knowledge graph** chạy trên main khi code JS/TS thay đổi, hoặc bấm Run workflow. Không cần API key/Claude Code/máy cá nhân. Dùng Graphify OSS 0.9.131, Python 3.12, AST code-only, không LLM. Vì repo public, chỉ chọn mã nguồn đã được Git theo dõi trong js/, sw.js và supabase/functions/; loại trừ các thư mục dữ liệu, cấu hình, secrets, code vendored/minified và file quá 2 MB. Không truy cập Supabase trực tiếp, không đọc truyện, ảnh, SQL, JSON dữ liệu, HTML/CSS hay tài liệu. Đồ thị có thể thiếu các liên kết runtime hoặc liên kết qua HTML/SQL.

GitHub Actions xây dựng graph mới trong thư mục tạm. Bước kiểm tra xác nhận graph có nodes/edges, giới hạn dung lượng và chặn các mẫu credential phổ biến. Kiểm tra mẫu không phải chứng nhận không có bí mật: repo và artifact đều public, không đưa bí mật vào mã nguồn. Artifact chỉ được tải lên sau khi kiểm tra; không upload cache/manifest/input. Job xuất bản chỉ chạy trên main, commit ba file `output/GRAPH_REPORT.md`, `output/graph.json` và `output/SOURCE_COMMIT.txt`. Không commit graph.html; tải artifact **kenrori-graphify** trong Actions để mở graph.html. Artifact giữ 14 ngày. Workflow không tự kích hoạt lại bởi các file đầu ra; push cạnh tranh bị từ chối thay vì force-push. Nếu bị từ chối, chạy lại workflow trên main mới nhất.

## Dùng với Claude.ai
1. Kết nối repo kenrori/Kenrori (main). Làm mới nội dung GitHub trong Project/chat.
2. Chọn CLAUDE.md và .github/graphify/output/GRAPH_REPORT.md; thêm graph.json nếu cần và phù hợp giới hạn ngữ cảnh.
3. Prompt: "Hãy đọc báo cáo Graphify, kiểm tra SOURCE_COMMIT.txt, xác định các file liên quan tới yêu cầu và đọc mã nguồn hiện tại trước khi sửa. Không suy đoán từ graph."
4. Claude.ai không tự chạy /graphify nếu không có CLI. Graph là tài liệu tham khảo; không thay thế source/tests.

## Dừng/tạm ngưng
Vào Actions → Graphify knowledge graph → Disable workflow. Không ảnh hưởng website; output cũ vẫn còn và có thể xóa qua commit riêng. Không cần cloud Graphify.
