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
    button.textContent = inCart ? 'Bỏ khỏi phiếu' : 'Bỏ vào phiếu';
    button.setAttribute('aria-label', `${button.textContent}: ${button.dataset.title}`);
  }
  $('[data-count]').textContent = cart.size;
  const chosen = [...cart].map((id) => catalog.get(id)).filter(Boolean);
  $('[data-empty]').hidden = cart.size > 0 || ordered;
  const total = money(chosen.reduce((sum, g) => sum + g.finalPrice, 0));
  $('[data-bar]').hidden = chosen.length === 0;
  $('[data-bar-count]').textContent = `${chosen.length} đĩa,`;
  $('[data-bar-total]').textContent = total;
  document.body.classList.toggle('has-bar', chosen.length > 0);
  $('[data-total-row]').hidden = form.hidden = chosen.length === 0;
  $('[data-total]').textContent = total;
  $('[data-lines]').replaceChildren(...chosen.map((game) => {
    const line = document.createElement('li');
    const thumb = new Image(56, 56);
    thumb.src = `/covers/${game.id}.svg`;
    thumb.alt = '';
    const name = document.createElement('span');
    const price = document.createElement('b');
    const remove = document.createElement('button');
    name.textContent = game.title;
    price.textContent = money(game.finalPrice);
    remove.type = 'button';
    remove.className = 'link';
    remove.textContent = 'Bỏ ra';
    remove.setAttribute('aria-label', `Bỏ ra: ${game.title}`);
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
  $('[data-announce]').textContent = `${removed ? 'Đã bỏ ra' : 'Đã bỏ vào phiếu'}: ${title}`;
}

function pull(spine) {
  for (const other of $$('[data-spine]')) other.removeAttribute('aria-current');
  spine.setAttribute('aria-current', 'true');
  for (const panel of $$('[data-panel]')) panel.hidden = panel.dataset.panel !== spine.dataset.spine;
}

document.addEventListener('click', (event) => {
  const add = event.target.closest('[data-add]');
  if (add) return toggle(add.dataset.add);
  if (event.target.closest('[data-open-cart]')) return dialog.showModal();
  if (event.target.closest('[data-close]') || event.target === dialog) return dialog.close();

  const spine = event.target.closest('[data-spine]');
  // Bấm gáy đang rút (hoặc giữ phím bổ trợ) thì đi như một liên kết thường.
  const plain = !(event.metaKey || event.ctrlKey || event.shiftKey);
  if (spine && plain && !spine.hasAttribute('aria-current')) {
    event.preventDefault();
    pull(spine);
  }
});

$('.spines')?.addEventListener('keydown', (event) => {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
  const spines = $$('[data-spine]');
  const at = spines.indexOf(event.target);
  if (!step || at < 0) return;
  event.preventDefault();
  const next = spines[(at + step + spines.length) % spines.length];
  next.focus();
  pull(next);
});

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
      $('[data-result-count]').textContent = `${count} đĩa khớp`;
      history.replaceState(null, '', query.size ? `/?${query}#ke` : '/#ke');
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
    say('Không nối được máy chủ. Phiếu vẫn còn, hãy thử lại.', 'error');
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
