// mapa.js del banco — motor de mapas (frente 5). mapa.html?v=A|B
//   B = kit-visual/mapa.js: cámara con intención (van Wijk–Nuij), etiquetas con veto y solo con la cámara quieta,
//       resalte del país al llegar, pin actuado por actuarProp (la emoción del director actúa el objeto), bucle exacto.
//   A = aproximación de hoy: mismas tomas y duraciones, pero lon/lat y zoom interpolados a la vez (zoom ingenuo) y
//       etiquetas en posición fija (arriba-derecha del ancla) siempre visibles, sin veto.
// Recorrido de PRUEBA (sin narración ni dato que verificar): mundo → Argentina → Parque Talampaya → Madrid → mundo.
import { setCtx, ctx } from './core/lib.js';
import { cargarCapa, compilarCamara, camaraEn, dibujarMapa, arcoGeodesico, dibujarRuta, dibujarPin, colocarEtiquetas,
  dibujarEtiqueta, proyectarLL, checkMapa, MAPA, ajustarTexto } from './core/mapa.js';
import { instrumentarOP, abrirBloque, cerrarBloque } from './core/identidad.js';
import { compilar, actuarProp } from './core/actuacion.js';
import { captionBox } from './core/caption-zone.js';

const Q = new URLSearchParams(location.search), V = Q.get('v') || 'B';
const cv = document.getElementById('cv'), RS = +(Q.get('rs') || 1);
if (RS !== 1) { cv.width = Math.round(1080 * RS); cv.height = Math.round(1920 * RS); }
setCtx(cv.getContext('2d')); const g = cv.getContext('2d');
await document.fonts.load('900 60px Inter');
const [j110, j50] = await Promise.all(['ne-110m', 'ne-50m'].map((n) => fetch(`/mapas/datos/${n}.json`).then((r) => r.json())));
const capas = { c110: cargarCapa(j110), c50: cargarCapa(j50) };

const LUG = { talampaya: { lon: -67.83, lat: -29.8 }, madrid: { lon: -3.70, lat: 40.42 } };
const INICIO = { lon: -38, lat: -8, w: MAPA.mundoW };
const TOMAS = [
  { tipo: 'establecer', at: 0.6, a: { lon: -64.5, lat: -35, w: 0.62 }, dura: 2.4 },
  { tipo: 'establecer', at: 4.4, a: { ...LUG.talampaya, w: 0.26 } },
  { tipo: 'revelar', at: 6.2, a: { ...LUG.talampaya } },
  { tipo: 'viajar', at: 8.4, a: { ...LUG.madrid, w: 0.26 } },
  { tipo: 'viajar', at: 14.2, a: { ...INICIO }, dura: 2.6 },   // vuelve EXACTO a la cámara del frame 0 (bucle)
];
const DUR = 16.8;
const S = compilarCamara(TOMAS, INICIO, { modo: V === 'A' ? 'lineal' : 'vwn' });
const ARCO = arcoGeodesico(LUG.talampaya, LUG.madrid);
const PIN = compilar(['asombro .9 @7.15'], {});        // el pin «se asombra» al aparecer (actuarProp)
const CAP = captionBox('top', 1); CAP.id = 'subtitulo';
const medir = (t, s) => { g.font = `900 ${s}px Inter`; return g.measureText(t).width; };
const hold = (i) => ({ t0: S[i].t1, t1: i + 1 < S.length ? S[i + 1].t0 : DUR });   // ventana quieta tras la toma i
const fade = (t, a, b, f = 0.28) => Math.max(0, Math.min(1, (t - a) / f, (b - t) / f));

