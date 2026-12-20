#!/usr/bin/env node
// banco-v6.mjs (tanda 6 · T0) — costo y memoria REALES de un render, por proceso. Sin esto no hay presupuesto verificable.
//   node cuentas/render/banco-v6.mjs <id> [--off=luz,materia,...] [--n=240] [--solo-bench] [--captura liviano|master] [--workers=1|2] [--sin-muestreo] [--salida banco.json]
// 1) bench: ms medios de draw() (con rasterización forzada) en 3 instantes, a 1080×1920 y a 720×1280 (OP.bench de main.js, Chromium de Playwright).
// 2) captura (opcional): lanza pipeline/capture-v2.mjs EN FILA (uno a la vez) y muestrea cada 250 ms /proc: RSS y PSS por proceso (chrome, ffmpeg, node) y memoria del sistema.
// Salida: cuentas/muestras/banco-<id>[-<modo>].json. Puerta de memoria (desde 6c): pico real del sistema ≤ 2850 MB y suma PSS ≤ 2850 MB; si alguna se pasa → PARADA (se reporta a Pablo). La suma de RSS es solo informativa. HORNO_MB fijo en horno.js.
// Las cifras son de ESTE contenedor (4 vCPU, sin GPU). La VM de Muse (7,8 GiB) las re-mide.
import { createRequire } from 'node:module'; import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
import { serve, RENDER } from './serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const a = process.argv.slice(2), id = a.find((x) => !x.startsWith('--')), flag = (k) => a.includes(k), val = (k, d) => { const x = a.find((y) => y.startsWith(k + '=')); return x ? x.slice(k.length + 1) : d; };
if (!id) { console.log('uso: banco-v6.mjs <id> [--off=a,b] [--n=240] [--solo-bench] [--captura liviano|master] [--workers=N]'); process.exit(2); }
const VENT = val('--ventana', '').split(',').map(Number).filter((x) => !isNaN(x)), OFF = val('--off', ''), N = +val('--n', 240), ci = a.indexOf('--captura'), modo = ci >= 0 ? a[ci + 1] : null, WK = val('--workers', 'auto'), MU = path.join(RENDER, '..', 'muestras'), REPO = path.resolve(RENDER, '..', '..');
if (modo && !['liviano', 'master'].includes(modo)) { console.log('--captura: liviano|master'); process.exit(2); }
const qOff = OFF ? `&off=${OFF}` : '';
const R = { id, fecha: new Date().toISOString(), entorno: 'contenedor (4 vCPU, sin GPU): Muse re-mide en la VM', off: OFF || null, n: N };

