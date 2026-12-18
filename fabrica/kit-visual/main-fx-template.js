// Boot: fonts → script + timing → captions → shots. Then draw(t) renders film time t (pure function of t).
// window.OP is the API tools/capture.mjs drives: ready, bootError, duration(), draw(t), frame(t, q), cues(), shots().
import { W, H, setCtx, ctx, clamp, eo, eio } from './core/lib.js';
import { T, loadTiming } from './core/timing.js';
import { buildCaptions, drawCaption, captionList } from './core/captions.js';
import { buildShots } from './shots.js';
import { transition, grain, channelTint, vignette, loadAmp } from './core/fx.js';
import { captionYAt, assertCaptionSafe } from './core/caption-zone.js';

const cv = document.getElementById('cv');
setCtx(cv.getContext('2d'));
const OP = (window.OP = { ready: false });

function draw(t) {
  t = clamp(t, 0, T.dur - 1e-4);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.letterSpacing = '0px';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const S = OP._shots; let i = S.length - 1; while (i > 0 && S[i].at > t) i--;
  const sh = S[i], end = i < S.length - 1 ? S[i + 1].at : T.dur, d = end - sh.at, lt = t - sh.at;
  // camera: punch-in on the cut + a slow push across the shot ("camera always moving")
  const punch = 1 + 0.08 * (1 - eo(clamp(lt / 0.32)));
  const drift = 1 + (sh.zoom ?? 0.06) * eio(clamp(lt / d));
  const [cx, cy] = sh.cam || [540, 900];
  const drawShot = (s2, lt2, d2, t2) => {
    const pu = 1 + 0.08 * (1 - eo(clamp(lt2 / 0.32)));
    const dr = 1 + (s2.zoom ?? 0.06) * eio(clamp(lt2 / d2));
    const [ax, ay] = s2.cam || [540, 900];
    ctx.save(); ctx.translate(ax, ay); ctx.scale(pu * dr, pu * dr); ctx.translate(-ax, -ay);
    s2.draw(lt2, d2, t2);
    ctx.restore();
  };
  // mejora 6: transición con forma opt-in por escena (sh.trans = {type, dur, cx, cy}); sin trans = corte de siempre.
  // La costura del bucle (última→primera) nunca lleva transición: la primera escena no declara trans.
  if (i > 0 && sh.trans && lt < (sh.trans.dur || 0.35)) {
    const prev = S[i - 1], pd = sh.at - prev.at;
    transition(sh.trans.type || 'fade', lt / (sh.trans.dur || 0.35),
      () => drawShot(prev, pd + lt, pd, t),
      () => drawShot(sh, lt, d, t), sh.trans.cx, sh.trans.cy);
  } else drawShot(sh, lt, d, t);
  ctx.globalAlpha = 1; ctx.letterSpacing = '0px';
  if (i > 0 && !sh.trans && lt < 0.08) { ctx.fillStyle = '#FFFFFF'; ctx.globalAlpha = 0.22 * (1 - lt / 0.08); ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  // mejora 7 + 1: color de canal y viñeta (script.json "fx": {grain, tint, vignette}); grano antes del subtítulo
  const FX = (OP.script && OP.script.fx) || {};
  if (FX.tint) channelTint();
  if (FX.vignette) vignette(FX.vignette);
  if (FX.grain) grain(FX.grain, 7); // grano fijo: animado por fotograma dispara el bitrate del master
  // sin fade: frame 0 es el gancho y el último fotograma enlaza en bucle con el primero
  // subtítulo nunca tapa la acción (2026-12-17): cada shot declara hero/dataBox (+capZone
  // opcional) y captionYAt elige arriba/abajo alternando, con viaje suave de 0.28 s.
  drawCaption(t, captionYAt(t, S));
}

(async () => {
  try {
    await document.fonts.load('900 100px Inter');
    const script = await (await fetch('script.json', { cache: 'no-store' })).json();
    await loadTiming(); await loadAmp();
    buildCaptions(script);
    const { shots, cues } = buildShots();
    shots.sort((a, b) => a.at - b.at);
    OP._shots = shots; OP.script = script;
    OP.duration = () => T.dur;
    OP.draw = draw;
    // auditoría 2026-12-18: el veto (check-captions sobre script.json) y el render (captionYAt sobre
    // los shots) leían DOS declaraciones distintas. capture.mjs exige esta auditoría sobre lo que de
    // verdad se dibuja antes de escribir un solo fotograma.
    OP.captionAudit = () => { const r = assertCaptionSafe(shots); return { ok: r.ok, fails: r.fails, sweeps: r.sweeps }; };
    OP.frame = (t, q = 0.92) => { draw(t); return cv.toDataURL('image/jpeg', q); };
    OP.shots = () => shots.map((s, i) => ({ id: s.id, at: +s.at.toFixed(3), end: +(i < shots.length - 1 ? shots[i + 1].at : T.dur).toFixed(3), note: s.note || '' }));
    OP.captions = () => captionList().map((c) => ({ s: +c.s.toFixed(3), e: +c.e.toFixed(3), text: c.words.map((w) => (w.hi ? '*' : '') + w.txt).join(' ') }));
    OP.cues = () => cues.slice().sort((a, b) => a.t - b.t);
    OP.ready = true;
    // preview mode (not capture): play in real time, ?t=12.3 to hold a frame
    const q = new URLSearchParams(location.search);
    if (!q.has('capture')) {
      if (q.has('t')) draw(+q.get('t'));
      else {
        const audio = new Audio('data/mix.wav'); let t0 = null;
        const btn = document.getElementById('play'); btn.hidden = false;
        btn.onclick = () => { btn.hidden = true; t0 = performance.now(); audio.currentTime = 0; audio.play().catch(() => {}); };
        const loop = (now) => { const t = t0 == null ? 0 : (now - t0) / 1000; draw(t0 == null ? 0 : t); if (t0 != null && t > T.dur) { t0 = null; btn.hidden = false; } requestAnimationFrame(loop); };
        requestAnimationFrame(loop);
      }
    }
  } catch (e) { OP.bootError = String(e && e.stack || e); console.error(e); }
})();
