// mapa.js — motor de mapas cinematográfico en Canvas 2D (pachopower, tanda 3, frente 5). Determinista, sin GPU.
//
// Un solo espacio: el globo (proyección ortográfica). Del mundo entero a un país o un valle es la MISMA cámara
// acercándose, así que la transición mundo → lugar → dato no tiene cortes ni cambio de proyección.
//
//   cam = { lon, lat, w }      w = ancho angular visible (radianes) a lo ancho de la pantalla. w ≥ π = globo entero.
//   compilarCamara(tomas)      tomas con INTENCIÓN → segmentos con tiempos absolutos:
//      establecer  (mundo → lugar)   trayectoria óptima zoom+paneo (van Wijk & Nuij 2003), dura lo que pide la distancia
//      viajar      (lugar → lugar)   misma trayectoria: se aleja lo justo para que se entienda el viaje y vuelve a bajar
//      revelar     (dato)            empuje corto (w ÷ 1,35) y QUIETO: el dato/pin aparece al llegar, no volando
//      quieto      (aire)            deriva mínima para que el plano no muera
//   camaraEn(S, t)             → {lon, lat, w, vel, fase}  vel = rapidez percibida (para el veto de etiquetas)
//   dibujarMapa(g, cam, capas, op)  océano, globo, países (LOD por w, recorte por horizonte y por caja), resalte, bordes
//   arcoGeodesico / dibujarRuta     ruta por círculo máximo, trazo progresivo con cabeza
//   colocarEtiquetas(cands, op)     8 posiciones por ancla, prioridad, veto de zonas (UI, subtítulo, héroe, dato)
//   checkMapa(...)                  vetos: velocidad, etiquetas en vuelo, etiqueta tapando, destino fuera, bucle
//
// Datos: mapas/datos/ne-110m.json y ne-50m.json (Natural Earth, dominio público) vía cargarCapa().
import { UI_ZONES, overlapArea } from './caption-zone.js';
import { abrirBloque, cerrarBloque } from './identidad.js';

const D2R = Math.PI / 180, W = 1080, H = 1920;
export const MAPA = { cx: 540, cy: 1000, rhoVWN: 1.42, velMaxPx: 38,   // 38 px/f a 60 fps ≈ cruzar la pantalla en < 0,5 s (hipótesis calibrable)
   velEtiqueta: 6, lod50: 0.55, bordesDesde: 1.6, mundoW: 4.2 };

// ---------------------------------------------------------------------------------------------
// 1 · DATOS: anillos → vectores unitarios (Float32Array) + caja angular por anillo para recortar rápido
// ---------------------------------------------------------------------------------------------
export function cargarCapa(json) {
  const k = 1 / (json.escala || 1000), paises = [];
  for (const p of json.paises) {
    const anillos = p.anillos.map((r) => {
      const n = r.length / 2, v = new Float32Array(n * 3); let sx = 0, sy = 0, sz = 0;
      for (let i = 0; i < n; i++) {
        const lon = r[2 * i] * k * D2R, lat = r[2 * i + 1] * k * D2R, c = Math.cos(lat);
        v[3 * i] = c * Math.cos(lon); v[3 * i + 1] = c * Math.sin(lon); v[3 * i + 2] = Math.sin(lat);
        sx += v[3 * i]; sy += v[3 * i + 1]; sz += v[3 * i + 2];
      }
      const m = Math.hypot(sx, sy, sz) || 1, c = [sx / m, sy / m, sz / m]; let rad = 0;
      for (let i = 0; i < n; i++) rad = Math.max(rad, Math.acos(Math.min(1, v[3 * i] * c[0] + v[3 * i + 1] * c[1] + v[3 * i + 2] * c[2])));
      return { v, n, c, rad };
    });
    paises.push({ a3: p.a3, nombre: p.nombre, rango: p.rango, etiqueta: [p.etiqueta[0] * k, p.etiqueta[1] * k], anillos });
  }
  return { paises, porA3: Object.fromEntries(paises.map((p) => [p.a3, p])) };
}
export const unit = (lon, lat) => { const a = lon * D2R, b = lat * D2R, c = Math.cos(b); return [c * Math.cos(a), c * Math.sin(a), Math.sin(b)]; };
const toLonLat = (v) => [Math.atan2(v[1], v[0]) / D2R, Math.asin(Math.max(-1, Math.min(1, v[2]))) / D2R];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const distAng = (a, b) => Math.acos(Math.max(-1, Math.min(1, dot(unit(a.lon, a.lat), unit(b.lon, b.lat)))));
function slerp(a, b, u) {   // a, b unitarios; u en [0,1]
  const om = Math.acos(Math.max(-1, Math.min(1, dot(a, b)))); if (om < 1e-9) return a.slice();
  const s = Math.sin(om), k0 = Math.sin((1 - u) * om) / s, k1 = Math.sin(u * om) / s;
  return [a[0] * k0 + b[0] * k1, a[1] * k0 + b[1] * k1, a[2] * k0 + b[2] * k1];
}

