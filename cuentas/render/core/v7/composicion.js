// composicion.js (tanda 7c.3) — marco de composición del motor v7: pasa de PANTALLA a MUNDO para un encuadre. Lo usan los módulos que escribe nacer7 y las escenas a mano.
// Pantalla = (mundo − cam)·z + (540, 960); planificar7 pone la cámara en `foco` (y lo baja a la banda de escena, centro 1105). Con foco = [540, FY]:
//   pantalla x = 540 + (mundo x − 540)·z,  pantalla y = 1105 + (mundo y − FY)·z.   FY se elige para que el piso del mundo (SUELO = 1500) caiga en la pantalla `PISO`.
// Retícula (pantalla): subtítulo arriba (top7), etiqueta y 520–640, escena y 680–1530, x 40–900 (el riel de UI empieza en 905).
import { ZOOM } from './plano7.js';
import { SUELO } from './lugares.js';

export const PISO = 1440, BANDA = { x0: 40, x1: 900, y0: 690, y1: 1530 };
/** marco('medio') → { z, foco, caja(sx,sy,sw,sh), suelo(sx,sw,sh), x(sx), h(sh), base } con todo en MUNDO a partir de rectángulos de PANTALLA */
export function marco(encuadre, { piso = PISO } = {}) {
  const z = ZOOM[encuadre]; if (!z) throw new Error(`[v7/encuadre] «${encuadre}» no existe (${Object.keys(ZOOM).join(' | ')})`);
  const FY = SUELO - (piso - 1105) / z, X = (sx) => 540 + (sx - 540) / z, Y = (sy) => FY + (sy - 1105) / z;
  return { z, foco: [540, Math.round(FY)], base: SUELO,
    caja: (sx, sy, sw, sh) => ({ x: Math.round(X(sx)), y: Math.round(Y(sy)), w: Math.round(sw / z), h: Math.round(sh / z) }),
    suelo: (sx, sw, sh) => ({ x: Math.round(X(sx)), y: SUELO - Math.round(sh / z), w: Math.round(sw / z), h: Math.round(sh / z) }),   // objeto apoyado en el piso: su base es el piso del mundo
    x: (sx) => Math.round(X(sx)), h: (sh) => Math.round(sh / z) };
}
