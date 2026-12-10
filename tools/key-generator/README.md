# V-SAT Practice — License Key Generator

Công cụ tạo **License Key 16 ký tự** (8 chữ in hoa từ `ABCDEFGHJKLMNPQRSTUVWXYZ` + 8 chữ số từ `23456789`, xáo trộn ngẫu nhiên bằng `secrets`) và đồng bộ trực tiếp với **Firebase Firestore** (`license_keys/{KEY_CODE}`) qua giao diện **Web UI chạy cục bộ** (chuẩn màn hình Retina, không cần cài thêm framework).

## 1. Chuẩn bị file khóa Firebase Service Account
1. Mở [Firebase Console](https://console.firebase.google.com/) → chọn project `vsat-cb9d6`.
2. Vào **Project Settings** → tab **Service accounts** → bấm **Generate new private key**.
3. Lưu file JSON vừa tải về thành `tools/key-generator/serviceAccountKey.json` (đã có trong `.gitignore`, tuyệt đối không commit lên Git).

## 2. Cài đặt thư viện
```bash
cd tools/key-generator
python3 -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

## 3. Khởi chạy giao diện Web UI cục bộ
```bash
./.venv/bin/python key_generator_app.py
```
Server sẽ tự động chạy tại `http://127.0.0.1:8765` (hoặc cổng trống kế tiếp nếu 8765 đang bận) và mở thẳng trình duyệt mặc định với đầy đủ chức năng:
- Chọn 1 trong 4 gói (**1 tháng**, **3 tháng**, **1 năm**, **Vĩnh viễn**), số lượng (`1–20`), **Giá trị tiền (VNĐ)** và ghi chú tùy chọn.
- Hai luồng xuất key tách biệt:
  - **Xuất key**: yêu cầu giá trị tiền hợp lệ (`> 0`), tạo key trên `license_keys` và tự động ghi giao dịch vào `revenue_transactions` để cộng vào doanh thu Admin Panel.
  - **Xuất key tester**: chỉ tạo key trên `license_keys` (`isTester: true, price: 0`), tuyệt đối không cộng doanh thu.
- Hiển thị nổi bật các mã key vừa tạo với nút **Copy** 1 chạm (và **Copy tất cả**).
- Xem, sao chép hoặc thu hồi (xóa) các key chưa sử dụng trong kho `license_keys` trên Firestore.
- Tab **Quản lý User & Reset MK**: tra cứu tài khoản theo username, tên hiển thị, email hoặc UID; xem/chỉnh sửa trực tiếp tên hiển thị, gói bản quyền (Plan & hạn dùng), chuỗi Streak và đặt lại mật khẩu mới qua Firebase Admin Auth (`update_user`) mà không lưu mật khẩu chữ rõ lên Firestore.
- Nhấn `Ctrl + C` trong Terminal để dừng server.

## 4. Chế độ dòng lệnh (CLI / Dry-run)
```bash
# Kiểm thử sinh 5 key (không ghi lên Firebase)
./.venv/bin/python key_generator_app.py --cli --plan 1m --count 5 --dry-run

# Xuất 3 key thương mại gói 3 tháng (69.000 đ/key) và cộng doanh thu lên Firestore
./.venv/bin/python key_generator_app.py --cli --plan 3m --count 3 --price 69000 --note "Đợt tháng 12"

# Xuất 2 key tester (không cộng doanh thu)
./.venv/bin/python key_generator_app.py --cli --plan 1m --count 2 --tester --note "Tester nội bộ"
```
