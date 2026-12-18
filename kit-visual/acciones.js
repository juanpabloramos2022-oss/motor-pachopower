// acciones.js — RIG ÚNICO DE ACCIONES del catálogo (fase 1). Una sola pose, dos pieles:
//   · Stick Story: person() de kit-stick.js (producción, video 3) — sin tocarlo: la pose se le pasa como parámetros.
//   · Inside Out: heroeInsideOut() de figura.js — la misma pose se traduce a objetivos de mano/pie por cinemática.
//
// POSE (vocabulario de ángulos de person(), grados desde «abajo», + hacia donde mira):
//   { brazos: { d: [hombro, codo], a: [...] }, piernas: { d: [cadera, rodilla], a: [...] }, lean, mood, look,
//     rot (giro del cuerpo entero, + = hacia adelante), pivote: 'pies'|'cadera', dx, dy (en alturas de cuerpo h) }
//   d = brazo/pierna DELANTERO (del lado al que mira), a = el de atrás.
// ACCIÓN = fotogramas clave con FASES: antic → contacto → reacción → asentamiento. accion(id, t) → pose.
// PERSONAJES SECUNDARIOS: la misma piel; varía solo la ESCALA y UN rasgo tinta aprobado (pelo, barba, moño).
// Ningún accesorio: gorro, casco y corona siguen esperando muestra aprobada por Pablo.
import { ctx } from './lib.js';
import { person } from './kit-stick.js';
import { dibujarAccesorio } from './accesorios.js';
import { heroeInsideOut, poseBase, PROP } from './figura.js';
import { abrirBloque, cerrarBloque, OCULTAR, PRUEBA } from './identidad.js';

const INK = '#1C1C22', TAU = Math.PI * 2, rad = (d) => d * Math.PI / 180;
export const RASGOS = ['pelo', 'barba', 'moño'];          // aprobados por Pablo (18-dic): variación de secundarios

// ═════════════════════════ POSES ═════════════════════════
export const REPOSO = Object.freeze({ brazos: { d: [10, 16], a: [-8, 12] }, piernas: { d: [-6, 4], a: [6, 4] }, lean: 0, mood: 'calm', look: [0.3, 0], rot: 0, pivote: 'pies', dx: 0, dy: 0 });
const lerp = (a, b, u) => a + (b - a) * u;
const EASE = { lin: (u) => u, in: (u) => u * u, out: (u) => 1 - (1 - u) * (1 - u), inOut: (u) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2),
  back: (u) => { const c = 1.7; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); } };
function mezclar(a, b, u) {   // interpola dos poses completas (mood/look/pivote: el de b desde la mitad)
  const par = (x, y) => [lerp(x[0], y[0], u), lerp(x[1], y[1], u)];
  return { brazos: { d: par(a.brazos.d, b.brazos.d), a: par(a.brazos.a, b.brazos.a) }, piernas: { d: par(a.piernas.d, b.piernas.d), a: par(a.piernas.a, b.piernas.a) },
    lean: lerp(a.lean, b.lean, u), rot: lerp(a.rot, b.rot, u), dx: lerp(a.dx, b.dx, u), dy: lerp(a.dy, b.dy, u),
    look: [lerp(a.look[0], b.look[0], u), lerp(a.look[1], b.look[1], u)], mood: u < 0.5 ? a.mood : b.mood, pivote: b.pivote, hold: u < 0.5 ? a.hold : b.hold };
}
const P = (o) => ({ ...REPOSO, ...o, brazos: { ...REPOSO.brazos, ...(o.brazos || {}) }, piernas: { ...REPOSO.piernas, ...(o.piernas || {}) } });

