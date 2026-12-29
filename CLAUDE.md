# Zero Shop

Web bán game bản demo, tiếng Việt. Node 22, không có phụ thuộc lúc chạy. Sản phẩm: @PRODUCT.md. Thiết kế: @DESIGN.md.

## Lệnh
- `npm start`: chạy ở cổng 3000
- `npm run check`: lint, build, test máy chủ, test trình duyệt (chạy trước khi commit)
- `SHOTS_DIR=<thư mục> npm run test:e2e`: kèm ảnh chụp desktop, tablet, điện thoại; hãy mở ảnh ra xem

## Mã nguồn
- `src/store.js` dữ liệu, giá, đơn; `src/views.js` HTML dựng ở máy chủ; `src/app.js` HTTP
- `public/` CSS và JS trình duyệt; `dist/` do build sinh ra, không sửa tay
- Mọi chuỗi từ người dùng phải qua `esc()` trước khi vào HTML
- Giá và tổng tiền chỉ tính ở máy chủ

## Nguyên tắc thiết kế dùng lại được
1. Lấy hình ảnh từ đời sống của chủ đề (tiệm đĩa), không lấy từ khuôn mẫu "web bán game" (nền đen, neon).
2. Một điểm nhấn: thao tác rút đĩa. Phần còn lại giữ yên lặng.
3. Chuyển động phải cho thấy điều vừa thay đổi; tôn trọng `prefers-reduced-motion`.
4. Mỗi màn hình đầu phải thấy được thứ có thể bấm vào, kể cả trên điện thoại.
5. Chữ phải đủ dấu tiếng Việt; font tự host.
6. Trang xem và lọc hàng dùng được khi không có JavaScript.
7. Nhãn đọc màn hình chứa đúng chữ hiển thị.
8. Không bịa đánh giá, số liệu, tính năng. Cái gì chưa có thì nói là chưa có.

## Skill và công cụ (đã ghim trong repo)
- `.claude/skills/`: frontend-design, design-taste-frontend (bản gọn 2.6.0), impeccable, ui-ux-pro-max và các skill đi kèm
- `.claude/settings.json`: design hook của impeccable chạy sau Edit/Write và khi dừng; lần đầu tải engine từ GitHub Releases, có đối chiếu checksum
- `.mcp.json`: Playwright MCP 0.0.88 qua `scripts/playwright-mcp.sh`
