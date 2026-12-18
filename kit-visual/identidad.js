// identidad.js — CONTRATO DE IDENTIDAD POR FORMATO + registro de dibujo + veto de coherencia (pachopower, tanda 4).
//
// Por qué existe: el 2026-12-18 el video 2 (fuego griego) salió «Stick Story» con personajes ilustrados vestidos
// y nadie lo cazó. La regla estaba escrita («la gente siempre tinta negra; el color vive en el cuarto»), pero no
// había puerta. Esto la vuelve código: lo que no pasa este veto no llega a Pablo.
//
// Tres capas, todas deterministas:
//   1. REGISTRO: cada piel del kit (heroeStick, heroeInsideOut) abre un bloque al dibujarse; el registro anota los
//      colores de cada fill/stroke, los sprites y TODOS los textos del fotograma (fuente, color, caja en pantalla).
//      Un personaje dibujado a mano NO abre bloque: el veto lo ve como «héroe sin piel del kit».
//   2. MÁSCARA POR DIFERENCIA: el mismo fotograma con y sin los héroes del kit (OCULTAR.heroe). Lo que cambia es
//      exactamente el héroe; cada píxel de esa máscara tiene que explicarse como mezcla de la paleta de su piel
//      con el fondo real. Ropa, piel humana o relleno de color en un Stick no se explican → FAIL.
//   3. VETO (checkIdentidad): formato declarado = piel renderizada, paleta cerrada, mundo claro/oscuro declarado y
//      legible, firma de subtítulo, texto dentro de márgenes seguros, tercio inferior vivo y plantilla de frame 0.
//
// Uso en un main.js del motor (2 líneas):  import { instrumentarOP } from './core/identidad.js';
//                                          instrumentarOP(OP, draw, cv);      → OP.identidad(t) para el veto
// Runner: node kit-visual/check-identidad.mjs (abre la página, muestrea, aplica el veto, escribe identidad.json).
import { UI_ZONES, CAP_ZONES } from './caption-zone.js';

