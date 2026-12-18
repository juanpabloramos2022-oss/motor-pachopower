// portada.js del banco — FRAME 0 del piloto del corazón: hoy (A) contra las 3 composiciones de kit-visual/portada.js.
//   portada.html?var=A|escala|reaccion|dato[&perfil=stick]
// A = el frame 0 de hoy aproximado: la escena del banco (héroe 300/1590, corazón a la derecha) con el gancho ronald-caja
//     del PRIMER chunk de subtítulo («LATE UNAS»), que es lo que produce hoy el estilo.
import { W, H, setCtx, ctx, clamp, TAU } from './core/lib.js';
import { glow, contactShadow, floorDepth, lightCone, atmosphere } from './core/fx.js';
import { heroeInsideOut, heroeStick, poseBase } from './core/figura.js';
import { corazon } from './core/figura.js';
import { compilar, conActuacion } from './core/actuacion.js';
import { planFrame0, checkFrame0, medirFrame0, dibujarTextoFrame0, COMPOSICIONES, F0 } from './core/portada.js';

const Q = new URLSearchParams(location.search);
const cv = document.getElementById('cv'); setCtx(cv.getContext('2d'));
const PERFIL = Q.get('perfil') === 'stick' ? 'stick' : 'insideOut';
const GUION = await fetch('./guion.json').then((r) => r.json());
const L0 = GUION.lines[0].text;
const SPEC = { gancho: L0, clave: '100.000', objeto: { id: 'corazon', palabra: 'corazón' },
  payoff: GUION.lines.filter((l) => l.payoff_w).map((l) => l.payoff_w) };
await document.fonts.load('900 100px Inter');
const medir = (txt, size) => { ctx.font = `900 ${size}px Anton, Inter`; return ctx.measureText(txt).width; };

function plan(v) {
  if (v === 'A') {   // hoy: el primer chunk del subtítulo en grande, escena del banco
    const p = planFrame0({ ...SPEC, texto: 'Late unas', composicion: 'reaccion', medir });
    p.comp = { objeto: { cx: 770, cy: 1010, r: 150 }, heroe: { x: 300, y: 1590, s: 0.8 }, actua: null, textoClave: 1 };
    p.cajas = { objeto: { x: 620, y: 860, w: 300, h: 300 }, heroe: { x: 300 - 192, y: 1590 - 768, w: 384, h: 768 } };
    return p;
  }
  return planFrame0({ ...SPEC, composicion: v, medir });
}
const room = () => {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#F3E8D4'); g.addColorStop(1, '#E2D2B4'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  floorDepth(1560, '#D9CEB4', '#F1E9D8'); glow(800, 470, 560, '#FFD98A', 0.45); lightCone(820, 300, 1250, 2.25, 0.5, '#FFE9A8', 0.18);
  atmosphere(['#FFB35C', 0.08], ['#274B73', 0.12]);
};
// pose del frame 0: la emoción ya está puesta en t=0 (el frame 0 no espera al ataque)
function poseFrame0(actua) {
  if (!actua) return (t) => poseBase(t, { blinkSeed: 3 });
  const S = compilar([`${actua} .85 @-2 mira:corazon`], { perfil: PERFIL });
  return conActuacion(S, (t) => poseBase(t, { blinkSeed: 3 }), { heroX: 0, els: () => ({ corazon: { x: 900, y: 900, r: 100 } }) });
}
function dibujar(v, { texto = true, soloGlifos = false } = {}) {
  const p = plan(v), c = p.comp, o = c.objeto, h = c.heroe;
  if (soloGlifos) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); dibujarTextoFrame0(ctx, p, 1, { soloGlifos: true }); return p; }
  room();
  contactShadow(o.cx, Math.min(o.cy + o.r * 1.15, 1590), o.r * 1.4, 0.25, 0);
  glow(o.cx, o.cy, o.r * 1.75, '#FF6E86', 0.32);
  corazon(o.cx, o.cy, o.r / 150, 0.6, -1);                       // corazón: escala 1 = medio ancho ≈150 px (heartPath de figura.js)
  const mira = () => [o.cx, o.cy], pf = poseFrame0(c.actua);
  if (PERFIL === 'stick') heroeStick(0, h.x, h.y, h.s, pf, { mirada: mira });
  else heroeInsideOut(0, h.x, h.y, h.s, pf, { mirada: mira, luz: { x: 1000, y: 200, color: '#FFE6B0' } });
  if (texto) dibujarTextoFrame0(ctx, p, 1);
  return p;
}
const px = () => ctx.getImageData(0, 0, W, H).data;
window.BENCH = {
  variantes: ['A', 'escala', 'reaccion', 'dato'],
  frame: (v, q = 0.92) => { dibujar(v); return cv.toDataURL('image/jpeg', q); },
  evaluar: (v) => {
    const p = dibujar(v), F = px().slice(), G = (dibujar(v, { soloGlifos: true }), px()); dibujar(v);
    const m = medirFrame0(F, G, W, H, { texto: p.caja, ...p.cajas });
    return { variante: v, texto: p.lineas.join(' / '), size: p.size, composicion: v === 'A' ? 'hoy' : p.composicion,
      estaticos: checkFrame0(p, SPEC), ...m };
  },
  ms: (v, n = 30) => { dibujar(v); ctx.getImageData(0, 0, 1, 1); const t0 = performance.now(); for (let i = 0; i < n; i++) { dibujar(v); ctx.getImageData(0, 0, 1, 1); } return (performance.now() - t0) / n; },
  msMedir: (v) => { const p = dibujar(v), F = px().slice(), G = (dibujar(v, { soloGlifos: true }), px()); const t0 = performance.now(); medirFrame0(F, G, W, H, { texto: p.caja, ...p.cajas }); return performance.now() - t0; },
};
window.OP = { ready: true };
