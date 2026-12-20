#!/usr/bin/env node
// nacer7.mjs (tanda 7c.3) — del guion con `ve` al módulo de escenas v7: escribe render/escenas-<escenas>.js (o escenas-<id>7.js) con un beat por grupo de `ve`, pieza, lugar y composición por defecto según `que`.
//   node cuentas/render/nacer7.mjs guion.json [--fuerza] [--timing build/<id>/timing.json]
// Necesita los tiempos (preparar.mjs ... --voz-guia o --voz): los beats se cortan donde cae cada palabra `en` (mínimo 0,85 s por beat, máximo 3 por frase, 1 etiqueta y 1 pieza con texto por beat).
// Los `ve` de una frase que caen en el mismo beat entran en relevo en el mismo hueco (cada pieza sale cuando entra la siguiente: `fin`). Pistas que lee de `ve.nota`: «odómetro», «×N», «a→b», «libro», «sello X», «cartel … X», «rayo».
// El último beat repite el primero (costura; con `vuelve: "L01"` en el `ve` de la última frase). Las tomas que `cuentas.mjs reparto` marca 3D nacen en 2D con `// toma3d pendiente`.
// No pisa un módulo escrito a mano: solo reescribe el que lleva la marca «GENERADO por nacer7» (o con --fuerza).
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), a = process.argv.slice(2), gi = a.find((x) => x.endsWith('.json') && !a[a.indexOf(x) - 1]?.startsWith('--timing'));
if (!gi) { console.log('uso: nacer7.mjs guion.json [--fuerza] [--timing timing.json]'); process.exit(1); }
const G = JSON.parse(fs.readFileSync(gi, 'utf8')), ID = G.id, tf = a.includes('--timing') ? a[a.indexOf('--timing') + 1] : path.join(HERE, 'build', ID, 'timing.json');
if (G.contrato !== 've') { console.error('[nacer7] el guion no declara contrato "ve"'); process.exit(1); }
if (!fs.existsSync(tf)) { console.error(`[nacer7] falta ${tf}: corre antes preparar.mjs ${gi} --voz-guia`); process.exit(1); }
const TM = JSON.parse(fs.readFileSync(tf, 'utf8')), OUT = path.join(HERE, `escenas-${G.escenas ?? ID + '7'}.js`), MARCA = '// GENERADO por nacer7.mjs';
if (fs.existsSync(OUT) && !a.includes('--fuerza') && !fs.readFileSync(OUT, 'utf8').includes(MARCA)) { console.error(`[nacer7] ${OUT} existe y no es generado (escrito a mano): no lo piso; usa --fuerza`); process.exit(1); }
const LEAD = 0.12, MIN = 0.85, norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ]/g, ''), warns = [];
// ---- numerales en español → entero (hasta 9999) ----
const U = { cero: 0, un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20,
  veintiuno: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90,
  cien: 100, ciento: 100, doscientos: 200, trescientos: 300, cuatrocientos: 400, quinientos: 500, seiscientos: 600, setecientos: 700, ochocientos: 800, novecientos: 900, primero: 1, segundo: 2, tercero: 3, cuarto: 4, quinto: 5, sexto: 6, septimo: 7, octavo: 8, noveno: 9, decimo: 10 };
