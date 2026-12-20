// piezas.js (tanda 7c.1) — BIBLIOTECA de piezas del motor v7. Cada fábrica devuelve una pieza con el contrato que lee planificar7/motor7:
//   { id, tipo, capa: 'media'|'sujeto'|'frente', caja:{x,y,w,h} (mundo), base (y donde se apoya: pivote de la entrada y sombra), principal?, texto? (solo si dibuja texto),
//     cumple (qué `ve` satisface), en (palabra donde entra), dibuja(S) = dibujar(S) }
// `S` = { t, tPieza (cuándo entró), u, cic(per), clave, suelo, … }: todo es función pura de S.t − S.tPieza (determinista, sin Math.random, ciclos que cierran con S.cic).
// Las piezas de objeto (capa sujeto) no saben de luz: el motor les pone sombra proyectada, luz de borde y rebote. Aceptan `materia` ('piedra'|'vidrio'|'agua'|'metal'|'semitono', core/materia.js).
// Texto: una pieza con texto por beat como máximo (`texto` la marca); la etiqueta no es una pieza (la dibuja el motor) y se declara con etiqueta().
// Fábricas: etiqueta · contador · marquesina · calendario · lineaTiempo · termometro · barra · nDeCada · sello · cartel · libro · burbuja · onomatopeya · rayo.
import { ctx, TAU, clamp, lerp, eo, eob, rnd } from '../lib.js';
import { glow } from '../fx.js';
import { odometro } from '../skills-motion.js';
import { piedra, vidrio, agua, metal, semitono } from '../materia.js';
import { person } from '../kit-stick.js';

const INK = '#1C1C22', AMARILLO = '#F6C945', MAT = { piedra, vidrio, agua, metal, semitono };
const lt = (S) => Math.max(0, S.t - (S.tPieza ?? 0));
const seg = (x, a, b) => clamp((x - a) / (b - a || 1e-6));
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };

/** relleno con contorno tinta; con `o.materia` usa el material del catálogo (materia.js) */
function rellenar(trazo, c, col, o = {}, S = null) {
  if (o.materia && MAT[o.materia]) { MAT[o.materia](trazo, [c.x, c.y, c.w, c.h], { col, ...(o.matOpts || {}) }, S); return; }
  ctx.save(); ctx.lineJoin = 'round'; trazo(); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 10; ctx.strokeStyle = INK; trazo(); ctx.stroke(); ctx.restore();
}
const rr = (x, y, w, h, r) => () => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
/** texto con trazo tinta; ajusta el tamaño para caber en `maxW` */
function texto(tx, x, y, px, { fill = '#FFFFFF', maxW = 1e9, trazo = INK, lw = 0.16 } = {}) {
  ctx.save(); ctx.font = `900 ${px}px Inter`; const w = ctx.measureText(tx).width, k = Math.min(1, maxW / w), p = px * k; ctx.font = `900 ${p}px Inter`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = p * lw; ctx.strokeStyle = trazo; ctx.strokeText(tx, x, y); ctx.fillStyle = fill; ctx.fillText(tx, x, y); ctx.restore(); return p;
}
/** esqueleto común de pieza */
function pieza(id, tipo, capa, o, cumple, extra) {
  const c = o.caja; if (!c) throw new Error(`[v7/pieza] «${id}» (${tipo}) sin caja`);
  const p = { id, tipo, capa: o.capa ?? capa, caja: { ...c }, base: o.base ?? c.y + c.h, principal: !!o.principal, cumple: o.cumple ?? cumple, en: o.en, fin: o.fin, sobre: o.sobre, sinEntrada: o.sinEntrada, ...extra };
  p.dibujar = p.dibuja; return p;
}

/** etiqueta (no es pieza: la dibuja el motor). Valida el contrato de 7a: ≤ 4 palabras y ≤ 22 caracteres. */
export function etiqueta(tx, { en } = {}) {
  if (tx.trim().split(/\s+/).length > 4 || tx.length > 22) throw new Error(`[v7/etiqueta] «${tx}»: máximo 4 palabras y 22 caracteres`);
  return { texto: tx, en };
}

