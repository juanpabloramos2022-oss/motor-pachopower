// escenas-gardner5.js — Stick Story · persona (Randy Gardner, 1963-64). MUNDO v5 (tanda 5): mismo guion que escenas-gardner.js, otro mundo.
// Cuarto de noche CLARO (pared crema: la cabeza tinta se separa del fondo), ventana con luna, piso con perspectiva, alfombra, héroe grande a la
// izquierda (tercio) y TODO el dato/hilo en la columna derecha (x 560–880) — nunca bajo el subtítulo. Sin texto en escena.
// main.js pone: encuadre por zona de subtítulo, empuje de cámara según la historia, luz del héroe, sombra de contacto, entrada/salida de props.
import { ctx, TAU, clamp, lerp } from './core/lib.js';
import { crearHilo } from './core/hilo.js';
import { stickPose, REPOSO } from './core/acciones.js';
import { glow, contactShadow, floorDepth } from './core/fx.js';
import { paralaje } from './paralaje.js';

const K = { tinta: '#1C1C22', crema: '#FFF6DE', oro: '#F2B23E', rojo: '#E2574C', navy: '#22304A', noche: '#16213A', arena: '#E8C27A', cian: '#7FE3F5', gris: '#8C8A86', madera: '#8A5A33', pared: '#E9DFCB', paredSombra: '#D9CBB0', zocalo: '#F7F1E6', alfombra: '#B8605A' };
const SUELO = 1250, ease = (u) => u * u * (3 - 2 * u), seg = (t, a, b) => clamp((t - a) / (b - a));
const esc = (x, y, k, fn) => { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); fn(); ctx.restore(); };

