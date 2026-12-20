// GENERADO por nacer7.mjs desde guiones/nuevo/apolo13-aire-v7.json — NO es video final: es el punto de partida de 7d. Rehacer: node cuentas/render/nacer7.mjs guiones/nuevo/apolo13-aire-v7.json --fuerza
// 40 beats, 10 lugares. Avisos: L01: «tres» no cabe en otro beat (≥ 0.85 s): entra sin pieza propia | L08: «oxígeno» no cabe en otro beat (≥ 0.85 s): entra sin pieza propia | L12: «pocos días» no cabe en otro beat (≥ 0.85 s): entra sin pieza propia | L16: «energía» no cabe en otro beat (≥ 0.85 s): entra sin pieza propia | L20: «tres» no cabe en otro beat (≥ 0.85 s): entra sin pieza propia | L29: «aire» no cabe en otro beat (≥ 0.85 s): entra sin pieza propia
import { lugar } from './core/v7/lugares.js';
import { marco } from './core/v7/composicion.js';
import { actor } from './core/v7/reparto.js';
import { contador, marquesina, calendario, termometro, barra, nDeCada, sello, cartel, libro, rayo, etiqueta } from './core/v7/piezas.js';

const LUG = { "cabina": lugar("cabina"), "espacio-tierra": lugar("espacio", {"fondo":"tierra"}), "control": lugar("control"), "cielo": lugar("cielo"), "cabina-roja": lugar("cabina", {"luz":"roja"}), "espacio": lugar("espacio"), "cabina-apagada": lugar("cabina", {"luz":"apagada"}), "modulo": lugar("modulo"), "espacio-luna": lugar("espacio", {"fondo":"luna"}), "mar": lugar("mar") };
const planos = {};
const L = (id, ...bs) => { planos[id] = { beats: bs.map(([lugarId, encuadre, trans, en, f]) => { const M = marco(encuadre), r = f(M); return { lugar: lugarId, encuadre, trans, en, foco: M.foco, ...r }; }) }; };
L("L01",
  ["cabina", "detalle", undefined, undefined, (M) => ({ piezas: [cartel("cartel", { caja: M.suelo(190, 640, 700), texto: "NAVE", principal: true })], cumple: [{ que: "objeto", en: "nave" }] })],
  ["cabina", "primer-plano", "barrido", "dos", (M) => ({ piezas: [contador("contador", { caja: M.caja(130, 760, 640, 640), a: 2, fin: "tres" })], cumple: [{ que: "numero", en: "dos" }, { que: "numero", en: "tres" }], etiqueta: etiqueta("2 ASIENTOS, 3 HOMBRES", { en: "tres" }) })]);
L("L02",
  ["espacio-tierra", "detalle", "corte", undefined, (M) => ({ piezas: [cartel("cartel", { caja: M.suelo(190, 640, 700), texto: "ROMPIÓ", principal: true, fin: "salvaron" }), actor('protagonista', { piel: 'stick', x: M.x(470), base: M.base, h: M.h(680), actua: "curiosidad .7 @w:salvaron", en: "salvaron" })], cumple: [{ que: "objeto", en: "rompió" }, { que: "sujeto", en: "salvaron" }], etiqueta: etiqueta("¿CÓMO SE SALVARON?", { en: "salvaron" }) })]);
L("L03",
  ["control", "medio", "objeto", undefined, (M) => ({ piezas: [actor('protagonista', { piel: 'stick', x: M.x(470), base: M.base, h: M.h(680), actua: "curiosidad .7 @w:ken", fin: "rubéola" }), cartel("cartel", { caja: M.suelo(190, 640, 700), texto: "RUBÉOLA", principal: true, en: "rubéola" })], cumple: [{ que: "sujeto", en: "Ken Mattingly" }, { que: "objeto", en: "rubéola" }] })]);
L("L04",
  ["control", "detalle", "empuje", undefined, (M) => ({ piezas: [sello("sello", { caja: M.suelo(50, 720, 470), texto: "SIN", principal: true, fin: "bajaron" }), actor('protagonista', { piel: 'stick', x: M.x(470), base: M.base, h: M.h(640), actua: "asombro .7 @w:bajaron", en: "bajaron" })], cumple: [{ que: "objeto", en: "inmunidad" }, { que: "accion", en: "bajaron" }] })]);
L("L05",
  ["cabina", "detalle", "corte", undefined, (M) => ({ piezas: [cartel("cartel", { caja: M.suelo(190, 640, 700), texto: "SUPLENTE", principal: true, fin: "Jack Swigert" }), actor('protagonista', { piel: 'stick', x: M.x(470), base: M.base, h: M.h(680), actua: "alivio .7 @w:jack", en: "Jack Swigert" })], cumple: [{ que: "objeto", en: "reemplazo" }, { que: "sujeto", en: "Jack Swigert" }] })]);
