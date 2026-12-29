import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../server.js';

let server, url, dir;
before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'shop-'));
  server = createApp({ dataDir: dir });
  await new Promise((done) => server.listen(0, done));
  url = `http://localhost:${server.address().port}`;
});
after(async () => {
  server.close();
  await rm(dir, { recursive: true, force: true });
});

const order = (body) => fetch(`${url}/api/orders`, { method: 'POST', body });

test('danh sách game có giá sau giảm', async () => {
  const games = await (await fetch(`${url}/api/games`)).json();
  assert.equal(games.find((g) => g.id === 'bien-sao-ri-set').finalPrice, 240000);
});

test('máy chủ tự tính tiền, gộp game trùng và lưu đơn', async () => {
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
});

test('không lộ tệp ngoài danh sách', async () => {
  for (const path of ['/server.js', '/../package.json', '/var/orders.jsonl', '/constructor']) {
    assert.equal((await fetch(url + path)).status, 404, path);
  }
});
