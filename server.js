import { createApp } from './src/app.js';

const port = Number(process.env.PORT) || 3000;
const server = createApp().listen(port, process.env.SHOP_HOST || '127.0.0.1', () => console.log(`Zero Shop: http://127.0.0.1:${port}`));

for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => process.exit(0)));
