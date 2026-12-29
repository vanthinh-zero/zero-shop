import { W, H, draw } from './scenes.js';

document.documentElement.classList.add('js');

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const money = (n) => `${n.toLocaleString('vi-VN')}₫`;

const dialog = $('#cart');
const form = $('#checkout');
const message = $('#message');
const catalog = new Map();
let ordered = false;
let cart = new Set(readStored());

function readStored() {
  try {
    const ids = JSON.parse(localStorage.getItem('cart'));
    return Array.isArray(ids) ? ids : [];
  } catch {
    return [];
  }
}

function save() {
  try {
    localStorage.setItem('cart', JSON.stringify([...cart]));
  } catch {
    // Chế độ riêng tư có thể chặn lưu; phiếu vẫn dùng được trong trang này.
  }
}

function say(text, kind = 'ok') {
  message.textContent = text;
  message.dataset.kind = kind;
}

function render() {
  for (const button of $$('[data-add]')) {
    const inCart = cart.has(button.dataset.add);
    button.toggleAttribute('data-in', inCart);
    button.textContent = inCart ? 'Bỏ khỏi giỏ' : 'Thêm vào giỏ';
    button.setAttribute('aria-label', `${button.textContent}: ${button.dataset.title}`);
  }
  $('[data-count]').textContent = cart.size;
  const chosen = [...cart].map((id) => catalog.get(id)).filter(Boolean);
  $('[data-empty]').hidden = cart.size > 0 || ordered;
  const total = money(chosen.reduce((sum, g) => sum + g.finalPrice, 0));
  $('[data-bar]').hidden = chosen.length === 0;
  $('[data-bar-count]').textContent = `${chosen.length} game,`;
  $('[data-bar-total]').textContent = total;
  document.body.classList.toggle('has-bar', chosen.length > 0);
  $('[data-total-row]').hidden = form.hidden = chosen.length === 0;
  $('[data-total]').textContent = total;
  $('[data-lines]').replaceChildren(...chosen.map((game) => {
    const line = document.createElement('li');
    const thumb = new Image(80, 45);
    thumb.src = `/art/${game.id}.png`;
    thumb.alt = '';
    const name = document.createElement('span');
    const price = document.createElement('b');
    const remove = document.createElement('button');
    name.textContent = game.title;
    price.textContent = money(game.finalPrice);
    remove.type = 'button';
    remove.className = 'link';
    remove.textContent = 'Xóa';
    remove.setAttribute('aria-label', `Xóa: ${game.title}`);
    remove.onclick = () => {
      toggle(game.id);
      // Nút vừa bấm đã bị gỡ; giữ focus ở trong phiếu.
      ($('[data-lines] button') ?? $('[data-close]')).focus();
    };
    line.append(thumb, name, price, remove);
    return line;
  }));
}

function toggle(id) {
  const removed = cart.delete(id);
  if (!removed) cart.add(id);
  ordered = false;
  save();
  say('');
  render();
  const title = catalog.get(id)?.title ?? '';
  $('[data-announce]').textContent = `${removed ? 'Đã xóa khỏi giỏ' : 'Đã thêm vào giỏ'}: ${title}`;
}

// Cảnh chạy động: 12 hình/giây, chỉ khi đang nhìn thấy, và chỉ màn lớn hoặc ảnh đang được trỏ tới.
const still = window.matchMedia('(prefers-reduced-motion: reduce)');
const visible = new Set();
const observer = new IntersectionObserver((entries) => {
  for (const entry of entries) visible[entry.isIntersecting ? 'add' : 'delete'](entry.target);
});

function paint(screen, time) {
  let canvas = $('canvas', screen);
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    screen.append(canvas);
  }
  canvas.getContext('2d').putImageData(new ImageData(draw(screen.dataset.scene, time), W, H), 0, 0);
}

function watch(root = document) {
  for (const screen of $$('.screen', root)) observer.observe(screen);
}

