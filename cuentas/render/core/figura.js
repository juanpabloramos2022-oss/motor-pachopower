// figura.js — Musepower · personajes y props con más vida y mejor dibujo (tanda 2, 2026-12-18).
// UN esqueleto (esqueleto()) y DOS pieles: heroeInsideOut() y heroeStick(). Misma pose → dos estilos:
// esa es la prueba de transferencia (cambiar de tema/estilo sin parches de escena).
// Qué cambia frente al kit del piloto:
//   · peso real: la anticipación/aterrizaje bajan la CADERA y las piernas se doblan por IK con los pies
//     clavados al suelo (antes: squash del dibujo entero). El transform del cuerpo nunca recibe pulsos.
//   · manos con pose (abierta, señala, puño, agarra) que llegan EXACTAS al objetivo (IK 2 huesos).
//   · mirada en cadena (ojos → cabeza → torso), párpado continuo (no binario), cejas con intención.
//   · movimiento secundario: pelo y corbata siguen con retraso a la cabeza/torso (pose(t − lag)).
//   · volumen: sombreado de dos tonos según la luz de escena + borde de luz; costillas en sprite.
// Costo: el cuerpo es vectorial (≈25 paths); costillas/props pesados se pre-renderizan una vez.
import { ctx, C, TAU, clamp, lerp, rnd } from './lib.js';
import { talkMouth } from './fx.js';
import { EASE, pulseAt } from './motion.js';
import { abrirBloque, cerrarBloque, cajaEsqueleto, OCULTAR, PRUEBA } from './identidad.js';
import { person } from './kit-stick.js';   // piel Stick del CANAL: kit.js de producción del video 3, sin cambios

// =============================================================================================
// 0 · utilidades
// =============================================================================================
const _spr = new Map();
export function sprite(key, w, h, drawFn) {
  let c = _spr.get(key); if (c) return c;
  c = document.createElement('canvas'); c.width = w; c.height = h; drawFn(c.getContext('2d'), w, h); _spr.set(key, c); return c;
}
/** IK 2 huesos: hombro (sx,sy) → objetivo; bend ±1 elige el lado del codo. */
export function ik2(sx, sy, tx, ty, l1, l2, bend = 1) {
  const dx = tx - sx, dy = ty - sy, dist = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.01);
  const base = Math.atan2(dy, dx), cosA = (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist);
  const a1 = base - bend * Math.acos(clamp(cosA, -1, 1));
  const ex = sx + Math.cos(a1) * l1, ey = sy + Math.sin(a1) * l1;
  const hx = sx + Math.cos(base) * dist, hy = sy + Math.sin(base) * dist;
  return { ex, ey, hx, hy, a2: Math.atan2(hy - ey, hx - ex) };
}
/** cápsula cónica (miembro): círculos r1 y r2 unidos por tangentes aproximadas. */
function tube(g, x1, y1, r1, x2, y2, r2) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  g.beginPath(); g.arc(x1, y1, r1, a + Math.PI / 2, a - Math.PI / 2); g.arc(x2, y2, r2, a - Math.PI / 2, a + Math.PI / 2); g.closePath();
}
const hexRGB = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgba = (h, a) => { const [r, g, b] = hexRGB(h); return `rgba(${r},${g},${b},${clamp(a)})`; };
const shade = (h, k) => { const [r, g, b] = hexRGB(h), f = (v) => Math.round(clamp(k < 0 ? v * (1 + k) : v + (255 - v) * k, 0, 255)); return `rgb(${f(r)},${f(g)},${f(b)})`; };
export { rgba, shade };

// =============================================================================================
// 1 · pose y esqueleto (coordenadas locales: origen en el suelo entre los pies, y negativa hacia arriba)
// =============================================================================================
export const PROP = { pie: 24, muslo: 172, canilla: 160, torso: 292, hombro: 112, cadera: 50, cuello: 34, cabeza: 104, brazo: 150, antebrazo: 140, mano: 52 };

/** pose de reposo viva: respiración lenta, cambio de peso lento, micro-asentimiento al hablar.
 *  NADA aquí recibe el pulso de un elemento (regla anti-pulso): solo el tiempo del propio héroe. */
