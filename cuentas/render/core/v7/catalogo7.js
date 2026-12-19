// catalogo7.js (tanda 7c.2) — ADAPTADOR del catálogo v6 al motor v7. Las piezas y fondos viejos son funciones (lt, o) que dibujan en el ctx actual con o = {x, y (centro), s, piel, …};
// las piezas v7 reciben (S) y declaran caja/base/capa. Aquí se cruzan:
//   pieza7('objeto.huevo', { id, caja, s?, piel?, …opts }) → pieza v7 (capa sujeto por defecto: lleva sombra, luz de borde y rebote); lt = S.t − S.tPieza; x,y = centro de la caja.
//   fondo7('planeta.bosque', opts) → capa d = 0 de un lugar (el fondo del catálogo escalado para cubrir el mundo, horneado a media resolución).
//   lugarConFondo('estudio', 'fondo.espacio', {hora}) → lugar de la biblioteca con su capa 0 cambiada por el fondo del catálogo (las demás capas, luz y clave se conservan).
//   CATALOGO7 = { id → fn } (ids con prefijo: objeto.*, animal.*, cuerpo.*, espacio.*, historia.*, efecto.*, prop.*) · FONDOS7 = { id → fn }.
import { ctx } from '../lib.js';
import { PIEZAS_OBJETOS, FONDOS_OBJETOS } from '../objetos.js';
import { PIEZAS_ANIMALES, FONDOS_ANIMALES } from '../animales.js';
import { PIEZAS_CUERPO, FONDOS_CUERPO } from '../cuerpo.js';
import { PIEZAS_ESPACIO, FONDOS_ESPACIO } from '../espacio.js';
import { PIEZAS_HISTORIA, FONDOS_PLANETA } from '../historia.js';
import { FONDOS } from '../fondos.js';
import { lugar } from './lugares.js';

export const CATALOGO7 = { ...PIEZAS_OBJETOS, ...PIEZAS_ANIMALES, ...PIEZAS_CUERPO, ...PIEZAS_ESPACIO, ...PIEZAS_HISTORIA };
export const FONDOS7 = { ...FONDOS_OBJETOS, ...FONDOS_ANIMALES, ...FONDOS_CUERPO, ...FONDOS_ESPACIO, ...FONDOS_PLANETA, ...FONDOS };
const err = (cod, m) => { throw new Error(`[v7/${cod}] ${m}`); };

/** pieza v7 que dibuja una pieza del catálogo v6. opts: id, caja (obligatoria), capa, base, principal, cumple, en, s, piel, y lo que acepte la pieza del catálogo. */
export function pieza7(idCat, { id, caja, capa = 'sujeto', base, principal = false, cumple, en, fin, texto, ...opts } = {}) {
  const fn = CATALOGO7[idCat]; if (!fn) err('catalogo', `la pieza «${idCat}» no existe en el catálogo (${Object.keys(CATALOGO7).join(', ')})`);
  if (!caja) err('catalogo', `${id ?? idCat}: falta la caja`);
  const p = { id: id ?? idCat, tipo: 'objeto', capa, caja: { ...caja }, base: base ?? caja.y + caja.h, principal, cumple, en, fin, texto,
    dibuja(S) { fn(Math.max(0, S.t - (S.tPieza ?? 0)), { x: caja.x + caja.w / 2, y: caja.y + caja.h / 2, piel: 'stick', ...opts }); } };
  p.dibujar = p.dibuja; return p;
}

/** capa d = 0 con el fondo del catálogo, escalado ×1,9 desde el centro de la pantalla v6 para cubrir el mundo visible con cámara de 0,7 a 1,9 */
export function fondo7(idCat, opts = {}) {
  const fn = FONDOS7[idCat]; if (!fn) err('catalogo', `el fondo «${idCat}» no existe en el catálogo (${Object.keys(FONDOS7).join(', ')})`);
  return { d: 0, caja: [-1500, -2000, 4000, 4500], escala: 0.5, dibujar: () => { ctx.save(); ctx.translate(540, 960); ctx.scale(1.9, 1.9); ctx.translate(-540, -960); fn(0, { piel: 'stick', ...opts }); ctx.restore(); } };
}

/** lugar de la biblioteca (`base`) con la capa 0 cambiada por un fondo del catálogo */
export function lugarConFondo(base, idCat, o = {}) {
  const l = lugar(base, o), c0 = fondo7(idCat, o.fondo); const bajo = l.capas[0].dibujar;
  l.capas[0] = { ...c0, dibujar: () => { bajo(); c0.dibujar(); } };   // primero el cielo/piso del lugar (cubre todo), luego el fondo del catálogo encima
  return l;
}
