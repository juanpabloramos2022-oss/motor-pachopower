// catalogo-demo.js — escenas de MUESTRA del catálogo (fase 1). catalogo.html?...
//   escena=patada&piel=stick|insideOut   PRUEBA REINA: «uno patea, el otro cae» (4,6 s), con puerta de identidad
//   hoja=acciones&piel=stick|insideOut   hoja de la familia ACCIONES: las 19 acciones en su momento clave
//   accion=<id>&piel=...                 una acción sola en bucle (muestra de pieza para el contrato)
import { W, H, setCtx, lerp, seg, eob, rnd, TAU } from './core/lib.js';
import { accion, faseEn, ACCIONES, LISTA_ACCIONES, stickPose, insideOutPose, RASGOS, REPOSO } from './core/acciones.js';
import { heroeStick, heroeInsideOut, poseBase } from './core/figura.js';
import { compilar, conActuacion } from './core/actuacion.js';
import { fallbackBonito } from './core/fallback.js';
import { fondoDato, suelo } from './core/fondos.js';
import { nocheCanal, interiorIO } from './core/fondos.js';
import { contactShadow } from './core/fx.js';
import { impacto } from './core/skills-motion.js';
import { instrumentarOP, abrirBloque, cerrarBloque } from './core/identidad.js';
import { cohete, rover, brazoRover, estelas, telescopio, planeta, sol, agujeroNegro, meteorito, galaxia, sonda, destello, fondoEspacio, fondoMarte, fondoPlataforma, PIEZAS_ESPACIO, FONDOS_ESPACIO, halo } from './core/espacio.js';
import { eio, clamp } from './core/lib.js';
import { cerebro, amigdala, pulmones, corazon as corazonC, estomago, intestino, ojo, pielCapas, hueso, bacteria, celula, glandula, microscopio, chispas, lupa, fondoCuerpo, PIEZAS_CUERPO, FONDOS_CUERPO } from './core/cuerpo.js';
import { EMOCIONES } from './core/actuacion.js';
import { ESPECIES_RECETA, ornitorrinco, rana, medusa } from './core/receta-especie.js';
import { huevo, relojArena, cristalesHielo, arcoiris, fondoRio, PIEZAS_OBJETOS, FONDOS_OBJETOS } from './core/objetos.js';
import { barco, muralla, piramide, templo, letrina, daga, calendarioMaya, ciudadSumergida, panPompeya, fondoMar, fondoDesierto, fondoVolcan, fondoCiudadNoche, fondoBosque, fondoTunel, PIEZAS_HISTORIA, FONDOS_PLANETA, ESCENARIO } from './core/historia.js';
import { ajolote, raton, rataTopo, pulpo, pez, abeja, reno, tardigrado, camaronMantis, fosil, flechas, camaraLab, fondoAgua, fondoLaboratorio, fondoCampo, fondoMadriguera, fondoNieve, PIEZAS_ANIMALES, FONDOS_ANIMALES, HABITAT } from './core/animales.js';

const Q = new URLSearchParams(location.search), PIEL = Q.get('piel') === 'insideOut' ? 'insideOut' : 'stick';
const cv = document.getElementById('cv'), RS = +(Q.get('rs') || 1);
if (RS !== 1) { cv.width = Math.round(1080 * RS); cv.height = Math.round(1920 * RS); }
const g = cv.getContext('2d', { willReadFrequently: true }); setCtx(g);
await document.fonts.load('900 100px Inter');
const ESCENA = Q.get('escena'), HOJA = Q.get('hoja'), ACC = Q.get('accion'), PERF = Q.get('perf');

// ---------- subtítulo de producción (marcador: palabra clave en tinta sobre caja amarilla) ----------
function subtitulo(t, chunks, cy = 1360) {
  const c = chunks.find((c) => t >= c.s && t < c.e); if (!c) return;
  const B = abrirBloque('subtitulo', { estilo: 'marcador' }), size = 132, lt = t - c.s;
  g.save(); g.font = `900 ${size}px Inter`; g.letterSpacing = '-2px'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.lineJoin = 'round';
  const sp = size * 0.36, ws = c.words.map((w) => ({ ...w, w: g.measureText(w.txt).width })), width = ws.reduce((a, w) => a + w.w, 0) + sp * (ws.length - 1);
  const sc = (lt < 0.2 && c.s > 0 ? lerp(0.65, 1, eob(seg(lt, 0, 0.2))) : 1) * Math.min(1, 800 / width);
  g.translate(470, cy); g.scale(sc, sc); let x = -width / 2;
  for (const w of ws) {
    g.save(); g.translate(x, 0);
    if (w.hi) { g.save(); g.translate(w.w / 2, 2); g.rotate(-0.022); g.beginPath(); g.roundRect(-w.w / 2 - 18, -60, w.w + 36, 120, 20); g.fillStyle = '#FFD43B'; g.fill(); g.restore(); g.fillStyle = '#1C1C22'; g.fillText(w.txt, 0, 0); }
    else { g.lineWidth = 30; g.strokeStyle = '#1A1A1E'; g.strokeText(w.txt, 0, 10); g.strokeText(w.txt, 0, 0); g.fillStyle = '#FFFFFF'; g.fillText(w.txt, 0, 0); }
    g.restore(); x += w.w + sp;
  }
  g.restore(); cerrarBloque(B);
}
const bloque = (txt, s, e) => ({ s, e, words: txt.split(' ').map((w) => ({ txt: w.replace('*', ''), hi: w.startsWith('*') })) });
const mundo = (lt, luz) => (PIEL === 'stick' ? nocheCanal(lt, { luz }) : interiorIO(lt));
const escenaProd = (fn) => { g.save(); g.translate(540, 900); g.scale(1.08, 1.08); g.translate(-540, -900); fn(); g.restore(); };
const dibujar = (pose, o) => (PIEL === 'stick' ? stickPose(pose, o) : insideOutPose(pose, { ...o, s: o.h / 692, t: o.t ?? 0, luz: { x: 1000, y: 200, color: '#FFE6B0' } }));

// ---------- PRUEBA REINA: uno patea, el otro cae ----------
const DUR_PATADA = 4.6, T0 = 0.6;                                   // la patada arranca en 0,6 s; contacto en 0,6 + 0,55
const CHUNKS = [bloque('Uno *patea', 0, 1.6), bloque('y el otro *cae.', 1.6, DUR_PATADA)];
function patada(t) {
  g.setTransform(RS, 0, 0, RS, 0, 0); g.globalAlpha = 1; g.letterSpacing = '0px';
  escenaProd(() => {
    mundo(t, [520, 900]);
    const ta = t - T0, pa = ta < 0 ? accion('patear', 0) : accion('patear', ta);
    const pb = ta < 0 ? accion('recibir-patada', 0) : accion('recibir-patada', ta);
    contactShadow(290, 1168, 220, 0.32); contactShadow(550 + (ta > 1 ? 120 : 0), 1168, 220 + (ta > 1 ? 160 : 0), 0.32);
    dibujar(pa, { x: 290, y: 1160, h: 540, dir: 1, t });
    dibujar(pb, { x: 545, y: 1160, h: 500, dir: -1, rasgo: 'pelo', t });          // secundario: menor escala + un rasgo tinta
    impacto(t, T0 + ACCIONES.patear.contacto, { x: 515, y: 1160 - 300, r: 120, seed: 4 });   // golpe: impacto de skills-motion (producción)
    impacto(t, T0 + 1.15, { x: 600, y: 1150, r: 90, seed: 7, fuerza: 0.6 });                 // la caída toca el suelo
  });
  subtitulo(t, CHUNKS);
}
// ---------- HOJA de la familia ACCIONES ----------
function hoja() {
  g.setTransform(RS, 0, 0, RS, 0, 0); mundo(0.5, null);
  const cols = 4, filas = Math.ceil(LISTA_ACCIONES.length / cols), cw = W / cols, ch = (H - 120) / filas;
  LISTA_ACCIONES.forEach((id, i) => {
    const A = ACCIONES[id], tk = A.contacto ?? (A.fases.contacto[0] + A.fases.contacto[1]) / 2, cx = (i % cols) * cw + cw / 2, cy = 120 + Math.floor(i / cols) * ch + ch * 0.86;
    g.save(); g.strokeStyle = PIEL === 'stick' ? 'rgba(255,246,222,0.12)' : 'rgba(27,34,48,0.12)'; g.lineWidth = 3; g.strokeRect((i % cols) * cw + 6, 120 + Math.floor(i / cols) * ch + 6, cw - 12, ch - 12); g.restore();
    const pose = accion(id, id.startsWith('recibir') || id.startsWith('caer') || id === 'resbalar' ? A.dur * 0.9 : tk), acostado = Math.abs(pose.rot) > 60;
    g.save(); g.beginPath(); g.rect((i % cols) * cw + 6, 120 + Math.floor(i / cols) * ch + 6, cw - 12, ch - 12); g.clip();   // cada acción en su celda
    const k = PIEL === 'insideOut' ? 0.82 : 1;   // la figura Inside Out es ~1,2× más alta que el palito para la misma h
    const hh = ch * (acostado ? 0.42 : 0.62) * k;   // acostado: más chico, subido y corrido hacia los pies para que quepa entero sobre la etiqueta
    dibujar(pose, { x: cx + (acostado ? Math.sign(pose.rot) * -0.12 * hh : 0), y: cy - (acostado ? ch * 0.16 : 0), h: hh, dir: 1, t: tk }); g.restore();
    g.save(); g.font = `800 ${Math.min(30, Math.floor(30 * (cw - 20) / (id.length * 17)))}px Inter`; g.textAlign = 'center'; g.fillStyle = PIEL === 'stick' ? '#FFF6DE' : '#1B2230'; g.fillText(id, cx, cy + 34); g.restore();
  });
  g.save(); g.font = '900 50px Inter'; g.textAlign = 'center'; g.fillStyle = PIEL === 'stick' ? '#FFD43B' : '#1B2230';
  g.fillText(`ACCIONES · ${PIEL === 'stick' ? 'STICK · person()' : 'INSIDE OUT · rayos X'}`, W / 2, 80); g.restore();
}
// ---------- una acción sola en bucle ----------
function una(t) {
  g.setTransform(RS, 0, 0, RS, 0, 0); escenaProd(() => { mundo(t, [540, 900]); contactShadow(540, 1168, 220, 0.32); dibujar(accion(ACC, t), { x: 540, y: 1160, h: 540, dir: 1, t }); });
  subtitulo(t, [bloque(`*${ACC}`, 0, 99)]);
}

