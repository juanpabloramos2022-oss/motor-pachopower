// render.mjs — herramienta del banco de cine (Chromium headless sin GPU).
//   node banco-cine/render.mjs checks [--stick]                 veto de actuación + pose + rango de rasgos A vs B
//   node banco-cine/render.mjs cues out.json                     cues de actuación + roles de línea (para sonido/mezcla.py)
//   node banco-cine/render.mjs sheet B out.jpg 0.25 [t0 t1] [cols] [--stick]
//   node banco-cine/render.mjs video B out.mp4 [--rs=0.5] [--stick] [--sin-etiqueta]   MP4 60 fps sin audio (el audio lo pone la mezcla)
//   node banco-cine/render.mjs bench [N] [--stick]               ms/fotograma A vs B (+ determinismo)
import { createRequire } from 'node:module'; import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { serve, BANCO } from './serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const args = process.argv.slice(2), flags = args.filter((a) => a.startsWith('--')), [mode, ...rest] = args.filter((a) => !a.startsWith('--'));
const flag = (k) => flags.find((f) => f === k || f.startsWith(k + '='));
const rs = +(flag('--rs')?.split('=')[1] || 1);
const qs = `?rs=${rs}${flag('--stick') ? '&perfil=stick' : ''}${flag('--sin-etiqueta') ? '&etiqueta=0' : ''}`;
const OUT = path.join(BANCO, 'out'); fs.mkdirSync(OUT, { recursive: true });
const srv = await serve(0), port = srv.address().port;
const b = await chromium.launch({ args: ['--disable-gpu'] });
const p = await b.newPage({ viewport: { width: 540, height: 960 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto(`http://127.0.0.1:${port}/index.html${qs}`);
await p.waitForFunction(() => window.OP && (window.OP.ready || window.OP.bootError), null, { timeout: 60000 });
const boot = await p.evaluate(() => window.OP.bootError); if (boot) { console.error(boot); process.exit(1); }
const dur = await p.evaluate(() => OP.duration());
const jpg = (d) => Buffer.from(d.slice(d.indexOf(',') + 1), 'base64');
const frame = async (v, t, q = 0.92, label = false) => jpg(await p.evaluate(([v, t, q, label]) => {
  const d = BENCH.frame(t, v, q); if (!label) return d;
  const cv = document.getElementById('cv'), c = cv.getContext('2d'), k = cv.width / 1080; c.setTransform(k, 0, 0, k, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, 330, 90);
  c.fillStyle = '#fff'; c.font = '700 58px sans-serif'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(`${v} ${t.toFixed(2)}`, 14, 66); return cv.toDataURL('image/jpeg', q);
}, [v, t, q, label]));
try {
  if (mode === 'checks') {
    const r = await p.evaluate(() => BENCH.checks()); console.log(JSON.stringify(r, null, 1));
    console.log('rango de rasgos A (hoy):', JSON.stringify(await p.evaluate(() => BENCH.rango('A'))));
    console.log('rango de rasgos B (director):', JSON.stringify(await p.evaluate(() => BENCH.rango('B'))));
    for (const v of ['A', 'B']) { let bad = 0; for (let t = 0; t < dur; t += 1 / 30) { try { await p.evaluate(([t, v]) => BENCH.draw(t, v), [t, v]); } catch (e) { bad++; if (bad < 4) console.log(v, t.toFixed(2), e.message.split('\n')[0]); } } console.log(v, 'errores de dibujo:', bad); }
  } else if (mode === 'cues') {
    const out = path.resolve(rest[0] || path.join(OUT, 'cues.json')); fs.writeFileSync(out, JSON.stringify(await p.evaluate(() => OP.cues()), null, 1)); console.log(out);
  } else if (mode === 'script') {
    const out = path.resolve(rest[0] || path.join(OUT, 'script.json')); fs.writeFileSync(out, JSON.stringify(await p.evaluate(() => OP.script()), null, 1)); console.log(out);
  } else if (mode === 'sheet') {
    const v = rest[0] || 'B', out = path.resolve(OUT, rest[1] || `${v}-sheet.jpg`), step = +(rest[2] || 0.25), t0 = +(rest[3] || 0), t1 = +(rest[4] || dur), cols = +(rest[5] || 10);
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sheet-')); let n = 0;
    for (let t = t0; t < t1 - 1e-6; t += step) fs.writeFileSync(path.join(tmp, `f${String(n++).padStart(4, '0')}.jpg`), await frame(v, t, 0.85, true));
    const rows = Math.ceil(n / cols), sc = flag('--big') ? '360:640' : '216:384';
    const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '1', '-i', path.join(tmp, 'f%04d.jpg'), '-vf', `scale=${sc},tile=${cols}x${rows}:padding=4:color=black`, '-frames:v', '1', '-q:v', '3', out]);
    fs.rmSync(tmp, { recursive: true, force: true }); if (r.status) throw new Error(String(r.stderr)); console.log(out, n, 'fotogramas');
  } else if (mode === 'video') {
    const v = rest[0] || 'B', out = path.resolve(OUT, rest[1] || `${v}.mp4`), FPS = 60, n = Math.round(dur * FPS);
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const t0 = Date.now();
    for (let k = 0; k < n; k++) { const bb = await frame(v, k / FPS, 0.93); if (!ff.stdin.write(bb)) await new Promise((r) => ff.stdin.once('drain', r)); }
    ff.stdin.end(); await new Promise((r) => ff.on('close', r)); console.log(out, n, 'fotogramas', ((Date.now() - t0) / 1000).toFixed(1), 's');
  } else if (mode === 'bench') {
    const N = +(rest[0] || 240), step = dur / N;
    const run = (v) => p.evaluate(([v, N, step]) => {
      const c2 = document.getElementById('cv').getContext('2d'), sync = () => c2.getImageData(0, 0, 1, 1);
      for (let k = 0; k < 10; k++) { BENCH.draw(k * step * 7, v); sync(); }
      const t0 = performance.now(); for (let k = 0; k < N; k++) { BENCH.draw(k * step, v); sync(); } return (performance.now() - t0) / N;
    }, [v, N, step]);
    const res = { A: [], B: [] }; for (let rep = 0; rep < 3; rep++) for (const v of ['A', 'B']) res[v].push(await run(v));
    for (const v of ['A', 'B']) { const a = res[v].sort((x, y) => x - y); console.log(v, 'mediana', a[1].toFixed(2), 'ms/fotograma (', a.map((x) => x.toFixed(2)).join(' / '), ')'); }
    for (const v of ['A', 'B']) console.log(v, 'solo pose+mirada (sin dibujo):', (await p.evaluate((v) => BENCH.poseMs(v), v)).ms.toFixed(4), 'ms/fotograma');
    const a = await p.evaluate(() => BENCH.frame(9.876, 'B')); await p.evaluate(() => BENCH.frame(2.2, 'B')); const c = await p.evaluate(() => BENCH.frame(9.876, 'B'));
    console.log('determinista:', a === c ? 'SI (bytes idénticos)' : 'NO');
  } else console.log('modos: checks · cues · sheet · video · bench');
  if (errs.length) console.log('ERRORES DE PÁGINA:\n' + errs.slice(0, 10).join('\n'));
} finally { await b.close(); srv.close(); }
