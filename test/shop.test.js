import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../src/app.js';

let server, url, dir;
before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'shop-'));
  server = createApp({ dataDir: dir, orderLimit: 20 });
  await new Promise((done) => server.listen(0, done));
  url = `http://localhost:${server.address().port}`;
});
after(async () => {
  server.close();
  await rm(dir, { recursive: true, force: true });
});

const get = (path, init) => fetch(url + path, init);
const order = (body, type = 'application/json') =>
  get('/api/orders', { method: 'POST', body, headers: { 'Content-Type': type } });

test('ảnh trong public/shots được dùng, thiếu thì hiện khung giữ chỗ', async () => {
  const bare = await (await get('/')).text();
  assert.match(bare, /Chỗ đặt ảnh: den-long-cuoi-cung\.jpg/);

  const publicDir = await mkdtemp(join(tmpdir(), 'pub-'));
  await mkdir(join(publicDir, 'shots'));
  await writeFile(join(publicDir, 'shots', 'rung-biet-noi.webp'), 'x');
  const other = createApp({ dataDir: dir, publicDir });
  await new Promise((done) => other.listen(0, done));
  const base = `http://localhost:${other.address().port}`;
  const html = await (await fetch(`${base}/game/rung-biet-noi`)).text();
  const src = /\/shots\/rung-biet-noi\.webp\?v=\w+/.exec(html)?.[0];
  assert.ok(src);
  assert.equal((await fetch(base + src)).headers.get('content-type'), 'image/webp');
  other.close();
  await rm(publicDir, { recursive: true, force: true });
});

test('trang chủ và trang game dựng sẵn ở máy chủ', async () => {
  const home = await (await get('/')).text();
  assert.match(home, /Đèn Lồng Cuối Cùng/);
  const game = await (await get('/game/rung-biet-noi')).text();
  assert.match(game, /<h1 id="hero-title">Rừng Biết Nói<\/h1>/);
  assert.equal((await get('/game/khong-co')).status, 404);
});

test('tìm không dấu, lọc và sắp xếp', async () => {
  const found = await (await get('/api/search?q=den+long')).json();
  assert.equal(found.count, 1);
  const sorted = await (await get('/api/search?sort=asc')).json();
  assert.ok(sorted.html.indexOf('quan-pho-nua-dem') < sorted.html.indexOf('bien-sao-ri-set'));
  assert.equal((await (await get('/api/search?genre=Đua+xe')).json()).count, 1);
  assert.equal((await get('/api/search?sort=constructor')).status, 200);
});

test('chuỗi tìm kiếm được escape', async () => {
  const html = await (await get('/?q=%22%3E%3Cscript%3Ex%3C%2Fscript%3E')).text();
  assert.doesNotMatch(html, /<script>x/);
});

test('máy chủ tự tính tiền, gộp đĩa trùng và lưu đơn', async () => {
  const res = await order(JSON.stringify({
    email: 'a@b.vn', total: 1, items: ['bien-sao-ri-set', 'bien-sao-ri-set', 'rung-biet-noi'],
  }));
  assert.equal(res.status, 201);
  assert.equal((await res.json()).total, 369000);
  assert.match(await readFile(join(dir, 'orders.jsonl'), 'utf8'), /a@b\.vn/);
});

test('từ chối đơn sai', async () => {
  for (const body of ['không phải json', 'null', '{"email":"x","items":["rung-biet-noi"]}',
    '{"email":"a@b.vn","items":[]}', '{"email":"a@b.vn","items":["ma"]}', 'x'.repeat(20000)]) {
    assert.equal((await order(body)).status, 400, body.slice(0, 50));
  }
  assert.equal((await order('{}', 'text/plain')).status, 400);
  assert.equal((await get('/api/orders')).status, 405);
});

test('nén, cache và header bảo vệ', async () => {
  const home = await get('/', { headers: { 'Accept-Encoding': 'br' } });
  assert.equal(home.headers.get('content-encoding'), 'br');
  assert.match(home.headers.get('content-security-policy'), /default-src 'self'/);
  const css = /\/styles\.css\?v=\w+/.exec(await home.text())[0];
  assert.match((await get(css)).headers.get('cache-control'), /immutable/);
});

test('không lộ tệp ngoài public', async () => {
  for (const path of ['/server.js', '/%2e%2e/package.json', '/var/orders.jsonl', '/constructor', '/fonts/OFL-archivo.txt', '/shots/README.md']) {
    assert.equal((await get(path)).status, 404, path);
  }
});

test('giới hạn số đơn mỗi phút', async () => {
  let status;
  for (let i = 0; i < 25; i++) status = (await order('{}')).status;
  assert.equal(status, 429);
});
