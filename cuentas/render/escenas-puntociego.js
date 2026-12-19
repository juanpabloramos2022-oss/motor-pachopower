// escenas-puntociego.js — Inside Out · cuerpo-órgano: TU OJO (esquema) + humano rayos X fijo como testigo (insideOutPose).
// HILO: un punto de luz. Está sobre la tarjeta de Mariotte, entra al ojo como luz, cae en el disco óptico (desaparece),
// se duplica en el par de ojos y el cerebro lo rellena con el color de alrededor; vuelve al punto del fotograma 0.
// Sin texto en escena: la única capa de texto es el subtítulo. Mundo propio: cuarto de laboratorio azul noche, tarjeta, ojo, paisaje.
import { ctx, TAU, clamp, lerp } from './core/lib.js';
import { crearHilo } from './core/hilo.js';
import { glow } from './core/fx.js';

const K = { fondo: '#0E2E3C', suelo: '#12243A', tinta: '#1A1A1E', crema: '#F4F1EA', cian: '#4FD1E8', oro: '#FFD43B', rojo: '#D62839', rosa: '#E57A8A', verde: '#5BAE6A', azul: '#3A7BD5', gris: '#9AA0A8', navy: '#0B2238' };
const SUELO = 1250, ease = (u) => u * u * (3 - 2 * u), seg = (t, a, b) => clamp((t - a) / (b - a));
const CAPB = { x: 40, y: 240, w: 1000, h: 950 }, CAPT = { x: 40, y: 590, w: 1000, h: 760 };
const camB = (x = 540, z = 1) => [x, 1130, z], camT = (x = 540, z = 1) => [x, 960, z];
const EX = 760, EY = 1040, ER = 170;                        // ojo esquema (centro, radio)
const DISCO = [EX + ER * Math.cos(0.35), EY + ER * Math.sin(0.35)];

