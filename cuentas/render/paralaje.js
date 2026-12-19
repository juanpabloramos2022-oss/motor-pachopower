// paralaje.js (tanda 5) — capas de fondo con profundidad d (0 = infinito, 1 = pegado al héroe). El fondo del mundo v5 recibe S con
// S.cam / S.suelo / S.cic puestos por main.js. Función pura de la cámara: no añade movimiento propio (anti-pulso, bucle exacto).
//   fondo(S) { paralaje(S, 0.3, () => colinas(), { bruma: '#C9D3DC' }); paralaje(S, 0.6, () => pinos(), { bruma: '#C9D3DC' }); }
// bruma (opcional): tras dibujar la capa se vela TODO lo anterior con alfa (1−d)·0,3: lo lejano se aclara hacia el color del aire (perspectiva atmosférica).
import { ctx } from './core/lib.js';
import { hornear, hornoActivo } from './core/horno.js';
export function paralaje(S, d, fn, { bruma = null } = {}) {
  ctx.save(); ctx.translate((S.cam[0] - 540) * (1 - d), (S.cam[1] - S.suelo) * (1 - d) * 0.5); fn(); ctx.restore();
  if (bruma) { const n = parseInt(bruma.slice(1), 16); ctx.save(); ctx.fillStyle = `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${((1 - d) * 0.3).toFixed(3)})`; ctx.fillRect(-1500, -2000, 4000, 3300); ctx.restore(); }
}

// tanda 6 (T2): la misma capa pero HORNEADA. capa = { d, caja: [x, y, w, h] (mundo), escala = 1, blur = 0, horno = false, bruma, dibujar(g) }. Misma fórmula de desplazamiento y de bruma (reusa paralaje()).
// RS = escala del lienzo (rs de la URL): se hornea a RS·escala px por unidad de mundo, así no se agranda ni se desperdicia memoria en el liviano. Con ?off=horno (hornoActivo(false)) se dibuja en vivo.
export function paralajeHorno(S, capa, clave, RS = 1) {
  // MEDIDO (banco 6a, 1080×1920 CPU): una capa estática barata o mediana cuesta lo mismo en vivo que horneada (el piso es el remuestreo, ≈3,5 ns por píxel visible; un cielo en degradado horneado cuesta 7 ms contra 2,5 en vivo);
  // solo gana lo que en vivo es carísimo: el blur (82 ms en vivo contra 1,7 horneado). Por eso se hornea solo con `blur > 0` o `horno: true` declarado; el resto se dibuja en vivo. `?off=horno` dibuja todo en vivo (el blur se omite).
  if (!hornoActivo() || (!capa.blur && !capa.horno)) return paralaje(S, capa.d, () => capa.dibujar(ctx), { bruma: capa.bruma });
  const b = hornear(`${clave}|${RS}`, { caja: capa.caja, escala: (capa.escala ?? 1) * RS, blur: capa.blur || 0 }, capa.dibujar), [x, y, w, h] = b.caja;
  paralaje(S, capa.d, () => ctx.drawImage(b.canvas, x, y, w, h), { bruma: capa.bruma });
}