// ---------------------------------------------------------------------------------------------
// 2 · PROYECCIÓN ortográfica con cámara {lon, lat, w}
// ---------------------------------------------------------------------------------------------
export function radioGlobo(w) { return w < Math.PI ? (W / 2) / Math.sin(w / 2) : (W / 2) * Math.PI / w; }
export function base(cam) {
  const l = cam.lon * D2R, f = cam.lat * D2R;
  const c = [Math.cos(f) * Math.cos(l), Math.cos(f) * Math.sin(l), Math.sin(f)];
  const e = [-Math.sin(l), Math.cos(l), 0];
  const n = [-Math.sin(f) * Math.cos(l), -Math.sin(f) * Math.sin(l), Math.cos(f)];
  return { c, e, n, R: radioGlobo(cam.w), cx: MAPA.cx, cy: MAPA.cy };
}
export function proyectar(B, v) { const x = dot(v, B.e), y = dot(v, B.n), z = dot(v, B.c); return [B.cx + x * B.R, B.cy - y * B.R, z]; }
export const proyectarLL = (cam, lon, lat) => proyectar(base(cam), unit(lon, lat));

// ---------------------------------------------------------------------------------------------
// 3 · CÁMARA con intención: van Wijk & Nuij (2003) «Smooth and efficient zooming and panning»
//     u = distancia sobre el círculo máximo (rad), w = ancho visible (rad). ρ ≈ √2 (el valor que proponen).
// ---------------------------------------------------------------------------------------------
export function rutaVWN(a, b, rho = MAPA.rhoVWN) {
  const w0 = a.w, w1 = b.w, u1 = distAng(a, b), A = unit(a.lon, a.lat), Bv = unit(b.lon, b.lat), r2 = rho * rho;
  if (u1 < 1e-6) {
    const k = w1 < w0 ? -1 : 1, S = Math.abs(Math.log(w1 / w0)) / rho;
    return { S, en: (s) => ({ lon: a.lon, lat: a.lat, w: w0 * Math.exp(k * rho * s * S) }) };
  }
  const bi = (wi, sg) => (w1 * w1 - w0 * w0 + sg * r2 * r2 * u1 * u1) / (2 * wi * r2 * u1);
  const ri = (x) => Math.log(-x + Math.sqrt(x * x + 1));
  const r0 = ri(bi(w0, 1)), r1 = ri(bi(w1, -1)), S = (r1 - r0) / rho;
  return { S, en: (s) => {   // s ∈ [0,1] normalizado sobre la longitud S
    const ss = s * S, u = (w0 / r2) * Math.cosh(r0) * Math.tanh(rho * ss + r0) - (w0 / r2) * Math.sinh(r0);
    const w = w0 * Math.cosh(r0) / Math.cosh(rho * ss + r0), ll = toLonLat(slerp(A, Bv, Math.max(0, Math.min(1, u / u1))));
    return { lon: ll[0], lat: ll[1], w };
  } };
}
// la variante «hoy»: interpolar lon/lat y zoom a la vez con la misma curva (lo que hace un zoom ingenuo)
export function rutaLineal(a, b) {
  const A = unit(a.lon, a.lat), Bv = unit(b.lon, b.lat);
  return { S: 1, en: (s) => { const ll = toLonLat(slerp(A, Bv, s)); return { lon: ll[0], lat: ll[1], w: Math.exp(Math.log(a.w) + (Math.log(b.w) - Math.log(a.w)) * s) }; } };
}
const inOut = (u) => 0.5 - 0.5 * Math.cos(Math.PI * u);   // inOutSine: arranca y llega en reposo, pico = 1,57× la media (inOutCubic = 3×)
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
/** tomas: [{tipo:'establecer'|'viajar'|'revelar'|'quieto', at, a?:{lon,lat,w}|lugar, dura?}] en orden. inicio = cam del frame 0.
 *  dura por defecto = k·S de la trayectoria (más lejos = más tiempo), recortada a [1,2 ; 3,2] s. */