L("L06",
  ["cielo", "aereo", "color", undefined, (M) => ({ piezas: [actor('protagonista', { piel: 'stick', x: M.x(470), base: M.base, h: M.h(640), actua: "asombro .7 @w:despegaron", fin: "once de abril" }), calendario("calendario", { caja: M.suelo(220, 600, 640), dia: "11", mes: "ONCE DE ", en: "once de abril" })], cumple: [{ que: "accion", en: "Despegaron" }, { que: "fecha", en: "once de abril" }] })]);
L("L07",
  ["cabina-roja", "primer-plano", "objeto", undefined, (M) => ({ piezas: [contador("contador", { caja: M.caja(110, 760, 720, 640), de: 0, a: 56, odometro: true, fin: "golpe" }), actor('protagonista', { piel: 'stick', x: M.x(300), base: M.base, h: M.h(640), actua: "asombro .7 @w:golpe", en: "golpe" }), rayo("rayo", { caja: M.caja(560, 690, 300, 730), en: "golpe" })], cumple: [{ que: "numero", en: "cincuenta y seis horas" }, { que: "accion", en: "golpe" }] })]);
L("L08",
  ["espacio", "detalle", "corte", undefined, (M) => ({ piezas: [cartel("cartel", { caja: M.suelo(190, 640, 700), texto: "TANQUE", principal: true, fin: "oxígeno" })], cumple: [{ que: "objeto", en: "tanque" }, { que: "objeto", en: "oxígeno" }] })]);
L("L09",
  ["cabina-roja", "detalle", "barrido", undefined, (M) => ({ piezas: [cartel("cartel", { caja: M.suelo(190, 640, 700), texto: "OXÍGENO", principal: true })], cumple: [{ que: "objeto", en: "oxígeno" }] })],
  ["cabina-roja", "primer-plano", "corte", "oxígeno", (M) => ({ piezas: [cartel("cartel-2", { caja: M.suelo(190, 640, 700), texto: "OXÍGENO", principal: true })], cumple: [{ que: "objeto", en: "oxígeno" }] })]);
L("L10",
  ["cabina-apagada", "medio", "objeto", undefined, (M) => ({ piezas: [actor('protagonista', { piel: 'stick', x: M.x(470), base: M.base, h: M.h(640), actua: "asombro .7 @w:tampoco", fin: "electricidad" }), cartel("cartel", { caja: M.suelo(190, 640, 700), texto: "ELECTRICIDAD", principal: true, en: "electricidad" })], cumple: [{ que: "accion", en: "tampoco" }, { que: "objeto", en: "electricidad" }] })]);
L("L11",
  ["modulo", "medio", "empuje", undefined, (M) => ({ piezas: [actor('protagonista', { piel: 'stick', x: M.x(470), base: M.base, h: M.h(640), actua: "asombro .7 @w:mudaron", fin: "módulo lunar" }), cartel("cartel", { caja: M.suelo(190, 640, 700), texto: "MÓDULO LUNAR", principal: true, en: "módulo lunar" })], cumple: [{ que: "accion", en: "mudaron" }, { que: "objeto", en: "módulo lunar" }] })],
  ["modulo", "detalle", "corte", "bote salvavidas", (M) => ({ piezas: [cartel("cartel-2", { caja: M.suelo(190, 640, 700), texto: "BOTE", principal: true })], cumple: [{ que: "objeto", en: "bote salvavidas" }] })]);
L("L12",
  ["modulo", "primer-plano", "color", undefined, (M) => ({ piezas: [contador("contador", { caja: M.caja(130, 760, 640, 640), a: 2, fin: "pocos días" })], cumple: [{ que: "numero", en: "dos hombres" }, { que: "objeto", en: "pocos días" }] })]);
L("L13",
  ["espacio-tierra", "medio", "objeto", undefined, (M) => ({ piezas: [barra("barra", { caja: M.suelo(170, 700, 620) })], cumple: [{ que: "comparacion", en: "doble" }], etiqueta: etiqueta("DURAR EL DOBLE", { en: "doble" }) })]);
L("L14",
  ["espacio-tierra", "medio", "corte", undefined, (M) => ({ piezas: [actor('protagonista', { piel: 'stick', x: M.x(470), base: M.base, h: M.h(640), actua: "asombro .7 @w:volver", fin: "motor de aterrizaje" }), cartel("cartel", { caja: M.suelo(190, 640, 700), texto: "MOTOR DE ATERR", principal: true, en: "motor de aterrizaje" })], cumple: [{ que: "accion", en: "volver" }, { que: "objeto", en: "motor de aterrizaje" }] })]);
