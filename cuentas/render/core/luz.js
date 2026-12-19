// luz.js (tanda 6b · T3) — luz volumétrica del escenario v6: haces (rayos de sol, ventana, agua), foco de teatro y resplandor de sol/atardecer.
// Todo en coordenadas de MUNDO (el ctx ya trae la cámara) y todo EN VIVO: la tabla de rentabilidad (NOTA-VISUAL-T6, 6b) midió que hornear estos degradados no paga
// (el remuestreo de drawImage cuesta más que dibujar 3 cuñas). La luz nunca pulsa: la deriva usa periodos ≥ 7 s que cierran ciclo exacto (S.cic) y amplitud ≤ 12 %.
//   escenario = { ..., luz: [ {tipo:'haces', x, y, ang, n, abre, largo, col, a}, {tipo:'foco', x, y, y1, r, col, a, oscuro}, {tipo:'resplandor', x, y, r, col, a, banda:{y,h,col,a}} ] }
//   luz(S, fuentes, clave)  — main.js la llama en drawMundo6 tras las capas y el vivo del escenario, antes de props y héroe. `?off=luz` la apaga (medir su costo).
import { ctx, TAU, rnd } from './lib.js';
import { hornoActivo, horneada } from './horno.js';
import { glow } from './fx.js';

let activa = true;
export const luzActiva = (b) => (b === undefined ? activa : (activa = !!b));
export const TIPOS_LUZ = ['haces', 'foco', 'resplandor'];
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };

