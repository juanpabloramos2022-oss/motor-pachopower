// cuerpo.js — FASE 3 del catálogo: piezas del mundo CUERPO en las dos pieles del canal.
//   cerebro · amígdala · pulmones · corazón (Stick; en Inside Out usa el corazón v2 de producción) · estómago · intestino ·
//   ojo · piel (capas) · hueso · bacteria · célula · glándula salival · microscopio · chispas · lupa · fondoCuerpo
// Mismo método que espacio.js (aprobado): geometría única, acabado por piel con vol() — Stick plano sin contorno,
// Inside Out con volumen —, todo lo estático en un sprite pintado una vez y por cuadro solo drawImage + pocas primitivas.
// El protagonista «cuerpo» (órgano) es del formato Inside Out (taxonomía de Pablo). En Stick los órganos se usan como
// objeto dentro de una LUPA junto al palito (el palito sigue siendo solo tinta; la lupa no lo tapa).
import { ctx, W, H, TAU, clamp, lerp, rnd, eob } from './lib.js';
import { sprite, corazon as corazonIO } from './figura.js';
import { abrirBloque, cerrarBloque } from './identidad.js';
import { vol, circ, rrp, tono, barra, halo } from './espacio.js';

// paletas del cuerpo (stick: tonos planos coherentes con kit-stick; insideOut: lib C — pink, pinkLight, pinkDark, red, cyan)
export const PALC = {
  stick: { rosa: '#E8838F', rosaOsc: '#B85A6A', rosaClaro: '#F4B6BE', rojo: '#E2574C', azul: '#4C6A8C', hueso: '#FFF6DE', piel: '#E8B89A', grasa: '#F2C96B',
    verde: '#6DB36A', verdeOsc: '#4E8C4B', nervio: '#F2B23E', iris: '#3F7FB5', tinta: '#1C1C22', blanco: '#FFFFFF', metal: '#3B4A63', oro: '#F2B23E', crema: '#FFF6DE', saliva: '#9FD3EC', acido: '#C9D86A' },
  insideOut: { rosa: '#E57A8A', rosaOsc: '#C9566E', rosaClaro: '#F29AA7', rojo: '#D62839', azul: '#5B7FD6', hueso: '#F4F1EA', piel: '#E8B89A', grasa: '#FFD98A',
    verde: '#5BAE6A', verdeOsc: '#3F8A50', nervio: '#4FD1E8', iris: '#3A7BD5', tinta: '#1A1A1E', blanco: '#FFFFFF', metal: '#5A6782', oro: '#FFD43B', crema: '#F4F1EA', saliva: '#4FD1E8', acido: '#D4E46A' },
};
const pc = (piel) => PALC[piel === 'insideOut' ? 'insideOut' : 'stick'];
const bloque = (id, o) => abrirBloque(o.protagonista ? 'pieza' : 'prop', { id, estilo: o.piel || 'stick' });
const pegar = (spr, ox, oy) => ctx.drawImage(spr, -ox, -oy);
/** recorre una polilínea a la fracción u (0..1): para cosas que viajan por un tubo o un nervio */
function enPolilinea(pts, u) {
  let L = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
  let k = ((u % 1) + 1) % 1 * L; for (let i = 0; i < seg.length; i++) { if (k <= seg[i]) { const f = k / seg[i]; return [lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f)]; } k -= seg[i]; }
  return pts[pts.length - 1];
}
const trazo = (g, pts, w, color) => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) g.lineTo(p[0], p[1]); g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); };

