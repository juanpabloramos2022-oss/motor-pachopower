// espacio.js — FASE 2 del catálogo: piezas del mundo ESPACIO en las dos pieles del canal.
//   cohete · rover · telescopio · planeta (tierra, luna, marte, saturno; fase de media luna) · sol · agujeroNegro ·
//   meteorito · galaxia · sonda · destello · fondoEspacio · fondoMarte · fondoPlataforma
// MISMA geometría, dos acabados:
//   stick      → plano, como los props de kit-stick.js (sin contorno): color base + media luna de sombra plana
//                abajo-derecha + filo de luz arriba-izquierda. El color vive en el mundo y los props; el palito sigue de tinta.
//   insideOut  → volumen como el corazón v2 de figura.js: degradado de luz, contorno oscuro suave y brillo especular.
// LIVIANO PARA CPU (la VM de pacho no tiene GPU): todo lo estático se pinta UNA vez en un sprite (figura.sprite) y
// cada cuadro solo hace drawImage + unas pocas primitivas animadas (llama, ruedas, brazo, destellos). Sin filtros,
// sin blur, sin getImageData. Presupuesto medido en el contrato (f): ver banco-cine/perf.mjs y tests/espacio.test.mjs.
// Determinista: el tiempo entra como lt; el azar es rnd(i) con semilla fija.
import { ctx, W, H, TAU, clamp, lerp, rnd } from './lib.js';
import { sprite } from './figura.js';
import { abrirBloque, cerrarBloque } from './identidad.js';

// ---------------------------------------------------------------------------------------------
// paletas (stick = kit-stick P; insideOut = lib C, con sus tonos)
// ---------------------------------------------------------------------------------------------
export const PAL = {
  stick: { blanco: '#FFF6DE', rojo: '#E2574C', oro: '#F2B23E', oroOsc: '#C98A1C', navy: '#22304A', metal: '#3B4A63', metalOsc: '#2A3550',
    tinta: '#1C1C22', vidrio: '#2E4A72', vidrioLuz: '#9FD3EC', mar: '#3F7FB5', tierraV: '#6DB36A', marte: '#C8643B', marteOsc: '#9E4A2A',
    luna: '#C9C6BD', lunaOsc: '#A29E94', fuego: '#F2B23E', fuego2: '#E2574C', fuegoIn: '#FFF6DE', humo: '#D8D2C4', panel: '#22304A', panelLinea: '#FFF6DE' },
  insideOut: { blanco: '#F4F1EA', rojo: '#D62839', oro: '#FFD43B', oroOsc: '#D9A520', navy: '#0E1A2B', metal: '#5A6782', metalOsc: '#3D4760',
    tinta: '#1A1A1E', vidrio: '#0B2238', vidrioLuz: '#4FD1E8', mar: '#3A7BD5', tierraV: '#5BAE6A', marte: '#D2703F', marteOsc: '#A44E2A',
    luna: '#CFCBC2', lunaOsc: '#A39E93', fuego: '#FFD43B', fuego2: '#F07A2A', fuegoIn: '#FFFFFF', humo: '#E9E3D6', panel: '#0B2238', panelLinea: '#4FD1E8' },
};
export const pal = (piel) => PAL[piel === 'insideOut' ? 'insideOut' : 'stick'];
export const PIELES_ESPACIO = ['stick', 'insideOut'];

/** tono más claro (k > 0) u oscuro (k < 0) de un #hex */
export function tono(hex, k) {
  const n = parseInt(hex.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k)));
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
}

/**
 * VOLUMEN según la piel. path(g) agrega subtrayectos SIN beginPath. d = desplazamiento de la media luna (px).
 * deco(g) pinta detalles dentro de la forma ANTES del sombreado (así el sombreado los cubre también).
 */
export function vol(g, piel, path, base, { d = 10, deco = null, borde = true, brillo = null } = {}) {
  g.beginPath(); path(g); g.fillStyle = base; g.fill();
  g.save(); g.beginPath(); path(g); g.clip();
  if (deco) deco(g);
  const media = (dx, dy, color) => { g.beginPath(); g.rect(-4000, -4000, 8000, 8000); g.save(); g.translate(dx, dy); path(g); g.restore(); g.fillStyle = color; g.fill('evenodd'); };
  if (piel === 'insideOut') {
    media(-d * 1.3, -d * 1.3, 'rgba(40,10,30,0.20)'); media(-d * 0.6, -d * 0.6, 'rgba(40,10,30,0.12)');   // sombra en dos pasos (suave)
    media(d * 0.8, d * 0.8, 'rgba(255,255,255,0.16)');
  } else {
    media(-d, -d, 'rgba(10,12,30,0.24)');                         // sombra plana
    media(d * 0.55, d * 0.55, 'rgba(255,255,255,0.16)');          // filo de luz
  }
  g.restore();
  if (piel === 'insideOut' && borde) { g.beginPath(); path(g); g.lineJoin = 'round'; g.lineWidth = Math.max(2.5, d * 0.45); g.strokeStyle = 'rgba(30,12,30,0.45)'; g.stroke(); }
  if (piel === 'insideOut' && brillo) { g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(brillo[0], brillo[1], brillo[2], brillo[2] * 0.45, -0.6, 0, TAU); g.fill(); }
}
export const circ = (x, y, r) => (g) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); };
export const rrp = (x, y, w, h, r) => (g) => { g.roundRect(x, y, w, h, r); };
/** abre el bloque de identidad: pieza si es el protagonista de la escena, prop si acompaña */
const bloque = (id, o) => abrirBloque(o.protagonista ? 'pieza' : 'prop', { id, estilo: o.piel || 'stick' });
/** dibuja un sprite centrado en su origen (ox, oy) */
function pegar(spr, ox, oy) { ctx.drawImage(spr, -ox, -oy); }

