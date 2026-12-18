// main.js del banco — misma API window.OP que el main.js real (capture.mjs la puede manejar tal cual),
// más window.BENCH para medir. ?v=piloto | motion elige la variante; BENCH.flags apaga piezas para medir.
import { W, H, setCtx, ctx, clamp, eo, eio } from './core/lib.js';
import { T, loadTiming, allWords, SCRIPT } from './core/timing.js';
import { buildCaptions, drawCaption, captionList } from './core/captions.js';
import { transition, grain, channelTint, vignette, setAmpData } from './core/fx.js';
import { captionYAt } from './core/caption-zone.js';
import { vinetaRapida } from './core/fx-rapido.js';
import { aplicarVista, veloPuente, fondoMundo, checkContinuidad, checkViajeSubtitulo } from './core/continuidad.js';
import { impactoShake } from './core/skills-motion.js';
import { checkFoco, checkFocoCortes } from './core/enfoque.js';
import { buildPiloto } from './escenas-piloto.js';
import { buildMotion, FLAGS } from './escenas-motion.js';
import { drawFiguras } from './figuras.js';

const cv = document.getElementById('cv');
// escala de render (auditoría del pipeline): ?rs=0.6667 dibuja 720×1280 con las MISMAS coordenadas 1080×1920
const RS = +(new URLSearchParams(location.search).get('rs') || 1);
if (RS !== 1) { cv.width = Math.round(1080 * RS); cv.height = Math.round(1920 * RS); }
setCtx(cv.getContext('2d'));
const OP = (window.OP = { ready: false });
const FX = { grain: 0.09, tint: true, vignette: 0.32 };   // script.json "fx" del piloto aprobado

// amplitud sintética de voz (en producción: data/amp.json de build_audio.py). Sílabas ≈ letras/2,4.
function ampSintetica() {
  const step = 0.04, n = Math.ceil(T.dur / step) + 2, vals = new Array(n).fill(0);
  for (const w of allWords()) { const syl = Math.max(1, Math.round(w.w.replace(/[^a-záéíóúñ0-9]/gi, '').length / 2.4));
    for (let k = Math.floor(w.s / step); k <= Math.ceil(w.e / step); k++) { const u = (k * step - w.s) / (w.e - w.s); if (u < 0 || u > 1) continue;
      vals[k] = Math.max(vals[k], 0.35 + 0.6 * Math.abs(Math.sin(u * Math.PI * syl))); } }
  return { step, vals };
}

