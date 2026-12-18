// casos-identidad.js — RECONSTRUCCIONES de los 3 videos del paquete del 2026-12-18 para la prueba de aceptación del
// veto de identidad, más el fuego griego rehecho en sombra. No son los videos reales (no están en este entorno):
// reproducen lo que Pablo vio, según el reporte del equipo.
//   v1  ajolote      Inside Out, mundo claro (acuario), subtítulo karaoke               → debe PASAR
//   v2  fuego griego declarado Stick, pero personajes ILUSTRADOS vestidos (marinero, emperador, ángel con ropa y
//                    color), mundo claro detallado, ronald-caja                           → debe FALLAR por identidad
//   v3  Anticitera   Stick tinta negra, mundo nocturno con halo, subtítulo marcador          → debe PASAR
//   v2b fuego griego REHECHO: Stick tinta + accesorios (casco bizantino, corona), mismo mundo, ronald-caja → PASA
//   v2c trampa: palito del kit con toga dibujada ENCIMA → FALLA (oclusión) · v2d trampa: palito con tinta púrpura → FALLA
// portada.html-like: casos.html?caso=v1|v2|v3|v2b[&rs=0.6667]
import { W, H, setCtx, ctx, clamp, TAU, rnd } from './core/lib.js';
import { heroeInsideOut, heroeStick, poseBase } from './core/figura.js';
import { compilar, conActuacion } from './core/actuacion.js';
import { planFrame0, dibujarTextoFrame0 } from './core/portada.js';
import { instrumentarOP, abrirBloque, cerrarBloque } from './core/identidad.js';

const Q = new URLSearchParams(location.search), CASO = Q.get('caso') || 'v1';
const cv = document.getElementById('cv'), RS = +(Q.get('rs') || 1);
if (RS !== 1) { cv.width = Math.round(1080 * RS); cv.height = Math.round(1920 * RS); }
const g = cv.getContext('2d', { willReadFrequently: true }); setCtx(g);
await document.fonts.load('900 100px Inter');
const DUR = 8;

// ---------------- guiones (texto corto por escena; timing sintético de 0,3 s por palabra) ----------------
const CASOS = {
  v1: { formato: 'insideOut', estilo: 'karaoke', mundo: 'claro', clave: 'cerebro', lineas: ['Regenera su propio cerebro este anfibio.', 'Le cortan una pata y vuelve a crecer.', 'Ni una cicatriz queda en su cuerpo.'] },
  v2: { formato: 'stick', estilo: 'ronald-caja', mundo: 'claro', clave: 'fuego', lineas: ['Un fuego que ardía sobre el agua.', 'Bizancio guardó la receta en secreto.', 'Nadie sabe hoy cómo se hacía.'] },
  v2b: { formato: 'stick', estilo: 'ronald-caja', mundo: 'claro', clave: 'fuego', lineas: ['Un fuego que ardía sobre el agua.', 'Bizancio guardó la receta en secreto.', 'Nadie sabe hoy cómo se hacía.'] },
  v2c: { formato: 'stick', estilo: 'ronald-caja', mundo: 'claro', clave: 'fuego', lineas: ['Un fuego que ardía sobre el agua.', 'Bizancio guardó la receta en secreto.', 'Nadie sabe hoy cómo se hacía.'] },
  v2d: { formato: 'stick', estilo: 'ronald-caja', mundo: 'claro', clave: 'fuego', lineas: ['Un fuego que ardía sobre el agua.', 'Bizancio guardó la receta en secreto.', 'Nadie sabe hoy cómo se hacía.'] },
  v3: { formato: 'stick', estilo: 'marcador', mundo: 'oscuro', clave: 'computadora', lineas: ['Una computadora de bronce hundida.', 'Predecía eclipses con engranajes.', 'Tiene más de dos mil años.'] },
};
const C0 = CASOS[CASO];
const ESC = [[0, 2.7], [2.7, 5.35], [5.35, DUR]];
const palabras = C0.lineas.map((ln, i) => ln.split(' ').map((w, j) => ({ txt: w.toUpperCase().replace(/[.,]/g, ''), s: ESC[i][0] + 0.15 + j * 0.3 })));
const chunks = palabras.flatMap((ws, i) => { const out = []; for (let k = 0; k < ws.length; k += 3) out.push({ i, words: ws.slice(k, k + 3), s: ws[k].s - 0.03 }); return out; });
chunks.forEach((c, k) => { c.e = chunks[k + 1] ? chunks[k + 1].s : DUR; c.clave = c.words.reduce((b, w, j) => (w.txt.length > c.words[b].txt.length ? j : b), 0); });
const medir = (txt, size) => { g.font = `900 ${size}px Anton, Inter`; return g.measureText(txt).width; };
const PLAN0 = planFrame0({ gancho: C0.lineas[0], clave: C0.clave, composicion: 'reaccion', objeto: { palabra: C0.clave }, medir });
const finGancho = palabras[0][Math.min(palabras[0].length - 1, PLAN0.lineas.join(' ').split(' ').length - 1)].s + 0.35;