// ---------- director de actuación moviendo la piel del canal (emociones) ----------
const S_DIR = compilar(['curiosidad .7 @0.6', 'asombro .85 @2.2', 'alivio .7 @3.8'], { perfil: PIEL === 'stick' ? 'stick' : 'insideOut' });
const POSE_DIR = conActuacion(S_DIR, (t) => poseBase(t, { blinkSeed: 5 }), { heroX: 360, els: () => ({}) });
function director(t) {
  g.setTransform(RS, 0, 0, RS, 0, 0);
  escenaProd(() => { mundo(t, [540, 900]); contactShadow(360, 1168, 220, 0.32);
    if (PIEL === 'stick') heroeStick(t, 360, 1160, 0.78, POSE_DIR, { mirada: () => [700, 900] }); else heroeInsideOut(t, 360, 1160, 0.78, POSE_DIR, { mirada: () => [700, 900], luz: { x: 1000, y: 200, color: '#FFE6B0' } }); });
  subtitulo(t, [bloque('El *director', 0, 2.2), bloque('mueve al *héroe', 2.2, 5.2)]);
}
// ---------- fallback bonito (cuando el gráfico no está dominado) ----------
function fallback(t) {
  g.setTransform(RS, 0, 0, RS, 0, 0);
  escenaProd(() => { fondoDato(t, { foco: [620, 760] }); suelo(1240);
    fallbackBonito(t, { silueta: 'planeta', x: 660, y: 760, r: 200, color: '#C9973F' });
    contactShadow(250, 1168, 220, 0.32);
    if (PIEL === 'stick') stickPose(accion('señalar', 0.8), { x: 250, y: 1160, h: 540, dir: 1 }); else insideOutPose(accion('señalar', 0.8), { x: 250, y: 1160, s: 0.78, dir: 1, t }); });
  fallbackBonito(t, { silueta: null, dato: '16 MILLONES DE KM', datoY: 1380 });   // el dato gigante ES la capa de subtítulo (zona baja, como el video 3)
}
// ---------- hoja de SECUNDARIOS: misma piel, varía escala y un rasgo aprobado ----------
function secundarios() {
  g.setTransform(RS, 0, 0, RS, 0, 0); mundo(0.5, null);
  const vars = [[null, 1], ['pelo', 0.92], ['barba', 1], ['moño', 0.86]];
  vars.forEach(([r, k], i) => { const x = 150 + i * 260, y = 1250, pose = accion('señalar', 0.8);
    if (PIEL === 'stick') stickPose(pose, { x, y, h: 460 * k, dir: 1, rasgo: r }); else insideOutPose(pose, { x, y, s: 0.5 * k, dir: 1, rasgo: r, t: 1 });
    g.save(); g.font = '800 34px Inter'; g.textAlign = 'center'; g.fillStyle = PIEL === 'stick' ? '#FFF6DE' : '#1B2230'; g.fillText(r || 'héroe', x, y + 60); g.fillText(`× ${k}`, x, y + 100); g.restore(); });
  g.save(); g.font = '900 50px Inter'; g.textAlign = 'center'; g.fillStyle = PIEL === 'stick' ? '#FFD43B' : '#1B2230';
  g.fillText('SECUNDARIOS · escala + un rasgo', W / 2, 300); g.font = '700 34px Inter'; g.fillText(`rasgos aprobados: ${RASGOS.join(' · ')} — sin accesorios`, W / 2, 360); g.restore();
}

