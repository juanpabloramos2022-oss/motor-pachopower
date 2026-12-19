// fx.js — capa visual reutilizable del canal «Ahora ya lo sabes» (2026-12-17, orden de pablo).
// Las 7 mejoras como piezas opt-in por escena. draw(t) sigue siendo función pura del tiempo:
// todo lo caro se pre-renderiza una vez (gradientes, grano, fondo desenfocado) y por fotograma
// solo se animan transform/opacidad. Sin GPU, sin librerías, $0.
// Uso: copiar a proyecto/src/core/fx.js e importar desde shots.js / main.js. Ver kit-visual/README.md.
import { ctx, C, W, H, TAU, clamp, lerp, rnd } from './lib.js';

// ---------- easing extra (mejora 4: actuación) ----------
export const eBack = (t, s = 1.9) => { const u = t - 1; return 1 + (s + 1) * u * u * u + s * u * u; };
export const eElastic = (t, amp = 1, per = 0.42) => t <= 0 ? 0 : t >= 1 ? 1
  : amp * Math.pow(2, -9 * t) * Math.sin((t - per / 4) * TAU / per) + 1;
export const eBounce = (t) => {
  const n = 7.5625, d = 2.75;
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
  if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
  return n * (t -= 2.625 / d) * t + 0.984375;
};
/** resorte amortiguado 0→1 con sobreimpulso controlado (k = rigidez, z = amortiguación) */
export const eSpring = (t, k = 90, z = 0.42) => {
  if (t <= 0) return 0; if (t >= 1) return 1;
  const w = Math.sqrt(k), wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t));
};

