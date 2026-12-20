// sonido7.mjs (7g.1) — efectos y cama por código, Float32 mono a 48 kHz. Determinista (ruido con semilla fija). Sin dependencias.
// Cada efecto devuelve un Float32Array con pico ≈ 1; el nivel final lo pone preparar.mjs en el bus de efectos.
export const SR = 48000;
const buf = (s) => new Float32Array(Math.max(1, Math.round(s * SR)));
const rnd = (seed) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
const env = (k, n, a, p) => Math.min(1, k / (a * SR)) * Math.pow(1 - k / n, p);
// seno con barrido de frecuencia f0→f1
const tono = (d, f0, f1, a, p, arm = 0) => { const o = buf(d), n = o.length; let ph = 0; for (let k = 0; k < n; k++) { ph += 2 * Math.PI * (f0 + (f1 - f0) * (k / n)) / SR; o[k] = (Math.sin(ph) + arm * Math.sin(2 * ph)) * env(k, n, a, p) / (1 + arm); } return o; };
const lp = (x, fc) => { const a = 1 - Math.exp(-2 * Math.PI * fc / SR); let y = 0; for (let k = 0; k < x.length; k++) { y += a * (x[k] - y); x[k] = y; } return x; };
const norm = (x) => { let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); if (m) for (let k = 0; k < x.length; k++) x[k] /= m; return x; };

export const pop = () => tono(0.09, 900, 380, 0.002, 2.5, 0.3);                 // burbuja corta
export const tic = () => tono(0.05, 1800, 1500, 0.0008, 3);                      // clic seco de contador
export const ding = () => { const o = buf(0.7), n = o.length; for (let k = 0; k < n; k++) { const t = k / SR; o[k] = (Math.sin(2 * Math.PI * 1568 * t) + 0.4 * Math.sin(2 * Math.PI * 2349 * t)) * env(k, n, 0.001, 3) / 1.4; } return o; };
export const barrido = () => { const o = buf(0.28), n = o.length, r = rnd(7); let y = 0; for (let k = 0; k < n; k++) { const u = k / n, fc = 400 + 3600 * u, a = 1 - Math.exp(-2 * Math.PI * fc / SR); y += a * (r() - y); o[k] = y * Math.sin(Math.PI * u) ** 2; } return norm(o); };
export const golpe = () => { const a = tono(0.22, 150, 45, 0.001, 3), r = rnd(11), n = a.length; for (let k = 0; k < Math.round(0.03 * SR); k++) a[k] += r() * 0.5 * (1 - k / (0.03 * SR)); return norm(a); };
export const trueno = () => { const o = buf(1.6), n = o.length, r = rnd(3); for (let k = 0; k < n; k++) o[k] = r() * Math.min(1, k / (0.02 * SR)) * Math.pow(1 - k / n, 2.2) * (1 + 0.6 * Math.sin(2 * Math.PI * 7 * k / SR)); return norm(lp(o, 220)); };
export const latido = () => { const o = buf(0.7), a = tono(0.14, 70, 50, 0.004, 2), b = tono(0.12, 64, 46, 0.004, 2); a.forEach((v, k) => { o[k] += v; }); b.forEach((v, k) => { o[k + Math.round(0.22 * SR)] += v * 0.7; }); return norm(o); };
export const viento = (d = 6) => { const o = buf(d), n = o.length, r = rnd(5); for (let k = 0; k < n; k++) o[k] = r() * (0.6 + 0.4 * Math.sin(2 * Math.PI * 0.35 * k / SR)) * Math.min(1, k / (0.5 * SR), (n - k) / (0.5 * SR)); return norm(lp(lp(o, 900), 900)); };
export const EFECTOS = { pop, tic, ding, barrido, golpe, trueno, latido, viento };

// cama: acorde menor suave (La3-Do4-Mi4 + octava) con pulso lento; todo su contenido entre 200 y 2000 Hz
export function cama(d) {
  const n = Math.ceil(d * SR), o = new Float32Array(n), fs = [220, 261.63, 329.63, 440, 523.25];
  for (let k = 0; k < n; k++) { const t = k / SR; let v = 0; fs.forEach((f, i) => { v += Math.sin(2 * Math.PI * f * t + i) * (i < 3 ? 1 : 0.5); }); o[k] = v / 4 * (0.65 + 0.35 * Math.sin(2 * Math.PI * 1.1 * t) ** 2) * Math.min(1, t / 0.6, (d - t) / 0.6); }
  return o;
}