// =============================================================================================
// CEREBRO (de perfil, mirando a la derecha) — o: { x, y, s, piel, actividad 0..1 (impulsos), amigdala 0..1 (alerta) }
// =============================================================================================
const NERVIOS = [[[-120, 0], [-70, -60], [0, -80], [70, -50], [120, 0]], [[-100, 40], [-40, 0], [30, 10], [90, 40]], [[-60, -100], [-20, -40], [40, -10], [100, -60]], [[0, 60], [-30, 20], [-90, -30]], [[60, 70], [80, 20], [40, -40], [-10, -100]]];
const cerebroPath = (g) => { g.moveTo(-150, 40); g.bezierCurveTo(-172, -60, -90, -132, 0, -126); g.bezierCurveTo(112, -124, 168, -60, 152, 18); g.bezierCurveTo(142, 70, 92, 86, 40, 80); g.bezierCurveTo(10, 108, -60, 104, -100, 86); g.bezierCurveTo(-132, 76, -150, 64, -150, 40); g.closePath(); };
function cerebroSprite(piel) {
  const p = pc(piel);
  return sprite('cu-cerebro-' + piel, 380, 340, (g) => {
    g.translate(190, 150);
    vol(g, piel, rrp(-52, 70, 34, 110, 16), p.rosaOsc, { d: 5 });                                                    // tronco
    vol(g, piel, (g) => { g.ellipse(-92, 92, 58, 36, -0.15, 0, TAU); }, tono(p.rosaOsc, 0.1), { d: 6, deco: (g) => {     // cerebelo
      g.strokeStyle = tono(p.rosaOsc, -0.25); g.lineWidth = 3.5; for (let i = -2; i <= 2; i++) { g.beginPath(); g.ellipse(-92, 92 + i * 11, 54 - Math.abs(i) * 6, 6, -0.15, 0, Math.PI); g.stroke(); } } });
    vol(g, piel, cerebroPath, p.rosa, { d: 14, brillo: [-60, -80, 22], deco: (g) => {
      g.strokeStyle = tono(p.rosa, -0.28); g.lineWidth = 6; g.lineCap = 'round';
      const surcos = [[-130, 20, -100, -40, -60, -10], [-90, -90, -40, -60, -60, 0], [-20, -110, 10, -60, -20, -20], [30, -100, 70, -70, 40, -30], [90, -80, 110, -30, 80, 10], [-10, 30, 40, 10, 100, 40], [-120, 60, -60, 40, -30, 70], [20, -40, 60, 0, 110, -10]];
      for (const [a, b, c, d, e, f] of surcos) { g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(c, d, e, f); g.stroke(); }
      g.lineWidth = 8; g.beginPath(); g.moveTo(-70, 30); g.bezierCurveTo(-20, 0, 40, 20, 110, 8); g.stroke();            // cisura lateral
    } });
  });
}
export function cerebro(lt, o = {}) {
  const { x = 540, y = 760, s = 1, piel = 'stick', actividad = 0.6, amigdala: alerta = 0 } = o, p = pc(piel), B = bloque('cuerpo.cerebro', o);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); pegar(cerebroSprite(piel), 190, 150);
  if (actividad > 0) for (let i = 0; i < NERVIOS.length; i++) {   // impulsos que viajan por la corteza
    const u = (lt * (0.5 + rnd(i) * 0.4) + rnd(i * 7)) % 1, [px, py] = enPolilinea(NERVIOS[i], u), [qx, qy] = enPolilinea(NERVIOS[i], Math.max(0, u - 0.08));
    ctx.globalAlpha = actividad; barra(qx, qy, px, py, 5, p.nervio); ctx.fillStyle = p.blanco; ctx.beginPath(); ctx.arc(px, py, 6, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
  }
  if (alerta > 0) amigdalaForma(lt, 10, 44, 0.55, piel, alerta);
  ctx.restore(); cerrarBloque(B);
}
// =============================================================================================
// AMÍGDALA (almendra que se enciende con el miedo) — o: { x, y, s, piel, alerta 0..1 }
// =============================================================================================
function amigdalaForma(lt, x, y, s, piel, alerta) {
  const p = pc(piel), pul = 0.5 + 0.5 * Math.sin(lt * 9);
  if (alerta > 0) halo(x, y, 90 * s * (1 + 0.25 * pul * alerta), 'rgba(226,87,76,0.95)', 0.55 * alerta, 'amigdala');
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(-0.4);
  ctx.beginPath(); ctx.moveTo(0, -34); ctx.bezierCurveTo(30, -30, 34, 22, 0, 34); ctx.bezierCurveTo(-34, 22, -30, -30, 0, -34); ctx.closePath();
  ctx.fillStyle = alerta > 0 ? (pul * alerta > 0.5 ? tono(p.rojo, 0.25) : p.rojo) : p.rosaOsc; ctx.fill();
  if (piel === 'insideOut') { ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(60,10,20,0.5)'; ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.ellipse(-8, -12, 7, 12, 0.3, 0, TAU); ctx.fill();
  ctx.restore();
}
export function amigdala(lt, o = {}) {
  const { x = 540, y = 760, s = 2, piel = 'stick', alerta = 1 } = o, B = bloque('cuerpo.amigdala', o);
  amigdalaForma(lt, x, y, s, piel, alerta); cerrarBloque(B);
}

// =============================================================================================
// PULMONES que respiran (tráquea + bronquios) — o: { x, y (centro), s, piel, ritmo (resp/s) }
// =============================================================================================
const pulmonPath = (lado) => (g) => { const k = lado; g.moveTo(k * 22, -120); g.bezierCurveTo(k * 70, -150, k * 140, -90, k * 150, 10); g.bezierCurveTo(k * 158, 90, k * 130, 140, k * 80, 138); g.bezierCurveTo(k * 40, 136, k * 20, 110, k * 22, 60); g.closePath(); };
function pulmonSprite(piel, lado) {
  const p = pc(piel);
  return sprite(`cu-pulmon-${lado}-${piel}`, 200, 320, (g) => {
    g.translate(lado > 0 ? 10 : 190, 160);
    vol(g, piel, pulmonPath(lado), p.rosa, { d: 12, brillo: [lado * 70, -90, 14], deco: (g) => {
      g.strokeStyle = tono(p.rosa, -0.25); g.lineWidth = 4; g.beginPath(); g.moveTo(lado * 60, -40); g.quadraticCurveTo(lado * 110, 0, lado * 150, -10); g.stroke();   // fisuras entre lóbulos
      g.beginPath(); g.moveTo(lado * 50, 40); g.quadraticCurveTo(lado * 100, 60, lado * 140, 90); g.stroke();
      g.strokeStyle = tono(p.rosaClaro, 0.1); g.lineWidth = 7; g.lineCap = 'round';                                      // árbol bronquial
      for (const [a, b, c, d] of [[22, 0, 70, -60], [22, 0, 90, 20], [22, 0, 60, 90], [70, -60, 100, -90], [90, 20, 128, 30], [60, 90, 90, 115]]) { g.beginPath(); g.moveTo(lado * a, b); g.lineTo(lado * c, d); g.stroke(); }
    } });
  });
}
function traqueaSprite(piel) {
  const p = pc(piel);
  return sprite('cu-traquea-' + piel, 120, 200, (g) => {
    g.translate(60, 190);
    vol(g, piel, rrp(-18, -180, 36, 172, 14), p.rosaClaro, { d: 4, deco: (g) => { g.strokeStyle = tono(p.rosaClaro, -0.2); g.lineWidth = 5; for (let y = -170; y < -10; y += 20) { g.beginPath(); g.moveTo(-18, y); g.lineTo(18, y); g.stroke(); } } });
    g.strokeStyle = p.rosaClaro; g.lineWidth = 22; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -12); g.lineTo(-40, 6); g.moveTo(0, -12); g.lineTo(40, 6); g.stroke();
  });
}
export function pulmones(lt, o = {}) {
  const { x = 540, y = 800, s = 1, piel = 'stick', ritmo = 0.35 } = o, B = bloque('cuerpo.pulmones', o), r = Math.sin(lt * ritmo * TAU), kx = 1 + 0.045 * r, ky = 1 + 0.035 * r;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  pegar(traqueaSprite(piel), 60, 190 + 110);
  for (const lado of [-1, 1]) { ctx.save(); ctx.translate(lado * 18, -110); ctx.scale(kx, ky); ctx.translate(-lado * 18, 110); const sp = pulmonSprite(piel, lado); ctx.drawImage(sp, lado > 0 ? -10 : -190, -160); ctx.restore(); }
  ctx.restore(); cerrarBloque(B);
}