function entero(txt) { let tot = 0, cur = 0, ok = false; for (const w of String(txt).split(/\s+/).map(norm)) { if (w === 'y') continue; if (w === 'mil') { tot += (cur || 1) * 1000; cur = 0; ok = true; } else if (w in U) { cur += U[w]; ok = true; } else if (ok) break; } return ok ? tot + cur : null; }
// ---- tiempos por palabra de cada frase ----
const WS = (i) => TM.words.filter((w) => w.line === i), idxDe = (ws, en) => { const tk = String(en).split(/\s+/).map(norm); for (let k = 0; k + tk.length <= ws.length; k++) if (tk.every((x, j) => norm(ws[k + j].w) === x)) return k; return -1; };
// ---- piezas por defecto según `que` (rectángulos en PANTALLA; marco(encuadre) los pasa a mundo) ----
const q = (s) => JSON.stringify(s), UP = (s) => String(s).toUpperCase().replace(/[.,;:¡!¿?]/g, '').trim();
const unico = (usados, id) => { let n = id, k = 2; while (usados.has(n)) n = `${id}-${k++}`; usados.add(n); return n; };
function pistas(v, l) {
  const nota = v.nota || '', en = v.en, num = (nota.match(/(\d+)\s*→\s*(\d+)/) || [])[2] ?? (nota.match(/×\s*(\d+)(?!.*×\s*\d)/s) || [])[1] ?? (nota.match(/\b(\d+)\b/) || [])[1] ?? entero(en);
  return { nota, en, num: num != null ? +num : null, de: +((nota.match(/(\d+)\s*→/) || [])[1] ?? 0), por: /×/.test(nota), odo: /od[oó]metro/i.test(nota), rayo: /rayo|cae|golpe|lleg/i.test(`${nota} ${en}`) && v.que === 'accion',
    sello: (nota.match(/sello\s+([A-ZÁÉÍÓÚÑ]{3,})/) || [])[1], libro: /libro/i.test(nota), cartel: /cartel/i.test(nota), grande: /\b[A-ZÁÉÍÓÚÑ]{3,}\b/.exec(nota.replace(/sello\s+\S+/i, ''))?.[0], ndc: en.match(/(\S+) de cada (\S+)/) };
}
const EMO = { happy: 'alivio', determined: 'curiosidad' };
function itemDe(v, i, usados, w0o) {   // → { textoPieza, piezas: (en) => [código], lado, cum }
  const p = pistas(v, G.lines[i]), w0 = w0o ?? String(v.en).split(/\s+/)[0], emo = EMO[G.lines[i].emocion] ?? (v.que === 'accion' ? 'asombro' : 'curiosidad');
  const ac = (x, h, en) => `actor('protagonista', { piel: 'stick', x: M.x(${x}), base: M.base, h: M.h(${h}), actua: ${q(`${emo} .7 @w:${norm(w0)}`)}${en ? `, en: ${q(en)}` : ''} })`;
  const base = { que: v.que, en: v.en, p };
  const mk = (id, f, texto = false, lado = false) => ({ ...base, texto, lado, piezas: (en) => f(en ? `, en: ${q(en)}` : '', unico(usados, id)) });
  switch (v.que) {
    case 'numero': if (p.ndc) { const n = entero(p.ndc[0]) ?? 9, d = entero(p.ndc[1]) ?? 10; return mk('nDeCada', (e, id) => [`nDeCada(${q(id)}, { caja: M.suelo(130, 740, 640), n: ${n}, de: ${d}${e} })`]); }
      return mk('contador', (e, id) => [p.odo || String(p.num ?? 7).length > 1 ? `contador(${q(id)}, { caja: M.caja(110, 760, 720, 640), de: ${p.de}, a: ${p.num ?? 7}, ${p.por ? `prefijo: '×', ` : ''}${/años|anos/i.test(`${p.nota} ${p.en}`) ? `sufijo: 'AÑOS', ` : ''}odometro: ${p.odo}${e} })` : `contador(${q(id)}, { caja: M.caja(130, 760, 640, 640), a: ${p.num ?? 7}${p.por ? `, prefijo: '×'` : ''}${e} })`], true);
    case 'fecha': { const y = entero(v.en); return y && y > 999 ? mk('marquesina', (e, id) => [`marquesina(${q(id)}, { caja: M.caja(100, 860, 700, 300), texto: ${q(String(y))}${e} })`], true) : mk('calendario', (e, id) => [`calendario(${q(id)}, { caja: M.suelo(220, 600, 640), dia: ${q(String(y ?? 1))}, mes: ${q(UP(v.en).slice(0, 8))}${e} })`], true); }
    case 'objeto':
      if (p.libro) return mk('libro', (e, id) => [`libro(${q(id)}, { caja: M.suelo(50, 780, 540), principal: true${e} })`]);
      if (p.sello) return mk('sello', (e, id) => [`sello(${q(id)}, { caja: M.suelo(50, 720, 470), texto: ${q(UP(p.sello))}, principal: true${e} })`], true);
      return mk('cartel', (e, id) => [`cartel(${q(id)}, { caja: M.suelo(190, 640, 700), texto: ${q(UP(p.grande && p.cartel ? p.grande : v.en).slice(0, 14))}, principal: true${e} })`], true);
    case 'accion': return p.rayo ? { ...base, texto: false, lado: true, piezas: (en) => [ac(300, 640, en), `rayo(${q(unico(usados, 'rayo'))}, { caja: M.caja(560, 690, 300, 730)${en ? `, en: ${q(en)}` : ''} })`] } : { ...base, texto: false, lado: false, piezas: (en) => [ac(470, 640, en)] };
    case 'sujeto': return { ...base, texto: false, lado: false, piezas: (en) => [ac(470, 680, en)] };
    case 'lugar': return { ...base, texto: false, lado: false, piezas: (en) => [ac(470, 380, en)] };
    case 'comparacion': return mk('barra', (e, id) => [`barra(${q(id)}, { caja: M.suelo(170, 700, 620)${e} })`], true);
    default: throw new Error(`[nacer7] ve.que «${v.que}» sin pieza por defecto`);
  }
}
// ---- beats por frase ----
const reparto = spawnSync('node', [path.join(HERE, '..', 'cuentas.mjs'), 'reparto', gi], { encoding: 'utf8' }).stdout || '', tomas3d = new Set([...reparto.matchAll(/★ toma (L\d+)–(L\d+)/g)].flatMap((m) => G.lines.map((l) => l.id).filter((id) => id >= m[1] && id <= m[2])));
const specs = [];   // por frase: { id, beats: [{ en, items, etq, cum }] }
G.lines.forEach((l, i) => {
  const ws = WS(i), at0 = i === 0 ? 0 : TM.lines[i].start - LEAD, end0 = i < G.lines.length - 1 ? TM.lines[i + 1].start - LEAD : TM.dur, usados = new Set(), ve = l.ve || [];
  const T = (en) => { const k = idxDe(ws, en); if (k < 0) throw new Error(`[nacer7] ${l.id}: «${en}» no está en el texto`); return { k, t: ws[k].s }; };
  const items = ve.filter((v) => v.que !== 'etiqueta').map((v) => ({ v, ...T(v.en) })).sort((x, y) => x.k - y.k), etqs = ve.filter((v) => v.que === 'etiqueta').map((v) => ({ v, ...T(v.en) })).sort((x, y) => x.k - y.k);
  if (!items.length) items.push({ v: { que: 'lugar', en: ws[0].w }, k: 0, t: ws[0].s });   // solo etiquetas: un beat de lugar para que haya escena
  const clon = ve.find((v) => v.vuelve);
  const beats = [];
  for (const it of items) {
    const cur = beats[beats.length - 1], item = { ...itemDe(it.v, i, usados), t: it.t, v: it.v }, etq = etqs.find((e) => e.k === it.k);
    const at = (b) => (b ? b.at : at0), nuevo = it.t - LEAD;
    const choca = cur && ((cur.items.some((x) => x.texto) && item.texto) || (cur.etq && etq));
    if (cur && choca && beats.length < 3 && nuevo - cur.at >= MIN && end0 - nuevo >= MIN) beats.push({ at: nuevo, en: it.v.en, items: [item], etq: etq ?? null });
    else if (cur) { if (choca) { warns.push(`${l.id}: «${it.v.en}» no cabe en otro beat (≥ ${MIN} s): entra sin pieza propia`); item.sinPieza = true; } cur.items.push(item); if (etq && !cur.etq) cur.etq = etq; }
    else beats.push({ at: at0, en: null, items: [item], etq: etq ?? null });
    void at;
  }
  for (const e of etqs) if (!beats.some((b) => b.etq === e) && !items.some((x) => x.k === e.k)) { const b = beats.findLast((x) => x.at <= e.t) ?? beats[0]; if (b.etq) warns.push(`${l.id}: etiqueta «${e.v.texto}» sobra (ya hay una en el beat)`); else b.etq = e; }
  for (const e of etqs) if (!beats.some((b) => b.etq === e) && items.some((x) => x.k === e.k)) { const b = beats.findLast((x) => x.at <= e.t) ?? beats[0]; if (b.etq) warns.push(`${l.id}: etiqueta «${e.v.texto}» no cabe (ya hay una en el beat): queda sin dibujar`); else b.etq = e; }
  beats.forEach((b, k) => { b.end = k < beats.length - 1 ? beats[k + 1].at : end0; });
  specs.push({ id: l.id, i, beats, clon: clon?.vuelve ?? null, toma3d: tomas3d.has(l.id) });
});
// ---- lugar, encuadre y transición por beat ----
const ENC = { primero: 'primer-plano', medio: 'medio', detalle: 'detalle', lejano: 'general', aereo: 'aereo' }, ENC_Q = { numero: 'primer-plano', fecha: 'primer-plano', objeto: 'detalle', accion: 'medio', sujeto: 'medio', lugar: 'aereo', comparacion: 'medio' }, CICLO = ['medio', 'detalle', 'primer-plano', 'aereo', 'monumental', 'general'];
const GL = G.lugares || null, LUGS = GL ? Object.keys(GL) : ['bosque', 'pradera', 'cielo', 'estudio', 'fogata', 'interior'], HINT = [[/fogata/i, 'fogata'], [/aéreo|nube|cielo/i, 'cielo'], [/bosque|árbol|parque/i, 'bosque'], [/campo|pradera|inmensa/i, 'pradera'], [/estudio/i, 'estudio'], [/interior|dentro/i, 'interior']];
const todos = specs.flatMap((s) => s.beats.map((b, k) => ({ s, b, k })));
todos.forEach((x, j) => { const it = x.b.items[0], v = it.v; x.enc = (v.volumen ? 'monumental' : ENC[v.plano]) ?? ENC_Q[v.que]; x.dura = !!(GL && G.lines[x.s.i].lugar); x.lug = GL ? (G.lines[x.s.i].lugar ?? null) : HINT.find(([r]) => r.test(v.nota || ''))?.[1] ?? null; if (j === 0 && x.enc === 'general') x.enc = 'medio'; });
todos.forEach((x, j) => { if (j >= 2 && todos[j - 1].enc === x.enc && todos[j - 2].enc === x.enc) x.enc = CICLO.find((c) => c !== x.enc && c !== todos[j - 1].enc && c !== todos[j + 1]?.enc); });
todos.forEach((x, j) => { const prev = todos[j - 1]?.lug; x.lug = x.lug && (x.lug !== prev || x.dura) ? x.lug : LUGS.find((l, n) => l !== prev && l !== x.lug && n >= j % LUGS.length) ?? LUGS.find((l) => l !== prev); if (x.lug === prev && !x.dura) x.lug = LUGS.find((l) => l !== prev); });
const PAT = ['barrido', 'corte', 'objeto', 'empuje', 'corte', 'color', 'objeto', 'corte'];
todos.forEach((x, j) => { x.trans = j ? PAT[(j - 1) % PAT.length] : undefined; if (x.trans === 'color' && (x.lug === 'fogata' || todos[j - 1].lug === 'fogata')) x.trans = 'barrido'; });
// ---- costura: el último beat es el primero ----
const ult = todos[todos.length - 1], prim = todos[0], sp = specs[specs.length - 1];
ult.lug = prim.lug; ult.enc = prim.enc; if (!GL && todos[todos.length - 2].lug === ult.lug) todos[todos.length - 2].lug = LUGS.find((l) => l !== ult.lug && l !== todos[todos.length - 3]?.lug);
// ---- código ----
const hora = (l) => (l === 'pradera' ? "{ hora: 'tarde' }" : '');
const usadosL = [...new Set(todos.map((x) => x.lug))];
const cod = (x, esUlt) => {
  const { b, s } = x, usados = new Set(), l1 = WS(0), lN = WS(s.i), veN = G.lines[s.i].ve;
  const its = esUlt ? specs[0].beats[0].items : b.items, lado = its.some((t) => t.lado);
  // el último beat repite el primero: sus ítems (los de L01) se reparten sobre las palabras de la última frase, en la misma proporción
  const ens = its.map((it, n) => (n === 0 ? null : esUlt ? lN[Math.min(lN.length - 1, Math.max(1, Math.round((idxDe(l1, it.v.en) / Math.max(1, l1.length - 1)) * (lN.length - 1))))].w : it.v.en));
  const w0 = esUlt ? String((veN.find((v) => v.que !== 'etiqueta') || veN[0]).en).split(/\s+/)[0] : undefined;
  const gen = its.map((it, n) => (it.sinPieza ? [] : (esUlt ? itemDe(it.v, specs[0].i, usados, w0) : it).piezas(ens[n]).map((c) => ({ c, id: (c.match(/^\w+\(["']([^"']+)["']/) || [])[1] }))));
  const out = [];   // una pieza sigue mientras el ítem siguiente la repite (el actor); si reaparece tras un hueco, es otra instancia (id con sufijo)
  gen.forEach((ps, n) => ps.forEach(({ c, id }) => { const o = out.find((y) => y.base === id && y.last === n - 1); if (o) { o.last = n; return; } const k = out.filter((y) => y.base === id).length; out.push({ base: id, id: k ? `${id}-${k + 1}` : id, c: k ? c.replace(id, `${id}-${k + 1}`) : c, last: n }); }));
  out.forEach((o) => { if (its[o.last + 1]) o.c = o.c.replace(/ \}\)$/, `, fin: ${q(ens[o.last + 1])} })`); if (o.c.startsWith('actor(')) o.c = o.c.replace(/M\.x\(\d+\)/, `M.x(${lado ? 300 : 470})`); });
  const cumple = (esUlt ? veN.filter((v) => v.que !== 'etiqueta') : its.map((t) => t.v)).map((v) => `{ que: ${q(v.que)}, en: ${q(v.en)} }`);
  const et = esUlt ? veN.find((v) => v.que === 'etiqueta') : b.etq?.v;
  return `  [${q(x.lug)}, ${q(x.enc)}, ${x.trans ? q(x.trans) : 'undefined'}, ${b.en && !esUlt ? q(b.en) : 'undefined'}, (M) => ({ piezas: [${out.map((o) => o.c).join(', ')}], cumple: [${cumple.join(', ')}]${et ? `, etiqueta: etiqueta(${q(et.texto)}, { en: ${q(et.en)} })` : ''} })]`;
};
const filas = specs.map((s) => {
  const xs = todos.filter((x) => x.s === s), esUltLinea = s === sp, cl = esUltLinea && s.clon;
  const bs = xs.map((x, k) => { if (esUltLinea && k === xs.length - 1) return cod(x, true); return cod(x, false); });
  return `${s.toma3d ? '// toma3d pendiente: el reparto la marca 3D (7f); aquí nace en 2D\n' : ''}L(${q(s.id)},\n${bs.join(',\n')});`;
});
// la última frase se reconstruye sobre el primer beat: si lleva `vuelve`, sus `ve` se cumplen con las piezas del primero; si no, igual (costura)
const src = `${MARCA} desde ${path.relative(path.join(HERE, '..'), gi)} — NO es video final: es el punto de partida de 7d. Rehacer: node cuentas/render/nacer7.mjs ${path.relative(path.join(HERE, '..'), gi)} --fuerza
// ${todos.length} beats, ${usadosL.length} lugares. ${warns.length ? 'Avisos: ' + warns.join(' | ') : 'Sin avisos.'}
import { lugar } from './core/v7/lugares.js';
import { marco } from './core/v7/composicion.js';
import { actor } from './core/v7/reparto.js';
import { contador, marquesina, calendario, termometro, barra, nDeCada, sello, cartel, libro, rayo, etiqueta } from './core/v7/piezas.js';

const LUG = { ${usadosL.map((l) => `${q(l)}: lugar(${q(GL ? GL[l][0] : l)}${GL ? (GL[l][1] ? ', ' + JSON.stringify(GL[l][1]) : '') : hora(l) ? ', ' + hora(l) : ''})`).join(', ')} };
const planos = {};
const L = (id, ...bs) => { planos[id] = { beats: bs.map(([lugarId, encuadre, trans, en, f]) => { const M = marco(encuadre), r = f(M); return { lugar: lugarId, encuadre, trans, en, foco: M.foco, ...r }; }) }; };
${filas.join('\n')}
export default { piel: ${q(G.piel ?? 'stick')}, fx: { grain: 0.07, tint: true, vignette: 0.26 }, mundo: { v: 7 }, lugares: LUG, planos };
`;
fs.writeFileSync(OUT, src);
console.log(`[nacer7] ${path.relative(process.cwd(), OUT)}: ${todos.length} beats, lugares [${usadosL}], tomas 3D marcadas: ${[...tomas3d].join(',') || 'ninguna'}${warns.length ? '\n  AVISOS: ' + warns.join('\n  ') : ''}`);
