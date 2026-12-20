#!/usr/bin/env node
// micro-7f.mjs (tanda 7f.9) — banco de la capa 3D: ms/fotograma de lugar3d().render a 720 y 1080 con sombras vivas, horneadas y sin sombras, con y sin antialias (terreno de Sullivan),
// y las otras dos escenas iniciales (volumen de 5000 unidades, monumento). Cada medida incluye el render de three + drawImage al lienzo 2D + una lectura de 1 px (fuerza la rasterización).
//   node cuentas/render/micro-7f.mjs [--n=60]      salida: cuentas/muestras/micro-7f.json. Chromium de Playwright, CPU sin GPU (swiftshader): son cifras de ESTE contenedor; la VM de Muse las re-mide.
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path';
import { serve, RENDER } from './serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const N = +((process.argv.find((x) => x.startsWith('--n=')) || '--n=60').slice(4)), srv = await serve(0), b = await chromium.launch({ args: [...(process.env.TRES ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : ['--disable-gpu'])] }), out = { n: N, nota: 'ms por fotograma de la capa 3D sola (render three + drawImage + lectura de 1 px); ESTE contenedor, 4 vCPU sin GPU', res: {} };
for (const [nombre, rs] of [['1080', 1], ['720', 0.6667]]) {
  const p = await b.newPage({ viewport: { width: 540, height: 960 } }), errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?g=sullivan-siete-rayos-v7&rs=${rs}`);
  await p.waitForFunction(() => window.OP && (OP.ready || OP.bootError), null, { timeout: 90000 });
  out.res[nombre] = await p.evaluate(async ({ N, rs }) => {
    const { lugar3d } = await import('/core/v7/tres/lugares3d.js'), r = {};
    const medir = (id, o) => { const L = lugar3d(id, o), cv = document.createElement('canvas'); cv.width = Math.round(1080 * rs); cv.height = Math.round(1920 * rs); const c = cv.getContext('2d'), toma = { at: 0, end: 6 };
      c.setTransform(rs, 0, 0, rs, 0, 0); for (let k = 0; k < 6; k++) L.render({ t: k, toma, RS: rs, ctx: c });
      const a = performance.now(); for (let k = 0; k < N; k++) { L.render({ t: 6 * k / N, toma, RS: rs, ctx: c }); c.getImageData(0, 0, 1, 1); } return +((performance.now() - a) / N).toFixed(1); };
    for (const sombras of ['vivas', 'horneadas', 'no']) for (const antialias of [false, true]) r[`terreno · sombras ${sombras} · ${antialias ? 'con' : 'sin'} antialias`] = medir('terreno', { sombras, antialias });
    r['volumen 5000 · horneadas · sin antialias'] = medir('volumen', { cantidad: 5000, forma: 'pila' }); r['monumento · horneadas · sin antialias'] = medir('monumento', { materia: 'oro' });
    return r; }, { N, rs });
  console.log(nombre, JSON.stringify(out.res[nombre], null, 1)); if (errs.length) console.log('errores', errs.slice(0, 2)); await p.close();
}
fs.writeFileSync(path.join(RENDER, '..', 'muestras', 'micro-7f.json'), JSON.stringify(out, null, 1)); await b.close(); srv.close();
