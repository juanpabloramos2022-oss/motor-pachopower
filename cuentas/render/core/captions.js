// Captions: 1-3 words, Inter Black, white with a thick ink outline, ONE yellow word.
// UBICACIÓN (Musepower 2026-12-17, orden de pablo): nunca fijo en el tercio inferior.
// La zona la decide caption-zone.js según dónde vive el protagonista de cada escena
// (arriba si la acción está abajo, abajo si está arriba, alternando en el mismo video).
// main.js pasa drawCaption(t, captionYAt(t, scenes)); sin cy cae a la zona bottom segura.
// Each script line has "caps": "WHAT IF *YOU | SWALLOW *GUM?"  ("|" = next caption, "*" = the yellow word).
// Without "caps", the line is chunked automatically (2-3 words, the longest word goes yellow).
// A chunk appears 0.05 s before its first word and stays until the next chunk (or shortly after the line ends).
import { ctx, C, clamp, lerp, seg, eob } from './lib.js';
import { T, lineWords } from './timing.js';

// cx corrido a la izquierda y maxW 800: el borde derecho (<=870) nunca entra al rail
// de botones de TikTok/Reels/Shorts (x>905). size 132 = CAP_ZONES de caption-zone.js.
export const CAP = { cx: 470, y: 1360, size: 132, maxW: 800 };
// Rotación canal (pablo 2026-12-18): ronald-caja entra a la lista tras ver las pruebas
// Ronald & Jay. Una sola capa de texto siempre: la caja es fondo, la palabra gigante
// REEMPLAZA el chunk del payoff y el gancho es el mismo subtítulo en frame 0, nunca
// una segunda capa ni logo persistente. Fundido/veto de caption-zone.js mandan igual.
export const CAPTION_STYLES = ['karaoke', 'pop', 'versus', 'marcador', 'ronald-caja'];
let caps = [];

function autoChunks(text) {
  const ws = text.toUpperCase().split(/\s+/).filter(Boolean), out = [];
  for (let i = 0; i < ws.length;) { const n = ws.length - i === 4 ? 2 : Math.min(3, ws.length - i); out.push(ws.slice(i, i + n)); i += n; }
  return out.map((c) => { const k = c.reduce((b, w, j) => (w.replace(/[^A-Z]/g, '').length > c[b].replace(/[^A-Z]/g, '').length ? j : b), 0); return c.map((w, j) => (j === k ? '*' + w : w)).join(' '); });
}

export function buildCaptions(script) {
  caps = [];
  script.lines.forEach((ln, i) => {
    const chunks = (ln.caps ? ln.caps.split('|') : autoChunks(ln.text)).map((s) => s.trim()).filter(Boolean);
    const ws = lineWords(i); if (!ws.length) return;
    // VERSUS (canal): caps tokens = display_text tokens in order; each word carries its spoken start,
    // fills yellow as it is said. One layer only, anti-spoiler: a chunk never shows before its first word.
    let idx = 0;
    chunks.forEach((c) => {
      const toks = c.split(/\s+/);
      const words = toks.map((w) => {
        const tw = ws[Math.min(idx, ws.length - 1)]; idx++;
        return { txt: w.replace('*', ''), hi: w.startsWith('*'), s: tw.s, e: tw.e };
      });
      caps.push({ line: i, s: i === 0 && idx <= toks.length ? 0 : words[0].s - 0.03, words }); // frame 0 ya trae el gancho
    });
  });
  caps.forEach((c, k) => {
    const next = caps[k + 1], lineEnd = T.lines[c.line].end;
    c.e = next ? (next.s - lineEnd > 0.7 && next.line !== c.line ? lineEnd + 0.35 : next.s) : T.dur;
  });
  return caps;
}
export const captionList = () => caps;

