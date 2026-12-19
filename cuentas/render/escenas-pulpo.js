// escenas-pulpo.js — Inside Out · pulpo (animal, receta animales.js piel insideOut) con sus tres corazones a la vista.
// HILO: una gota de su sangre. Se vuelve azul (cobre), pasa por las branquias y pierde presión, la dispara el corazón
// grande, se CONGELA cuando el pulpo nada a chorro (payoff) y vuelve a circular al caminar; termina como en el fotograma 0.
// Sin texto en escena: la única capa de texto es el subtítulo.
import { ctx, TAU, clamp, lerp, rnd } from './core/lib.js';
import { pulpo, fondoAgua } from './core/animales.js';
import { corazon, puno } from './core/figura.js';
import { glow, contactShadow } from './core/fx.js';

const K = { tinta: '#1A1A1E', blanco: '#F4F1EA', azul: '#3A7BD5', azulC: '#7FB4FF', rojo: '#D62839', cobre: '#D2703F', hierro: '#7A2E2A', gris: '#9AA0A8', oro: '#FFD43B', rosa: '#F29AA7', cian: '#4FD1E8' };
const PX = 540, PY = 1000, PS = 1.35;
const L2W = (x, y) => [PX + x * PS, PY + y * PS];
const ease = (u) => u * u * (3 - 2 * u), seg = (t, a, b) => clamp((t - a) / (b - a));
const CAPB = { x: 40, y: 240, w: 1000, h: 950 }, CAPT = { x: 40, y: 590, w: 1000, h: 760 };
const camB = (x = 540, z = 1) => [x, 1130, z], camT = (x = 540, z = 1) => [x, 960, z];
const BIG = L2W(8, -150), SM = [L2W(-112, -12), L2W(112, -12)], GILL = [L2W(-150, -70), L2W(150, -70)];

// ---------- piezas ----------
function gota(x, y, r, col, { alfa = 1, aplast = 0, dentro = null, estela = 0 } = {}) {
  if (alfa <= 0 || r < 1) return; ctx.save(); ctx.globalAlpha *= alfa;
  if (estela > 0) { ctx.strokeStyle = col; ctx.lineCap = 'round'; for (let k = 0; k < 3; k++) { ctx.globalAlpha = alfa * estela * (0.5 - k * 0.12); ctx.lineWidth = r * (0.9 - k * 0.25); ctx.beginPath(); ctx.moveTo(x, y + r); ctx.lineTo(x + (k - 1) * r * 0.5, y + r + r * (2.4 + k)); ctx.stroke(); } ctx.globalAlpha = alfa; }
  glow(x, y, r * 2.2, col, 0.3);
  ctx.translate(x, y); ctx.scale(1 + aplast * 0.7, 1 - aplast * 0.45);
  ctx.beginPath(); ctx.moveTo(0, -r * 1.5); ctx.bezierCurveTo(r * 0.9, -r * 0.4, r, r * 0.1, r, r * 0.35); ctx.arc(0, r * 0.35, r, 0, Math.PI); ctx.bezierCurveTo(-r, r * 0.1, -r * 0.9, -r * 0.4, 0, -r * 1.5); ctx.closePath();
  ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = Math.max(2, r * 0.1); ctx.strokeStyle = 'rgba(26,26,30,0.55)'; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.beginPath(); ctx.ellipse(-r * 0.38, -r * 0.05, r * 0.18, r * 0.32, 0.3, 0, TAU); ctx.fill();
  if (dentro) dentro(r); ctx.restore();
}
function esfera(x, y, r, col) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = col; ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.3, 0, TAU); ctx.fill(); }
function branquia(x, y, lado, s, a = 1) { ctx.save(); ctx.translate(x, y); ctx.scale(lado * s, s); ctx.globalAlpha *= a; ctx.strokeStyle = K.rosa; ctx.lineCap = 'round'; ctx.lineWidth = 9;
  for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.moveTo(0, k * 14 - 30); ctx.quadraticCurveTo(28, k * 14 - 40, 46 + k % 2 * 8, k * 14 - 28); ctx.stroke(); } ctx.restore(); }
