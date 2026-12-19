// plano.js (tanda 6 · T1) — vocabulario de plano del motor v6: tipo (general | dato | monumental | sin-heroe), vista del escenario, cámara por tipo,
// escala y caja del héroe, y TODAS las reglas del contrato como errores con nombre `[v6/<regla>]` (se lanzan al arrancar: un plano mal declarado no renderiza).
// Lo llama main.js (`planificar`) solo si mundo.v === 6; v5 y el camino viejo no pasan por aquí.
//   pantalla = (mundo − cam)·z + (540, 960). Héroe y dato se declaran en mundo; las cajas salen en px de pantalla (1080×1920).
import { captionBox, overlapArea, UI_ZONES } from './caption-zone.js';

export const TIPOS = ['general', 'dato', 'monumental', 'sin-heroe'];
export const VISTAS = ['frontal', 'cenital', 'aerea', 'detalle'];   // «detalle» (macro del objeto) no estaba en la lista de §2.1 pero sí en §2.2 y en la muestra de Mañana: se admite como cuarta vista, solo con sin-heroe
export const ENTRAS = ['sube', 'cae', 'crece', 'sella', 'funde'];
export const CORTES = ['ancla', 'color'];
export const ESCALA_HEROE = { general: 1, dato: 0.7, monumental: 0.28, 'sin-heroe': 1 };   // sin-heroe: el héroe sigue en su sitio pero con alfa 0
const FRAME = 1080 * 1920, CROP_A = 1080 * 1440, CROP_H = 1440;
// Y de pantalla donde se centra el dato según la zona del subtítulo. El plan decía 820 para cap:'bottom', pero con 892 px de alto eso ocupa y 374–1266 y la caja del
// subtítulo inferior empieza en 1199 (solape de 67 px: la propia regla «dato fuera del subtítulo» fallaría). 700 → y 254–1146, libre de subtítulo y de UI. (desviación anotada en NOTA-VISUAL-T6)
const Y_DATO = { top: 1020, bottom: 700 };
const err = (cod, msg) => { throw new Error(`[v6/${cod}] ${msg}`); };
const area = (b) => (b ? Math.max(0, b.w) * Math.max(0, b.h) : 0);
const lum = (hex) => { const n = parseInt(hex.slice(1), 16); return (0.2126 * (n >> 16 & 255) + 0.7152 * (n >> 8 & 255) + 0.0722 * (n & 255)) / 255; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Valida y completa cada plano de PL (muta): tipo, vista, cam, push, h6 (ancla/escala/vis del héroe), hero (caja), kwPose.
 *  dataBoxDe(p): función de main.js (caja del dato en pantalla con el empuje máximo). */
export function planificar(PL, G, E, dataBoxDe) {
  const M = E.mundo, esc = M.escenarios, n = PL.length, portadaT = G.portada_t;
  if (!M.suelo || !M.heroe) err('mundo', 'mundo.v 6 exige mundo.suelo y mundo.heroe');
  if (!esc || !Object.keys(esc).length) err('escenario', 'mundo.escenarios vacío');
  const hH0 = M.heroe.h ?? 692 * M.heroe.s;
  let nGrande = 0, ultimoCorte = -9, repeticiones = 0;
  PL.forEach((p, i) => {
    const id = p.id, prev = i ? PL[i - 1] : null, l = G.lines[i];
    p.tipo = p.tipo || 'general'; if (!TIPOS.includes(p.tipo)) err('tipo', `${id}: tipo «${p.tipo}» no existe (${TIPOS.join(' | ')})`);
    const e = esc[p.escenario]; if (!e) err('escenario', `${id}: escenario «${p.escenario}» no declarado (declarados: ${Object.keys(esc).join(', ')})`);
    p.vista = e.vista || 'frontal'; if (!VISTAS.includes(p.vista)) err('vista', `${id}: vista «${p.vista}» no existe (${VISTAS.join(' | ')})`);
    if (p.vista !== 'frontal' && p.tipo !== 'sin-heroe') err('vista', `${id}: un escenario de vista ${p.vista} solo admite planos sin-heroe (es ${p.tipo})`);
    if (!(p.tono || e.tono)?.dom) err('tono', `${id}: falta tono {dom, acento, clave} en el plano o en su escenario`);
    p.tonoEf = { ...e.tono, ...(p.tono || {}) };
    if (p.entra && !ENTRAS.includes(p.entra)) err('entra', `${id}: entra «${p.entra}» no existe (${ENTRAS.join(' | ')})`);
    // ---- escala monumental / sin héroe: tope y lugares prohibidos ----
    if (p.tipo === 'monumental' || p.tipo === 'sin-heroe') {
      if (++nGrande > 3) err('monumental4', `${id}: más de 3 planos monumental/sin-heroe en el video (tope 3; cenital y aérea cuentan)`);
      if (i === 0 || i === n - 1) err('l01', `${id}: ${p.tipo} no puede ir en la primera ni en la última frase`);
      if (portadaT != null && portadaT >= p.at && portadaT < p.end) err('portada', `${id}: ${p.tipo} contiene portada_t (${portadaT} s): la portada necesita héroe`);
    }
    if (prev && p.cap === prev.cap && ++repeticiones > 1) err('alterna', `${id}: segunda repetición de zona «${p.cap}» (${prev.id} y ${id}): el subtítulo alterna arriba/abajo en cada frase, con UNA sola repetición permitida (la que alinea el último plano con el primero, como Sullivan v5 L14→L15)`);   // 6d: fundido de 0,28 s alternando zona
    // ---- cortes: obligatorios si cambia el escenario, prohibidos si no, separados y nunca antes de arrancar ----
    const cambio = !!prev && prev.escenario !== p.escenario;
    if (cambio && !p.corte) err('sincorte', `${id}: cambia de escenario (${prev.escenario} → ${p.escenario}) sin declarar corte ('ancla' | 'color')`);
    if (!cambio && p.corte) err('corte-sobra', `${id}: declara corte «${p.corte}» sin cambiar de escenario`);
    if (p.corte) {
      if (!CORTES.includes(p.corte)) err('corte', `${id}: corte «${p.corte}» no existe (${CORTES.join(' | ')})`);
      if (i - ultimoCorte < 2) err('seguidos', `${id}: corte pegado al de ${PL[ultimoCorte].id} (debe haber al menos 1 frase sin corte entre dos cortes)`); ultimoCorte = i;
      if (p.corte === 'color') {   // guarda anti-destello: el color de relleno (dom del escenario nuevo) no puede alejarse de la luminancia media de los dos planos en más de 0,25
        const a = lum(prev.tonoEf.dom), b = lum(p.tonoEf.dom), dif = Math.abs(b - (a + b) / 2);
        if (dif > 0.25) err('antidestello', `${id}: corte de color con luminancia ${b.toFixed(2)} contra ${a.toFixed(2)} (diferencia ${dif.toFixed(2)} > 0,25 de la media): destello`);
      }
    }
    // ---- cámara, héroe y dato por tipo (§2.2) ----
    const z0 = p.zoom ?? 1, Gs = p.cap === 'top' ? 1400 : 1170, sc = ESCALA_HEROE[p.tipo], hW = hH0 * sc;
    let hx, hy = p.heroe?.y ?? M.suelo;
    if (p.tipo === 'general') {
      if (z0 < 0.96 || z0 > 1.08) err('zoom', `${id}: zoom ${z0} fuera de 0,96–1,08`);
      hx = p.heroe?.x ?? M.heroe.x; p.cam = [p.camX ?? hx + 210 / z0, M.suelo - (Gs - 960) / z0, z0];   // héroe a un tercio, como v5
    } else {
      const dw = p.datoW; if (!dw) err('datoW', `${id}: un plano ${p.tipo} exige datoW {x,y,w,h} en coordenadas del mundo`);
      const z = Math.min(p.tipo === 'dato' ? 1.6 : 9, 0.62 * CROP_H / dw.h);   // monumental: el plan decía 0,66 pero 950 px de alto solapan 20 px el subtítulo superior (y 245–565): 0,62 → 893 px (≥ 864) cabe entre subtítulo y UI (desviación anotada en NOTA-VISUAL-T6)
      if (z < 0.5 || z > 2.4) err('zoom', `${id}: el datoW (alto ${dw.h}) obliga a zoom ${z.toFixed(2)} fuera de 0,5–2,4`);
      p.cam = [dw.x + dw.w / 2 - 60 / z, dw.y + dw.h / 2 - (Y_DATO[p.cap] - 960) / z, z];   // el centro del dato cae en pantalla x=600, y=Y_DATO
      hx = p.heroe?.x ?? p.cam[0] - 340 / z;                                                  // héroe en pantalla x=200
    }
    p.push = p.push ?? (i === 0 || i === n - 1 ? 0 : (l.payoff || l.premio === 3) ? 0.035 : l.premio === 2 ? 0.02 : 0.012);   // 6e: un plano puede declarar su `push` (un dato monumental/sin-héroe con empuje de payoff 0,035 mide 924 px y toca el subtítulo superior)
    p.h6 = p.tipo === 'sin-heroe' ? { ...prev.h6, vis: 0 } : { x: hx, y: hy, sc, vis: 1 };   // sin-heroe nunca es el primero (l01 ya lo impidió)
    // 6d: ya no hay kwPose en v6 (6a cambiaba la pose al entrar el plano cuando cambiaba el ancla del héroe): la acción cae SIEMPRE en la palabra clave
    if (p.tipo === 'sin-heroe') p.hero = null;
    else {
      const cw = p.cajaH?.w ?? 0.38, ch = p.cajaH?.h ?? 1.2;   // 1,2·h cubre los brazos levantados; el tumbado declara cajaH
      const caja = (zz) => { const xs = (hx - p.cam[0]) * zz + 540, ys = (hy - p.cam[1]) * zz + 960; return [xs - cw * hW * zz, ys - ch * hW * zz, xs + cw * hW * zz, ys + 12]; };
      const c1 = caja(p.cam[2]), c2 = caja(p.cam[2] * (1 + p.push)), x0 = Math.min(c1[0], c2[0]), y0 = Math.min(c1[1], c2[1]), x1 = Math.max(c1[2], c2[2]), y1 = Math.max(c1[3], c2[3]);
      p.hero = { x: Math.round(x0), y: Math.round(y0), w: Math.round(x1 - x0), h: Math.round(y1 - y0) };
      if (overlapArea(p.hero, captionBox(p.cap, 2)) > 0) err('subtitulo-heroe', `${id}: la caja del héroe ${JSON.stringify(p.hero)} toca el subtítulo (${p.cap})`);
    }
    // ---- reglas del dato ----
    const d = dataBoxDe(p); if (!d) err('dato', `${id}: sin dato visible (hilo.pos o datoW)`);
    p.dataBox = d;
    if (overlapArea(d, captionBox(p.cap, 2)) > 0) err('subtitulo-dato', `${id}: el dato ${JSON.stringify(d)} toca el subtítulo (${p.cap})`);
    if (p.hero && overlapArea(d, p.hero) > 0.15 * area(d)) err('dato-heroe', `${id}: el dato ${JSON.stringify(d)} se mete más de un 15 % (${Math.round(100 * overlapArea(d, p.hero) / area(d))} %) en el héroe ${JSON.stringify(p.hero)}`);
    for (const u of UI_ZONES) if (overlapArea(d, u) > 0 || (p.hero && overlapArea(p.hero, u) > 0)) err('ui', `${id}: héroe ${JSON.stringify(p.hero)} o dato ${JSON.stringify(d)} tocan la zona de UI ${u.id}`);
    if (p.tipo === 'general' && !M.compat5 && area(d) < 0.08 * FRAME) err('dato8', `${id}: el dato ocupa ${(100 * area(d) / FRAME).toFixed(1)} % del cuadro (plano general: mín 8 %); declara datoW o agranda el hilo`);   // compat5: solo el módulo de prueba «v5 con v:6» relaja esta regla
    if (p.datoW) {
      const z = p.cam[2], bw = { x: (p.datoW.x - p.cam[0]) * z + 540, y: (p.datoW.y - p.cam[1]) * z + 960, w: p.datoW.w * z, h: p.datoW.h * z };
      const enRecorte = overlapArea(bw, { x: 0, y: 240, w: 1080, h: CROP_H });
      if (p.tipo === 'dato' && enRecorte < 0.25 * CROP_A) err('dato25', `${id}: el dato ocupa ${(100 * enRecorte / CROP_A).toFixed(1)} % del recorte 3:4 (plano dato: mín 25 %); ensancha su datoW`);
      if (p.tipo === 'monumental' && bw.h < 0.6 * CROP_H) err('monumental-escala', `${id}: el dato mide ${Math.round(bw.h)} px de alto (monumental: mín ${0.6 * CROP_H})`);
      if (p.tipo === 'sin-heroe' && bw.h < 0.3 * CROP_H) err('sinheroe-escala', `${id}: el dato mide ${Math.round(bw.h)} px de alto (sin-heroe: mín ${0.3 * CROP_H})`);
    }
  });
  // ---- costura del bucle: el último plano debe ser el mismo mundo que el primero y el primero no puede llevar corte ----
  const a = PL[0], b = PL[n - 1];
  if (a.cap !== PL[n - 1].cap) err('costura-cap', `${PL[n - 1].id}: la última frase usa el subtítulo «${PL[n - 1].cap}» y la primera «${a.cap}»: distinta zona = distinta cámara, el hilo y el mundo saltan en la costura del bucle`);
  if (a.corte) err('costura', `${a.id}: el primer plano no puede llevar corte`);
  if (a.escenario !== b.escenario || a.tipo !== b.tipo) err('costura', `${b.id}: el último plano (${b.escenario}/${b.tipo}) debe ser el mismo escenario y tipo que ${a.id} (${a.escenario}/${a.tipo})`);
  return { planos: n, grandes: nGrande, cortes: PL.filter((p) => p.corte).map((p) => `${p.id}:${p.corte}`) };
}
