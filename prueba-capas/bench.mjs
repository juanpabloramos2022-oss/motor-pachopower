// node prueba-capas/bench.mjs  → ms/fotograma por variante (1080x1920, Chromium headless sin GPU, JPEG q0.92 como capture.mjs)
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = path.dirname(new URL(import.meta.url).pathname);
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]) === '/' ? 'index.html' : decodeURIComponent(q.url.split('?')[0]));
  r.setHeader('Content-Type', f.endsWith('.js') ? 'text/javascript' : 'text/html'); fs.createReadStream(f).on('error', () => { r.statusCode = 404; r.end(); }).pipe(r); }).listen(8765);
const b = await chromium.launch({ args: ['--disable-gpu'] }); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
p.on('pageerror', e => console.error('PAGEERR', e.message));
await p.goto('http://localhost:8765/'); await p.waitForFunction(() => window.BENCH && window.BENCH.ready);
const V = { piloto: {}, luz: { light: 1 }, particulas: { particles: 1 }, foco: { depth: 1 }, focofijo: { depth: 1, fixed: 1 }, camara: { cam: 1 }, actuacion: { act: 1, smear: 1 },
  todo: { light: 1, particles: 1, depth: 1, cam: 1, act: 1, smear: 1 } };
const N = +(process.argv[2] || 90); fs.mkdirSync(path.join(root, 'out'), { recursive: true });
for (const [k, opt] of Object.entries(V)) {
  await p.evaluate(([o]) => { for (let i = 0; i < 5; i++) window.BENCH.frame(i / 30, o); }, [opt]); // calentar caches/pre-render
  const ms = await p.evaluate(([o, n]) => { const t0 = performance.now(); for (let i = 0; i < n; i++) window.BENCH.frame(i / 30, o); return (performance.now() - t0) / n; }, [opt, N]);
  console.log(k.padEnd(11), ms.toFixed(1), 'ms/fotograma');
  for (const t of [0.8, 1.22, 2.6]) { const d = await p.evaluate(([o, tt]) => window.BENCH.frame(tt, o), [opt, t]); fs.writeFileSync(path.join(root, `out/${k}-t${t}.jpg`), Buffer.from(d.split(',')[1], 'base64')); }
}
// determinismo: mismo t, dos veces, mismos bytes
const a = await p.evaluate(() => window.BENCH.frame(1.234, { light: 1, particles: 1, depth: 1, cam: 1, act: 1, smear: 1 }));
await p.evaluate(() => window.BENCH.frame(0.1, {}));
const c = await p.evaluate(() => window.BENCH.frame(1.234, { light: 1, particles: 1, depth: 1, cam: 1, act: 1, smear: 1 }));
console.log('determinista:', a === c ? 'SI (bytes idénticos)' : 'NO');
await b.close(); srv.close();