const lat = (t, bpm, fase = 0) => { const p = ((t * bpm / 60 + fase) % 1); return p < 0.18 ? Math.sin(p / 0.18 * Math.PI) : 0; };
function corazones(t, o = {}) {   // los tres corazones sobre el pulpo: big = sistémico; sm = branquiales
  const { big = 1, sm = 1, bigOn = 1, bigGris = 0, smLat = 0, bigLat = 0 } = o;
  for (const [i, [x, y]] of SM.entries()) { ctx.save(); ctx.globalAlpha = sm; corazon(x, y, 0.17, smLat ? lat(t, 70, i * 0.08) : 0.2, i ? 1 : -1); ctx.restore(); }
  ctx.save(); ctx.globalAlpha = big;
  if (bigGris > 0) ctx.filter = `grayscale(${bigGris.toFixed(2)}) brightness(${(1 - 0.25 * bigGris).toFixed(2)})`;
  corazon(BIG[0], BIG[1], 0.34 * (0.92 + 0.08 * bigOn), bigLat ? lat(t, 60) * bigOn : 0.15 * bigOn, 1); ctx.filter = 'none'; ctx.restore();
}
function manometro(x, y, r, v) {   // presión (sin números): aguja de bajo a alto
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = K.blanco; ctx.fill(); ctx.lineWidth = 9; ctx.strokeStyle = K.tinta; ctx.stroke();
  for (const [a0, a1, c] of [[0.75, 1.15, '#E57A8A'], [1.15, 1.85, '#FFD43B'], [1.85, 2.25, '#5BAE6A']]) { ctx.beginPath(); ctx.arc(x, y, r * 0.78, Math.PI * a0, Math.PI * a1); ctx.lineWidth = r * 0.16; ctx.strokeStyle = c; ctx.stroke(); }
  const a = Math.PI * (0.75 + 1.5 * clamp(v)); ctx.lineCap = 'round'; ctx.lineWidth = 9; ctx.strokeStyle = K.tinta; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7); ctx.stroke();
  ctx.fillStyle = K.tinta; ctx.beginPath(); ctx.arc(x, y, 10, 0, TAU); ctx.fill(); ctx.restore();
}
function ecg(x, y, w, t, plano) {   // monitor de latido: pulsos → línea plana
  ctx.save(); ctx.fillStyle = 'rgba(11,34,56,0.85)'; ctx.beginPath(); ctx.roundRect(x, y, w, 150, 22); ctx.fill();
  ctx.strokeStyle = plano > 0.5 ? K.gris : '#5BE38A'; ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.beginPath();
  for (let k = 0; k <= 60; k++) { const u = k / 60, xx = x + 20 + u * (w - 40), ph = (u * 3 + t * 0.8) % 1, sp = ph > 0.45 && ph < 0.55 ? Math.sin((ph - 0.45) / 0.1 * Math.PI) * 50 * (1 - plano) : 0; k ? ctx.lineTo(xx, y + 75 - sp) : ctx.moveTo(xx, y + 75 - sp); }
  ctx.stroke(); ctx.restore();
}
function depredador(x, y, s, a) { ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = 'rgba(14,46,60,0.85)';
  ctx.beginPath(); ctx.moveTo(-260, 0); ctx.quadraticCurveTo(-60, -110, 200, -10); ctx.lineTo(300, -80); ctx.lineTo(280, 0); ctx.lineTo(300, 80); ctx.lineTo(200, 10); ctx.quadraticCurveTo(-60, 100, -260, 0); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-20, -60); ctx.lineTo(40, -150); ctx.lineTo(80, -50); ctx.fill(); ctx.fillStyle = K.blanco; ctx.beginPath(); ctx.arc(-200, -12, 9, 0, TAU); ctx.fill(); ctx.restore(); }
