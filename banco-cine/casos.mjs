// casos.mjs — casos de identidad (tanda 4): hoja de fotogramas y video de cada caso.
//   node banco-cine/casos.mjs hoja [v1,v2,v3,v2b] [out.jpg]        → 4 fotogramas por caso, un caso por fila
//   node banco-cine/casos.mjs video v2b out.mp4 [--rs=0.6667]       → MP4 60 fps (0.6667 = 720×1280)
import { createRequire } from 'node:module'; import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { serve, BANCO } from './serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const args = process.argv.slice(2), flags = args.filter((a) => a.startsWith('--')), [mode, ...rest] = args.filter((a) => !a.startsWith('--'));
const rs = +(flags.find((f) => f.startsWith('--rs='))?.split('=')[1] || 1);
const OUT = path.join(BANCO, 'out'); fs.mkdirSync(OUT, { recursive: true });
const srv = await serve(0), b = await chromium.launch({ args: ['--disable-gpu'] });
async function abrir(caso, r = rs) {
  const p = await b.newPage({ viewport: { width: 540, height: 960 } }), errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(`http://127.0.0.1:${srv.address().port}/casos.html?caso=${caso}&rs=${r}`); await p.waitForFunction(() => window.OP?.ready, null, { timeout: 60000 }).catch(() => {});
  if (errs.length) { console.error(caso, errs); process.exit(1); } return p;
}
const jpg = (d) => Buffer.from(d.slice(d.indexOf(',') + 1), 'base64');
if (mode === 'hoja') {
  const casos = (rest[0] || 'v1,v2,v3,v2b').split(','), out = path.resolve(rest[1] || path.join(OUT, 'casos-hoja.jpg')), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'casos-')); let n = 0;
  for (const c of casos) { const p = await abrir(c, 0.5); for (const t of [0, 1.6, 4.0, 6.6]) fs.writeFileSync(path.join(tmp, `f${String(n++).padStart(3, '0')}.jpg`), jpg(await p.evaluate((t) => OP.frame(t, 0.88), t))); await p.close(); }
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '1', '-i', path.join(tmp, 'f%03d.jpg'), '-vf', `scale=270:480,tile=4x${casos.length}:padding=6:color=black`, '-frames:v', '1', '-q:v', '3', out]);
  fs.rmSync(tmp, { recursive: true, force: true }); if (r.status) console.error(String(r.stderr)); else console.log(out);
} else if (mode === 'video') {
  const c = rest[0] || 'v2b', out = path.resolve(OUT, rest[1] || `caso-${c}.mp4`), p = await abrir(c), dur = await p.evaluate(() => OP.duration()), n = Math.round(dur * 60);
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '60', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-pix_fmt', 'yuv420p', '-r', '60', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let k = 0; k < n; k++) { const bb = jpg(await p.evaluate((t) => OP.frame(t, 0.92), k / 60)); if (!ff.stdin.write(bb)) await new Promise((r) => ff.stdin.once('drain', r)); }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r)); console.log(out, n);
}
await b.close(); srv.close();