// =============================================================================================
// FASE 2 · ESPACIO
// =============================================================================================
const io = PIEL === 'insideOut';
// ---------- hoja de la familia ESPACIO: todas las piezas en su celda, misma piel ----------
function hojaEspacio(t = 1.3) {
  g.setTransform(RS, 0, 0, RS, 0, 0); fondoEspacio(0.5, { piel: PIEL });
  const celdas = [
    ['cohete', () => cohete(t, { x: 0, y: 55, s: 0.36, piel: PIEL, fuego: 0.8, humo: 0.2 })],
    ['rover', () => rover(t, { x: -10, y: 105, s: 0.44, piel: PIEL, brazo: 1, avance: 40, mirar: 0.4 })],
    ['telescopio', () => telescopio(t, { x: -30, y: 110, s: 0.52, piel: PIEL })],
    ['tierra', () => planeta(t, { x: 0, y: 0, r: 120, piel: PIEL, tipo: 'tierra' })],
    ['media luna', () => planeta(t, { x: 0, y: 0, r: 120, piel: PIEL, tipo: 'luna', fase: 0.75 })],
    ['marte', () => planeta(t, { x: 0, y: 0, r: 120, piel: PIEL, tipo: 'marte' })],
    ['saturno', () => planeta(t, { x: 0, y: 0, r: 80, piel: PIEL, tipo: 'saturno' })],
    ['sol', () => sol(t, { x: 0, y: 0, r: 85, piel: PIEL })],
    ['agujero negro', () => agujeroNegro(t, { x: 0, y: 0, r: 42, piel: PIEL })],
    ['meteorito', () => meteorito(t, { x: 20, y: 10, s: 0.36, piel: PIEL, ang: 2.5 })],
    ['galaxia', () => galaxia(t, { x: 0, y: 0, r: 140, piel: PIEL })],
    ['sonda', () => sonda(t, { x: 0, y: 0, s: 0.42, piel: PIEL, propulsor: 0.7 })],
    ['destello', () => destello(t, { x: 0, y: 0, r: 110, t0: t - 0.2, piel: PIEL })],
    ['fondo marte', () => { g.save(); g.scale(0.3, 0.3); g.translate(-540, -1060); fondoMarte(t, { piel: PIEL }); rover(t, { x: 560, y: 1260, s: 0.9, piel: PIEL, dir: -1 }); g.restore(); }, true],
    ['fondo plataforma', () => { g.save(); g.scale(0.3, 0.3); g.translate(-540, -900); fondoPlataforma(t, { piel: PIEL }); cohete(t, { x: 540, y: 1200, s: 0.9, piel: PIEL }); g.restore(); }, true],
  ];
  const cols = 3, cw = W / cols, ch = (H - 130) / 5;
  celdas.forEach(([nom, fn, recorte], i) => {
    const x0 = (i % cols) * cw, y0 = 130 + Math.floor(i / cols) * ch;
    g.save(); g.beginPath(); g.roundRect(x0 + 8, y0 + 8, cw - 16, ch - 16, 18); g.clip();
    if (recorte) { g.fillStyle = '#000'; g.fillRect(x0, y0, cw, ch); }
    g.translate(x0 + cw / 2, y0 + ch * 0.46); fn(); g.restore();
    g.save(); g.strokeStyle = 'rgba(255,246,222,0.16)'; g.lineWidth = 3; g.beginPath(); g.roundRect(x0 + 8, y0 + 8, cw - 16, ch - 16, 18); g.stroke();
    g.font = '800 30px Inter'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 8; g.strokeStyle = '#0C1428'; g.strokeText(nom, x0 + cw / 2, y0 + ch - 28); g.fillStyle = '#FFF6DE'; g.fillText(nom, x0 + cw / 2, y0 + ch - 28); g.restore();
  });
  g.save(); g.font = '900 50px Inter'; g.textAlign = 'center'; g.fillStyle = '#FFD43B'; g.fillText(`ESPACIO · ${io ? 'INSIDE OUT' : 'STICK'}`, W / 2, 82); g.restore();
}
// ---------- medidor de CPU: UNA pieza sola sobre fondo liso (contrato f) ----------
function perf(t) {
  g.setTransform(RS, 0, 0, RS, 0, 0); g.fillStyle = '#14213D'; g.fillRect(0, 0, W, H);
  if (FONDOS_ESPACIO[PERF]) return FONDOS_ESPACIO[PERF](t, { piel: PIEL });
  if (FONDOS_CUERPO[PERF]) return FONDOS_CUERPO[PERF](t, { piel: PIEL, tipo: 'sangre' });
  if (FONDOS_ANIMALES[PERF]) return FONDOS_ANIMALES[PERF](t, { piel: PIEL });
  if (FONDOS_PLANETA[PERF]) return FONDOS_PLANETA[PERF](t, { piel: PIEL });
  if (FONDOS_OBJETOS[PERF]) return FONDOS_OBJETOS[PERF](t, { piel: PIEL });
  const fn = PIEZAS_ESPACIO[PERF] || PIEZAS_CUERPO[PERF] || PIEZAS_ANIMALES[PERF] || PIEZAS_HISTORIA[PERF] || ESPECIES_RECETA[PERF] || PIEZAS_OBJETOS[PERF];
  if (PERF === 'vacio' || !fn) return;
  // tamaño de PROTAGONISTA (el más caro con que se usa en escena)
  const o = { 'espacio.cohete': { y: 1300, s: 1, fuego: 1, humo: 1 }, 'espacio.rover': { y: 1200, s: 1.3, taladro: 1 }, 'espacio.telescopio': { y: 1200, s: 1.2 }, 'espacio.planeta': { r: 300 }, 'espacio.sol': { r: 170 }, 'espacio.agujero-negro': { r: 110 }, 'espacio.galaxia': { r: 380 }, 'espacio.sonda': { s: 1.2 }, 'espacio.meteorito': { s: 1.2 }, 'espacio.destello': { r: 200 },
    'cuerpo.cerebro': { s: 1.8, amigdala: 1 }, 'cuerpo.amigdala': { s: 3 }, 'cuerpo.pulmones': { s: 1.8 }, 'cuerpo.corazon': { s: 1.5 }, 'cuerpo.estomago': { s: 1.6 }, 'cuerpo.intestino': { s: 1.6 }, 'cuerpo.ojo': { r: 300 },
    'cuerpo.piel': { s: 1.6 }, 'cuerpo.hueso': { s: 1.4 }, 'cuerpo.bacteria': { s: 1.6 }, 'cuerpo.celula': { r: 300 }, 'cuerpo.glandula': { s: 1.6 }, 'cuerpo.microscopio': { y: 1250, s: 1.6 }, 'efecto.chispas': { r: 260 }, 'efecto.lupa': { r: 300 }, ...POS_ANIMAL }[PERF] || {};
  fn(t, { x: 540, y: 900, piel: PIEL, protagonista: true, ...o });
}
// ---------- ESCENA COHETE: ignición → despegue → la cámara lo sigue hasta el espacio (4,8 s) ----------
const DUR_COHETE = 4.8, CH_COH = [bloque('*Ignición', 0, 1.0), bloque('y *despega', 1.0, 2.4), bloque('al *espacio.', 2.4, DUR_COHETE)];
const subeCoh = (t) => 1060 * Math.pow(Math.max(0, (t - 1.0) / 1.4), 2.2);         // el cohete acelera (sin tope)
const camCoh = (t) => { const k = 110, v = (subeCoh(t) - 430) / k; return v > 30 ? subeCoh(t) - 430 : k * Math.log1p(Math.exp(v)) - k * Math.log1p(Math.exp(-430 / k)); };   // la cámara lo sigue (suave)
const tCam = (c) => { for (let t = 0; t < DUR_COHETE; t += 1 / 120) if (camCoh(t) >= c) return t; return DUR_COHETE; };
const COH_T_A = tCam(6), COH_T_B = tCam(300);                                   // ventana de la transición cielo → espacio
function escenaCohete(t) {
  g.setTransform(RS, 0, 0, RS, 0, 0); g.globalAlpha = 1;
  const sube = subeCoh(t), cam = camCoh(t), fade = clamp(cam / 300);
  escenaProd(() => {
    fondoEspacio(t, { piel: PIEL, cam: [0, -cam] });
    if (fade < 1) { g.save(); g.globalAlpha = 1 - fade; g.translate(0, cam); fondoPlataforma(t, { piel: PIEL }); g.restore(); }
    estelas(t, (camCoh(t + 1 / 60) - cam) * 60);
    const tierraY = 2950 - 820 * eio(clamp((t - 2.5) / 2.1));                    // el borde de la Tierra asoma abajo
    if (t > 2.5) planeta(t, { x: 540, y: tierraY, r: 980, piel: PIEL, tipo: 'tierra', giro: 0.02 });
    g.save(); g.translate(0, cam);
    if (fade < 1) { g.globalAlpha = 1 - fade;
      const p = accion('señalar', clamp(t - 0.4, 0, 0.8)); contactShadow(880, 1248, 180, 0.3);
      if (io) insideOutPose(p, { x: 880, y: 1240, s: 0.55, dir: -1, t, luz: { x: 540, y: 1100, color: '#FFE6B0' } }); else stickPose(p, { x: 880, y: 1240, h: 400, dir: -1 });
      g.globalAlpha = 1; }
    const tem = t > 0.6 && t < 2.2 ? Math.sin(t * 70) * 3 * clamp((t - 0.6) * 2) : 0;   // vibración del despegue
    cohete(t, { x: 540 + tem, y: 1200 - sube, s: 0.85, piel: PIEL, fuego: clamp((t - 0.45) / 0.4), humo: clamp((t - 0.5) / 0.6) * (1 - clamp((t - 1.9) / 0.6)), ang: 0.05 * clamp((t - 2.6) / 1.5), protagonista: true });
    if (t > 1.0 && t < 1.5) halo(540, 1220, 380, 'rgba(255,217,138,0.9)', 0.7 * (1 - (t - 1.0) / 0.5), 'despegue');
    g.restore();
  });
  subtitulo(t, CH_COH);
}
// ---------- ESCENA ROVER: entra, mira, extiende el brazo, taladra, destello en la muestra (5 s) ----------
const DUR_ROVER = 5.0, CH_ROV = [bloque('Un *rover', 0, 2.0), bloque('explora *Marte', 2.0, 3.4), bloque('y *taladra rocas.', 3.4, DUR_ROVER)];
const ROVER_X = 590, ROVER_S = 1.3, ROVER_X0 = 980, MANO = brazoRover(1).mun, ROCA_X = ROVER_X - MANO[0] * ROVER_S;
function escenaRover(t) {
  g.setTransform(RS, 0, 0, RS, 0, 0); g.globalAlpha = 1;
  const llega = eio(clamp(t / 2.0)), x = lerp(ROVER_X0, ROVER_X, llega);          // frame 0: el rover ya asoma (es el gancho)
  escenaProd(() => {
    fondoMarte(t, { piel: PIEL });
    contactShadow(x, 1206, 660, 0.3);
    g.fillStyle = io ? '#A44E2A' : '#3E1C14'; g.beginPath(); g.ellipse(ROCA_X, 1196, 84, 40, 0, 0, Math.PI * 2); g.fill();     // la roca a taladrar
    g.fillStyle = io ? '#C96A3E' : '#5E2E20'; g.beginPath(); g.ellipse(ROCA_X - 14, 1184, 54, 22, 0, 0, Math.PI * 2); g.fill();
    rover(t, { x, y: 1200, s: ROVER_S, piel: PIEL, dir: -1, avance: (x - ROVER_X) / ROVER_S, mirar: Math.sin(clamp((t - 2.0) / 0.8) * Math.PI) * 0.9, brazo: clamp((t - 2.6) / 0.8), taladro: t > 3.4 && t < 4.4 ? 1 : 0, protagonista: true });
    destello(t, { x: ROCA_X, y: 1170, r: 130, t0: 4.35, dur: 0.6, piel: PIEL });
  });
  subtitulo(t, CH_ROV);
}
// =============================================================================================
// FASE 3 · CUERPO
// =============================================================================================
function hojaCuerpo(t = 1.3) {
  g.setTransform(RS, 0, 0, RS, 0, 0); fondoCuerpo(0.5, { piel: PIEL });
  const o = { piel: PIEL };
  const celdas = [
    ['cerebro', () => cerebro(t, { ...o, x: 0, y: 0, s: 0.95, amigdala: 0.8 })], ['amígdala', () => amigdala(t, { ...o, x: 0, y: 0, s: 2.2 })], ['pulmones', () => pulmones(t, { ...o, x: 0, y: 20, s: 0.85 })],
    ['corazón', () => corazonC(t, { ...o, x: 0, y: 10, s: 0.62 })], ['estómago', () => estomago(t, { ...o, x: 0, y: 0, s: 0.66, deshace: 0.3 })], ['intestino', () => intestino(t, { ...o, x: 0, y: 0, s: 0.66 })],
    ['ojo', () => ojo(t, { ...o, x: 0, y: 0, r: 108 })], ['piel (capas)', () => pielCapas(t, { ...o, x: 0, y: 0, s: 0.66 })], ['hueso', () => hueso(t, { ...o, x: 0, y: 0, s: 0.66 })],
    ['bacteria', () => bacteria(t, { ...o, x: 10, y: 0, s: 0.95 })], ['célula', () => celula(t, { ...o, x: 0, y: 0, r: 115 })], ['glándula salival', () => glandula(t, { ...o, x: -20, y: 0, s: 0.66 })],
    ['microscopio', () => microscopio(t, { ...o, x: 0, y: 140, s: 0.62 })], ['chispas', () => chispas(t, { ...o, x: 0, y: 0, r: 120 })], ['lupa', () => lupa(t, { ...o, x: 30, y: -10, r: 95, desde: [-120, 110], contenido: (l) => estomago(l, { piel: PIEL, x: 0, y: 6, s: 0.36 }) })],
  ];
  const cols = 3, cw = W / cols, ch = (H - 130) / 5, txt = io ? '#5A2030' : '#FFF6DE';
  celdas.forEach(([nom, fn], i) => {
    const x0 = (i % cols) * cw, y0 = 130 + Math.floor(i / cols) * ch;
    g.save(); g.beginPath(); g.roundRect(x0 + 8, y0 + 8, cw - 16, ch - 16, 18); g.clip(); g.translate(x0 + cw / 2, y0 + ch * 0.44); fn(); g.restore();
    g.save(); g.strokeStyle = io ? 'rgba(90,32,48,0.18)' : 'rgba(255,246,222,0.16)'; g.lineWidth = 3; g.beginPath(); g.roundRect(x0 + 8, y0 + 8, cw - 16, ch - 16, 18); g.stroke();
    g.font = '800 30px Inter'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 8; g.strokeStyle = io ? '#F9DDE1' : '#2A0F1A'; g.strokeText(nom, x0 + cw / 2, y0 + ch - 28); g.fillStyle = txt; g.fillText(nom, x0 + cw / 2, y0 + ch - 28); g.restore();
  });
  g.save(); g.font = '900 50px Inter'; g.textAlign = 'center'; g.fillStyle = io ? '#C9566E' : '#FFD43B'; g.fillText(`CUERPO · ${io ? 'INSIDE OUT' : 'STICK'}`, W / 2, 82); g.restore();
}
// ---------- hoja de las 8 EMOCIONES del director de actuación (en sombra: Pablo aún no las vio en una hoja) ----------
const EMOS = Object.keys(EMOCIONES), POSE_EMO = Object.fromEntries(EMOS.map((em) => [em, conActuacion(compilar([`${em} 1 @0.1`], { perfil: PIEL === 'stick' ? 'stick' : 'insideOut' }), (t) => poseBase(t, { blinkSeed: 3 }), { heroX: 0, els: () => ({}) })]));
function hojaEmociones(t = 1.1) {
  g.setTransform(RS, 0, 0, RS, 0, 0); mundo(0.5, null);
  const cols = 4, cw = W / cols, ch = (H - 260) / 2;
  EMOS.forEach((em, i) => {
    const x = (i % cols) * cw + cw / 2, y = 180 + Math.floor(i / cols) * ch + ch * 0.82;
    if (PIEL === 'stick') heroeStick(t, x, y, 0.5, POSE_EMO[em], { mirada: () => [x + 300, y - 400] }); else heroeInsideOut(t, x, y, 0.5, POSE_EMO[em], { mirada: () => [x + 300, y - 400], luz: { x: 1000, y: 200, color: '#FFE6B0' } });
    g.save(); g.font = '800 34px Inter'; g.textAlign = 'center'; g.fillStyle = PIEL === 'stick' ? '#FFF6DE' : '#1B2230'; g.fillText(em, x, y + 60); g.restore();
  });
  g.save(); g.font = '900 50px Inter'; g.textAlign = 'center'; g.fillStyle = PIEL === 'stick' ? '#FFD43B' : '#1B2230'; g.fillText(`EMOCIONES · ${io ? 'INSIDE OUT' : 'STICK'}`, W / 2, 90);
  g.font = '700 32px Inter'; g.fillText('director de actuación (banco): en sombra, decide Pablo', W / 2, 140); g.restore();
}
// ---------- ESCENA DIGESTIÓN: come pan → lupa a la panza: el estómago lo deshace (5,4 s) ----------
const DUR_DIG = 5.4, CH_DIG = [bloque('Comes *pan', 0, 1.7), bloque('tu *estómago', 1.7, 3.5), bloque('lo *deshace.', 3.5, DUR_DIG)];
function escenaDigestion(t) {
  g.setTransform(RS, 0, 0, RS, 0, 0); g.globalAlpha = 1;
  const HX = 250, HY = 1160;
  escenaProd(() => {
    mundo(t, [700, 700]);
    const come = accion('comer', clamp(t, 0, 1.9) % (ACCIONES.comer.dur || 2)), pose = t < 1.9 ? come : { ...accion('comer', 0), mood: 'happy' };
    contactShadow(HX, HY + 8, 220, 0.32);
    if (io) insideOutPose(pose, { x: HX, y: HY, s: 0.74, dir: 1, t, luz: { x: 1000, y: 200, color: '#FFE6B0' } }); else stickPose(pose, { x: HX, y: HY, h: 520, dir: 1 });
    const panza = io ? [HX + 10, HY - 330] : [HX + 6, HY - 290];
    lupa(t, { x: 700, y: 640, r: 270, desde: panza, aparece: clamp((t - 1.5) / 0.45), piel: PIEL,
      contenido: (l) => { fondoCuerpo(l, { piel: PIEL }); estomago(l, { x: 0, y: 10, s: 1.05, piel: PIEL, deshace: clamp((l - 2.4) / 2.4), contrae: 1, protagonista: false }); } });
  });
  subtitulo(t, CH_DIG);
}
// ---------- ESCENA SUSTO: algo lo asusta → lupa a la cabeza: la amígdala se enciende y el corazón se acelera (5 s) ----------
const DUR_SUS = 5.0, CH_SUS = [bloque('Un *susto', 0, 1.6), bloque('y tu *amígdala', 1.6, 3.3), bloque('se *enciende.', 3.3, DUR_SUS)];
function escenaSusto(t) {
  g.setTransform(RS, 0, 0, RS, 0, 0); g.globalAlpha = 1;
  const HX = 280, HY = 1160;
  escenaProd(() => {
    mundo(t, [700, 700]);
    const pose = accion('caer-espaldas', clamp((t - 0.45) * 0.8, 0, 0.22));          // sobresalto: echa el cuerpo atrás y sube las manos (antic de la caída), sin caer
    contactShadow(HX, HY + 8, 220, 0.32);
    if (io) insideOutPose({ ...pose, mood: t > 0.5 ? 'scared' : 'calm' }, { x: HX, y: HY, s: 0.74, dir: 1, t, luz: { x: 1000, y: 200, color: '#FFE6B0' } });
    else stickPose({ ...pose, mood: t > 0.5 ? 'scared' : 'calm' }, { x: HX, y: HY, h: 520, dir: 1 });
    if (t > 0.4 && t < 1.3) chispas(t, { x: 560, y: 760, r: 110, piel: PIEL, intensidad: 1 - (t - 0.4) / 0.9 });          // el sobresalto
    const cabeza = io ? [HX + 10, HY - 640] : [HX + 10, HY - 470];
    lupa(t, { x: 720, y: 600, r: 270, desde: cabeza, aparece: clamp((t - 1.4) / 0.45), piel: PIEL,
      contenido: (l) => { fondoCuerpo(l, { piel: PIEL }); cerebro(l, { x: 0, y: -10, s: 1.15, piel: PIEL, actividad: 0.9, amigdala: clamp((l - 2.6) / 0.5) });
        if (l > 3.3) corazonC(l, { x: 150, y: 165, s: 0.3, piel: PIEL, bpm: 140 }); } });
  });
  subtitulo(t, CH_SUS);
}
// =============================================================================================
// FASE 4 · ANIMALES DE LA SERIE
// =============================================================================================
function hojaAnimales(t = 1.3) {
  g.setTransform(RS, 0, 0, RS, 0, 0);
  if (io) { g.fillStyle = '#EEF1F4'; g.fillRect(0, 0, W, H); } else nocheCanal(0.5, {});
  const o = { piel: PIEL };
  const celdas = [
    ['ajolote', 'fondo.agua', () => ajolote(t, { ...o, x: -10, y: 90, s: 0.62 })], ['ratón', 'fondo.laboratorio', () => raton(t, { ...o, x: -10, y: 90, s: 0.6 })], ['rata topo', 'planeta.madriguera', () => rataTopo(t, { ...o, x: -20, y: 70, s: 0.62, cava: 0.6 })],
    ['pulpo', 'fondo.agua', () => pulpo(t, { ...o, x: 0, y: 45, s: 0.5 })], ['pez', 'fondo.agua', () => pez(t, { ...o, x: 0, y: 0, s: 0.75 })], ['abeja', 'fondo.campo', () => abeja(t, { ...o, x: 0, y: 0, s: 0.85 })],
    ['reno', 'planeta.nieve', () => reno(t, { ...o, x: -30, y: 120, s: 0.5 })], ['tardígrado', 'fondo.agua', () => tardigrado(t, { ...o, x: -10, y: 70, s: 0.65 })], ['camarón mantis', 'fondo.agua', () => camaronMantis(t, { ...o, x: 20, y: 80, s: 0.55, golpe: 0.3 })],
    ['fósil', 'planeta.madriguera', () => fosil(t, { ...o, x: 0, y: 0, s: 0.48 })], ['flechas', 'planeta.madriguera', () => flechas(t, { ...o, x0: -130, y0: 40, x1: 130, y1: 40, curva: -80 })], ['cámara de lab', 'fondo.laboratorio', () => camaraLab(t, { ...o, x: 0, y: 100, s: 0.42 })],
    ['fondo agua', 'fondo.agua', null], ['fondo laboratorio', 'fondo.laboratorio', null], ['fondo campo', 'fondo.campo', null], ['madriguera', 'planeta.madriguera', null], ['nieve', 'planeta.nieve', null],
  ];
  const cols = 3, cw = W / cols, ch = (H - 130) / 6;
  celdas.forEach(([nom, fondo, fn], i) => {
    const x0 = (i % cols) * cw, y0 = 130 + Math.floor(i / cols) * ch;
    g.save(); g.beginPath(); g.roundRect(x0 + 8, y0 + 8, cw - 16, ch - 16, 18); g.clip();
    g.save(); g.translate(x0 + cw / 2, y0 + ch / 2); g.scale(fn ? 0.33 : 0.28, fn ? 0.33 : 0.28); g.translate(-540, fn ? -960 : -1000); FONDOS_ANIMALES[fondo](t, { piel: PIEL }); g.restore();
    if (fn) { g.translate(x0 + cw / 2, y0 + ch * 0.44); g.scale(0.84, 0.84); fn(); }
    g.restore();
    g.save(); g.strokeStyle = io ? 'rgba(27,34,48,0.18)' : 'rgba(255,246,222,0.16)'; g.lineWidth = 3; g.beginPath(); g.roundRect(x0 + 8, y0 + 8, cw - 16, ch - 16, 18); g.stroke();
    g.font = '800 30px Inter'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 8; g.strokeStyle = '#1A1A1E'; g.strokeText(nom, x0 + cw / 2, y0 + ch - 28); g.fillStyle = '#FFFFFF'; g.fillText(nom, x0 + cw / 2, y0 + ch - 28); g.restore();
  });
  g.save(); g.font = '900 50px Inter'; g.textAlign = 'center'; g.fillStyle = io ? '#1B2230' : '#FFD43B'; g.fillText(`ANIMALES · ${io ? 'INSIDE OUT' : 'STICK'}`, W / 2, 82); g.restore();
}
// ---------- ESCENA PULPO: entra nadando a chorro → lupa: sus tres corazones laten (5,2 s) ----------
const DUR_PUL = 5.2, CH_PUL = [bloque('El *pulpo', 0, 2.2), bloque('tiene tres *corazones.', 2.2, DUR_PUL)];
function escenaPulpo(t) {
  g.setTransform(RS, 0, 0, RS, 0, 0); g.globalAlpha = 1;
  const llega = eio(clamp(t / 1.8)), x = lerp(90, 330, llega),          // frame 0: el pulpo ya asoma (para el dedo)
    y = lerp(980, 900, llega) + Math.sin(t * 1.6) * 10;
  escenaProd(() => {
    fondoAgua(t, { piel: PIEL });
    pulpo(t, { x, y, s: 1.35, piel: PIEL, nada: 1 - clamp((t - 1.6) / 0.6), protagonista: true });
    lupa(t, { x: 750, y: 560, r: 250, desde: [x + 40, y - 120], aparece: clamp((t - 2.0) / 0.45), piel: PIEL,
      contenido: (l) => { fondoCuerpo(l, { piel: PIEL, tipo: 'sangre' }); for (const [cx, cy, k, bpm] of [[0, -60, 0.55, 60], [-115, 95, 0.4, 66], [115, 95, 0.4, 66]]) corazonC(l + cx * 0.001, { x: cx, y: cy, s: k, piel: PIEL, bpm }); } });
  });
  subtitulo(t, CH_PUL);
}
// ---------- ESCENA RATA TOPO: avanza por el túnel y cava con los dientes (5 s) ----------
const DUR_RTP = 5.0, CH_RTP = [bloque('La *rata topo', 0, 2.2), bloque('cava con los *dientes.', 2.2, DUR_RTP)];
function escenaRataTopo(t) {
  g.setTransform(RS, 0, 0, RS, 0, 0); g.globalAlpha = 1;
  const llega = eio(clamp(t / 2.0)), x = lerp(960, 480, llega), cava = clamp((t - 2.2) / 0.3);   // frame 0: media rata topo ya en cuadro
  escenaProd(() => {
    g.translate(0, -250);                                                                                              // el túnel sube al centro del cuadro
    fondoMadriguera(t, { piel: PIEL });
    g.fillStyle = io ? '#5A3A2A' : '#2A1E1A'; g.beginPath(); g.ellipse(140, 1090, 120, 140, 0, 0, TAU); g.fill();        // la pared de tierra que cava
    if (cava > 0) { g.fillStyle = io ? '#C8946A' : '#6A4A3A'; for (let i = 0; i < 12; i++) { const ph = (t * 1.4 + rnd(i * 2.3)) % 1; g.globalAlpha = cava * (1 - ph); g.beginPath(); g.arc(240 + ph * 160 * (0.5 + rnd(i)), 1120 - Math.sin(ph * Math.PI) * 140 * rnd(i * 3), 6 + rnd(i) * 8, 0, TAU); g.fill(); } g.globalAlpha = 1; }
    contactShadow(x, 1240, 380, 0.3);
    rataTopo(t, { x, y: 1236, s: 1.6, piel: PIEL, dir: -1, paso: (1 - llega) * 14 + (cava > 0 ? t * 3 : 0), cava, protagonista: true });
  });
  subtitulo(t, CH_RTP);
}
// =============================================================================================
// FASE 5 · HISTORIA Y PLANETA
// =============================================================================================
function hojaHistoria(t = 1.3) {
  g.setTransform(RS, 0, 0, RS, 0, 0); if (io) { g.fillStyle = '#F2EDE4'; g.fillRect(0, 0, W, H); } else nocheCanal(0.5, {});
  const o = { piel: PIEL };
  const celdas = [
    ['dromón', 'planeta.mar', () => barco(t, { ...o, x: 0, y: 60, s: 0.38, fuego: 0.8 })], ['muralla', 'planeta.bosque', () => muralla(t, { ...o, x: -10, y: 120, s: 0.38 })], ['pirámide', 'planeta.desierto', () => piramide(t, { ...o, x: 0, y: 130, s: 0.36 })],
    ['templo', 'planeta.ciudad-noche', () => templo(t, { ...o, x: 0, y: 130, s: 0.36 })], ['letrina romana', 'planeta.ciudad-noche', () => letrina(t, { ...o, x: 0, y: 90, s: 0.38 })], ['daga', 'planeta.tunel', () => daga(t, { ...o, x: 10, y: 0, s: 0.55 })],
    ['calendario maya', 'planeta.bosque', () => calendarioMaya(t, { ...o, x: 0, y: 0, r: 118 })], ['ciudad sumergida', 'fondo.agua', () => ciudadSumergida(t, { ...o, x: 0, y: 130, s: 0.36 })], ['pan de Pompeya', 'planeta.volcan', () => panPompeya(t, { ...o, x: 0, y: 0, r: 100, humea: 0.6 })],
    ['mar', 'planeta.mar', null], ['desierto', 'planeta.desierto', null], ['volcán', 'planeta.volcan', null], ['ciudad de noche', 'planeta.ciudad-noche', null], ['bosque', 'planeta.bosque', null], ['túnel', 'planeta.tunel', null],
  ];
  const cols = 3, cw = W / cols, ch = (H - 130) / 5;
  celdas.forEach(([nom, fondo, fn], i) => {
    const x0 = (i % cols) * cw, y0 = 130 + Math.floor(i / cols) * ch;
    g.save(); g.beginPath(); g.roundRect(x0 + 8, y0 + 8, cw - 16, ch - 16, 18); g.clip();
    g.save(); g.translate(x0 + cw / 2, y0 + ch / 2); g.scale(0.3, 0.3); g.translate(-540, -960); (FONDOS_PLANETA[fondo] || FONDOS_ANIMALES[fondo])(t, { piel: PIEL, erupcion: 0.8 }); g.restore();
    if (fn) { g.translate(x0 + cw / 2, y0 + ch * 0.44); fn(); }
    g.restore();
    g.save(); g.strokeStyle = io ? 'rgba(27,34,48,0.18)' : 'rgba(255,246,222,0.16)'; g.lineWidth = 3; g.beginPath(); g.roundRect(x0 + 8, y0 + 8, cw - 16, ch - 16, 18); g.stroke();
    g.font = '800 30px Inter'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 8; g.strokeStyle = '#1A1A1E'; g.strokeText(nom, x0 + cw / 2, y0 + ch - 28); g.fillStyle = '#FFFFFF'; g.fillText(nom, x0 + cw / 2, y0 + ch - 28); g.restore();
  });
  g.save(); g.font = '900 50px Inter'; g.textAlign = 'center'; g.fillStyle = io ? '#1B2230' : '#FFD43B'; g.fillText(`HISTORIA Y PLANETA · ${io ? 'INSIDE OUT' : 'STICK'}`, W / 2, 82); g.restore();
}
// ---------- ESCENA POMPEYA: el héroe señala el Vesubio en erupción → lupa al pan de Pompeya (5,4 s) ----------
const DUR_POM = 5.4, CH_POM = [bloque('El *Vesubio', 0, 1.8), bloque('y un *pan', 1.8, 3.4), bloque('de casi 2000 *años.', 3.4, DUR_POM)];
function escenaPompeya(t) {
  g.setTransform(RS, 0, 0, RS, 0, 0); g.globalAlpha = 1;
  escenaProd(() => {
    fondoVolcan(t, { piel: PIEL, erupcion: clamp(0.3 + t * 0.4) });
    const p = accion('señalar', clamp(t - 0.2, 0, 0.8)); contactShadow(250, 1248, 200, 0.3);
    if (io) insideOutPose(p, { x: 250, y: 1240, s: 0.74, dir: 1, t, luz: { x: 540, y: 560, color: '#FFB35C' } }); else stickPose(p, { x: 250, y: 1240, h: 560, dir: 1 });
    lupa(t, { x: 760, y: 800, r: 230, desde: [560, 1120], aparece: clamp((t - 1.8) / 0.45), piel: PIEL, fondo: io ? '#EAD7BF' : '#2A1E1A',
      contenido: (l) => panPompeya(l, { x: 0, y: 0, r: 165, piel: PIEL, humea: 0.4, protagonista: true }) });
  });
  subtitulo(t, CH_POM);
}
// ---------- ESCENA DROMÓN: la galera avanza remando y lanza fuego griego sobre el agua (5 s) ----------
const DUR_DRO = 5.0, CH_DRO = [bloque('Un *dromón', 0, 2.0), bloque('*Fuego griego.', 2.0, DUR_DRO)];
function escenaDromon(t) {
  g.setTransform(RS, 0, 0, RS, 0, 0); g.globalAlpha = 1;
  const llega = eio(clamp(t / 2.2)), x = lerp(60, 250, llega);
  escenaProd(() => {
    fondoMar(t, { piel: PIEL });
    barco(t, { x, y: 1000, s: 1.3, piel: PIEL, rema: 1.4 - llega * 0.6, fuego: clamp((t - 2.2) / 0.5), protagonista: true });
  });
  subtitulo(t, CH_DRO);
}
// ---------- ESCENA MIXTA (falsos positivos de la puerta): palito con pan en la mano + reno de tinta + lupa + casco fuera de foco (4 s) ----------
const DUR_MIX = 4.0, CH_MIX = [bloque('El *reno', 0, 2.0), bloque('come *líquenes.', 2.0, DUR_MIX)];
function escenaMixta(t) {
  g.setTransform(RS, 0, 0, RS, 0, 0); g.globalAlpha = 1;
  escenaProd(() => {
    fondoNieve(t, { piel: PIEL });
    reno(t, { x: 640, y: 1240, s: 1.45, piel: PIEL, dir: -1, paso: t * 3, protagonista: true });
    contactShadow(200, 1248, 180, 0.3);
    const p = { ...accion('comer', 0.6), mood: 'happy' };
    if (io) insideOutPose(p, { x: 200, y: 1240, s: 0.7, dir: 1, t }); else stickPose(p, { x: 200, y: 1240, h: 540, dir: 1 });
    lupa(t, { x: 300, y: 480, r: 170, desde: [470, 760], aparece: clamp((t - 1.6) / 0.4), piel: PIEL, fondo: io ? '#EAF2E4' : '#1F3A34',
      contenido: (l) => { g.fillStyle = io ? '#B9C97A' : '#7E8C4A'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(-90 + (i % 3) * 90, -70 + Math.floor(i / 3) * 70, 36, 22, i, 0, TAU); g.fill(); } } });
  });
  subtitulo(t, CH_MIX);
}
// ---------- ESCENA ESTRÉS (costo real, no pieza sola): fondo pesado + héroe + animal + lupa con órgano + efectos + subtítulos (4 s) ----------
const DUR_EST = 4.0, CH_EST = [bloque('Todo *junto', 0, 2.0), bloque('sin *GPU.', 2.0, DUR_EST)];
function escenaEstres(t) {
  g.setTransform(RS, 0, 0, RS, 0, 0); g.globalAlpha = 1;
  escenaProd(() => {
    fondoMar(t, { piel: PIEL });                                                                                       // el fondo más caro medido (olas en capas)
    barco(t, { x: 640, y: 1000, s: 0.8, piel: PIEL, fuego: 0.8 });
    pulpo(t, { x: 820, y: 1180, s: 0.8, piel: PIEL, nada: 0.5, protagonista: true });
    const p = accion('señalar', 0.8); contactShadow(200, 1248, 180, 0.3);
    if (io) insideOutPose(p, { x: 200, y: 1240, s: 0.7, dir: 1, t }); else stickPose(p, { x: 200, y: 1240, h: 540, dir: 1 });
    lupa(t, { x: 330, y: 470, r: 200, desde: [760, 1120], piel: PIEL, contenido: (l) => { fondoCuerpo(l, { piel: PIEL, tipo: 'sangre' }); corazonC(l, { x: 0, y: 0, s: 0.55, piel: PIEL, bpm: 70 }); } });
    destello(t % 1.2, { x: 700, y: 700, r: 160, t0: 0, dur: 1.2, piel: PIEL }); halo(540, 400, 300, 'rgba(255,217,138,0.9)', 0.3, 'estres');
  });
  subtitulo(t, CH_EST);
}
// ---------- hoja RECETA DE ESPECIES: las tres especies que pide el plan, hechas con la receta (Stick e Inside Out lado a lado) ----------
function hojaReceta(t = 1.2) {
  g.setTransform(RS, 0, 0, RS, 0, 0); g.fillStyle = '#EEF1F4'; g.fillRect(0, 0, W, H);
  const filas = [['ornitorrinco', 'planeta.mar', (o) => ornitorrinco(t, { ...o, y: 130, s: 0.62 })], ['rana', 'planeta.bosque', (o) => rana(t, { ...o, y: 140, s: 0.7 })], ['medusa', 'fondo.agua', (o) => medusa(t, { ...o, y: 30, s: 0.85 })]];
  const ch = (H - 160) / 3, cw = W / 2;
  filas.forEach(([nom, fondo, fn], f) => ['stick', 'insideOut'].forEach((piel, c) => {
    const x0 = c * cw, y0 = 160 + f * ch;
    g.save(); g.beginPath(); g.roundRect(x0 + 10, y0 + 10, cw - 20, ch - 20, 18); g.clip();
    g.save(); g.translate(x0 + cw / 2, y0 + ch / 2); g.scale(0.5, 0.5); g.translate(-540, -960); (FONDOS_PLANETA[fondo] || FONDOS_ANIMALES[fondo])(t, { piel }); g.restore();
    g.translate(x0 + cw / 2, y0 + ch * 0.5); fn({ x: 0, piel }); g.restore();
    g.save(); g.font = '800 34px Inter'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 8; g.strokeStyle = '#1A1A1E'; const l = `${nom} · ${piel === 'stick' ? 'Stick' : 'Inside Out'}`; g.strokeText(l, x0 + cw / 2, y0 + ch - 36); g.fillStyle = '#FFFFFF'; g.fillText(l, x0 + cw / 2, y0 + ch - 36); g.restore();
  }));
  g.save(); g.font = '900 48px Inter'; g.textAlign = 'center'; g.fillStyle = '#1B2230'; g.fillText('RECETA DE ESPECIES · nuevas del plan', W / 2, 100); g.restore();
}
// ---------- hoja PEDIDOS DEL PLAN: las piezas que pidió cobertura --plan para los episodios 3, 5, 6 y 7 ----------
function hojaPedidos(t = 2.2) {
  g.setTransform(RS, 0, 0, RS, 0, 0); g.fillStyle = '#EEF1F4'; g.fillRect(0, 0, W, H);
  const filas = [['huevo', 'fondo.rio', (o) => huevo(t, { ...o, y: 0, s: 0.6, eclosiona: 0.6 })], ['reloj de arena', 'fondo.laboratorio', (o) => relojArena(t, { ...o, y: 0, s: 0.62, avance: 0.45 })], ['cristales de hielo', 'planeta.nieve', (o) => cristalesHielo(t, { ...o, y: 0, r: 120, crece: 1 })],
    ['arcoíris', 'fondo.agua', (o) => arcoiris(t, { ...o, y: 90, r: 190, aparece: 1 })], ['fondo río', 'fondo.rio', null]];
  const ch = (H - 150) / 5, cw = W / 2;
  filas.forEach(([nom, fondo, fn], f) => ['stick', 'insideOut'].forEach((piel, c) => {
    const x0 = c * cw, y0 = 150 + f * ch;
    g.save(); g.beginPath(); g.roundRect(x0 + 10, y0 + 8, cw - 20, ch - 16, 18); g.clip();
    g.save(); g.translate(x0 + cw / 2, y0 + ch / 2); g.scale(0.5, 0.5); g.translate(-540, fn ? -880 : -1150); (FONDOS_OBJETOS[fondo] || FONDOS_ANIMALES[fondo] || FONDOS_PLANETA[fondo])(t, { piel }); g.restore();
    if (fn) { g.translate(x0 + cw / 2, y0 + ch * 0.45); fn({ x: 0, piel }); } g.restore();
    g.save(); g.font = '800 30px Inter'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 8; g.strokeStyle = '#1A1A1E'; const l = `${nom} · ${piel === 'stick' ? 'Stick' : 'Inside Out'}`; g.strokeText(l, x0 + cw / 2, y0 + ch - 30); g.fillStyle = '#FFFFFF'; g.fillText(l, x0 + cw / 2, y0 + ch - 30); g.restore();
  }));
  g.save(); g.font = '900 46px Inter'; g.textAlign = 'center'; g.fillStyle = '#1B2230'; g.fillText('PEDIDOS DEL PLAN · ep. 3, 5, 6 y 7', W / 2, 95); g.restore();
}
// ---------- ESCENA DE PIEZA: cada pieza sola como protagonista, con subtítulo (su muestra para la puerta de identidad) ----------
// tamaño de PROTAGONISTA de cada animal (escena de pieza y medidor de CPU)
const POS_ANIMAL = { 'animal.ajolote': { x: 500, y: 1180, s: 1.7 }, 'animal.raton': { x: 500, y: 1240, s: 1.7 }, 'animal.rata-topo': { x: 470, y: 1236, s: 1.7 }, 'animal.pulpo': { x: 540, y: 760, s: 2.0 },
  'animal.pez': { x: 520, y: 760, s: 2.2 }, 'animal.abeja': { x: 520, y: 740, s: 2.4 }, 'animal.reno': { x: 470, y: 1240, s: 1.7 }, 'animal.tardigrado': { x: 500, y: 1180, s: 1.8 },
  'animal.camaron-mantis': { x: 560, y: 1150, s: 1.6 }, 'animal.dinosaurio-fosil': { x: 540, y: 1060, s: 1.5 },
  'prop.camara-lab': { x: 540, y: 1240, s: 1.5 }, 'efecto.flechas': { x: 540, y: 1000, ancho: 3.2, n: 6, curva: -260 },
  'historia.barco': { x: 520, y: 1000, s: 1.15 }, 'historia.muralla': { x: 560, y: 1240, s: 1.15 }, 'historia.piramide': { x: 540, y: 1240, s: 1.1 }, 'historia.templo': { x: 540, y: 1240, s: 1.15 },
  'historia.letrina': { x: 540, y: 1240, s: 1.15 }, 'historia.daga': { x: 520, y: 780, s: 2.1 }, 'historia.calendario-maya': { x: 540, y: 760, r: 380 }, 'historia.ciudad-sumergida': { x: 540, y: 1300, s: 1.15 },
  'historia.pan-pompeya': { x: 540, y: 760, r: 300 },
  'animal.ornitorrinco': { x: 470, y: 1180, s: 1.6 }, 'animal.rana': { x: 500, y: 1240, s: 1.8 }, 'animal.medusa': { x: 540, y: 820, s: 2.2 },
  'objeto.huevo': { x: 540, y: 800, s: 1.8 }, 'objeto.reloj-arena': { x: 540, y: 780, s: 1.9 }, 'efecto.cristales-hielo': { x: 540, y: 760, r: 400 }, 'efecto.arcoiris': { x: 540, y: 1000, r: 460 } };

