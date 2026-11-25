# Bàn giao source Internal AI

## Nguồn và phạm vi

| Mục | Thông tin |
|---|---|
| Ngày chuẩn bị | 25/11/2026 |
| Nguồn | Bộ HTML/CSS/JS người dùng cung cấp và các chỉnh sửa Internal AI trong cuộc trò chuyện |
| Snapshot source preview | `b3c2c5b48849eb3c095cb105f9c6067c9c23d99f` |
| Snapshot bao gồm | Header nhân viên gọn cố định, bỏ dòng demo ở login và các thay đổi trước đó |
| Repository đích đã xác nhận | `Phan-Thi-Mong-Thuong/Internal-AI` |
| Ngôn ngữ runtime | JavaScript, HTML, CSS |
| Runtime được bổ sung | Node.js static server, không dependency ngoài |
| Cấu hình triển khai | Dockerfile chuẩn, dùng `PORT`, bind `0.0.0.0`, endpoint `/healthz` |
| Không kèm | Secrets, token, node_modules, metadata riêng của nền tảng preview |

## Kiểm tra

| Kiểm tra | Cách chạy |
|---|---|
| Cú pháp JS, assets và quyền điều hướng | `npm run check` |
| Server HTTP / health / GET / HEAD / method / chặn file riêng | `npm test` |
| Root lockfile | `npm ci` |
| CSS riêng và JS khớp source mới nhất | So sánh hash với snapshot nguồn trong lúc xuất |
| Kiểm tra UI bằng mắt | Chạy `npm start`, thực hiện các luồng trong UI_UX.md |
| Docker và Railway | Hướng dẫn có sẵn; chưa xác minh deploy trên tài khoản Railway trong lượt bàn giao |

## Checklist nhận source

- [ ] Clone repository về máy riêng.
- [ ] Chạy `npm ci`, `npm run check`, `npm test`.
- [ ] Chạy `npm start`, xem http://localhost:3000.
- [ ] Đăng nhập admin và nhân viên, kiểm tra khác biệt giao diện/quyền UI.
- [ ] Mở thử từng chức năng trong README.
- [ ] Nếu sửa Tailwind, cài tool UI và build lại CSS.
- [ ] Đọc BACKEND_ROADMAP trước khi kết nối dữ liệu thật.
- [ ] Deploy Railway theo RAILWAY.md nếu cần chạy 24/7.

## Cập nhật source sau này

1. `git pull` trước khi sửa.
2. Sửa đúng file trong `frontend/public` hoặc `server`.
3. Nếu thêm utility Tailwind, build CSS và commit cả file CSS đã sinh.
4. Chạy kiểm tra và xem UI local.
5. `git add .`, `git commit`, `git push` vào nhánh đã chọn.
6. Nếu Railway đã liên kết nhánh và bật auto deploy, theo dõi deployment mới.

Quyền sử dụng các thành phần/thiết kế gốc theo nguồn cung cấp; không tự bổ sung giấy phép nguồn mở cho toàn dự án khi chưa được chủ sở hữu xác nhận.
