// skills-motion.js — pachopower · biblioteca de piezas de animación con nombre y contrato (tanda 2).
// Cada skill: función pura de (lt, at, opciones). Dibuja o devuelve estado. Cero estado entre fotogramas.
// Contrato común:  at = segundo local de arranque (o Wd(palabra) - L(escena)); antes de `at` no hace nada
// (o deja el objeto en reposo); después de terminar se queda en su estado final, sin costo extra.
// Usa los tokens de motion.js: la duración/curva sale del TIPO de acción, no se inventa por escena.
import { ctx, W, H, TAU, clamp, lerp, rnd } from './lib.js';
import { EASE, tok, prog, pulseAt } from './motion.js';

const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${clamp(a)})`; };
const mixHex = (a, b, u) => {
  const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), m = (s) => Math.round(lerp(A >> s & 255, B >> s & 255, u));
  return `rgb(${m(16)},${m(8)},${m(0)})`;
};
export { rgba, mixHex };

// =============================================================================================
// SKILL · impacto — golpe anclado a la palabra: anillo de choque + rayas de velocidad + destello LOCAL
//   + temblor de cámara anclado (impactoShake). El elemento golpeado usa tipo 'impacto' en el timeline.
//   Se apaga: fuera de su ventana (0,45 s). Nunca en el fotograma 0 ni sobre la costura del bucle.
// =============================================================================================
export function impacto(lt, at, { x = W / 2, y = H / 2, r = 160, color = '#FFE45C', rayas = 10, seed = 1, fuerza = 1 } = {}) {
  const u = (lt - at) / 0.45; if (u < 0 || u > 1) return;
  const e = EASE.outExpo(u);
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  // destello local (no pantalla blanca entera): disco que se abre y apaga en 0,15 s
  if (u < 0.33) { const g = ctx.createRadialGradient(x, y, 0, x, y, r * 1.6);
    g.addColorStop(0, rgba('#FFFFFF', 0.55 * fuerza * (1 - u / 0.33))); g.addColorStop(1, rgba('#FFFFFF', 0));
    ctx.fillStyle = g; ctx.fillRect(x - r * 1.6, y - r * 1.6, r * 3.2, r * 3.2); }
  // anillo de choque: grosor que adelgaza mientras crece
  ctx.strokeStyle = rgba(color, (1 - u) * 0.95); ctx.lineWidth = lerp(26, 3, e) * fuerza;
  ctx.beginPath(); ctx.arc(x, y, r * (0.75 + e * 0.85), 0, TAU); ctx.stroke();
  // rayas radiales de velocidad (salen y se encogen hacia afuera)
  ctx.lineCap = 'round'; ctx.lineWidth = 11 * fuerza;
  for (let i = 0; i < rayas; i++) {
    const a = (i / rayas) * TAU + rnd(seed + i) * 0.4, r0 = r * (0.95 + e * 0.6), r1 = r * (1.05 + e * 1.0 - Math.max(0, u - 0.5) * 0.8);
    if (r1 <= r0) continue;
    ctx.strokeStyle = rgba(color, (1 - u) * 0.9);
    ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); ctx.stroke();
  }
  ctx.restore();
}
/** temblor de cámara anclado a instantes de impacto. Determinista (3 senos no múltiplos, fase sembrada).
 *  Límites duros: amp ≤ 14 px, ≤ 0,6°, dura 0,32 s. Aplicar ANTES de dibujar la escena (no al subtítulo). */
export function impactoShake(lt, ats = [], amp = 10, dur = 0.32) {
  let x = 0, y = 0, rot = 0; amp = Math.min(amp, 14);
  for (const at of ats) {
    const u = (lt - at) / dur; if (u < 0 || u > 1) continue;
    const env = Math.min(1, u * 14) * (1 - u) * (1 - u), q = (lt - at) * TAU, p = rnd(at * 13.7) * TAU;
    x += (Math.sin(q * 13 + p) * 0.6 + Math.sin(q * 21.7 + p * 1.7) * 0.4) * amp * env;
    y += (Math.sin(q * 11.3 + p + 1) * 0.6 + Math.sin(q * 19.1 + p * 2.3) * 0.4) * amp * env;
    rot += Math.sin(q * 7.1 + p + 2) * 0.0095 * env;
  }
  return { x, y, rot };
}

// =============================================================================================
// SKILL · conteo — un valor que sube con la curva 'contar' (rápido y frena). El VALOR es la skill;
//   la representación la elige la escena: aguja, barra, llenado, o dígitos rodantes (odómetro).
//   REGLA: dígitos solo si la cifra NO está en el subtítulo en ese momento (nada de rótulo que repita).
// =============================================================================================
export function conteo(lt, at, de, a, { energia = 'normal', seed = 0, dur = null } = {}) {
  const T = tok('contar', { energia, seed, dur });
  return lerp(de, a, clamp(prog(lt, at, T)));
}
/** odómetro de dígitos rodantes (cada dígito rueda verticalmente; el de las unidades gira más). */
export function odometro(x, y, value, { digits = 6, size = 120, color = '#FFFFFF', bg = '#1B2230', sep = '.' } = {}) {
  const v = Math.max(0, value), cw = size * 0.66, groups = Math.floor((digits - 1) / 3), wTot = digits * cw + groups * size * 0.28;
  ctx.save(); ctx.translate(x - wTot / 2, y);
  ctx.beginPath(); ctx.roundRect(-18, -size * 0.66, wTot + 36, size * 1.32, 22); ctx.fillStyle = bg; ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.rect(-10, -size * 0.6, wTot + 20, size * 1.2); ctx.clip();
  ctx.font = `900 ${size}px Inter`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = color;
  let px = 0;
  for (let i = digits - 1; i >= 0; i--) {
    const place = Math.pow(10, i), raw = v / place, d = Math.floor(raw) % 10;
    // el dígito rueda suave solo cuando el inferior pasa de 9 a 0 (como un odómetro real)
    const below = (v % place) / place, roll = i === 0 ? raw - Math.floor(raw) : clamp((below - 0.9) / 0.1);
    for (const k of [0, 1]) { const dd = (d + k) % 10; ctx.fillText(String(dd), px + cw / 2, (k - roll) * size * 1.05); }
    px += cw;
    if (i > 0 && i % 3 === 0) { ctx.fillText(sep, px + size * 0.14, size * 0.18); px += size * 0.28; }
  }
  ctx.restore(); ctx.restore();
}
/** aguja de dial (balanza, velocímetro): ángulo desde valor con follow-through de resorte en la llegada. */
export function aguja(lt, at, v0, v1, { min = 0, max = 500, a0 = -2.4, a1 = -0.74, seed = 0 } = {}) {
  const T = tok('contar', { seed, dur: 0.9 }), p = prog(lt, at, T);
  const over = pulseAt(lt, at + T.dur * 0.55, { dur: 0.5 }, 0.035); // la aguja se pasa un poco y vuelve
  const v = lerp(v0, v1, clamp(p)) ;
  return lerp(a0, a1, clamp((v - min) / (max - min))) + over * (lt > at ? 1 : 0);
}

// =============================================================================================
// SKILL · revelado — aparición por máscara con borde de luz que avanza (dato, mapa, objeto).
//   forma: 'barrido' (izq→der) | 'subida' (abajo→arriba) | 'circulo' (desde cx,cy) | 'persiana' (franjas)
//   El borde líder (2-3 px de luz) es lo que lo hace "de estudio": se ve la máscara trabajando.
// =============================================================================================
export function revelado(lt, at, box, drawFn, { forma = 'barrido', color = '#FFFFFF', cx = null, cy = null, energia = 'normal', seed = 0 } = {}) {
  const T = tok('revelar', { energia, seed }), p = clamp(prog(lt, at, T));
  if (p <= 0) return; if (p >= 1) { drawFn(); return; }
  const { x, y, w, h } = box;
  ctx.save(); ctx.beginPath();
  let edge = null;
  if (forma === 'barrido') { const ex = x + w * p; ctx.rect(x - 40, y - 40, ex - x + 40, h + 80); edge = [[ex, y - 30], [ex, y + h + 30]]; }
  else if (forma === 'subida') { const ey = y + h - h * p; ctx.rect(x - 40, ey, w + 80, y + h - ey + 40); edge = [[x - 30, ey], [x + w + 30, ey]]; }
  else if (forma === 'circulo') { const ox = cx ?? x + w / 2, oy = cy ?? y + h / 2, R = Math.hypot(w, h) * 0.6 * p; ctx.arc(ox, oy, R, 0, TAU); edge = { ox, oy, R }; }
  else if (forma === 'persiana') { const n = 6, sh = h / n; for (let i = 0; i < n; i++) { const q = clamp(p * 1.6 - i * 0.12); ctx.rect(x - 40, y + i * sh, w + 80, sh * q); } }
  ctx.clip(); drawFn(); ctx.restore();
  if (edge) { ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.strokeStyle = rgba(color, 0.85 * (1 - p * 0.6)); ctx.lineWidth = 6;
    ctx.beginPath();
    if (Array.isArray(edge)) { ctx.moveTo(edge[0][0], edge[0][1]); ctx.lineTo(edge[1][0], edge[1][1]); } else ctx.arc(edge.ox, edge.oy, edge.R, 0, TAU);
    ctx.stroke(); ctx.restore(); }
}

// =============================================================================================
// SKILL · trazo — línea/ruta/mapa que se dibuja con punto líder brillante y cola que se apaga.
//   pts = polilínea [[x,y],...]. Se calcula longitud acumulada una vez (cache por referencia).
// =============================================================================================
const _len = new WeakMap();
function cumLen(pts) {
  let c = _len.get(pts); if (c) return c;
  c = [0]; for (let i = 1; i < pts.length; i++) c.push(c[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  _len.set(pts, c); return c;
}
export function pointAtLen(pts, d) {
  const c = cumLen(pts), L = c[c.length - 1]; d = clamp(d, 0, L);
  let i = 1; while (i < c.length - 1 && c[i] < d) i++;
  const u = (d - c[i - 1]) / Math.max(1e-6, c[i] - c[i - 1]);
  return [lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u), Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0])];
}
export function trazo(lt, at, pts, { color = '#FFE45C', width = 12, energia = 'normal', seed = 0, dur = null, glow = true, cola = 0 } = {}) {
  const T = tok('trazar', { energia, seed, dur }), p = clamp(prog(lt, at, T));
  if (p <= 0) return null;
  const c = cumLen(pts), L = c[c.length - 1], d1 = L * p, d0 = cola > 0 ? Math.max(0, d1 - L * cola) : 0;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = color; ctx.lineWidth = width;
  ctx.beginPath(); let started = false;
  const [sx, sy] = pointAtLen(pts, d0); ctx.moveTo(sx, sy); started = true;
  for (let i = 1; i < pts.length; i++) { if (c[i] <= d0) continue; if (c[i] >= d1) break; ctx.lineTo(pts[i][0], pts[i][1]); }
  const [hx, hy, ha] = pointAtLen(pts, d1); if (started) ctx.lineTo(hx, hy); ctx.stroke();
  if (glow && p < 1) { ctx.globalCompositeOperation = 'screen';
    const g = ctx.createRadialGradient(hx, hy, 0, hx, hy, width * 3.2); g.addColorStop(0, rgba('#FFFFFF', 0.95)); g.addColorStop(0.35, rgba(color, 0.7)); g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g; ctx.fillRect(hx - width * 3.2, hy - width * 3.2, width * 6.4, width * 6.4); }
  ctx.restore();
  return { x: hx, y: hy, ang: ha, p };
}

// =============================================================================================
// SKILL · morph — morph REAL de silueta (puntos remuestreados), no "uno se encoge y otro crece".
//   Formas = funciones u∈[0,1) → [x,y] en coords locales (centro 0,0). Se remuestrean a N puntos por
//   longitud de arco y se alinea el índice de B al de A (mínima distancia) UNA vez por pareja (cache).
//   Por fotograma: N lerps + 1 fill. N=96 → ~0,3 ms.
// =============================================================================================
export const FORMAS = {
  circulo: (r = 120) => (u) => [Math.cos(u * TAU - Math.PI / 2) * r, Math.sin(u * TAU - Math.PI / 2) * r],
  corazon: (r = 120) => (u) => { const a = u * TAU, k = r / 17; // curva corazón clásica
    return [16 * Math.pow(Math.sin(a), 3) * k, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * k - r * 0.08]; },
  gota: (r = 120) => (u) => { const a = u * TAU - Math.PI / 2, s = Math.sin(a); return [Math.cos(a) * r * (0.55 + 0.45 * (1 + s) / 2) , s * r * 1.15 + r * 0.1]; },
  rect: (w = 220, h = 260, rad = 30) => (u) => { // rectángulo redondeado recorrido por perímetro
    const P = 2 * (w + h), d = u * P; let x, y;
    if (d < w) { x = -w / 2 + d; y = -h / 2; } else if (d < w + h) { x = w / 2; y = -h / 2 + (d - w); }
    else if (d < 2 * w + h) { x = w / 2 - (d - w - h); y = h / 2; } else { x = -w / 2; y = h / 2 - (d - 2 * w - h); }
    const ix = clamp(x, -w / 2 + rad, w / 2 - rad), iy = clamp(y, -h / 2 + rad, h / 2 - rad), dx = x - ix, dy = y - iy, L = Math.hypot(dx, dy);
    return L > rad ? [ix + dx / L * rad, iy + dy / L * rad] : [x, y]; },
  estrella: (r = 130, n = 5) => (u) => { const a = u * TAU - Math.PI / 2, k = 0.62 + 0.38 * Math.cos(a * n + Math.PI / 2 * 0); return [Math.cos(a) * r * k, Math.sin(a) * r * k]; },
  puno: (r = 120) => (u) => { const a = u * TAU - Math.PI / 2, nud = u > 0.62 && u < 0.98 ? 0.06 * Math.pow(Math.sin((u - 0.62) / 0.36 * Math.PI * 4), 2) : 0;
    return [Math.cos(a) * r * 1.05 * (1 + nud), Math.sin(a) * r * 0.9 * (1 + nud)]; },
};
const _morph = new Map();
function resample(fn, N) {
  const M = N * 8, raw = []; for (let i = 0; i < M; i++) raw.push(fn(i / M));
  raw.push(raw[0]); const c = [0]; for (let i = 1; i < raw.length; i++) c.push(c[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
  const L = c[c.length - 1], out = []; let j = 1;
  for (let i = 0; i < N; i++) { const d = (i / N) * L; while (c[j] < d) j++; const u = (d - c[j - 1]) / Math.max(1e-6, c[j] - c[j - 1]);
    out.push([lerp(raw[j - 1][0], raw[j][0], u), lerp(raw[j - 1][1], raw[j][1], u)]); }
  return out;
}
export function morphPair(key, fa, fb, N = 96) {
  let m = _morph.get(key); if (m) return m;
  const A = resample(fa, N), B0 = resample(fb, N);
  let best = 0, bd = Infinity;
  for (let off = 0; off < N; off++) { let d = 0; for (let i = 0; i < N; i += 4) { const b = B0[(i + off) % N]; d += (A[i][0] - b[0]) ** 2 + (A[i][1] - b[1]) ** 2; } if (d < bd) { bd = d; best = off; } }
  const B = A.map((_, i) => B0[(i + best) % N]); m = { A, B, N }; _morph.set(key, m); return m;
}
/** traza (sin rellenar) la silueta intermedia en p 0..1. torsion = giro de paso (rad) que vende el cambio. */
export function morphPath(m, p, { torsion = 0.35 } = {}) {
  const e = EASE.inOutCubic(clamp(p)), rot = Math.sin(e * Math.PI) * torsion, c = Math.cos(rot), s = Math.sin(rot);
  const bulge = 1 + Math.sin(e * Math.PI) * 0.08;
  ctx.beginPath();
  for (let i = 0; i < m.N; i++) {
    const x = lerp(m.A[i][0], m.B[i][0], e) * bulge, y = lerp(m.A[i][1], m.B[i][1], e) * bulge;
    const X = x * c - y * s, Y = x * s + y * c; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y);
  }
  ctx.closePath(); return e;
}

// =============================================================================================
// SKILL · versus — comparación lado a lado: entran desde los bordes escalonados, divisor que se traza,
//   y el "ganador" recibe énfasis en su palabra. Devuelve estados para que la escena dibuje.
// =============================================================================================
export function versus(lt, at, { izq = [300, 900], der = [780, 900], ganador = null, tGanador = null, seed = 0 } = {}) {
  const T = tok('entrar', { seed }), T2 = tok('entrar', { seed: seed + 7 });
  const pa = prog(lt, at, T), pb = prog(lt, at + 0.09, T2);
  const ea = EASE.outCubic(clamp(pa)), eb = EASE.outCubic(clamp(pb));
  const A = { x: lerp(-260, izq[0], ea), y: izq[1], s: Math.max(0, pa), a: lt >= at ? 1 : 0 };
  const B = { x: lerp(W + 260, der[0], eb), y: der[1], s: Math.max(0, pb), a: lt >= at + 0.09 ? 1 : 0 };
  if (ganador && tGanador != null) { const k = 1 + pulseAt(lt, tGanador, { dur: 0.4 }, 0.12); (ganador === 'izq' ? A : B).s *= k; }
  const div = clamp(prog(lt, at + 0.15, tok('trazar', { seed, dur: 0.45 })));
  return { A, B, div };
}

// =============================================================================================
// SKILL · estela — cinta cónica que sigue la trayectoria reciente (sin blur, sin estado: se muestrea
//   la MISMA posFn hacia atrás). Más legible que el smear de copias para objetos chicos y rápidos.
// =============================================================================================
export function estela(t, posFn, { len = 0.22, n = 10, width = 30, color = '#FFFFFF', alpha = 0.55, minSpeed = 500 } = {}) {
  const [x, y] = posFn(t), [x0, y0] = posFn(t - 1 / 30), sp = Math.hypot(x - x0, y - y0) * 30;
  if (sp < minSpeed) return;
  const k = clamp((sp - minSpeed) / (minSpeed * 2));
  const P = []; for (let i = 0; i <= n; i++) P.push(posFn(t - (i / n) * len));
  ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const u = i / n; ctx.strokeStyle = rgba(color, alpha * k * (1 - u) * (1 - u)); ctx.lineWidth = width * (1 - u * 0.85);
    ctx.beginPath(); ctx.moveTo(P[i][0], P[i][1]); ctx.lineTo(P[i + 1][0], P[i + 1][1]); ctx.stroke();
  }
  ctx.restore();
}