// =============================================================================================
// COHETE — y = boca de la tobera (el piso del cohete). o: { x, y, s, piel, fuego 0..1, humo 0..1, ang (rad), protagonista }
// =============================================================================================
const COH = { w: 420, h: 760, ox: 210, oy: 660 };
function cohSprite(piel) {
  const p = pal(piel);
  return sprite('esp-cohete-' + piel, COH.w, COH.h, (g) => {
    g.translate(COH.ox, COH.oy);
    const fus = (g) => { g.moveTo(-82, -80); g.lineTo(-82, -380); g.bezierCurveTo(-82, -485, -42, -565, 0, -605); g.bezierCurveTo(42, -565, 82, -485, 82, -380); g.lineTo(82, -80); g.quadraticCurveTo(82, -40, 50, -40); g.lineTo(-50, -40); g.quadraticCurveTo(-82, -40, -82, -80); g.closePath(); };
    const aleta = (s) => (g) => { g.moveTo(s * 78, -230); g.quadraticCurveTo(s * 178, -150, s * 168, -12); g.quadraticCurveTo(s * 120, -30, s * 78, -70); g.closePath(); };
    vol(g, piel, aleta(-1), p.rojo, { d: 9 }); vol(g, piel, aleta(1), p.rojo, { d: 9 });
    vol(g, piel, (g) => { g.moveTo(-46, -44); g.lineTo(46, -44); g.lineTo(64, 14); g.lineTo(-64, 14); g.closePath(); }, p.metal, { d: 7 });          // tobera
    vol(g, piel, fus, p.blanco, { d: 16, brillo: [-44, -420, 22], deco: (g) => {
      g.fillStyle = p.rojo; g.beginPath(); g.rect(-120, -700, 240, 262); g.fill();                                   // cono rojo
      g.fillStyle = p.oro; g.beginPath(); g.rect(-120, -446, 240, 14); g.fill();
      g.fillStyle = p.oro; g.beginPath(); g.rect(-120, -96, 240, 12); g.fill();                                      // aro dorado bajo (sin cruzar la aleta)
      g.fillStyle = tono(p.blanco, -0.12); for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(-52 + i * 34 + (i > 1 ? 16 : 0), -190, 4, 0, TAU); g.fill(); }   // remaches
    } });
    // aleta frontal (de canto) y ventana
    vol(g, piel, rrp(-13, -200, 26, 190, 10), tono(p.rojo, -0.12), { d: 4 });
    vol(g, piel, circ(0, -318, 52), p.oro, { d: 6 });
    vol(g, piel, circ(0, -318, 38), p.vidrio, { d: 7, borde: false, deco: (g) => { g.fillStyle = p.vidrioLuz; g.globalAlpha = 0.55; g.beginPath(); g.ellipse(-12, -332, 16, 9, -0.6, 0, TAU); g.fill(); g.globalAlpha = 1; } });
  });
}
function llama(lt, L, p, piel) {
  if (L <= 2) return;
  const f = 1 + 0.12 * Math.sin(lt * 41) + 0.07 * Math.sin(lt * 67 + 1.3), Lf = L * f, w = 58;
  const gota = (k, ww) => { ctx.beginPath(); ctx.moveTo(-ww, 8); ctx.bezierCurveTo(-ww * 0.95, 8 + Lf * k * 0.45, -ww * 0.25, 8 + Lf * k * 0.8, 0, 8 + Lf * k); ctx.bezierCurveTo(ww * 0.25, 8 + Lf * k * 0.8, ww * 0.95, 8 + Lf * k * 0.45, ww, 8); ctx.closePath(); };
  if (piel === 'insideOut') { const gr = ctx.createLinearGradient(0, 8, 0, 8 + Lf); gr.addColorStop(0, p.fuego); gr.addColorStop(0.55, p.fuego2); gr.addColorStop(1, 'rgba(240,122,42,0)'); gota(1, w); ctx.fillStyle = gr; ctx.fill(); }
  else { gota(1, w); ctx.fillStyle = p.fuego2; ctx.fill(); gota(0.72, w * 0.78); ctx.fillStyle = p.fuego; ctx.fill(); }
  gota(0.42, w * 0.5); ctx.fillStyle = p.fuegoIn; ctx.fill();
}
function humo(lt, k, p, ancho = 1) {
  if (k <= 0) return;
  ctx.fillStyle = p.humo;
  for (let i = 0; i < 14; i++) {
    const ph = (lt * 0.55 + rnd(i * 3.1)) % 1, lado = i % 2 ? 1 : -1, x = lado * (40 + ph * 300 * ancho) * (0.6 + rnd(i) * 0.6), y = 10 - ph * 70 + rnd(i + 9) * 30, r = 34 + ph * 110 * (0.7 + rnd(i + 4) * 0.5);
    ctx.globalAlpha = k * (1 - ph) * 0.85; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
export function cohete(lt, o = {}) {
  const { x = 540, y = 1200, s = 1, piel = 'stick', fuego = 0, humo: hu = 0, ang = 0 } = o, p = pal(piel), B = bloque('espacio.cohete', o);
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s);
  humo(lt, hu, p); llama(lt, fuego * 300, p, piel); pegar(cohSprite(piel), COH.ox, COH.oy);
  ctx.restore(); cerrarBloque(B);
}

// =============================================================================================
// ROVER (seis ruedas, mástil con cámaras, brazo con taladro, RTG atrás) — y = suelo.
// o: { x, y, s, piel, dir (1 mira a la derecha), avance (px recorridos → giro de ruedas), brazo 0..1, mirar -1..1, taladro 0..1 }
// =============================================================================================
const RUEDA_R = 46;
function ruedaSprite(piel) {
  const p = pal(piel), R = RUEDA_R;
  return sprite('esp-rueda-' + piel, 2 * R + 12, 2 * R + 12, (g) => {
    g.translate(R + 6, R + 6);
    vol(g, piel, circ(0, 0, R), tono(p.metalOsc, -0.25), { d: 5 });
    g.strokeStyle = tono(p.metal, 0.15); g.lineWidth = 6; g.lineCap = 'round';
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 12, Math.sin(a) * 12); g.lineTo(Math.cos(a + 0.35) * (R - 9), Math.sin(a + 0.35) * (R - 9)); g.stroke(); }
    vol(g, piel, circ(0, 0, 14), p.metal, { d: 3, borde: false });
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 4; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * (R - 4), Math.sin(a) * (R - 4)); g.lineTo(Math.cos(a) * R, Math.sin(a) * R); g.stroke(); }   // garras
  });
}
const ROV = { w: 640, h: 300, ox: 330, oy: 290 };
function roverSprite(piel) {
  const p = pal(piel);
  return sprite('esp-rover-' + piel, ROV.w, ROV.h, (g) => {
    g.translate(ROV.ox, ROV.oy);   // origen = suelo bajo el centro; el chasis va de y −250 a −140
    vol(g, piel, (g) => { g.moveTo(-200, -150); g.lineTo(-290, -170); g.lineTo(-300, -232); g.lineTo(-205, -238); g.closePath(); }, p.metal, { d: 7, deco: (g) => {   // RTG con aletas
      g.strokeStyle = tono(p.metal, -0.3); g.lineWidth = 5; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-215 - i * 17, -236); g.lineTo(-215 - i * 17, -155); g.stroke(); } } });
    vol(g, piel, rrp(-200, -252, 395, 112, 18), p.blanco, { d: 12, brillo: [-120, -232, 18], deco: (g) => {
      g.fillStyle = p.oro; g.fillRect(-200, -176, 395, 36);                                                     // banda de lámina dorada
      g.strokeStyle = p.oroOsc; g.lineWidth = 3; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(-190 + i * 45, -174); g.lineTo(-170 + i * 45, -142); g.stroke(); }
      g.fillStyle = tono(p.blanco, -0.14); g.fillRect(-200, -252, 395, 10);
    } });
    vol(g, piel, rrp(-150, -282, 120, 32, 8), tono(p.blanco, -0.08), { d: 5 });                                  // cajas de la cubierta
    vol(g, piel, rrp(-10, -274, 70, 24, 6), p.metal, { d: 4 });
    vol(g, piel, (g) => { g.ellipse(-60, -300, 46, 14, -0.15, 0, TAU); }, tono(p.blanco, -0.04), { d: 4 });        // antena de alta ganancia
    vol(g, piel, rrp(-66, -298, 12, 22, 4), p.metal, { d: 2, borde: false });
  });
}
function cabezaMastil(piel) {
  const p = pal(piel);
  return sprite('esp-mastil-' + piel, 130, 80, (g) => {
    g.translate(50, 40); g.scale(1.15, 1.15);
    vol(g, piel, rrp(-44, -26, 96, 50, 12), p.blanco, { d: 6, brillo: [-24, -16, 8] });
    for (const cx of [22, 42]) { vol(g, piel, circ(cx, 0, 11), p.vidrio, { d: 2, borde: false }); g.fillStyle = p.vidrioLuz; g.globalAlpha = 0.7; g.beginPath(); g.arc(cx - 3, -3, 3.5, 0, TAU); g.fill(); g.globalAlpha = 1; }
    vol(g, piel, rrp(-30, -36, 24, 12, 4), p.oro, { d: 2, borde: false });
  });
}
export function barra(x1, y1, x2, y2, w, color) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke(); }
/** geometría del brazo en coordenadas locales (mirando a +x, suelo en y = 0): plegado (0) → extendido al suelo (1) */
export function brazoRover(brazo) {
  const k = clamp(brazo), e = k * k * (3 - 2 * k), hom = [196, -196], a1 = lerp(1.35, 0.35, e), a2 = lerp(-3.2, 0.85, e), L1 = 135, L2 = 120;   // plegado: guardado delante del chasis
  const cod = [hom[0] + Math.cos(a1) * L1, hom[1] + Math.sin(a1) * L1], mun = [cod[0] + Math.cos(a1 + a2) * L2, cod[1] + Math.sin(a1 + a2) * L2];
  return { hom, cod, mun };
}
export function rover(lt, o = {}) {
  const { x = 540, y = 1200, s = 1, piel = 'stick', dir = 1, avance = 0, brazo = 0, mirar = 0, taladro = 0 } = o, p = pal(piel), B = bloque('espacio.rover', o);
  const giro = avance / RUEDA_R, bob = Math.sin(avance * 0.045) * 2.5, rs = ruedaSprite(piel), lw = tono(p.metalOsc, -0.1);
  ctx.save(); ctx.translate(x, y); ctx.scale(s * dir, s);
  const ruedas = [-175, 0, 175];
  ctx.globalAlpha = 0.55; for (const rx of ruedas) { ctx.save(); ctx.translate(rx + 22, -RUEDA_R - 8); ctx.rotate(giro); ctx.drawImage(rs, -rs.width / 2, -rs.height / 2); ctx.restore(); } ctx.globalAlpha = 1;   // lado lejano
  ctx.translate(0, bob);
  // mástil (detrás del chasis) y cabeza de cámaras que mira
  barra(140, -240, 140, -470, 15, tono(p.blanco, -0.1));
  ctx.save(); ctx.translate(140, -490); ctx.scale(1 + mirar * 0.18, 1); const cm = cabezaMastil(piel); ctx.drawImage(cm, -50, -40); ctx.restore();
  pegar(roverSprite(piel), ROV.ox, ROV.oy);
  // suspensión rocker-bogie
  ctx.translate(0, -bob);
  const piv = [-30, -150 + bob], bog = [88, -104];
  barra(piv[0], piv[1], -175, -RUEDA_R, 13, lw); barra(piv[0], piv[1], bog[0], bog[1], 13, lw); barra(bog[0], bog[1], 0, -RUEDA_R, 11, lw); barra(bog[0], bog[1], 175, -RUEDA_R, 11, lw);
  for (const rx of ruedas) { ctx.save(); ctx.translate(rx, -RUEDA_R); ctx.rotate(giro); ctx.drawImage(rs, -rs.width / 2, -rs.height / 2); ctx.restore(); }
  // brazo robótico: plegado (0) → extendido hasta el suelo delante (1)
  ctx.translate(0, bob);
  const { hom, cod, mun } = brazoRover(brazo);
  barra(hom[0], hom[1], cod[0], cod[1], 14, tono(p.blanco, -0.12)); barra(cod[0], cod[1], mun[0], mun[1], 12, tono(p.blanco, -0.12));
  ctx.fillStyle = p.metal; ctx.beginPath(); ctx.arc(mun[0], mun[1], 22, 0, TAU); ctx.fill(); ctx.fillStyle = p.oro; ctx.beginPath(); ctx.arc(mun[0], mun[1], 9, 0, TAU); ctx.fill();
  if (taladro > 0) {   // broca que vibra + polvo
    const vib = Math.sin(lt * 90) * 2.5 * taladro; barra(mun[0] + vib, mun[1] + 18, mun[0] + vib, mun[1] + 48, 7, p.metalOsc);
    ctx.fillStyle = tono(p.marte, 0.15); for (let i = 0; i < 9; i++) { const ph = (lt * 1.7 + rnd(i * 5.3)) % 1; ctx.globalAlpha = taladro * (1 - ph) * 0.8; ctx.beginPath(); ctx.arc(mun[0] + (rnd(i) - 0.5) * 120 * ph, mun[1] + 52 - ph * 50, 5 + ph * 9, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  ctx.restore(); cerrarBloque(B);
  return { mano: [x + mun[0] * s * dir, y + (mun[1] + bob) * s] };
}

// =============================================================================================
// TELESCOPIO — y = suelo. o: { x, y, s, piel, ang (rad, inclinación del tubo; −0.6 = apunta arriba a la derecha), dir }
// =============================================================================================
function tuboSprite(piel) {
  const p = pal(piel);
  return sprite('esp-tubo-' + piel, 460, 130, (g) => {
    g.translate(150, 65);
    vol(g, piel, (g) => { g.moveTo(-120, -26); g.lineTo(250, -42); g.lineTo(250, 42); g.lineTo(-120, 26); g.closePath(); }, p.blanco, { d: 9, brillo: [80, -22, 14], deco: (g) => { g.fillStyle = p.navy; g.fillRect(-130, -50, 70, 100); g.fillStyle = p.oro; g.fillRect(60, -50, 14, 100); } });
    vol(g, piel, rrp(240, -50, 40, 100, 10), p.oro, { d: 5 });                                        // aro del objetivo
    vol(g, piel, rrp(-150, -14, 40, 28, 6), p.metal, { d: 3 });                                       // ocular
    vol(g, piel, rrp(20, -70, 110, 18, 8), p.metal, { d: 3 });                                        // buscador
  });
}
export function telescopio(lt, o = {}) {
  const { x = 540, y = 1200, s = 1, piel = 'stick', ang = -0.55, dir = 1 } = o, p = pal(piel), B = bloque('espacio.telescopio', o);
  ctx.save(); ctx.translate(x, y); ctx.scale(s * dir, s);
  const m = [0, -270], pata = tono(p.metal, -0.05);
  barra(m[0], m[1], -130, 0, 12, pata); barra(m[0], m[1], 120, 0, 12, pata); barra(m[0], m[1], 25, 0, 14, tono(pata, 0.12));
  ctx.fillStyle = p.metalOsc; ctx.beginPath(); ctx.arc(m[0], m[1], 20, 0, TAU); ctx.fill();
  ctx.save(); ctx.translate(m[0], m[1] - 18); ctx.rotate(ang + Math.sin(lt * 0.7) * 0.01); ctx.drawImage(tuboSprite(piel), -150, -65); ctx.restore();
  ctx.restore(); cerrarBloque(B);
}

// =============================================================================================
// PLANETA — o: { x, y, r, piel, tipo: 'tierra'|'luna'|'marte'|'saturno', giro (rad/seg de rotación de la superficie),
//                fase 0..1 (0 llena, 0.5 media, 0.8 media luna), luz [-1..1, -1..1] }
// =============================================================================================
const PR = 220;   // radio del sprite base
function superficie(tipo, piel) {
  const p = pal(piel);
  return sprite(`esp-sup-${tipo}-${piel}`, PR * 4, PR * 2, (g, w, h) => {
    const base = { tierra: p.mar, luna: p.luna, marte: p.marte, saturno: '#E2B872' }[tipo] || p.luna;
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const tile = (f) => { for (const dx of [-w / 2, 0, w / 2, w]) { g.save(); g.translate(dx, 0); f(); g.restore(); } };   // se repite cada media textura (y lo que cruza el borde también): gira sin costura
    if (tipo === 'tierra') tile(() => {
      g.fillStyle = p.tierraV;
      for (let i = 0; i < 7; i++) { const cx = rnd(i * 7.3) * w / 2, cy = h * (0.22 + rnd(i * 3.7) * 0.56), rx = 50 + rnd(i) * 70; g.beginPath(); for (let k = 0; k < 14; k++) { const a = k / 14 * TAU, rr = rx * (0.65 + rnd(i * 13 + k) * 0.5); g.lineTo(cx + Math.cos(a) * rr * 1.25, cy + Math.sin(a) * rr * 0.85); } g.closePath(); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,0.75)';
      for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(rnd(i * 2.9 + 1) * w / 2, h * (0.15 + rnd(i * 4.1) * 0.7), 40 + rnd(i) * 60, 9, 0, 0, TAU); g.fill(); }
      g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, w / 2, h * 0.035); g.fillRect(0, h * 0.97, w / 2, h * 0.03);
    });
    if (tipo === 'luna' || tipo === 'marte') tile(() => {
      const osc = tipo === 'luna' ? p.lunaOsc : p.marteOsc;
      if (tipo === 'marte') { g.fillStyle = osc; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(rnd(i * 5.1) * w / 2, h * (0.3 + rnd(i * 2.3) * 0.4), 80 + rnd(i) * 60, 26, rnd(i + 3) - 0.5, 0, TAU); g.fill(); } g.fillStyle = '#FFF6DE'; g.fillRect(0, 0, w / 2, h * 0.06); }
      for (let i = 0; i < 16; i++) { const cx = rnd(i * 9.7) * w / 2, cy = h * (0.12 + rnd(i * 6.1) * 0.76), r = 10 + rnd(i * 2) * 26;
        g.fillStyle = osc; g.beginPath(); g.ellipse(cx, cy, r, r * 0.85, 0, 0, TAU); g.fill(); g.fillStyle = tono(base, 0.15); g.beginPath(); g.ellipse(cx + r * 0.25, cy + r * 0.25, r * 0.55, r * 0.4, 0, 0, TAU); g.fill(); }
    });
    if (tipo === 'saturno') tile(() => { for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? '#C9965A' : '#F0D49A'; g.fillRect(0, h * (0.12 + i * 0.11), w / 2, h * 0.05); } });
  });
}
function sombraEsfera(piel, tipo) {
  return sprite(`esp-sombra-${piel}-${tipo}`, PR * 2 + 80, PR * 2 + 80, (g) => {
    g.translate(PR + 40, PR + 40);
    const disco = circ(0, 0, PR);
    if (piel === 'insideOut') {
      g.save(); g.beginPath(); disco(g); g.clip();
      const gr = g.createRadialGradient(-PR * 0.4, -PR * 0.45, PR * 0.1, 0, 0, PR * 1.05); gr.addColorStop(0, 'rgba(255,255,255,0.32)'); gr.addColorStop(0.45, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(10,10,40,0.6)');
      g.fillStyle = gr; g.fillRect(-PR, -PR, 2 * PR, 2 * PR); g.restore();
      if (tipo === 'tierra') { g.beginPath(); disco(g); g.lineWidth = 10; g.strokeStyle = 'rgba(79,209,232,0.55)'; g.stroke(); }   // atmósfera
      g.beginPath(); disco(g); g.lineWidth = 5; g.strokeStyle = 'rgba(20,10,40,0.45)'; g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.ellipse(-PR * 0.45, -PR * 0.5, PR * 0.16, PR * 0.07, -0.7, 0, TAU); g.fill();
    } else {
      g.save(); g.beginPath(); disco(g); g.clip();
      g.beginPath(); g.rect(-900, -900, 1800, 1800); circ(-PR * 0.22, -PR * 0.22, PR)(g); g.fillStyle = 'rgba(10,12,30,0.30)'; g.fill('evenodd');
      g.beginPath(); g.rect(-900, -900, 1800, 1800); circ(PR * 0.06, PR * 0.06, PR)(g); g.fillStyle = 'rgba(255,255,255,0.14)'; g.fill('evenodd');
      g.restore();
      if (tipo === 'tierra') { g.beginPath(); disco(g); g.lineWidth = 8; g.strokeStyle = 'rgba(159,211,236,0.55)'; g.stroke(); }
    }
  });
}
function anillo(piel, r, mitad) {   // anillo de saturno: mitad 'atras' | 'delante'
  ctx.save(); ctx.scale(1, 0.28); ctx.beginPath();
  if (mitad === 'atras') ctx.rect(-r * 2.2, -r * 2.2, r * 4.4, r * 2.2); else ctx.rect(-r * 2.2, 0, r * 4.4, r * 2.2);
  ctx.clip(); ctx.lineWidth = r * 0.22; ctx.strokeStyle = piel === 'insideOut' ? 'rgba(240,212,154,0.9)' : '#E3B341'; ctx.beginPath(); ctx.arc(0, 0, r * 1.75, 0, TAU); ctx.stroke();
  ctx.lineWidth = r * 0.07; ctx.strokeStyle = piel === 'insideOut' ? 'rgba(201,150,90,0.9)' : '#C98A1C'; ctx.beginPath(); ctx.arc(0, 0, r * 1.5, 0, TAU); ctx.stroke(); ctx.restore();
}
export function planeta(lt, o = {}) {
  const { x = 540, y = 800, r = 220, piel = 'stick', tipo = 'tierra', giro = 0.12, fase = 0, inclina = -0.35 } = o, B = bloque('espacio.planeta', o);
  const sup = superficie(tipo, piel), k = r / PR, off = ((lt * giro * PR) % (PR * 2) + PR * 2) % (PR * 2);
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  if (tipo === 'saturno') { ctx.save(); ctx.rotate(inclina); anillo(piel, PR, 'atras'); ctx.restore(); }
  const sh = sombraEsfera(piel, tipo);
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, PR, 0, TAU); ctx.clip(); ctx.drawImage(sup, -PR - off, -PR);
  if (fase > 0) ctx.drawImage(sh, -sh.width / 2, -sh.height / 2);   // con fase, el volumen va DEBAJO de la sombra nocturna (sin brillo en el lado oscuro)
  if (fase > 0) {   // fase: sombra nocturna que entra desde la derecha (media luna con fase ≈ 0,8)
    ctx.fillStyle = piel === 'insideOut' ? 'rgba(11,18,40,0.88)' : 'rgba(14,20,40,0.9)';
    ctx.beginPath(); ctx.rect(-PR, -PR, 2 * PR, 2 * PR); ctx.arc(-PR * 2 * fase * 1.02, 0, PR, 0, TAU); ctx.fill('evenodd');
  }
  ctx.restore();
  if (!(fase > 0)) ctx.drawImage(sh, -sh.width / 2, -sh.height / 2);
  if (tipo === 'saturno') { ctx.save(); ctx.rotate(inclina); anillo(piel, PR, 'delante'); ctx.restore(); }
  ctx.restore(); cerrarBloque(B);
}

