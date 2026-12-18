// continuidad.js — pachopower · que 19 escenas se sientan UNA pieza (tanda 2, 2026-12-18).
// Idea central: el corte no se esconde con un efecto; se hace INVISIBLE con la cámara.
//   · Cada escena declara dónde ENTREGA a su protagonista (entrega:{x,y,s}, coords de su escena) y
//     la siguiente dónde lo RECIBE (recibe:{x,y,s}). Con eso el sistema:
//       1) en los últimos ~0,35 s de A la cámara se acerca al protagonista (lo "sigue"),
//       2) en el corte, B arranca con una vista que pone su protagonista EXACTO donde estaba el de A
//          (misma posición en pantalla, mismo tamaño aparente) → match cut por posición y escala,
//       3) en ~0,55 s la vista de B se relaja a su encuadre propio (cámara que alcanza al protagonista).
//   · puente:'atraviesa' → A entra DENTRO del objeto (zoom acelerado), su color llena la pantalla y B
//     nace de ese mismo color (match por color). Para "entrar al pecho", "entrar al mapa".
//   · fondo:{a,b} → el fondo base del mundo se interpola entre escenas en vez de cambiar de golpe.
// Costo: solo transformaciones + 1 gradiente de fondo. Cero pre-render. Determinista.
// La costura del bucle (última→primera) NUNCA lleva puente: la escena 0 no declara 'puente'.
import { ctx, W, H, clamp, lerp } from './lib.js';
import { EASE, tok } from './motion.js';
import { resolveCaptionZones, CAP_ZONES, protectedBoxes, overlapArea } from './caption-zone.js';

const CX = W / 2, CY = H * 0.46;
const mix = (a, b, u) => {
  const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), m = (s) => Math.round(lerp(A >> s & 255, B >> s & 255, u));
  return `rgb(${m(16)},${m(8)},${m(0)})`;
};
export const SALIDA = { sigue: 0.38, atraviesa: 0.42, match: 0 };       // ventana final de A (s)
export const ZOOM_FIN = { sigue: 1.14, atraviesa: 3.6, match: 1 };       // zoom de A al cortar
export const ACERCA = { sigue: 0.34, atraviesa: 0.55, match: 0 };         // cuánto lleva A el punto hacia el centro

// vista = {k, tx, ty}: pantalla = p·k + t (solo escala uniforme + traslación: barato y exacto)
const ID = { k: 1, tx: 0, ty: 0 };
const about = (ax, ay, z) => ({ k: z, tx: ax * (1 - z), ty: ay * (1 - z) });
const pin = (px, py, Sx, Sy, z) => ({ k: z, tx: Sx - px * z, ty: Sy - py * z });     // lleva p a S con escala z
const comp = (f, g) => ({ k: f.k * g.k, tx: g.tx * f.k + f.tx, ty: g.ty * f.k + f.ty }); // f∘g (g primero)
export const mapPt = (m, x, y) => [x * m.k + m.tx, y * m.k + m.ty];

/** cámara de salida de A hacia su próximo puente (u 0..1 dentro de la ventana final). */
function salida(A, next, lt, d) {
  const tipo = next?.puente, e = A.entrega;
  if (!tipo || tipo === 'corte' || tipo === 'match' || !e) return null;
  const win = SALIDA[tipo] ?? 0.38, u = clamp((lt - (d - win)) / win);
  if (u <= 0) return null;
  const ez = tipo === 'atraviesa' ? EASE.inCubic(u) : EASE.inOutSine(u);
  const Sx = lerp(e.x, lerp(e.x, CX, ACERCA[tipo]), ez), Sy = lerp(e.y, lerp(e.y, CY, ACERCA[tipo]), ez);
  return { m: pin(e.x, e.y, Sx, Sy, lerp(1, ZOOM_FIN[tipo], ez)), u };
}
const deriva = (sh, lt, d) => { const z = 1 + (sh.deriva ?? 0.03) * EASE.inOutSine(clamp(lt / d)), [ax, ay] = sh.cam || (sh.recibe ? [sh.recibe.x, sh.recibe.y] : [CX, CY]); return about(ax, ay, z); };

/** matriz de vista de la escena i en lt. Cadena: entrada(B encaja sobre A) ∘ salida(sigue a su
 *  protagonista) ∘ deriva(empuje lento propio, sin punch-in: el corte ya no necesita golpe). */
