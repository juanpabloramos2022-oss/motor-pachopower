import { W, H, TAU, setCtx, ctx, clamp } from './core/lib.js';
import * as F from './core/fx-capas.js';
const cv = document.getElementById('cv'); setCtx(cv.getContext('2d')); F.useSetCtx(setCtx);
const beat = (t) => { const p = (t * 1.25) % 1; return Math.exp(-p * 9) + 0.5 * Math.exp(-Math.max(0, p - 0.18) * 11) * (p > 0.18); };
const L = F.makeLight({ x: 560, y: 980, color: '#FF8A6B', radius: 720, base: 0.75, pulse: (t) => 0.45 + 0.55 * clamp(beat(t)) });
const K = F.makeLight({ x: 980, y: 120, color: '#BFE3FF', radius: 1900, base: 0.85 }); // luz principal (ventana/luna)
const bgDraw = (g) => { // fondo "dentro del pecho": 3 bandas + costillas
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#2B0F2E'); gr.addColorStop(1, '#5B1A35');
  g.fillStyle = gr; g.fillRect(-320, -320, W + 640, H + 640);
  g.strokeStyle = '#7A2A48'; g.lineWidth = 46; g.lineCap = 'round';
  for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(540, 300 + i * 230, 620, 120, 0, Math.PI * 0.05, Math.PI * 0.95); g.stroke(); } };
const midDraw = (g) => { g.fillStyle = '#8E3355'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(80 + i * 130, 1650 + (i % 2) * 60, 140, 0, TAU); g.fill(); } };
const bodyPath = () => { ctx.beginPath(); ctx.ellipse(540, 1080, 300, 420, 0, 0, TAU); };
const heartPath = (s) => () => { ctx.beginPath(); const x = 560, y = 980; ctx.moveTo(x, y + 120 * s);
  ctx.bezierCurveTo(x - 190 * s, y - 10 * s, x - 120 * s, y - 170 * s, x, y - 70 * s);
  ctx.bezierCurveTo(x + 120 * s, y - 170 * s, x + 190 * s, y - 10 * s, x, y + 120 * s); ctx.closePath(); };
const headPath = () => { ctx.beginPath(); ctx.arc(540, 560, 150, 0, TAU); };
let grainTile = null;
function grain(a) { if (!grainTile) { grainTile = document.createElement('canvas'); grainTile.width = grainTile.height = 256; const g = grainTile.getContext('2d'), im = g.createImageData(256, 256);
  for (let i = 0; i < im.data.length; i += 4) { const v = 84 + Math.floor(Math.random() * 168); im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); }
  ctx.save(); ctx.globalAlpha = a; ctx.globalCompositeOperation = 'overlay'; ctx.fillStyle = ctx.createPattern(grainTile, 'repeat'); ctx.fillRect(0, 0, W, H); ctx.restore(); }
