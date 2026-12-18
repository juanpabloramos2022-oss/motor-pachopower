// casos-identidad.js — casos de aceptación del veto de identidad (tanda 4), con las PIEZAS DE PRODUCCIÓN del video 3:
// kit-stick.js (person()), lib.js, fx.js y el marcador de captions.js de Anticitera. No son los videos reales; los
// videos 1 y 2 de hoy no están en este entorno y se reconstruyen según el reporte del equipo.
//   v1  ajolote      Inside Out, acuario claro, subtítulo karaoke                                   → PASA
//   v2  fuego griego declarado Stick, personajes ILUSTRADOS vestidos (marinero, emperador, ángel), mundo claro → FALLA
//   v3  Anticitera   CONTROL: person() con los MISMOS parámetros que heroBox de shots.js del video 3, mundo de
//                    noche del canal (estrellas, columnas, suelo, caja-dispositivo), marcador de producción      → PASA
//   v2b fuego griego REHECHO en sombra: el Stick del canal movido por el director de actuación (heroeStick → person()),
//                    noche en el puerto, fuego griego sobre el agua (el color vive en el mundo), marcador              → PASA
//   trampas: v2c toga dibujada ENCIMA del palito · v2d Stick viejo de CABEZA BLANCA · v2e Stick con gorro (cap)  → FALLAN
// casos.html?caso=v1|v2|v3|v2b|v2c|v2d|v2e[&rs=0.6667]
import { W, H, setCtx, TAU, rnd, rr, circle, ell, line, seg, eob, lerp } from './core/lib.js';
import { heroeInsideOut, heroeStick, heroeStickCabezaBlanca, poseBase } from './core/figura.js';
import { person } from './core/kit-stick.js';
import { glow, contactShadow } from './core/fx.js';
import { compilar, conActuacion } from './core/actuacion.js';
import { instrumentarOP, abrirBloque, cerrarBloque } from './core/identidad.js';

const Q = new URLSearchParams(location.search), CASO = Q.get('caso') || 'v3';
const cv = document.getElementById('cv'), RS = +(Q.get('rs') || 1);
if (RS !== 1) { cv.width = Math.round(1080 * RS); cv.height = Math.round(1920 * RS); }
const g = cv.getContext('2d', { willReadFrequently: true }); setCtx(g);
await document.fonts.load('900 100px Inter');
const DUR = 8, C_WHITE = '#FFFFFF', C_YELLOW = '#FFD43B', C_INK = '#1A1A1E', INK = '#1C1C22';

// ---------------- guiones: caps como en producción ("|" = siguiente bloque, "*" = palabra clave) ----------------
const FG = { estilo: 'marcador', lineas: [['Un fuego que ardía sobre el agua.', 'Un *fuego | que ardía | sobre el *agua.'], ['Bizancio guardó la receta en secreto.', '*Bizancio guardó | la receta | en *secreto.'], ['Nadie sabe hoy cómo se hacía.', 'Nadie sabe | hoy cómo | se *hacía.']], clave: 'fuego' };
const CASOS = {
  v1: { formato: 'insideOut', estilo: 'karaoke', zona: 'top', mundo: 'claro', clave: 'cerebro', lineas: [['Su propio cerebro regenera este anfibio.', 'Su propio *cerebro | regenera | este *anfibio.'], ['Le cortan una pata y vuelve a crecer.', 'Le cortan | una *pata | y vuelve | a *crecer.'], ['Ni una cicatriz queda en su cuerpo.', 'Ni una | *cicatriz queda | en su *cuerpo.']] },
  v2: { ...FG, formato: 'stick', estilo: 'ronald-caja', mundo: 'claro' },
  v3: { formato: 'stick', estilo: 'marcador', mundo: 'oscuro', clave: 'computadora', lineas: [['Una computadora de bronce hundida.', 'Una *computadora | de bronce | *hundida.'], ['Predecía eclipses con engranajes.', '*Predecía eclipses | con *engranajes.'], ['Tiene más de dos mil años.', 'Tiene más | de dos mil | *años.']] },
  v2b: { ...FG, formato: 'stick', mundo: 'oscuro' }, v2c: { ...FG, formato: 'stick', mundo: 'oscuro' },
  v2d: { ...FG, formato: 'stick', mundo: 'oscuro' }, v2e: { ...FG, formato: 'stick', mundo: 'oscuro' },
};
const C0 = CASOS[CASO], ESC = [[0, 2.7], [2.7, 5.35], [5.35, DUR]];
const chunks = C0.lineas.flatMap(([, caps], i) => {
  let k = 0; return caps.split('|').map((c, j) => { const ws = c.trim().split(/\s+/).map((w) => ({ txt: w.replace('*', ''), hi: w.startsWith('*'), s: ESC[i][0] + 0.15 + (k++) * 0.3 }));
    return { i, words: ws, s: i === 0 && j === 0 ? 0 : ws[0].s - 0.03 }; });   // frame 0 ya trae el gancho (como captions.js de producción)
});
chunks.forEach((c, k) => { c.e = chunks[k + 1] ? chunks[k + 1].s : DUR; });