// =============================================================================================
// HALO pre-renderizado (sustituye a fx.glow en piezas: un drawImage, sin gradiente por cuadro)
// =============================================================================================
function haloSprite(color, key) {
  return sprite('esp-halo-' + key, 256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, color); gr.addColorStop(0.35, color.replace(/[\d.]+\)$/, '0.35)')); gr.addColorStop(1, color.replace(/[\d.]+\)$/, '0)')); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });
}
export function halo(x, y, r, color = 'rgba(255,217,138,0.9)', alpha = 0.6, key = 'oro') {
  const h = haloSprite(color, key); const a = ctx.globalAlpha; ctx.globalAlpha = a * alpha; ctx.drawImage(h, x - r, y - r, 2 * r, 2 * r); ctx.globalAlpha = a;   // composición normal: «screen» en un área grande cuesta caro sin GPU
}

// =============================================================================================
// SOL — o: { x, y, r, piel }
// =============================================================================================
function solSprite(piel) {
  const p = pal(piel);
  return sprite('esp-sol-' + piel, 520, 520, (g) => {
    g.translate(260, 260);
    if (piel === 'insideOut') {
      const gr = g.createRadialGradient(-50, -50, 10, 0, 0, 170); gr.addColorStop(0, '#FFFBE6'); gr.addColorStop(0.5, '#FFD43B'); gr.addColorStop(1, '#F07A2A');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 170, 0, TAU); g.fill();
      g.fillStyle = 'rgba(240,122,42,0.25)'; for (let i = 0; i < 40; i++) { const a = rnd(i) * TAU, rr = Math.sqrt(rnd(i + 50)) * 150; g.beginPath(); g.arc(Math.cos(a) * rr, Math.sin(a) * rr, 6 + rnd(i + 9) * 8, 0, TAU); g.fill(); }
      g.lineWidth = 5; g.strokeStyle = 'rgba(200,80,20,0.5)'; g.beginPath(); g.arc(0, 0, 170, 0, TAU); g.stroke();
    } else vol(g, piel, circ(0, 0, 170), '#FFD43B', { d: 18, deco: (g) => { g.fillStyle = p.oro; for (let i = 0; i < 12; i++) { const a = rnd(i) * TAU, rr = Math.sqrt(rnd(i + 50)) * 130; g.beginPath(); g.arc(Math.cos(a) * rr, Math.sin(a) * rr, 9 + rnd(i + 9) * 10, 0, TAU); g.fill(); } } });
  });
}
/** rayos como 12 triángulos vectoriales por cuadro: mucho más barato sin GPU que rotar un sprite grande */
function rayos(piel, giro) {
  const p = pal(piel); ctx.fillStyle = piel === 'insideOut' ? 'rgba(255,212,59,0.85)' : p.oro; ctx.beginPath();
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + giro, l = i % 2 ? 270 : 300; ctx.moveTo(Math.cos(a - 0.11) * 190, Math.sin(a - 0.11) * 190); ctx.lineTo(Math.cos(a) * l, Math.sin(a) * l); ctx.lineTo(Math.cos(a + 0.11) * 190, Math.sin(a + 0.11) * 190); ctx.closePath(); }
  ctx.fill();
}
export function sol(lt, o = {}) {
  const { x = 540, y = 700, r = 170, piel = 'stick' } = o, B = bloque('espacio.sol', o), k = r / 170;
  halo(x, y, r * 2.0, 'rgba(255,212,59,0.9)', 0.6, 'sol');
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  rayos(piel, lt * 0.25);
  const p = 1 + Math.sin(lt * 2.2) * 0.012; ctx.scale(p, p); const sp = solSprite(piel); ctx.drawImage(sp, -260, -260);
  ctx.restore(); cerrarBloque(B);
}

