// historia.js — FASE 5 del catálogo: HISTORIA y PLANETA en las dos pieles del canal.
//   historia: barco (dromón, con sifón de fuego griego) · muralla · pirámide · templo · letrina romana · daga ·
//             calendario maya · ciudad sumergida · pan de Pompeya
//   planeta (fondos): mar · desierto · volcán (con erupción) · ciudad de noche · bosque · túnel
// Mismo método aprobado (espacio/cuerpo): geometría única, acabado por piel con vol() — Stick plano sin contorno,
// Inside Out con volumen —, lo estático en sprites y por cuadro solo drawImage + pocas primitivas animadas.
// Las personas de época son el héroe del canal (palito de tinta o piel rayos X) SIN ropa ni accesorios: la época la cuentan
// el mundo, los objetos y el dato (regla de identidad: el disfraz sobre la tinta es FAIL).
import { ctx, W, H, TAU, clamp, lerp, rnd } from './lib.js';
import { sprite } from './figura.js';
import { abrirBloque, cerrarBloque } from './identidad.js';
import { vol, circ, rrp, tono, barra, halo, pal } from './espacio.js';

// paleta de historia (piedra, madera, bronce) por piel
export const PALH = {
  stick: { piedra: '#C9B79A', piedraOsc: '#A08B6C', arena: '#E3C48A', madera: '#9C6B48', maderaOsc: '#7A5236', bronce: '#C98A1C', vela: '#FFF6DE', rojo: '#E2574C', oro: '#F2B23E', pan: '#B9773F', panOsc: '#7E4A24', jade: '#6DB36A' },
  insideOut: { piedra: '#D8C7A6', piedraOsc: '#B09A76', arena: '#EBCB8E', madera: '#A8744C', maderaOsc: '#80553A', bronce: '#D9A520', vela: '#F4F1EA', rojo: '#D62839', oro: '#FFD43B', pan: '#C9874A', panOsc: '#8A5230', jade: '#5BAE6A' },
};
const ph = (piel) => PALH[piel === 'insideOut' ? 'insideOut' : 'stick'];
const bloque = (id, o) => abrirBloque(o.protagonista ? 'pieza' : 'prop', { id, estilo: o.piel || 'stick' });
const pegar = (spr, ox, oy) => ctx.drawImage(spr, -ox, -oy);
function conEscala(o, fn) { const { x = 540, y = 900, s = 1, dir = 1 } = o; ctx.save(); ctx.translate(x, y); ctx.scale(s * dir, s); fn(); ctx.restore(); }

