// main.js (cuentas) — render de un guion con cuentas: una escena por frase, cámara continua (sin cortes duros),
// hilo visual que cambia de estado en la PALABRA clave de cada frase, subtítulo verbatim de una capa con zona/fundido
// del motor (caption-zone.js) y fx del canal. API window.OP igual que el main.js de producción (capture-v2 la maneja tal cual).
//   index.html?g=<id>&rs=0.6667   → build/<id>/timing.json + guion + escenas-<modulo>.js
import { W, H, setCtx, ctx, clamp, lerp } from './core/lib.js';
import { T, loadTiming, lineWords } from './core/timing.js';
import { buildCaptions, drawCaption, captionList } from './core/captions.js';
import { grain, channelTint, vignette } from './core/fx.js';
import { poseDe, mirar, dibujar as dibujarHeroe } from './core/heroe.js';
import { captionYAt, captionAlphaAt, assertCaptionSafe } from './core/caption-zone.js';

const Q = new URLSearchParams(location.search), ID = Q.get('g'), RS = +(Q.get('rs') || 1), NOCAP = Q.get('nocap') === '1', NOFX = Q.get('nofx') === '1';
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
  if (E.mundo) return drawMundo(t);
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
function drawMundo(t) {
  t = clamp(t, 0, T.dur - 1e-4);
  ctx.setTransform(RS, 0, 0, RS, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.letterSpacing = '0px'; ctx.filter = 'none';
  const S = estadoEn(t), M = E.mundo;
  // cámara: anticipa 0,25 s en el hueco de voz, nunca queda quieta (deriva lenta continua, no depende de la frase)
  let j = PL.length - 1; while (j > 0 && PL[j].at - 0.25 > t) j--;
  const cp = PL[j], cq = PL[Math.max(0, j - 1)], k = j === 0 ? 1 : eio(clamp((t - (cp.at - 0.25)) / 0.85));
  const c0 = lerpV(cq.cam, cp.cam, k), ph = 2 * Math.PI * t, cic = (per) => T.dur / Math.max(1, Math.round(T.dur / per)),   // periodos que cierran ciclo exacto: frame final = frame 0
    cam = [c0[0] + 8 * Math.sin(ph / cic(9.1)), c0[1] + 6 * Math.sin(ph / cic(8.3)), c0[2] * (1 + 0.012 * Math.sin(ph / cic(7.2)))];
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(cam[2], cam[2]); ctx.translate(-cam[0], -cam[1]);
  M.fondo(S); motas(t);
  // props cruzados 0,35 s: el plano anterior sale mientras el nuevo entra (nada desaparece en seco)
  const fade = S.i > 0 ? eio(clamp(S.lt / 0.35)) : 1;
  if (fade < 1 && S.prev.props) { const Sp = { ...S, p: S.prev, i: S.i - 1, lt: t - S.prev.at, d: S.prev.end - S.prev.at, kw: S.prev.kw, at: S.prev.at, end: S.prev.end, estado: S.prev.hilo, antes: PL[Math.max(0, S.i - 2)].hilo, u: 1 };
    ctx.globalAlpha = 1 - fade; S.prev.props(Sp); }
  ctx.globalAlpha = fade; S.p.props && S.p.props(S); ctx.globalAlpha = 1;
  // héroe: una sola vez; posición del mundo (puede cambiar por plano) mezclada con la cámara; mira al hilo
  const hp = (pl) => ({ ...M.heroe, ...(pl.heroe || {}) }), h0 = hp(cq), h1 = hp(cp), hx = lerp(h0.x, h1.x, k), hy = lerp(h0.y, h1.y, k);
  const vis = lerp(h0.visible === false ? 0 : 1, h1.visible === false ? 0 : 1, k);
  if (vis > 0.01) {
    const q = E.hilo.pos ? E.hilo.pos(S) : { x: hx, y: hy - 300 }, cab = [hx, hy - (M.heroe.h || 540) * 0.9];
    const pose = poseDe(S.p, t, mirar(cab, q));
    ctx.globalAlpha = vis; dibujarHeroe(pose, { ...h1, x: hx, y: hy, t }); ctx.globalAlpha = 1;
  }
  E.hilo(S);
  ctx.restore();
  ctx.setTransform(RS, 0, 0, RS, 0, 0); ctx.globalAlpha = 1;
  if (!NOFX) { if (E.fx.tint) channelTint(); if (E.fx.vignette) vignette(E.fx.vignette); if (E.fx.grain) grain(E.fx.grain, 7); }
  if (!NOCAP) { ctx.globalAlpha = captionAlphaAt(t, SCN); drawCaption(t, captionYAt(t, SCN), { style: G.caption_style }); ctx.globalAlpha = 1; }
}

(async () => {
  try {
    await document.fonts.load('900 100px Inter');
    await loadTiming(`./build/${ID}/timing.json?x=${Date.now()}`);
    G = await (await fetch(`./build/${ID}/guion.json`)).json();
    E = (await import(`./escenas-${G.escenas}.js`)).default;
    buildCaptions(G); if (E.hilo && E.hilo.ajustar) E.hilo.ajustar(T.dur);
    PL = G.lines.map((l, i) => {
      const pl = E.planos[l.id]; if (!pl) throw new Error('falta plano ' + l.id);
      const ln = T.lines[i], ws = lineWords(i), clave = (l.caps || '').split(/\s+/).find((w) => w.startsWith('*'));
      const kwW = clave ? ws.find((w) => norm(w.w) === norm(clave)) : null;
      return { ...pl, id: l.id, hilo: l.hilo, hace: l.hace, emocion: l.emocion, cambio: l.cambio, at: i === 0 ? 0 : ln.start - 0.12, end: i < G.lines.length - 1 ? T.lines[i + 1].start - 0.12 : T.dur, kw: (kwW ? kwW.s : ln.start) - 0.12, words: ws };
    });
    PL.forEach((p, i) => { p.prev = i ? PL[i - 1] : null; });
    SCN = PL.map((p) => ({ id: p.id, at: p.at, capZone: p.cap, hero: p.hero }));
    OP.duration = () => T.dur; OP.draw = draw;
    OP.frame = (t, q = 0.92) => { draw(t); return cv.toDataURL('image/jpeg', q); };
    OP.veto = () => assertCaptionSafe(SCN);
    OP.planos = () => PL.map((p) => ({ id: p.id, at: +p.at.toFixed(3), end: +p.end.toFixed(3), kw: +p.kw.toFixed(3), hilo: p.hilo, hace: p.hace || null, cambio: p.cambio || null, cap: p.cap, hero: p.hero }));
    OP.captions = () => captionList().map((c) => ({ s: +c.s.toFixed(3), e: +c.e.toFixed(3), text: c.words.map((w) => (w.hi ? '*' : '') + w.txt).join(' ') }));
    OP.ready = true;
  } catch (e) { OP.bootError = String(e && e.stack || e); console.error(e); }
})();