// =============================================================================================
// CORAZÓN — Inside Out: el corazón v2 APROBADO de producción (figura.corazon). Stick: misma silueta, plano.
// o: { x, y, s, piel, bpm }
// =============================================================================================
/** la misma silueta que figura.heartPath (producción), sin beginPath para poder usarla en vol() */
const corazonPath = (g) => { g.moveTo(0, 98); g.bezierCurveTo(-60, 58, -152, 4, -146, -58); g.bezierCurveTo(-140, -118, -72, -138, -30, -110); g.bezierCurveTo(-12, -98, -4, -84, 0, -70);
  g.bezierCurveTo(4, -84, 12, -98, 30, -110); g.bezierCurveTo(72, -138, 140, -118, 146, -58); g.bezierCurveTo(152, 4, 60, 58, 0, 98); g.closePath(); };
function corazonStickSprite() {
  const p = pc('stick');
  return sprite('cu-corazon-stick', 400, 400, (g) => {
    g.translate(200, 222);
    g.lineCap = 'round'; g.strokeStyle = p.rojo; g.lineWidth = 34; g.beginPath(); g.moveTo(-22, -95); g.bezierCurveTo(-26, -160, 40, -170, 52, -128); g.stroke();
    g.strokeStyle = p.azul; g.lineWidth = 26; g.beginPath(); g.moveTo(26, -92); g.quadraticCurveTo(34, -150, 82, -150); g.stroke();
    vol(g, 'stick', corazonPath, p.rojo, { d: 16, deco: (g) => { g.strokeStyle = tono(p.rojo, -0.25); g.lineWidth = 7; g.beginPath(); g.moveTo(-10, -66); g.bezierCurveTo(20, -10, -8, 40, 8, 94); g.stroke(); } });
  });
}
export function corazon(lt, o = {}) {
  const { x = 540, y = 760, s = 1, piel = 'stick', bpm = 70 } = o, ph = (lt * bpm / 60) % 1, lat = ph < 0.15 ? Math.sin(ph / 0.15 * Math.PI) : 0;
  const B = bloque(piel === 'insideOut' ? 'prop.cuerpo.corazon' : 'cuerpo.corazon', o);
  if (piel === 'insideOut') corazonIO(x, y, s, lat, 1);
  else { const spr = corazonStickSprite(); ctx.save(); ctx.translate(x, y); ctx.scale(s * (1 + lat * 0.07), s * (1 + lat * 0.1)); ctx.drawImage(spr, -200, -222); ctx.restore(); }
  cerrarBloque(B);
}

// =============================================================================================
// ESTÓMAGO que se contrae y deshace la comida — o: { x, y, s, piel, deshace 0..1 (los trozos se disuelven), contrae 0..1 }
// =============================================================================================
const estomagoPath = (g) => { g.moveTo(-40, -150); g.bezierCurveTo(-120, -140, -150, -40, -120, 40); g.bezierCurveTo(-90, 120, 20, 150, 90, 110); g.bezierCurveTo(140, 82, 150, 40, 130, 20);
  g.bezierCurveTo(110, 0, 70, 30, 40, 40); g.bezierCurveTo(0, 50, -40, 20, -30, -40); g.bezierCurveTo(-24, -80, 0, -120, 10, -150); g.closePath(); };
