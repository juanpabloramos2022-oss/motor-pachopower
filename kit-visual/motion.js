// motion.js — pachopower · sistema de motion (tanda 2, 2026-12-18).
// Una sola fuente de verdad para timing/spacing: qué easing y qué duración lleva cada TIPO de acción.
// pacho no inventa curvas por escena: declara el tipo de acción y la energía; el sistema pone el resto.
// Todo es función pura de t: cero estado, cero Math.random. Solo depende de lib.js.
// Pieza APARTE: si falla, se deja de importar y el video sale como el piloto.
import { ctx, clamp, lerp, rnd } from './lib.js';

// ---------------------------------------------------------------------------------------------
// 1 · curvas base (u 0..1 → 0..1; las "back/elastic/spring" pasan de 1 a propósito)
// ---------------------------------------------------------------------------------------------
const PI = Math.PI;
export const EASE = {
  linear: (u) => u,
  inQuad: (u) => u * u,
  outQuad: (u) => 1 - (1 - u) * (1 - u),
  inCubic: (u) => u * u * u,
  outCubic: (u) => 1 - Math.pow(1 - u, 3),
  inOutCubic: (u) => u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2,
  outQuart: (u) => 1 - Math.pow(1 - u, 4),
  inOutQuart: (u) => u < 0.5 ? 8 * u * u * u * u : 1 - Math.pow(-2 * u + 2, 4) / 2,
  outExpo: (u) => u >= 1 ? 1 : 1 - Math.pow(2, -10 * u),
  inOutSine: (u) => -(Math.cos(PI * u) - 1) / 2,
  outBack: (u, s = 1.7) => { const v = u - 1; return 1 + (s + 1) * v * v * v + s * v * v; },
  inBack: (u, s = 1.7) => (s + 1) * u * u * u - s * u * u,
  /** resorte amortiguado (k rigidez, z amortiguación). Se normaliza para llegar a 1 en u=1. */
  spring: (u, k = 180, z = 0.32) => {
    if (u <= 0) return 0; if (u >= 1) return 1;
    const tt = u * 1.0, w = Math.sqrt(k), wd = w * Math.sqrt(1 - z * z);
    const v = 1 - Math.exp(-z * w * tt) * (Math.cos(wd * tt) + (z * w / wd) * Math.sin(wd * tt));
    return lerp(v, 1, u * u * u * u); // remate: cierra exacto en 1 sin salto
  },
  outBounce: (u) => {
    const n = 7.5625, d = 2.75;
    if (u < 1 / d) return n * u * u;
    if (u < 2 / d) return n * (u -= 1.5 / d) * u + 0.75;
    if (u < 2.5 / d) return n * (u -= 2.25 / d) * u + 0.9375;
    return n * (u -= 2.625 / d) * u + 0.984375;
  },
};

