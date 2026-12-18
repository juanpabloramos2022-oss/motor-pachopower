// catalogo-demo.js — escenas de MUESTRA del catálogo (fase 1). catalogo.html?...
//   escena=patada&piel=stick|insideOut   PRUEBA REINA: «uno patea, el otro cae» (4,6 s), con puerta de identidad
//   hoja=acciones&piel=stick|insideOut   hoja de la familia ACCIONES: las 19 acciones en su momento clave
//   accion=<id>&piel=...                 una acción sola en bucle (muestra de pieza para el contrato)
import { W, H, setCtx, lerp, seg, eob } from './core/lib.js';
import { accion, faseEn, ACCIONES, LISTA_ACCIONES, stickPose, insideOutPose, RASGOS, REPOSO } from './core/acciones.js';
import { heroeStick, heroeInsideOut, poseBase } from './core/figura.js';
import { compilar, conActuacion } from './core/actuacion.js';
import { fallbackBonito } from './core/fallback.js';
import { fondoDato, suelo } from './core/fondos.js';
import { nocheCanal, interiorIO } from './core/fondos.js';
import { contactShadow } from './core/fx.js';
import { impacto } from './core/skills-motion.js';
import { instrumentarOP, abrirBloque, cerrarBloque } from './core/identidad.js';

const Q = new URLSearchParams(location.search), PIEL = Q.get('piel') === 'insideOut' ? 'insideOut' : 'stick';
const cv = document.getElementById('cv'), RS = +(Q.get('rs') || 1);
if (RS !== 1) { cv.width = Math.round(1080 * RS); cv.height = Math.round(1920 * RS); }
const g = cv.getContext('2d', { willReadFrequently: true }); setCtx(g);
await document.fonts.load('900 100px Inter');
const ESCENA = Q.get('escena'), HOJA = Q.get('hoja'), ACC = Q.get('accion');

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

const draw = ESCENA === 'patada' ? patada : ESCENA === 'director' ? director : ESCENA === 'fallback' ? fallback : HOJA === 'secundarios' ? secundarios : HOJA ? hoja : una;
const DUR = ESCENA === 'patada' ? DUR_PATADA : ESCENA === 'director' ? 5.2 : ESCENA === 'fallback' ? 3 : HOJA ? 1 : (ACCIONES[ACC]?.dur || 2) * 2;
window.OP = { ready: true, duration: () => DUR, draw, frame: (t, q = 0.92) => { draw(t); return cv.toDataURL('image/jpeg', q); },
  fase: (t) => ({ a: faseEn('patear', t - T0), b: faseEn('recibir-patada', t - T0) }),
  decl: () => ({ video: `catalogo-${ESCENA || ACC}-${PIEL}`, formato: PIEL, subtitulo: { estilo: 'marcador', zona: 'bottom' }, frame0: { clave: { patada: 'patea', director: 'director', fallback: '16' }[ESCENA] || ACC },
    escenas: [{ id: 'S1', t0: 0, t1: DUR, formato: PIEL, piel: PIEL, protagonista: 'persona', mundo: PIEL === 'stick' || ESCENA === 'fallback' ? 'oscuro' : 'claro' }] }) };
instrumentarOP(window.OP, draw, cv);
