// render.mjs — herramienta del banco (Chromium headless sin GPU, 1080×1920).
//   node banco-motion/render.mjs checks                         validadores de continuidad y foco
//   node banco-motion/render.mjs frames motion "0.7,3.0"         JPEG a tamaño completo en banco-motion/out/
//   node banco-motion/render.mjs sheet motion out.jpg 0.1 [t0 t1] [cols]   tira densa con tiempo impreso
//   node banco-motion/render.mjs video motion out.mp4 [--720]   MP4 30 fps (sin audio: el banco no tiene voz)
//   node banco-motion/render.mjs bench [N]                       ms/fotograma por variante y por pieza
import { createRequire } from 'node:module'; import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { serve, BANCO } from './serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const args = process.argv.slice(2), flags = new Set(args.filter((a) => a.startsWith('--'))), [mode, ...rest] = args.filter((a) => !a.startsWith('--'));
const OUT = path.join(BANCO, 'out'); fs.mkdirSync(OUT, { recursive: true });
const srv = await serve(0), port = srv.address().port;
const b = await chromium.launch({ args: ['--disable-gpu'] });
const p = await b.newPage({ viewport: { width: 540, height: 960 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto(`http://127.0.0.1:${port}/index.html`);
await p.waitForFunction(() => window.OP && (window.OP.ready || window.OP.bootError), null, { timeout: 60000 });
const boot = await p.evaluate(() => window.OP.bootError); if (boot) { console.error(boot); process.exit(1); }
const dur = await p.evaluate(() => OP.duration());
const jpg = (d) => Buffer.from(d.slice(d.indexOf(',') + 1), 'base64');
const frame = async (v, t, q = 0.92, label = false) => jpg(await p.evaluate(([v, t, q, label]) => {
  const d = BENCH.frame(t, v, q); if (!label) return d;
  const cv = document.getElementById('cv'), c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, 330, 90);
  c.fillStyle = '#fff'; c.font = '700 58px sans-serif'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(`${v[0].toUpperCase()} ${t.toFixed(2)}`, 14, 66); return cv.toDataURL('image/jpeg', q);
}, [v, t, q, label]));
try {
  if (mode === 'checks') {
    console.log(JSON.stringify(await p.evaluate(() => BENCH.checks()), null, 1));
    for (const v of ['piloto', 'motion']) { let bad = 0; for (let t = 0; t < dur; t += 0.1) { try { await p.evaluate(([t, v]) => BENCH.draw(t, v), [t, v]); } catch (e) { bad++; if (bad < 4) console.log(v, t.toFixed(2), e.message.split('\n')[0]); } } console.log(v, 'draw errors:', bad); }
  } else if (mode === 'frames') {
    const v = rest[0] || 'motion';
    for (const t of (rest[1] || '0').split(',').map(Number)) fs.writeFileSync(path.join(OUT, `${v}-t${t.toFixed(2)}.jpg`), await frame(v, t));
    console.log('ok', OUT);
  } else if (mode === 'sheet') {
    const v = rest[0] || 'motion', out = path.resolve(OUT, rest[1] || `${v}-sheet.jpg`), step = +(rest[2] || 0.25), t0 = +(rest[3] || 0), t1 = +(rest[4] || dur), cols = +(rest[5] || 10);
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sheet-')); let n = 0;
    for (let t = t0; t < t1 - 1e-6; t += step) fs.writeFileSync(path.join(tmp, `f${String(n++).padStart(4, '0')}.jpg`), await frame(v, t, 0.85, true));
    const rows = Math.ceil(n / cols), sc = flags.has('--big') ? '360:640' : '216:384';
    const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '1', '-i', path.join(tmp, 'f%04d.jpg'), '-vf', `scale=${sc},tile=${cols}x${rows}:padding=4:color=black`, '-frames:v', '1', '-q:v', '3', out]);
    fs.rmSync(tmp, { recursive: true, force: true }); if (r.status) throw new Error(String(r.stderr)); console.log(out, n, 'fotogramas');
  } else if (mode === 'video') {
    const v = rest[0] || 'motion', out = path.resolve(OUT, rest[1] || `${v}.mp4`), n = Math.round(dur * 30);
    const vf = flags.has('--720') ? ['-vf', 'scale=720:1280:flags=lanczos'] : [];
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '30', '-i', '-', ...vf, '-c:v', 'libx264', '-preset', 'medium', '-crf', flags.has('--720') ? '23' : '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let k = 0; k < n; k++) { const bb = await frame(v, k / 30, 0.93); if (!ff.stdin.write(bb)) await new Promise((r) => ff.stdin.once('drain', r)); }
    ff.stdin.end(); await new Promise((r) => ff.on('close', r)); console.log(out, n, 'fotogramas');
  } else if (mode === 'bench') {
    const N = +(rest[0] || 120), step = dur / N;
    const run = async (v, fl) => p.evaluate(([v, fl, N, step]) => {
      Object.assign(BENCH.flags, { foco: 1, cont: 1, figura: 1, mat: 1, rapido: 1 }, fl);
      for (let k = 0; k < 8; k++) { BENCH.draw(k * step * 3, v); document.getElementById('cv').getContext('2d').getImageData(0, 0, 1, 1); }                       // calentar (pre-render, sprites)
      const c2 = document.getElementById('cv').getContext('2d'), sync = () => c2.getImageData(0, 0, 1, 1); // fuerza el rasterizado (Chrome difiere el dibujo)
      const t0 = performance.now(); for (let k = 0; k < N; k++) { BENCH.draw(k * step, v); sync(); } const ms = (performance.now() - t0) / N;
      Object.assign(BENCH.flags, { foco: 1, cont: 1, figura: 1, mat: 1, rapido: 1 }); return ms;
    }, [v, fl, N, step]);
    const V = [['piloto', 'piloto', {}], ['piloto sin horneado', 'piloto', { rapido: 0 }], ['motion (todo)', 'motion', {}], ['motion sin foco', 'motion', { foco: 0 }], ['motion sin continuidad', 'motion', { cont: 0 }],
      ['motion sin figura v2', 'motion', { figura: 0 }], ['motion sin materiales', 'motion', { mat: 0 }], ['motion sin horneado', 'motion', { rapido: 0 }], ['motion sin nada nuevo', 'motion', { foco: 0, cont: 0, figura: 0, mat: 0, rapido: 0 }]];
    const res = {};
    for (let rep = 0; rep < 3; rep++) for (const [name, v, fl] of V) { const ms = await run(v, fl); (res[name] ||= []).push(ms); }
    for (const [name] of V) { const a = res[name].sort((x, y) => x - y); console.log(name.padEnd(26), 'mediana', a[1].toFixed(1), 'ms/fotograma  (', a.map((x) => x.toFixed(1)).join(' / '), ')'); }
    // determinismo: mismo t → mismos bytes aunque antes se dibuje otro t
    const a = await p.evaluate(() => BENCH.frame(5.432, 'motion')); await p.evaluate(() => BENCH.frame(1.1, 'motion')); const c = await p.evaluate(() => BENCH.frame(5.432, 'motion'));
    console.log('determinista:', a === c ? 'SI (bytes idénticos)' : 'NO');
  } else if (mode === 'diff') {      // capas horneadas vs vivas: mismos fotogramas en PNG y PSNR/SSIM por ffmpeg
    const v = rest[0] || 'motion', ts = (rest[1] || '1.3,2.9,4.0,6.2,8.6').split(',').map(Number), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'diff-'));
    const png = async (t, r) => Buffer.from((await p.evaluate(([t, v, r]) => { BENCH.flags.rapido = r; BENCH.draw(t, v); const d = document.getElementById('cv').toDataURL('image/png'); BENCH.flags.rapido = 1; return d; }, [t, v, r])).split(',')[1], 'base64');
    for (const t of ts) { const a = path.join(tmp, 'a.png'), c = path.join(tmp, 'b.png'); fs.writeFileSync(a, await png(t, 1)); fs.writeFileSync(c, await png(t, 0));
      const r = spawnSync('ffmpeg', ['-v', 'info', '-i', a, '-i', c, '-lavfi', '[0][1]psnr;[0][1]ssim', '-f', 'null', '-'], { encoding: 'utf8' });
      const ps = (r.stderr.match(/PSNR.*average:([\d.inf]+)/) || [])[1], ss = (r.stderr.match(/SSIM.*All:([\d.]+)/) || [])[1];
      console.log(`${v} t=${t.toFixed(2)}  PSNR ${ps} dB  SSIM ${ss}`); }
    fs.rmSync(tmp, { recursive: true, force: true });
  } else console.log('modos: checks · frames · sheet · video · bench · diff');
  if (errs.length) console.log('ERRORES DE PÁGINA:\n' + errs.slice(0, 10).join('\n'));
} finally { await b.close(); srv.close(); }
