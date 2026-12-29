import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { appendFile, mkdir } from 'node:fs/promises';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { brotliCompressSync, gzipSync, constants } from 'node:zlib';
import { games, searchGames, createOrder, OrderError } from './store.js';
import { homePage, gamePage, notFoundPage, results } from './views.js';

const root = join(import.meta.dirname, '..');
const types = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};
const HTML = 'text/html; charset=utf-8';
const JSON_TYPE = 'application/json; charset=utf-8';

const encode = (body, type) =>
  type === 'font/woff2' || /^image\/(png|jpeg|webp)$/.test(type) || body.length < 600
    ? {}
    : { br: brotliCompressSync(body, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } }), gzip: gzipSync(body) };

// Nạp tệp tĩnh một lần: chỉ những tệp có trong danh sách này mới được phục vụ.
function loadAssets(dir) {
  const map = new Map();
  for (const name of readdirSync(dir, { recursive: true })) {
    const type = types[extname(name)];
    if (!type) continue;
    const body = readFileSync(join(dir, name));
    const hash = createHash('sha256').update(body).digest('hex').slice(0, 10);
    map.set(`/${name.replaceAll('\\', '/')}`, { body, type, hash, ...encode(body, type) });
  }
  return map;
}

function createLimiter(max, windowMs) {
  const hits = new Map();
  return (key) => {
    const now = Date.now();
    if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
    const entry = hits.get(key);
    if (!entry || entry.reset < now) {
      hits.set(key, { count: 1, reset: now + windowMs });
      return true;
    }
    return ++entry.count <= max;
  };
}

async function readJson(req) {
  if (!req.headers['content-type']?.startsWith('application/json')) {
    throw new OrderError('Yêu cầu phải ở dạng JSON.');
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 10_000) throw new OrderError('Yêu cầu quá lớn.');
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new OrderError('Dữ liệu gửi lên không đọc được.');
  }
}

export function createApp({
  dataDir = process.env.DATA_DIR || join(root, 'var'),
  publicDir = process.env.NODE_ENV === 'production' && existsSync(join(root, 'dist'))
    ? join(root, 'dist')
    : join(root, 'public'),
  orderLimit = 10,
} = {}) {
  const files = loadAssets(publicDir);
  const assets = (path) => `${path}?v=${files.get(path)?.hash ?? '0'}`;
  // Ảnh game nào có trong public/shots/ thì dùng, chưa có thì trang hiện khung giữ chỗ.
  assets.shot = (id) => {
    const path = ['jpg', 'webp', 'png'].map((ext) => `/shots/${id}.${ext}`).find((p) => files.has(p));
    return path ? assets(path) : null;
  };
  const allowOrder = createLimiter(orderLimit, 60_000);

  function send(req, res, status, body, type, headers = {}, ready) {
    const buffer = Buffer.from(body);
    const accepts = req.headers['accept-encoding'] ?? '';
    const variants = ready ?? encode(buffer, type);
    const encoding = ['br', 'gzip'].find((e) => variants[e] && accepts.includes(e));
    const payload = encoding ? variants[encoding] : buffer;
    res.writeHead(status, {
      'Content-Type': type,
      'Content-Length': payload.length,
      'Cache-Control': 'no-cache',
      Vary: 'Accept-Encoding',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Frame-Options': 'DENY',
      // style 'unsafe-inline' chỉ để dùng thuộc tính style="--bg:…" do máy chủ sinh ra.
      'Content-Security-Policy':
        "default-src 'self'; style-src 'self' 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
      ...(encoding && { 'Content-Encoding': encoding }),
      ...headers,
    });
    res.end(req.method === 'HEAD' ? undefined : payload);
  }
  const json = (req, res, status, data) => send(req, res, status, JSON.stringify(data), JSON_TYPE);

  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      const path = url.pathname;

      if (path === '/api/orders') {
        if (req.method !== 'POST') return json(req, res, 405, { error: 'Chỉ nhận POST.' });
        // Đếm theo địa chỉ kết nối; sau proxy ngược thì nên giới hạn ngay tại proxy.
        if (!allowOrder(req.socket.remoteAddress)) {
          return json(req, res, 429, { error: 'Đặt hơi nhanh. Chờ một phút rồi thử lại.' });
        }
        const order = createOrder(await readJson(req));
        await mkdir(dataDir, { recursive: true });
        await appendFile(join(dataDir, 'orders.jsonl'), `${JSON.stringify(order)}\n`, { mode: 0o600 });
        return json(req, res, 201, order);
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') return json(req, res, 405, { error: 'Không hỗ trợ.' });

      const query = {
        q: (url.searchParams.get('q') ?? '').slice(0, 80),
        genre: url.searchParams.get('genre') ?? '',
        sort: url.searchParams.get('sort') ?? '',
      };
      if (path === '/healthz') return json(req, res, 200, { ok: true });
      if (path === '/api/games') return json(req, res, 200, games);
      if (path === '/api/search') {
        const list = searchGames(query);
        return json(req, res, 200, { count: list.length, html: results(list, assets) });
      }
      if (path === '/') return send(req, res, 200, homePage({ assets, query, list: searchGames(query) }), HTML);

      const id = /^\/game\/([a-z0-9-]+)$/.exec(path)?.[1];
      const page = id && gamePage({ assets, id });
      if (page) return send(req, res, 200, page, HTML);

      const file = files.get(path);
      if (file) {
        const versioned = url.searchParams.get('v') === file.hash || file.type === 'font/woff2';
        return send(req, res, 200, file.body, file.type,
          { 'Cache-Control': versioned ? 'public, max-age=31536000, immutable' : 'public, max-age=3600' }, file);
      }
      send(req, res, 404, notFoundPage({ assets }), HTML);
    } catch (err) {
      if (err instanceof OrderError) return json(req, res, 400, { error: err.message });
      console.error(err);
      if (!res.headersSent) json(req, res, 500, { error: 'Máy chủ gặp lỗi. Thử lại sau.' });
    }
  });
}