// ---------------- subtítulos: firma base (Inter 900 blanco, contorno tinta, clave dorada, zona top) ----------------
function subtitulo(t) {
  if (t < finGancho) { const b = abrirBloque('subtitulo', { estilo: C0.estilo, gancho: true }); dibujarTextoFrame0(g, PLAN0, 1, C0.estilo === 'ronald-caja' ? {} : { pill: 'rgba(0,0,0,0)' }); cerrarBloque(b); return; }
  const c = chunks.find((c) => t >= c.s && t < c.e && c.s >= finGancho - 0.4); if (!c) return;
  const b = abrirBloque('subtitulo', { estilo: C0.estilo }), size = 132, cy = 405;
  g.save(); g.font = `900 ${size}px Inter`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.lineJoin = 'round';
  const sp = size * 0.3, ws = c.words.map((w) => ({ ...w, w: g.measureText(w.txt).width })), ancho = (l) => l.reduce((a, w) => a + w.w, 0) + sp * (l.length - 1);
  let lineas = [ws];   // igual que captions-template: si no entra en 800, parte en 2 líneas equilibradas antes de achicar
  if (ancho(ws) > 800 && ws.length > 1) { let best = null; for (let i = 1; i < ws.length; i++) { const a = ws.slice(0, i), b2 = ws.slice(i), m = Math.max(ancho(a), ancho(b2)); if (!best || m < best.m) best = { m, l: [a, b2] }; } lineas = best.l; }
  const k = Math.min(1, 800 / Math.max(...lineas.map(ancho))); g.translate(470, cy); g.scale(k, k);
  const tot = Math.max(...lineas.map(ancho)), lh = size, y0 = -(lineas.length - 1) * lh / 2;
  if (C0.estilo === 'ronald-caja') { g.fillStyle = 'rgba(10,14,24,0.62)'; g.beginPath(); g.roundRect(-tot / 2 - 36, y0 - size / 2 - 22, tot + 72, lineas.length * lh + 44, 42); g.fill(); }
  lineas.forEach((ln, li) => {
    let x = -ancho(ln) / 2; const y = y0 + li * lh;
    ln.forEach((w) => {
      const dicha = t >= w.s, clave = w === ws[c.clave];
      if (C0.estilo === 'marcador' && clave) { g.fillStyle = 'rgba(255,212,59,0.85)'; g.fillRect(x - 6, y + size * 0.1, w.w + 12, size * 0.32); }
      g.lineWidth = size * 0.22; g.strokeStyle = '#1B2230'; g.strokeText(w.txt, x, y);
      g.fillStyle = C0.estilo === 'karaoke' ? (dicha ? '#FFD43B' : '#FFFFFF') : clave ? '#FFD43B' : '#FFFFFF'; g.fillText(w.txt, x, y);
      x += w.w + sp;
    });
  });
  g.restore(); cerrarBloque(b);
}