/** contador: sube de `de` a `a` desde que entra. odometro:true → dígitos rodantes (≤ 3 dígitos, base: skills-motion.odometro); si no, número grande con trazo. prefijo '×', sufijo 'AÑOS'. */
export function contador(id, o = {}) {
  const { de = 0, a = 7, prefijo = '', sufijo = '', odometro: odo = false, col = AMARILLO, dur = 1.1 } = o, tx = `${prefijo}${a}${sufijo ? ' ' + sufijo : ''}`, dig = String(a).length;
  return pieza(id, 'numero', 'media', o, 'numero', { texto: tx, dibuja(S) {
    const c = this.caja, u = eo(seg(lt(S), 0.12, 0.12 + dur)), v = u >= 1 ? a : lerp(de, a, u), sx = c.x + c.w / 2, hSuf = sufijo ? c.h * 0.24 : 0, ar = c.h - hSuf;
    if (odo) { const size = Math.min((c.w - 40) / (dig * 0.66), ar / 1.34); odometro(sx, c.y + ar / 2, v, { digits: dig, size, color: col, bg: '#1B2230' }); ctx.save(); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.strokeRect(sx - (dig * 0.66 * size) / 2 - 18, c.y + ar / 2 - size * 0.66, dig * 0.66 * size + 36, size * 1.32); ctx.restore(); }
    else texto(prefijo + String(Math.round(v)), sx, c.y + ar / 2, ar * 1.2, { fill: col, maxW: c.w, lw: 0.07 });
    if (sufijo) texto(sufijo, sx, c.y + c.h - hSuf / 2, hSuf * 0.95, { fill: '#FFFFFF', maxW: c.w });
  } });
}

/** marquesina: tablero con bombillas que corren y el texto (año) encendido. fecha. */
export function marquesina(id, o = {}) {
  const { texto: tx = '1942', col = AMARILLO } = o;
  return pieza(id, 'fecha', 'media', o, 'fecha', { texto: tx, dibuja(S) {
    const c = this.caja, l = lt(S), u = eob(seg(l, 0, 0.35)), n = 18, per = S.cic ? S.cic(2) : 2;
    rellenar(rr(c.x, c.y, c.w, c.h, 34), c, '#2A2438', o, S);
    ctx.save(); for (let i = 0; i < n * 2 + 8; i++) { const k = i / (n * 2 + 8), per_ = 2 * (c.w + c.h), d = k * per_; let x, y;
      if (d < c.w) { x = c.x + d; y = c.y + 14; } else if (d < c.w + c.h) { x = c.x + c.w - 14; y = c.y + d - c.w; } else if (d < 2 * c.w + c.h) { x = c.x + c.w - (d - c.w - c.h); y = c.y + c.h - 14; } else { x = c.x + 14; y = c.y + c.h - (d - 2 * c.w - c.h); }
      const on = ((i + Math.floor(S.t / per * 8)) % 3) === 0; glow(x, y, on ? 30 : 12, '#FFE08A', on ? 0.6 : 0.15); ctx.fillStyle = on ? '#FFF4C2' : '#8A7A4A'; ctx.beginPath(); ctx.arc(x, y, 8, 0, TAU); ctx.fill(); }
    ctx.restore();
    ctx.save(); ctx.globalAlpha *= u; glow(c.x + c.w / 2, c.y + c.h / 2, c.w * 0.38, col, 0.35); texto(tx, c.x + c.w / 2, c.y + c.h / 2 + 4, c.h * 0.62, { fill: col, maxW: c.w * 0.82, lw: 0.07 }); ctx.restore();
  } });
}

