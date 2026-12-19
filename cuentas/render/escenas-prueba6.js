// escenas-prueba6.js — MÓDULO DE PRUEBA del motor v6 (6a + 6b). No es un video: ejercita tipos de plano, escenarios con capas horneadas, cortes y los errores nombrados;
// 6b añade el MUESTRARIO: luz (haces, foco, resplandor/atardecer), materiales (piedra, vidrio, agua, metal, semitono) y verbos del dato físico (pesa, sella, cae, pasos).
//   ?romper=monumental4|l01|costura|seguidos|sincorte|antidestello|mundocolor|alterna|costuracap  fuerza cada error [v6/…] para comprobar que lanza (lo lee este módulo, no el motor).
import { ctx, TAU, clamp } from './core/lib.js';
import { crearHilo } from './core/hilo.js';
import { glow } from './core/fx.js';
import { piedra, vidrio, agua, metal, semitono } from './core/materia.js';
import { pesa, sella, cae, pasos } from './core/dato-fisico.js';

const SUELO = 1500, ROMPER = new URLSearchParams(location.search).get('romper') || '', ease = (u) => u * u * (3 - 2 * u), seg = (t, a, b) => clamp((t - a) / (b - a));
const grad = (y0, y1, a, b, x = -1500, w = 4000) => { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); ctx.fillStyle = g; ctx.fillRect(x, y0, w, y1 - y0); };
const colinas = (c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-1500, SUELO); ctx.lineTo(-1500, 1060); for (let x = -1500; x <= 2500; x += 100) ctx.lineTo(x, 1060 - 70 * Math.sin(x * 0.0021) - 40 * Math.sin(x * 0.0047)); ctx.lineTo(2500, SUELO); ctx.fill(); };
const pino = (x, y, s, col) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#5B4636'; ctx.fillRect(-14, -70, 28, 70); ctx.fillStyle = col; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(0, -330 + i * 70); ctx.lineTo(-110 + i * 14, -110 - (2 - i) * 50); ctx.lineTo(110 - i * 14, -110 - (2 - i) * 50); ctx.fill(); } ctx.restore(); };
const nube = (x, y, r, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x - r * 0.9, y + r * 0.2, r * 0.7, 0, TAU); ctx.arc(x - r * 0.1, y - r * 0.25, r, 0, TAU); ctx.arc(x + r * 0.9, y + r * 0.2, r * 0.7, 0, TAU); ctx.fill(); };
const caja = (w, col, a = 1) => { ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = col; ctx.strokeStyle = '#1C1C22'; ctx.lineWidth = 8; ctx.beginPath(); ctx.roundRect(w.x, w.y, w.w, w.h, 36); ctx.fill(); ctx.stroke(); ctx.restore(); };

// ---------- escenarios ----------
const E1 = { vista: 'frontal', tono: { dom: '#9FB3C8', acento: '#F6C945', clave: 'clara' },
  capas: [
    { d: 0, caja: [-1500, -2000, 4000, 3500], escala: 0.25, dibujar: () => grad(-2000, SUELO, '#9FB3C8', '#C9D3DC') },
    { d: 0.3, caja: [-1500, 900, 4000, 650], escala: 0.5, horno: true, bruma: '#C9D3DC', dibujar: () => colinas('#8FA79B') },
    { d: 0.6, caja: [-1500, 900, 4000, 650], escala: 0.5, bruma: '#C9D3DC', dibujar: () => { for (let i = -6; i < 14; i++) pino(i * 190 + ((i * 37) % 60), SUELO - 150 + ((i * 53) % 40), 0.42, '#4E7A63'); } },
    { d: 1, caja: [-1500, SUELO - 90, 4000, 1000], escala: 1, dibujar: () => grad(SUELO - 90, SUELO + 900, '#85B06A', '#5E9150') },
    { d: 1.2, caja: [-400, 1900, 1800, 400], escala: 1, blur: 6, dibujar: () => { ctx.fillStyle = '#8D95A0'; for (const [x, y, r] of [[120, 2020, 54], [980, 1995, 66]]) { ctx.beginPath(); ctx.ellipse(x, y, r * 1.4, r, 0, 0, TAU); ctx.fill(); } } },
  ],
  luz: [{ tipo: 'resplandor', x: 930, y: 120, r: 560, col: '#FFD27A', a: 0.42 }, { tipo: 'haces', x: 930, y: 120, ang: 1.95, n: 5, abre: 0.75, largo: 2300, col: '#FFF1C4', a: 0.2 }],
  vivo: (S) => { const d = Math.sin(TAU * S.t / S.cic(12)); nube(180 + 30 * d, 330, 110, '#B7C3D1'); nube(820 - 30 * d, 230, 130, '#7E8EA3'); } };
