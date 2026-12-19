// escenas-manana.js — Inside Out · cuerpo-órgano: TU COLUMNA (humano rayos X + columna esquemática). MUNDO v5: dormitorio azul noche con ventana cuya luz
// pasa de mañana a tarde y a noche (fundido ≥ 0,9 s por plano, S.p.tod / S.prev.tod). Héroe a la izquierda (tercio); el dato (columna con discos cian
// que se aplastan y se recuperan con ease) y los props, en la columna derecha x 560–880. Sin texto en escena.
import { ctx, TAU, clamp, lerp } from './core/lib.js';
import { crearHilo } from './core/hilo.js';
import { glow, floorDepth } from './core/fx.js';
import { paralaje } from './paralaje.js';

const K = { tinta: '#0A1A24', crema: '#F4EFD8', cian: '#4FD1E8', oro: '#FFD43B', gris: '#9AA0A8', navy: '#0B2238', manta: '#2F5D8A', almohada: '#DCE8F2' };
const SUELO = 1480, ease = (u) => u * u * (3 - 2 * u), seg = (t, a, b) => clamp((t - a) / (b - a));
const esc = (x, y, k, fn) => { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); fn(); ctx.restore(); };

// ---------- piezas ----------
function gotaForma(x, y, r) { ctx.beginPath(); ctx.moveTo(x, y - r * 1.5); ctx.quadraticCurveTo(x + r * 1.1, y + r * 0.1, x, y + r); ctx.quadraticCurveTo(x - r * 1.1, y + r * 0.1, x, y - r * 1.5); ctx.closePath(); }
function gota(x, y, r, alfa = 1) { if (alfa <= 0) return; ctx.save(); ctx.globalAlpha *= alfa; gotaForma(x, y, r); ctx.fillStyle = K.cian; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = K.tinta; ctx.stroke(); ctx.restore(); }
function columna(x, y, disco, { vib = 0, alfa = 1 } = {}) {   // 5 vértebras con 4 discos (alto de disco = `disco`); centrada en (x, y)
  if (alfa <= 0) return; const vh = 36, vw = 150, H = 5 * vh + 4 * disco; ctx.save(); ctx.globalAlpha *= alfa; let yy = y - H / 2;
  for (let i = 0; i < 5; i++) { const dx = Math.sin(i * 0.9) * 8;
    ctx.fillStyle = K.crema; ctx.strokeStyle = K.tinta; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(x - vw / 2 + dx, yy, vw, vh, 10); ctx.fill(); ctx.stroke(); yy += vh;
    if (i < 4) { ctx.fillStyle = K.cian; ctx.beginPath(); ctx.roundRect(x - vw / 2 + 10 + dx, yy, vw - 20, disco, 6); ctx.fill(); ctx.lineWidth = 4; ctx.stroke(); yy += disco; } }
  ctx.restore();
}
const DISCO_LLENO = 24, DISCO_PLANO = 8, DISCO_FLOTA = 34;
const HX = 690, HY = 1040;
// el estado del hilo se dibuja con el S del plano ACTUAL (también como «antes» durante el cruce): el tween cuelga del kw donde ese estado ENTRÓ, no del kw del plano
const kwDe = (S, n) => { let p = S.p; if (p.hilo !== n && p.prev && p.prev.hilo === n) p = p.prev; while (p.prev && p.prev.hilo === n) p = p.prev; return p.kw; };
const tween = (S, n, a, b, dur = 1.0) => { const k = kwDe(S, n); return lerp(a, b, ease(seg(S.t, k, k + dur))); };
const col = (n, a, b) => ({ p: [HX, HY], r: 100, dibujo: (x, y, r, S, o) => columna(x, y, tween(S, n, a, b), { alfa: o.alfa }) });
const hilo = crearHilo({ bend: 0.2, deriva: { amp: 4, per: 3.8 }, v5: { suelo: SUELO }, estados: {
  gota: { p: [HX, HY], r: 36, dibujo: (x, y, r, S, o) => { if (o.alfa <= 0) return; ctx.save(); ctx.globalAlpha *= o.alfa; glow(x, y, r * 3, K.cian, 0.5); gota(x, y, r, 1); ctx.restore(); } },
  llena: col('llena', DISCO_LLENO, DISCO_LLENO),
  aplastada: col('aplastada', DISCO_LLENO, DISCO_PLANO),
  goteo: { p: [HX, HY], r: 100, dibujo: (x, y, r, S, o) => { columna(x, y, DISCO_PLANO, { alfa: o.alfa }); if (o.alfa <= 0) return; for (let i = 0; i < 6; i++) { const ph = ((S.t - kwDe(S, 'goteo')) * 0.7 + i / 6 + 8) % 1, lado = i % 2 ? 1 : -1; ctx.save(); ctx.globalAlpha *= o.alfa * Math.sin(ph * Math.PI); gota(x + lado * (60 + ph * 70), y - 70 + (i % 3) * 52 + ph * 30, 11); ctx.restore(); } } },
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
const P = {
  L01: { cap: 'bottom', tod: 0 },
  L02: { cap: 'top', tod: 0, props: (S) => gota(700, 760, 22, ease(seg(S.t, S.kw, S.kw + 0.5)) * 0.0) },
  L03: { cap: 'bottom', tod: 0, props: (S) => personitas(600, 700, S, S.kw) },
  L04: { cap: 'top', tod: 1, props: (S) => soles(600, 780, 1, S, S.at + 0.2) },
  L05: { cap: 'bottom', tod: 1, props: (S) => hueso(720, 1330, 0.8, S) },
  L06: { cap: 'top', tod: 1, props: (S) => hueso(720, 1330, 0.8, S) },
  L07: { cap: 'bottom', tod: 1, props: (S) => { for (let i = 0; i < 3; i++) gota(620 + i * 100, 1330 - 18 * Math.sin(S.t * 2 + i), 22); } },
  L08: { cap: 'top', tod: 1, props: (S) => flechasPeso(720, 720, S, 3) },
  L09: { cap: 'bottom', tod: 1, props: (S) => reloj(720, 1330, 64, ease(seg(S.t, S.kw, S.end)) * TAU) },
  L10: { cap: 'top', tod: 1, props: (S) => flechasPeso(720, 700, S, 3) },
  L11: { cap: 'bottom', tod: 1, props: (S) => flotantes(720, 1300, S) },
  L12: { cap: 'top', tod: 1, props: (S) => { flotantes(720, 1300, S); soles(610, 780, 2, S, S.kw - 1.4); } },
  L13: { cap: 'top', tod: 2, props: (S) => cama(720, 1330) },
  L14: { cap: 'bottom', tod: 2, props: (S) => cama(720, 1330) },
  L15: { cap: 'top', tod: 0, props: (S) => gota(720, 760, 0, 1) },
  L16: { cap: 'bottom', tod: 0 },
};

// ---------- mundo: dormitorio azul noche; la luz de la ventana cambia con S.p.tod (0 mañana, 1 tarde, 2 noche) ----------
const LUZ = [['#BFE9FF', 0.16, [0.42, 0.58, 0.66]], ['#B79BFF', 0.14, [0.5, 0.38, 0.72]], ['#7B8CFF', 0.12, [0.2, 0.24, 0.5]]];
const todAt = (S) => { const a = S.p.tod ?? 0, b = S.prev ? (S.prev.tod ?? 0) : a, u = a === b ? 1 : ease(seg(S.t, S.at, S.at + 1.0)); return { a, b, u }; };
const mezcla = (S, f) => { const { a, b, u } = todAt(S); return lerp(f(b), f(a), u); };
const fondo = (S) => {
  const g = ctx.createLinearGradient(0, -600, 0, SUELO); g.addColorStop(0, '#071A26'); g.addColorStop(1, '#10394B'); ctx.fillStyle = g; ctx.fillRect(-1500, -2000, 4000, SUELO + 2000);
  paralaje(S, 0.3, () => { ctx.fillStyle = 'rgba(79,209,232,0.06)'; for (let i = 0; i < 8; i++) ctx.fillRect(-300 + i * 230, 120, 170, 900); }, { bruma: '#1F5A6C' });
  paralaje(S, 0.85, () => {   // ventana: el cielo cambia de color con el momento del día
    ctx.fillStyle = '#0D2B3B'; ctx.strokeStyle = K.tinta; ctx.lineWidth = 7; ctx.beginPath(); ctx.roundRect(590, 250, 310, 440, 12); ctx.fill(); ctx.stroke();
    const c = (i) => Math.round(mezcla(S, (k) => LUZ[k][2][i]) * 255); ctx.fillStyle = `rgb(${c(0)},${c(1)},${c(2)})`; ctx.fillRect(612, 272, 266, 396); ctx.strokeStyle = '#0D2B3B'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(745, 272); ctx.lineTo(745, 668); ctx.moveTo(612, 470); ctx.lineTo(878, 470); ctx.stroke(); });
  floorDepth(SUELO - 100, '#08202F', '#16445C', '#1F6A86', 9);
  ctx.fillStyle = '#0D2B3B'; ctx.fillRect(-1500, SUELO - 130, 4000, 30);
  const cc = Math.sin(2 * Math.PI * S.t / S.cic(12)), cr = (i) => Math.round(mezcla(S, (k) => parseInt(LUZ[k][0].slice(1 + 2 * i, 3 + 2 * i), 16))), a = mezcla(S, (k) => LUZ[k][1]);
  glow(745, 470, 620, `rgb(${cr(0)},${cr(1)},${cr(2)})`, a * (1 + 0.06 * cc));                                   // luz de la ventana (±6 % con ciclo exacto)
  ctx.save(); ctx.fillStyle = `rgba(${cr(0)},${cr(1)},${cr(2)},${(a * 0.55).toFixed(3)})`; ctx.beginPath(); ctx.moveTo(612, 700); ctx.lineTo(878, 700); ctx.lineTo(1250, 2100); ctx.lineTo(180, 2100); ctx.closePath(); ctx.fill(); ctx.restore();   // charco de luz de la ventana en el piso
  ctx.fillStyle = '#0F3A52'; ctx.beginPath(); ctx.ellipse(330, SUELO + 25, 400, 72, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(79,209,232,0.55)'; ctx.lineWidth = 8; ctx.beginPath(); ctx.ellipse(330, SUELO + 25, 356, 55, 0, 0, TAU); ctx.stroke();   // alfombra bajo el héroe
  glow(HX, SUELO + 80, 320, K.cian, 0.08);
  glow(330, SUELO + 60, 340, K.cian, 0.08);
};
export default { piel: 'insideOut', fx: { grain: 0.06, tint: true, vignette: 0.24 },
  mundo: { v: 5, suelo: SUELO, fondo, heroe: { piel: 'insideOut', x: 300, s: 0.98, dir: 1 } }, hilo, planos: P };