let PIEZA_META = null;
const ESCENARIO_OBJ = { 'objeto.huevo': 'fondo.rio', 'objeto.reloj-arena': 'fondo.laboratorio', 'efecto.cristales-hielo': 'planeta.nieve', 'efecto.arcoiris': 'fondo.agua' };
const PIEZA_ID = Q.get('id'), DUR_PIEZA = 2.4, OBJ = !!ESCENARIO_OBJ[Q.get('id')], HIST = /^historia\./.test(Q.get('id') || ''), ANIMAL = /^animal\./.test(Q.get('id') || '') || !!HABITAT[Q.get('id')], CUERPO = /^(cuerpo|efecto)\./.test(PIEZA_ID || ''), ORGANO = /^cuerpo\./.test(PIEZA_ID || '');
const NOMBRE_PIEZA = { 'espacio.telescopio': 'El *telescopio', 'espacio.sol': 'El *Sol', 'espacio.agujero-negro': 'Agujero *negro', 'espacio.meteorito': 'Un *meteorito', 'espacio.galaxia': 'Una *galaxia',
  'espacio.sonda': 'Una *sonda', 'espacio.planeta': 'La *Tierra', 'espacio.destello': 'Un *destello', 'espacio.cohete': 'El *cohete', 'espacio.rover': 'El *rover',
  'cuerpo.cerebro': 'Tu *cerebro', 'cuerpo.amigdala': 'La *amígdala', 'cuerpo.pulmones': 'Tus *pulmones', 'cuerpo.corazon': 'Tu *corazón', 'cuerpo.estomago': 'Tu *estómago', 'cuerpo.intestino': 'El *intestino',
  'cuerpo.ojo': 'Tu *ojo', 'cuerpo.piel': 'Tu *piel', 'cuerpo.hueso': 'Un *hueso', 'cuerpo.bacteria': 'Una *bacteria', 'cuerpo.celula': 'Una *célula', 'cuerpo.glandula': 'La *saliva', 'cuerpo.microscopio': 'El *microscopio', 'efecto.chispas': 'Un *impulso',
  'animal.ajolote': 'El *ajolote', 'animal.raton': 'El *ratón', 'animal.rata-topo': 'La *rata topo', 'animal.pulpo': 'El *pulpo', 'animal.pez': 'Un *pez', 'animal.abeja': 'La *abeja', 'animal.reno': 'El *reno',
  'animal.tardigrado': 'El *tardígrado', 'animal.camaron-mantis': 'Camarón *mantis', 'animal.dinosaurio-fosil': 'Un *fósil', 'efecto.flechas': 'El *aire', 'prop.camara-lab': 'Una *cámara',
  'historia.barco': 'Un *dromón', 'historia.muralla': 'Una *muralla', 'historia.piramide': 'La *pirámide', 'historia.templo': 'Un *templo', 'historia.letrina': 'Letrina *romana', 'historia.daga': 'Una *daga',
  'historia.calendario-maya': 'El *calendario', 'historia.ciudad-sumergida': 'La *ciudad', 'historia.pan-pompeya': 'Un *pan',
  'animal.ornitorrinco': 'El *ornitorrinco', 'animal.rana': 'La *rana', 'animal.medusa': 'La *medusa', 'objeto.huevo': 'Un *huevo', 'objeto.reloj-arena': 'El *tiempo', 'efecto.cristales-hielo': 'El *hielo', 'efecto.arcoiris': 'Más *colores' };
