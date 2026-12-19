// dato-fisico.js (tanda 6b · T5) — el dato como OBJETO que hace algo en la palabra clave: se pesa, se sella, cae y se acumula, se avanza por pasos.
// Cuatro verbos; cada uno es una función pura del tiempo (S.t) anclada en `opts.t0` (por defecto S.kw: la palabra clave de la frase) y termina en un estado QUIETO (no loopea: sin pulso).
// Sin texto: el dato se entiende por la forma (peso, marca, montón, avance) y el único texto del cuadro sigue siendo el subtítulo. `caja` = {x, y, w, h} del dato en coordenadas de MUNDO (el datoW del plano).
//   pesa(S, caja, { valor: 0..1 })              balanza: el platillo derecho pesa `valor` frente a la piedra de la izquierda (0,5 = equilibrio)
//   sella(S, caja, { col, glifo: 'check'|'cruz'|'estrella' })   un sello baja, golpea en t0 y deja la marca
//   cae(S, caja, { n, forma: 'billete'|'moneda' })              n piezas caen una tras otra y se apilan en el fondo de la caja
//   pasos(S, caja, { n, k })                    n peldaños (la fila j lleva j+1 puntos, no cifras); los k primeros se llenan en orden
// Se usan desde `datoD(S)` del plano; `entra` ('cae' | 'sella' | 'crece') mueve el conjunto, el verbo mueve las piezas.
import { ctx, TAU, clamp, rnd, eob } from './lib.js';
import { piedra, metal } from './materia.js';
import { horneada } from './horno.js';

const INK = '#1C1C22', seg = (u, a, b) => clamp((u - a) / (b - a)), eoc = (u) => 1 - Math.pow(1 - u, 3), eic = (u) => u * u * u;
const t0De = (S, o) => S.t - (o.t0 ?? S.kw);
const trazoRR = (x, y, w, h, r) => () => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
const trazoC = (x, y, r) => () => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); };

export function pesa(S, c, o = {}) {
  const u = t0De(S, o), valor = o.valor ?? 0.8, tf = (valor - 0.5) * 0.9;
  const th = u <= 0 ? 0 : tf * eob(seg(u, 0, 0.7)) + (u > 0.7 ? 0.05 * Math.exp(-3.2 * (u - 0.7)) * Math.sin(11 * (u - 0.7)) * Math.sign(tf || 1) : 0);   // cae al lado pesado y se asienta (el vaivén muere en ~1 s)
  const cx = c.x + c.w / 2, py = c.y + c.h * 0.27, L = c.w * 0.42, by = c.y + c.h;
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  metal(() => { ctx.beginPath(); ctx.moveTo(cx - c.w * 0.3, by); ctx.lineTo(cx + c.w * 0.3, by); ctx.lineTo(cx + c.w * 0.18, by - c.h * 0.06); ctx.lineTo(cx - c.w * 0.18, by - c.h * 0.06); ctx.closePath(); }, [cx - c.w * 0.3, by - c.h * 0.06, c.w * 0.6, c.h * 0.06], { col: '#C9A04A' });   // base
  ctx.fillStyle = '#9A7A38'; ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.beginPath(); ctx.roundRect(cx - 12, py, 24, by - c.h * 0.06 - py, 8); ctx.fill(); ctx.stroke();   // columna
  const ex = [cx - L * Math.cos(th), py - L * Math.sin(th)], dx = [cx + L * Math.cos(th), py + L * Math.sin(th)], cuelga = c.h * 0.36;
  for (const [i, p] of [ex, dx].entries()) {   // platillos: se mantienen horizontales (cuelgan), sostienen su carga
    const qx = p[0], qy = p[1] + cuelga;
    ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(qx - c.w * 0.19, qy); ctx.moveTo(p[0], p[1]); ctx.lineTo(qx + c.w * 0.19, qy); ctx.stroke();
    if (i === 0) { const r = c.w * 0.15; piedra(trazoC(qx, qy - r, r), [qx - r, qy - 2 * r, 2 * r, 2 * r], { col: '#8A8378', semilla: 4 }); }
    else { const m = Math.round(2 + valor * 4); for (let k = 0; k < m; k++) { const r = c.w * 0.075, px = qx + ((k % 3) - 1) * r * 1.5, py2 = qy - r - Math.floor(k / 3) * r * 1.5; metal(trazoC(px, py2, r), [px - r, py2 - r, 2 * r, 2 * r], { col: '#E2B23C' }); } }
    ctx.beginPath(); ctx.moveTo(qx - c.w * 0.2, qy); ctx.quadraticCurveTo(qx, qy + c.h * 0.07, qx + c.w * 0.2, qy); ctx.closePath(); ctx.fillStyle = '#C9A04A'; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke();
  }
  ctx.save(); ctx.translate(cx, py); ctx.rotate(th); metal(trazoRR(-L - 10, -11, 2 * L + 20, 22, 11), [-L, -11, 2 * L, 22], { col: '#E2B23C' }); ctx.restore();   // brazo
  ctx.beginPath(); ctx.arc(cx, py, 20, 0, TAU); ctx.fillStyle = '#E2B23C'; ctx.fill(); ctx.stroke();
  ctx.restore();
}

