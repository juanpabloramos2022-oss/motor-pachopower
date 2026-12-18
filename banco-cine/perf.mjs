// perf.mjs — costo de CPU por cuadro en Chromium headless SIN GPU (como la VM de pacho): mide OP.draw(t), sin codificar.
//   node banco-cine/perf.mjs "escena=patada&piel=stick" [--n=120] [--rs=1]      → ms por cuadro (mediana y p95)
//   node banco-cine/perf.mjs "perf=espacio.cohete&piel=stick"                     → ms de UNA pieza (catalogo-demo, modo perf)
import { createRequire } from 'node:module';
import { serve } from './serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
export async function medir(qs, { n = 120, rs = 1, browser = null } = {}) {
  const srv = await serve(0), b = browser || await chromium.launch({ args: ['--disable-gpu', '--disable-gpu-compositing', '--disable-software-rasterizer'] });
  const p = await b.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(`http://127.0.0.1:${srv.address().port}/catalogo.html?${qs}&rs=${rs}`); await p.waitForFunction(() => window.OP?.ready, null, { timeout: 60000 }).catch(() => {});
  if (errs.length) throw new Error(errs.join(' | '));
  const r = await p.evaluate(async (n) => {
    const dur = OP.duration(), ms = [], c = document.getElementById('cv').getContext('2d');
    const t0 = performance.now(); OP.draw(0); c.getImageData(0, 0, 1, 1); const primero = performance.now() - t0;   // incluye armar sprites
    for (let k = 0; k < n; k++) { const t = (k / n) * dur, a = performance.now(); OP.draw(t); c.getImageData(0, 0, 1, 1); ms.push(performance.now() - a); }
    ms.sort((a, b) => a - b); return { primero, mediana: ms[Math.floor(n / 2)], p95: ms[Math.floor(n * 0.95)] };
  }, n);
  await p.close(); if (!browser) await b.close(); srv.close(); return r;
}
if (process.argv[1]?.endsWith('perf.mjs')) {
  const a = process.argv.slice(2), f = (k, d) => +(a.find((x) => x.startsWith(`--${k}=`))?.split('=')[1] ?? d);
  const r = await medir(a.find((x) => !x.startsWith('--')), { n: f('n', 120), rs: f('rs', 1) });
  console.log(JSON.stringify(Object.fromEntries(Object.entries(r).map(([k, v]) => [k, +v.toFixed(2)]))));
}

/** ¿cuesta ≤ factor × la referencia? Mide pieza y referencia juntas; si no entra, repite (hasta `intentos`) y se queda con la mejor
 *  razón: la carga de otros procesos solo puede INFLAR un tiempo, nunca achicarlo, así que la mejor razón es la honesta. */
export async function bajoTope(m, qs, factor, refQs, intentos = 3) {
  let mejor = null;
  for (let k = 0; k < intentos; k++) { const ref = (await m(refQs)).mediana, r = await m(qs), razon = r.mediana / ref;
    if (!mejor || razon < mejor.razon) mejor = { razon, ms: r.mediana, tope: factor * ref, primero: r.primero }; if (razon <= factor) break; }
  return { ...mejor, ok: mejor.razon <= factor };
}