function flechasManto(t, a) { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = K.oro; ctx.strokeStyle = K.tinta; ctx.lineWidth = 6;
  for (const sx of [-1, 1]) { const x = PX + sx * (175 - 14 * Math.sin(t * 8)), y = PY - 210; ctx.save(); ctx.translate(x, y); ctx.scale(sx, 1); ctx.beginPath(); ctx.moveTo(60, -24); ctx.lineTo(10, -24); ctx.lineTo(10, -48); ctx.lineTo(-40, 0); ctx.lineTo(10, 48); ctx.lineTo(10, 24); ctx.lineTo(60, 24); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); } ctx.restore(); }
function humano(x, y, s, rojo = 1) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#E8B89A'; ctx.beginPath(); ctx.arc(0, -150, 44, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.roundRect(-55, -100, 110, 150, 40); ctx.fill(); ctx.restore(); }

// ---------- hilo: la gota ----------
const POS = {
  gota: [BIG[0] + 110, BIG[1] - 30, 30], azul: [BIG[0] + 120, BIG[1] - 30, 36], cobre: [BIG[0] + 120, BIG[1] - 30, 40], tres: [PX, PY - 60, 30],
  floja: [GILL[1][0] + 30, GILL[1][1] + 10, 30], disparada: [BIG[0], BIG[1] - 170, 32], cuerpo: [PX + 170, PY + 250, 26], grande: [BIG[0] + 120, BIG[1] + 20, 26],
  quieta: [GILL[1][0] + 30, GILL[1][1] + 10, 30], atrapada: [GILL[1][0] + 30, GILL[1][1] + 10, 30], caminando: [PX - 160, PY + 140, 28],
};
const COL = (e) => (e === 'gota' ? '#8E7FB8' : e === 'quieta' || e === 'atrapada' ? '#7F93B5' : K.azul);
function hilo(S) {
  const a = POS[S.antes] || POS.gota, b = POS[S.estado] || POS.gota, u = S.u, t = S.t, e = S.estado, quieto = e === 'quieta' || e === 'atrapada';
  let x = lerp(a[0], b[0], u), y = lerp(a[1], b[1], u), r = lerp(a[2], b[2], u);
  if (!quieto) y += Math.sin(t * 2.2) * 7;
  if (e === 'caminando') { const ph = (t * 0.35) % 1; x = lerp(PX - 160, PX + 160, ph); y = PY + 140 - Math.sin(ph * Math.PI) * 120; }
  const dentro = e === 'cobre' ? (rr) => esfera(0, rr * 0.35, rr * 0.38, K.cobre) : quieto ? (rr) => { ctx.fillStyle = K.blanco; ctx.fillRect(-rr * 0.42, -rr * 0.2, rr * 0.28, rr * 0.9); ctx.fillRect(rr * 0.14, -rr * 0.2, rr * 0.28, rr * 0.9); } : null;
  if (S.antes !== S.estado && u < 1) gota(x, y, r, COL(S.antes), { alfa: 1 - u });
  gota(x, y, r, COL(e), { alfa: S.antes !== S.estado ? u : 1, aplast: e === 'floja' ? 0.8 : 0, dentro, estela: e === 'disparada' ? 1 : e === 'cuerpo' ? 0.6 : 0 });
}