export function poseBase(t, o = {}) {
  return {
    hipDrop: 0, lift: 0,
    sway: Math.sin(t * 0.62 + (o.seed || 0)) * 7,                 // peso de un pie al otro (~10 s de ciclo)
    lean: Math.sin(t * 0.47 + 1.3) * 0.012,
    breath: Math.sin(t * 1.5),                                     // la respiración de siempre (≈4 s)
    headRot: 0, headTilt: Math.sin(t * 0.9) * 0.025, headDY: 0,
    gaze: null, look: [0, 0],
    armL: { modo: 'reposo' }, armR: { modo: 'reposo' }, handL: 'abierta', handR: 'abierta',
    feet: [-58, 58], talk: 0, lid: 0.12, brow: 0, smile: 0.25, ...o,
  };
}
/** Une todo: pose → articulaciones en coords de MUNDO. x,y = punto de apoyo (suelo), s = escala. */
export function esqueleto(x, y, s, p) {
  const P = PROP, L = (lx, ly) => [x + lx * s, y + ly * s], W2L = (wx, wy) => [(wx - x) / s, (wy - y) / s];
  const lift = p.lift || 0, drop = p.hipDrop || 0;
  const ankY = -P.pie - lift;
  const hipY = -(P.pie + P.muslo + P.canilla) * 0.997 + drop - lift, hx = p.sway || 0;
  const lean = p.lean || 0;
  const breathUp = (p.breath || 0) * 3.2;
  const shY = hipY - P.torso - breathUp, shX = hx + Math.sin(lean) * P.torso;
  const hom = p.hombros || 0;                                     // actuación: hombros arriba (+) / caídos (−), solo la línea de hombros
  const J = { s, lean, hip: L(hx, hipY), neck: L(shX, shY - 6), sh: [L(shX - P.hombro, shY + 14 - hom), L(shX + P.hombro, shY + 14 - hom)] };
  // piernas: pies clavados, rodillas por IK (dobla hacia afuera)
  J.legs = [0, 1].map((k) => {
    const sd = k ? 1 : -1, hp = [hx + sd * P.cadera, hipY], ft = [p.feet[k], ankY - (p.pieAlto?.[k] || 0)];   // pieAlto: un pie en el aire (patada, paso)
    const r = ik2(hp[0], hp[1], ft[0], ft[1], P.muslo, P.canilla, sd);   // rodilla hacia afuera
    return { hip: L(...hp), knee: L(r.ex, r.ey), ankle: L(r.hx, r.hy), sd };
  });
  // cabeza
  const hr = p.headRot || 0, tilt = (p.headTilt || 0) + lean * 0.6;
  J.head = { c: L(shX + Math.sin(tilt) * 40, shY - P.cuello - P.cabeza + (p.headDY || 0)), rot: hr, tilt, r: P.cabeza * s };
  // brazos: objetivo de mano en mundo (modo 'apunta' / 'agarra') o pose (reposo, cadera, saluda, boca)
  J.arms = [0, 1].map((k) => {
    const sd = k ? 1 : -1, sh = [shX + sd * P.hombro, shY + 14 - hom], A = k ? p.armR : p.armL;
    let tgt;
    if (A.target) {
      const [tx, ty] = W2L(A.target[0], A.target[1]), dx = tx - sh[0], dy = ty - sh[1], d = Math.hypot(dx, dy) || 1;
      const reach = Math.min(d - P.mano * 0.9 - (A.stop || 0) / s, (P.brazo + P.antebrazo) * 0.97);   // stop: se detiene ANTES del objeto
      tgt = [sh[0] + dx / d * reach, sh[1] + dy / d * reach];
      if (A.p != null) { const rest = Array.isArray(A.de) ? W2L(A.de[0], A.de[1]) : modoMano(A.de || 'reposo', sh, sd, shX, shY, p, A); tgt = [lerp(rest[0], tgt[0], A.p), lerp(rest[1], tgt[1], A.p)]; }
    } else {
      tgt = modoMano(A.modo, sh, sd, shX, shY, p, A);
      if (A.p != null) { const de = Array.isArray(A.de) ? W2L(A.de[0], A.de[1]) : modoMano(A.de || 'reposo', sh, sd, shX, shY, p, A); tgt = [lerp(de[0], tgt[0], A.p), lerp(de[1], tgt[1], A.p)]; }   // actuación: mezcla de modo a modo
    }
    const bend = A.target ? (k ? -1 : 1) : (CODO_ADENTRO.has(A.modo) ? -sd : sd);   // pecho: codo abajo y la mano cruza al centro   // señalando: codo ABAJO (nada de «ala de pollo»); en reposo: hacia afuera
    let r = ik2(sh[0], sh[1], tgt[0], tgt[1], P.brazo, P.antebrazo, bend);
    if (!A.target) {   // tanda 4: el codo SIEMPRE hacia afuera del cuerpo (si se voltea adentro, el brazo cruza la cara)
      const r2 = ik2(sh[0], sh[1], tgt[0], tgt[1], P.brazo, P.antebrazo, -bend);
      const mejor = CODO_ABAJO.has(ALIAS_MANO[A.modo] || A.modo) ? r2.ey > r.ey + 0.5 : (r2.ex - shX) * sd > (r.ex - shX) * sd + 0.5;   // defensa/abiertas/pecho: codo abajo (manos arriba sin «pose de músculo»; mano al pecho sin subir el codo al cuello)
      if (mejor) r = r2;
    }
    let ang = r.a2; if (A.target) { const [tx, ty] = W2L(A.target[0], A.target[1]); ang = Math.atan2(ty - r.hy, tx - r.hx); }
    return { sh: L(...sh), el: L(r.ex, r.ey), wr: L(r.hx, r.hy), ang, sd, mano: k ? p.handR : p.handL };
  });
  J.chest = L(shX - 50, shY + 112);   // donde vive el órgano (Inside Out)
  return J;
}
function restHand(sh, sd, p) { return [sh[0] + sd * (22 + Math.sin((p.t || 0) * 0.8 + sd) * 4), sh[1] + 268]; }
/** objetivo de la mano por MODO (coords locales). Los modos nuevos son los gestos del director de actuación
 *  (actuacion.js). Regla de lectura (tanda 4): ningún gesto de emoción cruza la cara ni el cuello; las manos
 *  quedan FUERA de la silueta de la cabeza para que se lean en miniatura y en Stick (brazos de tinta finos).
 *    defensa  (susto)    palmas afuera a la altura del hombro, a los lados del pecho
 *    abiertas (asombro)  brazos abiertos y un poco arriba, palmas abiertas («¡wow!»)
 *    suelta   (alivio)   brazos caídos y separados del cuerpo, hombros abajo («uf»)
 *    muestra (A.abre = media distancia entre manos) · pecho (alivio Inside Out) · barbilla (piensa)
 *    arriba (celebra) · encoge (palmas arriba) · aparta (palma afuera)
 *  'cabeza' y 'cubre' quedan como alias viejos de 'abiertas' y 'defensa' (los guiones viejos no se rompen). */
const CODO_ADENTRO = new Set(['pecho']), CODO_ABAJO = new Set(['defensa', 'abiertas', 'pecho']);
export const MODOS_MANO = ['reposo', 'cadera', 'saluda', 'boca', 'defensa', 'abiertas', 'suelta', 'muestra', 'pecho', 'barbilla', 'arriba', 'encoge', 'aparta'];
export const ALIAS_MANO = { cabeza: 'abiertas', cubre: 'defensa' };
/** gestos que SÍ llevan la mano a la cara a propósito (el veto de pose los deja pasar) */
export const MANO_A_LA_CARA = new Set(['boca', 'barbilla']);
function modoMano(modo, sh, sd, shX, shY, p, A = {}) {
  switch (ALIAS_MANO[modo] || modo) {
    case 'cadera': return [sh[0] + sd * 60, sh[1] + 230];
    case 'saluda': return [sh[0] + sd * 120, sh[1] - 200 + Math.sin((p.t || 0) * 9) * 16];
    case 'boca': return [shX + sd * 26, shY - 105];
    case 'defensa': return [shX + sd * 205, shY - 25];
    case 'abiertas': return [shX + sd * 285, shY - 120];
    case 'suelta': return [shX + sd * 150, shY + 228];
    case 'muestra': return [shX + sd * clamp(A.abre ?? 95, 30, 230), shY + 95];
    case 'pecho': return [shX - sd * 12, shY + 96];
    case 'barbilla': return [shX + sd * 46, shY + 18];   // muñeca bajo el mentón: el antebrazo sube y los nudillos tocan la barbilla
    case 'arriba': return [shX + sd * 185, shY - 245];
    case 'encoge': return [shX + sd * 165, shY + 140];
    case 'aparta': return [shX + sd * 175, shY + 10];    // palma afuera: «aléjalo de mí»
    default: return restHand(sh, sd, p);
  }
}

/** mirada en cadena: ojos llegan primero, cabeza +90 ms, torso +200 ms (solapamiento de acción).
 *  targetFn(t) → [x,y] mundo o null. eye = centro de ojos en mundo. Devuelve deltas para la pose. */
export function cadenaMirada(t, targetFn, eye) {
  const dir = (tt) => { const g = targetFn(Math.max(0, tt)); if (!g) return [0, 0]; const dx = g[0] - eye[0], dy = g[1] - eye[1], L = Math.hypot(dx, dy) || 1; return [dx / L, dy / L]; };
  const sm = (tt, lag) => { let a = 0, b = 0; for (let k = 0; k < 4; k++) { const d = dir(tt - lag - k * 0.03); a += d[0]; b += d[1]; } return [a / 4, b / 4]; };
  const e = sm(t, 0), h = sm(t, 0.09), b = sm(t, 0.2);
  return { look: e, headRot: h[0] * 0.24, headDY: h[1] * 8, headTilt: h[0] * 0.04, lean: b[0] * 0.035 };
}

