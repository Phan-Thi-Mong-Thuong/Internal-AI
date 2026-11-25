# Cấu trúc và ranh giới mã nguồn

## Các lớp

| Lớp | Folder | Vai trò |
|---|---|---|
| Trình bày | `frontend/public/index.html`, `css/` | HTML và style giao diện |
| Logic phía trình duyệt | `frontend/public/js/` | Render màn hình, điều hướng, tương tác với dữ liệu mẫu |
| HTTP/static server | `server/` | Chỉ trả file public và health check |
| Công cụ UI | `tools/ui/` | Tạo lại CSS Tailwind; không nằm trong image runtime |
| Kiểm tra | `scripts/`, `tests/` | Cú pháp/asset/role UI, HTTP smoke tests |
| Tài liệu | `docs/` | Hướng dẫn và ghi nhận phạm vi |

- Trình duyệt gọi `/`, `/css/...`, `/js/...` từ HTTP server.
- `app.js` chứa dữ liệu ticket/người dùng/cấu hình mẫu và thao tác DOM.
- `inbox-filter.js` kết hợp điều kiện lọc với dòng ticket đang render.
- Không có React/Next.js, không có transpile JS, không có Cloudflare bindings bắt buộc.
- Phần lớn cấu trúc các trang cấu hình là chuỗi HTML tạo từ JavaScript; UI không nằm toàn bộ trong `index.html`.

## Các điểm vào cần tìm khi sửa code

| Từ khóa/hàm trong `app.js` | Nhiệm vụ |
|---|---|
| `go` | Định tuyến màn hình nội bộ |
| `handleLogin`, `authUser`, `setIdentity`, `logout` | Tài khoản demo và giao diện theo danh tính |
| `isLead`, `allowed` | Quyền điều hướng UI |
| `fitFilterMenu`, `setFilter` | Căn dropdown, chọn bộ lọc |
| `openChat`, `closeChat` | Khung chat minh họa |
| `uc1Open` | Chi tiết ticket |
| `conn5` | Kết nối email |
| `users7` | Người dùng & Teams |
| `tag91`, `brand92` | Tag, Brand & Platform |
| `off93`, `macro94` | Lịch nghỉ, câu trả lời mẫu |
| `chia4`, `ai6`, `dash8` | Chia ticket, hoạt động AI, dashboard |
| `D` | Dữ liệu cấu hình/người dùng mẫu |

## Dữ liệu

| Nơi lưu | Thời gian tồn tại | Đồng bộ nhiều người? |
|---|---|---|
| Mảng/biến trong JavaScript | Tới khi reload, trừ logic riêng | Không |
| `localStorage: tkhub_notes_v1` | Trình duyệt lưu tới khi người dùng xóa | Không |
| Server Node.js | Không lưu ticket/user | Không |
| Database | Chưa có | Chưa có |

## Chuyển từ bộ file cũ

| Đường dẫn cũ | Đường dẫn mới |
|---|---|
| `index.html` | `frontend/public/index.html` |
| `css/` | `frontend/public/css/` |
| `js/` | `frontend/public/js/` |
| `src/input.css` | `tools/ui/src/input.css` |
| `tailwind.config.js` | `tools/ui/tailwind.config.js` |
| Package build CSS ở gốc | `tools/ui/package.json` |
| Chưa có server chạy dài hạn | `server/index.mjs`, root `package.json`, `Dockerfile` |

Không giữ bản HTML/CSS/JS cũ trùng lặp tại root, tránh sửa nhầm bản. Đường dẫn asset trong HTML vẫn là `css/...`, `js/...` vì server chọn `frontend/public` làm public root.

## Bảo mật và khả năng mở rộng

- HTTP server chỉ đọc dưới `frontend/public`; không phục vụ README, `.env`, source server hoặc `.git`.
- Chính sách UI không phải authorization phía server. Người dùng có thể đọc JavaScript và dữ liệu mẫu; không đưa khóa API/mật khẩu thật vào frontend.
- Khi có backend: thay dữ liệu `D`/DOM mẫu bằng API, kiểm tra session/role/ownership phía server và lưu database.
- Tính năng demo hiển thị email/AI không đồng nghĩa đã tích hợp nhà cung cấp.
