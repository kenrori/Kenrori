-- Nghe truyện bằng giọng máy chủ. Bảng tts_files, tts_use, kho "tts" và hai hàm tts_take, tts_bytes đã có sẵn.
-- Còn thiếu: quyền để hàm "tts" ghi sổ các đoạn đã tạo. Chỉ mở cho máy chủ, người đọc vẫn không đụng được vào bảng.
grant select, insert, update, delete on public.tts_files to service_role;
create index if not exists tts_files_created_at_idx on public.tts_files (created_at);