// =============================================================================================
// 2 · manos (coords locales: origen en la muñeca, +x hacia los dedos). Silueta legible en celular.
// =============================================================================================
function mano(g, modo, sc, piel = C.skin, borde = C.ink) {
  g.save(); g.scale(sc, sc); g.fillStyle = piel; g.strokeStyle = borde; g.lineWidth = 5; g.lineJoin = 'round';
  const dedo = (x, y, a, l, w) => { g.save(); g.translate(x, y); g.rotate(a); tube(g, 0, 0, w, l, 0, w * 0.86); g.fill(); g.stroke(); g.restore(); };
  if (modo === 'señala') {
    dedo(28, -8, -0.05, 58, 11);                                   // índice largo: la silueta lo dice todo
    g.beginPath(); g.ellipse(18, 6, 34, 27, 0, 0, TAU); g.fill(); g.stroke();
    for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(38, 4 + i * 12, 10, 8, 0, 0, TAU); g.fill(); g.stroke(); }
    dedo(10, -16, -0.75, 30, 10);                                  // pulgar arriba
  } else if (modo === 'puño') {
    g.beginPath(); g.roundRect(-4, -26, 54, 52, 18); g.fill(); g.stroke();
    for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(48, -19 + i * 13, 9, 7.5, 0, 0, TAU); g.fill(); g.stroke(); }
    dedo(8, 14, -0.15, 34, 10);
  } else if (modo === 'agarra') {
    g.beginPath(); g.ellipse(16, 0, 30, 26, 0, 0, TAU); g.fill(); g.stroke();
    for (let i = 0; i < 4; i++) { g.save(); g.translate(30, -18 + i * 12); g.rotate(0.9); tube(g, 0, 0, 9, 30, 0, 8); g.fill(); g.stroke(); g.restore(); }
    dedo(12, -18, -0.5, 30, 10);
  } else { // abierta
    g.beginPath(); g.ellipse(18, 0, 30, 27, 0, 0, TAU); g.fill(); g.stroke();
    for (let i = 0; i < 4; i++) dedo(36, -18 + i * 12, (i - 1.5) * 0.16, 34 - Math.abs(i - 1.2) * 4, 8.5);
    dedo(10, -20, -1.0, 28, 9.5);
  }
  g.restore();
}

// =============================================================================================
// 3 · piel Inside Out (rayos X): traje azul noche, huesos cian, cabeza/manos piel, corbata roja
// =============================================================================================
const IO = { traje: '#17305A', trajeSombra: '#0F2142', hueso: '#7FE3F5', zapato: '#26304A', corbata: '#E5485C' };
/** costillas + columna + pelvis en sprite (se pagan una vez; por fotograma solo drawImage). */
function costillas() {
  return sprite('io-costillas', 300, 420, (g, w) => {
    g.translate(w / 2, 20); g.lineCap = 'round';
    const pase = (lw, col) => { g.strokeStyle = col; g.lineWidth = lw;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 370); g.stroke();                                   // columna
      for (let i = 0; i < 6; i++) { const y = 40 + i * 40, rx = 112 - i * 7 - (i > 3 ? (i - 3) * 8 : 0);
        for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(sd * rx * 0.7, y - 18, sd * rx, y + 6, sd * rx * 0.86, y + 30); g.stroke(); } }
      g.beginPath(); g.moveTo(-70, 18); g.quadraticCurveTo(0, -2, 70, 18); g.stroke();                // clavículas
      g.beginPath(); g.moveTo(-86, 352); g.quadraticCurveTo(-60, 300, 0, 330); g.quadraticCurveTo(60, 300, 86, 352); g.quadraticCurveTo(0, 410, -86, 352); g.stroke(); };
    pase(22, 'rgba(127,227,245,0.22)'); pase(9, IO.hueso);
    g.fillStyle = IO.hueso; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(0, 10 + i * 42, 9, 6, 0, 0, TAU); g.fill(); }
  });
}
function torsoPath(g, J, P) {
  const [l, r] = J.sh, hip = J.hip, s = J.s, w = (P.cadera + 28) * s;
  g.beginPath();
  g.moveTo(l[0] - 18 * s, l[1] - 8 * s);
  g.quadraticCurveTo((l[0] + r[0]) / 2, l[1] - 44 * s, r[0] + 18 * s, r[1] - 8 * s);           // hombros redondos
  g.bezierCurveTo(r[0] + 30 * s, r[1] + 80 * s, hip[0] + w + 6 * s, hip[1] - 120 * s, hip[0] + w, hip[1] + 10 * s); // cintura
  g.quadraticCurveTo(hip[0], hip[1] + 40 * s, hip[0] - w, hip[1] + 10 * s);
  g.bezierCurveTo(hip[0] - w - 6 * s, hip[1] - 120 * s, l[0] - 30 * s, l[1] + 80 * s, l[0] - 18 * s, l[1] - 8 * s);
  g.closePath();
}
/**
 * Héroe Inside Out. poseFn(t) → pose (poseBase + lo que la escena quiera). Se evalúa en t y en t−lag
 * para el movimiento secundario (pelo, corbata) sin estado.
 * o: { luz:{x,y,color} (lado de la luz), organo:(x,y,s)=>void (dibuja el órgano: SU pulso va allí),
 *      xray: true, mirada: targetFn }
 */
