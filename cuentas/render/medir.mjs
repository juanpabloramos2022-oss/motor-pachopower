#!/usr/bin/env node
// medir.mjs (tanda 4) — mide sobre el MP4 REAL (y el motor) lo que el ojo ve: micropausas, saltos, costura del bucle, cambio por frase, identidad.
//   node cuentas/render/medir.mjs <id> <video.mp4> [--sin-motor] [--sin-identidad] [--eps 0.02] [--out medida.json]
// (a) micropausa: tramo ≥ 0,25 s donde el fotograma no cambia (ffmpeg → gris 96×170 → diferencia media entre fotogramas vecinos)
// (b) salto: un fotograma cambia ≥ SALTO_K veces la mediana de su vecindad (corte duro, parpadeo del encuadre)
// (c) costura: diferencia entre el último y el primer fotograma (el bucle no debe «saltar»)
// (d) cambio por frase (motor, sin subtítulo ni fx, rs 0,25): fracción de píxeles distintos entre el inicio de la frase y 0,6 s tras su palabra clave
// (e) identidad: core/check-identidad.py en modo MP4 (heurístico; el registro fiable corre en la puerta de Muse)
import { spawnSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RENDER = path.dirname(fileURLToPath(import.meta.url));
export const U = { pausaS: 0.25, pausaEps: 0.02, saltoK: 3, saltoMin: 3.0, costuraMax: 3.0, cambioMin: 0.0015, pixDif: 24 };
const a = process.argv.slice(2), flag = (k) => a.includes(k), opt = (k, d = null) => (a.includes(k) ? a[a.indexOf(k) + 1] : d);
const [id, mp4] = a.filter((x) => !x.startsWith('--') && a[a.indexOf(x) - 1] !== '--out' && a[a.indexOf(x) - 1] !== '--eps');
if (!id || !mp4) { console.log('uso: medir.mjs <id> <video.mp4> [--sin-motor] [--sin-identidad] [--eps n] [--out medida.json]'); process.exit(2); }
if (opt('--eps')) U.pausaEps = +opt('--eps');

// ---------- (a)(b)(c) sobre el MP4 ----------
const W = 96, H = 170, SZ = W * H;
const fps = (() => { const r = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=r_frame_rate', '-of', 'csv=p=0', mp4], { encoding: 'utf8' }).stdout.trim().split('/'); return +r[0] / (+r[1] || 1); })();
const raw = spawnSync('ffmpeg', ['-v', 'error', '-i', mp4, '-vf', `scale=${W}:${H},format=gray`, '-f', 'rawvideo', '-'], { maxBuffer: 1 << 30 }).stdout;
const N = Math.floor(raw.length / SZ), d = new Float32Array(N);
for (let i = 1; i < N; i++) { let s = 0; const o = i * SZ, p = (i - 1) * SZ; for (let k = 0; k < SZ; k++) s += Math.abs(raw[o + k] - raw[p + k]); d[i] = s / SZ; }
const pausas = []; let run = 0;
for (let i = 1; i <= N; i++) { if (i < N && d[i] < U.pausaEps) run++; else { if (run / fps >= U.pausaS) pausas.push({ t: +((i - run) / fps).toFixed(2), dur: +(run / fps).toFixed(2) }); run = 0; } }
const med = (arr) => { const s = [...arr].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const saltos = [];   // corte duro = pico AISLADO (los vecinos son calmos); un giro de cámara es una rampa y no cuenta
for (let i = 2; i < N - 1; i++) if (d[i] > U.saltoMin && d[i] > U.saltoK * Math.max(d[i - 1], d[i + 1])) saltos.push({ t: +(i / fps).toFixed(2), d: +d[i].toFixed(2), vecinos: +Math.max(d[i - 1], d[i + 1]).toFixed(3) });
let costura = 0; for (let k = 0; k < SZ; k++) costura += Math.abs(raw[(N - 1) * SZ + k] - raw[k]); costura /= SZ;
const ds = [...d].slice(1).sort((x, y) => x - y), pc = (q) => +ds[Math.floor(ds.length * q)].toFixed(3);
const R = { id, mp4: path.basename(mp4), fotogramas: N, fps, dur: +(N / fps).toFixed(2), umbrales: U, d_percentiles: { p05: pc(0.05), p50: pc(0.5), p95: pc(0.95), max: +ds[ds.length - 1].toFixed(2) },
  micropausas: pausas, mp4_costura_con_subtitulo: +costura.toFixed(2), fallos: [], alertas: [] };
if (pausas.length) R.fallos.push(`micropausa(s) ≥ ${U.pausaS} s: ${pausas.map((p) => `${p.t}s (${p.dur}s)`).join(', ')}`);
R.mp4_picos_aislados = saltos.length;   // incluye el cambio de subtítulo (medido: 6,15 con subtítulo vs 1,1 sin él): informativo, el corte duro se mide en el motor

// ---------- (d) cambio por frase en el motor ----------
if (!flag('--sin-motor')) {
  const { chromium } = createRequire(import.meta.url)('playwright'), { serve } = await import('./serve.mjs');
  const srv = await serve(0), b = await chromium.launch({ args: ['--disable-gpu'] }), p = await b.newPage({ viewport: { width: 270, height: 480 } });
  try {
    await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?g=${id}&rs=0.25&nocap=1&nofx=1`);
    await p.waitForFunction(() => window.OP && (OP.ready || OP.bootError), null, { timeout: 60000 });
    const boot = await p.evaluate(() => OP.bootError); if (boot) throw new Error(boot);
    const pl = await p.evaluate(() => OP.planos()), grab = (t) => p.evaluate((t) => { OP.draw(t); const c = document.getElementById('cv'), g = c.getContext('2d'), im = g.getImageData(0, 0, c.width, c.height).data, o = new Uint8Array(c.width * c.height); for (let i = 0; i < o.length; i++) o[i] = (im[i * 4] * 0.299 + im[i * 4 + 1] * 0.587 + im[i * 4 + 2] * 0.114) | 0; return Array.from(o); }, t);
    const N2 = Math.floor((await p.evaluate(() => OP.duration())) * fps), serie = await p.evaluate((n) => { const c = document.getElementById('cv'), g = c.getContext('2d'), out = []; let prev = null, first = null, last = null;
      for (let k = 0; k < n; k++) { OP.draw(k / 60); const im = g.getImageData(0, 0, c.width, c.height).data; if (!first) first = Uint8ClampedArray.from(im); if (prev) { let s = 0; for (let i = 0; i < im.length; i += 4) s += Math.abs(im[i] - prev[i]); out.push(s / (im.length / 4)); } prev = Uint8ClampedArray.from(im); last = prev; }
      let sc = 0; for (let i = 0; i < first.length; i += 4) sc += Math.abs(first[i] - last[i]); return { d: out, costura: sc / (first.length / 4) }; }, N2);
    const dm = [0, ...serie.d], sm = [];
    for (let i = 2; i < dm.length - 1; i++) if (dm[i] > 1.2 && dm[i] > U.saltoK * Math.max(dm[i - 1], dm[i + 1])) sm.push({ t: +(i / fps).toFixed(2), d: +dm[i].toFixed(2) });
    let rp = 0; const pm = []; for (let i = 1; i <= dm.length; i++) { if (i < dm.length && dm[i] < U.pausaEps) rp++; else { if (rp / fps >= U.pausaS) pm.push({ t: +((i - rp) / fps).toFixed(2), dur: +(rp / fps).toFixed(2) }); rp = 0; } }
    R.motor = { saltos: sm, micropausas: pm, costura: +serie.costura.toFixed(2) };
    if (sm.length) R.fallos.push(`corte duro en el mundo (sin subtítulo): ${sm.map((x) => `${x.t}s (Δ${x.d})`).join(', ')}`);
    if (pm.length) R.fallos.push(`micropausa en el motor: ${pm.map((x) => `${x.t}s (${x.dur}s)`).join(', ')}`);
    if (serie.costura > U.costuraMax) R.fallos.push(`costura del bucle (sin subtítulo): último→primer fotograma Δ${R.motor.costura} (máx ${U.costuraMax})`);
    R.cambio_por_frase = [];
    for (let i = 1; i < pl.length - 1; i++) {   // la última frase («Ahora ya sabes que…») no exige cambio: es la costura
      const x = pl[i], t0 = x.at + 0.05, t1 = Math.min(x.kw + 0.6, x.end - 0.05), A = await grab(t0), B = await grab(t1);
      let n = 0; for (let k = 0; k < A.length; k++) if (Math.abs(A[k] - B[k]) > U.pixDif) n++;
      const f = n / A.length; R.cambio_por_frase.push({ id: x.id, hace: x.hace, hilo: x.hilo, t0: +t0.toFixed(2), t1: +t1.toFixed(2), frac: +f.toFixed(4) });
      if (f < U.cambioMin) R.fallos.push(`${x.id}: cambio visible ${(f * 100).toFixed(2)} % de píxeles entre su inicio y 0,6 s tras la clave (mín ${(U.cambioMin * 100).toFixed(2)} %)`);
    }
  } finally { await b.close(); srv.close(); }
}

// ---------- (e) identidad (heurística sobre el MP4) ----------
if (!flag('--sin-identidad')) {
  const pj = path.join(RENDER, 'build', id, 'puerta.json'), G = JSON.parse(fs.readFileSync(path.join(RENDER, 'build', id, 'guion.json'), 'utf8')), T = JSON.parse(fs.readFileSync(path.join(RENDER, 'build', id, 'timing.json'), 'utf8'));
  const piel = G.piel === 'insideOut' ? 'insideOut' : 'stick';
  const decl = { formato: piel, subtitulo: { zona: 'top' }, escenas: G.lines.map((l, i) => ({ id: l.id, t0: T.lines[i].start, t1: T.lines[i].end, protagonista: /^dormir$/.test(l.hace || '') ? 'objeto' : 'persona', mundo: 'oscuro',
    ...(piel === 'insideOut' ? { heroeCaja: { x: 90, y: 690, w: 420, h: 600 } } : {}) })) };
  const tmp = path.join(RENDER, 'build', id, 'decl-identidad.json'); fs.writeFileSync(tmp, JSON.stringify(decl));
  const sj = JSON.parse(fs.readFileSync(pj, 'utf8')); sj.lines.forEach((l) => delete l.hero); const sp = path.join(RENDER, 'build', id, 'puerta-sin-hero.json'); fs.writeFileSync(sp, JSON.stringify(sj));
  const r = spawnSync('python3', [path.join(RENDER, 'core', 'check-identidad.py'), '--mp4', mp4, '--decl', tmp, '--script', sp], { encoding: 'utf8', maxBuffer: 1 << 28 });
  try { const j = JSON.parse(r.stdout); R.identidad = { veredicto: j.veredicto, fails: j.fails, alertas: (j.alertas || []).slice(0, 6) }; if (j.veredicto === 'FAIL') R.fallos.push('identidad: ' + j.fails.join(' | ')); }
  catch { R.alertas.push('identidad: no se pudo correr (' + (r.stderr || '').split('\n').slice(-2).join(' ').slice(0, 160) + ')'); }
}
R.veredicto = R.fallos.length ? 'FAIL' : 'OK';
const out = opt('--out'); if (out) fs.writeFileSync(out, JSON.stringify(R, null, 1));
console.log(JSON.stringify({ id, veredicto: R.veredicto, dur: R.dur, d_percentiles: R.d_percentiles, micropausas_mp4: pausas.length, picos_mp4: saltos.length, motor: R.motor ?? null, cambio_min: R.cambio_por_frase ? Math.min(...R.cambio_por_frase.map((x) => x.frac)) : null, identidad: R.identidad?.veredicto ?? null, fallos: R.fallos, alertas: R.alertas }, null, 1));
process.exit(R.fallos.length ? 1 : 0);