// =============================================================================================
// 1 · CONTRATO (datos: lo que el veto exige, en un solo lugar)
// =============================================================================================
export const TINTA = '#1C1C22';                       // P.ink de kit-stick.js (producción)
export const TINTAS = ['#1C1C22', '#1A1A1E', '#1B2230'];   // tintas del canal: kit Stick, lib.js, kit Inside Out
export const CONTRATO = {
  version: 'identidad-v1-2026-12-18',
  formatos: {
    stick: {
      piel: 'stick',
      regla: 'el Stick del CANAL = person() de kit-stick.js (video 3): cabeza de tinta, ojos y boca blancos, trazo negro uniforme; el color vive en el mundo, los props y el dato',
      // paleta CERRADA del héroe (y de cualquier persona del video): tinta (P.ink de kit.js y C.ink de lib.js) y la cara blanca
      paleta: { tinta: '#1C1C22', tinta2: '#1A1A1E', cara: '#FFFFFF' },
      maxNoExplicado: 0.04,      // ≤ 4 % de los píxeles del héroe fuera de la paleta (bordes con antialias incluidos)
      maxBlanco: 0.12,           // la cara es MÍNIMA: más blanco que esto = cabeza blanca (el Stick rechazado) o cara grande
      oclusionMax: 0.12,         // ≤ 12 % del palito tapado por algo dibujado encima (más = ropa o disfraz sobre la tinta)
      separacionMin: 24,         // la tinta se lee por SILUETA: distancia RGB (L1) tinta↔fondo ≥ 24 (video 3 real: mínimo 33, mediana ~60)
      accesorios: [],            // ninguno aprobado EN GENERAL: los aprobados por tema están en CONTRATO.accesoriosPorTema
    },
    insideOut: {
      piel: 'insideOut',
      regla: 'piel rayos X fija: traje azul noche, huesos cian, cabeza y manos piel; paleta cerrada',
      // colores de figura.js + lib.js de PRODUCCIÓN (C.skin #E8B89A, C.hair #3B2A20, C.mouth #6B2A2A, C.ink #1A1A1E)
      paleta: { traje: '#17305A', trajeSombra: '#0F2142', hueso: '#7FE3F5', zapato: '#26304A', corbata: '#E5485C', piel: '#E8B89A',
        pielSombra: '#D49C7E', pelo: '#3B2A20', blanco: '#FFFFFF', iris: '#5B3A24', pupila: '#111111', tinta: '#1A1A1E', boca: '#6B2A2A', sombra: '#14100C', luz: '#BFE3FF', rosa: '#E57A8A' },
      maxNoExplicado: 0.10,      // la piel Inside Out tiene degradés y luz de borde: más tolerancia, misma lógica
      minRayosX: 0.25,           // ≥ 25 % del héroe en traje azul noche + huesos cian (si no, no es la piel del canal)
    },
  },
  // Map Shorts / Paper Atlas: sin héroe obligatorio; mandan el mundo, los textos y el frame 0 (gancho + dato)
  // Paper Atlas y Map Shorts: APROBADOS pero no predeterminados (solo si el tema lo pide). No exigen piel de héroe:
  // mandan su propia identidad (mapa: etiquetas con veto, título dentro de márgenes; papel/pergamino del kit Paper Atlas).
  formatosSinHeroe: {
    mapShorts: { piel: null, regla: 'el mapa es el protagonista: etiquetas con veto, título dentro de márgenes' },
    paperAtlas: { piel: null, regla: 'papel recortado y pergamino del kit Paper Atlas; mapa u objeto como protagonista' },
  },
  // ACCESORIOS aprobados por Pablo SOLO para un tema (fuera de ese tema siguen vetados). La escena declara `tema`
  // (o el video entero, decl.tema). Pablo 18-dic: casco burbuja aprobado solo en escenas de espacio, en las dos pieles.
  // ÓRGANOS (Pablo, veredicto fase 3): en Stick van SIEMPRE dentro de la lupa que sale del palito; en Inside Out el órgano
  // va directo como protagonista cuando la escena es del órgano, y con lupa cuando la escena es del héroe (persona).
  organos: { stick: 'lupa', insideOut: { protagonistaCuerpo: 'directo', protagonistaPersona: 'lupa' } },
  accesoriosPorTema: {
    'casco-burbuja': { temas: ['espacio'], formatos: ['stick', 'insideOut'], aprobado: 'Pablo 2026-12-18 (veredicto fase 2)' },
  },
  // secundarios: misma piel, varía solo la escala y UN rasgo (tinta en Stick, pelo en Inside Out) — aprobados por Pablo 18-dic
  rasgosAprobados: ['pelo', 'barba', 'moño'],
  aliasFormato: { mapa: 'mapShorts', 'map-shorts': 'mapShorts', 'paper-atlas': 'paperAtlas', 'inside-out': 'insideOut', 'stick-story': 'stick' },
  descartados: ['deepDive', 'nightFile', 'tallTale3D', 'stickman', 'kazChart'],
  // PROTAGONISTA por escena (lo pide el tema): solo una PERSONA exige la piel de su formato (palito de tinta en Stick,
  // rayos X en Inside Out). Animal, cuerpo/órgano u objeto son piezas de catálogo del estilo; mapa es de Map Shorts/Atlas.
  protagonistas: {
    stick: ['persona', 'animal', 'objeto'],
    insideOut: ['persona', 'animal', 'cuerpo', 'objeto'],
    paperAtlas: ['mapa', 'objeto', 'animal', 'persona'],
    mapShorts: ['mapa'],
  },
  mundo: {
    // claro/oscuro se DECLARA por escena. Se mide la MEDIANA de la luminancia relativa del fotograma (sRGB → lineal).
    claroMin: 0.25, oscuroMax: 0.12,
    // (la legibilidad de la tinta se mide por SEPARACIÓN de color con su fondo: ver formatos.stick.separacionMin.
    //  Un 3:1 de luminancia reprobaba al propio video 3, que es noche cerrada y se lee por silueta.)
    transicionMax: 3,          // un paso claro↔oscuro (p. ej. del globo de noche al país de día) se declara «transicion», ≤ 3 s
  },
  subtitulo: {
    // FIRMA BASE (común a los 5 estilos que rota el canal; ver PLAN-TANDA4 para la propuesta de firma única):
    //  Inter 900 (Anton solo en gancho/payoff gigante de ronald-caja), relleno blanco o dorado, contorno tinta,
    //  zona top/bottom de caption-zone.js, ancho ≤ 800, una sola capa de texto por fotograma.
    fuentes: ['Inter'], fuentesAcento: ['Anton'], pesoMin: 800,
    rellenos: ['#FFFFFF', '#FFD43B', '#1C1C22', '#1A1A1E'], acentosRotacion: ['#4FD1E8'], contornos: ['#1A1A1E', '#1C1C22', '#1B2230'], sizeMin: 60,   // 60 = 65 % × 92: el pop-in de captions.js arranca cada bloque al 65 % y el ajuste de ancho lo achica otro poco
    // (video 3, marcador de producción: blanco con contorno C.ink de 30 px; la palabra clave en TINTA sobre caja amarilla,
    //  sin contorno. Mayúsculas o minúsculas de oración: la firma no depende de la caja de las letras.)
    zonas: [CAP_ZONES.top.cy, CAP_ZONES.bottom.cy], toleranciaZona: 200,
    // modo 'base' = FAIL si rompe la firma común (lo que hoy ya cumplen los 5 estilos); 'unica' = propuesta para
    // Pablo: además FAIL si el acento no es dorado (prohíbe la alternancia cian del versus). Por defecto 'base'.
    modo: 'base',
  },
  margenes: { x0: 40, x1: 1040, y0: 0, y1: 1920 },
  tercioInferior: { y0: 1280, y1: 1540, coberturaMin: 0.25, movimientoMin: 6, maxVacio: 0.5 },
  frame0: { altoHeroeMin: 0.28, sizeMin: 96, areaPiezaMin: 0.03 },   // héroe ≥ 28 % del alto, gancho ≥ 96 px; protagonista pieza ≥ 3 % del cuadro (para el dedo)
  // ACCIÓN (integración): la pieza protagonista se mide por píxeles (con − sin pieza); el subtítulo no puede tapar más de esto
  accion: { bajoSubtituloMax: 0.15 },
};

// =============================================================================================
// 2 · REGISTRO de dibujo
// =============================================================================================
export const REG = { activo: false, frame: null };
export const OCULTAR = { heroe: false, pieza: false, subtitulo: false };   // pieza/subtitulo: silencian el dibujo dentro de esos bloques (máscara del protagonista sin texto encima)   // pieza: silencia el dibujo dentro de los bloques «pieza» (máscara del protagonista)
/** prueba de oclusión (Stick): el héroe se pinta en magenta (tinta de prueba) y, con `diferir`, se pinta al FINAL del
 *  fotograma. Si en su lugar normal se ve mucho menos magenta que al final, algo se dibujó encima (ropa, disfraz). */
