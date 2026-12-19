// escenas-perseverance.js — Stick Story · rover Perseverance (objeto) + testigo person() tinta con casco burbuja (espacio).
// HILO: una burbuja de oxígeno. Nace sobre el rover (fotograma 0), entra a la caja, es CO2, se calienta, se parte,
// crece con los gramos, se la respira un perro, se encoge a ensayo, se vuelve el tanque del cohete y vuelve a ser
// la burbuja del fotograma 0 (costura del bucle). Sin texto en escena: la única capa de texto es el subtítulo.
import { ctx, TAU, clamp, lerp, rnd } from './core/lib.js';
import { person } from './core/kit-stick.js';
import { rover, fondoMarte, cohete } from './core/espacio.js';
import { dibujarAccesorio } from './core/accesorios.js';
import { glow, contactShadow } from './core/fx.js';

const K = { tinta: '#1C1C22', blanco: '#FFF6DE', oro: '#F2B23E', rojo: '#E2574C', navy: '#22304A', cian: '#7FE3F5', gris: '#8C8A86', naranja: '#F28C38' };
const SUELO = 1250, RX = 380, RY = SUELO, RS = 0.95;
const ease = (u) => u * u * (3 - 2 * u), seg = (t, a, b) => clamp((t - a) / (b - a));
const CAPB = { x: 60, y: 250, w: 960, h: 940 }, CAPT = { x: 60, y: 590, w: 960, h: 760 };
const camB = (x = 540, z = 1) => [x, 1130, z], camT = (x = 540, z = 1) => [x, 960, z];