const E2 = { vista: 'frontal', tono: { dom: ROMPER === 'antidestello' ? '#06080C' : '#6F7E99', acento: '#F6C945', clave: 'media' },
  capas: [
    { d: 0, caja: [-1500, -2000, 4000, 3500], escala: 0.25, dibujar: () => grad(-2000, SUELO, '#6F7E99', '#A4AFC0') },
    { d: 0.5, caja: [-1500, 900, 4000, 650], escala: 0.5, dibujar: () => colinas('#5E7487') },
    { d: 1, caja: [-1500, SUELO - 90, 4000, 1000], escala: 1, dibujar: () => grad(SUELO - 90, SUELO + 900, '#6C8F5D', '#4A7048') },
  ], luz: [{ tipo: 'resplandor', x: 160, y: 1010, r: 900, col: '#FF8A4C', a: 0.5, banda: { y: 1040, h: 160, col: '#FFB36B', a: 0.3 } }, { tipo: 'foco', x: 810, y: 150, y1: 1480, r: 560, col: '#FFE9A8', a: 0.34, oscuro: 0.4 }],
  vivo: (S) => { nube(900, 300, 170, '#52607A'); } };
const E3 = { vista: 'cenital', tono: { dom: '#7FA35A', acento: '#F6C945', clave: 'clara' }, luz: [{ tipo: 'haces', x: -200, y: -300, ang: 0.95, n: 4, abre: 0.5, largo: 2800, col: '#FFF1C4', a: 0.16 }],
  capas: [{ d: 1, caja: [-1500, -1500, 4000, 4000], escala: 0.5, dibujar: () => { grad(-1500, 2500, '#7FA35A', '#6C9150'); ctx.strokeStyle = 'rgba(30,60,20,0.25)'; ctx.lineWidth = 6; for (let i = 0; i < 60; i++) { ctx.beginPath(); ctx.moveTo(-1500 + i * 70, -1500); ctx.lineTo(-1500 + i * 70 + 90, 2500); ctx.stroke(); } } }],
  vivo: (S) => { for (let i = 0; i < 5; i++) { ctx.fillStyle = 'rgba(40,30,20,0.55)'; ctx.beginPath(); ctx.arc(560 + i * 70, 800 + ((i * 53) % 90), 30, 0, TAU); ctx.fill(); } } };

// ---------- hilo ----------
const dibHilo = (x, y, r, S, o) => { if (o.alfa <= 0) return; ctx.save(); ctx.globalAlpha *= o.alfa; glow(x, y, r * 3, '#F6C945', 0.5); ctx.fillStyle = '#F6C945'; ctx.strokeStyle = '#1C1C22'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore(); };
const hilo = crearHilo({ bend: 0.2, deriva: { amp: 5, per: 3.8 }, v5: { suelo: SUELO }, estados: { pt: { p: [700, 950], r: 40, dibujo: dibHilo }, pt2: { p: [740, 860], r: 58, dibujo: dibHilo } } });   // 6d: segundo estado para medir el cambio en la clave

