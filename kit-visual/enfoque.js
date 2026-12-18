// enfoque.js — pachopower · la animación señala lo que la voz dice EN ESE INSTANTE (tanda 2).
// Declaración por escena (shots.js o script.json por línea):
//   foco: [ { w:'late', el:'heart', canales:['mirada','luz','escala','mano'] }, { w:'puño', el:'fist' } ]
//   w = palabra exacta del display_text (se resuelve con Wd → tiempo por palabra de words.json).
// El sistema, con los elementos que la escena expone (els(lt) → {heart:{x,y,r}, ...}):
//   · mirada: objetivo de ojos/cabeza/torso del héroe (cadena de figura.js), llega 120 ms ANTES de la palabra
//   · luz:    el foco de luz (viñeta con hueco) VIAJA al elemento; lo demás baja ~25-30 % de luz
//   · escala: el elemento nombrado respira +8 % con resorte en el arranque de la palabra (NUNCA el héroe)
//   · mano:   el héroe señala (IK) si el elemento queda a su alcance; solo la PRIMERA mención
// Reglas: un cambio de foco cada ≥0,45 s; máximo 1 'escala' por frase; el foco de luz se dibuja ANTES
// del subtítulo (el texto nunca se oscurece) y la escala está topada para no salir del hero/dataBox.
import { ctx, W, H, clamp, lerp } from './lib.js';
import { EASE, pulseAt } from './motion.js';

export const LEAD = 0.12;     // el ojo llega antes que el oído: 120 ms (dentro de la ventana de sincronía audiovisual)
export const VIAJE = 0.32;    // lo que tarda el foco en viajar de un elemento a otro (curva outCubic)
export const ESCALA_MAX = 0.08;

/** Resuelve la lista de foco de una escena a tiempos locales. wordTime(w, line) → segundos absolutos. */
export function makeFoco(shot, wordTime) {
  const L = (shot.foco || []).map((f) => ({ ...f, canales: f.canales || ['mirada', 'luz', 'escala'],
    t: (f.t != null ? f.t : wordTime(f.w, shot.line ?? null) - shot.at) - LEAD }));
  // continuidad: la escena puede HEREDAR el foco con que terminó la anterior (si no, la luz salta en el corte)
  if (shot.focoHereda) L.unshift({ el: shot.focoHereda, canales: ['mirada', 'luz'], t: -10, heredado: true });
  L.sort((a, b) => a.t - b.t);
  const primeraMano = new Set();
  L.forEach((f) => { if (f.canales.includes('mano')) { f.mano = !primeraMano.has(f.el); primeraMano.add(f.el); } });
  return L;
}

/** estado del foco en lt. els = {id:{x,y,r}} posiciones ACTUALES de los elementos (funciones de lt). */
export function focoAt(F, lt, els) {
  if (!F.length || lt < F[0].t - 0.2) return { peso: 0, el: null };
  let i = 0; while (i < F.length - 1 && F[i + 1].t <= lt) i++;
  const cur = F[i], pc = els[cur.el]; if (!pc) return { peso: 0, el: null };
  let x = pc.x, y = pc.y, r = pc.r;
  if (i > 0 && lt < cur.t + VIAJE) {           // viaje desde el foco anterior
    const pr = els[F[i - 1].el]; if (pr) { const u = EASE.outCubic(clamp((lt - cur.t) / VIAJE)); x = lerp(pr.x, x, u); y = lerp(pr.y, y, u); r = lerp(pr.r, r, u); }
  }
  // peso: entra en 0,2 s con el primer foco; en sostenidos largos se relaja a 0,65 (no castigar el ojo)
  const enter = F[0].heredado ? 1 : EASE.outCubic(clamp((lt - (F[0].t - 0.2)) / 0.25));
  const hold = cur.heredado ? 0 : lt - cur.t, relax = hold > 1.4 ? lerp(1, 0.65, EASE.inOutSine(clamp((hold - 1.4) / 0.8))) : 1;
  return { peso: enter * relax, el: cur.el, x, y, r, onset: lt - (cur.t + LEAD), canales: cur.canales, mano: !!cur.mano, idx: i };
}

