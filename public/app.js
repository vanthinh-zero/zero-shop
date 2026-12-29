const $ = (sel) => document.querySelector(sel);
const money = (n) => n.toLocaleString('vi-VN') + '₫';

const shapes = {
  lantern: '<path d="M160 20v35"/><ellipse cx="160" cy="105" rx="45" ry="50"/><path d="M135 60h50M135 152h50M160 155v30"/>',
  planet: '<circle cx="160" cy="100" r="48"/><ellipse cx="160" cy="100" rx="95" ry="22" transform="rotate(-18 160 100)"/>',
  bowl: '<path d="M80 100h160c0 45-35 70-80 70s-80-25-80-70z"/><path d="M130 80c-15-20 15-25 0-50M165 80c-15-20 15-25 0-50M200 80c-15-20 15-25 0-50"/>',
  wave: '<path d="M20 120q35-35 70 0t70 0 70 0 70 0M20 155q35-35 70 0t70 0 70 0 70 0M110 80h90l25-30h-80z"/>',
  blade: '<path d="M90 170L230 30l-25 75-90 80zM80 130l60 55M65 185l30-28"/>',
  tree: '<path d="M160 185v-70M160 140l-30-25M160 128l30-25"/><circle cx="160" cy="75" r="55"/>',
};

function cover({ art, colors: [bg, ink] }) {
  const box = document.createElement('div');
  box.className = 'cover';
  box.innerHTML = `<svg viewBox="0 0 320 200" aria-hidden="true"><rect width="320" height="200" fill="${bg}"/><g fill="none" stroke="${ink}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${shapes[art]}</g></svg>`;
  return box;
}

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

const res = await fetch('/api/games');
const games = await res.json();
let genre = 'Tất cả';
let cart = load();

function load() {
  try {
    const ids = JSON.parse(localStorage.getItem('cart'));
    return new Set(ids.filter((id) => games.some((g) => g.id === id)));
  } catch {
    return new Set();
  }
}

function toggle(id) {
  if (!cart.delete(id)) cart.add(id);
  localStorage.setItem('cart', JSON.stringify([...cart]));
  $('#message').textContent = '';
  render();
}

function card(game) {
  const node = el('article', '', 'card');
  const price = el('p', '', 'price');
  price.append(el('strong', money(game.finalPrice)));
  if (game.sale) price.append(el('s', money(game.price)), el('span', `-${game.sale}%`, 'badge'));
  const button = el('button', cart.has(game.id) ? '✓ Trong giỏ' : 'Thêm vào giỏ');
  button.type = 'button';
  button.dataset.id = game.id;
  button.setAttribute('aria-pressed', cart.has(game.id));
  button.onclick = () => {
    toggle(game.id);
    $(`button[data-id="${game.id}"]`)?.focus();
  };
  node.append(cover(game), el('small', game.genre), el('h3', game.title), el('p', game.desc), price, button);
  return node;
}

function render() {
  const query = $('#search').value.trim().toLocaleLowerCase('vi');
  const shown = games.filter((g) =>
    (genre === 'Tất cả' || g.genre === genre) && g.title.toLocaleLowerCase('vi').includes(query));
  $('#grid').replaceChildren(...(shown.length ? shown.map(card) : [el('p', 'Không có game nào khớp.')]));

  const chosen = games.filter((g) => cart.has(g.id));
  $('#count').textContent = chosen.length;
  $('#total').textContent = money(chosen.reduce((sum, g) => sum + g.finalPrice, 0));
  $('#lines').replaceChildren(...chosen.map((g) => {
    const line = el('li');
    const remove = el('button', 'Bỏ');
    remove.type = 'button';
    remove.onclick = () => toggle(g.id);
    line.append(el('span', g.title), el('b', money(g.finalPrice)), remove);
    return line;
  }));
  $('#checkout').hidden = chosen.length === 0;
}

$('#genres').append(...['Tất cả', ...new Set(games.map((g) => g.genre))].map((name) => {
  const button = el('button', name);
  button.type = 'button';
  button.setAttribute('aria-pressed', name === genre);
  button.onclick = () => {
    genre = name;
    for (const b of $('#genres').children) b.setAttribute('aria-pressed', b === button);
    render();
  };
  return button;
}));

$('#search').oninput = render;
$('#open-cart').onclick = () => $('#cart').showModal();
$('.close').onclick = () => $('#cart').close();

$('#checkout').onsubmit = async (event) => {
  event.preventDefault();
  const submit = event.target.querySelector('[type=submit]');
  submit.disabled = true;
  try {
    const reply = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: $('#email').value, items: [...cart] }),
    });
    const data = await reply.json();
    if (!reply.ok) throw new Error(data.error);
    cart = new Set();
    localStorage.removeItem('cart');
    render();
    $('#message').textContent = `Đã ghi đơn ${data.id.slice(0, 8)} (${money(data.total)}). Đây là đơn thử, chưa thu tiền.`;
  } catch (err) {
    $('#message').textContent = err.message || 'Không gửi được đơn, thử lại nhé.';
  } finally {
    submit.disabled = false;
  }
};

render();
