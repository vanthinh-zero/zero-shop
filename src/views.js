import { games, genres, sorts, money, findGame } from './store.js';

const esc = (value) =>
  String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const price = (g) => `<span class="price"><b>${money(g.finalPrice)}</b>${
  g.sale ? ` <s><span class="sr">giá cũ </span>${money(g.price)}</s> <span class="sticker">-${g.sale}%</span>` : ''
}</span>`;

const addButton = (g) =>
  `<button type="button" class="btn js-only" data-add="${g.id}" data-title="${esc(g.title)}" aria-label="Bỏ vào phiếu: ${esc(g.title)}">Bỏ vào phiếu</button>`;

// Vỏ đĩa và chiếc đĩa nằm phía sau; CSS cho đĩa trượt ra.
// `morph` đặt tên chuyển cảnh: bìa "bay" từ kệ sang trang game. Mỗi trang, mỗi tên chỉ một lần.
const jewel = (g, { lazy = true, morph = false } = {}) => `<span class="jewel"${morph ? ` style="view-transition-name:cover-${g.id}"` : ''}>
  <span class="disc" style="--art:url('/covers/${g.id}.svg')"></span>
  <img src="/covers/${g.id}.svg" alt="" width="600" height="600"${lazy ? ' loading="lazy"' : ''}>
</span>`;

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
<meta name="theme-color" content="#1736b5">
<link rel="icon" href="${assets('/favicon.svg')}" type="image/svg+xml">
<link rel="preload" href="/fonts/bungee-vietnamese-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/bungee-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${assets('/styles.css')}">
<script src="${assets('/app.js')}" type="module"></script>
</head>
<body>
<a class="skip" href="#main">Tới nội dung</a>
<header class="top">
  <a class="brand" href="/">Zero</a>
  <nav aria-label="Chính"><a href="/#ke">Cả kệ</a><a href="/#cach-mua">Cách mua</a></nav>
  <button type="button" class="btn js-only" data-open-cart>Phiếu <span data-count>0</span></button>
</header>
<main id="main">${body}</main>
<footer>
  <p class="brand">Zero</p>
  <p>Tiệm đĩa game bản demo. Game trên kệ là hư cấu, không thu tiền thật.</p>
</footer>
<button type="button" class="bar js-only" data-open-cart data-bar hidden><span><span data-bar-count></span> <b data-bar-total></b></span><span>Xem phiếu</span></button>
<p class="sr" role="status" data-announce></p>
<dialog id="cart" aria-labelledby="cart-title">
  <div class="slip">
    <div class="slip-head"><h2 id="cart-title">Phiếu mua</h2><button type="button" class="link" data-close>Đóng</button></div>
    <p data-empty>Phiếu còn trống. Rút một đĩa trên kệ rồi bỏ vào đây.</p>
    <ul data-lines></ul>
    <p class="total" data-total-row>Tổng cộng <b data-total></b></p>
    <form id="checkout" novalidate>
      <label for="email">Email của bạn</label>
      <input id="email" name="email" type="email" autocomplete="email" required aria-describedby="message" placeholder="ban@vidu.com">
      <button type="submit" class="btn primary">Đặt thử, chưa trả tiền</button>
    </form>
    <p id="message" role="status"></p>
  </div>
</dialog>
</body>
</html>`;
}

function shelf() {
  const [first] = games;
  return `<section class="hero" aria-labelledby="hero-title">
  <div class="sign">
    <h1 id="hero-title">Tiệm đĩa <br>Zero</h1>
    <p>Rút một đĩa khỏi kệ, xem thử, ưng thì bỏ vào phiếu.</p>
  </div>
  <div class="rack">
    <ul class="spines" aria-label="Kệ đĩa">
      ${games.map((g, i) => `<li><a href="/game/${g.id}" data-spine="${g.id}"${i === 0 ? ' aria-current="true"' : ''} style="--bg:${g.spine[0]};--fg:${g.spine[1]}"><span>${esc(g.title)}</span></a></li>`).join('')}
    </ul>
    <div class="pulled">
      ${games.map((g) => `<article data-panel="${g.id}"${g === first ? '' : ' hidden'}>
        ${jewel(g, { lazy: g !== first })}
        <div class="about">
          <h2><a href="/game/${g.id}">${esc(g.title)}</a></h2>
          <p>${esc(g.desc)}</p>
          <p>${price(g)}</p>
          ${addButton(g)}
        </div>
      </article>`).join('')}
    </div>
  </div>