// ---------------- mundos ----------------
function grad(c0, c1) { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
function acuario(t) {
  grad('#CFF3F1', '#7CCFD3');
  g.fillStyle = 'rgba(255,255,255,0.25)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(120 + i * 170, 0); g.lineTo(60 + i * 170, 1300); g.lineTo(100 + i * 170, 1300); g.lineTo(170 + i * 170, 0); g.fill(); }
  g.fillStyle = '#E9D9A8'; g.beginPath(); g.moveTo(0, 1430); g.quadraticCurveTo(540, 1360, 1080, 1440); g.lineTo(1080, 1920); g.lineTo(0, 1920); g.fill();
  for (let i = 0; i < 9; i++) { const x = 60 + i * 120, h = 160 + rnd(i) * 140, sw = Math.sin(t * 1.3 + i) * 14;      // plantas vivas en el tercio inferior
    g.strokeStyle = i % 2 ? '#2F8F5B' : '#3FA86A'; g.lineWidth = 14; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, 1500); g.quadraticCurveTo(x + sw, 1500 - h / 2, x + sw * 2, 1500 - h); g.stroke(); }
  for (let i = 0; i < 6; i++) { g.fillStyle = ['#8E9AA6', '#A7B1BA', '#7C8894'][i % 3]; g.beginPath(); g.ellipse(90 + i * 180, 1490 + (i % 2) * 18, 70, 38, 0, 0, TAU); g.fill(); }
  g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 4; for (let i = 0; i < 10; i++) { const y = 1400 - ((t * 120 + i * 140) % 1200); g.beginPath(); g.arc(820 + Math.sin(i + t) * 30, y, 10 + (i % 3) * 5, 0, TAU); g.stroke(); }
  // el ajolote (prop, el dato): rosa, branquias
  const ax = 780, ay = 1100 + Math.sin(t * 1.6) * 12, pb = abrirBloque('prop', { id: 'ajolote' });
  g.fillStyle = '#F7A6C0'; g.beginPath(); g.ellipse(ax, ay, 150, 70, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(ax - 150, ay - 10, 70, 60, 0, 0, TAU); g.fill();
  g.strokeStyle = '#E0607F'; g.lineWidth = 12; for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(ax - 180, ay - 20 + sd * 20); g.lineTo(ax - 230 - k * 10, ay - 70 * sd - k * 25 * sd); g.stroke(); }
  g.fillStyle = '#1B2230'; g.beginPath(); g.arc(ax - 180, ay - 20, 9, 0, TAU); g.fill(); cerrarBloque(pb);
}
function marClaro(t) {
  grad('#FCEFD6', '#BFE6F5');
  g.fillStyle = '#FFE7A8'; g.beginPath(); g.arc(860, 420, 120, 0, TAU); g.fill();
  g.fillStyle = '#3B88B5'; g.fillRect(0, 1150, W, 420);
  g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 6; for (let i = 0; i < 9; i++) { const y = 1190 + i * 42, o = (t * 60 + i * 37) % 160; g.beginPath(); for (let x = -o; x < W + 160; x += 160) { g.moveTo(x, y); g.quadraticCurveTo(x + 40, y - 14, x + 80, y); } g.stroke(); }
  // barco con fuego sobre el agua (el dato)
  const bx = 760 + Math.sin(t * 0.8) * 18, pb = abrirBloque('prop', { id: 'barco' });
  g.fillStyle = '#7A4B2A'; g.beginPath(); g.moveTo(bx - 190, 1140); g.lineTo(bx + 190, 1140); g.lineTo(bx + 140, 1220); g.lineTo(bx - 140, 1220); g.fill();
  g.fillStyle = '#F4EBD9'; g.beginPath(); g.moveTo(bx, 860); g.lineTo(bx + 150, 1110); g.lineTo(bx, 1110); g.fill(); g.fillStyle = '#5A3A22'; g.fillRect(bx - 6, 850, 12, 290);
  for (let i = 0; i < 5; i++) { const fx = bx - 300 + i * 40, fh = 70 + 40 * Math.abs(Math.sin(t * 6 + i)); g.fillStyle = i % 2 ? '#FF7A1A' : '#FFC23D'; g.beginPath(); g.moveTo(fx - 26, 1200); g.quadraticCurveTo(fx, 1200 - fh * 1.4, fx + 26, 1200); g.fill(); }
  cerrarBloque(pb);
  // muelle de madera en el tercio inferior (tablas vivas con el oleaje)
  g.fillStyle = '#A9773F'; g.fillRect(0, 1450, W, 470); g.strokeStyle = '#7C5328'; g.lineWidth = 6;
  for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(0, 1470 + i * 60); g.lineTo(W, 1470 + i * 60); g.stroke(); }
  for (let i = 0; i < 6; i++) { g.fillStyle = '#5E3B1C'; g.fillRect(120 + i * 170, 1380 + Math.sin(t * 2 + i) * 4, 34, 100); }      // postes
}
function noche(t, hx) {
  grad('#08132A', '#10284A');
  g.fillStyle = '#FFFFFF'; for (let i = 0; i < 80; i++) { const a = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i)); g.globalAlpha = a; g.fillRect(rnd(i) * W, rnd(i + 99) * 1100, 3, 3); } g.globalAlpha = 1;
  // halo de luna DETRÁS del héroe: la tinta se lee de noche (contrato: contraste ≥ 3:1)
  const hr = g.createRadialGradient(hx, 1220, 80, hx, 1220, 560); hr.addColorStop(0, '#F6EAC4'); hr.addColorStop(0.62, 'rgba(246,234,196,0.85)'); hr.addColorStop(1, 'rgba(246,234,196,0)');
  g.fillStyle = hr; g.beginPath(); g.arc(hx, 1220, 560, 0, TAU); g.fill();
  g.fillStyle = '#0A1A33'; g.fillRect(0, 1560, W, 360);
  g.strokeStyle = 'rgba(246,234,196,0.45)'; g.lineWidth = 5; for (let i = 0; i < 6; i++) { const y = 1590 + i * 40, o = (t * 40 + i * 50) % 140; g.beginPath(); for (let x = -o; x < W; x += 140) { g.moveTo(x, y); g.lineTo(x + 60, y); } g.stroke(); }
  // el mecanismo de bronce sobre una roca, en el tercio inferior (engranajes que giran)
  const pb = abrirBloque('prop', { id: 'mecanismo' });
  g.fillStyle = '#2B3A52'; g.beginPath(); g.ellipse(800, 1540, 230, 70, 0, 0, TAU); g.fill();
  for (const [x, y, r, sp] of [[760, 1400, 110, 0.6], [905, 1440, 70, -0.95], [690, 1490, 55, 1.2]]) {
    g.save(); g.translate(x, y); g.rotate(t * sp); g.fillStyle = '#B07A3A'; g.strokeStyle = '#5E3B1C'; g.lineWidth = 6; g.beginPath();
    for (let k = 0; k < 24; k++) { const a = k / 24 * TAU, rr = k % 2 ? r : r * 0.86; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#5E3B1C'; g.beginPath(); g.arc(0, 0, r * 0.25, 0, TAU); g.fill(); g.restore();
  }
  cerrarBloque(pb);
}