export function heroeInsideOut(t, x, y, s, poseFn, o = {}) {
  const P = PROP, p = poseFn(t); p.t = t;
  if (o.mirada) { const eye = [x, y - (P.pie + P.muslo + P.canilla + P.torso + P.cuello + P.cabeza) * s]; const m = cadenaMirada(t, o.mirada, eye);
    p.look = m.look; p.headRot = (p.headRot || 0) + m.headRot; p.headDY = (p.headDY || 0) + m.headDY; p.headTilt += m.headTilt; p.lean += m.lean; }
  const J = esqueleto(x, y, s, p);
  // identidad (tanda 4): la piel se anuncia al registro; con OCULTAR.heroe solo queda el órgano (es el dato, no el héroe)
  if (OCULTAR.heroe) { if (o.organo) o.organo(J.chest[0], J.chest[1], s); return J; }
  const BLOQ = abrirBloque('heroe', { piel: 'insideOut' });
  // secundario: diferencia de la pose con su propio pasado (determinista)
  const pp = poseFn(t - 0.11), lagRot = ((p.headRot || 0) - (pp.headRot || 0)), lagLift = (p.lift || 0) - (pp.lift || 0), lagDrop = (p.hipDrop || 0) - (pp.hipDrop || 0);
  const lx = o.luz ? Math.sign(o.luz.x - x) || 1 : 1;                 // lado de la luz (+1 derecha)
  const g = ctx;
  // sombra de contacto que sabe del salto (los pies dejan el suelo)
  const sh = 1 - clamp((p.lift || 0) / 260) * 0.5;
  g.save(); g.translate(x + ((p.sway || 0) * 0.4 - lx * 26) * s, y + 4 * s); g.scale(1, 0.2);
  const grd = g.createRadialGradient(0, 0, 0, 0, 0, 190 * s * sh); grd.addColorStop(0, 'rgba(20,16,12,0.36)'); grd.addColorStop(1, 'rgba(20,16,12,0)');
  g.fillStyle = grd; g.beginPath(); g.arc(0, 0, 190 * s * sh, 0, TAU); g.fill(); g.restore();
  // piernas + zapatos
  for (const lg of J.legs) {
    g.fillStyle = IO.traje; tube(g, lg.hip[0], lg.hip[1], 34 * s, lg.knee[0], lg.knee[1], 28 * s); g.fill();
    tube(g, lg.knee[0], lg.knee[1], 28 * s, lg.ankle[0], lg.ankle[1], 22 * s); g.fill();
    g.strokeStyle = IO.hueso; g.lineWidth = 8 * s; g.lineCap = 'round';
    g.beginPath(); g.moveTo(lg.hip[0], lg.hip[1] + 20 * s); g.lineTo(lg.knee[0], lg.knee[1]); g.lineTo(lg.ankle[0], lg.ankle[1] - 6 * s); g.stroke();
    g.fillStyle = IO.hueso; g.beginPath(); g.arc(lg.knee[0], lg.knee[1], 10 * s, 0, TAU); g.fill();
    g.fillStyle = IO.zapato; g.beginPath(); g.ellipse(lg.ankle[0] + lg.sd * 16 * s, lg.ankle[1] + 12 * s, 44 * s, 20 * s, lg.sd * 0.12, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.ellipse(lg.ankle[0] + lg.sd * 22 * s, lg.ankle[1] + 4 * s, 22 * s, 6 * s, lg.sd * 0.12, 0, TAU); g.fill();
  }
  // torso con volumen de dos tonos (lado opuesto a la luz más oscuro) + borde de luz
  torsoPath(g, J, P); g.fillStyle = IO.traje; g.fill();
  g.save(); torsoPath(g, J, P); g.clip();
  g.fillStyle = IO.trajeSombra; g.beginPath(); g.ellipse(J.hip[0] - lx * 150 * s, (J.sh[0][1] + J.hip[1]) / 2, 110 * s, 300 * s, 0, 0, TAU); g.fill();
  // costillas (sprite) siguen al torso con su inclinación y respiración
  const cs = costillas(), ccx = (J.sh[0][0] + J.sh[1][0]) / 2, ccy = J.sh[0][1] - 10 * s;
  g.save(); g.translate(ccx, ccy); g.rotate(J.lean); g.scale(s * 0.98, s * (0.95 + 0.012 * (p.breath || 0))); g.drawImage(cs, -cs.width / 2, 0); g.restore();
  g.restore();
  if (o.organo) { const ob = abrirBloque('prop', { id: 'organo' }); o.organo(J.chest[0], J.chest[1], s); cerrarBloque(ob); }
  g.save(); torsoPath(g, J, P); g.strokeStyle = rgba(o.luz?.color || '#BFE3FF', 0.55); g.lineWidth = 7 * s; g.clip();
  const rimg = g.createLinearGradient(J.hip[0] - lx * 200 * s, 0, J.hip[0] + lx * 200 * s, 0); rimg.addColorStop(0, rgba(o.luz?.color || '#BFE3FF', 0)); rimg.addColorStop(0.7, rgba(o.luz?.color || '#BFE3FF', 0)); rimg.addColorStop(1, rgba(o.luz?.color || '#BFE3FF', 0.75));
  g.strokeStyle = rimg; g.lineWidth = 16 * s; torsoPath(g, J, P); g.stroke(); g.restore();
  // cuello + cuello de camisa + corbata con follow-through (péndulo desde la inclinación y el salto)
  const nk = J.neck; g.fillStyle = C.skin; g.beginPath(); g.roundRect(nk[0] - 24 * s, nk[1] - 40 * s, 48 * s, 52 * s, 12 * s); g.fill();
  g.fillStyle = '#FFFFFF'; g.beginPath(); g.moveTo(nk[0] - 40 * s, nk[1] - 2 * s); g.lineTo(nk[0], nk[1] + 26 * s); g.lineTo(nk[0] + 40 * s, nk[1] - 2 * s); g.lineTo(nk[0] + 26 * s, nk[1] - 14 * s); g.lineTo(nk[0], nk[1] + 4 * s); g.lineTo(nk[0] - 26 * s, nk[1] - 14 * s); g.closePath(); g.fill();
  const swing = clamp(-lagLift * 0.004 + lagDrop * 0.003 - (J.lean * 2.2) + Math.sin(t * 1.5 + 0.7) * 0.03, -0.5, 0.5);
  g.save(); g.translate(nk[0], nk[1] + 18 * s); g.rotate(swing); g.fillStyle = IO.corbata;
  g.beginPath(); g.moveTo(-11 * s, 0); g.lineTo(11 * s, 0); g.lineTo(17 * s, 92 * s); g.lineTo(0, 116 * s); g.lineTo(-17 * s, 92 * s); g.closePath(); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.18)'; g.beginPath(); g.moveTo(0, 6 * s); g.lineTo(17 * s, 92 * s); g.lineTo(0, 116 * s); g.closePath(); g.fill(); g.restore();
  // brazos (después del torso: la mano que señala cruza por delante)
  for (const A of J.arms) {
    g.fillStyle = IO.traje; tube(g, A.sh[0], A.sh[1], 30 * s, A.el[0], A.el[1], 25 * s); g.fill();
    tube(g, A.el[0], A.el[1], 25 * s, A.wr[0], A.wr[1], 19 * s); g.fill();
    g.strokeStyle = IO.hueso; g.lineWidth = 7 * s; g.lineCap = 'round';
    g.beginPath(); g.moveTo(A.sh[0], A.sh[1] + 6 * s); g.lineTo(A.el[0], A.el[1]); g.lineTo(A.wr[0], A.wr[1]); g.stroke();
    g.fillStyle = IO.hueso; g.beginPath(); g.arc(A.el[0], A.el[1], 9 * s, 0, TAU); g.fill();
    g.save(); g.translate(A.wr[0], A.wr[1]); g.rotate(A.ang); if (A.sd < 0 && Math.cos(A.ang) < 0) g.scale(1, -1);
    mano(g, A.mano, s * 1.08); g.restore();
  }
  cabezaIO(g, J, p, s, lx, lagRot, lagLift, t);
  cerrarBloque(BLOQ, { caja: cajaEsqueleto(J) });
  return J;
}
function cabezaIO(g, J, p, s, lx, lagRot, lagLift, t) {
  const { c, rot, tilt } = J.head, R = PROP.cabeza * s, fx = Math.sin(rot) * 0.42; // giro 3/4 falso: rasgos se corren
  g.save(); g.translate(c[0], c[1]); g.rotate(tilt);
  // orejas (se corren al revés que la cara)
  g.fillStyle = C.skin;
  for (const sd of [-1, 1]) { g.beginPath(); g.ellipse((sd * 0.98 - fx * 0.35) * R, 0.08 * R, 0.17 * R, 0.25 * R, 0, 0, TAU); g.fill();
    g.fillStyle = shade(C.skin, -0.12); g.beginPath(); g.ellipse((sd * 0.98 - fx * 0.35) * R, 0.08 * R, 0.08 * R, 0.14 * R, 0, 0, TAU); g.fill(); g.fillStyle = C.skin; }
  // cara: más ancha en pómulos, mentón suave
  const face = () => { g.beginPath(); g.moveTo(0, -1.02 * R); g.bezierCurveTo(0.62 * R, -1.02 * R, 0.98 * R, -0.62 * R, 0.96 * R, 0.02 * R);
    g.bezierCurveTo(0.94 * R, 0.62 * R, 0.52 * R, 0.98 * R, 0, 0.98 * R); g.bezierCurveTo(-0.52 * R, 0.98 * R, -0.94 * R, 0.62 * R, -0.96 * R, 0.02 * R);
    g.bezierCurveTo(-0.98 * R, -0.62 * R, -0.62 * R, -1.02 * R, 0, -1.02 * R); g.closePath(); };
  face(); g.fillStyle = C.skin; g.fill();
  g.save(); face(); g.clip(); g.fillStyle = rgba('#B9785A', 0.22); g.beginPath(); g.ellipse(-lx * 0.9 * R, 0.1 * R, 0.55 * R, 1.2 * R, 0, 0, TAU); g.fill(); g.restore();
  // mejillas
  g.fillStyle = 'rgba(255,120,120,0.22)'; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse((sd * 0.5 + fx) * R, 0.36 * R, 0.17 * R, 0.1 * R, 0, 0, TAU); g.fill(); }
  // ojos: esclerótica, iris, pupila que sigue la mirada, brillo; párpado continuo
  const blink = parpadeo(t, p.blinkSeed || 0, p.saccades || []), lid = clamp(Math.max(p.lid || 0, blink));
  for (const sd of [-1, 1]) {
    const ex = (sd * 0.38 + fx) * R, ey = -0.08 * R, rx = 0.17 * R * (1 - Math.abs(fx) * 0.25 * (sd * Math.sign(fx) < 0 ? 1 : -0.2)), ry = 0.21 * R * clamp(p.ojo ?? 1, 0.6, 1.35);
    g.save(); g.beginPath(); g.ellipse(ex, ey, rx, ry, 0, 0, TAU); g.fillStyle = '#FFFFFF'; g.fill(); g.clip();
    const px = ex + clamp(p.look[0], -1, 1) * rx * 0.48, py = ey + clamp(p.look[1], -1, 1) * ry * 0.4;
    g.fillStyle = '#5B3A24'; g.beginPath(); g.arc(px, py, ry * 0.62, 0, TAU); g.fill();
    g.fillStyle = '#111'; g.beginPath(); g.arc(px, py, ry * 0.34 * clamp(p.pupila ?? 1, 0.45, 1.6), 0, TAU); g.fill();
    g.fillStyle = '#FFF'; g.beginPath(); g.arc(px - ry * 0.18, py - ry * 0.22, ry * 0.15, 0, TAU); g.fill();
    // párpado superior que baja (no "ojo cerrado" de golpe): forma de piel desde arriba
    if (lid > 0.02) { g.fillStyle = shade(C.skin, -0.05); g.fillRect(ex - rx - 2, ey - ry - 2, rx * 2 + 4, (ry * 2 + 4) * lid); g.strokeStyle = C.ink; g.lineWidth = 4.5 * s;
      g.beginPath(); g.moveTo(ex - rx, ey - ry + (ry * 2) * lid); g.lineTo(ex + rx, ey - ry + (ry * 2) * lid); g.stroke(); }
    g.restore();
    g.strokeStyle = C.ink; g.lineWidth = 4 * s; g.beginPath(); g.ellipse(ex, ey, rx, ry, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
    // ceja: sube con brow, se inclina hacia adentro con preocupación (brow<0)
    const by = ey - ry - 0.15 * R - (p.brow || 0) * 0.13 * R - sd * (p.cejaAsim || 0) * 0.07 * R, inner = (p.brow || 0) < 0 ? -(p.brow) * 0.1 * R : 0;
    g.strokeStyle = C.hair; g.lineWidth = 11 * s; g.lineCap = 'round';
    g.beginPath(); g.moveTo(ex - sd * rx * 1.05, by + inner); g.quadraticCurveTo(ex, by - 0.06 * R, ex + sd * rx * 1.05, by + 0.02 * R); g.stroke();
  }
  // nariz
  g.strokeStyle = shade(C.skin, -0.22); g.lineWidth = 5 * s; g.lineCap = 'round';
  g.beginPath(); g.moveTo((0.02 + fx * 1.15) * R, 0.1 * R); g.quadraticCurveTo((0.1 + fx * 1.2) * R, 0.24 * R, (-0.03 + fx * 1.15) * R, 0.27 * R); g.stroke();
  talkMouth((fx * 1.05) * R, 0.52 * R, Math.max(p.talk || 0, p.bocaO || 0), s * 0.95, p.smile ?? 0.25);
  // pelo: casco + mechones con retraso (follow-through del giro y del salto)
  const hairLag = clamp(-lagRot * 2.2 - lagLift * 0.0025, -0.45, 0.45);
  g.fillStyle = C.hair;
  g.beginPath(); g.moveTo(-0.99 * R, -0.05 * R); g.bezierCurveTo(-1.08 * R, -0.95 * R, -0.45 * R, -1.22 * R, 0.1 * R, -1.18 * R);
  g.bezierCurveTo(0.75 * R, -1.15 * R, 1.08 * R, -0.8 * R, 0.99 * R, -0.05 * R); g.bezierCurveTo(0.9 * R, -0.45 * R, 0.62 * R, -0.62 * R, (0.2 + fx) * R, -0.66 * R);
  g.bezierCurveTo(-0.2 * R, -0.7 * R, -0.85 * R, -0.5 * R, -0.99 * R, -0.05 * R); g.closePath(); g.fill();
  for (let i = 0; i < 4; i++) {                                        // mechones: cada uno con su retraso
    const bx = (-0.55 + i * 0.32 + fx * 0.6) * R, by = -0.98 * R + Math.abs(i - 1.5) * 0.05 * R, ang = -0.5 + i * 0.24 + hairLag * (1 + i * 0.25);
    g.save(); g.translate(bx, by); g.rotate(ang); g.beginPath(); g.moveTo(-0.16 * R, 0.08 * R); g.quadraticCurveTo(-0.05 * R, -0.34 * R, 0.24 * R, -0.3 * R);
    g.quadraticCurveTo(0.06 * R, -0.12 * R, 0.16 * R, 0.1 * R); g.closePath(); g.fill(); g.restore();
  }
  g.fillStyle = 'rgba(255,255,255,0.16)'; g.beginPath(); g.ellipse((0.3 * lx) * R, -0.92 * R, 0.32 * R, 0.08 * R, lx * 0.3, 0, TAU); g.fill();
  g.restore();
}
/** párpado continuo 0..1: intervalos irregulares 2,2-5,2 s + parpadeo en cada cambio de mirada. */
const _bl = new Map();
export function parpadeo(t, seed = 0, saccades = []) {
  let list = _bl.get(seed);
  if (!list) { list = []; let x = 0.9 + rnd(seed * 9.1) * 1.4, k = 0; while (x < 400) { list.push(x); x += 2.2 + rnd(seed * 5.3 + k * 1.91) * 3.0; k++; } _bl.set(seed, list); }
  const one = (b) => { const u = (t - b) / 0.16; return u < 0 || u > 1 ? 0 : (u < 0.4 ? EASE.outCubic(u / 0.4) : 1 - EASE.inOutSine((u - 0.4) / 0.6)); };
  let v = 0; for (const b of list) { if (b > t + 0.01) break; v = Math.max(v, one(b)); }
  for (const sc of saccades) v = Math.max(v, one(sc + 0.02) * 0.9);
  return v;
}

