// portada.js — FRAME 0 + PORTADA que paran el dedo (pachopower, tanda 3, frente 4). Puro y determinista.
//
// Idea central: en Shorts/Reels/TikTok el «thumbnail» que decide el deslizar es el FRAME 0 (el feed reproduce
// solo). Por eso el frame 0 no es un póster aparte: es la primera imagen del video, su texto es el
// SUBTÍTULO del gancho en grande (ronald-caja gancho: una sola capa, verbatim) y la promesa = el gancho hablado
// por construcción. La portada de la cuadrícula del perfil (IG/FB) es ese mismo frame, verificado dentro del
// recorte 4:5 que muestran los feeds.
//
//   textoGancho(gancho, clave) → el texto del frame 0: PREFIJO verbatim de la línea 1 hasta la anomalía (+ su unidad):
//                             «Late unas 100.000 veces diarias tu corazón…» → «LATE UNAS 100.000 VECES». Es el bloque de
//                             subtítulo del frame 0 (chunks 1+2 juntos): sigue siendo una sola capa y verbatim.
//   planFrame0(spec)        → texto (líneas, tamaño, palabra clave), caja de texto y dónde va cada elemento
//   variantesFrame0(spec)   → 2–3 planes con COMPOSICIÓN distinta (escala / reacción / dato) y el mismo texto
//   checkFrame0(plan, spec) → vetos estáticos [{nivel, msg}] (verbatim, máx. palabras, tamaño, UI, tapar, spoiler)
//   medirFrame0(px...)      → vetos por PÍXELES del fotograma real (contraste WCAG, foco, alto en miniatura)
//   dibujarTextoFrame0(g, plan, a) → el texto en estilo ronald-caja (en producción: drawCaption(…, {gancho:true}))
//
// spec = { gancho: 'texto verbatim de la línea 1', clave: '100.000', objeto: {id, palabra}, payoff: ['nadie', ...],
//          composicion: 'escala'|'reaccion'|'dato', medir: (txt, size) → px (canvas measureText; hay estimador) }
import { UI_ZONES, overlapArea } from './caption-zone.js';

export const F0 = {
  maxPalabras: 6,          // el texto del frame 0 se lee en < 1 s: ≤ 6 palabras
  claveHasta: 4,           // regla del guion (linter L01): la anomalía en las 4 primeras palabras
  maxLineas: 3,
  sizeMax: 150, sizeMin: 96, // 96 px a 1080 → ~23 px de mayúscula en la cuadrícula del perfil (1/3): legible en celular
  maxW: 800, cx: 470,      // mismo ancho y centro que los subtítulos (borde derecho ≤ 870: nunca el rail de botones)
  top: 300,                // debajo del buscador (220) y dentro del recorte 4:5 del feed (y ≥ 285)
  interlinea: 1.06,
  contrasteMin: 4.5,       // WCAG AA texto grande ya pide 3; pedimos 4,5 porque el feed comprime y achica
  focoMin: 0.5,            // ≥ 50 % de la energía de bordes dentro de texto + protagonista + objeto
};
// recortes de la portada en los feeds (y en px de 1080×1920): la composición importante vive dentro de 4:5
export const RECORTES = { '4:5': { x: 0, y: 285, w: 1080, h: 1350 }, '3:4': { x: 0, y: 240, w: 1080, h: 1440 }, '1:1': { x: 0, y: 420, w: 1080, h: 1080 } };

