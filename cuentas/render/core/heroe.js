// heroe.js (tanda 4) — el PROTAGONISTA ACTÚA LA FRASE. Capa fina sobre el rig de acciones.js (sin tocarlo):
// cada frase del guion declara `hace` (id de ACCIONES o pose de la BIBLIOTECA) y opcionalmente `emocion` (mood de person()).
// La pose arranca en la palabra clave y se MEZCLA desde lo que hacía la frase anterior (sin saltos); la mirada va por
// defecto al hilo. Nunca se escala al héroe (anti-pulso): solo ángulos del rig, dx/dy y rotación.
//   Stick Story → stickPose (cabeza tinta, ojos/boca blancos) · Inside Out → insideOutPose (piel rayos X fija).
import { clamp, lerp, eob } from './lib.js';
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

function mezcla(a, b, u, uB = u, uL = u) {   // u mueve cuerpo/piernas/mirada; uB (opcional, tanda 5) mueve los brazos: llegan después y pueden pasarse (<1,1)
  const par = (x, y, k = u) => [lerp(x[0], y[0], k), lerp(x[1], y[1], k)];
  return { brazos: { d: par(a.brazos.d, b.brazos.d, uB), a: par(a.brazos.a, b.brazos.a, uB) }, piernas: { d: par(a.piernas.d, b.piernas.d), a: par(a.piernas.a, b.piernas.a) },
    lean: lerp(a.lean, b.lean, u), rot: lerp(a.rot, b.rot, u), dx: lerp(a.dx, b.dx, u), dy: lerp(a.dy, b.dy, u), look: par(a.look, b.look, uL),
    mood: u < 0.5 ? a.mood : b.mood, pivote: b.pivote, hold: u < 0.5 ? a.hold : b.hold };
}
export const LISTA_HACE = [...Object.keys(BIBLIOTECA), ...Object.keys(ACCIONES)];
export const hayHace = (id) => LISTA_HACE.includes(id);

function propia(pl, lt, look) {
  const id = pl.hace || 'reposo';
  const p = BIBLIOTECA[id] ? BIBLIOTECA[id](lt) : accion(id, lt);
  return { ...p, look: p.look || look, mood: pl.emocion || p.mood };
}
/** pose del héroe en t para un plano {hace, emocion, kw, at, prev}. look = mirada por defecto (al hilo). Función pura de t.
 *  v5 (tanda 5): anticipación (contra-movimiento 0,16 s antes de la clave), cuerpo 0,42 s y brazos 0,06 s después con sobrepaso, y vida en el sostenido. */
export function poseDe(pl0, t, look = [0.3, 0], v5 = false) {
  const pl = v5 && pl0.kwPose !== undefined ? { ...pl0, kw: pl0.kwPose } : pl0;   // v5: si el ancla del héroe cambia en el plano, la pose cambia con el plano (no con la palabra clave)
  const lt = Math.max(0, t - pl.kw), own = propia(pl, lt, look);
  if (!v5) {
    if (!pl.prev) return own;
    const u = EASE(clamp(lt / 0.5)); if (u >= 1) return own;
    return mezcla(poseDe(pl.prev, t, look), own, u);
  }
  const vivo = (p) => ({ ...p, lean: p.lean + 1.3 * Math.sin(lt * 1.9), dx: p.dx + 0.004 * Math.sin(lt * 0.9 + 1), look: [p.look[0] + 0.08 * Math.sin(lt * 0.77), p.look[1] + 0.05 * Math.sin(lt * 1.13)] });   // 1,3 + resp 1,2 = 2,5° máx
  const ownV = vivo(own);
  if (!pl.prev) return ownV;
  const uC = EASE(clamp(lt / 0.42)), uB = clamp(eob(clamp((lt - 0.06) / 0.5)), 0, 1.1);
  if (lt >= 0.56) return ownV;
  const pv = poseDe(pl.prev, t, look, true), o0 = propia(pl, 0, look);
  // anticipación: la pose previa se carga 12 % en contra de la nueva; la envolvente A sube en [kw-0,16, kw] (sin pasar del inicio del plano) y se queda: no hay salto en kw
  const t0 = Math.max(pl.kw - 0.16, pl.at ?? -1e9), Aend = clamp((pl.kw - t0) / 0.16), A = t < pl.kw ? Aend * EASE(clamp((t - t0) / Math.max(pl.kw - t0, 1e-6))) : Aend, c = 0.12 * A;
  const contra = { ...pv, lean: pv.lean + c * (pv.lean - o0.lean), dy: pv.dy + 0.008 * A, brazos: { d: pv.brazos.d.map((v, i) => v + c * (v - o0.brazos.d[i])), a: pv.brazos.a.map((v, i) => v + c * (v - o0.brazos.a[i])) } };
  const uL = EASE(clamp((t - Math.max(pl.kw - 0.12, pl.at ?? -1e9)) / 0.3));   // los ojos llegan antes que el cuerpo (0,12 s antes de la clave)
  return mezcla(contra, ownV, uC, uB, uL);
}
/** vector de mirada (pantalla, -1..1) desde la cabeza del héroe hacia un punto del mundo */
export function mirar(cabeza, punto) { return [clamp((punto.x - cabeza[0]) / 420, -1, 1), clamp((punto.y - cabeza[1]) / 420, -1, 1)]; }

/** dibuja al héroe. o: { piel, x, y (suelo), h (Stick) | s (Inside Out), dir, t, alfa } */
export function dibujar(pose, o) {
  const dir = o.dir || 1, blink = o.blink !== undefined ? o.blink : (o.t % 3.7) < 0.12 ? 1 : 0;
  if (o.piel === 'insideOut') return insideOutPose({ ...pose, look: [pose.look[0] * dir, pose.look[1]] }, { x: o.x, y: o.y, s: o.s ?? 0.78, dir, t: o.t });
  return stickPose(pose, { x: o.x, y: o.y, h: o.h ?? 540, dir, blink });
}
