import { games, genres, sorts, money, findGame } from './store.js';

const esc = (value) =>
  String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const price = (g) => `<span class="price">${
  g.sale ? `<span class="off">-${g.sale}%</span><s><span class="sr">giá cũ </span>${money(g.price)}</s>` : ''
}<b>${money(g.finalPrice)}</b></span>`;

const addButton = (g) =>
  `<button type="button" class="btn js-only" data-add="${g.id}" data-title="${esc(g.title)}" aria-label="Thêm vào giỏ: ${esc(g.title)}">Thêm vào giỏ</button>`;

// Ảnh tĩnh là khung hình đầu; app.js phủ canvas lên để cảnh chuyển động.
// `morph` đặt tên chuyển cảnh, mỗi trang mỗi tên chỉ một lần.
const screen = (g, { lazy = true, morph = false, live = false } = {}) =>
  `<span class="screen" data-scene="${g.id}"${live ? ' data-live' : ''}${morph ? ` style="view-transition-name:scene-${g.id}"` : ''}><img src="/art/${g.id}.png" alt="" width="320" height="180"${lazy ? ' loading="lazy"' : ''}></span>`;

export function layout({ title, description, assets, body }) {
  return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="${assets('/favicon.svg')}" type="image/svg+xml">
<link rel="preload" href="/fonts/be-vietnam-pro-vietnamese-700-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/be-vietnam-pro-latin-700-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${assets('/styles.css')}">
<script src="${assets('/app.js')}" type="module"></script>
</head>
<body>
<a class="skip" href="#main">Tới nội dung</a>
<header class="top">
  <a class="brand" href="/">Zero Shop</a>
  <button type="button" class="link js-only" data-open-cart>Giỏ hàng (<span data-count>0</span>)</button>
</header>
<main id="main">${body}</main>
<footer>
  <p>Bản demo. Các game đều không có thật, đặt hàng không mất tiền và không nhận được key.</p>
</footer>
<button type="button" class="bar js-only" data-open-cart data-bar hidden><span><span data-bar-count></span> <b data-bar-total></b></span><span>Xem giỏ</span></button>
<p class="sr" role="status" data-announce></p>
<dialog id="cart" aria-labelledby="cart-title">
  <div class="slip">
    <div class="slip-head"><h2 id="cart-title">Giỏ hàng</h2><button type="button" class="link" data-close>Đóng</button></div>
    <p data-empty>Giỏ đang trống.</p>
    <ul data-lines></ul>
    <p class="total" data-total-row>Tổng cộng <b data-total></b></p>
    <form id="checkout" novalidate>
      <label for="email">Email của bạn</label>
      <input id="email" name="email" type="email" autocomplete="email" required aria-describedby="message" placeholder="ban@vidu.com">
      <button type="submit" class="btn primary">Đặt thử (không mất tiền)</button>
    </form>
    <p id="message" role="status"></p>
  </div>
</dialog>
</body>
</html>`;
}

// Một màn hình lớn cho game đang chọn, bên dưới là dải sáu cảnh để đổi.
function stage() {
  return `<section class="stage" aria-label="Game đang chọn">
  ${games.map((g, i) => `<article data-panel="${g.id}"${i ? ' hidden' : ''}>
    <a class="big" href="/game/${g.id}" tabindex="-1" aria-hidden="true">${screen(g, { lazy: i > 0, live: true })}</a>
    <div class="caption">
      <div>
        <h2><a href="/game/${g.id}">${esc(g.title)}</a></h2>
        <p>${esc(g.desc)}</p>
      </div>
      <div class="buy">${price(g)}${addButton(g)}</div>
    </div>
  </article>`).join('')}
  <ul class="picker" aria-label="Chọn game">
    ${games.map((g, i) => `<li><a href="/game/${g.id}" data-pick="${g.id}"${i ? '' : ' aria-current="true"'}>${screen(g)}<span class="sr">${esc(g.title)}</span></a></li>`).join('')}
  </ul>
</section>`;
}

const option = (value, label, current) =>
  `<option value="${esc(value)}"${value === current ? ' selected' : ''}>${esc(label)}</option>`;

export function results(list) {
  if (!list.length) {
    return `<p class="none">Không tìm thấy game nào. <a href="/#games">Xem tất cả</a></p>`;
  }
  return `<ul class="list">${list.map((g) => `<li>
    <a class="thumb" href="/game/${g.id}" tabindex="-1" aria-hidden="true">${screen(g, { morph: true })}</a>
    <div class="info">
      <h3><a class="case" href="/game/${g.id}">${esc(g.title)}</a></h3>
      <p>${esc(g.genre)}. ${esc(g.desc)}</p>
    </div>
    <div class="buy">${price(g)}${addButton(g)}</div>
  </li>`).join('')}</ul>`;
}

export function homePage({ assets, list, query }) {
  const body = `<h1 class="sr">Zero Shop, cửa hàng game bản demo</h1>
${stage()}
<section class="catalog" id="games" aria-labelledby="games-title">
  <div class="catalog-head">
    <h2 id="games-title">Tất cả game</h2>
    <form class="filters" action="/#games" method="get" role="search">
      <input type="search" name="q" value="${esc(query.q)}" placeholder="Tìm theo tên" aria-label="Tìm theo tên">
      <select name="genre" aria-label="Thể loại">${option('', 'Mọi thể loại', query.genre)}${genres.map((g) => option(g, g, query.genre)).join('')}</select>
      <select name="sort" aria-label="Sắp xếp">${Object.entries(sorts).map(([v, s]) => option(v, s.label, query.sort)).join('')}</select>
      <button class="btn no-js">Lọc</button>
    </form>
  </div>
  <p class="sr" role="status" data-result-count></p>
  <div data-results>${results(list)}</div>
</section>`;
  return layout({
    title: 'Zero Shop: cửa hàng game bản demo',
    description: 'Sáu game pixel hư cấu. Xem, thêm vào giỏ và đặt thử, không mất tiền.',
    assets,
    body,
  });
}

export function gamePage({ assets, id }) {
  const g = findGame(id);
  if (!g) return null;
  const others = games.filter((o) => o.id !== id);
  const body = `<article class="detail">
  ${screen(g, { lazy: false, morph: true, live: true })}
  <div class="caption">
    <div>
      <h1>${esc(g.title)}</h1>
      <p class="lead">${esc(g.desc)}</p>
    </div>
    <div class="buy">${price(g)}${addButton(g)}</div>
  </div>
  <p class="story">${esc(g.story)}</p>
  <p class="genre">Thể loại: ${esc(g.genre)}</p>
</article>
<section class="catalog" aria-labelledby="more"><h2 id="more">Game khác</h2>${results(others)}</section>`;
  return layout({ title: `${g.title} | Zero Shop`, description: g.desc, assets, body });
}

export function notFoundPage({ assets }) {
  return layout({
    title: 'Không tìm thấy | Zero Shop',
    description: 'Trang không tồn tại.',
    assets,
    body: `<section class="lost"><h1>Không có trang này</h1><p><a href="/">Về trang chủ</a></p></section>`,
  });
}