export function vistaMat(S, i, lt, d, _rec = true) {
  const sh = S[i], prev = i > 0 ? S[i - 1] : null, next = i < S.length - 1 ? S[i + 1] : null, info = {};
  let m = deriva(sh, lt, d);
  const so = salida(sh, next, lt, d); if (so) { m = comp(so.m, m); info.salida = so.u; }
  if (_rec && prev && sh.puente && sh.puente !== 'corte' && sh.recibe && prev.entrega) {
    const pd = sh.at - prev.at, mA = vistaMat(S, i - 1, pd - 1e-4, pd, false).m;   // vista final de A
    const [ax, ay] = mapPt(mA, prev.entrega.x, prev.entrega.y), r = sh.recibe;
    const k0 = clamp(mA.k * (prev.entrega.s || 1) / (r.s || 1), 0.62, 2.4);
    const T = tok('seguir', { seed: i * 13, dur: sh.puente === 'atraviesa' ? 0.7 : (sh.seguirDur ?? 0.55) });
    const v = clamp(lt / T.dur), ev = EASE[T.ease](v);
    // en el instante del corte, la deriva propia de B vale ~1 → M lleva r exacto a la pantalla de A
    const M = sh.puente === 'atraviesa' ? about(r.x, r.y, lerp(1.45, 1, EASE.outCubic(v)))
      : pin(r.x, r.y, lerp(ax, r.x, ev), lerp(ay, r.y, ev), lerp(k0, 1, ev));
    if (v < 1) m = comp(M, m);
    info.entrada = v; info.k0 = k0;
  }
  return { m, info };
}
/** Aplica al ctx la vista de la escena i (reemplaza punch+drift de main.js SOLO en escenas que usan
 *  continuidad; las demás siguen con la cámara de siempre). */
export function aplicarVista(S, i, lt, d) {
  const { m, info } = vistaMat(S, i, lt, d);
  ctx.transform(m.k, 0, 0, m.k, m.tx, m.ty);
  return info;
}
/** velo de color para 'atraviesa' (pantalla llena del color del objeto en el corte). Llamar tras la escena,
 *  en coordenadas de pantalla (fuera del transform de cámara) y ANTES del subtítulo. */
export function veloPuente(S, i, lt, d) {
  const sh = S[i], prev = i > 0 ? S[i - 1] : null, next = i < S.length - 1 ? S[i + 1] : null;
  let a = 0, col = null;
  if (next?.puente === 'atraviesa' && sh.entrega) { const u = clamp((lt - (d - 0.14)) / 0.14); a = EASE.inQuad(u); col = sh.entrega.color; }
  if (sh.puente === 'atraviesa' && prev?.entrega) { const u = clamp(lt / 0.3); a = Math.max(a, 1 - EASE.outCubic(u)); col = prev.entrega.color; }
  if (a > 0.003 && col) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = a; ctx.fillStyle = col; ctx.fillRect(0, 0, W, H); ctx.restore(); }
}

/** fondo del mundo: gradiente vertical que se interpola de la escena anterior a esta en 0,6 s (o lo que
 *  declare fondoDur). Las escenas que lo usan NO pintan su propio fondo plano. Devuelve [top, bottom]. */
/** caja visible del lienzo en coordenadas de dibujo: rellenar solo eso (un relleno de 2360×3200 cuesta 3,6× píxeles). */
function visibleRect() {
  const inv = ctx.getTransform().inverse(), cw = ctx.canvas.width, ch = ctx.canvas.height;
  const P = [[0, 0], [cw, 0], [0, ch], [cw, ch]].map(([x, y]) => [inv.a * x + inv.c * y + inv.e, inv.b * x + inv.d * y + inv.f]);
  const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]);
  return [Math.floor(Math.min(...xs)) - 2, Math.floor(Math.min(...ys)) - 2, Math.ceil(Math.max(...xs)) + 2, Math.ceil(Math.max(...ys)) + 2];
}
export function fondoMundo(S, i, lt, { dibujar = true } = {}) {
  const sh = S[i], prev = i > 0 ? S[i - 1] : null;
  if (!sh.fondo) return null;
  let a = sh.fondo.a, b = sh.fondo.b;
  if (prev?.fondo && sh.puente && sh.puente !== 'corte') {
    const u = EASE.inOutSine(clamp(lt / (sh.fondoDur ?? 0.6)));
    a = mix(prev.fondo.a, sh.fondo.a, u); b = mix(prev.fondo.b, sh.fondo.b, u);
  } else { a = mix(a, a, 0); b = mix(b, b, 0); }
  if (dibujar) { const g = ctx.createLinearGradient(0, -320, 0, H + 320); g.addColorStop(0, a); g.addColorStop(1, b); ctx.fillStyle = g; const [x0, y0, x1, y1] = visibleRect(); ctx.fillRect(x0, y0, x1 - x0, y1 - y0); }
  return [a, b];
}