// =============================================================================================
// BARCO (dromón: galera con remos, vela y sifón de fuego griego) — o: { x, y (línea de agua), s, piel, dir, rema (vel.), fuego 0..1 }
// =============================================================================================
function barcoSprite(piel) {
  const p = ph(piel);
  return sprite('hi-barco-' + piel, 760, 640, (g) => {
    g.translate(380, 470);
    barraG(g, 0, -40, 0, -440, 14, p.maderaOsc);                                                                          // mástil
    vol(g, piel, (g) => { g.moveTo(10, -420); g.quadraticCurveTo(170, -330, 150, -140); g.lineTo(10, -120); g.closePath(); }, p.vela, { d: 10, deco: (g) => { g.fillStyle = p.rojo; g.fillRect(0, -300, 200, 28); g.fillRect(0, -230, 200, 28); } });   // vela latina con franjas
    vol(g, piel, (g) => { g.moveTo(-330, -60); g.quadraticCurveTo(-300, 10, -200, 20); g.lineTo(230, 20); g.quadraticCurveTo(320, 0, 350, -80); g.lineTo(300, -60); g.lineTo(-300, -60); g.closePath(); }, p.madera, { d: 12, deco: (g) => {
      g.fillStyle = p.maderaOsc; g.fillRect(-330, -42, 680, 10); g.fillStyle = p.oro; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(-230 + i * 55, -16, 7, 0, TAU); g.fill(); } } });   // casco con escudos
    vol(g, piel, (g) => { g.moveTo(300, -60); g.lineTo(360, -60); g.quadraticCurveTo(380, -100, 350, -120); g.lineTo(330, -80); g.closePath(); }, p.maderaOsc, { d: 4 });   // proa
    vol(g, piel, rrp(250, -100, 90, 24, 8), p.bronce, { d: 4 });                                                           // sifón de bronce
    vol(g, piel, (g) => { g.moveTo(-330, -60); g.quadraticCurveTo(-370, -120, -330, -170); g.quadraticCurveTo(-320, -120, -300, -60); g.closePath(); }, p.madera, { d: 4 });   // popa curva
  });
}
function barraG(g, x1, y1, x2, y2, w, c) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.stroke(); }
export function barco(lt, o = {}) {
  const { piel = 'stick', rema = 1.2, fuego = 0 } = o, p = ph(piel), B = bloque('historia.barco', o), ola = Math.sin(lt * 1.4) * 0.025;
  conEscala(o, () => {
    ctx.translate(0, Math.sin(lt * 1.4 + 1) * 6); ctx.rotate(ola);
    for (let i = 0; i < 8; i++) { const a = Math.sin(lt * rema * TAU + i * 0.3) * 0.35, x = -220 + i * 60; ctx.save(); ctx.translate(x, -30); ctx.rotate(0.5 + a); barra(0, 0, 0, 120, 7, p.maderaOsc); ctx.restore(); }   // remos
    pegar(barcoSprite(piel), 380, 470);
    if (fuego > 0) {   // fuego griego desde el sifón: chorro que se abre sobre el agua
      for (let i = 0; i < 12; i++) { const u = ((lt * 1.8 + i / 12) % 1), x = 340 + u * 300 * fuego, y = -88 + u * u * 150 + Math.sin(lt * 20 + i) * 8, r = 18 + u * 60;
        ctx.globalAlpha = (1 - u) * fuego; ctx.fillStyle = u < 0.3 ? '#FFF6DE' : u < 0.6 ? p.oro : p.rojo; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
  });
  cerrarBloque(B);
}

// =============================================================================================
// MURALLA (lienzo de piedra con almenas y una torre) — o: { x, y (suelo), s, piel }
// =============================================================================================
function murallaSprite(piel) {
  const p = ph(piel);
  return sprite('hi-muralla-' + piel, 860, 520, (g) => {
    g.translate(430, 500);
    const piedras = (g, x0, y0, w, h) => { g.strokeStyle = tono(p.piedra, -0.22); g.lineWidth = 3; for (let y = y0 + 34; y < y0 + h; y += 34) { g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + w, y); g.stroke(); for (let x = x0 + ((y / 34) % 2 ? 0 : 30); x < x0 + w; x += 60) { g.beginPath(); g.moveTo(x, y - 34); g.lineTo(x, y); g.stroke(); } } };
    vol(g, piel, (g) => { g.moveTo(-420, 0); g.lineTo(-420, -260); for (let x = -420; x < 160; x += 60) { g.lineTo(x, -300); g.lineTo(x + 34, -300); g.lineTo(x + 34, -260); g.lineTo(x + 60, -260); } g.lineTo(160, 0); g.closePath(); }, p.piedra, { d: 12, deco: (g) => piedras(g, -420, -300, 580, 300) });
    vol(g, piel, (g) => { g.moveTo(160, 0); g.lineTo(160, -380); for (let x = 160; x < 400; x += 60) { g.lineTo(x, -430); g.lineTo(x + 34, -430); g.lineTo(x + 34, -380); g.lineTo(x + 60, -380); } g.lineTo(400, 0); g.closePath(); }, tono(p.piedra, -0.06), { d: 12, deco: (g) => { piedras(g, 160, -430, 240, 430); g.fillStyle = '#2A2030'; g.beginPath(); g.roundRect(250, -300, 40, 70, [20, 20, 0, 0]); g.fill(); } });   // torre con ventana
    g.fillStyle = '#2A2030'; g.beginPath(); g.moveTo(-120, 0); g.lineTo(-120, -110); g.arc(-70, -110, 50, Math.PI, 0); g.lineTo(-20, 0); g.closePath(); g.fill();   // puerta
  });
}
export function muralla(lt, o = {}) {
  const B = bloque('historia.muralla', o);
  conEscala({ y: 1240, ...o }, () => { pegar(murallaSprite(o.piel || 'stick'), 430, 500); const p = ph(o.piel); const fl = Math.sin(lt * 3) * 0.2; ctx.save(); ctx.translate(280, -430); barra(0, 0, 0, -90, 6, p.maderaOsc); ctx.fillStyle = p.rojo; ctx.beginPath(); ctx.moveTo(0, -90); ctx.quadraticCurveTo(40, -80 + fl * 20, 70, -74); ctx.lineTo(0, -54); ctx.closePath(); ctx.fill(); ctx.restore(); });   // bandera que ondea
  cerrarBloque(B);
}

// =============================================================================================
// PIRÁMIDE (lisa, de caliza, con su cara en sombra) — o: { x, y (suelo), s, piel }
// =============================================================================================
function piramideSprite(piel) {
  const p = ph(piel);
  return sprite('hi-piramide-' + piel, 900, 560, (g) => {
    g.translate(450, 540);
    g.fillStyle = p.arena; g.beginPath(); g.moveTo(-430, 0); g.lineTo(0, -520); g.lineTo(80, 0); g.closePath(); g.fill();                     // cara iluminada
    g.fillStyle = tono(p.arena, -0.28); g.beginPath(); g.moveTo(80, 0); g.lineTo(0, -520); g.lineTo(430, 0); g.closePath(); g.fill();          // cara en sombra
    g.strokeStyle = tono(p.arena, -0.15); g.lineWidth = 3; for (let i = 1; i < 12; i++) { const y = -i * 43, k = i * 43 / 520; g.beginPath(); g.moveTo(-430 * (1 - k), y); g.lineTo(80 * (1 - k), y); g.stroke(); }   // hiladas
    g.fillStyle = p.oro; g.beginPath(); g.moveTo(0, -520); g.lineTo(-34, -478); g.lineTo(6, -478); g.closePath(); g.fill();                   // piramidión dorado
    if (piel === 'insideOut') { g.strokeStyle = 'rgba(60,30,10,0.4)'; g.lineWidth = 4; g.beginPath(); g.moveTo(-430, 0); g.lineTo(0, -520); g.lineTo(430, 0); g.stroke(); }
  });
}
export function piramide(lt, o = {}) {
  const B = bloque('historia.piramide', o);
  conEscala({ y: 1240, ...o }, () => { pegar(piramideSprite(o.piel || 'stick'), 450, 540); const gl = (lt * 0.4) % 1; ctx.fillStyle = `rgba(255,255,255,${0.35 * Math.sin(gl * Math.PI)})`; ctx.beginPath(); ctx.arc(0, -520, 18 + gl * 20, 0, TAU); ctx.fill(); });
  cerrarBloque(B);
}

// =============================================================================================
// TEMPLO (frontón y columnas) — o: { x, y (suelo), s, piel }
// =============================================================================================
function temploSprite(piel) {
  const p = ph(piel);
  return sprite('hi-templo-' + piel, 860, 620, (g) => {
    g.translate(430, 600);
    vol(g, piel, rrp(-400, -40, 800, 40, 4), p.piedraOsc, { d: 5 }); vol(g, piel, rrp(-380, -70, 760, 30, 4), p.piedra, { d: 4 });
    for (let i = 0; i < 6; i++) { const x = -320 + i * 128; vol(g, piel, rrp(x - 26, -430, 52, 360, 6), p.piedra, { d: 8, deco: (g) => { g.strokeStyle = tono(p.piedra, -0.2); g.lineWidth = 3; for (const dx of [-12, 0, 12]) { g.beginPath(); g.moveTo(x + dx, -425); g.lineTo(x + dx, -75); g.stroke(); } } });
      vol(g, piel, rrp(x - 36, -446, 72, 18, 4), p.piedra, { d: 3 }); }
    vol(g, piel, rrp(-390, -490, 780, 46, 4), p.piedra, { d: 6 });
    vol(g, piel, (g) => { g.moveTo(-400, -490); g.lineTo(0, -600); g.lineTo(400, -490); g.closePath(); }, p.piedra, { d: 8, deco: (g) => { g.fillStyle = tono(p.piedra, -0.12); g.beginPath(); g.moveTo(-320, -500); g.lineTo(0, -582); g.lineTo(320, -500); g.closePath(); g.fill(); } });
  });
}
export function templo(lt, o = {}) { const B = bloque('historia.templo', o); conEscala({ y: 1240, ...o }, () => pegar(temploSprite(o.piel || 'stick'), 430, 600)); cerrarBloque(B); }

// =============================================================================================
// LETRINA ROMANA (banco corrido de piedra con aberturas y canal de agua) — o: { x, y (suelo), s, piel }
// =============================================================================================
function letrinaSprite(piel) {
  const p = ph(piel);
  return sprite('hi-letrina-' + piel, 860, 360, (g) => {
    g.translate(430, 340);
    vol(g, piel, rrp(-400, -60, 800, 60, 6), p.piedraOsc, { d: 6 });                                                         // canal
    g.fillStyle = piel === 'insideOut' ? '#7FC6D8' : '#3F7FB5'; g.fillRect(-390, -30, 780, 18);
    vol(g, piel, rrp(-400, -220, 800, 160, 10), p.piedra, { d: 10, deco: (g) => { g.fillStyle = tono(p.piedra, -0.15); for (let i = 0; i < 6; i++) g.fillRect(-380 + i * 130, -200, 8, 140); } });
    for (let i = 0; i < 5; i++) { const x = -310 + i * 155; g.fillStyle = '#2A2030'; g.beginPath(); g.ellipse(x, -205, 36, 12, 0, 0, TAU); g.fill(); g.fillRect(x - 10, -205, 20, 140); }   // aberturas
  });
}
export function letrina(lt, o = {}) {
  const B = bloque('historia.letrina', o);
  conEscala({ y: 1240, ...o }, () => { pegar(letrinaSprite(o.piel || 'stick'), 430, 340); ctx.fillStyle = 'rgba(255,255,255,0.6)'; for (let i = 0; i < 6; i++) { const u = (lt * 0.6 + i / 6) % 1; ctx.beginPath(); ctx.ellipse(-390 + u * 780, -21, 10, 3, 0, 0, TAU); ctx.fill(); } });   // el agua corre
  cerrarBloque(B);
}

// =============================================================================================
// DAGA (hoja de bronce con brillo que la recorre) — o: { x, y (centro), s, piel, ang }
// =============================================================================================
function dagaSprite(piel) {
  const p = ph(piel);
  return sprite('hi-daga-' + piel, 520, 160, (g) => {
    g.translate(150, 80);
    vol(g, piel, (g) => { g.moveTo(0, -24); g.lineTo(330, -6); g.lineTo(360, 0); g.lineTo(330, 6); g.lineTo(0, 24); g.closePath(); }, piel === 'insideOut' ? '#D9DEE5' : '#C9D2DA', { d: 6, deco: (g) => { g.strokeStyle = 'rgba(90,100,120,0.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(10, 0); g.lineTo(330, 0); g.stroke(); } });
    vol(g, piel, rrp(-20, -50, 26, 100, 8), p.bronce, { d: 4 }); vol(g, piel, rrp(-120, -14, 100, 28, 12), p.maderaOsc, { d: 4 }); vol(g, piel, circ(-128, 0, 20), p.bronce, { d: 3 });
  });
}
export function daga(lt, o = {}) {
  const B = bloque('historia.daga', o);
  conEscala(o, () => { ctx.rotate(o.ang ?? -0.4); pegar(dagaSprite(o.piel || 'stick'), 150, 80); const u = (lt * 0.5) % 1; ctx.fillStyle = `rgba(255,255,255,${0.7 * Math.sin(u * Math.PI)})`; ctx.beginPath(); ctx.ellipse(lerp(20, 320, u), 0, 26, 6, 0, 0, TAU); ctx.fill(); });
  cerrarBloque(B);
}

// =============================================================================================
// CALENDARIO MAYA (disco de piedra con anillos de glifos; el anillo exterior gira) — o: { x, y, r, piel }
// =============================================================================================
function calDisco(piel) {
  const p = ph(piel);
  return sprite('hi-cal-' + piel, 640, 640, (g) => {
    g.translate(320, 320);
    vol(g, piel, circ(0, 0, 300), p.piedra, { d: 16, borde: piel === 'insideOut' });
    g.strokeStyle = tono(p.piedra, -0.25); g.lineWidth = 6; for (const r of [300, 200, 110]) { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); }
    g.fillStyle = tono(p.piedra, -0.3);
    for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; g.save(); g.rotate(a); g.translate(0, -155); g.beginPath(); g.roundRect(-22, -26, 44, 52, 10); g.fill(); g.fillStyle = p.piedra; g.beginPath(); g.arc(-8, -6, 6, 0, TAU); g.arc(8, 8, 6, 0, TAU); g.fill(); g.fillStyle = tono(p.piedra, -0.3); g.restore(); }   // 20 glifos de los días
    vol(g, piel, circ(0, 0, 80), p.jade, { d: 6, deco: (g) => { g.fillStyle = tono(p.jade, -0.3); g.beginPath(); g.arc(-24, -10, 12, 0, TAU); g.arc(24, -10, 12, 0, TAU); g.fill(); g.fillRect(-26, 26, 52, 10); } });   // rostro central
  });
}
function calAnillo(piel) {
  const p = ph(piel);
  return sprite('hi-cal-anillo-' + piel, 640, 640, (g) => {
    g.translate(320, 320); g.fillStyle = tono(p.piedra, -0.32);
    for (let i = 0; i < 52; i++) { const a = i / 52 * TAU; g.save(); g.rotate(a); g.beginPath(); g.moveTo(-9, -292); g.lineTo(9, -292); g.lineTo(0, -262); g.closePath(); g.fill(); g.restore(); }
  });
}
export function calendarioMaya(lt, o = {}) {
  const { x = 540, y = 760, r = 300, piel = 'stick' } = o, B = bloque('historia.calendario-maya', o), k = r / 300;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); pegar(calDisco(piel), 320, 320);
  ctx.fillStyle = tono(ph(piel).piedra, -0.32); ctx.beginPath();   // anillo de 52 que gira: triángulos vectoriales (rotar un sprite grande cuesta el doble sin GPU)
  for (let i = 0; i < 52; i++) { const a = i / 52 * TAU + lt * 0.15, c = Math.cos(a), sn = Math.sin(a); ctx.moveTo(c * 292 - sn * 9 * -1 * 0 + sn * 9, sn * 292 - c * 9); ctx.lineTo(c * 292 - sn * 9, sn * 292 + c * 9); ctx.lineTo(c * 262, sn * 262); ctx.closePath(); }
  ctx.fill(); ctx.restore(); cerrarBloque(B);
}

// =============================================================================================
// CIUDAD SUMERGIDA (ruinas bajo el agua: columnas caídas, arco, algas) — o: { x, y (lecho), s, piel }
// =============================================================================================
function ruinasSprite(piel) {
  const p = ph(piel), piedra = piel === 'insideOut' ? '#9FB8B4' : '#5A7A7A';
  return sprite('hi-ruinas-' + piel, 900, 560, (g) => {
    g.translate(450, 540);
    vol(g, piel, rrp(-420, -40, 840, 40, 8), tono(piedra, -0.2), { d: 5 });
    for (const [x, h, a] of [[-320, 300, 0], [-180, 220, 0.06], [200, 340, -0.05], [330, 160, 0]]) { g.save(); g.translate(x, -40); g.rotate(a); vol(g, piel, rrp(-28, -h, 56, h, 6), piedra, { d: 7 }); vol(g, piel, rrp(-38, -h - 16, 76, 18, 4), piedra, { d: 3 }); g.restore(); }
    g.save(); g.translate(10, -40); vol(g, piel, (g) => { g.moveTo(-120, 0); g.lineTo(-120, -200); g.arc(0, -200, 120, Math.PI, 0); g.lineTo(120, 0); g.lineTo(80, 0); g.lineTo(80, -200); g.arc(0, -200, 80, 0, Math.PI, true); g.lineTo(-80, 0); g.closePath(); }, piedra, { d: 8 }); g.restore();   // arco
    g.save(); g.translate(-60, -40); g.rotate(-1.45); vol(g, piel, rrp(-26, -260, 52, 260, 6), tono(piedra, -0.08), { d: 6 }); g.restore();   // columna caída
    void p;
  });
}
export function ciudadSumergida(lt, o = {}) {
  const B = bloque('historia.ciudad-sumergida', o);
  conEscala({ y: 1300, ...o }, () => { pegar(ruinasSprite(o.piel || 'stick'), 450, 540);
    ctx.strokeStyle = o.piel === 'insideOut' ? '#2F7A4A' : '#1F4A3A'; ctx.lineCap = 'round'; for (let i = 0; i < 7; i++) { const x = -380 + i * 120; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(x, -40); ctx.quadraticCurveTo(x + Math.sin(lt * 1.3 + i) * 20, -120, x + Math.sin(lt * 1.3 + i + 1) * 30, -200 - rnd(i) * 80); ctx.stroke(); } });
  cerrarBloque(B);
}

// =============================================================================================
// PAN DE POMPEYA (hogaza redonda de 8 gajos, carbonizada) — o: { x, y, r, piel, humea 0..1 }
// =============================================================================================
function panSprite(piel) {
  const p = ph(piel);
  return sprite('hi-pan-' + piel, 420, 420, (g) => {
    g.translate(210, 210);
    vol(g, piel, circ(0, 0, 180), p.pan, { d: 16, brillo: [-60, -70, 20], deco: (g) => {
      g.fillStyle = 'rgba(40,20,10,0.35)'; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc((rnd(i) - 0.5) * 300, (rnd(i * 3) - 0.5) * 300, 6 + rnd(i * 5) * 12, 0, TAU); g.fill(); }   // carbonizado
      g.strokeStyle = p.panOsc; g.lineWidth = 12; g.lineCap = 'round'; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 30, Math.sin(a) * 30); g.lineTo(Math.cos(a) * 170, Math.sin(a) * 170); g.stroke(); }   // 8 gajos
      g.strokeStyle = tono(p.pan, -0.2); g.lineWidth = 8; g.beginPath(); g.arc(0, 0, 120, 0, TAU); g.stroke();
    } });
  });
}
export function panPompeya(lt, o = {}) {
  const { x = 540, y = 760, r = 180, piel = 'stick', humea = 0 } = o, B = bloque('historia.pan-pompeya', o);
  ctx.save(); ctx.translate(x, y); ctx.scale(r / 180, r / 180); pegar(panSprite(piel), 210, 210);
  if (humea > 0) { ctx.fillStyle = 'rgba(200,190,180,0.5)'; for (let i = 0; i < 6; i++) { const u = (lt * 0.4 + i / 6) % 1; ctx.globalAlpha = humea * (1 - u) * 0.6; ctx.beginPath(); ctx.arc(-60 + rnd(i) * 120 + Math.sin(lt + i) * 20, -170 - u * 200, 20 + u * 40, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
  ctx.restore(); cerrarBloque(B);
}

// =============================================================================================
// FONDOS de PLANETA (sprite + poco por cuadro). stick = noche del canal (mundo oscuro); insideOut = día (mundo claro),
// salvo el túnel (oscuro en las dos pieles).
// =============================================================================================
const FW = W + 600, FH = H + 600;
const sp = (clave, piel, pintar) => sprite(`pl-${clave}-${piel}`, FW, FH, (g) => { g.translate(300, 300); pintar(g, piel === 'insideOut'); });
const grad = (g, a, b, y0 = -300, y1 = 1300) => { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, a); gr.addColorStop(1, b); return gr; };
const estrellas = (g, n = 40) => { for (let i = 0; i < n; i++) { g.globalAlpha = 0.4 + rnd(i) * 0.5; g.fillStyle = '#FFF6DE'; g.beginPath(); g.arc(rnd(i * 4.4) * W, rnd(i * 2.2) * 760, 2 + rnd(i * 3) * 2.5, 0, TAU); g.fill(); } g.globalAlpha = 1; };
const loma = (g, y0, amp, col, seed, paso = 60) => { g.fillStyle = col; g.beginPath(); g.moveTo(-300, 1800); for (let x = -300; x <= W + 300; x += paso) g.lineTo(x, y0 - amp * Math.sin(x * 0.0035 + seed) * Math.cos(x * 0.0013 + seed * 2)); g.lineTo(W + 300, 1800); g.closePath(); g.fill(); };
/** MAR: cielo + horizonte + olas que se mueven en capas */
export function fondoMar(lt, o = {}) {
  const { piel = 'stick' } = o, io = piel === 'insideOut';
  ctx.drawImage(sp('mar', piel, (g, io) => { g.fillStyle = grad(g, io ? '#8FC6E8' : '#14213D', io ? '#E6F3FA' : '#1D3557', -300, 900); g.fillRect(-300, -300, FW, FH); if (!io) estrellas(g); else { g.fillStyle = 'rgba(255,236,170,0.9)'; g.beginPath(); g.arc(820, 340, 90, 0, TAU); g.fill(); }
    g.fillStyle = grad(g, io ? '#3A7BD5' : '#16305A', io ? '#1F4E8C' : '#0B1A2E', 900, 1800); g.fillRect(-300, 900, FW, 1200); }), -300, -300);
  for (let k = 0; k < 4; k++) { const y = 960 + k * 150, amp = 14 + k * 8, v = 0.6 + k * 0.25;   // olas
    ctx.fillStyle = io ? `rgba(${120 + k * 20},${180 + k * 10},240,${0.35 + k * 0.1})` : `rgba(${40 + k * 10},${70 + k * 12},${120 + k * 15},${0.5 + k * 0.1})`;
    ctx.beginPath(); ctx.moveTo(-300, y + 190); for (let x = -300; x <= W + 300; x += 30) ctx.lineTo(x, y + Math.sin(x * 0.012 + lt * v * 2 + k) * amp); ctx.lineTo(W + 300, y + 190); ctx.closePath(); ctx.fill();   // franja (sin repintar todo hacia abajo: menos sobre-dibujo)
    ctx.strokeStyle = io ? 'rgba(255,255,255,0.7)' : 'rgba(255,246,222,0.35)'; ctx.lineWidth = 4; ctx.beginPath(); for (let x = -300; x <= W + 300; x += 30) { const yy = y + Math.sin(x * 0.012 + lt * v * 2 + k) * amp; x === -300 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy); } ctx.stroke(); }
}
/** DESIERTO: dunas y calima */
export function fondoDesierto(lt, o = {}) {
  const { piel = 'stick' } = o, p = ph(piel);
  ctx.drawImage(sp('desierto', piel, (g, io) => { g.fillStyle = grad(g, io ? '#F2C98A' : '#1E2140', io ? '#FBE8C4' : '#5E3A3A', -300, 1000); g.fillRect(-300, -300, FW, FH); if (!io) estrellas(g); else { g.fillStyle = 'rgba(255,240,200,0.95)'; g.beginPath(); g.arc(780, 380, 110, 0, TAU); g.fill(); }
    loma(g, 1020, 90, io ? '#E3B070' : '#5A3E36', 1.1); loma(g, 1150, 70, io ? p.arena : '#6E4A3A', 3.3); loma(g, 1290, 50, io ? '#F0D29A' : '#7E5642', 5.1); }), -300, -300);
  ctx.fillStyle = piel === 'insideOut' ? 'rgba(255,240,210,0.35)' : 'rgba(255,200,160,0.15)'; for (let i = 0; i < 14; i++) { const u = (lt * 0.1 + rnd(i * 2)) % 1; ctx.globalAlpha = Math.sin(u * Math.PI); ctx.beginPath(); ctx.ellipse(u * (W + 400) - 200, 1100 + rnd(i * 3) * 300, 60, 6, 0, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;   // arena que vuela
}
/** VOLCÁN con erupción (erupcion 0..1): lava, humo, piedras incandescentes */
export function fondoVolcan(lt, o = {}) {
  const { piel = 'stick', erupcion = 0.7 } = o, io = piel === 'insideOut';
  ctx.drawImage(sp('volcan', piel, (g, io) => { g.fillStyle = grad(g, io ? '#E9B48A' : '#1A1626', io ? '#F6D9B8' : '#4A2A2A', -300, 1100); g.fillRect(-300, -300, FW, FH); if (!io) estrellas(g, 25);
    g.fillStyle = io ? '#A8948A' : '#2A2228'; g.beginPath(); g.moveTo(-300, 1500); g.lineTo(300, 600); g.lineTo(460, 560); g.lineTo(620, 560); g.lineTo(780, 600); g.lineTo(1380, 1500); g.closePath(); g.fill();
    g.fillStyle = io ? '#8E7A70' : '#221C22'; g.beginPath(); g.moveTo(540, 1500); g.lineTo(780, 600); g.lineTo(1380, 1500); g.closePath(); g.fill();
    g.fillStyle = io ? '#C2B07A' : '#2E3A2E'; g.fillRect(-300, 1240, FW, 700); }), -300, -300);
  if (erupcion > 0) {
    halo(540, 560, 300, 'rgba(255,140,60,0.9)', 0.6 * erupcion, 'lava');
    ctx.strokeStyle = io ? '#F07A2A' : '#E2574C'; ctx.lineWidth = 18; ctx.lineCap = 'round'; for (const [x2, d] of [[420, 0], [640, 1.3]]) { ctx.beginPath(); ctx.moveTo(x2 + 40, 580); ctx.quadraticCurveTo(x2 + 20 + Math.sin(lt + d) * 10, 760, x2 - (x2 < 540 ? 80 : -80), 980 * Math.min(1, 0.7 + erupcion * 0.3)); ctx.stroke(); }   // ríos de lava
    ctx.fillStyle = io ? '#8A7E78' : '#5A5058'; for (let i = 0; i < 8; i++) { const u = (lt * 0.25 + rnd(i * 3)) % 1, x = 540 + (rnd(i) - 0.5) * 200 * (1 + u * 2), y = 520 - u * 520; ctx.globalAlpha = erupcion * (1 - u) * 0.8; ctx.beginPath(); ctx.arc(x, y, 44 + u * 70, 0, TAU); ctx.fill(); }   // humo
    ctx.globalAlpha = 1; ctx.fillStyle = io ? '#FFD43B' : '#F2B23E'; for (let i = 0; i < 8; i++) { const u = (lt * 0.7 + rnd(i * 7)) % 1, a = -Math.PI / 2 + (rnd(i * 5) - 0.5) * 1.4, v = 500 * erupcion; ctx.beginPath(); ctx.arc(540 + Math.cos(a) * v * u, 560 + Math.sin(a) * v * u + 600 * u * u, 8, 0, TAU); ctx.fill(); }   // piedras
  }
}
/** CIUDAD DE NOCHE: siluetas de edificios con ventanas que se encienden (insideOut: atardecer claro) */
export function fondoCiudadNoche(lt, o = {}) {
  const { piel = 'stick' } = o, io = piel === 'insideOut';
  ctx.drawImage(sp('ciudad', piel, (g, io) => { g.fillStyle = grad(g, io ? '#F2B48A' : '#0E1830', io ? '#FBE3C4' : '#22345A', -300, 1100); g.fillRect(-300, -300, FW, FH); if (!io) estrellas(g, 30);
    for (const [cap, col, y0] of [[0, io ? '#C49A86' : '#1A2440', 900], [1, io ? '#9A7A70' : '#121A30', 1040]]) for (let i = 0; i < 12; i++) { const x = -260 + i * 120 + cap * 50, w = 90 + rnd(i * 3 + cap) * 40, h = 200 + rnd(i * 5 + cap) * 420; g.fillStyle = col; g.fillRect(x, y0 + 300 - h, w, h + 600); }
    g.fillStyle = io ? '#8A7A70' : '#0B1222'; g.fillRect(-300, 1240, FW, 700); }), -300, -300);
  ctx.fillStyle = io ? 'rgba(255,240,180,0.85)' : '#FFD98A';
  for (let i = 0; i < 60; i++) { const on = Math.sin(lt * 0.7 + i * 2.3) > -0.3; if (!on) continue; const x = -230 + (i % 12) * 120 + 50 + rnd(i) * 40, y = 980 + Math.floor(i / 12) * 50 - rnd(i * 3) * 200; ctx.fillRect(x, y, 14, 20); }
}
/** BOSQUE: capas de árboles con paralaje leve */
export function fondoBosque(lt, o = {}) {
  const { piel = 'stick', cam = 0 } = o;
  ctx.drawImage(sp('bosque', piel, (g, io) => { g.fillStyle = grad(g, io ? '#BFE3C8' : '#14213D', io ? '#EAF6EC' : '#1D3557', -300, 1000); g.fillRect(-300, -300, FW, FH); if (!io) estrellas(g);
    const capas = io ? ['#9CCB9A', '#6FAF72', '#4E8E58'] : ['#1F3A3A', '#1A3030', '#14262A'];
    capas.forEach((c, k) => { g.fillStyle = c; for (let i = 0; i < 14; i++) { const x = -260 + i * 110 + (k % 2) * 55, b = 900 + k * 130, h = 260 + rnd(i * 3 + k) * 140; g.beginPath(); g.moveTo(x, b - h); g.lineTo(x - 70, b); g.lineTo(x + 70, b); g.closePath(); g.fill(); g.fillRect(x - 10, b, 20, 40); } });
    g.fillStyle = io ? '#5E8E4E' : '#12201E'; g.fillRect(-300, 1240, FW, 700); }), -300 - cam * 0.2, -300);
  ctx.fillStyle = piel === 'insideOut' ? 'rgba(255,255,220,0.6)' : 'rgba(242,178,62,0.8)'; for (let i = 0; i < 10; i++) { const x = rnd(i * 4.4) * W + Math.sin(lt + i) * 30, y = 900 + rnd(i * 2.2) * 400 + Math.cos(lt * 1.3 + i) * 20; ctx.globalAlpha = 0.5 + 0.5 * Math.sin(lt * 2 + i); ctx.beginPath(); ctx.arc(x, y, 4, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;   // luciérnagas / polen
}
/** TÚNEL en perspectiva (cavar, mina, metro): anillos que avanzan — oscuro en las dos pieles */
export function fondoTunel(lt, o = {}) {
  const { piel = 'stick', avance = 0.4 } = o, io = piel === 'insideOut';
  ctx.fillStyle = io ? '#24160F' : '#16121A'; ctx.fillRect(-300, -300, W + 600, H + 600);
  const zs = [...Array(10).keys()].map((i) => ((i + lt * avance * 3) % 10) / 10).sort((a, b) => a - b);   // del anillo más cercano (grande) al más lejano
  const R = zs.map((z) => 60 + Math.pow(1 - z, 2.2) * 1400), col = (z) => { const c = Math.round(lerp(io ? 95 : 70, io ? 34 : 20, z)); return io ? `rgb(${c},${Math.round(c * 0.72)},${Math.round(c * 0.55)})` : `rgb(${Math.round(c * 0.8)},${Math.round(c * 0.7)},${c})`; };
  zs.forEach((z, i) => {   // cada anillo como CORONA (entre su radio y el siguiente): cada píxel se pinta una vez, sin sobre-dibujo
    ctx.fillStyle = col(z); ctx.beginPath(); ctx.arc(540, 820, R[i], 0, TAU); if (i < zs.length - 1) ctx.arc(540, 820, R[i + 1], 0, TAU, true); ctx.fill();
    ctx.strokeStyle = io ? 'rgba(255,220,170,0.8)' : 'rgba(242,178,62,0.7)'; ctx.lineWidth = Math.max(4, 22 * (1 - z)); ctx.beginPath(); ctx.arc(540, 820, R[i] * 0.97, Math.PI * 0.92, Math.PI * 2.08); ctx.stroke();   // cuadernas del túnel
  });
  ctx.strokeStyle = io ? 'rgba(120,90,70,0.8)' : 'rgba(90,80,100,0.9)'; ctx.lineWidth = 10; for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(540 + k * 30, 870); ctx.lineTo(540 + k * 520, 1920); ctx.stroke(); }   // rieles
  ctx.fillStyle = io ? '#FFE9A8' : '#F2B23E'; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(540, 820, 48, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;   // luz al fondo
}

export const PIEZAS_HISTORIA = {
  'historia.barco': (lt, o) => barco(lt, { fuego: 0.8, ...o }), 'historia.muralla': muralla, 'historia.piramide': piramide, 'historia.templo': templo, 'historia.letrina': letrina, 'historia.daga': daga,
  'historia.calendario-maya': calendarioMaya, 'historia.ciudad-sumergida': ciudadSumergida, 'historia.pan-pompeya': (lt, o) => panPompeya(lt, { humea: 0.6, ...o }),
};
export const FONDOS_PLANETA = { 'planeta.mar': fondoMar, 'planeta.desierto': fondoDesierto, 'planeta.volcan': fondoVolcan, 'planeta.ciudad-noche': fondoCiudadNoche, 'planeta.bosque': fondoBosque, 'planeta.tunel': fondoTunel };
/** fondo por defecto de cada pieza de historia en su escena de muestra */
export const ESCENARIO = { 'historia.barco': 'planeta.mar', 'historia.muralla': 'planeta.bosque', 'historia.piramide': 'planeta.desierto', 'historia.templo': 'planeta.ciudad-noche', 'historia.letrina': 'planeta.ciudad-noche',
  'historia.daga': 'planeta.tunel', 'historia.calendario-maya': 'planeta.bosque', 'historia.ciudad-sumergida': 'fondo.agua', 'historia.pan-pompeya': 'planeta.volcan' };
void clamp; void pal; void H;