// ------------------------------- A · piloto: cámara y cortes de siempre -------------------------------
function drawPiloto(S, t) {
  let i = S.length - 1; while (i > 0 && S[i].at > t) i--;
  const sh = S[i], end = i < S.length - 1 ? S[i + 1].at : T.dur, d = end - sh.at, lt = t - sh.at;
  const drawShot = (s2, lt2, d2, t2) => {
    const pu = 1 + 0.08 * (1 - eo(clamp(lt2 / 0.32))), dr = 1 + (s2.zoom ?? 0.06) * eio(clamp(lt2 / d2)), [ax, ay] = s2.cam || [540, 900];
    ctx.save(); ctx.translate(ax, ay); ctx.scale(pu * dr, pu * dr); ctx.translate(-ax, -ay); s2.draw(lt2, d2, t2); ctx.restore();
  };
  if (i > 0 && sh.trans && lt < (sh.trans.dur || 0.35)) {
    const prev = S[i - 1], pd = sh.at - prev.at;
    transition(sh.trans.type || 'fade', lt / (sh.trans.dur || 0.35), () => drawShot(prev, pd + lt, pd, t), () => drawShot(sh, lt, d, t), sh.trans.cx, sh.trans.cy);
  } else drawShot(sh, lt, d, t);
  ctx.globalAlpha = 1;
  if (i > 0 && !sh.trans && lt < 0.08) { ctx.fillStyle = '#FFFFFF'; ctx.globalAlpha = 0.22 * (1 - lt / 0.08); ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
}
// ------------------------------- B · motion: continuidad + temblor anclado -------------------------------
function drawMotion(S, t) {
  let i = S.length - 1; while (i > 0 && S[i].at > t) i--;
  const sh = S[i], end = i < S.length - 1 ? S[i + 1].at : T.dur, d = end - sh.at, lt = t - sh.at;
  ctx.save();
  const k = impactoShake(lt, sh.impactos || [], 9);                // temblor anclado a la palabra (no al subtítulo)
  if (k.x || k.y) { ctx.translate(W / 2 + k.x, H / 2 + k.y); ctx.rotate(k.rot); ctx.translate(-W / 2, -H / 2); }
  if (FLAGS.cont) aplicarVista(S, i, lt, d);
  else { const pu = 1 + 0.08 * (1 - eo(clamp(lt / 0.32))), dr = 1 + 0.06 * eio(clamp(lt / d)), [ax, ay] = sh.cam || [540, 900];
    ctx.translate(ax, ay); ctx.scale(pu * dr, pu * dr); ctx.translate(-ax, -ay); }
  fondoMundo(FLAGS.cont ? S : S.map((s) => ({ ...s, puente: 'corte' })), i, lt);
  sh.draw(lt, d, t);
  ctx.restore();
  if (FLAGS.cont) veloPuente(S, i, lt, d);
  else if (i > 0 && lt < 0.08) { ctx.fillStyle = '#FFFFFF'; ctx.globalAlpha = 0.22 * (1 - lt / 0.08); ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
}

let V = new URLSearchParams(location.search).get('v') || 'motion';
const SH = {};
function draw(t, v = V) {
  t = clamp(t, 0, T.dur - 1e-4);
  ctx.setTransform(RS, 0, 0, RS, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.letterSpacing = '0px';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  if (v === 'figuras') { drawFiguras(t); return; }
  const S = SH[v];
  (v === 'piloto' ? drawPiloto : drawMotion)(S, t);
  ctx.setTransform(RS, 0, 0, RS, 0, 0); ctx.globalAlpha = 1; ctx.letterSpacing = '0px';
  if (FX.tint) channelTint(); if (FX.vignette) (FLAGS.rapido ? vinetaRapida : vignette)(FX.vignette); if (FX.grain) grain(FX.grain, 7);
  drawCaption(t, captionYAt(t, S));
}

(async () => {
  try {
    await document.fonts.load('900 100px Inter');
    await loadTiming(); setAmpData(ampSintetica());
    buildCaptions({ lines: SCRIPT });
    SH.piloto = buildPiloto(); SH.motion = buildMotion();
    OP.duration = () => T.dur; OP.draw = draw;
    OP.frame = (t, q = 0.92) => { draw(t); return cv.toDataURL('image/jpeg', q); };
    OP.shots = () => SH[V].map((s, i, a) => ({ id: s.id, at: +s.at.toFixed(3), end: +(i < a.length - 1 ? a[i + 1].at : T.dur).toFixed(3), note: s.note || '' }));
    OP.captions = () => captionList().map((c) => ({ s: +c.s.toFixed(3), e: +c.e.toFixed(3), text: c.words.map((w) => (w.hi ? '*' : '') + w.txt).join(' ') }));
    OP.cues = () => [];
    window.BENCH = {
      flags: FLAGS, setV: (v) => { V = v; }, getV: () => V, draw,
      frame: (t, v, q = 0.92) => { draw(t, v); return cv.toDataURL('image/jpeg', q); },
      checks: () => ({ continuidad: [...checkContinuidad(SH.motion), ...checkViajeSubtitulo(SH.motion)], piloto_viaje_subtitulo: checkViajeSubtitulo(SH.piloto), foco: [...checkFocoCortes(SH.motion), ...SH.motion.flatMap((s) => checkFoco(s, s._F, { elsIds: Object.keys(s.els(0, 1)) }))] }),
      ready: true,
    };
    OP.ready = true;
  } catch (e) { OP.bootError = String(e && e.stack || e); console.error(e); }
})();
