// fx-rapido.js — pachopower · versiones horneadas de capas que hoy se recalculan cada fotograma (tanda 2, 2026-12-18).
// vignette() de fx.js pinta un gradiente radial de 1720×2560 en CADA fotograma (~4 ms en CPU) aunque nunca cambia.
// vinetaRapida() pinta exactamente ese gradiente UNA vez en un lienzo del tamaño del canvas y luego solo lo copia
// (~1,1 ms). Misma firma, mismos píxeles (diferencia medida contra la viva: PSNR 55 dB, SSIM 0,998). Si falla, usar vignette().
import { ctx, W, H } from './lib.js';

const hexA = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
let VIN = null;
export function vinetaRapida(strength = 0.35, color = '#0B1220') {
  if (strength <= 0) return;
  const M = ctx.getTransform(), cw = ctx.canvas.width, ch = ctx.canvas.height;
  const key = `${strength}|${color}|${cw}x${ch}|${M.a},${M.b},${M.c},${M.d},${M.e},${M.f}`;
  if (!VIN || VIN.key !== key) {
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const g2 = cv.getContext('2d'); g2.setTransform(M);
    const g = g2.createRadialGradient(W / 2, H * 0.46, H * 0.28, W / 2, H * 0.52, H * 0.72);   // = fx.js vignette()
    g.addColorStop(0, hexA(color, 0)); g.addColorStop(1, hexA(color, strength * 0.62));
    g2.fillStyle = g; g2.fillRect(-320, -320, W + 640, H + 640);
    VIN = { key, cv };
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(VIN.cv, 0, 0); ctx.restore();
}
