#!/usr/bin/env node
// medir-6c.mjs (tanda 6c) — costo de mundo-color, cortes (velo color, asiento ancla) y planos monumental/sin-héroe, y punto de equilibrio de cada uno.
//   node cuentas/render/medir-6c.mjs [--g=prueba6] [--reps=40]     salida: cuentas/muestras/medida-6c.json + tabla. Cifras de ESTE contenedor (4 vCPU, sin GPU).
// Método: ms medios de draw() + getImageData(1×1) (fuerza la rasterización). Cada técnica se mide contra su versión apagada (?off=velo | ?off=ancla) en las MISMAS ventanas de tiempo.
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path';
import { serve, RENDER } from './serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const arg = (k, d) => (process.argv.find((x) => x.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=')[1], ID = arg('g', 'prueba6'), REPS = +arg('reps', 40);
const srv = await serve(0), b = await chromium.launch({ args: ['--disable-gpu'] }), out = { id: ID, reps: REPS, res: {} };
const ventana = (fn) => fn.toString();
for (const [nombre, rs] of [['1080', 1], ['720', 0.6667]]) {
  const R = out.res[nombre] = {};
  for (const off of ['', 'velo', 'ancla']) {
    const p = await b.newPage({ viewport: { width: 540, height: 960 } }), errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?g=${ID}&rs=${rs}${off ? '&off=' + off : ''}`);
    await p.waitForFunction(() => window.OP && (OP.ready || OP.bootError), null, { timeout: 90000 }); const boot = await p.evaluate(() => OP.bootError); if (boot) throw new Error(boot);
    R[off || 'todo'] = await p.evaluate(async (REPS) => {
      const cv = document.getElementById('cv'), c = cv.getContext('2d'), pl = OP.planos(), dur = OP.duration(), r = {};
      const ms = (ts) => { for (const t of ts) { OP.draw(t); c.getImageData(0, 0, 1, 1); } const a = performance.now(); for (let k = 0; k < REPS; k++) for (const t of ts) { OP.draw(t); c.getImageData(0, 0, 1, 1); } return +((performance.now() - a) / (REPS * ts.length)).toFixed(2); };
      const rango = (a, b, n) => Array.from({ length: n }, (_, k) => Math.min(dur - 1e-3, a + (b - a) * k / (n - 1)));
      r.cortes = {}; for (const q of pl) if (q.cortei !== 0 && q.corte) r.cortes[q.id + ':' + q.corte] = ms(rango(q.at - 0.08, q.at + 0.4, 12));   // ventana que cubre velo (±0,08) y asiento ancla (0,4 s)
      r.planos = {}; for (const q of pl) { const t = Math.min(q.end - 0.05, q.kw + 0.5); const t2 = rango(t, Math.min(q.end - 0.02, t + 0.3), 4); r.planos[`${q.id} ${q.tipo} ${q.escenario}`] = ms(t2); }
      OP.sinDato(true); r.sinDato = {}; for (const q of pl) { const t = Math.min(q.end - 0.05, q.kw + 0.5); r.sinDato[`${q.id} ${q.tipo} ${q.escenario}`] = ms(rango(t, Math.min(q.end - 0.02, t + 0.3), 4)); } OP.sinDato(false);
      r.mundoColor = ms([pl[0].kw + 0.4]); const mc = OP.mundoColor(); r.mc = mc;   // «medición» de mundo-color corre una vez en la puerta, no en el render
      const t0 = performance.now(); for (let k = 0; k < 5; k++) OP.mundoColor(); r.puertaMundoColorMs = +((performance.now() - t0) / 5).toFixed(1);
      return r; }, REPS);
    if (errs.length) console.log(nombre, off, 'errores de página:', errs.slice(0, 3));
    await p.close();
  }
}
await b.close(); srv.close();
// ---- tabla ----
const f = (x) => (x == null ? '—' : x.toFixed(2));
for (const nombre of ['1080', '720']) { const R = out.res[nombre]; console.log(`\n== ${nombre} ==\ncortes (ms medios de la ventana −0,08…+0,4 s): todo | sin velo | sin ancla | velo+ancla cuestan`);
  for (const k of Object.keys(R.todo.cortes)) { const t = R.todo.cortes[k], v = R.velo.cortes[k], a = R.ancla.cortes[k]; console.log(`  ${k.padEnd(10)} ${f(t)} | ${f(v)} | ${f(a)} | ${k.endsWith('color') ? 'velo ' + f(t - v) : 'ancla ' + f(t - a)} ms`); }
  console.log('planos (ms/fot): total | sin dato → dato cuesta'); for (const k of Object.keys(R.todo.planos)) console.log(`  ${k.padEnd(22)} ${f(R.todo.planos[k])} | ${f(R.todo.sinDato[k])} → ${f(R.todo.planos[k] - R.todo.sinDato[k])}`);
  console.log(`puerta mundo-color: ${R.todo.puertaMundoColorMs} ms por corrida (una vez por video, fuera del render)`); }
out.nota = 'ms de este contenedor; ruido ±1,5 ms; velo/ancla se miden contra ?off=velo / ?off=ancla en las mismas ventanas';
fs.writeFileSync(path.join(RENDER, '..', 'muestras', `medida-6c${ID === 'prueba6' ? '' : '-' + ID}.json`), JSON.stringify(out, null, 1));
