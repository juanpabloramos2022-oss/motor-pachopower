// escenas-puntociego5.js — Inside Out · cuerpo-órgano: TU OJO (esquema) + humano rayos X como testigo. MUNDO v5 (tanda 5): mismo guion que
// escenas-puntociego.js. Héroe grande a la izquierda (tercio), el dato (tarjeta de Mariotte, ojo, paisaje) en la columna derecha x 560–870
// con el nervio corto: nada invade el riel de la plataforma (x>905) ni el subtítulo. Laboratorio con capas (paralaje + bruma). Sin texto en escena.
import { ctx, TAU, clamp, lerp } from './core/lib.js';
import { crearHilo } from './core/hilo.js';
import { glow, floorDepth } from './core/fx.js';
import { paralaje } from './paralaje.js';

const K = { fondo: '#0A2230', suelo: '#12243A', tinta: '#1A1A1E', crema: '#F4F1EA', cian: '#4FD1E8', oro: '#FFD43B', rojo: '#D62839', rosa: '#E57A8A', verde: '#5BAE6A', azul: '#3A7BD5', gris: '#9AA0A8', navy: '#0B2238' };
const SUELO = 1250, ease = (u) => u * u * (3 - 2 * u), seg = (t, a, b) => clamp((t - a) / (b - a));
const esc = (x, y, k, fn) => { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); fn(); ctx.restore(); };
const EX = 670, EY = 900, ER = 100;                         // ojo esquema (centro, radio) — chico y en la columna derecha
const DISCO = [EX + ER * Math.cos(0.35), EY + ER * Math.sin(0.35)], PUNTO = [769, 658];
const datoOjo = { x: EX - ER - 8, y: EY - ER - 8, w: 2 * ER + 16 + 76, h: 2 * ER + 16 };   // caja mundo del ojo con su nervio corto
const vis = (S, k) => (S.p[k] ? (S.prev && S.prev[k] ? 1 : ease(seg(S.t, S.at, S.at + 0.35))) : (S.prev && S.prev[k] ? 1 - ease(seg(S.t, S.at, S.at + 0.35)) : 0));   // aparece/desaparece sin corte dentro de un `fijo`

