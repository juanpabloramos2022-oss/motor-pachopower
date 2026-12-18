// figuras.js — prueba de transferencia: UNA pose (poseFn) → dos pieles (Inside Out y Stick Story).
// 0-1,4 s habla y respira · 1,4-2,8 s señala la estrella con anticipación · 2,8-4,6 s salto con peso
// (cadera baja con pies clavados, despega, cae y asienta) · 4,6-6 s sigue con la mirada a la estrella.
import { ctx, W, H, clamp, lerp, seg } from './core/lib.js';
import { ampAt } from './core/fx.js';
import { tok, prog, settleAt, EASE } from './core/motion.js';
import { heroeInsideOut, heroeStick, poseBase, corazon } from './core/figura.js';
import { beat } from './escenas-piloto.js';

export const FIG_DUR = 6.0;
const star = (t) => t < 4.6 ? [0, 470] : [Math.sin((t - 4.6) * 2.4) * 300, 470 + Math.cos((t - 4.6) * 1.7) * 90];
function salto(t) {               // devuelve {drop, lift} en px locales: anticipación → vuelo → aterrizaje con resorte
  const t0 = 2.8, tc = 0.24, tf = 0.62, u = t - t0;
  if (u < 0) return { drop: 0, lift: 0 };
  if (u < tc) return { drop: Math.sin((u / tc) * Math.PI * 0.5) * 80, lift: 0 };                 // se agacha (pies quietos)
  if (u < tc + tf) { const v = (u - tc) / tf; return { drop: 80 * (1 - EASE.outCubic(Math.min(1, v * 4))), lift: Math.sin(v * Math.PI) * 300 }; }
  return { drop: settleAt(u, tc + tf, 70, 160, 0.3) * (u - tc - tf < 0.8 ? 1 : 0), lift: 0 };   // aterriza y asienta
}
export function poseFigura(xHero, yHero, s) {
  const G = tok('gesto', { seed: 5 });
  return (t) => {
    const j = salto(t), sp = star(t), target = [xHero + sp[0] * s * 1.6 + 260 * s, yHero - 900 * s - 80];
    const pt = clamp(prog(t, 1.4, G), -0.2, 1.2) * (1 - seg(t, 2.7, 2.85));
    const up = t > 2.8 && t < 3.8 ? EASE.outCubic(seg(t, 2.95, 3.2)) * (1 - seg(t, 3.5, 3.75)) : 0;     // brazos arriba en el vuelo
    return poseBase(t, { talk: t < 1.4 ? ampAt(t + 0.3) : 0, hipDrop: j.drop, lift: j.lift, brow: up * 0.8, smile: 0.3 + up * 0.4,
      armR: up > 0.01 ? { target: [xHero + 260 * s, yHero - 1300 * s], p: up } : { target, stop: 40, p: pt },
      armL: up > 0.01 ? { target: [xHero - 260 * s, yHero - 1300 * s], p: up } : { modo: 'reposo' },
      handR: pt > 0.25 && !up ? 'señala' : 'abierta', saccades: [1.3, 4.6] });
  };
}
export function drawFiguras(t) {
  const g = ctx; const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#F1EBDD'); gr.addColorStop(1, '#DCCFB6'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = '#D2C29F'; g.fillRect(0, 1480, W, H - 1480); g.fillStyle = '#1B2230'; g.fillRect(W / 2 - 3, 300, 6, 1520);
  const s = 0.56, A = [270, 1480], B = [810, 1480];
  for (const [x, y, stick] of [[A[0], A[1], false], [B[0], B[1], true]]) {
    const sp = star(t);
    const tgt = [x + sp[0] * s * 1.6 + 260 * s, y - 900 * s - 80];
    g.save(); g.translate(tgt[0], tgt[1]); g.fillStyle = '#FFC93B'; g.beginPath();
    for (let k = 0; k < 10; k++) { const r = k % 2 ? 18 : 40, a = -Math.PI / 2 + k * Math.PI / 5; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.restore();
    const mir = (tt) => { const sp2 = star(tt); return [x + sp2[0] * s * 1.6 + 260 * s, y - 900 * s - 80]; };
    if (stick) heroeStick(t, x, y, s, poseFigura(x, y, s), { mirada: mir });
    else heroeInsideOut(t, x, y, s, poseFigura(x, y, s), { mirada: mir, luz: { x: 1000, y: 200, color: '#FFE6B0' }, organo: (ox, oy, os) => corazon(ox, oy, 0.3 * os, beat(t) * 0.8) });
  }
  g.font = '900 54px Inter'; g.textAlign = 'center'; g.fillStyle = '#1B2230'; g.fillText('INSIDE OUT', 270, 230); g.fillText('STICK STORY', 810, 230);
  g.font = '700 34px Inter'; g.fillText('misma pose · mismo esqueleto · cero parches', 540, 1760);
}