/** calendario: hoja de arrancar con mes arriba, día grande y año; la hoja de abajo se despega al entrar. fecha. */
export function calendario(id, o = {}) {
  const { dia = '1', mes = 'ENERO', anio = '', col = '#D6404E' } = o, tx = `${dia} ${mes}${anio ? ' ' + anio : ''}`;
  return pieza(id, 'fecha', 'sujeto', o, 'fecha', { texto: tx, dibuja(S) {
    const c = this.caja, l = lt(S), h1 = c.h * 0.26;
    ctx.save(); ctx.translate(c.x + c.w / 2, c.y + c.h); ctx.rotate(-0.05 * eo(seg(l, 0.1, 0.5))); ctx.translate(-c.w / 2, -c.h);   // hoja trasera, asoma debajo
    rellenar(rr(8, 14, c.w, c.h, 26), { x: 8, y: 14, w: c.w, h: c.h }, '#E4DDD0', o, S); ctx.restore();
    rellenar(rr(c.x, c.y, c.w, c.h, 26), c, '#FFFDF6', o, S);
    ctx.save(); ctx.beginPath(); ctx.roundRect(c.x, c.y, c.w, c.h, 26); ctx.clip(); ctx.fillStyle = col; ctx.fillRect(c.x, c.y, c.w, h1); ctx.restore();
    ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.beginPath(); ctx.roundRect(c.x, c.y, c.w, c.h, 26); ctx.stroke(); ctx.restore();
    for (const k of [0.28, 0.72]) { ctx.fillStyle = '#1C1C22'; ctx.beginPath(); ctx.arc(c.x + c.w * k, c.y + 6, 12, 0, TAU); ctx.fill(); }
    texto(mes, c.x + c.w / 2, c.y + h1 / 2 + 2, h1 * 0.62, { maxW: c.w * 0.8 });
    texto(String(dia), c.x + c.w / 2, c.y + h1 + (c.h - h1) * (anio ? 0.42 : 0.5), (c.h - h1) * 0.62, { fill: INK, trazo: '#FFFFFF', maxW: c.w * 0.8, lw: 0.02 });
    if (anio) texto(String(anio), c.x + c.w / 2, c.y + c.h - (c.h - h1) * 0.14, (c.h - h1) * 0.2, { fill: '#6B5E4A', trazo: '#FFFDF6', maxW: c.w * 0.8, lw: 0.02 });
  } });
}

