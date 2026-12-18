// STUB de banco de pruebas: imita las exportaciones de lib.js del motor (no es el lib.js real).
export const W = 1080, H = 1920, TAU = Math.PI * 2;
export let ctx = null;
export function setCtx(c) { ctx = c; }
export const C = { ink: '#1B1430', white: '#FFFFFF', yellow: '#FFD43B', cyan: '#3BD5FF', pink: '#FF7A9C', mouth: '#5A1630' };
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, u) => a + (b - a) * u;
export const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
