// paralaje.js (tanda 5) — capas de fondo con profundidad d (0 = infinito, 1 = pegado al héroe). El fondo del mundo v5 recibe S con
// S.cam / S.suelo / S.cic puestos por main.js. Función pura de la cámara: no añade movimiento propio (anti-pulso, bucle exacto).
//   fondo(S) { paralaje(S, 0.3, () => colinas(), { bruma: '#C9D3DC' }); paralaje(S, 0.6, () => pinos(), { bruma: '#C9D3DC' }); }
// bruma (opcional): tras dibujar la capa se vela TODO lo anterior con alfa (1−d)·0,3: lo lejano se aclara hacia el color del aire (perspectiva atmosférica).
import { ctx } from './core/lib.js';
export function paralaje(S, d, fn, { bruma = null } = {}) {
  ctx.save(); ctx.translate((S.cam[0] - 540) * (1 - d), (S.cam[1] - S.suelo) * (1 - d) * 0.5); fn(); ctx.restore();
  if (bruma) { const n = parseInt(bruma.slice(1), 16); ctx.save(); ctx.fillStyle = `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${((1 - d) * 0.3).toFixed(3)})`; ctx.fillRect(-1500, -2000, 4000, 3300); ctx.restore(); }
}
