import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { createApp } from '../src/app.js';

const cloudChromium = '/opt/pw-browsers/chromium';
const shots = process.env.SHOTS_DIR;
let server, url, dir, browser;

before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'e2e-'));
  server = createApp({ dataDir: dir, orderLimit: 100 });
  await new Promise((done) => server.listen(0, done));
  url = `http://localhost:${server.address().port}`;
  browser = await chromium.launch(existsSync(cloudChromium) ? { executablePath: cloudChromium } : {});
  if (shots) await mkdir(shots, { recursive: true });
});
after(async () => {
  await browser?.close();
  server.close();
  await rm(dir, { recursive: true, force: true });
});

async function open(path, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', ...options });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto(url + path, { waitUntil: 'networkidle' });
  return { page, errors, context };
}

const serious = async (page) =>
  (await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`);

const overflows = (page) => page.evaluate(() => document.documentElement.scrollWidth > innerWidth);

for (const [name, viewport] of [['desktop', { width: 1440, height: 900 }], ['tablet', { width: 820, height: 1100 }], ['mobile', { width: 375, height: 812 }], ['narrow', { width: 320, height: 640 }]]) {
  test(`${name}: không tràn ngang, không lỗi, đạt axe`, async () => {
    for (const [label, path] of [['home', '/'], ['game', '/game/quan-pho-nua-dem'], ['404', '/x']]) {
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

test('đổi game bằng chuột và bàn phím; cảnh chạy động', async () => {
  const { page, context } = await open('/', { reducedMotion: 'no-preference' });
  await page.click('[data-pick="kiem-khach-giay"]');
  assert.ok(await page.isVisible('[data-panel="kiem-khach-giay"]'));
  const frame = () => page.evaluate(() => document.querySelector('[data-panel]:not([hidden]) canvas')?.toDataURL());
  await page.waitForSelector('[data-panel]:not([hidden]) canvas');
  const first = await frame();
  await page.waitForTimeout(600);
  assert.notEqual(await frame(), first);
  await page.keyboard.press('ArrowRight');
  assert.ok(await page.isVisible('[data-panel="rung-biet-noi"]'));
  assert.equal(new URL(page.url()).pathname, '/');
  await context.close();
});

test('giảm chuyển động thì cảnh đứng yên', async () => {
  const { page, context } = await open('/');
  await page.waitForTimeout(500);
  assert.equal(await page.locator('canvas').count(), 0);
  await context.close();
});

test('laptop thấp: cảnh, giá và nút mua nằm trọn màn hình đầu', async () => {
  const { page, context } = await open('/', { viewport: { width: 1280, height: 720 } });
  const box = await page.locator('[data-panel]:not([hidden]) [data-add]').boundingBox();
  assert.ok(box.y + box.height <= 720, `nút ở ${box.y + box.height}px`);
  await context.close();
});

test('thanh giỏ hiện khi có game và mở được giỏ', async () => {
  const { page, context } = await open('/', { viewport: { width: 375, height: 812 } });
  assert.equal(await page.isVisible('[data-bar]'), false);
  await page.locator('.list [data-add]').first().click();
  assert.match(await page.textContent('[data-bar]'), /1 game, 189\.000₫/);
  assert.deepEqual(await serious(page), []);
  await page.click('[data-bar]');
  assert.ok(await page.isVisible('#cart'));
  await context.close();
});

test('lọc, thêm vào giỏ, đặt đơn thử', async () => {
  const { page, errors, context } = await open('/');
  await page.fill('input[name=q]', 'rung');
  await page.waitForFunction(() => document.querySelectorAll('.list li').length === 1);
  await page.click('.list [data-add]');
  await page.reload({ waitUntil: 'networkidle' });
  assert.equal(await page.textContent('[data-count]'), '1');

  await page.click('[data-open-cart]');
  await page.fill('#email', 'sai');
  await page.click('#checkout [type=submit]');
  assert.match(await page.textContent('#message'), /Email chưa đúng/);
  assert.deepEqual(await serious(page), []);
  if (shots) await page.screenshot({ path: join(shots, 'desktop-cart.png') });

  await page.fill('#email', 'ban@vidu.com');
  await page.click('#checkout [type=submit]');
  await page.waitForFunction(() => document.querySelector('#message').textContent.startsWith('Đã ghi'));
  assert.equal(await page.textContent('[data-count]'), '0');
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => document.activeElement.hasAttribute('data-open-cart')), true);
  assert.deepEqual(errors, []);
  await context.close();
});

test('không có JavaScript vẫn xem và lọc được', async () => {
  const { page, context } = await open('/', { javaScriptEnabled: false });
  await page.fill('input[name=q]', 'pho');
  await page.click('.filters button');
  assert.equal(await page.locator('.list li').count(), 1);
  await page.click('.case');
  assert.match(page.url(), /\/game\/quan-pho-nua-dem$/);
  await context.close();
});