// =============================================================================================
// AGUJERO NEGRO — disco de acreción que gira, anillo de fotones, lente por encima. o: { x, y, r, piel }
// =============================================================================================
function discoSprite(piel) {
  return sprite('esp-disco-' + piel, 600, 600, (g) => {
    g.translate(300, 300);
    if (piel === 'insideOut') {
      const gr = g.createRadialGradient(0, 0, 90, 0, 0, 290); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,212,59,1)'); gr.addColorStop(0.6, 'rgba(240,122,42,0.9)'); gr.addColorStop(1, 'rgba(214,40,57,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 290, 0, TAU); g.arc(0, 0, 95, 0, TAU, true); g.fill();
    } else { for (const [r1, c] of [[290, '#E2574C'], [235, '#F2B23E'], [175, '#FFD43B'], [125, '#FFF6DE']]) { g.fillStyle = c; g.beginPath(); g.arc(0, 0, r1, 0, TAU); g.arc(0, 0, 95, 0, TAU, true); g.fill(); } }
    g.strokeStyle = piel === 'insideOut' ? 'rgba(90,20,10,0.35)' : 'rgba(28,28,34,0.35)'; g.lineWidth = 5;   // vetas que delatan el giro
    for (let i = 0; i < 26; i++) { const a = rnd(i) * TAU, r1 = 110 + rnd(i + 3) * 160; g.beginPath(); g.arc(0, 0, r1, a, a + 0.5 + rnd(i + 7) * 0.8); g.stroke(); }
  });
}
export function agujeroNegro(lt, o = {}) {
  const { x = 540, y = 760, r = 110, piel = 'stick' } = o, B = bloque('espacio.agujero-negro', o), k = r / 95, d = discoSprite(piel);
  halo(x, y, r * 2.7, 'rgba(240,140,60,0.9)', 0.45, 'disco');
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.rotate(-0.12);
  const parte = (arriba, sy) => { ctx.save(); ctx.beginPath(); if (arriba) ctx.rect(-320, -320, 640, 320); else ctx.rect(-320, 0, 640, 320); ctx.clip(); ctx.scale(1, sy); ctx.rotate(lt * 0.6); ctx.drawImage(d, -300, -300); ctx.restore(); };
  parte(true, 0.26);                                                                         // mitad de atrás del disco
  ctx.save(); ctx.beginPath(); ctx.rect(-320, -320, 640, 320); ctx.clip(); ctx.scale(0.62, 0.62); ctx.rotate(lt * 0.6); ctx.drawImage(d, -300, -300); ctx.restore();   // lente: el disco de atrás se ve por encima
  ctx.fillStyle = '#05060A'; ctx.beginPath(); ctx.arc(0, 0, 95, 0, TAU); ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = piel === 'insideOut' ? 'rgba(255,240,200,0.95)' : '#FFF6DE'; ctx.beginPath(); ctx.arc(0, 0, 99, 0, TAU); ctx.stroke();   // anillo de fotones
  parte(false, 0.26);                                                                        // mitad de delante tapa el agujero
  ctx.restore(); cerrarBloque(B);
}

