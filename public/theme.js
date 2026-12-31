// Áp dụng màu đã lưu trước khi trình duyệt vẽ trang.
(() => {
  const key = 'zero-shop.theme';
  const root = document.documentElement;
  const color = document.querySelector('meta[name="theme-color"]');

  let light = false;
  function apply() {
    root.dataset.theme = light ? 'light' : 'dark';
    color.content = light ? '#f8f5ed' : '#000000';
  }

  try {
    light = localStorage.getItem(key) === 'light';
  } catch {
    // Giữ nền đen khi trình duyệt chặn lưu trữ.
  }
  apply();

  window.addEventListener('storage', event => {
    if (event.key !== key && event.key !== null) return;
    light = event.newValue === 'light';
    apply();
  });

  document.addEventListener('DOMContentLoaded', () => {
    const toggle = document.querySelector('.theme-switch');
    toggle.onclick = () => {
      light = !light;
      if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        // Tính từ tâm nút tới góc xa nhất, kể cả khi trang đã cuộn.
        const { left, top, width, height } = toggle.getBoundingClientRect();
        const x = left + width / 2;
        const y = top + height / 2;
        const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
        root.style.setProperty('--theme-origin', `${x}px ${y}px`);
        root.style.setProperty('--theme-radius', `${Math.ceil(radius)}px`);
        document.startViewTransition(apply);
      } else {
        apply();
      }
      try {
        localStorage.setItem(key, light ? 'light' : 'dark');
      } catch {
        // Khi trình duyệt chặn lưu trữ, màu chỉ áp dụng cho trang đang mở.
      }
    };
  });
})();