// ---------------- subtítulo: drawCaption de producción (marcador / ronald-caja / karaoke), zona de abajo ----------------
function subtitulo(t) {
  const c = chunks.find((c) => t >= c.s && t < c.e); if (!c) return;
  const B = abrirBloque('subtitulo', { estilo: C0.estilo }), size = 132, cy = C0.zona === 'top' ? 405 : 1360, lt = t - c.s, est = C0.estilo;
  g.save(); g.font = `900 ${size}px Inter`; g.letterSpacing = '-2px'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.lineJoin = 'round';
  const sp = size * 0.36; c.words.forEach((w) => (w.w = g.measureText(w.txt).width));
  const width = (ws) => ws.reduce((a, w) => a + w.w, 0) + sp * (ws.length - 1);
  let lines = [c.words];
  if (width(c.words) > 800 && c.words.length > 1) { let best = null; for (let i = 1; i < c.words.length; i++) { const a = c.words.slice(0, i), b = c.words.slice(i), m = Math.max(width(a), width(b)); if (!best || m < best.m) best = { m, l: [a, b] }; } lines = best.l; }
  const fit = Math.min(1, 800 / Math.max(...lines.map(width))), sc = (lt < 0.2 && c.s > 0 ? lerp(0.65, 1, eob(seg(lt, 0, 0.2))) : 1) * fit;   // c.s = 0: gancho del frame 0 a tamaño completo (Pablo, 18-dic)
  g.translate(470, cy); g.scale(sc, sc);
  const lh = size, y0 = -(lines.length - 1) * lh / 2;
  if (est === 'ronald-caja') { const bw = Math.max(...lines.map(width)) + 72, bh = lines.length * lh + 44; g.save(); g.fillStyle = 'rgba(10,14,24,0.62)'; g.beginPath(); g.roundRect(-bw / 2, -bh / 2, bw, bh, 42); g.fill(); g.restore(); }
  lines.forEach((ln, li) => {
    let x = -width(ln) / 2; const y = y0 + li * lh;
    ln.forEach((w) => {
      const active = t >= w.s && t < w.s + 0.42, marc = est === 'marcador';
      const col = marc ? (w.hi ? INK : C_WHITE) : est === 'ronald-caja' ? (w.hi || active ? C_YELLOW : C_WHITE) : (t >= w.s ? C_YELLOW : C_WHITE);
      g.save(); g.translate(x + w.w / 2, y); if (active) g.scale(1.045, 1.045); g.translate(-w.w / 2, 0);
      if (marc && w.hi) { g.save(); g.translate(w.w / 2, 2); g.rotate(-0.022); g.beginPath(); g.roundRect(-w.w / 2 - 18, -60, w.w + 36, 120, 20); g.fillStyle = C_YELLOW; g.fill(); g.restore(); }
      if (!(marc && w.hi)) { g.lineWidth = 30; g.strokeStyle = C_INK; g.strokeText(w.txt, 0, 10); g.strokeText(w.txt, 0, 0); }
      g.fillStyle = col; g.fillText(w.txt, 0, 0);
      g.restore(); x += w.w + sp;
    });
  });
  g.restore(); cerrarBloque(B);
}

