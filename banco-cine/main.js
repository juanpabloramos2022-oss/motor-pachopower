// main.js del banco de cine — misma API window.OP que el main.js real (capture-v2 la maneja tal cual) + window.BENCH.
//   ?v=A  → el héroe de HOY: respira, parpadea, habla, mira lo nombrado (foco por palabra) y señala en la
//           primera mención. Se mueve, pero no actúa.
//   ?v=B  → el mismo guion con el DIRECTOR DE ACTUACIÓN (kit-visual/actuacion.js), beats declarados en guion.json.
//   ?perfil=stick → misma escena con la piel Stick Story y la personalidad Stick (actúa con el cuerpo).
//   ?rs=0.5 → dibuja a 540×960 con las mismas coordenadas (para el lado a lado).
import { W, H, setCtx, ctx, clamp, lerp, rnd, TAU } from './core/lib.js';
import { T, loadTiming, allWords, Wd, L, SCRIPT } from './core/timing.js';
import { buildCaptions, drawCaption } from './core/captions.js';
import { channelTint, grain, setAmpData, ampAt, glow, contactShadow, floorDepth, lightCone, atmosphere } from './core/fx.js';
import { vinetaRapida } from './core/fx-rapido.js';
import { captionYAt, captionAlphaAt } from './core/caption-zone.js';
import { heroeInsideOut, heroeStick, poseBase, corazon, puno, esqueleto } from './core/figura.js';
import { makeFoco, focoAt } from './core/enfoque.js';
import { compilar, conActuacion, miradaCon, cuesActuacion, checkActuacion, checkPoseSalida } from './core/actuacion.js';
import { instrumentarOP, abrirBloque, cerrarBloque } from './core/identidad.js';
import { planFrame0, dibujarTextoFrame0 } from './core/portada.js';

const Q = new URLSearchParams(location.search);
const cv = document.getElementById('cv'), RS = +(Q.get('rs') || 1);
if (RS !== 1) { cv.width = Math.round(1080 * RS); cv.height = Math.round(1920 * RS); }
setCtx(cv.getContext('2d'));
const OP = (window.OP = { ready: false });
const FX = { grain: 0.09, tint: true, vignette: 0.32 };
const PERFIL = Q.get('perfil') === 'stick' ? 'stick' : 'insideOut';
let V = Q.get('v') || 'B';