/** línea de tiempo: eje con hitos {f: 0..1, label}; se dibuja de izquierda a derecha y cada hito salta en su turno. fecha. */
export function lineaTiempo(id, o = {}) {
  const { hitos = [{ f: 0, label: '1942' }, { f: 1, label: '1977' }], col = '#4FD1E8', dur = 1.4 } = o;
  return pieza(id, 'fecha', 'media', o, 'fecha', { texto: hitos.map((h) => h.label).join(' '), dibuja(S) {
    const c = this.caja, l = lt(S), p = eo(seg(l, 0.05, 0.05 + dur)), y = c.y + c.h * 0.46, x0 = c.x + 40, x1 = c.x + c.w - 40;
    ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 44; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.globalAlpha *= 0.9; ctx.stroke(); ctx.globalAlpha = 1;
    ctx.strokeStyle = col; ctx.lineWidth = 28; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(lerp(x0, x1, p), y); ctx.stroke(); ctx.restore();
    hitos.forEach((h, i) => { const hx = lerp(x0, x1, h.f), k = eob(seg(p * (1 + 0.001) - h.f + 0.08, 0, 0.14)); if (k <= 0) return;
      ctx.save(); ctx.translate(hx, y); ctx.scale(k, k); ctx.fillStyle = AMARILLO; ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(0, 0, 42, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.globalAlpha *= clamp(k); texto(h.label, hx, y + (i % 2 ? 118 : -118), 92, { maxW: c.w / Math.max(2, hitos.length) * 1.2 }); ctx.restore(); });
  } });
}

/** termómetro: tubo de vidrio con mercurio que sube hasta `valor` (0..1); texto = lectura. numero. */
export function termometro(id, o = {}) {
  const { valor = 0.8, lectura = '', col = '#D6404E' } = o;
  return pieza(id, 'numero', 'sujeto', { materia: 'vidrio', ...o }, 'numero', { texto: lectura || undefined, dibuja(S) {
    const c = this.caja, l = lt(S), p = eo(seg(l, 0.1, 1.3)) * valor, tw = c.w * 0.34, tx = c.x + c.w * 0.5 - tw / 2, bulbR = c.w * 0.3, ty = c.y + 10, th = c.h - bulbR * 1.7 - 10, by = c.y + c.h - bulbR - 6;
    const tubo = () => { ctx.beginPath(); ctx.roundRect(tx, ty, tw, th + bulbR, tw / 2); ctx.arc(c.x + c.w / 2, by, bulbR, 0, TAU); };
    rellenar(tubo, c, '#E8F3F8', o, S);
    ctx.save(); ctx.beginPath(); ctx.roundRect(tx + tw * 0.28, ty + th * (1 - p), tw * 0.44, th * p + bulbR, tw * 0.22); ctx.arc(c.x + c.w / 2, by, bulbR * 0.72, 0, TAU); ctx.fillStyle = col; ctx.fill(); ctx.restore();
    ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 6; for (let i = 0; i <= 6; i++) { const y = ty + 20 + (th - 30) * i / 6; ctx.beginPath(); ctx.moveTo(tx + tw + 8, y); ctx.lineTo(tx + tw + (i % 2 ? 26 : 40), y); ctx.stroke(); } ctx.restore();
    if (lectura) texto(lectura, c.x + c.w / 2, c.y - 80, c.w * 0.42, { fill: AMARILLO, maxW: c.w * 1.4 });
  } });
}

/** barras de comparación: [{label, valor 0..1, col}], crecen escalonadas. comparacion. */
export function barra(id, o = {}) {
  const { barras = [{ label: 'A', valor: 0.9, col: '#4FD1E8' }, { label: 'B', valor: 0.1, col: '#D6404E' }] } = o;
  return pieza(id, 'comparacion', 'media', o, 'comparacion', { texto: barras.map((b) => b.label).join(' '), dibuja(S) {
    const c = this.caja, l = lt(S), n = barras.length, bw = c.w / (n * 1.5 + 0.5), hmax = c.h - 90;
    ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(c.x, c.y + hmax + 6); ctx.lineTo(c.x + c.w, c.y + hmax + 6); ctx.stroke(); ctx.restore();
    barras.forEach((b, i) => { const x = c.x + bw * (0.5 + 1.5 * i), p = eo(seg(l, 0.1 + 0.22 * i, 0.9 + 0.22 * i)), h = Math.max(4, hmax * b.valor * p);
      rellenar(rr(x, c.y + hmax + 6 - h, bw, h, 18), { x, y: c.y + hmax + 6 - h, w: bw, h }, b.col ?? AMARILLO, o, S); texto(b.label, x + bw / 2, c.y + c.h - 34, 58, { maxW: bw * 1.4 }); });
  } });
}

/** «n de cada m»: m figuras Stick en filas de 5; cae el rayo en `golpe` s y se levantan n (las demás quedan tumbadas). numero. */
export function nDeCada(id, o = {}) {
  const { n = 9, de = 10, golpe = 0.9, tiembla = true } = o;   // tiembla:false → antes del golpe quietos y asustados (la puerta 7e.2 exige que la pieza no cambie antes de su palabra)
  return pieza(id, 'numero', 'sujeto', o, 'numero', { dibuja(S) {
    const c = this.caja, l = lt(S), cols = Math.min(5, de), rows = Math.ceil(de / cols), cw = c.w / cols, ch = c.h / rows, hf = Math.min(ch * 0.98, cw * 1.9), post = seg(l, golpe + 0.15, golpe + 0.7);
    for (let i = 0; i < de; i++) { const r = Math.floor(i / cols), k = i % cols, x = c.x + cw * (k + 0.5), y = c.y + ch * (r + 1) - 4, vive = i < n;
      ctx.save(); if (!vive && l > golpe) { const q = eo(post); ctx.translate(x, y); ctx.rotate(-1.35 * q); ctx.translate(-x, -y); }
      person({ x, y, h: hf, dir: 1, walk: null, mood: l < golpe ? 'scared' : (vive ? 'happy' : 'calm'), lean: l < golpe ? (tiembla ? 4 * Math.sin(S.t * 14 + i) : 8) : (vive ? (tiembla ? -3 : 8) * (1 - eob(post)) : 0), arms: vive && l > golpe ? { L: [-150 * eob(post), 0], R: [150 * eob(post), 0] } : undefined }); ctx.restore(); }
    const u = (l - golpe) / 0.3; if (u > 0 && u < 1) { ctx.save(); ctx.globalAlpha = 0.9 * (1 - u); ctx.strokeStyle = '#FFF7C2'; ctx.lineWidth = 16; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(c.x + c.w * 0.6, c.y - 380); ctx.lineTo(c.x + c.w * 0.52, c.y - 200); ctx.lineTo(c.x + c.w * 0.62, c.y - 190); ctx.lineTo(c.x + c.w * 0.5, c.y + 30); ctx.stroke(); glow(c.x + c.w * 0.5, c.y + 30, 170, '#FFF3C4', 0.5 * (1 - u)); ctx.restore(); }
  } });
}

/** sello de goma: cae desde grande, golpea (rebote + anillo de tinta) y queda torcido. objeto. */
export function sello(id, o = {}) {
  const { texto: tx = 'RÉCORD', col = '#D6404E', ang = -0.14 } = o;
  return pieza(id, 'objeto', 'sujeto', o, 'objeto', { texto: tx, dibuja(S) {
    const c = this.caja, l = lt(S), cx = c.x + c.w / 2, cy = c.y + c.h / 2, caida = eo(seg(l, 0, 0.28)), k = lerp(1.7, 1, caida) + (l > 0.28 ? 0.05 * Math.exp(-(l - 0.28) * 9) * Math.cos((l - 0.28) * 30) : 0);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang); ctx.scale(k, k); ctx.translate(-cx, -cy);
    const borde = rr(c.x, c.y, c.w, c.h, c.h * 0.22); rellenar(borde, c, '#FFF7E4', o, S);
    ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 12; ctx.beginPath(); ctx.roundRect(c.x + 22, c.y + 22, c.w - 44, c.h - 44, c.h * 0.14); ctx.stroke(); ctx.restore();
    texto(tx, cx, cy + 4, c.h * 0.42, { fill: col, trazo: col, maxW: c.w * 0.78, lw: 0.0 }); ctx.restore();
    const u = (l - 0.28) / 0.45; if (u > 0 && u < 1) { ctx.save(); ctx.globalAlpha = 1 - u; ctx.strokeStyle = col; ctx.lineWidth = lerp(22, 3, u); ctx.beginPath(); ctx.ellipse(cx, c.y + c.h, c.w * (0.55 + 0.5 * u), c.h * 0.1 * (1 + u), 0, 0, TAU); ctx.stroke(); ctx.restore(); }
  } });
}