// =============================================================================================
// 4 · piel Stick Story: el MISMO esqueleto, trazo de tinta con grosor variable
// =============================================================================================
/**
 * HÉROE STICK DEL CANAL (tanda 4). Dibuja con person() de kit-stick.js —el kit.js de producción del video 3
 * (Anticitera), byte a byte—: cabeza de tinta, ojos y boca blancos, trazo negro uniforme. Este adaptador solo
 * traduce la pose del director de actuación (esqueleto + IK) a los parámetros de person(): ángulos de brazos y
 * piernas, mood, mirada, parpadeo e inclinación. No dibuja nada propio.
 * o: { mirada, dir (1 mira a la derecha), glow, h (alto en px; por defecto 692·s = 540 a s 0,78 como el video 3) }
 * Accesorios (o.cap de person) NO se pasan: cambian la silueta y requieren aprobación de Pablo.
 */
export function heroeStick(t, x, y, s, poseFn, o = {}) {
  const P = PROP, p = poseFn(t); p.t = t;
  if (o.mirada) { const eye = [x, y - (P.pie + P.muslo + P.canilla + P.torso + P.cuello + P.cabeza) * s]; const m = cadenaMirada(t, o.mirada, eye);
    p.look = m.look; p.headRot = (p.headRot || 0) + m.headRot; p.headTilt += m.headTilt; p.lean += m.lean; }
  const J = esqueleto(x, y, s, p);
  if (PRUEBA.diferir && !o.__diferido) { const T = ctx.getTransform(), a = ctx.globalAlpha; PRUEBA.diferidos.push(() => { ctx.save(); ctx.setTransform(T); ctx.globalAlpha = a; heroeStick(t, x, y, s, () => p, { ...o, mirada: null, __diferido: true }); ctx.restore(); }); return J; }
  if (OCULTAR.heroe) return J;
  const d = o.dir ?? 1, h = o.h ?? 692 * s;
  const ang = (a, b) => Math.atan2((b[0] - a[0]) * d, b[1] - a[1]) * 180 / Math.PI;   // grados desde «abajo», + hacia donde mira
  const par = (a, b, c) => { const a1 = ang(a, b); return [a1, ang(b, c) - a1]; };
  const delante = d > 0 ? 1 : 0, atras = 1 - delante;
  // brazos: el gesto del director se traduce al VOCABULARIO DE ÁNGULOS de producción (person() nace los dos brazos
  // de un solo punto; copiar ángulos de un esqueleto con hombros anchos da «orejas de conejo»). Se mezcla de gesto a
  // gesto con el mismo peso A.p que usa el director. Señalar a un punto: el brazo apunta desde el hombro de person().
  const shP = [x, y - h * 0.75];
  const brazo = (k) => {
    const A = k ? p.armR : p.armL, cual = k === delante ? 'delante' : 'atras';
    if (A?.target) { const a1 = ang(shP, A.target), pr = presetStick('reposo', cual), u = clamp(A.p ?? 1, 0, 1); return [lerp(pr[0], a1, u), lerp(pr[1], 8, u)]; }
    const a = presetStick(A?.modo || 'reposo', cual), b = presetStick(typeof A?.de === 'string' ? A.de : 'reposo', cual), u = A?.p == null ? 1 : clamp(A.p, -0.2, 1.2);
    return [lerp(b[0], a[0], u), lerp(b[1], a[1], u)];
  };
  const pierna = (k) => (k === delante ? [-6, 4] : [6, 4]);   // piernas de producción (person() no se agacha: la flexión del esqueleto IO hace rombos)
  const lid = parpadeo(t, p.blinkSeed || 0, p.saccades || []);
  const B = abrirBloque('heroe', { piel: 'stick', variante: 'canal' });
  person({ x, y: y - (p.lift || 0) * s, h, dir: d, glow: o.glow,
    arms: { L: brazo(atras), R: brazo(delante) }, legs: { L: pierna(atras), R: pierna(delante) },
    look: [clamp(p.look?.[0] ?? d * 0.3, -1, 1), clamp(p.look?.[1] ?? 0, -1, 1)], mood: moodStick(p), lean: (p.lean || 0) * 57.3 * 0.6, blink: lid > 0.5 ? 1 : 0, hold: o.hold, sobre: o.sobre });
  cerrarBloque(B, { caja: { x: x - h * 0.34, y: y - h * 0.77 - h * 0.105 * 2.3, w: h * 0.68, h: h * 0.77 + h * 0.105 * 2.3 + 10 } });
  return J;
}
/** ángulos [hombro, codo] de person() por gesto, en el vocabulario de shots.js del video 3 (grados desde abajo,
 *  + hacia donde mira). 'delante' = brazo del lado al que mira; 'atras' = el otro. */
