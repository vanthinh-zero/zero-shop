import { games, money, findGame } from './store.js';

const esc = (value) => String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const paths = {
  bag: 'M4 7h16l1 14H3L4 7Zm4 2V6a4 4 0 0 1 8 0v3',
  cart: 'M2 3h3l3 13h11l3-9H6M10 20a1 1 0 1 1-2 0 1 1 0 1 1 2 0m10 0a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
  user: 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM5 21v-2a7 6 0 0 1 14 0v2',
  globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2a16 16 0 0 1 0 20 16 16 0 0 1 0-20Z',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  close: 'M5 5l14 14M5 19 19 5',
  menu: 'M3 5h18M3 12h18M3 19h18',
  check: 'M4 12l5 5L20 6',
  expand: 'M3 9V3h6M15 3h6v6M3 15v6h6M15 21h6v-6',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
};
const icon = (name) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
const windows = '<svg width="17" height="17" viewBox="0 0 17 17" fill="currentColor" aria-hidden="true"><path d="M0 0h8v8H0zm9 0h8v8H9zM0 9h8v8H0zm9 0h8v8H9z"/></svg>';

const gallery = [
  ['pho-mua', 'Đầu Phố Mưa'],
  ['can-truc', 'Đối đầu Cần Trục Số 4'],
  ['buong-giam', 'Buồng giam 07'],
  ['phong-404', 'Thoát khỏi phòng 404'],
  ['ga-treo', 'Sân ga số 4'],
  ['cau-vuot', 'Cầu vượt Đông'],
];

function screenshots(assets) {
  const photos = gallery.map(([slug, label]) => `<a class="frame" href="${assets('/shots/' + slug + '.webp')}">
    <img loading="eager" src="${assets('/shots/' + slug + '.webp')}" alt="${label}" width="1280" height="720">
    ${icon('expand')}</a>`).join('');
  return `<section id="hinh-anh" class="wrap gallery" aria-labelledby="gallery-title">
    <div class="section-head"><h2 id="gallery-title">Hình ảnh <em>trong game</em></h2>
      <span class="gesture js-only"><span>Cuộn để lật ảnh</span><span>Vuốt để lật ảnh</span></span>
    </div>
    <div class="stage">
      <button class="square js-only" data-prev aria-label="Ảnh trước">${icon('left')}</button>
      <div class="deck"><img class="ambient js-only" alt="" aria-hidden="true"><div class="floating-cards">${photos}</div></div>
      <button class="square js-only" data-next aria-label="Ảnh sau">${icon('right')}</button>
    </div>
    <div class="caption-bar js-only">
      <strong class="scene" aria-live="polite"></strong>
      <span class="counter"></span>
    </div>
    <div class="steps js-only" role="group" aria-label="Chọn ảnh"></div>
    <dialog id="viewer" aria-labelledby="caption">
      <div class="viewer-top"><span id="caption" aria-live="polite"></span>
        <button class="square" data-close aria-label="Đóng ảnh">${icon('close')}</button>
      </div>
      <img alt="" width="1280" height="720">
      <button class="square" data-back aria-label="Ảnh trước">${icon('left')}</button>
      <button class="square" data-forward aria-label="Ảnh sau">${icon('right')}</button>
    </dialog>
  </section>`;
}

