// materia.js (tanda 6b · T4) — materiales con identidad para objetos del mundo v6: piedra, vidrio, agua, metal y semitono. Todo en coordenadas del ctx actual (mundo, o el lienzo de un horno).
// Cada material recibe `trazo()` (traza el path SIN rellenar) y su caja [x, y, w, h], y deja el contorno tinta del canal. Deterministas: sin Math.random; lo que se mueve (vidrio, agua) cierra ciclo con S.cic.
//   piedra(trazo, caja, { col, semilla })      rugosa: volumen + motas + grietas
//   vidrio(trazo, caja, { col, a }, S)         translúcido: borde claro, dos franjas de brillo que barren MUY lento
//   agua(trazo, caja, { col, hondo }, S)       degradado de profundidad + crestas que derivan (periodos 6–10 s)
//   metal(trazo, caja, { col })                bandas de reflejo (dorado, acero)
//   semitono(trazo, caja, { col, fondo, paso, ang })   puntos que crecen hacia una esquina (ilustración gráfica tipo ref-04)
// `?off=materia` (materiaActiva(false)): cada material se dibuja plano (relleno + contorno), para medir cuánto cuesta lo que se ve.
// Horneado (MEDIDO, micro-6b): piedra y semitono grandes ganan 1,5–2,5 ms/fot horneados → opción `horno: 'clave-única'` en sus opciones (se hornea a la escala de pantalla del momento). Vidrio, agua y metal: en vivo (animados o ≤ 0,5 ms).
import { ctx, TAU, rnd } from './lib.js';
import { horneada } from './horno.js';

let activa = true;
export const materiaActiva = (b) => (b === undefined ? activa : (activa = !!b));
const INK = '#1C1C22';
const mix = (h, k) => { const n = parseInt(h.slice(1), 16), f = (c) => Math.max(0, Math.min(255, Math.round(k >= 0 ? c + (255 - c) * k : c * (1 + k)))); return `rgb(${f(n >> 16 & 255)},${f(n >> 8 & 255)},${f(n & 255)})`; };
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
const contorno = (trazo, lw = 8) => { trazo(); ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke(); };
const plano = (trazo, col, a = 1) => { ctx.save(); ctx.globalAlpha *= a; trazo(); ctx.fillStyle = col; ctx.fill(); ctx.restore(); contorno(trazo); };

const pad = ([x, y, w, h]) => [x - 10, y - 10, w + 20, h + 20];   // el contorno (8 px) sobresale de la caja
export function piedra(trazo, caja, o = {}) {
  const [x, y, w, h] = caja, { col = '#8A8378', semilla = 1 } = o;
  if (!activa) return plano(trazo, col);
  if (o.horno) return horneada('piedra|' + o.horno, pad(caja), () => piedra(trazo, caja, { ...o, horno: null }));
  ctx.save(); trazo(); ctx.fillStyle = col; ctx.fill(); ctx.clip();
  const g = ctx.createLinearGradient(x, y, x + w * 0.9, y + h);   // luz arriba-izquierda
  g.addColorStop(0, 'rgba(255,255,255,0.30)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(10,8,6,0.42)'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  const n = Math.round(Math.min(90, 18 + (w * h) / 9000)), R = Math.max(5, Math.min(w, h) * 0.022);
  for (let i = 0; i < n; i++) { const r1 = rnd(semilla * 100 + i), r2 = rnd(semilla * 100 + i + 500), r3 = rnd(semilla * 100 + i + 900);   // motas claras y oscuras
    ctx.fillStyle = r3 > 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(20,16,12,0.22)'; ctx.beginPath(); ctx.ellipse(x + r1 * w, y + r2 * h, R * (0.5 + r3), R * (0.3 + r3 * 0.6), r1 * 3, 0, TAU); ctx.fill(); }
  ctx.strokeStyle = 'rgba(20,16,12,0.5)'; ctx.lineWidth = Math.max(2.5, R * 0.45); ctx.lineCap = 'round';   // grietas: 3 quebradas
  for (let k = 0; k < 3; k++) { let px = x + (0.2 + 0.6 * rnd(semilla * 7 + k)) * w, py = y + (0.1 + 0.3 * rnd(semilla * 13 + k)) * h; ctx.beginPath(); ctx.moveTo(px, py);
    for (let s = 0; s < 4; s++) { px += (rnd(semilla * 31 + k * 9 + s) - 0.5) * w * 0.22; py += h * (0.1 + 0.08 * rnd(semilla * 17 + k * 5 + s)); ctx.lineTo(px, py); } ctx.stroke(); }
  ctx.restore(); contorno(trazo);
}

export function vidrio(trazo, [x, y, w, h], { col = '#BFE3F0', a = 0.55 } = {}, S = null) {
  if (!activa) return plano(trazo, col, a);
  ctx.save(); trazo(); ctx.globalAlpha *= a; ctx.fillStyle = col; ctx.fill(); ctx.globalAlpha /= a; ctx.clip();
  const d = S ? 0.5 + 0.5 * Math.sin(TAU * S.t / S.cic(10)) : 0.5;   // las franjas barren ±6 % del ancho en ~10 s: brillo vivo, nunca parpadeo
  ctx.fillStyle = 'rgba(255,255,255,0.5)'; for (const [u, k] of [[0.18, 0.1], [0.34, 0.04]]) { const cx = x + w * (u + 0.06 * d); ctx.beginPath(); ctx.moveTo(cx, y); ctx.lineTo(cx + w * k, y); ctx.lineTo(cx + w * k - h * 0.3, y + h); ctx.lineTo(cx - h * 0.3, y + h); ctx.closePath(); ctx.fill(); }
  const g = ctx.createLinearGradient(0, y + h * 0.7, 0, y + h); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, rgba(col, 0.55)); ctx.fillStyle = g; ctx.fillRect(x, y + h * 0.7, w, h * 0.3);   // el vidrio se espesa abajo
  trazo(); ctx.lineWidth = Math.max(10, w * 0.035); ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.stroke();   // borde claro interior (el trazo se recorta por dentro)
  ctx.restore(); contorno(trazo);
}

export function agua(trazo, [x, y, w, h], { col = '#3F8FC4', hondo = '#143B66' } = {}, S = null) {
  if (!activa) return plano(trazo, col);
  ctx.save(); trazo(); ctx.clip();
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, mix(col, 0.18)); g.addColorStop(1, hondo); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  const filas = Math.max(4, Math.round(h / 90)); ctx.lineCap = 'round';
  for (let i = 0; i < filas; i++) {   // crestas: seno por fila, la fase deriva con S.cic (cada fila su periodo 6–10 s) → bucle exacto
    const fy = y + (i + 0.6) * (h / filas), per = 6 + 4 * rnd(i + 5), ph = S ? TAU * S.t / S.cic(per) : 0, amp = 6 + 8 * (i / filas), k = TAU / (180 + 60 * rnd(i + 9));
    ctx.strokeStyle = `rgba(255,255,255,${(0.34 - 0.22 * (i / filas)).toFixed(3)})`; ctx.lineWidth = 5 + 4 * (i / filas); ctx.beginPath();
    for (let px = x - 20; px <= x + w + 20; px += 36) { const py = fy + amp * Math.sin(px * k + ph + i); px === x - 20 ? ctx.moveTo(px, py) : ctx.lineTo(px, py); }
    ctx.stroke(); }
  ctx.restore(); contorno(trazo);
}