// ═════════════════════════ ACCIONES (fotogramas clave + fases) ═════════════════════════
// k: [[t, pose, ease hacia este clave]], fases: { antic, contacto, reaccion, asentamiento } en s, ciclo: se repite.
export const ACCIONES = {
  patear: { dur: 1.6, fases: { antic: [0, 0.35], contacto: [0.35, 0.55], reaccion: [0.55, 0.85], asentamiento: [0.85, 1.6] }, contacto: 0.55, k: [
    [0, P({})],
    [0.35, P({ lean: -7, mood: 'determined', brazos: { d: [-25, 25], a: [35, 15] }, piernas: { d: [-38, 55], a: [8, 6] } }), 'inOut'],
    [0.55, P({ lean: -12, mood: 'determined', brazos: { d: [-45, 20], a: [60, 10] }, piernas: { d: [88, 6], a: [6, 8] } }), 'in'],
    [0.85, P({ lean: -8, mood: 'happy', brazos: { d: [-30, 20], a: [45, 10] }, piernas: { d: [60, 12], a: [6, 8] } }), 'out'],
    [1.6, P({ mood: 'happy' }), 'inOut']] },
  'recibir-patada': { dur: 2.4, fases: { antic: [0, 0.5], contacto: [0.5, 0.6], reaccion: [0.6, 1.3], asentamiento: [1.3, 2.4] }, contacto: 0.55, k: [
    [0, P({ pivote: 'cadera' })],
    [0.5, P({ pivote: 'cadera', mood: 'calm' }), 'lin'],
    [0.62, P({ pivote: 'cadera', lean: -14, mood: 'scared', brazos: { d: [130, -20], a: [-130, 20] }, piernas: { d: [20, 0], a: [-10, 6] } }), 'out'],
    [1.15, P({ pivote: 'cadera', dy: 0.401, rot: -84, lean: -6, mood: 'scared', brazos: { d: [150, -10], a: [-150, 10] }, piernas: { d: [25, 0], a: [10, 0] } }), 'in'],
    [1.25, P({ pivote: 'cadera', dy: 0.373, rot: -78, mood: 'scared', brazos: { d: [120, 0], a: [-120, 0] }, piernas: { d: [35, 0], a: [18, 0] } }), 'out'],      // rebote
    [1.4, P({ pivote: 'cadera', dy: 0.430, rot: -90, mood: 'worried', brazos: { d: [100, 10], a: [6, 4] }, piernas: { d: [8, 0], a: [2, 0] } }), 'in'],
    [2.4, P({ pivote: 'cadera', dy: 0.430, rot: -90, mood: 'sleepy', brazos: { d: [95, 10], a: [6, 4] }, piernas: { d: [8, 0], a: [2, 0] } }), 'inOut']] },
  'caer-espaldas': { dur: 1.6, fases: { antic: [0, 0.2], contacto: [0.2, 0.3], reaccion: [0.3, 0.8], asentamiento: [0.8, 1.6] }, contacto: 0.25, k: [
    [0, P({ pivote: 'cadera' })], [0.25, P({ pivote: 'cadera', lean: -12, mood: 'scared', brazos: { d: [120, -10], a: [-120, 10] } }), 'out'],
    [0.75, P({ pivote: 'cadera', dy: 0.430, rot: -90, mood: 'scared', brazos: { d: [140, 0], a: [-140, 0] }, piernas: { d: [25, 0], a: [10, 0] } }), 'in'],
    [1.6, P({ pivote: 'cadera', dy: 0.430, rot: -90, mood: 'worried', brazos: { d: [95, 10], a: [-95, -10] }, piernas: { d: [8, 0], a: [2, 0] } }), 'inOut']] },
  'caer-frente': { dur: 1.6, fases: { antic: [0, 0.2], contacto: [0.2, 0.3], reaccion: [0.3, 0.85], asentamiento: [0.85, 1.6] }, contacto: 0.25, k: [
    [0, P({ pivote: 'cadera' })], [0.25, P({ pivote: 'cadera', lean: 10, mood: 'scared', brazos: { d: [60, 0], a: [40, 0] } }), 'out'],
    [0.8, P({ pivote: 'cadera', dy: 0.420, rot: 88, mood: 'scared', brazos: { d: [150, -20], a: [140, -20] }, piernas: { d: [-15, 20], a: [-5, 10] } }), 'in'],
    [1.6, P({ pivote: 'cadera', dy: 0.430, rot: 90, mood: 'worried', brazos: { d: [160, -40], a: [150, -40] }, piernas: { d: [-10, 30], a: [0, 20] } }), 'inOut']] },
  resbalar: { dur: 1.6, fases: { antic: [0, 0.15], contacto: [0.15, 0.3], reaccion: [0.3, 0.8], asentamiento: [0.8, 1.6] }, contacto: 0.2, k: [
    [0, P({ pivote: 'cadera', piernas: { d: [10, 4], a: [-10, 4] } })], [0.3, P({ pivote: 'cadera', lean: -20, mood: 'scared', brazos: { d: [150, 0], a: [-140, 0] }, piernas: { d: [75, 0], a: [40, 0] } }), 'out'],
    [0.75, P({ pivote: 'cadera', dy: 0.430, rot: -90, mood: 'scared', brazos: { d: [150, 0], a: [-150, 0] }, piernas: { d: [55, 0], a: [30, 0] } }), 'in'],
    [1.6, P({ pivote: 'cadera', dy: 0.430, rot: -90, mood: 'worried', brazos: { d: [95, 10], a: [-95, -10] }, piernas: { d: [10, 0], a: [0, 0] } }), 'inOut']] },
  empujar: { dur: 1.4, fases: { antic: [0, 0.35], contacto: [0.35, 0.5], reaccion: [0.5, 0.8], asentamiento: [0.8, 1.4] }, contacto: 0.5, k: [
    [0, P({})], [0.35, P({ lean: -6, mood: 'determined', brazos: { d: [-15, 80], a: [-25, 80] }, piernas: { d: [-15, 10], a: [15, 10] } }), 'inOut'],
    [0.5, P({ lean: 16, mood: 'determined', brazos: { d: [88, 0], a: [82, 0] }, piernas: { d: [-25, 15], a: [25, 5] } }), 'in'],
    [0.8, P({ lean: 10, mood: 'determined', brazos: { d: [80, 10], a: [75, 10] }, piernas: { d: [-20, 12], a: [22, 5] } }), 'out'], [1.4, P({}), 'inOut']] },
  'ser-empujado': { dur: 1.6, fases: { antic: [0, 0.45], contacto: [0.45, 0.55], reaccion: [0.55, 1.0], asentamiento: [1.0, 1.6] }, contacto: 0.5, k: [
    [0, P({})], [0.45, P({}), 'lin'], [0.6, P({ lean: -16, mood: 'scared', brazos: { d: [110, -20], a: [-110, 20] }, piernas: { d: [30, 10], a: [-20, 10] }, dx: -0.12 }), 'out'],
    [1.0, P({ lean: -6, mood: 'worried', brazos: { d: [40, 20], a: [-40, 20] }, piernas: { d: [10, 6], a: [-10, 6] }, dx: -0.3 }), 'out'], [1.6, P({ mood: 'worried', dx: -0.3 }), 'inOut']] },
  cargar: { dur: 2.0, ciclo: true, fases: { antic: [0, 0.4], contacto: [0.4, 0.6], reaccion: [0.6, 1.4], asentamiento: [1.4, 2.0] }, contacto: 0.5, k: [
    [0, P({ lean: -6, mood: 'determined', brazos: { d: [30, 75], a: [25, 75] }, hold: 'caja' })],
    [1.0, P({ lean: -9, mood: 'determined', brazos: { d: [28, 78], a: [23, 78] }, piernas: { d: [12, 14], a: [-8, 6] }, dy: 0.012, hold: 'caja' }), 'inOut'],
    [2.0, P({ lean: -6, mood: 'determined', brazos: { d: [30, 75], a: [25, 75] }, hold: 'caja' }), 'inOut']] },
  señalar: { dur: 1.2, fases: { antic: [0, 0.2], contacto: [0.2, 0.45], reaccion: [0.45, 0.8], asentamiento: [0.8, 1.2] }, contacto: 0.45, k: [
    [0, P({})], [0.2, P({ brazos: { d: [-10, 40] } }), 'inOut'], [0.45, P({ mood: 'happy', lean: 4, brazos: { d: [105, -4] } }), 'back'], [1.2, P({ mood: 'happy', lean: 3, brazos: { d: [100, -2] } }), 'inOut']] },
  nadar: { dur: 1.2, ciclo: true, fases: { antic: [0, 0.3], contacto: [0.3, 0.6], reaccion: [0.6, 0.9], asentamiento: [0.9, 1.2] }, k: [
    [0, P({ rot: 80, pivote: 'cadera', dy: -0.1, mood: 'determined', brazos: { d: [170, 0], a: [10, 10] }, piernas: { d: [10, 6], a: [-10, 6] } })],
    [0.6, P({ rot: 80, pivote: 'cadera', dy: -0.1, mood: 'determined', brazos: { d: [10, 10], a: [170, 0] }, piernas: { d: [-10, 6], a: [10, 6] } }), 'inOut'],
    [1.2, P({ rot: 80, pivote: 'cadera', dy: -0.1, mood: 'determined', brazos: { d: [170, 0], a: [10, 10] }, piernas: { d: [10, 6], a: [-10, 6] } }), 'inOut']] },
  volar: { dur: 2.0, ciclo: true, fases: { antic: [0, 0.5], contacto: [0.5, 1.0], reaccion: [1.0, 1.5], asentamiento: [1.5, 2.0] }, k: [
    [0, P({ rot: 18, dy: -0.22, mood: 'happy', brazos: { d: [95, 0], a: [-95, 0] }, piernas: { d: [-10, 25], a: [-25, 30] } })],
    [1.0, P({ rot: 14, dy: -0.27, mood: 'happy', brazos: { d: [100, -10], a: [-100, 10] }, piernas: { d: [-5, 20], a: [-20, 28] } }), 'inOut'],
    [2.0, P({ rot: 18, dy: -0.22, mood: 'happy', brazos: { d: [95, 0], a: [-95, 0] }, piernas: { d: [-10, 25], a: [-25, 30] } }), 'inOut']] },
  saltar: { dur: 1.5, fases: { antic: [0, 0.35], contacto: [0.35, 0.5], reaccion: [0.5, 1.0], asentamiento: [1.0, 1.5] }, contacto: 0.45, k: [
    [0, P({})], [0.35, P({ lean: 10, dy: 0.06, mood: 'determined', brazos: { d: [-40, 30], a: [-50, 30] }, piernas: { d: [45, 80], a: [35, 75] } }), 'inOut'],
    [0.7, P({ dy: -0.32, mood: 'happy', brazos: { d: [160, -10], a: [-160, 10] }, piernas: { d: [-5, 10], a: [5, 10] } }), 'out'],
    [1.0, P({ dy: 0.05, lean: 8, mood: 'happy', brazos: { d: [40, 30], a: [-40, 30] }, piernas: { d: [40, 70], a: [30, 65] } }), 'in'],
    [1.5, P({ mood: 'happy' }), 'inOut']] },
  correr: { dur: 0.7, ciclo: true, fases: { antic: [0, 0.17], contacto: [0.17, 0.35], reaccion: [0.35, 0.52], asentamiento: [0.52, 0.7] }, k: [
    [0, P({ lean: 12, mood: 'determined', brazos: { d: [-45, 85], a: [50, 85] }, piernas: { d: [45, 30], a: [-35, 70] } })],
    [0.35, P({ lean: 12, mood: 'determined', brazos: { d: [50, 85], a: [-45, 85] }, piernas: { d: [-35, 70], a: [45, 30] }, dy: -0.025 }), 'inOut'],
    [0.7, P({ lean: 12, mood: 'determined', brazos: { d: [-45, 85], a: [50, 85] }, piernas: { d: [45, 30], a: [-35, 70] } }), 'inOut']] },
  sentarse: { dur: 1.4, fases: { antic: [0, 0.3], contacto: [0.3, 0.8], reaccion: [0.8, 1.0], asentamiento: [1.0, 1.4] }, contacto: 0.8, k: [
    [0, P({})], [0.3, P({ lean: 12, brazos: { d: [30, 20], a: [20, 20] }, piernas: { d: [30, 40], a: [25, 35] }, dy: 0.04 }), 'inOut'],
    [0.8, P({ lean: -4, mood: 'calm', brazos: { d: [25, 50], a: [15, 50] }, piernas: { d: [88, 88], a: [84, 86] }, dy: 0.16 }), 'inOut'],
    [1.4, P({ lean: -2, mood: 'happy', brazos: { d: [20, 55], a: [12, 55] }, piernas: { d: [88, 88], a: [84, 86] }, dy: 0.16 }), 'inOut']] },
  dormir: { dur: 3.0, ciclo: true, fases: { antic: [0, 0.75], contacto: [0.75, 1.5], reaccion: [1.5, 2.25], asentamiento: [2.25, 3.0] }, k: [
    [0, P({ pivote: 'cadera', dy: 0.430, rot: -90, mood: 'sleepy', brazos: { d: [30, 60], a: [-20, 40] }, piernas: { d: [6, 10], a: [0, 6] } })],
    [1.5, P({ pivote: 'cadera', dy: 0.420, rot: -88, mood: 'sleepy', brazos: { d: [34, 60], a: [-18, 40] }, piernas: { d: [6, 10], a: [0, 6] } }), 'inOut'],
    [3.0, P({ pivote: 'cadera', dy: 0.430, rot: -90, mood: 'sleepy', brazos: { d: [30, 60], a: [-20, 40] }, piernas: { d: [6, 10], a: [0, 6] } }), 'inOut']] },
  comer: { dur: 1.6, ciclo: true, fases: { antic: [0, 0.4], contacto: [0.4, 0.8], reaccion: [0.8, 1.2], asentamiento: [1.2, 1.6] }, k: [
    [0, P({ mood: 'calm', brazos: { d: [45, 60] }, hold: 'pan' })], [0.8, P({ mood: 'happy', look: [0.2, -0.2], brazos: { d: [25, 135] }, hold: 'pan' }), 'inOut'],
    [1.6, P({ mood: 'calm', brazos: { d: [45, 60] }, hold: 'pan' }), 'inOut']] },
  beber: { dur: 2.0, fases: { antic: [0, 0.5], contacto: [0.5, 1.2], reaccion: [1.2, 1.6], asentamiento: [1.6, 2.0] }, k: [
    [0, P({ brazos: { d: [40, 60] }, hold: 'taza' })], [0.5, P({ lean: -6, look: [0.3, -0.5], brazos: { d: [30, 140] }, hold: 'taza' }), 'inOut'],
    [1.2, P({ lean: -8, mood: 'happy', look: [0.3, -0.6], brazos: { d: [32, 145] }, hold: 'taza' }), 'lin'], [2.0, P({ mood: 'happy', brazos: { d: [40, 60] }, hold: 'taza' }), 'inOut']] },
  escribir: { dur: 1.0, ciclo: true, fases: { antic: [0, 0.25], contacto: [0.25, 0.5], reaccion: [0.5, 0.75], asentamiento: [0.75, 1.0] }, k: [
    [0, P({ lean: 10, look: [0.4, 0.7], mood: 'determined', brazos: { d: [55, 40], a: [40, 60] }, hold: 'lapiz' })],
    [0.5, P({ lean: 10, look: [0.5, 0.7], mood: 'determined', brazos: { d: [62, 34], a: [40, 60] }, hold: 'lapiz' }), 'inOut'],
    [1.0, P({ lean: 10, look: [0.4, 0.7], mood: 'determined', brazos: { d: [55, 40], a: [40, 60] }, hold: 'lapiz' }), 'inOut']] },
  'mirar-telescopio': { dur: 2.0, fases: { antic: [0, 0.5], contacto: [0.5, 0.9], reaccion: [0.9, 1.4], asentamiento: [1.4, 2.0] }, k: [
    [0, P({})], [0.5, P({ lean: 6, brazos: { d: [70, 70], a: [50, 60] }, look: [1, -0.2] }), 'inOut'],
    [1.0, P({ lean: 7, mood: 'scared', brazos: { d: [70, 72], a: [50, 60] }, look: [1, -0.2] }), 'back'], [2.0, P({ lean: 6, mood: 'happy', brazos: { d: [70, 70], a: [50, 60] }, look: [1, -0.2] }), 'inOut']] },
  'mirar-microscopio': { dur: 2.0, fases: { antic: [0, 0.5], contacto: [0.5, 0.9], reaccion: [0.9, 1.4], asentamiento: [1.4, 2.0] }, k: [
    [0, P({})], [0.5, P({ lean: 24, brazos: { d: [55, 40], a: [45, 40] }, look: [0.6, 0.8] }), 'inOut'],
    [1.0, P({ lean: 26, mood: 'scared', brazos: { d: [55, 42], a: [45, 40] }, look: [0.6, 0.8] }), 'back'], [2.0, P({ lean: 24, mood: 'happy', brazos: { d: [55, 40], a: [45, 40] }, look: [0.6, 0.8] }), 'inOut']] },
};
export const LISTA_ACCIONES = Object.keys(ACCIONES);

