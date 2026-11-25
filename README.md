# Internal Helpdesk AI — Ticket HUB

Mã nguồn giao diện quản lý ticket nội bộ, bản cập nhật ngày **25/11/2026**. Dùng **HTML, CSS, JavaScript thuần** và server **Node.js** chuẩn để chạy local hoặc triển khai bằng Docker trên Railway. Không cần ChatGPT Sites để chạy bộ source này.

> **Trạng thái:** frontend prototype có thể tương tác. Server đi kèm chỉ phục vụ file giao diện và kiểm tra sức khỏe; chưa có backend nghiệp vụ, database, xác thực an toàn, gửi/nhận email hay kết nối AI thật. Deploy lên Railway không tự biến các chức năng mô phỏng thành dịch vụ thật.

## 1. Bắt đầu nhanh

- Cài **Node.js 22 trở lên** và **Git**; có thể dùng VS Code để sửa mã.
- Clone repository bằng URL ở nút **Code** trên GitHub, mở Terminal trong thư mục vừa clone.
- Chạy:

```bash
npm ci
npm run check
npm test
npm start
```

- Mở **http://localhost:3000**.
- `npm ci` ở thư mục gốc không cài thư viện runtime bên ngoài: server dùng module có sẵn của Node.js.
- Giữ terminal khi chạy local. Khi đã triển khai trên Railway, máy cá nhân có thể tắt; dịch vụ chạy trên hạ tầng Railway theo cấu hình/gói của bạn.
- Xem chi tiết [chạy local](docs/LOCAL_SETUP.md), [triển khai Railway](docs/RAILWAY.md), [cấu trúc source](docs/ARCHITECTURE.md), [UI/UX](docs/UI_UX.md).

## 2. Folder/file nào phụ trách phần nào?

| Nhóm | Folder/file | Nội dung |
|---|---|---|
| Frontend | `frontend/public/` | Toàn bộ file được phục vụ cho trình duyệt |
| Khung UI | `frontend/public/index.html` | Đăng nhập, Hộp thư, thanh điều hướng, cấu trúc ticket, popup/chat |
| UI sinh động + logic | `frontend/public/js/app.js` | Điều hướng, role demo, dữ liệu mẫu, màn hình quản trị, xử lý tương tác |
| Bộ lọc Hộp thư | `frontend/public/js/inbox-filter.js` | Lọc trạng thái, từ khóa, tiêu chí, đếm ticket |
| UI/CSS riêng | `frontend/public/css/custom.css` | Fullscreen, sidebar, header nhân viên, dropdown, hiệu ứng và ghi đè màu |
| CSS biên dịch | `frontend/public/css/tailwind.generated.css` | Tailwind đã build sẵn; không cần build lại để chạy |
| Tài liệu UX/UI | `docs/UI_UX.md` | Luồng người dùng, bố cục, màu, font, quy tắc responsive |
| Công cụ build UI | `tools/ui/` | Cấu hình Tailwind, CSS đầu vào và package phục vụ việc build CSS |
| HTTP server | `server/index.mjs` | Phục vụ frontend, `/healthz`, giới hạn truy cập trong public root |
| Kiểm tra source | `scripts/check.mjs` | Cú pháp JS, đường dẫn assets, điều hướng theo role |
| Kiểm thử server | `tests/server.test.mjs` | Health, GET/HEAD, assets, private path, method không hỗ trợ |
| Deploy | `Dockerfile`, `.dockerignore` | Đóng gói Node.js runtime để Railway tự nhận diện |
| Cấu hình phát triển | `package.json`, `package-lock.json`, `.env.example` | Lệnh chạy, môi trường, khóa dependency gốc |

- **Không có file Figma, Adobe XD, Photoshop hay bộ thiết kế riêng** được cung cấp; thiết kế hiện nằm trực tiếp trong HTML/CSS/JS và tài liệu UX/UI.
- Không có thư mục backend nghiệp vụ giả: `server/` là HTTP/static server, không phải API quản lý ticket.
- Không đưa `node_modules`, `.git`, token, cấu hình định danh ChatGPT Sites vào bộ bàn giao.

## 3. Công nghệ và công cụ

