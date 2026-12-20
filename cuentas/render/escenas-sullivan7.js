// escenas-sullivan7.js — Sullivan v7 (tanda 7d), ESCRITO A MANO partiendo de nacer7 (20 beats → 27 beats del guion gráfico de PLAN-V7 §7d). Todo 2D.
// Texto y wav de VOZ-3 idénticos al v6. Solo se dibuja lo que está en sullivan-siete-rayos-fuentes.md: el parque, Virginia, Guinness, 1942, 1977, 7 golpes, 35 años, 9 de cada 10.
// Los años de los golpes intermedios NO se rotulan (las fuentes solo dan 1942 y 1977). La toma L09–L10 está marcada 3D por el reparto (7f): aquí nace en 2D.
// Rehacer con nacer7 pisaría este archivo: nacer7 se niega (no lleva la marca GENERADO).
import { ctx, TAU, clamp, lerp, eo, eob, rnd } from './core/lib.js';
import { glow } from './core/fx.js';
import { lugar } from './core/v7/lugares.js';
import { marco } from './core/v7/composicion.js';
import { actor, dibujarSombrero } from './core/v7/reparto.js';
import { destello } from './core/v7/luz7.js';
import { stickPose, REPOSO } from './core/acciones.js';
import { lugar3d } from './core/v7/tres/lugares3d.js';
import { clavar } from './core/v7/tres/ancla3d.js';
import { contador, marquesina, sello, cartel, libro, rayo, nDeCada, etiqueta } from './core/v7/piezas.js';

const INK = '#1C1C22', AMARILLO = '#F6C945';
const lt = (S) => Math.max(0, S.t - (S.tPieza ?? 0));
const seg = (x, a, b) => clamp((x - a) / (b - a || 1e-6));
/** esqueleto de pieza propia: mismo contrato que piezas.js (caja en mundo, capa, cumple, en/fin, dibuja(S)) */
function P7(id, tipo, capa, o, cumple, dibuja, extra = {}) {
  const c = o.caja; if (!c) throw new Error(`[v7/pieza] «${id}» sin caja`);
  const p = { id, tipo, capa: o.capa ?? capa, caja: { ...c }, base: o.base ?? c.y + c.h, principal: !!o.principal, cumple: o.cumple ?? cumple, en: o.en, fin: o.fin, sobre: o.sobre, sinEntrada: o.sinEntrada, dibuja, ...extra };
  p.dibujar = p.dibuja; return p;
}
/** zigzag de rayo: tinta, color y núcleo blanco. u 0..1 = cuánto ha bajado. */
function bolt(x, y0, y1, seed, esc = 1, u = 1, col = '#FFF3A8') {
  const pts = [[x + (rnd(seed) - 0.5) * 60 * esc, y0]]; for (let i = 1; i < 8; i++) pts.push([x + (rnd(seed + i) - 0.5) * 130 * esc * (1 - i / 9), lerp(y0, y1, i / 8)]); pts.push([x, y1]);
  const n = Math.max(2, Math.ceil(pts.length * u));
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; glow(x, y1 - 60, 150 * esc, col, 0.45 * u);
  ctx.beginPath(); pts.slice(0, n).forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.strokeStyle = INK; ctx.lineWidth = 30 * esc; ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 16 * esc; ctx.stroke(); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 6 * esc; ctx.stroke(); ctx.restore();
}