</section>`;
}

const option = (value, label, current) =>
  `<option value="${esc(value)}"${value === current ? ' selected' : ''}>${esc(label)}</option>`;

export function results(list) {
  if (!list.length) {
    return `<p class="none">Không có đĩa nào khớp. <a href="/#ke">Xem lại cả kệ</a></p>`;
  }
  return `<ul class="wall">${list.map((g) => `<li>
    <a class="cover" href="/game/${g.id}" tabindex="-1" aria-hidden="true">${jewel(g, { morph: true })}</a>
    <div class="info">
      <h3><a class="case" href="/game/${g.id}">${esc(g.title)}</a></h3>
      <p class="genre">${esc(g.genre)}</p>
      <p>${price(g)}</p>
      ${addButton(g)}
    </div>
  </li>`).join('')}</ul>`;
}

export function homePage({ assets, list, query }) {
  const body = `${shelf()}
<section class="catalog" id="ke" aria-labelledby="ke-title">
  <h2 id="ke-title">Cả kệ</h2>
  <form class="filters" action="/#ke" method="get" role="search">
    <label>Tên game <input type="search" name="q" value="${esc(query.q)}" placeholder="den long"></label>
    <label>Thể loại <select name="genre">${option('', 'Mọi thể loại', query.genre)}${genres.map((g) => option(g, g, query.genre)).join('')}</select></label>
    <label>Sắp xếp <select name="sort">${Object.entries(sorts).map(([v, s]) => option(v, s.label, query.sort)).join('')}</select></label>
    <button class="btn no-js">Lọc</button>
  </form>
  <p class="sr" role="status" data-result-count></p>
  <div data-results>${results(list)}</div>
</section>
<section class="how" id="cach-mua" aria-labelledby="how-title">
  <h2 id="how-title">Cách mua</h2>
  <ol>
    <li><b>Chọn đĩa.</b> Bỏ vào phiếu; mỗi game một bản là đủ.</li>
    <li><b>Ghi email.</b> Máy chủ tính lại giá và ghi đơn thử.</li>
    <li><b>Dừng ở đó.</b> Bản demo chưa thu tiền và chưa gửi key.</li>
  </ol>
</section>`;
  return layout({
    title: 'Tiệm đĩa Zero: chợ game bản demo',
    description: 'Rút một đĩa khỏi kệ, xem thử và đặt đơn thử. Game hư cấu, không thu tiền thật.',
    assets,
    body,
  });
}

export function gamePage({ assets, id }) {
  const g = findGame(id);
  if (!g) return null;
  const others = games.filter((o) => o.id !== id).slice(0, 3);
  const body = `<article class="detail" style="--bg:${g.spine[0]};--fg:${g.spine[1]}">
  ${jewel(g, { lazy: false, morph: true })}
  <div class="about">
    <p class="back"><a href="/#ke">Về cả kệ</a></p>
    <h1>${esc(g.title)}</h1>
    <p class="genre">${esc(g.genre)}</p>
    <p class="lead">${esc(g.desc)}</p>
    <p>${price(g)}</p>
    ${addButton(g)}
    <p class="story">${esc(g.story)}</p>
  </div>
</article>
<section class="catalog" aria-labelledby="more"><h2 id="more">Đĩa bên cạnh</h2>${results(others)}</section>`;
  return layout({ title: `${g.title} | Tiệm đĩa Zero`, description: g.desc, assets, body });
}

export function notFoundPage({ assets }) {
  return layout({
    title: 'Không tìm thấy | Tiệm đĩa Zero',
    description: 'Trang này không có trên kệ.',
    assets,
    body: `<section class="lost"><h1>Kệ này trống</h1><p>Đường dẫn không đúng hoặc đĩa đã được cất đi.</p><p><a class="btn primary" href="/">Về tiệm</a></p></section>`,
  });
}