// opts: {style:'karaoke'|'pop'|'versus'|'marcador'|'ronald-caja', payoff?:bool, gancho?:bool}
// ronald-caja: pill semitransparente + palabra clave dorada + subrayado marcador;
// payoff con chunk de 1 palabra = palabra gigante condensada; gancho = frame 0 grande arriba
// (la zona la sigue decidiendo caption-zone.js, pasar cy de la zona top).
export function drawCaption(t, cy = CAP.y, opts = {}) {
  const c = caps.find((c) => t >= c.s && t < c.e); if (!c) return;
  const lt = t - c.s, size = opts.size ?? CAP.size;
  const ronald = opts.style === 'ronald-caja';
  const gigante = ronald && opts.payoff && c.words.length === 1;
  ctx.font = gigante || (ronald && opts.gancho) ? `${size}px Anton, Inter` : `900 ${size}px Inter`;
  ctx.letterSpacing = gigante ? '0px' : '-2px';
  const sp = size * 0.36;
  c.words.forEach((w) => (w.w = ctx.measureText(w.txt).width));
  const width = (ws) => ws.reduce((a, w) => a + w.w, 0) + sp * (ws.length - 1);
  let lines = [c.words];
  if (width(c.words) > CAP.maxW && c.words.length > 1) {
    let best = null;
    for (let i = 1; i < c.words.length; i++) { const a = c.words.slice(0, i), b = c.words.slice(i), m = Math.max(width(a), width(b)); if (!best || m < best.m) best = { m, l: [a, b] }; }
    lines = best.l;
  }
  const fit = Math.min(1, CAP.maxW / Math.max(...lines.map(width)));
  const boost = gigante ? 1.55 : (ronald && opts.gancho ? 1.18 : 1);
  const sc = (lt < 0.2 && c.s > 0 ? lerp(0.65, 1, eob(seg(lt, 0, 0.2))) : 1) * fit * boost;   // c.s = 0: gancho del frame 0 a TAMAÑO COMPLETO, sin pop-in (Pablo, 18-dic)
  const base = ctx.getTransform().a;   // escala de render (rs): la sombra v5 se mide en px de dispositivo
  ctx.save(); ctx.translate(CAP.cx, cy); ctx.scale(sc, sc);
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.lineJoin = 'round';
  const lh = size, y0 = -(lines.length - 1) * lh / 2;
  if (ronald && !gigante) { // caja/pill: legibilidad sobre fondo ocupado, sin tapar protagonista (veto manda)
    const bw = Math.max(...lines.map(width)) + 72, bh = lines.length * lh + 44;
    ctx.save(); ctx.fillStyle = 'rgba(10,14,24,0.62)';
    ctx.beginPath(); ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 42); ctx.fill(); ctx.restore();
  }
  lines.forEach((ln, li) => {
    let x = -width(ln) / 2; const y = y0 + li * lh;
    ln.forEach((w, wi) => {
      // VERSUS (canal): dos colores fijos A/B, piel cian vs pulmon amarillo; la activa crece
      const active = t >= w.s && t < w.e + 0.12;
      const marcador = opts.style === 'marcador';
      const col = marcador ? (w.hi ? '#1C1C22' : C.white)
        : ronald ? (w.hi || active ? C.yellow : C.white)
        : t >= w.s ? ((wi + li) % 2 ? C.cyan : C.yellow) : C.white;
      ctx.save(); ctx.translate(x + w.w / 2, y); if (active) ctx.scale(1.045, 1.045); ctx.translate(-w.w / 2, 0);
      if (marcador && w.hi) { // resaltado marcador dorado tras la palabra clave (una capa)
        ctx.save(); ctx.translate(w.w / 2, 2); ctx.rotate(-0.022);
        ctx.beginPath(); ctx.roundRect(-w.w / 2 - 18, -60, w.w + 36, 120, 20);
        ctx.fillStyle = C.yellow; ctx.fill(); ctx.restore();
      }
      if (!(marcador && w.hi)) { ctx.lineWidth = 30 * size / CAP.size; ctx.strokeStyle = C.ink; if (opts.v5) { ctx.shadowColor = 'rgba(0,0,0,0.25)'; ctx.shadowBlur = 18 * base; ctx.shadowOffsetY = 8 * base; } ctx.strokeText(w.txt, 0, 10); ctx.shadowColor = 'rgba(0,0,0,0)'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; ctx.strokeText(w.txt, 0, 0); }
      ctx.fillStyle = col; ctx.fillText(w.txt, 0, 0);
      if (ronald && (w.hi || gigante)) { // subrayado marcador en la palabra clave
        ctx.fillStyle = C.yellow; ctx.beginPath();
        ctx.roundRect(-4, size * 0.42, w.w + 8, 16, 8); ctx.fill();
      }
      ctx.restore();
      x += w.w + sp;
    });
  });
  ctx.letterSpacing = '0px'; ctx.restore();
}

/** tanda 5: tamaño relativo (1 = sin encoger) de cada chunk, con la misma partición en 2 renglones que drawCaption. Para el veto de la hoja (fit < 0,82 = chunk demasiado largo). */
export function captionFits(opts = {}) {
  const size = opts.size ?? CAP.size; ctx.save(); ctx.font = `900 ${size}px Inter`; ctx.letterSpacing = '-2px'; const sp = size * 0.36;
  const out = caps.map((c) => { const ws = c.words.map((w) => ctx.measureText(w.txt).width), width = (a) => a.reduce((x, y) => x + y, 0) + sp * (a.length - 1); let m = width(ws);
    if (m > CAP.maxW && ws.length > 1) { m = Infinity; for (let i = 1; i < ws.length; i++) m = Math.min(m, Math.max(width(ws.slice(0, i)), width(ws.slice(i)))); }
    return { s: +c.s.toFixed(2), text: c.words.map((w) => w.txt).join(' '), fit: +Math.min(1, CAP.maxW / m).toFixed(3) }; });
  ctx.letterSpacing = '0px'; ctx.restore(); return out;
}