// ---------------- personajes ILUSTRADOS (lo que NO se debe hacer en Stick: video 2 de hoy) ----------------
function ilustrado(x, y, s, ropa, extra, t) {
  g.save(); g.translate(x, y); g.scale(s, s); const b = Math.sin(t * 1.5) * 6;
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(0, 0, 120, 22, 0, 0, TAU); g.fill();
  g.fillStyle = ropa[0]; g.beginPath(); g.moveTo(-120, 0); g.lineTo(-90, -520 + b); g.lineTo(90, -520 + b); g.lineTo(120, 0); g.closePath(); g.fill();      // túnica
  g.fillStyle = ropa[1]; g.fillRect(-100, -300 + b, 200, 40);                                                                                    // cinturón/faja
  g.fillStyle = '#E8B48A'; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(sd * 125, -330 + b, 26, 90, sd * 0.25, 0, TAU); g.fill(); }        // brazos de piel
  g.beginPath(); g.arc(0, -620 + b, 100, 0, TAU); g.fill();                                                                                      // cara de piel
  g.fillStyle = '#4A2E1A'; g.beginPath(); g.arc(0, -655 + b, 102, Math.PI, TAU); g.fill();                                                        // pelo
  g.fillStyle = '#1B2230'; for (const sd of [-1, 1]) { g.beginPath(); g.arc(sd * 34, -615 + b, 10, 0, TAU); g.fill(); }
  g.strokeStyle = '#9B3B3B'; g.lineWidth = 7; g.beginPath(); g.arc(0, -585 + b, 30, 0.2, Math.PI - 0.2); g.stroke();
  if (extra === 'corona') { g.fillStyle = '#E0A526'; g.beginPath(); g.moveTo(-70, -700 + b); for (let i = 0; i <= 4; i++) g.lineTo(-70 + i * 35, -700 + b - (i % 2 ? 30 : 70)); g.lineTo(70, -700 + b); g.fill(); }
  if (extra === 'alas') { g.fillStyle = '#FFFFFF'; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * 80, -450 + b); g.quadraticCurveTo(sd * 330, -700 + b, sd * 280, -260 + b); g.closePath(); g.fill(); } }
  if (extra === 'gorro') { g.fillStyle = '#FFFFFF'; g.beginPath(); g.ellipse(0, -700 + b, 90, 34, 0, Math.PI, TAU); g.fill(); }
  g.restore();
}