/** cartel de madera sobre un poste, con el tablero que se mece apenas. objeto. */
export function cartel(id, o = {}) {
  const { texto: tx = 'PARQUE', col = '#C98F4A' } = o;
  return pieza(id, 'objeto', 'sujeto', o, 'objeto', { texto: tx, dibuja(S) {
    const c = this.caja, l = lt(S), px = c.x + c.w / 2, bh = c.h * 0.46, sw = 0.03 * Math.sin(TAU * S.t / (S.cic ? S.cic(4) : 4)) * eo(seg(l, 0.2, 0.7));
    rellenar(rr(px - c.w * 0.06, c.y + bh * 0.6, c.w * 0.12, c.h - bh * 0.6, 10), { x: px - c.w * 0.06, y: c.y + bh * 0.6, w: c.w * 0.12, h: c.h - bh * 0.6 }, '#8A5E2E', { ...o, materia: o.materia }, S);
    ctx.save(); ctx.translate(px, c.y + 10); ctx.rotate(sw); ctx.translate(-px, -(c.y + 10));
    rellenar(rr(c.x, c.y + 10, c.w, bh, 22), { x: c.x, y: c.y + 10, w: c.w, h: bh }, col, o, S);
    ctx.strokeStyle = 'rgba(70,40,15,0.45)'; ctx.lineWidth = 6; for (const f of [0.34, 0.68]) { ctx.beginPath(); ctx.moveTo(c.x + 16, c.y + 10 + bh * f); ctx.lineTo(c.x + c.w - 16, c.y + 10 + bh * f); ctx.stroke(); }
    texto(tx, px, c.y + 10 + bh / 2 + 2, bh * 0.46, { fill: '#FFF7E4', maxW: c.w * 0.86 }); ctx.restore();
  } });
}

