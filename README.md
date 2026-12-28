# 🥬 Lịch Ăn Chay (Âm lịch Việt Nam UTC+7 cho iPhone)

Công cụ tạo file lịch ăn chay (`.ics`) chuẩn **RFC 5545** theo **Âm lịch Việt Nam (múi giờ UTC+7 — thuật toán Hồ Ngọc Đức)**, tương thích trực tiếp với Apple Calendar trên iPhone.

## Quy tắc ngày ăn chay (4 ngày / tháng âm lịch — Tứ trai)
- **Ngày 14 âm lịch**
- **Ngày 15 âm lịch (Rằm)**
- **Ngày trước Mùng 1 âm lịch** *(tự động là ngày **29 âm** nếu tháng thiếu, hoặc **30 âm** nếu tháng đủ)*
- **Ngày 01 âm lịch (Mùng 1)**
- Hỗ trợ đầy đủ **tháng nhuận âm lịch** (gắn nhãn `(Nhuận)`).
- Tích hợp sẵn 2 thông báo nhắc nhở: **19:00 tối hôm trước** và **07:00 sáng ngày ăn chay**.

## Đăng ký trực tiếp vào Lịch iPhone (Không cần tải file)
1. Trên iPhone, mở **Cài đặt (Settings) → Ứng dụng (Apps) → Lịch (Calendar)** *(hoặc **Cài đặt → Lịch** trên iOS cũ hơn)*.
2. Chọn **Tài khoản Lịch (Calendar Accounts) → Thêm tài khoản (Add Account) → Khác (Other) → Thêm lịch đã đăng ký (Add Subscribed Calendar)**.
3. Dán đường dẫn sau vào ô **Máy chủ (Server)**:
   ```text
   https://raw.githubusercontent.com/Cristydog/lich-an-chay/main/lich_an_chay_2026_2030.ics
   ```
4. Bấm **Tiếp (Next) → Lưu (Save)** — toàn bộ **248 ngày ăn chay (2026–2030)** sẽ tự động đồng bộ vào ứng dụng Lịch trên iPhone.

> Xem thêm hướng dẫn tạo Apple Shortcut 1 chạm & tự động hóa nhắc nhở tại [HUONG_DAN_IPHONE.md](./HUONG_DAN_IPHONE.md).

## Tự chạy & kiểm thử trên máy tính (Node.js)
```bash
# Chạy bộ 5 test tự động
node --test test_calendar.mjs

# Tạo file lịch cho khoảng năm bất kỳ
node generate_vegetarian_ics.mjs --start-year 2026 --end-year 2030 --output lich_an_chay_2026_2030.ics
```