export function compilarCamara(tomas, inicio, { modo = 'vwn', kS = 0.8 } = {}) {
  const out = []; let cam = { ...inicio };
  for (const tm of tomas) {
    const t0 = tm.at;
    if (tm.tipo === 'quieto') { out.push({ tipo: 'quieto', t0, t1: t0 + (tm.dura ?? 1), de: cam, a: cam, ruta: null }); continue; }
    const dest = tm.tipo === 'revelar' ? { lon: tm.a?.lon ?? cam.lon, lat: tm.a?.lat ?? cam.lat, w: cam.w / 1.35 } : { ...tm.a };   // revelar = empuje corto desde donde está
    const ruta = modo === 'lineal' && tm.tipo !== 'revelar' ? rutaLineal(cam, dest) : rutaVWN(cam, dest);
    const dura = tm.dura ?? (tm.tipo === 'revelar' ? 0.8 : clamp(kS * rutaVWN(cam, dest).S, 1.2, 3.2));
    out.push({ tipo: tm.tipo, t0, t1: t0 + dura, de: cam, a: dest, ruta, ease: inOut, etiqueta: tm.etiqueta });
    cam = dest;
  }
  return out;
}
export function camaraEn(S, t, dt = 1 / 60) {
  const c = camPura(S, t), c2 = camPura(S, t + dt);
  // rapidez percibida (px/fotograma): paneo del punto central + cambio de escala en el borde de la pantalla
  const pan = distAng(c, c2) * radioGlobo(Math.min(c.w, c2.w)), zoom = Math.abs(Math.log(c2.w / c.w)) * (W / 2);
  return { ...c, vel: Math.hypot(pan, zoom) };
}
function camPura(S, t) {
  let seg = S[0];
  for (const s of S) if (t >= s.t0) seg = s;
  if (t < S[0].t0) return { ...S[0].de, fase: 'inicio' };
  if (t >= seg.t1 || !seg.ruta) {   // quieto entre tomas: deriva lenta (0,4 %/s de zoom) para que el plano respire
    const fin = seg.ruta ? seg.a : seg.a, dt = t - (seg.ruta ? seg.t1 : seg.t0);
    return { ...fin, w: fin.w * (1 - 0.004 * Math.min(dt, 6)), fase: 'quieto' };
  }
  const u = seg.ease((t - seg.t0) / (seg.t1 - seg.t0));
  return { ...seg.ruta.en(u), fase: seg.tipo };
}

// ---------------------------------------------------------------------------------------------
// 4 · DIBUJO
// ---------------------------------------------------------------------------------------------
export const PALETA = { mar0: '#0E3A5B', mar1: '#1D6E99', tierra: '#E9DCC0', tierraSombra: '#CDBB97', borde: 'rgba(90,70,45,0.55)', costa: '#7A6446',
  resalte: '#FFD43B', resalteBorde: '#B8860B', reticula: 'rgba(255,255,255,0.10)', atmosfera: 'rgba(120,200,255,0.35)', fondo0: '#071827', fondo1: '#0B2740' };
