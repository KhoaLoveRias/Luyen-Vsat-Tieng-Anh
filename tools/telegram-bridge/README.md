# V-SAT Antigravity Telegram Bridge (`tools/telegram-bridge/`)

Công cụ chạy cục bộ trên macOS bằng Node.js (**long polling**, không cần mở port, không cần ngrok/Tailscale) giúp điều khiển **Antigravity** và quy trình **Test / Build / Push lên Vercel** từ xa qua Telegram (hỗ trợ mượt cả Wi-Fi và 4G/5G).

---

## 1. Lấy `TELEGRAM_BOT_TOKEN` và `ALLOWED_USER_ID`

1. Mở Telegram và tìm **`@BotFather`** → gửi `/newbot` → đặt tên & username cho bot → sao chép chuỗi **Bot Token** (`TELEGRAM_BOT_TOKEN`).
2. Mở Telegram và tìm **`@userinfobot`** → bấm **Start** → sao chép số **`Id`** (`ALLOWED_USER_ID`).
   - Lưu ý: `ALLOWED_USER_ID` là **bắt buộc**. Mọi tin nhắn, lệnh hoặc nút bấm từ người khác sẽ bị chặn hoàn toàn và không nhận được phản hồi nào.

---

## 2. Cấu hình `.env` & Khởi chạy

```bash
cd tools/telegram-bridge
cp .env.example .env
```

Mở `tools/telegram-bridge/.env` và điền:

```env
TELEGRAM_BOT_TOKEN=123456789:ABC...
ALLOWED_USER_ID=987654321
ANTIGRAVITY_APP_NAME=Antigravity
SUBMIT_KEY=enter
PROJECT_ROOT=../..
```

> Nếu Antigravity của bạn cài đặt gửi prompt bằng `⌘ + Enter` thay vì `Enter`, hãy đổi `SUBMIT_KEY=cmd+enter`.

Cài đặt thư viện và chạy bot:

```bash
npm install
npm start
```

---

## 3. Cấp 2 quyền macOS bắt buộc cho Terminal

Để bot có thể dán prompt (`Cmd + V`), bấm gửi, click chuột từ xa và chụp màn hình gửi về điện thoại, bạn cần cấp 2 quyền cho ứng dụng chạy lệnh (Terminal / iTerm2 / VS Code Terminal):

1. **Quyền Trợ năng (Accessibility):**
   `Cài đặt hệ thống (System Settings)` → `Quyền riêng tư & Bảo mật (Privacy & Security)` → `Trợ năng (Accessibility)` → Bật công tắc cho **Terminal** (hoặc app bạn dùng chạy `npm start`).
2. **Quyền Ghi màn hình (Screen Recording):**
   `Cài đặt hệ thống (System Settings)` → `Quyền riêng tư & Bảo mật (Privacy & Security)` → `Ghi màn hình & Âm thanh hệ thống (Screen & System Audio Recording)` → Bật công tắc cho **Terminal**.

*(Sau khi bật quyền lần đầu, nên tắt và mở lại Terminal nếu macOS yêu cầu).*

---

## 4. Ghim tọa độ 1 lần (`/setchat`, `/setnewchat` và `/setaccept`)

Mở sẵn cửa sổ **Antigravity** trên màn hình MacBook, sau đó nhắn cho bot trên Telegram:

1. Gửi `/setchat` → trong **3 giây**, di con trỏ chuột trên MacBook vào đúng **ô nhập prompt của Antigravity**. Bot sẽ lưu tọa độ vào `config.local.json` (đã nằm trong `.gitignore`) để mỗi lần gửi prompt luôn click đúng ô nhập.
2. Gửi `/setnewchat` → trong **3 giây**, di con trỏ chuột vào nút **`+ New Conversation`** (góc trên cột bên trái của Antigravity). Sau khi ghim, bạn có thể bấm nút **✨ Gửi New Conversation** ngay trong bảng xác nhận prompt.
3. Gửi `/setaccept` → trong **3 giây**, di con trỏ chuột vào **nút Accept / Run** trên Antigravity. Từ đó chỉ cần bấm nút **✅ Bấm Accept** trên điện thoại là click trúng ngay.

---

## 5. Các tính năng & Lệnh nhanh

| Nút / Lệnh | Chức năng |
| :--- | :--- |
| Gửi văn bản thường | Tự động gom các tin nhắn bị Telegram cắt đoạn trong **2.5 giây**, dán UTF-8 chuẩn tiếng Việt qua clipboard và gửi vào Antigravity kèm ảnh chụp xác nhận |
| Gửi file `.txt` / `.md` | Tải nguyên văn nội dung UTF-8 không bị chia nhỏ và đẩy vào Antigravity |
| **📸 Chụp màn hình** (`/ss`) | Chụp màn hình chính kèm kích thước logic `W×H` để dùng với `/click x y` |
| **👀 Theo dõi** (`/watch`) | Bật/tắt tự động gửi ảnh màn hình mỗi 60 giây (tối đa 15 lần, có nút **⏹ Dừng theo dõi**) |
| **⏎ Bấm Enter** (`/enter`, `/cmdenter`) | Focus Antigravity và bấm `Enter` hoặc `⌘+Enter` |
| **✅ Bấm Accept** (`/accept`) | Click vào tọa độ đã ghim bằng `/setaccept` |
| `/click x y` | Click chuột chính xác vào tọa độ `(x, y)` theo kích thước `W×H` trên ảnh chụp |
| **📊 Context** (`/ctx`) | Đọc lượng Context hiện tại (`Ctx: XX% • XXk/512k`) trực tiếp từ Language Server / `AntigravityMonitor`, cảnh báo gợi ý dùng **New Conversation** khi `>= 75%` |
| **🪟 Bật tab Anti** (`/anti`, `/open`) | Bật, bỏ ẩn (`Cmd+H`) / bỏ thu nhỏ Dock và đưa cửa sổ Antigravity lên phía trước kèm ảnh chụp xác nhận |
| **⚙️ Chế độ gửi** (`/mode`) | Chuyển đổi giữa **Auto** (gửi thẳng) và **Confirm** (xem trước 200 ký tự đầu kèm 4 nút: **🚀 Gửi chat hiện tại**, **✨ Gửi New Conversation**, **🪟 Bật tab Anti**, **❌ Hủy**) |
| **🧪 Test & Build** (`/build`) | Chạy `npm run test:parser && npm run build` ở gốc dự án và báo PASS/FAIL |
| **📊 Git Status** (`/status`) | Xem `git status -sb` và cảnh báo nếu có file nhạy cảm |
| **🚀 Update / Push** (`/push [ghi chú]`, `/update [ghi chú]`) | Quét chặn tuyệt đối file nhạy cảm (`.env`, `serviceAccountKey.json`, `*.pem`, `config.local.json`), kiểm tra file thay đổi / commit chờ đẩy và hiện 2 lựa chọn: **🔔 Cập nhật có thông báo** (tăng `+0.01` trong `src/data/changelog.json` để bật pop-up) hoặc **🔕 Cập nhật không thông báo** (giữ nguyên phiên bản, push im lặng với `SKIP_VERSION_BUMP=1`) |
| **☕ Giữ máy thức** (`/awake`) | Bật/tắt `caffeinate -dimsu` (tự động tắt khi dừng bot) |
| **🔋 Trạng thái máy** (`/sys`) | Xem % pin/sạc, `caffeinate`, trạng thái Antigravity và Vite dev server |
