# Thiết kế: Zero Shop

Một câu: khung trang im lặng, mọi màu sắc và chuyển động thuộc về game.

## Màu
`#000` chữ và nút, `#fff` nền, `#666` chữ phụ, `#e4e4e4` vạch chia, `#c40000` chỉ cho phần trăm giảm giá.
Không thêm màu thương hiệu; màu đến từ tranh.

## Chữ
Một họ: Be Vietnam Pro 400 và 700, tự host. Viết hoa kiểu câu.

## Hình
- Mỗi game là một cảnh pixel 320×180 vẽ bằng mã trong `public/scenes.js`, phóng to với `image-rendering: pixelated`.
- Sau khi sửa cảnh, chạy `npm run art` để xuất lại PNG trong `public/art/`.
- Cảnh chạy 12 hình/giây: màn lớn luôn chạy, ảnh nhỏ chỉ chạy khi được trỏ hoặc focus.
- `prefers-reduced-motion`: đứng yên.

## Bố cục
- Trang chủ: một màn lớn, chú thích, dải sáu ảnh để đổi game, rồi danh sách dạng hàng.
- Ở 1280×720, cảnh, giá và nút mua nằm trong màn hình đầu.
- Góc 2px. Không bóng đổ, không viên thuốc, không khẩu hiệu, không mục "3 bước".
