// GENERADO por nacer7.mjs desde guiones/nuevo/sullivan-siete-rayos-v7.json — NO es video final: es el punto de partida de 7d. Rehacer: node cuentas/render/nacer7.mjs guiones/nuevo/sullivan-siete-rayos-v7.json --fuerza
// 20 beats, 6 lugares. Sin avisos.
import { lugar } from './core/v7/lugares.js';
import { marco } from './core/v7/composicion.js';
import { actor } from './core/v7/reparto.js';
import { contador, marquesina, calendario, termometro, barra, nDeCada, sello, cartel, libro, rayo, etiqueta } from './core/v7/piezas.js';

const LUG = { bosque: lugar("bosque"), pradera: lugar("pradera", { hora: 'tarde' }), cielo: lugar("cielo"), estudio: lugar("estudio"), fogata: lugar("fogata"), interior: lugar("interior") };
const planos = {};
const L = (id, ...bs) => { planos[id] = { beats: bs.map(([lugarId, encuadre, trans, en, f]) => { const M = marco(encuadre), r = f(M); return { lugar: lugarId, encuadre, trans, en, foco: M.foco, ...r }; }) }; };
L("L01",
  ["bosque", "primer-plano", undefined, undefined, (M) => ({ piezas: [contador("contador", { caja: M.caja(130, 760, 640, 640), a: 7, fin: "golpearon" }), actor('protagonista', { piel: 'stick', x: M.x(300), base: M.base, h: M.h(640), actua: "asombro .7 @w:golpearon", en: "golpearon" }), rayo("rayo", { caja: M.caja(560, 690, 300, 730), en: "golpearon", fin: "hombre" })], cumple: [{ que: "numero", en: "Siete" }, { que: "accion", en: "golpearon" }, { que: "sujeto", en: "hombre" }], etiqueta: etiqueta("7 RAYOS, 1 HOMBRE", { en: "Siete" }) })]);
L("L02",
  ["pradera", "detalle", "barrido", undefined, (M) => ({ piezas: [cartel("cartel", { caja: M.suelo(190, 640, 700), texto: "SUERTE", principal: true })], cumple: [{ que: "objeto", en: "suerte" }], etiqueta: etiqueta("¿SUERTE?", { en: "suerte" }) })],
  ["cielo", "medio", "corte", "sobrevive", (M) => ({ piezas: [actor('protagonista', { piel: 'stick', x: M.x(470), base: M.base, h: M.h(680), actua: "curiosidad .7 @w:sobrevive" })], cumple: [{ que: "sujeto", en: "sobrevive" }], etiqueta: etiqueta("¿CÓMO SOBREVIVIÓ?", { en: "sobrevive" }) })]);
L("L03",
  ["estudio", "primer-plano", "objeto", undefined, (M) => ({ piezas: [actor('protagonista', { piel: 'stick', x: M.x(470), base: M.base, h: M.h(680), actua: "alivio .7 @w:roy", fin: "guardián" }), cartel("cartel", { caja: M.suelo(190, 640, 700), texto: "PARQUE", principal: true, en: "guardián", fin: "Virginia" }), actor('protagonista-2', { piel: 'stick', x: M.x(470), base: M.base, h: M.h(380), actua: "alivio .7 @w:virginia", en: "Virginia" })], cumple: [{ que: "sujeto", en: "Roy Sullivan" }, { que: "objeto", en: "guardián" }, { que: "lugar", en: "Virginia" }], etiqueta: etiqueta("VIRGINIA", { en: "Virginia" }) })]);
L("L04",
  ["fogata", "detalle", "empuje", undefined, (M) => ({ piezas: [libro("libro", { caja: M.suelo(50, 780, 540), principal: true, fin: "cayó" }), actor('protagonista', { piel: 'stick', x: M.x(300), base: M.base, h: M.h(640), actua: "asombro .7 @w:cayo", en: "cayó", fin: "mil novecientos cuarenta y dos" }), rayo("rayo", { caja: M.caja(560, 690, 300, 730), en: "cayó", fin: "mil novecientos cuarenta y dos" }), marquesina("marquesina", { caja: M.caja(100, 860, 700, 300), texto: "1942", en: "mil novecientos cuarenta y dos" })], cumple: [{ que: "objeto", en: "Guinness" }, { que: "accion", en: "cayó" }, { que: "fecha", en: "mil novecientos cuarenta y dos" }] })]);
L("L05",
  ["cielo", "medio", "corte", undefined, (M) => ({ piezas: [actor('protagonista', { piel: 'stick', x: M.x(470), base: M.base, h: M.h(640), actua: "asombro .7 @w:buscaban" })], cumple: [{ que: "accion", en: "buscaban" }], etiqueta: etiqueta("¿A PROPÓSITO?", { en: "buscaban" }) })]);
L("L06",
  ["bosque", "primer-plano", "color", undefined, (M) => ({ piezas: [contador("contador", { caja: M.caja(130, 760, 640, 640), a: 3, prefijo: '×' })], cumple: [{ que: "numero", en: "varias veces" }] })],
  ["pradera", "detalle", "objeto", "mismo sitio", (M) => ({ piezas: [cartel("cartel", { caja: M.suelo(190, 640, 700), texto: "MISMO SITIO", principal: true })], cumple: [{ que: "objeto", en: "mismo sitio" }] })]);