/** multiplicador de escala de un elemento: respira en su palabra. El héroe nunca (anti-pulso). */
export function escalaFoco(F, el, lt, { esHeroe = false } = {}) {
  if (esHeroe || el === 'heroe') return 1;               // anti-pulso: el héroe nunca escala con el foco
  let k = 1;
  for (const f of F) if (f.el === el && f.canales.includes('escala')) k += pulseAt(lt, f.t + LEAD - 0.02, { dur: 0.42 }, ESCALA_MAX);
  return Math.min(k, 1 + ESCALA_MAX * 1.05);
}
/** atenuación de lo que NO está en foco (0..1 de "luz" que conserva). Úsalo en globalAlpha o en un velo. */
export function atenuar(st, el, fuerza = 0.28) {
  if (!st.el || st.el === el) return 1;
  return 1 - fuerza * st.peso;
}
/** caja del lienzo visible en coordenadas de dibujo (inversa de la transformación actual, con cámara y temblor). */
function visibleRect() {
  const inv = ctx.getTransform().inverse(), cw = ctx.canvas.width, ch = ctx.canvas.height;
  const P = [[0, 0], [cw, 0], [0, ch], [cw, ch]].map(([x, y]) => [inv.a * x + inv.c * y + inv.e, inv.b * x + inv.d * y + inv.f]);
  const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]);
  return [Math.floor(Math.min(...xs)) - 2, Math.floor(Math.min(...ys)) - 2, Math.ceil(Math.max(...xs)) + 2, Math.ceil(Math.max(...ys)) + 2];
}
// Hueco de luz pre-horneado: el gradiente radial a pantalla completa costaba ~7 ms/fotograma en CPU.
// Se hornea UNA vez por proporción radio-interior/radio-exterior (cubeta 0,02) en 1024×1024 y por fotograma
// se copia escalado SIN suavizado (~1,7 ms; un gradiente suave no muestra escalones a ≤2,5×). No depende
// del zoom de cámara → no se re-hornea mientras la cámara se mueve. Determinista (solo depende de la clave).
const HUECOS = new Map(), LADO = 1024;
function hueco(q, rgb) {
  const k = `${q}|${rgb}`; let sp = HUECOS.get(k);
  if (sp) return sp;
  sp = document.createElement('canvas'); sp.width = sp.height = LADO; const g2 = sp.getContext('2d'), R = LADO / 2;
  const g = g2.createRadialGradient(R, R, R * q, R, R, R);
  g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(0.18, `rgba(${rgb},0.55)`); g.addColorStop(1, `rgba(${rgb},1)`);
  g2.fillStyle = g; g2.fillRect(0, 0, LADO, LADO);
  HUECOS.set(k, sp); if (HUECOS.size > 6) HUECOS.delete(HUECOS.keys().next().value);   // 6 × 4 MB máx.
  return sp;
}
/** foco de luz que viaja: oscurece todo menos un círculo suave alrededor del objetivo.
 *  Hueco pre-horneado + copia escalada sin suavizado (~1,7 ms; el gradiente vivo costaba ~7 ms). Llamar en coords de ESCENA
 *  (dentro de la cámara) para que el hueco siga al objeto, y antes del subtítulo. */
