// receta-especie.js — RECETA PARA ESPECIES NUEVAS en las dos pieles, sin inventar piel (integración, decisión de Pablo fase 4).
// Una especie nueva NO se dibuja a mano: se declara una RECETA y el constructor la arma con las mismas piezas que el ajolote y el
// ratón aprobados (forma suave sin contorno en Inside Out; tinta + ojos blancos + UN acento en Stick).
//
//   const receta = {
//     id: 'animal.ornitorrinco',
//     colores: { io: '#8A6A50', panza: '#C9AE90', extra: '#3A2E2A', acento: '#9C6B48' },  // io = cuerpo IO; acento = el ÚNICO color en Stick
//     cuerpo: { rx: 150, ry: 62 },                  // elipse del cuerpo (suelo en y = 0)
//     cabeza: { dx: 150, dy: -20, r: 58, hocico: 'pico' | 'redondo' | 'punta' },
//     ojos: 'lado' | 'arriba',                      // arriba = ojos saltones (rana)
//     patas: 'cortas' | 'rana' | 'ninguna',
//     cola: 'castor' | 'larga' | 'ninguna',
//     acento: 'pico' | 'cola' | 'manchas' | 'patas',   // qué parte lleva el color de acento en Stick (y el color «extra» en IO)
//   };
//   export const ornitorrinco = especie(receta);   // → (lt, o) => dibuja; o = { x, y, s, piel, dir, paso, protagonista }
//
// Para nadadores sin patas (medusa) está `flotante(receta)`: campana + tentáculos finos.
// Pasos para sumar una especie: (1) receta aquí; (2) registrar en catalogo.json (estado sombra, sonido, escena=pieza);
// (3) hábitat en animales.HABITAT; (4) node catalogo/zonas.mjs; (5) hoja + puerta + CPU (tests); (6) OK de Pablo.
import { ctx, TAU } from './lib.js';
import { ESPECIE, HABITAT, TINTA, forma, elipse, ojo, sonrisa, parpadeo, pataCorta, base, bloque } from './animales.js';
import { cerrarBloque } from './identidad.js';

