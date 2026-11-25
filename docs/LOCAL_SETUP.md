# Chạy và phát triển local

## Chuẩn bị

| Công cụ | Yêu cầu |
|---|---|
| Node.js | 22 trở lên, Docker dùng 22 |
| npm | Đi kèm Node.js |
| Git | Clone và cập nhật source |
| Trình duyệt | Chrome/Edge/Firefox hiện đại |
| Kết nối Internet | Tải font/icon Google; chỉ cần cài thêm npm package khi build CSS |

1. GitHub → repository → **Code** → sao chép URL HTTPS.
2. Terminal: `git clone <URL-vừa-sao-chép>`.
3. `cd <tên-folder-vừa-clone>`.
4. `npm ci`.
5. `npm run check` và `npm test`.
6. `npm start`.
7. Mở http://localhost:3000; đăng nhập theo bảng trong README.

- Không mở folder tài khoản Windows `C:\Users\ADMIN` làm project; mở đúng thư mục chứa `package.json` gốc.
- Không cần `pnpm`, database migration hoặc Cloudflare CLI cho bộ source này.
- Không cần `npm install` trong `frontend/public` vì thư mục này chỉ chứa file static.
- `Ctrl+C` dừng server.

## Đổi port

| Shell | Lệnh |
|---|---|
| PowerShell | `$env:PORT="8080"; npm start` |
| Git Bash / macOS / Linux | `PORT=8080 npm start` |
| CMD | `set PORT=8080` rồi chạy `npm start` |

`.env.example` là tài liệu tham khảo; server không tự nạp `.env`. Railway inject biến môi trường trực tiếp.

## Sửa UI

| Muốn sửa | File |
|---|---|
| Markup đăng nhập/Hộp thư/header | `frontend/public/index.html` |
| Trang cấu hình, popup, role, dữ liệu mẫu | `frontend/public/js/app.js` |
| Lọc ticket | `frontend/public/js/inbox-filter.js` |
| Màu, spacing, responsive, dropdown | `frontend/public/css/custom.css` |
| Theme Tailwind | `tools/ui/tailwind.config.js` |

- Sửa CSS riêng không cần build lại; tải lại trình duyệt.
- Thêm class Tailwind mới cần build CSS:

```bash
npm --prefix tools/ui install
npm run build:css
npm run check
```

- Watch CSS: `npm --prefix tools/ui run watch:css`.
- Giữ `tailwind.generated.css` được commit để Docker chạy mà không cần tải các công cụ UI.
- `npm run dev` watch server; không có live reload frontend, cần refresh browser.

## Lỗi thường gặp

| Hiện tượng | Cách kiểm tra |
|---|---|
| `node` không tìm thấy | Cài Node.js, mở lại terminal, chạy `node -v` |
| Không thấy `package.json` | Kiểm tra đang ở thư mục gốc repository |
| Port đã dùng | Đổi `PORT` theo bảng trên |
| Icon hiện thành chữ | Kiểm tra kết nối Google Fonts / trình chặn request |
| Không thấy thay đổi UI | Ctrl+F5, kiểm tra sửa file trong `frontend/public` |
| Nhân viên không thấy cấu hình | Đúng theo quyền demo; dùng admin để xem cấu hình |
| Tạo user/ticket xong reload bị mất | Hiện dùng dữ liệu mẫu, chưa có database |
| `build:css` không tìm thấy Tailwind | Cài tool bằng `npm --prefix tools/ui install` |
