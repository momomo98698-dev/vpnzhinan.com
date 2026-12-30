#!/usr/bin/env node
/**
 * Private preview HTTP server — binds STRICTLY to 127.0.0.1 and sends X-Robots-Tag: noindex, nofollow.
 * Supports directory index, proper WASM/JS/CSV MIME types, and genuine HTTP 404.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const distArg = process.argv.find((a) => a.startsWith('--dir='));
const portArg = process.argv.find((a) => a.startsWith('--port='));
const rootDir = path.resolve(distArg ? distArg.split('=')[1] : 'dist-preview');
const port = Number(portArg ? portArg.split('=')[1] : process.env.PREVIEW_PORT || 4322);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
  '.pf_fragment': 'application/octet-stream',
  '.pf_index': 'application/octet-stream',
  '.pf_meta': 'application/octet-stream',
  '.pagefind': 'application/octet-stream',
};

const server = http.createServer((req, res) => {
  const reqUrl = new URL(req.url || '/', `http://127.0.0.1:${port}`);
  let relPath = decodeURIComponent(reqUrl.pathname);

  // Security: prevent directory traversal
  const normalized = path.normalize(relPath).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(rootDir, normalized);
  if (!filePath.startsWith(rootDir)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8', 'X-Robots-Tag': 'noindex, nofollow' });
    res.end('Forbidden');
    return;
  }

  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }

  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    const err404 = path.join(rootDir, '404.html');
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    if (fs.existsSync(err404)) res.end(fs.readFileSync(err404));
    else res.end('404 Not Found');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(port, '127.0.0.1', () => {
  console.log(`[preview] Listening strictly on http://127.0.0.1:${port}/ serving ${path.basename(rootDir)} (noindex)`);
});
