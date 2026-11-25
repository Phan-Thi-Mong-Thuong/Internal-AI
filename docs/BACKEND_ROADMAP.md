# Các phần cần thêm để vận hành thật

Bảng này mô tả công việc tương lai, **không phải tính năng đã hoàn thành**.

| Ưu tiên | Hạng mục | Kết quả cần có |
|---|---|---|
| 1 | Xác thực server | User database, password hash, session/cookie an toàn, logout thực |
| 1 | Phân quyền | Kiểm tra role và quyền truy cập ticket/team ở mọi API |
| 1 | Database | Lưu user/team/brand/ticket/message/note/config/audit bền vững |
| 1 | API ticket | CRUD, trạng thái, assignment, filter/search/pagination phía server |
| 2 | Email/platform | OAuth/webhook, kiểm tra chữ ký, gửi/nhận thực, retry/idempotency |
| 2 | AI | Provider phía server, giữ secret, giới hạn sử dụng, xử lý lỗi |
| 2 | Audit log | Ai thực hiện, đối tượng, thời gian, trước/sau thay đổi |
| 2 | Đồng bộ | Refetch/realtime cho nhiều người dùng, xử lý xung đột |
| 3 | Vận hành | Backup/restore, monitoring, logging, rate limit, quản lý secret |
| 3 | QA | Kiểm thử quyền API, integration, browser/thiết bị, kiểm tra tải |

## Gợi ý kiến trúc khi mở rộng

- Giữ `frontend/public` cho frontend nếu tiếp tục dùng JavaScript thuần.
- Có thể mở rộng `server/` bằng Express/Fastify hoặc tạo API service riêng.
- Chọn PostgreSQL/MySQL hoặc storage khác theo yêu cầu; hiện chưa chọn và chưa cấu hình database.
- Migrate dữ liệu mẫu sang seed dữ liệu thử riêng, không biến dữ liệu mẫu thành khách hàng thật.
- Không dùng `localStorage` thay cho database dùng chung.
- Không dùng `authUser()` frontend làm bảo vệ dữ liệu thật.
