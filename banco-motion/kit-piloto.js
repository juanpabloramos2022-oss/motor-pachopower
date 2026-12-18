// kit-piloto.js — réplica APROXIMADA del kit.js del piloto (man, heart, room, stopwatch) para el banco.
// No es el kit real (no venía en el ZIP): imita su forma y su costo para que el A/B sea justo.
import { ctx, C, TAU, clamp, lerp, rr, circle, ell, line } from './lib.js';
import { talkMouth } from './fx.js';

export const ARM = { down: 0, point: 1, wave: 2, mouth: 3 };

export function heartPath(x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + 95 * s);
  ctx.bezierCurveTo(x - 150 * s, y - 5 * s, x - 120 * s, y - 120 * s, x - 55 * s, y - 115 * s);
  ctx.bezierCurveTo(x - 20 * s, y - 112 * s, x, y - 80 * s, x, y - 60 * s);
  ctx.bezierCurveTo(x, y - 80 * s, x + 20 * s, y - 112 * s, x + 55 * s, y - 115 * s);
  ctx.bezierCurveTo(x + 120 * s, y - 120 * s, x + 150 * s, y - 5 * s, x, y + 95 * s);
  ctx.closePath();
}
export function heart(x, y, s = 1, pulse = 0) {
  const k = s * (1 + pulse * 0.12);
  heartPath(x, y, k); ctx.fillStyle = C.red; ctx.fill();
  ctx.save(); heartPath(x, y, k); ctx.clip();
  ell(x + 40 * k, y + 40 * k, 120 * k, 90 * k, '#C7334A');
  ell(x - 55 * k, y - 60 * k, 30 * k, 20 * k, 'rgba(255,255,255,0.55)', -0.5);
  ctx.restore();
  for (let i = 0; i < 4; i++) circle(x + (20 + (i % 2) * 26) * k, y + (-20 + i * 18) * k, 7 * k, C.yellow);
}
export function room() {
  ctx.fillStyle = '#EFE7D8'; ctx.fillRect(-320, -320, 1720, 2560);
  rr(700, 280, 300, 380, 14); ctx.fillStyle = '#CFE6F2'; ctx.fill(); ctx.lineWidth = 14; ctx.strokeStyle = '#FFFFFF'; ctx.stroke();
  line([[850, 280], [850, 660]], '#FFFFFF', 10); line([[700, 470], [1000, 470]], '#FFFFFF', 10);
  ell(800, 360, 70, 30, '#FFFFFF');
  rr(80, 330, 180, 130, 8); ctx.fillStyle = '#E7A64B'; ctx.fill(); ctx.lineWidth = 12; ctx.strokeStyle = '#4A3A2A'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(100, 440); ctx.lineTo(160, 380); ctx.lineTo(200, 420); ctx.lineTo(240, 390); ctx.lineTo(240, 440); ctx.closePath(); ctx.fillStyle = '#B5652F'; ctx.fill();
  rr(70, 1120, 120, 130, 12); ctx.fillStyle = '#C0643A'; ctx.fill();
  for (let i = 0; i < 4; i++) ell(130 + (i - 1.5) * 26, 1060 - (i % 2) * 40, 22, 60, '#3E9A4A', (i - 1.5) * 0.3);
}
/** hombre rayos-X simple como el piloto: cuerpo azul oscuro, costillas cian, cabeza plana. */
export function man(o) {
  const { x, y, s = 1, talk = 0, eyes = 'n', brow = 0, look = 0, arm = ARM.down, xray = false, pulse = 0 } = o;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const body = xray ? '#14284A' : '#3A7BD5';
  // piernas
  for (const sd of [-1, 1]) { rr(sd * 48 - 30, 300, 60, 300, 26); ctx.fillStyle = body; ctx.fill();
    if (xray) line([[sd * 48, 320], [sd * 48, 580]], C.cyan, 10); rr(sd * 48 - 40, 590, 80, 34, 14); ctx.fillStyle = '#26324A'; ctx.fill(); }
  // torso
  rr(-130, 60, 260, 270, 60); ctx.fillStyle = body; ctx.fill();
  if (xray) { line([[0, 80], [0, 310]], C.cyan, 10);
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(0, 120 + i * 36, 95 - i * 6, 22, 0, 0.1 * Math.PI, 0.9 * Math.PI); ctx.strokeStyle = C.cyan; ctx.lineWidth = 9; ctx.stroke(); }
    heart(-28, 150, 0.38, pulse * 0.6); }
  // brazos
  const armPts = (sd, mode) => {
    if (sd > 0 && mode === ARM.point) return [[120, 90], [230, 10], [300, -110]];
    if (sd > 0 && mode === ARM.wave) return [[120, 90], [220, 0], [240, -150]];
    if (sd < 0 && mode === ARM.mouth) return [[-120, 90], [-150, 40], [-40, -40]];
    return [[sd * 120, 90], [sd * 150, 220], [sd * 150, 330]];
  };
  for (const sd of [-1, 1]) { const p = armPts(sd, sd > 0 ? arm : (arm === ARM.mouth ? ARM.mouth : ARM.down));
    line(p, body, 54); if (xray) line(p, C.cyan, 9); circle(p[2][0], p[2][1], 30, xray ? body : C.skin); }
  // cabeza
  rr(-26, 20, 52, 50, 10); ctx.fillStyle = C.skin; ctx.fill();
  ell(0, -60, 110, 118, C.skin); ell(-108, -55, 20, 30, C.skin); ell(108, -55, 20, 30, C.skin);
  ctx.beginPath(); ctx.ellipse(0, -110, 116, 80, 0, Math.PI, TAU); ctx.fillStyle = C.hair; ctx.fill();
  ell(-60, -150, 60, 40, C.hair, -0.3);
  const ex = look * 10;
  for (const sd of [-1, 1]) {
    if (eyes === 'closed') { ctx.beginPath(); ctx.arc(sd * 40, -55, 14, 0.15 * Math.PI, 0.85 * Math.PI); ctx.strokeStyle = C.ink; ctx.lineWidth = 7; ctx.stroke(); }
    else { ell(sd * 40, -58, eyes === 'wide' ? 22 : 17, eyes === 'wide' ? 26 : 21, C.white); circle(sd * 40 + ex, -55, 10, C.ink); }
    line([[sd * 22, -92 - brow * 14], [sd * 60, -88 - brow * 10]], C.hair, 9);
  }
  talkMouth(0, 2, talk, 0.9, 0.3);
  ctx.restore();
}
export function stopwatch(x, y, s = 1, ang = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  circle(0, 0, 150, C.ink); circle(0, 0, 128, '#FFFFFF'); rr(-26, -205, 52, 50, 10); ctx.fillStyle = C.ink; ctx.fill();
  line([[0, 0], [Math.cos(ang) * 105, Math.sin(ang) * 105]], C.red, 12); circle(0, 0, 14, C.ink);
  ctx.restore();
}