// composiciones: dónde viven héroe y objeto (cajas de 1080×1920) y qué escala tiene cada uno. Rotan entre videos.
export const COMPOSICIONES = {
  // el objeto anómalo GIGANTE y el héroe chico mirándolo: escala = asombro
  escala: { objeto: { cx: 640, cy: 1200, r: 290 }, heroe: { x: 200, y: 1560, s: 0.5 }, actua: 'asombro', textoClave: 1.0, textoHasta: 800 },
  // el héroe en primer plano REACCIONA (la emoción vende la promesa), objeto mediano al lado
  reaccion: { objeto: { cx: 800, cy: 1080, r: 160 }, heroe: { x: 360, y: 1700, s: 0.85 }, actua: 'asombro', textoClave: 1.0, textoHasta: 880 },
  // el DATO es el héroe visual: la palabra clave gigante dentro del mismo subtítulo, objeto + héroe medianos abajo
  dato: { objeto: { cx: 730, cy: 1260, r: 185 }, heroe: { x: 260, y: 1600, s: 0.6 }, actua: 'curiosidad', textoClave: 1.7, textoHasta: 1000 },
};
export const ALTO_HEROE = 960;   // px de la cabeza (con pelo y manos a la cabeza) sobre los pies, a escala 1 (figura.js PROP)

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w.%\s-]/g, ' ').replace(/\s+/g, ' ').trim();
const pals = (s) => String(s || '').trim().split(/\s+/).filter(Boolean);
/** prefijo verbatim de la línea 1 que termina en la palabra clave (+ su unidad si la clave es una cifra: «100.000 VECES»). */
export function textoGancho(gancho, clave, { extra = null } = {}) {
  const ws = pals(String(gancho || '').replace(/[.…]+$/, '')), i = ws.findIndex((w) => norm(w) === norm(clave));
  if (i < 0) return null;
  if (extra == null) extra = /\d/.test(clave) ? 1 : 0;   // la «unidad» solo acompaña a una cifra (100.000 VECES); una palabra va sola
  return ws.slice(0, Math.min(ws.length, i + 1 + extra, F0.maxPalabras)).join(' ');
}
export const medirEstimado = (txt, size) => txt.length * size * 0.56;   // Anton/Inter 900 condensado ~0,52–0,6 em

/** parte el texto en ≤ maxLineas líneas equilibradas con el tamaño más grande que entra en maxW. */
export function partirTexto(texto, { medir = medirEstimado, clave = null, claveK = 1, altoMax = Infinity } = {}) {
  const ws = pals(texto.toUpperCase()), ck = clave ? norm(clave) : null;
  const ancho = (linea, size) => linea.reduce((a, w, i) => a + medir(w + (i ? ' ' : ''), size * (ck && norm(w) === ck ? claveK : 1)), 0);
  for (let size = F0.sizeMax; size >= F0.sizeMin; size -= 2) {
    for (let n = 1; n <= F0.maxLineas; n++) {
      const lineas = equilibrar(ws, n, (l) => ancho(l, size));
      if (!lineas || !lineas.every((l) => ancho(l, size) <= F0.maxW)) continue;
      if (altoCaja(lineas.length, size, ck && ws.some((w) => norm(w) === ck) ? claveK : 1) > altoMax) continue;
      return { lineas: lineas.map((l) => l.join(' ')), size };
    }
  }
  return null;
}
export const altoCaja = (n, size, claveK = 1) => n * size * F0.interlinea + 56 + (claveK > 1 ? size * (claveK - 1) * F0.interlinea : 0);
// reparto de palabras en n líneas que minimiza la línea más ancha (n ≤ 3, palabras ≤ 8: fuerza bruta exacta)
function equilibrar(ws, n, ancho) {
  if (ws.length < n) return null;
  let mejor = null, mejorW = Infinity;
  const rec = (i, k, acc) => {
    if (k === n - 1) { const l = [...acc, ws.slice(i)], w = Math.max(...l.map(ancho)); if (w < mejorW) { mejorW = w; mejor = l; } return; }
    for (let j = i + 1; j <= ws.length - (n - k - 1); j++) rec(j, k + 1, [...acc, ws.slice(i, j)]);
  };
  rec(0, 0, []); return mejor;
}