| Công nghệ/tool | Mục đích | Có bắt buộc không? |
|---|---|---|
| HTML5 | Cấu trúc các màn hình | Có |
| CSS3 | Bố cục, màu sắc, responsive | Có |
| JavaScript thuần | Hành vi UI và dữ liệu mô phỏng | Có; không cần React/Vue |
| Tailwind CSS 3 | Utility CSS, dùng bản CSS đã biên dịch | Chỉ cần cài khi build lại CSS |
| `@tailwindcss/forms` | Style form trong bước build CSS | Khi build lại CSS |
| `@tailwindcss/container-queries` | Hỗ trợ container query trong bước build CSS | Khi build lại CSS |
| Node.js | HTTP server và các lệnh kiểm tra | Có nếu chạy server/Docker |
| npm | Chạy scripts; cài tool build UI khi cần | Đi kèm Node.js |
| Google Fonts | Geist, JetBrains Mono, Material Symbols Outlined | Cần mạng cho đúng font/icon; có font chữ dự phòng |
| Git / GitHub | Quản lý phiên bản, lưu và chia sẻ source | Git cần cho clone/push |
| Docker | Đóng gói chạy trên Railway hoặc máy khác | Railway dùng; local có thể chạy Node trực tiếp |
| Railway | Nền tảng có thể triển khai bộ source này | Tùy chọn; chưa triển khai trong lần bàn giao này |
| ChatGPT/Codex và GitHub connector | Hỗ trợ chỉnh sửa, kiểm tra và chuyển source trong quá trình bàn giao | Không phải dependency của website |
| ChatGPT Sites | Nơi đã chạy bản preview trước khi xuất source | Không cần cho bộ chạy Railway |
| VS Code / trình duyệt | Sửa mã, mở DevTools và thử giao diện | VS Code tùy chọn |

## 4. Danh sách chức năng hiện có

Tất cả hoạt động nghiệp vụ dưới đây chạy trên dữ liệu mẫu trong trình duyệt.

| Chức năng | Route nội bộ | Nội dung hiện có | Lead/Admin | Nhân viên |
|---|---|---|---|---|
| Đăng nhập / đăng xuất | `login` | Chọn tài khoản demo, đổi thông tin hiển thị theo người đăng nhập | Có | Có |
| Hộp thư | `inbox` / UC_3 | Danh sách ticket, nhóm Brand, tab trạng thái, tìm mã/nội dung/email, 6 bộ lọc, số lượng | Có | Có |
| Chi tiết ticket | `UC_1` | Luồng trao đổi, thông tin liên quan, phản hồi, ghi chú, gán/cập nhật trạng thái mô phỏng | Có | Có |
| Hỏi AI Agent | Khung chat trong workspace | Chat/đề xuất và thao tác minh họa | Có | Có, trong Hộp thư |
| Chia ticket | `UC_4` | Cấu hình, phân công và luồng chia ticket mô phỏng | Có | Không |
| Kết nối email | `UC_5` | Giao diện cấu hình kết nối; chưa gửi/nhận thật | Có | Không |
| Hoạt động AI | `UC_6` | Theo dõi thông tin AI bằng dữ liệu mẫu | Có | Không |
| Người dùng & Teams | `UC_7` | Thêm/sửa người dùng, role, team, bật/tắt hoạt động trong phiên demo | Có | Không |
| Dashboard | `UC_8` | Tổng quan, nhân viên, ticket; một số chỉ số theo kỳ là mô phỏng | Có | Không |
| Tag | `9.1` | Quản lý nhãn ticket | Có | Không |
| Brand & Platform | `9.2` | Quản lý brand, nền tảng, team phụ trách | Có | Không |
| Lịch nghỉ | `9.3` | Quản lý lịch nghỉ trong cấu hình | Có | Không |
| Câu trả lời mẫu | `9.4` | Quản lý macro/câu trả lời mẫu | Có | Không |

- Route là trạng thái điều hướng bằng JavaScript, **không phải URL/API backend riêng**.
- Các quyền ở bảng là **giới hạn UI demo**; cần xác thực và kiểm tra quyền phía server trước khi dùng dữ liệu thực.

## 5. Các cập nhật giao diện đã đưa vào source

