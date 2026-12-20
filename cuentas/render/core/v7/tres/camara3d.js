// camara3d.js (tanda 7f.5) — recorridos de cámara con nombre. Cada uno es una función pura u∈[0,1] → pose {pos:[x,y,z], mira:[x,y,z], fov}.
// «Arrancan y terminan con velocidad distinta de cero»: la curva de tiempo no es un smoothstep (pendiente 0 en los extremos) sino 50 % lineal + 50 % smoothstep (pendiente 0,5 en 0 y 1).
const ease = (u) => { u = Math.min(1, Math.max(0, u)); return 0.5 * u + 0.5 * u * u * (3 - 2 * u); };
const lerp3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const par = (d, claves) => { for (const c of claves) if (!d[c]) throw new Error(`[v7/3d-camara] falta «${c}» en el recorrido`); return d; };
export const RECORRIDOS = {
  /** travelling: la cámara se mueve de lado manteniendo la altura; mira a un punto que se mueve con ella */
  travelling: (d) => { par(d, ['de', 'a', 'mira']); const m1 = d.mira1 || d.mira; return (u) => { const k = ease(u); return { pos: lerp3(d.de, d.a, k), mira: lerp3(d.mira, m1, k), fov: d.fov ?? 40 }; }; },
  /** bajada: baja hacia el suelo (la altura cae más rápido al final: se «posa») */
  bajada: (d) => { par(d, ['de', 'a', 'mira']); const m1 = d.mira1 || d.mira; return (u) => { const k = ease(u), p = lerp3(d.de, d.a, k), q = ease(u * u * 0.4 + u * 0.6); p[1] = d.de[1] + (d.a[1] - d.de[1]) * q; return { pos: p, mira: lerp3(d.mira, m1, k), fov: d.fov ?? 40 }; }; },
  /** subida: lo contrario (se eleva y se abre) */
  subida: (d) => { par(d, ['de', 'a', 'mira']); const m1 = d.mira1 || d.mira; return (u) => { const k = ease(u), p = lerp3(d.de, d.a, k), q = ease(0.5 * u + 0.5 * (1 - (1 - u) * (1 - u))); p[1] = d.de[1] + (d.a[1] - d.de[1]) * q; return { pos: p, mira: lerp3(d.mira, m1, k), fov: d.fov ?? 40 }; }; },
  /** órbita: gira alrededor de `centro` de a0 a a1 (rad) a `radio` y `altura` */
  orbita: (d) => { par(d, ['centro']); const r = d.radio ?? 40, h = d.altura ?? 10, a0 = d.a0 ?? 0, a1 = d.a1 ?? 1.2; return (u) => { const a = a0 + (a1 - a0) * ease(u); return { pos: [d.centro[0] + r * Math.sin(a), h, d.centro[2] + r * Math.cos(a)], mira: d.mira ?? d.centro, fov: d.fov ?? 40 }; }; },
};
/** recorrido([{tipo, dur (peso), ...datos}, …]) → pose(u) de toda la toma. Los tramos se encadenan por su peso; cada uno corre su propio u 0..1. */
export function recorrido(tramos) {
  if (!tramos?.length) throw new Error('[v7/3d-camara] la toma no declara recorrido');
  const fs = tramos.map((t) => { if (!RECORRIDOS[t.tipo]) throw new Error(`[v7/3d-camara] recorrido «${t.tipo}» no existe (${Object.keys(RECORRIDOS).join(' | ')})`); return RECORRIDOS[t.tipo](t); }), pesos = tramos.map((t) => t.dur ?? 1), tot = pesos.reduce((a, b) => a + b, 0);
  return (u) => { u = Math.min(1, Math.max(0, u)); let x = u * tot, i = 0; while (i < fs.length - 1 && x > pesos[i]) { x -= pesos[i]; i++; } return fs[i](x / pesos[i]); };
}