// ---------------------------------------------------------------------------------------------
// 2 · TOKENS por tipo de acción — la tabla que pacho aplica sin pensar
//    dur en segundos (a 30 fps: ×30 = fotogramas). antic = fracción de anticipación (retrocede antes).
//    over = sobreimpulso (s de outBack o amplitud del resorte). Regla madre:
//    ENTRA desacelerando (out), SALE acelerando (in), lo que CRUZA va in-out, lo que CAE rebota,
//    lo que es DATO llega con expo (rápido y se clava), la CÁMARA nunca rebota.
// ---------------------------------------------------------------------------------------------
export const MOTION = {
  entrar:    { dur: 0.42, ease: 'outBack',   over: 1.55, antic: 0,    nota: 'objeto/prop entra a cuadro' },
  salir:     { dur: 0.26, ease: 'inBack',    over: 1.2,  antic: 0,    nota: 'sale: más corto que la entrada (≈0,6×)' },
  revelar:   { dur: 0.50, ease: 'outExpo',   over: 0,    antic: 0,    nota: 'dato, máscara, cifra: rápido y se clava' },
  enfatizar: { dur: 0.40, ease: 'spring',    over: 0.10, antic: 0.12, nota: 'pop en la palabra clave (solo el elemento)' },
  viajar:    { dur: 0.62, ease: 'inOutCubic',over: 0,    antic: 0.08, nota: 'cruza la pantalla en arco; escala con distancia' },
  camara:    { dur: 0.85, ease: 'inOutQuart',over: 0,    antic: 0,    nota: 'push/pull/pan: lento, sin rebote' },
  seguir:    { dur: 0.55, ease: 'outCubic',  over: 0,    antic: 0,    nota: 'cámara que alcanza al protagonista tras el corte' },
  caer:      { dur: 0.50, ease: 'inQuad',    over: 0,    antic: 0,    nota: 'caída con gravedad; el aterrizaje lo hace asentar()' },
  asentar:   { dur: 0.45, ease: 'spring',    over: 0.22, antic: 0,    nota: 'squash amortiguado al tocar suelo/plato' },
  impacto:   { dur: 0.18, ease: 'outExpo',   over: 0,    antic: 0.10, nota: 'golpe en la palabra: rápido; el asentado dura 0,35' },
  gesto:     { dur: 0.48, ease: 'outBack',   over: 1.3,  antic: 0.18, nota: 'brazo/cabeza del personaje: anticipa, dispara, asienta' },
  mirar:     { dur: 0.22, ease: 'outCubic',  over: 0,    antic: 0,    nota: 'ojos (cabeza +90 ms, torso +200 ms)' },
  contar:    { dur: 1.00, ease: 'outQuart',  over: 0,    antic: 0,    nota: 'valor que sube: rápido al inicio, frena al final' },
  trazar:    { dur: 0.80, ease: 'inOutSine', over: 0,    antic: 0,    nota: 'línea/ruta/mapa que se dibuja' },
  morph:     { dur: 0.60, ease: 'inOutCubic',over: 0,    antic: 0,    nota: 'forma A → forma B' },
  ambiente:  { dur: 3.20, ease: 'inOutSine', over: 0,    antic: 0,    nota: 'bucles de fondo: lentos, nunca al compás del pulso' },
};

/** energía del beat (viene del guion): multiplica duración y sobreimpulso. */
export const ENERGIA = {
  calma:  { dur: 1.25, over: 0.55, antic: 0.7 },
  normal: { dur: 1.0,  over: 1.0,  antic: 1.0 },
  golpe:  { dur: 0.78, over: 1.35, antic: 1.3 },
};

/** token resuelto: tipo + energía + variación sembrada (±9 % dur, ±18 % over) para que dos escenas
 *  con la misma acción NO se muevan idéntico, sin que nadie diseñe nada. seed = id de escena + elemento. */
export function tok(tipo, { energia = 'normal', seed = 0, dur = null, dist = null } = {}) {
  const b = MOTION[tipo]; if (!b) throw new Error('motion: tipo desconocido ' + tipo);
  const en = ENERGIA[energia] || ENERGIA.normal;
  const jd = 1 + (rnd(seed * 7.13 + 1.1) - 0.5) * 0.18, jo = 1 + (rnd(seed * 3.71 + 2.3) - 0.5) * 0.36;
  let d = (dur ?? b.dur) * en.dur * jd;
  if (dist != null && (tipo === 'viajar' || tipo === 'camara' || tipo === 'caer')) d *= clamp(Math.sqrt(dist / 520), 0.75, 1.55); // más lejos = más tiempo, sublineal
  return { tipo, dur: d, ease: b.ease, over: b.over * en.over * jo, antic: b.antic * en.antic };
}
export const tokSeed = (s) => { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) % 9973; return h; };

/** progreso 0..1 (puede pasar de 1 con overshoot y bajar de 0 en la anticipación) de un token
 *  que arranca en `at` (segundos locales). La anticipación se COME del inicio, no retrasa la llegada. */
export function prog(lt, at, T) {
  const u = (lt - at) / T.dur;
  if (u <= 0) return 0; if (u >= 1) return 1;
  const a = T.antic;
  if (a > 0 && u < a) return -Math.sin((u / a) * PI) * 0.09 * (T.over > 0 ? 1 : 0.6) * (1 + T.antic);
  const v = a > 0 ? (u - a) / (1 - a) : u;
  const f = EASE[T.ease];
  if (T.ease === 'outBack' || T.ease === 'inBack') return f(v, T.over);
  if (T.ease === 'spring') return f(v, 180 + 260 * (1 - T.over), clamp(0.5 - T.over, 0.18, 0.6));
  return f(v);
}

// ---------------------------------------------------------------------------------------------
// 3 · spacing con intención: arcos y estiramiento por velocidad
// ---------------------------------------------------------------------------------------------
/** punto en arco entre a y b (nada se mueve en línea recta en la vida real). bend = fracción de la
 *  distancia que se curva (signo = lado). */