export const PRUEBA = { magenta: false, diferir: false, diferidos: [] };
const pila = [];
const MARCA = Symbol('identidad');
function colorDe(st) {
  if (typeof st !== 'string') return 'degradado';
  const m = st.match(/^#([0-9a-f]{6})$/i); if (m) return '#' + m[1].toUpperCase();
  const r = st.match(/^rgba?\(([^)]+)\)$/i); if (r) { const [R, G, B, A = 1] = r[1].split(',').map((x) => parseFloat(x)); return A < 0.999 ? `rgba(${R},${G},${B},${+A.toFixed(2)})` : '#' + [R, G, B].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase(); }
  return st;
}
/** envuelve los métodos de dibujo de un contexto 2D (una vez). Sin registro activo, el costo es una comparación. */
export function activarRegistro(g) {
  if (!g || g[MARCA]) return; g[MARCA] = true;
  const envolver = (nombre, anotar) => { const orig = g[nombre].bind(g); g[nombre] = function (...a) { if (REG.activo && REG.frame) anotar(a); return orig(...a); }; };
  const nota = (tipo, estilo) => { const b = pila[pila.length - 1]; if (!b) return; const c = colorDe(estilo); b.colores[c] = (b.colores[c] || 0) + 1; b[tipo] = (b[tipo] || 0) + 1; };
  // prueba de oclusión: con PRUEBA.magenta, la TINTA que dibuja un héroe del kit sale magenta (sin tocar kit-stick.js)
  const enHeroe = () => pila.some((b) => b.tipo === 'heroe');
  const magenta = (prop, orig) => function (...a) {
    if (!(PRUEBA.magenta && enHeroe() && TINTAS.includes(colorDe(g[prop])))) return orig(...a);
    const prev = g[prop]; g[prop] = '#FF00FF'; try { return orig(...a); } finally { g[prop] = prev; }
  };
  for (const [nombre, prop] of [['fill', 'fillStyle'], ['fillRect', 'fillStyle'], ['stroke', 'strokeStyle']]) g[nombre] = magenta(prop, g[nombre].bind(g));
  envolver('fill', () => nota('fills', g.fillStyle));
  envolver('fillRect', () => nota('fills', g.fillStyle));
  envolver('stroke', () => nota('strokes', g.strokeStyle));
  envolver('drawImage', () => { const b = pila[pila.length - 1]; if (b) b.sprites = (b.sprites || 0) + 1; });
  // máscara del PROTAGONISTA (pieza): con OCULTAR.pieza no se dibuja nada dentro de un bloque «pieza» (para medir dónde va la acción)
  const en = (tipo) => pila.some((b) => b.tipo === tipo);
  for (const nombre of ['fill', 'fillRect', 'stroke', 'drawImage', 'fillText', 'strokeText']) { const orig = g[nombre]; g[nombre] = function (...a) { if (REG.activo && ((OCULTAR.pieza && en('pieza')) || (OCULTAR.subtitulo && en('subtitulo')))) return; return orig.apply(this, a); }; }
  const texto = (relleno) => (a) => {
    const [txt, x, y] = a, m = g.measureText(String(txt)), T = g.getTransform(), k = 1 / (REG.escala || 1);
    const al = g.textAlign, dx = al === 'center' ? -m.width / 2 : al === 'right' || al === 'end' ? -m.width : 0;
    const asc = m.actualBoundingBoxAscent || 0, desc = m.actualBoundingBoxDescent || 0;
    const pts = [[x + dx, y - asc], [x + dx + m.width, y - asc], [x + dx, y + desc], [x + dx + m.width, y + desc]].map(([px, py]) => [(T.a * px + T.c * py + T.e) * k, (T.b * px + T.d * py + T.f) * k]);
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const fm = g.font.match(/(\d+)\s+([\d.]+)px\s+(.+)$/) || g.font.match(/()([\d.]+)px\s+(.+)$/) || [];
    const b = pila[pila.length - 1];
    REG.frame.textos.push({ txt: String(txt), relleno, estilo: colorDe(relleno ? g.fillStyle : g.strokeStyle), ancho: relleno ? null : g.lineWidth * Math.hypot(T.a, T.b) * k,
      peso: +(fm[1] || 400), size: +(fm[2] || 0) * Math.hypot(T.a, T.b) * k, familia: (fm[3] || '').split(',')[0].replace(/['"]/g, '').trim(),
      caja: { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }, capa: b?.tipo || 'libre', alfa: g.globalAlpha });
  };
  envolver('fillText', texto(true)); envolver('strokeText', texto(false));
}
export function nuevoFotograma(t) { REG.frame = { t, heroes: [], textos: [], bloques: [] }; pila.length = 0; }
/** abre un bloque (heroe/subtitulo/etiqueta/prop). Devuelve el bloque o null si el registro está apagado. */
export function abrirBloque(tipo, meta = {}) { if (!REG.activo || !REG.frame) return null; const b = { tipo, ...meta, colores: {}, dentro: pila.map((x) => x.id).filter(Boolean) }; pila.push(b); return b; }
export function cerrarBloque(b, extra = {}) {
  if (!b) return; const i = pila.lastIndexOf(b); if (i >= 0) pila.splice(i, 1); Object.assign(b, extra);
  (b.tipo === 'heroe' ? REG.frame.heroes : REG.frame.bloques).push(b);
}
/** caja en pantalla del esqueleto (articulaciones + cabeza), para la máscara y el frame 0 */
export function cajaEsqueleto(J) {
  const pts = [J.hip, J.neck, J.head.c, ...J.arms.flatMap((a) => [a.sh, a.el, a.wr]), ...J.legs.flatMap((l) => [l.knee, l.ankle])], r = J.head.r * 1.25;
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return { x: Math.min(...xs) - r * 0.6, y: J.head.c[1] - r, w: Math.max(...xs) - Math.min(...xs) + r * 1.2, h: Math.max(...ys) - (J.head.c[1] - r) + r * 0.4 };
}

// =============================================================================================
// 3 · PÍXELES: máscara por diferencia (con − sin héroe), paleta explicada, mundo, tercio inferior
// =============================================================================================
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
export const lumRel = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
/** ¿el píxel p se explica como mezcla α·c + (1−α)·fondo de algún color c de la paleta? residuo en RGB */
function residuo(p, f, pal) {
  let best = 1e9;
  for (const c of pal) {
    const d0 = c[0] - f[0], d1 = c[1] - f[1], d2 = c[2] - f[2], dd = d0 * d0 + d1 * d1 + d2 * d2;
    let a = dd > 1 ? ((p[0] - f[0]) * d0 + (p[1] - f[1]) * d1 + (p[2] - f[2]) * d2) / dd : 1; a = a < 0 ? 0 : a > 1 ? 1 : a;
    const e0 = p[0] - (f[0] + a * d0), e1 = p[1] - (f[1] + a * d1), e2 = p[2] - (f[2] + a * d2), e = e0 * e0 + e1 * e1 + e2 * e2;
    if (e < best) best = e;
  }
  return Math.sqrt(best);
}
/** con, sin: RGBA del mismo fotograma con y sin héroes del kit. Devuelve estadística de la máscara. */
export function analizarHeroe(con, sin, W, H, formato, { paso = 2, umbral = 14, tolerancia = 30, excluir = [] } = {}) {
  // excluir: cajas en píxeles de props que el héroe SOSTIENE (pan, taza…): son props del catálogo, no piel
  const F = CONTRATO.formatos[formato]; if (!F) return { error: 'formato desconocido ' + formato };
  const pal = Object.values(F.paleta).map(hex);
  // un poco de luz/sombra sobre la paleta (shade ±25 %), porque las pieles usan sombra y brillo
  const palExt = pal.flatMap((c) => [c, c.map((v) => v * 0.78), c.map((v) => v + (255 - v) * 0.25)]);
  let n = 0, noExp = 0, rayosX = 0, tinta = 0, blanco = 0; const inkC = hex(TINTA), navy = hex('#17305A'), navy2 = hex('#0F2142'), cian = hex('#7FE3F5');
  const cerca = (p, c, d) => Math.abs(p[0] - c[0]) + Math.abs(p[1] - c[1]) + Math.abs(p[2] - c[2]) < d;
  for (let y = 0; y < H; y += paso) for (let x = 0; x < W; x += paso) {
    const i = (y * W + x) * 4, p = [con[i], con[i + 1], con[i + 2]], f = [sin[i], sin[i + 1], sin[i + 2]];
    if (Math.abs(p[0] - f[0]) + Math.abs(p[1] - f[1]) + Math.abs(p[2] - f[2]) < umbral) continue;
    if (excluir.length && excluir.some((b) => x >= b[0] && x < b[0] + b[2] && y >= b[1] && y < b[1] + b[3])) continue;
    n++;
    if (residuo(p, f, palExt) > tolerancia) noExp++;
    if (cerca(p, navy, 60) || cerca(p, navy2, 50) || cerca(p, cian, 70)) rayosX++;
    if (cerca(p, inkC, 70)) tinta++;
    if (p[0] > 225 && p[1] > 225 && p[2] > 225) blanco++;
  }
  return { pixeles: n * paso * paso, noExplicado: n ? +(noExp / n).toFixed(4) : 0, rayosX: n ? +(rayosX / n).toFixed(4) : 0, tinta: n ? +(tinta / n).toFixed(4) : 0, blanco: n ? +(blanco / n).toFixed(4) : 0 };
}
/** luminancia media del fotograma (mundo claro/oscuro) y contraste tinta↔fondo alrededor de una caja */
export function medirMundo(px, W, H, caja = null, excluir = []) {
  // MEDIANA de la luminancia: un halo, una luna o un cartel claro no vuelven «claro» un mundo de noche.
  // Se excluyen los textos (y su caja/pill, +48 px): el subtítulo no es el mundo.
  const k0 = W / 1080, ex = excluir.map((b) => [(b.x - 48) * k0, (b.y - 48) * k0, (b.x + b.w + 48) * k0, (b.y + b.h + 48) * k0]);
  const ls = []; for (let y = 0; y < H; y += 6) for (let x = 0; x < W; x += 6) { if (ex.some((e) => x >= e[0] && x < e[2] && y >= e[1] && y < e[3])) continue; const i = (y * W + x) * 4; ls.push(lumRel(px[i], px[i + 1], px[i + 2])); }
  ls.sort((a, b) => a - b); const out = { luminancia: +ls[ls.length >> 1].toFixed(4) };
  if (caja) {   // anillo de 24 px alrededor de la caja del héroe: el fondo contra el que se lee la tinta
    let a = 0, m = 0; const rs = [], k = W / 1080, r = 24 * k, x0 = caja.x * k, y0 = caja.y * k, x1 = (caja.x + caja.w) * k, y1 = (caja.y + caja.h) * k;
    for (let y = Math.max(0, y0 - r); y < Math.min(H, y1 + r); y += 3) for (let x = Math.max(0, x0 - r); x < Math.min(W, x1 + r); x += 3) {
      if (x >= x0 && x < x1 && y >= y0 && y < y1) continue; const i = (Math.floor(y) * W + Math.floor(x)) * 4; a += lumRel(px[i], px[i + 1], px[i + 2]); m++;
      const ti = hex(TINTA); rs.push(Math.abs(px[i] - ti[0]) + Math.abs(px[i + 1] - ti[1]) + Math.abs(px[i + 2] - ti[2]));
    }
    const lf = m ? a / m : 0, li = lumRel(...hex(TINTA)); out.fondoHeroe = +lf.toFixed(4); out.contrasteTinta = +((Math.max(lf, li) + 0.05) / (Math.min(lf, li) + 0.05)).toFixed(2);
    rs.sort((p, q) => p - q); out.separacion = rs.length ? rs[rs.length >> 1] : null;   // mediana de la distancia L1 tinta↔fondo del anillo
  }
  return out;
}
/** tercio inferior: COBERTURA = fracción del ancho (columnas de 40 px) donde hay objetos (bordes), detalle total y
 *  movimiento medio contra otro fotograma. Un suelo liso con dos piernas finas da ~10 % de cobertura: vacío. */
export function medirTercio(px, W, H, otro = null) {
  const T = CONTRATO.tercioInferior, k = W / 1080, y0 = Math.round(T.y0 * k), y1 = Math.round(T.y1 * k), col = Math.max(4, Math.round(40 * k));
  const L = (x, y) => { const i = (y * W + x) * 4; return 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]; };
  const bins = new Array(Math.ceil(W / col)).fill(0); let det = 0, n = 0, mov = 0;
  for (let y = y0 + 1; y < y1 - 1; y += 2) for (let x = 1; x < W - 1; x += 2) {
    const gx = L(x + 1, y) - L(x - 1, y), gy = L(x, y + 1) - L(x, y - 1); if (Math.hypot(gx, gy) > 24) { det++; bins[Math.floor(x / col)]++; } n++;
    if (otro) { const i = (y * W + x) * 4; mov += Math.abs(px[i] - otro[i]) + Math.abs(px[i + 1] - otro[i + 1]) + Math.abs(px[i + 2] - otro[i + 2]); }
  }
  const umbral = Math.max(3, Math.round((y1 - y0) / 2 * 0.06));   // ≥ 6 % de la altura de la franja con borde en esa columna
  return { cobertura: +(bins.filter((b) => b >= umbral).length / bins.length).toFixed(3), detalle: +(det / n).toFixed(4), movimiento: otro ? +(mov / n / 3).toFixed(3) : null };
}

// =============================================================================================
// 4 · OP.identidad(t): una muestra completa (registro + máscara + mundo + tercio). Para el runner.
// =============================================================================================
/** draw(t) dibuja el fotograma; cv = canvas. Devuelve la muestra SIN píxeles (JSON chico). */
export function instrumentarOP(OP, draw, cv) {
  const g = cv.getContext('2d', { willReadFrequently: true }); activarRegistro(g);
  OP.identidad = (t, { formato, tPrevio = null } = {}) => {
    if (formato && !CONTRATO.formatos[formato]) formato = null;
    const W = cv.width, H = cv.height; REG.escala = W / 1080;
    REG.activo = true; nuevoFotograma(t); OCULTAR.heroe = false; draw(t); const frame = REG.frame; REG.activo = false;
    const con = g.getImageData(0, 0, W, H).data.slice();
    OCULTAR.heroe = true; draw(t); OCULTAR.heroe = false; const sin = g.getImageData(0, 0, W, H).data.slice();
    let prev = null; if (tPrevio != null) { draw(tPrevio); prev = g.getImageData(0, 0, W, H).data.slice(); }
    let oclusion = null;
    if (frame.heroes.some((h) => h.piel === 'stick')) {
      REG.activo = true; PRUEBA.magenta = true; nuevoFotograma(t); draw(t); const a = contarMagenta(g.getImageData(0, 0, W, H).data);
      PRUEBA.diferir = true; PRUEBA.diferidos = []; nuevoFotograma(t); draw(t); for (const f of PRUEBA.diferidos) f(); PRUEBA.diferir = false; PRUEBA.diferidos = [];
      const b = contarMagenta(g.getImageData(0, 0, W, H).data); PRUEBA.magenta = false; REG.activo = false;
      oclusion = b ? +(1 - a / b).toFixed(4) : null;
    }
    let accion = null;
    if (frame.bloques.some((b) => b.tipo === 'pieza')) {   // dónde va la ACCIÓN: píxeles del protagonista (con − sin pieza)
      // las dos pasadas SIN subtítulo (si no, lo que el texto tapa no aparecería en la máscara): con pieza / sin pieza
      REG.activo = true; OCULTAR.subtitulo = true; nuevoFotograma(t); draw(t); const conP = g.getImageData(0, 0, W, H).data.slice();
      OCULTAR.pieza = true; nuevoFotograma(t); draw(t); OCULTAR.pieza = false; OCULTAR.subtitulo = false; REG.activo = false;
      accion = medirAccion(conP, g.getImageData(0, 0, W, H).data, W, H, agruparTextos(frame.textos).filter((x) => x.capa === 'subtitulo').map((x) => x.caja));
    }
    draw(t);
    const fmt = formato || frame.heroes[0]?.piel || 'stick';
    const caja = frame.heroes[0]?.caja || null;
    return { t, heroes: frame.heroes.map((h) => ({ piel: h.piel, accesorio: h.accesorio || null, cap: h.cap || null, rasgo: h.rasgo || null, caja: h.caja, colores: h.colores, sprites: h.sprites || 0 })),
      oclusion, piezas: frame.bloques.filter((b) => b.tipo === 'pieza').map((b) => ({ id: b.id, estilo: b.estilo || null })), accesorios: frame.bloques.filter((b) => b.tipo === 'accesorio').map((b) => b.id), organosSueltos: frame.bloques.filter((b) => /^cuerpo\./.test(b.id || '') && !(b.dentro || []).includes('efecto.lupa')).map((b) => b.id), accion, textos: agruparTextos(frame.textos), mascara: frame.heroes.length ? analizarHeroe(con, sin, W, H, fmt, { excluir: frame.bloques.filter((b) => b.tipo === 'prop' && b.cajaPx).map((b) => b.cajaPx) }) : { pixeles: 0, noExplicado: 0, rayosX: 0, tinta: 0 }, mundo: medirMundo(con, W, H, caja, frame.textos.map((x) => x.caja)), tercio: medirTercio(con, W, H, prev) };
  };
  return OP;
}
/** ACCIÓN del protagonista: área (fracción del cuadro), caja (coordenadas 1080) y cuánto de lo que se ve cae bajo el subtítulo */
export function medirAccion(con, sin, W, H, subs = [], paso = 3) {
  const k = W / 1080, cajas = subs.map((b) => [(b.x - 12) * k, (b.y - 12) * k, (b.x + b.w + 12) * k, (b.y + b.h + 12) * k]);
  let n = 0, bajo = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y += paso) for (let x = 0; x < W; x += paso) {
    const i = (y * W + x) * 4; if (Math.abs(con[i] - sin[i]) + Math.abs(con[i + 1] - sin[i + 1]) + Math.abs(con[i + 2] - sin[i + 2]) < 24) continue;
    n++; if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y;
    if (cajas.some((c) => x >= c[0] && x < c[2] && y >= c[1] && y < c[3])) bajo++;
  }
  const tot = (W / paso) * (H / paso);
  return n ? { area: +(n / tot).toFixed(4), caja: { x: Math.round(x0 / k), y: Math.round(y0 / k), w: Math.round((x1 - x0) / k), h: Math.round((y1 - y0) / k) }, bajoSubtitulo: +(bajo / n).toFixed(4) } : { area: 0, caja: null, bajoSubtitulo: 0 };
}
function contarMagenta(px) { let n = 0; for (let i = 0; i < px.length; i += 8) if (px[i] > 200 && px[i + 2] > 200 && px[i + 1] < 90) n++; return n; }
// un texto con contorno se dibuja 2–3 veces (stroke + fill): se agrupa por contenido y posición
function agruparTextos(ts) {
  const m = new Map();
  for (const t of ts) { const k = `${t.txt}|${Math.round(t.caja.x / 8)}|${Math.round(t.caja.y / 8)}`; const a = m.get(k) || { txt: t.txt, capa: t.capa, familia: t.familia, peso: t.peso, size: t.size, caja: t.caja, rellenos: [], contornos: [], alfa: t.alfa };
    if (t.relleno) a.rellenos.push(t.estilo); else a.contornos.push({ color: t.estilo, ancho: t.ancho }); a.alfa = Math.max(a.alfa, t.alfa); m.set(k, a); }
  return [...m.values()].filter((t) => t.alfa > 0.05 && t.txt.trim());
}