/** pose de la acción en el tiempo t (s desde que empieza). Determinista: solo depende de t. */
export function accion(id, t) {
  const A = ACCIONES[id]; if (!A) throw new Error('acción desconocida: ' + id);
  let u = A.ciclo ? ((t % A.dur) + A.dur) % A.dur : Math.max(0, Math.min(A.dur, t));
  const K = A.k; if (u <= K[0][0]) return { ...K[0][1] };
  for (let i = 1; i < K.length; i++) if (u <= K[i][0]) { const [t0, p0] = K[i - 1], [t1, p1, e] = K[i]; return mezclar(p0, p1, EASE[e || 'inOut']((u - t0) / (t1 - t0))); }
  return { ...K[K.length - 1][1] };
}
export function faseEn(id, t) { const A = ACCIONES[id]; for (const [f, [a, b]] of Object.entries(A.fases)) if (t >= a && t < b) return f; return 'asentamiento'; }

// ═════════════════════════ PROPS que sostiene la mano (canal: silueta limpia, paleta cerrada) ═════════════════════════
/** caja en PÍXELES del lienzo de un prop de mano (radio 100·s local): la máscara del héroe no la cuenta como piel */
function cajaPropPx(g, s) { const T = g.getTransform(), r = 100 * s * Math.hypot(T.a, T.b); return [T.e - r, T.f - r, 2 * r, 2 * r]; }
export const PROPS_MANO = {
  caja: (g, s) => { g.fillStyle = '#B07A45'; g.fillRect(-60 * s, -95 * s, 120 * s, 95 * s); g.fillStyle = '#8A5A33'; g.fillRect(-60 * s, -60 * s, 120 * s, 14 * s); },
  pan: (g, s) => { g.fillStyle = '#D9A15B'; g.beginPath(); g.ellipse(14 * s, -6 * s, 30 * s, 20 * s, -0.3, 0, TAU); g.fill(); g.fillStyle = '#F2D29B'; g.beginPath(); g.ellipse(8 * s, -12 * s, 12 * s, 6 * s, -0.3, 0, TAU); g.fill(); },
  taza: (g, s) => { g.fillStyle = '#E7ECF1'; g.fillRect(-4 * s, -40 * s, 40 * s, 44 * s); g.strokeStyle = '#E7ECF1'; g.lineWidth = 7 * s; g.beginPath(); g.arc(40 * s, -18 * s, 11 * s, -1.4, 1.4); g.stroke(); g.fillStyle = '#7A4B2A'; g.fillRect(-1 * s, -38 * s, 34 * s, 7 * s); },
  lapiz: (g, s) => { g.save(); g.rotate(0.6); g.fillStyle = '#F2B23E'; g.fillRect(0, -5 * s, 56 * s, 10 * s); g.fillStyle = '#F2D29B'; g.beginPath(); g.moveTo(56 * s, -5 * s); g.lineTo(70 * s, 0); g.lineTo(56 * s, 5 * s); g.fill(); g.restore(); },
};

