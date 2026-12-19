// heroe.js (tanda 4) — el PROTAGONISTA ACTÚA LA FRASE. Capa fina sobre el rig de acciones.js (sin tocarlo):
// cada frase del guion declara `hace` (id de ACCIONES o pose de la BIBLIOTECA) y opcionalmente `emocion` (mood de person()).
// La pose arranca en la palabra clave y se MEZCLA desde lo que hacía la frase anterior (sin saltos); la mirada va por
// defecto al hilo. Nunca se escala al héroe (anti-pulso): solo ángulos del rig, dx/dy y rotación.
//   Stick Story → stickPose (cabeza tinta, ojos/boca blancos) · Inside Out → insideOutPose (piel rayos X fija).
import { clamp, lerp } from './lib.js';
import { REPOSO, ACCIONES, accion, stickPose, insideOutPose } from './acciones.js';

const P = (o) => ({ ...REPOSO, look: null, ...o, brazos: { ...REPOSO.brazos, ...(o.brazos || {}) }, piernas: { ...REPOSO.piernas, ...(o.piernas || {}) } });
const EASE = (u) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
const resp = (lt) => Math.sin(lt * 1.9) * 1.2;                            // respiración: ±1,2° de lean (vida en el sostenido)

/** biblioteca corta: nombre → (lt s desde la palabra clave) → pose. Los ids de ACCIONES también valen en `hace`. */
export const BIBLIOTECA = {
  reposo: (lt) => P({ lean: resp(lt) }),
  señala: (lt) => P({ mood: 'worried', lean: 4 + resp(lt), brazos: { d: [105 + 4 * Math.sin(lt * 2.2), -4] } }),
  'mira-arriba': (lt) => P({ lean: -4 + resp(lt), look: [0.2, -0.9], brazos: { d: [14, 18], a: [-10, 14] } }),
  encoge: (lt) => P({ mood: 'worried', lean: 3 + resp(lt), dy: 0.012, brazos: { d: [38, 74], a: [-38, 74] } }),
  'manos-arriba': (lt) => P({ mood: 'happy', lean: resp(lt), brazos: { d: [158 + 4 * Math.sin(lt * 5), -10], a: [-158 - 4 * Math.sin(lt * 5), 10] } }),
  bosteza: (lt) => P({ mood: 'sleepy', lean: -5 + resp(lt), look: [0.2, -0.3], brazos: { d: [28, 138 + 4 * Math.sin(lt * 2)], a: [-8, 14] } }),
  tambalea: (lt) => { const k = Math.min(1, lt * 1.2); return P({ mood: 'worried', lean: 9 * Math.sin(lt * 3.1) * k, dx: 0.022 * Math.sin(lt * 3.1 + 0.8) * k,
    brazos: { d: [58 + 10 * Math.sin(lt * 3.1), 10], a: [-58 - 10 * Math.sin(lt * 3.1), 10] }, piernas: { d: [8 * Math.sin(lt * 3.1), 6], a: [-8 * Math.sin(lt * 3.1), 6] } }); },
  cabecea: (lt) => { const ph = (lt % 2.6) / 2.6, d = ph < 0.72 ? 15 * Math.pow(ph / 0.72, 2) : 15 * (1 - clamp((ph - 0.72) / 0.08)); return P({ mood: ph < 0.72 ? 'sleepy' : 'scared', lean: d, brazos: { d: [12, 20], a: [-10, 16] } }); },
  firme: (lt) => P({ mood: 'determined', lean: resp(lt), brazos: { d: [8, 10], a: [-8, 10] } }),
};

function mezcla(a, b, u) {
  const par = (x, y) => [lerp(x[0], y[0], u), lerp(x[1], y[1], u)];
  return { brazos: { d: par(a.brazos.d, b.brazos.d), a: par(a.brazos.a, b.brazos.a) }, piernas: { d: par(a.piernas.d, b.piernas.d), a: par(a.piernas.a, b.piernas.a) },
    lean: lerp(a.lean, b.lean, u), rot: lerp(a.rot, b.rot, u), dx: lerp(a.dx, b.dx, u), dy: lerp(a.dy, b.dy, u), look: par(a.look, b.look),
    mood: u < 0.5 ? a.mood : b.mood, pivote: b.pivote, hold: u < 0.5 ? a.hold : b.hold };
}
export const LISTA_HACE = [...Object.keys(BIBLIOTECA), ...Object.keys(ACCIONES)];
export const hayHace = (id) => LISTA_HACE.includes(id);

function propia(pl, lt, look) {
  const id = pl.hace || 'reposo';
  const p = BIBLIOTECA[id] ? BIBLIOTECA[id](lt) : accion(id, lt);
  return { ...p, look: p.look || look, mood: pl.emocion || p.mood };
}
/** pose del héroe en t para un plano {hace, emocion, kw, prev}. look = mirada por defecto (al hilo). Función pura de t. */
export function poseDe(pl, t, look = [0.3, 0]) {
  const lt = Math.max(0, t - pl.kw), own = propia(pl, lt, look);
  if (!pl.prev) return own;
  const u = EASE(clamp(lt / 0.5)); if (u >= 1) return own;
  return mezcla(poseDe(pl.prev, t, look), own, u);
}
/** vector de mirada (pantalla, -1..1) desde la cabeza del héroe hacia un punto del mundo */
export function mirar(cabeza, punto) { return [clamp((punto.x - cabeza[0]) / 420, -1, 1), clamp((punto.y - cabeza[1]) / 420, -1, 1)]; }

/** dibuja al héroe. o: { piel, x, y (suelo), h (Stick) | s (Inside Out), dir, t, alfa } */
export function dibujar(pose, o) {
  const dir = o.dir || 1, blink = (o.t % 3.7) < 0.12 ? 1 : 0;
  if (o.piel === 'insideOut') return insideOutPose({ ...pose, look: [pose.look[0] * dir, pose.look[1]] }, { x: o.x, y: o.y, s: o.s ?? 0.78, dir, t: o.t });
  return stickPose(pose, { x: o.x, y: o.y, h: o.h ?? 540, dir, blink });
}
