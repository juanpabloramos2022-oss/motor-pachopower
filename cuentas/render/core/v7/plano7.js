// plano7.js (tanda 7b.2) — planificador del motor v7. planificar7(G, E, T) convierte el módulo de escenas v7 en una lista plana de BEATS con tiempos reales
// y valida TODO el contrato con errores nombrados `[v7/<regla>]` (se lanzan al arrancar: un beat mal declarado no renderiza).
//   E.mundo = {v: 7, grade?}; E.lugares = { id: lugar(...) }; E.planos[Lxx] = { beats: [beat, …] } (1 a 3 por frase)
//   beat = { en?: palabra de la frase donde EMPIEZA (obligatoria desde el 2.º beat), lugar, encuadre, trans (cómo ENTRA; ausente en el 1.º del video),
//            foco?: [x, y] mundo (por defecto el centro de la pieza principal), z?, cam?: [x, y, z], push?, piezas: [pieza], etiqueta?: {texto, en?}, destellos?, cumple?: [{que, en}] }
//   pieza = { id, capa: 'media'|'sujeto'|'frente', tipo, caja:{x,y,w,h} (mundo), base?, principal?, texto?, en?, fin?, cumple?, dibuja(S) }   (fin = palabra donde la pieza sale: relevo)
// Pantalla = (mundo − cam)·z + (540, 960). Retícula: subtítulo captionBox('top7'), etiqueta y 520–640, escena y 680–1530 y x 40–900.
import { lineWords } from '../timing.js';
import { luminancia } from './luz7.js';

export const ENCUADRES = ['general', 'medio', 'primer-plano', 'detalle', 'monumental', 'aereo'];
export const TRANS = ['corte', 'barrido', 'empuje', 'objeto', 'color'];
export const ZOOM = { general: 1, medio: 1.2, 'primer-plano': 1.5, detalle: 1.9, monumental: 0.85, aereo: 0.7 };
export const LIM = { beatMin: 0.8, beatMax: 4.5, medianaMax: 3.0, mismoLugarMax: 8, lugaresMin: 6, encuadresMin: 4, igualesMax: 2, corteMax: 0.6, objetoMin: 2, capasMin: 5 };
export const LEAD = 0.12;       // el beat entra 0,12 s antes de su palabra (los ojos llegan antes que el oído)
export const Y_ESCENA = 1105;   // centro de la banda de escena (y 680–1530): el foco cae aquí
export const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ]/g, '');
const err = (cod, msg) => { throw new Error(`[v7/${cod}] ${msg}`); };

/** primera palabra (o secuencia) de `ws` que coincide con `en`: devuelve la palabra inicial {w, s, e} */
export function buscarPalabra(en, ws) {
  const tk = String(en).split(/\s+/).filter(Boolean).map(norm);
  for (let k = 0; k + tk.length <= ws.length; k++) if (tk.every((x, j) => norm(ws[k + j].w) === x)) return ws[k];
  return null;
}

