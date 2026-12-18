// timing-stub.js — imita core/timing.js (lines.json + words.json de build_audio.py) para el banco.
// Narración sintética de 4 frases del piloto corazón con tiempos por palabra repartidos por peso de
// letras (mismo criterio que build_audio.py). Sin voz real: la sincronía se ve en el subtítulo karaoke.
export const SCRIPT = [
  { text: 'Late unas 100.000 veces al día.', caps: 'LATE *UNAS | *100.000 VECES | AL *DÍA', dur: 2.55 },
  { text: 'Del tamaño de tu puño.', caps: 'DEL *TAMAÑO | DE TU *PUÑO', dur: 1.75 },
  { text: 'Pesa entre 200 y 425 gramos.', caps: 'PESA *ENTRE | *200 Y 425 | *GRAMOS', dur: 2.45 },
  { text: 'Y cada golpe empuja sangre.', caps: 'Y CADA *GOLPE | EMPUJA *SANGRE', dur: 2.0 },
];
const LEAD = 0.25, GAP = 0.22, OUTRO = 0.45;
export const T = { dur: 0, lines: [] };
const WORDS = [];
(() => {
  let t = LEAD;
  SCRIPT.forEach((ln, i) => {
    const s = t, e = t + ln.dur; T.lines.push({ i, text: ln.text, start: s, end: e });
    const toks = ln.text.split(/\s+/), wts = toks.map((x) => Math.max(2, x.replace(/[¿?,.]/g, '').length));
    const tot = wts.reduce((a, b) => a + b, 0); let wt = s;
    toks.forEach((tok, k) => { const wd = ln.dur * wts[k] / tot; WORDS.push({ w: tok, line: i, s: wt, e: wt + wd }); wt += wd; });
    t = e + GAP;
  });
  T.dur = t - GAP + OUTRO;
})();
export async function loadTiming() { return T; }
export const lineWords = (i) => WORDS.filter((w) => w.line === i);
export const allWords = () => WORDS;
export const L = (i) => T.lines[i].start;
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
/** inicio (s) de la palabra `w` (primera aparición desde la frase `line`, o en todo el guion). */
export function Wd(w, line = null) {
  const k = norm(w), hit = WORDS.find((x) => (line == null || x.line === line) && norm(x.w) === k);
  if (!hit) throw new Error('Wd: palabra no encontrada: ' + w);
  return hit.s;
}
export const WdEnd = (w, line = null) => { const k = norm(w); return WORDS.find((x) => (line == null || x.line === line) && norm(x.w) === k).e; };
