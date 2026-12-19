// escenas-sullivan6.js — MIGRACIÓN A v6 de escenas-sullivan.js (tanda 6e): mismo guion y mismo hilo que v5. Stick Story · persona (Roy Sullivan). MUNDO v5: tarde de tormenta en tono medio (cielo azul grisáceo claro: la cabeza tinta se separa),
// colinas y pinos con paralaje y bruma, pasto con textura. Héroe a la izquierda (tercio); hilo y props en la columna derecha (x 560–880).
// Rayos LOCALES dorados (ataque 0,12 s, caída 0,6 s): nunca de pantalla completa ni sobre el héroe. Sin sombrero, sin texto en escena.
import { ctx, TAU, clamp, lerp } from './core/lib.js';
import { crearHilo } from './core/hilo.js';
import { glow } from './core/fx.js';
import { piedra, agua } from './core/materia.js';
import { pasos } from './core/dato-fisico.js';

const K = { tinta: '#1C1C22', crema: '#FFF6DE', oro: '#F6C945', oroSuave: '#FFE9A0', nube: '#7E8EA3', nubeClara: '#B7C3D1', pino: '#3E6B52', pinoClaro: '#5C8F6B', tronco: '#5A4A44', cabana: '#6B7F95', techo: '#3F5368', gris: '#8C8A86', hierba: '#6E9A58' };
const SUELO = 1500, ease = (u) => u * u * (3 - 2 * u), seg = (t, a, b) => clamp((t - a) / (b - a));
const esc = (x, y, k, fn) => { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); fn(); ctx.restore(); };

// ---------- piezas ----------
function rayito(x, y, s, alfa = 1) {   // rayo-icono dorado
  if (alfa <= 0) return; ctx.save(); ctx.globalAlpha *= alfa; ctx.beginPath(); ctx.moveTo(x + 0.2 * s, y - s); ctx.lineTo(x - 0.35 * s, y + 0.1 * s); ctx.lineTo(x - 0.02 * s, y + 0.1 * s); ctx.lineTo(x - 0.2 * s, y + s); ctx.lineTo(x + 0.38 * s, y - 0.25 * s); ctx.lineTo(x + 0.04 * s, y - 0.25 * s); ctx.closePath();
  ctx.fillStyle = K.oro; ctx.fill(); ctx.lineWidth = Math.max(4, s * 0.12); ctx.lineJoin = 'round'; ctx.strokeStyle = K.tinta; ctx.stroke(); ctx.restore();
}
function rayoLocal(x, S, t0, yTop = 330, yBase = SUELO - 40) {   // rampa: sube 0,12 s, cae 0,6 s (sin picos)
  const a = Math.min(seg(S.t, t0, t0 + 0.12), 1 - seg(S.t, t0 + 0.12, t0 + 0.72)); if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; glow(x, (yTop + yBase) / 2, 420, K.oro, 0.28);
  const pts = []; for (let i = 0; i <= 9; i++) pts.push([x + (i % 2 ? 1 : -1) * (i === 0 || i === 9 ? 0 : 34 + (i * 17) % 22), lerp(yTop, yBase, i / 9)]);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  for (const [w, c] of [[16, K.oro], [5, '#FFFFFF']]) { ctx.beginPath(); pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); }
  ctx.restore();
}
function nubeForma(x, y, r, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x - r * 0.9, y + r * 0.2, r * 0.7, 0, TAU); ctx.arc(x - r * 0.1, y - r * 0.25, r, 0, TAU); ctx.arc(x + r * 0.9, y + r * 0.15, r * 0.75, 0, TAU); ctx.rect(x - r * 1.5, y + r * 0.2, r * 3, r * 0.75); ctx.fill(); }
function pino(x, y, s, col = K.pino, col2 = K.pinoClaro) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = K.tronco; ctx.fillRect(-14, -70, 28, 70);
  for (let i = 0; i < 3; i++) { ctx.fillStyle = i % 2 ? col2 : col; ctx.beginPath(); ctx.moveTo(0, -330 + i * 70); ctx.lineTo(-110 + i * 14, -110 - (2 - i) * 50 + 0); ctx.lineTo(110 - i * 14, -110 - (2 - i) * 50); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}