export function planFrame0(spec) {
  const comp = COMPOSICIONES[spec.composicion || 'escala']; if (!comp) throw new Error('frame0: composición desconocida ' + spec.composicion);
  const texto = (spec.texto || textoGancho(spec.gancho, spec.clave, { extra: spec.extra }) || String(spec.gancho || '')).replace(/[.…,;:]+$/, '').trim();
  const partido = partirTexto(texto, { medir: spec.medir || medirEstimado, clave: spec.clave, claveK: comp.textoClave, altoMax: comp.textoHasta - F0.top });
  const plan = { composicion: spec.composicion || 'escala', texto, clave: spec.clave || null, claveK: comp.textoClave, comp, ok: !!partido };
  if (!partido) return { ...plan, lineas: [], size: 0, caja: null };
  const tieneClave = spec.clave && pals(texto).some((w) => norm(w) === norm(spec.clave));
  const caja = { x: F0.cx - F0.maxW / 2 - 20, y: F0.top, w: F0.maxW + 40, h: altoCaja(partido.lineas.length, partido.size, tieneClave ? comp.textoClave : 1) };
  const o = comp.objeto, h = comp.heroe;
  const ar = o.arriba ?? 1.25, objeto = { x: o.cx - o.r, y: o.cy - o.r * ar, w: o.r * 2, h: o.r * (1 + ar) };   // arriba: tallos/arterias/antenas sobre el cuerpo
  const heroe = { x: h.x - 240 * h.s, y: h.y - ALTO_HEROE * h.s, w: 480 * h.s, h: ALTO_HEROE * h.s };   // cuerpo entero con brazos (figura.js PROP)
  return { ...plan, lineas: partido.lineas, size: partido.size, caja, cajas: { objeto, heroe } };
}

export function variantesFrame0(spec, composiciones = ['escala', 'reaccion', 'dato']) {
  return composiciones.map((c) => planFrame0({ ...spec, composicion: c })).filter((p) => p.ok && !checkFrame0(p, spec).some((x) => x.nivel === 'FAIL'));
}

/** vetos que no necesitan píxeles. Fail-closed: lo que no se puede comprobar es FAIL. */
export function checkFrame0(plan, spec) {
  const out = [], f = (nivel, msg) => out.push({ nivel, msg });
  const ws = pals(plan.texto);
  if (!ws.length) { f('FAIL', 'frame 0 sin texto de gancho'); return out; }
  if (ws.length > F0.maxPalabras) f('FAIL', `gancho de ${ws.length} palabras en frame 0 (máx. ${F0.maxPalabras}): reescribir el gancho, no achicar la letra`);
  // promesa = gancho: el texto es un PREFIJO verbatim de la línea 1 hablada (mismo orden, mismas palabras) con la anomalía
  const g = norm(String(spec.gancho || '').replace(/[.…]+$/, '')).split(' '), tx = norm(plan.texto).split(' ');
  if (!tx.every((w, i) => g[i] === w)) f('FAIL', 'el texto del frame 0 no es un prefijo verbatim de la línea 1 hablada (promesa ≠ gancho)');
  if (!spec.clave) f('FAIL', 'sin palabra clave declarada (la anomalía que vende el gancho)');
  else if (!tx.includes(norm(spec.clave))) f('FAIL', `la palabra clave «${spec.clave}» no está en el texto del frame 0`);
  else if (g.indexOf(norm(spec.clave)) >= F0.claveHasta) f('FAIL', `la anomalía «${spec.clave}» llega en la palabra ${g.indexOf(norm(spec.clave)) + 1} (máx. ${F0.claveHasta}): reescribir el gancho`);
  if (!spec.objeto?.palabra || !norm(spec.gancho).split(' ').includes(norm(spec.objeto.palabra))) f('FAIL', 'el objeto que se ve en frame 0 no se nombra en el gancho (lo que se ve ≠ lo que se dice)');
  for (const p of spec.payoff || []) if (norm(plan.texto).split(' ').includes(norm(p))) f('FAIL', `spoiler: «${p}» es del payoff y aparece en frame 0`);
  if (!plan.ok) { f('FAIL', `el gancho no entra en ${F0.maxLineas} líneas a ≥ ${F0.sizeMin} px`); return out; }
  // geometría: texto fuera de UI, sin tapar héroe ni objeto, todo dentro del recorte 4:5 del feed
  for (const z of UI_ZONES) if (overlapArea(plan.caja, z) > 0) f('FAIL', `el texto del frame 0 invade ${z.id}`);
  for (const [k, b] of Object.entries(plan.cajas)) {
    const sol = overlapArea(plan.caja, b); if (sol > 0) f('FAIL', `el texto tapa ${k} (${Math.round(sol)} px²)`);
  }
  const r = RECORTES['4:5'];
  const dentro = (b) => b.y >= r.y - 1 && b.y + b.h <= r.y + r.h + 1;
  if (!dentro(plan.caja)) f('FAIL', 'el texto sale del recorte 4:5 (la portada en la cuadrícula lo corta)');
  const ob = plan.cajas.objeto; if (!dentro(ob)) f('ALERTA', 'el objeto sale del recorte 4:5 de la portada');
  if (plan.size < 110) f('ALERTA', `texto a ${plan.size} px: legible pero chico en la cuadrícula; acortar el gancho`);
  return out;
}