function trazarAnillo(g, B, an) {
  const v = an.v; let movido = false, prevVis = true;
  for (let i = 0; i < an.n; i++) {
    let x = dot3(v, i, B.e), y = dot3(v, i, B.n); const z = dot3(v, i, B.c);
    if (z < 0) { const m = Math.hypot(x, y) || 1; x /= m; y /= m; }   // detrás del horizonte: se pega al borde del disco
    const px = B.cx + x * B.R, py = B.cy - y * B.R;
    if (!movido) { g.moveTo(px, py); movido = true; } else g.lineTo(px, py);
    prevVis = z >= 0;
  }
  g.closePath(); return prevVis;
}
const dot3 = (v, i, b) => v[3 * i] * b[0] + v[3 * i + 1] * b[1] + v[3 * i + 2] * b[2];
function visible(B, an, wVis) { return Math.acos(Math.max(-1, Math.min(1, dot(an.c, B.c)))) - an.rad < Math.min(Math.PI / 2, wVis); }
/** capas = {c110, c50}. op = {resaltar:'ARG', luz:[x,y], tiempo:t}. Devuelve estadística de dibujo. */
export function dibujarMapa(g, cam, capas, op = {}) {
  const B = base(cam), est = { anillos: 0, puntos: 0, lod: '110m' };
  const fondo = g.createLinearGradient(0, 0, 0, H); fondo.addColorStop(0, PALETA.fondo0); fondo.addColorStop(1, PALETA.fondo1);
  g.fillStyle = fondo; g.fillRect(0, 0, W, H);
  // atmósfera + océano (disco del globo; con zoom fuerte el disco ya cubre toda la pantalla)
  if (B.R < 2.5 * H) { const at = g.createRadialGradient(B.cx, B.cy, B.R * 0.96, B.cx, B.cy, B.R * 1.12); at.addColorStop(0, PALETA.atmosfera); at.addColorStop(1, 'rgba(120,200,255,0)'); g.fillStyle = at; g.beginPath(); g.arc(B.cx, B.cy, B.R * 1.12, 0, 2 * Math.PI); g.fill(); }
  const mar = g.createRadialGradient(B.cx - B.R * 0.3, B.cy - B.R * 0.35, B.R * 0.1, B.cx, B.cy, B.R); mar.addColorStop(0, PALETA.mar1); mar.addColorStop(1, PALETA.mar0);
  g.fillStyle = mar; g.beginPath(); g.arc(B.cx, B.cy, Math.min(B.R, 4 * H), 0, 2 * Math.PI); g.fill();
  // retícula cada 15° (solo con el globo a la vista: orienta sin ensuciar los planos cercanos)
  if (cam.w > 1.2) { g.strokeStyle = PALETA.reticula; g.lineWidth = 2; g.beginPath(); for (let lon = -180; lon < 180; lon += 15) lineaLL(g, B, (s) => [lon, -90 + 180 * s]); for (let lat = -75; lat <= 75; lat += 15) lineaLL(g, B, (s) => [-180 + 360 * s, lat]); g.stroke(); }
  const capa = cam.w < MAPA.lod50 && capas.c50 ? capas.c50 : capas.c110; est.lod = capa === capas.c50 ? '50m' : '110m';
  const wVis = Math.asin(Math.min(1, Math.hypot(W, H) / 2 / B.R)) + 0.02;
  // tierra
  g.fillStyle = PALETA.tierra; g.beginPath();
  for (const p of capa.paises) for (const an of p.anillos) if (visible(B, an, wVis)) { trazarAnillo(g, B, an); est.anillos++; est.puntos += an.n; }
  g.fill('nonzero');
  // sombreado del globo (volumen): oscurece hacia el borde opuesto a la luz
  const sh = g.createRadialGradient(B.cx - B.R * 0.35, B.cy - B.R * 0.4, B.R * 0.2, B.cx, B.cy, B.R * 1.02); sh.addColorStop(0, 'rgba(255,255,255,0.10)'); sh.addColorStop(0.7, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,20,40,0.35)');
  if (B.R < 3 * H) { g.save(); g.beginPath(); g.arc(B.cx, B.cy, B.R, 0, 2 * Math.PI); g.clip(); g.fillStyle = sh; g.fillRect(0, 0, W, H); g.restore(); }
  // bordes (a partir de escala de continente) y costa
  if (cam.w < MAPA.bordesDesde) { g.strokeStyle = PALETA.borde; g.lineWidth = 2.5; g.beginPath(); for (const p of capa.paises) for (const an of p.anillos) if (visible(B, an, wVis)) trazarAnillo(g, B, an); g.stroke(); }
  // resalte del país del dato (con borde fuerte): el ojo sabe dónde mirar
  if (op.resaltar && capa.porA3[op.resaltar]) {
    const p = capa.porA3[op.resaltar], a = op.resalteAlfa ?? 1; g.save(); g.globalAlpha = a; g.fillStyle = PALETA.resalte; g.beginPath();
    for (const an of p.anillos) if (visible(B, an, wVis)) trazarAnillo(g, B, an); g.fill(); g.strokeStyle = PALETA.resalteBorde; g.lineWidth = 5; g.stroke(); g.restore();
  }
  return est;
}
function lineaLL(g, B, f) { let ini = true; for (let i = 0; i <= 48; i++) { const [lon, lat] = f(i / 48), q = proyectar(B, unit(lon, lat)); if (q[2] < 0) { ini = true; continue; } if (ini) { g.moveTo(q[0], q[1]); ini = false; } else g.lineTo(q[0], q[1]); } }

