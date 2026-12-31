# Thiết kế: Zero Shop

Hướng do người dùng chọn: theo bố cục và không khí của https://fitosauna.com/ (ảnh điện ảnh tràn viền,
nền kem, ít chữ). Không sao chép ảnh, logo hay lời của họ.

## Màu
`#fcf6ec` nền kem, `#f4ede2` mảng phụ, `#0d0b08` mực, `#6d655a` chữ phụ, `#d9d0c2` vạch. Màu còn lại đến từ ảnh.

## Chữ
Archivo 400 cho tiêu đề và thân bài; Archivo Narrow 600 in hoa cho nút và nhãn ngắn. Tự host.

## Bố cục
- Đầu trang: cụm nút trái, tên shop giữa, giỏ phải; trong suốt trên ảnh, kính mờ khi đã cuộn.
- Màn đầu: ảnh một game choán màn hình, tên, một câu, giá và nút mua ở đáy.
- Chia đôi: tiêu đề và bộ lọc đứng yên bên trái, ảnh lớn xếp chồng bên phải.
- Kết: ảnh tràn viền với một thẻ kem ở giữa.
- Nút vuông, viền 1px. Không bo góc, không bóng đổ.

## Ảnh
`public/shots/<mã game>.jpg|webp|png`, ảnh ngang từ 1920×1080. Thiếu thì hiện khung giữ chỗ ghi tên tệp.
Không tự vẽ tranh thay ảnh.