// ------------------------------------------------------------------------------------------
// MEDICIÓN por píxeles (corre en el banco o en el pipeline sobre el fotograma 0 renderizado)
// ------------------------------------------------------------------------------------------
const lum = (r, g, b) => { const c = [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const mediana = (a) => { if (!a.length) return NaN; const s = Float64Array.from(a).sort(); return s[s.length >> 1]; };

/** frame: RGBA (Uint8ClampedArray) W×H del fotograma 0 final; glifos: RGBA de SOLO los glifos (blanco sobre negro),
 *  mismo tamaño. cajas: {texto, heroe, objeto} en px de 1080×1920. Devuelve medidas + vetos. */
export function medirFrame0(frame, glifos, W, H, cajas) {
  const k = W / 1080, out = { medidas: {}, vetos: [] }, f = (nivel, msg) => out.vetos.push({ nivel, msg });
  // 1) contraste: luminancia de los glifos contra su anillo inmediato (lo que el ojo usa para leer)
  const esG = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) esG[i] = glifos[i * 4] > 128 ? 1 : 0;
  const R = Math.max(2, Math.round(6 * k)), Lg = [], La = [];
  for (let y = R; y < H - R; y += 2) for (let x = R; x < W - R; x += 2) {
    const i = y * W + x, p = i * 4;
    if (esG[i]) { Lg.push(lum(frame[p], frame[p + 1], frame[p + 2])); continue; }
    let cerca = false; for (let d = -R; d <= R && !cerca; d += R) for (let e = -R; e <= R; e += R) if (esG[(y + d) * W + x + e]) { cerca = true; break; }
    if (cerca) La.push(lum(frame[p], frame[p + 1], frame[p + 2]));
  }
  const lg = mediana(Lg), la = mediana(La), cr = (Math.max(lg, la) + 0.05) / (Math.min(lg, la) + 0.05);
  out.medidas.contraste = +cr.toFixed(2);
  if (!(cr >= F0.contrasteMin)) f('FAIL', `contraste del texto ${cr.toFixed(1)}:1 (< ${F0.contrasteMin}:1)`);
  // 2) alto real de la letra en la cuadrícula del perfil (≈ 1/3): filas con glifo en la primera línea
  let y0 = -1, y1 = -1; for (let y = 0; y < H; y++) { let fila = 0; for (let x = 0; x < W; x += 2) fila += esG[y * W + x]; if (fila > 2) { if (y0 < 0) y0 = y; y1 = y; } else if (y0 >= 0 && y - y1 > 6 * k) break; }
  const altoMini = y0 < 0 ? 0 : ((y1 - y0 + 1) / k) / 3;
  out.medidas.alto_letra_cuadricula_px = +altoMini.toFixed(1);
  if (altoMini < 20) f('FAIL', `la letra mide ${altoMini.toFixed(0)} px en la cuadrícula (< 20 px)`);
  // 3) foco: fracción de la energía de bordes (Sobel en luminancia, 1/4 de resolución) dentro de texto+héroe+objeto
  const s = 4, w = Math.floor(W / s), h = Math.floor(H / s), L = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = ((y * s) * W + x * s) * 4; L[y * w + x] = 0.299 * frame[p] + 0.587 * frame[p + 1] + 0.114 * frame[p + 2]; }
  const dentro = (x, y) => Object.values(cajas).some((b) => b && x >= b.x * k && x < (b.x + b.w) * k && y >= b.y * k && y < (b.y + b.h) * k);
  let tot = 0, foco = 0;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x, gx = L[i + 1 - w] + 2 * L[i + 1] + L[i + 1 + w] - L[i - 1 - w] - 2 * L[i - 1] - L[i - 1 + w];
    const gy = L[i + w - 1] + 2 * L[i + w] + L[i + w + 1] - L[i - w - 1] - 2 * L[i - w] - L[i - w + 1], e = Math.hypot(gx, gy);
    tot += e; if (dentro(x * s, y * s)) foco += e;
  }
  out.medidas.foco = +(foco / Math.max(tot, 1)).toFixed(3);
  if (out.medidas.foco < F0.focoMin) f('ALERTA', `frame 0 recargado: solo ${(out.medidas.foco * 100).toFixed(0)} % del detalle está en texto/protagonista/objeto`);
  // 4) pantalla viva: varianza de luminancia (un frame 0 plano/negro no para a nadie)
  let m = 0, v = 0; for (let i = 0; i < L.length; i++) m += L[i]; m /= L.length; for (let i = 0; i < L.length; i++) v += (L[i] - m) ** 2;
  out.medidas.desv_luminancia = +Math.sqrt(v / L.length).toFixed(1);
  if (out.medidas.desv_luminancia < 18) f('FAIL', 'frame 0 casi plano (sin figura ni contraste)');
  return out;
}

