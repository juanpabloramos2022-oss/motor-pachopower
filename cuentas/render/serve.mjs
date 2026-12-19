// serve.mjs — servidor local del render de cuentas (lo usa capture-v2.mjs vía SERVE_MODULE y hoja.mjs).
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
export const RENDER = path.dirname(fileURLToPath(import.meta.url));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.wav': 'audio/wav' };
export function serve(port = 0, onPost = null) {
  return new Promise((res) => {
    const srv = http.createServer((req, r) => {
      const u = decodeURIComponent(req.url.split('?')[0]);
      if (req.method === 'POST' && onPost) { const ch = []; req.on('data', (c) => ch.push(c)); req.on('end', () => { onPost(u, Buffer.concat(ch), req); r.writeHead(204); r.end(); }); return; }
      const f = path.join(RENDER, u === '/' ? 'index.html' : u);
      if (!f.startsWith(RENDER) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
      r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(r);
    });
    srv.listen(port, '127.0.0.1', () => res(srv));
  });
}
