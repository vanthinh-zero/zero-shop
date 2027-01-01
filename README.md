# Zero Shop

Trang WIND — Những ngôi nhà quên đường về. Giá thử 99.000₫.
Chọn Mua ngay, giữ email mẫu rồi bấm Thanh toán thử để tải hướng dẫn chơi.
Máy chủ mô phỏng đơn, không lưu email, thu tiền hoặc phân phối bộ game.

## Chạy

    npm ci
    npm start                              # http://127.0.0.1:3000
    npm run build && NODE_ENV=production npm start

Cần Node 22 trở lên. Hỗ trợ `PORT`, `SHOP_HOST`, `NODE_ENV`.

## Ảnh game
Xem `public/shots/README.md`.

## Kiểm tra

    npm run check

Test trình duyệt cần Chromium. Ngoài Claude Code Cloud, chạy `npx playwright install chromium` một lần.

## Trước khi bán thật
- Tích hợp xác nhận thanh toán và cấp quyền tải bản phát hành
- Lưu đơn hàng và thiết lập chính sách lưu email khách
- Chạy sau proxy HTTPS và giới hạn tần suất ở proxy (giới hạn hiện tại tính theo địa chỉ kết nối)

## Phần của bên thứ ba
Font Archivo và Archivo Narrow (OFL, giấy phép trong `public/fonts/`).
Skill `frontend-design` trong `.claude/skills/` giữ giấy phép của tác giả.
