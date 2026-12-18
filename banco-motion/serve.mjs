// serve.mjs — servidor HTTP local del banco. /core/* simula proyecto/src/core/ del motor:
// lib.js/timing.js/captions.js/kit.js son stubs del banco; el resto sale de kit-visual/ (las piezas reales).
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
export const BANCO = path.dirname(fileURLToPath(import.meta.url));
export const KIT = path.resolve(BANCO, '../kit-visual');
const STUB = { 'lib.js': 'lib-stub.js', 'timing.js': 'timing-stub.js', 'captions.js': 'captions.js', 'kit.js': 'kit-piloto.js' };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png' };
export function resolve(u) {
  if (u.startsWith('/core/')) { const f = u.slice(6); return STUB[f] ? path.join(BANCO, STUB[f]) : path.join(KIT, f); }
  return path.join(BANCO, u === '/' ? 'index.html' : u);
}
export function serve(port = 0, onPost = null) {
  return new Promise((res) => {
    const srv = http.createServer((req, r) => {
      const u = decodeURIComponent(req.url.split('?')[0]);
      if (req.method === 'POST' && onPost) { const chunks = []; req.on('data', (c) => chunks.push(c)); req.on('end', () => { onPost(u, Buffer.concat(chunks), req); r.writeHead(204); r.end(); }); return; }
      const f = resolve(u);
      if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
      r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      fs.createReadStream(f).pipe(r);
    });
    srv.listen(port, '127.0.0.1', () => res(srv));
  });
}
