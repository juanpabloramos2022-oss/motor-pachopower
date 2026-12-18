// timing-data.js — imita core/timing.js del motor leyendo los data/*.json REALES que escribe la voz
// (build_audio.py en producción; banco-cine/voz.py en el banco). Sin tiempos sintéticos.
export const T = { dur: 0, lines: [] };
let WORDS = [];
export let SCRIPT = null;
export async function loadTiming(base = './data/') {
  const [ln, ws, sc] = await Promise.all(['lines.json', 'words.json', '../guion.json'].map((f) => fetch(base + f).then((r) => r.json())));
  T.dur = ln.duration; T.lines = ln.lines; WORDS = ws; SCRIPT = sc; return T;
}
export const lineWords = (i) => WORDS.filter((w) => w.line === i);
export const allWords = () => WORDS;
export const L = (i) => T.lines[i].start;
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
export function Wd(w, line = null) {
  const k = norm(w), hit = WORDS.find((x) => (line == null || x.line === line) && norm(x.w) === k);
  if (!hit) throw new Error('Wd: palabra no encontrada: ' + w + (line != null ? ' (línea ' + line + ')' : ''));
  return hit.s;
}
export const WdEnd = (w, line = null) => { const k = norm(w); return WORDS.find((x) => (line == null || x.line === line) && norm(x.w) === k).e; };