// etiquetas por ventana quieta: se colocan UNA vez con la cámara de llegada (sin parpadeo) y siguen a su ancla
const ETQ = [
  { toma: 0, cands: [['ARG', 10, 72], ['CHL', 5, 54], ['BOL', 4, 54], ['PRY', 4, 54], ['URY', 4, 54], ['BRA', 5, 54]].map(([a3, pr, sz]) => { const p = capas.c50.porA3[a3]; return [p.nombre, p.etiqueta[0], p.etiqueta[1], pr, sz]; }) },   // ancla = LABEL_X/Y de Natural Earth
  { toma: 2, cands: [['Parque Talampaya', LUG.talampaya.lon, LUG.talampaya.lat, 10, 64]] },
  { toma: 3, cands: [['Madrid', LUG.madrid.lon, LUG.madrid.lat, 10, 68]] },
];
const PLAN = ETQ.map(({ toma, cands }) => {
  const cam = S[toma].a, cs = cands.map(([texto, lon, lat, prioridad, size]) => { const [x, y] = proyectarLL(cam, lon, lat); return { id: texto, texto, x, y, prioridad, size, lon, lat, gap: toma >= 2 ? 70 : 14, area: toma === 0 }; });
  if (V === 'A') return { toma, puestas: cs.map((c) => ({ id: c.id, texto: c.texto, size: c.size, lon: c.lon, lat: c.lat, caja: { x: c.x + 14, y: c.y - 14 - c.size * 1.45, w: medir(c.texto, c.size) + c.size * 0.8, h: c.size * 1.45 } })), fuera: [] };
  const pin = toma === 2 ? [{ id: 'pin', x: cs[0].x - 45, y: cs[0].y - 110, w: 90, h: 115 }] : [];
  const r = colocarEtiquetas(cs, { vetos: [CAP, ...pin], medir });
  return { toma, puestas: r.puestas.map((p) => ({ ...p, lon: cs.find((c) => c.id === p.id).lon, lat: cs.find((c) => c.id === p.id).lat, ax: cs.find((c) => c.id === p.id).x, ay: cs.find((c) => c.id === p.id).y })), fuera: r.fuera };
});