// ---------------- escena única (el banco mide al ACTOR, no la escenografía) ----------------
const HX = 300, HY = 1590, HS = 0.8;                    // héroe: pies en (300,1590)
const OJO = [HX, HY - 870 * HS];
export const beat = (t) => { const p = (t * 1.17) % 1; return Math.exp(-p * 7) + 0.45 * Math.exp(-Math.pow(p - 0.22, 2) * 90); };
const vis = {};                                          // cuándo entra cada elemento (s), de la voz real
const salida = (t) => 1 - clamp((t - vis.cierre) / 0.5);          // en «ahora ya sabes que...» todo vuelve al frame 0
function els(t) {
  const o = { corazon: { x: 770, y: 1010, r: 150 } };
  if (t >= vis.puno && t < vis.punoFin) o.puno = { x: 860, y: 1340, r: 95 };
  if (t >= vis.cerebro && t < vis.cierre + 0.5) o.cerebro = { x: 790, y: 690, r: 95 };
  return o;
}
const room = () => {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#F3E8D4'); g.addColorStop(1, '#E2D2B4'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  floorDepth(1560, '#D9CEB4', '#F1E9D8'); glow(800, 470, 560, '#FFD98A', 0.45); lightCone(820, 300, 1250, 2.25, 0.5, '#FFE9A8', 0.18);
  atmosphere(['#FFB35C', 0.08], ['#274B73', 0.12]);
};
function cerebro(x, y, r, a, corte) {
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y);
  ctx.fillStyle = '#F2A7B5'; ctx.strokeStyle = '#9A4C63'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.ellipse(0, 0, r * 1.15, r * 0.85, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.lineWidth = 5; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-r * 0.9 + i * r * 0.42, -r * 0.6); ctx.bezierCurveTo(-r * 0.6 + i * r * 0.42, -r * 0.1, -r * 1.0 + i * r * 0.42, r * 0.2, -r * 0.7 + i * r * 0.42, r * 0.6); ctx.stroke(); }
  // cable hacia el corazón, cortado: el corazón late solo
  ctx.strokeStyle = '#3B4A63'; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, r * 0.8); ctx.lineTo(0, r * 0.8 + 60); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, r * 0.8 + 60 + 24 * corte); ctx.lineTo(0, r * 0.8 + 120); ctx.stroke();
  ctx.restore();
}
// tercio inferior VIVO (tanda 4): el veto de identidad cazó el suelo vacío del banco de la tanda 3 (?tercio=vacio lo
// reproduce). Arreglo diegético: un monitor de ECG que late con el mismo corazón, a lo ancho del tercio inferior.
const TERCIO_VIVO = Q.get('tercio') !== 'vacio';
function monitorECG(t) {
  const x0 = 470, x1 = 1030, y0 = 1330, y1 = 1500, ym = (y0 + y1) / 2;
  ctx.save(); ctx.fillStyle = '#1D2B3A'; ctx.beginPath(); ctx.roundRect(x0, y0, x1 - x0, y1 - y0, 26); ctx.fill();
  ctx.strokeStyle = 'rgba(120,255,170,0.18)'; ctx.lineWidth = 2; for (let x = x0 + 30; x < x1; x += 40) { ctx.beginPath(); ctx.moveTo(x, y0 + 14); ctx.lineTo(x, y1 - 14); ctx.stroke(); }
  ctx.beginPath(); ctx.rect(x0 + 12, y0 + 10, x1 - x0 - 24, y1 - y0 - 20); ctx.clip();
  ctx.strokeStyle = '#7CFFB0'; ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.beginPath();
  for (let x = x0 + 12; x < x1 - 12; x += 3) { const tt = t - (x1 - x) / 600, p = (tt * 1.17) % 1, q = p < 0 ? p + 1 : p;
    const y = ym - 60 * Math.exp(-Math.pow((q - 0.08) / 0.012, 2)) + 22 * Math.exp(-Math.pow((q - 0.11) / 0.012, 2)) - 14 * Math.exp(-Math.pow((q - 0.32) / 0.04, 2));
    x === x0 + 12 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
  ctx.stroke(); ctx.restore();
}
function escena(t) {
  room();
  if (TERCIO_VIVO) monitorECG(t);
  const E = els(t), h = E.corazon, lb = beat(t);
  // bandeja (fuera del cuerpo) y red eléctrica (suministro propio): entran con su frase
  if (t >= vis.bandeja) { const a = clamp((t - vis.bandeja) / 0.4) * salida(t); ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#B9C3CF'; ctx.beginPath(); ctx.ellipse(h.x, h.y + 175, 230, 46, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#E7ECF1'; ctx.beginPath(); ctx.ellipse(h.x, h.y + 163, 214, 34, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  contactShadow(h.x, h.y + 175, 220, 0.25, 0);  // (la sombra siempre: también está en el frame 0)
  glow(h.x, h.y, 260, '#FF6E86', 0.25 + 0.2 * lb);
  corazon(h.x, h.y, 0.82, lb, -1);                           // el PULSO vive solo aquí (anti-pulso)
  if (t >= vis.red) { const a = clamp((t - vis.red) / 0.5) * salida(t); ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.strokeStyle = `rgba(255,226,120,${0.85 * a})`; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (let k = 0; k < 7; k++) { const a0 = rnd(k + 3) * TAU; ctx.beginPath(); ctx.moveTo(h.x - 20, h.y - 60); ctx.quadraticCurveTo(h.x + Math.cos(a0) * 60, h.y + Math.sin(a0) * 40, h.x + Math.cos(a0 + 0.6) * 120 * (0.5 + 0.5 * lb), h.y + Math.sin(a0 + 0.6) * 100); ctx.stroke(); }
    glow(h.x - 20, h.y - 60, 60, '#FFE27A', 0.8 * a); ctx.restore(); }
  if (E.puno) { const u = clamp((t - vis.puno) / 0.35), k = 1 - Math.pow(1 - u, 3); puno(E.puno.x, E.puno.y + (1 - k) * 160, 0.42 * (0.6 + 0.4 * k)); }
  if (E.cerebro) cerebro(E.cerebro.x, E.cerebro.y, 95, clamp((t - vis.cerebro) / 0.35) * salida(t), clamp((t - vis.cerebro - 0.4) / 0.4));
  return E;
}

// ---------------- A · hoy: pose viva + foco por palabra (mirada y mano en primera mención) ----------------
let F_A = null;
function poseA(t) {
  const st = focoAt(F_A, t, els(t)), base = poseBase(t, { talk: ampAt(t), blinkSeed: 3, saccades: F_A.map((f) => f.t) });
  if (st.el && st.mano && st.canales.includes('mano')) {
    const e = els(t)[st.el], p = clamp((t - F_A[st.idx].t) / 0.45) * (1 - clamp((t - F_A[st.idx].t - 1.6) / 0.4));
    if (e && p > 0) { base.armR = { target: [e.x, e.y], stop: e.r * 0.6, p }; base.handR = p > 0.3 ? 'señala' : 'abierta'; }
  }
  return base;
}
const focoMirada = (t) => { const st = focoAt(F_A, t, els(t)); return st.el ? [st.x, st.y] : null; };

// ---------------- B · director de actuación ----------------
let S_B = null, poseB = null, miraB = null;
function heroe(t, v) {
  const luz = { x: 1000, y: 200, color: '#FFE6B0' }, organo = (ox, oy, os) => corazon(ox, oy, 0.22 * os, beat(t) * 0.8, -1);
  const pf = v === 'A' ? poseA : poseB, mir = v === 'A' ? focoMirada : miraB;
  if (PERFIL === 'stick') return heroeStick(t, HX, HY, HS, pf, { mirada: mir });
  return heroeInsideOut(t, HX, HY, HS, pf, { mirada: mir, luz, organo });
}

let CAPS = [], PLAN0 = null, FIN_GANCHO = 0;
function galeria() {     // ?galeria=1 · cada emoción a intensidad 0,9, sostenida: evidencia de que cada gesto se lee
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#F3E8D4'); g.addColorStop(1, '#E2D2B4'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const em = ['neutro', 'curiosidad', 'duda', 'susto', 'asombro', 'alivio', 'euforia', 'asco', 'señala'];
  em.forEach((e, k) => {
    const cx = 180 + (k % 3) * 360, cy = 560 + Math.floor(k / 3) * 620, sc = 0.5, el = { obj: { x: cx + 150, y: cy - 330, r: 30 } };
    const S = compilar([e === 'señala' ? 'curiosidad .9 @0 mira:obj manos:señala' : `${e} .9 @0 mira:camara`], { perfil: PERFIL });
    const pf = conActuacion(S, (t) => poseBase(t, { blinkSeed: 99 }), { heroX: cx, els: () => el, ojo: [cx, cy - 440 * sc] });
    const mir = miradaCon(S, null, { heroX: cx, els: () => el, ojo: [cx, cy - 440 * sc] });
    if (e === 'señala') { ctx.fillStyle = '#FFC93B'; ctx.beginPath(); ctx.arc(el.obj.x, el.obj.y, 26, 0, TAU); ctx.fill(); }
    if (PERFIL === 'stick') heroeStick(2.2, cx, cy, sc, pf, { mirada: mir }); else heroeInsideOut(2.2, cx, cy, sc, pf, { mirada: mir, luz: { x: 1000, y: 200, color: '#FFE6B0' } });
    ctx.fillStyle = '#1B2230'; ctx.font = '800 40px Inter'; ctx.textAlign = 'center'; ctx.fillText(e.toUpperCase(), cx, cy + 60);
  });
}
function draw(t, v = V) {
  t = clamp(t, 0, T.dur - 1e-4);
  if (Q.get('galeria')) { ctx.setTransform(RS, 0, 0, RS, 0, 0); galeria(); return; }
  ctx.setTransform(RS, 0, 0, RS, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.letterSpacing = '0px';
  escena(t); heroe(t, v);
  ctx.setTransform(RS, 0, 0, RS, 0, 0); ctx.globalAlpha = 1;
  if (FX.tint) channelTint(); vinetaRapida(FX.vignette); grain(FX.grain, 7);
  // frame 0 = plantilla de canal (tanda 4): el gancho con la anomalía arriba desde el fotograma 0 hasta que se dice
  if (PLAN0 && t < FIN_GANCHO) { const b = abrirBloque('subtitulo', { gancho: true }); dibujarTextoFrame0(ctx, PLAN0, 1, { pill: 'rgba(0,0,0,0)' }); cerrarBloque(b); }
  else { ctx.globalAlpha = captionAlphaAt(t, CAPS); drawCaption(t, captionYAt(t, CAPS)); ctx.globalAlpha = 1; }
  if (Q.get('etiqueta') !== '0') { ctx.fillStyle = 'rgba(11,18,32,0.78)'; ctx.fillRect(0, H - 120, W, 120); ctx.fillStyle = '#fff'; ctx.font = '800 50px Inter'; ctx.textAlign = 'center';
    ctx.fillText(v === 'A' ? 'A · HOY (se mueve)' : `B · DIRECTOR DE ACTUACIÓN${PERFIL === 'stick' ? ' · STICK' : ''}`, W / 2, H - 45); }
}

function ampDe(vals) { return vals; }
(async () => {
  try {
    await document.fonts.load('900 100px Inter');
    await loadTiming();
    const amp = await fetch('./data/amp.json').then((r) => r.json()); setAmpData(amp);
    buildCaptions({ lines: SCRIPT.lines });
    PLAN0 = planFrame0({ gancho: SCRIPT.lines[0].text, clave: '100.000', composicion: 'reaccion', objeto: { palabra: 'corazón' }, medir: (tx, sz) => { ctx.font = `900 ${sz}px Anton, Inter`; return ctx.measureText(tx).width; } });
    FIN_GANCHO = Wd('veces', 0) + 0.3;
    const wt = (w, line) => Wd(w, line);
    vis.puno = Wd('tamaño', 1) - 0.1; vis.punoFin = L(2) + 0.6; vis.cerebro = Wd('nadie', 4) - 0.05; vis.bandeja = Wd('fuera', 5) - 0.1; vis.red = Wd('suministro', 6) - 0.1; vis.cierre = L(7) - 0.1;
    // subtítulos: el héroe abajo-izquierda y el corazón al centro-derecha → zona de arriba (veto con cajas declaradas)
    const hero = { x: HX - 230, y: HY - 900, w: 460, h: 920 }, dato = { x: 590, y: 820, w: 380, h: 560 };
    CAPS = SCRIPT.lines.map((ln, i) => ({ id: 'L' + i, at: L(i), hero, dataBox: dato, capZone: 'top' }));
    // A: foco por palabra de producción (mirada a lo nombrado + mano en la primera mención)
    F_A = makeFoco({ at: 0, foco: [{ w: 'corazón', el: 'corazon', canales: ['mirada', 'mano'] }, { w: 'puño', el: 'puno', canales: ['mirada'] },
      { w: 'gramos', el: 'corazon', canales: ['mirada'] }, { w: 'nadie', el: 'cerebro', canales: ['mirada'] }, { w: 'fuera', el: 'corazon', canales: ['mirada'] }] }, (w) => Wd(w));
    // B: beats declarados en guion.json (una línea por beat)
    const beats = SCRIPT.lines.flatMap((ln, i) => (ln.actua || []).map((a) => ({ actua: a, linea: i })));
    S_B = compilar(beats, { wordTime: wt, perfil: PERFIL, lineStart: L });
    const c = { heroX: HX, els, ojo: OJO };
    poseB = conActuacion(S_B, (t) => poseBase(t, { talk: ampAt(t), blinkSeed: 3 }), c);
    miraB = miradaCon(S_B, focoMirada, c);
    const payoffs = SCRIPT.lines.flatMap((ln, i) => ln.payoff_w ? [Wd(ln.payoff_w, i)] : []);
    OP.duration = () => T.dur; OP.draw = draw;
    // identidad (tanda 4): declaración del video y registro para kit-visual/check-identidad.mjs
    OP.decl = () => ({ video: 'banco-cine-' + PERFIL, formato: PERFIL, subtitulo: { estilo: 'versus' }, frame0: { gancho: SCRIPT.lines[0].text, clave: '100.000' },
      escenas: [{ id: 'S1', t0: 0, t1: T.dur, formato: PERFIL, piel: PERFIL, mundo: 'claro', protagonista: 'persona', heroeCaja: { x: HX - 200, y: HY - 760, w: 400, h: 780 } }] });
    instrumentarOP(OP, (t) => draw(t), cv);
    OP.frame = (t, q = 0.92) => { draw(t); return cv.toDataURL('image/jpeg', q); };
    // guion para la puerta de entrega: texto verbatim + tiempos + cajas protegidas (check-captions.mjs)
    OP.script = () => ({ lines: SCRIPT.lines.map((ln, i) => ({ id: CAPS[i].id, text: ln.text, caption: ln.text, start: T.lines[i].start, end: T.lines[i].end, hero: CAPS[i].hero, dataBox: CAPS[i].dataBox, capZone: CAPS[i].capZone })) });
    OP.cues = () => ({ actuacion: cuesActuacion(S_B), lineas: SCRIPT.lines.map((ln, i) => ({ i, rol: ln.rol, start: T.lines[i].start, end: T.lines[i].end, payoff_t: ln.payoff_w ? Wd(ln.payoff_w, i) : null })), mundo: SCRIPT.mundo, duracion: T.dur });
    const ts = []; for (let t = 0; t < T.dur; t += 1 / 60) ts.push(t);
    window.BENCH = {
      draw, setV: (v) => { V = v; },
      frame: (t, v, q = 0.92) => { draw(t, v); return cv.toDataURL('image/jpeg', q); },
      checks: () => ({ actuacion: checkActuacion(S_B, { perfil: PERFIL, payoffs, duracion: T.dur }),
        pose: checkPoseSalida(poseB, ts, { esqueleto, x: HX, y: HY, s: HS, golpes: cuesActuacion(S_B).map((c) => c.t ?? c.t1) }).slice(0, 12),
        beats: S_B.map((s) => ({ id: s.id, emocion: s.emocion, k: +s.k.toFixed(2), at: +s.at.toFixed(3), timing: s.timing, mira: s.mira, manos: s.manosModo })) }),
      // dispersión de la pose: cuánto se mueven los rasgos en cada variante (evidencia numérica del «parejo»)
      rango: (v) => { const pf = v === 'A' ? poseA : poseB, ks = ['brow', 'smile', 'ojo', 'bocaO', 'hombros', 'hipDrop', 'lift', 'headDY', 'headTilt'], mn = {}, mx = {};
        for (const t of ts) { const p = pf(t); for (const k of ks) { const x = p[k] ?? ({ ojo: 1 }[k] ?? 0); mn[k] = Math.min(mn[k] ?? x, x); mx[k] = Math.max(mx[k] ?? x, x); } }
        return Object.fromEntries(ks.map((k) => [k, +(mx[k] - mn[k]).toFixed(3)])); },
      poseMs: (v) => { const pf = v === 'A' ? poseA : poseB, mf = v === 'A' ? focoMirada : miraB, n = ts.length, t0 = performance.now(); let z = 0;
        for (let r = 0; r < 3; r++) for (const t of ts) { const p = pf(t); z += p.brow || 0; const m = mf(t); z += m ? m[0] : 0; } return { ms: (performance.now() - t0) / (3 * n), z }; },
      ready: true,
    };
    OP.ready = true;
  } catch (e) { OP.bootError = String(e && e.stack || e); console.error(e); }
})();
