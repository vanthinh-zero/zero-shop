import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';

export const games = JSON.parse(readFileSync(new URL('./data/games.json', import.meta.url), 'utf8'));
const byId = new Map(games.map((g) => [g.id, g]));

export const finalPrice = (game) => Math.round((game.price * (100 - game.sale)) / 100);

export class OrderError extends Error {}

// Giá luôn được tính ở máy chủ; mọi con số do trình duyệt gửi lên đều bị bỏ qua.
export function createOrder(input) {
  const email = typeof input?.email === 'string' ? input.email.trim() : '';
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new OrderError('Email không hợp lệ.');
  }
  if (!Array.isArray(input.items) || input.items.length === 0) {
    throw new OrderError('Giỏ hàng đang trống.');
  }
  // Game bản quyền số: mỗi tựa chỉ mua một lần trong một đơn.
  const items = [...new Set(input.items)].map((id) => {
    const game = byId.get(id);
    if (!game) throw new OrderError('Giỏ hàng có game không tồn tại.');
    return { id: game.id, title: game.title, price: finalPrice(game) };
  });
  return {
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    email,
    items,
    total: items.reduce((sum, item) => sum + item.price, 0),
  };
}
