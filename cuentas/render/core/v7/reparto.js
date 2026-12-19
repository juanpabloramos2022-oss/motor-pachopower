// reparto.js (tanda 7b.5) — ACTORES y GRUPOS del motor v7. Un actor es una pieza de la capa sujeto que ACTÚA la frase.
//   actor(id, { piel:'stick'|'insideOut', x, base, h, dir, actua:'asombro .8 @w:palabra manos:muestra/90; alivio .6 @w:solo', hace:'señala', emocion })
//   · Stick: cuerpo person() (cabeza tinta #1C1C22, ojos/boca blancos), vía heroeStick (figura.js) con la actuación de actuacion.js. Inside Out: heroeInsideOut (piel rayos X fija).
//   · `actua` (director): una línea por beat separados por «;» → compilar() con los tiempos REALES por palabra (@w:palabra, de words.json o de la voz guía) y poseActuada().
//   · `hace` (acciones.js): una acción por id, desde que entra la pieza (accion(id, t)); sin `actua` ni `hace`, reposo.
//   grupo(n, { x, base, h, sep, dir }) → n secundarios Stick en fila (person() con pose de reposo y fase distinta), para multitudes.
// La identidad no se toca: nunca se escala el cuerpo con otra cosa que la altura declarada; solo ángulos del rig (anti-pulso).
import { heroeStick, heroeInsideOut, poseBase } from '../figura.js';
import { accion, stickPose, insideOutPose, REPOSO } from '../acciones.js';
import { compilar, conActuacion } from '../actuacion.js';
import { T, lineWords } from '../timing.js';

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ]/g, '');
// tiempo real de una palabra de la frase `linea` (índice). La clave `@w:100.000` o `@w:mil` toma la primera coincidencia.
export function tiempoPalabra(w, linea) {
  const ws = lineWords(linea ?? 0), k = ws.findIndex((x) => norm(x.w) === norm(w));
  if (k < 0) throw new Error(`[v7/actua] la palabra «${w}» no está en la frase ${linea} («${ws.map((x) => x.w).join(' ')}»)`);
  return ws[k].s;
}

export function actor(id, o = {}) {
  const piel = o.piel ?? 'stick', h = o.h ?? 680, x = o.x ?? 300, base = o.base ?? 1500, dir = o.dir ?? 1, caja = { x: x - 0.25 * h, y: base - h * 1.04, w: 0.5 * h, h: h * 1.04 };
  let S = null, pieza;
  const compilado = () => {   // se compila al primer dibujo: necesita los tiempos de la voz (T) y la frase a la que pertenece la pieza (la pone planificar7)
    if (S) return S;
    const beats = o.actua ? (Array.isArray(o.actua) ? o.actua : String(o.actua).split(';').map((s) => s.trim()).filter(Boolean)) : [];
    const linea = pieza.linea;
    S = beats.length ? compilar(beats.map((b) => ({ actua: b, linea })), { wordTime: tiempoPalabra, lineStart: (l) => T.lines[l].start, perfil: piel === 'stick' ? 'stick' : 'insideOut' }) : [];
    return S;
  };
  pieza = {
    id, tipo: 'actor', capa: 'sujeto', principal: !!o.principal, cumple: o.cumple, en: o.en, fin: o.fin, texto: undefined, caja, base, x, h, piel, linea: null, dir,
    dibuja(Sx) {
      const t = Sx.t, s = h / 692;
      if (o.actua) {
        const A = compilado(), c = { heroX: x, ojo: [x, base - h * 0.9], els: () => ({}) }, pf = conActuacion(A, (tt) => poseBase(tt, { seed: o.semilla ?? 0 }), c);
        if (piel === 'stick') heroeStick(t, x, base, s, pf, { dir, h });
        else heroeInsideOut(t, x, base, s, pf, { luz: Sx.clave ? { x: Sx.clave.x, y: Sx.clave.y, color: Sx.clave.col } : undefined });
        return;
      }
      const a = o.hace ? accion(o.hace, Math.max(0, t - Sx.tPieza)) : null, pose = { ...REPOSO, ...(a || {}), mood: o.emocion ?? a?.mood ?? REPOSO.mood, look: a?.look ?? [0.3, 0] };
      if (piel === 'stick') stickPose(pose, { x, y: base, h, dir, blink: 0 }); else insideOutPose(pose, { x, y: base, s, dir, t });
    },
  };
  return pieza;
}

/** n secundarios Stick en fila, con altura h y separación sep (px de mundo); cada uno con su propia fase de brazos. */
export function grupo(n, o = {}) {
  const h = o.h ?? 560, sep = o.sep ?? h * 0.42, x0 = (o.x ?? 300) - (sep * (n - 1)) / 2, base = o.base ?? 1500, dir = o.dir ?? 1, id = o.id ?? 'grupo';
  return {
    id, tipo: 'actor', capa: 'sujeto', principal: !!o.principal, cumple: o.cumple, en: o.en, linea: null, base, h, x: o.x ?? 300, dir,
    caja: { x: x0 - 0.32 * h, y: base - h * 1.04, w: sep * (n - 1) + 0.64 * h, h: h * 1.04 },
    dibuja(S) { for (let i = 0; i < n; i++) { const ph = i * 1.7, p = { ...REPOSO, lean: 1.6 * Math.sin(S.t * 1.9 + ph), brazos: { d: [10 + 4 * Math.sin(S.t * 1.3 + ph), 16], a: [-8, 12] } }; stickPose(p, { x: x0 + i * sep, y: base, h: h * (0.94 + 0.06 * ((i * 7) % 3) / 2), dir, blink: 0 }); } },
  };
}
