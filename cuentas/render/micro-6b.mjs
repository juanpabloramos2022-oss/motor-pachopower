#!/usr/bin/env node
// micro-6b.mjs (tanda 6b) — punto de equilibrio de cada técnica de luz, materia y dato físico: ms/fotograma EN VIVO contra HORNEADO (hornear + drawImage con subpíxel y escala ≠ 1, como la cámara real).
//   node cuentas/render/micro-6b.mjs [--n=150]      salida: cuentas/muestras/micro-6b.json (+ tabla en consola). Chromium de Playwright, CPU sin GPU: son cifras de ESTE contenedor.
// La cámara de prueba mueve 0,37/0,21 px y escala 1,012 (como la deriva real): sin eso el horneado sale falsamente barato (1:1 entero = 0,6 ms). Cada caso se resta del costo base (rellenar el lienzo y forzar rasterizado con getImageData(1×1), igual que OP.bench). Lo animado (agua, vidrio, verbos) no se puede hornear: solo se mide en vivo.
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path';
import { serve, RENDER } from './serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const N = +((process.argv.find((x) => x.startsWith('--n=')) || '--n=150').slice(4)), srv = await serve(0), b = await chromium.launch({ args: [...(process.env.TRES ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : ['--disable-gpu'])] }), out = {};
for (const [nombre, rs] of [['1080', 1], ['720', 0.6667]]) {
  const p = await b.newPage({ viewport: { width: 540, height: 960 } }), errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?g=prueba6&rs=${rs}`);
  await p.waitForFunction(() => window.OP && (OP.ready || OP.bootError), null, { timeout: 90000 });
  const boot = await p.evaluate(() => OP.bootError); if (boot) throw new Error(boot);
  out[nombre] = await p.evaluate(async ([RS, N]) => {
    const lib = await import('/core/lib.js'), L = await import('/core/luz.js'), M = await import('/core/materia.js'), D = await import('/core/dato-fisico.js'), H = await import('/core/horno.js');
    const cv = document.getElementById('cv'), TAU = Math.PI * 2, R = {};
    const base = (S, fn) => { lib.ctx.setTransform(RS, 0, 0, RS, 0, 0); lib.ctx.translate(0.37, 0.21); lib.ctx.translate(540, 960); lib.ctx.scale(1.012, 1.012); lib.ctx.translate(-540, -960); lib.ctx.globalAlpha = 1; lib.ctx.globalCompositeOperation = 'source-over'; lib.ctx.fillStyle = '#7F9FB5'; lib.ctx.fillRect(-100, -100, 1300, 2100); fn && fn(S); lib.ctx.getImageData(0, 0, 1, 1); };
    const medir = (fn) => { for (let k = 0; k < 8; k++) base({ t: 5 + k / 60, kw: 5, cic: (x) => x }, fn); const a = performance.now(); for (let k = 0; k < N; k++) base({ t: 6 + k / 60, kw: 5, cic: (x) => x }, fn); return (performance.now() - a) / N; };
    const cero = medir(null), ms = (fn) => +(medir(fn) - cero).toFixed(2);
    const caja = (x, y, w, h) => ({ x, y, w, h }), rr = (b, r = 36) => () => { lib.ctx.beginPath(); lib.ctx.roundRect(b.x, b.y, b.w, b.h, r); }, cb = (b) => [b.x, b.y, b.w, b.h];
    const horneado = (clave, c, dib) => { const e = H.hornear(clave + RS, { caja: c, escala: RS }, dib); return () => lib.ctx.drawImage(e.canvas, e.caja[0], e.caja[1], e.caja[2], e.caja[3]); };   // la cámara con subpíxel y escala 1,012 la pone base()
    const vivoHorno = (nombre, c, dib) => { R[nombre] = { vivo: ms(() => dib()), horneado: ms(horneado(nombre, c, dib)) }; };
    const SF = { t: 6, kw: 5, cic: (x) => x };
    // ---- luz ----
    R['luz.haces(5) en vivo (sin clave)'] = { vivo: ms((S) => L.luz({ ...S, cam: [540, 960, 1] }, [{ tipo: 'haces', x: 930, y: 120, ang: 1.95, n: 5, abre: 0.75, largo: 2300, col: '#FFF1C4', a: 0.2 }])) };
    R['luz.haces(5) horneados (luz con clave)'] = { vivo: ms((S) => L.luz({ ...S, cam: [540, 960, 1] }, [{ tipo: 'haces', x: 930, y: 120, ang: 1.95, n: 5, abre: 0.75, largo: 2300, col: '#FFF1C4', a: 0.2 }], 'mh')) };
    R['luz.foco'] = { vivo: ms((S) => L.luz(S, [{ tipo: 'foco', x: 540, y: 150, y1: 1480, r: 560, a: 0.34 }])) };
    R['luz.foco+oscuro'] = { vivo: ms((S) => L.luz(S, [{ tipo: 'foco', x: 540, y: 150, y1: 1480, r: 560, a: 0.34, oscuro: 0.4 }])) };
    R['luz.resplandor'] = { vivo: ms((S) => L.luz({ ...S, cam: [540, 960, 1] }, [{ tipo: 'resplandor', x: 160, y: 1010, r: 900, a: 0.5 }])) };
    R['luz.resplandor+banda'] = { vivo: ms((S) => L.luz({ ...S, cam: [540, 960, 1] }, [{ tipo: 'resplandor', x: 160, y: 1010, r: 900, a: 0.5, banda: { y: 1040, h: 160, col: '#FFB36B', a: 0.3 } }])) };
    // ---- materia (estática: vivo contra horneado) ----
    const blob = (b) => () => { const x = lib.ctx; x.beginPath(); x.moveTo(b.x + b.w * 0.1, b.y + b.h); x.bezierCurveTo(b.x - b.w * 0.05, b.y + b.h * 0.55, b.x + b.w * 0.02, b.y + b.h * 0.1, b.x + b.w * 0.45, b.y); x.bezierCurveTo(b.x + b.w * 0.9, b.y + b.h * 0.05, b.x + b.w * 1.05, b.y + b.h * 0.6, b.x + b.w * 0.92, b.y + b.h); x.closePath(); };
    const g1 = caja(560, 450, 500, 1050), g2 = caja(300, 900, 150, 150), g3 = caja(560, 700, 290, 600), g4 = caja(380, 700, 520, 900);
    vivoHorno('materia.piedra 500×1050', [550, 440, 520, 1070], () => M.piedra(blob(g1), cb(g1), { semilla: 3 }));
    vivoHorno('materia.piedra 150×150', [290, 890, 170, 170], () => M.piedra(blob(g2), cb(g2), { semilla: 3 }));
    vivoHorno('materia.metal 290×280', [550, 850, 310, 300], () => M.metal(rr({ x: 560, y: 860, w: 290, h: 280 }, 30), [560, 860, 290, 280]));
    vivoHorno('materia.semitono 520×900', [370, 690, 540, 920], () => M.semitono(rr(g4, 40), cb(g4)));
    R['materia.piedra 500×1050 horno:opción'] = { vivo: ms(() => M.piedra(blob(g1), cb(g1), { semilla: 3, horno: 'mp' })) };
    R['materia.semitono 520×900 horno:opción'] = { vivo: ms(() => M.semitono(rr(g4, 40), cb(g4), { horno: 'ms' })) };
    R['materia.vidrio 290×600'] = { vivo: ms((S) => M.vidrio(rr(g3), cb(g3), {}, S)) };
    R['materia.agua 520×900'] = { vivo: ms((S) => M.agua(rr(g4, 40), cb(g4), {}, S)) };
    // ---- dato físico (animado: solo vivo; se mide en pleno movimiento y en reposo) ----
    const dw = caja(560, 700, 380, 700);
    R['dato.pesa (moviéndose)'] = { vivo: ms((S) => D.pesa({ ...S, t: 5.3 }, dw, { valor: 0.85 })) }; R['dato.pesa (reposo)'] = { vivo: ms((S) => D.pesa({ ...S, t: 8 }, dw, { valor: 0.85 })) };
    R['dato.sella (golpe)'] = { vivo: ms((S) => D.sella({ ...S, t: 5.1 }, g4, {})) }; R['dato.sella (reposo)'] = { vivo: ms((S) => D.sella({ ...S, t: 8 }, g4, {})) };
    R['dato.cae billetes n=16'] = { vivo: ms((S) => D.cae({ ...S, t: 6.2 }, g3, { n: 16 })) }; R['dato.cae monedas n=16 (reposo)'] = { vivo: ms((S) => D.cae({ ...S, t: 12 }, g3, { n: 16, forma: 'moneda' })) };
    R['dato.pasos n=4'] = { vivo: ms((S) => D.pasos({ ...S, t: 7.5 }, g4, { n: 4 })) };
    R._base_ms = +cero.toFixed(2); R._horno = H.horno();
    return R;
  }, [rs, N]);
  if (errs.length) out[nombre]._errores = errs; await p.close();
}
await b.close(); srv.close();
const f = path.join(RENDER, '..', 'muestras', 'micro-6b.json'); fs.writeFileSync(f, JSON.stringify({ fecha: new Date().toISOString(), entorno: 'contenedor 4 vCPU sin GPU', n: N, ...out }, null, 1));
const claves = Object.keys(out['1080']).filter((k) => !k.startsWith('_')), fm = (o) => (o && o.vivo !== undefined ? o.vivo.toFixed(2) : '   —') + ' / ' + (o && o.horneado !== undefined ? o.horneado.toFixed(2) : '   —');
console.log('técnica'.padEnd(34) + 'vivo / horneado ms  (1080)'.padEnd(28) + '(720)');
for (const k of claves) console.log(k.padEnd(34) + fm(out['1080'][k]).padEnd(28) + fm(out['720'][k]));
console.log('base (relleno + raster):', out['1080']._base_ms, '/', out['720']._base_ms, 'ms →', f);
