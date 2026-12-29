import { games, genres, sorts, money, findGame } from './store.js';

const esc = (value) =>
  String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const price = (g) => `<span class="price">${
  g.sale ? `<span class="off">-${g.sale}%</span><s><span class="sr">giá cũ </span>${money(g.price)}</s>` : ''
}<b>${money(g.finalPrice)}</b></span>`;

const addButton = (g) =>
  `<button type="button" class="btn js-only" data-add="${g.id}" data-title="${esc(g.title)}" aria-label="Thêm vào giỏ: ${esc(g.title)}">Thêm vào giỏ</button>`;

// Một khung ảnh: ảnh thật nếu đã có, không thì khung giữ chỗ ghi rõ tên tệp cần đặt.
const shot = (assets, g, { eager = false, morph = false } = {}) => {
  const src = assets.shot(g.id);
  const style = morph ? ` style="view-transition-name:shot-${g.id}"` : '';
  return src
    ? `<span class="shot"${style}><img src="${src}" alt="" width="1920" height="1080"${eager ? ' fetchpriority="high"' : ' loading="lazy"'}></span>`
    : `<span class="shot empty"${style}><span class="slot">Chỗ đặt ảnh: ${g.id}.jpg</span></span>`;
};

export function layout({ title, description, assets, body, cinematic = false }) {
  return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta name="theme-color" content="#fcf6ec">
<link rel="icon" href="${assets('/favicon.svg')}" type="image/svg+xml">
<link rel="preload" href="/fonts/archivo-vietnamese-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/archivo-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${assets('/styles.css')}">
<script src="${assets('/app.js')}" type="module"></script>
</head>
<body${cinematic ? ' class="cinematic"' : ''}>
<a class="skip" href="#main">Tới nội dung</a>
<header class="top">
  <nav aria-label="Chính"><a class="box" href="/#games">Game</a><a class="box" href="/#tim">Tìm</a></nav>
  <a class="brand" href="/">Zero Shop</a>
  <button type="button" class="box js-only" data-open-cart>Giỏ <span data-count>0</span></button>
</header>
<main id="main">${body}</main>
<footer>
  <p class="big">Chọn một game<br>cho tối nay</p>
  <nav aria-label="Chân trang"><a href="/#games">Tất cả game</a><a href="/#tim">Tìm game</a></nav>
  <p class="note">Bản demo. Các game đều không có thật, đặt hàng không mất tiền và không nhận được key.</p>
</footer>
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

const option = (value, label, current) =>
  `<option value="${esc(value)}"${value === current ? ' selected' : ''}>${esc(label)}</option>`;

// Màn đầu: một game, ảnh tràn viền.
const hero = (assets, g, { heading = 'h2', link = true, morph = false } = {}) => `<section class="hero" aria-labelledby="hero-title">
  ${shot(assets, g, { eager: true, morph })}
  <div class="over">
    <${heading} id="hero-title">${link ? `<a href="/game/${g.id}">${esc(g.title)}</a>` : esc(g.title)}</${heading}>
    <p>${esc(g.desc)}</p>
    <div class="buy">${price(g)}${addButton(g)}</div>
  </div>
</section>`;

export function results(list, assets) {
  if (!list.length) {
    return `<p class="none">Không tìm thấy game nào. <a href="/#games">Xem tất cả</a></p>`;
  }
  return `<ul class="list">${list.map((g) => `<li>
    <a class="frame" href="/game/${g.id}" tabindex="-1" aria-hidden="true">${shot(assets, g, { morph: true })}</a>
    <div class="info">
      <div>
        <h3><a class="case" href="/game/${g.id}">${esc(g.title)}</a></h3>
        <p class="tag">${esc(g.genre)}</p>
        <p>${esc(g.desc)}</p>
      </div>
      <div class="buy">${price(g)}${addButton(g)}</div>
    </div>
  </li>`).join('')}</ul>`;
}

export function homePage({ assets, list, query }) {
  const [first] = games;
  const last = games.at(-1);
  const body = `<h1 class="sr">Zero Shop, cửa hàng game bản demo</h1>
${hero(assets, first)}
<section class="split" id="games" aria-labelledby="games-title">
  <div class="side" id="tim">
    <h2 id="games-title">Tất cả game</h2>
    <form class="filters" action="/#games" method="get" role="search">
      <input type="search" name="q" value="${esc(query.q)}" placeholder="Tìm theo tên" aria-label="Tìm theo tên">
      <select name="genre" aria-label="Thể loại">${option('', 'Mọi thể loại', query.genre)}${genres.map((g) => option(g, g, query.genre)).join('')}</select>
      <select name="sort" aria-label="Sắp xếp">${Object.entries(sorts).map(([v, s]) => option(v, s.label, query.sort)).join('')}</select>
      <button class="btn no-js">Lọc</button>
    </form>
  </div>
  <div class="stack">
    <p class="sr" role="status" data-result-count></p>
    <div data-results>${results(list, assets)}</div>
  </div>
</section>
<section class="closing" aria-label="Đặt thử">
  ${shot(assets, last)}
  <div class="card">
    <h2>Đặt thử, không mất tiền</h2>
    <p>Bỏ game vào giỏ, ghi email là xong.</p>
    <button type="button" class="btn js-only" data-open-cart>Mở giỏ hàng</button>
  </div>
</section>`;
  return layout({
    title: 'Zero Shop: cửa hàng game bản demo',
    description: 'Sáu game hư cấu. Xem, thêm vào giỏ và đặt thử, không mất tiền.',
    assets,
    body,
    cinematic: true,
  });
}

export function gamePage({ assets, id }) {
  const g = findGame(id);
  if (!g) return null;
  const others = games.filter((o) => o.id !== id);
  const body = `${hero(assets, g, { heading: 'h1', link: false, morph: true })}
<section class="split about">
  <div class="side">
    <h2>Về game này</h2>
    <p class="tag">${esc(g.genre)}</p>
  </div>
  <div class="stack"><p class="story">${esc(g.story)}</p></div>
</section>
<section class="split" aria-labelledby="more">
  <div class="side"><h2 id="more">Game khác</h2></div>
  <div class="stack">${results(others, assets)}</div>
</section>`;
  return layout({ title: `${g.title} | Zero Shop`, description: g.desc, assets, body, cinematic: true });
}

export function notFoundPage({ assets }) {
  return layout({
    title: 'Không tìm thấy | Zero Shop',
    description: 'Trang không tồn tại.',
    assets,
    body: `<section class="lost"><h1>Không có trang này</h1><p><a href="/">Về trang chủ</a></p></section>`,
  });
}