const glifoPath = { check: (r) => { ctx.beginPath(); ctx.moveTo(-r * 0.5, 0); ctx.lineTo(-r * 0.12, r * 0.38); ctx.lineTo(r * 0.55, -r * 0.4); }, cruz: (r) => { ctx.beginPath(); ctx.moveTo(-r * 0.42, -r * 0.42); ctx.lineTo(r * 0.42, r * 0.42); ctx.moveTo(r * 0.42, -r * 0.42); ctx.lineTo(-r * 0.42, r * 0.42); },
  estrella: (r) => { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.2 : r * 0.5; ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q); } ctx.closePath(); } };
export function sella(S, c, o = {}) {
  const u = t0De(S, o), col = o.col ?? '#C23B3B', cx = c.x + c.w / 2, cy = c.y + c.h / 2, R = Math.min(c.w, c.h) * 0.42, G = glifoPath[o.glifo ?? 'check'];
  if (!G) throw new Error(`sella: glifo «${o.glifo}» no existe (${Object.keys(glifoPath).join(' | ')})`);
  if (u > 0) {   // la marca: aparece al golpe con un rebote corto y queda; tinta con salpicaduras fijas
    const k = 1 + 0.12 * (1 - eob(seg(u, 0, 0.22))), a = clamp(u * 12);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.14); ctx.scale(k, k); ctx.globalAlpha *= a; ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.lineWidth = R * 0.1; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke(); ctx.lineWidth = R * 0.04; ctx.beginPath(); ctx.arc(0, 0, R * 0.84, 0, TAU); ctx.stroke();
    ctx.lineWidth = R * 0.14; G(R); o.glifo === 'estrella' ? ctx.fill() : ctx.stroke();
    for (let i = 0; i < 14; i++) { const an = rnd(i + 70) * TAU, d = R * (1.06 + 0.3 * rnd(i + 90)); ctx.beginPath(); ctx.arc(Math.cos(an) * d, Math.sin(an) * d, R * 0.02 + R * 0.04 * rnd(i + 50), 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  const baja = seg(u, -0.32, 0), sube = seg(u, 0.18, 0.62), off = u < 0 ? -(1 - eic(baja)) * 520 : -eoc(sube) * 300, esc = u < 0 ? 1 + 0.5 * (1 - eic(baja)) : 1, al = u < 0 ? clamp((u + 0.32) * 10) : 1 - eoc(seg(u, 0.35, 0.7));
  const sh = u > 0 && u < 0.45 ? 8 * Math.exp(-u * 12) * Math.sin(u * 70) : 0;   // el golpe sacude el sello, no la cámara
  if (al > 0.01) { ctx.save(); ctx.globalAlpha *= al; ctx.translate(cx + sh, cy + off); ctx.scale(esc, esc);
    const bw = R * 1.5; metal(trazoRR(-bw / 2, -R * 0.3, bw, R * 0.3, 14), [-bw / 2, -R * 0.3, bw, R * 0.3], { col: '#B8872C' });   // base del sello (toca la marca en u = 0)
    ctx.fillStyle = '#6B3F2A'; ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.beginPath(); ctx.roundRect(-R * 0.16, -R * 0.78, R * 0.32, R * 0.5, 10); ctx.fill(); ctx.stroke();   // cuello
    ctx.beginPath(); ctx.roundRect(-R * 0.34, -R * 1.12, R * 0.68, R * 0.38, 18); ctx.fill(); ctx.stroke();   // perilla
    ctx.restore(); }
}

export function cae(S, c, o = {}) {
  const u = t0De(S, o), n = o.n ?? 16, moneda = o.forma === 'moneda', cols = moneda ? 4 : 3, iw = moneda ? 76 : 150, ih = moneda ? 76 : 70, G = 3000, gap = o.gap ?? 0.11;
  if (u <= 0) return;
  ctx.save(); ctx.lineJoin = 'round';
  for (let i = 0; i < n; i++) {
    const ui = u - i * gap; if (ui <= 0) continue;
    const cc = i % cols, nv = Math.floor(i / cols), x = c.x + c.w * ((cc + 0.5) / cols) + (rnd(i + 5) - 0.5) * 24, yL = c.y + c.h - ih * 0.5 - nv * ih * (moneda ? 0.8 : 0.62) - 6, yS = c.y - 160 - 90 * rnd(i + 8), fd = Math.sqrt(2 * (yL - yS) / G), q = ui - fd;
    const y = q < 0 ? yS + 0.5 * G * ui * ui : yL - 14 * Math.exp(-q * 9) * Math.abs(Math.sin(q * 14)), rest = (rnd(i + 13) - 0.5) * 0.3, rot = rest + (q < 0 ? (1 - ui / fd) * 0.9 * Math.sin(ui * 5 + i) : 0);
    ctx.save(); ctx.globalAlpha *= clamp(ui * 12); ctx.translate(x, y); ctx.rotate(rot);
    if (moneda) horneada('moneda', [-iw / 2 - 6, -iw / 2 - 6, iw + 12, iw + 12], () => metal(trazoC(0, 0, iw / 2), [-iw / 2, -iw / 2, iw, iw], { col: '#E2B23C' }));   // sprite horneado (MEDIDO: 16 monedas 2,0 ms → ~0,3)
    else { ctx.fillStyle = o.col ?? '#6FB07A'; ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.roundRect(-iw / 2, -ih / 2, iw, ih, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(-iw * 0.08, -ih / 2 + 5, iw * 0.16, ih - 10); ctx.beginPath(); ctx.arc(-iw * 0.3, 0, ih * 0.2, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  ctx.restore();
}

export function pasos(S, c, o = {}) {
  const u = t0De(S, o), n = o.n ?? 4, k = o.k ?? n, fh = c.h / n, r = Math.min(fh * 0.4, c.w * 0.14), px = c.x + r + 6, bx = px + r + 20, bw = c.x + c.w - bx;
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  for (let j = 0; j < n; j++) {
    const cy = c.y + (j + 0.5) * fh, f = j < k ? seg(u, j * 0.42, j * 0.42 + 0.4) : 0, pop = j < k ? 1 + 0.22 * (1 - eob(seg(u, j * 0.42, j * 0.42 + 0.3))) * (f > 0 ? 1 : 0) : 1;
    ctx.fillStyle = '#FFF6DE'; ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.roundRect(bx, cy - fh * 0.2, bw, fh * 0.4, fh * 0.2); ctx.fill(); ctx.stroke();   // pista
    if (f > 0) { ctx.fillStyle = o.col ?? '#F0883E'; ctx.beginPath(); ctx.roundRect(bx + 5, cy - fh * 0.2 + 5, Math.max(fh * 0.3, (bw - 10) * eoc(f)), fh * 0.4 - 10, fh * 0.15); ctx.fill(); }
    ctx.save(); ctx.translate(px, cy); ctx.scale(pop, pop); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = f > 0 ? (o.col ?? '#F0883E') : '#FFF6DE'; ctx.fill(); ctx.stroke();
    const dr = r * 0.13, m = j + 1, cols = Math.min(m, 3), filas = Math.ceil(m / cols);   // la fila j lleva j+1 puntos: el orden se lee sin cifras
    ctx.fillStyle = INK; for (let q = 0; q < m; q++) { const cq = q % cols, rq = Math.floor(q / cols), nc = Math.min(cols, m - rq * cols); ctx.beginPath(); ctx.arc((cq - (nc - 1) / 2) * dr * 3, (rq - (filas - 1) / 2) * dr * 3, dr, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  ctx.restore();
}