// ------------------------------------------------------------------------------------------
// DIBUJO del texto (estilo ronald-caja: pill semitransparente + palabra clave dorada + subrayado marcador)
// ------------------------------------------------------------------------------------------
export function dibujarTextoFrame0(g, plan, a = 1, { soloGlifos = false, fuente = (sz) => `900 ${sz}px Anton, Inter`, tinta = '#FFFFFF', oro = '#FFD43B', pill = 'rgba(17,22,34,0.74)' } = {}) {
  if (!plan.ok || a <= 0) return;
  g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle';
  const ck = plan.clave ? norm(plan.clave) : null, lh = plan.size * F0.interlinea;
  if (!soloGlifos) { g.fillStyle = pill; rrect(g, plan.caja.x, plan.caja.y, plan.caja.w, plan.caja.h, 44); g.fill(); }
  let y = plan.caja.y + 28;
  for (const linea of plan.lineas) {
    const ws = linea.split(' '), tieneClave = ws.some((w) => norm(w) === ck), sz = (w) => plan.size * (norm(w) === ck ? plan.claveK : 1);
    const hl = tieneClave ? lh * plan.claveK : lh; y += hl / 2;
    const ancho = ws.map((w, i) => { g.font = fuente(sz(w)); return g.measureText(w + (i < ws.length - 1 ? ' ' : '')).width; });
    let x = F0.cx - ancho.reduce((s, v) => s + v, 0) / 2;
    ws.forEach((w, i) => {
      g.font = fuente(sz(w)); const wx = x + g.measureText(w).width / 2, esC = norm(w) === ck;
      if (esC && !soloGlifos) { g.fillStyle = 'rgba(255,212,59,0.35)'; g.fillRect(x - 6, y + sz(w) * 0.22, g.measureText(w).width + 12, sz(w) * 0.16); }   // marcador
      if (!soloGlifos) { g.strokeStyle = '#1B2230'; g.lineWidth = sz(w) * 0.16; g.lineJoin = 'round'; g.strokeText(w, wx, y); }   // firma base: contorno tinta
      g.fillStyle = soloGlifos ? '#FFFFFF' : esC ? oro : tinta; g.fillText(w, wx, y); x += ancho[i];
    });
    y += hl / 2;
  }
  g.restore();
}
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
