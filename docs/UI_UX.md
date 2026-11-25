# Ghi chú UI/UX

## Nguồn thiết kế

- Thiết kế được thể hiện trực tiếp trong HTML, Tailwind utility classes, CSS riêng và HTML render từ JavaScript.
- Không có Figma/XD, file thiết kế đồ họa, thư viện component độc lập hoặc nghiên cứu người dùng được cung cấp.
- Biểu tượng/đồ họa gồm Material Symbols và SVG inline; không có bộ ảnh rời cần download thêm.

## Bố cục theo vai trò

| Vai trò | Điều hướng | Header | Nội dung |
|---|---|---|---|
| Lead / Admin | Sidebar dọc navy, có nút tròn ngoài mép để thu/mở | Breadcrumb và tài khoản | Tất cả các chức năng quản trị |
| Nhân viên | Không sidebar | Thanh navy gọn, tên hệ thống, tên tài khoản, đăng xuất | Hộp thư, chi tiết ticket và trợ lý trong workspace |

- Header nhân viên giữ dạng gọn cố định; không có nút mở rộng.
- Khung root cao theo viewport (`100dvh` có fallback `100vh`), không lề 16px hoặc viền bo ngoài ứng dụng.
- Sidebar/admin và vùng nội dung có vùng cuộn riêng.
- Bảng nhiều cột cuộn ngang bên trong. Không thu nhỏ toàn bộ trang bằng CSS zoom.
- Màn đăng nhập không hiển thị dòng tài khoản/mật khẩu demo.

## Màu và font

| Thành phần | Giá trị |
|---|---|
| Sidebar admin / header nhân viên | `#132645` |
| Màu navy chính | `#162B4D` |
| Bề mặt tương tác navy | `#20406E` |
| Màu nhạt | `#D6E4F5` |
| Nội dung | Geist, có fallback system sans-serif |
| Mã/số mono | JetBrains Mono |
| Icon | Material Symbols Outlined |

Font/icon tải từ Google Fonts. Nếu cần triển khai mạng nội bộ không có Internet, phải self-host font/icon có giấy phép phù hợp; bộ hiện tại chưa kèm file font.

## Quy tắc dropdown Hộp thư

1. Chiều rộng tối thiểu bằng ô bấm mở dropdown.
2. Nếu option dài hơn, menu tự rộng theo nội dung.
3. Mỗi option giữ một dòng, chừa cột tick cả khi chưa chọn.
4. Menu tự dịch vào vùng nhìn thấy khi sát mép phải/trái.
5. Khi resize cửa sổ hoặc sidebar đổi chiều rộng, menu đang mở được căn lại.
6. Nội dung cực dài hơn viewport có thể cuộn ngang, không cố kéo menu ra ngoài màn hình.

## Các luồng thử nghiệm

| Luồng | Thao tác |
|---|---|
| Admin | Đăng nhập admin → Hộp thư → cấu hình → thu/mở sidebar → đăng xuất |
| Nhân viên | Đăng nhập Trần Thị B → Hộp thư toàn chiều rộng → mở ticket → quay lại → đăng xuất |
| Bộ lọc | Mở từng nhóm tiêu chí → chọn option → xác nhận tick/nhãn/count → bỏ lọc |
| Header | Nhân viên thấy thanh navy gọn ở cả danh sách và chi tiết |
| Desktop nhỏ | Đổi chiều rộng, kiểm tra dropdown và cuộn bảng bên trong |

## Phạm vi responsive và accessibility

- Tối ưu theo bố cục desktop, có flex/wrap ở một số khu vực cho khung hẹp.
- Không khẳng định toàn bộ màn cấu hình đã tối ưu mobile hoàn chỉnh.
- Nút có trạng thái focus; nút icon thu/mở sidebar có tên truy cập và `aria-expanded`.
- Browser QA trực quan ở lượt bàn giao này chưa thực hiện được; cần thử trên thiết bị đích trước nghiệm thu.
