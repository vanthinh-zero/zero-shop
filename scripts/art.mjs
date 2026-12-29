// Xuất khung hình đầu của mỗi cảnh ra PNG: dùng khi không có JavaScript và khi chưa chạy động.
import { writeFile } from 'node:fs/promises';
import { crc32, deflateSync } from 'node:zlib';
import { W, H, draw, sceneIds } from '../public/scenes.js';

const chunk = (type, body) => {
  const data = Buffer.concat([Buffer.from(type), body]);
  const out = Buffer.alloc(data.length + 8);
  out.writeUInt32BE(body.length, 0);
  data.copy(out, 4);
  out.writeUInt32BE(crc32(data), data.length + 4);
  return out;
};

const header = Buffer.alloc(13);
header.writeUInt32BE(W, 0);
header.writeUInt32BE(H, 4);
header.set([8, 6, 0, 0, 0], 8);

for (const id of sceneIds) {
  const pixels = draw(id, 1.2);
  const rows = Buffer.alloc(H * (W * 4 + 1));
  for (let y = 0; y < H; y++) rows.set(pixels.subarray(y * W * 4, (y + 1) * W * 4), y * (W * 4 + 1) + 1);
  await writeFile(
    new URL(`../public/art/${id}.png`, import.meta.url),
    Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header), chunk('IDAT', deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))]),
  );
}