export function planificar7(G, E, T, { palabrasReales = false } = {}) {
  const n = G.lines.length, L = E.lugares || {}, avisos = [], B = []; let tomas3d = [];
  if (!E.mundo || E.mundo.v !== 7) err('mundo', 'E.mundo.v debe ser 7');
  if (!Object.keys(L).length) err('lugares', 'E.lugares vacío');
  for (const [id, l] of Object.entries(L)) {   // profundidad: ≥ 5 capas y una de frente (d > 1) desenfocada y horneada
    if (l.tipo === '3d') {   // 7f: el lugar 3D no lleva capas; lleva render(S), tono y luz clave (los errores de toma salen más abajo)
      if (typeof l.render !== 'function' || !l.clave || !l.tono?.dom) err('profundidad', `el lugar 3D «${id}» debe declarar render(S), clave {x,y,col} y tono.dom`);
      continue;
    }
    const capas = l.capas || [];
    if (capas.length < LIM.capasMin) err('profundidad', `el lugar «${id}» tiene ${capas.length} capas (mínimo ${LIM.capasMin})`);
    if (!capas.some((c) => c.d > 1 && c.blur > 0)) err('profundidad', `el lugar «${id}» no tiene capa de frente (d > 1) desenfocada y horneada`);
    if (!l.clave || !l.tono?.dom) err('profundidad', `el lugar «${id}» no declara clave {x,y,col} y tono.dom`);
  }
  G.lines.forEach((l, i) => {
    const pl = E.planos[l.id]; if (!pl) err('beats', `falta el plano ${l.id}`);
    if (!Array.isArray(pl.beats) || pl.beats.length < 1 || pl.beats.length > 3) err('beats', `${l.id}: una frase lleva de 1 a 3 beats (declara ${pl.beats?.length ?? 0})`);
    const at0 = i === 0 ? 0 : T.lines[i].start - LEAD, end0 = i < n - 1 ? T.lines[i + 1].start - LEAD : T.dur, ws = lineWords(i);
    pl.beats.forEach((b, k) => {
      const id = `${l.id}.${k + 1}`;
      let at = at0;
      if (k > 0) {
        if (!b.en) err('en', `${id}: desde el 2.º beat hay que declarar la palabra donde empieza (en)`);
        const w = buscarPalabra(b.en, ws); if (!w) err('en', `${id}: la palabra «${b.en}» no está en «${l.text}»`);
        at = Math.max(at0, w.s - LEAD);
      }
      const prevB = B[B.length - 1];
      if (k > 0 && at <= prevB.at + 1e-3) err('en', `${id}: empieza (${at.toFixed(2)} s) antes o junto al beat anterior`);
      if (!L[b.lugar]) err('lugar', `${id}: lugar «${b.lugar}» no declarado (declarados: ${Object.keys(L).join(', ')})`);
      if (!ENCUADRES.includes(b.encuadre)) err('encuadre', `${id}: encuadre «${b.encuadre}» no existe (${ENCUADRES.join(' | ')})`);
      if (B.length && !TRANS.includes(b.trans)) err('trans', `${id}: trans «${b.trans}» no existe (${TRANS.join(' | ')})`);
      const piezas = b.piezas || [];
      piezas.forEach((p) => { p.linea = i; });
      const tiempoDe = (en) => { if (!en) return at; const w = buscarPalabra(en, ws); if (!w) err('en', `${id}: la palabra «${en}» no está en «${l.text}»`); return Math.max(at, w.s - LEAD); };
      const tp = Object.fromEntries(piezas.map((p) => [p.id, tiempoDe(p.en)]));
      const tf = Object.fromEntries(piezas.filter((p) => p.fin).map((p) => [p.id, tiempoDe(p.fin)]));   // `fin: palabra`: la pieza sale cuando entra otra (relevo en el mismo hueco; la generan nacer7)
      const et = b.etiqueta ? { ...b.etiqueta, t: tiempoDe(b.etiqueta.en) } : null;
      const des = (b.destellos || []).map((d) => ({ ...d, t: tiempoDe(d.en) + LEAD }));   // el destello cae EN la palabra
      const prin = piezas.find((p) => p.principal) || piezas[0], foco = b.foco ?? (prin ? [prin.caja.x + prin.caja.w / 2, prin.caja.y + prin.caja.h / 2] : [540, 1100]);
      const z0 = b.z ?? ZOOM[b.encuadre], push = b.push ?? (B.length === 0 || (i === n - 1 && k === pl.beats.length - 1) ? 0 : 0.03), z1 = z0 * (1 + push);
      const cam0 = b.cam ?? [foco[0], foco[1] - (Y_ESCENA - 960) / z0, z0], cam1 = b.cam ? [b.cam[0], b.cam[1], b.cam[2] * (1 + push)] : [foco[0], foco[1] - (Y_ESCENA - 960) / z1, z1];
      B.push({ id, linea: i, lid: l.id, k, at, end: end0, lineEnd: end0, en: b.en || null, lugar: b.lugar, encuadre: b.encuadre, trans: B.length ? b.trans : null, objeto: b.objeto || null,
        cam0, cam1, push, piezas, tp, tf, etiqueta: et, destellos: des, cumple: b.cumple || [], nota: b.nota || null });
    });
  });
  B.forEach((b, j) => { b.end = j < B.length - 1 ? B[j + 1].at : T.dur; b.dur = b.end - b.at; });
  // ---- 7f: tomas 3D (un grupo de beats seguidos que comparten un mundo 3D con cámara continua) ----
  { const R3 = G.reparto3d || null, es3 = (b) => L[b.lugar].tipo === '3d', tomas = [];
    B.forEach((b, j) => { if (!es3(b)) return; const t = tomas[tomas.length - 1]; if (t && t.hasta === j - 1 && t.lugar === b.lugar) t.hasta = j; else tomas.push({ desde: j, hasta: j, lugar: b.lugar }); });
    for (const b of B) if (es3(b) && !(R3 && R3.lineas.includes(b.lid))) err('3d-sin-reparto', `${b.id}: beat 3D en una frase que el reparto no aprobó (${R3 ? 'aprobadas: ' + (R3.lineas.join(', ') || 'ninguna') : 'el guion no trae reparto3d: corre preparar.mjs'})`);
    tomas.forEach((t, k) => { const a = B[t.desde], z = B[t.hasta], dur = z.end - a.at;
      if (t.desde === 0 || t.hasta === B.length - 1) err('3d-extremo', `toma ${a.id}–${z.id}: no puede incluir el primer ni el último beat (portada y costura del bucle son 2D)`);
      if (dur < 6 || dur > 10) err('3d-duracion', `toma ${a.id}–${z.id}: dura ${dur.toFixed(2)} s (debe estar entre 6 y 10)`);
      if (a.trans === 'corte') err('3d-corte', `${a.id}: la toma 3D no puede entrar por corte seco (objeto, empuje o color)`);
      const sig = B[t.hasta + 1]; if (sig && sig.trans === 'corte') err('3d-corte', `${sig.id}: la toma 3D no puede salir por corte seco (objeto, empuje o color)`);
      for (let j = t.desde; j <= t.hasta; j++) for (const p of B[j].piezas) if (p.tipo === 'actor' && p.h && p.h / 1920 > 0.25 + 1e-9) err('3d-actor', `${B[j].id}: el actor «${p.id}» mide ${(100 * p.h / 1920).toFixed(1)} % del alto sobre un fondo 3D (máximo 25 %)`);
      if (k > 0 && a.at - B[tomas[k - 1].hasta].end < 15) err('3d-tomas', `tomas ${B[tomas[k - 1].desde].id} y ${a.id}: las separan ${(a.at - B[tomas[k - 1].hasta].end).toFixed(1)} s (mínimo 15)`);
      for (let j = t.desde; j <= t.hasta; j++) B[j].toma = { at: a.at, end: z.end, id: `${a.id}–${z.id}` }; t.s = dur; });
    if (tomas.length > 1 && R3 && tomas.reduce((x, t) => x + t.s, 0) > R3.maxS) err('3d-presupuesto', `las tomas suman ${tomas.reduce((x, t) => x + t.s, 0).toFixed(1)} s y el presupuesto es ${R3.maxS.toFixed(1)} s`);
    if (tomas.length === 1 && R3 && tomas[0].s > R3.maxS + 1e-9) err('3d-presupuesto', `la toma dura ${tomas[0].s.toFixed(1)} s y el presupuesto es ${R3.maxS.toFixed(1)} s`);
    if (tomas.length > 2) err('3d-tomas', `${tomas.length} tomas 3D (máximo 2 por video)`);
    tomas3d = tomas.map((t) => ({ desde: B[t.desde].id, hasta: B[t.hasta].id, s: +t.s.toFixed(2) })); }
  // ---- duración y ritmo ----
  B.forEach((b) => { if (b.dur < LIM.beatMin) err('beat-corto', `${b.id}: dura ${b.dur.toFixed(3)} s (mínimo ${LIM.beatMin})`); if (b.dur > LIM.beatMax) err('beat-largo', `${b.id}: dura ${b.dur.toFixed(3)} s (máximo ${LIM.beatMax})`); });
  const ds = B.map((b) => b.dur).sort((a, c) => a - c), med = ds.length % 2 ? ds[(ds.length - 1) / 2] : (ds[ds.length / 2 - 1] + ds[ds.length / 2]) / 2;
  if (med > LIM.medianaMax) err('ritmo', `la mediana de beat es ${med.toFixed(2)} s (máximo ${LIM.medianaMax}): hay que cortar más`);
  // ---- variedad ----
  const lugs = new Set(B.map((b) => b.lugar)), porMin = lugs.size / (T.dur / 60);
  if (porMin < LIM.lugaresMin) err('lugares', `${lugs.size} lugares en ${T.dur.toFixed(1)} s = ${porMin.toFixed(1)} por minuto (mínimo ${LIM.lugaresMin})`);
  for (let j = 0, run = 0; j < B.length; j++) { run = j && B[j].lugar === B[j - 1].lugar ? run + B[j].dur : B[j].dur; if (run > LIM.mismoLugarMax) err('ritmo', `${B[j].id}: ${run.toFixed(1)} s seguidos en el lugar «${B[j].lugar}» (máximo ${LIM.mismoLugarMax})`); }
  if (B[0].encuadre === 'general') err('encuadre', `${B[0].id}: el primer beat no puede ser general (arranca con algo que mirar)`);
  if (new Set(B.map((b) => b.encuadre)).size < LIM.encuadresMin) err('encuadre', `solo ${new Set(B.map((b) => b.encuadre)).size} encuadres distintos (mínimo ${LIM.encuadresMin})`);
  for (let j = LIM.igualesMax; j < B.length; j++) if (B.slice(j - LIM.igualesMax, j + 1).every((b) => b.encuadre === B[j].encuadre)) err('encuadre', `${B[j].id}: ${LIM.igualesMax + 1} beats seguidos con encuadre «${B[j].encuadre}» (máximo ${LIM.igualesMax})`);
  const ts = B.slice(1), cortes = ts.filter((b) => b.trans === 'corte').length, objetos = ts.filter((b) => b.trans === 'objeto').length;
  if (ts.length && cortes / ts.length > LIM.corteMax) err('trans', `${cortes} de ${ts.length} transiciones son corte (${Math.round(100 * cortes / ts.length)} %, máximo ${LIM.corteMax * 100} %)`);
  if (objetos < LIM.objetoMin) err('trans', `${objetos} transición(es) «objeto» (mínimo ${LIM.objetoMin} por video)`);
  B.forEach((b, j) => { if (b.trans === 'color' && b.lugar !== B[j - 1].lugar) {   // anti-destello: el velo de color (dom del lugar nuevo) no se aleja de la luminancia media de los dos lados en más de 0,25
    const a = luminancia(L[B[j - 1].lugar].tono.dom), c = luminancia(L[b.lugar].tono.dom), dif = Math.abs(c - (a + c) / 2); if (dif > 0.25) err('antidestello', `${b.id}: transición de color con luminancia ${c.toFixed(2)} contra ${a.toFixed(2)} (diferencia ${dif.toFixed(2)} > 0,25 de la media)`); } });
  // ---- texto: 1 etiqueta y 1 pieza con texto por beat ----
  B.forEach((b) => { const conTexto = b.piezas.filter((p) => p.texto).length; if (conTexto > 1) err('texto', `${b.id}: ${conTexto} piezas con texto (máximo 1 además de la etiqueta)`); });
  G.lines.forEach((l, i) => { const bs = (E.planos[l.id].beats || []); bs.forEach((b, k) => { if (Array.isArray(b.etiqueta)) err('texto', `${l.id}.${k + 1}: más de una etiqueta (máximo 1)`); }); });
  // ---- todo `ve` del guion tiene una pieza (o etiqueta, o cumple de beat) con su `que` y su `en` ----
  if (G.contrato === 've') G.lines.forEach((l, i) => {
    const cum = B.filter((b) => b.linea === i).flatMap((b) => [...b.piezas.filter((p) => p.cumple).map((p) => ({ que: p.cumple, en: p.en || b.en || '' })), ...(b.etiqueta ? [{ que: 'etiqueta', en: b.etiqueta.en || '' }] : []), ...b.cumple]);
    for (const v of l.ve || []) if (!cum.some((c) => c.que === v.que && norm(c.en) === norm(v.en))) err('ve-sin-pieza', `${l.id}: ve «${v.que}» en «${v.en}» no tiene pieza con cumple «${v.que}» y en «${v.en}»`);
  });
  // ---- costura del bucle: el último beat es el primero (lugar, encuadre y piezas) ----
  const a = B[0], z = B[B.length - 1], ids = (b) => b.piezas.map((p) => p.id).sort().join(',');
  if (a.lugar !== z.lugar || a.encuadre !== z.encuadre || ids(a) !== ids(z)) err('costura', `${z.id}: el último beat (${z.lugar}/${z.encuadre}/[${ids(z)}]) debe ser igual al primero ${a.id} (${a.lugar}/${a.encuadre}/[${ids(a)}])`);
  if (!palabrasReales) avisos.push('[v7/sin-words] REVIEW: los tiempos por palabra no son reales (voz guía o sin words.json): los beats y las piezas por palabra caen donde cae el reparto por sílabas; se re-verifican con la voz 3 real');
  return { beats: B, avisos, resumen: { tomas3d, beats: B.length, lugares: [...lugs], mediana: +med.toFixed(2), corte: `${cortes}/${ts.length}`, objeto: objetos } };
}