// ---------------- mundo de noche del canal: piezas copiadas de shots.js del video 3 ----------------
const BRONZE = '#C9973F', BRONZE2 = '#E3B341', BRONZE_D = '#8A6420', WOOD = '#8A5A33', WOOD_D = '#65401F', PARCH = '#F2E3C1', CREAM = '#FFF6DE', RED = '#E2574C', NAVY = '#22304A';
function fondo(a, b) { const gr = g.createLinearGradient(0, -320, 0, H + 320); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(-300, -300, W + 600, H + 600); }
function stars(lt, n = 46, seed = 3, alpha = 0.8) { for (let i = 0; i < n; i++) { const x = rnd(i + seed * 91) * W, y = 240 + rnd(i + seed * 57) * 1050, tw = 0.45 + 0.55 * Math.abs(Math.sin(lt * 1.6 + i * 1.7)); g.globalAlpha = alpha * tw; circle(x, y, 2.5 + rnd(i + seed) * 3.5, CREAM); } g.globalAlpha = 1; }
function ground(y = 1240, col = '#1B2A44', col2 = '#24365A') { g.fillStyle = col; g.fillRect(-300, y, W + 600, H - y + 300); g.fillStyle = col2; g.fillRect(-300, y, W + 600, 16); for (let i = 0; i < 16; i++) ell(40 + rnd(i + 21) * 1000, y + 90 + rnd(i + 33) * 420, 26 + rnd(i) * 40, 10, 'rgba(255,246,222,0.07)'); }
function columns(lt, alpha = 0.5, col = '#2C3E63') { g.save(); g.globalAlpha = alpha; g.fillStyle = col; for (const cx of [70, 1010]) { const off = Math.sin(lt * 0.4) * 6; g.fillRect(cx - 42 + off, 620, 84, 620); g.fillRect(cx - 58 + off, 590, 116, 34); g.fillRect(cx - 58 + off, 1236, 116, 30); g.fillStyle = 'rgba(0,0,0,0.25)'; for (let i = -1; i <= 1; i++) g.fillRect(cx + i * 26 - 5 + off, 630, 10, 600); g.fillStyle = col; } g.restore(); }
function gear(x, y, r, teeth, ang, col = BRONZE, col2 = BRONZE2) {
  g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = col;
  for (let i = 0; i < teeth; i++) { g.save(); g.rotate((i / teeth) * TAU); rr(-r * 0.09, -r * 1.14, r * 0.18, r * 0.3, r * 0.05); g.fill(); g.restore(); }
  circle(0, 0, r, col); g.beginPath(); g.arc(0, 0, r * 0.82, 0, TAU); g.strokeStyle = BRONZE_D; g.lineWidth = r * 0.07; g.stroke();
  g.strokeStyle = col2; g.lineWidth = r * 0.13; g.lineCap = 'round'; for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; g.beginPath(); g.moveTo(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2); g.lineTo(Math.cos(a) * r * 0.76, Math.sin(a) * r * 0.76); g.stroke(); }
  circle(0, 0, r * 0.2, BRONZE_D); circle(0, 0, r * 0.1, CREAM); g.restore();
}
function moon(x, y, r, phase) { glow(x, y, r * 2.1, '#FFE9A8', 0.4); circle(x, y, r, '#F4EBC8'); const k = Math.cos(phase * TAU); g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); ell(x + k * r * 1.05, y, r * 0.98, r * 1.02, 'rgba(20,30,55,0.88)'); g.restore(); }
function device(cx, cy, s, p) {
  const ang = p * TAU; g.save(); g.translate(cx, cy); g.scale(s, s);
  contactShadow(0, 258, 520, 0.36); glow(0, -10, 430, '#E3B341', 0.3);
  rr(-255, -245, 510, 490, 30); g.fillStyle = WOOD; g.fill(); g.strokeStyle = WOOD_D; g.lineWidth = 14; g.stroke();
  rr(-225, -215, 450, 430, 22); g.fillStyle = '#9C6B3E'; g.fill();
  for (let i = 0; i < 5; i++) { g.strokeStyle = 'rgba(101,64,31,0.5)'; g.lineWidth = 6; g.beginPath(); g.moveTo(-225, -150 + i * 82); g.lineTo(225, -150 + i * 82); g.stroke(); }
  circle(-62, -18, 168, PARCH); g.beginPath(); g.arc(-62, -18, 168, 0, TAU); g.strokeStyle = BRONZE_D; g.lineWidth = 12; g.stroke();
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; line([[-62 + Math.cos(a) * 142, -18 + Math.sin(a) * 142], [-62 + Math.cos(a) * 160, -18 + Math.sin(a) * 160]], BRONZE_D, 6); }
  gear(-62, -18, 112, 18, ang); circle(148, -128, 82, NAVY); g.beginPath(); g.arc(148, -128, 82, 0, TAU); g.strokeStyle = BRONZE; g.lineWidth = 9; g.stroke();
  moon(148, -128, 52, 0.18 + 0.64 * Math.sin(p * Math.PI)); gear(150, 108, 78, 14, -ang * 1.6 + 0.4, BRONZE2, BRONZE);
  const pa = -Math.PI / 2 + p * TAU; line([[-62, -18], [-62 + Math.cos(pa) * 150, -18 + Math.sin(pa) * 150]], RED, 11); circle(-62, -18, 17, INK);
  const hx = 255 + Math.cos(ang) * 62, hy = 30 + Math.sin(ang) * 62; line([[255, 30], [hx, hy]], INK, 20); circle(hx, hy, 27, BRONZE2); circle(255, 30, 22, INK);
  g.restore();
}
// puerto de noche: Constantinopla al fondo, fuego griego ardiendo SOBRE el agua frente a un dromón (el color vive en
// el mundo, nunca en la gente). Piezas de producción: fondo, stars, moon, glow, contactShadow.
function puertoNoche(lt) {
  fondo('#14213D', '#1D3557'); stars(lt, 40, 13);
  moon(860, 430, 64, 0.62);
  g.fillStyle = '#0C1830';                                        // silueta de la ciudad: muralla, cúpulas
  g.fillRect(-300, 1110, W + 600, 80);
  for (const [cx, r] of [[120, 70], [330, 110], [560, 80], [880, 95]]) { g.beginPath(); g.arc(cx, 1110, r, Math.PI, TAU); g.fill(); g.fillRect(cx - 4, 1110 - r - 40, 8, 40); }
  for (let x = -20; x < W; x += 60) g.fillRect(x, 1092, 30, 20);
  g.fillStyle = '#10283F'; g.fillRect(-300, 1180, W + 600, 900);   // agua
  const bx = 760 + Math.sin(lt * 0.7) * 10, pb = abrirBloque('prop', { id: 'fuego-griego' });
  glow(bx - 40, 1205, 380, '#FF8A2A', 0.5);                       // el fuego ilumina el agua (reflejo)
  g.save(); g.globalAlpha = 0.35; for (let i = 0; i < 6; i++) { const w = 220 - i * 26, yy = 1240 + i * 46 + Math.sin(lt * 3 + i) * 4; g.fillStyle = i % 2 ? '#FF9A3D' : '#FFC23D'; g.fillRect(bx - 40 - w / 2, yy, w, 8); } g.restore();
  g.strokeStyle = 'rgba(255,246,222,0.22)'; g.lineWidth = 7; g.lineCap = 'round';
  for (let i = 0; i < 6; i++) { const y = 1260 + i * 84, off = Math.sin(lt * 1.4 + i * 1.9) * 36; g.beginPath(); g.moveTo(-60 + off, y); for (let x = -60; x <= 1140; x += 120) g.quadraticCurveTo(x + 60 + off, y - 20, x + 120 + off, y); g.stroke(); }
  g.fillStyle = WOOD; g.beginPath(); g.moveTo(bx - 150, 1120); g.lineTo(bx + 230, 1120); g.lineTo(bx + 180, 1196); g.lineTo(bx - 110, 1196); g.fill();     // dromón
  g.fillStyle = WOOD_D; for (let k = 0; k < 6; k++) g.fillRect(bx - 110 + k * 52, 1150, 26, 10);
  g.fillStyle = PARCH; g.beginPath(); g.moveTo(bx + 40, 810); g.lineTo(bx + 200, 1095); g.lineTo(bx + 40, 1095); g.fill(); g.fillStyle = WOOD_D; g.fillRect(bx + 33, 800, 14, 320);
  for (let i = 0; i < 8; i++) { const fx = bx - 230 + i * 34, fh = 70 + 46 * Math.abs(Math.sin(lt * 6 + i * 1.3)); g.fillStyle = i % 2 ? '#FF7A1A' : '#FFC23D'; g.beginPath(); g.moveTo(fx - 26, 1205); g.quadraticCurveTo(fx, 1205 - fh * 1.4, fx + 26, 1205); g.fill(); }
  cerrarBloque(pb);
  g.fillStyle = '#2B3245'; g.fillRect(-300, 1236, 760, 700); g.fillStyle = '#3A4259'; g.fillRect(-300, 1236, 760, 18);   // muelle de piedra
  g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 4; for (let yy = 1300; yy < 1700; yy += 70) { g.beginPath(); g.moveTo(-300, yy); g.lineTo(460, yy); g.stroke(); for (let x = -260 + ((yy / 70) % 2) * 60; x < 460; x += 120) { g.beginPath(); g.moveTo(x, yy); g.lineTo(x, yy + 70); g.stroke(); } }
}
// mundo claro detallado del video 2 de hoy (el error) + personajes ilustrados
function marClaro(t) {
  fondo('#FCEFD6', '#BFE6F5'); g.fillStyle = '#FFE7A8'; g.beginPath(); g.arc(860, 420, 120, 0, TAU); g.fill();
  g.fillStyle = '#3B88B5'; g.fillRect(0, 1150, W, 420);
  g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 6; for (let i = 0; i < 9; i++) { const y = 1190 + i * 42, o = (t * 60 + i * 37) % 160; g.beginPath(); for (let x = -o; x < W + 160; x += 160) { g.moveTo(x, y); g.quadraticCurveTo(x + 40, y - 14, x + 80, y); } g.stroke(); }
  g.fillStyle = '#A9773F'; g.fillRect(0, 1450, W, 470); g.strokeStyle = '#7C5328'; g.lineWidth = 6; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(0, 1470 + i * 60); g.lineTo(W, 1470 + i * 60); g.stroke(); }
}
function ilustrado(x, y, s, ropa, extra, t) {
  g.save(); g.translate(x, y); g.scale(s, s); const b = Math.sin(t * 1.5) * 6;
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(0, 0, 120, 22, 0, 0, TAU); g.fill();
  g.fillStyle = ropa[0]; g.beginPath(); g.moveTo(-120, 0); g.lineTo(-90, -520 + b); g.lineTo(90, -520 + b); g.lineTo(120, 0); g.closePath(); g.fill();
  g.fillStyle = ropa[1]; g.fillRect(-100, -300 + b, 200, 40);
  g.fillStyle = '#E8B48A'; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(sd * 125, -330 + b, 26, 90, sd * 0.25, 0, TAU); g.fill(); }
  g.beginPath(); g.arc(0, -620 + b, 100, 0, TAU); g.fill(); g.fillStyle = '#4A2E1A'; g.beginPath(); g.arc(0, -655 + b, 102, Math.PI, TAU); g.fill();
  g.fillStyle = '#1B2230'; for (const sd of [-1, 1]) { g.beginPath(); g.arc(sd * 34, -615 + b, 10, 0, TAU); g.fill(); }
  if (extra === 'corona') { g.fillStyle = '#E0A526'; g.beginPath(); g.moveTo(-70, -700 + b); for (let i = 0; i <= 4; i++) g.lineTo(-70 + i * 35, -700 + b - (i % 2 ? 30 : 70)); g.lineTo(70, -700 + b); g.fill(); }
  if (extra === 'alas') { g.fillStyle = '#FFFFFF'; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * 80, -450 + b); g.quadraticCurveTo(sd * 330, -700 + b, sd * 280, -260 + b); g.closePath(); g.fill(); } }
  if (extra === 'gorro') { g.fillStyle = '#FFFFFF'; g.beginPath(); g.ellipse(0, -700 + b, 90, 34, 0, Math.PI, TAU); g.fill(); }
  g.restore();
}
function acuario(t) {
  fondo('#CFF3F1', '#7CCFD3');
  g.fillStyle = 'rgba(255,255,255,0.25)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(120 + i * 170, 0); g.lineTo(60 + i * 170, 1300); g.lineTo(100 + i * 170, 1300); g.lineTo(170 + i * 170, 0); g.fill(); }
  g.fillStyle = '#E9D9A8'; g.beginPath(); g.moveTo(0, 1430); g.quadraticCurveTo(540, 1360, 1080, 1440); g.lineTo(1080, 1920); g.lineTo(0, 1920); g.fill();
  for (let i = 0; i < 9; i++) { const x = 60 + i * 120, h = 160 + rnd(i) * 140, sw = Math.sin(t * 1.3 + i) * 14; g.strokeStyle = i % 2 ? '#2F8F5B' : '#3FA86A'; g.lineWidth = 14; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, 1500); g.quadraticCurveTo(x + sw, 1500 - h / 2, x + sw * 2, 1500 - h); g.stroke(); }
  for (let i = 0; i < 6; i++) { g.fillStyle = ['#8E9AA6', '#A7B1BA', '#7C8894'][i % 3]; g.beginPath(); g.ellipse(90 + i * 180, 1490 + (i % 2) * 18, 70, 38, 0, 0, TAU); g.fill(); }
  const ax = 780, ay = 1050 + Math.sin(t * 1.6) * 12, pb = abrirBloque('prop', { id: 'ajolote' });
  g.fillStyle = '#F7A6C0'; g.beginPath(); g.ellipse(ax, ay, 150, 70, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(ax - 150, ay - 10, 70, 60, 0, 0, TAU); g.fill();
  g.strokeStyle = '#E0607F'; g.lineWidth = 12; for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(ax - 180, ay - 20 + sd * 20); g.lineTo(ax - 230 - k * 10, ay - 70 * sd - k * 25 * sd); g.stroke(); }
  g.fillStyle = '#1B2230'; g.beginPath(); g.arc(ax - 180, ay - 20, 9, 0, TAU); g.fill(); cerrarBloque(pb);
}

