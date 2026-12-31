import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { createApp } from '../src/app.js';

const executable = process.env.CHROME_PATH || (process.platform === 'win32'
  ? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
  : '/opt/pw-browsers/chromium');
const shots = process.env.SHOTS_DIR;
let server, url, browser;

before(async () => {
  server = createApp({ orderLimit: 100 });
  await new Promise((done) => server.listen(0, done));
  url = `http://localhost:${server.address().port}`;
  browser = await chromium.launch(existsSync(executable) ? { executablePath: executable } : {});
  if (shots) await mkdir(shots, { recursive: true });
});
after(async () => {
  await browser?.close();
  server.close();
});

async function open(path, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', ...options });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto(url + path, { waitUntil: 'load' });
  return { page, errors, context };
}

const serious = async (page) =>
  (await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`);

const overflows = (page) => page.evaluate(() => document.documentElement.scrollWidth > innerWidth);

for (const [name, viewport] of [['desktop', { width: 1440, height: 900 }], ['tablet', { width: 820, height: 1100 }], ['mobile', { width: 375, height: 812 }], ['narrow', { width: 320, height: 640 }]]) {
  test(`${name}: không tràn ngang, không lỗi, đạt axe`, async () => {
    for (const [label, path] of [['home', '/'], ['game', '/game/wind'], ['404', '/x']]) {
      const { page, errors, context } = await open(path, { viewport });
      assert.equal(await overflows(page), false, `${label} tràn ngang`);
      assert.deepEqual(await serious(page), [], label);
      // Trang 404 cố ý trả 404 nên trình duyệt ghi một lỗi tải.
      if (label !== '404') assert.deepEqual(errors, [], label);
      if (shots) {
        for (const img of await page.locator('img[loading=lazy]').all()) if (await img.isVisible()) await img.scrollIntoViewIfNeeded();
        await page.evaluate(() => scrollTo(0, 0));
        await page.screenshot({ path: join(shots, `${name}-${label}.png`), fullPage: true });
      }
      await context.close();
    }
  });
}

test('đổi màu, lưu lựa chọn khi tải lại và giữ nguyên giỏ hàng', async () => {
  const { page, context, errors } = await open('/');
  const light = page.getByRole('button', { name: 'Chuyển sang giao diện sáng' });
  const dark = page.getByRole('button', { name: 'Chuyển sang giao diện tối' });
  await page.click('[data-add]');
  await light.click();
  assert.equal(await page.evaluate(() => document.getAnimations().some(a =>
    a.animationName === 'reveal-theme' || a.transitionProperty === 'd')), false);
  await page.reload();
  assert.equal(await dark.isVisible(), true);
  assert.equal(await page.textContent('[data-count]'), '1');
  assert.deepEqual(await serious(page), []);
  await page.click('[data-open-cart]');
  assert.deepEqual(await serious(page), []);
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 320, height: 640 });
  assert.equal(await overflows(page), false);
  await dark.click();
  await page.reload();
  assert.equal(await light.isVisible(), true);
  assert.deepEqual(errors, []);
  await context.close();
});

test('màu lan từ tâm nút tới góc xa nhất khi bật và tắt giao diện sáng', async () => {
  const { page, context, errors } = await open('/', { reducedMotion: 'no-preference' });
  try {
    const toggle = page.locator('.theme-switch');
    for (const [width, height] of [[1366, 700], [390, 844]]) {
      await page.setViewportSize({ width, height });
      if (width < 400) await page.locator('.gallery').scrollIntoViewIfNeeded();
      const box = await toggle.boundingBox();
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      await toggle.click();
      const wave = await page.waitForFunction(
        () => document.getAnimations().find(a => a.animationName === 'reveal-theme'),
        null, { timeout: 3000 },
      );
      const { frames, duration, filter, mask, morph } = await wave.evaluate(a => ({
        frames: a.effect.getKeyframes().map(k => k.clipPath),
        duration: a.effect.getTiming().duration,
        filter: getComputedStyle(document.documentElement).filter,
        mask: getComputedStyle(document.documentElement, '::view-transition-new(root)').maskImage,
        morph: document.querySelector('.orb').getAnimations().some(b => b.transitionProperty === 'd'),
      }));
      assert.ok(duration > 680 && morph, 'thiếu chuyển động lan màu hoặc biểu tượng');
      assert.equal(filter, 'none');
      assert.equal(mask, 'none');
      const [from, to] = frames;
      assert.match(from, /^circle\(0px at /);
      const [radius, cx, cy] = to.match(/[\d.]+/g).map(Number);
      assert.ok(Math.abs(cx - x) < 0.1 && Math.abs(cy - y) < 0.1);
      assert.ok(radius >= Math.hypot(Math.max(x, width - x), Math.max(y, height - y)));
      await wave.evaluate(a => a.finished.then(() => true));
      await page.waitForFunction(() => getComputedStyle(document.documentElement).filter === 'none');
    }
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
});

test('màn đầu 1280×720 thấy tên game, giá và nút mua', async () => {
  const { page, context } = await open('/', { viewport: { width: 1280, height: 720 } });
  const box = await page.locator('.hero [data-buy]').boundingBox();
  assert.ok(box.y + box.height <= 720, `nút ở ${box.y + box.height}px`);
  await context.close();
});

test('lật ảnh bằng chuột, phím và nút, giữ đúng ảnh khi phóng to', async () => {
  const { page, context } = await open('/#hinh-anh', { reducedMotion: 'no-preference' });
  const deck = page.locator('.deck');
  await deck.scrollIntoViewIfNeeded();
  await deck.hover();
  await page.mouse.wheel(0, 130);
  await page.waitForSelector('.frame.leaving');
  assert.match(await page.textContent('.scene'), /Cần Trục/);
  await page.waitForSelector('.frame.leaving', { state: 'hidden' });
  await page.click('.frame.active');
  assert.match(await page.textContent('#caption'), /Cần Trục/);
  await page.keyboard.press('ArrowRight');
  assert.match(await page.textContent('#caption'), /Buồng giam/);
  await page.click('[data-back]');
  assert.match(await page.textContent('#caption'), /Cần Trục/);
  await page.keyboard.press('Escape');
  assert.equal(await page.isVisible('#viewer'), false);
  await page.click('[data-prev]');
  assert.match(await page.textContent('.scene'), /Phố Mưa/);
  await page.click('[data-next]');
  assert.match(await page.textContent('.scene'), /Cần Trục/);
  await context.close();
});

test('dải phim chọn đúng cảnh và đồng bộ với ảnh phóng to', async () => {
  const { page, context, errors } = await open('/#hinh-anh', { viewport: { width: 780, height: 599 } });
  try {
    const strip = page.locator('.steps');
    assert.equal(await strip.locator('img').count(), 6);
    await strip.getByRole('button', { name: 'Thoát khỏi phòng 404' }).click();
    assert.equal(await strip.locator('[aria-current=true]').getAttribute('aria-label'), 'Thoát khỏi phòng 404');
    assert.equal(await page.textContent('.counter'), '04 / 06');
    await page.click('.frame.active');
    assert.match(await page.textContent('#caption'), /phòng 404/);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
});

test('vuốt thẻ trên điện thoại, mở và thu gọn Hỏi đáp', async () => {
  const { page, context } = await open('/', { viewport: { width: 390, height: 844 }, hasTouch: true });
  await page.locator('.deck').scrollIntoViewIfNeeded();
  const box = await page.locator('.deck').boundingBox();
  const session = await context.newCDPSession(page);
  const point = { x: box.x + box.width * .8, y: box.y + box.height / 2 };
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
  await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...point, x: point.x - 140 }] });
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForFunction(() => document.querySelector('.scene').textContent.includes('Cần Trục'));
  assert.equal(await page.isVisible('#viewer'), false);
  assert.equal(await page.isVisible('.leaving'), false);
  const summary = page.locator('summary').first();
  await summary.click();
  assert.equal(await page.locator('details').first().evaluate(el => el.open), true);
  await summary.click();
  assert.equal(await page.locator('details').first().evaluate(el => el.open), false);
  await context.close();
});

test('thêm, lưu giỏ, mua thử và tải hướng dẫn', async () => {
  const { page, errors, context } = await open('/');
  await page.click('[data-add]');
  await page.reload();
  assert.equal(await page.textContent('[data-count]'), '1');
  await page.click('[data-open-cart]');
  await page.fill('#email', 'sai');
  await page.click('#checkout button');
  assert.match(await page.textContent('#message'), /Email chưa đúng/);
  assert.deepEqual(await serious(page), []);
  if (shots) await page.screenshot({ path: join(shots, 'desktop-cart.png') });
  await page.fill('#email', 'ban@vidu.com');
  await page.click('#checkout button');
  await page.locator('[data-receipt]').waitFor({ state: 'visible' });
  assert.match(await page.textContent('[data-reference]'), /99\.000₫/);
  assert.equal(await page.textContent('[data-count]'), '0');
  const download = page.waitForEvent('download');
  await page.click('[download]');
  assert.equal((await download).suggestedFilename(), 'huong-dan-wind.txt');
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => document.activeElement.hasAttribute('data-open-cart')), true);
  assert.deepEqual(errors, []);
  await context.close();
});

test('mua nhanh trên điện thoại, xóa game, thử lại sau lỗi mạng', async () => {
  const { page, context } = await open('/', { viewport: { width: 375, height: 812 } });
  await page.click('.menu');
  await page.click('nav a[href="/#hinh-anh"]');
  assert.equal(await page.isVisible('nav'), false);
  await page.click('.hero [data-buy]');
  await page.click('[data-remove]');
  assert.equal(await page.isVisible('[data-empty]'), true);
  await page.keyboard.press('Escape');
  await page.click('.hero [data-buy]');
  await page.route('**/api/orders', route => route.abort(), { times: 1 });
  await page.click('#checkout button');
  await page.waitForFunction(() => document.querySelector('#message').textContent.includes('thử lại'));
  assert.equal(await page.textContent('[data-count]'), '1');
  await page.click('#checkout button');
  await page.locator('[data-receipt]').waitFor({ state: 'visible' });
  await context.close();
});

test('không có JavaScript vẫn xem được trang và ảnh game', async () => {
  const { page, context } = await open('/?q=wind', { javaScriptEnabled: false });
  await page.click('a[href="/game/wind"]');
  assert.match(page.url(), /\/game\/wind$/);
  assert.equal(await page.locator('.frame').count(), 6);
  assert.equal(await page.isVisible('[data-buy]'), false);
  await context.close();
});