// ---------- piezas (de escenas-gardner.js, reubicadas a la columna derecha con esc()) ----------
function calendario(x, y, dias, t0, S) {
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
function tablero(x, y, S) {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = K.crema; ctx.strokeStyle = K.tinta; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.roundRect(-300, -420, 200, 420, 8); ctx.roundRect(-100, -450, 220, 450, 8); ctx.roundRect(120, -420, 200, 420, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = K.rojo; ctx.beginPath(); ctx.ellipse(10, -300, 70, 50, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = K.tinta; ctx.stroke();
  ctx.fillStyle = K.oro; ctx.beginPath(); ctx.arc(220, -300, 44, 0, TAU); ctx.fill(); ctx.stroke();
  for (let i = 0; i < 4; i++) { ctx.fillStyle = K.gris; ctx.fillRect(-270, -300 + i * 50, 150 - i * 20, 14); }
  ctx.restore(); contactShadow(x, y + 4, 300, 0.3);
}
function cabezaGrieta(x, y, a) {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = K.navy; ctx.strokeStyle = K.crema; ctx.lineWidth = 8; ctx.beginPath(); ctx.ellipse(0, 0, 130, 160, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = K.rojo; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(10, -160); ctx.lineTo(-20 * a, -90 * a); ctx.lineTo(24 * a, -20 * a); ctx.lineTo(-10 * a, 50 * a); ctx.stroke(); ctx.restore();
}
function recuerdos(x, y, S, t0) {
  ctx.save(); ctx.translate(x, y);
  [[0, 0, K.oro], [120, 30, K.cian], [250, -10, K.rojo]].forEach(([dx, dy, c], i) => { const a = 1 - ease(seg(S.t, t0 + i * 0.35, t0 + i * 0.35 + 1)); ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = c; ctx.strokeStyle = K.tinta; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(dx, dy, 90, 90, 18); ctx.fill(); ctx.stroke(); ctx.restore(); });
  ctx.restore();
}
function cientifico(x, S, o = {}) {   // secundario: misma piel Stick, rasgo tinta aprobado (barba)
  contactShadow(x, SUELO, 120, 0.3);
  stickPose({ ...REPOSO, mood: 'calm', look: [-0.6, -0.2], lean: (o.lean || 0), brazos: o.brazos || REPOSO.brazos }, { x, y: SUELO, h: 420, dir: -1, rasgo: 'barba', blink: ((S.t * 0.31) % 1) < 0.028 ? 1 : 0 });
}
function aro(x, y) { ctx.save(); ctx.strokeStyle = K.gris; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(x, y + 320); ctx.lineTo(x, y); ctx.stroke(); ctx.fillStyle = K.crema; ctx.fillRect(x - 90, y - 140, 100, 150); ctx.strokeStyle = K.rojo; ctx.lineWidth = 10; ctx.beginPath(); ctx.ellipse(x - 30, y + 12, 52, 10, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
function balon(x, y, r) { ctx.save(); ctx.fillStyle = K.oro; ctx.strokeStyle = K.tinta; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.stroke(); ctx.restore(); }
function tablilla(x, y, S, t0) {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = K.crema; ctx.strokeStyle = K.tinta; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(0, 0, 300, 400, 14); ctx.fill(); ctx.stroke();
  for (let i = 0; i < 4; i++) { const a = ease(seg(S.t, t0 + i * 0.3, t0 + i * 0.3 + 0.3)); ctx.strokeStyle = '#2E7D32'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(30, 50 + i * 60); ctx.lineTo(48 * a + 30 - 18 * (1 - a), 50 + i * 60 + 22 * a); ctx.lineTo(30 + 18 + 40 * a, 50 + i * 60 - 14 * a); ctx.stroke(); ctx.fillStyle = K.gris; ctx.fillRect(110, 40 + i * 60, 150, 12); }
  ctx.strokeStyle = K.rojo; ctx.lineWidth = 5; ctx.beginPath(); for (let k = 0; k <= 60; k++) { const px = 20 + k * 4.6, py = 330 + Math.sin(k * 0.9 + S.t * 3) * 22 * Math.sin(k * 0.13); k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); ctx.restore();
}
function cama(x, y) { ctx.save(); ctx.translate(x, y); ctx.fillStyle = K.madera; ctx.fillRect(-20, -150, 460, 40); ctx.fillRect(-20, -150, 24, 150); ctx.fillRect(396, -150, 24, 150);
  ctx.fillStyle = K.navy; ctx.strokeStyle = K.tinta; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(0, -190, 420, 60, 18); ctx.fill(); ctx.stroke(); ctx.fillStyle = K.crema; ctx.beginPath(); ctx.roundRect(8, -224, 120, 40, 18); ctx.fill(); ctx.stroke(); ctx.restore(); }
function burbujasSueno(x, y, S) { ctx.save(); ctx.strokeStyle = K.cian; ctx.lineWidth = 4; for (let i = 0; i < 4; i++) { const ph = (S.t * 0.35 + i / 4) % 1; ctx.save(); ctx.globalAlpha *= Math.sin(ph * Math.PI) * 0.8; ctx.beginPath(); ctx.arc(x + Math.sin(ph * 6 + i) * 22 + ph * 40, y - ph * 230, 10 + i * 5, 0, TAU); ctx.stroke(); ctx.restore(); } ctx.restore(); }
function bandera(x, y, S) { ctx.save(); ctx.strokeStyle = K.gris; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 360); ctx.stroke(); const o = Math.sin(S.t * 3) * 10; ctx.fillStyle = K.rojo; ctx.beginPath(); ctx.moveTo(x, y - 360); ctx.quadraticCurveTo(x + 80, y - 350 + o, x + 170, y - 340); ctx.lineTo(x + 170, y - 250); ctx.quadraticCurveTo(x + 80, y - 262 + o, x, y - 270); ctx.fill(); ctx.restore(); }
function pilaArena(x, y, n, S, t0) { ctx.save(); ctx.fillStyle = K.arena; ctx.strokeStyle = K.tinta; ctx.lineWidth = 5; const a = ease(seg(S.t, t0, t0 + 1.2)); ctx.beginPath(); ctx.moveTo(x - 140 * n, y); ctx.quadraticCurveTo(x, y - 260 * n * a, x + 140 * n, y); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
function adenosina(S) {   // burbujas que suben hacia el hilo (L09): la señal de sueño se acumula
  ctx.save(); ctx.strokeStyle = K.cian; ctx.lineWidth = 4; for (let i = 0; i < 9; i++) { const ph = (S.t * 0.4 + i / 9) % 1; ctx.save(); ctx.globalAlpha *= 0.7; ctx.beginPath(); ctx.arc(600 + (i - 4) * 22 + Math.sin(ph * 5 + i) * 10, 1130 - ph * 330, 9, 0, TAU); ctx.stroke(); ctx.restore(); } ctx.restore();
}

// ---------- hilo: la arena (más chico que en escenas-gardner.js: r ≤ 90, columna derecha) ----------
function vasoReloj(x, y, r, { arriba = 0.5, abajo = 0.1, flujo = 0, alfa = 1, col = K.arena }) {
  if (alfa <= 0) return; ctx.save(); ctx.globalAlpha *= alfa; ctx.translate(x, y); const w = r * 0.62, h = r;
  ctx.strokeStyle = K.tinta; ctx.lineWidth = Math.max(5, r * 0.09); ctx.lineJoin = 'round';
  const forma = () => { ctx.beginPath(); ctx.moveTo(-w, -h); ctx.lineTo(w, -h); ctx.lineTo(w * 0.1, 0); ctx.lineTo(w, h); ctx.lineTo(-w, h); ctx.lineTo(-w * 0.1, 0); ctx.closePath(); };
  ctx.save(); forma(); ctx.fillStyle = 'rgba(255,246,222,0.55)'; ctx.fill(); ctx.clip(); ctx.fillStyle = col; ctx.fillRect(-w, -h + 2 * h * 0.5 * (1 - arriba), 2 * w, h * arriba + 2); ctx.fillRect(-w, h - h * abajo, 2 * w, h * abajo + 2);
  if (flujo > 0) { ctx.fillRect(-r * 0.03, -h * 0.1, r * 0.06, h * 1.1 * flujo); } ctx.restore();
  forma(); ctx.stroke(); ctx.restore();
}
const HX = 700, HY = 700;
const hilo = crearHilo({ bend: 0.2, deriva: { amp: 5, per: 3.8 }, v5: { suelo: SUELO }, estados: {
  grano: { p: [HX, HY], r: 36, col: K.arena, dibujo: (x, y, r, S, o) => { if (o.alfa <= 0) return; ctx.save(); ctx.globalAlpha *= o.alfa; glow(x, y, r * 3, K.arena, 0.5); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = K.arena; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = K.tinta; ctx.stroke(); ctx.restore(); } },
  reloj: { p: [HX, HY], r: 80, dibujo: (x, y, r, S, o) => vasoReloj(x, y, r, { arriba: 0.9, abajo: 0.06, flujo: 0.8, alfa: o.alfa }) },
  pesado: { p: [HX, HY + 10], r: 84, dibujo: (x, y, r, S, o) => vasoReloj(x, y, r, { arriba: 0.5, abajo: 0.45, alfa: o.alfa, col: '#B8924F' }) },
  lleno: { p: [HX, HY + 10], r: 88, dibujo: (x, y, r, S, o) => vasoReloj(x, y, r, { arriba: 0.1, abajo: 0.9, alfa: o.alfa }) },
  tope: { p: [HX, HY + 10], r: 90, dibujo: (x, y, r, S, o) => vasoReloj(x, y, r, { arriba: 0.05, abajo: 1, alfa: o.alfa, col: K.oro }) },
  derrame: { p: [HX, HY + 20], r: 84, dibujo: (x, y, r, S, o) => vasoReloj(x, y, r, { arriba: 0.6, abajo: 0.25, flujo: 0.95, alfa: o.alfa }) },
  pila: { p: [HX + 60, 1010], r: 56, dibujo: (x, y, r, S, o) => { if (o.alfa <= 0) return; ctx.save(); ctx.globalAlpha *= o.alfa; ctx.fillStyle = K.arena; ctx.strokeStyle = K.tinta; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x - r * 1.3, y + r * 0.5); ctx.quadraticCurveTo(x, y - r * 1.2, x + r * 1.3, y + r * 0.5); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); } },
} });

// ---------- planos: cap = zona de subtítulo (igual que escenas-gardner.js); el héroe y el hilo los dibuja main.js ----------
const CAL = (S) => { esc(560, 880, 0.72, () => calendario(0, 0, 11, -99, S)); };
const CALRELOJ = (S) => { CAL(S); if (S.p.reloj) { ctx.save(); ctx.globalAlpha *= ease(seg(S.t, S.at, S.at + 0.35)); reloj(830, 1180, 56, S.p.reloj === 2 ? ease(seg(S.t, S.kw, S.end)) * 6 : S.t * 0.02); ctx.restore(); } };
const DORMIR = { camX: 510, heroe: { x: 360, y: 995 }, cajaH: { w: 0.46, h: 0.22 } };   // tumbado: cámara quieta en x (el dato no se mueve) y el héroe 60 px a la derecha para que la cabeza no se corte   // el héroe tumbado sobre la cama (pivote en la cadera, ver acciones.js dormir)
const P = {
  L01: { cap: 'bottom', fijo: 'cal', fijos: CALRELOJ },
  L02: { cap: 'top', fijo: 'cal', fijos: CALRELOJ, reloj: 1 },
  L03: { cap: 'bottom', fijo: 'cal', fijos: CALRELOJ, reloj: 2 },
  L04: { cap: 'top', props: (S) => esc(720, SUELO, 0.5, () => tablero(0, 0, S)) },
  L05: { cap: 'bottom', props: (S) => esc(720, 1010, 0.55, () => cabezaGrieta(0, 0, ease(seg(S.t, S.kw, S.kw + 1.4)))) },
  L06: { cap: 'top', props: (S) => esc(570, 960, 0.75, () => recuerdos(0, 0, S, S.kw)) },
  L07: { cap: 'bottom', props: (S) => cientifico(lerp(1050, 790, ease(seg(S.t, S.at - 0.1, S.kw + 0.6))), S) },
  L08: { cap: 'top', props: (S) => { cientifico(790, S, { brazos: { d: [100, 20], a: [-8, 12] } }); aro(865, 930); const u = (S.t * 0.8) % 1; balon(lerp(690, 830, u), 1000 - Math.sin(u * Math.PI) * 300 - 130 * u, 30); } },
  L09: { cap: 'bottom', props: (S) => adenosina(S) },
  L10: { cap: 'top', props: (S) => { esc(565, 960, 0.55, () => tablilla(0, 0, S, S.kw)); cientifico(810, S); } },
  L11: { cap: 'bottom', props: (S) => esc(700, SUELO, 0.8, () => bandera(0, 0, S)) },
  L12: { cap: 'top', ...DORMIR, fijo: 'cama', fijos: () => esc(80, SUELO + 10, 1.4, () => cama(0, 0)), props: (S) => { pilaArena(740, SUELO, 1.5, S, S.kw); burbujasSueno(130, 820, S); } },
  L13: { cap: 'bottom', ...DORMIR, fijo: 'cama', fijos: () => esc(80, SUELO + 10, 1.4, () => cama(0, 0)), props: (S) => { const a = ease(seg(S.t, S.kw - 0.3, S.kw + 0.8)); pilaArena(740, SUELO, 1.5 * (1 - a) + 0.25 * a, S, -9); burbujasSueno(130, 820, S); ctx.save(); ctx.fillStyle = K.arena; ctx.strokeStyle = K.tinta; ctx.lineWidth = 3; for (let i = 0; i < 9; i++) { const ph = (Math.max(0, S.t - S.kw + 0.3) * 0.55 + i / 9) % 1, k = Math.sin(ph * Math.PI); ctx.globalAlpha = k * 0.9 * a; ctx.beginPath(); ctx.arc(740 + (i % 3 - 1) * 40 + ph * 120, SUELO - 120 - ph * 300, 13, 0, TAU); ctx.fill(); ctx.stroke(); } ctx.restore(); } },
  L14: { cap: 'top', props: (S) => { pilaArena(640, SUELO, 0.9, S, -9); pilaArena(840, SUELO, 0.3, S, -9); } },
  L15: { cap: 'top', fijo: 'cal', fijos: CAL },
  L16: { cap: 'bottom', fijo: 'cal', fijos: CAL },
};

// ---------- mundo: cuarto claro de noche con profundidad (pared → ventana → piso en perspectiva → alfombra) ----------
const fondo = (S) => {
  const g = ctx.createLinearGradient(0, -600, 0, SUELO); g.addColorStop(0, K.paredSombra); g.addColorStop(1, K.pared);
  ctx.fillStyle = g; ctx.fillRect(-1500, -2000, 4000, SUELO + 2000);
  ctx.fillStyle = 'rgba(120,90,60,0.06)'; for (let i = 0; i < 16; i++) ctx.fillRect(-300 + i * 140, -200, 56, SUELO + 200);   // papel pintado: franjas muy suaves
  paralaje(S, 0.85, () => {   // ventana de noche con luna (pegada a la pared: casi no se mueve)
    ctx.fillStyle = K.zocalo; ctx.strokeStyle = K.tinta; ctx.lineWidth = 7; ctx.beginPath(); ctx.roundRect(610, 270, 340, 500, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = K.noche; ctx.beginPath(); ctx.rect(632, 292, 296, 456); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = 0; i < 14; i++) { const x = 650 + ((i * 97) % 260), y = 310 + ((i * 61) % 230); ctx.fillRect(x, y, 4, 4); }
    ctx.fillStyle = '#F3EAC8'; ctx.beginPath(); ctx.arc(840, 400, 46, 0, TAU); ctx.fill();
    ctx.strokeStyle = K.zocalo; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(780, 292); ctx.lineTo(780, 748); ctx.moveTo(632, 520); ctx.lineTo(928, 520); ctx.stroke();
  });
  paralaje(S, 0.9, () => { ctx.fillStyle = K.zocalo; ctx.strokeStyle = K.tinta; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(110, 520, 170, 130, 8); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#5E9C9A'; ctx.fillRect(124, 534, 142, 102); });   // cuadro en la pared (a la izquierda, detrás del héroe)
  floorDepth(SUELO - 120, '#7C98A0', '#A5BEC4', '#587780', 9);
  ctx.fillStyle = K.zocalo; ctx.fillRect(-1500, SUELO - 154, 4000, 34);                                                         // zócalo
  ctx.fillStyle = K.alfombra; ctx.beginPath(); ctx.ellipse(330, SUELO + 10, 400, 70, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#E8B7A0'; ctx.lineWidth = 8; ctx.beginPath(); ctx.ellipse(330, SUELO + 10, 356, 54, 0, 0, TAU); ctx.stroke();   // alfombra bajo el héroe (el tercio inferior no queda vacío)
  const ciclo = Math.sin(2 * Math.PI * S.t / S.cic(12));                                                                      // luz de luna: ±6 % con ciclo exacto del video (sin parpadeo)
  glow(790, 520, 560, '#BFD4FF', 0.10 * (1 + 0.06 * ciclo));
  glow(850, SUELO + 120, 360, '#BFD4FF', 0.12 * (1 + 0.06 * ciclo));                                                         // mancha de luna en el piso
};
export default { piel: 'stick', fx: { grain: 0.07, tint: true, vignette: 0.26 },
  mundo: { v: 5, suelo: SUELO, fondo, heroe: { piel: 'stick', x: 300, h: 680, dir: 1 }, grade: { top: ['#E8E0F0', 0.1], bottom: ['#F5E1C0', 0.08] } }, hilo, planos: P };
