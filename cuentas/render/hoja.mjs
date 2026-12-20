#!/usr/bin/env node
// hoja.mjs — ojo propio antes de renderizar: veto de subtítulos (caption-zone) + hoja de fotogramas + puerta.json.
//   node cuentas/render/hoja.mjs <id> [salida.jpg] [--t 0.5,3.2]   por defecto: mitad de cada frase + costura del bucle
//   --momentos (solo v7): 3 fotogramas por beat (entrada, mitad, final) — así sale cuentas/muestras/piezas7-hoja.jpg
import { createRequire } from 'node:module'; import { spawnSync } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { serve, RENDER } from './serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const a = process.argv.slice(2), id = a[0], out = path.resolve(a[1] && !a[1].startsWith('--') ? a[1] : path.join(RENDER, 'build', id, 'hoja.jpg'));
const ti = a.indexOf('--t'), tsUser = ti >= 0 ? a[ti + 1].split(',').map(Number) : null;
const srv = await serve(0), b = await chromium.launch({ args: [...(process.env.TRES ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : ['--disable-gpu'])] }), p = await b.newPage({ viewport: { width: 540, height: 960 } });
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
  if (pl[0].v === 6) {   // tanda 6d: héroe (actuación por frase), hilo (cambia en la clave, vuelve al primer fotograma) y subtítulos (una capa por beat, verbatim, fundido 0,28 s)
    const G6 = JSON.parse(fs.readFileSync(path.join(RENDER, 'build', id, 'guion.json'), 'utf8')), nl = (x) => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ]/g, ''), bad = [];
    const ac = await p.evaluate(() => OP.actuacion()); console.log('actuación por frase (energía: antes · en la clave · después):');
    ac.forEach((x, i) => { if (!x.visible) { console.log(`  ${x.id} ${x.tipo}: sin héroe`); return; } const quieta = i === 0 || i === ac.length - 1;   // primera y última: el bucle empieza y termina en el estado quieto
      const m = []; if (!quieta) { if (x.act < 0.15) m.push(`actúa poco en la clave (${x.act} < 0,15)`); if (x.seg != null && x.act < 1.5 * x.seg) m.push(`sigue moviéndose tanto como actúa (seg ${x.seg})`); if (x.ant != null && x.ant > x.act) m.push(`se mueve más antes que en la clave (ant ${x.ant})`); }
      console.log(`  ${x.id} ${x.tipo}: ${x.ant ?? '—'} · ${x.act} · ${x.seg ?? '—'} · alto ${x.alto_px} px${quieta ? ' (quieta por bucle)' : ''}` + (m.length ? `  FAIL [v6/actuacion] ${m.join('; ')}` : '')); if (m.length) bad.push(x.id); });
    const hc = await p.evaluate(() => OP.hiloCambio()), co2 = await p.evaluate(() => OP.costura());
    for (const h of hc) { const m = (h.ok ? '' : 'FAIL [v6/hilo-cambio] no cambia en la clave. ') + (h.antes_ok ? '' : 'FAIL [v6/hilo-clave] ya cambia antes de la clave. '); console.log(`hilo ${h.id}: ${h.de} → ${h.a} cambio [tam ${h.cambio[0]} · mov ${h.cambio[1]} px · forma ${h.cambio[2]}] (tam ≥ 0,15 o mov ≥ 20 o forma ≥ 0,5) · antes de la clave ${h.antes ? `[tam ${h.antes[0]} · mov ${h.antes[1]} px]` : '—'} (≤ 0,10 y ≤ 10)` + (m ? '  ' + m : '')); if (m) bad.push('hilo ' + h.id); }
    if (!hc.length) console.log('hilo: ningún plano cambia de estado (nada que medir)');
    const cos = co2.primero === co2.ultimo && co2.dist != null && co2.dist <= 40; console.log(`hilo costura: ${co2.primero} → ${co2.ultimo}, el hilo se desplaza ${co2.dist} px (≤ 40)` + (cos ? '' : '  FAIL [v6/hilo-costura]')); if (!cos) bad.push('costura');
    const caps = await p.evaluate(() => OP.captions()), solapes = caps.filter((c, k) => k && c.s < caps[k - 1].e - 1e-3);
    console.log(`subtítulos: ${caps.length} chunks, solapes ${solapes.length} (una capa por beat)` + (solapes.length ? '  FAIL [v6/capas]' : '')); if (solapes.length) bad.push('capas');
    const tm = JSON.parse(fs.readFileSync(path.join(RENDER, 'build', id, 'timing.json'), 'utf8')), verb = G6.lines.map((l, i) => { const t = caps.filter((c) => c.s >= (i ? tm.lines[i].start - 0.05 : 0) && c.s < tm.lines[i].end).map((c) => c.text.replace(/\*/g, '')).join(' '); return nl(t) === nl(l.text) ? null : `${l.id}: «${t}» ≠ «${l.text}»`; }).filter(Boolean);
    console.log(`subtítulos verbatim: ${verb.length ? 'FAIL [v6/verbatim] ' + verb.join(' | ') : 'OK (' + G6.lines.length + ' frases)'}`); if (verb.length) bad.push('verbatim');
    const fa = []; let nf = 0; for (const [k, q] of pl.entries()) { if (!k) continue; const cambia = q.cap !== pl[k - 1].cap, [a0, a1, a2] = await p.evaluate((at) => [OP.capAlpha(at + 0.002), OP.capAlpha(at + 0.142), OP.capAlpha(at + 0.282)], q.at);   // +2 ms: OP.planos redondea `at` a 3 decimales
      if (cambia) { nf++; if (a0 > 0.02 || Math.abs(a1 - 0.5) > 0.05 || a2 < 0.98) fa.push(`${q.id} ${a0.toFixed(2)}/${a1.toFixed(2)}/${a2.toFixed(2)}`); } else if (a0 < 0.99) fa.push(`${q.id} (misma zona) ${a0.toFixed(2)}`); }
    console.log(`subtítulos fundido 0,28 s (alfa en 0 · 0,14 · 0,28 s de cada cambio): ${fa.length ? 'FAIL [v6/fundido] ' + fa.join(', ') : 'OK en ' + nf + ' cambios de zona'}`); if (fa.length) bad.push('fundido');
    if (bad.length) process.exitCode = 1;
  }
  let beats7 = null;
  if (pl[0].v === 7) {   // tanda 7b: beats, avisos, cajas REALES (solape, tamaño), saltos de luminancia y color del mundo
    beats7 = await p.evaluate(() => OP.beats()); const res = await p.evaluate(() => OP.resumen()), av = await p.evaluate(() => OP.avisos()), bad7 = [];
    console.log(`v7: ${res.beats} beats, lugares [${res.lugares}], mediana de beat ${res.mediana} s, corte ${res.corte}, objeto ${res.objeto}`);
    for (const x of av) console.log('REVIEW ' + x);
    const me = await p.evaluate(() => OP.medidas());
    for (const b of beats7) { const m = me.beats.find((q) => q.id === b.id); console.log(`  ${b.id} ${b.at}–${b.end} (${b.dur} s) ${b.lugar}/${b.encuadre}/${b.trans ?? '—'} piezas [${b.piezas}]${b.etiqueta ? ' etiqueta «' + b.etiqueta + '»' : ''}${b.destellos ? ' destello' : ''}  cajas reales: ` + (m.cajas.map((c) => `${c.id} ${c.caja.w}×${c.caja.h}${c.recorte != null ? ' (' + (100 * c.recorte).toFixed(0) + ' % del recorte)' : ''}${c.size ? ' ' + c.size + ' px' : ''}`).join(' · ') || '—')); }
    for (const f of me.fails) { console.log('FAIL ' + f); bad7.push(f); }
    const sa = await p.evaluate(() => OP.saltos()); for (const x of sa) { console.log(`salto ${x.id} ${x.tipo}: luminancia ${x.lum} dif ${x.dif} (≤ 0,25)` + (x.ok ? '' : `  FAIL [v7/antidestello] ${x.id}`)); if (!x.ok) bad7.push(x.id); }
    const mc = await p.evaluate(() => OP.mundoColor()); for (const m of mc) console.log(`mundo-color ${m.lugar}: dom ${m.dom} media [${m.media}] dist ${m.dist} (≤ 0,15) cerca ${(100 * m.share).toFixed(0)} % (≥ 30)` + (m.ok ? '' : '  REVIEW [v7/mundo-color]: el color real no es el declarado'));
    // tanda 7e: lo que se ve, medido en píxeles (7e.1 tabla frase / ve / pieza / estado · 7e.2 cambio de cada ve · 7e.3 actuación · 7e.5 costura)
    const G7 = JSON.parse(fs.readFileSync(path.join(RENDER, 'build', id, 'guion.json'), 'utf8')), vc = await p.evaluate(() => OP.veCambio()), ap = await p.evaluate(() => OP.actuacionPix()), cp = await p.evaluate(() => OP.costuraPix());
    console.log('\ntabla (7e.1): frase · ve (en) · pieza (beat) · cambio en su caja −0,3…+0,5 s de su palabra · antes de la palabra · estado');
    for (const x of vc) console.log(`  ${x.linea} ${x.que.padEnd(8)} «${x.en}» ${x.t ?? '—'} s · ${x.pieza ? `${x.pieza}${x.porBeat ? ' (por beat)' : ''} (${x.beat})` : '—'} · ${x.cambio != null ? (100 * x.cambio).toFixed(1) + ' % (≥ ' + 100 * x.umbral + ')' : '—'} · ${x.antes != null ? (100 * x.antes).toFixed(1) + ' % (≤ 3)' + (x.antesVacuo ? ' [sin tramo previo]' : '') : '—'} · ${x.ok ? 'OK' : 'FAIL [v7/ve-cambio] ' + x.motivo}`);
    for (const x of vc) if (!x.ok) bad7.push(`ve ${x.linea} ${x.en}`);
    console.log(`ve con cambio medido: ${vc.filter((x) => x.ok).length} de ${vc.length}`);
    for (const x of ap) { console.log(`actuación ${x.beat} ${x.actor} @w:${x.palabra} ${x.t ?? '—'} s: silueta ${x.cambio != null ? (100 * x.cambio).toFixed(1) + ' % (≥ 8)' : '—'}` + (x.ok ? '' : `  FAIL [v7/actuacion-pix] ${x.motivo}`)); if (!x.ok) bad7.push(`actuacion ${x.beat} ${x.palabra}`); }
    console.log(`costura por píxeles (último → primer fotograma, sin subtítulo ni fx): Δ${cp} (≤ 3,0)` + (cp <= 3 ? '' : '  FAIL [v7/costura-pix]')); if (cp > 3) bad7.push('costura');
    fs.writeFileSync(path.join(RENDER, 'build', id, 've-tabla.json'), JSON.stringify({ ve: vc, actuacion: ap, costura: cp }, null, 1));
    if (bad7.length) process.exitCode = 1;
  }
  // tanda 5: tamaño de subtítulo. fit < 0,82 = chunk tan largo que se encoge. FAIL solo en mundo v5; --fit-review (guiones migrados, cuyo texto no se toca) lo deja como REVIEW.
  const fits = await p.evaluate(() => OP.fits()), minFit = Math.min(...fits.map((f) => f.fit)), bajos = fits.filter((f) => f.fit < 0.82);
  console.log(`fit mínimo de subtítulo: ${minFit}` + (bajos.length ? `  [${bajos.map((f) => `${f.s}s «${f.text}» ${f.fit}`).join(' | ')}]` : ''));
  if (bajos.length && pl[0].v >= 6) { console.log(`FAIL [v6/fit] chunks que encogen el texto (fit < 0,82): ${bajos.map((f) => f.s + 's').join(', ')}: parte el chunk con | en caps`); process.exitCode = 1; }
  else if (bajos.length && pl[0].v === 5) { if (a.includes('--fit-review')) console.log('REVIEW (diálogo): chunks largos en guion migrado, texto intacto'); else { console.log('FAIL fit: parte el chunk con | en caps'); process.exitCode = 1; } }
  const ts = tsUser || (beats7 && a.includes('--momentos') ? beats7.flatMap((b) => [b.at + 0.2, Math.min(b.end - 0.1, b.at + Math.max(0.9, b.dur * 0.5)), b.end - 0.1]) : beats7 ? beats7.map((b) => b.tm) : [0, ...pl.slice(1).map((x) => Math.min(x.end - 0.1, Math.max(x.kw + 0.7, (x.at + x.end) / 2))), dur - 0.05]);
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
