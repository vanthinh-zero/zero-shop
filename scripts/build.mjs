// Tạo dist/: chép public/ rồi nén gọn CSS và JS. Máy chủ dùng dist/ khi NODE_ENV=production.
import { cp, rm } from 'node:fs/promises';
import { build } from 'esbuild';

await rm('dist', { recursive: true, force: true });
await cp('public', 'dist', { recursive: true });
await build({
  entryPoints: ['public/app.js', 'public/styles.css'],
  bundle: true,
  external: ['/fonts/*'],
  outdir: 'dist',
  allowOverwrite: true,
  minify: true,
  target: 'es2022',
  format: 'esm',
  logLevel: 'info',
});
