#!/usr/bin/env node
// medir-3d.mjs (tanda 7f, tabla «Verificación de la toma 3D») — mide sobre el MOTOR (no sobre el MP4) lo que la toma 3D debe cumplir en sus costuras con el 2D:
//   · salto de luminancia fotograma a fotograma en ±0,5 s de cada costura (≤ 0,25) · salto del objeto ancla en pantalla (≤ 40 px por fotograma, en toda la toma) · lado de la luz clave (igual al de los lugares 2D vecinos)
//   · determinismo (mismo t → mismos bytes, aunque se dibuje otro t en medio) · `?off=3d` (fondo 3D → degradado del tono) y su ahorro en ms/fotograma
//   node cuentas/render/medir-3d.mjs <id> [--out medida-3d.json]
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path';
import { serve } from './serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const a = process.argv.slice(2), id = a[0], oi = a.indexOf('--out'), outF = oi >= 0 ? a[oi + 1] : null;
if (!id) { console.log('uso: medir-3d.mjs <id> [--out f.json]'); process.exit(2); }
const srv = await serve(0), b = await chromium.launch({ args: [...(process.env.TRES ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : ['--disable-gpu'])] });
const abrir = async (q = '') => { const p = await b.newPage({ viewport: { width: 540, height: 960 } }); await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?g=${id}&rs=0.6667${q}`); await p.waitForFunction(() => window.OP && (OP.ready || OP.bootError), null, { timeout: 90000 }); return p; };
const p = await abrir(), R = { id, tomas: [] };
const r = await p.evaluate(async (ID) => {
  const bs = OP.beats(), tomas = [], esc = (await import(`/escenas-${ID.includes('2d') ? 'sullivan7-2d' : 'sullivan7'}.js`)).default, LG = esc.lugares;
  bs.forEach((x, j) => { if (LG[x.lugar]?.tipo !== '3d') return; const t = tomas[tomas.length - 1]; if (t && t.hasta === j - 1) t.hasta = j; else tomas.push({ desde: j, hasta: j, lugar: x.lugar }); });
  const lum = () => { const c = document.getElementById('c') || document.querySelector('canvas'), g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height).data; let s = 0, n = 0; for (let i = 0; i < d.length; i += 16) { s += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; n++; } return s / n / 255; };
  const out = [], { proyecta } = await import('/core/v7/tres/ancla3d.js');
  for (const t of tomas) { const a0 = bs[t.desde].at, a1 = bs[t.hasta].end, lug = LG[t.lugar], toma = { at: a0, end: a1 }, vec = [bs[t.desde - 1], bs[t.hasta + 1]].map((x) => (x ? LG[x.lugar] : null));
    const saltoLum = (c) => { let mx = 0, prev = null; for (let f = -30; f <= 30; f++) { const tt = c + f / 60; OP.draw(tt); const l = lum(); if (prev != null) mx = Math.max(mx, Math.abs(l - prev)); prev = l; } return +mx.toFixed(3); };
    let anc = null, pasoMax = 0, prevP = null; const pinned = bs.slice(t.desde, t.hasta + 1).flatMap((x) => x.piezas).includes('contador7');
    for (let f = 0; f <= Math.round((a1 - a0) * 60); f++) { const tt = a0 + f / 60, cam = lug.camaraEn({ t: tt, toma, RS: 0.6667 }), P = proyecta(cam, new lug.THREE.Vector3(0, 12, 0)); if (!P) { prevP = null; continue; } if (prevP) pasoMax = Math.max(pasoMax, Math.hypot(P.x - prevP.x, P.y - prevP.y)); prevP = P; }
    const pa = (tt) => lug.camaraEn({ t: tt, toma, RS: 0.6667 }).position.toArray(), A = pa(a0), z = pa(a1);
    const det = (tt) => { OP.draw(tt); const h1 = OP.frame(tt, 0.9).length + ':' + OP.frame(tt, 0.9).slice(-80); return h1; }, d1 = det(a0 + 2.5); OP.draw(a0 + 4); const d2 = det(a0 + 2.5); OP.draw(a0 + 0.3); const d3 = det(a0 + 2.5);
    out.push({ toma: `${bs[t.desde].id}–${bs[t.hasta].id}`, desde: +a0.toFixed(3), hasta: +a1.toFixed(3), s: +(a1 - a0).toFixed(2), saltoLumEntrada: saltoLum(a0), saltoLumSalida: saltoLum(a1), anclaPasoMaxPx: +pasoMax.toFixed(1), anclaPorEncima: pinned, claveX: lug.clave.x, claveVecinos: vec.map((v) => v?.clave?.x ?? null), mismoLadoLuz: vec.every((v) => !v || (v.clave.x >= 540) === (lug.clave.x >= 540)), determinista: d1 === d2 && d1 === d3,
      camaraIni: A.map((x) => +x.toFixed(1)), camaraFin: z.map((x) => +x.toFixed(1)) }); }
  return out; }, id);
R.tomas = r;
// recorridos: velocidad ≠ 0 en los extremos de cada tramo (7f.5), con el módulo del navegador
R.velocidadExtremos = await p.evaluate(async () => { const { RECORRIDOS } = await import('/core/v7/tres/camara3d.js'), out = {}, e = 1e-3, v = (f, u) => { const a = f(u), b = f(u + e); return Math.hypot(...a.pos.map((x, i) => (b.pos[i] - x) / e)); };
  const tr = { travelling: RECORRIDOS.travelling({ de: [0, 5, 50], a: [30, 5, 50], mira: [0, 5, 0] }), bajada: RECORRIDOS.bajada({ de: [0, 20, 60], a: [0, 3, 40], mira: [0, 5, 0] }), subida: RECORRIDOS.subida({ de: [0, 3, 40], a: [0, 30, 80], mira: [0, 5, 0] }), orbita: RECORRIDOS.orbita({ centro: [0, 0, 0], radio: 40, altura: 12, mira: [0, 5, 0] }) };
  for (const [k, f] of Object.entries(tr)) out[k] = { inicio: +v(f, 0).toFixed(2), fin: +v(f, 1 - e).toFixed(2) }; return out; });
// ?off=3d y ahorro
const bn = async (q) => { const q2 = await abrir(q), ms = await q2.evaluate(() => OP.bench(60, 28.2)); const col = await q2.evaluate(() => { OP.draw(28.2); const c = document.querySelector('canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let r = 0, g = 0, bl = 0, n = 0; for (let i = 0; i < d.length; i += 64) { r += d[i]; g += d[i + 1]; bl += d[i + 2]; n++; } return [r / n, g / n, bl / n].map(Math.round); }); await q2.close(); return { ms_por_fotograma: +ms.toFixed(1), color_medio: col }; };
R.off3d = { con3d: await bn(''), sin3d: await bn('&off=3d') }; R.off3d.ahorro_ms = +(R.off3d.con3d.ms_por_fotograma - R.off3d.sin3d.ms_por_fotograma).toFixed(1);
console.log(JSON.stringify(R, null, 1)); if (outF) fs.writeFileSync(outF, JSON.stringify(R, null, 1));
await b.close(); srv.close();
const t0 = R.tomas[0]; process.exit(t0 && t0.saltoLumEntrada <= 0.25 && t0.saltoLumSalida <= 0.25 && t0.anclaPasoMaxPx <= 40 && t0.mismoLadoLuz && t0.determinista ? 0 : 1);
