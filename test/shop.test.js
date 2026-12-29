import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../src/app.js';
import { games } from '../src/store.js';
import { W, H, draw, sceneIds } from '../public/scenes.js';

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

test('mỗi game có ảnh cảnh khớp với mã vẽ', async () => {
  for (const id of sceneIds) {
    const res = await get(`/art/${id}.png`);
    assert.equal(res.headers.get('content-type'), 'image/png', id);
    assert.equal(draw(id, 0).length, W * H * 4);
    // không còn điểm ảnh nào bị bỏ trống
    assert.ok(draw(id, 2.5).every((v, i) => i % 4 !== 3 || v === 255), id);
  }
  assert.deepEqual([...sceneIds].sort(), games.map((g) => g.id).sort());
});

test('trang chủ và trang game dựng sẵn ở máy chủ', async () => {
  const home = await (await get('/')).text();
  assert.match(home, /Đèn Lồng Cuối Cùng/);
  const game = await (await get('/game/rung-biet-noi')).text();
  assert.match(game, /<h1>Rừng Biết Nói<\/h1>/);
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
  for (const path of ['/server.js', '/%2e%2e/package.json', '/var/orders.jsonl', '/constructor', '/fonts/OFL-be-vietnam-pro.txt']) {
    assert.equal((await get(path)).status, 404, path);
  }
});

test('giới hạn số đơn mỗi phút', async () => {
  let status;
  for (let i = 0; i < 25; i++) status = (await order('{}')).status;
  assert.equal(status, 429);
});