// ---------- planos ----------
const DW = { x: 560, y: 700, w: 290, h: 600 }, caja1 = (S) => caja(DW, '#FFF6DE', ease(seg(S.t, S.at, S.at + 0.4)));
const DATO = { x: 560, y: 780, w: 380, h: 700 }, MON = { x: 560, y: 450, w: 500, h: 1050 }, CEN = { x: 380, y: 700, w: 520, h: 900 };
const rr = (b, r = 36) => () => { ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, r); }, cb = (b) => [b.x, b.y, b.w, b.h], fade = (S) => ease(seg(S.t, S.at, S.at + 0.4));
const blob = (b) => () => { ctx.beginPath(); ctx.moveTo(b.x + b.w * 0.1, b.y + b.h); ctx.bezierCurveTo(b.x - b.w * 0.05, b.y + b.h * 0.55, b.x + b.w * 0.02, b.y + b.h * 0.1, b.x + b.w * 0.45, b.y); ctx.bezierCurveTo(b.x + b.w * 0.9, b.y + b.h * 0.05, b.x + b.w * 1.05, b.y + b.h * 0.6, b.x + b.w * 0.92, b.y + b.h); ctx.closePath(); };
const circ = (b) => () => { ctx.beginPath(); ctx.arc(b.x + b.w / 2, b.y + b.h / 2, Math.min(b.w, b.h) / 2, 0, TAU); };
// muestrario: cada plano de datos enseña un material o un verbo
const D = {
  frasco: (S) => { ctx.save(); ctx.globalAlpha *= fade(S); agua(rr({ x: DW.x + 10, y: DW.y + 250, w: DW.w - 20, h: DW.h - 260 }, 24), [DW.x, DW.y + 250, DW.w, DW.h - 260], {}, S); vidrio(rr(DW), cb(DW), { col: '#CFEAF2', a: 0.45 }, S); ctx.restore(); },
  lingote: (S) => { ctx.save(); ctx.globalAlpha *= fade(S); const b = { x: DW.x, y: DW.y + 160, w: DW.w, h: 280 }; metal(rr(b, 30), cb(b), { col: '#E2B23C' }); ctx.restore(); },
  roca: (S) => piedra(blob(MON), cb(MON), { col: '#8A8378', semilla: 3, horno: 'roca' }),
  petri: (S) => { agua(circ(CEN), cb(CEN), {}, S); vidrio(circ(CEN), cb(CEN), { col: '#DDF3F7', a: 0.3 }, S); sella(S, CEN, { glifo: 'check' }); },
  tablero: (S) => { semitono(rr(CEN, 40), cb(CEN), { horno: 'tablero' }); pasos(S, { x: CEN.x + 40, y: CEN.y + 60, w: CEN.w - 80, h: CEN.h - 120 }, { n: 4 }); },
};
const P = {
  L01: { cap: 'bottom', escenario: 'E1', tipo: 'general', datoW: DW, datoD: caja1 },
  L02: { cap: 'top', escenario: 'E1', tipo: 'general', datoW: DW, datoD: D.frasco },
  L03: { cap: 'bottom', escenario: 'E1', tipo: 'dato', datoW: DATO, entra: 'crece', datoD: (S) => pesa(S, DATO, { valor: 0.85 }) },
  L04: { cap: 'top', escenario: 'E2', tipo: 'monumental', corte: 'color', datoW: MON, entra: 'cae', datoD: D.roca },
  L05: { cap: 'bottom', escenario: 'E2', tipo: 'general', datoW: DW, entra: 'funde', datoD: (S) => cae(S, DW, { n: 14, forma: 'billete' }) },
  L06: { cap: 'top', escenario: 'E3', tipo: 'sin-heroe', corte: 'ancla', datoW: CEN, entra: 'sella', datoD: D.petri },
  L07: { cap: 'bottom', escenario: 'E3', tipo: 'sin-heroe', datoW: CEN, datoD: D.tablero },
  L08: { cap: 'top', escenario: 'E1', tipo: 'general', corte: 'ancla', datoW: DW, datoD: D.lingote },
  L09: { cap: 'bottom', escenario: 'E1', tipo: 'general', datoW: DW, datoD: (S) => cae(S, DW, { n: 10, forma: 'moneda' }) },
  L10: { cap: 'bottom', escenario: 'E1', tipo: 'general', datoW: DW, datoD: caja1 },
};
// variantes rotas (cada una debe lanzar SU error)
if (ROMPER === 'monumental4') Object.assign(P.L03, { tipo: 'monumental', datoW: MON });
if (ROMPER === 'l01') Object.assign(P.L01, { tipo: 'monumental', datoW: MON });
if (ROMPER === 'mundocolor') E1.tono.dom = '#C8402F';   // el dom declarado no se parece al color real del escenario → [v6/mundo-color] (lo lanza hoja.mjs, no el arranque)
if (ROMPER === 'alterna') Object.assign(P.L04, { cap: 'bottom' });        // segunda repetición de zona → [v6/alterna]
if (ROMPER === 'costuracap') Object.assign(P.L10, { cap: 'top' });       // última ≠ primera zona → [v6/costura-cap]
if (ROMPER === 'costura') Object.assign(P.L10, { escenario: 'E2', corte: 'ancla' });
if (ROMPER === 'seguidos') Object.assign(P.L05, { escenario: 'E1', corte: 'ancla' });
if (ROMPER === 'sincorte') delete P.L08.corte;
export default { piel: 'stick', fx: { grain: 0.07, tint: true, vignette: 0.26 },
  mundo: { v: 6, suelo: SUELO, heroe: { piel: 'stick', x: 300, h: 680, dir: 1 }, escenarios: { E1, E2, E3 }, grade: { top: ['#DCE6F2', 0.08], bottom: ['#F2E6C8', 0.06] } }, hilo, planos: P };