// ---------- piezas ----------
function tarjeta() {      // tarjeta de Mariotte: cruz a la izquierda, punto (el hilo) a la derecha
  esc(560, 580, 0.87, () => { ctx.save(); ctx.fillStyle = K.crema; ctx.strokeStyle = K.tinta; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(0, 0, 330, 180, 14); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(50, 70); ctx.lineTo(90, 110); ctx.moveTo(90, 70); ctx.lineTo(50, 110); ctx.stroke(); ctx.restore(); });
}
function ojo({ luz = 0, nombre = true, alfa = 1, x = EX, y = EY, r = ER } = {}) {
  ctx.save(); ctx.globalAlpha *= alfa; ctx.translate(x, y); const k = r / ER; ctx.scale(k, k); ctx.translate(-EX, -EY);
  ctx.fillStyle = K.crema; ctx.strokeStyle = K.tinta; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(EX, EY, ER, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = K.rojo; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(EX, EY, ER - 12, -1.0, 1.1); ctx.stroke();                              // retina
  ctx.fillStyle = K.azul; ctx.beginPath(); ctx.ellipse(EX - ER + 5, EY, 22, 46, 0, 0, TAU); ctx.fill(); ctx.stroke();                          // iris/lente al frente
  ctx.fillStyle = K.tinta; ctx.beginPath(); ctx.ellipse(EX - ER + 5, EY, 9, 18, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = K.crema; ctx.lineWidth = 26; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(DISCO[0], DISCO[1]); ctx.lineTo(DISCO[0] + 66, DISCO[1] + 24); ctx.stroke();   // nervio óptico CORTO
  ctx.strokeStyle = K.tinta; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(DISCO[0] - 6, DISCO[1] - 16); ctx.lineTo(DISCO[0] + 66, DISCO[1] + 14); ctx.moveTo(DISCO[0] - 10, DISCO[1] + 16); ctx.lineTo(DISCO[0] + 60, DISCO[1] + 38); ctx.stroke();
  if (nombre) { ctx.fillStyle = K.oro; ctx.beginPath(); ctx.arc(DISCO[0], DISCO[1], 14, 0, TAU); ctx.fill(); ctx.strokeStyle = K.tinta; ctx.lineWidth = 4; ctx.stroke(); }          // disco óptico marcado
  if (luz > 0) { ctx.globalAlpha *= luz; ctx.strokeStyle = K.oro; ctx.lineWidth = 6; ctx.setLineDash([16, 12]); ctx.beginPath(); ctx.moveTo(PUNTO[0] - 20, PUNTO[1] + 14); ctx.lineTo(EX - ER, EY); ctx.lineTo(DISCO[0] - 16, DISCO[1] - 4); ctx.stroke(); ctx.setLineDash([]); }
  ctx.restore();
}
function paisaje(hueco = 0, rellena = 0) {   // cuadro del mundo con el agujero que NO ves
  esc(560, 570, 0.8, () => { ctx.save(); ctx.fillStyle = '#BFE3F2'; ctx.strokeStyle = K.tinta; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(0, 0, 360, 230, 14); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.roundRect(3, 3, 354, 224, 12); ctx.clip(); ctx.fillStyle = K.verde; ctx.beginPath(); ctx.moveTo(0, 230); ctx.lineTo(0, 150); ctx.quadraticCurveTo(110, 90, 200, 150); ctx.quadraticCurveTo(290, 100, 360, 140); ctx.lineTo(360, 230); ctx.fill();
    ctx.fillStyle = K.oro; ctx.beginPath(); ctx.arc(290, 56, 30, 0, TAU); ctx.fill();
    if (hueco > 0) { ctx.fillStyle = K.tinta; ctx.beginPath(); ctx.arc(180, 120, 62 * ease(hueco), 0, TAU); ctx.fill(); }
    if (rellena > 0) { ctx.save(); ctx.globalAlpha *= ease(rellena); ctx.fillStyle = K.verde; ctx.beginPath(); ctx.arc(180, 120, 66, 0, TAU); ctx.fill(); ctx.restore(); }
    ctx.restore(); ctx.restore(); });
}
function neuronas(S, t0) {   // corteza visual: red de nodos que se encienden
  esc(575, 770, 0.8, () => { const N = [[0, 0], [90, -60], [190, -20], [150, 80], [40, 90], [260, 70], [310, -50]];
    ctx.strokeStyle = K.cian; ctx.lineWidth = 4; [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [2, 5], [5, 6], [3, 5]].forEach(([a, b]) => { ctx.beginPath(); ctx.moveTo(...N[a]); ctx.lineTo(...N[b]); ctx.stroke(); });
    N.forEach(([nx, ny], i) => { const a = ease(seg(S.t, t0 + i * 0.12, t0 + i * 0.12 + 0.4)); glow(nx, ny, 40, K.oro, 0.5 * a); ctx.fillStyle = a > 0.5 ? K.oro : K.navy; ctx.strokeStyle = K.cian; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(nx, ny, 17, 0, TAU); ctx.fill(); ctx.stroke(); }); });
}
function mariotte() {   // silueta de un señor con peluca: el francés (silueta plana, sin texto)
  esc(700, 690, 0.8, () => { ctx.fillStyle = K.navy; ctx.strokeStyle = K.cian; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(0, 0, 80, 100, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-90, 10); ctx.quadraticCurveTo(-110, 150, -60, 190); ctx.lineTo(60, 190); ctx.quadraticCurveTo(110, 150, 90, 10); ctx.stroke();
    ctx.fillStyle = K.crema; ctx.beginPath(); ctx.ellipse(0, 20, 52, 66, 0, 0, TAU); ctx.fill(); });
}

// ---------- hilo: el punto de luz ----------
const dot = (col, r0 = 1) => (x, y, r, S, o) => { if (o.alfa <= 0) return; ctx.save(); ctx.globalAlpha *= o.alfa; glow(x, y, r * 3.2, col, 0.6); ctx.beginPath(); ctx.arc(x, y, r * r0, 0, TAU); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = K.tinta; ctx.stroke(); ctx.restore(); };
const hilo = crearHilo({ bend: 0.22, deriva: { amp: 4, per: 3.6 }, v5: { suelo: SUELO }, estados: {
  punto: { p: PUNTO, r: 24, dibujo: dot(K.oro) },
  luz: { p: [640, 790], r: 26, dibujo: dot(K.oro) },
  disco: { p: DISCO, r: 26, dibujo: (x, y, r, S, o) => { if (o.alfa <= 0) return; ctx.save(); ctx.globalAlpha *= o.alfa * 0.7; ctx.setLineDash([8, 8]); ctx.strokeStyle = K.oro; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.restore(); } },
  nervio: { p: [DISCO[0] + 44, DISCO[1] + 16], r: 22, dibujo: dot('#FFFFFF', 0.8) },
  par: { p: [740, 658], r: 22, dibujo: (x, y, r, S, o) => { dot(K.oro)(x, y, r, S, o); dot(K.cian)(x + 70, y + 8, r * 0.8, S, o); } },
  relleno: { p: DISCO, r: 38, dibujo: (x, y, r, S, o) => { if (o.alfa <= 0) return; ctx.save(); ctx.globalAlpha *= o.alfa; ctx.fillStyle = K.rosa; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.strokeStyle = K.oro; ctx.lineWidth = 3; ctx.setLineDash([4, 8]); ctx.stroke(); ctx.setLineDash([]); ctx.restore(); } },
} });

// ---------- planos: cap = zona de subtítulo (igual que escenas-puntociego.js). `fijo` = lo que no se mueve entre planos seguidos; datoW = caja del dato en mundo ----------
const luzDe = (S) => (S.p.luz === 1 ? 1 : S.p.luz ? ease(seg(S.t, S.kw, S.kw + 0.8)) : 0);
const FIJO_OJO = (S) => { const a = vis(S, 'tarjeta'), b = vis(S, 'pais'); if (a > 0) { ctx.save(); ctx.globalAlpha *= a; tarjeta(); ctx.restore(); }
  if (b > 0) { ctx.save(); ctx.globalAlpha *= b; const q = S.p.pais ? S.p.pais(S) : S.prev.pais(S); paisaje(q.hueco, q.rellena); ctx.restore(); }
  if (S.p.sinOjo !== true) ojo({ nombre: !!S.p.nombre, luz: luzDe(S) }); };
const DT = { x: 552, y: 572, w: 296, h: 170 }, DOJO = datoOjo, DPAIS = { x: 552, y: 560, w: 296, h: 192 };
const U = (a, b) => ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.max(a.x + a.w, b.x + b.w) - Math.min(a.x, b.x), h: Math.max(a.y + a.h, b.y + b.h) - Math.min(a.y, b.y) });
const A = { fijo: 'ojo', fijos: FIJO_OJO, tarjeta: true, datoW: U(DT, DOJO) };
const P = {
  L01: { cap: 'bottom', ...A },
  L02: { cap: 'top', ...A },
  L03: { cap: 'bottom', ...A, luz: 2 },
  L04: { cap: 'top', ...A, luz: 1, nombre: true },
  L05: { cap: 'bottom', fijo: 'ojo', fijos: FIJO_OJO, pais: (S) => ({ hueco: seg(S.t, S.kw, S.kw + 0.6), rellena: 0 }), nombre: true, datoW: U(DPAIS, DOJO) },
  L06: { cap: 'top', fijo: 'ojo', fijos: FIJO_OJO, nombre: true, datoW: DOJO },
  L07: { cap: 'bottom', fijo: 'ojo', fijos: FIJO_OJO, nombre: true, luz: 2, datoW: DOJO },
  L08: { cap: 'top', fijo: 'ojo', fijos: FIJO_OJO, nombre: true, datoW: DOJO },
  L09: { cap: 'bottom', props: () => mariotte(), datoW: { x: 636, y: 610, w: 128, h: 230 } },
  L10: { cap: 'top', props: () => { ojo({ nombre: false, x: 600, y: 900, r: 62 }); ojo({ nombre: false, x: 770, y: 900, r: 62 }); }, datoW: { x: 532, y: 832, w: 300, h: 136 } },
  L11: { cap: 'bottom', fijo: 'ojo2', fijos: FIJO_OJO, pais: () => ({ hueco: 1, rellena: 0 }), nombre: true, datoW: U(DPAIS, DOJO) },
  L12: { cap: 'top', fijo: 'ojo2', fijos: FIJO_OJO, pais: (S) => ({ hueco: 1, rellena: seg(S.t, S.kw, S.kw + 1.2) }), nombre: true, datoW: U(DPAIS, DOJO) },
  L13: { cap: 'bottom', fijo: 'ojo2', fijos: FIJO_OJO, nombre: true, props: (S) => neuronas(S, S.kw), datoW: { x: 558, y: 690, w: 300, h: 260 } },
  L14: { cap: 'top', fijo: 'ojo2', fijos: FIJO_OJO, pais: () => ({ hueco: 0, rellena: 1 }), nombre: true, datoW: U(DPAIS, DOJO) },
  L15: { cap: 'top', ...A },
  L16: { cap: 'bottom', ...A },
};
// vis() necesita saber, en el plano que sale, qué cosas tenía: el plano anterior declara `pais`/`tarjeta` en P (S.prev.pais / S.prev.tarjeta)

