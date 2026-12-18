// Captions: 1-3 words, Inter Black, white with a thick ink outline, ONE yellow word.
// UBICACIÓN (pachopower 2026-12-17, orden de pablo): nunca fijo en el tercio inferior.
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
      caps.push({ line: i, s: words[0].s - 0.03, words });
    });
  });
  caps.forEach((c, k) => {
    const next = caps[k + 1], lineEnd = T.lines[c.line].end;
    c.e = next ? (next.s - lineEnd > 0.7 && next.line !== c.line ? lineEnd + 0.35 : next.s) : T.dur;
  });
  return caps;
}
export const captionList = () => caps;

export function drawCaption(t, cy = CAP.y) {
  const c = caps.find((c) => t >= c.s && t < c.e); if (!c) return;
  const lt = t - c.s, size = CAP.size;
  ctx.font = `900 ${size}px Inter`; ctx.letterSpacing = '-2px';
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
  const sc = (lt < 0.2 ? lerp(0.65, 1, eob(seg(lt, 0, 0.2))) : 1) * fit;
  ctx.save(); ctx.translate(CAP.cx, cy); ctx.scale(sc, sc);
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.lineJoin = 'round';
  const lh = size, y0 = -(lines.length - 1) * lh / 2;
  lines.forEach((ln, li) => {
    let x = -width(ln) / 2; const y = y0 + li * lh;
    ln.forEach((w, wi) => {
      // VERSUS (canal): dos colores fijos A/B, piel cian vs pulmon amarillo; la activa crece
      const active = t >= w.s && t < w.e + 0.12;
      const col = t >= w.s ? ((wi + li) % 2 ? C.cyan : C.yellow) : C.white;
      ctx.save(); ctx.translate(x + w.w / 2, y); if (active) ctx.scale(1.045, 1.045); ctx.translate(-w.w / 2, 0);
      ctx.lineWidth = 30; ctx.strokeStyle = C.ink; ctx.strokeText(w.txt, 0, 10); ctx.strokeText(w.txt, 0, 0);
      ctx.fillStyle = col; ctx.fillText(w.txt, 0, 0); ctx.restore();
      x += w.w + sp;
    });
  });
  ctx.letterSpacing = '0px'; ctx.restore();
}