const PRESET_STICK = {
  reposo: [[10, 16], [-8, 12]], muestra: [[58, 24], [-14, 18]], aparta: [[92, 18], [-14, 18]], boca: [[18, 140], [-10, 14]],
  defensa: [[58, 6], [-58, 6]], abiertas: [[118, -14], [-118, 14]], arriba: [[136, -12], [-136, 12]], suelta: [[22, 0], [-22, 0]],
  encoge: [[48, 92], [-48, -92]], cadera: [[38, -86], [-38, 86]], pecho: [[22, 0], [-22, 0]], barbilla: [[38, -86], [-38, 86]],
  saluda: [[150, 24], [-8, 12]], cabeza: [[118, -14], [-118, 14]], cubre: [[58, 6], [-58, 6]],
};
export function presetStick(modo, cual) { const p = PRESET_STICK[modo] || PRESET_STICK.reposo; return cual === 'delante' ? p[0] : p[1]; }
/** la cara de person() tiene moods discretos (como en producción): se eligen desde los canales del director */
export function moodStick(p) {
  const brow = p.brow || 0, smile = p.smile ?? 0.25, o = p.bocaO || 0, lid = p.lid ?? 0.12;
  // (umbrales bajos: el perfil Stick lleva la cara al 60 %; la emoción del palito la cargan el cuerpo y estos moods)
  if (o >= 0.25 && brow >= 0.45) return 'scared';          // susto / asombro: ojos grandes, boca en O
  if (brow <= -0.3 && smile <= -0.3) return 'determined';  // asco / enojo
  if (brow <= -0.15) return 'worried';                     // duda
  if (lid >= 0.6) return 'sleepy';
  if (smile >= 0.4) return 'happy';                        // euforia / alivio / gancho
  return 'calm';
}

/** TRAMPA DE PRUEBA, no usar en videos: el Stick de cabeza BLANCA de las tandas 2–3 (el que Pablo rechazó). Se
 *  conserva solo para que el veto de identidad demuestre que lo caza. */
