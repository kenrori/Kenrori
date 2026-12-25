# Thư viện để sẵn trên web

Tệp ở đây do bên khác viết, để nguyên bản để web không phụ thuộc máy chủ khác. Không sửa tay.

| Tệp | Nguồn | Giấy phép | SHA-256 |
| --- | --- | --- | --- |
| `supabase-js-2.121.0.js` | npm `@supabase/supabase-js@2.121.0`, tệp `dist/umd/supabase.js`, thêm một dòng ghi nguồn ở đầu | MIT | `a6cd64b0dfe0df90d0567edb9844df69fab99b4c43a18d80756894fed7e11d6e` |

Dùng cho đăng nhập, Sáng tác, Tu luyện, Gacha, Blog và trang quản trị.

## Cập nhật

1. `npm pack @supabase/supabase-js@<bản mới>`, so mã `integrity` với `npm view`.
2. Chép `dist/umd/supabase.js` vào đây với tên có số phiên bản, giữ dòng ghi nguồn, sửa bảng trên.
3. Sửa đường dẫn trong `js/sangtac.js` và `js/admin.js` (`SB_LIB`), xóa tệp cũ, chạy `node --test tests/*.test.cjs`.

## Giấy phép của supabase-js

MIT License

Copyright (c) 2020 Supabase

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