export function arc(a, b, p, bend = 0.18) {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1];
  const cx = mx - dy * bend, cy = my + dx * bend, q = 1 - p;
  return [q * q * a[0] + 2 * q * p * cx + p * p * b[0], q * q * a[1] + 2 * q * p * cy + p * p * b[1]];
}
/** movimiento completo de un objeto de A a B con token → estado {x, y, vx, vy, p}.
 *  La velocidad sale de diferencias finitas de la MISMA función pura (determinista). */
export function travel(lt, at, a, b, T, bend = 0.16) {
  const pos = (tt) => arc(a, b, prog(tt, at, T), bend);
  const [x, y] = pos(lt), [x0, y0] = pos(lt - 1 / 60);
  return { x, y, vx: (x - x0) * 60, vy: (y - y0) * 60, p: prog(lt, at, T) };
}
/** estiramiento por velocidad (squash & stretch dirigido): devuelve {ang, k}. k 0..0.28.
 *  Aplicar con stretchApply(). Solo props/objetos: al héroe se le da peso con la pose, no con esto. */
export function stretchFromVel(vx, vy, max = 0.26, ref = 2600) {
  const sp = Math.hypot(vx, vy);
  return { ang: Math.atan2(vy, vx), k: clamp(sp / ref) * max };
}
export function stretchApply(st) {
  if (!st || st.k < 0.004) return;
  ctx.rotate(st.ang); ctx.scale(1 + st.k, 1 / (1 + st.k)); ctx.rotate(-st.ang);
}

