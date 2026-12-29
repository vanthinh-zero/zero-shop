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

## Bố cục
- Trang chủ: biển hiệu một dòng trên desktop; ở 1280×720, kệ, giá và nút mua phải nằm trong màn hình đầu.
- "Cả kệ" là các hàng ngang (bìa nhỏ, thông tin, nút), không phải lưới thẻ lặp lại tấm bìa to của kệ.
- Trang game phủ trọn một mảng màu `spine` của game đó; nút mua đứng trước phần kể chuyện.
- Phiếu có đĩa thì hiện thanh vàng ở đáy màn hình.

## Hình và chuyển động
- Chuyển động chủ đạo: đĩa lăn khỏi vỏ. Bìa "bay" từ kệ sang trang game bằng View Transitions (trình duyệt không hỗ trợ thì chuyển trang như thường).
- Đĩa có lỗ trục, rãnh và vệt sáng, để không bị đọc thành bản sao của bìa.
- Vỏ đĩa góc gần vuông (4px); đĩa và tem hình tròn; nút bo 999px.
- `prefers-reduced-motion`: nhảy thẳng tới trạng thái cuối, tắt chuyển cảnh.
