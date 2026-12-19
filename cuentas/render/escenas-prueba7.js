// escenas-prueba7.js — MÓDULO DE PRUEBA del motor v7 (7b). No es un video: 4 frases, 8 beats, 3 lugares, 2 actores (Stick), 1 etiqueta por beat como máximo y las 5 transiciones
// (corte, barrido, empuje, objeto, color). Los números de la tabla de beats están pensados para que cada pieza principal quepa en la retícula (escena y 680–1530, x 40–900).
//   ?romper=beat-corto|beat-largo|ritmo|lugares|encuadre|trans|profundidad|ve-sin-pieza|texto|costura|tamano|solape  fuerza cada error [v7/…] (lo lee este módulo, no el motor).
import { ctx, TAU } from './core/lib.js';
import { glow } from './core/fx.js';
import { lugar } from './core/v7/lugares.js';
import { actor } from './core/v7/reparto.js';
import { destello } from './core/v7/luz7.js';

const R = new URLSearchParams(location.search).get('romper') || '', INK = '#1C1C22';
const rr = (b, r = 28) => { ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, r); };
// caja de madera (objeto de la capa sujeto: lleva sombra y luz de borde); abierta = tapa levantada y luz dentro
const cajaObj = (id, b, o = {}) => ({ id, tipo: 'objeto', capa: 'sujeto', caja: b, base: b.y + b.h, principal: !!o.principal, cumple: o.cumple, en: o.en, dibuja(S) {
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineWidth = 10; ctx.strokeStyle = INK;
  const tapa = o.abierta ? 0.2 : 0.14, cuerpo = { x: b.x, y: b.y + b.h * (o.abierta ? 0.3 : 0.12), w: b.w, h: b.h * (o.abierta ? 0.7 : 0.88) };
  if (o.abierta) glow(b.x + b.w / 2, cuerpo.y + 30, b.w * 0.42, '#FFE08A', 0.6);
  ctx.fillStyle = '#C98F4A'; rr(cuerpo, 22); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(70,40,15,0.55)'; ctx.lineWidth = 7; for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(cuerpo.x + 14, cuerpo.y + (cuerpo.h * i) / 4); ctx.lineTo(cuerpo.x + cuerpo.w - 14, cuerpo.y + (cuerpo.h * i) / 4); ctx.stroke(); }
  ctx.fillStyle = '#E2AE68'; ctx.strokeStyle = INK; ctx.lineWidth = 10;
  if (o.abierta) { ctx.save(); ctx.translate(b.x + b.w * 0.04, b.y + b.h * 0.3); ctx.rotate(-0.55); ctx.beginPath(); ctx.roundRect(0, -b.h * tapa, b.w * 0.92, b.h * tapa, 18); ctx.fill(); ctx.stroke(); ctx.restore(); }
  else { rr({ x: b.x - 6, y: b.y, w: b.w + 12, h: b.h * tapa }, 18); ctx.fill(); ctx.stroke(); }
  ctx.restore(); } });