// ---------------------------------------------------------------------------------------------
// 4 · coreografía declarativa por escena
//    Cada escena declara pistas: { el, tipo, at (s locales o 'w:palabra'), from, to, energia, ... }.
//    tl.st(el, lt) devuelve el estado combinado del elemento. Overlap automático: los elementos
//    hermanos que comparten 'at' se escalonan 55 ms (overlapping action) salvo stagger:0.
// ---------------------------------------------------------------------------------------------
export function timeline(sceneId, pistas, { word = null } = {}) {
  const res = [], byAt = new Map();
  for (const p of pistas) {
    let at = p.at ?? 0;
    if (typeof at === 'string' && at.startsWith('w:')) { if (!word) throw new Error('timeline: falta resolver de palabras'); at = word(at.slice(2)) + (p.lead ?? -0.06); }
    const key = at.toFixed(3) + p.tipo, n = byAt.get(key) || 0; byAt.set(key, n + 1);
    const stag = p.stagger ?? 0.055;
    const dist = p.from && p.to ? Math.hypot(p.to[0] - p.from[0], p.to[1] - p.from[1]) : null;
    const tt = p.token || ({ escalar: 'viajar', rotar: 'viajar', fundir: 'revelar' })[p.tipo] || p.tipo;
    res.push({ ...p, at: at + n * stag, T: tok(tt, { energia: p.energia, seed: tokSeed(sceneId + p.el + p.tipo), dur: p.dur, dist }) });
  }
  const tracks = (el) => res.filter((r) => r.el === el);
  return {
    pistas: res,
    /** estado del elemento: {x, y, s, rot, a, st (stretch)}. base = pose de reposo. */
    st(el, lt, base = {}) {
      let x = base.x ?? 0, y = base.y ?? 0, s = base.s ?? 1, rot = base.rot ?? 0, a = base.a ?? 1, st = null;
      for (const r of tracks(el)) {
        if (r.tipo === 'entrar') {
          const from = r.from || [x, y + 260], to = r.to || [x, y];
          const tr = travel(lt, r.at, from, to, { ...r.T, ease: 'outCubic' }, r.bend ?? 0.12);
          const p = prog(lt, r.at, r.T);
          x = tr.x; y = tr.y;
          if (lt < r.at) { a = 0; s = 0; } else if (r.scaleIn !== false) s *= Math.max(0, p);
          st = stretchFromVel(tr.vx, tr.vy);
        } else if (r.tipo === 'salir') {
          const to = r.to || [x, y + 300]; const p = prog(lt, r.at, r.T);
          if (lt >= r.at) { const tr = travel(lt, r.at, [x, y], to, r.T, r.bend ?? -0.1); x = tr.x; y = tr.y; st = stretchFromVel(tr.vx, tr.vy);
            if (r.scaleOut !== false) s *= clamp(1 - Math.max(0, p - 0.4) / 0.6); }
        } else if (r.tipo === 'viajar' || r.tipo === 'caer') {
          const from = r.from || [x, y], to = r.to || [x, y];
          if (lt >= r.at) { const tr = travel(lt, r.at, from, to, r.T, r.bend ?? (r.tipo === 'caer' ? 0.04 : 0.16)); x = tr.x; y = tr.y; st = stretchFromVel(tr.vx, tr.vy); }
          else if (r.from) { x = from[0]; y = from[1]; }
        } else if (r.tipo === 'enfatizar' || r.tipo === 'impacto') {
          s *= 1 + pulseAt(lt, r.at, r.T, r.amp ?? (r.tipo === 'impacto' ? 0.16 : 0.09));
        } else if (r.tipo === 'asentar') {
          const k = settleAt(lt, r.at, r.amp ?? 0.22); st = { ang: Math.PI / 2, k: -k * 0.9 }; // aplasta en vertical
        } else if (r.tipo === 'escalar') {
          const p = prog(lt, r.at, r.T); s *= lerp(r.de ?? 1, r.a ?? 1, clamp(p, -0.2, 1.4));
        } else if (r.tipo === 'rotar') {
          const p = prog(lt, r.at, r.T); rot += lerp(r.de ?? 0, r.a ?? 0, p);
        } else if (r.tipo === 'fundir') {
          const p = prog(lt, r.at, r.T); a *= lerp(r.de ?? 0, r.a ?? 1, clamp(p));
        }
      }
      return { x, y, s, rot, a, st };
    },
    /** tiempo local en que arranca la primera pista de un elemento (para cues de sonido). */
    at(el, tipo = null) { const r = res.find((q) => q.el === el && (!tipo || q.tipo === tipo)); return r ? r.at : null; },
  };
}
/** pulso de énfasis: sube rápido (outExpo) y asienta con resorte. 0 fuera de su ventana. */
export function pulseAt(lt, at, T, amp = 0.09) {
  const u = lt - at; if (u < 0) return 0;
  const rise = 0.09, dec = T.dur * 1.6;
  if (u < rise) return amp * EASE.outCubic(u / rise);
  const v = (u - rise) / dec; if (v >= 1) return 0;
  return amp * Math.exp(-4.2 * v) * Math.cos(v * PI * 2.4);
}
/** asentado amortiguado tras tocar (aplastamiento + rebote chico). */
export function settleAt(lt, at, amp = 0.22, k = 190, z = 0.3) {
  const u = lt - at; if (u < 0 || u > 1.2) return 0;
  const w = Math.sqrt(k), wd = w * Math.sqrt(1 - z * z);
  return amp * Math.exp(-z * w * u) * Math.cos(wd * u);
}
/** dibuja con el estado de una pista (translate, stretch, rotate, scale, alpha). */
export function withState(S, fn) {
  if (S.a <= 0.003 || S.s <= 0.003) return;
  ctx.save(); ctx.translate(S.x, S.y); stretchApply(S.st); ctx.rotate(S.rot); ctx.scale(S.s, S.s);
  if (S.a < 1) ctx.globalAlpha *= S.a;
  fn(); ctx.restore();
}

// ---------------------------------------------------------------------------------------------
// 5 · anti-plantilla: firma de movimiento por escena (para el validador)
// ---------------------------------------------------------------------------------------------
/** firma compacta: tipos principales + energía + lado de entrada. Dos escenas seguidas con la misma
 *  firma = alerta; tres = FAIL (misma lógica que la rotación de arcos del guion). */
export function firma(tl) {
  const main = tl.pistas.filter((p) => ['entrar', 'viajar', 'caer', 'impacto', 'enfatizar'].includes(p.tipo));
  return main.map((p) => `${p.tipo}:${p.energia || 'normal'}:${p.from ? (p.from[0] < (p.to?.[0] ?? 540) ? 'izq' : p.from[1] > (p.to?.[1] ?? 960) ? 'abajo' : 'der') : '-'}`).sort().join('|');
}
export function checkFirmas(firmas) {
  const out = [];
  for (let i = 1; i < firmas.length; i++) {
    if (firmas[i] && firmas[i] === firmas[i - 1]) out.push({ i, nivel: i > 1 && firmas[i - 2] === firmas[i] ? 'FAIL' : 'ALERTA', firma: firmas[i] });
  }
  return out;
}