// ---------------------------------------------------------------------------------------------
// 5 · RUTA por círculo máximo (la distancia más corta de verdad, no una recta sobre Mercator)
// ---------------------------------------------------------------------------------------------
export function arcoGeodesico(a, b, n = 96) { const A = unit(a.lon, a.lat), Bv = unit(b.lon, b.lat), out = []; for (let i = 0; i <= n; i++) out.push(slerp(A, Bv, i / n)); return out; }
/** progreso 0..1: trazo que avanza con cabeza brillante; el arco se levanta sobre el suelo (altura ∝ distancia). */
export function dibujarRuta(g, cam, arco, progreso, { color = '#FF5C6C', ancho = 9, altura = 0.06 } = {}) {
  const B = base(cam), n = arco.length - 1, k = Math.max(1, Math.round(progreso * n)); if (progreso <= 0) return null;
  const pts = [];
  for (let i = 0; i <= k; i++) { const u = i / n, h = 1 + altura * Math.sin(Math.PI * u), v = arco[i].map((c) => c * h); pts.push(proyectar(B, v)); }
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = ancho + 6; g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q[0], q[1] + 6) : g.moveTo(q[0], q[1] + 6))); g.stroke();
  g.strokeStyle = color; g.lineWidth = ancho; g.setLineDash([ancho * 2.2, ancho * 1.6]); g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.stroke();
  g.setLineDash([]); const c = pts[pts.length - 1]; g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(c[0], c[1], ancho * 1.3, 0, 2 * Math.PI); g.fill();
  g.restore(); return c;
}

// ---------------------------------------------------------------------------------------------
// 6 · PIN (actuable: recibe {dx,dy,sx,sy,rot} de actuarProp de actuacion.js — la emoción actúa el objeto)
// ---------------------------------------------------------------------------------------------
export function dibujarPin(g, x, y, { tam = 70, color = '#FF5C6C', prop = null, alfa = 1 } = {}) {
  const P = prop || { dx: 0, dy: 0, sx: 1, sy: 1, rot: 0 };
  g.save(); g.globalAlpha = alfa;
  g.fillStyle = 'rgba(0,0,0,0.28)'; g.beginPath(); g.ellipse(x, y + 4, tam * 0.36 * P.sx, tam * 0.11, 0, 0, 2 * Math.PI); g.fill();
  g.translate(x + P.dx, y + P.dy); g.rotate(P.rot); g.scale(P.sx, P.sy);
  g.fillStyle = color; g.strokeStyle = '#FFFFFF'; g.lineWidth = tam * 0.08;
  g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-tam * 0.12, -tam * 0.35, -tam * 0.5, -tam * 0.55, -tam * 0.5, -tam * 0.92);
  g.arc(0, -tam * 0.92, tam * 0.5, Math.PI, 0); g.bezierCurveTo(tam * 0.5, -tam * 0.55, tam * 0.12, -tam * 0.35, 0, 0); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(0, -tam * 0.92, tam * 0.19, 0, 2 * Math.PI); g.fill();
  g.restore();
  return { x: x - tam * 0.55, y: y - tam * 1.5, w: tam * 1.1, h: tam * 1.55 };
}