- Khung ứng dụng phủ toàn màn hình; bỏ lớp viền bo/lề bao ngoài.
- Sidebar admin có nút tròn thu/mở tại mép ngoài.
- Dropdown Hộp thư khớp ô bấm khi đủ chỗ; mở rộng khi cần để giữ mỗi option một dòng và có chỗ cho dấu tick.
- Dropdown tự điều chỉnh vị trí khi gần mép màn hình và khi thay đổi kích thước.
- Nhân viên chỉ dùng Hộp thư/chi tiết ticket; không có sidebar dọc.
- Header nhân viên màu navy, luôn ở dạng gọn, giữ tên hệ thống, tên tài khoản và đăng xuất.
- Bỏ nút mở rộng header và dòng tiết lộ tài khoản demo khỏi màn đăng nhập.

## 6. Tài khoản để kiểm tra prototype

Đây là dữ liệu mẫu có sẵn trong frontend, **không dùng mật khẩu này cho tài khoản thật**.

| Vai trò | Tên | Đăng nhập | Mật khẩu mẫu | Team |
|---|---|---|---|---|
| Lead / Admin | Nguyễn Văn A | `admin` hoặc `nguyenvana@miramedia.vn` | `1234` | Team CS 1 |
| Nhân viên | Trần Thị B | `tranthib@miramedia.vn` | `1234` | Team CS 1 |
| Nhân viên | Lê Minh C | `leminhc@miramedia.vn` | `1234` | Team CS 2 |
| Nhân viên | Phạm Thu D | `phamthud@miramedia.vn` | `1234` | Team CS 2 |
| Nhân viên | Hoàng Quốc E | `hoangquoce@miramedia.vn` | `1234` | Team CS 2 |

## 7. Các lệnh thường dùng

| Lệnh tại thư mục gốc | Công dụng |
|---|---|
| `npm ci` | Kiểm tra/cài theo lockfile gốc; không có runtime package ngoài |
| `npm start` | Chạy HTTP server ở port 3000 hoặc biến `PORT` |
| `npm run dev` | Node watch: tự khởi động lại khi mã server thay đổi |
| `npm run check` | Kiểm tra cú pháp, assets và route theo role |
| `npm test` | Chạy smoke test HTTP server |
| `npm --prefix tools/ui install` | Cài tool build CSS, chỉ khi cần sửa class Tailwind |
| `npm run build:css` | Build CSS sau khi cài tool UI |
| `docker build -t internal-ai .` | Build Docker image |
| `docker run --rm -p 3000:3000 -e PORT=3000 internal-ai` | Chạy container local |

## 8. Dữ liệu và giới hạn

| Nội dung | Hiện trạng |
|---|---|
| Ticket, user, team, cấu hình | Dữ liệu mẫu trong JS; đa số chỉnh sửa mất khi reload |
| Ghi chú ticket | `localStorage` với key `tkhub_notes_v1`; chỉ ở trình duyệt đang dùng |
| Phiên đăng nhập | Bộ nhớ trình duyệt; reload cần đăng nhập lại |
| Database dùng chung | Chưa có |
| API nghiệp vụ, AI thật, tích hợp email/platform | Chưa có |
| Server đăng nhập và phân quyền an toàn | Chưa có; tài khoản/mật khẩu mẫu nằm trong JS |
| Sao lưu, audit log bền vững, đồng bộ đa người dùng | Chưa có |
| File thiết kế Figma/UX research | Không được cung cấp |

Để đưa vào vận hành thực tế, xem [lộ trình backend](docs/BACKEND_ROADMAP.md). Chưa có bước deploy thực tế lên Railway trong lần xuất source; cấu hình và hướng dẫn đã chuẩn bị sẵn.

## 9. Tài liệu bàn giao

| Tài liệu | Nội dung |
|---|---|
| [LOCAL_SETUP.md](docs/LOCAL_SETUP.md) | Chạy local Windows/macOS/Linux, đổi port, sửa CSS, xử lý lỗi |
| [RAILWAY.md](docs/RAILWAY.md) | Deploy từ GitHub bằng Docker, cấu hình service, domain, health check |
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | Ranh giới frontend/server, cấu trúc source, dữ liệu và migration |
| [UI_UX.md](docs/UI_UX.md) | Layout admin/nhân viên, màu/font, hành vi dropdown |
| [BACKEND_ROADMAP.md](docs/BACKEND_ROADMAP.md) | Các hạng mục còn thiếu để chạy sản phẩm thật |
| [HANDOVER.md](docs/HANDOVER.md) | Nguồn xuất, phạm vi, kiểm tra và hướng dẫn xác minh |