// número grande (pieza con texto)
const numeroObj = (id, txt, b, o = {}) => ({ id, tipo: 'numero', capa: 'media', caja: b, texto: txt, cumple: o.cumple, en: o.en, dibuja() {
  ctx.save(); ctx.font = `900 ${o.px ?? 560}px Inter`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round'; ctx.lineWidth = 26; ctx.strokeStyle = INK; ctx.strokeText(txt, b.x + b.w / 2, b.y + b.h); ctx.fillStyle = '#F6C945'; ctx.fillText(txt, b.x + b.w / 2, b.y + b.h); ctx.restore(); } });
const orbes = (id, b, o = {}) => ({ id, tipo: 'objeto', capa: 'media', caja: b, cumple: o.cumple, en: o.en, dibuja(S) {
  for (let i = 0; i < 3; i++) { const x = b.x + b.w * (0.18 + 0.32 * i), y = b.y + b.h / 2 + 6 * Math.sin(TAU * S.t / S.cic(5) + i * 2); glow(x, y, 120, '#FFE08A', 0.55); ctx.save(); ctx.fillStyle = '#FFF4C2'; ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(x, y, 70, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore(); } } });
const exp = (id, o) => actor(id, { piel: 'stick', ...o });

const BOS = lugar('bosque', { hora: 'dia' }), PRA = lugar('pradera', { hora: 'tarde' }), INT = lugar('interior', { hora: 'dia' });
if (R === 'profundidad') BOS.capas = BOS.capas.slice(0, 4);
// ---- beats ----
const b = (o) => o;
const B1 = () => b({ lugar: 'bosque', encuadre: 'medio', piezas: [exp('explorador', { x: 330, h: 600, actua: 'curiosidad .7 @w:camina' })], cumple: [{ que: 'sujeto', en: 'explorador' }] });
const planos = {
  L01: { beats: [B1(),
    b({ en: 'por', lugar: R === 'ritmo' ? 'pradera' : 'bosque', encuadre: 'general', trans: 'barrido', foco: R === 'solape' ? [620, 1660] : undefined, piezas: [exp('explorador-2', { x: 620, h: 560, actua: 'duda .6 @w:bosque' })], etiqueta: { texto: '¿A DÓNDE?', en: 'bosque' }, cumple: [{ que: 'lugar', en: 'bosque' }] })] },
  L02: { beats: [
    b({ lugar: R === 'ritmo' ? 'pradera' : 'pradera', encuadre: 'primer-plano', trans: 'objeto', piezas: [exp('explorador-3', { x: 540, h: 420, actua: 'asombro .8 @w:encuentra' })], cumple: [{ que: 'accion', en: 'encuentra' }, ...(R === 'beat-largo' ? [{ que: 'objeto', en: 'caja' }] : [])] }),
    ...(R === 'beat-largo' ? [] : [b({ en: 'caja', lugar: 'pradera', encuadre: 'detalle', trans: 'corte', piezas: [cajaObj('caja', R === 'tamano' ? { x: 465, y: 1350, w: 150, h: 150 } : { x: 370, y: 1100, w: 340, h: 400 }, { principal: true, cumple: R === 've-sin-pieza' ? undefined : 'objeto', en: 'caja' })] })])] },
  L03: { beats: [
    b({ lugar: R === 'ritmo' ? 'pradera' : 'interior', encuadre: 'monumental', trans: 'color', piezas: [cajaObj('caja-abierta', { x: 190, y: 700, w: 700, h: 800 }, { principal: true, abierta: true })], etiqueta: { texto: 'ADENTRO', en: 'Dentro' }, cumple: [{ que: 'lugar', en: 'Dentro' }] }),
    b({ en: R === 'beat-corto' ? 'luces' : 'tres', lugar: R === 'ritmo' ? 'pradera' : 'interior', encuadre: 'medio', trans: 'empuje', foco: [540, 1100], destellos: [destello({ en: R === 'beat-corto' ? 'luces' : 'tres', col: '#FFF3C4' })],
      piezas: [numeroObj('tres', '3', { x: 350, y: 770, w: 380, h: 410 }, { cumple: 'numero', en: 'tres' }), orbes('luces', { x: 250, y: 1240, w: 520, h: 180 }, { en: 'luces' }),
        ...(R === 'texto' ? [numeroObj('tres-bis', '3', { x: 40, y: 800, w: 100, h: 100 }, { px: 120 })] : [])] })] },
  L04: { beats: [
    b({ lugar: R === 'ritmo' ? 'pradera' : 'bosque', encuadre: 'aereo', trans: 'objeto', piezas: [exp('explorador-4', { x: 540, h: 700, cumple: 'sujeto', en: 'explorador', actua: 'alivio .6 @w:vuelve' })] }),
    b({ en: 'vuelve', lugar: 'bosque', encuadre: 'medio', trans: R === 'trans' ? 'corte' : 'corte', piezas: [exp(R === 'costura' ? 'otro-explorador' : 'explorador', { x: 330, h: 600, actua: 'alivio .7 @w:bosque' })], cumple: [{ que: 'lugar', en: 'bosque' }] })] },
};
// variantes rotas
if (R === 'trans') for (const l of Object.values(planos)) for (const bt of l.beats) if (bt.trans) bt.trans = 'corte';
if (R === 'encuadre') planos.L01.beats[0].encuadre = 'general';
if (R === 'lugares') for (const l of Object.values(planos)) for (const bt of l.beats) bt.lugar = 'bosque';
export default { piel: 'stick', fx: { grain: 0.07, tint: true, vignette: 0.26 }, mundo: { v: 7 }, lugares: { bosque: BOS, pradera: PRA, interior: INT }, planos };
