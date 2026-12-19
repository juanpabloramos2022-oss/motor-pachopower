// main.js (cuentas) — render de un guion con cuentas: una escena por frase, cámara continua (sin cortes duros),
// hilo visual que cambia de estado en la PALABRA clave de cada frase, subtítulo verbatim de una capa con zona/fundido
// del motor (caption-zone.js) y fx del canal. API window.OP igual que el main.js de producción (capture-v2 la maneja tal cual).
//   index.html?g=<id>&rs=0.6667   → build/<id>/timing.json + guion + escenas-<modulo>.js
import { W, H, setCtx, ctx, clamp, lerp, eob } from './core/lib.js';
import { T, loadTiming, lineWords } from './core/timing.js';
import { buildCaptions, drawCaption, captionList, captionFits } from './core/captions.js';
import { grain, channelTint, vignette, glow, contactShadow, atmosphere, vinetaRapida, atmosphereRapida, channelTintRapido } from './core/fx.js';
import { paralajeHorno } from './paralaje.js';
import { planificar } from './core/plano.js';
import { hornoActivo, horno } from './core/horno.js';
import { luz, luzActiva } from './core/luz.js';
import { materiaActiva } from './core/materia.js';
import { poseDe, mirar, dibujar as dibujarHeroe } from './core/heroe.js';
import { captionYAt, captionAlphaAt, assertCaptionSafe, captionBox, overlapArea, UI_ZONES } from './core/caption-zone.js';

const Q = new URLSearchParams(location.search), OFF = new Set((Q.get('off') || '').split(',').filter(Boolean)), ID = Q.get('g'),   // ?off=ahorros,horno,luz,materia,… apaga técnicas v6 (solo mundo.v 6; sirve para medir su rentabilidad)
   RS = +(Q.get('rs') || 1), NOCAP = Q.get('nocap') === '1', NOFX = Q.get('nofx') === '1';
const cv = document.getElementById('cv');
if (RS !== 1) { cv.width = Math.round(1080 * RS); cv.height = Math.round(1920 * RS); }
setCtx(cv.getContext('2d'));
const OP = (window.OP = { ready: false });
export const eio = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ]/g, '');