function glowOld(x, y, r, a) { ctx.save(); ctx.globalCompositeOperation = 'screen'; const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(255,138,107,${a})`); g.addColorStop(1, 'rgba(255,138,107,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); ctx.restore(); }
let bgS = null;
function drawHero(t, opt) {
  const breathe = Math.sin(t * 1.5) * 0.04; // héroe: respiración propia (anti-pulso)
  ctx.save(); ctx.translate(540, 1500); ctx.scale(1 - breathe * 0.3, 1 + breathe * 0.4); ctx.translate(-540, -1500);
  // REGLA DE USO: el rim de cada parte va justo tras SU relleno y antes de la parte que la tapa
  ctx.fillStyle = '#F2C9A8'; bodyPath(); ctx.fill();
  if (opt.light) { F.bounceLight(bodyPath, L, t, 0.5); F.rimLight(bodyPath, 540, 1080, 420, K, t, { hero: true, width: 16 }); }
  ctx.fillStyle = '#F2C9A8'; headPath(); ctx.fill();
  if (opt.light) F.rimLight(headPath, 540, 560, 150, K, t, { hero: true, width: 12 });
  // ojos con mirada
  let px = 0, py = 0, cl = false;
  if (opt.act) { const g = F.gaze(t, (tt) => tt % 3 < 1.5 ? [900, 300] : [200, 1300], [540, 540]); px = g.px; py = g.py; cl = F.blinkNatural(t, 2); }
  for (const ex of [485, 595]) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex, 540, 30, 0, TAU); ctx.fill();
    if (!cl) { ctx.fillStyle = '#1B1430'; ctx.beginPath(); ctx.arc(ex + px * 13, 540 + py * 13, 15, 0, TAU); ctx.fill(); } }
  // corazón: SOLO él late
  const s = 1 + 0.08 * clamp(beat(t));
  ctx.fillStyle = '#E8384F'; heartPath(s)(); ctx.fill();
  if (opt.light) { F.shadeVolumeL(heartPath(s), 560, 980, 150, L, t); F.rimLight(heartPath(s), 560, 960, 160, { ...L, x: 300, y: 300, at: () => 0.6, smooth: () => 0.6 }, t, { width: 8 }); }
  ctx.restore();
}
export function draw(t, opt) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const cam = opt.cam ? F.camAt(t % 3, 3, { type: 'push', amt: 0.06, shakes: [{ at: 1.2, amp: 10, dur: 0.3 }] }) : { x: 0, y: 0, zoom: 0.06 * (t % 3) / 3, rot: 0, type: 'push' };
  ctx.save(); F.applyCam(cam);
  if (opt.depth) {
    const bg = F.depthLayer('bg', bgDraw, { blur: 18, haze: ['#3A1440', 0.25] }), mid = F.depthLayer('mid', midDraw, { blur: 14 });
    const fd = opt.fixed ? 1 : F.focusAt(t % 3, [[0, 1], [1.4, 1], [2.2, 0.25]]);
    F.drawDepthLayer(bg, F.defocus(0.25, fd)); F.drawDepthLayer(mid, F.defocus(0.65, fd));
    F.softDraw(F.defocus(1, fd) * 0.8, () => drawHero(t, opt));
  } else {
    if (!bgS) { bgS = document.createElement('canvas'); bgS.width = W + 640; bgS.height = H + 640; const g = bgS.getContext('2d'); g.translate(320, 320); bgDraw(g); midDraw(g); }
    ctx.drawImage(bgS, -320, -320); drawHero(t, opt);
  }
  if (opt.light) F.lightGlow(L, t, 0.9, 0.7); else glowOld(560, 980, 620, 0.5 * (0.45 + 0.55 * clamp(beat(t))));
  if (opt.particles) {
    F.particles(t, { n: 90, seed: 4, shape: 'dot', color: '#FFD9C8', size: [9, 22], alpha: 0.8, light: L, vy: -22 });
    F.particles(t, { n: 14, seed: 9, shape: 'bokeh', color: '#FFB49A', size: [90, 180], alpha: 0.22, vy: -40, wobble: 30 });
    F.burst(t % 3, 0.8, { x: 560, y: 980, n: 22 });
  }
  if (opt.smear) F.smear(t, (tt) => [540 + Math.sin(tt * 4) * 420, 260], (x, y) => { ctx.fillStyle = '#FFD43B'; ctx.beginPath(); ctx.arc(x, y, 60, 0, TAU); ctx.fill(); });
  ctx.restore();
  // viñeta + grano (como el piloto)
  const v = ctx.createRadialGradient(W / 2, H * 0.46, H * 0.28, W / 2, H * 0.52, H * 0.72); v.addColorStop(0, 'rgba(11,18,32,0)'); v.addColorStop(1, 'rgba(11,18,32,0.2)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H); grain(0.09);
}
window.BENCH = { draw, frame: (t, opt) => { draw(t, opt); return cv.toDataURL('image/jpeg', 0.92); }, ready: true };
