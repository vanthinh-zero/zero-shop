# Zero Shop

Web bán game bản demo: xem, tìm, lọc theo thể loại, giỏ hàng và đặt hàng thử.
Game trong shop là hư cấu. Node thuần, không cần cài thư viện.

## Chạy

    npm start     # http://localhost:3000 (đổi cổng bằng biến PORT)
    npm test

Cần Node 20 trở lên.

## Cấu trúc

- `data/games.json`: danh mục game, sửa tại đây để thêm hoặc đổi giá
- `store.js`: tính giá, kiểm tra đơn
- `server.js`: API và phục vụ trang
- `public/`: giao diện
- `var/orders.jsonl`: đơn hàng (tự tạo, không đưa lên git)

## Chưa có (cần trước khi bán thật)

Thanh toán, tài khoản, giao key game, trang quản trị, giới hạn tần suất, HTTPS.
