document.documentElement.classList.add('js');
const $ = (selector) => document.querySelector(selector);
const menu = $('.menu');
const nav = $('#nav');
const sections = [...nav.querySelectorAll('a')].map(link => ({
  link,
  section: document.getElementById(link.hash.slice(1)),
})).filter(entry => entry.section);

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
}

menu.onclick = () => setMenu(!nav.classList.contains('open'));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});

function updateNav() {
  const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
  const target = sections.find(({ link }) => link.hash === location.hash);
  const current = atBottom ? (target && target.section.getBoundingClientRect().top >= 0 ? target : sections.at(-1))
    : sections.findLast(({ section }) => section.getBoundingClientRect().top < 145);
  for (const entry of sections) {
    if (entry === current) entry.link.setAttribute('aria-current', 'location');
    else entry.link.removeAttribute('aria-current');
  }
}
window.addEventListener('scroll', updateNav, { passive: true });
window.addEventListener('resize', updateNav);
window.addEventListener('hashchange', updateNav);
updateNav();

for (const dialog of document.querySelectorAll('dialog')) {
  dialog.addEventListener('click', event => {
    if (dialog === cart && pending) return;
    if (event.target.closest('[data-close]')) return dialog.close();
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
}

function setupGallery() {
  const gallery = $('.gallery');
  const deck = $('.deck');
  const photos = [...deck.querySelectorAll('.frame')];
  const viewer = $('#viewer');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const stack = $('.floating-cards');
  let position = 0;
  let wheelUntil = 0;
  let accumulated = 0;
  let lastWheel = 0;
  let swipeStart;
  let suppressClick = false;

  const steps = photos.map((photo, index) => {
    const step = document.createElement('button');
    const thumb = photo.querySelector('img').cloneNode();
    step.setAttribute('aria-label', thumb.alt);
    thumb.alt = '';
    thumb.draggable = false;
    step.append(thumb);
    step.onclick = () => select(index, Math.sign(index - position));
    $('.steps').append(step);
    return step;
  });

  function updateCaption() {
    const image = photos[position].querySelector('img');
    const count = `${position + 1} / ${photos.length}`;
    const before = (position + photos.length - 1) % photos.length;
    const after = (position + 1) % photos.length;
    photos.forEach((photo, index) => {
      photo.classList.toggle('behind-left', index === before);
      photo.classList.toggle('behind-right', index === after);
    });
    $('.scene').textContent = image.alt;
    $('.ambient').src = image.src;
    $('.counter').textContent = [position + 1, photos.length].map(n => String(n).padStart(2, '0')).join(' / ');
    steps.forEach((step, i) => step.setAttribute('aria-current', String(i === position)));
    $('#caption').textContent = count + ' · ' + image.alt;
    const large = viewer.querySelector('img');
    large.src = image.src;
    large.alt = image.alt;
  }

  function select(index, direction) {
    const next = (index + photos.length) % photos.length;
    if (next === position) return;
    const previous = photos[position];
    const current = photos[next];
    const moveFocus = document.activeElement === previous;
    for (const photo of photos) {
      photo.getAnimations().forEach(animation => animation.cancel());
      photo.classList.remove('leaving');
    }
    previous.classList.remove('active');
    previous.inert = true;
    current.classList.add('active');
    current.inert = false;
    position = next;
    updateCaption();
    if (moveFocus) current.focus({ preventScroll: true });
    if (reducedMotion.matches || viewer.open) return;

    // The top card lifts away while the next one rises from the stack.
    previous.classList.add('leaving');
    const exit = previous.animate([
      { transform: 'none', opacity: 1 },
      { transform: `translate3d(${-12 * direction}%, -6%, 45px) rotateZ(${-4 * direction}deg) rotateY(${-18 * direction}deg)`, opacity: 1, offset: .36 },
      { transform: `translate3d(${-34 * direction}%, 1%, -65px) rotateZ(${-8 * direction}deg) rotateY(${-84 * direction}deg)`, opacity: 0 },
    ], { duration: 540, fill: 'forwards', easing: 'cubic-bezier(.32,.05,.32,1)' });
    current.animate([
      { transform: `translate3d(${5 * direction}%, 0, -95px) rotateZ(${3 * direction}deg)`, opacity: .55 },
      { transform: `translate3d(${10 * direction}%, -1%, -55px) rotateY(${10 * direction}deg) rotateZ(${4 * direction}deg)`, opacity: 1, offset: .32 },
      { transform: `translate3d(0, -1%, 8px) rotateZ(${-.35 * direction}deg)`, offset: .76 },
      { transform: 'none' },
    ], { duration: 780, easing: 'cubic-bezier(.32,.08,.2,1)' });
    exit.onfinish = () => {
      previous.classList.remove('leaving');
      exit.cancel();
    };
  }

  function move(direction) {
    select(position + direction, direction);
  }
  photos.forEach((photo, index) => {
    photo.inert = index !== 0;
    photo.ondragstart = event => event.preventDefault();
    photo.onclick = event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      if (suppressClick && event.detail) return;
      viewer.showModal();
    };
  });
  photos[0].classList.add('active');
  updateCaption();
  $('[data-prev]').onclick = $('[data-back]').onclick = () => move(-1);
  $('[data-next]').onclick = $('[data-forward]').onclick = () => move(1);
  gallery.onkeydown = event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    move(event.key === 'ArrowLeft' ? -1 : 1);
  };

  // Ignore wheel momentum, and let the page scroll past either end of the deck.
  deck.addEventListener('wheel', event => {
    if (event.ctrlKey || !event.cancelable) return;
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    const direction = Math.sign(delta);
    const rect = deck.getBoundingClientRect();
    if (!direction || rect.top < 0 || rect.bottom > window.innerHeight + 12) return;
    if (performance.now() < wheelUntil) {
      event.preventDefault();
      return;
    }
    if (!photos[position + direction]) return;
    event.preventDefault();
    const now = performance.now();
    if (now - lastWheel > 160 || Math.sign(accumulated) !== direction) accumulated = 0;
    lastWheel = now;
    accumulated += delta;
    if (event.deltaMode === 0 && Math.abs(accumulated) < 12) return;
    accumulated = 0;
    wheelUntil = now + 760;
    move(direction);
  }, { passive: false });

  // Measure the stationary deck so the tilt never feeds back into the pointer.
  deck.onpointermove = event => {
    if (event.pointerType !== 'mouse' || reducedMotion.matches) return;
    const rect = deck.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - .5;
    const y = (event.clientY - rect.top) / rect.height - .5;
    stack.style.setProperty('--pitch', `${-y * 7}deg`);
    stack.style.setProperty('--yaw', `${x * 9}deg`);
  };
  deck.onpointerleave = () => {
    stack.style.removeProperty('--pitch');
    stack.style.removeProperty('--yaw');
  };
  deck.onpointerdown = event => {
    suppressClick = false;
    swipeStart = event.isPrimary && event.button === 0 ? event : null;
  };
  deck.onpointercancel = () => { swipeStart = null; };
  deck.onpointerup = event => {
    if (swipeStart?.pointerId !== event.pointerId) return;
    const dx = event.clientX - swipeStart.clientX;
    const dy = event.clientY - swipeStart.clientY;
    swipeStart = null;
    if (Math.abs(dx) < 36 || Math.abs(dx) < Math.abs(dy)) return;
    suppressClick = true;
    move(dx < 0 ? 1 : -1);
  };
}
if ($('#viewer')) setupGallery();