// ---------- mundo: laboratorio azul noche con profundidad ----------
const fondo = (S) => {
  const g = ctx.createLinearGradient(0, -600, 0, SUELO); g.addColorStop(0, '#071A26'); g.addColorStop(1, '#10394B'); ctx.fillStyle = g; ctx.fillRect(-1500, -2000, 4000, SUELO + 2000);
  paralaje(S, 0.3, () => { ctx.fillStyle = 'rgba(79,209,232,0.07)'; for (let i = 0; i < 8; i++) ctx.fillRect(-300 + i * 230, 120, 170, 900); }, { bruma: '#1F5A6C' });   // paneles lejanos
  paralaje(S, 0.6, () => { ctx.fillStyle = 'rgba(6,24,34,0.55)'; ctx.fillRect(-300, 880, 2000, 24); ctx.fillRect(-300, 560, 2000, 24);       // estantes con matraces
    for (let i = 0; i < 9; i++) { const x = -200 + i * 210; ctx.beginPath(); ctx.moveTo(x, 880); ctx.lineTo(x + 26, 800); ctx.lineTo(x + 26, 760); ctx.lineTo(x + 54, 760); ctx.lineTo(x + 54, 800); ctx.lineTo(x + 80, 880); ctx.closePath(); ctx.fill(); } }, { bruma: '#1F5A6C' });
  floorDepth(SUELO - 100, '#08202F', '#16445C', '#1F6A86', 9);                                                                    // piso con perspectiva (la unión queda detrás de los pies)
  ctx.fillStyle = '#0D2B3B'; ctx.fillRect(-1500, SUELO - 130, 4000, 30);
  const c = Math.sin(2 * Math.PI * S.t / S.cic(12));                                                                                // luz del lab: ±6 % con ciclo exacto (sin parpadeo)
  glow(780, 420, 560, K.cian, 0.07 * (1 + 0.06 * c));
  glow(EX, SUELO + 90, 300, K.cian, 0.10);                                                                                           // reflejo del dato en el piso (tercio inferior vivo)
  glow(330, SUELO + 60, 340, K.cian, 0.08);
};
export default { piel: 'insideOut', fx: { grain: 0.06, tint: true, vignette: 0.24 },
  mundo: { v: 5, suelo: SUELO, fondo, heroe: { piel: 'insideOut', x: 300, s: 0.98, dir: 1 } }, hilo, planos: P };
