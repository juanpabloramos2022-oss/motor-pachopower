// escenas-gardner.js — Stick Story · persona (Randy Gardner, 1963-64) con person() de cabeza tinta. Mundo propio: cuarto de noche
// con calendario, tablero de la feria y cancha. Sin texto en escena: la única capa de texto es el subtítulo.
// Motor tanda 4: hilo.js (grano de arena → reloj → pesado → lleno → tope → derrame → pila → grano), heroe.js (el héroe actúa
// cada frase con `hace`), props cruzados y cámara continua las pone main.js. Aquí solo se declara el mundo y qué hay en cada plano.
import { ctx, TAU, clamp, lerp } from './core/lib.js';
import { crearHilo, esfera } from './core/hilo.js';
import { stickPose, REPOSO } from './core/acciones.js';
import { glow, contactShadow } from './core/fx.js';

const K = { tinta: '#1C1C22', crema: '#FFF6DE', oro: '#F2B23E', rojo: '#E2574C', navy: '#22304A', noche: '#171B36', suelo: '#2A2438', arena: '#E8C27A', cian: '#7FE3F5', gris: '#8C8A86', madera: '#8A5A33' };
const SUELO = 1250, ease = (u) => u * u * (3 - 2 * u), seg = (t, a, b) => clamp((t - a) / (b - a));
const CAPB = { x: 60, y: 250, w: 960, h: 940 }, CAPT = { x: 60, y: 590, w: 960, h: 760 };
const camB = (x = 540, z = 1) => [x, 1130, z], camT = (x = 540, z = 1) => [x, 960, z];

