#!/usr/bin/env node
// hoja.mjs — ojo propio antes de renderizar: veto de subtítulos (caption-zone) + hoja de fotogramas + puerta.json.
//   node cuentas/render/hoja.mjs <id> [salida.jpg] [--t 0.5,3.2]   por defecto: mitad de cada frase + costura del bucle
import { createRequire } from 'node:module'; import { spawnSync } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { serve, RENDER } from './serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const a = process.argv.slice(2), id = a[0], out = path.resolve(a[1] && !a[1].startsWith('--') ? a[1] : path.join(RENDER, 'build', id, 'hoja.jpg'));
const ti = a.indexOf('--t'), tsUser = ti >= 0 ? a[ti + 1].split(',').map(Number) : null;
const srv = await serve(0), b = await chromium.launch({ args: ['--disable-gpu'] }), p = await b.newPage({ viewport: { width: 540, height: 960 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
try {
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?g=${id}&rs=0.6667${a.some((x) => x.startsWith('--q=')) ? '&' + a.find((x) => x.startsWith('--q=')).slice(4) : ''}`);
  await p.waitForFunction(() => window.OP && (OP.ready || OP.bootError), null, { timeout: 60000 });
  const boot = await p.evaluate(() => OP.bootError); if (boot) throw new Error(boot);
  const pl = await p.evaluate(() => OP.planos()), veto = await p.evaluate(() => OP.veto()), dur = await p.evaluate(() => OP.duration());
  console.log('veto subtítulos:', veto.ok ? 'OK' : 'FAIL ' + JSON.stringify(veto.fails));
  if (pl[0].v === 6) {   // tanda 6c: mundo-color (color dominante real contra tono.dom) y cortes medidos (ancla: el hilo no salta; color: luminancia del pico)
    const mc = await p.evaluate(() => OP.mundoColor()), co = await p.evaluate(() => OP.cortes());
    for (const m of mc) console.log(`mundo-color ${m.escenario}: dom ${m.dom} media [${m.media}] dist ${m.dist} (≤ 0,15) cerca ${(100 * m.share).toFixed(0)} % (≥ 30)` + (m.ok ? '' : `  FAIL [v6/mundo-color] ${m.escenario}: el color real no es el declarado`));
    for (const c of co) console.log(`corte ${c.id} ${c.corte}: ` + (c.corte === 'ancla' ? `hilo salta ${c.dist} px (≤ 40)` : `luminancia ${c.lum} dif ${c.dif} (≤ 0,25)`) + (c.ok ? '' : `  FAIL [v6/${c.corte === 'ancla' ? 'ancla' : 'antidestello'}] ${c.id}`));
    if (mc.some((m) => !m.ok) || co.some((c) => !c.ok)) process.exitCode = 1;
  }
  // tanda 5: tamaño de subtítulo. fit < 0,82 = chunk tan largo que se encoge. FAIL solo en mundo v5; --fit-review (guiones migrados, cuyo texto no se toca) lo deja como REVIEW.
  const fits = await p.evaluate(() => OP.fits()), minFit = Math.min(...fits.map((f) => f.fit)), bajos = fits.filter((f) => f.fit < 0.82);
  console.log(`fit mínimo de subtítulo: ${minFit}` + (bajos.length ? `  [${bajos.map((f) => `${f.s}s «${f.text}» ${f.fit}`).join(' | ')}]` : ''));
  if (bajos.length && pl[0].v === 5) { if (a.includes('--fit-review')) console.log('REVIEW (diálogo): chunks largos en guion migrado, texto intacto'); else { console.log('FAIL fit: parte el chunk con | en caps'); process.exitCode = 1; } }
  const ts = tsUser || [0, ...pl.slice(1).map((x) => Math.min(x.end - 0.1, Math.max(x.kw + 0.7, (x.at + x.end) / 2))), dur - 0.05];
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hoja-'));
  for (const [k, t] of ts.entries()) {
    const d = await p.evaluate(([t]) => { OP.draw(t); const cv = document.getElementById('cv'), c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = 'rgba(0,0,0,0.7)'; c.fillRect(0, 0, 150, 44); c.fillStyle = '#fff'; c.font = '700 30px sans-serif'; c.fillText(t.toFixed(2), 10, 32); return cv.toDataURL('image/jpeg', 0.85); }, [t]);
    fs.writeFileSync(path.join(tmp, `f${String(k).padStart(3, '0')}.jpg`), Buffer.from(d.split(',')[1], 'base64'));
  }
  const cols = 6, rows = Math.ceil(ts.length / cols);
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '1', '-i', path.join(tmp, 'f%03d.jpg'), '-vf', `scale=270:480,tile=${cols}x${rows}:padding=4:color=black`, '-frames:v', '1', '-q:v', '3', out]);
  fs.rmSync(tmp, { recursive: true, force: true }); if (r.status) throw new Error(String(r.stderr));
  // script para puerta-entrega.py (verbatim, hero, zona, cortes por frase)
  const G = JSON.parse(fs.readFileSync(path.join(RENDER, 'build', id, 'guion.json'), 'utf8')), T = JSON.parse(fs.readFileSync(path.join(RENDER, 'build', id, 'timing.json'), 'utf8'));
  fs.writeFileSync(path.join(RENDER, 'build', id, 'puerta.json'), JSON.stringify({ title: G.title, lines: G.lines.map((l, i) => ({ id: l.id, text: l.text, caps: l.caps, hero: pl[i].hero, dataBox: pl[i].dataBox, capZone: pl[i].cap, start: T.lines[i].start, end: T.lines[i].end })) }, null, 1));
  // script verificable para la puerta (tanda 5): el guion COMPLETO + por frase hero, dataBox, capZone, start, end, kw (3 decimales) + dur/fps/size/piel. Se versiona en muestras/.
  const r3 = (x) => +x.toFixed(3), muestras = path.join(RENDER, '..', 'muestras'); fs.mkdirSync(muestras, { recursive: true });
  fs.writeFileSync(path.join(muestras, `${id}-script.json`), JSON.stringify({ ...G, dur: r3(dur), fps: 60, size: [1080, 1920], piel: G.piel, lines: G.lines.map((l, i) => ({ ...l, hero: pl[i].hero, dataBox: pl[i].dataBox, capZone: pl[i].cap, start: r3(T.lines[i].start), end: r3(T.lines[i].end), kw: pl[i].kw })) }, null, 1));
  console.log(out, ts.length, 'fotogramas'); if (errs.length) { console.log('ERRORES:\n' + errs.slice(0, 8).join('\n')); process.exitCode = 1; }
} finally { await b.close(); srv.close(); }