function estomagoSprite(piel) {
  const p = pc(piel);
  return sprite('cu-estomago-' + piel, 380, 400, (g) => {
    g.translate(190, 210);
    vol(g, piel, rrp(-28, -200, 36, 70, 14), p.rosaClaro, { d: 4 });                                                   // esófago
    vol(g, piel, rrp(110, 14, 70, 30, 14), p.rosaClaro, { d: 4 });                                                     // duodeno
    vol(g, piel, estomagoPath, p.rosa, { d: 16, brillo: [-90, -60, 18] });
  });
}
function estomagoInterior(piel) {   // pliegues (rugosidades) que se ven a través
  const p = pc(piel);
  return sprite('cu-estomago-in-' + piel, 380, 400, (g) => {
    g.translate(190, 210); g.strokeStyle = tono(p.rosa, -0.22); g.lineWidth = 6; g.lineCap = 'round';
    for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-110 + i * 8, -40 + i * 24); g.bezierCurveTo(-60, -60 + i * 26, 0, -20 + i * 24, 40 + i * 12, 10 + i * 16); g.stroke(); }
  });
}
export function estomago(lt, o = {}) {
  const { x = 540, y = 760, s = 1, piel = 'stick', deshace = 0, contrae = 0.6 } = o, p = pc(piel), B = bloque('cuerpo.estomago', o);
  const ola = Math.sin(lt * 3.2) * 0.04 * contrae;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * (1 - ola), s * (1 + ola * 0.7)); pegar(estomagoSprite(piel), 190, 210);
  ctx.save(); ctx.beginPath(); estomagoPath(ctx); ctx.clip(); pegar(estomagoInterior(piel), 190, 210);
  const nivel = 40 + Math.sin(lt * 2) * 6;                                                                              // jugo gástrico
  ctx.fillStyle = piel === 'insideOut' ? 'rgba(212,228,106,0.55)' : p.acido; ctx.beginPath(); ctx.moveTo(-160, nivel); for (let xx = -160; xx <= 160; xx += 20) ctx.lineTo(xx, nivel + Math.sin(xx * 0.05 + lt * 4) * 5); ctx.lineTo(160, 160); ctx.lineTo(-160, 160); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.65)'; for (let i = 0; i < 7; i++) { const ph = (lt * 0.7 + rnd(i * 3)) % 1; ctx.beginPath(); ctx.arc(-90 + rnd(i * 5) * 160, 120 - ph * 80, 4 + rnd(i) * 5, 0, TAU); ctx.fill(); }   // burbujas
  const k = 1 - clamp(deshace);
  if (k > 0.02) for (let i = 0; i < 5; i++) { const cx = -70 + i * 34 + Math.sin(lt * 2 + i) * 6, cy = 60 + Math.cos(lt * 1.6 + i) * 8, w = (18 + rnd(i) * 10) * k;   // trozos de comida
    ctx.fillStyle = '#E3B06A'; ctx.beginPath(); ctx.roundRect(cx - w, cy - w * 0.7, w * 2, w * 1.4, w * 0.4); ctx.fill(); ctx.fillStyle = '#C98A4A'; ctx.fillRect(cx - w * 0.6, cy - w * 0.15, w * 1.2, w * 0.3); }
  ctx.restore(); ctx.restore(); cerrarBloque(B);
}

// =============================================================================================
// INTESTINO (grueso enmarcando al delgado) con bolos que avanzan — o: { x, y, s, piel, avance (vel.) }
// =============================================================================================
const DELGADO = (() => { const pts = []; for (let i = 0; i <= 120; i++) { const u = i / 120, fila = Math.floor(u * 5), f = u * 5 - fila, dirx = fila % 2 ? -1 : 1;
  pts.push([dirx * lerp(-80, 80, f) + Math.sin(f * Math.PI * 3) * 10, -70 + fila * 36 + Math.sin(f * Math.PI) * 14]); } return pts; })();
function intestinoSprite(piel) {
  const p = pc(piel);
  return sprite('cu-intestino-' + piel, 420, 400, (g) => {
    g.translate(210, 200);
    const grueso = [[-120, 150], [-140, 40], [-145, -110], [-60, -140], [60, -140], [145, -110], [140, 40], [110, 150]];
    trazo(g, grueso, 52, tono(p.rosaOsc, -0.08)); trazo(g, grueso, 34, p.rosaOsc);
    g.strokeStyle = tono(p.rosaOsc, -0.3); g.lineWidth = 3; for (let i = 1; i < 14; i++) { const [a, b] = enPolilinea(grueso, i / 14); g.beginPath(); g.arc(a, b, 20, 0, TAU); g.stroke(); }   // haustras
    trazo(g, DELGADO, 30, tono(p.rosa, -0.15)); trazo(g, DELGADO, 20, p.rosa);
    if (piel === 'insideOut') trazo(g, DELGADO.map(([a, b]) => [a - 3, b - 4]), 5, 'rgba(255,255,255,0.35)');
  });
}
export function intestino(lt, o = {}) {
  const { x = 540, y = 760, s = 1, piel = 'stick', avance = 0.08 } = o, B = bloque('cuerpo.intestino', o);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); pegar(intestinoSprite(piel), 210, 200);
  ctx.fillStyle = '#C98A4A'; for (let i = 0; i < 4; i++) { const [a, b] = enPolilinea(DELGADO, lt * avance + i / 4); ctx.beginPath(); ctx.ellipse(a, b, 11, 8, 0, 0, TAU); ctx.fill(); }
  ctx.restore(); cerrarBloque(B);
}

// =============================================================================================
// OJO (de frente) — o: { x, y, r, piel, mirar [-1..1, -1..1], pupila 0..1 (dilatación), parpadeo 0..1 }
// =============================================================================================
function escleraSprite(piel) {
  const p = pc(piel);
  return sprite('cu-esclera-' + piel, 340, 340, (g) => {
    g.translate(170, 170);
    vol(g, piel, circ(0, 0, 150), p.blanco, { d: 14, brillo: [-70, -80, 20], deco: (g) => {
      g.strokeStyle = 'rgba(214,40,57,0.45)'; g.lineWidth = 2.5; for (let i = 0; i < 9; i++) { const a = rnd(i) * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 148, Math.sin(a) * 148); g.quadraticCurveTo(Math.cos(a + 0.2) * 120, Math.sin(a + 0.2) * 120, Math.cos(a - 0.1) * 100, Math.sin(a - 0.1) * 100); g.stroke(); } } });
  });
}
export function ojo(lt, o = {}) {
  const { x = 540, y = 760, r = 150, piel = 'stick', mirar = [Math.sin(lt * 0.8) * 0.6, Math.sin(lt * 0.5) * 0.25], pupila = 0.4, parpadeo = 0 } = o, p = pc(piel), B = bloque('cuerpo.ojo', o), k = r / 150;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); pegar(escleraSprite(piel), 170, 170);
  const ix = mirar[0] * 42, iy = mirar[1] * 42;
  ctx.fillStyle = p.iris; ctx.beginPath(); ctx.arc(ix, iy, 66, 0, TAU); ctx.fill();
  ctx.strokeStyle = tono(p.iris, 0.35); ctx.lineWidth = 3; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; ctx.beginPath(); ctx.moveTo(ix + Math.cos(a) * 30, iy + Math.sin(a) * 30); ctx.lineTo(ix + Math.cos(a) * 60, iy + Math.sin(a) * 60); ctx.stroke(); }
  ctx.strokeStyle = tono(p.iris, -0.4); ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(ix, iy, 66, 0, TAU); ctx.stroke();
  ctx.fillStyle = '#111111'; ctx.beginPath(); ctx.arc(ix, iy, 18 + 26 * clamp(pupila), 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.arc(ix - 22, iy - 24, 12, 0, TAU); ctx.fill();
  if (parpadeo > 0) { ctx.fillStyle = p.piel; const c = 152 * clamp(parpadeo); ctx.beginPath(); ctx.rect(-160, -160, 320, c); ctx.rect(-160, 160 - c, 320, c); ctx.fill(); }
  ctx.restore(); cerrarBloque(B);
}

