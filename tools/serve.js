#!/usr/bin/env node
/* A tiny static web server for looking at the site on this computer (no install needed):
 *   node tools/serve.js [port]        then open http://localhost:8765/
 * On localhost the cloud layer runs in Demo mode (shared/cloud.js), so sign-in and sign-ups can be tried safely:
 * nothing is sent anywhere. Folders serve their index.html, like GitHub Pages does. */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.argv[2] || process.env.PORT || 8765);
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.pdf': 'application/pdf', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
http.createServer((req, res) => {
  let p;
  try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch (e) { res.writeHead(400); return res.end('bad request'); }
  let fp = path.join(ROOT, p);
  if (!fp.startsWith(ROOT)) { res.writeHead(403); return res.end('forbidden'); }
  fs.stat(fp, (err, st) => {
    if (!err && st.isDirectory()) {
      if (!p.endsWith('/')) { res.writeHead(301, { Location: p + '/' }); return res.end(); }
      fp = path.join(fp, 'index.html');
    }
    fs.readFile(fp, (e, data) => {
      if (e) {   /* like GitHub Pages: a missing page gets /404.html (with status 404) when it exists */
        return fs.readFile(path.join(ROOT, '404.html'), (e2, page) => { res.writeHead(404, { 'Content-Type': e2 ? 'text/plain; charset=utf-8' : 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(e2 ? 'not found' : page); });
      }
      const type = MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream';
      if (process.env.PACKED && /text|javascript|json|svg/.test(type)) { res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store', 'Content-Encoding': 'gzip' }); return res.end(require('zlib').gzipSync(data)); }      /* PACKED=1: as small as GitHub Pages sends it, for tests on a slowed-down line */
      res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' });
      res.end(data);
    });
  });
}).listen(PORT, '127.0.0.1', () => console.log(`AI Pathshala site on http://localhost:${PORT}/  (Ctrl+C to stop)`));