// =============================================================================================
// 5 · VETO de coherencia
// =============================================================================================
/** decl = {formato, subtitulo:{estilo, modo?}, frame0:{gancho, clave}, escenas:[{id,t0,t1,formato,piel,mundo,heroe:true}]}
 *  muestras = [OP.identidad(t)...] ordenadas por t (la primera en t=0). Devuelve {veredicto, fails, alertas, medidas}. */
export function checkIdentidad(decl, muestras, { contrato = CONTRATO } = {}) {
  const fails = [], alertas = [], F = (m) => fails.push(m), A = (m) => alertas.push(m), C = contrato;
  const peores = { noExplicado: 0, rayosXmin: 1 }, cuenta = { sinPiel: 0, sinPieza: 0, pielAjena: 0, tapado: 0, cabezaBlanca: 0, accesorio: 0, organo: 0, tapa: 0, mundo: 0, contraste: 0, tercioVacio: 0, firma: 0, margen: 0, capas: 0 };
  const fmt = C.aliasFormato?.[decl.formato] || decl.formato, FM = C.formatos[fmt] || C.formatosSinHeroe?.[fmt];
  if (C.descartados?.includes(fmt)) { F(`formato «${fmt}» DESCARTADO por Pablo`); return cerrar(); }
  if (!FM) { F(`formato «${fmt}» fuera del contrato (${Object.keys(C.formatos).join(', ')})`); return cerrar(); }
  const escenas = decl.escenas || [];
  if (!escenas.length) F('sin escenas declaradas (cada escena declara formato, piel y mundo): fail-closed');
  const protDe = (e) => e.protagonista || (e.heroe === false ? 'objeto' : FM.piel ? 'persona' : 'mapa');
  for (const e of escenas) {
    const pr = protDe(e);
    if (!(C.protagonistas[fmt] || []).includes(pr)) F(`escena ${e.id}: protagonista «${pr}» no es del formato ${fmt} (${(C.protagonistas[fmt] || []).join(', ')})`);
    if (e.formato && e.formato !== fmt) F(`escena ${e.id}: formato «${e.formato}» ≠ formato del video «${fmt}» (identidad constante: un video, un formato)`);
    if (e.piel && FM.piel && e.piel !== FM.piel) F(`escena ${e.id}: piel declarada «${e.piel}» ≠ piel del formato «${FM.piel}»`);
    if (!['claro', 'oscuro', 'transicion', 'libre'].includes(e.mundo)) F(`escena ${e.id}: mundo sin declarar (claro/oscuro)`);
    if (e.mundo === 'transicion' && e.t1 - e.t0 > C.mundo.transicionMax) F(`escena ${e.id}: «transicion» de ${(e.t1 - e.t0).toFixed(1)} s (máx. ${C.mundo.transicionMax} s): declarar claro u oscuro`);
  }
  const escenaDe = (t) => escenas.find((e) => t >= e.t0 && t < e.t1) || escenas[escenas.length - 1] || {};
  /** ¿accesorio aprobado aquí? general del formato, o aprobado por Pablo para el TEMA de esta escena */
  const accOK = (acc, e) => { if ((FM.accesorios || []).includes(acc)) return true; const r = C.accesoriosPorTema?.[acc]; return !!(r && r.formatos.includes(fmt) && r.temas.includes(e.tema || decl.tema)); };
  const accMsg = (acc, e) => { const r = C.accesoriosPorTema?.[acc]; return r ? `accesorio «${acc}» aprobado solo para ${r.temas.join(', ')} (esta escena: ${e.tema || decl.tema || 'sin tema'})` : `accesorio «${acc}» sin aprobación de Pablo (cambia la silueta)`; };
  for (const e of escenas) if (e.accesorio && !accOK(e.accesorio, e)) F(`escena ${e.id}: ${accMsg(e.accesorio, e)}`);
  const ejemplo = {};
  const nota = (k, t, msg) => { cuenta[k]++; if (!ejemplo[k]) ejemplo[k] = { t, msg }; };
  for (const m of muestras) {
    const e = escenaDe(m.t);
    // piel renderizada = la del kit que dibujó al héroe
    const pr = protDe(e);
    // piezas: un héroe del kit de OTRO formato en esta escena es identidad rota, sea cual sea el protagonista
    if (FM.piel) for (const h of m.heroes) if (h.piel !== FM.piel) nota('pielAjena', m.t, `piel «${h.piel}» dibujada en un video ${fmt}`);
    if (pr !== 'persona' && pr !== 'mapa' && !(m.piezas || []).length) nota('sinPieza', m.t, `escena ${e.id}: protagonista ${pr} sin pieza de catálogo registrada (el catálogo vuelve obligatoria esta regla)`);
    if (pr === 'persona' && FM.piel) {
      if (!m.heroes.length) nota('sinPiel', m.t, 'hay héroe declarado pero ninguna piel del kit lo dibujó (personaje hecho a mano)');
      if (m.heroes.length) {
        peores.noExplicado = Math.max(peores.noExplicado, m.mascara.noExplicado);
        peores.rayosXmin = Math.min(peores.rayosXmin, m.mascara.rayosX);
        if (fmt === 'stick' && m.oclusion != null && m.oclusion > FM.oclusionMax) nota('tapado', m.t, `${(m.oclusion * 100).toFixed(0)} % del palito queda tapado por algo dibujado encima (máx. ${FM.oclusionMax * 100} %): ¿ropa o disfraz sobre la tinta?`);
        if (fmt === 'stick') for (const h of m.heroes) {
          const fuera = Object.keys(h.colores).filter((c) => c !== 'degradado' && !colorPermitido(c, FM.paleta));
          if (fuera.length) nota('pielAjena', m.t, `relleno de color en el Stick: ${fuera.slice(0, 4).join(', ')}`);
          if (h.sprites) nota('pielAjena', m.t, 'el Stick pega sprites (ropa/cara pintada): la piel Stick es solo tinta');
        }
      }
    }
    // mundo declarado y legible
    const L = m.mundo.luminancia;
    if (!FM.piel || e.mundo === 'libre') { /* mapa: océano/tierra cambian la luminancia con la cámara; manda su propia paleta (mapa.js) */ }
    else if (e.mundo === 'claro' && L < C.mundo.claroMin) nota('mundo', m.t, `escena ${e.id} declarada clara y mide ${L}`);
    else if (e.mundo === 'oscuro' && L > C.mundo.oscuroMax) nota('mundo', m.t, `escena ${e.id} declarada oscura y mide ${L}`);
    if (fmt === 'stick' && m.heroes.length && m.mundo.separacion != null && m.mundo.separacion < FM.separacionMin)
      nota('contraste', m.t, `la tinta se separa ${m.mundo.separacion} del fondo (< ${FM.separacionMin}): silueta ilegible, el palito se pierde en el mundo`);
    if (fmt === 'stick' && m.heroes.length && m.mascara.blanco > FM.maxBlanco)
      nota('cabezaBlanca', m.t, `${(m.mascara.blanco * 100).toFixed(0)} % del héroe es blanco (máx. ${FM.maxBlanco * 100} %): cabeza blanca o cara grande, no es el Stick del canal (cabeza de tinta)`);
    if (FM.piel) for (const h of m.heroes) { const acc = h.cap || h.accesorio; if (acc && !accOK(acc, e)) nota('accesorio', m.t, accMsg(acc, e)); }
    for (const acc of m.accesorios || []) if (!accOK(acc, e)) nota('accesorio', m.t, accMsg(acc, e));
    if ((m.organosSueltos || []).length && (fmt === 'stick' || (fmt === 'insideOut' && pr === 'persona')))
      nota('organo', m.t, `órgano «${m.organosSueltos[0]}» suelto en una escena ${fmt === 'stick' ? 'Stick' : 'del héroe'}: va dentro de la lupa (regla de Pablo, fase 3)`);
    for (const h of m.heroes) if (h.rasgo && !C.rasgosAprobados.includes(h.rasgo)) nota('accesorio', m.t, `rasgo «${h.rasgo}» no aprobado (aprobados: ${C.rasgosAprobados.join(', ')})`);
    if (m.accion && m.accion.bajoSubtitulo > C.accion.bajoSubtituloMax) nota('tapa', m.t, `el subtítulo tapa la acción: ${(m.accion.bajoSubtitulo * 100).toFixed(0)} % del protagonista cae bajo el texto (máx. ${C.accion.bajoSubtituloMax * 100} %)`);
    // tercio inferior
    const T = C.tercioInferior;
    if (m.tercio.cobertura < T.coberturaMin && (m.tercio.movimiento == null || m.tercio.movimiento < T.movimientoMin)) nota('tercioVacio', m.t, `tercio inferior vacío (cobertura ${(m.tercio.cobertura * 100).toFixed(0)} % del ancho, movimiento ${m.tercio.movimiento})`);
    // textos: márgenes seguros, firma de subtítulo y una sola capa
    const subs = m.textos.filter((x) => x.capa !== 'etiqueta' && x.capa !== 'prop');
    for (const x of m.textos) if (fueraDeMargen(x.caja, C.margenes) || UI_ZONES.some((z) => solapa(x.caja, z) && x.capa !== 'etiqueta')) { nota('margen', m.t, `texto «${x.txt}» fuera de los márgenes seguros o sobre la UI`); break; }
    const err = firma(subs, C.subtitulo, decl.subtitulo?.modo || C.subtitulo.modo, m.t < 0.05);
    if (err) nota('firma', m.t, err);
    const cys = subs.map((x) => x.caja.y + x.caja.h / 2).sort((a, b) => a - b);
    if (cys.some((y, i) => i && y - cys[i - 1] > 300)) nota('capas', m.t, `dos capas de texto a la vez (${subs.map((x) => x.txt).slice(0, 4).join(' / ')})`);
  }
  const n = muestras.length;
  if (cuenta.sinPiel) F(`${ejemplo.sinPiel.msg} — ${cuenta.sinPiel}/${n} muestras (t=${ejemplo.sinPiel.t.toFixed(2)})`);
  if (cuenta.sinPieza) A(`${ejemplo.sinPieza.msg} — ${cuenta.sinPieza} muestras`);
  if (cuenta.cabezaBlanca) F(`${ejemplo.cabezaBlanca.msg} — ${cuenta.cabezaBlanca} muestras`);
  if (cuenta.accesorio) F(`${ejemplo.accesorio.msg} — ${cuenta.accesorio} muestras`);
  if (cuenta.organo) F(`${ejemplo.organo.msg} — ${cuenta.organo} muestras`);
  if (cuenta.tapa) F(`${ejemplo.tapa.msg} — ${cuenta.tapa} muestras`);
  if (cuenta.tapado) F(`${ejemplo.tapado.msg} — ${cuenta.tapado} muestras (t=${ejemplo.tapado.t.toFixed(2)})`);
  if (cuenta.pielAjena) F(`${ejemplo.pielAjena.msg} — ${cuenta.pielAjena} muestras`);
  if (FM.piel && muestras.some((m) => m.heroes.length)) {
    if (peores.noExplicado > FM.maxNoExplicado) F(`${(peores.noExplicado * 100).toFixed(1)} % de los píxeles del héroe fuera de la paleta ${fmt} (máx. ${FM.maxNoExplicado * 100} %): ropa, piel o relleno ajeno`);
    if (fmt === 'insideOut' && peores.rayosXmin < FM.minRayosX) F(`piel rayos X ausente: ${(peores.rayosXmin * 100).toFixed(0)} % de traje azul noche + huesos (mín. ${FM.minRayosX * 100} %)`);
  }
  if (cuenta.mundo) F(`${ejemplo.mundo.msg} (${cuenta.mundo} muestras)`);
  if (cuenta.contraste) F(`${ejemplo.contraste.msg} (${cuenta.contraste} muestras)`);
  if (cuenta.tercioVacio / Math.max(1, n) > C.tercioInferior.maxVacio) F(`tercio inferior vacío en ${cuenta.tercioVacio}/${n} muestras (máx. ${C.tercioInferior.maxVacio * 100} %): ${ejemplo.tercioVacio.msg}`);
  else if (cuenta.tercioVacio) A(`tercio inferior vacío en ${cuenta.tercioVacio}/${n} muestras`);
  if (cuenta.margen) F(`${ejemplo.margen.msg} (${cuenta.margen} muestras, desde t=${ejemplo.margen.t.toFixed(2)})`);
  if (cuenta.firma) F(`subtítulo sin la firma base: ${ejemplo.firma.msg} (${cuenta.firma} muestras)`);
  if (cuenta.capas) F(`${ejemplo.capas.msg} (${cuenta.capas} muestras)`);
  // frame 0 = plantilla de canal: gancho grande arriba con la clave, héroe en su piel y no diminuto
  const m0 = muestras[0];
  if (!m0 || m0.t > 0.05) F('falta la muestra del frame 0 (t = 0)');
  else {
    const f0 = decl.frame0 || {}, sub0 = m0.textos.filter((x) => x.capa !== 'etiqueta');
    const arriba = sub0;   // el gancho vive en la zona de subtítulo que toque (el video 3 lo trae ABAJO): basta con que esté
    if (!arriba.length) F('frame 0 sin gancho (texto del subtítulo en el fotograma 0)');
    else {
      // FAIL (Pablo, 18-dic): el gancho del frame 0 sale a TAMAÑO COMPLETO; captions.js ya no hace pop-in cuando c.s === 0
      if (Math.max(...arriba.map((x) => x.size)) < C.frame0.sizeMin) F(`frame 0: gancho a ${Math.max(...arriba.map((x) => x.size)).toFixed(0)} px (< ${C.frame0.sizeMin}): falta el cambio de captions.js (sin pop-in en el primer bloque)`);
      const txt0 = norm(arriba.map((x) => x.txt).join(' '));
      if (f0.clave && !txt0.split(' ').includes(norm(f0.clave))) F(`frame 0: el gancho no muestra la anomalía «${f0.clave}»`);
    }
    const h0 = m0.heroes.find((h) => h.piel === FM.piel), e0 = escenaDe(0);
    if (!FM.piel || protDe(e0) !== 'persona') {   // sin persona en el frame 0: el protagonista es la PIEZA y tiene que verse (para el dedo)
      if (FM.piel && protDe(e0) !== 'mapa' && (m0.piezas || []).length && 'accion' in m0 && (!m0.accion || m0.accion.area < C.frame0.areaPiezaMin)) F(`frame 0: el protagonista apenas se ve (${((m0.accion?.area || 0) * 100).toFixed(1)} % del cuadro, mín. ${C.frame0.areaPiezaMin * 100} %): el frame 0 no para el dedo`);
    }
    else if (!h0) F(`frame 0 sin el héroe en su piel (${FM.piel})`);
    else if (h0.caja.h / 1920 < C.frame0.altoHeroeMin) F(`frame 0: héroe diminuto (${Math.round(h0.caja.h)} px = ${(h0.caja.h / 19.2).toFixed(0)} % del alto, mín. ${C.frame0.altoHeroeMin * 100} %)`);
  }
  return cerrar();
  function cerrar() {
    return { version: C.version, formato: fmt, veredicto: fails.length ? 'FAIL' : alertas.length ? 'ALERTA' : 'PASS', fails, alertas,
      medidas: { muestras: muestras.length, noExplicadoMax: peores.noExplicado, rayosXmin: peores.rayosXmin === 1 ? null : peores.rayosXmin, cuentas: cuenta } };
  }
}
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w.\s]/g, ' ').replace(/\s+/g, ' ').trim();
const solapa = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const fueraDeMargen = (c, M) => c.x < M.x0 - 1 || c.x + c.w > M.x1 + 1 || c.y < M.y0 || c.y + c.h > M.y1;
function colorPermitido(c, paleta) {
  const vals = Object.values(paleta);
  const m = c.match(/^rgba\((\d+),(\d+),(\d+),/); const rgb = m ? [+m[1], +m[2], +m[3]] : c.startsWith('#') ? hex(c) : null;
  if (!rgb) return false;
  return vals.some((v) => { const q = hex(v); return Math.abs(q[0] - rgb[0]) + Math.abs(q[1] - rgb[1]) + Math.abs(q[2] - rgb[2]) < 24; });
}
function firma(subs, S, modo, esFrame0) {
  if (subs.length && !esFrame0) {   // posición: el bloque de subtítulo (todas sus líneas) vive en la zona top o bottom
    const y0 = Math.min(...subs.map((x) => x.caja.y)), y1 = Math.max(...subs.map((x) => x.caja.y + x.caja.h)), cy = (y0 + y1) / 2;
    if (!S.zonas.some((z) => Math.abs(cy - z) <= S.toleranciaZona)) return `subtítulo fuera de las zonas top/bottom (centro y=${cy.toFixed(0)})`;
  }
  for (const x of subs) {
    const acento = S.fuentesAcento.includes(x.familia);
    if (!S.fuentes.includes(x.familia) && !acento) return `fuente «${x.familia}» (firma: ${S.fuentes.join('/')})`;
    if (!acento && x.peso < S.pesoMin) return `peso ${x.peso} (firma: ≥ ${S.pesoMin})`;
    if (x.size < S.sizeMin) return `subtítulo a ${x.size.toFixed(0)} px (< ${S.sizeMin})`;
    const permitidos = modo === 'unica' ? S.rellenos : [...S.rellenos, ...S.acentosRotacion];
    const malos = x.rellenos.filter((c) => !permitidos.includes(c)); if (malos.length) return `relleno ${malos[0]} (firma: blanco + dorado${modo === 'unica' ? '' : ' [+ cian del versus]'})`;
    const enMarcador = S.contornos.includes(x.rellenos[0]) && !x.contornos.length;   // palabra clave en tinta sobre la caja amarilla
    if (!enMarcador && !x.contornos.some((k) => S.contornos.includes(k.color) && k.ancho >= x.size * 0.12)) return `sin contorno tinta grueso en «${x.txt}»`;
  }
  return null;
}
