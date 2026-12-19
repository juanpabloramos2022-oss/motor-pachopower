// main.js (cuentas) — render de un guion con cuentas: una escena por frase, cámara continua (sin cortes duros),
// hilo visual que cambia de estado en la PALABRA clave de cada frase, subtítulo verbatim de una capa con zona/fundido
// del motor (caption-zone.js) y fx del canal. API window.OP igual que el main.js de producción (capture-v2 la maneja tal cual).
//   index.html?g=<id>&rs=0.6667   → build/<id>/timing.json + guion + escenas-<modulo>.js
import { W, H, setCtx, ctx, clamp, lerp } from './core/lib.js';
import { T, loadTiming, lineWords } from './core/timing.js';
import { buildCaptions, drawCaption, captionList } from './core/captions.js';
import { grain, channelTint, vignette } from './core/fx.js';
import { captionYAt, captionAlphaAt, assertCaptionSafe } from './core/caption-zone.js';

const Q = new URLSearchParams(location.search), ID = Q.get('g'), RS = +(Q.get('rs') || 1);
const cv = document.getElementById('cv');
if (RS !== 1) { cv.width = Math.round(1080 * RS); cv.height = Math.round(1920 * RS); }
setCtx(cv.getContext('2d'));
const OP = (window.OP = { ready: false });
export const eio = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ]/g, '');

let G, E, PL = [], SCN = [];
function estadoEn(t) {
  let i = PL.length - 1; while (i > 0 && PL[i].at > t) i--;
  const p = PL[i], prev = PL[Math.max(0, i - 1)];
  const u = i === 0 ? 1 : eio(clamp((t - p.kw) / 0.45));
  return { t, i, p, prev, lt: t - p.at, d: p.end - p.at, u, estado: p.hilo, antes: prev.hilo, kw: p.kw, at: p.at, end: p.end };
}
function draw(t) {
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

(async () => {
  try {
    await document.fonts.load('900 100px Inter');
    await loadTiming(`./build/${ID}/timing.json?x=${Date.now()}`);
    G = await (await fetch(`./build/${ID}/guion.json`)).json();
    E = (await import(`./escenas-${G.escenas}.js`)).default;
    buildCaptions(G);
    PL = G.lines.map((l, i) => {
      const pl = E.planos[l.id]; if (!pl) throw new Error('falta plano ' + l.id);
      const ln = T.lines[i], ws = lineWords(i), clave = (l.caps || '').split(/\s+/).find((w) => w.startsWith('*'));
      const kwW = clave ? ws.find((w) => norm(w.w) === norm(clave)) : null;
      return { ...pl, id: l.id, hilo: l.hilo, at: i === 0 ? 0 : ln.start - 0.12, end: i < G.lines.length - 1 ? T.lines[i + 1].start - 0.12 : T.dur, kw: (kwW ? kwW.s : ln.start) - 0.12, words: ws };
    });
    SCN = PL.map((p) => ({ id: p.id, at: p.at, capZone: p.cap, hero: p.hero }));
    OP.duration = () => T.dur; OP.draw = draw;
    OP.frame = (t, q = 0.92) => { draw(t); return cv.toDataURL('image/jpeg', q); };
    OP.veto = () => assertCaptionSafe(SCN);
    OP.planos = () => PL.map((p) => ({ id: p.id, at: +p.at.toFixed(3), end: +p.end.toFixed(3), kw: +p.kw.toFixed(3), hilo: p.hilo, cap: p.cap, hero: p.hero }));
    OP.captions = () => captionList().map((c) => ({ s: +c.s.toFixed(3), e: +c.e.toFixed(3), text: c.words.map((w) => (w.hi ? '*' : '') + w.txt).join(' ') }));
    OP.ready = true;
  } catch (e) { OP.bootError = String(e && e.stack || e); console.error(e); }
})();