// ---------- escena base ----------
function base(S, o = {}) {
  const ox = o.dx || 0, oy = o.dy || 0;
  ctx.save(); ctx.translate(ox, oy);
  pulpo(S.t, { x: PX, y: PY, s: PS, piel: 'insideOut', nada: o.nada || 0 });
  if (o.branquias) for (const [i, [x, y]] of GILL.entries()) branquia(x, y, i ? 1 : -1, 1.3, o.branquias);
  corazones(S.t, o.cor || {});
  ctx.restore();
}
const P = {
  L01: { cap: 'bottom', hero: CAPB, cam: camB(), draw: (S) => base(S, { cor: { smLat: 1, bigLat: 1 } }) },
  L02: { cap: 'top', hero: CAPT, cam: camT(540, 1.05), draw: (S) => { const k = Math.floor(S.t * 2.2) % 3, dim = (i) => (k === i ? 0.45 : 1);   // titila uno distinto cada vez: no revela cuál
    ctx.save(); base(S, { cor: { smLat: 1, bigLat: 1, sm: 1 } }); ctx.restore();
    for (const [i, [x, y]] of [...SM, BIG].entries()) { glow(x, y, i === 2 ? 150 : 90, K.oro, 0.35 * (1 - dim(i)) + 0.1); } } },
  L03: { cap: 'bottom', hero: CAPB, cam: camB(600, 1.12), draw: (S) => { base(S, { cor: { smLat: 1, bigLat: 1 } }); const e = ease(seg(S.t, S.at, S.kw)); gota(880, 560, 34, K.rojo, { alfa: 1 - ease(seg(S.t, S.kw, S.kw + 0.5)) * 0.65 }); } },
  L04: { cap: 'top', hero: CAPT, cam: camT(600, 1.12), draw: (S) => { base(S, { cor: { smLat: 1, bigLat: 1 } }); const e = ease(seg(S.lt, 0.1, 0.6)); humano(900, 1200, 0.9 * e); gota(900, 860, 32 * e, K.rojo, { dentro: (r) => esfera(0, r * 0.35, r * 0.38, K.hierro) }); } },
  L05: { cap: 'bottom', hero: CAPB, cam: camB(470), draw: (S) => { base(S, { cor: { smLat: 1, bigLat: 1 } }); const e = ease(seg(S.lt, 0.1, 0.6)); humano(980, 1150, 0.8 * e); ctx.save(); ctx.globalAlpha = e; corazon(980, 1030, 0.17, lat(S.t, 70), 1); ctx.restore();
    for (const [i, [x, y]] of [...SM, BIG].entries()) glow(x, y, i === 2 ? 150 : 90, K.oro, 0.3 * lat(S.t, 70, i * 0.33)); } },
  L06: { cap: 'top', hero: CAPT, cam: camT(600, 1.1), draw: (S) => { const p = ease(seg(S.t, S.kw + 0.3, S.end - 0.3)); base(S, { branquias: 1, cor: { smLat: 1, bigLat: 1 } }); manometro(900, 720, 90, lerp(0.85, 0.12, p)); } },
  L07: { cap: 'bottom', hero: CAPB, cam: camB(560, 1.1), draw: (S) => { const p = ease(seg(S.t, S.kw, S.kw + 0.8)); base(S, { branquias: 0.6, cor: { smLat: 1, bigLat: 1 } }); glow(BIG[0], BIG[1], 220, K.oro, 0.35 * lat(S.t, 60)); manometro(900, 560, 90, lerp(0.12, 0.92, p)); } },
  L08: { cap: 'top', hero: CAPT, cam: camT(560, 1.25), draw: (S) => { base(S, { cor: { smLat: 1, bigLat: 1 } }); const e = ease(seg(S.t, S.kw - 0.1, S.kw + 0.4)); if (e > 0) puno(BIG[0] + 230, BIG[1] + 40, 0.55 * e); } },
  L09: { cap: 'bottom', hero: CAPB, cam: camB(540, 1), draw: (S) => { base(S, { cor: { smLat: 1, bigLat: 1 } });
    for (let k = 0; k < 8; k++) { const ph = (S.t * 0.9 + k / 8) % 1, ang = Math.PI * (0.15 + 0.7 * k / 7); ctx.save(); ctx.globalAlpha = Math.sin(ph * Math.PI); ctx.fillStyle = K.azulC; ctx.beginPath(); ctx.arc(PX - Math.cos(ang) * (80 + ph * 330), PY + 40 + Math.sin(ang) * (ph * 300), 11, 0, TAU); ctx.fill(); ctx.restore(); }
    glow(PX, PY - 300, 140, K.cian, 0.25 + 0.15 * Math.sin(S.t * 6)); } },
  L10: { cap: 'top', hero: CAPT, cam: camT(560, 1.2), draw: (S) => { const f = seg(S.t, S.kw, S.kw + 0.35) * (1 - seg(S.t, S.kw + 0.9, S.kw + 1.3)); base(S, { cor: { smLat: 1, bigLat: 1, bigOn: 1 - f, bigGris: f } }); glow(BIG[0], BIG[1], 200, K.oro, 0.3); } },
  L11: { cap: 'bottom', hero: CAPB, cam: camB(540, 1), draw: (S) => { const p = ease(seg(S.t, S.kw - 0.6, S.kw + 0.4)); base(S, { dy: Math.sin(S.t * 1.2) * 8, cor: { smLat: 1, bigLat: 1 } }); depredador(1300 - p * 420, 520, 0.8, p); } },
  L12: { cap: 'top', hero: CAPT, cam: camT(540, 1), draw: (S) => { const p = ease(seg(S.t, S.kw - 0.4, S.kw + 0.2)), g = ease(seg(S.t, S.kw + 0.2, S.kw + 0.8));
    for (let k = 0; k < 10; k++) { const ph = (S.t * 1.4 + k / 10) % 1; ctx.save(); ctx.globalAlpha = p * (1 - ph); ctx.strokeStyle = K.blanco; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(PX + (rnd(k) - 0.5) * 160, PY + 330 + ph * 120, 8 + rnd(k * 3) * 12, 0, TAU); ctx.stroke(); ctx.restore(); }
    base(S, { nada: p, dy: -40 * p, cor: { smLat: 1, bigLat: 1, bigOn: 1 - g, bigGris: g } }); ecg(620, 1180, 380, S.t, g); } },
  L13: { cap: 'bottom', hero: CAPB, cam: camB(540, 1.08), draw: (S) => { base(S, { nada: 1, dy: -40, branquias: 1, cor: { smLat: 1, bigLat: 0, bigOn: 0, bigGris: 1 } }); flechasManto(S.t, ease(seg(S.t, S.kw - 0.2, S.kw + 0.3))); } },
  L14: { cap: 'top', hero: CAPT, cam: camT(560, 1.2), draw: (S) => { base(S, { nada: 1, dy: -40, cor: { smLat: 1, bigLat: 0, bigOn: 0, bigGris: 1 } }); ecg(300, 1140, 480, S.t, 1); } },
  L15: { cap: 'top', hero: CAPT, cam: camT(540, 1), draw: (S) => { const p = ease(seg(S.t, S.at, S.kw + 0.3)); ctx.fillStyle = '#2A3C46'; ctx.beginPath(); ctx.ellipse(540, 1350, 700, 60, 0, 0, TAU); ctx.fill();
    contactShadow(PX + Math.sin(S.t * 1.4) * 30, 1330, 260, 0.3); base(S, { dx: Math.sin(S.t * 1.4) * 30, dy: lerp(-40, 0, p), cor: { smLat: 1, bigLat: 1, bigOn: p, bigGris: 1 - p } }); } },
  L16: { cap: 'bottom', hero: CAPB, cam: camB(540, 1.1), draw: (S) => { const g = ease(seg(S.t, S.kw - 0.3, S.kw + 0.3)) * (1 - ease(seg(S.t, S.end - 0.8, S.end - 0.2)));
    for (let k = 0; k < 6; k++) { ctx.save(); ctx.globalAlpha = g * 0.6; ctx.strokeStyle = K.blanco; ctx.lineWidth = 6; ctx.beginPath(); const yy = 520 + k * 120; ctx.moveTo(60, yy); ctx.lineTo(60 + 200 + rnd(k) * 120, yy); ctx.stroke(); ctx.restore(); }
    base(S, { cor: { smLat: 1, bigLat: 1, bigOn: 1 - g, bigGris: g } }); } },
  L17: { cap: 'bottom', hero: CAPB, cam: camB(), draw: (S) => base(S, { cor: { smLat: 1, bigLat: 1 } }) },
};
export default { piel: 'insideOut', fx: { grain: 0.07, tint: true, vignette: 0.28 }, fondo: (S) => { ctx.fillStyle = '#0E2E3C'; ctx.fillRect(-1500, -2000, 4000, 6000); fondoAgua(S.t, { piel: 'insideOut' }); }, planos: P, hilo };
