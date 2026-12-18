// accesorios.js — ACCESORIOS aprobados por Pablo con muestra, y SOLO para su tema (identidad.CONTRATO.accesoriosPorTema).
//   casco-burbuja: astronauta, solo en escenas de ESPACIO, en Stick e Inside Out (veredicto fase 2, 18-dic).
// Se dibuja en su propio bloque «accesorio»: la puerta lo valida contra el tema declarado de la escena (fuera de espacio = FAIL).
// No tapa la cara: vidrio casi transparente (la tinta del palito y la cara rayos X se siguen leyendo), aro y cuello.
import { ctx, TAU } from './lib.js';
import { abrirBloque, cerrarBloque } from './identidad.js';

export const ACCESORIOS = ['casco-burbuja'];
/** casco burbuja centrado en la cabeza (cx, cy) de radio de cabeza rc. piel: 'stick' | 'insideOut' */
export function cascoBurbuja(cx, cy, rc, piel = 'stick') {
  const B = abrirBloque('accesorio', { id: 'casco-burbuja', piel }), g = ctx, r = rc * (piel === 'insideOut' ? 1.6 : 1.75);
  g.save();
  g.fillStyle = 'rgba(159,211,236,0.07)'; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill();
  g.lineWidth = r * 0.06; g.strokeStyle = piel === 'insideOut' ? 'rgba(191,227,255,0.9)' : 'rgba(255,246,222,0.85)'; g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.ellipse(cx - r * 0.42, cy - r * 0.45, r * 0.2, r * 0.09, -0.7, 0, TAU); g.fill();
  g.fillStyle = piel === 'insideOut' ? '#DDE6EE' : '#E9EEF2'; g.beginPath(); g.roundRect(cx - r * 0.75, cy + r * 0.82, r * 1.5, r * 0.3, r * 0.12); g.fill();   // aro del cuello
  if (piel === 'insideOut') { g.strokeStyle = 'rgba(30,12,30,0.35)'; g.lineWidth = 3; g.stroke(); }
  g.restore(); cerrarBloque(B);
}
export function dibujarAccesorio(id, cx, cy, rc, piel) {
  if (id === 'casco-burbuja') return cascoBurbuja(cx, cy, rc, piel);
  throw new Error(`accesorio «${id}» no está en el catálogo (aprobados por tema: ${ACCESORIOS.join(', ')})`);
}
