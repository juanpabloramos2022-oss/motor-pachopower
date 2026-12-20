// ancla3d.js (tanda 7f.6) — clava piezas 2D a puntos del mundo 3D. proyecta(punto3d) → pantalla {x, y} en px lógicos 1080×1920 (null si el punto queda detrás de la cámara).
// `clavar(pieza, ancla, {dx, dy})`: la pieza (caja en MUNDO 2D) se dibuja desplazada para que el centro de su caja quede sobre la proyección del punto en ese fotograma.
import { W, H, ctx } from '../../lib.js';
export function proyecta(camara, punto) {
  camara.updateMatrixWorld(); camara.updateProjectionMatrix();
  const v = punto.clone ? punto.clone() : new camara.position.constructor(...punto); v.project(camara);
  if (v.z > 1 || v.z < -1) return null;
  return { x: (v.x * 0.5 + 0.5) * W, y: (1 - (v.y * 0.5 + 0.5)) * H };
}
/** pantalla → mundo 2D del beat (inversa de (mundo − cam)·z + (W/2, H/2)) */
export const aMundo2d = (p, cam) => ({ x: (p.x - W / 2) / cam[2] + cam[0], y: (p.y - H / 2) / cam[2] + cam[1] });
/** envuelve pieza.dibuja: `lug.camaraEn(S)` da la cámara 3D del fotograma; `punto` es [x,y,z] de mundo 3D */
export function clavar(pieza, lug, punto, { dx = 0, dy = 0 } = {}) {
  const dib = pieza.dibuja, c0 = { x: pieza.caja.x + pieza.caja.w / 2, y: pieza.caja.y + pieza.caja.h / 2 };
  pieza.dibuja = pieza.dibujar = function (S) {
    const cam3 = lug.camaraEn(S), p = cam3 && proyecta(cam3, lug.THREE ? new lug.THREE.Vector3(...punto) : punto); if (!p) return;
    const q = aMundo2d(p, S.cam); ctx.save(); ctx.translate(q.x - c0.x + dx, q.y - c0.y + dy); dib.call(this, S); ctx.restore(); };
  pieza.ancla = { punto, dx, dy };
  return pieza;
}