// ───────────────────────── piezas propias (no están en la biblioteca 7c) ─────────────────────────
/** fila de n marcas (golpes). previas = encendidas desde el inicio; las demás se encienden en t0 + k·cada. caen:true → bajan desde arriba con rebote. apaga:true → empiezan encendidas y se apagan una a una (bucle: termina en chispa). */
function marcas(id, o = {}) {
  const { n = 7, previas = 0, cada = 0.2, t0 = 0.3, apaga = false, caen = false, hasta = n } = o;   // hasta = cuántas llegan a encenderse (L04: solo la 1)
  return P7(id, 'objeto', 'media', o, 'numero', function (S) {
    const c = this.caja, l = lt(S), r = Math.min(c.h * 0.46, c.w / (n * 2.3)), paso = c.w / n;
    for (let i = 0; i < n; i++) {
      const x = c.x + paso * (i + 0.5), y = c.y + c.h / 2, ti = apaga ? t0 + (n - 1 - i) * cada : (i < previas ? 0 : t0 + (i - previas) * cada);
      const on = i >= hasta ? 0 : apaga ? 1 - eo(seg(l, ti, ti + 0.25)) : (i < previas ? eob(seg(l, 0, 0.3)) : eob(seg(l, ti, ti + 0.25))), caida = caen && i >= previas ? (1 - eob(seg(l, ti - 0.35, ti))) * -150 : 0;
      ctx.save(); ctx.translate(0, caida); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.fillStyle = '#3A3347'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.stroke();
      if (on > 0.02) { glow(x, y, r * 1.0, '#FFE08A', 0.55 * on); ctx.fillStyle = AMARILLO; ctx.beginPath(); ctx.arc(x, y, r * 0.82 * on, 0, TAU); ctx.fill(); ctx.stroke(); }
      ctx.restore();
    }
    const cx = c.x + c.w + r * 1.6, cy = c.y + c.h / 2, per = S.cic ? S.cic(2) : 2;   // la chispa: el hilo del video (fotograma 0 = último fotograma)
    glow(cx, cy, 18 + 6 * Math.sin(TAU * S.t / per), '#FFF3A8', 0.9); ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(cx, cy, 6, 0, TAU); ctx.fill();
  });
}
/** n rayos que caen uno tras otro por la caja (x repartidas), cada uno deja su marca. modo 'uno' = un solo rayo (el de la costura). */
function lluvia(id, o = {}) {
  const { n = 7, cada = 0.2, xs } = o;   // xs = fracciones del ancho de la caja donde cae cada rayo (sobre Roy: a ambos lados de su cabeza, nunca sobre la cara); el último llega al fondo de la caja (el pecho)
  return P7(id, 'objeto', 'frente', o, 'numero', function (S) {
    const c = this.caja, l = lt(S);
    for (let i = 0; i < n; i++) { const t0 = 0.05 + cada * i, u = (l - t0) / 0.45; if (u < 0 || u > 1) continue; const x = xs ? c.x + c.w * xs[i % xs.length] : n === 1 ? c.x + c.w * 0.5 : c.x + c.w * (0.08 + 0.84 * ((i * 3) % n) / (n - 1));
      ctx.save(); ctx.globalAlpha *= u < 0.2 ? 1 : (Math.floor(u * 16) % 2 ? 1 : 0.6) * (1 - u * 0.7); bolt(x, c.y, c.y + c.h, 11 + i * 7, 0.8, clamp(u * 5)); ctx.restore(); }
  });
}
/** trébol gigante en la MANO de Roy: el tallo nace donde está la mano real del actor `mano` (pieza.mano, en mundo, sale de la pose); inclinado hacia afuera para que las hojas no tapen la cara. */
function trebol(id, o = {}) {
  return P7(id, 'objeto', 'frente', o, 'objeto', function (S) {
    const c = this.caja, l = lt(S), m = o.mano?.mano, ax = m ? m[0] : c.x + c.w * 0.2, ay = (m ? m[1] : c.y + c.h) + 60, R = c.h * 0.29, L = c.h * 0.38, k = eob(seg(l, 0.2, 0.5)), bal = 0.035 * Math.sin(TAU * S.t / (S.cic ? S.cic(4) : 4)), tilt = 1.0 + bal;
    ctx.save(); ctx.translate(ax, ay); ctx.scale(k, k); ctx.rotate(tilt); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = INK; ctx.lineWidth = 30; ctx.beginPath(); ctx.moveTo(0, 14); ctx.quadraticCurveTo(R * 0.12, -L * 0.5, 0, -L); ctx.stroke();
    ctx.strokeStyle = '#4C9A4A'; ctx.lineWidth = 15; ctx.stroke();
    const cx = 0, cy = -L - R * 0.45;
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.beginPath(); ctx.arc(cx + dx * R * 0.62, cy + dy * R * 0.62, R * 0.78, 0, TAU); ctx.fillStyle = '#5DBB63'; ctx.fill(); ctx.lineWidth = 10; ctx.strokeStyle = INK; ctx.stroke(); }
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.55, 0, TAU); ctx.fillStyle = '#5DBB63'; ctx.fill();
    ctx.strokeStyle = 'rgba(28,28,34,0.35)'; ctx.lineWidth = 7; for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + dx * R * 1.1, cy + dy * R * 1.1); ctx.stroke(); }
    ctx.restore();
  });
}
/** humo que sube de la cabeza de Roy (x,y = coronilla en mundo) */
function humo(id, o = {}) {
  return P7(id, 'objeto', 'frente', o, undefined, function (S) {
    const c = this.caja, l = lt(S), per = S.cic ? S.cic(3) : 3;
    for (let i = 0; i < 6; i++) { const f = ((S.t / per) * 1 + i / 6) % 1, x = c.x + c.w / 2 + 40 * Math.sin(f * 7 + i * 2), y = c.y + c.h - f * c.h, r = 24 + 26 * f; ctx.save(); ctx.globalAlpha = 0.55 * Math.sin(Math.PI * f) * eo(seg(l, 0, 0.5)); ctx.fillStyle = '#C9C6D1'; ctx.strokeStyle = 'rgba(28,28,34,0.55)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore(); }
  });
}
/** placa de nombre (objeto con texto) */
function placa(id, o = {}) {
  const { texto: tx = 'ROY SULLIVAN' } = o;
  return P7(id, 'objeto', 'sujeto', o, undefined, function (S) {
    const c = this.caja, l = lt(S), k = eob(seg(l, 0.05, 0.4)); ctx.save(); ctx.translate(c.x + c.w / 2, c.y + c.h / 2); ctx.scale(k, k); ctx.translate(-(c.x + c.w / 2), -(c.y + c.h / 2));
    ctx.lineJoin = 'round'; ctx.beginPath(); ctx.roundRect(c.x, c.y, c.w, c.h, c.h * 0.22); ctx.fillStyle = '#F2E3BF'; ctx.fill(); ctx.lineWidth = 10; ctx.strokeStyle = INK; ctx.stroke();
    ctx.font = `900 ${c.h * 0.46}px Inter`; const w = ctx.measureText(tx).width, px = c.h * 0.46 * Math.min(1, (c.w * 0.86) / w); ctx.font = `900 ${px}px Inter`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = INK; ctx.fillText(tx, c.x + c.w / 2, c.y + c.h / 2 + 3); ctx.restore();
  }, { texto: tx });
}
/** el sombrero que el rayo tumba de la cabeza de `de` (actor): sale de donde estaba puesto (el actor deja de dibujarlo en el mismo instante), vuela en parábola, gira y rebota en el suelo. */
function sombreroVuela(id, o = {}) {
  const A = o.de, hd = A.cabeza(), vx = o.vx ?? 260, vy = o.vy ?? -900, g = 3400, suelo = A.base - hd.r * 1.0;
  return P7(id, 'objeto', 'frente', { ...o, caja: o.caja ?? { x: hd.x - hd.r * 1.5, y: hd.y - hd.r * 1.8, w: hd.r * 3, h: hd.r * 2.8 }, base: hd.y }, undefined, function (S) {
    const l = lt(S), tl = (-vy + Math.sqrt(vy * vy + 2 * g * (suelo - hd.y))) / g;   // tiempo de aterrizaje
    let x, y, rot; if (l < tl) { x = hd.x + vx * l; y = hd.y + vy * l + 0.5 * g * l * l; rot = ((TAU + 0.18) / tl) * l; }
    else { const q = l - tl, reb = Math.abs(Math.sin(q * 12)) * 38 * Math.exp(-q * 6); x = hd.x + vx * tl + 40 * (1 - Math.exp(-q * 5)); y = suelo - reb; rot = TAU + 0.18 + 0.1 * (1 - Math.exp(-q * 5)); }
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); dibujarSombrero(ctx, hd.r); ctx.restore();
  });
}
/** nube oscura que se mueve sobre Roy y le sigue; suelta un hilo de rayo a mitad */
function nube(id, o = {}) {
  return P7(id, 'objeto', 'media', o, undefined, function (S) {
    const c = this.caja, l = lt(S), per = S.cic ? S.cic(4) : 4, dx = 60 * Math.sin(TAU * S.t / per), cx = c.x + c.w / 2 + dx, cy = c.y + c.h * 0.42, r = c.h * 0.36, k = eob(seg(l, 0, 0.4));
    ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k); ctx.translate(-cx, -cy);
    const cs = [[cx - r * 1.5, cy + r * 0.3, r * 0.9], [cx - r * 0.5, cy - r * 0.35, r * 1.2], [cx + r * 0.7, cy - r * 0.1, r * 1.1], [cx + r * 1.6, cy + r * 0.35, r * 0.8]];
    for (const [col, m] of [[INK, 7], ['#4B4A63', 0]]) { ctx.fillStyle = col; for (const [x, y, rr] of cs) { ctx.beginPath(); ctx.arc(x, y, rr + m, 0, TAU); ctx.fill(); } ctx.fillRect(cx - r * 1.5, cy + r * 0.2 - m, r * 3.1, r * 0.95 + 2 * m); }
    ctx.restore();
  });
}
/** árbol enorme: tronco con copa; su punta es donde caen los rayos (capa sujeto: lleva sombra y borde) */
function arbol(id, o = {}) {
  return P7(id, 'objeto', 'sujeto', o, 'objeto', function (S) {
    const c = this.caja, l = lt(S), cx = c.x + c.w / 2, tw = c.w * 0.22, k = eo(seg(l, 0, 0.35)); ctx.save(); ctx.globalAlpha *= k; ctx.lineJoin = 'round'; ctx.lineWidth = 12; ctx.strokeStyle = INK;
    ctx.fillStyle = '#7A5636'; ctx.beginPath(); ctx.moveTo(cx - tw * 0.7, c.y + c.h); ctx.quadraticCurveTo(cx - tw * 0.35, c.y + c.h * 0.6, cx - tw * 0.4, c.y + c.h * 0.3); ctx.lineTo(cx + tw * 0.4, c.y + c.h * 0.3); ctx.quadraticCurveTo(cx + tw * 0.35, c.y + c.h * 0.6, cx + tw * 0.7, c.y + c.h); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3F7D46'; for (const [dx, dy, r] of [[-0.3, 0.3, 0.46], [0.3, 0.3, 0.46], [0, 0.17, 0.55], [-0.2, 0.06, 0.42], [0.2, 0.06, 0.42]]) { ctx.beginPath(); ctx.arc(cx + dx * c.w, c.y + dy * c.h, r * c.w * 0.5, 0, TAU); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#4C9A55'; for (const [dx, dy, r] of [[-0.22, 0.26, 0.3], [0.22, 0.16, 0.26], [0, 0.06, 0.3]]) { ctx.beginPath(); ctx.arc(cx + dx * c.w, c.y + dy * c.h, r * c.w * 0.5, 0, TAU); ctx.fill(); } ctx.restore();
  });
}
/** 7 rayos clavados en la pradera como hitos (sin años: las fuentes solo dan 1942 y 1977). listos:true = ya están todos. */
function hitos(id, o = {}) {
  const { n = 7, cada = 0.12, listos = false } = o;
  return P7(id, 'objeto', 'sujeto', o, 'numero', function (S) {
    const c = this.caja, l = lt(S);
    for (let i = 0; i < n; i++) { const x = c.x + c.w * (0.07 + 0.86 * i / (n - 1)), alt = c.h * (0.62 + 0.38 * rnd(i + 31)), u = listos ? 1 : eob(seg(l, 0.05 + cada * i, 0.05 + cada * i + 0.3)), y1 = c.y + c.h;
      ctx.save(); ctx.fillStyle = 'rgba(28,20,16,0.5)'; ctx.beginPath(); ctx.ellipse(x, y1 + 2, c.w * 0.04, 12, 0, 0, TAU); ctx.fill(); ctx.translate(x, y1); ctx.scale(1, u); ctx.translate(-x, -y1);
      ctx.lineJoin = 'round'; ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.fillStyle = AMARILLO; const w = c.w * 0.03, h = alt;
      ctx.beginPath(); ctx.moveTo(x - w * 1.3, y1 - h); ctx.lineTo(x + w * 0.7, y1 - h); ctx.lineTo(x + w * 0.1, y1 - h * 0.56); ctx.lineTo(x + w * 1.1, y1 - h * 0.56); ctx.lineTo(x - w * 0.9, y1); ctx.lineTo(x - w * 0.3, y1 - h * 0.42); ctx.lineTo(x - w * 1.2, y1 - h * 0.42); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
  });
}
/** rayo detenido en el aire (L11): no cae, queda fijo con parpadeo suave */
function rayoQuieto(id, o = {}) {
  return P7(id, 'objeto', 'media', o, 'accion', function (S) {
    const c = this.caja, l = lt(S), per = S.cic ? S.cic(2) : 2, k = eo(seg(l, 0, 0.15)); ctx.save(); ctx.globalAlpha *= k * (0.85 + 0.15 * Math.sin(TAU * S.t / per)); bolt(c.x + c.w / 2, c.y, c.y + c.h, 23, 1.2, 1); ctx.restore();
  });
}
/** n figuras Stick (secundarios) en fila que saludan con un brazo (fases distintas). El héroe va aparte. */
function saludan(id, o = {}) {
  const { n = 9, x = 470, base = 1500, h = 440, sep = h * 0.5, saluda = true, hueco = -1 } = o, x0 = x - (sep * (n - 1)) / 2;
  return P7(id, 'actor', 'sujeto', { ...o, caja: { x: x0 - 0.3 * h, y: base - h * 1.05, w: sep * (n - 1) + 0.6 * h, h: h * 1.05 }, base }, o.cumple, function (S) {
    const l = lt(S);
    for (let i = 0; i < n; i++) { if (i === hueco) continue; const ph = i * 1.9, ola = Math.sin(S.t * 5 + ph), p = { ...REPOSO, mood: 'happy', lean: 1.2 * Math.sin(S.t * 1.7 + ph), brazos: { d: saluda ? [-150 + 16 * ola - 30 * (1 - eo(seg(l, 0, 0.4))), 14] : [10, 16], a: [-8, 12] } };
      stickPose(p, { x: x0 + i * sep, y: base, h: h * (0.94 + 0.06 * ((i * 7) % 3) / 2), dir: 1, blink: 0 }); }
  }, { principal: !!o.principal });
}

// ───────────────────────── lugares y beats ─────────────────────────
// Composición (pantalla): subtítulo arriba, etiqueta y 520–640, fila de marcas y 745–855 (x 60–710), escena y 680–1530, x 40–900 (el riel de UI empieza en 905).
// Regla de solape ≤ 15 % entre cajas reales: los rayos caen JUNTO al héroe (columna derecha), no sobre su caja; el destello y la luz de borde hacen el golpe.
const LUG = { bosque: lugar('bosque'), pradera: lugar('pradera', { hora: 'tarde' }), cielo: lugar('cielo'), estudio: lugar('estudio'), fogata: lugar('fogata'), interior: lugar('interior'), toma3d: lugar3d('terreno', { hora: 'tarde' }) };
const planos = {};
// L(id, [lugar, encuadre, trans, en, f, extras?], …): f(M) → { piezas, cumple, etiqueta, destellos, … }
const L = (id, ...bs) => { planos[id] = { beats: bs.map(([lugarId, encuadre, trans, en, f, ex = {}]) => { const M = marco(encuadre), r = f(M); return { lugar: lugarId, encuadre, trans, en, foco: M.foco, ...ex, ...r }; }) }; };
const roy = (M, o) => actor('protagonista', { piel: 'stick', base: M.base, ...o });
const AV = (M, x, h, actua, o = {}) => roy(M, { x: M.x(x), h: M.h(h), actua, ...o });
const FILA = (M) => M.caja(330, 1448, 460, 46);   // fila de marcas: ahora al piso, bajo los pies de Roy; arriba pasan los rayos que le caen
const FILAARRIBA = (M) => M.caja(60, 775, 650, 110);   // L14.2: las marcas CAEN sobre la fila desde arriba; ahí la fila sigue arriba
const LLUVIA = (M, x) => M.caja(x - 150, 690, 300, 400);   // rayos sobre Roy: columna centrada en él, caen a ambos lados de la cabeza y llegan al pecho
const XS = [0.15, 0.85, 0.033, 0.967, 0.083, 0.917, 0.117];

// beat 1 de L01 = último beat de L16 (costura del bucle): mismo lugar, encuadre y piezas (marcas, lluvia, protagonista)
L('L01',
  ['bosque', 'detalle', undefined, undefined, (M) => ({ piezas: [marcas('marcas', { caja: FILA(M), t0: 0.34, cada: 0.2 }), lluvia('lluvia', { caja: LLUVIA(M, 190), en: 'Siete', n: 7, cada: 0.2, xs: XS, sobre: 'protagonista' }), AV(M, 190, 560, 'susto .9 @w:golpearon manos:encoge')],
    cumple: [{ que: 'numero', en: 'Siete' }, { que: 'accion', en: 'golpearon' }], etiqueta: etiqueta('7 RAYOS, 1 HOMBRE', { en: 'Siete' }) })],
  ['bosque', 'medio', 'empuje', 'al', (M) => ({ piezas: [AV(M, 300, 640, 'susto .8 @w:hombre'), rayo('rayo', { caja: M.caja(395, 700, 110, 390), en: 'hombre', capa: 'frente', sobre: 'protagonista' })],
    destellos: [destello({ en: 'hombre', col: '#FFF3C4' })], cumple: [{ que: 'sujeto', en: 'hombre' }] })]);
L('L02',
  ['pradera', 'detalle', 'barrido', undefined, (M) => { const R = AV(M, 150, 540, 'curiosidad 1 @w:suerte manos:muestra/180 postura:inclinado'); return { piezas: [R, trebol('trebol', { caja: M.caja(150, 690, 700, 600), mano: R, en: 'suerte', sobre: 'protagonista', principal: true })], cumple: [{ que: 'objeto', en: 'suerte' }], etiqueta: etiqueta('¿SUERTE?', { en: 'suerte' }) }; }],
  ['cielo', 'medio', 'corte', 'sobrevive', (M) => ({ piezas: [AV(M, 470, 560, 'curiosidad .7 @w:sobrevive', { cumple: 'sujeto', en: 'sobrevive' }), humo('humo', { caja: M.caja(370, 690, 200, 150), en: 'sobrevive' })], cumple: [{ que: 'sujeto', en: 'sobrevive' }], etiqueta: etiqueta('¿CÓMO SOBREVIVIÓ?', { en: 'sobrevive' }) })]);
L('L03',
  ['estudio', 'primer-plano', 'objeto', undefined, (M) => ({ piezas: [AV(M, 250, 700, 'curiosidad 1 @w:roy timing:retrasada manos:muestra/180 postura:inclinado', { sombrero: 'sombrero' }), placa('placa', { caja: M.caja(440, 1050, 380, 120), texto: 'ROY SULLIVAN' })], cumple: [{ que: 'sujeto', en: 'Roy Sullivan' }] })],
  ['pradera', 'medio', 'empuje', 'guardián', (M) => { const R = AV(M, 220, 640, 'susto .85 @w:guardian timing:retrasada manos:encoge', { sombrero: 'sombrero' }); return { piezas: [R, rayo('rayo', { caja: M.caja(320, 700, 110, 380), en: 'guardián', capa: 'frente', sobre: 'protagonista' }), sombreroVuela('sombrero', { de: R, en: 'guardián', sobre: 'protagonista', sinEntrada: true }), cartel('cartel', { caja: M.suelo(600, 260, 480), texto: 'PARQUE', en: 'guardián' })], cumple: [{ que: 'objeto', en: 'guardián' }] }; }],
  ['bosque', 'aereo', 'barrido', 'en', (M) => ({ piezas: [AV(M, 470, 280, 'curiosidad .6 @w:virginia')], cumple: [{ que: 'lugar', en: 'Virginia' }], etiqueta: etiqueta('VIRGINIA', { en: 'Virginia' }) })]);
L('L04',
  ['interior', 'detalle', 'objeto', undefined, (M) => ({ piezas: [libro('libro', { caja: M.suelo(50, 500, 420) }), sello('sello', { caja: M.caja(640, 820, 190, 150), texto: 'RÉCORD', en: 'Guinness' })], cumple: [{ que: 'objeto', en: 'Guinness' }] })],
  ['fogata', 'medio', 'corte', 'cayó', (M) => ({ piezas: [rayo('rayo', { caja: M.caja(740, 700, 140, 700), en: 'cayó' }), marcas('marcas', { caja: FILA(M), t0: 0.22, cada: 0.2, hasta: 1 }), marquesina('marquesina', { caja: M.caja(60, 960, 600, 270), texto: '1942', en: 'mil' })], cumple: [{ que: 'fecha', en: 'mil novecientos cuarenta y dos' }] })]);
L('L05',
  ['cielo', 'medio', 'corte', undefined, (M) => ({ piezas: [nube('nube', { caja: M.caja(100, 700, 700, 260) }), roy(M, { x: M.x(300), h: M.h(500), hace: 'correr' })], cumple: [{ que: 'accion', en: 'buscaban' }], etiqueta: etiqueta('¿A PROPÓSITO?', { en: 'buscaban' }) })]);
L('L06',
  ['bosque', 'monumental', 'color', undefined, (M) => ({ piezas: [arbol('arbol', { caja: M.suelo(50, 340, 540) }), rayo('rayo', { caja: M.caja(120, 600, 140, 300), n: 3, en: 'mismo sitio', cumple: 'objeto' }), contador('contador', { caja: M.caja(300, 690, 570, 420), a: 3, prefijo: '×', en: 'varias veces', dur: 0.9 })], cumple: [{ que: 'objeto', en: 'mismo sitio' }, { que: 'numero', en: 'varias veces' }] })]);
L('L07',
  ['cielo', 'detalle', 'corte', undefined, (M) => ({ piezas: [AV(M, 170, 520, 'duda .7 @w:nunca'), cartel('cartel', { caja: M.suelo(340, 510, 600), texto: 'NUNCA REPITE', en: 'nunca' })], cumple: [{ que: 'etiqueta', en: 'nunca' }] })],
  ['estudio', 'medio', 'objeto', 'es', (M) => ({ piezas: [sello('sello', { caja: M.suelo(130, 620, 420), texto: 'MITO', principal: true, en: 'mito' })], cumple: [{ que: 'objeto', en: 'mito' }] })]);
L('L08',
  ['interior', 'medio', 'barrido', undefined, (M) => ({ piezas: [marcas('marcas', { caja: FILA(M), previas: 6, t0: 0.95, en: 'séptimo' }), rayo('rayo', { caja: M.caja(300, 700, 110, 360), en: 'llegó', capa: 'frente', sobre: 'protagonista' }), AV(M, 190, 540, 'asombro .8 @w:llego')], cumple: [{ que: 'objeto', en: 'séptimo' }] })],
  ['fogata', 'primer-plano', 'corte', 'mil', (M) => ({ piezas: [marquesina('marquesina', { caja: M.caja(60, 900, 690, 300), texto: '1977' }), rayo('rayo', { caja: M.caja(790, 690, 100, 210), en: 'setenta' })], cumple: [{ que: 'fecha', en: 'mil novecientos setenta y siete' }] })]);
// toma 3D (7f.10): el reparto marca L09–L10 como 3D; aquí son lugar3d('terreno') con travelling y bajada. La versión 2D vive en escenas-sullivan7-2d.js
L('L09',
  ['toma3d', 'monumental', 'objeto', undefined, (M) => ({ piezas: [clavar(contador('contador7', { caja: M.caja(280, 800, 640, 390), de: 0, a: 7, prefijo: '×', en: 'Siete', dur: 0.55 }), LUG.toma3d, [-6, 12, -8], { dx: -110, dy: -200 })], cumple: [{ que: 'numero', en: 'Siete golpes' }] })],
  ['toma3d', 'aereo', 'corte', 'treinta', (M) => ({ piezas: [contador('contador', { caja: M.caja(150, 690, 600, 540), de: 0, a: 35, sufijo: 'AÑOS', odometro: true, en: 'treinta' })], cumple: [{ que: 'numero', en: 'treinta y cinco años' }] })]);
L('L10',
  ['toma3d', 'general', 'corte', undefined, (M) => ({ piezas: [AV(M, 470, 300, 'curiosidad .7 @w:aire')], cumple: [{ que: 'lugar', en: 'aire libre' }], etiqueta: etiqueta('CAMPO ABIERTO', { en: 'aire libre' }) })],
  ['toma3d', 'medio', 'corte', 'justo', (M) => ({ piezas: [AV(M, 470, 480, 'susto .85 @w:caen manos:encoge')], cumple: [] })]);
L('L11',
  ['cielo', 'medio', 'color', undefined, (M) => ({ piezas: [rayoQuieto('rayo', { caja: M.caja(560, 690, 200, 560), en: 'rayo' }), AV(M, 300, 640, 'susto .8 postura:encogido @w:rayo')], cumple: [{ que: 'sujeto', en: 'rayo' }], etiqueta: etiqueta('¿SIEMPRE MATA?', { en: 'mata siempre' }) })]);
L('L12',
  ['estudio', 'primer-plano', 'objeto', undefined, (M) => ({ piezas: [nDeCada('nDeCada', { caja: M.suelo(100, 760, 560), n: 9, de: 10, golpe: 0.8, tiembla: false, principal: true })], cumple: [{ que: 'numero', en: 'nueve de cada diez' }], etiqueta: etiqueta('9 DE 10', { en: 'nueve' }) })]);
L('L13',
  ['cielo', 'medio', 'corte', undefined, (M) => ({ piezas: [saludan('nueve', { n: 9, x: M.x(450), base: M.base, h: M.h(340), sep: M.h(74) })], cumple: [{ que: 'sujeto', en: 'siguen vivos' }] }), { push: 0.09 }]);
L('L14',
  ['interior', 'medio', 'barrido', undefined, (M) => ({ piezas: [saludan('nueveA', { n: 4, x: M.x(170), base: M.base, h: M.h(300), sep: M.h(56), saluda: false }), saludan('nueveB', { n: 4, x: M.x(730), base: M.base, h: M.h(300), sep: M.h(56), saluda: false }), AV(M, 450, 560, 'asombro 1 @w:sobrevivir manos:arriba postura:atras')], cumple: [{ que: 'sujeto', en: 'sobrevivir' }] })],
  ['interior', 'primer-plano', 'empuje', 'recibir', (M) => ({ piezas: [marcas('marcas', { caja: FILAARRIBA(M), t0: 0.12, cada: 0.1, caen: true, en: 'siete' }), AV(M, 170, 560, 'susto .9 @w:recibir timing:retrasada manos:encoge'), contador('contador', { caja: M.caja(290, 900, 540, 420), a: 7, prefijo: '×', en: 'siete', dur: 0.55 })], cumple: [{ que: 'numero', en: 'siete' }] })]);
L('L15',
  ['fogata', 'medio', 'corte', undefined, (M) => ({ piezas: [marcas('marcas', { caja: FILA(M), previas: 7 }), AV(M, 190, 560, 'curiosidad .6 @w:siete')], cumple: [{ que: 'numero', en: 'Siete rayos' }] })],
  ['fogata', 'detalle', 'corte', 'vivió', (M) => ({ piezas: [AV(M, 470, 700, 'euforia .9 @w:vivio manos:arriba', { cumple: 'sujeto', en: 'vivió' })], cumple: [{ que: 'sujeto', en: 'vivió' }] })]);
L('L16',
  ['bosque', 'detalle', 'objeto', undefined, (M) => ({ piezas: [marcas('marcas', { caja: FILA(M), apaga: true, t0: 0.45, cada: 0.22 }), lluvia('lluvia', { caja: LLUVIA(M, 190), en: 'ya', n: 1, xs: [0.86], sobre: 'protagonista' }), AV(M, 190, 560, 'curiosidad .5 @w:sabes')], cumple: [{ que: 'sujeto', en: 'sabes' }] })]);
// pruebas de las puertas 3D (render/prueba-3d.mjs): ?romper3d=duracion|extremo|corte-entrada|corte-salida|actor-grande fuerza cada error [v7/3d-…] (lo lee este módulo, no el motor)
{ const R3 = new URLSearchParams(location.search).get('romper3d') || '', B = (id, k) => planos[id].beats[k];
  if (R3 === 'duracion') B('L10', 1).lugar = 'cielo';
  if (R3 === 'extremo') B('L01', 0).lugar = 'toma3d';
  if (R3 === 'corte-entrada') B('L09', 0).trans = 'corte';
  if (R3 === 'corte-salida') B('L11', 0).trans = 'corte';
  if (R3 === 'actor-grande') { const p = B('L10', 1).piezas.find((q) => q.id === 'protagonista'); p.h = 700; } }
export default { piel: 'stick', fx: { grain: 0.07, tint: true, vignette: 0.26 }, mundo: { v: 7 }, lugares: LUG, planos };