export function heroeStickCabezaBlanca(t, x, y, s, poseFn, o = {}) {
  const P = PROP, p = poseFn(t); p.t = t;
  if (o.mirada) { const eye = [x, y - (P.pie + P.muslo + P.canilla + P.torso + P.cuello + P.cabeza) * s]; const m = cadenaMirada(t, o.mirada, eye);
    p.look = m.look; p.headRot = (p.headRot || 0) + m.headRot; p.headTilt += m.headTilt; p.lean += m.lean; }
  const J = esqueleto(x, y, s, p), g = ctx, ink = o.tinta || C.ink, W0 = 20 * s;
  if (OCULTAR.heroe) return J;
  const BLOQ = abrirBloque('heroe', { piel: 'stick', accesorio: o.accesorio || null });
  g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = ink; g.fillStyle = ink;
  const limb = (a, b, c, w1, w2) => { tube(g, a[0], a[1], w1 / 2, b[0], b[1], (w1 + w2) / 4); g.fill(); tube(g, b[0], b[1], (w1 + w2) / 4, c[0], c[1], w2 / 2); g.fill(); };
  g.save(); g.translate(x, y + 4 * s); g.scale(1, 0.2); g.fillStyle = 'rgba(20,16,12,0.25)'; g.beginPath(); g.arc(0, 0, 130 * s * (1 - clamp((p.lift || 0) / 260) * 0.5), 0, TAU); g.fill(); g.restore();
  g.fillStyle = ink;
  for (const lg of J.legs) { limb(lg.hip, lg.knee, lg.ankle, W0 * 1.1, W0 * 0.8); g.beginPath(); g.ellipse(lg.ankle[0] + lg.sd * 14 * s, lg.ankle[1] + 6 * s, 26 * s, 11 * s, 0, 0, TAU); g.fill(); }
  const top = [(J.sh[0][0] + J.sh[1][0]) / 2, J.sh[0][1] - 6 * s];
  tube(g, J.hip[0], J.hip[1], W0 * 0.55, top[0], top[1], W0 * 0.65); g.fill();
  // cabeza: círculo con contorno + cara mínima que mira (sin carita flotante que cambia de expresión)
  const { c, rot, tilt } = J.head, R = P.cabeza * s * 0.82, fx = Math.sin(rot) * 0.4;
  g.save(); g.translate(c[0], c[1] + 20 * s); g.rotate(tilt);
  g.fillStyle = o.cabeza || '#FFFFFF'; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill(); g.lineWidth = 11 * s; g.stroke();
  const lid = parpadeo(t, p.blinkSeed || 0, p.saccades || []);
  g.fillStyle = ink;
  for (const sd of [-1, 1]) { const ex = (sd * 0.33 + fx) * R + p.look[0] * 8 * s, ey = -0.08 * R + p.look[1] * 6 * s;
    g.beginPath(); g.ellipse(ex, ey, 0.1 * R * clamp(p.ojo ?? 1, 0.7, 1.3), 0.13 * R * clamp(p.ojo ?? 1, 0.6, 1.35) * (1 - Math.max(lid, p.lid > 0.3 ? p.lid - 0.2 : 0) * 0.9) + 1, 0, 0, TAU); g.fill(); }
  talkMouth(fx * R, 0.38 * R, Math.max(p.talk || 0, p.bocaO || 0), s * 0.7, p.smile ?? 0.25);
  g.restore();
  // brazos DESPUÉS de la cabeza: en Stick la emoción va en el cuerpo, y un gesto a la cara (cubre, cabeza,
  // barbilla) no puede quedar escondido detrás del círculo
  g.fillStyle = ink;
  for (const A of J.arms) {
    limb(top, A.el, A.wr, W0 * 0.95, W0 * 0.7);
    g.save(); g.translate(A.wr[0], A.wr[1]); g.rotate(A.ang);
    if (A.mano === 'señala') { tube(g, 0, 0, 13 * s, 40 * s, 0, 7 * s); g.fill(); } else { g.beginPath(); g.arc(4 * s, 0, 15 * s, 0, TAU); g.fill(); }
    g.restore();
  }
  cerrarBloque(BLOQ, { caja: cajaEsqueleto(J) });
  return J;
}