export function metal(trazo, [x, y, w, h], { col = '#E2B23C' } = {}) {
  if (!activa) return plano(trazo, col);
  ctx.save(); trazo(); ctx.clip();
  const g = ctx.createLinearGradient(x, y, x + w * 0.35, y + h);   // bandas: luz, base, sombra, reflejo del suelo
  g.addColorStop(0, mix(col, 0.55)); g.addColorStop(0.28, col); g.addColorStop(0.55, mix(col, -0.35)); g.addColorStop(0.8, mix(col, 0.2)); g.addColorStop(1, mix(col, -0.3)); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.moveTo(x + w * 0.12, y); ctx.lineTo(x + w * 0.2, y); ctx.lineTo(x + w * 0.2 - h * 0.12, y + h * 0.5); ctx.lineTo(x + w * 0.12 - h * 0.12, y + h * 0.5); ctx.closePath(); ctx.fill();   // destello fijo
  ctx.restore(); contorno(trazo);
}

export function semitono(trazo, caja, o = {}) {
  const [x, y, w, h] = caja, { col = '#2B3A67', fondo = '#F2E7C9', paso = 26, ang = 0.6 } = o;
  if (!activa) return plano(trazo, fondo);
  if (o.horno) return horneada('semitono|' + o.horno, pad(caja), () => semitono(trazo, caja, { ...o, horno: null }));
  ctx.save(); trazo(); ctx.fillStyle = fondo; ctx.fill(); ctx.clip(); ctx.fillStyle = col;
  const c = Math.cos(ang), s = Math.sin(ang), diag = Math.hypot(w, h), cx = x + w / 2, cy = y + h / 2, rmax = paso * 0.62; ctx.beginPath();   // rejilla rotada, un solo path: un solo fill
  for (let j = -diag / paso; j <= diag / paso; j++) for (let i = -diag / paso; i <= diag / paso; i++) {
    const px = cx + (i * c - j * s) * paso, py = cy + (i * s + j * c) * paso; if (px < x - paso || px > x + w + paso || py < y - paso || py > y + h + paso) continue;
    const r = rmax * Math.max(0, Math.min(1, ((px - x) / w + (py - y) / h) / 2 * 1.25 - 0.05)); if (r < 1) continue; ctx.moveTo(px + r, py); ctx.arc(px, py, r, 0, TAU); }
  ctx.fill(); ctx.restore(); contorno(trazo);
}
