# Triển khai Internal AI lên Railway

## Phạm vi

- Bộ source chạy bằng **Docker + Node.js HTTP server**, độc lập với môi trường ChatGPT.
- Website chạy được trên máy chủ mà không cần giữ VS Code/terminal máy cá nhân mở.
- Đây vẫn là frontend prototype. Deploy không tạo database, API, tích hợp AI/email hoặc xác thực server.
- Hướng dẫn này không tự tạo service, mua gói hay triển khai vào tài khoản Railway của bạn.

## Các bước

1. Đảm bảo source đã ở GitHub và nhánh muốn deploy có `Dockerfile` tại thư mục gốc.
2. Mở Railway, chọn tạo project/service từ **GitHub repository**.
3. Cấp quyền Railway GitHub App cho đúng repository riêng tư của bạn.
4. Chọn repository và nhánh chứa source đã cập nhật.
5. Để **Root Directory** là thư mục gốc repository (mặc định `/`), không chọn `frontend/public`.
6. Railway nhận diện `Dockerfile`; file này chỉ copy `frontend/public` và `server` vào image, chạy dưới user `node`.
7. Không thêm custom Build Command hoặc Start Command khi dùng Dockerfile; đã có `CMD` trong Dockerfile.
8. Trong cấu hình deployment, đặt Healthcheck Path là `/healthz`.
9. Chờ build/deploy, kiểm tra log có `Internal AI ready on port ...`.
10. Trong Networking/Public Networking, tạo domain Railway và mở website.
11. Kiểm tra đăng nhập admin và nhân viên; thử dropdown, chi tiết ticket, đăng xuất.
12. Push lần sau vào nhánh đã kết nối để service có thể tự deploy nếu auto deploy đang bật.

## Bảng cấu hình

| Mục | Giá trị |
|---|---|
| Root Directory | Gốc repository |
| Builder | Dockerfile tự nhận diện |
| Dockerfile | `Dockerfile` |
| Start | Docker `CMD`: `node server/index.mjs` |
| Bind address | `0.0.0.0` |
| Port | `process.env.PORT` Railway inject; local mặc định 3000 |
| Healthcheck Path | `/healthz` |
| Healthcheck response | HTTP 200, JSON có `status: ok` |
| NODE_ENV | `production`, đã khai báo trong Dockerfile |
| Database / volume | Không cần để xem prototype |
| Build CSS trên Railway | Không cần; CSS đã commit sẵn |

- Dockerfile là cấu hình deploy chính; bộ bàn giao không phụ thuộc `railway.json` legacy.
- `/healthz` xác nhận HTTP server hoạt động; không kiểm tra một backend nghiệp vụ vì chưa có.
- Railway health check khi deploy không thay cho hệ thống giám sát liên tục.
- Nếu chọn giới hạn truy cập nội bộ hoặc dùng dữ liệu thật, cần thiết lập lớp bảo vệ phù hợp và backend xác thực; form đăng nhập frontend hiện không bảo vệ file source.

## Chạy Docker local để kiểm tra trước

```bash
docker build -t internal-ai .
docker run --rm -p 3000:3000 -e PORT=3000 internal-ai
```

Mở http://localhost:3000 và http://localhost:3000/healthz.

## Kiểm tra lỗi

| Lỗi | Cách xử lý |
|---|---|
| Railway không nhận Dockerfile | Kiểm tra tên `Dockerfile` chữ D hoa và Root Directory |
| Application failed to respond | Server phải bind `0.0.0.0` và port từ `PORT` |
| Healthcheck failed | Đặt path `/healthz`; kiểm tra log port, không override Start Command sai |
| Repo private không thấy | Cấp Railway GitHub App quyền đúng repository |
| Giao diện cũ | Kiểm tra commit deployment và refresh Ctrl+F5 |
| Font/icon lỗi | Kiểm tra Google Fonts, không phải lỗi database |

## Tài liệu chính thức đã đối chiếu

- [Dockerfiles](https://docs.railway.com/builds/dockerfiles)
- [Healthchecks](https://docs.railway.com/deployments/healthchecks)
- [Config as Code — tham khảo chuyển đổi](https://docs.railway.com/config-as-code/reference)

Đối chiếu ngày 25/11/2026. Tên menu có thể thay đổi theo dashboard Railway; không cam kết giá/gói hay đã deploy thực tế.