// ---------- piezas ----------
function tarjeta(S, { punto = true } = {}) {      // tarjeta de Mariotte: cruz a la izquierda, punto (el hilo) a la derecha
  ctx.save(); ctx.fillStyle = K.crema; ctx.strokeStyle = K.tinta; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(400, 610, 330, 180, 14); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = K.tinta; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(450, 680); ctx.lineTo(490, 720); ctx.moveTo(490, 680); ctx.lineTo(450, 720); ctx.stroke(); ctx.restore();
}
function ojo(S, { luz = 0, nombre = true, alfa = 1, x = EX, y = EY, r = ER } = {}) {
  ctx.save(); ctx.globalAlpha *= alfa; ctx.translate(x, y); const k = r / ER; ctx.scale(k, k); ctx.translate(-EX, -EY);
  ctx.fillStyle = K.crema; ctx.strokeStyle = K.tinta; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(EX, EY, ER, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = K.rojo; ctx.lineWidth = 16; ctx.beginPath(); ctx.arc(EX, EY, ER - 14, -1.0, 1.1); ctx.stroke();                         // retina
  ctx.fillStyle = K.azul; ctx.beginPath(); ctx.ellipse(EX - ER + 6, EY, 26, 78, 0, 0, TAU); ctx.fill(); ctx.stroke();                         // iris/lente al frente
  ctx.fillStyle = K.tinta; ctx.beginPath(); ctx.ellipse(EX - ER + 6, EY, 10, 30, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = K.crema; ctx.lineWidth = 34; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(DISCO[0], DISCO[1]); ctx.lineTo(DISCO[0] + 120, DISCO[1] + 44); ctx.stroke();   // nervio óptico
  ctx.strokeStyle = K.tinta; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(DISCO[0] - 8, DISCO[1] - 22); ctx.lineTo(DISCO[0] + 120, DISCO[1] + 28); ctx.moveTo(DISCO[0] - 14, DISCO[1] + 22); ctx.lineTo(DISCO[0] + 110, DISCO[1] + 64); ctx.stroke();
  if (nombre) { ctx.fillStyle = K.oro; ctx.beginPath(); ctx.arc(DISCO[0], DISCO[1], 18, 0, TAU); ctx.fill(); ctx.strokeStyle = K.tinta; ctx.lineWidth = 4; ctx.stroke(); }                 // disco óptico marcado
  if (luz > 0) { ctx.globalAlpha *= luz; ctx.strokeStyle = K.oro; ctx.lineWidth = 6; ctx.setLineDash([16, 12]); ctx.beginPath(); ctx.moveTo(600, 770); ctx.lineTo(EX - ER, EY); ctx.lineTo(DISCO[0] - 20, DISCO[1] - 6); ctx.stroke(); ctx.setLineDash([]); }
  ctx.restore();
}
function paisaje(x, y, S, { hueco = 0, rellena = 0 }) {   // cuadro del mundo con el agujero que NO ves
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#BFE3F2'; ctx.strokeStyle = K.tinta; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(0, 0, 360, 230, 14); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.roundRect(3, 3, 354, 224, 12); ctx.clip(); ctx.fillStyle = K.verde; ctx.beginPath(); ctx.moveTo(0, 230); ctx.lineTo(0, 150); ctx.quadraticCurveTo(110, 90, 200, 150); ctx.quadraticCurveTo(290, 100, 360, 140); ctx.lineTo(360, 230); ctx.fill();
  ctx.fillStyle = K.oro; ctx.beginPath(); ctx.arc(290, 56, 30, 0, TAU); ctx.fill();
  if (hueco > 0) { ctx.fillStyle = K.tinta; ctx.beginPath(); ctx.arc(180, 120, 62 * ease(hueco), 0, TAU); ctx.fill(); }
  if (rellena > 0) { ctx.save(); ctx.globalAlpha = ease(rellena); ctx.fillStyle = K.verde; ctx.beginPath(); ctx.arc(180, 120, 66, 0, TAU); ctx.fill(); ctx.restore(); }
  ctx.restore(); ctx.restore();
}
function neuronas(x, y, S, t0) {   // corteza visual: red de nodos que se encienden (V1 responde donde no ves)
  ctx.save(); ctx.translate(x, y); const N = [[0, 0], [90, -60], [190, -20], [150, 80], [40, 90], [260, 70], [310, -50]];
  ctx.strokeStyle = K.cian; ctx.lineWidth = 4; [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [2, 5], [5, 6], [3, 5]].forEach(([a, b]) => { ctx.beginPath(); ctx.moveTo(...N[a]); ctx.lineTo(...N[b]); ctx.stroke(); });
  N.forEach(([nx, ny], i) => { const a = ease(seg(S.t, t0 + i * 0.12, t0 + i * 0.12 + 0.4)); glow(nx, ny, 40, K.oro, 0.5 * a); ctx.fillStyle = a > 0.5 ? K.oro : K.navy; ctx.strokeStyle = K.cian; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(nx, ny, 17, 0, TAU); ctx.fill(); ctx.stroke(); });
  ctx.restore();
}
function mariotte(x, y) {   // silueta de un señor con peluca: el francés (silueta plana, sin texto)
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = K.navy; ctx.strokeStyle = K.cian; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(0, 0, 80, 100, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-90, 10); ctx.quadraticCurveTo(-110, 150, -60, 190); ctx.lineTo(60, 190); ctx.quadraticCurveTo(110, 150, 90, 10); ctx.stroke();
  ctx.fillStyle = K.crema; ctx.beginPath(); ctx.ellipse(0, 20, 52, 66, 0, 0, TAU); ctx.fill(); ctx.restore();
}

// ---------- hilo: el punto de luz ----------
const dot = (col, r0 = 1) => (x, y, r, S, o) => { if (o.alfa <= 0) return; ctx.save(); ctx.globalAlpha *= o.alfa; glow(x, y, r * 3.2, col, 0.6); ctx.beginPath(); ctx.arc(x, y, r * r0, 0, TAU); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = K.tinta; ctx.stroke(); ctx.restore(); };
const hilo = crearHilo({ bend: 0.22, deriva: { amp: 4, per: 3.6 }, estados: {
  punto: { p: [640, 700], r: 22, dibujo: dot(K.oro) },
  luz: { p: [600, 880], r: 26, dibujo: dot(K.oro) },
  disco: { p: DISCO, r: 26, dibujo: (x, y, r, S, o) => { if (o.alfa <= 0) return; ctx.save(); ctx.globalAlpha *= o.alfa * 0.55; ctx.setLineDash([8, 8]); ctx.strokeStyle = K.oro; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.restore(); } },
  nervio: { p: [DISCO[0] + 100, DISCO[1] + 40], r: 22, dibujo: dot('#FFFFFF', 0.8) },
  par: { p: [640, 700], r: 22, dibujo: (x, y, r, S, o) => { dot(K.oro)(x, y, r, S, o); dot(K.cian)(x + 70, y + 8, r * 0.8, S, o); } },
  relleno: { p: DISCO, r: 44, dibujo: (x, y, r, S, o) => { if (o.alfa <= 0) return; ctx.save(); ctx.globalAlpha *= o.alfa; ctx.fillStyle = K.rosa; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.strokeStyle = K.oro; ctx.lineWidth = 3; ctx.setLineDash([4, 8]); ctx.stroke(); ctx.setLineDash([]); ctx.restore(); } },
} });

// ---------- planos ----------
const P = {
  L01: { cap: 'bottom', hero: CAPB, cam: camB(), props: (S) => { tarjeta(S); ojo(S, { nombre: false }); } },
  L02: { cap: 'top', hero: CAPT, cam: camT(600, 1.03), props: (S) => { tarjeta(S); ojo(S, { nombre: false }); } },
  L03: { cap: 'bottom', hero: CAPB, cam: camB(600, 1.06), props: (S) => { tarjeta(S); ojo(S, { nombre: false, luz: ease(seg(S.t, S.kw, S.kw + 0.8)) }); } },
  L04: { cap: 'top', hero: CAPT, cam: camT(600, 1.1), props: (S) => { tarjeta(S); ojo(S, { luz: 1 }); } },
  L05: { cap: 'bottom', hero: CAPB, cam: camB(600, 1.06), props: (S) => { paisaje(360, 620, S, { hueco: seg(S.t, S.kw, S.kw + 0.6) }); ojo(S, { nombre: true }); } },
  L06: { cap: 'top', hero: CAPT, cam: camT(600, 1.1), props: (S) => ojo(S, { nombre: true }) },
  L07: { cap: 'bottom', hero: CAPB, cam: camB(600, 1.1), props: (S) => ojo(S, { nombre: true, luz: 0.6 }) },
  L08: { cap: 'top', hero: CAPT, cam: camT(600, 1.08), props: (S) => { ojo(S, { nombre: true }); } },
  L09: { cap: 'bottom', hero: CAPB, cam: camB(600, 1.04), props: (S) => { mariotte(520, 760); } },
  L10: { cap: 'top', hero: CAPT, cam: camT(600, 1.04), props: (S) => { ojo(S, { nombre: false, x: 560, y: 1000, r: 120 }); ojo(S, { nombre: false, x: 880, y: 1000, r: 120 }); } },
  L11: { cap: 'bottom', hero: CAPB, cam: camB(600, 1.04), props: (S) => { paisaje(360, 620, S, { hueco: 1 }); ojo(S, { nombre: true }); } },
  L12: { cap: 'top', hero: CAPT, cam: camT(560, 1), props: (S) => { paisaje(360, 620, S, { hueco: 1, rellena: seg(S.t, S.kw, S.kw + 1.2) }); ojo(S, { nombre: true }); } },
  L13: { cap: 'bottom', hero: CAPB, cam: camB(600, 1.05), props: (S) => neuronas(420, 760, S, S.kw) },
  L14: { cap: 'top', hero: CAPT, cam: camT(560, 1), props: (S) => { paisaje(360, 620, S, { rellena: 1 }); ojo(S, { nombre: true }); } },
  L15: { cap: 'top', hero: CAPT, cam: camT(), props: (S) => { tarjeta(S); ojo(S, { nombre: false }); } },
  L16: { cap: 'bottom', hero: CAPB, cam: camB(), props: (S) => { tarjeta(S); ojo(S, { nombre: false }); } },
};
const fondo = () => { ctx.fillStyle = K.fondo; ctx.fillRect(-1500, -2000, 4000, 3300); ctx.fillStyle = K.suelo; ctx.fillRect(-1500, SUELO, 4000, 2000); glow(540, 700, 700, K.cian, 0.08); };
export default { piel: 'insideOut', fx: { grain: 0.07, tint: true, vignette: 0.28 }, mundo: { fondo, heroe: { piel: 'insideOut', x: 290, y: SUELO, s: 0.78, dir: 1 } }, hilo, planos: P };