let hovered;
let last = 0;
function tick(now) {
  if (now - last > 80 && !still.matches && !document.hidden) {
    last = now;
    for (const screen of visible) {
      if (!screen.isConnected) visible.delete(screen);
      else if ((screen.hasAttribute('data-live') && !screen.closest('[hidden]')) || screen === hovered) paint(screen, now / 1000);
    }
  }
  requestAnimationFrame(tick);
}

for (const type of ['pointerover', 'focusin']) {
  document.addEventListener(type, (event) => {
    hovered = event.target.closest('.list li, .picker li')?.querySelector('.screen');
  });
}

function pick(link) {
  for (const other of $$('[data-pick]')) other.removeAttribute('aria-current');
  link.setAttribute('aria-current', 'true');
  for (const panel of $$('[data-panel]')) panel.hidden = panel.dataset.panel !== link.dataset.pick;
}

document.addEventListener('click', (event) => {
  const add = event.target.closest('[data-add]');
  if (add) return toggle(add.dataset.add);
  if (event.target.closest('[data-open-cart]')) return dialog.showModal();
  if (event.target.closest('[data-close]') || event.target === dialog) return dialog.close();

  const link = event.target.closest('[data-pick]');
  // Bấm ảnh đang chọn (hoặc giữ phím bổ trợ) thì đi như một liên kết thường.
  const plain = !(event.metaKey || event.ctrlKey || event.shiftKey);
  if (link && plain && !link.hasAttribute('aria-current')) {
    event.preventDefault();
    pick(link);
  }
});

$('.picker')?.addEventListener('keydown', (event) => {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
  const links = $$('[data-pick]');
  const at = links.indexOf(event.target);
  if (!step || at < 0) return;
  event.preventDefault();
  const next = links[(at + step + links.length) % links.length];
  next.focus();
  pick(next);
});

watch();
requestAnimationFrame(tick);

const filters = $('.filters');
if (filters) {
  let timer;
  let request;
  const apply = async () => {
    request?.abort();
    request = new AbortController();
    const query = new URLSearchParams([...new FormData(filters)].filter(([, value]) => value));
    try {
      const reply = await fetch(`/api/search?${query}`, { signal: request.signal });
      if (!reply.ok) throw new Error();
      const { html, count } = await reply.json();
      $('[data-results]').innerHTML = html; // HTML do chính máy chủ dựng và đã escape
      watch($('[data-results]'));
      $('[data-result-count]').textContent = `${count} đĩa khớp`;
      history.replaceState(null, '', query.size ? `/?${query}#games` : '/#games');
      render();
    } catch (err) {
      if (err.name !== 'AbortError') filters.submit();
    }
  };
  filters.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(apply, 180);
  });
  filters.addEventListener('submit', (event) => {
    event.preventDefault();
    clearTimeout(timer);
    apply();
  });
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const email = form.elements.email;
  const submit = $('[type=submit]', form);
  email.removeAttribute('aria-invalid');
  if (!email.value.trim() || !email.checkValidity()) {
    email.setAttribute('aria-invalid', 'true');
    email.focus();
    return say('Email chưa đúng. Ví dụ: ban@vidu.com', 'error');
  }
  submit.disabled = true;
  say('Đang ghi đơn…');
  try {
    const reply = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.value, items: [...cart] }),
    });
    const data = await reply.json();
    if (!reply.ok) return say(data.error, 'error');
    cart = new Set();
    ordered = true;
    save();
    render();
    say(`Đã ghi đơn thử ${data.id.slice(0, 8)}, tổng ${money(data.total)}. Chưa thu tiền, chưa gửi key.`);
  } catch {
    say('Không nối được máy chủ. Giỏ hàng vẫn còn, hãy thử lại.', 'error');
  } finally {
    submit.disabled = false;
  }
});

window.addEventListener('storage', (event) => {
  if (event.key !== 'cart') return;
  cart = new Set(readStored().filter((id) => catalog.has(id)));
  render();
});

try {
  const reply = await fetch('/api/games');
  for (const game of await reply.json()) catalog.set(game.id, game);
  cart = new Set([...cart].filter((id) => catalog.has(id)));
} catch {
  say('Không tải được giá. Hãy tải lại trang.', 'error');
}
render();