const POS_PIEZA = { 'espacio.telescopio': { y: 1180, s: 1.3 }, 'espacio.sol': { y: 760, r: 190 }, 'espacio.agujero-negro': { y: 760, r: 130 }, 'espacio.meteorito': { y: 700, s: 1.3, ang: 2.5 },
  'espacio.galaxia': { y: 760, r: 500 }, 'espacio.sonda': { y: 760, s: 1.25, propulsor: 0.7 }, 'espacio.planeta': { y: 760, r: 330 }, 'espacio.destello': { y: 760, r: 260 }, 'espacio.cohete': { y: 1200 }, 'espacio.rover': { y: 1180, s: 1.3 },
  'cuerpo.cerebro': { y: 760, s: 2.0, amigdala: 0.8 }, 'cuerpo.amigdala': { y: 760, s: 3.5 }, 'cuerpo.pulmones': { y: 760, s: 1.9 }, 'cuerpo.corazon': { y: 760, s: 1.6 }, 'cuerpo.estomago': { y: 760, s: 1.7 }, 'cuerpo.intestino': { y: 760, s: 1.7 },
  'cuerpo.ojo': { y: 760, r: 300 }, 'cuerpo.piel': { y: 760, s: 1.6 }, 'cuerpo.hueso': { y: 760, s: 1.5 }, 'cuerpo.bacteria': { y: 760, s: 2.1 }, 'cuerpo.celula': { y: 760, r: 320 }, 'cuerpo.glandula': { y: 760, s: 1.6 }, 'cuerpo.microscopio': { y: 1240, s: 1.7 }, 'efecto.chispas': { y: 760, r: 300 } };