export function focoLuz(st, { fuerza = 0.42, color = '#0B1220', calido = '#FFE9C2', aro = 1.75, rapido = true } = {}) {
  if (!st.el || st.peso < 0.01 || !st.canales.includes('luz')) return;
  const R0 = st.r * aro, R1 = R0 + Math.max(W, H) * 0.32, al = fuerza * st.peso;
  const n = parseInt(color.slice(1), 16), rgb = `${n >> 16 & 255},${n >> 8 & 255},${n & 255}`;
  const M = ctx.getTransform(), k = Math.hypot(M.a, M.b), r1s = R1 * k;
  ctx.save();
  if (rapido && r1s <= LADO * 1.25) {
    const q = Math.round(0.7 * R0 / R1 * 50) / 50;
    const sx = M.a * st.x + M.c * st.y + M.e, sy = M.b * st.x + M.d * st.y + M.f;
    const cw = ctx.canvas.width, ch = ctx.canvas.height, L = Math.round(2 * r1s);
    const x0 = Math.round(sx - L / 2), y0 = Math.round(sy - L / 2), x1 = x0 + L, y1 = y0 + L;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = al; ctx.imageSmoothingEnabled = false;
    ctx.drawImage(hueco(q, rgb), x0, y0, L, L);
    ctx.fillStyle = `rgb(${rgb})`;                                  // fuera del sprite: el tono pleno del borde
    if (y0 > 0) ctx.fillRect(0, 0, cw, y0);
    if (y1 < ch) ctx.fillRect(0, y1, cw, ch - y1);
    const ya = Math.max(0, y0), yb = Math.min(ch, y1);
    if (yb > ya) { if (x0 > 0) ctx.fillRect(0, ya, x0, yb - ya); if (x1 < cw) ctx.fillRect(x1, ya, cw - x1, yb - ya); }
    ctx.setTransform(M); ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = true;
  } else {
    // camino vivo (zoom muy grande o rapido:false): mismo gradiente, solo sobre el área visible
    const g = ctx.createRadialGradient(st.x, st.y, R0 * 0.7, st.x, st.y, R1);
    g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(0.18, `rgba(${rgb},${0.55 * al})`); g.addColorStop(1, `rgba(${rgb},${al})`);
    const [x0, y0, x1, y1] = visibleRect();
    ctx.fillStyle = g; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  }
  // levanta un poco el objetivo (luz que llega, no solo sombra alrededor): área chica, en vivo
  ctx.globalCompositeOperation = 'soft-light';
  const g2 = ctx.createRadialGradient(st.x, st.y, 0, st.x, st.y, R0);
  const m = parseInt(calido.slice(1), 16), rgb2 = `${m >> 16 & 255},${m >> 8 & 255},${m & 255}`;
  g2.addColorStop(0, `rgba(${rgb2},${0.5 * st.peso})`); g2.addColorStop(1, `rgba(${rgb2},0)`);
  ctx.fillStyle = g2; ctx.fillRect(st.x - R0, st.y - R0, R0 * 2, R0 * 2);
  ctx.restore();
}
/** objetivo de mirada para figura.js (función de t para que la cadena ojos→cabeza→torso tenga historia). */
export function miradaFn(F, elsAt, reposo) {
  return (lt) => { const st = focoAt(F, lt, elsAt(lt)); return st.el && st.canales.includes('mirada') ? [st.x, st.y] : reposo; };
}

/** VALIDADOR de foco entre escenas: si A termina con foco y B entra con puente sin focoHereda, la luz salta. */
export function checkFocoCortes(S) {
  const out = [];
  for (let i = 1; i < S.length; i++) { const A = S[i - 1], B = S[i];
    if ((A.foco || []).length && B.puente && B.puente !== 'corte' && B.puente !== 'atraviesa' && !B.focoHereda)
      out.push({ nivel: 'ALERTA', msg: `${B.id}: entra con puente '${B.puente}' sin focoHereda: el foco de luz de ${A.id} se apaga de golpe en el corte` }); }
  return out;
}
/** VALIDADOR del foco de una escena. Devuelve [{nivel, msg}]. */
export function checkFoco(shot, F, { elsIds = null, frase = null } = {}) {
  const out = [];
  for (let i = 1; i < F.length; i++) if (F[i].t - F[i - 1].t < 0.45) out.push({ nivel: 'ALERTA', msg: `${shot.id}: cambios de foco a ${(F[i].t - F[i - 1].t).toFixed(2)} s (<0,45 s marea)` });
  const esc = F.filter((f) => f.canales.includes('escala')).length;
  if (esc > 1) out.push({ nivel: 'ALERTA', msg: `${shot.id}: ${esc} palabras con 'escala' en la misma frase (máx. 1: el resto con mirada/luz)` });
  if (elsIds) for (const f of F) if (!elsIds.includes(f.el)) out.push({ nivel: 'FAIL', msg: `${shot.id}: foco a '${f.el}' que la escena no expone` });
  if (F.some((f) => f.el === 'heroe' && f.canales.includes('escala'))) out.push({ nivel: 'FAIL', msg: `${shot.id}: 'escala' sobre el héroe rompe el anti-pulso (usar mirada/luz)` });
  return out;
}