L("L07",
  ["cielo", "detalle", "corte", undefined, (M) => ({ piezas: [sello("sello", { caja: M.suelo(50, 720, 470), texto: "MITO", principal: true })], cumple: [{ que: "objeto", en: "mito" }], etiqueta: etiqueta("NUNCA REPITE", { en: "nunca" }) })]);
L("L08",
  ["estudio", "medio", "barrido", undefined, (M) => ({ piezas: [cartel("cartel", { caja: M.suelo(190, 640, 700), texto: "SÉPTIMO", principal: true, fin: "llegó" }), actor('protagonista', { piel: 'stick', x: M.x(300), base: M.base, h: M.h(640), actua: "asombro .7 @w:llego", en: "llegó" }), rayo("rayo", { caja: M.caja(560, 690, 300, 730), en: "llegó" })], cumple: [{ que: "objeto", en: "séptimo" }, { que: "accion", en: "llegó" }] })],
  ["fogata", "primer-plano", "corte", "mil novecientos setenta y siete", (M) => ({ piezas: [marquesina("marquesina", { caja: M.caja(100, 860, 700, 300), texto: "1977" })], cumple: [{ que: "fecha", en: "mil novecientos setenta y siete" }] })]);
// toma3d pendiente: el reparto la marca 3D (7f); aquí nace en 2D
L("L09",
  ["pradera", "monumental", "objeto", undefined, (M) => ({ piezas: [contador("contador", { caja: M.caja(130, 760, 640, 640), a: 7 })], cumple: [{ que: "numero", en: "Siete golpes" }] })],
  ["bosque", "primer-plano", "empuje", "treinta y cinco años", (M) => ({ piezas: [contador("contador-2", { caja: M.caja(110, 760, 720, 640), de: 0, a: 35, sufijo: 'AÑOS', odometro: true })], cumple: [{ que: "numero", en: "treinta y cinco años" }] })]);
// toma3d pendiente: el reparto la marca 3D (7f); aquí nace en 2D
L("L10",
  ["pradera", "general", "corte", undefined, (M) => ({ piezas: [actor('protagonista', { piel: 'stick', x: M.x(470), base: M.base, h: M.h(380), actua: "curiosidad .7 @w:aire" })], cumple: [{ que: "lugar", en: "aire libre" }], etiqueta: etiqueta("CAMPO ABIERTO", { en: "aire libre" }) })]);
L("L11",
  ["cielo", "medio", "color", undefined, (M) => ({ piezas: [actor('protagonista', { piel: 'stick', x: M.x(470), base: M.base, h: M.h(680), actua: "curiosidad .7 @w:rayo" })], cumple: [{ que: "sujeto", en: "rayo" }], etiqueta: etiqueta("¿SIEMPRE MATA?", { en: "mata siempre" }) })]);
L("L12",
  ["estudio", "primer-plano", "objeto", undefined, (M) => ({ piezas: [nDeCada("nDeCada", { caja: M.suelo(130, 740, 640), n: 9, de: 9 })], cumple: [{ que: "numero", en: "nueve de cada diez" }], etiqueta: etiqueta("9 DE 10", { en: "nueve" }) })]);
L("L13",
  ["fogata", "medio", "corte", undefined, (M) => ({ piezas: [actor('protagonista', { piel: 'stick', x: M.x(470), base: M.base, h: M.h(680), actua: "curiosidad .7 @w:siguen" })], cumple: [{ que: "sujeto", en: "siguen vivos" }] })]);
L("L14",
  ["interior", "medio", "barrido", undefined, (M) => ({ piezas: [actor('protagonista', { piel: 'stick', x: M.x(470), base: M.base, h: M.h(680), actua: "curiosidad .7 @w:sobrevivir", fin: "siete" }), contador("contador", { caja: M.caja(130, 760, 640, 640), a: 7, prefijo: '×', en: "siete" })], cumple: [{ que: "sujeto", en: "sobrevivir" }, { que: "numero", en: "siete" }] })]);
L("L15",
  ["pradera", "primer-plano", "corte", undefined, (M) => ({ piezas: [contador("contador", { caja: M.caja(130, 760, 640, 640), a: 7, fin: "vivió" }), actor('protagonista', { piel: 'stick', x: M.x(470), base: M.base, h: M.h(680), actua: "alivio .7 @w:vivio", en: "vivió" })], cumple: [{ que: "numero", en: "Siete rayos" }, { que: "sujeto", en: "vivió" }] })]);
L("L16",
  ["bosque", "primer-plano", "objeto", undefined, (M) => ({ piezas: [contador("contador", { caja: M.caja(130, 760, 640, 640), a: 7, fin: "ya" }), actor('protagonista', { piel: 'stick', x: M.x(300), base: M.base, h: M.h(640), actua: "asombro .7 @w:sabes", en: "ya" }), rayo("rayo", { caja: M.caja(560, 690, 300, 730), en: "ya", fin: "que..." })], cumple: [{ que: "sujeto", en: "sabes" }] })]);
export default { piel: "stick", fx: { grain: 0.07, tint: true, vignette: 0.26 }, mundo: { v: 7 }, lugares: LUG, planos };