/** libro abierto: la tapa gira al entrar y quedan dos páginas con renglones; texto opcional en la página derecha. objeto. */
export function libro(id, o = {}) {
  const { texto: tx, col = '#2E5C8A' } = o;
  return pieza(id, 'objeto', 'sujeto', o, 'objeto', { texto: tx, dibuja(S) {
    const c = this.caja, l = lt(S), mx = c.x + c.w / 2, ab = eo(seg(l, 0.05, 0.55)), hh = c.h;
    rellenar(rr(c.x - 12, c.y + hh * 0.1, c.w + 24, hh * 0.9, 18), { x: c.x - 12, y: c.y + hh * 0.1, w: c.w + 24, h: hh * 0.9 }, col, o, S);
    const pagina = (x0, w, flip) => { ctx.save(); ctx.fillStyle = '#FFFDF2'; ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.beginPath(); ctx.roundRect(x0, c.y + hh * 0.16, w, hh * 0.78, 10); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(90,80,60,0.45)'; ctx.lineWidth = 5; for (let i = 0; i < 6; i++) { const y = c.y + hh * (0.28 + 0.1 * i); ctx.beginPath(); ctx.moveTo(x0 + w * 0.12, y); ctx.lineTo(x0 + w * (flip ? 0.9 : 0.78), y); ctx.stroke(); } ctx.restore(); };
    pagina(c.x + 10, c.w / 2 - 10, false);
    ctx.save(); ctx.translate(mx, 0); ctx.scale(Math.max(0.02, ab), 1); ctx.translate(-mx, 0); pagina(mx, c.w / 2 - 10, true); ctx.restore();
    if (tx && ab > 0.9) texto(tx, mx + c.w / 4, c.y + hh * 0.56, hh * 0.2, { fill: INK, trazo: '#FFFDF2', maxW: c.w * 0.4, lw: 0.04 });
    ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(mx, c.y + hh * 0.16); ctx.lineTo(mx, c.y + hh * 0.94); ctx.stroke(); ctx.restore();
  } });
}

/** burbuja de diálogo con cola hacia (colaX, colaY) en mundo; sale con rebote. accion. */
export function burbuja(id, o = {}) {
  const { texto: tx = '¡HOLA!', colaX, colaY } = o;
  return pieza(id, 'objeto', 'media', o, 'accion', { texto: tx, dibuja(S) {
    const c = this.caja, l = lt(S), k = eob(seg(l, 0, 0.3)), cx = c.x + c.w / 2, cy = c.y + c.h * 0.42, tx0 = colaX ?? cx - c.w * 0.2, ty0 = colaY ?? c.y + c.h;
    ctx.save(); ctx.translate(cx, c.y + c.h); ctx.scale(k, k); ctx.translate(-cx, -(c.y + c.h));
    const cuerpo = () => { ctx.beginPath(); ctx.ellipse(cx, cy, c.w / 2, c.h * 0.42, 0, 0, TAU); ctx.moveTo(cx - c.w * 0.12, cy + c.h * 0.36); ctx.lineTo(tx0, ty0); ctx.lineTo(cx + c.w * 0.04, cy + c.h * 0.4); ctx.closePath(); };
    rellenar(cuerpo, c, '#FFFFFF', o, S); texto(tx, cx, cy + 2, c.h * 0.3, { fill: INK, trazo: '#FFFFFF', maxW: c.w * 0.8, lw: 0.03 }); ctx.restore();
  } });
}

/** onomatopeya: estallido dentado con la palabra, que tiembla al entrar. accion. */
export function onomatopeya(id, o = {}) {
  const { texto: tx = '¡ZAP!', col = '#FFE45C' } = o;
  return pieza(id, 'objeto', 'frente', o, 'accion', { texto: tx, dibuja(S) {
    const c = this.caja, l = lt(S), k = eob(seg(l, 0, 0.22)), cx = c.x + c.w / 2, cy = c.y + c.h / 2, tm = l < 0.5 ? 6 * Math.sin(l * 90) * (1 - l / 0.5) : 0;
    ctx.save(); ctx.translate(cx + tm, cy); ctx.scale(k, k); ctx.rotate(-0.1);
    const pico = () => { ctx.beginPath(); const n = 14; for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU, r = (i % 2 ? 0.62 : 1) * (0.9 + 0.1 * rnd(i + 3)); ctx.lineTo(Math.cos(a) * c.w / 2 * r, Math.sin(a) * c.h / 2 * r); } ctx.closePath(); };
    ctx.lineJoin = 'round'; pico(); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 12; ctx.strokeStyle = INK; ctx.stroke();
    texto(tx, 0, 4, c.h * 0.34, { fill: '#D6404E', maxW: c.w * 0.66 }); ctx.restore();
  } });
}