// ═════════════════════════ PIELES ═════════════════════════
/** caja del cuerpo para el registro (en coordenadas de la escena) */
function cajaCuerpo(x, y, h) { return { x: x - h * 0.34, y: y - h * 1.02, w: h * 0.68, h: h * 1.04 }; }
function conRaiz(g, pose, x, y, h, dir, fn) {
  const px = x + (pose.dx || 0) * h * dir, py = y + (pose.dy || 0) * h, piv = pose.pivote === 'cadera' ? [px, py - h * 0.46] : [px, py];
  g.save(); g.translate(piv[0], piv[1]); g.rotate(rad((pose.rot || 0) * dir));
  g.translate(-piv[0], -piv[1]); fn(px, py); g.restore();
}
/** rasgo tinta del secundario (Stick): sobre la cabeza de person(), siguiendo su inclinación (lean alrededor de la cadera) */
function rasgoStick(g, rasgo, x, y, h, d, lean) {
  if (!rasgo) return;
  const r = h * 0.105, hipY = y - h * 0.46, hx = x + d * r * 0.08, hy = y - h * 0.77 - r * 1.12;
  g.save(); g.translate(x, hipY); g.rotate(rad(lean * d)); g.translate(-x, -hipY); g.fillStyle = INK; g.strokeStyle = INK; g.lineCap = 'round';
  if (rasgo === 'pelo') { g.lineWidth = r * 0.22; for (const k of [-0.55, -0.15, 0.25]) { g.beginPath(); g.moveTo(hx + k * r * d, hy - r * 0.85); g.lineTo(hx + (k - 0.25) * r * d, hy - r * 1.35); g.stroke(); } }
  else if (rasgo === 'moño') { g.beginPath(); g.arc(hx - d * r * 0.55, hy - r * 0.85, r * 0.42, 0, TAU); g.fill(); }
  else if (rasgo === 'barba') { g.beginPath(); g.moveTo(hx - r * 0.55, hy + r * 0.55); g.quadraticCurveTo(hx + d * r * 0.25, hy + r * 1.75, hx + d * r * 0.95, hy + r * 0.45); g.closePath(); g.fill(); }
  g.restore();
}
/** STICK: la pose del rig dibujada con person() de producción. o: { x, y (suelo), h (alto), dir, rasgo, blink } */
export function stickPose(pose, o) {
  const g = ctx, { x, y, h = 540, dir = 1, rasgo = null } = o;
  if (rasgo && !RASGOS.includes(rasgo)) throw new Error(`rasgo «${rasgo}» no aprobado (aprobados: ${RASGOS.join(', ')})`);
  if (PRUEBA.diferir && !o.__diferido) { const T = g.getTransform(), a = g.globalAlpha; PRUEBA.diferidos.push(() => { g.save(); g.setTransform(T); g.globalAlpha = a; stickPose(pose, { ...o, __diferido: true }); g.restore(); }); return; }
  if (OCULTAR.heroe) return;
  const B = abrirBloque('heroe', { piel: 'stick', variante: 'canal', rasgo });
  conRaiz(g, pose, x, y, h, dir, (px, py) => {
    const hold = pose.hold && PROPS_MANO[pose.hold] ? (hx, hy) => { const pb = abrirBloque('prop', { id: 'mano.' + pose.hold }); g.save(); g.translate(hx, hy); PROPS_MANO[pose.hold](g, h / 540); const cp = cajaPropPx(g, h / 540); g.restore(); cerrarBloque(pb, { cajaPx: cp }); } : undefined;
    person({ x: px, y: py, h, dir, mood: pose.mood, look: pose.look, lean: pose.lean, blink: o.blink || 0,
      arms: { L: pose.brazos.a, R: pose.brazos.d }, legs: { L: pose.piernas.a, R: pose.piernas.d }, hold });
    rasgoStick(g, rasgo, px, py, h, dir, pose.lean || 0);
    if (o.accesorio) {   // aprobado solo por tema (la puerta lo valida): sobre la cabeza de person(), siguiendo su inclinación
      const r = h * 0.105, hipY = py - h * 0.46; g.save(); g.translate(px, hipY); g.rotate(rad((pose.lean || 0) * dir)); g.translate(-px, -hipY);
      dibujarAccesorio(o.accesorio, px + dir * r * 0.08, py - h * 0.77 - r * 1.12, r, 'stick'); g.restore();
    }
  });
  cerrarBloque(B, { caja: cajaCuerpo(x + (pose.dx || 0) * h * dir, y, h) });
}
// mood (cara de person) → canales de la cara Inside Out
const CARA_IO = { calm: {}, happy: { smile: 0.85, brow: 0.2 }, scared: { brow: 1, bocaO: 0.65, smile: -0.4, ojo: 1.2 }, worried: { brow: -0.45, smile: -0.25 },
  determined: { brow: -0.6, smile: -0.35 }, sleepy: { lid: 0.85, smile: 0.1 } };
