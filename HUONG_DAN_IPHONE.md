# Hướng dẫn cài Lịch Ăn Chay lên iPhone (Apple Calendar + Shortcut)

File lịch đã được tạo sẵn: **`lich_an_chay_2026_2030.ics`** (bao gồm toàn bộ ngày ăn chay từ 2026 đến 2030 theo Âm lịch Việt Nam UTC+7, đã gắn sẵn 2 thông báo nhắc nhở: **19:00 tối hôm trước** và **07:00 sáng ngày ăn chay**).

---

## Phần A: Nhập file `.ics` vào lịch riêng `Ăn Chay` trên iPhone

Nên tạo 1 lịch riêng (màu xanh lá) để dễ nhìn và có thể bật/tắt bất cứ lúc nào mà không lẫn với lịch công việc.

1. Mở ứng dụng **Lịch (Calendar)** trên iPhone → chạm **Lịch (Calendars)** ở cạnh dưới màn hình.
2. Chạm **Thêm Lịch (Add Calendar)** → chọn **Thêm Lịch (Add Calendar)** → đặt tên là `Ăn Chay`, chọn màu **Xanh lá** → bấm **Xong (Done)**.
3. Gửi file `lich_an_chay_2026_2030.ics` từ máy tính sang iPhone (qua **Zalo / Mail / iCloud Drive / AirDrop**).
4. Trên iPhone, chạm vào file `lich_an_chay_2026_2030.ics` → chạm **Thêm tất cả (Add All)**.
5. Khi iPhone hỏi thêm vào lịch nào, chọn đúng lịch **`Ăn Chay`** bạn vừa tạo → bấm **Xong**.
6. Kiểm tra thông báo: vào **Cài đặt (Settings) → Thông báo (Notifications) → Lịch (Calendar)** và đảm bảo đã bật **Cho phép thông báo (Allow Notifications)**.

---

## Phần B: Tạo Apple Shortcut xem nhanh & tự động nhắc mỗi tối

### 1. Shortcut 1 chạm: "Xem ngày ăn chay kế tiếp" (Ghim ra Màn hình chính / Hỏi Siri)
1. Mở ứng dụng **Phím tắt (Shortcuts)** trên iPhone → chạm dấu **`+`** góc trên bên phải.
2. Thêm hành động **Tìm sự kiện lịch (Find Calendar Events)** với bộ lọc:
   - **Ngày bắt đầu (Start Date)** nằm trong **30 ngày tới (in the next 30 days)**
   - **Lịch (Calendar)** là **`Ăn Chay`**
   - **Sắp xếp theo (Sort by):** Ngày bắt đầu (Cũ nhất trước) — **Giới hạn (Limit):** `2` sự kiện.
3. Thêm hành động **Lấy thời gian giữa các ngày (Get Time Between Dates)**: giữa **Ngày hiện tại (Current Date)** và **Ngày bắt đầu** của sự kiện đầu tiên (đơn vị: **Ngày / Days**).
4. Thêm hành động **Hiển thị cảnh báo (Show Alert)** với nội dung:
   > `Ngày ăn chay tiếp theo: [Tiêu đề] ([Ngày bắt đầu]) — Còn [Thời gian giữa các ngày] ngày nữa.`
5. Chạm tên phím tắt ở trên cùng → đổi tên thành **`Ăn Chay`** (sau này có thể gọi *"Hey Siri, Ăn Chay"*).
6. Chạm biểu tượng **Chia sẻ (Share)** → **Thêm vào Màn hình chính (Add to Home Screen)** để có icon như 1 app thật.

### 2. Tự động hóa nhắc nhở lúc 20:00 mỗi tối (Tùy chọn bổ sung)
> Lưu ý: Bản thân file `.ics` đã có sẵn nhắc nhở lúc **19:00 tối hôm trước** và **07:00 sáng**. Chỉ cần làm bước này nếu bạn muốn có thêm thông báo tùy biến từ Shortcuts.

1. Trong ứng dụng **Phím tắt (Shortcuts)** → chuyển sang tab **Tự động hóa (Automation)** → chạm **`+`**.
2. Chọn **Thời gian trong ngày (Time of Day)** → đặt **20:00**, lặp lại **Hàng ngày (Daily)**, chọn **Chạy ngay lập tức (Run Immediately)** → **Tiếp**.
3. Chọn **Tự động hóa trống mới (New Blank Automation)** → thêm **Tìm sự kiện lịch (Find Calendar Events)**:
   - **Ngày bắt đầu** là **Ngày mai (Tomorrow)** và **Lịch** là **`Ăn Chay`**.
4. Thêm hành động **Nếu (If)** → điều kiện: **Sự kiện lịch có bất kỳ giá trị nào (has any value)**.
5. Bên trong nhánh **Nếu**, thêm **Hiển thị thông báo (Show Notification)** với nội dung:
   > `🥬 Nhắc nhở: Ngày mai là [Tiêu đề]`
6. Bấm **Xong (Done)** để lưu.