function checkout(game, cover) {
  return `<dialog id="cart" aria-labelledby="cart-title">
    <div class="dialog-head">
      <h2 id="cart-title" tabindex="-1">Giỏ hàng</h2>
      <button class="square" data-close aria-label="Đóng giỏ hàng">${icon('close')}</button>
    </div>
    <div data-empty><p>Giỏ hàng đang trống.</p><a href="/#tong-quan" class="btn primary" data-close>Xem WIND</a></div>
    <div data-summary hidden>
      <div class="item"><img alt="" src="${cover}" width="96" height="72">
        <div><strong>${esc(game.title)}</strong><p>Windows · Bản tải về</p></div>
        <button class="text-link" data-remove>Xóa</button>
      </div>
      <div class="total">Tổng cộng <strong>${money(game.finalPrice)}</strong></div>
      <form id="checkout" novalidate>
        <label for="email">Email nhận game</label>
        <input id="email" name="email" type="email" autocomplete="email" value="player@example.com" required maxlength="254" aria-describedby="demo message">
        <p id="demo">Thanh toán mô phỏng. Bạn có thể dùng email mẫu. Hệ thống không thu tiền hay gửi email.</p>
        <p id="message" role="alert"></p>
        <button class="btn primary" type="submit">Thanh toán thử ${icon('right')}</button>
      </form>
    </div>
    <div data-receipt hidden>
      <p class="success">${icon('check')} Thanh toán thử thành công</p>
      <p data-reference></p>
      <p>Ở bước này bạn sẽ nhận bản tải về của WIND. Trong lần thử này, bạn có thể tải hướng dẫn chơi.</p>
      <a class="btn primary" href="/huong-dan-wind.txt" download>${icon('download')} Tải hướng dẫn chơi</a>
      <button class="text-link" data-close>Về cửa hàng</button>
    </div>
  </dialog>`;
}

const brand = `<a class="brand" href="/#tong-quan" aria-label="Zero Shop">Zero <em>Shop</em></a>`;

function layout(assets, body, title) {
  const game = games[0];
  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} | Zero Shop</title>
<meta name="description" content="${esc(game.desc)}">
<meta name="theme-color" content="#000000">
<link rel="icon" href="${assets('/favicon.svg')}" type="image/svg+xml">
<script src="${assets('/theme.js')}"></script>
<link rel="stylesheet" href="${assets('/styles.css')}">
<script src="${assets('/app.js')}" type="module"></script>
</head>
<body>
<a class="skip" href="#main">Tới nội dung</a>
<header class="top">
  <div class="wrap bar">
    ${brand}
    <nav id="nav" aria-label="Chính">
      <a href="/#tong-quan">Tổng quan</a>
      <a href="/#hinh-anh">Hình ảnh</a>
      <a href="/#ve-game">Về game</a>
      <a href="/#hoi-dap">Hỏi đáp</a>
    </nav>
    <div class="tools js-only">
      <button class="theme-switch" type="button">
        <span title="Chuyển sang giao diện sáng"><span class="sr">Chuyển sang giao diện sáng</span></span>
        <span title="Chuyển sang giao diện tối"><span class="sr">Chuyển sang giao diện tối</span></span>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path class="orb" d="M12 6.8C14.87 6.8 17.2 9.13 17.2 12C17.2 14.87 14.87 17.2 12 17.2C9.13 17.2 6.8 14.87 6.8 12C6.8 9.13 9.13 6.8 12 6.8Z"/>
          <path class="rays" d="M12 1.5v2M12 20.5v2M1.5 12h2M20.5 12h2M4.6 4.6 6 6M18 18l1.4 1.4M4.6 19.4 6 18M18 6l1.4-1.4"/>
        </svg>
      </button>
      <button class="basket" data-open-cart>${icon('bag')} Giỏ hàng <span data-count>0</span></button>
    </div>
    <button class="square menu js-only" aria-expanded="false" aria-controls="nav" aria-label="Menu">${icon('menu')}</button>
  </div>
