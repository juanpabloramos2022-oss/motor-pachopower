// escenas-manana6.js — MIGRACIÓN A v6 de escenas-manana.js (tanda 6e): mismo guion y mismo hilo que v5. Inside Out · cuerpo-órgano: TU COLUMNA. MUNDO v6: tres escenarios del mismo dormitorio
// (mañana · tarde · noche) con su propia luz de ventana (una luz cara por escenario), capas con paralaje y horno solo donde paga, vidrio en la ventana, agua en los discos del plano monumental.
import { ctx, TAU, clamp, lerp } from './core/lib.js';
import { crearHilo } from './core/hilo.js';
import { glow, floorDepth } from './core/fx.js';
import { vidrio, agua } from './core/materia.js';
import { pesa } from './core/dato-fisico.js';

const K = { tinta: '#0A1A24', crema: '#F4EFD8', cian: '#4FD1E8', oro: '#FFD43B', gris: '#9AA0A8', navy: '#0B2238', manta: '#2F5D8A', almohada: '#DCE8F2' };
const SUELO = 1480, ease = (u) => u * u * (3 - 2 * u), seg = (t, a, b) => clamp((t - a) / (b - a));
const esc = (x, y, k, fn) => { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); fn(); ctx.restore(); };

// ---------- piezas ----------
function gotaForma(x, y, r) { ctx.beginPath(); ctx.moveTo(x, y - r * 1.5); ctx.quadraticCurveTo(x + r * 1.1, y + r * 0.1, x, y + r); ctx.quadraticCurveTo(x - r * 1.1, y + r * 0.1, x, y - r * 1.5); ctx.closePath(); }
function gota(x, y, r, alfa = 1) { if (alfa <= 0) return; ctx.save(); ctx.globalAlpha *= alfa; gotaForma(x, y, r); ctx.fillStyle = K.cian; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = K.tinta; ctx.stroke(); ctx.restore(); }
function columna(x, y, disco, { vib = 0, alfa = 1 } = {}) {   // 5 vértebras con 4 discos (alto de disco = `disco`); centrada en (x, y)
  if (alfa <= 0) return; const vh = 40, vw = 150, H = 5 * vh + 4 * disco; ctx.save(); ctx.globalAlpha *= alfa; let yy = y - H / 2;
  for (let i = 0; i < 5; i++) { const dx = Math.sin(i * 0.9) * 8;
    ctx.fillStyle = K.crema; ctx.strokeStyle = K.tinta; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(x - vw / 2 + dx, yy, vw, vh, 10); ctx.fill(); ctx.stroke(); yy += vh;
    if (i < 4) { ctx.fillStyle = K.cian; ctx.beginPath(); ctx.roundRect(x - vw / 2 + 10 + dx, yy, vw - 20, disco, 6); ctx.fill(); ctx.lineWidth = 4; ctx.stroke(); yy += disco; } }
  ctx.restore();
}
const DISCO_LLENO = 42, DISCO_PLANO = 8, DISCO_FLOTA = 58;   // v6: el contraste entre estados sube (v5: 24/8/34 casi no se distinguía en la clave)
const HX = 690, HY = 1040;
// el estado del hilo se dibuja con el S del plano ACTUAL (también como «antes» durante el cruce): el tween cuelga del kw donde ese estado ENTRÓ, no del kw del plano
const kwDe = (S, n) => { let p = S.p; if (p.hilo !== n && p.prev && p.prev.hilo === n) p = p.prev; while (p.prev && p.prev.hilo === n) p = p.prev; return p.kw; };
const tween = (S, n, a, b, dur = 1.0) => { const k = kwDe(S, n); return lerp(a, b, ease(seg(S.t, k, k + dur))); };
const col = (n, a, b) => ({ p: [HX, HY], r: 100, dibujo: (x, y, r, S, o) => columna(x, y, tween(S, n, a, b), { alfa: o.alfa }) });
const hilo = crearHilo({ bend: 0.2, deriva: { amp: 4, per: 3.8 }, v5: { suelo: SUELO }, estados: {
  gota: { p: [HX, HY], r: 36, dibujo: (x, y, r, S, o) => { if (o.alfa <= 0) return; ctx.save(); ctx.globalAlpha *= o.alfa; glow(x, y, r * 3, K.cian, 0.5); gota(x, y, r, 1); ctx.restore(); } },
  llena: col('llena', DISCO_LLENO, DISCO_LLENO),
  aplastada: col('aplastada', DISCO_LLENO, DISCO_PLANO),
  goteo: { p: [HX, HY], r: 100, dibujo: (x, y, r, S, o) => { columna(x, y, DISCO_PLANO, { alfa: o.alfa }); if (o.alfa <= 0) return;
    { const u = ease(seg(S.t, kwDe(S, 'goteo'), kwDe(S, 'goteo') + 0.5)); ctx.save(); ctx.globalAlpha *= o.alfa; ctx.fillStyle = K.cian; ctx.strokeStyle = K.tinta; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(x, y + 128, 40 + 120 * u, 8 + 20 * u, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore(); }   // v6: el charco crece bajo la columna (el goteo se ve en la clave)
 for (let i = 0; i < 8; i++) { const ph = ((S.t - kwDe(S, 'goteo')) * 0.7 + i / 8 + 8) % 1, lado = i % 2 ? 1 : -1; ctx.save(); ctx.globalAlpha *= o.alfa * Math.sin(ph * Math.PI); gota(x + lado * (60 + ph * 70), y - 70 + (i % 3) * 52 + ph * 30, 17); ctx.restore(); } } },
  flota: col('flota', DISCO_PLANO, DISCO_FLOTA),
  recup: col('recup', DISCO_FLOTA, DISCO_LLENO),
} });

// ---------- props (columna derecha; arriba y abajo del dato) ----------
function cama(x, y) { ctx.save(); ctx.translate(x, y); ctx.strokeStyle = K.tinta; ctx.lineWidth = 7; ctx.fillStyle = '#5A3B2E'; ctx.beginPath(); ctx.roundRect(-150, 0, 300, 40, 8); ctx.fill(); ctx.stroke(); ctx.fillRect(-146, 36, 20, 70); ctx.fillRect(126, 36, 20, 70);
  ctx.fillStyle = K.almohada; ctx.beginPath(); ctx.roundRect(-140, -40, 90, 40, 16); ctx.fill(); ctx.stroke(); ctx.fillStyle = K.manta; ctx.beginPath(); ctx.roundRect(-70, -46, 210, 50, 14); ctx.fill(); ctx.stroke(); ctx.restore(); }
function flechasPeso(x, y, S, n) { for (let i = 0; i < n; i++) { const ph = ((S.t * 0.8) + i / n) % 1, xx = x + (i - (n - 1) / 2) * 60, yy = y + ph * 90; ctx.save(); ctx.globalAlpha *= Math.sin(ph * Math.PI); ctx.fillStyle = K.oro; ctx.strokeStyle = K.tinta; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(xx - 22, yy - 26); ctx.lineTo(xx + 22, yy - 26); ctx.lineTo(xx + 22, yy); ctx.lineTo(xx + 40, yy); ctx.lineTo(xx, yy + 40); ctx.lineTo(xx - 40, yy); ctx.lineTo(xx - 22, yy); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); } }
function reloj(x, y, r, giro) { ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = K.crema; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = K.tinta; ctx.stroke(); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(giro) * r * 0.7, y - Math.cos(giro) * r * 0.7); ctx.stroke(); ctx.restore(); }
function hueso(x, y, k, S) { esc(x, y, k, () => { ctx.fillStyle = K.crema; ctx.strokeStyle = K.tinta; ctx.lineWidth = 7; ctx.beginPath(); ctx.roundRect(-110, -18, 220, 36, 18); ctx.fill(); ctx.stroke(); for (const sx of [-1, 1]) for (const sy of [-1, 1]) { ctx.beginPath(); ctx.arc(sx * 118, sy * 20, 26, 0, TAU); ctx.fill(); ctx.stroke(); } ctx.fillRect(-104, -14, 208, 28); }); }
function soles(x, y, n, S, t0) { for (let i = 0; i < 3; i++) { const a = ease(seg(S.t, t0 + i * 0.8, t0 + i * 0.8 + 0.4)); if (a <= 0) continue; ctx.save(); ctx.globalAlpha *= a; ctx.beginPath(); ctx.arc(x + i * 80, y, 26 * (0.6 + 0.4 * a), 0, TAU); ctx.fillStyle = n === 2 ? '#C8D4FF' : K.oro; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = K.tinta; ctx.stroke(); ctx.restore(); } }
function personitas(x, y, S, t0) { for (let i = 0; i < 8; i++) { const a = ease(seg(S.t, t0 + i * 0.12, t0 + i * 0.12 + 0.3)); if (a <= 0) continue; const px = x + (i % 4) * 56, py = y + Math.floor(i / 4) * 78; ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = K.crema; ctx.fillStyle = K.crema; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(px, py, 12, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(px, py + 14); ctx.lineTo(px, py + 42); ctx.moveTo(px - 14, py + 24); ctx.lineTo(px + 14, py + 24); ctx.moveTo(px, py + 42); ctx.lineTo(px - 10, py + 62); ctx.moveTo(px, py + 42); ctx.lineTo(px + 10, py + 62); ctx.stroke(); ctx.restore(); } }
function flotantes(x, y, S) { for (let i = 0; i < 6; i++) { const ph = (S.t * 0.12 + i / 6) % 1; ctx.save(); ctx.globalAlpha *= Math.sin(ph * Math.PI) * 0.9; gota(x + ((i * 53) % 220) - 110 + Math.sin(ph * 6 + i) * 18, y - ph * 200, 12); ctx.restore(); } }

// ---------- v6: tres escenarios (mañana → tarde → noche → mañana), una luz cara (resplandor de la ventana) por escenario ----------
const grad = (y0, y1, a, b, x = -1500, w = 4000) => { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); ctx.fillStyle = g; ctx.fillRect(x, y0, w, y1 - y0); };
const VENT = [590, 250, 310, 440];
const ventana = (cielo) => () => {
  ctx.fillStyle = '#0D2B3B'; ctx.strokeStyle = K.tinta; ctx.lineWidth = 7; ctx.beginPath(); ctx.roundRect(VENT[0], VENT[1], VENT[2], VENT[3], 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = cielo; ctx.fillRect(612, 272, 266, 396);
  vidrio(() => { ctx.beginPath(); ctx.rect(612, 272, 266, 396); }, [612, 272, 266, 396], { col: '#FFFFFF', a: 0.1 });
  ctx.strokeStyle = '#0D2B3B'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(745, 272); ctx.lineTo(745, 668); ctx.moveTo(612, 470); ctx.lineTo(878, 470); ctx.stroke(); };
const panelesFondo = (c) => () => { ctx.fillStyle = c; for (let i = 0; i < 8; i++) ctx.fillRect(-300 + i * 230, 120, 170, 900); };
const piso = (p) => () => {
  floorDepth(SUELO - 100, p.p0, p.p1, p.p2, 9); ctx.fillStyle = p.zocalo; ctx.fillRect(-1500, SUELO - 130, 4000, 30);
  ctx.save(); ctx.fillStyle = p.charco; ctx.beginPath(); ctx.moveTo(612, 700); ctx.lineTo(878, 700); ctx.lineTo(1250, 2100); ctx.lineTo(180, 2100); ctx.closePath(); ctx.fill(); ctx.restore();   // charco de luz de la ventana en el piso
  ctx.fillStyle = p.alfombra; ctx.beginPath(); ctx.ellipse(330, SUELO + 25, 400, 72, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(79,209,232,0.55)'; ctx.lineWidth = 8; ctx.beginPath(); ctx.ellipse(330, SUELO + 25, 356, 55, 0, 0, TAU); ctx.stroke();
  glow(HX, SUELO + 80, 320, K.cian, 0.08); glow(330, SUELO + 60, 340, K.cian, 0.08); };
const polvo = (S) => { for (let i = 0; i < 14; i++) { const ph = TAU * S.t / S.cic(12) + i * 1.7; ctx.fillStyle = 'rgba(244,239,216,0.22)'; ctx.beginPath(); ctx.arc(200 + (i * 131) % 820 + 14 * Math.sin(ph), 380 + (i * 89) % 900 + 18 * Math.cos(ph * 0.8), 3 + i % 3, 0, TAU); ctx.fill(); } };
const escenario = (o) => ({ vista: 'frontal', tono: { dom: o.dom, acento: K.cian, clave: 'oscura' },
  capas: [
    { d: 0, caja: [-1500, -2000, 4000, 3800], escala: 0.25, dibujar: () => { grad(-2000, SUELO, o.muro[0], o.muro[1]); ctx.fillStyle = o.muro[1]; ctx.fillRect(-1500, SUELO, 4000, 300); } },   // el paralaje sube esta capa: 300 px extra para no dejar hueco bajo ella (sin eso queda el fotograma anterior a la vista)
    { d: 0.3, caja: [-1500, 100, 4000, 950], escala: 0.5, horno: true, bruma: o.bruma, dibujar: panelesFondo(o.panel) },
    { d: 0.6, caja: [570, 230, 350, 480], escala: 0.5, dibujar: ventana(o.cielo) },
    { d: 1, caja: [-1500, SUELO - 130, 4000, 1000], escala: 1, dibujar: piso(o.piso) },
  ],
  luz: [{ tipo: 'resplandor', x: 745, y: 470, r: 620, col: o.luz, a: o.a }], vivo: polvo });
const MANANA = escenario({ dom: '#2B7894', muro: ['#1B5B74', '#3797B5'], panel: 'rgba(79,209,232,0.08)', bruma: '#1F5A6C', cielo: '#6B94A8', luz: '#BFE9FF', a: 0.16,
  piso: { p0: '#0A2433', p1: '#18506A', p2: '#2A7C9A', zocalo: '#0D2B3B', charco: 'rgba(191,233,255,0.09)', alfombra: '#0F3A52' } });
const TARDE = escenario({ dom: '#26366E', muro: ['#141D45', '#2C3E7C'], panel: 'rgba(183,155,255,0.07)', bruma: '#3A3F86', cielo: '#8061B8', luz: '#B79BFF', a: 0.14,
  piso: { p0: '#10183C', p1: '#26356E', p2: '#3A4C98', zocalo: '#141C48', charco: 'rgba(183,155,255,0.08)', alfombra: '#1A2A62' } });
const NOCHE = escenario({ dom: '#10183F', muro: ['#060B22', '#121B4A'], panel: 'rgba(123,140,255,0.05)', bruma: '#1A2260', cielo: '#333D80', luz: '#7B8CFF', a: 0.12,
  piso: { p0: '#050A1E', p1: '#0E1844', p2: '#1A2870', zocalo: '#0A1238', charco: 'rgba(123,140,255,0.06)', alfombra: '#101C54' } });

// ---------- planos ----------
const DWm = { x: 560, y: 760, w: 290, h: 620 };                  // columna derecha del héroe (props e hilo)
const BAL = { x: 560, y: 685, w: 290, h: 235 };                  // balanza sobre el hilo (L08)
const COL7 = { x: 600, y: 852, w: 260, h: 600 };                 // fragmento de columna del plano monumental (L06)
const LIBRE = { x: 560, y: 700, w: 330, h: 560 };                // plano sin héroe (L12)
const fragmento = (S) => {   // dos discos llenos de agua entre tres vértebras: «almohadillas llenas de agua»
  const x = 735, vh = 50, d = 205, vw = 170; let y = 862;
  for (let i = 0; i < 3; i++) { ctx.fillStyle = K.crema; ctx.strokeStyle = K.tinta; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(x - vw / 2, y, vw, vh, 10); ctx.fill(); ctx.stroke(); y += vh;
    if (i < 2) { agua(() => { ctx.beginPath(); ctx.roundRect(x - vw / 2 + 10, y, vw - 20, d, 10); }, [x - vw / 2 + 10, y, vw - 20, d], { col: '#4FD1E8', hondo: '#0F5C78' }, S); y += d; } }
};
// L12 (sin héroe): la columna flota, así que se le da referencia: su sombra en el piso (lejos = flota) y la regla de lo que creció (línea de la altura aplastada → línea nueva)
const sombraPiso = (S) => { const u = ease(seg(S.t, S.kw, S.kw + 0.8)); ctx.save(); ctx.fillStyle = `rgba(4,8,30,${(0.35 * u).toFixed(3)})`; ctx.beginPath(); ctx.ellipse(690, SUELO + 10, 70 + 50 * u, 12 + 6 * u, 0, 0, TAU); ctx.fill(); ctx.restore(); };
const regla = (S) => { const u = ease(seg(S.t, S.kw + 0.2, S.kw + 1.0)); if (u <= 0) return; const yo = 924, yn = lerp(924, 824, u); ctx.save(); ctx.globalAlpha *= u; ctx.lineCap = 'round'; ctx.strokeStyle = K.crema; ctx.lineWidth = 5; ctx.setLineDash([16, 14]);
  ctx.beginPath(); ctx.moveTo(560, yo); ctx.lineTo(830, yo); ctx.stroke(); ctx.strokeStyle = K.oro; ctx.beginPath(); ctx.moveTo(560, yn); ctx.lineTo(830, yn); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = K.oro; ctx.strokeStyle = K.tinta; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(850, yn - 14); ctx.lineTo(874, yn + 14); ctx.lineTo(826, yn + 14); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = K.oro; ctx.fillRect(842, yn + 14, 16, yo - yn - 14); ctx.restore(); };
const P = {
  L01: { cap: 'bottom', escenario: 'MANANA', tipo: 'general', datoW: DWm },
  L02: { cap: 'top', escenario: 'MANANA', tipo: 'general', datoW: DWm },
  L03: { cap: 'bottom', escenario: 'MANANA', tipo: 'general', datoW: DWm, props: (S) => personitas(600, 700, S, S.kw) },
  L04: { cap: 'top', escenario: 'TARDE', tipo: 'general', corte: 'color', datoW: DWm, props: (S) => soles(600, 780, 1, S, S.at + 0.2) },
  L05: { cap: 'bottom', escenario: 'TARDE', tipo: 'general', datoW: DWm, props: (S) => hueso(720, 1330, 0.8, S) },
  L06: { cap: 'top', escenario: 'TARDE', tipo: 'monumental', push: 0.01, datoW: COL7, entra: 'crece', datoD: fragmento },
  L07: { cap: 'bottom', escenario: 'TARDE', tipo: 'general', datoW: DWm, props: (S) => { for (let i = 0; i < 3; i++) gota(620 + i * 100, 1330 - 18 * Math.sin(S.t * 2 + i), 22); } },
  L08: { cap: 'top', escenario: 'TARDE', tipo: 'general', datoW: BAL, datoD: (S) => pesa(S, BAL, { valor: 0.85 }) },
  L09: { cap: 'bottom', escenario: 'TARDE', tipo: 'general', datoW: DWm, props: (S) => reloj(720, 1330, 64, ease(seg(S.t, S.kw, S.end)) * TAU) },
  L10: { cap: 'top', escenario: 'TARDE', tipo: 'general', datoW: DWm, props: (S) => flechasPeso(720, 700, S, 3) },
  L11: { cap: 'bottom', escenario: 'TARDE', tipo: 'general', datoW: DWm, props: (S) => flotantes(720, 1300, S) },
  L12: { cap: 'top', escenario: 'TARDE', tipo: 'sin-heroe', push: 0.015, datoW: LIBRE, entra: 'funde', props: (S) => { sombraPiso(S); regla(S); flotantes(720, 1300, S); soles(610, 780, 2, S, S.kw - 1.4); } },
  L13: { cap: 'top', escenario: 'NOCHE', tipo: 'general', corte: 'ancla', datoW: DWm, props: (S) => cama(720, 1330) },
  L14: { cap: 'bottom', escenario: 'NOCHE', tipo: 'general', datoW: DWm, props: (S) => cama(720, 1330) },
  L15: { cap: 'top', escenario: 'MANANA', tipo: 'general', corte: 'color', datoW: DWm },
  L16: { cap: 'bottom', escenario: 'MANANA', tipo: 'general', datoW: DWm },
};
const ESC = { MANANA, TARDE, NOCHE };
export default { piel: 'insideOut', fx: { grain: 0.06, tint: true, vignette: 0.24 },
  mundo: { v: 6, suelo: SUELO, heroe: { piel: 'insideOut', x: 300, h: 660, dir: 1 }, escenarios: ESC, grade: { top: ['#0B2238', 0.08], bottom: ['#10394B', 0.06] } }, hilo, planos: P };
