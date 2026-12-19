// fallback.js — FALLBACK BONITO del catálogo: cuando un tema pide un gráfico que todavía no está dominado, la escena
// NO improvisa una piel ni un prop único: usa silueta grande + luz de foco + DATO gigante + sonido diegético. Se ve
// intencional (es el lenguaje del fondo dato), nunca pobre. Determinista; sin texto ajeno a la capa de subtítulo:
// el dato gigante va dentro del bloque de subtítulo (una sola capa).
import { ctx, W, TAU } from './lib.js';
import { glow } from './fx.js';
import { abrirBloque, cerrarBloque } from './identidad.js';

export const SILUETAS = {
  circulo: (r) => { ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); },
  planeta: (r) => { ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.moveTo(r * 1.55, 0); ctx.ellipse(0, 0, r * 1.55, r * 0.32, -0.25, 0, TAU); },
  gota: (r) => { ctx.beginPath(); ctx.moveTo(0, -r * 1.2); ctx.bezierCurveTo(r * 0.9, -r * 0.2, r * 0.85, r * 0.9, 0, r * 0.9); ctx.bezierCurveTo(-r * 0.85, r * 0.9, -r * 0.9, -r * 0.2, 0, -r * 1.2); },
  celula: (r) => { ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); },
  estrella: (r) => { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); },
  rombo: (r) => { ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(r * 0.75, 0); ctx.lineTo(0, r); ctx.lineTo(-r * 0.75, 0); ctx.closePath(); },
};
/** sonido diegético sugerido por mundo (sonido/mezcla.py tiene esos mundos) */
export const SONIDO_FALLBACK = { espacio: 'zumbido grave + destello', cuerpo: 'latido / respiración', oceano: 'oleaje', historia: 'viento + piedra', mapa: 'papel', naturaleza: 'viento + insectos' };
/** o = { silueta, x, y, r, color, luz, dato, lt } — el dato va en el bloque de subtítulo (zona top) */
export function fallbackBonito(lt, o = {}) {
  const { silueta = 'circulo', x = 540, y = 960, r = 300, color = '#E3B341', luz = '#FFE9A8', dato = null } = o;
  if (silueta) {   // silueta: null = solo el dato (p. ej. fuera de la escala de la escena, en coordenadas de pantalla)
    const B = abrirBloque('prop', { id: 'fallback.' + silueta });
    glow(x, y, r * 2.2, luz, 0.38);                                               // luz de foco
    const resp = 1 + Math.sin(lt * 1.7) * 0.015;                                  // respira: nunca plano muerto
    ctx.save(); ctx.translate(x, y); ctx.scale(resp, resp); (SILUETAS[silueta] || SILUETAS.circulo)(r);
    ctx.fillStyle = color; ctx.fill('evenodd'); ctx.lineWidth = r * 0.05; ctx.strokeStyle = 'rgba(255,246,222,0.55)'; ctx.stroke(); ctx.restore();
    cerrarBloque(B);
  }
  if (dato) {
    // el dato gigante ES la capa de subtítulo (una sola capa): si no entra a ≥ 120 px en una línea, va en dos
    const S = abrirBloque('subtitulo', { estilo: 'dato-gigante' }); ctx.save(); ctx.font = '900 170px Inter'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    let lineas = [dato]; const ws = dato.split(' ');
    if (ctx.measureText(dato).width * 120 / 170 > 800 && ws.length > 1) { let best = null; for (let i = 1; i < ws.length; i++) { const a = ws.slice(0, i).join(' '), b = ws.slice(i).join(' '), m = Math.max(ctx.measureText(a).width, ctx.measureText(b).width); if (!best || m < best.m) best = { m, l: [a, b] }; } lineas = best.l; }
    const k = Math.min(1, 800 / Math.max(...lineas.map((l) => ctx.measureText(l).width))); ctx.translate(470, o.datoY ?? 420); ctx.scale(k, k);
    lineas.forEach((l, i) => { const y = (i - (lineas.length - 1) / 2) * 175; ctx.lineWidth = 36; ctx.strokeStyle = '#1A1A1E'; ctx.strokeText(l, 0, y); ctx.fillStyle = '#FFD43B'; ctx.fillText(l, 0, y); });
    ctx.restore(); cerrarBloque(S);
  }
}
void W;