// =============================================================================================
// PIEL en capas (corte): epidermis, dermis, hipodermis, pelo, glándula de sudor — o: { x, y (centro), s, piel, suda 0..1 }
// =============================================================================================
function pielSprite(piel) {
  const p = pc(piel);
  return sprite('cu-piel-' + piel, 440, 360, (g) => {
    g.translate(220, 180);
    const ondas = (y0, amp) => (g) => { g.moveTo(-200, -160); g.lineTo(200, -160); g.lineTo(200, y0); for (let xx = 200; xx >= -200; xx -= 20) g.lineTo(xx, y0 + Math.sin(xx * 0.06) * amp); g.closePath(); };
    vol(g, piel, rrp(-200, -160, 400, 320, 20), p.grasa, { d: 10, deco: (g) => { g.fillStyle = tono(p.grasa, 0.25); for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(-180 + (i % 7) * 60 + (i > 6 ? 30 : 0), 90 + (i > 6 ? 36 : 0), 24, 0, TAU); g.fill(); } } });   // hipodermis
    vol(g, piel, ondas(50, 10), p.rosaClaro, { d: 8, borde: false });                                                       // dermis
    vol(g, piel, ondas(-110, 8), p.piel, { d: 6, borde: false, deco: (g) => { g.fillStyle = tono(p.piel, -0.18); g.fillRect(-200, -160, 400, 12); } });   // epidermis
    g.strokeStyle = p.rojo; g.lineWidth = 5; g.beginPath(); g.moveTo(-200, 30); g.bezierCurveTo(-100, 0, 0, 60, 200, 20); g.stroke();   // capilar
    g.strokeStyle = p.azul; g.beginPath(); g.moveTo(-200, 44); g.bezierCurveTo(-80, 20, 20, 70, 200, 36); g.stroke();
    vol(g, piel, (g) => { g.ellipse(-90, 10, 16, 34, 0, 0, TAU); }, p.rosaOsc, { d: 3, borde: false });                       // folículo
    g.strokeStyle = tono(p.saliva, -0.2); g.lineWidth = 5; g.beginPath(); for (let i = 0; i < 4; i++) g.arc(90 + (i % 2) * 10, 30 + i * 8, 10, 0, TAU); g.stroke();   // glándula sudorípara
    g.beginPath(); g.moveTo(92, 20); g.bezierCurveTo(80, -40, 104, -80, 96, -126); g.stroke();
    if (piel === 'insideOut') { g.strokeStyle = 'rgba(30,12,30,0.4)'; g.lineWidth = 4; g.beginPath(); g.roundRect(-200, -160, 400, 320, 20); g.stroke(); }
  });
}
export function pielCapas(lt, o = {}) {
  const { x = 540, y = 760, s = 1, piel = 'stick', suda = 0.7 } = o, p = pc(piel), B = bloque('cuerpo.piel', o);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); pegar(pielSprite(piel), 220, 180);
  const sway = Math.sin(lt * 1.8) * 0.12; ctx.save(); ctx.translate(-90, -10); ctx.rotate(sway); barra(0, 0, 0, -230, 6, p.tinta); ctx.restore();   // pelo
  if (suda > 0) { const ph = (lt * 0.6) % 1; ctx.fillStyle = p.saliva; ctx.globalAlpha = suda;
    if (ph < 0.7) { const u = ph / 0.7; ctx.beginPath(); ctx.arc(lerp(92, 96, u), lerp(20, -126, u), 6, 0, TAU); ctx.fill(); }
    else { const u = (ph - 0.7) / 0.3; ctx.beginPath(); ctx.moveTo(96, -150 - 26 * u); ctx.quadraticCurveTo(110, -130 - 10 * u, 96, -126); ctx.quadraticCurveTo(82, -130 - 10 * u, 96, -150 - 26 * u); ctx.fill(); }
    ctx.globalAlpha = 1; }
  ctx.restore(); cerrarBloque(B);
}