// ---------- 1 · bench de dibujo ----------
async function bench() {
  const srv = await serve(0), b = await chromium.launch({ args: [...(process.env.TRES ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : ['--disable-gpu'])] }), out = {};
  try {
    for (const [nombre, rs] of [['ms_fot_1080', 1], ['ms_fot_720', 0.6667]]) {
      const p = await b.newPage({ viewport: { width: 540, height: 960 } }), errs = []; p.on('pageerror', (e) => errs.push(e.message));
      await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?g=${id}&rs=${rs}&nocap=0${qOff}`);
      await p.waitForFunction(() => window.OP && (OP.ready || OP.bootError), null, { timeout: 90000 });
      const boot = await p.evaluate(() => OP.bootError); if (boot) throw new Error(boot);
      const dur = await p.evaluate(() => OP.duration()), ms = [];
      for (const f of [0.25, 0.5, 0.75]) ms.push(await p.evaluate(([n, t]) => OP.bench(n, t), [N, dur * f - N / 120]));
      out[nombre] = { medio: +(ms.reduce((x, y) => x + y, 0) / ms.length).toFixed(2), por_instante: ms.map((x) => +x.toFixed(2)) };
      const h = await p.evaluate(() => (OP.horno ? OP.horno() : null)); if (h) out['horno_' + nombre] = h;
      await p.close();
    }
  } finally { await b.close(); srv.close(); }
  return out;
}

// ---------- 2 · captura con muestreo de memoria ----------
const leer = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
const kb = (s, k) => { const m = s.match(new RegExp('^' + k + ':\\s+(\\d+)', 'm')); return m ? +m[1] : 0; };
const grupoDe = (cmd) => (/ffmpeg/.test(cmd) ? 'ffmpeg' : /chrom|headless_shell/.test(cmd) ? 'chrome' : /capture-v2/.test(cmd) ? 'node' : null);
function muestra() {
  const mi = leer('/proc/meminfo'), sis = (kb(mi, 'MemTotal') - kb(mi, 'MemAvailable')) / 1024, procs = [];
  for (const d of fs.readdirSync('/proc')) { if (!/^\d+$/.test(d)) continue; const cmd = leer(`/proc/${d}/cmdline`).replace(/\0/g, ' '), g = grupoDe(cmd); if (!g) continue;
    const st = leer(`/proc/${d}/status`), pss = kb(leer(`/proc/${d}/smaps_rollup`), 'Pss'); procs.push({ pid: +d, g, rss: kb(st, 'VmRSS') / 1024, hwm: kb(st, 'VmHWM') / 1024, pss: pss / 1024 }); }
  return { sis, procs };
}
async function captura() {
  const base = muestra().sis, salida = path.join(RENDER, 'build', id, `banco-${modo}${VENT.length === 2 ? '-ventana' : ''}.mp4`), rsq = modo === 'liviano' ? '&rs=0.6667' : '';
  const env = { ...process.env, ROOT: path.join(RENDER, 'build', id), SERVE_MODULE: path.join(RENDER, 'serve.mjs'), QS: `&g=${id}${rsq}${qOff}`, FPS: '60' };
  const args = [path.join(REPO, 'pipeline', 'capture-v2.mjs'), 'video', salida, ...(VENT.length === 2 ? [String(VENT[0]), String(VENT[1])] : []), ...(WK !== 'auto' ? [`--workers=${WK}`] : [])];
  const t0 = Date.now(), ch = spawn('node', args, { env, stdio: ['ignore', 'pipe', 'pipe'] }); let so = '', se = ''; ch.stdout.on('data', (d) => (so += d)); ch.stderr.on('data', (d) => (se += d));
  let picoSis = 0, picoGrupo = { chrome: 0, ffmpeg: 0, node: 0 }, picoGrupoPss = { chrome: 0, ffmpeg: 0, node: 0 }, maxProc = { chrome: 0, ffmpeg: 0, node: 0 }, nChrome = 0, n = 0, picoRssTotal = 0;
  const tm = flag('--sin-muestreo') ? null : setInterval(() => { const m = muestra(); n++; picoSis = Math.max(picoSis, m.sis); picoRssTotal = Math.max(picoRssTotal, m.procs.reduce((x, p) => x + p.rss, 0)); nChrome = Math.max(nChrome, m.procs.filter((p) => p.g === 'chrome').length);
    for (const g of Object.keys(picoGrupo)) { const ps = m.procs.filter((p) => p.g === g); picoGrupo[g] = Math.max(picoGrupo[g], ps.reduce((x, p) => x + p.rss, 0)); picoGrupoPss[g] = Math.max(picoGrupoPss[g], ps.reduce((x, p) => x + p.pss, 0)); maxProc[g] = Math.max(maxProc[g], ...ps.map((p) => p.hwm), 0); } }, 250);
  const code = await new Promise((r) => ch.on('close', r)); if (tm) clearInterval(tm); const pared = (Date.now() - t0) / 1000;
  if (code) throw new Error(`capture-v2 salió con ${code}\n${se.slice(-600)}`);
  const w = (so.match(/(\d+) workers/) || [])[1], r1 = (x) => +x.toFixed(0), r2 = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, r1(v)]));
  const dur = VENT.length === 2 ? +(VENT[1] - VENT[0]).toFixed(3) : JSON.parse(fs.readFileSync(path.join(RENDER, 'build', id, 'timing.json'), 'utf8')).dur;
  return { modo, workers: +w || null, pared_s: +pared.toFixed(1), video_s: dur, base_sistema_mb: r1(base), pico_sistema_mb: r1(picoSis), pico_rss_total_mb: r1(picoRssTotal), delta_sobre_base_mb: r1(picoSis - base), pico_rss_suma_por_grupo_mb: r2(picoGrupo), pico_pss_suma_por_grupo_mb: r2(picoGrupoPss), pico_proceso_individual_mb: r2(maxProc), procesos_chrome_max: nChrome, muestreo: !flag('--sin-muestreo'), muestras: n, mp4: path.relative(REPO, salida), ultima_linea: so.trim().split('\n').pop() };
}

(async () => {
  R.bench = await bench(); console.log('bench', JSON.stringify(R.bench));
  if (!flag('--solo-bench') && modo) {
    R.captura = await captura(); console.log('captura', JSON.stringify(R.captura));
    const wk = R.captura.workers || 1, c = R.captura;
    if (c.muestreo) { const pss = Object.values(c.pico_pss_suma_por_grupo_mb).reduce((x, y) => x + y, 0), pico = Math.max(c.pico_sistema_mb, pss), ok = c.pico_sistema_mb <= 2850 && pss <= 2850;   // puerta (decisión de Pablo, 6c): pico real del sistema ≤ 2,85 GB y suma PSS ≤ 2,85 GB; si alguna se pasa → PARADA. La suma de RSS cuenta páginas compartidas varias veces: solo informativa. PSS = suma de los picos por grupo (cota alta del pico conjunto).
      R.horno = { formula: 'puerta: pico_sistema ≤ 2850 y suma PSS ≤ 2850 (MB); RSS solo informativo; HORNO_MB fijo (horno.js)', pico_sistema_mb: c.pico_sistema_mb, suma_pss_mb: pss, margen_mb: 2850 - pico, pico_rss_total_mb_informativo: c.pico_rss_total_mb, workers: wk, veredicto: ok ? 'OK' : 'PARADA: pico del sistema o suma PSS > 2850 MB (reportar a Pablo)' }; }
    else R.horno = { nota: 'corrida --sin-muestreo: solo mide tiempo; la puerta de memoria necesita la corrida con muestreo' };
    console.log('horno', JSON.stringify(R.horno));
  }
  const si = a.indexOf('--salida'), salidaArg = val('--salida', si >= 0 && a[si + 1] && !a[si + 1].startsWith('--') ? a[si + 1] : null), dest = path.resolve((salidaArg) || (path.join(MU, `banco-${id}${modo ? '-' + modo : ''}${OFF ? '-off' : ''}.json`)));
  fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.writeFileSync(dest, JSON.stringify(R, null, 1)); console.log(dest);
})().catch((e) => { console.error(e); process.exit(1); });