// ---------- piezas ----------
function calendario(x, y, dias, t0, S) {   // 22 casillas; `dias` se tachan de a una desde t0
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = K.crema; ctx.strokeStyle = K.tinta; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(0, 0, 420, 300, 14); ctx.fill(); ctx.stroke();
  ctx.fillStyle = K.rojo; ctx.fillRect(0, 0, 420, 54);
  for (let i = 0; i < 22; i++) { const cx = 20 + (i % 6) * 64, cy = 80 + Math.floor(i / 6) * 52; ctx.strokeStyle = K.tinta; ctx.lineWidth = 3; ctx.strokeRect(cx, cy, 48, 40);
    const a = ease(seg(S.t, t0 + i * 0.16, t0 + i * 0.16 + 0.25)); if (i < dias && a > 0) { ctx.strokeStyle = K.rojo; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(cx + 4, cy + 4); ctx.lineTo(cx + 4 + 40 * a, cy + 4 + 32 * a); ctx.moveTo(cx + 44, cy + 4); ctx.lineTo(cx + 44 - 40 * a, cy + 4 + 32 * a); ctx.stroke(); } }
  ctx.restore();
}
function reloj(x, y, r, vueltas) {
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = K.crema; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = K.tinta; ctx.stroke();
  const a = -Math.PI / 2 + TAU * vueltas; ctx.lineCap = 'round'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a * 12) * r * 0.5, y + Math.sin(a * 12) * r * 0.5); ctx.stroke(); ctx.restore();
}
function tablero(x, y, S) {   // tablero plegable de la feria con un cerebro y una luna dibujados (sin texto)
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = K.crema; ctx.strokeStyle = K.tinta; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.roundRect(-300, -420, 200, 420, 8); ctx.roundRect(-100, -450, 220, 450, 8); ctx.roundRect(120, -420, 200, 420, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = K.rojo; ctx.beginPath(); ctx.ellipse(10, -300, 70, 50, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = K.tinta; ctx.stroke();
  ctx.fillStyle = K.oro; ctx.beginPath(); ctx.arc(220, -300, 44, 0, TAU); ctx.fill(); ctx.stroke();
  for (let i = 0; i < 4; i++) { ctx.fillStyle = K.gris; ctx.fillRect(-270, -300 + i * 50, 150 - i * 20, 14); }
  ctx.restore(); contactShadow(x, y + 4, 300, 0.3);
}
function cabezaGrieta(x, y, a) {   // silueta de cabeza con una grieta que se abre
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = K.navy; ctx.strokeStyle = K.crema; ctx.lineWidth = 8; ctx.beginPath(); ctx.ellipse(0, 0, 130, 160, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = K.rojo; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(10, -160); ctx.lineTo(-20 * a, -90 * a - 70 + 70); ctx.lineTo(24 * a, -20 * a); ctx.lineTo(-10 * a, 50 * a); ctx.stroke(); ctx.restore();
}
function recuerdos(x, y, S, t0) {   // tres objetos que se desvanecen: el olvido
  ctx.save(); ctx.translate(x, y);
  [[0, 0, K.oro], [120, 30, K.cian], [250, -10, K.rojo]].forEach(([dx, dy, c], i) => { const a = 1 - ease(seg(S.t, t0 + i * 0.35, t0 + i * 0.35 + 1)); ctx.globalAlpha = a; ctx.fillStyle = c; ctx.strokeStyle = K.tinta; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(dx, dy, 90, 90, 18); ctx.fill(); ctx.stroke(); });
  ctx.restore();
}
function cientifico(x, S, o = {}) {   // personaje secundario: misma piel Stick, un rasgo tinta aprobado (barba)
  contactShadow(x, SUELO, 150, 0.3);
  stickPose({ ...REPOSO, mood: 'calm', look: [-0.6, -0.2], lean: (o.lean || 0), brazos: o.brazos || REPOSO.brazos }, { x, y: SUELO, h: 470, dir: -1, rasgo: 'barba', blink: (S.t % 4.1) < 0.12 ? 1 : 0 });
}
function aro(x, y) { ctx.save(); ctx.strokeStyle = K.gris; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(x, y + 320); ctx.lineTo(x, y); ctx.stroke(); ctx.fillStyle = K.crema; ctx.fillRect(x - 90, y - 140, 100, 150); ctx.strokeStyle = K.rojo; ctx.lineWidth = 10; ctx.beginPath(); ctx.ellipse(x - 30, y + 12, 52, 10, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
function balon(x, y, r) { ctx.save(); ctx.fillStyle = K.oro; ctx.strokeStyle = K.tinta; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.stroke(); ctx.restore(); }
function tablilla(x, y, S, t0) {   // tablilla del médico con palomitas y una línea de EEG
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = K.crema; ctx.strokeStyle = K.tinta; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(0, 0, 300, 400, 14); ctx.fill(); ctx.stroke();
  for (let i = 0; i < 4; i++) { const a = ease(seg(S.t, t0 + i * 0.3, t0 + i * 0.3 + 0.3)); ctx.strokeStyle = '#2E7D32'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(30, 50 + i * 60); ctx.lineTo(48 * a + 30 - 18 * (1 - a), 50 + i * 60 + 22 * a); ctx.lineTo(30 + 18 + 40 * a, 50 + i * 60 - 14 * a); ctx.stroke(); ctx.fillStyle = K.gris; ctx.fillRect(110, 40 + i * 60, 150, 12); }
  ctx.strokeStyle = K.rojo; ctx.lineWidth = 5; ctx.beginPath(); for (let k = 0; k <= 60; k++) { const px = 20 + k * 4.6, py = 330 + Math.sin(k * 0.9 + S.t * 3) * 22 * Math.sin(k * 0.13); k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); ctx.restore();
}
function cama(x, y) { ctx.save(); ctx.translate(x, y); ctx.fillStyle = K.madera; ctx.fillRect(-20, -150, 460, 40); ctx.fillRect(-20, -150, 24, 150); ctx.fillRect(396, -150, 24, 150);
  ctx.fillStyle = K.navy; ctx.strokeStyle = K.tinta; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(0, -190, 420, 60, 18); ctx.fill(); ctx.stroke(); ctx.fillStyle = K.crema; ctx.beginPath(); ctx.roundRect(8, -224, 120, 40, 18); ctx.fill(); ctx.stroke(); ctx.restore(); }
function burbujasSueno(x, y, S) { ctx.save(); ctx.strokeStyle = K.cian; ctx.lineWidth = 4; for (let i = 0; i < 4; i++) { const ph = (S.t * 0.35 + i / 4) % 1; ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.8; ctx.beginPath(); ctx.arc(x + Math.sin(ph * 6 + i) * 22 + ph * 40, y - ph * 230, 10 + i * 5, 0, TAU); ctx.stroke(); } ctx.restore(); }
function bandera(x, y, S) { ctx.save(); ctx.strokeStyle = K.gris; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 360); ctx.stroke(); const o = Math.sin(S.t * 3) * 10; ctx.fillStyle = K.rojo; ctx.beginPath(); ctx.moveTo(x, y - 360); ctx.quadraticCurveTo(x + 80, y - 350 + o, x + 170, y - 340); ctx.lineTo(x + 170, y - 250); ctx.quadraticCurveTo(x + 80, y - 262 + o, x, y - 270); ctx.fill(); ctx.restore(); }
function pilaArena(x, y, n, S, t0) { ctx.save(); ctx.fillStyle = K.arena; ctx.strokeStyle = K.tinta; ctx.lineWidth = 5; const a = ease(seg(S.t, t0, t0 + 1.2)); ctx.beginPath(); ctx.moveTo(x - 140 * n, y); ctx.quadraticCurveTo(x, y - 260 * n * a, x + 140 * n, y); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }

// ---------- hilo: la arena ----------
function vasoReloj(x, y, r, { arriba = 0.5, abajo = 0.1, flujo = 0, alfa = 1, col = K.arena }) {
  if (alfa <= 0) return; ctx.save(); ctx.globalAlpha *= alfa; ctx.translate(x, y); const w = r * 0.62, h = r;
  ctx.strokeStyle = K.crema; ctx.lineWidth = Math.max(4, r * 0.07); ctx.lineJoin = 'round';
  const forma = () => { ctx.beginPath(); ctx.moveTo(-w, -h); ctx.lineTo(w, -h); ctx.lineTo(w * 0.1, 0); ctx.lineTo(w, h); ctx.lineTo(-w, h); ctx.lineTo(-w * 0.1, 0); ctx.closePath(); };
  ctx.save(); forma(); ctx.clip(); ctx.fillStyle = col; ctx.fillRect(-w, -h + 2 * h * 0.5 * (1 - arriba), 2 * w, h * arriba + 2); ctx.fillRect(-w, h - h * abajo * 1.0, 2 * w, h * abajo + 2);
  if (flujo > 0) { ctx.fillRect(-r * 0.03, -h * 0.1, r * 0.06, h * 1.1 * flujo); } ctx.restore();
  forma(); ctx.stroke(); ctx.restore();
}
const hilo = crearHilo({ bend: 0.2, deriva: { amp: 5, per: 3.8 }, estados: {
  grano: { p: [840, 700], r: 24, col: K.arena, dibujo: (x, y, r, S, o) => { if (o.alfa <= 0) return; ctx.save(); ctx.globalAlpha *= o.alfa; glow(x, y, r * 3, K.arena, 0.4); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = K.arena; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = K.tinta; ctx.stroke(); ctx.restore(); } },
  reloj: { p: [840, 720], r: 110, dibujo: (x, y, r, S, o) => vasoReloj(x, y, r, { arriba: 0.9, abajo: 0.06, flujo: 0.8, alfa: o.alfa }) },
  pesado: { p: [840, 790], r: 150, dibujo: (x, y, r, S, o) => vasoReloj(x, y, r, { arriba: 0.5, abajo: 0.45, alfa: o.alfa, col: '#B8924F' }) },
  lleno: { p: [840, 770], r: 170, dibujo: (x, y, r, S, o) => vasoReloj(x, y, r, { arriba: 0.1, abajo: 0.9, alfa: o.alfa }) },
  tope: { p: [840, 770], r: 175, dibujo: (x, y, r, S, o) => { vasoReloj(x, y, r, { arriba: 0.05, abajo: 1, alfa: o.alfa, col: K.oro }); } },
  derrame: { p: [840, 800], r: 150, dibujo: (x, y, r, S, o) => { vasoReloj(x, y, r, { arriba: 0.6, abajo: 0.25, flujo: 0.95, alfa: o.alfa }); } },
  pila: { p: [840, 1050], r: 70, dibujo: (x, y, r, S, o) => { if (o.alfa <= 0) return; ctx.save(); ctx.globalAlpha *= o.alfa; ctx.fillStyle = K.arena; ctx.strokeStyle = K.tinta; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x - r * 1.3, y + r * 0.5); ctx.quadraticCurveTo(x, y - r * 1.2, x + r * 1.3, y + r * 0.5); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); } },
} });

// ---------- planos: qué hay en escena en cada frase (el héroe y el hilo los dibuja main.js) ----------
const P = {
  L01: { cap: 'bottom', hero: CAPB, cam: camB(), props: (S) => calendario(470, 940, 11, -99, S) },
  L02: { cap: 'top', hero: CAPT, cam: camT(560, 1.03), props: (S) => { calendario(470, 940, 11, -99, S); reloj(990, 1080, 80, S.t * 0.02); } },
  L03: { cap: 'bottom', hero: CAPB, cam: camB(600, 1.1), props: (S) => { calendario(470, 940, 11, -99, S); reloj(990, 1080, 80, ease(seg(S.t, S.kw, S.end)) * 6); } },
  L04: { cap: 'top', hero: CAPT, cam: camT(640, 1.05), props: (S) => tablero(660, SUELO, S) },
  L05: { cap: 'bottom', hero: CAPB, cam: camB(640, 1.08), props: (S) => cabezaGrieta(590, 720, ease(seg(S.t, S.kw, S.kw + 1.4))) },
  L06: { cap: 'top', hero: CAPT, cam: camT(560, 1.04), props: (S) => recuerdos(430, 780, S, S.kw) },
  L07: { cap: 'bottom', hero: CAPB, cam: camB(700, 1.06), props: (S) => cientifico(lerp(1180, 620, ease(seg(S.t, S.at - 0.1, S.kw + 0.6))), S) },
  L08: { cap: 'top', hero: CAPT, cam: camT(650, 1.04), props: (S) => { cientifico(620, S, { brazos: { d: [100, 20], a: [-8, 12] } }); aro(520, 760); const u = (S.t * 0.8) % 1; balon(lerp(400, 540, u), 980 - Math.sin(u * Math.PI) * 360 - 220 * u, 34); } },
  L09: { cap: 'bottom', hero: CAPB, cam: camB(620, 1.06), props: (S) => { ctx.save(); ctx.globalAlpha = 0.7; ctx.strokeStyle = K.cian; ctx.lineWidth = 3; for (let i = 0; i < 9; i++) { const ph = (S.t * 0.4 + i / 9) % 1; ctx.beginPath(); ctx.arc(330 + (i - 4) * 18, 600 - ph * 160, 8, 0, TAU); ctx.stroke(); } ctx.restore(); } },
  L10: { cap: 'top', hero: CAPT, cam: camT(640, 1.05), props: (S) => { tablilla(400, 760, S, S.kw); cientifico(1010, S); } },
  L11: { cap: 'bottom', hero: CAPB, cam: camB(620, 1.05), props: (S) => bandera(760, SUELO, S) },
  L12: { cap: 'top', hero: CAPT, cam: camT(640, 1.02), heroe: { x: 640, y: SUELO - 170 }, props: (S) => { cama(300, SUELO + 10); pilaArena(110, SUELO, 1.5, S, S.kw); burbujasSueno(500, SUELO - 300, S); } },
  L13: { cap: 'bottom', hero: CAPB, cam: camB(640, 1.04), heroe: { x: 640, y: SUELO - 170 }, props: (S) => { cama(300, SUELO + 10); const a = ease(seg(S.t, S.kw, S.kw + 0.8)); pilaArena(110, SUELO, 1.5 * (1 - a) + 0.45 * a, S, -9); burbujasSueno(500, SUELO - 300, S); } },
  L14: { cap: 'top', hero: CAPT, cam: camT(560, 1.0), props: (S) => { pilaArena(200, SUELO, 1.2, S, -9); pilaArena(640, SUELO, 0.4, S, -9); } },
  L15: { cap: 'top', hero: CAPT, cam: camT(540, 1.02), props: (S) => calendario(470, 940, 11, -99, S) },
  L16: { cap: 'bottom', hero: CAPB, cam: camB(), props: (S) => calendario(470, 940, 11, -99, S) },
};
const fondo = () => { ctx.fillStyle = K.noche; ctx.fillRect(-1500, -2000, 4000, 3300); ctx.fillStyle = K.suelo; ctx.fillRect(-1500, SUELO, 4000, 2000); ctx.fillStyle = 'rgba(255,255,255,0.05)'; for (let i = 0; i < 14; i++) ctx.fillRect(-200 + i * 150, 300, 90, 700); ctx.fillStyle = K.oro; glow(540, 260, 500, K.oro, 0.12); };
export default { piel: 'stick', fx: { grain: 0.08, tint: true, vignette: 0.3 }, mundo: { fondo, heroe: { piel: 'stick', x: 300, y: SUELO, h: 520, dir: 1 } }, hilo, planos: P };