function cabana(x, y, k) { esc(x, y, k, () => { ctx.fillStyle = K.cabana; ctx.strokeStyle = K.tinta; ctx.lineWidth = 7; ctx.beginPath(); ctx.rect(-120, -150, 240, 150); ctx.fill(); ctx.stroke(); ctx.fillStyle = K.techo; ctx.beginPath(); ctx.moveTo(-150, -150); ctx.lineTo(0, -250); ctx.lineTo(150, -150); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = K.crema; ctx.fillRect(-30, -110, 60, 60); ctx.strokeRect(-30, -110, 60, 60); }); }
function torre(x, y, k) { esc(x, y, k, () => { ctx.strokeStyle = K.tinta; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-50, 0); ctx.lineTo(-8, -520); ctx.moveTo(50, 0); ctx.lineTo(8, -520); ctx.moveTo(-40, -160); ctx.lineTo(40, -160); ctx.moveTo(-26, -330); ctx.lineTo(26, -330); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, -520); ctx.lineTo(0, -600); ctx.stroke(); }); }
function linea(x, y, S, t0) {   // línea de tiempo con 7 marcas que aparecen en orden (los siete golpes)
  ctx.save(); ctx.translate(x, y); ctx.strokeStyle = K.tinta; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(300, 0); ctx.stroke();
  for (let i = 0; i < 7; i++) { const a = ease(seg(S.t, t0 + i * 0.22, t0 + i * 0.22 + 0.25)); if (a > 0) rayito(i * 50 + 0, -46 * a - 4, 26 * a, a); ctx.beginPath(); ctx.moveTo(i * 50, -8); ctx.lineTo(i * 50, 8); ctx.stroke(); }
  ctx.restore();
}
function sol(x, y, S, t0) { const a = ease(seg(S.t, t0, t0 + 0.9)); if (a <= 0) return; glow(x, y, 520, K.oroSuave, 0.55 * a); ctx.save(); ctx.globalAlpha *= a; ctx.beginPath(); ctx.arc(x, y, 56, 0, TAU); ctx.fillStyle = '#FFF1B8'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = K.tinta; ctx.stroke(); ctx.restore(); }

// ---------- hilo: chispa → marcas (1,3,5,7 rayos) → nube → nueve de diez → chispa ----------
const HX = 700, HY = 950;
const marcas = (n) => ({ p: [HX - 10, HY], r: Math.max(46, 10 + 13 * n), dibujo: (x, y, r, S, o) => { if (o.alfa <= 0) return; ctx.save(); ctx.globalAlpha *= o.alfa; for (let i = 0; i < n; i++) rayito(x + (i - (n - 1) / 2) * 46, y, 46); ctx.restore(); } });
const hilo = crearHilo({ bend: 0.2, deriva: { amp: 5, per: 3.8 }, v5: { suelo: SUELO }, estados: {
  chispa: { p: [HX, HY], r: 36, dibujo: (x, y, r, S, o) => { if (o.alfa <= 0) return; ctx.save(); ctx.globalAlpha *= o.alfa; glow(x, y, r * 3, K.oro, 0.5); rayito(x, y, r * 1.1); ctx.restore(); } },
  marcas1: marcas(1), marcas3: marcas(3), marcas5: marcas(5), marcas7: marcas(7),
  nube: { p: [HX, HY - 10], r: 90, dibujo: (x, y, r, S, o) => { if (o.alfa <= 0) return; ctx.save(); ctx.globalAlpha *= o.alfa; ctx.translate(x, y - 20); nubeForma(0, 0, r * 0.62, K.nube); ctx.strokeStyle = K.tinta; ctx.lineWidth = 6; ctx.restore(); ctx.save(); ctx.globalAlpha *= o.alfa; rayito(x, y + 62, 40); ctx.restore(); } },
  nueve: { p: [HX - 10, HY], r: 90, dibujo: (x, y, r, S, o) => { if (o.alfa <= 0) return; ctx.save(); ctx.globalAlpha *= o.alfa; for (let i = 0; i < 10; i++) { const cx = x + ((i % 5) - 2) * 58, cy = y + (i < 5 ? -34 : 34), vivo = i !== 9; ctx.beginPath(); ctx.arc(cx, cy, 26, 0, TAU); ctx.fillStyle = vivo ? K.oro : K.gris; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = K.tinta; ctx.stroke(); } ctx.restore(); } },
} });