function etiquetasEn(t, cam) {
  const out = [];
  for (const P of PLAN) {
    const h = hold(P.toma), a = V === 'A' ? (t >= S[P.toma].t0 && t < h.t1 + (P.toma === 3 ? 0 : 0.6) ? 1 : 0) : fade(t, h.t0, h.t1);
    if (a <= 0) continue;
    for (const e of P.puestas) {
      const [x, y] = proyectarLL(cam, e.lon, e.lat);
      const caja = V === 'A' ? { ...e.caja, x: x + 14, y: y - 14 - e.caja.h } : { ...e.caja, x: e.caja.x + (x - e.ax), y: e.caja.y + (y - e.ay) };
      out.push({ id: e.id, texto: e.texto, size: e.size, caja, alfa: a });
    }
  }
  return out;
}
// título en la zona de subtítulos (firma base: Inter 900 blanco + contorno tinta), SIEMPRE dentro de su caja.
// ?titulo=viejo reproduce el defecto de la tanda 3 (112 px fijos: se salía por los bordes).
const TITULO = 'DE AQUÍ A ALLÁ', VIEJO = Q.get('titulo') === 'viejo';
function subtitulo() {
  const B = abrirBloque('subtitulo', { estilo: 'mapa' });
  g.save(); g.fillStyle = 'rgba(17,22,34,0.74)'; g.beginPath(); g.roundRect(CAP.x, CAP.y + 20, CAP.w, CAP.h - 40, 40); g.fill();
  const aj = VIEJO ? { lineas: [TITULO], size: 112 } : ajustarTexto(TITULO, CAP, medir, { sizeMin: 96 }), cx = CAP.x + CAP.w / 2;
  g.font = `900 ${aj.size}px Inter`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  aj.lineas.forEach((l, i) => { const y = CAP.y + CAP.h / 2 + 4 + (i - (aj.lineas.length - 1) / 2) * aj.size * 1.05;
    g.strokeStyle = '#1B2230'; g.lineWidth = aj.size * 0.2; g.strokeText(l, cx, y); g.fillStyle = '#fff'; g.fillText(l, cx, y); });
  g.restore(); cerrarBloque(B);
}
let ultimo = null;
function draw(t, etiquetas = true) {
  g.setTransform(RS, 0, 0, RS, 0, 0);
  const cam = camaraEn(S, t);
  const resalteA = V === 'A' ? (t > S[0].t0 && t < S[3].t0 ? 1 : 0) : fade(t, S[0].t1 - 0.2, S[3].t0 + 0.6, 0.5);
  const est = dibujarMapa(g, cam, capas, { resaltar: 'ARG', resalteAlfa: resalteA * 0.75 });
  // ruta: avanza con la cámara del viaje (el trazo llega cuando llega la cámara)
  const vj = S[3], pr = Math.max(0, Math.min(1, (t - vj.t0) / (vj.t1 - vj.t0)));
  const rutaA = t < S[4].t0 ? 1 : 1 - Math.min(1, (t - S[4].t0) / 0.5);
  if (t > vj.t0) { g.save(); g.globalAlpha = rutaA; dibujarRuta(g, cam, ARCO, V === 'A' ? pr : vj.ease(pr)); g.restore(); }
  // pin en Talampaya: aparece al terminar de revelar; actúa con la emoción del director
  const pinA = V === 'A' ? (t >= S[2].t0 && t < S[4].t0 ? 1 : 0) : fade(t, S[2].t1 - 0.05, S[4].t0 + 0.3, 0.2);
  let destino = null;
  if (pinA > 0) { const [x, y] = proyectarLL(cam, LUG.talampaya.lon, LUG.talampaya.lat); destino = { x, y }; dibujarPin(g, x, y, { tam: 86, alfa: pinA, prop: V === 'B' ? actuarProp(PIN, t, { tam: 86 }) : null }); }
  subtitulo();
  const eq = etiquetas ? etiquetasEn(t, cam) : [];
  for (const e of eq) dibujarEtiqueta(g, e, e.alfa);
  ultimo = { t, cam, etiquetas: eq, destino, revelando: cam.fase === 'revelar', est };
  return ultimo;
}
const ts = []; for (let k = 0; k < Math.round(DUR * 60); k++) ts.push(k / 60);
window.OP = { ready: true, duration: () => DUR, draw: (t) => draw(t), frame: (t, q = 0.92) => { draw(t); return cv.toDataURL('image/jpeg', q); },
  decl: () => ({ video: 'mapa-' + V, formato: 'mapShorts', subtitulo: { estilo: 'mapa' }, frame0: {},
    escenas: [{ id: 'S1', t0: 0, t1: 1.2, mundo: 'oscuro', protagonista: 'mapa' }, { id: 'S2', t0: 1.2, t1: 3.0, mundo: 'transicion', protagonista: 'mapa' },
      { id: 'S3', t0: 3.0, t1: 14.2, mundo: 'claro', protagonista: 'mapa' }, { id: 'S4', t0: 14.2, t1: DUR, mundo: 'transicion', protagonista: 'mapa' }] }) };
instrumentarOP(window.OP, (t) => draw(t), cv);
window.BENCH = {
  draw: (t) => draw(t),
  checks: () => {
    const muestras = ts.map((t) => { const m = draw(t); return { t, cam: m.cam, etiquetas: m.etiquetas, destino: m.destino, revelando: m.revelando }; });
    muestras.push({ ...muestras[0], t: DUR, cam: camaraEn(S, DUR) });
    const v = muestras.map((m) => m.cam.vel).sort((a, b) => a - b);
    return { variante: V, vetos: checkMapa(muestras, { vetos: [CAP] }), fuera: PLAN.flatMap((p) => p.fuera),
      vel_max: +v[v.length - 1].toFixed(1), vel_p95: +v[Math.floor(v.length * 0.95)].toFixed(1),
      lod: [...new Set(ts.map((t) => draw(t).est.lod))], max_puntos: Math.max(...ts.filter((_, i) => i % 6 === 0).map((t) => draw(t).est.puntos)) };
  },
  velocidades: () => ts.filter((_, i) => i % 3 === 0).map((t) => [+t.toFixed(3), +camaraEn(S, t).vel.toFixed(2), +camaraEn(S, t).w.toFixed(4)]),
  ms: (n = 120) => { const step = DUR / n; draw(0); g.getImageData(0, 0, 1, 1); const t0 = performance.now(); for (let k = 0; k < n; k++) { draw(k * step); g.getImageData(0, 0, 1, 1); } return (performance.now() - t0) / n; },
};