// =============================================================================================
// 5 · materiales procedurales (tile pre-renderizado UNA vez; el patrón viaja pegado al objeto)
// =============================================================================================
function valueNoise(n, sx, sy, seed) {     // ruido de valor suavizado, periódico en el tile
  const gx = Math.max(2, Math.round(sx)), gy = Math.max(2, Math.round(sy)), grid = [];
  for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) grid.push(rnd(seed + i * 17.3 + j * 91.7));
  const at = (i, j) => grid[((j % gy + gy) % gy) * gx + ((i % gx + gx) % gx)], out = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const fx = x / n * gx, fy = y / n * gy, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
    out[y * n + x] = lerp(lerp(at(i, j), at(i + 1, j), su), lerp(at(i, j + 1), at(i + 1, j + 1), su), sv);
  }
  return out;
}
export function materialTile(kind, n = 256) {
  return sprite('mat-' + kind, n, n, (g) => {
    const img = g.createImageData(n, n), d = img.data;
    const o1 = valueNoise(n, kind === 'metal' ? 3 : 6, kind === 'metal' ? 64 : 6, 1), o2 = valueNoise(n, 14, kind === 'metal' ? 128 : 14, 2), o3 = valueNoise(n, 36, 36, 3);
    for (let k = 0; k < n * n; k++) {
      let v;
      if (kind === 'metal') v = 0.5 + (o1[k] - 0.5) * 0.5 + (o2[k] - 0.5) * 0.35;                 // cepillado: estirado en x
      else if (kind === 'piedra') { v = 0.5 + (o1[k] - 0.5) * 0.7 + (o2[k] - 0.5) * 0.4 + (o3[k] - 0.5) * 0.25; if (Math.abs(o2[k] - 0.5) < 0.012) v -= 0.35; }
      else if (kind === 'agua') { const x = (k % n) / n * TAU, y = Math.floor(k / n) / n * TAU; v = 0.5 + 0.5 * Math.pow(Math.abs(Math.sin(x * 3 + o1[k] * 5) * Math.sin(y * 3 + o2[k] * 5)), 0.35) - 0.25; }
      else /* piel/músculo */ v = 0.55 + (o1[k] - 0.5) * 0.35 + (o3[k] - 0.5) * 0.12;
      const c = clamp(v) * 255; d[k * 4] = d[k * 4 + 1] = d[k * 4 + 2] = c; d[k * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  });
}
/** rellena la forma con color base + textura del material pegada al objeto (setTransform del patrón). */
export function fillMaterial(g, pathFn, kind, base, { alpha = 0.35, blend = 'overlay', scale = 1, rot = 0, ox = 0, oy = 0 } = {}) {
  pathFn(); g.fillStyle = base; g.fill();
  const pat = g.createPattern(materialTile(kind), 'repeat');
  pat.setTransform(new DOMMatrix().translateSelf(ox, oy).rotateSelf(rot * 180 / Math.PI).scaleSelf(scale, scale));
  g.save(); pathFn(); g.clip(); g.globalCompositeOperation = blend; g.globalAlpha = alpha; g.fillStyle = pat; g.fillRect(-4000, -4000, 8000, 8000); g.restore();
}
/** banda especular de metal: el 80 % del "se ve metal". pos 0..1 a lo ancho; se mueve con la luz/la inclinación. */
export function brilloMetal(g, pathFn, x0, y0, x1, y1, pos, { ancho = 0.12, a = 0.85 } = {}) {
  const gr = g.createLinearGradient(x0, y0, x1, y1), p = clamp(pos, 0.02, 0.98);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(clamp(p - ancho), 'rgba(255,255,255,0)');
  gr.addColorStop(p, `rgba(255,255,255,${a})`); gr.addColorStop(clamp(p + ancho * 0.35), 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.save(); pathFn(); g.clip(); g.globalCompositeOperation = 'screen'; g.fillStyle = gr; g.fillRect(-4000, -4000, 8000, 8000); g.restore();
}

// =============================================================================================
// 6 · props con volumen (sprite horneado una vez; por fotograma: drawImage + transform)
// =============================================================================================
export function heartPath(g, s = 1) {
  g.beginPath(); g.moveTo(0, 98 * s);
  g.bezierCurveTo(-60 * s, 58 * s, -152 * s, 4 * s, -146 * s, -58 * s); g.bezierCurveTo(-140 * s, -118 * s, -72 * s, -138 * s, -30 * s, -110 * s);
  g.bezierCurveTo(-12 * s, -98 * s, -4 * s, -84 * s, 0, -70 * s); g.bezierCurveTo(4 * s, -84 * s, 12 * s, -98 * s, 30 * s, -110 * s);
  g.bezierCurveTo(72 * s, -138 * s, 140 * s, -118 * s, 146 * s, -58 * s); g.bezierCurveTo(152 * s, 4 * s, 60 * s, 58 * s, 0, 98 * s); g.closePath();
}
/** corazón con volumen, músculo, arterias arriba y especular. lado = -1 luz a la izquierda, +1 derecha. */
export function corazonSprite(lado = 1) {
  return sprite('corazon-v2-' + lado, 400, 400, (g, w, h) => {
    g.translate(w / 2, h / 2 + 22);
    // arterias (aorta + pulmonar) por detrás: lectura de "órgano" sin perder el ícono
    g.lineCap = 'round';
    g.strokeStyle = '#B92E45'; g.lineWidth = 34; g.beginPath(); g.moveTo(-22, -95); g.bezierCurveTo(-26, -160, 40, -170, 52, -128); g.stroke();
    g.strokeStyle = '#5B7FD6'; g.lineWidth = 26; g.beginPath(); g.moveTo(26, -92); g.quadraticCurveTo(34, -150, 82, -150); g.stroke();
    g.strokeStyle = '#D9465C'; g.lineWidth = 14; g.beginPath(); g.moveTo(52, -128); g.lineTo(66, -110); g.stroke();
    fillMaterial(g, () => heartPath(g, 1.0), 'piel', '#E2475D', { alpha: 0.28, scale: 1.4 });
    g.save(); heartPath(g, 1.0); g.clip();
    let gr = g.createRadialGradient(lado * 60, -60, 10, 0, 0, 190);   // lado = de dónde viene la luz gr.addColorStop(0, 'rgba(255,170,170,0.55)'); gr.addColorStop(0.5, 'rgba(255,120,130,0)'); gr.addColorStop(1, 'rgba(90,0,20,0.55)');
    g.fillStyle = gr; g.fillRect(-200, -200, 400, 400);
    g.strokeStyle = 'rgba(120,10,30,0.35)'; g.lineWidth = 7;                                     // surco interventricular
    g.beginPath(); g.moveTo(-10, -66); g.bezierCurveTo(20, -10, -8, 40, 8, 94); g.stroke();
    g.strokeStyle = 'rgba(255,200,200,0.10)'; g.lineWidth = 3;
    for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(-130 + i * 40, -80); g.quadraticCurveTo(-110 + i * 38, 0, -60 + i * 22, 90); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.ellipse(lado * 78, -70, 30, 15, lado * 0.55, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(lado * 104, -30, 9, 22, lado * 0.3, 0, TAU); g.fill();
    g.restore();
    g.strokeStyle = 'rgba(70,0,15,0.5)'; g.lineWidth = 5; heartPath(g, 1.0); g.stroke();
  });
}
/** dibuja el corazón v2. latido = 0..1 del pulso (SOLO aquí: contrae y expande con forma, no escala uniforme). */
export function corazon(x, y, s, latido = 0, lado = 1) {
  const spr = corazonSprite(lado), k = latido;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * (1 + k * 0.07), s * (1 + k * 0.1 - k * k * 0.03));
  ctx.drawImage(spr, -spr.width / 2, -spr.height / 2 - 22); ctx.restore();
}
/** puño con volumen (para "del tamaño de tu puño"): nudillos con luz, pulgar cruzado, muñeca. */
export function punoSprite() {
  return sprite('puno-v2', 420, 460, (g, w) => {
    g.translate(w / 2, 250); const piel = C.skin, sombra = shade(C.skin, -0.2), luz = shade(C.skin, 0.35);
    g.lineJoin = 'round'; g.strokeStyle = shade(C.skin, -0.45); g.lineWidth = 6;
    g.fillStyle = piel; g.beginPath(); g.roundRect(-70, 110, 140, 110, 30); g.fill(); g.stroke();                     // muñeca
    g.beginPath(); g.roundRect(-140, -60, 280, 200, 70); g.fillStyle = piel; g.fill(); g.stroke();                  // dorso
    for (let i = 0; i < 4; i++) { const x = -105 + i * 70;                                                              // nudillos
      g.beginPath(); g.ellipse(x, -70, 40, 52, 0, 0, TAU); const gr = g.createLinearGradient(x - 40, -120, x + 40, -20); gr.addColorStop(0, luz); gr.addColorStop(0.6, piel); gr.addColorStop(1, sombra);
      g.fillStyle = gr; g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.ellipse(x - 12, -96, 12, 8, -0.4, 0, TAU); g.fill(); }
    g.beginPath(); g.moveTo(-150, 40); g.bezierCurveTo(-120, -10, 10, -10, 60, 30); g.bezierCurveTo(70, 60, 30, 80, -10, 70); g.bezierCurveTo(-80, 70, -140, 90, -150, 40); g.closePath();
    g.fillStyle = shade(C.skin, 0.08); g.fill(); g.stroke();                                                                // pulgar
    g.strokeStyle = 'rgba(120,60,40,0.35)'; g.lineWidth = 4; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-70 + i * 70, -30); g.lineTo(-70 + i * 70, 0); g.stroke(); }
    const gr = g.createLinearGradient(0, -120, 0, 220); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(110,50,30,0.25)');
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = gr; g.fillRect(-210, -250, 420, 470);   // solo sobre la piel
  });
}
export function puno(x, y, s) { const sp = punoSprite(); ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.drawImage(sp, -sp.width / 2, -250); ctx.restore(); }