// ---------- v6: dos escenarios (tormenta → claro → tormenta), capas con paralaje y horno solo donde paga, una luz cara por escenario ----------
const grad = (y0, y1, a, b, x = -1500, w = 4000) => { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); ctx.fillStyle = g; ctx.fillRect(x, y0, w, y1 - y0); };
const colinas = (c) => () => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-1500, SUELO); ctx.lineTo(-1500, 1060); for (let x = -1500; x <= 2500; x += 100) ctx.lineTo(x, 1060 - 70 * Math.sin(x * 0.0021) - 40 * Math.sin(x * 0.0057 + 1)); ctx.lineTo(2500, SUELO); ctx.fill(); };
const pinosLejos = (c1, c2) => () => { for (let i = -6; i < 14; i++) pino(i * 190 + ((i * 37) % 60), SUELO - 150 + ((i * 53) % 40), 0.42, c1, c2); };
const hierba = (a, b) => () => { grad(SUELO - 90, SUELO + 900, a, b); ctx.strokeStyle = 'rgba(40,80,40,0.35)'; ctx.lineWidth = 5; ctx.lineCap = 'round'; for (let i = 0; i < 40; i++) { const x = -300 + i * 61, y = SUELO - 40 + ((i * 97) % 380); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 8, y - 22); ctx.moveTo(x + 10, y); ctx.lineTo(x + 4, y - 18); ctx.stroke(); } };
const arroyo = () => { ctx.beginPath(); ctx.moveTo(-300, 1780); ctx.bezierCurveTo(300, 1700, 800, 1860, 1500, 1760); ctx.lineTo(1500, 1940); ctx.bezierCurveTo(800, 2040, 300, 1880, -300, 1960); ctx.closePath(); };
const primerPlano = (S) => {   // arroyo (agua: crestas que derivan), rocas (piedra) y juncos; vivo: el agua se anima
  agua(arroyo, [-300, 1700, 1800, 340], { col: '#6FA6C4', hondo: '#3F7C9C' }, S);
  for (const [i, [x, y, r]] of [[120, 2020, 54], [980, 1995, 66], [620, 2070, 44]].entries()) piedra(() => { ctx.beginPath(); ctx.ellipse(x, y, r * 1.4, r, 0, 0, TAU); }, [x - r * 1.4, y - r, r * 2.8, r * 2], { col: '#8D95A0', semilla: i + 1 });
  ctx.strokeStyle = '#4C7A3C'; ctx.lineWidth = 7; for (let i = 0; i < 12; i++) { const x = 740 + (i % 6) * 26, y = 2060 + Math.floor(i / 6) * 40; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 10, y - 60, x + 8 - (i % 3) * 8, y - 120); ctx.stroke(); }
};
const nubes = (S, a, b) => { const d = Math.sin(TAU * S.t / S.cic(12)); nubeForma(180 + 30 * d, 330, 110, a); nubeForma(820 - 30 * d, 230, 130, b); nubeForma(1250 + 20 * d, 400, 100, a); };
const capas = (cielo, bruma, col, pinos, pasto) => [
  { d: 0, caja: [-1500, -2000, 4000, 3800], escala: 0.25, dibujar: () => { grad(-2000, SUELO, cielo[0], cielo[1]); ctx.fillStyle = cielo[1]; ctx.fillRect(-1500, SUELO, 4000, 300); } },   // el paralaje sube esta capa: 300 px extra para no dejar hueco bajo ella
  { d: 0.3, caja: [-1500, 900, 4000, 650], escala: 0.5, horno: true, bruma, dibujar: colinas(col) },
  { d: 0.6, caja: [-1500, 900, 4000, 650], escala: 0.5, bruma, dibujar: pinosLejos(pinos[0], pinos[1]) },
  { d: 1, caja: [-1500, SUELO - 90, 4000, 1000], escala: 1, dibujar: hierba(pasto[0], pasto[1]) },
];
// A: tarde de tormenta (L01–L11 y L16) · B: claro de sol (L12–L15, el dato)
const A = { vista: 'frontal', tono: { dom: '#9FB3C8', acento: K.oro, clave: 'clara' }, capas: capas(['#9FB3C8', '#C9D3DC'], '#C9D3DC', '#8FA79B', ['#4E7A63', '#6B9A7A'], ['#85B06A', K.hierba]),
  luz: [{ tipo: 'resplandor', x: 700, y: 500, r: 560, col: '#FFFFFF', a: 0.16 }], vivo: (S) => { nubes(S, K.nubeClara, K.nube); primerPlano(S); } };
const B = { vista: 'frontal', tono: { dom: '#EBD9A8', acento: K.oro, clave: 'clara' }, capas: capas(['#EBD9A8', '#F6EBCB'], '#F6EBCB', '#B9B98C', ['#8B9A5E', '#A6AF72'], ['#B4B76A', '#8E9650']),
  luz: [{ tipo: 'resplandor', x: 900, y: 730, r: 700, col: '#FFD27A', a: 0.4 }], vivo: (S) => { nubes(S, '#F3E5C0', '#E4D2A6'); primerPlano(S); } };
const solV6 = (x, y) => { ctx.beginPath(); ctx.arc(x, y, 56, 0, TAU); ctx.fillStyle = '#FFF1B8'; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = K.tinta; ctx.stroke(); };   // sin glow propio: el resplandor es la luz del escenario