// una cuña de luz desde (0,0) hacia +x, de media apertura `sp` (tangente), con gradiente que se apaga; 3 cuñas anidadas = borde suave sin blur
function cuna(len, sp, col, a) {
  const g = ctx.createLinearGradient(0, 0, len, 0); g.addColorStop(0, rgba(col, a)); g.addColorStop(0.55, rgba(col, a * 0.45)); g.addColorStop(1, rgba(col, 0)); ctx.fillStyle = g;
  for (const [k, w] of [[1, 0.34], [0.62, 0.4], [0.3, 0.5]]) { ctx.globalAlpha = w; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, -sp * k * len); ctx.lineTo(len, sp * k * len); ctx.closePath(); ctx.fill(); }
}
// rayos: cada uno es 3 cuñas anidadas. HORNEADOS (MEDIDO, micro-6b: 10,5 → ~4 ms a 1080): se hornean quietos en su caja justa a media resolución (son suaves) y se estampan con una deriva de
// respiración de alfa ±6 % (periodo ≥ 7 s, ciclo exacto; la rotación de deriva costaba +2,5 ms y no se nota: la cámara ya mueve la luz). Sin horno (?off=horno) se dibujan en vivo con la deriva por rayo.
function rayos(S, f, vivo) {
  const n = f.n ?? 5, abre = f.abre ?? 0.9, largo = f.largo ?? 2200, a = f.a ?? 0.16, col = f.col ?? '#FFF1C4';
  for (let i = 0; i < n; i++) {
    const u = n === 1 ? 0 : i / (n - 1) - 0.5, ph = rnd(i + 3) * TAU, per = 7 + 6 * rnd(i + 11), d = vivo ? Math.sin(TAU * S.t / S.cic(per) + ph) : 0, d2 = vivo ? Math.sin(TAU * S.t / S.cic(per * 0.8) + ph * 2) : 0;
    ctx.save(); ctx.rotate(f.ang + u * abre + 0.012 * d); cuna(largo * (0.7 + 0.3 * rnd(i + 31)), (abre / n) * 0.42 * (0.7 + 0.6 * rnd(i + 41)), col, a * (0.55 + 0.45 * rnd(i + 21)) * (1 + 0.12 * d2)); ctx.restore();
  }
}
function cajaHaces(f) {   // caja de mundo que contiene el abanico (origen + extremos muestreados)
  const abre = f.abre ?? 0.9, largo = f.largo ?? 2200, pts = [[0, 0]];
  for (let k = 0; k <= 12; k++) { const an = f.ang + (k / 12 - 0.5) * (abre + 0.5); pts.push([Math.cos(an) * largo * 1.02, Math.sin(an) * largo * 1.02]); }
  const x0 = Math.min(...pts.map((p) => p[0])), x1 = Math.max(...pts.map((p) => p[0])), y0 = Math.min(...pts.map((p) => p[1])), y1 = Math.max(...pts.map((p) => p[1]));
  return [f.x + x0, f.y + y0, x1 - x0, y1 - y0];
}
function haces(S, f, clave) {
  ctx.globalCompositeOperation = 'screen';
  if (!hornoActivo() || !clave) { ctx.translate(f.x, f.y); return rayos(S, f, true); }
  const Q = { t: 0, cic: (p) => p }, al = 1 + 0.06 * Math.sin(TAU * S.t / S.cic(9.7));
  ctx.globalAlpha = Math.min(1, al * 0.9);
  horneada(clave, cajaHaces(f), () => { ctx.translate(f.x, f.y); rayos(Q, f, false); ctx.translate(-f.x, -f.y); }, { k: 0.5 });   // el ctx del horno ya viene en coordenadas de mundo
}
function foco(S, f) {   // cono desde (x, y) hasta el charco en (x, y1) + charco elíptico + (opcional) oscurecer lo de fuera
  const { x, y, r } = f, y1 = f.y1 ?? y + 1200, col = f.col ?? '#FFE9A8', a = f.a ?? 0.4, osc = f.oscuro ?? 0;
  if (osc > 0) { ctx.save(); ctx.globalCompositeOperation = 'multiply'; const g = ctx.createRadialGradient(x, y1 - 300, r * 0.8, x, y1 - 300, r * 3.4); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, rgba(f.sombra ?? '#1A1630', 1)); ctx.globalAlpha = osc; ctx.fillStyle = g; ctx.fillRect(x - r * 4, y - 400, r * 8, y1 - y + 1400); ctx.restore(); }
  ctx.save(); ctx.globalCompositeOperation = 'screen'; const g = ctx.createLinearGradient(0, y, 0, y1); g.addColorStop(0, rgba(col, a * 0.9)); g.addColorStop(1, rgba(col, a * 0.35)); ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(x - r * 0.12, y); ctx.lineTo(x + r * 0.12, y); ctx.lineTo(x + r * 0.95, y1); ctx.lineTo(x - r * 0.95, y1); ctx.closePath(); ctx.fill();
  ctx.translate(x, y1); ctx.scale(1, 0.26); const p = ctx.createRadialGradient(0, 0, 0, 0, 0, r); p.addColorStop(0, rgba(col, a * 1.5)); p.addColorStop(0.6, rgba(col, a * 0.7)); p.addColorStop(1, rgba(col, 0)); ctx.fillStyle = p; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); ctx.restore();
}
function resplandor(S, f) {   // sol / lámpara / atardecer: halo ancho + núcleo + (opcional) banda de horizonte
  const { x, y, r } = f, col = f.col ?? '#FFC36B', a = f.a ?? 0.5, d = 1 + 0.03 * Math.sin(TAU * S.t / S.cic(11));   // 3 % lentísimo: respira, no late
  glow(x, y, r * d, col, a); glow(x, y, r * 0.38 * d, f.nucleo ?? '#FFF6DC', Math.min(1, a * 1.5));   // coste ∝ r²: r 900 ≈ 7 ms, r 560 ≈ 2,8 ms a 1080 (MEDIDO; rellenar solo lo visible no gana: 7,18 → 7,08)
  if (f.banda) { const b = f.banda, g = ctx.createLinearGradient(0, b.y - b.h, 0, b.y + b.h); g.addColorStop(0, rgba(b.col, 0)); g.addColorStop(0.5, rgba(b.col, b.a)); g.addColorStop(1, rgba(b.col, 0)); ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = g; ctx.fillRect(-1500, b.y - b.h, 4000, 2 * b.h); ctx.restore(); }
}
const DIB = { haces, foco, resplandor };
export function luz(S, fuentes, clave = '') {
  if (!activa || !fuentes) return;
  for (const [i, f] of fuentes.entries()) { const fn = DIB[f.tipo]; if (!fn) throw new Error(`[v6/luz] tipo «${f.tipo}» no existe (${TIPOS_LUZ.join(' | ')})`); ctx.save(); fn(S, f, clave && `${clave}|${i}`); ctx.restore(); }
}