const ANCLA_T = 0.4, VELO_T = 0.08, VELO_A = 0.85;   // 6c: asiento del mundo tras un corte ancla (s) · rampa del velo de un corte color (s por lado) y su opacidad máxima
let G, E, PL = [], SCN = [], BL = [], V5 = false, V6 = false, SIN_HILO = false, SIN_HEROE = false, SIN_DATO = false, CAM_FIJA = false, HB = null, HH0 = 540;   // V5 = mundo.v === 5 (tanda 5); los dos últimos son ganchos de medida (medir.mjs)
function estadoEn(t) {
  let i = PL.length - 1; while (i > 0 && PL[i].at > t) i--;
  const p = PL[i], prev = PL[Math.max(0, i - 1)];
  const u = i === 0 ? 1 : eio(clamp((t - p.kw) / 0.45));
  return { t, i, p, prev, lt: t - p.at, d: p.end - p.at, u, estado: p.hilo, antes: prev.hilo, kw: p.kw, at: p.at, end: p.end };
}
function draw(t) {
  if (E.mundo) return V6 ? drawMundo6(t) : drawMundo(t);
  t = clamp(t, 0, T.dur - 1e-4);
  ctx.setTransform(RS, 0, 0, RS, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.letterSpacing = '0px'; ctx.filter = 'none';
  const S = estadoEn(t);
  // cámara continua: de la cámara de la frase anterior a la de esta, en 0,6 s desde el inicio de la frase
  const a = S.prev.cam, b = S.p.cam, k = S.i === 0 ? 1 : eio(clamp(S.lt / 0.6));
  const cam = [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(cam[2], cam[2]); ctx.translate(-cam[0], -cam[1]);
  E.fondo(S);
  S.p.draw(S);
  E.hilo(S);
  ctx.restore();
  ctx.setTransform(RS, 0, 0, RS, 0, 0); ctx.globalAlpha = 1;
  if (E.fx.tint) channelTint(); if (E.fx.vignette) vignette(E.fx.vignette); if (E.fx.grain) grain(E.fx.grain, 7);
  ctx.globalAlpha = captionAlphaAt(t, SCN); drawCaption(t, captionYAt(t, SCN), { style: G.caption_style }); ctx.globalAlpha = 1;
}

// ---------- camino «mundo» (tanda 4): hilo.js + heroe.js + continuidad. Las escenas viejas no pasan por aquí. ----------
const lerpV = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
// vida ambiente: motas lentas (función pura de t, sin Math.random). Evita el cuadro congelado en los sostenidos sin tocar al héroe ni al hilo.
function motas(t) {
  ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.22)';
  for (let i = 0; i < 30; i++) { const r = (k) => { const x = Math.sin((i + 1) * 127.1 + k * 311.7) * 43758.5; return x - Math.floor(x); };
    const v = 26 + 22 * r(1), x = (r(2) * 1300 - 110 + Math.sin(t * 0.5 + i) * 18 - t * (8 + 6 * r(3))) % 1300, y = ((r(4) * 2200 - v * t) % 2200 + 2200) % 2200 - 140;
    ctx.beginPath(); ctx.arc(((x % 1300) + 1300) % 1300 - 110, y, 4 + 5 * r(5), 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
const blinkAt = (t) => (BL.some((b) => t >= b && t < b + 0.12) ? 1 : 0);   // v5: parpadeo ligado al pensamiento (kw+0,05 de cada plano y a mitad de los largos), no un metrónomo
function drawMundo(t) {
  t = clamp(t, 0, T.dur - 1e-4);
  ctx.setTransform(RS, 0, 0, RS, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.letterSpacing = '0px'; ctx.filter = 'none';
  const S = estadoEn(t), M = E.mundo;
  // cámara: anticipa 0,25 s en el hueco de voz, nunca queda quieta (deriva lenta continua, no depende de la frase)
  let j = PL.length - 1; while (j > 0 && PL[j].at - 0.25 > t) j--;
  const cp = PL[j], cq = PL[Math.max(0, j - 1)], k = j === 0 ? 1 : eio(clamp((t - (cp.at - 0.25)) / 0.85));
  // v5: empuje lento dentro del plano según la historia (payoff/premio 3 > premio 2 > resto); el plano anterior se queda en su empuje final: la mezcla es continua
  const camPl = (pl) => { if (!V5 || !pl.push) return pl.cam; return [pl.cam[0], pl.cam[1], pl.cam[2] * (1 + pl.push * eio(clamp((t - pl.at) / (pl.end - pl.at))))]; };
  const c0 = lerpV(camPl(cq), camPl(cp), k), ph = 2 * Math.PI * t, cic = (per) => T.dur / Math.max(1, Math.round(T.dur / per)),   // periodos que cierran ciclo exacto: frame final = frame 0
    cam = CAM_FIJA ? PL[S.i].cam.slice() : [c0[0] + 8 * Math.sin(ph / cic(9.1)), c0[1] + 6 * Math.sin(ph / cic(8.3)), c0[2] * (1 + 0.012 * Math.sin(ph / cic(7.2)))];
  S.cam = cam; S.suelo = M.suelo; S.cic = cic;   // para paralaje.js y ciclos exactos en el fondo (tanda 5)
  // héroe: posición del mundo (puede cambiar por plano) mezclada con la cámara; mira al hilo
  const hp = (pl) => ({ y: M.suelo, ...M.heroe, ...(pl.heroe || {}) }), h0 = hp(cq), h1 = hp(cp), hx = lerp(h0.x, h1.x, k), hy = lerp(h0.y, h1.y, k);
  const vis = lerp(h0.visible === false ? 0 : 1, h1.visible === false ? 0 : 1, k), hH = M.heroe.h || (V5 ? 692 * M.heroe.s : 540);
  let pose = null;
  if (vis > 0.01) { const q = E.hilo.pos ? E.hilo.pos(S) : { x: hx, y: hy - 300 }; pose = poseDe(S.p, t, mirar([hx, hy - hH * 0.9], q), V5); }
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(cam[2], cam[2]); ctx.translate(-cam[0], -cam[1]);
  M.fondo(S); motas(t);
  // v5: charco de luz detrás del torso (el héroe se separa del fondo; entra en la medida de contraste porque es parte del mundo)
  if (V5 && pose) { const L = M.luzHeroe ?? (M.heroe.piel === 'insideOut' ? { col: '#7FE3F5', a: 0.12 } : { col: '#FFF3D6', a: 0.35 }); ctx.globalAlpha = vis; glow(hx, hy - hH * 0.45, hH * 0.75, L.col, L.a); ctx.globalAlpha = 1; }
  if (!V5) {
    // props cruzados 0,35 s: el plano anterior sale mientras el nuevo entra (nada desaparece en seco)
    const fade = S.i > 0 ? eio(clamp(S.lt / 0.35)) : 1;
    if (fade < 1 && S.prev.props) { const Sp = { ...S, p: S.prev, i: S.i - 1, lt: t - S.prev.at, d: S.prev.end - S.prev.at, kw: S.prev.kw, at: S.prev.at, end: S.prev.end, estado: S.prev.hilo, antes: PL[Math.max(0, S.i - 2)].hilo, u: 1 };
      ctx.globalAlpha = 1 - fade; S.prev.props(Sp); }
    ctx.globalAlpha = fade; S.p.props && S.p.props(S); ctx.globalAlpha = 1;
  } else {
    // v5: el plano nuevo ENTRA subiendo 40 px→0 con rebote suave (eob) y el anterior SALE bajando 24 px; lo declarado `fijo` (mismo id en planos seguidos) no se mueve
    const u = S.i > 0 ? clamp(S.lt / 0.35) : 1, same = S.i > 0 && S.prev.fijo && S.prev.fijo === S.p.fijo;
    if (u < 1) { const Sp = { ...S, p: S.prev, i: S.i - 1, lt: t - S.prev.at, d: S.prev.end - S.prev.at, kw: S.prev.kw, at: S.prev.at, end: S.prev.end, estado: S.prev.hilo, antes: PL[Math.max(0, S.i - 2)].hilo, u: 1 };
      ctx.save(); ctx.globalAlpha = 1 - eio(u); ctx.translate(0, 24 * eio(u)); if (!same && S.prev.fijos) S.prev.fijos(Sp); S.prev.props && S.prev.props(Sp); ctx.restore(); }
    if (S.p.fijos) { ctx.save(); if (!same) { ctx.globalAlpha = eio(u); ctx.translate(0, 40 * (1 - eob(u))); } S.p.fijos(S); ctx.restore(); }
    if (S.p.props) { ctx.save(); ctx.globalAlpha = eio(u); ctx.translate(0, 40 * (1 - eob(u))); S.p.props(S); ctx.restore(); }
    if (M.grade) { ctx.save(); ctx.setTransform(RS, 0, 0, RS, 0, 0); atmosphere(M.grade.top, M.grade.bottom, M.grade.blend || 'multiply'); ctx.restore(); }
    if (pose) contactShadow(hx + (pose.dx || 0) * hH * (h1.dir || 1), hy + 2, hH * 0.36, 0.34 * vis);
  }
  if (pose && !SIN_HEROE) { ctx.globalAlpha = vis; dibujarHeroe(pose, { ...h1, x: hx, y: hy, t, blink: V5 ? blinkAt(t) : undefined }); ctx.globalAlpha = 1; }
  E.hilo(S);
  ctx.restore();
  ctx.setTransform(RS, 0, 0, RS, 0, 0); ctx.globalAlpha = 1;
  if (!NOFX) { if (E.fx.tint) channelTint(); if (E.fx.vignette) vignette(E.fx.vignette); if (E.fx.grain) grain(E.fx.grain, 7); }
  if (!NOCAP) { ctx.globalAlpha = captionAlphaAt(t, SCN); drawCaption(t, captionYAt(t, SCN), { style: G.caption_style, v5: V5 }); ctx.globalAlpha = 1; }
}

// ---------- tanda 6: camino «mundo v6». Mismo orden que v5, con escenarios (capas horneadas + vivo), planos por tipo, entrada por plano y pasadas de pantalla horneadas. v5 no pasa por aquí. ----------
// entrada de un plano (u: 0→1 en 0,35 s). Transforma el ctx y devuelve el alfa. 'sube' = v5 exacto.
function aplicaEntra(modo, u, pl) {
  const c = pl.datoW ? [pl.datoW.x + pl.datoW.w / 2, pl.datoW.y + pl.datoW.h / 2] : [540, 960], en = (k) => { ctx.translate(c[0], c[1]); ctx.scale(k, k); ctx.translate(-c[0], -c[1]); };
  if (modo === 'funde') return eio(u);
  if (modo === 'cae') { ctx.translate(0, -260 * (1 - eob(u))); return eio(clamp(u * 1.6)); }
  if (modo === 'crece') { en(0.6 + 0.4 * eob(u)); return eio(clamp(u * 1.6)); }
  if (modo === 'sella') { en(1.4 - 0.4 * u * u * u); return clamp(u * 3); }
  ctx.translate(0, 40 * (1 - eob(u))); return eio(u);
}
function drawMundo6(t) {
  t = clamp(t, 0, T.dur - 1e-4);
  ctx.setTransform(RS, 0, 0, RS, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.letterSpacing = '0px'; ctx.filter = 'none';
  const S = estadoEn(t), M = E.mundo, rapido = !OFF.has('ahorros');
  // cámara: igual que v5, salvo que un plano con corte no se mezcla con el anterior (es otro mundo): arranca en su propia cámara en `at`
  let j = PL.length - 1; while (j > 0 && PL[j].at - (PL[j].corte ? 0 : 0.25) > t) j--;
  const cp = PL[j], cq = PL[Math.max(0, j - 1)], k = j === 0 || cp.corte ? 1 : eio(clamp((t - (cp.at - 0.25)) / 0.85));
  const camPl = (pl) => [pl.cam[0], pl.cam[1], pl.cam[2] * (1 + pl.push * eio(clamp((t - pl.at) / (pl.end - pl.at))))];
  const c0 = lerpV(camPl(cq), camPl(cp), k), ph = 2 * Math.PI * t, cic = (per) => T.dur / Math.max(1, Math.round(T.dur / per)),
    cam = CAM_FIJA ? PL[S.i].cam.slice() : [c0[0] + 8 * Math.sin(ph / cic(9.1)), c0[1] + 6 * Math.sin(ph / cic(8.3)), c0[2] * (1 + 0.012 * Math.sin(ph / cic(7.2)))];
  S.cam = cam; S.suelo = M.suelo; S.cic = cic;
  // héroe: ancla, escala y visibilidad por plano (plano.js), mezcladas con k
  const h0 = cq.h6, h1 = cp.h6, hx = lerp(h0.x, h1.x, k), hy = lerp(h0.y, h1.y, k), sc = lerp(h0.sc, h1.sc, k), vis = lerp(h0.vis, h1.vis, k), hH = HH0 * sc, hb = { y: M.suelo, ...M.heroe, ...(cp.heroe || {}) };
  let pose = null;
  if (vis > 0.01) { const q = E.hilo.pos ? E.hilo.pos(S) : { x: hx, y: hy - 300 }; pose = poseDe(S.p, t, mirar([hx, hy - hH * 0.9], q), true); }
  const esc = M.escenarios[S.p.escenario], ao = OFF.has('ancla') ? null : S.p.anclaOff, ak = ao && S.lt < ANCLA_T ? 1 - eio(S.lt / ANCLA_T) : 0;   // 6c: corte ancla = el hilo no se mueve en pantalla; el mundo nuevo se asienta a su sitio en ANCLA_T
  ctx.save(); if (ak) ctx.translate(ao.dx * ak, ao.dy * ak); ctx.translate(W / 2, H / 2); ctx.scale(cam[2], cam[2]); ctx.translate(-cam[0], -cam[1]);
  (esc.capas || []).forEach((c, i) => paralajeHorno(S, c, `${ID}|${S.p.escenario}|${i}`, RS)); if (esc.vivo) esc.vivo(S); motas(t); luz(S, esc.luz, `${ID}|${S.p.escenario}|luz`);   // 6b: luz volumétrica del escenario (haces, foco, resplandor), tras el fondo y antes de props y héroe
  if (pose) { const L = M.luzHeroe ?? (M.heroe.piel === 'insideOut' ? { col: '#7FE3F5', a: 0.12 } : { col: '#FFF3D6', a: 0.35 }); ctx.globalAlpha = vis; glow(hx, hy - hH * 0.45, hH * 0.75, L.col, L.a); ctx.globalAlpha = 1; }
  // props, fijos y dato grande: el plano nuevo ENTRA (sube | cae | crece | sella | funde); el anterior SALE bajando 24 px (salvo en un corte: es otro mundo)
  const u = S.i > 0 ? clamp(S.lt / 0.35) : 1, same = S.i > 0 && S.prev.fijo && S.prev.fijo === S.p.fijo, modo = S.p.entra || 'sube', entra = (fn) => { ctx.save(); ctx.globalAlpha = aplicaEntra(modo, u, S.p); fn(S); ctx.restore(); };
  if (u < 1 && !S.p.corte) { const Sp = { ...S, p: S.prev, i: S.i - 1, lt: t - S.prev.at, d: S.prev.end - S.prev.at, kw: S.prev.kw, at: S.prev.at, end: S.prev.end, estado: S.prev.hilo, antes: PL[Math.max(0, S.i - 2)].hilo, u: 1 };
    ctx.save(); ctx.globalAlpha = 1 - eio(u); ctx.translate(0, 24 * eio(u)); if (!same && S.prev.fijos) S.prev.fijos(Sp); S.prev.props && S.prev.props(Sp); if (S.prev.datoD && !SIN_DATO) S.prev.datoD(Sp); ctx.restore(); }
  if (S.p.fijos) { if (same) { ctx.save(); S.p.fijos(S); ctx.restore(); } else entra(S.p.fijos); }
  if (S.p.props) entra(S.p.props);
  if (S.p.datoD && !SIN_DATO) entra(S.p.datoD);
  if (M.grade) { ctx.save(); ctx.setTransform(RS, 0, 0, RS, 0, 0); (rapido ? atmosphereRapida : atmosphere)(M.grade.top, M.grade.bottom, M.grade.blend || 'multiply'); ctx.restore(); }
  if (pose) contactShadow(hx + (pose.dx || 0) * hH * (hb.dir || 1), hy + 2, hH * 0.36, 0.34 * vis);
  if (pose && !SIN_HEROE) { ctx.globalAlpha = vis; dibujarHeroe(pose, { ...hb, ...(M.heroe.h ? { h: M.heroe.h * sc } : { s: M.heroe.s * sc }), x: hx, y: hy, t, blink: blinkAt(t) }); ctx.globalAlpha = 1; }
  if (!SIN_HILO) E.hilo(S);   // 6d: SIN_HILO es gancho de medida (OP.hiloCambio)
  if (E.hilo.pos) { const q = E.hilo.pos(S); HB = { x: (q.x - cam[0]) * cam[2] + 540 + (ak ? ao.dx * ak : 0), y: (q.y - cam[1]) * cam[2] + 960 + (ak ? ao.dy * ak : 0), r: q.r * cam[2] }; }   // caja del hilo en pantalla (medir.mjs: anclas de corte)
  ctx.restore();
  ctx.setTransform(RS, 0, 0, RS, 0, 0); ctx.globalAlpha = 1;
  { const nx = PL[S.i + 1], v = OFF.has('velo') ? null : S.p.corte === 'color' && S.lt < VELO_T ? { a: 1 - S.lt / VELO_T, c: S.p.tonoEf.dom } : nx && nx.corte === 'color' && nx.at - t < VELO_T ? { a: 1 - (nx.at - t) / VELO_T, c: nx.tonoEf.dom } : null;   // 6c: corte color = velo del dom del mundo nuevo, rampa a ambos lados del corte (no se hornea: un fillRect)
    if (v) { ctx.globalAlpha = VELO_A * v.a; ctx.fillStyle = v.c; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; } }
  if (!NOFX) { if (E.fx.tint) (rapido ? channelTintRapido : channelTint)(); if (E.fx.vignette) (rapido ? vinetaRapida : vignette)(E.fx.vignette); if (E.fx.grain) grain(E.fx.grain, 7); }
  if (!NOCAP) { ctx.globalAlpha = captionAlphaAt(t, SCN); drawCaption(t, captionYAt(t, SCN), { style: G.caption_style, v5: true }); ctx.globalAlpha = 1; }
}

(async () => {
  try {
    await document.fonts.load('900 100px Inter');
    await loadTiming(`./build/${ID}/timing.json?x=${Date.now()}`);
    G = await (await fetch(`./build/${ID}/guion.json`)).json();
    E = (await import(`./escenas-${G.escenas}.js`)).default;
    if (E.mundo?.v === 7) { await (await import('./core/v7/motor7.js')).arrancar7({ G, E, OP, cv, RS, OFF, ID }); return; }   // tanda 7: plano-historia (core/v7/); v5 y v6 no pasan por aquí
    buildCaptions(G); if (E.hilo && E.hilo.ajustar) E.hilo.ajustar(T.dur);
    PL = G.lines.map((l, i) => {
      const pl = E.planos[l.id]; if (!pl) throw new Error('falta plano ' + l.id);
      const ln = T.lines[i], ws = lineWords(i), clave = (l.caps || '').split(/\s+/).find((w) => w.startsWith('*'));
      const kwW = clave ? ws.find((w) => norm(w.w) === norm(clave)) : null;
      return { ...pl, id: l.id, hilo: l.hilo, hace: l.hace, emocion: l.emocion, cambio: l.cambio, at: i === 0 ? 0 : ln.start - 0.12, end: i < G.lines.length - 1 ? T.lines[i + 1].start - 0.12 : T.dur, kw: (kwW ? kwW.s : ln.start) - 0.12, words: ws };
    });
    PL.forEach((p, i) => { p.prev = i ? PL[i - 1] : null; });
    // ---- tanda 5 (solo mundo.v === 5): encuadre automático por zona de subtítulo, héroe a un tercio, empuje por historia, caja REAL del héroe ----
    V5 = !!(E.mundo && E.mundo.v === 5); V6 = !!(E.mundo && E.mundo.v === 6); if (OFF.has('horno')) hornoActivo(false); if (OFF.has('luz')) luzActiva(false); if (OFF.has('materia')) materiaActiva(false);
    if (V5) {
      const M = E.mundo; if (!M.suelo || !M.heroe) throw new Error('mundo.v 5 exige mundo.suelo y mundo.heroe');
      const hW = M.heroe.h ?? 692 * M.heroe.s;
      PL.forEach((p, i) => {
        const z = p.zoom ?? 1; if (z < 0.96 || z > 1.08) throw new Error(`${p.id}: zoom ${z} fuera de 0,96–1,08`);
        const l = G.lines[i], Gs = p.cap === 'top' ? 1400 : 1170, hx = p.heroe?.x ?? M.heroe.x, hy = p.heroe?.y ?? M.suelo;
        { const q = p.prev; if (q && ((q.heroe?.x ?? M.heroe.x) !== hx || (q.heroe?.y ?? M.suelo) !== hy)) p.kwPose = p.at + 0.12; }   // cambia el ancla del héroe (p.ej. de la cama al piso): la pose cambia al entrar el plano
        p.push = i === 0 || i === PL.length - 1 ? 0 : (l.payoff || l.premio === 3) ? 0.035 : l.premio === 2 ? 0.02 : 0.012;   // el primer y el último plano no empujan (costura del bucle)
        p.cam = [p.camX ?? hx + 210 / z, M.suelo - (Gs - 960) / z, z];                                                    // héroe a x=330 de pantalla (primer tercio)
        const cw = p.cajaH?.w ?? 0.38, ch = p.cajaH?.h ?? 1.2;   // 1,2·h cubre los brazos levantados (manos-arriba llega a ~1,14·h)
          // ancho/alto de la caja en múltiplos de la altura del héroe (0,38 = alcance real de los brazos; el tumbado declara cajaH:{w:.5,h:.5})
        const caja = (zz) => { const xs = (hx - p.cam[0]) * zz + 540, ys = (hy - p.cam[1]) * zz + 960; return [xs - cw * hW * zz, ys - ch * hW * zz, xs + cw * hW * zz, ys + 12]; };
        const c1 = caja(z), c2 = caja(z * (1 + p.push)), x0 = Math.min(c1[0], c2[0]), y0 = Math.min(c1[1], c2[1]), x1 = Math.max(c1[2], c2[2]), y1 = Math.max(c1[3], c2[3]);   // con el empuje máximo
        p.hero = { x: Math.round(x0), y: Math.round(y0), w: Math.round(x1 - x0), h: Math.round(y1 - y0) };
        if (overlapArea(p.hero, captionBox(p.cap, 2)) > 0) throw new Error(`${p.id}: la caja del héroe ${JSON.stringify(p.hero)} toca el subtítulo (${p.cap}); baja zoom o cambia cap`);
      });
      BL = PL.flatMap((p) => [p.kw + 0.05, ...(p.end - p.at > 3.2 ? [(p.at + p.end) / 2] : [])]);
    }
    // caja del dato (el hilo, en px de pantalla con la cámara del plano) al inicio de su lectura y al final del plano; `dato:{x,y,w,h}` del plano se une
    const dataBoxDe = (p) => {
      const bs = [], z = p.cam[2] * (1 + (p.push || 0));   // con el empuje máximo de la cámara: el dato tiene que caber también ahí
      if (E.hilo && E.hilo.pos) for (const t of [Math.min(p.kw + 0.6, p.end - 0.05), p.end - 0.05]) { const q = E.hilo.pos(estadoEn(t)), r = 1.6 * q.r * z, cx = (q.x - p.cam[0]) * z + 540, cy = (q.y - p.cam[1]) * z + 960; bs.push([cx - r, cy - r, cx + r, cy + r]); }
      if (p.dato) bs.push([p.dato.x, p.dato.y, p.dato.x + p.dato.w, p.dato.y + p.dato.h]);   // dato declarado en px de pantalla
      if (p.datoW) { const w = p.datoW; bs.push([(w.x - p.cam[0]) * z + 540, (w.y - p.cam[1]) * z + 960, (w.x + w.w - p.cam[0]) * z + 540, (w.y + w.h - p.cam[1]) * z + 960]); }   // dato declarado en coordenadas del mundo (el ojo, la columna)
      if (!bs.length) return null;
      const x0 = Math.max(0, Math.min(...bs.map((b) => b[0]))), y0 = Math.max(0, Math.min(...bs.map((b) => b[1]))), x1 = Math.min(1080, Math.max(...bs.map((b) => b[2]))), y1 = Math.min(1920, Math.max(...bs.map((b) => b[3])));
      return x1 > x0 && y1 > y0 ? { x: Math.round(x0), y: Math.round(y0), w: Math.round(x1 - x0), h: Math.round(y1 - y0) } : null;
    };
    if (V5) for (const p of PL) {   // composición: dato fuera del subtítulo, de la UI de plataforma y casi fuera del héroe
      const d = dataBoxDe(p); if (!d) throw new Error(`${p.id}: sin dato visible (hilo.pos o dato)`);
      if (overlapArea(d, captionBox(p.cap, 2)) > 0) throw new Error(`${p.id}: el dato ${JSON.stringify(d)} toca el subtítulo (${p.cap})`);
      if (overlapArea(d, p.hero) > 0.15 * d.w * d.h) throw new Error(`${p.id}: el dato se mete en el héroe (>15 %)`);
      for (const u of UI_ZONES) if (overlapArea(d, u) > 0 || overlapArea(p.hero, u) > 0) throw new Error(`${p.id}: héroe o dato tocan la zona de UI ${u.id}`);
    }
    if (V6) {   // tanda 6: tipos de plano, cámara por tipo y todas las reglas del contrato (errores [v6/…]); los planos sin héroe protegen su dato
      HH0 = E.mundo.heroe.h ?? 692 * E.mundo.heroe.s; planificar(PL, G, E, dataBoxDe);
      BL = PL.flatMap((p) => [p.kw + 0.05, ...(p.end - p.at > 3.2 ? [(p.at + p.end) / 2] : [])]);
    }
    SCN = PL.map((p) => ({ id: p.id, at: p.at, capZone: p.cap, hero: p.hero, ...(V6 ? { dataBox: p.dataBox } : {}) }));
    OP.duration = () => T.dur; OP.draw = draw;
    OP.frame = (t, q = 0.92) => { draw(t); return cv.toDataURL('image/jpeg', q); };
    OP.veto = () => assertCaptionSafe(SCN);
    OP.planos = () => PL.map((p) => ({ id: p.id, at: +p.at.toFixed(3), end: +p.end.toFixed(3), kw: +p.kw.toFixed(3), hilo: p.hilo, hace: p.hace || null, cambio: p.cambio || null, cap: p.cap, hero: p.hero, dataBox: dataBoxDe(p), v: V6 ? 6 : V5 ? 5 : 0, ...(V6 ? { tipo: p.tipo, escenario: p.escenario, vista: p.vista, corte: p.corte || null, tono: p.tonoEf, entra: p.entra || null } : {}) }));
    OP.heroBox = (t) => PL[estadoEn(t).i].hero;                 // caja de pantalla del protagonista en el plano vigente (medir.mjs)
    OP.sinHeroe = (b) => { SIN_HEROE = !!b; };                  // ganchos de medida: por defecto false (camino viejo intacto)
    OP.camFija = (b) => { CAM_FIJA = !!b; };
    OP.sinDato = (b) => { SIN_DATO = !!b; };                    // tanda 6: oculta el dato grande (datoD) para medir su contraste
    OP.hiloBox = (t) => { draw(t); return HB; };                // tanda 6: caja del hilo en pantalla {x, y, r}
    OP.horno = () => horno();                                   // tanda 6: estadísticas de la caché de capas horneadas
    // tanda 6 (T0): ms medios de draw() en n fotogramas seguidos desde t0 (60 fps). getImageData(1×1) fuerza la rasterización: sin eso el canvas software difiere el trabajo y el tiempo sale falso. 10 fotogramas de calentamiento no cuentan (cachés/horneados).
    OP.bench = (n = 600, t0 = 0) => { const dt = 1 / 60, lim = T.dur - 1e-3; for (let k = 0; k < 10; k++) { draw(Math.min(lim, t0 + k * dt)); ctx.getImageData(0, 0, 1, 1); }
      const a = performance.now(); for (let k = 0; k < n; k++) { draw(Math.min(lim, t0 + (10 + k) * dt)); ctx.getImageData(0, 0, 1, 1); } return (performance.now() - a) / n; };
    OP.fits = () => captionFits();                              // tamaño relativo de cada chunk de subtítulo (1 = sin encoger)
    OP.captions = () => captionList().map((c) => ({ s: +c.s.toFixed(3), e: +c.e.toFixed(3), text: c.words.map((w) => (w.hi ? '*' : '') + w.txt).join(' ') }));
    if (V6) for (const p of PL) if (p.corte === 'ancla') { const a = OP.hiloBox(p.at - 0.001), b = OP.hiloBox(p.at + 0.001); p.anclaOff = a && b ? { dx: a.x - b.x, dy: a.y - b.y } : { dx: 0, dy: 0 }; }   // 6c: cuánto hay que desplazar el mundo nuevo para que el hilo no salte (medido con dos dibujos por corte ancla)
    // tanda 6c: mediciones de corte y de mundo-color. Se llaman desde hoja.mjs (puerta [v6/…]) y medir-6c.mjs; no corren en el render.
    const lumFrame = () => { const d = ctx.getImageData(0, 0, cv.width, cv.height).data; let s = 0, n = 0; for (let i = 0; i < d.length; i += 16) { s += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; n++; } return s / n / 255; };
    OP.cortes = () => PL.filter((p) => p.corte).map((p) => {   // ancla: el hilo antes y después del corte (≤ ANCLA_PX px); color: luminancia del pico contra la media de los lados (≤ 0,25)
      if (p.corte === 'ancla') { const a = OP.hiloBox(p.at - 0.02), b = OP.hiloBox(p.at + 0.02), d = a && b ? Math.hypot(a.x - b.x, a.y - b.y) : null; return { id: p.id, corte: 'ancla', antes: a, despues: b, dist: d && +d.toFixed(1), ok: d != null && d <= 40 }; }
      draw(p.at - VELO_T - 0.02); const l0 = lumFrame(); draw(p.at); const l1 = lumFrame(); draw(p.at + VELO_T + 0.02); const l2 = lumFrame(), dif = Math.abs(l1 - (l0 + l2) / 2);
      return { id: p.id, corte: 'color', lum: [l0, l1, l2].map((x) => +x.toFixed(3)), dif: +dif.toFixed(3), ok: dif <= 0.25 }; });
    OP.mundoColor = () => {   // color dominante REAL de cada escenario (sin héroe ni dato, a media frase del primer plano que lo usa) contra su tono.dom: media (dist ≤ MC_DIST) y parte de píxeles cerca del dom (≥ MC_SHARE)
      const MC_DIST = 0.15, MC_SHARE = 0.3, out = [], vistos = new Set(), sh = SIN_HEROE, sd = SIN_DATO; SIN_HEROE = true; SIN_DATO = true;
      for (const p of PL) { if (vistos.has(p.escenario)) continue; vistos.add(p.escenario);
        draw(Math.min(p.end - 0.05, p.at + Math.max(0.5, (p.kw - p.at) + 0.4))); const d = ctx.getImageData(0, 0, cv.width, cv.height).data, h = p.tonoEf.dom, c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
        let R = 0, G = 0, B = 0, n = 0, near = 0; for (let i = 0; i < d.length; i += 16) { R += d[i]; G += d[i + 1]; B += d[i + 2]; n++; if (Math.hypot(d[i] - c[0], d[i + 1] - c[1], d[i + 2] - c[2]) / 441.67 <= 0.2) near++; }
        const dist = Math.hypot(R / n - c[0], G / n - c[1], B / n - c[2]) / 441.67, share = near / n;
        out.push({ escenario: p.escenario, dom: h, media: [R / n, G / n, B / n].map(Math.round), dist: +dist.toFixed(3), share: +share.toFixed(3), ok: dist <= MC_DIST && share >= MC_SHARE }); }
      SIN_HEROE = sh; SIN_DATO = sd; return out; };
    // tanda 6d: mediciones de héroe, hilo y subtítulos para las puertas de hoja.mjs (no corren en el render)
    OP.capAlpha = (t) => captionAlphaAt(t, SCN);
    const pix = () => ctx.getImageData(0, 0, cv.width, cv.height).data;
    const capa = (t, apaga, umbral = 24) => { apaga(true); draw(t); const B = pix(); apaga(false); draw(t); const A = pix(), w = cv.width, h = cv.height, mw = w >> 1, m = new Uint8Array(mw * (h >> 1)); let n = 0, y0 = h, y1 = 0, sx = 0, sy = 0;   // máscara (1 de cada 2 px) de lo que dibuja la capa apagada: |con − sin| > 24
      for (let y = 0; y + 1 < h; y += 2) for (let x = 0; x + 1 < w; x += 2) { const i = (y * w + x) * 4; if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > umbral) { m[(y >> 1) * mw + (x >> 1)] = 1; n++; sx += x; sy += y; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
      return { m, n, alto: n ? (y1 - y0) / RS : 0, cx: n ? sx / n / RS : 0, cy: n ? sy / n / RS : 0 }; };
    const xor = (a, b) => { let x = 0; for (let i = 0; i < a.m.length; i++) if (a.m[i] !== b.m[i]) x++; return x / Math.max(1, a.n, b.n); };
    const media = (v) => (v.length ? v.reduce((x, y) => x + y, 0) / v.length : null);
    OP.actuacion = () => {   // por frase: energía de la POSE del héroe (función pura de t: no depende de la escala ni de la resolución) cada 0,05 s: antes de la clave (anticipa), en la clave (actúa), después (sigue)
      const pose = (t) => { const q = poseDe(PL[estadoEn(t).i], t, [0.3, 0], true); return [...q.brazos.a.map((x) => x / 100), ...q.brazos.d.map((x) => x / 100), q.lean / 10]; };   // solo movimiento corporal visible: brazos (px/100) y lean (°/10); mirada y vida en reposo (dx, dy) no cuentan
      const E = (t) => { const a = pose(t), b = pose(t + 0.05); return Math.sqrt(a.reduce((x, v, k) => x + (b[k] - v) ** 2, 0)); };
      const media = (v) => (v.length ? v.reduce((x, y) => x + y, 0) / v.length : null), out = [], sh = SIN_HEROE;
      for (const p of PL) { if (p.tipo === 'sin-heroe') { out.push({ id: p.id, tipo: p.tipo, visible: false }); continue; }
        const lim = p.end - 0.06, paso = (a, b, d) => { const v = []; for (let t = a; t < b - 1e-6; t += d) v.push(E(Math.min(lim, t))); return v; }, a0 = Math.max(p.at, p.kw - 0.4), a1 = p.kw - 0.05;
        const ant = a1 - a0 >= 0.15 ? paso(a0, a1, 0.05) : [], act = paso(p.kw - 0.05, p.kw + 0.35, 0.05), seg = paso(p.kw + 0.35, Math.min(lim, p.kw + 0.95), 0.05);
        const m = capa(Math.min(lim, p.kw + 0.2), (v) => { SIN_HEROE = v; });   // alto real del héroe en pantalla (px de 1080×1920): legibilidad en monumental
        out.push({ id: p.id, tipo: p.tipo, visible: true, ant: ant.length ? +media(ant).toFixed(3) : null, act: +Math.max(...act).toFixed(3), seg: seg.length ? +media(seg).toFixed(3) : null, alto_px: Math.round(m.alto) }); }
      SIN_HEROE = sh; return out; };
    OP.hiloCambio = () => {   // frases donde el hilo cambia de estado. El objeto-hilo se aísla (sin héroe ni dato, cámara fija, umbral alto) y se compara por descriptores (píxeles y centroide) para no confundir su deriva suave (±5 px) con un cambio:
      // cambio = la silueta cambia de tamaño ≥ 15 % o su centro se mueve ≥ 20 px o la forma cambia (xor ≥ 0,5) entre justo antes de la clave y 0,55 s después; antes = entre el inicio de la frase y justo antes de la clave: tamaño ≤ 10 % y centro ≤ 10 px
      const out = [], sd = SIN_DATO, sh = SIN_HEROE, cf = CAM_FIJA; SIN_DATO = true; SIN_HEROE = true; CAM_FIJA = true; const h = (t) => capa(t, (v) => { SIN_HILO = v; }, 90);
      const dif = (a, b) => ({ tam: Math.abs(a.n - b.n) / Math.max(1, a.n, b.n), mov: Math.hypot(a.cx - b.cx, a.cy - b.cy), xor: xor(a, b) });
      PL.forEach((p, i) => { if (!i || p.hilo === PL[i - 1].hilo) return; const k0 = Math.max(p.at + 0.02, p.kw - 0.4, p.corte === 'ancla' ? p.at + 0.42 : p.corte === 'color' ? p.at + VELO_T + 0.03 : 0), k1 = p.kw - 0.12, c0 = k1 - k0 >= 0.1 ? (h(k0 - 0.1), h(k0)) : null, a = h(k1), b = h(Math.min(p.end - 0.06, p.kw + 0.55)), d = dif(a, b), pre = c0 && dif(c0, a);   // en orden cronológico: el dibujo guarda estado (estela, aterrizaje): el primer fotograma tras un salto de tiempo sale contaminado, por eso se calienta con uno previo
        out.push({ id: p.id, de: PL[i - 1].hilo, a: p.hilo, ok: d.tam >= 0.15 || d.mov >= 20 || d.xor >= 0.5, cambio: [+d.tam.toFixed(2), +d.mov.toFixed(0), +d.xor.toFixed(2)], antes: pre && [+pre.tam.toFixed(2), +pre.mov.toFixed(1)], antes_ok: !pre || (pre.tam <= 0.1 && pre.mov <= 10) }); });
      SIN_DATO = sd; SIN_HEROE = sh; CAM_FIJA = cf; return out; };
    OP.costura = () => { const a = OP.hiloBox(0), b = OP.hiloBox(T.dur - 0.02); return { primero: PL[0].hilo, ultimo: PL[PL.length - 1].hilo, dist: a && b ? +Math.hypot(a.x - b.x, a.y - b.y).toFixed(1) : null }; };   // el hilo vuelve a su estado y sitio del primer fotograma
    OP.ready = true;
  } catch (e) { OP.bootError = String(e && e.stack || e); console.error(e); }
})();
