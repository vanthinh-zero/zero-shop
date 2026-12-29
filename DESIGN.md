# Thiết kế: Tiệm đĩa Zero

Thế giới: tiệm băng đĩa game Việt Nam đầu những năm 2000. Tường sơn men xanh, biển chữ sơn tay,
đĩa dựng gáy trên kệ, giá dán bằng tem tròn.

## Màu
| Token | Giá trị | Vai trò |
|---|---|---|
| `--wall` | `#1736b5` | tường, chiếm phần lớn mặt trang |
| `--wall-deep` | `#0e2380` | lòng kệ, chân trang |
| `--sun` | `#ffd21f` | biển hiệu, hành động chính |
| `--son` | `#d92d1a` | tem giá giảm, lỗi |
| `--paper` | `#fdfcf7` | giấy phiếu, chữ trên tường |
| `--ink` | `#0a1142` | chữ trên giấy và trên vàng |

## Chữ
- Bungee: tên tiệm, tiêu đề, gáy đĩa. Chỉ dùng cỡ lớn hoặc nhãn ngắn.
- Be Vietnam Pro 400/600: mọi thứ còn lại.

## Hình và chuyển động
- Một chuyển động chủ đạo: đĩa trượt khỏi vỏ (kệ ở trang chủ, vỏ đĩa khi di chuột hoặc focus).
- Vỏ đĩa góc gần vuông (4px); đĩa và tem hình tròn; nút bo 999px.
- `prefers-reduced-motion`: nhảy thẳng tới trạng thái cuối.