// ---------------------------------------------------------------------------------------------
// 7 · ETIQUETAS con veto de zonas (mismas reglas que los subtítulos: nunca UI, subtítulo, héroe ni dato)
// ---------------------------------------------------------------------------------------------
const POS = [[1, -1], [1, 1], [-1, -1], [-1, 1], [0, -1.4], [0, 1.4], [1.25, 0], [-1.25, 0]];   // NE, SE, NO, SO, N, S, E, O
/** cands: [{id, texto, x, y, prioridad, size, area?}] ya proyectados (area = etiqueta de país: centrada si cabe). vetos: cajas prohibidas. medir(texto,size)→px.
 *  Devuelve {puestas:[{id, caja, tx, ty, align}], fuera:[{id, motivo}]}. Greedy por prioridad, determinista. */
export function colocarEtiquetas(cands, { vetos = [], medir = (t, s) => t.length * s * 0.58, margen = 40 } = {}) {
  const puestas = [], fuera = [], ocupado = [...vetos, ...UI_ZONES];
  for (const c of [...cands].sort((a, b) => b.prioridad - a.prioridad || (a.id < b.id ? -1 : 1))) {
    const s = c.size || 44, w = medir(c.texto, s) + s * 0.8, h = s * 1.45, gap = c.gap ?? 22;
    let ok = null;
    for (const [dx, dy] of c.area ? [[0, 0], ...POS] : POS) {   // áreas (países): primero centrada sobre su ancla
      const bx = dx > 0 ? c.x + gap * dx : dx < 0 ? c.x + gap * dx - w : c.x - w / 2;
      const by = dy > 0 ? c.y + gap * dy : dy < 0 ? c.y + gap * dy - h : c.y - h / 2;
      const caja = { x: bx, y: by, w, h };
      if (bx < margen || by < margen || bx + w > W - margen || by + h > H - margen) continue;
      if (ocupado.some((o) => overlapArea(caja, o) > 0)) continue;
      ok = { id: c.id, caja, texto: c.texto, size: s }; break;
    }
    if (ok) { puestas.push(ok); ocupado.push(ok.caja); } else fuera.push({ id: c.id, motivo: 'sin lugar libre (UI/subtítulo/héroe/otra etiqueta)' });
  }
  return { puestas, fuera };
}
export function dibujarEtiqueta(g, e, alfa = 1, { fuente = (s) => `900 ${s}px Inter`, tinta = '#FFFFFF', fondo = 'rgba(10,20,35,0.72)' } = {}) {
  if (alfa <= 0) return; const { caja, texto, size } = e, B = abrirBloque('etiqueta', { id: e.id });
  g.save(); g.globalAlpha = alfa; g.fillStyle = fondo; const r = caja.h / 2;
  g.beginPath(); g.moveTo(caja.x + r, caja.y); g.arcTo(caja.x + caja.w, caja.y, caja.x + caja.w, caja.y + caja.h, r); g.arcTo(caja.x + caja.w, caja.y + caja.h, caja.x, caja.y + caja.h, r);
  g.arcTo(caja.x, caja.y + caja.h, caja.x, caja.y, r); g.arcTo(caja.x, caja.y, caja.x + caja.w, caja.y, r); g.closePath(); g.fill();
  g.fillStyle = tinta; g.font = fuente(size); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(texto, caja.x + caja.w / 2, caja.y + caja.h / 2 + size * 0.04);
  g.restore(); cerrarBloque(B);
}

