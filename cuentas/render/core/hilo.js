// hilo.js (tanda 4) — HILO VISUAL como pieza del motor. Un objeto que cambia de estado en la PALABRA clave de cada frase
// y lleva información. La escena solo DECLARA estados; aquí viven el viaje en arco, el estiramiento por velocidad
// (solo en el objeto), el fundido entre estados y la deriva ambiente lenta (sin escala periódica: anti-pulso).
//
//   const hilo = crearHilo({ estados: { burbuja: { p: [380, 850], r: 54, col: '#7FE3F5', dibujo?: (x, y, r, S, o) => void }, ... },
//                            bend: 0.16, deriva: { amp: 5, per: 3.6 } });
//   export default { ..., hilo }          // main.js llama hilo(S); hilo.pos(S) da {x, y, r} para la mirada del héroe
// El primer estado del guion debe ser el último (costura del bucle): checkHilo lo verifica.
import { ctx, clamp, lerp, TAU } from './lib.js';
import { arc, stretchFromVel, stretchApply } from './motion.js';
import { glow, contactShadow } from './fx.js';

export const DUR = 0.45;                                   // s: lo que tarda el viaje desde la palabra clave
const eio = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);

/** dibujo por defecto: esfera de vidrio con brillo (la burbuja); `o.col` y `o.alfa` los pone crearHilo */
export function esfera(x, y, r, S, o = {}) {
  const { col = '#7FE3F5', alfa = 1 } = o; if (r < 1 || alfa <= 0) return;
  ctx.save(); ctx.globalAlpha *= alfa; glow(x, y, r * 2.1, col, 0.35);
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
  ctx.lineWidth = Math.max(3, r * 0.09); ctx.strokeStyle = col; ctx.stroke();
  ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.38, r * 0.2, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fill(); ctx.restore();
}

export function crearHilo(decl) {
  const E = decl.estados, bend = decl.bend ?? 0.16, D = { ...(decl.deriva ?? { amp: 5, per: 3.6 }) };
  if (D.per < 3.2) throw new Error('hilo: la deriva ambiente debe ser ≥ 3,2 s (anti-pulso)');
  const uAt = (S, t) => (S.i === 0 ? 1 : eio(clamp((t - S.kw) / DUR)));
  const estado = (n) => { const e = E[n]; if (!e) throw new Error(`hilo: estado «${n}» no declarado (declarados: ${Object.keys(E).join(', ')})`); return e; };
  const en = (S, t) => {                                   // posición y radio del objeto en t (función pura)
    const a = estado(S.antes), b = estado(S.estado), u = uAt(S, t), [x, y] = arc(a.p, b.p, u, a === b ? 0 : bend);
    const ph = (TAU * t) / D.per;
    return { x: x + Math.sin(ph) * D.amp, y: y + Math.sin(ph + 1.3) * D.amp * 0.8, r: lerp(a.r, b.r, u), u };
  };
  // v5 (tanda 5): estela de 3 copias solo durante el viaje, aplastamiento ÚNICO de 0,18 s al aterrizar (solo el objeto, no periódico) y sombra en el suelo
  function hilo5(S) {
    const a = estado(S.antes), b = estado(S.estado), q = en(S, S.t), q0 = en(S, S.t - 1 / 60), viaje = a !== b && q.u > 0 && q.u < 1;
    const st = a === b ? null : stretchFromVel((q.x - q0.x) * 60, (q.y - q0.y) * 60), suelo = decl.v5.suelo;
    if (suelo) contactShadow(q.x, suelo, q.r * 1.3, 0.22, clamp((suelo - q.y) / 700));
    if (viaje) for (const [n, al] of [[9, 0.06], [6, 0.12], [3, 0.22]]) { const qq = en(S, S.t - n / 60); (b.dibujo || esfera)(qq.x, qq.y, qq.r, S, { col: b.col, alfa: al * q.u }); }
    const ls = a !== b ? S.t - (S.kw + DUR) : -1, sq = ls >= 0 && ls < 0.18 ? 0.12 * Math.sin(Math.PI * ls / 0.18) : 0;
    ctx.save(); ctx.translate(q.x, q.y); stretchApply(st); ctx.translate(0, q.r); ctx.scale(1 + sq, 1 - sq); ctx.translate(0, -q.r); ctx.translate(-q.x, -q.y);
    const dib = (e, o) => (e.dibujo || esfera)(q.x, q.y, q.r, S, { col: e.col, ...o });
    if (a !== b && q.u < 1) dib(a, { alfa: 1 - q.u });
    dib(b, { alfa: a !== b ? q.u : 1 });
    ctx.restore();
  }
  function hilo(S) {
    if (decl.v5) return hilo5(S);
    const a = estado(S.antes), b = estado(S.estado), q = en(S, S.t), q0 = en(S, S.t - 1 / 60);
    const st = a === b ? null : stretchFromVel((q.x - q0.x) * 60, (q.y - q0.y) * 60);
    ctx.save(); ctx.translate(q.x, q.y); stretchApply(st); ctx.translate(-q.x, -q.y);
    const dib = (e, o) => (e.dibujo || esfera)(q.x, q.y, q.r, S, { col: e.col, ...o });
    if (a !== b && q.u < 1) dib(a, { alfa: 1 - q.u });
    dib(b, { alfa: a !== b ? q.u : 1 });
    ctx.restore();
  }
  hilo.pos = (S) => en(S, S.t);
  hilo.ajustar = (dur) => { D.per = dur / Math.max(1, Math.floor(dur / D.per)); };   // la deriva cierra ciclo exacto en la duración del video (costura del bucle sin salto)
  hilo.estados = Object.keys(E);
  return hilo;
}

/** veto del hilo: devuelve [{nivel:'FAIL'|'ALERTA', msg}]. lines = líneas del guion (campo `hilo`). */
export function checkHilo(lines, hilo) {
  const out = [], names = new Set(hilo.estados), st = lines.map((l) => l.hilo);
  st.forEach((s, i) => { if (!s) out.push({ nivel: 'FAIL', msg: `${lines[i].id}: sin estado de hilo` }); else if (!names.has(s)) out.push({ nivel: 'FAIL', msg: `${lines[i].id}: estado «${s}» no declarado en la escena` }); });
  if (st[0] !== st[st.length - 1]) out.push({ nivel: 'FAIL', msg: `el hilo no vuelve al estado del primer fotograma (${st[0]} → ${st[st.length - 1]})` });
  return out;
}
