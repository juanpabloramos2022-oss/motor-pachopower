// horno.js (tanda 6 · T2) — capas ESTÁTICAS horneadas una vez en un lienzo y luego solo drawImage (cero gradientes/paths por fotograma).
//   hornear(clave, { caja: [x, y, w, h] /*mundo*/, escala = 1 /*px por unidad de mundo*/, blur = 0 /*unidades de mundo*/ }, dibujar) → { canvas, caja, escala, bytes }
// `dibujar(g)` pinta en coordenadas de MUNDO; mientras corre, el `ctx` compartido de lib.js apunta a `g` (las piezas del motor dibujan con ese ctx), y se restaura siempre.
// Caché LRU con techo HORNO_MB POR PROCESO (cada worker de capture-v2 tiene el suyo). Valor fijado por T0: banco-v6 midió (2850 − pico − 150)/2 = 108 MB en el master v5 → 96 con margen.
// Una capa que por sí sola supera el techo lanza error (no se degrada en silencio). `?off=horno` (hornoActivo(false)) la desactiva: las capas se dibujan en vivo.
import { ctx, setCtx } from './lib.js';

export const HORNO_MB = 96;
const TECHO = HORNO_MB * 2 ** 20, C = new Map();
let activo = true, total = 0, aciertos = 0, fallos = 0, evicciones = 0;
export const hornoActivo = (b) => (b === undefined ? activo : (activo = !!b));

export function hornear(clave, { caja, escala = 1, blur = 0 }, dibujar) {
  const hit = C.get(clave); if (hit) { C.delete(clave); C.set(clave, hit); aciertos++; return hit; }   // la usada reciente pasa al final (LRU)
  fallos++;
  const pad = Math.ceil(3 * blur), x = caja[0] - pad, y = caja[1] - pad, w = caja[2] + 2 * pad, h = caja[3] + 2 * pad;   // el blur necesita margen para no recortarse
  const cw = Math.max(1, Math.ceil(w * escala)), ch = Math.max(1, Math.ceil(h * escala)), bytes = cw * ch * 4;
  if (bytes > TECHO) throw new Error(`[v6/horno] la capa «${clave}» pesa ${(bytes / 2 ** 20).toFixed(0)} MB y supera el techo de ${HORNO_MB} MB: achica su caja o su escala`);
  while (total + bytes > TECHO && C.size) { const [k0, v0] = C.entries().next().value; C.delete(k0); total -= v0.bytes; evicciones++; }
  const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
  const g = cv.getContext('2d'); g.scale(escala, escala); g.translate(-x, -y); if (blur > 0) g.filter = `blur(${blur * escala}px)`;   // el filtro del canvas va en px de dispositivo
  const prev = ctx; setCtx(g); try { dibujar(g); } finally { setCtx(prev); }
  const e = { canvas: cv, caja: [x, y, w, h], escala, bytes }; C.set(clave, e); total += bytes; return e;
}
export const horno = () => ({ mb: +(total / 2 ** 20).toFixed(1), n: C.size, aciertos, fallos, evicciones, techoMB: HORNO_MB, activo });

/** Para piezas sueltas (props, sprites): hornea `dibujar` UNA vez a la escala de pantalla actual (la del ctx, redondeada hacia arriba a pasos de 0,25; `k` = fracción, p.ej. 0,5 para cosas suaves) y la estampa con drawImage.
 *  Lo mide micro-6b: gana en materiales estáticos grandes (piedra, semitono) y sprites repetidos (moneda); no en degradados baratos. Con ?off=horno dibuja en vivo. `caja` en coordenadas del ctx actual. */
export function horneada(clave, caja, dibujar, { k = 1, blur = 0 } = {}) {
  if (!activo) return dibujar();
  const T = ctx.getTransform(), esc = Math.ceil(Math.hypot(T.a, T.b) * 4) / 4, e = hornear(`${clave}|${esc}|${k}`, { caja, escala: esc * k, blur }, dibujar);
  ctx.drawImage(e.canvas, e.caja[0], e.caja[1], e.caja[2], e.caja[3]);
}
