// luz7.js (tanda 7b.6) — luz AUTOMÁTICA de toda pieza de la capa sujeto: sombra proyectada opuesta a la luz clave, luz de borde del color de la clave
// (en el lado que mira a la luz) y rebote del color del piso abajo. La pieza no sabe nada de esto: solo declara `caja` (mundo) y `base` (y del piso).
// Borde y rebote se pintan sobre los píxeles de la pieza (source-atop en un lienzo aparte, solo del tamaño de su caja en pantalla): no tapan el fondo.
// `destello({en, col})`: salto de luminancia ≤ 0,25 por construcción (alfa pico = 0,25 / luminancia del color). `?off=borde,sombra` apagan cada técnica (se mide cuál paga).
import { ctx, setCtx, clamp } from '../lib.js';

export const DESTELLO_MAX = 0.25;
const lum = (hex) => { const n = parseInt(hex.slice(1), 16); return (0.2126 * (n >> 16 & 255) + 0.7152 * (n >> 8 & 255) + 0.0722 * (n & 255)) / 255; };
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
export const luminancia = lum;

let capa = null;   // lienzo reutilizable del tamaño del principal
function lienzo(cv) { if (!capa || capa.width !== cv.width || capa.height !== cv.height) { capa = document.createElement('canvas'); capa.width = cv.width; capa.height = cv.height; } return capa; }

/** lado de la luz respecto de la pieza: +1 si la clave está a la derecha */
export const ladoLuz = (clave, x) => (Math.sign(clave.x - x) || 1);

/** sombra proyectada en el piso, opuesta a la clave. caja y base en coordenadas de mundo (el ctx ya trae la cámara). */
export function sombra(caja, base, clave, a = 0.3) {
  const lado = ladoLuz(clave, caja.x + caja.w / 2), cx = caja.x + caja.w / 2 - lado * (0.08 * caja.h + 0.03 * caja.w), rx = caja.w * 0.36 + 0.04 * caja.h, ry = Math.max(16, caja.h * 0.045);
  ctx.save(); ctx.translate(cx, base + 3); ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, `rgba(20,16,12,${a})`); g.addColorStop(0.65, `rgba(20,16,12,${a * 0.55})`); g.addColorStop(1, 'rgba(20,16,12,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}

/** dibuja `dibuja()` con luz de borde y rebote. Con borde apagado, solo dibuja. */
export function sujeto(cv, caja, base, clave, suelo, dibuja, { borde = true } = {}) {
  if (!borde) return dibuja();
  const M = ctx.getTransform(), main = ctx, al = ctx.globalAlpha;
  const xs = [caja.x, caja.x + caja.w].flatMap((x) => [caja.y, caja.y + caja.h].map((y) => [M.a * x + M.c * y + M.e, M.b * x + M.d * y + M.f]));
  const pad = 0.14 * Math.max(caja.w, caja.h) * M.a;
  const rx = clamp(Math.floor(Math.min(...xs.map((p) => p[0])) - pad), 0, cv.width), ry = clamp(Math.floor(Math.min(...xs.map((p) => p[1])) - pad), 0, cv.height),
    rr = clamp(Math.ceil(Math.max(...xs.map((p) => p[0])) + pad), 0, cv.width), rb = clamp(Math.ceil(Math.max(...xs.map((p) => p[1])) + pad), 0, cv.height), rw = rr - rx, rh = rb - ry;
  if (rw < 2 || rh < 2) return dibuja();
  const L = lienzo(cv), g = L.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(rx, ry, rw, rh);
  g.setTransform(M); setCtx(g);
  try { dibuja(); } finally { setCtx(main); }
  const lado = ladoLuz(clave, caja.x + caja.w / 2), x0 = lado > 0 ? caja.x + caja.w : caja.x, ancho = Math.max(18, caja.w * 0.14);
  g.globalCompositeOperation = 'source-atop';
  const b = g.createLinearGradient(x0, 0, x0 - lado * ancho, 0); b.addColorStop(0, rgba(clave.col, 0.55)); b.addColorStop(1, rgba(clave.col, 0));   // luz de borde: del color de la clave, en el lado de la luz
  g.fillStyle = b; g.fillRect(caja.x - 40, caja.y - 40, caja.w + 80, caja.h + 80);
  const r = g.createLinearGradient(0, base, 0, base - caja.h * 0.16); r.addColorStop(0, rgba(suelo, 0.4)); r.addColorStop(1, rgba(suelo, 0));   // rebote del piso
  g.fillStyle = r; g.fillRect(caja.x - 40, base - caja.h * 0.16, caja.w + 80, caja.h * 0.16 + 4);
  g.globalCompositeOperation = 'source-over';
  main.save(); main.setTransform(1, 0, 0, 1, 0, 0); main.globalAlpha = al; main.drawImage(L, rx, ry, rw, rh, rx, ry, rw, rh); main.restore();
}

/** destello de pantalla {en: palabra, col}. Devuelve el descriptor; el motor lo dibuja con dibujarDestello. alfa pico = 0,25 / luminancia(col): el salto nunca pasa de 0,25. */
export function destello({ en, col = '#FFFFFF' }) {
  return { en, col, pico: Math.min(0.9, DESTELLO_MAX * 0.96 / Math.max(0.3, lum(col))) };
}
/** envolvente: ataque 0,06 s, caída 0,3 s. t0 = instante de la palabra. */
export function dibujarDestello(t, t0, d, W, H) {
  const u = t - t0; if (u < 0 || u > 0.36) return;
  const a = (u < 0.06 ? u / 0.06 : 1 - (u - 0.06) / 0.3) * d.pico; if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = d.col; ctx.fillRect(0, 0, W, H); ctx.restore();
}