/** TÍTULO/SUBTÍTULO dentro de márgenes seguros (tanda 4: «DE AQUÍ A ALLÁ» se cortaba en los bordes). Ajusta el tamaño
 *  para que el texto entre en caja.w − 2·pad; si ni al mínimo entra, parte en 2 líneas. medir(texto, size) → px.
 *  Devuelve {lineas, size} (nunca un texto más ancho que la caja). */
export function ajustarTexto(texto, caja, medir, { sizeMax = 112, sizeMin = 72, pad = 36 } = {}) {
  const disp = caja.w - 2 * pad, ws = String(texto).split(/\s+/);
  for (let s = sizeMax; s >= sizeMin; s -= 2) if (medir(texto, s) <= disp) return { lineas: [texto], size: s };
  let best = null;
  for (let i = 1; i < ws.length; i++) { const a = ws.slice(0, i).join(' '), b = ws.slice(i).join(' '), m = Math.max(medir(a, sizeMax), medir(b, sizeMax)); if (!best || m < best.m) best = { m, l: [a, b] }; }
  if (!best) return { lineas: [texto], size: Math.max(8, Math.floor(sizeMin * disp / medir(texto, sizeMin))) };
  for (let s = sizeMax; s >= 8; s -= 2) if (Math.max(...best.l.map((l) => medir(l, s))) <= disp) return { lineas: best.l, size: s };
  return { lineas: best.l, size: 8 };
}

// ---------------------------------------------------------------------------------------------
// 8 · VETO (sobre la secuencia de cámaras/etiquetas que realmente salen)
// ---------------------------------------------------------------------------------------------
/** muestras: [{t, cam (de camaraEn), etiquetas:[{id, caja, alfa}], destino?:{x,y}}]. */
export function checkMapa(muestras, { vetos = [], velMax = MAPA.velMaxPx, velEtiqueta = MAPA.velEtiqueta, bucle = true } = {}) {
  const out = [], f = (nivel, msg) => out.push({ nivel, msg });
  const rapidas = muestras.filter((m) => m.cam.vel > velMax);
  if (rapidas.length) f('FAIL', `cámara a ${Math.max(...rapidas.map((m) => m.cam.vel)).toFixed(0)} px/fotograma (> ${velMax}) en ${rapidas.length} fotogramas: mareo, no viaje`);
  const agg = new Map(), nota = (k, nivel, msg, t) => { const a = agg.get(k); if (a) a.n++; else agg.set(k, { nivel, msg, t, n: 1 }); };
  for (const m of muestras) for (const e of m.etiquetas || []) {
    if (e.alfa > 0.5 && m.cam.vel > velEtiqueta) nota('vuelo:' + e.id, 'ALERTA', `etiqueta «${e.id}» visible con la cámara en vuelo`, m.t);
    for (const z of [...vetos, ...UI_ZONES]) if (e.alfa > 0.05 && overlapArea(e.caja, z) > 0) nota(`tapa:${e.id}:${z.id}`, 'FAIL', `etiqueta «${e.id}» tapa ${z.id || 'zona vetada'}`, m.t);
  }
  for (const a of agg.values()) f(a.nivel, `${a.msg} (desde t=${a.t.toFixed(2)}, ${a.n} fotogramas)`);
  for (const m of muestras) if (m.destino && m.revelando && (m.destino.x < 0 || m.destino.x > W || m.destino.y < 0 || m.destino.y > H)) { f('FAIL', `t=${m.t.toFixed(2)}: se revela un dato fuera de pantalla`); break; }
  if (bucle && muestras.length > 1) {
    const a = muestras[0].cam, b = muestras[muestras.length - 1].cam;
    if (distAng(a, b) > 0.002 || Math.abs(Math.log(a.w / b.w)) > 0.01) f('FAIL', 'el último fotograma no vuelve a la cámara del frame 0 (bucle)');
  }
  return out;
}