/** INSIDE OUT: la MISMA pose del rig con la piel rayos X. o: { x, y, s (escala del esqueleto), dir, rasgo, luz, t } */
export function insideOutPose(pose, o) {
  let salida;
  const g = ctx, { x, y, s = 0.78, dir = 1, rasgo = null, t = 0 } = o, h = 692 * s;
  if (rasgo && !RASGOS.includes(rasgo)) throw new Error(`rasgo «${rasgo}» no aprobado`);
  const Pp = PROP;
  conRaiz(g, pose, x, y, h, dir, (px, py) => {
    const fk = (base, [a1, a2], l1, l2) => { const e = [base[0] + Math.sin(rad(a1)) * l1 * dir, base[1] + Math.cos(rad(a1)) * l1]; return [e[0] + Math.sin(rad(a1 + a2)) * l2 * dir, e[1] + Math.cos(rad(a1 + a2)) * l2]; };
    const hipY = py - (Pp.pie + Pp.muslo + Pp.canilla) * s, shY = hipY - Pp.torso * s;
    const sh = (k) => [px + (k ? 1 : -1) * Pp.hombro * s, shY + 14 * s], hip = (k) => [px + (k ? 1 : -1) * Pp.cadera * s, hipY];
    const kd = dir > 0 ? 1 : 0, ka = 1 - kd;                                   // brazo/pierna delantero = el del lado al que mira
    const manos = { [kd]: fk(sh(kd), pose.brazos.d, Pp.brazo * s, Pp.antebrazo * s), [ka]: fk(sh(ka), pose.brazos.a, Pp.brazo * s, Pp.antebrazo * s) };
    const pies = { [kd]: fk(hip(kd), [pose.piernas.d[0], -pose.piernas.d[1]], Pp.muslo * s, Pp.canilla * s), [ka]: fk(hip(ka), [pose.piernas.a[0], -pose.piernas.a[1]], Pp.muslo * s, Pp.canilla * s) };
    const poseFn = (tt) => ({ ...poseBase(tt, { blinkSeed: o.blinkSeed || 3 }), ...CARA_IO[pose.mood || 'calm'], lean: rad(pose.lean || 0) * dir * 0.8, look: pose.look ? [pose.look[0] * dir, pose.look[1]] : [0, 0],
      armL: { target: manos[0] }, armR: { target: manos[1] }, handL: 'abierta', handR: pose.hold ? 'puño' : 'abierta',
      feet: [(pies[0][0] - px) / s, (pies[1][0] - px) / s], pieAlto: [Math.max(0, (py - pies[0][1]) / s - Pp.pie), Math.max(0, (py - pies[1][1]) / s - Pp.pie)] });
    const J = heroeInsideOut(t, px, py, s, poseFn, { luz: o.luz });
    if (J && !OCULTAR.heroe) {
      if (rasgo) rasgoIO(g, rasgo, J, s);
      if (o.accesorio) dibujarAccesorio(o.accesorio, J.head.c[0], J.head.c[1], J.head.r, 'insideOut');
      if (pose.hold && PROPS_MANO[pose.hold]) { const w = J.arms[kd].wr, pb = abrirBloque('prop', { id: 'mano.' + pose.hold }); g.save(); g.translate(w[0], w[1]); PROPS_MANO[pose.hold](g, s / 0.78); const cp = cajaPropPx(g, s / 0.78); g.restore(); cerrarBloque(pb, { cajaPx: cp }); }
    }
    salida = J;
  });
  return salida;   // esqueleto (cabeza, manos…) para colocar props; undefined si el héroe está oculto
}
function rasgoIO(g, rasgo, J, s) {
  const B = abrirBloque('heroe', { piel: 'insideOut', rasgo }), { c } = J.head, R = PROP.cabeza * s;
  g.save(); g.fillStyle = '#3B2A20';                                            // C.hair de lib.js de producción
  if (rasgo === 'moño') { g.beginPath(); g.arc(c[0], c[1] - R * 1.05, R * 0.38, 0, TAU); g.fill(); }
  else if (rasgo === 'barba') { g.beginPath(); g.moveTo(c[0] - R * 0.7, c[1] + R * 0.35); g.quadraticCurveTo(c[0], c[1] + R * 1.45, c[0] + R * 0.7, c[1] + R * 0.35); g.quadraticCurveTo(c[0], c[1] + R * 0.85, c[0] - R * 0.7, c[1] + R * 0.35); g.fill(); }
  else if (rasgo === 'pelo') { for (const k of [-0.5, 0, 0.5]) { g.beginPath(); g.ellipse(c[0] + k * R, c[1] - R * 0.98, R * 0.3, R * 0.2, k * 0.6, 0, TAU); g.fill(); } }
  g.restore(); cerrarBloque(B, { caja: { x: c[0] - R, y: c[1] - R * 1.5, w: R * 2, h: R * 3 } });
}