export function especie(R) {
  const clave = R.id.replace(/^animal\./, ''); ESPECIE[clave] = R.colores; if (R.habitat) HABITAT[R.id] = R.habitat;
  return function (lt, o = {}) {
    const { piel = 'stick', paso = lt * 4 } = o, io = piel === 'insideOut', B = bloque(R.id, o);
    const cuerpo = io ? R.colores.io : TINTA, panza = R.colores.panza, extra = io ? R.colores.extra : R.colores.acento, conAcento = (parte) => (R.acento === parte ? extra : (io ? cuerpo : TINTA));
    const pie = io ? R.colores.extra : TINTA, { rx, ry } = R.cuerpo, cy = -ry - 22, bob = Math.sin(paso * 2) * 2.5, C = R.cabeza;
    base(o, () => {
      if (R.patas === 'cortas') { pataCorta(-rx * 0.55, cy + ry * 0.55, 46, 26, Math.sin(paso) * 0.35, cuerpo, conAcento('patas') === extra ? extra : pie, piel); pataCorta(rx * 0.45, cy + ry * 0.55, 46, 26, -Math.sin(paso) * 0.35, cuerpo, conAcento('patas') === extra ? extra : pie, piel); }
      ctx.translate(0, bob);
      if (R.cola === 'castor') { ctx.save(); ctx.translate(-rx * 0.9, cy + 10); ctx.rotate(Math.sin(lt * 2) * 0.08); forma(() => ctx.ellipse(-70, 0, 80, 30, 0, 0, TAU), conAcento('cola'), piel, 5); if (io) { ctx.strokeStyle = 'rgba(40,20,10,0.25)'; ctx.lineWidth = 3; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(-130, k * 9); ctx.lineTo(-20, k * 9); ctx.stroke(); } } ctx.restore(); }
      if (R.cola === 'larga') { ctx.strokeStyle = conAcento('cola'); ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-rx * 0.9, cy); ctx.quadraticCurveTo(-rx * 1.4, cy - 10 + Math.sin(lt * 2) * 14, -rx * 1.8, cy + 20); ctx.stroke(); }
      if (R.patas === 'rana') for (const k of [-1, 1]) { ctx.save(); ctx.translate(-rx * 0.45, cy + ry * 0.4); forma(() => ctx.ellipse(k * 6, 0, rx * 0.55, ry * 0.55, -0.5, 0, TAU), cuerpo, piel, 5); forma(() => ctx.ellipse(rx * 0.1, ry * 0.65, rx * 0.5, 14, 0, 0, TAU), conAcento('patas'), piel, 2); ctx.restore(); }
      forma(elipse(0, cy, rx, ry), cuerpo, piel);
      if (io) forma(elipse(-rx * 0.08, cy + ry * 0.35, rx * 0.68, ry * 0.42), panza, piel, 4);
      if (R.acento === 'manchas') { ctx.fillStyle = extra; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(-rx * 0.6 + i * rx * 0.24, cy - ry * 0.35 + (i % 2) * 16, 14, 10, i, 0, TAU); ctx.fill(); } }
      if (R.patas === 'rana') pataCorta(rx * 0.55, cy + ry * 0.5, 40, 22, -0.25, cuerpo, conAcento('patas') === extra ? extra : pie, piel);
      const hx = C.dx, hy = cy + C.dy;
      forma(elipse(hx, hy, C.r * 1.1, C.r), cuerpo, piel);
      if (C.hocico === 'pico') forma(() => ctx.roundRect(hx + C.r * 0.7, hy - C.r * 0.25, C.r * 1.3, C.r * 0.55, C.r * 0.27), conAcento('pico'), piel, 3);
      if (C.hocico === 'punta') forma(() => { ctx.moveTo(hx + C.r * 0.6, hy - C.r * 0.5); ctx.lineTo(hx + C.r * 1.7, hy + C.r * 0.1); ctx.lineTo(hx + C.r * 0.6, hy + C.r * 0.6); ctx.closePath(); }, conAcento('pico'), piel, 3);
      const bl = parpadeo(lt, R.id.length);
      if (R.ojos === 'arriba') { for (const ex of [hx - C.r * 0.35, hx + C.r * 0.35]) { forma(elipse(ex, hy - C.r * 0.85, C.r * 0.36, C.r * 0.34), cuerpo, piel, 2); ojo(ex, hy - C.r * 0.88, C.r * 0.2, piel, { blink: bl }); } }
      else ojo(hx + C.r * 0.25, hy - C.r * 0.2, C.r * 0.17, piel, { blink: bl });
      sonrisa(hx + C.r * (C.hocico === 'redondo' ? 0.3 : 0.55), hy + C.r * 0.3, C.r * 0.14, piel, io);
      if (R.patas === 'cortas') { pataCorta(-rx * 0.35, cy + ry * 0.6, 48, 28, -Math.sin(paso) * 0.35, cuerpo, conAcento('patas') === extra ? extra : pie, piel); pataCorta(rx * 0.65, cy + ry * 0.6, 48, 28, Math.sin(paso) * 0.35, cuerpo, conAcento('patas') === extra ? extra : pie, piel); }
    });
    ctx.lineCap = 'butt'; cerrarBloque(B);
  };
}
/** campana + tentáculos finos (medusa, y en general invertebrados que flotan) */
export function flotante(R) {
  const clave = R.id.replace(/^animal\./, ''); ESPECIE[clave] = R.colores; if (R.habitat) HABITAT[R.id] = R.habitat;
  return function (lt, o = {}) {
    const { piel = 'stick' } = o, io = piel === 'insideOut', B = bloque(R.id, o), pul = Math.sin(lt * 2.4), cuerpo = io ? R.colores.io : TINTA, acento = io ? R.colores.extra : R.colores.acento;
    base({ ...o, y: (o.y ?? 900) + pul * 10 }, () => {
      ctx.strokeStyle = acento; ctx.lineCap = 'round';
      for (let i = 0; i < 7; i++) { const x0 = -90 + i * 30; ctx.lineWidth = i % 2 ? 4 : 7; ctx.beginPath(); ctx.moveTo(x0, 0); for (let k = 1; k <= 10; k++) ctx.lineTo(x0 + Math.sin(lt * 2 + i + k * 0.7) * 14 * (k / 10), k * (24 + (i % 3) * 6) * (1 - pul * 0.06)); ctx.stroke(); }
      ctx.save(); ctx.scale(1 + pul * 0.06, 1 - pul * 0.08);
      forma(() => { ctx.moveTo(-120, 0); ctx.bezierCurveTo(-130, -150, 130, -150, 120, 0); ctx.quadraticCurveTo(80, 18, 40, 6); ctx.quadraticCurveTo(0, 22, -40, 6); ctx.quadraticCurveTo(-80, 18, -120, 0); ctx.closePath(); }, cuerpo, piel, 10);
      if (io) { ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(-40, -80, 30, 16, -0.4, 0, TAU); ctx.fill(); ctx.fillStyle = R.colores.extra; ctx.beginPath(); ctx.ellipse(0, -40, 34, 22, 0, 0, TAU); ctx.fill(); }
      else { ctx.fillStyle = acento; ctx.beginPath(); ctx.ellipse(0, -40, 30, 18, 0, 0, TAU); ctx.fill(); }   // el centro: el acento en Stick
      ctx.restore();
      const bl = parpadeo(lt, 9); ojo(-34, -62, 11, piel, { blink: bl }); ojo(34, -62, 11, piel, { blink: bl }); sonrisa(0, -30, 9, piel, io);
    });
    cerrarBloque(B);
  };
}

// ---- las tres especies que pide el plan de la serie y que no existían (pedidos del anti-hueco, en sombra) ----
export const ornitorrinco = especie({ id: 'animal.ornitorrinco', habitat: 'planeta.mar', colores: { io: '#8A6A50', panza: '#C9AE90', extra: '#3A2E2A', acento: '#9C6B48' },
  cuerpo: { rx: 160, ry: 60 }, cabeza: { dx: 150, dy: -10, r: 56, hocico: 'pico' }, ojos: 'lado', patas: 'cortas', cola: 'castor', acento: 'pico' });
export const rana = especie({ id: 'animal.rana', habitat: 'planeta.bosque', colores: { io: '#7BC47F', panza: '#DDF2C8', extra: '#3F8A50', acento: '#6DB36A' },
  cuerpo: { rx: 120, ry: 66 }, cabeza: { dx: 92, dy: -40, r: 62, hocico: 'redondo' }, ojos: 'arriba', patas: 'rana', cola: 'ninguna', acento: 'patas' });
export const medusa = flotante({ id: 'animal.medusa', habitat: 'fondo.agua', colores: { io: '#F4B6D8', panza: '#FFE3F0', extra: '#C98AD8', acento: '#E8838F' } });
export const ESPECIES_RECETA = { 'animal.ornitorrinco': ornitorrinco, 'animal.rana': rana, 'animal.medusa': medusa };