// ---------- piezas ----------
function atomo(x, y, r, col) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = r * 0.18; ctx.strokeStyle = K.tinta; ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.28, 0, TAU); ctx.fill(); }
function co2(x, y, r, vib = 0, sep = 0) { const j = Math.sin(vib * 40) * r * 0.08 * (vib > 0); atomo(x - r * (1.5 + sep) + j, y, r * 0.8, K.rojo); atomo(x + r * (1.5 + sep) - j, y, r * 0.8, K.rojo); atomo(x, y + j, r, K.tinta); }
function o2(x, y, r) { atomo(x - r * 0.75, y, r * 0.85, K.rojo); atomo(x + r * 0.75, y, r * 0.85, K.rojo); }
function burbuja(x, y, r, { col = K.cian, alfa = 1, dentro = null } = {}) {
  if (r < 1 || alfa <= 0) return; ctx.save(); ctx.globalAlpha *= alfa;
  glow(x, y, r * 2.1, col, 0.35);
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = 'rgba(127,227,245,0.16)'; ctx.fill(); ctx.lineWidth = Math.max(3, r * 0.09); ctx.strokeStyle = col; ctx.stroke();
  ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.38, r * 0.2, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fill();
  if (dentro) dentro(x, y, r); ctx.restore();
}
function caja(x, y, s, calor = 0) {   // MOXIE: caja dorada del tamaño de una tostadora sobre la cubierta
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (calor > 0) glow(0, -30, 150, K.naranja, 0.55 * calor);
  ctx.fillStyle = calor > 0 ? `rgb(${242},${Math.round(178 - 60 * calor)},${Math.round(62 - 30 * calor)})` : K.oro; ctx.strokeStyle = K.tinta; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.roundRect(-70, -80, 140, 80, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = K.navy; ctx.beginPath(); ctx.roundRect(-46, -64, 52, 34, 8); ctx.fill();          // ventanita
  ctx.fillStyle = K.tinta; for (let i = 0; i < 4; i++) ctx.fillRect(22, -66 + i * 14, 34, 6);        // rejilla de entrada
  ctx.restore();
}
function tostadora(x, y, s, pan = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#D8D4CC'; ctx.beginPath(); ctx.roundRect(-35, -70 - pan * 60, 30, 60, 6); ctx.roundRect(8, -70 - pan * 40, 30, 60, 6); ctx.fill();
  ctx.fillStyle = '#C98A1C'; ctx.beginPath(); ctx.roundRect(-35, -70 - pan * 60, 30, 14, 6); ctx.roundRect(8, -70 - pan * 40, 30, 14, 6); ctx.fill();
  ctx.fillStyle = K.blanco; ctx.strokeStyle = K.tinta; ctx.lineWidth = 7; ctx.beginPath(); ctx.roundRect(-70, -80, 140, 80, 22); ctx.fill(); ctx.stroke();
  ctx.fillStyle = K.tinta; ctx.fillRect(-42, -82, 30, 10); ctx.fillRect(10, -82, 30, 10); ctx.fillRect(70, -40, 16, 8);
  ctx.restore();
}
function testigo(t, x, o = {}) {
  const h = o.h || 380, d = o.dir || -1;
  contactShadow(x, SUELO, h * 0.32, 0.3);
  person({ x, y: SUELO, h, dir: d, mood: o.mood || 'calm', look: o.look || [d * 0.4, -0.3], arms: o.arms, lean: o.lean || 0, blink: (t % 3.7) < 0.12 ? 1 : 0, walk: o.walk });
  const r = h * 0.105, shY = SUELO - h * 0.77, hx = x + d * r * 0.08, hy = shY - r * 1.12;
  dibujarAccesorio('casco-burbuja', hx, hy, r, 'stick');
}
function frasco(x, y, h, nivel) {   // vaso medidor: cuánto oxígeno (sin números)
  ctx.save(); ctx.lineWidth = 8; ctx.strokeStyle = K.blanco; ctx.fillStyle = 'rgba(127,227,245,0.55)';
  const w = 120, ll = clamp(nivel) * (h - 20);
  ctx.fillRect(x - w / 2 + 8, y - ll - 8, w - 16, ll);
  ctx.beginPath(); ctx.moveTo(x - w / 2, y - h); ctx.lineTo(x - w / 2, y); ctx.lineTo(x + w / 2, y); ctx.lineTo(x + w / 2, y - h); ctx.stroke();
  for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(x - w / 2, y - i * h / 5); ctx.lineTo(x - w / 2 + 26, y - i * h / 5); ctx.stroke(); }
  ctx.restore();
}
function reloj(x, y, r, vueltas) {
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = K.blanco; ctx.fill(); ctx.lineWidth = 9; ctx.strokeStyle = K.tinta; ctx.stroke();
  ctx.fillStyle = 'rgba(242,178,62,0.6)'; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r * 0.86, -Math.PI / 2, -Math.PI / 2 + TAU * (vueltas % 1 || (vueltas > 0 ? 1 : 0))); ctx.fill();
  const a = -Math.PI / 2 + TAU * vueltas; ctx.lineCap = 'round'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75); ctx.stroke();
  ctx.fillStyle = K.tinta; ctx.beginPath(); ctx.arc(x, y, 9, 0, TAU); ctx.fill(); ctx.restore();
}
function barra(x, y, w, h, frac, col, hueca = false) { ctx.save(); ctx.lineWidth = 7; ctx.strokeStyle = K.blanco; ctx.setLineDash(hueca ? [14, 10] : []); ctx.strokeRect(x, y - h, w, h); ctx.setLineDash([]); ctx.fillStyle = col; const hh = h * clamp(frac); ctx.fillRect(x + 6, y - hh + 6, w - 12, Math.max(0, hh - 12)); ctx.restore(); }
function perro(t, x, y, s, inhala) {   // perro pequeño en tinta (piel Stick: silueta + ojo blanco)
  ctx.save(); ctx.translate(x, y); ctx.scale(-s, s); ctx.fillStyle = K.tinta; ctx.strokeStyle = K.tinta; ctx.lineCap = 'round';
  const pecho = 1 + 0.06 * Math.sin(t * 5) * inhala;
  ctx.beginPath(); ctx.ellipse(0, -70, 80 * pecho, 42 * pecho, 0, 0, TAU); ctx.fill();
  ctx.lineWidth = 16; for (const px of [-55, -30, 35, 60]) { ctx.beginPath(); ctx.moveTo(px, -50); ctx.lineTo(px + (px % 2) * 2, 0); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(-75, -85); ctx.quadraticCurveTo(-120, -130 - 10 * Math.sin(t * 6), -105, -150); ctx.lineWidth = 12; ctx.stroke();
  ctx.beginPath(); ctx.arc(85, -120, 46, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(128, -108, 28, 20, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(70, -160, 18, 34, -0.5, 0, TAU); ctx.fill();
  ctx.fillStyle = K.blanco; ctx.beginPath(); ctx.ellipse(98, -128, 9, 12, 0, 0, TAU); ctx.fill(); ctx.fillStyle = K.tinta; ctx.beginPath(); ctx.arc(101, -126, 5, 0, TAU); ctx.fill();
  ctx.restore();
}
function balanza(x, y, s, inclin) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.strokeStyle = K.blanco; ctx.fillStyle = K.blanco; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -230); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-70, 0); ctx.lineTo(70, 0); ctx.stroke();
  ctx.save(); ctx.translate(0, -230); ctx.rotate(inclin);
  ctx.beginPath(); ctx.moveTo(-200, 0); ctx.lineTo(200, 0); ctx.stroke();
  for (const sx of [-1, 1]) { ctx.save(); ctx.translate(sx * 200, 0); ctx.rotate(-inclin); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-60, 90); ctx.moveTo(0, 0); ctx.lineTo(60, 90); ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, 95, 80, 14, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  ctx.restore(); ctx.restore();
}
function planta(t, x, y, s, on) {   // planta de oxígeno gigante (silueta): bloques, tuberías, tanques
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = K.navy; ctx.strokeStyle = K.tinta; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.roundRect(-360, -520, 470, 520, 18); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(110, -340, 230, 340, 18); ctx.fill(); ctx.stroke();
  for (let i = 0; i < 3; i++) { const gx = -300 + i * 140; ctx.beginPath(); ctx.arc(gx + 40, -640, 70, Math.PI, TAU); ctx.lineTo(gx + 110, -520); ctx.lineTo(gx - 30, -520); ctx.closePath(); ctx.fillStyle = '#2C3E63'; ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = on > 0 ? K.oro : '#3B4A63'; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { ctx.globalAlpha = on > 0 ? 0.6 + 0.4 * Math.sin(t * 3 + r + c) : 1; ctx.fillRect(-320 + c * 105, -470 + r * 140, 60, 70); }
  ctx.globalAlpha = 1; ctx.lineWidth = 22; ctx.strokeStyle = on > 0 ? K.cian : '#3B4A63'; ctx.beginPath(); ctx.moveTo(110, -200); ctx.lineTo(420, -200); ctx.lineTo(420, -60); ctx.stroke();
  ctx.restore();
}
function tanques(x, y, n, rojo, u, t) {   // 25 tanques: 1 para respirar, 24 para el cohete
  for (let k = 0; k < n; k++) { const c = k % 5, r = Math.floor(k / 5), a = clamp(u * n - k); if (a <= 0) continue;
    const px = x + c * 92, py = y + r * 104, esResp = k === 0; ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = esResp ? K.cian : rojo; ctx.strokeStyle = K.tinta; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(px - 30, py - 40, 60, 80, 22); ctx.fill(); ctx.stroke();
    ctx.fillStyle = K.tinta; ctx.fillRect(px - 12, py - 52, 24, 14); if (esResp) glow(px, py, 70, K.cian, 0.4 + 0.2 * Math.sin(t * 4)); ctx.restore(); }
}

// ---------- hilo: la burbuja ----------
const POS = {
  burbuja: [RX - 40, 850, 54], caja: [RX + 6, 1010, 20], co2: [RX + 270, 930, 48], caliente: [RX + 6, 1010, 34], partida: [RX + 300, 870, 56],
  gota: [800, 640, 30], 'gota-doble': [800, 580, 46], contador: [800, 540, 66], perro: [700, 1040, 22], semilla: [RX + 6, 1010, 10],
  gigante: [60, 520, 80], tanque: [745, 700, 120], respiro: [300, 610, 46],
};
const CONT = {
  co2: (x, y, r) => co2(x, y, r * 0.34), caliente: (x, y, r) => co2(x, y, r * 0.32, 1), partida: (x, y, r) => o2(x, y, r * 0.4),
};
function hilo(S) {
  const a = POS[S.antes] || POS.burbuja, b = POS[S.estado] || POS.burbuja, u = S.u, t = S.t;
  const x = lerp(a[0], b[0], u), y = lerp(a[1], b[1], u) + Math.sin(t * 1.6) * 6, r = lerp(a[2], b[2], u);
  const col = (e) => (e === 'caliente' ? K.naranja : e === 'tanque' ? K.oro : K.cian);
  const dentro = (e) => CONT[e] || ((xx, yy, rr) => (rr > 14 ? o2(xx, yy, rr * 0.36) : null));
  if (S.antes !== S.estado && u < 1) burbuja(x, y, r, { col: col(S.antes), alfa: 1 - u, dentro: dentro(S.antes) });
  burbuja(x, y, r, { col: col(S.estado), alfa: S.antes !== S.estado ? u : 1, dentro: dentro(S.estado) });
}

// ---------- escena base: rover + caja + testigo ----------
function base(S, o = {}) {
  contactShadow(RX, SUELO, 300 * RS, 0.35);
  rover(S.t, { x: RX, y: RY, s: RS, piel: 'stick', avance: o.avance || 0, brazo: o.brazo || 0, mirar: o.mirar || 0 });
  caja(RX + 28, 1045, 0.8, o.calor || 0);
  if (o.testigo !== false) testigo(S.t, o.tx || 850, o.testigo || {});
}
const P = {
  L01: { cap: 'bottom', hero: CAPB, cam: camB(), draw: (S) => base(S, { testigo: { look: [-0.6, -0.5] } }) },
  L02: { cap: 'top', hero: CAPT, cam: camT(540, 1.02), draw: (S) => { base(S, { testigo: { mood: 'determined', arms: { L: [-10, 12], R: [95, 10] }, look: [1, -0.2] } });
    const e = ease(seg(S.lt, 0.3, 0.8)); frasco(150, 1200, 200 * e, 0); ctx.save(); ctx.globalAlpha = e; ctx.strokeStyle = K.blanco; ctx.lineWidth = 8; ctx.setLineDash([16, 12]); ctx.strokeRect(640, 640, 140, 140); ctx.setLineDash([]); ctx.restore(); } },
  L03: { cap: 'bottom', hero: CAPB, cam: camB(RX + 100, 1.45), draw: (S) => { base(S, { testigo: { look: [-1, 0] } }); const e = ease(seg(S.t, S.kw, S.kw + 0.5)); tostadora(RX + 330, 1045 - 30 * (1 - e), 0.8 * e, seg(S.t, S.kw + 0.4, S.kw + 0.8)); } },
  L04: { cap: 'top', hero: CAPT, cam: camT(560, 1.15), draw: (S) => { base(S, { mirar: 1 });
    for (let i = 0; i < 6; i++) { const ph = (S.t * 0.35 + i / 6) % 1; co2(1000 - ph * 520, 860 + Math.sin(i * 2 + S.t) * 60 + i * 18, 12 + rnd(i) * 6); } } },
  L05: { cap: 'bottom', hero: CAPB, cam: camB(RX + 60, 1.3), draw: (S) => { const c = ease(seg(S.t, S.kw, S.kw + 1)); base(S, { calor: c, testigo: { mood: 'worried', lean: -6, arms: { L: [60, 90], R: [60, 90] } } });
    barra(RX + 300, 1200, 56, 380, c * 0.98, K.rojo); } },
  L06: { cap: 'top', hero: CAPT, cam: camT(560, 1.15), draw: (S) => { base(S, { calor: 0.5 * (1 - seg(S.lt, 0, 1)) });
    const u = seg(S.t, S.kw, S.kw + 1.2); for (let i = 0; i < 3; i++) { const ph = clamp(u * 1.3 - i * 0.15); ctx.save(); ctx.globalAlpha = 1 - ph; atomo(RX + 150 + ph * (300 + i * 60), 990 - ph * 240 - i * 40, 16, K.gris); atomo(RX + 176 + ph * (300 + i * 60), 990 - ph * 240 - i * 40, 13, K.rojo); ctx.restore(); } } },
  L07: { cap: 'bottom', hero: CAPB, cam: camB(), draw: (S) => { base(S, { tx: 960, testigo: { look: [-1, -0.6] } }); reloj(640, 520, 110, ease(seg(S.lt, 0.2, S.d - 0.2))); frasco(800, 820, 240, 0.12 * ease(seg(S.lt, 0.3, S.d))); } },
  L08: { cap: 'top', hero: CAPT, cam: camT(), draw: (S) => { base(S, { tx: 960 }); const e = ease(seg(S.t, S.kw, S.kw + 0.9)); barra(610, 1180, 110, 260, 0.5, 'rgba(255,246,222,0.25)', true); barra(770, 1180, 110, 520, e, K.cian); } },
  L09: { cap: 'bottom', hero: CAPB, cam: camB(), draw: (S) => { base(S, { tx: 960, testigo: { mood: 'happy' } }); const u = seg(S.lt, 0.2, S.d - 0.1);
    for (let k = 0; k < 16; k++) { const on = u * 16 > k; ctx.beginPath(); ctx.arc(570 + (k % 8) * 52, 330 + Math.floor(k / 8) * 56, 17, 0, TAU); ctx.fillStyle = on ? K.oro : 'rgba(255,246,222,0.2)'; ctx.fill(); }
    frasco(800, 820, 240, 0.12 + 0.6 * ease(u)); } },
  L10: { cap: 'top', hero: CAPT, cam: camT(600), draw: (S) => { base(S, { testigo: false }); const e = ease(seg(S.lt, 0, 0.6)); perro(S.t, 820, SUELO, 1.35 * e, 1); reloj(820, 640, 95, 0.999 * ease(seg(S.t, S.kw, S.end - 0.3))); } },
  L11: { cap: 'bottom', hero: CAPB, cam: camB(), draw: (S) => { base(S, { testigo: false }); perro(S.t, 930, SUELO, 0.9, 0.3);
    const inc = lerp(0, -0.3, ease(seg(S.lt, 0.3, 1.4))); balanza(700, 1000, 0.9, inc); ctx.save(); ctx.translate(700, 1000 - 230 * 0.9); ctx.rotate(inc); ctx.translate(-180 * 0.9, 85 * 0.9); ctx.rotate(-inc);
    ctx.fillStyle = K.tinta; ctx.beginPath(); ctx.roundRect(-60, -70, 120, 60, 10); ctx.fill(); for (const wx of [-40, 0, 40]) { ctx.beginPath(); ctx.arc(wx, -8, 16, 0, TAU); ctx.fill(); } ctx.restore(); } },
  L12: { cap: 'top', hero: CAPT, cam: camT(RX + 80, 1.55), draw: (S) => { base(S, { testigo: false });
    const e = ease(seg(S.t, S.kw, S.kw + 0.7)); ctx.save(); ctx.globalAlpha = e; ctx.strokeStyle = K.cian; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
    for (let g = 0; g < 9; g++) { ctx.beginPath(); ctx.moveTo(RX - 230 + g * 64, 880); ctx.lineTo(RX - 230 + g * 64, 1180); ctx.stroke(); ctx.beginPath(); ctx.moveTo(RX - 250, 890 + g * 36); ctx.lineTo(RX + 290, 890 + g * 36); ctx.stroke(); } ctx.restore(); } },
  L13: { cap: 'bottom', hero: CAPB, cam: [520, 1020, 0.72], draw: (S) => { const e = ease(seg(S.t, S.kw - 0.2, S.kw + 1.2)); ctx.save(); ctx.translate(0, (1 - e) * 600); planta(S.t, 150, SUELO, 1.05, 0); ctx.restore(); base(S, { tx: 1000 }); } },
  L14: { cap: 'top', hero: CAPT, cam: [540, 860, 0.72], draw: (S) => { planta(S.t, 150, SUELO, 1.05, 1); base(S, { testigo: false });
    for (let k = 0; k < 4; k++) { const x = 1240 - ease(seg(S.t, S.kw - 0.6 + k * 0.15, S.kw + 1.2 + k * 0.15)) * (430 - k * 70); testigo(S.t, x, { h: 260, dir: -1, walk: S.t * 6 + k }); } } },
  L15: { cap: 'bottom', hero: CAPB, cam: [600, 1000, 0.72], draw: (S) => { planta(S.t, 260, SUELO, 1.05, 1); const f = ease(seg(S.t, S.kw, S.kw + 1.5)); cohete(S.t, { x: 860, y: SUELO, s: 0.95, piel: 'stick', fuego: 0, humo: 0 });
    for (let k = 0; k < 4; k++) testigo(S.t, 560 + k * 70, { h: 220, dir: 1, look: [1, -0.6] }); ctx.save(); ctx.globalAlpha = f; glow(745, 700, 320, K.oro, 0.35); ctx.restore(); } },
  L16: { cap: 'top', hero: CAPT, cam: camT(540, 1), draw: (S) => { for (let k = 0; k < 4; k++) testigo(S.t, 120 + k * 80, { h: 240, dir: 1, mood: 'happy' }); tanques(500, 800, 25, K.naranja, ease(seg(S.t, S.at + 0.3, S.kw + 0.8)), S.t); } },
  L17: { cap: 'top', hero: CAPT, cam: camT(540, 1.02), draw: (S) => base(S, { testigo: { mood: 'happy', look: [-0.6, -0.5] } }) },
  L18: { cap: 'bottom', hero: CAPB, cam: camB(), draw: (S) => base(S, { testigo: { look: [-0.6, -0.5] } }) },
};
export default { piel: 'stick', fx: { grain: 0.09, tint: true, vignette: 0.3 }, fondo: (S) => { ctx.fillStyle = '#171B36'; ctx.fillRect(-1500, -2000, 4000, 2200); ctx.fillStyle = '#4E2418'; ctx.fillRect(-1500, 1500, 4000, 2000); fondoMarte(S.t, { piel: 'stick' }); }, planos: P, hilo };
