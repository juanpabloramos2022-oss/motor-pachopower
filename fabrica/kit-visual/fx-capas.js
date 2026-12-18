// fx-capas.js — pachopower, tanda 1 de capas nuevas (propuesta 2026-12-18).
// Pieza APARTE de fx.js a propósito: si algo sale mal se deja de importar y el video sale
// exactamente como el piloto aprobado. Solo depende de lib.js (ctx, W, H, TAU, clamp, lerp, rnd).
// Reglas que respeta: draw(t) puro y determinista (cero estado entre fotogramas, cero Math.random),
// todo lo caro pre-renderizado una vez, por fotograma solo drawImage/transform/alfa/gradiente.
// REGLA ANTI-PULSO: nada aquí escala ni mueve el cuerpo del héroe con el pulso de un elemento.
// La luz que late ilumina superficies; sobre el contorno del héroe se usa la luz SUAVIZADA.
import { ctx, W, H, TAU, clamp, lerp, rnd } from './lib.js';

const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${clamp(a)})`;
};

// =====================================================================
// 0 · sprites pre-renderizados (se pagan UNA vez por video)
// =====================================================================
const _spr = new Map();
/** canvas cuadrado cacheado por key. drawFn(g, size) dibuja centrado en (size/2, size/2). */
export function sprite(key, size, drawFn) {
  let c = _spr.get(key);
  if (!c) {
    c = document.createElement('canvas'); c.width = c.height = size;
    drawFn(c.getContext('2d'), size); _spr.set(key, c);
  }
  return c;
}
const SHAPES = {
  // mota suave (polvo, luz, glow)
  dot: (g, s) => { const r = s / 2, gr = g.createRadialGradient(r, r, 0, r, r, r);
    gr.addColorStop(0, '#fff'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, s, s); },
  // bokeh: disco de borde blando, más plano que la mota (lo cercano desenfocado)
  bokeh: (g, s) => { const r = s / 2, gr = g.createRadialGradient(r, r, 0, r, r, r);
    gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.72, 'rgba(255,255,255,0.45)');
    gr.addColorStop(0.86, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, s, s); },
  // chispa de 4 puntas + núcleo
  spark: (g, s) => { const r = s / 2; g.translate(r, r); g.fillStyle = '#fff';
    for (let k = 0; k < 2; k++) { g.save(); g.rotate(k * Math.PI / 2); g.beginPath();
      g.moveTo(-r, 0); g.quadraticCurveTo(0, -r * 0.09, r, 0); g.quadraticCurveTo(0, r * 0.09, -r, 0); g.fill(); g.restore(); }
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, r * 0.45);
    gr.addColorStop(0, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(-r, -r, s, s); },
  // burbuja: aro + brillo arriba-izquierda
  bubble: (g, s) => { const r = s / 2 - 3; g.translate(s / 2, s / 2);
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = Math.max(2, s * 0.05);
    g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.fill();
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.ellipse(-r * 0.4, -r * 0.42, r * 0.22, r * 0.13, -0.7, 0, TAU); g.fill(); },
};
/** sprite de forma teñido de un color (cache por forma+color+tamaño). */
export function tintedSprite(shape, color, size = 64) {
  return sprite(`${shape}|${color}|${size}`, size, (g, s) => {
    SHAPES[shape](g, s);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, s, s);
  });
}

// =====================================================================
// CAPA 1 · luz única de escena que reacciona (rim light, rebote, volumen y sombra coherentes)
// =====================================================================
/** Una fuente de luz por escena. Todo lo demás la consulta: así la luz es coherente.
 *  pulse(t) opcional 0..1 (ej. latido): solo modula la LUZ, nunca el transform del héroe. */
export function makeLight({ x, y, color = '#FFD98A', radius = 650, base = 0.65, pulse = null }) {
  const at = (t) => base * (pulse ? pulse(t) : 1);
  // versión suavizada (media de 0,6 s, 7 muestras, determinista): para el contorno del héroe,
  // que así "respira" con la luz sin vibrar al ritmo del latido (regla anti-pulso).
  const smooth = (t) => { let s = 0; for (let k = 0; k < 7; k++) s += at(t - 0.3 + k * 0.1); return s / 7; };
  return { x, y, color, radius, at, smooth };
}
/** intensidad de L en el punto (px,py): caída cuadrática suave hasta radius. */
export function lightAt(L, t, px, py, smooth = false) {
  const d = Math.hypot(px - L.x, py - L.y) / L.radius;
  return (smooth ? L.smooth(t) : L.at(t)) * Math.max(0, 1 - d * d);
}
/** resplandor de la fuente: sprite pre-renderizado escalado (no crea gradiente por fotograma). */
export function lightGlow(L, t, scale = 1, alphaMul = 1) {
  const a = L.at(t) * alphaMul; if (a <= 0.01) return;
  const s = tintedSprite('dot', L.color, 256), r = L.radius * scale;
  ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = clamp(a);
  ctx.drawImage(s, L.x - r, L.y - r, r * 2, r * 2); ctx.restore();
}
/** luz rebotada: la luz pinta una superficie receptora (interior del pecho, pared) recortada a ella. */
export function bounceLight(pathFn, L, t, k = 0.55) {
  ctx.save(); pathFn(); ctx.clip(); lightGlow(L, t, 1.15, k); ctx.restore();
}
/** luz de borde (rim): franja interior del contorno SOLO del lado que mira a la luz.
 *  pathFn traza el path de la forma (sin fill). (cx,cy,r) = centro y radio aprox. de la forma.
 *  hero=true usa la luz suavizada (anti-pulso). Coste: 1 clip + 1 stroke con gradiente. */
export function rimLight(pathFn, cx, cy, r, L, t, { width = 12, hero = false, strength = 0.95 } = {}) {
  // fuente DENTRO de la forma (corazón dentro del pecho): el borde no tiene lado iluminado y el
  // gradiente deja un aro falso (visto en el banco). Ahí va bounceLight, no rim.
  if (Math.hypot(L.x - cx, L.y - cy) < r * 0.85) return;
  const k = lightAt(L, t, cx, cy, hero) * strength; if (k < 0.02) return;
  const ang = Math.atan2(L.y - cy, L.x - cx), gx = Math.cos(ang) * r, gy = Math.sin(ang) * r;
  const g = ctx.createLinearGradient(cx - gx, cy - gy, cx + gx, cy + gy);
  g.addColorStop(0, rgba(L.color, 0)); g.addColorStop(0.58, rgba(L.color, 0)); g.addColorStop(1, rgba(L.color, k));
  ctx.save(); pathFn(); ctx.clip();
  ctx.globalCompositeOperation = 'screen'; ctx.lineWidth = width * 2; ctx.lineJoin = 'round';
  ctx.strokeStyle = g; pathFn(); ctx.stroke(); ctx.restore();
}
/** volumen con la luz de la escena (reemplazo de shadeVolume con luz fija arriba-izquierda):
 *  el brillo se corre HACIA la luz y la sombra al lado opuesto. */
export function shadeVolumeL(pathFn, x, y, r, L, t, dark = '#2A0C14', a = 0.34) {
  const ang = Math.atan2(L.y - y, L.x - x), ox = Math.cos(ang) * r * 0.42, oy = Math.sin(ang) * r * 0.42;
  const k = clamp(0.45 + lightAt(L, t, x, y, true));
  ctx.save(); pathFn(); ctx.clip();
  const g = ctx.createRadialGradient(x + ox, y + oy, r * 0.08, x, y, r * 1.25);
  g.addColorStop(0, rgba('#FFFFFF', a * k)); g.addColorStop(0.55, rgba('#FFFFFF', 0)); g.addColorStop(1, rgba(dark, a * 0.9));
  ctx.fillStyle = g; ctx.fillRect(x - r * 1.4, y - r * 1.4, r * 2.8, r * 2.8); ctx.restore();
}
/** desplazamiento de la sombra de contacto: huye de la luz (pasar a contactShadow(x+dx, ...)). */
export function shadowOffset(L, x, y, w) {
  return clamp((x - L.x) / L.radius, -1, 1) * w * 0.35;
}

// =====================================================================
// CAPA 2 · partículas deterministas sin estado (polvo, chispas, burbujas, estrellas, bokeh)
// =====================================================================
/** Campo continuo: cada partícula i es función cerrada de (i, t). Al morir renace en otro sitio
 *  (nueva semilla por ciclo). Mismo t → mismo fotograma, sin simulación ni memoria.
 *  o: {n, seed, shape:'dot'|'bokeh'|'spark'|'bubble', color, area:{x,y,w,h}, life, vx, vy, g,
 *      wobble, size:[min,max], alpha, light (makeLight → solo se ven dentro de la luz), twinkle} */
export function particles(t, o = {}) {
  const { n = 50, seed = 1, shape = 'dot', color = '#FFF1CC', area = { x: 0, y: 0, w: W, h: H },
    life = 5, vx = 0, vy = -18, g = 0, wobble = 14, size = [6, 18], alpha = 0.55,
    light = null, twinkle = 0, blend = 'screen' } = o;
  const spr = tintedSprite(shape, color, shape === 'bokeh' ? 128 : 64);
  ctx.save(); ctx.globalCompositeOperation = blend;
  for (let i = 0; i < n; i++) {
    const r1 = rnd(seed * 97.1 + i * 1.37), r2 = rnd(seed * 31.7 + i * 2.71), r3 = rnd(seed * 13.3 + i * 4.13);
    const lf = life * (0.7 + r3 * 0.6), ph = t / lf + r1, cyc = Math.floor(ph), age = (ph - cyc) * lf;
    const rx = rnd(seed * 7.3 + i * 5.31 + cyc * 11.17), ry = rnd(seed * 3.9 + i * 8.77 + cyc * 17.3);
    const x = area.x + rx * area.w + vx * age + Math.sin(t * 0.9 + r2 * TAU) * wobble;
    const y = area.y + ry * area.h + vy * age + 0.5 * g * age * age;
    let a = alpha * Math.sin((age / lf) * Math.PI);                 // nace y muere suave
    if (twinkle) a *= 1 - twinkle * (0.5 + 0.5 * Math.sin(t * (3 + r2 * 4) + r1 * TAU));
    if (light) a *= clamp(lightAt(light, t, x, y) / Math.max(0.01, light.at(t)));
    if (a < 0.015) continue;
    const s = lerp(size[0], size[1], r2);
    ctx.globalAlpha = clamp(a); ctx.drawImage(spr, x - s / 2, y - s / 2, s, s);
  }
  ctx.restore();
}
/** Estallido único en t0 (chispas del corazón, gota que cae): velocidad radial con arrastre de
 *  forma cerrada x = x0 + v·(1−e^(−k·age))/k, más gravedad. Antes de t0 y tras life no dibuja nada. */
export function burst(t, t0, o = {}) {
  const { x = W / 2, y = H / 2, n = 24, seed = 3, shape = 'spark', color = '#FFE45C', speed = [500, 1100],
    drag = 3.2, g = 900, life = 0.9, size = [14, 30], alpha = 1, spread = TAU, dir = 0 } = o;
  const age = t - t0; if (age < 0 || age > life) return;
  const spr = tintedSprite(shape, color, 64), dk = (1 - Math.exp(-drag * age)) / drag;
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < n; i++) {
    const r1 = rnd(seed * 41.3 + i * 3.1), r2 = rnd(seed * 17.9 + i * 6.7);
    const a = dir - spread / 2 + r1 * spread, v = lerp(speed[0], speed[1], r2);
    const px = x + Math.cos(a) * v * dk, py = y + Math.sin(a) * v * dk + 0.5 * g * age * age * 0.35;
    const u = age / life, s = lerp(size[0], size[1], r2) * (1 - u * 0.6);
    ctx.globalAlpha = clamp(alpha * (1 - u * u)); ctx.drawImage(spr, px - s / 2, py - s / 2, s, s);
  }
  ctx.restore();
}

// =====================================================================
// CAPA 3 · foco y aire: rack focus falso + neblina por profundidad
// =====================================================================
const _depth = new Map();
/** capa estática pre-renderizada DOS veces (nítida y desenfocada), con neblina horneada opcional.
 *  haze = ['#color', alfa]: lo lejano se tiñe del color del aire y pierde contraste. */
export function depthLayer(key, drawFn, { blur = 18, haze = null, pad = 320 } = {}) {
  let d = _depth.get(key); if (d) return d;
  const mk = () => { const c = document.createElement('canvas'); c.width = W + pad * 2; c.height = H + pad * 2; return c; };
  const sharp = mk(), sg = sharp.getContext('2d'); sg.translate(pad, pad); drawFn(sg);
  if (haze) { sg.setTransform(1, 0, 0, 1, 0, 0); sg.globalCompositeOperation = 'source-atop';
    sg.fillStyle = rgba(haze[0], haze[1]); sg.fillRect(0, 0, sharp.width, sharp.height); }
  const soft = mk(), fg = soft.getContext('2d'); fg.filter = `blur(${blur}px)`; fg.drawImage(sharp, 0, 0);
  d = { sharp, soft, pad }; _depth.set(key, d); return d;
}
/** dibuja la capa con desenfoque f 0 (nítida) .. 1 (borrosa) en coordenadas de escena. */
export function drawDepthLayer(d, f = 0) {
  f = clamp(f);
  if (f < 0.98) ctx.drawImage(d.sharp, -d.pad, -d.pad);
  if (f > 0.02) { ctx.save(); ctx.globalAlpha = f; ctx.drawImage(d.soft, -d.pad, -d.pad); ctx.restore(); }
}
/** cuánto se desenfoca una capa de profundidad `depth` si el foco está en `focusDepth`. */
export const defocus = (depth, focusDepth, range = 0.55) => clamp(Math.abs(depth - focusDepth) / range);
/** foco que viaja por la escena: keys = [[ltSegundos, depth], ...] con transición smoothstep. */
export function focusAt(lt, keys = [[0, 1]]) {
  if (lt <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (lt < keys[i][0]) {
    const [t0, a] = keys[i - 1], [t1, b] = keys[i], u = (lt - t0) / (t1 - t0);
    return lerp(a, b, u * u * (3 - 2 * u));
  }
  return keys[keys.length - 1][1];
}
let _soft = null;
/** desenfoque barato de una capa ANIMADA (el héroe cuando el foco se va al fondo):
 *  se dibuja a baja resolución y se reescala con suavizado. amount 0..1. Sin ctx.filter por fotograma. */
export function softDraw(amount, drawFn) {
  if (amount < 0.05) { drawFn(); return; }
  const sc = lerp(0.6, 0.22, clamp(amount));
  if (!_soft) { _soft = document.createElement('canvas'); _soft.width = W; _soft.height = H; }
  const g = _soft.getContext('2d'), sw = Math.ceil(W * sc), sh = Math.ceil(H * sc);
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, sw + 2, sh + 2);
  const m = ctx.getTransform(); g.setTransform(m.a * sc, m.b * sc, m.c * sc, m.d * sc, m.e * sc, m.f * sc);
  const keep = ctx; // drawFn dibuja con el ctx compartido de lib.js: se redirige temporalmente
  swapCtx(g); try { drawFn(); } finally { swapCtx(keep); }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(_soft, 0, 0, sw, sh, 0, 0, W, H); ctx.restore();
}
// lib.js exporta setCtx(); softDraw la usa para redirigir el dibujo. Se inyecta para no acoplar:
let swapCtx = () => { throw new Error('fx-capas: llamar useSetCtx(setCtx) una vez al arrancar'); };
export function useSetCtx(setCtx) { swapCtx = setCtx; }

// =====================================================================
// CAPA 4 · cámara con intención declarada por escena
// =====================================================================
const sstep = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
/** temblor con intención: anclado a un instante (palabra de impacto), decae en `dur`.
 *  Suma de 3 senos de frecuencias no múltiplos con fase sembrada: determinista y orgánico. */
export function shakeAt(lt, at, amp = 9, dur = 0.3, seed = 1) {
  const u = (lt - at) / dur; if (u < 0 || u > 1) return { x: 0, y: 0, rot: 0 };
  const env = Math.min(1, u * 12) * (1 - u) * (1 - u), p = rnd(seed) * TAU, q = (lt - at) * TAU;
  const n = (f1, f2, f3, ph) => (Math.sin(q * f1 + ph) * 0.6 + Math.sin(q * f2 + ph * 1.7) * 0.3 + Math.sin(q * f3 + ph * 2.3) * 0.1);
  return { x: n(13, 21.7, 37.3, p) * amp * env, y: n(11.3, 19.1, 31.9, p + 1) * amp * env, rot: n(7.1, 15.3, 23.9, p + 2) * 0.006 * env };
}
/** estado de cámara en el instante lt de una escena de duración d.
 *  m = {type, amt, from:[x,y], to:[x,y], hold, shakes:[{at, amp, dur}]}
 *  push  (acercarse al detalle, tensión)  · pull (revelar escala, payoff)
 *  pan/tilt (viajar de un dato a otro)    · track (seguir al héroe: m.follow(lt) → [x,y])
 *  dolly (como push pero con parallax real: la escena aplica zoom POR CAPA vía layer())
 *  hold  (quieto: el silencio visual también retiene, ideal antes del payoff) */
export function camAt(lt, d, m = {}) {
  const type = m.type || 'push', amt = m.amt ?? 0.07, hold = m.hold ?? 0;
  const u = sstep(lt / Math.max(0.01, d - hold));
  let x = 0, y = 0, zoom = 0;
  if (type === 'push' || type === 'dolly') zoom = amt * u;
  else if (type === 'pull') zoom = amt * (1 - u);
  if (m.from && m.to) { x = lerp(m.from[0], m.to[0], u); y = lerp(m.from[1], m.to[1], u); }
  if (type === 'track' && m.follow) { const [fx, fy] = m.follow(lt); x = fx - W / 2; y = fy - H * 0.47; }
  let rot = 0;
  for (const s of m.shakes || []) { const k = shakeAt(lt, s.at, s.amp, s.dur, s.seed || 1); x += k.x; y += k.y; rot += k.rot; }
  return { x, y, zoom, rot, type };
}
/** aplica la cámara como UN transform (escenas sin capas). Con capas, pasar cam a layer() de fx.js
 *  y en 'dolly' NO aplicar este transform global (el zoom lo hace cada capa según su profundidad). */
export function applyCam(cam, ax = W / 2, ay = H * 0.47) {
  const z = 1 + (cam.type === 'dolly' ? 0 : cam.zoom);
  ctx.translate(ax, ay); ctx.rotate(cam.rot); ctx.scale(z, z); ctx.translate(-ax - cam.x, -ay - cam.y);
}

// =====================================================================
// CAPA 5 · actuación viva: mirada en cadena, IK para señalar/agarrar, peso al caer, estela
// =====================================================================
/** cadena de mirada: ojos primero, cabeza 90 ms después, torso 200 ms después (solapamiento).
 *  targetFn(t) → [x,y] (el dato que mira). eye = [x,y] centro de los ojos en coords de escena.
 *  Devuelve pupila (px,py en -1..1 · multiplicar por el radio útil del ojo), rotación de cabeza y lean
 *  del torso. Todo sale de la línea de tiempo del HÉROE, nunca del pulso de un elemento. */
export function gaze(t, targetFn, eye, { headMax = 0.16, leanMax = 0.05 } = {}) {
  const dir = (tt) => { const [tx, ty] = targetFn(Math.max(0, tt)); const dx = tx - eye[0], dy = ty - eye[1], L = Math.hypot(dx, dy) || 1; return [dx / L, dy / L]; };
  const e = dir(t), h = dir(t - 0.09), b = dir(t - 0.2);
  return { px: e[0], py: e[1], headRot: h[0] * headMax, headDY: h[1] * 10, lean: b[0] * leanMax };
}
/** parpadeo irregular determinista (intervalos 2,2-5,2 s) + parpadeo extra en cada cambio de mirada.
 *  El de fx.js es periódico exacto (cada 3,4 s): en 60 s son 17 parpadeos al compás y se nota.
 *  saccades = lista de instantes en que el objetivo de la mirada cambia (opcional). */
const _blinks = new Map();
export function blinkNatural(t, seed = 0, saccades = []) {
  let list = _blinks.get(seed);
  if (!list) { list = []; let x = 0.8 + rnd(seed * 9.1) * 1.5, k = 0;
    while (x < 400) { list.push(x); x += 2.2 + rnd(seed * 5.3 + k * 1.91) * 3.0; k++; } _blinks.set(seed, list); }
  const dur = 0.13;
  for (const b of list) { if (b > t) break; if (t - b < dur) return true; }
  for (const s of saccades) if (t - s >= 0.02 && t - s < 0.02 + dur) return true;
  return false;
}
/** IK analítica de 2 huesos: hombro (sx,sy) → objetivo (tx,ty), brazo l1 y antebrazo l2.
 *  bend = 1 | -1 elige hacia dónde dobla el codo. Si no alcanza, estira hacia el objetivo.
 *  Devuelve ángulos absolutos (a1 hombro, a2 antebrazo) y puntos codo/mano para limb()/drawArm(). */
export function ik2(sx, sy, tx, ty, l1, l2, bend = 1) {
  const dx = tx - sx, dy = ty - sy, dist = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.01);
  const base = Math.atan2(dy, dx), cosA = (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist);
  const a1 = base - bend * Math.acos(clamp(cosA, -1, 1));
  const ex = sx + Math.cos(a1) * l1, ey = sy + Math.sin(a1) * l1;
  const a2 = Math.atan2(sy + Math.sin(base) * dist - ey, sx + Math.cos(base) * dist - ex);
  return { a1, a2, ex, ey, hx: ex + Math.cos(a2) * l2, hy: ey + Math.sin(a2) * l2 };
}
/** señalar con anticipación: la mano retrocede un poco, sale disparada con sobreimpulso y se asienta.
 *  p 0..1 progreso del gesto; rest/target = [x,y] mano en reposo y punto señalado. */
export function pointPath(p, rest, target) {
  p = clamp(p);
  const back = p < 0.22 ? Math.sin((p / 0.22) * Math.PI) * 0.12 : 0;           // anticipación
  const u = p < 0.22 ? 0 : (p - 0.22) / 0.78, s = 1.7, v = u - 1;
  const go = u <= 0 ? 0 : 1 + (s + 1) * v * v * v + s * v * v;                    // eBack
  const k = go - back;
  return [lerp(rest[0], target[0], k), lerp(rest[1], target[1], k)];
}
/** peso al aterrizar: oscilación amortiguada de squash tras tLand (para act() de fx.js).
 *  Positivo = aplasta. Antes de tLand devuelve 0. Usar en el héroe con SU tiempo de caída. */
export function settle(t, tLand, amt = 0.7, k = 150, z = 0.32) {
  const u = t - tLand; if (u < 0) return 0;
  const w = Math.sqrt(k), wd = w * Math.sqrt(1 - z * z);
  return amt * Math.exp(-z * w * u) * Math.cos(wd * u);
}
/** estela de movimiento rápido (smear) sin blur: copias fantasma hacia atrás en la trayectoria,
 *  solo cuando la velocidad supera minSpeed px/s. posFn(t) → [x,y]; drawAt(x,y) dibuja el objeto.
 *  Coste: hasta n dibujos extra del objeto SOLO en los fotogramas rápidos. */
export function smear(t, posFn, drawAt, { n = 3, minSpeed = 1400, spacing = 1 / 90 } = {}) {
  const [x, y] = posFn(t), [x0, y0] = posFn(t - 1 / 30), speed = Math.hypot(x - x0, y - y0) * 30;
  if (speed > minSpeed) {
    const k = clamp((speed - minSpeed) / minSpeed);
    for (let i = n; i >= 1; i--) {
      const [gx, gy] = posFn(t - i * spacing);
      ctx.save(); ctx.globalAlpha = (0.32 / i) * k; drawAt(gx, gy); ctx.restore();
    }
  }
  drawAt(x, y);
}