// =============================================================================================
// HUESO — o: { x, y, s, piel, ang }
// =============================================================================================
function huesoSprite(piel) {
  const p = pc(piel);
  return sprite('cu-hueso-' + piel, 460, 180, (g) => {
    g.translate(230, 90);
    // UNA sola silueta (sin subtrayectos que se crucen: el sombreado evenodd haría agujeros)
    vol(g, piel, (g) => { g.moveTo(-140, -22); g.lineTo(140, -22); g.bezierCurveTo(150, -62, 205, -64, 200, -30); g.bezierCurveTo(224, -18, 224, 18, 200, 30); g.bezierCurveTo(205, 64, 150, 62, 140, 22);
      g.lineTo(-140, 22); g.bezierCurveTo(-150, 62, -205, 64, -200, 30); g.bezierCurveTo(-224, 18, -224, -18, -200, -30); g.bezierCurveTo(-205, -64, -150, -62, -140, -22); g.closePath(); }, p.hueso, { d: 9, brillo: [-60, -10, 16] });
  });
}
export function hueso(lt, o = {}) {
  const { x = 540, y = 760, s = 1, piel = 'stick', ang = -0.35 } = o, B = bloque('cuerpo.hueso', o);
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang + Math.sin(lt * 0.9) * 0.03); ctx.scale(s, s); pegar(huesoSprite(piel), 230, 90); ctx.restore(); cerrarBloque(B);
}

// =============================================================================================
// BACTERIA (bacilo con flagelos que nadan; o coco en racimo) — o: { x, y, s, piel, tipo 'bacilo'|'coco', ang }
// =============================================================================================
function bacSprite(piel, tipo) {
  const p = pc(piel);
  return sprite(`cu-bac-${tipo}-${piel}`, 300, 220, (g) => {
    g.translate(150, 110);
    const pinta = (g) => { g.fillStyle = p.verdeOsc; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(-50 + rnd(i * 3) * 100, -20 + rnd(i * 5) * 40, 6 + rnd(i) * 5, 0, TAU); g.fill(); } };
    if (tipo === 'coco') for (const [cx, cy] of [[-40, -20], [20, -36], [40, 20], [-20, 34], [-60, 30]]) vol(g, piel, circ(cx, cy, 36), p.verde, { d: 6, brillo: [cx - 12, cy - 14, 8] });
    else vol(g, piel, rrp(-90, -44, 180, 88, 44), p.verde, { d: 9, brillo: [-50, -26, 12], deco: pinta });
  });
}
export function bacteria(lt, o = {}) {
  const { x = 540, y = 760, s = 1, piel = 'stick', tipo = 'bacilo', ang = -0.25 } = o, p = pc(piel), B = bloque('cuerpo.bacteria', o);
  ctx.save(); ctx.translate(x + Math.sin(lt * 1.3) * 10, y + Math.sin(lt * 2.1) * 6); ctx.rotate(ang + Math.sin(lt * 1.7) * 0.06); ctx.scale(s, s);
  if (tipo === 'bacilo') { ctx.strokeStyle = p.verdeOsc; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (let f = -1; f <= 1; f++) { ctx.beginPath(); for (let i = 0; i <= 12; i++) { const u = i / 12; const xx = -86 - u * 120, yy = f * 22 + Math.sin(u * 10 - lt * 14 + f) * 10 * u; i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); } ctx.stroke(); } }
  pegar(bacSprite(piel, tipo), 150, 110); ctx.restore(); cerrarBloque(B);
}

// =============================================================================================
// CÉLULA (membrana, núcleo, mitocondrias) — o: { x, y, r, piel }
// =============================================================================================
function celulaSprite(piel) {
  const p = pc(piel);
  return sprite('cu-celula-' + piel, 380, 380, (g) => {
    g.translate(190, 190);
    vol(g, piel, (g) => { for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, r = 160 + Math.sin(a * 5) * 7; i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); }, p.rosaClaro, { d: 14, brillo: [-80, -90, 20], deco: (g) => {
      g.strokeStyle = tono(p.rosaClaro, -0.18); g.lineWidth = 4; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(-20, 10, 90 + i * 12, 0.3 + i * 0.4, 1.6 + i * 0.4); g.stroke(); }   // retículo
      for (const [mx, my, a] of [[90, -60, 0.6], [-100, 70, -0.4], [70, 90, 1.2], [-80, -90, 0.2]]) { g.save(); g.translate(mx, my); g.rotate(a);
        g.fillStyle = p.grasa; g.beginPath(); g.ellipse(0, 0, 32, 16, 0, 0, TAU); g.fill(); g.strokeStyle = tono(p.grasa, -0.3); g.lineWidth = 3; g.beginPath(); for (let k = -20; k <= 20; k += 10) { g.moveTo(k, -10); g.lineTo(k + 5, 10); } g.stroke(); g.restore(); }   // mitocondrias
    } });
    vol(g, piel, circ(-10, 0, 62), p.rosaOsc, { d: 8, brillo: [-34, -26, 10], deco: (g) => { g.fillStyle = tono(p.rosaOsc, -0.3); g.beginPath(); g.arc(0, 8, 20, 0, TAU); g.fill(); } });   // núcleo
  });
}
export function celula(lt, o = {}) {
  const { x = 540, y = 760, r = 160, piel = 'stick' } = o, B = bloque('cuerpo.celula', o), k = r / 160, w = 1 + Math.sin(lt * 1.9) * 0.02;
  ctx.save(); ctx.translate(x, y); ctx.scale(k * w, k / w); ctx.rotate(Math.sin(lt * 0.4) * 0.05); pegar(celulaSprite(piel), 190, 190); ctx.restore(); cerrarBloque(B);
}

