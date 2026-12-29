# Zero Shop

Web bán game bản demo: xem ảnh game cỡ lớn, tìm (không cần gõ dấu), lọc, sắp xếp, giỏ hàng và đặt đơn thử.
Game là hư cấu. **Không thu tiền, không gửi key.**

## Chạy

    npm ci
    npm start                              # http://localhost:3000
    npm run build && NODE_ENV=production npm start

Cần Node 22 trở lên. Biến môi trường: `PORT`, `DATA_DIR` (nơi ghi `orders.jsonl`), `NODE_ENV`.

## Ảnh game
Xem `public/shots/README.md`.

## Kiểm tra

    npm run check

Test trình duyệt cần Chromium. Ngoài Claude Code Cloud, chạy `npx playwright install chromium` một lần.

## Trước khi bán thật
- Thanh toán, tài khoản, giao key, trang quản trị
- Cơ sở dữ liệu thay cho tệp JSONL; chính sách lưu email khách
- Chạy sau proxy HTTPS và giới hạn tần suất ở proxy (giới hạn hiện tại tính theo địa chỉ kết nối)

## Phần của bên thứ ba
Font Archivo và Archivo Narrow (OFL, giấy phép trong `public/fonts/`).
Skill trong `.claude/skills/` giữ giấy phép của tác giả.
