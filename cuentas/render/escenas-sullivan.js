// escenas-sullivan.js — Stick Story · persona (Roy Sullivan). MUNDO v5: tarde de tormenta en tono medio (cielo azul grisáceo claro: la cabeza tinta se separa),
// colinas y pinos con paralaje y bruma, pasto con textura. Héroe a la izquierda (tercio); hilo y props en la columna derecha (x 560–880).
// Rayos LOCALES dorados (ataque 0,12 s, caída 0,6 s): nunca de pantalla completa ni sobre el héroe. Sin sombrero, sin texto en escena.
import { ctx, TAU, clamp, lerp } from './core/lib.js';
import { crearHilo } from './core/hilo.js';
import { glow } from './core/fx.js';
import { paralaje } from './paralaje.js';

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

// ---------- planos ----------
const TORRE = (S) => torre(840, SUELO - 40, 0.62);
const LINEA = (S) => linea(560, 1380, S, S.at + 0.2);
const P = {
  L01: { cap: 'bottom', props: (S) => { pino(860, SUELO - 40, 0.9); rayoLocal(860, S, S.kw, 450); } },
  L02: { cap: 'top', props: (S) => { pino(860, SUELO - 40, 0.9); } },
  L03: { cap: 'bottom', props: (S) => cabana(800, SUELO - 30, 1.0) },
  L04: { cap: 'top', props: (S) => { pino(840, SUELO - 40, 1.0); rayoLocal(840, S, S.kw, 400, SUELO - 330); } },
  L05: { cap: 'bottom', props: (S) => { ctx.save(); ctx.globalAlpha *= ease(seg(S.t, S.at, S.at + 0.4)); nubeForma(lerp(980, 780, ease(seg(S.t, S.at, S.kw + 0.6))), 640, 90, K.nube); ctx.restore(); pino(850, SUELO - 40, 0.8); } },
  L06: { cap: 'top', props: (S) => { pino(840, SUELO - 40, 1.0); for (let i = 0; i < 3; i++) rayoLocal(840, S, S.kw - 0.1 + i * 0.9, 400, SUELO - 330); } },
  L07: { cap: 'bottom', props: (S) => { TORRE(S); for (let i = 0; i < 2; i++) rayoLocal(840, S, S.kw - 0.1 + i * 1.1, 330, SUELO - 640); } },
  L08: { cap: 'top', fijo: 'linea', fijos: LINEA, props: (S) => { pino(860, SUELO - 40, 0.8); rayoLocal(880, S, S.kw, 420, SUELO - 260); } },
  L09: { cap: 'bottom', fijo: 'linea', fijos: LINEA, props: (S) => { cabana(800, SUELO - 30, 0.8); } },
  L10: { cap: 'top', props: (S) => { pino(780, SUELO - 40, 1.0); pino(900, SUELO - 40, 0.75); pino(660, SUELO - 40, 0.6); } },
  L11: { cap: 'bottom', props: (S) => { ctx.save(); nubeForma(800, 620, 100, K.nube); ctx.restore(); rayoLocal(880, S, S.kw, 700, SUELO - 120); pino(900, SUELO - 40, 0.6); } },
  L12: { cap: 'top', props: (S) => sol(900, 730, S, S.at) },
  L13: { cap: 'bottom', props: (S) => { sol(900, 730, S, -9); pino(860, SUELO - 40, 0.8); } },
  L14: { cap: 'top', fijo: 'linea', fijos: LINEA, props: (S) => sol(900, 730, S, -9) },
  L15: { cap: 'top', props: (S) => { sol(900, 730, S, -9); pino(860, SUELO - 40, 0.9); } },
  L16: { cap: 'bottom', props: (S) => { pino(860, SUELO - 40, 0.9); } },
};

