# Ticket HUB – front-end (prototype)

Giao diện Helpdesk quản lý ticket: HTML + Tailwind CSS + JavaScript thuần, **không cần build để chạy**.
Dữ liệu là dữ liệu mẫu nằm trong code (chưa nối API); thao tác thêm/sửa/xoá chỉ có tác dụng đến khi tải lại trang.

## Chạy thử
Mở `index.html` bằng trình duyệt (hoặc `npm run serve`). Cần có mạng để tải font Geist, JetBrains Mono, Material Symbols từ Google Fonts.
Tài khoản thử: `admin` / `1234`.

## Cấu trúc
```
index.html                  Khung HTML của tất cả màn hình (đăng nhập, hộp thư, chat AI)
css/tailwind.generated.css  CSS do Tailwind sinh ra – KHÔNG sửa tay, chạy lại npm run build:css
css/custom.css              CSS viết tay (tab, tooltip biểu đồ, ghi đè Tailwind forms…)
js/inbox-filter.js          Hộp thư: tab trạng thái, bộ lọc thả xuống, tìm kiếm, đếm số ticket
js/app.js                   Toàn bộ logic: định tuyến, các màn hình, hộp thoại, dữ liệu mẫu
tailwind.config.js          Cấu hình Tailwind (bảng màu, font); quét lớp CSS trong index.html và js/**
src/input.css               Đầu vào Tailwind (3 dòng @tailwind)
```

## Sửa giao diện
- Đổi class Tailwind trong `index.html` hoặc trong chuỗi HTML của `js/app.js`, sau đó:
  ```
  npm install
  npm run build:css      # hoặc npm run watch:css khi đang sửa
  ```
- Chỉnh CSS riêng: sửa `css/custom.css` (được nạp sau Tailwind nên ghi đè được).
- Màu chủ đạo: navy `#162B4D`, nền sidebar `#132645`, nền nhạt `#D6E4F5`.

## js/app.js – các khối chính (số dòng gần đúng)
| Dòng | Nội dung |
|---|---|
| 1–340 | Khởi tạo, `toast()`, `go(route)` định tuyến, menu sidebar, đăng nhập/đăng xuất |
| 344 | UC_2 Hỏi AI Agent (nút nổi + khung chat) |
| 1038 | UC_1 Xử lý ticket (màn Chi tiết ticket: luồng email, đơn hàng, AI Agent, trả lời, ghi chú) |
| 1977 | Các màn Quản lý và Cấu hình, dùng chung `modal()` (dòng ~2358) và `form()` (dòng ~2605) cho mọi hộp thoại Thêm/Sửa |
| 2750 | `conn5` – Kết nối email (UC_5) |
| 2936 | `users7` – Người dùng & Teams (UC_7) |
| 3357 | `tag91` – Tag (9.1) |
| 3473 | `brand92` – Brand & Platform (9.2) |
| 3604 | `off93` – Lịch nghỉ (9.3) |
| 3703 | `macro94` – Câu trả lời mẫu (9.4) |
| 3909 | `chia4` – Chia ticket (UC_4) |
| 4405 | `ai6` – Hoạt động AI (UC_6) |
| 4845 | `dash8` – Dashboard Tổng quan / Nhân viên / Ticket (UC_8) |
| 5523 | Đăng ký các màn vào bảng định tuyến |
| 5539 | Bổ sung theo Activity Diagram: UC_3, UC_3.1, UC_10, UC_11 |

Mã route: `login`, `inbox` (UC_3), `UC_1` (chi tiết ticket), `UC_4` Chia ticket, `UC_5` Kết nối email, `UC_6` Hoạt động AI, `UC_7` Người dùng & Teams, `UC_8` Dashboard, `9.1` Tag, `9.2` Brand & Platform, `9.3` Lịch nghỉ, `9.4` Câu trả lời mẫu.
Điều hướng bằng code: `window.__proto.go('inbox')`.

## Ghi chú
- Màn hình bám Activity Diagram (UC_x); giao diện là nguồn đối chiếu chính.
- Phân quyền demo: Đăng nhập, Hộp thư, Chi tiết ticket và Lịch nghỉ mở cho mọi vai trò, các màn còn lại chỉ dành cho Lead/Admin.
- Muốn nối dữ liệu thật: thay các mảng dữ liệu mẫu và các hàm thêm/sửa/xoá trong `js/app.js` bằng lời gọi API.