L("L15",
  ["espacio-luna", "aereo", "barrido", undefined, (M) => ({ piezas: [actor('protagonista', { piel: 'stick', x: M.x(470), base: M.base, h: M.h(380), actua: "curiosidad .7 @w:luna", fin: "veinticuatro minutos" }), contador("contador", { caja: M.caja(110, 760, 720, 640), de: 0, a: 24, odometro: true, en: "veinticuatro minutos" })], cumple: [{ que: "lugar", en: "Luna" }, { que: "numero", en: "veinticuatro minutos" }], etiqueta: etiqueta("SIN SEÑAL", { en: "sin contacto" }) })]);
L("L16",
  ["cabina-apagada", "medio", "corte", undefined, (M) => ({ piezas: [actor('protagonista', { piel: 'stick', x: M.x(470), base: M.base, h: M.h(640), actua: "asombro .7 @w:apagaron", fin: "agua" }), cartel("cartel", { caja: M.suelo(190, 640, 700), texto: "AGUA", principal: true, en: "agua", fin: "energía" })], cumple: [{ que: "accion", en: "Apagaron" }, { que: "objeto", en: "agua" }, { que: "objeto", en: "energía" }] })]);
L("L17",
  ["cabina", "detalle", "objeto", undefined, (M) => ({ piezas: [cartel("cartel", { caja: M.suelo(190, 640, 700), texto: "AIRE", principal: true })], cumple: [{ que: "objeto", en: "aire" }], etiqueta: etiqueta("¿Y EL AIRE?", { en: "aire" }) })]);
L("L18",
  ["cabina", "medio", "empuje", undefined, (M) => ({ piezas: [actor('protagonista', { piel: 'stick', x: M.x(470), base: M.base, h: M.h(640), actua: "asombro .7 @w:respiracion", fin: "dióxido de carbono" }), cartel("cartel", { caja: M.suelo(190, 640, 700), texto: "DIÓXIDO DE CAR", principal: true, en: "dióxido de carbono" })], cumple: [{ que: "accion", en: "respiración" }, { que: "objeto", en: "dióxido de carbono" }] })]);
L("L19",
  ["modulo", "detalle", "corte", undefined, (M) => ({ piezas: [cartel("cartel", { caja: M.suelo(190, 640, 700), texto: "FILTROS", principal: true })], cumple: [{ que: "objeto", en: "filtros" }] })],
  ["modulo", "detalle", "color", "hidróxido de litio", (M) => ({ piezas: [cartel("cartel-2", { caja: M.suelo(190, 640, 700), texto: "HIDRÓXIDO DE L", principal: true })], cumple: [{ que: "objeto", en: "hidróxido de litio" }] })]);
L("L20",
  ["modulo", "medio", "objeto", undefined, (M) => ({ piezas: [cartel("cartel", { caja: M.suelo(190, 640, 700), texto: "MÓDULO LUNAR", principal: true, fin: "alcanzaban" }), actor('protagonista', { piel: 'stick', x: M.x(470), base: M.base, h: M.h(640), actua: "asombro .7 @w:alcanzaban", en: "alcanzaban", fin: "tres" })], cumple: [{ que: "objeto", en: "módulo lunar" }, { que: "accion", en: "alcanzaban" }, { que: "numero", en: "tres" }] })]);
L("L21",
  ["cabina", "detalle", "corte", undefined, (M) => ({ piezas: [cartel("cartel", { caja: M.suelo(190, 640, 700), texto: "NAVE PRINCIPAL", principal: true, fin: "servían" }), actor('protagonista', { piel: 'stick', x: M.x(470), base: M.base, h: M.h(640), actua: "asombro .7 @w:servian", en: "servían" })], cumple: [{ que: "objeto", en: "nave principal" }, { que: "accion", en: "servían" }] })]);
L("L22",
  ["control", "aereo", "barrido", undefined, (M) => ({ piezas: [actor('protagonista', { piel: 'stick', x: M.x(470), base: M.base, h: M.h(380), actua: "curiosidad .7 @w:houston", fin: "método" }), cartel("cartel", { caja: M.suelo(190, 640, 700), texto: "MÉTODO", principal: true, en: "método" })], cumple: [{ que: "lugar", en: "Houston" }, { que: "objeto", en: "método" }] })],
  ["control", "detalle", "corte", "a bordo", (M) => ({ piezas: [cartel("cartel-2", { caja: M.suelo(190, 640, 700), texto: "A BORDO", principal: true })], cumple: [{ que: "objeto", en: "a bordo" }] })]);