// ---------- mundo ----------
const colinas = () => { ctx.fillStyle = '#8FA79B'; ctx.beginPath(); ctx.moveTo(-1500, SUELO); ctx.lineTo(-1500, 1060); for (let x = -1500; x <= 2500; x += 100) ctx.lineTo(x, 1060 - 70 * Math.sin(x * 0.0021) - 40 * Math.sin(x * 0.0057 + 1)); ctx.lineTo(2500, SUELO); ctx.closePath(); ctx.fill(); };
const pinosLejos = () => { for (let i = -6; i < 14; i++) pino(i * 190 + ((i * 37) % 60), SUELO - 150 + ((i * 53) % 40), 0.42, '#4E7A63', '#6B9A7A'); };
const fondo = (S) => {
  const g = ctx.createLinearGradient(0, -400, 0, SUELO); g.addColorStop(0, '#9FB3C8'); g.addColorStop(1, '#C9D3DC'); ctx.fillStyle = g; ctx.fillRect(-1500, -2000, 4000, SUELO + 2000);
  const d = Math.sin(2 * Math.PI * S.t / S.cic(12));   // nubes: deriva con ciclo exacto del video
  paralaje(S, 0.15, () => { nubeForma(180 + 30 * d, 330, 110, K.nubeClara); nubeForma(820 - 30 * d, 230, 130, K.nube); nubeForma(1250 + 20 * d, 400, 100, K.nubeClara); }, { bruma: '#C9D3DC' });
  paralaje(S, 0.3, colinas, { bruma: '#C9D3DC' });
  paralaje(S, 0.6, pinosLejos, { bruma: '#C9D3DC' });
  const h = ctx.createLinearGradient(0, SUELO - 90, 0, SUELO + 500); h.addColorStop(0, '#85B06A'); h.addColorStop(1, K.hierba); ctx.fillStyle = h; ctx.fillRect(-1500, SUELO - 90, 4000, 1000);
  ctx.strokeStyle = 'rgba(40,80,40,0.35)'; ctx.lineWidth = 5; ctx.lineCap = 'round'; for (let i = 0; i < 40; i++) { const x = -300 + i * 61, y = SUELO - 40 + ((i * 97) % 380); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 8, y - 22); ctx.moveTo(x + 10, y); ctx.lineTo(x + 14, y - 26); ctx.stroke(); }
  // primer plano: arroyo con brillos, rocas y juncos (tercio inferior vivo)
  ctx.fillStyle = '#6FA6C4'; ctx.beginPath(); ctx.moveTo(-300, 1780); ctx.bezierCurveTo(300, 1700, 800, 1860, 1500, 1760); ctx.lineTo(1500, 1940); ctx.bezierCurveTo(800, 2040, 300, 1880, -300, 1960); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 6; ctx.lineCap = 'round'; for (let i = 0; i < 7; i++) { const x = 40 + i * 150 + 20 * Math.sin(2 * Math.PI * S.t / S.cic(12) + i), y = 1830 + 26 * Math.sin(i * 1.7); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 70, y + 4); ctx.stroke(); }
  for (const [x, y, r] of [[120, 2020, 54], [980, 1995, 66], [620, 2070, 44]]) { ctx.fillStyle = '#8D95A0'; ctx.strokeStyle = K.tinta; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(x, y, r * 1.4, r, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
  ctx.strokeStyle = '#4C7A3C'; ctx.lineWidth = 7; for (let i = 0; i < 12; i++) { const x = 740 + (i % 6) * 26, y = 2060 + Math.floor(i / 6) * 40; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 10, y - 60, x + 8 - (i % 3) * 8, y - 120); ctx.stroke(); }
  glow(700, 500, 600, '#FFFFFF', 0.10 * (1 + 0.06 * d));
};
export default { piel: 'stick', fx: { grain: 0.07, tint: true, vignette: 0.26 },
  mundo: { v: 5, suelo: SUELO, fondo, heroe: { piel: 'stick', x: 300, h: 680, dir: 1 }, grade: { top: ['#DCE6F2', 0.08], bottom: ['#F2E6C8', 0.06] } }, hilo, planos: P };