/** VALIDADOR de continuidad (correr junto al veto de subtítulos, antes de renderizar).
 *  Devuelve lista de {i, nivel:'FAIL'|'ALERTA', msg}. */
export function checkContinuidad(S) {
  const out = [], f = (i, nivel, msg) => out.push({ i, id: S[i].id, nivel, msg });
  if (S[0]?.puente && S[0].puente !== 'corte') f(0, 'FAIL', 'la escena 0 declara puente: la costura del bucle nunca lleva transición');
  let seguidos = 0, conPuente = 0;
  for (let i = 1; i < S.length; i++) {
    const A = S[i - 1], B = S[i], p = B.puente;
    if (p && p !== 'corte') {
      conPuente++;
      if (!A.entrega || !B.recibe) f(i, 'FAIL', `puente '${p}' sin entrega (A) o recibe (B)`);
      else if (p === 'sigue') {
        const k0 = ZOOM_FIN.sigue * (A.entrega.s || 1) / (B.recibe.s || 1);
        if (k0 < 0.62 || k0 > 2.4) f(i, 'ALERTA', `cambio de tamaño aparente ${k0.toFixed(2)}× fuera de 0,62-2,4: el encaje se recorta`);
      } else if (p === 'atraviesa' && !A.entrega.color) f(i, 'FAIL', "atraviesa sin entrega.color (el color que llena la pantalla)");
      if (B.trans) f(i, 'ALERTA', 'escena con puente y trans a la vez: usar uno');
    } else if (!B.trans) {
      seguidos++;
      if (A.entrega && B.recibe) { const dpx = Math.hypot(A.entrega.x - B.recibe.x, A.entrega.y - B.recibe.y); if (dpx > 420) f(i, 'ALERTA', `corte seco con salto de ${Math.round(dpx)} px del protagonista: declarar puente o recomponer`); }
    }
    if (A.fondo && B.fondo && (!p || p === 'corte') && !B.trans) f(i, 'ALERTA', 'el fondo cambia de golpe (corte sin puente)');
  }
  if (S.length > 6 && conPuente / (S.length - 1) > 0.8) f(S.length - 1, 'ALERTA', 'más del 80 % de cortes con puente: dejar 2-4 cortes secos con intención (el corte también es ritmo)');
  return out;
}

/** VALIDADOR: el subtítulo que cambia de zona viaja 0,28 s por el medio de la pantalla. Si en ese
 *  camino está el protagonista de la escena que entra, lo tapa durante el viaje (visto en el banco).
 *  Arreglo: mantener la zona (capZone) o recomponer; con puente 'atraviesa' el velo lo disimula solo 0,3 s. */
export function checkViajeSubtitulo(S) {
  const out = [], R = resolveCaptionZones(S);
  for (let i = 1; i < S.length; i++) {
    if (R[i].zone === R[i - 1].zone) continue;
    const y0 = Math.min(CAP_ZONES[R[i - 1].zone].cy, CAP_ZONES[R[i].zone].cy), y1 = Math.max(CAP_ZONES[R[i - 1].zone].cy, CAP_ZONES[R[i].zone].cy);
    const banda = { x: 70, y: y0, w: 800, h: y1 - y0 };
    for (const b of protectedBoxes(S[i])) if (overlapArea(banda, b) > 0) { out.push({ i, id: S[i].id, nivel: 'ALERTA', msg: `el subtítulo viaja ${R[i - 1].zone}→${R[i].zone} cruzando '${b.id}' de ${S[i].id}: fijar capZone igual a la anterior o recomponer` }); break; }
  }
  return out;
}