// ---------------- héroes ----------------
const BEATS = { v1: ['curiosidad .7 @0.9', 'asombro .8 @3.1', 'alivio .7 @5.8'], v2b: ['curiosidad .7 @0.9', 'susto .8 @3.0', 'euforia .6 @5.8'], v2c: ['curiosidad .7 @0.9'], v2d: ['curiosidad .7 @0.9'] };
const S = BEATS[CASO] ? compilar(BEATS[CASO], { perfil: C0.formato === 'stick' ? 'stick' : 'insideOut' }) : null;
const pose = S ? conActuacion(S, (t) => poseBase(t, { blinkSeed: 5, talk: 0.35 + 0.35 * Math.sin(t * 13) * Math.sin(t * 3.1) }), { heroX: 300, els: () => ({}) }) : null;
// la escena de producción (shots.js) escala la acción ×1,08 alrededor de (540, 900): igual aquí para los Stick
const escenaProd = (fn) => { g.save(); g.translate(540, 900); g.scale(1.08, 1.08); g.translate(-540, -900); fn(); g.restore(); };

function draw(t) {
  g.setTransform(RS, 0, 0, RS, 0, 0); g.globalAlpha = 1; g.letterSpacing = '0px';
  const p = (t % DUR) / DUR;
  if (CASO === 'v1') { acuario(t); heroeInsideOut(t, 300, 1560, 0.78, pose, { luz: { x: 1000, y: 200, color: '#FFF3D6' }, mirada: () => [780, 1050] }); }
  else if (CASO === 'v3') escenaProd(() => {   // = heroBox del video 3, con person() de producción y los mismos parámetros
    fondo('#14213D', '#1D3557'); stars(p * 3.927, 40, 5); columns(p * 15.708, 0.45); ground(1240); device(548, 898, 1, p);
    const bl = (p > 0.44 && p < 0.5) ? 1 : 0; contactShadow(205, 1168, 220, 0.32);
    const B = abrirBloque('heroe', { piel: 'stick', variante: 'canal-produccion' });
    person({ x: 205, y: 1160, h: 540, dir: 1, mood: 'happy', arms: { L: [-14, 18], R: [58 + Math.sin(p * TAU) * 10, 24] }, look: [0.75, -0.15], blink: bl, lean: Math.sin(p * TAU) * 1.6 });
    cerrarBloque(B, { caja: { x: 205 - 184, y: 1160 - 546, w: 368, h: 556 } });
  });
  else if (CASO === 'v2') { marClaro(t); ilustrado(300, 1560, 0.95, ...(t < 2.7 ? [['#2F5D9E', '#FFFFFF'], 'gorro'] : t < 5.35 ? [['#6B2C91', '#E0A526'], 'corona'] : [['#DCEBFF', '#E0A526'], 'alas']), t); }
  else escenaProd(() => {
    puertoNoche(t); contactShadow(250, 1168, 220, 0.32);
    if (CASO === 'v2d') heroeStickCabezaBlanca(t, 250, 1160, 0.78, pose, { mirada: () => [560, 1100] });
    else if (CASO === 'v2e') { const B = abrirBloque('heroe', { piel: 'stick', cap: '#6B2C91' }); person({ x: 250, y: 1160, h: 540, dir: 1, mood: 'calm', cap: '#6B2C91', look: [0.6, 0] }); cerrarBloque(B, { caja: { x: 66, y: 614, w: 368, h: 556 } }); }
    else heroeStick(t, 250, 1160, 0.78, pose, { mirada: () => [560, 1100] });
    if (CASO === 'v2c') { g.fillStyle = '#6B2C91'; g.beginPath(); g.moveTo(170, 1110); g.lineTo(205, 780); g.lineTo(295, 780); g.lineTo(330, 1110); g.closePath(); g.fill(); g.fillStyle = '#E0A526'; g.fillRect(180, 930, 140, 28); }
  });
  subtitulo(t);
}

const ESCENAS = ESC.map(([t0, t1], i) => ({ id: `S${i + 1}`, t0, t1, formato: C0.formato, piel: C0.formato, mundo: C0.mundo, protagonista: 'persona',
  heroeCaja: CASO === 'v1' || CASO === 'v2' ? { x: 100, y: 780, w: 400, h: 800 } : { x: 40, y: 560, w: 420, h: 640 } }));
window.OP = { ready: true, duration: () => DUR, draw: (t) => draw(t), frame: (t, q = 0.92) => { draw(t); return cv.toDataURL('image/jpeg', q); },
  decl: () => ({ video: CASO, formato: C0.formato, subtitulo: { estilo: C0.estilo, zona: C0.zona || 'bottom' }, frame0: { gancho: C0.lineas[0][0], clave: C0.clave }, escenas: ESCENAS }) };
instrumentarOP(window.OP, draw, cv);
