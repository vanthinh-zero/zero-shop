import { createServer } from 'node:http';
import { appendFile, mkdir, readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { games, finalPrice, createOrder, OrderError } from './store.js';

const root = import.meta.dirname ?? new URL('.', import.meta.url).pathname;

// Chỉ phục vụ đúng các tệp trong danh sách này.
const assets = {
  '/': ['index.html', 'text/html'],
  '/app.js': ['app.js', 'text/javascript'],
  '/styles.css': ['styles.css', 'text/css'],
};

function send(res, status, body, type = 'application/json') {
  res.writeHead(status, {
    'Content-Type': `${type}; charset=utf-8`,
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'self'",
  });
  res.end(type === 'application/json' ? JSON.stringify(body) : body);
}

async function readJson(req) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 10_000) throw new OrderError('Yêu cầu quá lớn.');
  }
  try {
    return JSON.parse(raw);
  } catch {
    throw new OrderError('Dữ liệu gửi lên không hợp lệ.');
  }
}

export function createApp({ dataDir = join(root, 'var') } = {}) {
  return createServer(async (req, res) => {
    try {
      const path = req.url.split('?')[0];
      if (req.method === 'GET' && path === '/api/games') {
        return send(res, 200, games.map((g) => ({ ...g, finalPrice: finalPrice(g) })));
      }
      if (req.method === 'POST' && path === '/api/orders') {
        const order = createOrder(await readJson(req));
        await mkdir(dataDir, { recursive: true });
        await appendFile(join(dataDir, 'orders.jsonl'), JSON.stringify(order) + '\n');
        return send(res, 201, order);
      }
      if (req.method === 'GET' && Object.hasOwn(assets, path)) {
        const [file, type] = assets[path];
        return send(res, 200, await readFile(join(root, 'public', file)), type);
      }
      send(res, 404, { error: 'Không tìm thấy.' });
    } catch (err) {
      if (err instanceof OrderError) return send(res, 400, { error: err.message });
      console.error(err);
      send(res, 500, { error: 'Máy chủ gặp lỗi.' });
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT) || 3000;
  createApp().listen(port, () => console.log(`Zero Shop: http://localhost:${port}`));
}