function escenaPieza(t) {
  g.setTransform(RS, 0, 0, RS, 0, 0); g.globalAlpha = 1;
  escenaProd(() => {
    if (OBJ) { const f = ESCENARIO_OBJ[PIEZA_ID]; (FONDOS_OBJETOS[f] || FONDOS_ANIMALES[f] || FONDOS_PLANETA[f])(t, { piel: PIEL }); } else if (HIST) (FONDOS_PLANETA[ESCENARIO[PIEZA_ID]] || FONDOS_ANIMALES[ESCENARIO[PIEZA_ID]])(t, { piel: PIEL, erupcion: 0.4 }); else if (ANIMAL) (FONDOS_ANIMALES[HABITAT[PIEZA_ID]] || FONDOS_PLANETA[HABITAT[PIEZA_ID]])(t, { piel: PIEL }); else if (ORGANO && !io) mundo(t, [690, 600]); else if (CUERPO) fondoCuerpo(t, { piel: PIEL }); else fondoEspacio(t, { piel: PIEL });   // Stick: el mundo del palito; el tejido solo dentro de la lupa
    if (PIEZA_ID === 'espacio.telescopio' || PIEZA_ID === 'espacio.rover' || PIEZA_ID === 'cuerpo.microscopio') suelo(1240);
    const fn = PIEZAS_ESPACIO[PIEZA_ID] || PIEZAS_CUERPO[PIEZA_ID] || PIEZAS_ANIMALES[PIEZA_ID] || PIEZAS_HISTORIA[PIEZA_ID] || ESPECIES_RECETA[PIEZA_ID] || PIEZAS_OBJETOS[PIEZA_ID], oo = { x: 540, piel: PIEL, protagonista: true, ...POS_PIEZA[PIEZA_ID], ...POS_ANIMAL[PIEZA_ID], ...(PIEZA_ID === 'espacio.destello' ? { t0: 0.3, dur: 1.8 } : {}) };
    // TRAMPAS para probar el veto de la puerta: ?bajo=1 mete la pieza detrás del subtítulo; ?fuera=1 la saca del cuadro en el frame 0
    if (Q.get('bajo')) oo.y = 1340; if (Q.get('fuera') && t < 0.6) oo.x = -900;
    PIEZA_META = { x: oo.x, y: oo.y ?? 900, s: oo.s ?? 1, r: oo.r ?? null };
    if (fn && ORGANO && !io && !Q.get('suelto')) {   // Stick: el órgano SIEMPRE dentro de la lupa (?suelto=1 = trampa para probar el veto) que sale del palito (Pablo, fase 3)
      contactShadow(230, 1168, 200, 0.3); stickPose(accion('señalar', 0.8), { x: 230, y: 1160, h: 580, dir: 1 });
      const k = PIEZA_ID === 'cuerpo.microscopio' ? 0.42 : 0.5;
      lupa(t, { x: 690, y: 600, r: 300, desde: [320, 740], piel: PIEL, contenido: (l) => { fondoCuerpo(l, { piel: PIEL }); fn(l, { ...oo, x: 0, y: PIEZA_ID === 'cuerpo.microscopio' ? 220 : 0, s: (oo.s || 1) * k, r: oo.r ? oo.r * k : undefined }); } });
    } else if (fn && PIEZA_ID === 'efecto.flechas') {   // un efecto no es protagonista de un frame 0: actúa SOBRE alguien (episodio 1: el aire de la rata topo)
      rataTopo(t, { x: 560, y: 1236, s: 1.5, piel: PIEL, dir: -1, protagonista: true }); fn(t, { ...oo, protagonista: false, y: 980 });
    } else if (fn) fn(t, oo);
  });
  subtitulo(t, [bloque(NOMBRE_PIEZA[PIEZA_ID] || PIEZA_ID, 0, DUR_PIEZA)]);
}
// ---------- ASTRONAUTA: el héroe del canal con el casco burbuja (aprobado SOLO en espacio) señala la Tierra (4 s) ----------
const DUR_ASTRO = 4.0, CH_ASTRO = [bloque('Desde *aquí', 0, 2.0), bloque('se ve la *Tierra.', 2.0, DUR_ASTRO)];
function escenaAstronauta(t) {
  g.setTransform(RS, 0, 0, RS, 0, 0); g.globalAlpha = 1;
  escenaProd(() => {
    fondoEspacio(t, { piel: PIEL, cam: [0, -t * 40] });
    planeta(t, { x: 760, y: 640, r: 230, piel: PIEL, tipo: 'tierra', giro: 0.08 });
    planeta(t, { x: 540, y: 1900, r: 760, piel: PIEL, tipo: 'luna', giro: 0 });              // suelo lunar
    const p = accion('señalar', clamp(t - 0.3, 0, 0.8)), flota = Math.sin(t * 1.6) * 6;
    contactShadow(300, 1172, 200, 0.3);
    if (io) insideOutPose(p, { x: 300, y: 1165 + flota, s: 0.74, dir: 1, t, accesorio: 'casco-burbuja', luz: { x: 760, y: 640, color: '#BFE3FF' } });
    else stickPose(p, { x: 300, y: 1165 + flota, h: 520, dir: 1, accesorio: Q.get('sincasco') ? null : 'casco-burbuja' });
  });
  subtitulo(t, CH_ASTRO);
}
// ---------- PROPUESTA (no aprobada): casco burbuja de astronauta sobre el héroe del canal ----------
function cascoBurbuja(cx, cy, r) {
  const B = abrirBloque('prop', { id: 'accesorio.casco-burbuja', propuesta: true });
  g.save(); g.fillStyle = 'rgba(159,211,236,0.07)'; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
  g.lineWidth = r * 0.06; g.strokeStyle = 'rgba(255,246,222,0.85)'; g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.ellipse(cx - r * 0.42, cy - r * 0.45, r * 0.2, r * 0.09, -0.7, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#E9EEF2'; g.beginPath(); g.roundRect(cx - r * 0.75, cy + r * 0.82, r * 1.5, r * 0.3, r * 0.12); g.fill();   // aro del cuello
  g.restore(); cerrarBloque(B);
}
function hojaCasco() {
  g.setTransform(RS, 0, 0, RS, 0, 0); fondoEspacio(0.5, { piel: 'stick' });
  planeta(1, { x: 880, y: 470, r: 150, piel: 'stick', tipo: 'luna', fase: 0.7 });
  const pose = { ...REPOSO, mood: 'happy' };
  // Stick: cabeza de person() en (x, y − 0,8876·h), r = 0,105·h
  for (const [x, casco] of [[170, false], [390, true]]) { const h = 520; stickPose(pose, { x, y: 1300, h, dir: 1 }); if (casco) cascoBurbuja(x + h * 0.105 * 0.08, 1300 - h * 0.8876, h * 0.105 * 1.75); }
  for (const [x, casco] of [[650, false], [900, true]]) { const J = insideOutPose(pose, { x, y: 1300, s: 0.6, dir: 1, t: 1 }); if (casco && J) cascoBurbuja(J.head.c[0], J.head.c[1], J.head.r * 1.6); }
  g.save(); g.textAlign = 'center'; g.fillStyle = '#FFD43B'; g.font = '900 54px Inter'; g.fillText('PROPUESTA · casco burbuja', W / 2, 150);
  g.font = '700 34px Inter'; g.fillStyle = '#FFF6DE'; g.fillText('sin aprobar: hoy la puerta lo veta (FAIL)', W / 2, 210); g.fillText('decide Pablo: sin casco (hoy) · con casco', W / 2, 1420);
  g.font = '800 32px Inter'; for (const [x, l] of [[170, 'stick'], [390, 'stick + casco'], [650, 'inside out'], [900, 'IO + casco']]) g.fillText(l, x, 1360); g.restore();
}

const draw = HOJA === 'pedidos' ? () => hojaPedidos() : HOJA === 'receta' ? () => hojaReceta() : ESCENA === 'estres' ? escenaEstres : ESCENA === 'mixta' ? escenaMixta : ESCENA === 'pompeya' ? escenaPompeya : ESCENA === 'dromon' ? escenaDromon : HOJA === 'historia' ? () => hojaHistoria() : ESCENA === 'pulpo' ? escenaPulpo : ESCENA === 'ratatopo' ? escenaRataTopo : HOJA === 'animales' ? () => hojaAnimales() : ESCENA === 'digestion' ? escenaDigestion : ESCENA === 'susto' ? escenaSusto : HOJA === 'cuerpo' ? () => hojaCuerpo() : HOJA === 'emociones' ? () => hojaEmociones() : ESCENA === 'astronauta' ? escenaAstronauta : ESCENA === 'pieza' ? escenaPieza : ESCENA === 'cohete' ? escenaCohete : ESCENA === 'rover' ? escenaRover : PERF ? perf : HOJA === 'espacio' ? () => hojaEspacio() : HOJA === 'casco' ? hojaCasco : ESCENA === 'patada' ? patada : ESCENA === 'director' ? director : ESCENA === 'fallback' ? fallback : HOJA === 'secundarios' ? secundarios : HOJA ? hoja : una;
const DUR = ESCENA === 'estres' ? DUR_EST : ESCENA === 'mixta' ? DUR_MIX : ESCENA === 'pompeya' ? DUR_POM : ESCENA === 'dromon' ? DUR_DRO : ESCENA === 'pulpo' ? DUR_PUL : ESCENA === 'ratatopo' ? DUR_RTP : ESCENA === 'digestion' ? DUR_DIG : ESCENA === 'susto' ? DUR_SUS : ESCENA === 'astronauta' ? DUR_ASTRO : ESCENA === 'pieza' ? DUR_PIEZA : ESCENA === 'cohete' ? DUR_COHETE : ESCENA === 'rover' ? DUR_ROVER : PERF ? 2 : ESCENA === 'patada' ? DUR_PATADA : ESCENA === 'director' ? 5.2 : ESCENA === 'fallback' ? 3 : HOJA ? 1 : (ACCIONES[ACC]?.dur || 2) * 2;
window.OP = { ready: true, duration: () => DUR, draw, piezaMeta: () => PIEZA_META, frame: (t, q = 0.92) => { draw(t); return cv.toDataURL('image/jpeg', q); },
  fase: (t) => ({ a: faseEn('patear', t - T0), b: faseEn('recibir-patada', t - T0) }),
  decl: () => ({ video: `catalogo-${ESCENA || ACC}-${PIEL}`, formato: PIEL, subtitulo: { estilo: 'marcador', zona: 'bottom' }, frame0: { clave: { patada: 'patea', director: 'director', fallback: '16', cohete: 'Ignición', rover: 'rover', astronauta: 'aquí', digestion: 'pan', susto: 'susto', pulpo: 'pulpo', ratatopo: 'rata', pompeya: 'Vesubio', dromon: 'dromón', mixta: 'reno', estres: 'Todo', pieza: ((NOMBRE_PIEZA[PIEZA_ID] || '').split('*')[1] || '').split(' ')[0] }[ESCENA] || ACC },
    escenas: ESCENAS_DECL() }) };
const MUNDO_HAB = { 'fondo.agua': 'oscuro', 'planeta.madriguera': 'oscuro', 'fondo.laboratorio': 'claro', 'fondo.campo': 'claro', 'planeta.nieve': 'claro' };
const MUNDO_HIST = { 'planeta.mar': 'claro', 'planeta.desierto': 'claro', 'planeta.volcan': 'claro', 'planeta.ciudad-noche': 'claro', 'planeta.bosque': 'claro', 'planeta.tunel': 'oscuro', 'fondo.agua': 'oscuro' };
const MUNDO_OBJ = { 'fondo.rio': 'claro', 'fondo.laboratorio': 'claro', 'planeta.nieve': 'claro', 'fondo.agua': 'oscuro' };
const MUNDO_PIEZA = () => OBJ ? (io ? MUNDO_OBJ[ESCENARIO_OBJ[PIEZA_ID]] : 'oscuro') : HIST ? (io ? MUNDO_HIST[ESCENARIO[PIEZA_ID]] : 'oscuro') : ANIMAL ? (io ? (MUNDO_HAB[HABITAT[PIEZA_ID]] || MUNDO_HIST[HABITAT[PIEZA_ID]]) : 'oscuro') : CUERPO && io ? 'claro' : 'oscuro';
const TEMA = Q.get('tema') || ({ cohete: 'espacio', rover: 'espacio', pieza: OBJ ? 'animales' : HIST ? 'historia' : ANIMAL ? 'animales' : CUERPO ? 'cuerpo' : 'espacio', pompeya: 'historia', dromon: 'historia', mixta: 'animales', estres: 'animales', pulpo: 'animales', ratatopo: 'animales', astronauta: 'espacio', digestion: 'cuerpo', susto: 'cuerpo' }[ESCENA] || 'general');   // ?tema= fuerza otro (prueba del veto)
function ESCENAS_DECL() {
  const e = (id, t0, t1, protagonista, mundo) => ({ id, t0, t1, formato: PIEL, piel: PIEL, protagonista, mundo, tema: TEMA });
  if (ESCENA === 'astronauta') return [e('S1', 0, DUR, 'persona', 'oscuro')];
  if (ESCENA === 'pulpo' || ESCENA === 'ratatopo') return [e('S1', 0, DUR, 'animal', 'oscuro')];
  if (ESCENA === 'estres') return [e('S1', 0, DUR, 'animal', io ? 'claro' : 'oscuro')];
  if (ESCENA === 'mixta') return [e('S1', 0, DUR, 'animal', io ? 'claro' : 'oscuro')];
  if (ESCENA === 'pompeya') return [e('S1', 0, DUR, 'persona', io ? 'claro' : 'oscuro')];
  if (ESCENA === 'dromon') return [e('S1', 0, DUR, 'objeto', io ? 'claro' : 'oscuro')];
  if (ESCENA === 'digestion' || ESCENA === 'susto') return [e('S1', 0, DUR, 'persona', io ? 'claro' : 'oscuro')];
  if (ESCENA === 'cohete') return io ? [e('S1', 0, COH_T_A, 'objeto', 'claro'), e('S2', COH_T_A, COH_T_B + 0.15, 'objeto', 'transicion'), e('S3', COH_T_B + 0.15, DUR, 'objeto', 'oscuro')] : [e('S1', 0, DUR, 'objeto', 'oscuro')];
  if (ESCENA === 'rover') return [e('S1', 0, DUR, 'objeto', io ? 'claro' : 'oscuro')];
  if (ESCENA === 'pieza') return [e('S1', 0, DUR, OBJ || HIST ? 'objeto' : ANIMAL ? (/^animal\./.test(PIEZA_ID) ? 'animal' : 'objeto') : CUERPO ? (io ? 'cuerpo' : (ORGANO ? 'persona' : 'objeto')) : 'objeto', MUNDO_PIEZA())];
  return [e('S1', 0, DUR, 'persona', PIEL === 'stick' || ESCENA === 'fallback' ? 'oscuro' : 'claro')];
}
instrumentarOP(window.OP, draw, cv);
