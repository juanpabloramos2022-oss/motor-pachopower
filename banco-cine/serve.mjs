// serve.mjs — servidor local del banco de cine. /core/* = proyecto/src/core/ del motor: las piezas reales
// salen de kit-visual/; lib.js y captions.js son los stubs del banco motion; timing.js lee data/*.json reales.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
export const BANCO = path.dirname(fileURLToPath(import.meta.url));
const KIT = path.resolve(BANCO, '../kit-visual'), BM = path.resolve(BANCO, '../banco-motion');
// lib.js ya NO es el stub: kit-visual/lib.js es el de producción (video 3), byte a byte. Solo captions/timing son del banco.
const STUB = { 'captions.js': path.join(BM, 'captions.js'), 'timing.js': path.join(BANCO, 'timing-data.js') };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png' };
export function resolve(u) {
  if (u.startsWith('/core/')) { const f = u.slice(6); return STUB[f] || path.join(KIT, f); }
  if (u.startsWith('/mapas/')) return path.resolve(BANCO, '..', u.slice(1));
  return path.join(BANCO, u === '/' ? 'index.html' : u);
}
export function serve(port = 0) {
  return new Promise((res) => {
    const srv = http.createServer((req, r) => {
      const f = resolve(decodeURIComponent(req.url.split('?')[0]));
      if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
      r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      fs.createReadStream(f).pipe(r);
    });
    srv.listen(port, '127.0.0.1', () => res(srv));
  });
}
