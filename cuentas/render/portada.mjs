#!/usr/bin/env node
// portada.mjs (tanda 5) — portada LIMPIA para la cuadrícula del perfil: un fotograma del motor SIN subtítulo ni texto, con el héroe actuando y el hilo visible.
//   node cuentas/render/portada.mjs <id> [--t seg]     t por defecto: guion.portada_t, o la palabra clave de L01 + 0,6 s
// Escribe cuentas/muestras/<id>-portada.jpg (1080×1920), -portada-3x4.jpg (recorte y 240–1680, lo que enseña la cuadrícula) y -portada-mini.jpg (120×160).
// FAIL (exit 1): t dentro o después del payoff (spoiler) · héroe fuera del recorte 3:4 · contraste del héroe bajo el umbral (4,5 Stick / 3,0 Inside Out).
import { createRequire } from 'node:module'; import { spawnSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
import { serve, RENDER } from './serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const a = process.argv.slice(2), id = a[0], ti = a.indexOf('--t'), MU = path.join(RENDER, '..', 'muestras');
if (!id) { console.log('uso: portada.mjs <id> [--t seg]'); process.exit(2); }
const G = JSON.parse(fs.readFileSync(path.join(RENDER, 'build', id, 'guion.json'), 'utf8')), TM = JSON.parse(fs.readFileSync(path.join(RENDER, 'build', id, 'timing.json'), 'utf8'));
const srv = await serve(0), b = await chromium.launch({ args: ['--disable-gpu'] }), p = await b.newPage({ viewport: { width: 540, height: 960 } }), fails = [];
try {
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?g=${id}&rs=1&nocap=1`);
  await p.waitForFunction(() => window.OP && (OP.ready || OP.bootError), null, { timeout: 60000 });
  const boot = await p.evaluate(() => OP.bootError); if (boot) throw new Error(boot);
  const pl = await p.evaluate(() => OP.planos()), t = ti >= 0 ? +a[ti + 1] : (G.portada_t ?? +(pl[0].kw + 0.6).toFixed(2));
  const ip = G.lines.findIndex((l) => l.payoff), tPay = ip >= 0 ? TM.lines[ip].start : Infinity;
  if (t >= tPay - 0.05) fails.push(`spoiler: t=${t} s está en/después del payoff (${tPay.toFixed(2)} s)`);
  const hb = await p.evaluate((t) => OP.heroBox(t), t); if (hb.y < 240 || hb.y + hb.h > 1680) fails.push(`héroe fuera del recorte 3:4 (y ${hb.y}–${hb.y + hb.h}, debe estar en 240–1680)`);
  // contraste del héroe en este fotograma (mismo método que medir.mjs: p75 del contraste por píxel con/sin héroe, dentro de su caja)
  await p.evaluate((t) => { window.__t = t; }, t);
  const rr = await p.evaluate((hb) => { const t = window.__t, cv = document.getElementById('cv'), g = cv.getContext('2d'), lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }, Y = (d, i) => 0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]);
    OP.sinHeroe(false); OP.draw(t); const A = g.getImageData(0, 0, cv.width, cv.height).data; OP.sinHeroe(true); OP.draw(t); const B = g.getImageData(0, 0, cv.width, cv.height).data; OP.sinHeroe(false);
    const rs = []; for (let y = Math.max(0, hb.y); y < Math.min(cv.height, hb.y + hb.h); y++) for (let x = Math.max(0, hb.x); x < Math.min(cv.width, hb.x + hb.w); x++) { const i = (y * cv.width + x) * 4; if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 6) { const ya = Y(A, i), yb = Y(B, i); rs.push((Math.max(ya, yb) + 0.05) / (Math.min(ya, yb) + 0.05)); } }
    rs.sort((x, y) => x - y); return { n: rs.length, ratio: rs.length ? rs[Math.floor(rs.length * 0.75)] : null }; }, hb);
  const umbral = G.piel === 'insideOut' ? 3.0 : 4.5; if (!rr.ratio || rr.ratio < umbral) fails.push(`contraste del héroe ${rr.ratio && rr.ratio.toFixed(2)} < ${umbral}`);
  // tanda 6d (solo mundo v6): título corto + firma bombillo-ojo sobre el fotograma limpio; todo dentro del 3:4, sin tapar héroe, hilo ni dato, sin spoiler, legible en miniatura
  let extra = '';
  if (pl[0].v === 6) {
    const q = [...pl].reverse().find((x) => x.at <= t), pay = G.lines.find((l) => l.payoff) || G.lines[G.lines.length - 1];
    if (q.tipo === 'monumental' || q.tipo === 'sin-heroe') fails.push(`portada en un plano ${q.tipo} (${q.id}): la portada necesita héroe`);
    const R = await p.evaluate(async ([t, titulo, payTxt]) => { const P = await import('/core/portada-v6.js'); await document.fonts.ready; OP.draw(t);
      const g = document.getElementById('cv').getContext('2d'), err = P.validarTitulo(titulo, payTxt), T = titulo ? P.dibujarTitulo(g, titulo, false) : null, F = { x: P.FIRMA.cx - P.FIRMA.r, y: P.FIRMA.cy - P.FIRMA.r, w: 2 * P.FIRMA.r, h: 2 * P.FIRMA.r }, hb = OP.hiloBox(t);
      return { err, T, F, hilo: hb, hero: OP.heroBox(t), tam: P.TAM_MIN, crop: P.CROP, zona: P.ZONA_TITULO }; }, [t, G.portada_titulo || '', pay.text]);
    fails.push(...R.err.map((m) => 'título: ' + m));
    const dentro = (b, m) => b.x >= m && b.x + b.w <= 1080 - m && b.y >= R.crop.y0 + m && b.y + b.h <= R.crop.y1 - m, cruza = (a, b) => b && a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    if (R.T) { if (R.T.size < R.tam) fails.push(`título de ${R.T.size} px (mín ${R.tam}: ilegible en la miniatura de 120×160)`); if (!dentro(R.T.box, 40) || R.T.box.y + R.T.box.h > R.zona.y1 + 40) fails.push(`título fuera del tercio superior del 3:4 ${JSON.stringify(R.T.box)}`);
      for (const [n, b] of [['héroe', R.hero], ['hilo', R.hilo && { x: R.hilo.x - R.hilo.r, y: R.hilo.y - R.hilo.r, w: 2 * R.hilo.r, h: 2 * R.hilo.r }], ['dato', q.dataBox]]) if (cruza(R.T.box, b)) fails.push(`el título tapa el ${n} ${JSON.stringify(b)}`); }
    if (!dentro(R.F, 40)) fails.push(`firma fuera del 3:4 con margen 40 ${JSON.stringify(R.F)}`);
    for (const [n, b] of [['héroe', R.hero], ['hilo', R.hilo && { x: R.hilo.x - R.hilo.r, y: R.hilo.y - R.hilo.r, w: 2 * R.hilo.r, h: 2 * R.hilo.r }], ['dato', q.dataBox]]) if (cruza(R.F, b)) fails.push(`la firma tapa el ${n} ${JSON.stringify(b)}`);
    extra = ` · título «${G.portada_titulo}» ${R.T ? R.T.size + ' px' : '—'} · firma ${JSON.stringify(R.F)}`;
  }
  const d = await p.evaluate(async ([t, v6, titulo]) => { OP.draw(t); if (v6) { const P = await import('/core/portada-v6.js'), g = document.getElementById('cv').getContext('2d'); await document.fonts.ready; if (titulo) P.dibujarTitulo(g, titulo); P.dibujarFirma(g); } return document.getElementById('cv').toDataURL('image/jpeg', 0.93); }, [t, pl[0].v === 6, G.portada_titulo || '']);
  fs.mkdirSync(MU, { recursive: true }); const full = path.join(MU, `${id}-portada.jpg`), g3 = path.join(MU, `${id}-portada-3x4.jpg`), mini = path.join(MU, `${id}-portada-mini.jpg`);
  fs.writeFileSync(full, Buffer.from(d.split(',')[1], 'base64'));
  for (const [out, vf] of [[g3, 'crop=1080:1440:0:240'], [mini, 'crop=1080:1440:0:240,scale=120:160']]) { const x = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', full, '-vf', vf, '-q:v', '3', out]); if (x.status) throw new Error(String(x.stderr)); }
  console.log(`${fails.length ? 'FAIL' : 'PASS'} portada ${id} t=${t} s · héroe y ${hb.y}–${hb.y + hb.h} · contraste ${rr.ratio && rr.ratio.toFixed(2)} (≥${umbral}) · ${full}${extra}`); fails.forEach((f) => console.log('  - ' + f));
} finally { await b.close(); srv.close(); }
process.exit(fails.length ? 1 : 0);