// =============================================================================================
// METEORITO — roca que gira + cola. o: { x, y, s, piel, ang (dirección del viaje, rad), cola 0..1 }
// =============================================================================================
function rocaSprite(piel) {
  const p = pal(piel);
  return sprite('esp-roca-' + piel, 220, 220, (g) => {
    g.translate(110, 110);
    const forma = (g) => { for (let i = 0; i < 11; i++) { const a = i / 11 * TAU, rr = 70 + rnd(i * 4.4) * 26; i ? g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); };
    vol(g, piel, forma, '#8A7A6A', { d: 12, brillo: [-30, -36, 12], deco: (g) => { for (let i = 0; i < 6; i++) { const cx = (rnd(i * 3) - 0.5) * 100, cy = (rnd(i * 5) - 0.5) * 100, r = 8 + rnd(i) * 12; g.fillStyle = '#6A5C50'; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill(); g.fillStyle = '#A0907E'; g.beginPath(); g.arc(cx + 3, cy + 3, r * 0.5, 0, TAU); g.fill(); } } });
    void p;
  });
}
export function meteorito(lt, o = {}) {
  const { x = 540, y = 700, s = 1, piel = 'stick', ang = 2.4, cola = 1 } = o, p = pal(piel), B = bloque('espacio.meteorito', o);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.save(); ctx.rotate(ang + Math.PI);   // la cola sale hacia atrás del viaje (eje +x local)
  const L = 520 * cola * (1 + Math.sin(lt * 30) * 0.04);
  const cono = (w, l) => { ctx.beginPath(); ctx.moveTo(0, -w); ctx.quadraticCurveTo(l * 0.5, -w * 0.55, l, 0); ctx.quadraticCurveTo(l * 0.5, w * 0.55, 0, w); ctx.closePath(); };
  if (piel === 'insideOut') { const gr = ctx.createLinearGradient(0, 0, L, 0); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.2, 'rgba(255,212,59,0.85)'); gr.addColorStop(0.6, 'rgba(240,122,42,0.5)'); gr.addColorStop(1, 'rgba(214,40,57,0)'); cono(80, L); ctx.fillStyle = gr; ctx.fill(); }
  else { cono(80, L); ctx.fillStyle = p.fuego2; ctx.fill(); cono(58, L * 0.72); ctx.fillStyle = p.fuego; ctx.fill(); cono(34, L * 0.4); ctx.fillStyle = p.fuegoIn; ctx.fill(); }
  ctx.restore();
  ctx.rotate(lt * 1.4); const rs = rocaSprite(piel); ctx.drawImage(rs, -110, -110);
  ctx.restore(); cerrarBloque(B);
}

