import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

let server, url;
before(async () => {
  server = createApp({ orderLimit: 20 });
  await new Promise((done) => server.listen(0, done));
  url = `http://localhost:${server.address().port}`;
});
after(async () => {
  server.close();
});

const get = (path, init) => fetch(url + path, init);
const order = (body, type = 'application/json') =>
  get('/api/orders', { method: 'POST', body, headers: { 'Content-Type': type } });

test('trang WIND có ảnh bìa, sáu ảnh chơi và giá mua trên máy chủ', async () => {
  const home = await (await get('/')).text();
  assert.match(home, /Những ngôi nhà quên đường về/);
  assert.match(home, /99\.000₫/);
  const images = [...home.matchAll(/src="(\/shots\/[^"]+)"/g)];
  const unique = new Set(images.map(match => match[1]));
  assert.equal(unique.size, 7);
  for (const path of unique) {
    const reply = await get(path, { method: 'HEAD' });
    assert.equal(reply.status, 200);
    assert.match(reply.headers.get('content-type'), /^image\//);
  }
  assert.equal(await (await get('/game/wind')).text(), home);
  assert.equal((await get('/game/khong-co')).status, 404);
});

test('tìm theo tựa Việt không dấu và lọc đúng danh mục WIND', async () => {
  const found = await (await get('/api/search?q=quen+duong&sort=asc')).json();
  assert.equal(found.count, 1);
  assert.match(found.html, /game\/wind/);
  assert.equal((await (await get('/api/search?genre=Đua+xe')).json()).count, 0);
  assert.equal((await get('/api/search?sort=constructor')).status, 200);
});

test('chuỗi tìm kiếm được escape', async () => {
  const html = await (await get('/?q=%22%3E%3Cscript%3Ex%3C%2Fscript%3E')).text();
  assert.doesNotMatch(html, /<script>x/);
});

test('đặt thử tính đúng giá một bản WIND, không trả lại email', async () => {
  const res = await order(JSON.stringify({
    email: 'a@b.vn', total: 1, items: ['wind', 'wind'],
  }));
  assert.equal(res.status, 201);
  const data = await res.json();
  assert.equal(data.mode, 'preview');
  assert.equal(data.total, 99000);
  assert.equal(data.items.length, 1);
  assert.equal(data.email, undefined);
  assert.match(await (await get('/huong-dan-wind.txt')).text(), /WIND/);
  assert.equal((await get('/wind.zip')).status, 404);
});

test('từ chối đơn sai', async () => {
  for (const body of ['không phải json', 'null', '{"email":"x","items":["wind"]}',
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