// =============================================================================================
// GLÁNDULA SALIVAL (lóbulos en racimo + conducto con gotas) — o: { x, y, s, piel, gotea 0..1 }
// =============================================================================================
const CONDUCTO = [[-30, 40], [40, 60], [120, 40], [190, 70]];
function glandulaSprite(piel) {
  const p = pc(piel);
  return sprite('cu-glandula-' + piel, 460, 300, (g) => {
    g.translate(170, 140);
    trazo(g, CONDUCTO, 18, tono(p.rosaClaro, -0.1));
    for (let i = 0; i < 11; i++) { const a = rnd(i * 3.3) * TAU, d = Math.sqrt(rnd(i * 7.1)) * 70; vol(g, piel, circ(-60 + Math.cos(a) * d, -10 + Math.sin(a) * d * 0.8, 34 + rnd(i) * 10), i % 2 ? p.rosa : tono(p.rosa, 0.12), { d: 6 }); }
  });
}
export function glandula(lt, o = {}) {
  const { x = 540, y = 760, s = 1, piel = 'stick', gotea = 1 } = o, p = pc(piel), B = bloque('cuerpo.glandula', o);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); pegar(glandulaSprite(piel), 170, 140);
  ctx.fillStyle = p.saliva; for (let i = 0; i < 3; i++) { const u = (lt * 0.5 + i / 3) % 1, [a, b] = enPolilinea(CONDUCTO, u); ctx.globalAlpha = gotea * Math.min(1, (1 - u) * 4); ctx.beginPath(); ctx.arc(a, b, 7, 0, TAU); ctx.fill(); }
  ctx.globalAlpha = 1; ctx.restore(); cerrarBloque(B);
}

// =============================================================================================
// MICROSCOPIO (prop de laboratorio, para «mirar-microscopio») — o: { x, y (suelo/mesa), s, piel, dir }
// =============================================================================================
function microSprite(piel) {
  const p = pc(piel);
  return sprite('cu-micro-' + piel, 300, 420, (g) => {
    g.translate(150, 400);
    vol(g, piel, rrp(-110, -40, 220, 40, 14), p.metal, { d: 6 });                                                       // base
    vol(g, piel, (g) => { g.moveTo(30, -40); g.bezierCurveTo(110, -120, 100, -260, 30, -320); g.lineTo(0, -300); g.bezierCurveTo(60, -240, 70, -130, 0, -40); g.closePath(); }, p.crema, { d: 8 });   // brazo
    vol(g, piel, rrp(-90, -170, 150, 20, 6), p.metal, { d: 4 });                                                        // platina
    vol(g, piel, rrp(-40, -176, 60, 8, 3), p.saliva, { d: 2, borde: false });                                           // portaobjetos
    g.save(); g.translate(-20, -250); g.rotate(-0.25); vol(g, piel, rrp(-20, -110, 40, 150, 10), p.crema, { d: 6 }); vol(g, piel, rrp(-26, 30, 52, 24, 6), p.oro, { d: 3 }); vol(g, piel, rrp(-14, -140, 28, 34, 8), p.metal, { d: 3 }); g.restore();   // tubo, objetivo, ocular
    vol(g, piel, circ(60, -110, 18), p.oro, { d: 3 });                                                                   // tornillo
  });
}
export function microscopio(lt, o = {}) {
  const { x = 540, y = 1200, s = 1, piel = 'stick', dir = 1 } = o, B = bloque('cuerpo.microscopio', o);
  ctx.save(); ctx.translate(x, y); ctx.scale(s * dir, s); pegar(microSprite(piel), 150, 400);
  const gl = (Math.sin(lt * 2) + 1) / 2; ctx.fillStyle = `rgba(255,255,255,${0.2 + gl * 0.4})`; ctx.beginPath(); ctx.arc(-10, -178, 5, 0, TAU); ctx.fill();   // luz de la platina
  ctx.restore(); cerrarBloque(B);
}

// =============================================================================================
// CHISPAS eléctricas (impulso nervioso, cortocircuito) — o: { x, y, r, piel, intensidad 0..1 }
// =============================================================================================
export function chispas(lt, o = {}) {
  const { x = 540, y = 760, r = 120, piel = 'stick', intensidad = 1 } = o, p = pc(piel), B = bloque('efecto.chispas', o), fr = Math.floor(lt * 18);
  halo(x, y, r * 1.2, piel === 'insideOut' ? 'rgba(79,209,232,0.9)' : 'rgba(242,178,62,0.9)', 0.4 * intensidad, 'chispa-' + piel);
  ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) { if (rnd(fr * 13 + i) > 0.35 + 0.5 * intensidad) continue; const a = i / 6 * TAU + rnd(fr + i * 7) * 0.8; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2);
    for (let k = 1; k <= 4; k++) { const rr = r * (0.2 + k * 0.2), aa = a + (rnd(fr * 3 + i * 11 + k) - 0.5) * 0.6; ctx.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); }
    ctx.strokeStyle = p.nervio; ctx.lineWidth = 7; ctx.stroke(); ctx.strokeStyle = p.blanco; ctx.lineWidth = 2.5; ctx.stroke(); }
  ctx.restore(); cerrarBloque(B);
}