const cart = $('#cart');
const checkout = $('#checkout');
const email = checkout.elements.email;
const message = $('#message');
const receipt = $('[data-receipt]');
const add = $('[data-add]');
let hasGame = readCart();
let pending = false;
let toastTimer;

function readCart() {
  try {
    const saved = JSON.parse(localStorage.getItem('cart'));
    return Array.isArray(saved) && saved.includes('wind');
  } catch {
    return false;
  }
}

function renderCart() {
  $('[data-count]').textContent = hasGame ? '1' : '0';
  $('[data-count]').classList.toggle('full', hasGame);
  if (add) add.querySelector('span').textContent = hasGame ? 'Xem giỏ hàng' : 'Thêm vào giỏ';
  $('[data-empty]').hidden = hasGame || !receipt.hidden;
  $('[data-summary]').hidden = !hasGame || !receipt.hidden;
  $('#cart-title').textContent = !receipt.hidden ? 'Nhận game' : hasGame ? 'Đơn hàng của bạn' : 'Giỏ hàng';
}

function setCart(value) {
  hasGame = value;
  try {
    localStorage.setItem('cart', JSON.stringify(value ? ['wind'] : []));
  } catch {
    // Giỏ hàng vẫn dùng được khi trình duyệt chặn lưu trữ.
  }
  renderCart();
}

function openCart() {
  if (!pending) {
    receipt.hidden = true;
    message.textContent = '';
    email.removeAttribute('aria-invalid');
  }
  renderCart();
  cart.showModal();
  $('#cart-title').focus();
}
$('[data-open-cart]').onclick = openCart;
for (const buy of document.querySelectorAll('[data-buy]')) {
  buy.onclick = () => {
    setCart(true);
    openCart();
  };
}
if (add) {
  add.onclick = () => {
    if (hasGame) return openCart();
    setCart(true);
    const toast = $('#toast');
    toast.textContent = 'Đã thêm WIND vào giỏ hàng';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.textContent = ''; }, 2400);
  };
}
$('[data-remove]').onclick = () => {
  setCart(false);
  $('#cart-title').focus();
};
window.addEventListener('storage', event => {
  if (event.key !== 'cart' && event.key !== null) return;
  hasGame = readCart();
  renderCart();
});

checkout.onsubmit = async event => {
  event.preventDefault();
  if (pending || !hasGame) return;
  email.removeAttribute('aria-invalid');
  if (!email.checkValidity()) {
    email.setAttribute('aria-invalid', 'true');
    message.textContent = 'Email chưa đúng. Ví dụ: ban@vidu.com';
    email.focus();
    return;
  }
  pending = true;
  const submit = checkout.querySelector('[type=submit]');
  submit.disabled = $('[data-remove]').disabled = true;
  cart.querySelector('[data-close]').disabled = true;
  message.textContent = 'Đang xử lý đơn thử…';
  try {
    const reply = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: ['wind'], email: email.value }),
      signal: AbortSignal.timeout(12000),
    });
    const order = await reply.json();
    if (!reply.ok) {
      message.textContent = order.error;
      return;
    }
    $('[data-reference]').textContent = `Đơn thử #${order.id.slice(0, 8).toUpperCase()} · WIND · ${order.total.toLocaleString('vi-VN')}₫`;
    message.textContent = '';
    receipt.hidden = false;
    checkout.reset();
    setCart(false);
    $('#cart-title').focus();
  } catch {
    message.textContent = 'Không kết nối được cửa hàng. Vui lòng thử lại.';
  } finally {
    pending = false;
    submit.disabled = $('[data-remove]').disabled = false;
    cart.querySelector('[data-close]').disabled = false;
  }
};
cart.addEventListener('cancel', event => { if (pending) event.preventDefault(); });
renderCart();
