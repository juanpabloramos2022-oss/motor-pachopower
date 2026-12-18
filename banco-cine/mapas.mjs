// mapas.mjs — banco del motor de mapas (frente 5), Chromium headless sin GPU.
//   node banco-cine/mapas.mjs checks          vetos + velocidad de cámara A vs B
//   node banco-cine/mapas.mjs sheet A|B       hoja de fotogramas (cada 0,4 s)
//   node banco-cine/mapas.mjs video A|B out.mp4 [--rs=0.5]   MP4 60 fps
//   node banco-cine/mapas.mjs bench           ms/fotograma A y B + determinismo (MD5 de 3 fotogramas, 2 cargas)
import { createRequire } from 'node:module'; import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import crypto from 'node:crypto';
import { serve, BANCO } from './serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const args = process.argv.slice(2), flags = args.filter((a) => a.startsWith('--')), [mode, ...rest] = args.filter((a) => !a.startsWith('--'));
const rs = +(flags.find((f) => f.startsWith('--rs='))?.split('=')[1] || 1);
const OUT = path.join(BANCO, 'out'); fs.mkdirSync(OUT, { recursive: true });
const srv = await serve(0), port = srv.address().port, b = await chromium.launch({ args: ['--disable-gpu'] });
async function abrir(v) {
  const p = await b.newPage({ viewport: { width: 540, height: 960 } }), errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(`http://127.0.0.1:${port}/mapa.html?v=${v}&rs=${rs}`);
  await p.waitForFunction(() => window.OP?.ready, null, { timeout: 60000 }).catch(() => {});
  if (errs.length) { console.error(v, errs); process.exit(1); }
  return p;
}
const jpg = (d) => Buffer.from(d.slice(d.indexOf(',') + 1), 'base64');
if (mode === 'checks') {
  const res = {};
  for (const v of ['A', 'B']) { const p = await abrir(v); res[v] = await p.evaluate(() => BENCH.checks()); res[v].velocidades = await p.evaluate(() => BENCH.velocidades()); await p.close(); }
  for (const v of ['A', 'B']) { const r = res[v]; console.log(v, 'vel máx', r.vel_max, 'p95', r.vel_p95, 'px/f · LOD', r.lod.join('+'), '· puntos máx', r.max_puntos, '· vetos', r.vetos.length, '· etiquetas sin lugar', r.fuera.length);
    for (const x of r.vetos) console.log('   ', x.nivel, x.msg); for (const x of r.fuera) console.log('    fuera', x.id); }
  fs.writeFileSync(path.join(OUT, 'mapas-checks.json'), JSON.stringify(res, null, 1));
} else if (mode === 'sheet') {
  const v = rest[0] || 'B', p = await abrir(v), dur = await p.evaluate(() => OP.duration()), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'msh-')); let n = 0;
  for (let t = 0; t < dur; t += 0.4) fs.writeFileSync(path.join(tmp, `f${String(n++).padStart(4, '0')}.jpg`), jpg(await p.evaluate((t) => OP.frame(t, 0.85), t)));
  const out = path.join(OUT, `mapa-${v}-hoja.jpg`), cols = 9, rows = Math.ceil(n / cols);
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '1', '-i', path.join(tmp, 'f%04d.jpg'), '-vf', `scale=216:384,tile=${cols}x${rows}:padding=4:color=black`, '-frames:v', '1', '-q:v', '3', out]);
  fs.rmSync(tmp, { recursive: true, force: true }); if (r.status) console.error(String(r.stderr)); else console.log(out, n);
} else if (mode === 'video') {
  const v = rest[0] || 'B', out = path.resolve(OUT, rest[1] || `mapa-${v}.mp4`), p = await abrir(v), dur = await p.evaluate(() => OP.duration()), n = Math.round(dur * 60);
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '60', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', '60', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let k = 0; k < n; k++) { const bb = jpg(await p.evaluate((t) => OP.frame(t, 0.92), k / 60)); if (!ff.stdin.write(bb)) await new Promise((r) => ff.stdin.once('drain', r)); }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r)); console.log(out, n, 'fotogramas', ((Date.now() - t0) / 1000).toFixed(1), 's');
} else if (mode === 'bench') {
  for (const v of ['A', 'B']) {
    const p = await abrir(v), ms = []; for (let r = 0; r < 3; r++) ms.push(await p.evaluate(() => BENCH.ms(120))); ms.sort((a, b) => a - b);
    const h1 = []; for (const t of [0, 3.3, 8.1]) h1.push(crypto.createHash('md5').update(await p.evaluate((t) => OP.frame(t), t)).digest('hex')); await p.close();
    const p2 = await abrir(v), h2 = []; for (const t of [0, 3.3, 8.1]) h2.push(crypto.createHash('md5').update(await p2.evaluate((t) => OP.frame(t), t)).digest('hex')); await p2.close();
    console.log(v, 'mediana', ms[1].toFixed(2), 'ms/fotograma (', ms.map((x) => x.toFixed(2)).join(' / '), ') · determinista:', h1.join() === h2.join() ? 'SI' : 'NO');
  }
}
await b.close(); srv.close();