// =============================================================================================
// LUPA — acercamiento con borde y cola hacia el punto del cuerpo (o de lo que sea). Sirve en cualquier tema y estilo.
// o: { x, y, r, desde [px, py], aparece 0..1, piel, fondo (color del interior), contenido: (lt) => dibuja centrado en (0, 0) }
// =============================================================================================
export function lupa(lt, o = {}) {
  const { x = 700, y = 600, r = 240, desde = null, aparece = 1, piel = 'stick', fondo = null, contenido = null } = o;
  if (aparece <= 0) return;
  const B = abrirBloque('prop', { id: 'efecto.lupa', estilo: piel }), k = eob(clamp(aparece)), p = pc(piel), borde = piel === 'insideOut' ? '#F4F1EA' : '#FFF6DE';
  if (desde) {   // cola: un triángulo del borde al punto (se dibuja entera, la lupa crece encima)
    const a = Math.atan2(desde[1] - y, desde[0] - x), w = 0.22; ctx.globalAlpha = clamp(aparece * 2);
    ctx.fillStyle = borde; ctx.beginPath(); ctx.moveTo(x + Math.cos(a - w) * r * k, y + Math.sin(a - w) * r * k); ctx.lineTo(desde[0], desde[1]); ctx.lineTo(x + Math.cos(a + w) * r * k, y + Math.sin(a + w) * r * k); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(desde[0], desde[1], 9, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
  }
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.arc(8, 12, r + 14, 0, TAU); ctx.fill();
  ctx.fillStyle = borde; ctx.beginPath(); ctx.arc(0, 0, r + 14, 0, TAU); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.clip();
  ctx.fillStyle = fondo || (piel === 'insideOut' ? '#F7D3D8' : '#3A1622'); ctx.fillRect(-r, -r, 2 * r, 2 * r);
  if (contenido) contenido(lt);
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.beginPath(); ctx.ellipse(-r * 0.4, -r * 0.5, r * 0.45, r * 0.18, -0.6, 0, TAU); ctx.fill();   // reflejo del vidrio
  ctx.restore();
  ctx.lineWidth = 6; ctx.strokeStyle = piel === 'insideOut' ? 'rgba(30,12,30,0.45)' : p.tinta; ctx.beginPath(); ctx.arc(0, 0, r + 14, 0, TAU); ctx.stroke();
  ctx.restore(); cerrarBloque(B);
}

// =============================================================================================
// FONDO CUERPO (dentro del cuerpo): stick = granate oscuro (mundo oscuro del canal); insideOut = rosa claro (mundo claro)
// o: { piel, tipo: 'tejido' | 'sangre' }
// =============================================================================================
const FW = W + 600, FH = H + 600;
function tejidoSprite(piel) {
  const io = piel === 'insideOut';
  return sprite('cu-tejido-' + piel, FW, FH, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, FH); if (io) { gr.addColorStop(0, '#F9DDE1'); gr.addColorStop(1, '#F0BCC4'); } else { gr.addColorStop(0, '#2A0F1A'); gr.addColorStop(1, '#3A1622'); }
    g.fillStyle = gr; g.fillRect(0, 0, FW, FH);
    for (let i = 0; i < 60; i++) { const cx = rnd(i * 2.2) * FW, cy = rnd(i * 3.7) * FH, r = 50 + rnd(i * 5.5) * 90;
      g.fillStyle = io ? 'rgba(229,122,138,0.10)' : 'rgba(232,131,143,0.07)'; g.beginPath(); g.ellipse(cx, cy, r, r * 0.8, rnd(i) * 3, 0, TAU); g.fill();
      g.fillStyle = io ? 'rgba(201,86,110,0.10)' : 'rgba(184,90,106,0.10)'; g.beginPath(); g.arc(cx, cy, r * 0.22, 0, TAU); g.fill(); }
  });
}
export function fondoCuerpo(lt, o = {}) {
  const { piel = 'stick', tipo = 'tejido' } = o, io = piel === 'insideOut';
  ctx.drawImage(tejidoSprite(piel), -300, -300);
  const n = tipo === 'sangre' ? 14 : 8;
  for (let i = 0; i < n; i++) {   // glóbulos / partículas que derivan
    const ph = (lt * (0.05 + rnd(i) * 0.05) + rnd(i * 4.4)) % 1, x = -100 + ph * (W + 200), y = 200 + rnd(i * 6.6) * (H - 400) + Math.sin(lt + i) * 20, r = tipo === 'sangre' ? 34 + rnd(i) * 14 : 10 + rnd(i) * 10;
    ctx.fillStyle = tipo === 'sangre' ? (io ? 'rgba(214,40,57,0.85)' : 'rgba(226,87,76,0.75)') : (io ? 'rgba(229,122,138,0.35)' : 'rgba(232,131,143,0.25)');
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.8, i, 0, TAU); ctx.fill();
    if (tipo === 'sangre') { ctx.fillStyle = io ? 'rgba(160,20,40,0.6)' : 'rgba(150,40,40,0.6)'; ctx.beginPath(); ctx.ellipse(x, y, r * 0.45, r * 0.35, i, 0, TAU); ctx.fill(); }
  }
}

/** registro de las piezas de la fase 3: id → función (hoja, contrato y medidor de CPU) */
export const PIEZAS_CUERPO = {
  'cuerpo.cerebro': (lt, o) => cerebro(lt, { actividad: 0.8, ...o }), 'cuerpo.amigdala': amigdala, 'cuerpo.pulmones': pulmones, 'cuerpo.corazon': corazon,
  'cuerpo.estomago': (lt, o) => estomago(lt, { deshace: (lt % 3) / 3, ...o }), 'cuerpo.intestino': intestino, 'cuerpo.ojo': ojo, 'cuerpo.piel': pielCapas, 'cuerpo.hueso': hueso,
  'cuerpo.bacteria': bacteria, 'cuerpo.celula': celula, 'cuerpo.glandula': glandula, 'cuerpo.microscopio': microscopio, 'efecto.chispas': chispas,
  'efecto.lupa': (lt, o) => lupa(lt, { r: 260, desde: [o.x - 300, o.y + 300], contenido: (l) => estomago(l, { x: 0, y: 10, s: 0.9, piel: o.piel }), ...o }),
};
export const FONDOS_CUERPO = { 'fondo.cuerpo': fondoCuerpo };
void H;