// ---------- planos ----------
const DW = { x: 560, y: 700, w: 290, h: 780 };                              // columna derecha del héroe (props e hilo)
const CAB = { x: 610, y: 900, w: 290, h: 600 }, PINO = { x: 640, y: 560, w: 420, h: 1000 }, NUEVE = { x: 560, y: 700, w: 330, h: 520 }, PAS = { x: 560, y: 760, w: 290, h: 700 };
const TORRE = (S) => torre(840, SUELO - 40, 0.62);
const LINEA = (S) => linea(560, 1380, S, S.at + 0.2);
const pinoGrande = (S) => { ctx.save(); pino(850, SUELO - 40, 2.3); ctx.restore(); for (let i = 0; i < 3; i++) rayoLocal(850, S, S.kw - 0.1 + i * 0.9, 560, SUELO - 40 - 330 * 2.3 + 40); };
const P = {
  L01: { cap: 'bottom', escenario: 'A', tipo: 'general', datoW: DW, props: (S) => { pino(860, SUELO - 40, 0.9); rayoLocal(860, S, S.kw, 450); } },
  L02: { cap: 'top', escenario: 'A', tipo: 'general', datoW: DW, props: (S) => { pino(860, SUELO - 40, 0.9); } },
  L03: { cap: 'bottom', escenario: 'A', tipo: 'general', datoW: DW, props: (S) => cabana(800, SUELO - 30, 1.0) },
  L04: { cap: 'top', escenario: 'A', tipo: 'general', datoW: DW, props: (S) => { pino(840, SUELO - 40, 1.0); rayoLocal(840, S, S.kw, 400, SUELO - 330); } },
  L05: { cap: 'bottom', escenario: 'A', tipo: 'general', datoW: DW, props: (S) => { ctx.save(); ctx.globalAlpha *= ease(seg(S.t, S.at, S.at + 0.4)); nubeForma(lerp(980, 780, ease(seg(S.t, S.at, S.kw + 0.6))), 640, 90, K.nube); ctx.restore(); pino(850, SUELO - 40, 0.8); } },
  L06: { cap: 'top', escenario: 'A', tipo: 'monumental', datoW: PINO, entra: 'crece', datoD: pinoGrande },
  L07: { cap: 'bottom', escenario: 'A', tipo: 'general', datoW: DW, props: (S) => { TORRE(S); for (let i = 0; i < 2; i++) rayoLocal(840, S, S.kw - 0.1 + i * 1.1, 330, SUELO - 640); } },
  L08: { cap: 'top', escenario: 'A', tipo: 'general', datoW: DW, fijo: 'linea', fijos: LINEA, props: (S) => { pino(860, SUELO - 40, 0.8); rayoLocal(880, S, S.kw, 420, SUELO - 260); } },
  L09: { cap: 'bottom', escenario: 'A', tipo: 'general', datoW: DW, datoD: (S) => pasos(S, PAS, { n: 7, k: 7 }) },
  L10: { cap: 'top', escenario: 'A', tipo: 'general', datoW: DW, props: (S) => { pino(780, SUELO - 40, 1.0); pino(900, SUELO - 40, 0.75); pino(660, SUELO - 40, 0.6); } },
  L11: { cap: 'bottom', escenario: 'A', tipo: 'general', datoW: DW, props: (S) => { ctx.save(); nubeForma(800, 620, 100, K.nube); ctx.restore(); rayoLocal(880, S, S.kw, 700, SUELO - 120); pino(900, SUELO - 40, 0.6); } },
  L12: { cap: 'top', escenario: 'B', tipo: 'sin-heroe', corte: 'color', push: 0.015, datoW: NUEVE, entra: 'funde', props: (S) => solV6(900, 730) },
  L13: { cap: 'bottom', escenario: 'B', tipo: 'general', datoW: DW, props: (S) => { solV6(900, 730); pino(860, SUELO - 40, 0.8); } },
  L14: { cap: 'top', escenario: 'B', tipo: 'general', datoW: DW, fijo: 'linea', fijos: LINEA, props: (S) => solV6(900, 730) },
  L15: { cap: 'top', escenario: 'B', tipo: 'general', datoW: DW, props: (S) => { solV6(900, 730); pino(860, SUELO - 40, 0.9); } },
  L16: { cap: 'bottom', escenario: 'A', tipo: 'general', corte: 'ancla', datoW: DW, props: (S) => { pino(860, SUELO - 40, 0.9); } },
};
export default { piel: 'stick', fx: { grain: 0.07, tint: true, vignette: 0.26 },
  mundo: { v: 6, suelo: SUELO, heroe: { piel: 'stick', x: 300, h: 680, dir: 1 }, escenarios: { A, B }, grade: { top: ['#DCE6F2', 0.08], bottom: ['#F2E6C8', 0.06] } }, hilo, planos: P };
