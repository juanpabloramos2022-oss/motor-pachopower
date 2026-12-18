// catalogo.mjs — muestras del catálogo: hoja por familia y video de escena (Chromium headless, determinista).
//   node banco-cine/catalogo.mjs hoja "hoja=acciones&piel=stick" out.jpg          → 720×1280
//   node banco-cine/catalogo.mjs hoja "escena=patada&piel=stick" f.jpg --t=2.6           → un fotograma de una escena
//   node banco-cine/catalogo.mjs video "escena=patada&piel=stick" out.mp4 [--rs=0.6667]   → 60 fps
import { createRequire } from 'node:module'; import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
import { serve } from './serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const args = process.argv.slice(2), flags = args.filter((a) => a.startsWith('--')), [mode, qs, out] = args.filter((a) => !a.startsWith('--'));
const rs = +(flags.find((f) => f.startsWith('--rs='))?.split('=')[1] || 0.6667), t0 = +(flags.find((f) => f.startsWith('--t='))?.split('=')[1] || 0);
const srv = await serve(0), b = await chromium.launch({ args: ['--disable-gpu'] }), p = await b.newPage(), errs = [];
p.on('pageerror', (e) => errs.push(e.message));
await p.goto(`http://127.0.0.1:${srv.address().port}/catalogo.html?${qs}&rs=${rs}`); await p.waitForFunction(() => window.OP?.ready, null, { timeout: 60000 }).catch(() => {});
if (errs.length) { console.error(errs); process.exit(1); }
const jpg = (d) => Buffer.from(d.slice(d.indexOf(',') + 1), 'base64');
if (mode === 'hoja') fs.writeFileSync(path.resolve(out), jpg(await p.evaluate((t) => OP.frame(t, 0.92), t0)));
else {
  const dur = await p.evaluate(() => OP.duration()), n = Math.round(dur * 60);
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '60', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p', '-r', '60', '-movflags', '+faststart', path.resolve(out)], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let k = 0; k < n; k++) { const bb = jpg(await p.evaluate((t) => OP.frame(t, 0.92), k / 60)); if (!ff.stdin.write(bb)) await new Promise((r) => ff.stdin.once('drain', r)); }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r));
}
console.log(path.resolve(out)); await b.close(); srv.close();
