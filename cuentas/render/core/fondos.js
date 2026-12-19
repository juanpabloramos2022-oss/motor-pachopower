// fondos.js — FONDOS del catálogo. Lo que ya existía entra tal cual:
//   nocheCanal: el mundo de noche de Stick Story tomado de shots.js del video 3 (fondo NIGHT, stars, columns, ground)
//   interiorIO: el cuarto claro de Inside Out del banco (mismas funciones fx de producción)
//   fondoDato:  degradado + grano para cuando el DATO manda (fallback bonito: silueta + foco + dato gigante)
import { ctx, W, H, rnd, circle, ell } from './lib.js';
import { glow, floorDepth, lightCone, atmosphere, grain } from './fx.js';

const CREAM = '#FFF6DE';
function degradado(a, b) { const gr = ctx.createLinearGradient(0, -320, 0, H + 320); gr.addColorStop(0, a); gr.addColorStop(1, b); ctx.fillStyle = gr; ctx.fillRect(-300, -300, W + 600, H + 600); }
export const NOCHE = { a: '#14213D', b: '#1D3557' };   // shots.js: NIGHT
/** shots.js (video 3): stars(lt, n, seed, alpha) */
export function estrellas(lt, n = 46, seed = 3, alpha = 0.8) {
  for (let i = 0; i < n; i++) { const x = rnd(i + seed * 91) * W, y = 240 + rnd(i + seed * 57) * 1050, tw = 0.45 + 0.55 * Math.abs(Math.sin(lt * 1.6 + i * 1.7));
    ctx.globalAlpha = alpha * tw; circle(x, y, 2.5 + rnd(i + seed) * 3.5, CREAM); }
  ctx.globalAlpha = 1;
}
/** shots.js (video 3): ground(y, col, col2) */
export function suelo(y = 1240, col = '#1B2A44', col2 = '#24365A') {
  ctx.fillStyle = col; ctx.fillRect(-300, y, W + 600, H - y + 300); ctx.fillStyle = col2; ctx.fillRect(-300, y, W + 600, 16);
  for (let i = 0; i < 16; i++) ell(40 + rnd(i + 21) * 1000, y + 90 + rnd(i + 33) * 420, 26 + rnd(i) * 40, 10, 'rgba(255,246,222,0.07)');
}
/** shots.js (video 3): columns(lt, alpha, col) */
export function columnas(lt, alpha = 0.5, col = '#2C3E63') {
  ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = col;
  for (const cx of [70, 1010]) { const off = Math.sin(lt * 0.4) * 6; ctx.fillRect(cx - 42 + off, 620, 84, 620); ctx.fillRect(cx - 58 + off, 590, 116, 34); ctx.fillRect(cx - 58 + off, 1236, 116, 30);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; for (let i = -1; i <= 1; i++) ctx.fillRect(cx + i * 26 - 5 + off, 630, 10, 600); ctx.fillStyle = col; }
  ctx.restore();
}
/** noche del canal (Stick Story). o: { columnas: true, luz: [x, y] (halo cálido detrás de la acción) } */
export function nocheCanal(lt, o = {}) {
  degradado(NOCHE.a, NOCHE.b); estrellas(lt, 40, o.seed ?? 5);
  if (o.columnas !== false) columnas(lt, 0.45);
  if (o.luz) glow(o.luz[0], o.luz[1], 520, '#E3B341', 0.22);
  suelo(1240);
}
/** interior claro de Inside Out (cuarto del banco, piezas fx de producción) */
export function interiorIO(lt, o = {}) {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#F3E8D4'); g.addColorStop(1, '#E2D2B4'); ctx.fillStyle = g; ctx.fillRect(-300, -300, W + 600, H + 600);
  floorDepth(o.suelo ?? 1240, '#D9CEB4', '#F1E9D8'); glow(800, 470, 560, '#FFD98A', 0.45); lightCone(820, 300, 1250, 2.25, 0.5, '#FFE9A8', 0.18);
  atmosphere(['#FFB35C', 0.08], ['#274B73', 0.12]);
}
/** fondo DATO: degradado del mundo + foco + grano. El dato gigante lo pone la escena (es el protagonista). */
export function fondoDato(lt, o = {}) {
  const [a, b] = o.colores || [NOCHE.a, '#0B1220']; degradado(a, b);
  glow(o.foco?.[0] ?? 540, o.foco?.[1] ?? 820, 700, o.luzColor || '#E3B341', 0.35);
  grain(0.06, 7);
}
export const FONDOS = { nocheCanal, interiorIO, fondoDato };