/** rayo: cae del cielo hasta (x, y) en mundo, parpadea 0,4 s con destello local y deja una marca chamuscada. `n` = número de rayos sucesivos al mismo punto. accion. */
export function rayo(id, o = {}) {
  const { n = 1, col = '#FFF3A8' } = o;
  return pieza(id, 'objeto', 'media', o, 'accion', { dibuja(S) {
    const c = this.caja, l = lt(S), x = c.x + c.w / 2, y1 = c.y + c.h, y0 = c.y;
    for (let r = 0; r < n; r++) { const t0 = 0.05 + 0.5 * r, u = (l - t0) / 0.42; if (u < 0 || u > 1) continue;
      const seed = 11 + r * 7, pts = [[x + (rnd(seed) - 0.5) * c.w * 0.5, y0]]; for (let i = 1; i < 8; i++) pts.push([x + (rnd(seed + i) - 0.5) * c.w * 0.8 * (1 - i / 9), lerp(y0, y1, i / 8)]); pts.push([x, y1]);
      const a = u < 0.15 ? 1 : (Math.floor(u * 18) % 2 ? 1 : 0.55) * (1 - u);
      ctx.save(); ctx.globalAlpha *= a; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; glow(x, y1 - 70, c.w * 0.4, col, 0.5);
      ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.strokeStyle = INK; ctx.lineWidth = 34; ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 18; ctx.stroke(); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 6; ctx.stroke(); ctx.restore(); }
    // marca chamuscada que queda en el piso tras cada rayo (hasta 3)
    for (let r = 0; r < Math.min(n, 3); r++) if (l > 0.05 + 0.5 * r + 0.3) { ctx.save(); ctx.globalAlpha = 0.55; ctx.fillStyle = '#2A1E16'; ctx.beginPath(); ctx.ellipse(x + (r - 1) * 18, y1 + 4, c.w * 0.32, 16, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  } });
}

export const PIEZAS7 = { contador, marquesina, calendario, lineaTiempo, termometro, barra, nDeCada, sello, cartel, libro, burbuja, onomatopeya, rayo };