L("L23",
  ["modulo", "detalle", "objeto", undefined, (M) => ({ piezas: [sello("sello", { caja: M.suelo(50, 720, 470), texto: "ARMADO", principal: true, fin: "alcanzó" }), actor('protagonista', { piel: 'stick', x: M.x(470), base: M.base, h: M.h(640), actua: "alivio .7 @w:alcanzo", en: "alcanzó" })], cumple: [{ que: "objeto", en: "aparato" }, { que: "accion", en: "alcanzó" }] })]);
L("L24",
  ["espacio-tierra", "medio", "empuje", undefined, (M) => ({ piezas: [cartel("cartel", { caja: M.suelo(190, 640, 700), texto: "PARTE DAÑADA", principal: true })], cumple: [{ que: "objeto", en: "parte dañada" }] })],
  ["espacio-tierra", "detalle", "corte", "panel entero", (M) => ({ piezas: [cartel("cartel-2", { caja: M.suelo(190, 640, 700), texto: "PANEL ENTERO", principal: true })], cumple: [{ que: "objeto", en: "panel entero" }] })]);
L("L25",
  ["espacio-tierra", "detalle", "color", undefined, (M) => ({ piezas: [cartel("cartel", { caja: M.suelo(190, 640, 700), texto: "MÓDULO LUNAR", principal: true })], cumple: [{ que: "objeto", en: "módulo lunar" }] })],
  ["espacio-tierra", "primer-plano", "objeto", "una hora", (M) => ({ piezas: [contador("contador", { caja: M.caja(110, 760, 720, 640), de: 0, a: 60, odometro: true })], cumple: [{ que: "numero", en: "una hora" }] })]);
L("L26",
  ["mar", "primer-plano", "corte", undefined, (M) => ({ piezas: [calendario("calendario", { caja: M.suelo(220, 600, 640), dia: "17", mes: "DIECISIE", fin: "cayeron" }), actor('protagonista', { piel: 'stick', x: M.x(470), base: M.base, h: M.h(640), actua: "alivio .7 @w:cayeron", en: "cayeron" })], cumple: [{ que: "fecha", en: "diecisiete de abril" }, { que: "accion", en: "cayeron" }, { que: "lugar", en: "Pacífico" }] })]);
L("L27",
  ["mar", "detalle", "barrido", undefined, (M) => ({ piezas: [cartel("cartel", { caja: M.suelo(190, 640, 700), texto: "HELICÓPTERO", principal: true })], cumple: [{ que: "objeto", en: "helicóptero" }] })],
  ["mar", "detalle", "corte", "Iwo Jima", (M) => ({ piezas: [cartel("cartel-2", { caja: M.suelo(190, 640, 700), texto: "IWO", principal: true })], cumple: [{ que: "objeto", en: "Iwo Jima" }] })]);
L("L28",
  ["cabina", "primer-plano", "objeto", undefined, (M) => ({ piezas: [contador("contador", { caja: M.caja(130, 760, 640, 640), a: 6 })], cumple: [{ que: "numero", en: "seis días" }] })]);
L("L29",
  ["cabina", "detalle", "empuje", undefined, (M) => ({ piezas: [cartel("cartel", { caja: M.suelo(190, 640, 700), texto: "HORAS", principal: true })], cumple: [{ que: "objeto", en: "horas" }] })],
  ["cabina", "detalle", "corte", "agua", (M) => ({ piezas: [cartel("cartel-2", { caja: M.suelo(190, 640, 700), texto: "AGUA", principal: true, fin: "aire" })], cumple: [{ que: "objeto", en: "agua" }, { que: "objeto", en: "aire" }] })]);
L("L30",
  ["mar", "primer-plano", "color", undefined, (M) => ({ piezas: [contador("contador", { caja: M.caja(130, 760, 640, 640), a: 3, fin: "volvieron" }), actor('protagonista', { piel: 'stick', x: M.x(470), base: M.base, h: M.h(680), actua: "alivio .7 @w:volvieron", en: "volvieron" })], cumple: [{ que: "numero", en: "Tres" }, { que: "sujeto", en: "volvieron" }] })]);
L("L31",
  ["cabina", "detalle", "objeto", undefined, (M) => ({ piezas: [cartel("cartel", { caja: M.suelo(190, 640, 700), texto: "NAVE", principal: true })], cumple: [{ que: "sujeto", en: "sabes" }] })]);
export default { piel: "stick", fx: { grain: 0.07, tint: true, vignette: 0.26 }, mundo: { v: 7 }, lugares: LUG, planos };
