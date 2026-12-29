# Zero Shop

Web bán game bản demo, tiếng Việt. Node 22, không có phụ thuộc lúc chạy. Sản phẩm: @PRODUCT.md. Thiết kế: @DESIGN.md.

## Lệnh
- `npm start`: chạy ở cổng 3000
- `npm run check`: lint, build, test máy chủ, test trình duyệt (chạy trước khi commit)
- `SHOTS_DIR=<thư mục> npm run test:e2e`: kèm ảnh chụp desktop, tablet, điện thoại; hãy mở ảnh ra xem

## Mã nguồn
- `src/store.js` dữ liệu, giá, đơn; `src/views.js` HTML dựng ở máy chủ; `src/app.js` HTTP
- `public/scenes.js` cảnh pixel; đổi xong chạy `npm run art`
- `public/` CSS và JS trình duyệt; `dist/` do build sinh ra, không sửa tay
- Mọi chuỗi từ người dùng phải qua `esc()` trước khi vào HTML
- Giá và tổng tiền chỉ tính ở máy chủ

## Nguyên tắc thiết kế dùng lại được
1. Cho xem sản phẩm, đừng trang trí quanh nó: khung trắng đen, màu thuộc về game.
2. Không khẩu hiệu làm duyên, không ẩn dụ "tiệm xưa", không bộ màu "retro vui nhộn". Người dùng đã bác các hướng đó vì nặng mùi AI.
3. Lời văn nói thẳng người chơi làm gì trong game.
4. Chuyển động nằm trong game, không nằm ở khung trang; tôn trọng `prefers-reduced-motion`.
5. Màn hình đầu phải thấy game, giá và nút mua.
6. Trang xem và lọc hàng dùng được khi không có JavaScript.
7. Nhãn đọc màn hình chứa đúng chữ hiển thị.
8. Không bịa đánh giá, số liệu, tính năng.

## Skill và công cụ (đã ghim trong repo)
- `.claude/skills/`: frontend-design, design-taste-frontend (bản gọn 2.6.0), impeccable, ui-ux-pro-max và các skill đi kèm
- `.claude/settings.json`: design hook của impeccable chạy sau Edit/Write và khi dừng; lần đầu tải engine từ GitHub Releases, có đối chiếu checksum
- `.mcp.json`: Playwright MCP 0.0.88 qua `scripts/playwright-mcp.sh`