// =============================================================================================
// GALAXIA espiral — o: { x, y, r, piel, inclina 0..1 (achatado) }
// =============================================================================================
function galaxiaSprite(piel) {
  return sprite('esp-galaxia-' + piel, 640, 640, (g) => {
    g.translate(320, 320);
    const cols = piel === 'insideOut' ? ['rgba(79,209,232,0.8)', 'rgba(229,122,138,0.75)', 'rgba(255,255,255,0.9)'] : ['#FFF6DE', '#F2B23E', '#9FD3EC'];
    for (let i = 0; i < 900; i++) {
      const brazo = i % 2, t = rnd(i * 1.3), a = t * 3.6 * Math.PI + brazo * Math.PI + (rnd(i * 7.7) - 0.5) * 0.7, rr = 20 + t * 280 + (rnd(i * 3.3) - 0.5) * 34;
      g.fillStyle = cols[i % 3]; g.globalAlpha = piel === 'insideOut' ? 0.5 + rnd(i) * 0.5 : 1; g.beginPath(); g.arc(Math.cos(a) * rr, Math.sin(a) * rr, 1.6 + rnd(i * 2.1) * 3.2 * (1 - t * 0.6), 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
    if (piel === 'insideOut') { const gr = g.createRadialGradient(0, 0, 0, 0, 0, 110); gr.addColorStop(0, 'rgba(255,250,230,1)'); gr.addColorStop(0.4, 'rgba(255,212,59,0.6)'); gr.addColorStop(1, 'rgba(255,212,59,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 110, 0, TAU); g.fill(); }
    else { g.fillStyle = '#F2B23E'; g.beginPath(); g.arc(0, 0, 52, 0, TAU); g.fill(); g.fillStyle = '#FFF6DE'; g.beginPath(); g.arc(-8, -8, 28, 0, TAU); g.fill(); }
  });
}
export function galaxia(lt, o = {}) {
  const { x = 540, y = 760, r = 300, piel = 'stick', inclina = 0.45 } = o, B = bloque('espacio.galaxia', o), k = r / 300;
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.4); ctx.scale(k, k * (1 - inclina * 0.6)); ctx.rotate(lt * 0.12); ctx.drawImage(galaxiaSprite(piel), -320, -320); ctx.restore();
  cerrarBloque(B);
}

// =============================================================================================
// SONDA (cuerpo de lámina dorada, dos paneles solares, antena, brazo de muestreo) — o: { x, y, s, piel, ang, propulsor 0..1 }
// =============================================================================================
function sondaSprite(piel) {
  const p = pal(piel);
  return sprite('esp-sonda-' + piel, 760, 420, (g) => {
    g.translate(380, 220);
    const panel = (sx) => (g) => { g.roundRect(sx > 0 ? 95 : -335, -62, 240, 124, 8); };
    for (const sx of [-1, 1]) {
      g.strokeStyle = tono(p.metal, 0.1); g.lineWidth = 10; g.beginPath(); g.moveTo(sx * 70, 0); g.lineTo(sx * 100, 0); g.stroke();
      vol(g, piel, panel(sx), p.panel, { d: 7, deco: (g) => { g.strokeStyle = p.panelLinea; g.globalAlpha = 0.55; g.lineWidth = 2.5; const x0 = sx > 0 ? 95 : -335;
        for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(x0 + i * 40, -62); g.lineTo(x0 + i * 40, 62); g.stroke(); } for (let j = 1; j < 3; j++) { g.beginPath(); g.moveTo(x0, -62 + j * 41); g.lineTo(x0 + 240, -62 + j * 41); g.stroke(); } g.globalAlpha = 1; } });
    }
    vol(g, piel, rrp(-78, -78, 156, 156, 12), p.oro, { d: 12, brillo: [-40, -50, 14], deco: (g) => {   // lámina dorada arrugada
      g.strokeStyle = p.oroOsc; g.lineWidth = 3; for (let i = 0; i < 12; i++) { const a = rnd(i) * TAU, x0 = (rnd(i + 4) - 0.5) * 140, y0 = (rnd(i + 8) - 0.5) * 140; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + Math.cos(a) * 34, y0 + Math.sin(a) * 34); g.stroke(); } } });
    g.strokeStyle = tono(p.blanco, -0.15); g.lineWidth = 8; g.beginPath(); g.moveTo(0, -78); g.lineTo(0, -112); g.stroke();
    vol(g, piel, (g) => { g.ellipse(0, -124, 70, 24, 0, 0, TAU); }, p.blanco, { d: 5 });                    // antena de alta ganancia
    g.strokeStyle = tono(p.blanco, -0.1); g.lineWidth = 9; g.beginPath(); g.moveTo(20, 78); g.lineTo(60, 150); g.lineTo(60, 178); g.stroke();   // brazo de muestreo
    vol(g, piel, circ(60, 186, 20), p.metal, { d: 4 });
  });
}
export function sonda(lt, o = {}) {
  const { x = 540, y = 700, s = 1, piel = 'stick', ang = -0.15, propulsor = 0 } = o, p = pal(piel), B = bloque('espacio.sonda', o);
  ctx.save(); ctx.translate(x, y + Math.sin(lt * 1.1) * 6); ctx.rotate(ang + Math.sin(lt * 0.6) * 0.03); ctx.scale(s, s);
  if (propulsor > 0) { ctx.fillStyle = p.fuegoIn; for (let i = 0; i < 4; i++) { const ph = (lt * 3 + i / 4) % 1; ctx.globalAlpha = propulsor * (1 - ph); ctx.beginPath(); ctx.arc(-60 - ph * 90, 70 + ph * 30, 6 + ph * 14, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
  ctx.drawImage(sondaSprite(piel), -380, -220);
  const gl = (Math.sin(lt * 1.3) + 1) / 2; ctx.fillStyle = `rgba(255,255,255,${0.12 + gl * 0.25})`; ctx.beginPath(); ctx.rect(95 + gl * 180, -62, 24, 124); ctx.fill();   // reflejo que barre el panel
  ctx.restore(); cerrarBloque(B);
}

// =============================================================================================
// DESTELLO — estrella de 4 puntas + aro, con envolvente propia. o: { x, y, r, t0 (inicio), dur, color }
// =============================================================================================
export function destello(lt, o = {}) {
  const { x = 540, y = 700, r = 120, t0 = 0, dur = 0.9, piel = 'stick' } = o, u = (lt - t0) / dur;
  if (u < 0 || u > 1) return;
  const B = bloque('espacio.destello', o), e = u < 0.25 ? u / 0.25 : 1 - (u - 0.25) / 0.75, k = r * (0.5 + 0.5 * Math.min(1, u * 4)), c = piel === 'insideOut' ? '#FFFFFF' : '#FFF6DE';
  halo(x, y, k * 1.6, 'rgba(255,233,168,0.95)', e * 0.8, 'destello');
  ctx.save(); ctx.translate(x, y); ctx.rotate(u * 0.5); ctx.globalAlpha = e; ctx.fillStyle = c;
  for (const [l, w] of [[k, k * 0.11], [k * 0.55, k * 0.07]]) { for (let i = 0; i < 2; i++) { ctx.save(); ctx.rotate(i * Math.PI / 2 + (w < k * 0.1 ? Math.PI / 4 : 0)); ctx.beginPath(); ctx.moveTo(-l, 0); ctx.lineTo(0, -w); ctx.lineTo(l, 0); ctx.lineTo(0, w); ctx.closePath(); ctx.fill(); ctx.restore(); } }
  ctx.globalAlpha = e * (1 - u); ctx.lineWidth = 4; ctx.strokeStyle = piel === 'insideOut' ? '#FFD43B' : '#F2B23E'; ctx.beginPath(); ctx.arc(0, 0, k * (0.35 + u * 0.6), 0, TAU); ctx.stroke();
  ctx.restore(); cerrarBloque(B);
}

// =============================================================================================
// FONDOS del mundo espacio (un sprite grande pintado UNA vez + poquitas cosas por cuadro)
// =============================================================================================
const FW = W + 600, FH = H + 600;
function cieloSprite(piel) {   // degradado PERIÓDICO (arriba = abajo) + nebulosa + estrellas: se repite en vertical sin costura
  return sprite('esp-cielo-' + piel, FW, FH, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, FH), [a, b] = piel === 'insideOut' ? ['#0B1226', '#1A1640'] : ['#0C1428', '#16244A'];
    gr.addColorStop(0, a); gr.addColorStop(0.5, b); gr.addColorStop(1, a); g.fillStyle = gr; g.fillRect(0, 0, FW, FH);
    if (piel === 'insideOut') for (let i = 0; i < 7; i++) {   // nebulosa suave rosa/cian del canal (lejos de los bordes de arriba y abajo)
      const cx = rnd(i * 3.3) * FW, cy = 420 + rnd(i * 5.7) * (FH - 840), rr = 260 + rnd(i) * 300, c = i % 2 ? '229,122,138' : '79,209,232';
      const ng = g.createRadialGradient(cx, cy, 0, cx, cy, rr); ng.addColorStop(0, `rgba(${c},0.16)`); ng.addColorStop(1, `rgba(${c},0)`); g.fillStyle = ng; g.fillRect(cx - rr, cy - rr, 2 * rr, 2 * rr);
    }
    for (let i = 0; i < 420; i++) { g.globalAlpha = 0.35 + rnd(i * 1.9) * 0.6; g.fillStyle = i % 9 ? '#FFF6DE' : (piel === 'insideOut' ? '#4FD1E8' : '#F2B23E'); g.beginPath(); g.arc(rnd(i * 4.1) * FW, 4 + rnd(i * 6.3) * (FH - 8), 0.8 + rnd(i * 2.7) * 2.4, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
  });
}
/** fondo ESPACIO. o: { piel, cam: [dx, dy] (la cámara: el cielo hace paralaje y se repite sin fin) } */
export function fondoEspacio(lt, o = {}) {
  const { piel = 'stick', cam = [0, 0] } = o;
  const cs = cieloSprite(piel), oy = ((-cam[1] * 0.15) % FH + FH) % FH;
  ctx.drawImage(cs, -300 - cam[0] * 0.15, -300 + oy); if (oy > 0) ctx.drawImage(cs, -300 - cam[0] * 0.15, -300 + oy - FH);
  ctx.fillStyle = '#FFF6DE';
  for (let i = 0; i < 24; i++) { const tw = 0.35 + 0.65 * Math.abs(Math.sin(lt * 1.5 + i * 1.9)); ctx.globalAlpha = tw; const x = rnd(i * 8.8 + 1) * W, y = rnd(i * 3.9 + 2) * H - cam[1] * 0.3; ctx.beginPath(); ctx.arc(x, ((y % H) + H) % H, 2.5 + rnd(i) * 2.5, 0, TAU); ctx.fill(); }
  ctx.globalAlpha = 1;
}
/** estelas de velocidad (la cámara sube rápido): rayas finas que bajan. v = px/s de la cámara */
export function estelas(lt, v, o = {}) {
  const k = clamp(v / 2500); if (k <= 0.02) return;
  ctx.save(); ctx.strokeStyle = o.color || '#FFF6DE'; ctx.lineCap = 'round';
  for (let i = 0; i < 14; i++) { const x = 60 + rnd(i * 6.1) * (W - 120), L = 80 + rnd(i * 2.3) * 220 * k, y = ((rnd(i * 4.7) * (H + 400) + lt * v * (0.6 + rnd(i) * 0.6)) % (H + 400)) - 200;
    ctx.globalAlpha = 0.18 + 0.4 * k * rnd(i * 9.1); ctx.lineWidth = 2 + rnd(i * 3.3) * 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + L); ctx.stroke(); }
  ctx.restore();
}
function marteSprite(piel) {
  const p = pal(piel), io = piel === 'insideOut';
  return sprite('esp-marte-' + piel, FW, FH, (g) => {
    g.translate(300, 300);   // coordenadas de escena dentro del sprite
    const sky = g.createLinearGradient(0, -300, 0, 1000);
    if (io) { sky.addColorStop(0, '#E9C9A0'); sky.addColorStop(1, '#F6DDBA'); } else { sky.addColorStop(0, '#171B36'); sky.addColorStop(0.7, '#3A2A3E'); sky.addColorStop(1, '#6A3B34'); }
    g.fillStyle = sky; g.fillRect(-300, -300, FW, 1300 + 300);
    if (!io) for (let i = 0; i < 40; i++) { g.globalAlpha = 0.3 + rnd(i) * 0.5; g.fillStyle = '#FFF6DE'; g.beginPath(); g.arc(rnd(i * 4.4) * W, rnd(i * 2.2) * 700, 1.5 + rnd(i * 3) * 2, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
    const colina = (y0, amp, col, seed) => { g.fillStyle = col; g.beginPath(); g.moveTo(-300, 1700); for (let x = -300; x <= W + 300; x += 60) g.lineTo(x, y0 - amp * (0.5 + 0.5 * Math.sin(x * 0.004 + seed) * Math.cos(x * 0.0017 + seed * 2))); g.lineTo(W + 300, 1700); g.closePath(); g.fill(); };
    colina(1010, 120, io ? '#D9A07A' : '#4A2A30', 1.3); colina(1090, 80, io ? '#CF8A5E' : '#5A2E2A', 4.1);
    const suelo = g.createLinearGradient(0, 1130, 0, 1620); suelo.addColorStop(0, io ? '#D98E5E' : '#6E3626'); suelo.addColorStop(1, io ? '#C9774A' : '#4E2418');
    g.fillStyle = suelo; g.fillRect(-300, 1130, FW, 800);
    for (let i = 0; i < 40; i++) { const x = rnd(i * 5.5) * W, y = 1150 + Math.pow(rnd(i * 7.1), 1.6) * 560, r = 5 + (y - 1130) * 0.035 * (0.5 + rnd(i)); g.fillStyle = io ? (i % 2 ? p.marteOsc : '#E7A57A') : (i % 2 ? '#3E1C14' : '#7E4430'); g.beginPath(); g.ellipse(x, y, r * 1.6, r, 0, 0, TAU); g.fill(); }
  });
}
/** fondo MARTE: stick = atardecer marciano oscuro (mundo oscuro del canal); insideOut = día color caramelo (mundo claro) */
export function fondoMarte(lt, o = {}) {
  const { piel = 'stick' } = o; ctx.drawImage(marteSprite(piel), -300, -300);
  ctx.fillStyle = piel === 'insideOut' ? 'rgba(255,240,220,0.55)' : 'rgba(255,200,160,0.25)';
  for (let i = 0; i < 18; i++) { const ph = (lt * 0.08 + rnd(i * 2.2)) % 1; ctx.globalAlpha = Math.sin(ph * Math.PI); ctx.beginPath(); ctx.arc(W * (1 - ph) - 60 + rnd(i) * 120, 900 + rnd(i * 3) * 500, 2 + rnd(i * 5) * 3, 0, TAU); ctx.fill(); }   // polvo que vuela
  ctx.globalAlpha = 1;
}
function plataformaSprite(piel) {
  const p = pal(piel), io = piel === 'insideOut';
  return sprite('esp-plataforma-' + piel, FW, FH, (g) => {
    g.translate(300, 300);
    const sky = g.createLinearGradient(0, -300, 0, 1240);
    if (io) { sky.addColorStop(0, '#6E8FC9'); sky.addColorStop(0.6, '#BFD8EE'); sky.addColorStop(1, '#F6D9B0'); } else { sky.addColorStop(0, '#14213D'); sky.addColorStop(1, '#1D3557'); }
    g.fillStyle = sky; g.fillRect(-300, -300, FW, 1540 + 300);
    if (!io) for (let i = 0; i < 46; i++) { g.globalAlpha = 0.4 + rnd(i + 3) * 0.5; g.fillStyle = '#FFF6DE'; g.beginPath(); g.arc(rnd(i + 3 * 91) * W, 240 + rnd(i + 3 * 57) * 800, 2.5 + rnd(i + 3) * 3.5, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
    // torre de lanzamiento (celosía) a la izquierda del cohete
    const tc = io ? '#5A6782' : '#2C3E63', tx = 250;
    g.fillStyle = tc; g.fillRect(tx - 46, 360, 18, 880); g.fillRect(tx + 28, 360, 18, 880);
    g.strokeStyle = tc; g.lineWidth = 8; for (let yy = 380; yy < 1230; yy += 70) { g.beginPath(); g.moveTo(tx - 37, yy); g.lineTo(tx + 37, yy + 70); g.moveTo(tx + 37, yy); g.lineTo(tx - 37, yy + 70); g.stroke(); }
    g.fillRect(tx + 28, 560, 190, 14); g.fillRect(tx + 28, 820, 190, 14); g.fillStyle = p.rojo; g.beginPath(); g.arc(tx, 350, 10, 0, TAU); g.fill();
    // suelo y plataforma
    g.fillStyle = io ? '#D9CEB4' : '#1B2A44'; g.fillRect(-300, 1240, FW, 700); g.fillStyle = io ? '#B9AB8C' : '#24365A'; g.fillRect(-300, 1240, FW, 16);
    g.fillStyle = io ? '#8A93A6' : '#2A3550'; g.fillRect(380, 1200, 320, 46); g.fillStyle = io ? '#6F788C' : '#22304A'; g.fillRect(380, 1236, 320, 10);
  });
}
/** fondo PLATAFORMA de lanzamiento (torre + plataforma). stick = noche del canal; insideOut = atardecer claro */
export function fondoPlataforma(lt, o = {}) { const { piel = 'stick' } = o; ctx.drawImage(plataformaSprite(piel), -300, -300); }

/** registro de las piezas de la fase 2: id → función (para la hoja, el contrato y el medidor de CPU) */
export const PIEZAS_ESPACIO = {
  'espacio.cohete': (lt, o) => cohete(lt, { fuego: 0.8, humo: 0.6, ...o }),
  'espacio.rover': (lt, o) => rover(lt, { avance: lt * 60, brazo: 0.5 + 0.5 * Math.sin(lt), ...o }),
  'espacio.telescopio': telescopio,
  'espacio.planeta': planeta,
  'espacio.sol': sol,
  'espacio.agujero-negro': agujeroNegro,
  'espacio.meteorito': meteorito,
  'espacio.galaxia': galaxia,
  'espacio.sonda': (lt, o) => sonda(lt, { propulsor: 0.8, ...o }),
  'espacio.destello': (lt, o) => destello(lt, { t0: Math.floor(lt), dur: 0.9, ...o }),
};
export const FONDOS_ESPACIO = { 'fondo.espacio': fondoEspacio, 'fondo.marte': fondoMarte, 'fondo.plataforma': fondoPlataforma };
void H;