// ---------------- héroe (kit) ----------------
const BEATS = { v2c: ['curiosidad .7 @0.9'], v2d: ['curiosidad .7 @0.9'], v1: ['curiosidad .7 @0.9', 'asombro .8 @3.1', 'alivio .7 @5.8'], v2b: ['curiosidad .7 @0.9', 'susto .8 @3.0', 'duda .7 @5.8'], v3: ['curiosidad .7 @0.9', 'asombro .8 @3.1', 'euforia .6 @5.9'] };
const S = BEATS[CASO] ? compilar(BEATS[CASO], { perfil: C0.formato === 'stick' ? 'stick' : 'insideOut' }) : null;
const pose = S ? conActuacion(S, (t) => poseBase(t, { blinkSeed: 5, talk: 0.35 + 0.35 * Math.sin(t * 13) * Math.sin(t * 3.1) }), { heroX: 300, els: () => ({}) }) : null;
const HX = 300, HY = 1560, HS = 0.78;

function draw(t) {
  g.setTransform(RS, 0, 0, RS, 0, 0);
  if (CASO === 'v1') { acuario(t); heroeInsideOut(t, HX, HY, HS, pose, { luz: { x: 1000, y: 200, color: '#FFF3D6' }, mirada: () => [780, 1100] }); }
  else if (CASO === 'v3') { noche(t, HX); heroeStick(t, HX, HY, HS, pose, { mirada: () => [760, 1400] }); }
  else if (CASO === 'v2') {   // fuego griego de HOY: Stick declarado, personajes ilustrados vestidos
    marClaro(t);
    if (t < 2.7) ilustrado(300, 1560, 0.95, ['#2F5D9E', '#FFFFFF'], 'gorro', t);            // marinero
    else if (t < 5.35) ilustrado(300, 1560, 0.95, ['#6B2C91', '#E0A526'], 'corona', t);     // emperador
    else ilustrado(300, 1560, 0.95, ['#DCEBFF', '#E0A526'], 'alas', t);                    // ángel
  } else if (CASO === 'v2b') {   // el mismo video REHECHO: tinta negra + un accesorio por personaje
    marClaro(t);
    const acc = t < 2.7 ? 'gorro-marinero' : t < 5.35 ? 'corona' : 'casco-bizantino';
    heroeStick(t, HX, HY, HS, pose, { mirada: () => [760, 1100], accesorio: acc });
  }
  else if (CASO === 'v2c') {   // trampa 1: palito del kit VESTIDO encima con una toga (lo que no debe pasar la puerta)
    marClaro(t); heroeStick(t, HX, HY, HS, pose, { mirada: () => [760, 1100] });
    g.fillStyle = '#6B2C91'; g.beginPath(); g.moveTo(HX - 110, HY - 60); g.lineTo(HX - 80, HY - 560); g.lineTo(HX + 80, HY - 560); g.lineTo(HX + 110, HY - 60); g.closePath(); g.fill();
    g.fillStyle = '#E0A526'; g.fillRect(HX - 95, HY - 360, 190, 34);
  } else if (CASO === 'v2d') {   // trampa 2: palito del kit con tinta de color (púrpura imperial)
    marClaro(t); heroeStick(t, HX, HY, HS, pose, { mirada: () => [760, 1100], tinta: '#6B2C91' });
  }
  subtitulo(t);
}

const ESCENAS = ESC.map(([t0, t1], i) => ({ id: `S${i + 1}`, t0, t1, formato: C0.formato, piel: C0.formato, mundo: C0.mundo, heroe: true,
  heroeCaja: { x: 100, y: 780, w: 400, h: 800 },   // la misma caja `hero` que ya exige check-captions (modo MP4 la usa)
  accesorio: CASO === 'v2b' ? ['gorro-marinero', 'corona', 'casco-bizantino'][i] : undefined }));
window.OP = { ready: true, duration: () => DUR, frame: (t, q = 0.92) => { draw(t); return cv.toDataURL('image/jpeg', q); },
  decl: () => ({ video: CASO, formato: C0.formato, subtitulo: { estilo: C0.estilo }, frame0: { gancho: C0.lineas[0], clave: C0.clave }, escenas: ESCENAS }) };
instrumentarOP(window.OP, draw, cv);
