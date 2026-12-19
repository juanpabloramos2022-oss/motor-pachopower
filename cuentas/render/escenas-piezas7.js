// escenas-piezas7.js — MÓDULO DE PRUEBA de la biblioteca de piezas (7c.4): 16 beats, una pieza por beat (13 piezas v7 + 1 del catálogo viejo + costura). No es un video: es la hoja
// de piezas (cuentas/muestras/piezas7-hoja.jpg, 3 momentos por pieza). Las cajas se declaran en PANTALLA y marco() las pasa a mundo.
import { lugar } from './core/v7/lugares.js';
import { marco } from './core/v7/composicion.js';
import { contador, marquesina, calendario, lineaTiempo, termometro, barra, nDeCada, sello, cartel, libro, burbuja, onomatopeya, rayo, etiqueta } from './core/v7/piezas.js';
import { pieza7 } from './core/v7/catalogo7.js';

const LUG = { bosque: lugar('bosque'), pradera: lugar('pradera', { hora: 'tarde' }), interior: lugar('interior'), estudio: lugar('estudio'), cielo: lugar('cielo'), fogata: lugar('fogata') };
// [lugar, encuadre, trans, en, (M) => ({ piezas, etiqueta? })]
const CT = () => (M) => ({ piezas: [contador('contador', { caja: M.caja(110, 760, 720, 640), a: 35, sufijo: 'AÑOS', odometro: true, en: undefined })] });
const planos = {};
const L = (id, ...bs) => { planos[id] = { beats: bs.map(([lugarId, encuadre, trans, en, f]) => { const M = marco(encuadre), r = f(M); return { lugar: lugarId, encuadre, trans, en, foco: M.foco, ...r }; }) }; };
L('L01',
  ['bosque', 'medio', undefined, undefined, CT()],
  ['pradera', 'primer-plano', 'objeto', 'marquesina', (M) => ({ piezas: [marquesina('marquesina', { caja: M.caja(100, 860, 700, 300), texto: '1942' })], etiqueta: etiqueta('AÑO UNO', { en: 'marquesina' }) })],
  ['interior', 'detalle', 'corte', 'calendario', (M) => ({ piezas: [calendario('calendario', { caja: M.suelo(220, 600, 640), dia: '14', mes: 'JUNIO', anio: '1977', principal: true })] })]);
L('L02',
  ['estudio', 'monumental', 'barrido', undefined, (M) => ({ piezas: [lineaTiempo('linea', { caja: M.caja(80, 880, 780, 560), hitos: [{ f: 0, label: '1942' }, { f: 0.5, label: '1960' }, { f: 1, label: '1977' }] })] })],
  ['cielo', 'general', 'empuje', 'termometro', (M) => ({ piezas: [termometro('termometro', { caja: M.suelo(330, 300, 700), valor: 0.85, lectura: '39°' })] })],
  ['fogata', 'aereo', 'barrido', 'barras', (M) => ({ piezas: [barra('barras', { caja: M.suelo(170, 700, 620), barras: [{ label: '9', valor: 0.9, col: '#4FD1E8' }, { label: '1', valor: 0.1, col: '#D6404E' }] })] })]);
L('L03',
  ['bosque', 'primer-plano', 'objeto', undefined, (M) => ({ piezas: [nDeCada('nDeCada', { caja: M.suelo(130, 740, 640), n: 9, de: 10 })] })],
  ['pradera', 'medio', 'corte', 'sello', (M) => ({ piezas: [sello('sello', { caja: M.suelo(120, 620, 380), texto: 'RÉCORD', principal: true })] })],
  ['interior', 'detalle', 'empuje', 'cartel', (M) => ({ piezas: [cartel('cartel', { caja: M.suelo(190, 640, 700), texto: 'PARQUE', principal: true })] })]);
L('L04',
  ['estudio', 'medio', 'barrido', undefined, (M) => ({ piezas: [libro('libro', { caja: M.suelo(50, 780, 540), texto: '1942', principal: true })] })],
  ['cielo', 'monumental', 'color', 'burbuja', (M) => ({ piezas: [burbuja('burbuja', { caja: M.caja(110, 760, 700, 460), texto: '¡AUCH!', colaX: M.x(300), colaY: M.caja(0, 1330, 0, 0).y })] })],
  ['fogata', 'primer-plano', 'objeto', 'onomatopeya', (M) => ({ piezas: [onomatopeya('ono', { caja: M.caja(110, 780, 700, 560), texto: '¡ZAP!' })] })]);
L('L05',
  ['bosque', 'general', 'empuje', undefined, (M) => ({ piezas: [rayo('rayo', { caja: M.caja(260, 690, 340, 730), n: 3 })] })],
  ['pradera', 'detalle', 'corte', 'cartel', (M) => ({ piezas: [cartel('cartel-piedra', { caja: M.suelo(190, 640, 700), texto: 'MITO', materia: 'piedra', col: '#8A8378', principal: true })] })]);
L('L06',
  ['interior', 'aereo', 'barrido', undefined, (M) => ({ piezas: [pieza7('objeto.huevo', { id: 'huevo', caja: M.suelo(200, 560, 700), s: 2.5 / M.z, principal: true })] })],
  ['bosque', 'medio', 'corte', 'contador', CT()]);
export default { piel: 'stick', fx: { grain: 0.07, tint: true, vignette: 0.26 }, mundo: { v: 7 }, lugares: LUG, planos };