// ---------- 1 · luz y atmósfera pre-renderizada ----------
const hexA = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`;
};
/** resplandor radial (sol, lámpara, corazón que late). blend 'screen' suma luz sin lavar el dibujo. */
export function glow(x, y, r, color = '#FFD43B', alpha = 0.55, blend = 'screen') {
  if (alpha <= 0 || r <= 0) return;
  ctx.save(); ctx.globalCompositeOperation = blend;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, hexA(color, alpha));
  g.addColorStop(0.45, hexA(color, alpha * 0.38));
  g.addColorStop(1, hexA(color, 0));
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}
/** viñeta suave: lleva el ojo al centro. strength 0..1 (0.35 = sutil de canal). */
export function vignette(strength = 0.35, color = '#0B1220') {
  if (strength <= 0) return;
  ctx.save();
  const g = ctx.createRadialGradient(W / 2, H * 0.46, H * 0.28, W / 2, H * 0.52, H * 0.72);
  g.addColorStop(0, hexA(color, 0));
  g.addColorStop(1, hexA(color, strength * 0.62));
  ctx.fillStyle = g; ctx.fillRect(-320, -320, W + 640, H + 640);
  ctx.restore();
}
/** atmósfera vertical: tiñe la escena con hora/clima (amanecer, noche, dentro del cuerpo).
 *  top/bottom = [color, alpha]. 'multiply' oscurece, 'screen' aclara; se puede llamar dos veces. */
export function atmosphere(top, bottom, blend = 'multiply') {
  ctx.save(); ctx.globalCompositeOperation = blend;
  const g = ctx.createLinearGradient(0, -200, 0, H + 200);
  g.addColorStop(0, hexA(top[0], top[1]));
  g.addColorStop(1, hexA(bottom[0], bottom[1]));
  ctx.fillStyle = g; ctx.fillRect(-320, -320, W + 640, H + 640);
  ctx.restore();
}
/** cono de luz (lámpara, foco, linterna): trapecio con gradiente que se apaga. ang en radianes. */
export function lightCone(x, y, len, ang, spread = 0.42, color = '#FFE9A8', alpha = 0.5) {
  if (alpha <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.globalCompositeOperation = 'screen';
  const g = ctx.createLinearGradient(0, 0, len, 0);
  g.addColorStop(0, hexA(color, alpha)); g.addColorStop(1, hexA(color, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.lineTo(len, -Math.tan(spread) * len); ctx.lineTo(len, Math.tan(spread) * len);
  ctx.closePath(); ctx.fill(); ctx.restore();
}
/** volumen falso para órganos/props: luz arriba-izquierda + sombra abajo-derecha, recortado a la forma.
 *  pathFn() debe trazar el path (sin fill). Llamar DESPUÉS de rellenar la forma base. */
export function shadeVolume(pathFn, x, y, r, light = '#FFFFFF', dark = '#3A0E18', a = 0.34) {
  ctx.save(); pathFn(); ctx.clip();
  let g = ctx.createRadialGradient(x - r * 0.38, y - r * 0.42, r * 0.1, x, y, r * 1.25);
  g.addColorStop(0, hexA(light, a)); g.addColorStop(0.55, hexA(light, 0)); g.addColorStop(1, hexA(dark, a * 0.9));
  ctx.fillStyle = g; ctx.fillRect(x - r * 1.4, y - r * 1.4, r * 2.8, r * 2.8);
  ctx.restore();
}

// ---------- 2 · sombra de contacto + suelo con profundidad ----------
/** elipse difuminada bajo personaje/prop. lift 0..1 (en el aire): la sombra se achica y aclara. */
export function contactShadow(x, y, w, alpha = 0.34, lift = 0, color = '#14100C') {
  const k = 1 - clamp(lift) * 0.45, a = alpha * (1 - clamp(lift) * 0.55);
  if (a <= 0.01) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.24);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, w * k);
  g.addColorStop(0, hexA(color, a)); g.addColorStop(0.62, hexA(color, a * 0.55)); g.addColorStop(1, hexA(color, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, w * k, 0, TAU); ctx.fill();
  ctx.restore();
}
/** suelo con profundidad: gradiente + líneas de fuga hacia el horizonte. y = línea de horizonte. */
export function floorDepth(y, near = '#D8CDB2', far = '#EFE8D6', lineColor = '#B9AB8C', lines = 7) {
  const g = ctx.createLinearGradient(0, y, 0, H + 300);
  g.addColorStop(0, far); g.addColorStop(1, near);
  ctx.fillStyle = g; ctx.fillRect(-320, y, W + 640, H + 320 - y);
  ctx.save(); ctx.strokeStyle = lineColor; ctx.globalAlpha = 0.5; ctx.lineWidth = 4;
  for (let i = 0; i <= lines; i++) {
    const bx = -420 + (W + 840) * (i / lines);
    ctx.beginPath(); ctx.moveTo(W / 2 + (bx - W / 2) * 0.16, y); ctx.lineTo(bx, H + 300); ctx.stroke();
  }
  for (let i = 1; i <= 4; i++) {
    const yy = y + Math.pow(i / 4, 1.7) * (H + 260 - y);
    ctx.globalAlpha = 0.16 + i * 0.09;
    ctx.beginPath(); ctx.moveTo(-320, yy); ctx.lineTo(W + 320, yy); ctx.stroke();
  }
  ctx.restore();
}

// ---------- 3 · parallax multicapa + fondo pre-desenfocado ----------
const _prerenderCache = new Map();
/** dibuja drawFn UNA vez en canvas fuera de pantalla (con blur opcional) y lo reutiliza cada fotograma.
 *  key único por fondo. El blur se paga una sola vez, no por fotograma. */
export function prerender(key, drawFn, { w = W + 640, h = H + 640, blur = 0 } = {}) {
  let c = _prerenderCache.get(key);
  if (!c) {
    c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    if (blur > 0) g.filter = `blur(${blur}px)`;
    g.translate(320, 320);
    // drawFn dibuja con el ctx compartido: se le pasa el ctx destino y debe usarlo
    drawFn(g);
    _prerenderCache.set(key, c);
  }
  return c;
}
export function drawPrerender(c, dx = 0, dy = 0, scale = 1, alpha = 1) {
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.translate(W / 2 + dx, H / 2 + dy); ctx.scale(scale, scale);
  ctx.drawImage(c, -c.width / 2, -c.height / 2);
  ctx.restore();
}
/** capa parallax: depth 0 = fondo lejano (casi no se mueve), 1 = primer plano (se mueve entero).
 *  cam = {x, y, zoom} desplazamiento/zoom de cámara de la escena en 0..1 de progreso propio. */
export function layer(depth, cam, drawFn) {
  const d = clamp(depth, 0, 1.6);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  const z = 1 + (cam.zoom || 0) * d;
  ctx.scale(z, z);
  ctx.translate(-W / 2 - (cam.x || 0) * d, -H / 2 - (cam.y || 0) * d);
  drawFn();
  ctx.restore();
}

// ---------- 4 · actuación: squash & stretch, anticipación, seguimiento ----------
/** envuelve un dibujo con squash/stretch anclado en los pies (x, y = punto de apoyo).
 *  amt > 0 aplasta (ancho y bajo), amt < 0 estira (flaco y alto). Volumen se conserva aprox.
 *  REGLA: nunca meter el pulso de un elemento (latido/parpadeo) en el amt del cuerpo entero
 *  del personaje (vibra al ritmo del elemento); el pulso va solo en el elemento y su glow. */
export function act(x, y, amt, drawFn, rot = 0) {
  const sy = 1 - amt * 0.32, sx = 1 + amt * 0.26;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sx, sy); ctx.translate(-x, -y);
  drawFn(); ctx.restore();
}
/** curva de salto con anticipación y aterrizaje: p 0..1 → {lift 0..1, squash -1..1}
 *  agacha (anticipación) → estira subiendo → aplasta al caer → rebota a neutro. */
export function jumpPose(p) {
  p = clamp(p);
  if (p < 0.18) { const u = p / 0.18; return { lift: 0, squash: Math.sin(u * Math.PI) * 0.85 }; }
  if (p < 0.72) {
    const u = (p - 0.18) / 0.54, lift = Math.sin(u * Math.PI);
    return { lift, squash: -0.75 * Math.cos(u * Math.PI) * (1 - lift * 0.35) };
  }
  const u = (p - 0.72) / 0.28;
  return { lift: 0, squash: Math.sin(u * Math.PI) * 0.9 * (1 - u * 0.55) };
}
/** seguimiento (follow-through): valor que persigue al objetivo con retraso elástico.
 *  Determinista: se calcula desde la historia de la función objetivo, sin estado. */
export function follow(fn, t, lag = 0.14, wobble = 0.35) {
  const a = fn(Math.max(0, t - lag)), b = fn(Math.max(0, t - lag * 2.1));
  return a + (a - b) * wobble;
}
/** parpadeo determinista: true durante ~130 ms cada ~3,4 s (desfase por seed entre personajes).
 *  Uso: eyes: blink(t) && eyes!=='wide' ? 'closed' : eyes. Sin parpadeo el héroe se lee muñeco. */
export function blink(t, seed = 0) {
  const p = (t + seed * 1.37) % 3.4;
  return p < 0.13;
}

// ---------- 5 · boca que habla (visemas por amplitud de voz) ----------
let _amp = null; // {step, vals[]} amplitud RMS normalizada de la narración
export function setAmpData(d) { _amp = d; }
export async function loadAmp(url = 'data/amp.json') {
  try { const r = await fetch(url, { cache: 'no-store' }); if (r.ok) _amp = await r.json(); } catch (e) { /* sin amp: boca cerrada */ }
  return _amp;
}
/** amplitud de la voz en el segundo t (0..1), suavizada entre muestras */
export function ampAt(t) {
  if (!_amp || !_amp.vals.length) return 0;
  const at = tt => { const f = tt / _amp.step, i = Math.floor(f), u = f - i;
    const a = _amp.vals[Math.min(Math.max(i, 0), _amp.vals.length - 1)] || 0;
    const b = _amp.vals[Math.min(Math.max(i + 1, 0), _amp.vals.length - 1)] || 0;
    return lerp(a, b, u); };
  // envolvente: ataque rápido (mira 40 ms adelante) + caída suave (recuerda 120 ms),
  // umbral 0.06 para que la boca cierre en pausas y no quede siempre abierta
  const v = Math.max(at(t + 0.04), at(t) * 0.92, at(t - 0.06) * 0.78, at(t - 0.12) * 0.6);
  return Math.pow(clamp((v - 0.06) / 0.8), 0.85);
}
/** boca visema en coords locales de la cabeza (centro en 0,0 aprox. como kit.head).
 *  amp 0..1 elige forma: cerrada → entreabierta → A → O. smile -1..1 curva las comisuras. */
export function talkMouth(x, y, amp, s = 1, smile = 0.25) {
  const a = clamp(amp);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (a < 0.07) { // cerrada / M-B-P: línea suave con comisuras según smile
    ctx.strokeStyle = C.mouth; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-30, 0);
    ctx.quadraticCurveTo(0, 10 + smile * 16, 30, 0); ctx.stroke();
  } else {
    const open = 6 + a * 44, wide = 34 - a * 10 + smile * 6;
    ctx.beginPath();
    ctx.moveTo(-wide, -2);
    ctx.quadraticCurveTo(0, -open * 0.55 - 4, wide, -2);
    ctx.quadraticCurveTo(0, open + smile * 8, -wide, -2);
    ctx.closePath(); ctx.fillStyle = C.mouth; ctx.fill();
    // dientes arriba, lengua abajo (solo cuando abre de verdad)
    ctx.save(); ctx.clip();
    ctx.fillStyle = C.white; ctx.fillRect(-wide, -open * 0.6 - 6, wide * 2, 13 + a * 5);
    if (a > 0.32) { ctx.beginPath(); ctx.ellipse(0, open * 0.92, wide * 0.62, open * 0.42, 0, 0, TAU); ctx.fillStyle = C.pink; ctx.fill(); }
    ctx.restore();
  }
  ctx.restore();
}

// ---------- 6 · transiciones con forma ----------
/** Dibuja la transición entre escena saliente y entrante. p 0..1.
 *  type: 'fade' | 'circle' (iris desde cx,cy) | 'wipe' (barrido diagonal) | 'zoom' (entrante crece).
 *  prevFn/nextFn dibujan cada escena completa. La costura del bucle NO usa transición. */
export function transition(type, p, prevFn, nextFn, cx = W / 2, cy = H * 0.44) {
  p = clamp(p);
  if (p <= 0) { prevFn(); return; }
  if (p >= 1) { nextFn(); return; }
  const e = p * p * (3 - 2 * p); // smoothstep
  if (type === 'fade') {
    prevFn(); ctx.save(); ctx.globalAlpha = e; nextFn(); ctx.restore();
  } else if (type === 'circle') {
    prevFn();
    ctx.save(); ctx.beginPath();
    ctx.arc(cx, cy, e * Math.hypot(W, H) * 0.62, 0, TAU); ctx.clip();
    nextFn(); ctx.restore();
    ctx.save(); ctx.strokeStyle = C.yellow; ctx.globalAlpha = 0.85 * (1 - e); ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(cx, cy, e * Math.hypot(W, H) * 0.62, 0, TAU); ctx.stroke(); ctx.restore();
  } else if (type === 'wipe') {
    prevFn();
    ctx.save(); ctx.beginPath();
    const x = lerp(-H * 0.35, W + H * 0.35, e);
    ctx.moveTo(-400, -400); ctx.lineTo(x - H * 0.35, -400); ctx.lineTo(x, H + 400); ctx.lineTo(-400, H + 400);
    ctx.closePath(); ctx.clip(); nextFn(); ctx.restore();
  } else if (type === 'zoom') {
    // entrante nace grande y se asienta (siempre cubre pantalla: nada de picture-in-picture)
    prevFn();
    ctx.save(); ctx.translate(cx, cy);
    const s = lerp(1.85, 1, e); ctx.scale(s, s); ctx.globalAlpha = Math.min(1, e * 1.35);
    ctx.translate(-cx, -cy); nextFn(); ctx.restore();
  } else { nextFn(); }
}
/** morph entre dos objetos: aFn/bFn dibujan cada forma centrada en (x,y) a escala 1.
 *  Interpola escala+rotación+alfa con squash de paso (corazón → reloj, hueso → regla). */
export function morph(x, y, p, aFn, bFn, s = 1) {
  p = clamp(p);
  const sq = Math.sin(p * Math.PI);
  ctx.save(); ctx.translate(x, y);
  if (p < 0.62) {                       // A se encoge girando hacia el centro
    const u = p / 0.62, sc = s * (1 - u * 0.92);
    ctx.save(); ctx.globalAlpha = 1 - Math.max(0, u - 0.72) / 0.28;
    ctx.rotate(-u * 0.38); ctx.scale(sc * (1 + sq * 0.22), sc * (1 - sq * 0.26));
    aFn(); ctx.restore();
  }
  if (p > 0.38) {                       // B nace del mismo punto con rebote elástico
    const u = (p - 0.38) / 0.62, sc = s * (0.08 + eBack(u, 1.6) * 0.92);
    ctx.save(); ctx.globalAlpha = Math.min(1, u * 2.4);
    ctx.rotate((1 - u) * 0.38); ctx.scale(sc * (1 + sq * 0.22), sc * (1 - sq * 0.26));
    bFn(); ctx.restore();
  }
  if (p > 0.3 && p < 0.75) {            // anillo de chispas en el punto de transformación
    const u = (p - 0.3) / 0.45;
    ctx.save(); ctx.globalAlpha = (1 - u) * 0.9; ctx.strokeStyle = '#FFE45C'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.arc(0, 0, 60 + u * 300 * s, 0, TAU); ctx.stroke();
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * TAU + u * 1.4, r = (90 + u * 330) * s;
      ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 7, 0, TAU);
      ctx.fillStyle = '#FFE45C'; ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

// ---------- 7 · grano/textura + color de canal ----------
let _grainTile = null;
function grainTile() {
  if (_grainTile) return _grainTile;
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), img = g.createImageData(256, 256);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 84 + Math.floor(rnd(i * 0.001) * 168);
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  _grainTile = c; return c;
}
/** grano de canal: tile de ruido pre-renderizado, alfa baja, desplazamiento por fotograma (seed = frame).
 *  Unifica estilos y disimula banding tras compresión de plataforma. alpha 0.05 = sutil. */
export function grain(alpha = 0.055, seed = 0) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha; ctx.globalCompositeOperation = 'overlay';
  const pat = ctx.createPattern(grainTile(), 'repeat');
  const ox = Math.floor(rnd(seed * 3 + 1) * 256), oy = Math.floor(rnd(seed * 7 + 2) * 256);
  ctx.translate(-ox, -oy); ctx.fillStyle = pat;
  ctx.fillRect(-320, -320, W + 640 + 256, H + 640 + 256);
  ctx.restore();
}
/** tinte de color de canal en canvas (cálido arriba, frío abajo, muy sutil).
 *  El grade principal va en el encode (ffmpeg eq/curves, ver README); esto es el remate. */
export function channelTint(warm = 0.05, cool = 0.045) {
  atmosphere(['#FFB35C', warm], ['#2E6BFF', cool], 'overlay');
}

// ---------- 8 · pasadas de pantalla completa HORNEADAS (tanda 6 · T13) ----------
// Medido (Chromium sin GPU, 1080×1920): vignette() 3,98 ms → vinetaRapida() 0,67; atmosphere(multiply) 3,71 → 2,19; channelTint(overlay) 4,31 → 2,72.
// Mismo gradiente y MISMO modo de mezcla que las versiones vivas: solo cambia que el gradiente se pinta una vez en un lienzo y luego se copia.
// (Se probó un sprite para glow(): no ahorra nada, 5,39 vs 5,28 ms con r=600: el costo es el relleno con 'screen', no el gradiente. Descartado.)
const _fxr = new Map();
function _rapida(key, dibujar) {
  const M = ctx.getTransform(), cw = ctx.canvas.width, ch = ctx.canvas.height, k = `${key}|${cw}x${ch}|${M.a},${M.b},${M.c},${M.d},${M.e},${M.f}`;
  let c = _fxr.get(k); if (!c) { c = document.createElement('canvas'); c.width = cw; c.height = ch; const g2 = c.getContext('2d'); g2.setTransform(M); dibujar(g2); _fxr.set(k, c); }
  return c;
}
export function vinetaRapida(strength = 0.35, color = '#0B1220') {
  if (strength <= 0) return;
  const c = _rapida(`vin|${strength}|${color}`, (g2) => { const g = g2.createRadialGradient(W / 2, H * 0.46, H * 0.28, W / 2, H * 0.52, H * 0.72);   // = vignette()
    g.addColorStop(0, hexA(color, 0)); g.addColorStop(1, hexA(color, strength * 0.62)); g2.fillStyle = g; g2.fillRect(-320, -320, W + 640, H + 640); });
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(c, 0, 0); ctx.restore();
}
export function atmosphereRapida(top, bottom, blend = 'multiply') {
  const c = _rapida(`atm|${top}|${bottom}`, (g2) => { const g = g2.createLinearGradient(0, -200, 0, H + 200);   // = atmosphere()
    g.addColorStop(0, hexA(top[0], top[1])); g.addColorStop(1, hexA(bottom[0], bottom[1])); g2.fillStyle = g; g2.fillRect(-320, -320, W + 640, H + 640); });
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = blend; ctx.drawImage(c, 0, 0); ctx.restore();
}
export const channelTintRapido = (warm = 0.05, cool = 0.045) => atmosphereRapida(['#FFB35C', warm], ['#2E6BFF', cool], 'overlay');
