import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';

const raw = JSON.parse(readFileSync(new URL('../data/games.json', import.meta.url), 'utf8'));

export const finalPrice = (game) => Math.round((game.price * (100 - game.sale)) / 100);
export const games = raw.map((game) => ({ ...game, finalPrice: finalPrice(game) }));
export const genres = [...new Set(games.map((g) => g.genre))];
export const findGame = (id) => games.find((g) => g.id === id);
export const money = (n) => `${n.toLocaleString('vi-VN')}₫`;

export const sorts = {
  '': { label: 'Mặc định', compare: () => 0 },
  asc: { label: 'Giá thấp trước', compare: (a, b) => a.finalPrice - b.finalPrice },
  desc: { label: 'Giá cao trước', compare: (a, b) => b.finalPrice - a.finalPrice },
};

// Bỏ dấu để gõ "den long" vẫn ra "Đèn Lồng".
export const fold = (text) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase().trim();

export function searchGames({ q = '', genre = '', sort = '' } = {}) {
  const needle = fold(q);
  return games
    .filter((g) => (!genre || g.genre === genre) && fold(g.title).includes(needle))
    .sort((Object.hasOwn(sorts, sort) ? sorts[sort] : sorts['']).compare);
}

export class OrderError extends Error {}

// Giá luôn tính ở máy chủ; mọi con số trình duyệt gửi lên đều bị bỏ qua.
export function createOrder(input) {
  const email = typeof input?.email === 'string' ? input.email.trim() : '';
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new OrderError('Email chưa đúng. Ví dụ: ban@vidu.com');
  }
  if (!Array.isArray(input.items) || input.items.length === 0) {
    throw new OrderError('Phiếu đang trống. Hãy chọn ít nhất một đĩa.');
  }
  const items = [...new Set(input.items)].map((id) => {
    const game = findGame(id);
    if (!game) throw new OrderError('Phiếu có đĩa không còn trên kệ. Hãy bỏ ra rồi thử lại.');
    return { id: game.id, title: game.title, price: game.finalPrice };
  });
  return {
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    email,
    items,
    total: items.reduce((sum, item) => sum + item.price, 0),
  };
}
