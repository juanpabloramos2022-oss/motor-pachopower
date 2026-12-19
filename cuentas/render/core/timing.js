// timing.js (cuentas) — misma API que proyecto/src/core/timing.js: T {dur, lines:[{i,text,start,end}]}, lineWords(i), allWords().
// Los tiempos los escribe preparar.mjs en build/<id>/timing.json (duración real de cada wav de voz, frase por frase).
export const T = { dur: 0, lines: [] };
let WORDS = [];
export function setTiming(j) { T.dur = j.dur; T.lines = j.lines; WORDS = j.words; }
export async function loadTiming(url) { setTiming(await (await fetch(url)).json()); return T; }
export const lineWords = (i) => WORDS.filter((w) => w.line === i);
export const allWords = () => WORDS;