</header>
<main id="main">${body}</main>
<footer><div class="wrap">${brand}<small>Bản xem thử · Không thu tiền</small><a href="/#tong-quan">Về đầu trang ↑</a></div></footer>
${checkout(game, assets.shot(game.id))}
<div id="toast" role="status"></div>
</body>
</html>`;
}

export function results(list) {
  if (!list.length) return '<p>Không tìm thấy game nào. <a href="/">Xem WIND</a></p>';
  return list.map(game => `<a href="/game/${game.id}">${esc(game.title)} · ${esc(game.subtitle)} · ${money(game.finalPrice)}</a>`).join('');
}

export function homePage({ assets, list, query }) {
  if (query.q || query.genre || query.sort) {
    return layout(assets, `<section class="wrap simple"><h1>Kết quả tìm kiếm</h1>${results(list)}</section>`, 'Tìm game');
  }
  return gamePage({ assets, id: games[0].id });
}

export function gamePage({ assets, id }) {
  const game = findGame(id);
  if (!game) return null;
  const buy = `<button class="btn primary js-only" data-buy>Mua ngay <span>${money(game.finalPrice)}</span></button>`;
  const body = `<section id="tong-quan" class="hero" aria-labelledby="title">
    <img class="key-art" src="${assets.shot(id)}" alt="" fetchpriority="high" width="1902" height="827">
    <div class="wrap">
      <div class="intro">
        <p class="genres">Hành động <i></i> Phiêu lưu <i></i> Sinh tồn</p>
        <h1 id="title"><span class="wordmark">${esc(game.title)}</span><span>${esc(game.subtitle)}</span></h1>
        <p class="desc">${esc(game.desc)}</p>
        <div class="actions">
          ${buy}
          <button class="btn secondary js-only" data-add>${icon('cart')} <span>Thêm vào giỏ</span></button>
          <noscript>${money(game.finalPrice)} · Bật JavaScript để thử đặt mua.</noscript>
        </div>
        <ul class="meta">
          <li>${windows} Windows</li><li>${icon('user')} Chơi đơn</li><li>${icon('globe')} Tiếng Việt</li>
        </ul>
      </div>
    </div>
  </section>
  ${screenshots(assets)}
  <section class="wrap about" id="ve-game" aria-labelledby="about-title">
    <div><h2 id="about-title">Về game</h2>
      <p>${esc(game.story)}</p>
      <p>Lướt qua mái nhà, đỡ đòn rồi phản công và đổi vũ khí ngay giữa chuỗi chém. Từ Phố Mưa đến Ga Treo, mỗi khu phố đều có một con đường để khám phá và một người đang chờ được cứu.</p>
    </div>
    <dl>
      <div><dt>Thể loại</dt><dd>Hành động 2D, phiêu lưu, sinh tồn</dd></div>
      <div><dt>Nền tảng</dt><dd>Windows · Chrome hoặc Edge</dd></div>
      <div><dt>Điều khiển</dt><dd>Bàn phím</dd></div>
      <div><dt>Kết nối</dt><dd>Chơi ngoại tuyến sau khi tải</dd></div>
    </dl>
  </section>
  <section id="hoi-dap" class="wrap faq" aria-labelledby="faq-title">
    <h2 id="faq-title">Hỏi đáp</h2>
    <div>
      <details><summary>Mua thử có mất tiền không?</summary><p>Không. Giá ${money(game.finalPrice)} dùng để bạn thử các bước mua. Sau khi xác nhận, bạn có thể tải hướng dẫn chơi. Bản game đầy đủ chưa phát hành trên cửa hàng này.</p></details>
      <details><summary>Cần cài gì để chơi WIND?</summary><p>Trên Windows, giải nén thư mục game rồi mở index.html bằng Chrome hoặc Edge phiên bản mới. Bạn có thể chơi khi không có mạng.</p></details>
      <details><summary>Tiến trình chơi được lưu ở đâu?</summary><p>Game lưu tiến trình trong trình duyệt trên máy bạn. Hãy dùng cùng trình duyệt và giữ nguyên thư mục game để chơi tiếp.</p></details>
      <details><summary>Điều khiển Phong như thế nào?</summary><p>Dùng A và D để di chuyển, Space để nhảy, Shift để lướt. Nhấn J để chém và L để đỡ đòn.</p></details>
    </div>
  </section>
  <div class="wrap last"><strong>WIND <span>· ${esc(game.subtitle)}</span></strong>${buy}</div>`;
  return layout(assets, body, game.title + ' — ' + game.subtitle);
}

export function notFoundPage({ assets }) {
  return layout(assets, '<section class="wrap simple"><h1>Không tìm thấy trang</h1><a href="/">Về cửa hàng</a></section>', 'Không tìm thấy trang');
}
