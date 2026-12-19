// zonas.js — DÓNDE VA LA ACCIÓN de cada pieza y dónde va el subtítulo para no taparla.
// Las cajas se MIDEN (catalogo/zonas.mjs → zonas-datos.js), no se estiman. Uso en una escena:
//   const caja = cajaPieza('animal.pulpo', { x: 330, y: 900, s: 1.35 });         // caja en coordenadas de la escena
//   const zona = zonaSubtitulo([caja, cajaHeroe], zonaAnterior);                    // 'top' | 'bottom' (caption-zone.js)
//   encajar('historia.barco', ZONA_ACCION.bottom) → { x, y, s } para que la pieza entre entera en la zona libre
// La puerta de identidad lo verifica igual por píxeles (acción bajo el subtítulo > 15 % = FAIL; frame 0 con el protagonista < 3 % = FAIL).
import { ZONAS } from './zonas-datos.js';
import { chooseCaptionZone, captionBox } from './caption-zone.js';

/** zona libre para la acción según dónde vaya el subtítulo (entre la UI de arriba y la caja del subtítulo) */
export const ZONA_ACCION = {
  bottom: { x: 60, y: 230, w: 840, h: captionBox('bottom').y - 240 },                         // subtítulo abajo → acción arriba/centro
  top: { x: 60, y: captionBox('top').y + captionBox('top').h + 10, w: 840, h: 1530 - (captionBox('top').y + captionBox('top').h + 10) },
};
export function zonaDe(id) { return ZONAS[id] || null; }
/** caja (x, y, w, h) de la acción de una pieza dibujada con o = { x, y, s | r } (mismas coordenadas que la escena) */
export function cajaPieza(id, o = {}) {
  const z = ZONAS[id]; if (!z) return null;
  const k = z.base === 'r' ? (o.r ?? 1) : (o.s ?? 1), [rx, ry, rw, rh] = z.rel;
  return { x: (o.x ?? 540) + rx * k, y: (o.y ?? 900) + ry * k, w: rw * k, h: rh * k };
}
/** zona del subtítulo que no tapa ninguna de las cajas dadas (alterna si las dos están libres) */
export function zonaSubtitulo(cajas = [], prev = null) { return chooseCaptionZone({ heroes: cajas.filter(Boolean) }, prev); }
/** ancla y escala para que la pieza ENTRE ENTERA en una zona (centrada); escala máxima = sMax */
export function encajar(id, zona = ZONA_ACCION.bottom, sMax = 2) {
  const z = ZONAS[id]; if (!z) return null; const [rx, ry, rw, rh] = z.rel, k = Math.min(sMax, zona.w / rw, zona.h / rh);
  return { x: zona.x + zona.w / 2 - (rx + rw / 2) * k, y: zona.y + zona.h / 2 - (ry + rh / 2) * k, [z.base]: k };
}
