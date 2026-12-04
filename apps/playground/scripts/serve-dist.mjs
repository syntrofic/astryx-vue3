#!/usr/bin/env node
/**
 * Serve the playground production dist with Access-Control-Allow-Origin: *
 * so the sandboxed preview iframe (null origin, no allow-same-origin) can
 * load module scripts, matching official astryx.atmeta.com.
 *
 * Usage: node scripts/serve-dist.mjs [distDir] [port] [bind]
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(process.argv[2] ?? path.join(here, '../dist'));
const port = Number(process.argv[3] ?? 5199);
const host = process.argv[4] ?? '127.0.0.1';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.ico': 'image/x-icon',
  '.map': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

function send(res, status, headers, body) {
  res.writeHead(status, {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
    'Access-Control-Allow-Headers': '*',
    'Cross-Origin-Resource-Policy': 'cross-origin',
    ...headers,
  });
  if (body == null) res.end();
  else res.end(body);
}

const server = http.createServer((req, res) => {
  if (req.method === 'OPTIONS') {
    send(res, 204, {'Access-Control-Max-Age': '86400'});
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    send(res, 405, {'Content-Type': 'text/plain'}, 'Method Not Allowed');
    return;
  }
  const url = new URL(req.url ?? '/', 'http://127.0.0.1');
  let rel = decodeURIComponent(url.pathname);
  if (rel.endsWith('/')) rel += 'index.html';
  if (rel === '/playground/preview') rel = '/playground/preview/index.html';
  const file = path.normalize(path.join(root, rel));
  if (!file.startsWith(root)) {
    send(res, 403, {'Content-Type': 'text/plain'}, 'Forbidden');
    return;
  }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) {
      send(res, 404, {'Content-Type': 'text/plain'}, 'Not Found');
      return;
    }
    const type = TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream';
    if (req.method === 'HEAD') {
      send(res, 200, {'Content-Type': type, 'Content-Length': String(st.size)});
      return;
    }
    res.writeHead(200, {
      'Access-Control-Allow-Origin': '*',
      'Cross-Origin-Resource-Policy': 'cross-origin',
      'Content-Type': type,
      'Content-Length': String(st.size),
    });
    fs.createReadStream(file).pipe(res);
  });
});

server.listen(port, host, () => {
  console.log(`serve-dist: ${root} on http://${host}:${port} (CORS *)`);
});
