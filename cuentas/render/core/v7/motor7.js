// motor7.js (tanda 7b.3) — motor «plano-historia» v7 (2D). arrancar7(...) expone la MISMA API `OP` que v5/v6 (duration, draw, frame, veto, planos, fits, captions, bench)
// más OP.beats(), OP.cajas(t) (cajas REALES por píxeles) y OP.soloPieza(id). main.js solo llama aquí si E.mundo.v === 7.
// Orden de dibujo: cámara → lugar (capas d ≤ 1, vivo, luz v6) → sombras → piezas de capa media → sujetos con luz de borde → capa de frente y partículas → atmósfera → transición → fx → etiqueta → subtítulo.
// `?off=` (se mide qué paga): borde, sombra, frente, particulas, trans, horno, luz, ahorros.
import { W, H, ctx, clamp, lerp, eob, TAU, rnd } from '../lib.js';
import { T, lineWords } from '../timing.js';
import { buildCaptions, drawCaption, captionList, captionFits } from '../captions.js';
import { grain, vinetaRapida, atmosphereRapida, atmosphere, channelTintRapido, channelTint, vignette } from '../fx.js';
import { paralajeHorno } from '../../paralaje.js';
import { hornoActivo, horno } from '../horno.js';
import { luz, luzActiva } from '../luz.js';
import { CAP_ZONES, captionBox, overlapArea, UI_ZONES } from '../caption-zone.js';
import { planificar7, TRANS, buscarPalabra, norm, LEAD } from './plano7.js';
import { sombra, sujeto, dibujarDestello, luminancia } from './luz7.js';
import { SUELO } from './lugares.js';

const eio = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const TD = { barrido: 0.3, empuje: 0.4, objeto: 0.45 }, VELO_T = 0.08, VELO_A = 0.85, ZONA = CAP_ZONES.top7, ETQ = { y: 580, x: 470, maxW: 860, size: 76 }, CROP = { x: 0, y: 240, w: 1080, h: 1440 };

export async function arrancar7({ G, E, OP, cv, RS, OFF, ID }) {
  if (OFF.has('horno')) hornoActivo(false); if (OFF.has('luz')) luzActiva(false);
  const tj = await (await fetch(`./build/${ID}/timing.json?x=${Date.now()}`)).json();
  buildCaptions(G);
  const { beats: BT, avisos, resumen } = planificar7(G, E, T, { palabrasReales: !!tj.words_reales }), L = E.lugares, M = E.mundo;
  const OCULTAS = new Set(), CALIENTES = new Set(); let SOLO = null, SIN_ETQ = false, SIN_FX = false, SIN_CAP = false, MEDIDAS = null;
  const pix = () => ctx.getImageData(0, 0, cv.width, cv.height).data;
  const cic = (per) => T.dur / Math.max(1, Math.round(T.dur / per));
  const beatEn = (t) => { let j = BT.length - 1; while (j > 0 && BT[j].at > t) j--; return j; };

  // ---------- etiqueta: una por beat, banda y 520–640, de 54 px o más (se achica para caber en 860 px) ----------
  const fuente = (px) => `900 ${px}px Inter`;
  ctx.save(); ctx.letterSpacing = '-1px';
  BT.forEach((b) => { if (!b.etiqueta) return; const tx = b.etiqueta.texto.toUpperCase(); ctx.font = fuente(ETQ.size); const w = ctx.measureText(tx).width; b.etiqueta.size = Math.round(ETQ.size * Math.min(1, ETQ.maxW / w)); b.etiqueta.w = Math.min(w, ETQ.maxW) + 70; });
  ctx.restore();
  function dibujarEtiqueta(t, b) {
    const e = b.etiqueta; if (!e || SIN_ETQ || t < e.t) return;
    const u = clamp((t - e.t) / 0.3), tx = e.texto.toUpperCase();
    ctx.save(); ctx.globalAlpha = eio(u); ctx.translate(ETQ.x, ETQ.y + 24 * (1 - eob(u))); ctx.font = fuente(e.size); ctx.letterSpacing = '-1px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.fillStyle = 'rgba(10,14,24,0.62)'; ctx.beginPath(); ctx.roundRect(-e.w / 2, -e.size * 0.78, e.w, e.size * 1.56, 38); ctx.fill();
    ctx.lineWidth = 12; ctx.strokeStyle = '#1C1C22'; ctx.strokeText(tx, 0, 4); ctx.fillStyle = '#FFFFFF'; ctx.fillText(tx, 0, 4); ctx.letterSpacing = '0px'; ctx.restore();
  }

  // ---------- partículas (motas lentas, función pura de t) ----------
  function motas(t) {
    ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.22)';
    for (let i = 0; i < 24; i++) { const r = (k) => rnd(i * 5 + k), v = 26 + 22 * r(1), x = (r(2) * 1300 - 110 + Math.sin(t * 0.5 + i) * 18 - t * (8 + 6 * r(3))) % 1300, y = ((r(4) * 2200 - v * t) % 2200 + 2200) % 2200 - 140;
      ctx.beginPath(); ctx.arc(((x % 1300) + 1300) % 1300 - 110, y, 4 + 5 * r(5), 0, TAU); ctx.fill(); }
    ctx.restore();
  }

  // ---------- una escena (un beat) ----------
  const hidden = (p) => OCULTAS.has(p.id) || (SOLO && SOLO !== p.id);
  function entrada(p, b, S, fn) {   // la pieza entra en su palabra: alfa y rebote suave de 0,35 s alrededor de su base
    if (hidden(p)) return; const t0 = b.tp[p.id]; if (S.t < t0) return; const tf = b.tf?.[p.id], sal = tf == null ? 1 : 1 - clamp((S.t - tf) / 0.15); if (sal <= 0) return;   // relevo: sale en 0,15 s cuando entra la siguiente
    const u = t0 <= 1e-6 || p.sinEntrada ? 1 : clamp((S.t - t0) / 0.35), cx = p.caja.x + p.caja.w / 2, by = p.base ?? SUELO, k = 0.82 + 0.18 * eob(u);   // lo que ya está en el fotograma 0 (gancho) nace completo: sin pop-in
    ctx.save(); ctx.globalAlpha *= eio(u) * sal; ctx.translate(cx, by); ctx.scale(k, k); ctx.translate(-cx, -by); fn({ ...S, tPieza: t0, u }); ctx.restore();
  }
  let CAM_FIJA = null;   // medidas de 7e: la cámara queda quieta en un instante (el vaivén y el empuje moverían las siluetas delgadas aunque la pieza no haga nada)
  const camEn = (t0, b) => { const t = CAM_FIJA ?? t0, ph = TAU * t, u = eio(clamp((t - b.at) / Math.max(1e-3, b.end - b.at)));
    return [lerp(b.cam0[0], b.cam1[0], u) + 8 * Math.sin(ph / cic(9.1)), lerp(b.cam0[1], b.cam1[1], u) + 6 * Math.sin(ph / cic(8.3)), lerp(b.cam0[2], b.cam1[2], u) * (1 + 0.012 * Math.sin(ph / cic(7.2)))]; };
  function escena(t, b, atm = true) {
    const lug = L[b.lugar], cam = camEn(t, b);
    const S = { t, at: b.at, end: b.end, lt: t - b.at, cam, suelo: SUELO, cic, clave: lug.clave, beat: b, ctx, RS, off3d: OFF.has('3d'), toma: b.toma };
    ctx.save(); ctx.fillStyle = lug.tono.dom; ctx.fillRect(-1, -1, W + 2, H + 2); ctx.restore();   // red de seguridad: ningún píxel conserva el fotograma anterior aunque una capa deje un hueco (pasó con la cámara alta: medido)
    if (lug.tipo === '3d') lug.render(S);   // 7f: el fondo de la toma 3D se pega a pantalla completa; las piezas 2D van encima con la cámara del beat
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(cam[2], cam[2]); ctx.translate(-cam[0], -cam[1]);
    lug.capas.forEach((c, i) => { if (c.d <= 1) paralajeHorno(S, c, `${ID}|${b.lugar}|${i}`, RS); });
    if (lug.vivo) lug.vivo(S); if (lug.tipo !== '3d') luz(S, lug.luz, `${ID}|${b.lugar}|luz`);
    const piezas = b.piezas, de = (capa) => piezas.filter((p) => p.capa === capa);
    if (!OFF.has('sombra')) for (const p of de('sujeto')) entrada(p, b, S, () => sombra(p.caja, p.base ?? SUELO, lug.clave));
    for (const p of de('media')) entrada(p, b, S, (S2) => p.dibuja(S2));
    for (const p of de('sujeto')) entrada(p, b, S, (S2) => sujeto(cv, p.caja, p.base ?? SUELO, lug.clave, lug.suelo, () => p.dibuja(S2), { borde: !OFF.has('borde') }));
    if (!OFF.has('frente')) lug.capas.forEach((c, i) => { if (c.d > 1) paralajeHorno(S, c, `${ID}|${b.lugar}|${i}`, RS); });
    for (const p of de('frente')) entrada(p, b, S, (S2) => p.dibuja(S2));
    if (!OFF.has('particulas')) motas(t);
    ctx.restore();
  }
  const pantallaDe = (b) => { const p = b.piezas.find((q) => q.principal) || b.piezas[0], c = p ? [p.caja.x + p.caja.w / 2, p.caja.y + p.caja.h / 2] : [540, 1100]; return b.objeto ?? [(c[0] - b.cam0[0]) * b.cam0[2] + 540, (c[1] - b.cam0[1]) * b.cam0[2] + 960]; };

  // ---------- fotograma ----------
  function draw(t) {
    t = clamp(t, 0, T.dur - 1e-4);
    ctx.setTransform(RS, 0, 0, RS, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.letterSpacing = '0px'; ctx.filter = 'none';
    const j = beatEn(t), b = BT[j], pr = j ? BT[j - 1] : null, nx = BT[j + 1], tr = b.trans, e = TD[tr] ? eio(clamp((t - b.at) / TD[tr])) : 1;
    if (pr && TD[tr] && !OFF.has('trans') && t - b.at < TD[tr]) {   // transición: el beat anterior sigue vivo debajo mientras el nuevo entra
      if (tr === 'barrido') { escena(t, pr); ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W * e, H); ctx.clip(); escena(t, b); ctx.restore(); ctx.save(); ctx.globalAlpha = 1 - e * e; ctx.fillStyle = L[b.lugar].tono.acento; ctx.fillRect(W * e - 8, 0, 16, H); ctx.restore(); }
      else if (tr === 'empuje') { ctx.save(); ctx.translate(-W * e, 0); escena(t, pr, false); ctx.restore(); ctx.save(); ctx.translate(W * (1 - e), 0); escena(t, b); ctx.restore(); }
      else { const [ox, oy] = pantallaDe(b), R = e * Math.hypot(W, H); escena(t, pr); ctx.save(); ctx.beginPath(); ctx.arc(ox, oy, R, 0, TAU); ctx.clip(); escena(t, b); ctx.restore(); ctx.save(); ctx.globalAlpha = 1 - e; ctx.strokeStyle = L[b.lugar].tono.acento; ctx.lineWidth = 22; ctx.beginPath(); ctx.arc(ox, oy, R, 0, TAU); ctx.stroke(); ctx.restore(); }
    } else escena(t, b);
    ctx.setTransform(RS, 0, 0, RS, 0, 0); ctx.globalAlpha = 1;
    { const v = OFF.has('trans') ? null : tr === 'color' && t - b.at < VELO_T ? { a: 1 - (t - b.at) / VELO_T, c: L[b.lugar].tono.dom } : nx && nx.trans === 'color' && nx.at - t < VELO_T ? { a: 1 - (nx.at - t) / VELO_T, c: L[nx.lugar].tono.dom } : null;   // transición color: velo del dom del lugar nuevo, rampa a ambos lados del corte
      if (v) { ctx.globalAlpha = VELO_A * v.a; ctx.fillStyle = v.c; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; } }
    if (!SIN_FX) { const f = E.fx || {}; if (f.tint) (OFF.has('ahorros') ? channelTint : channelTintRapido)(); if (f.vignette) (OFF.has('ahorros') ? vignette : vinetaRapida)(f.vignette); if (f.grain) grain(f.grain, 7); }
    for (const d of b.destellos) dibujarDestello(t, d.t, d, W, H);
    dibujarEtiqueta(t, b);
    if (!SIN_CAP) { ctx.globalAlpha = 1; drawCaption(t, ZONA.cy, { style: G.caption_style, v5: true, size: ZONA.size }); }
  }

  // ---------- medidas REALES (píxeles): cajas de piezas y etiqueta, solape, tamaño ----------
  const bbox = (A, B2) => {   // caja de lo que cambió entre dos dibujos. Se cuenta por celdas de 16 px con ≥ 20 % de píxeles distintos: el ruido suelto del rasterizado perezoso (píxeles aislados en bordes de degradados) no agranda la caja
    const w = cv.width, h = cv.height, C = 16, cw = Math.ceil(w / C), ch = Math.ceil(h / C), cnt = new Uint16Array(cw * ch);
    for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const i = (y * w + x) * 4; if (Math.abs(A[i] - B2[i]) + Math.abs(A[i + 1] - B2[i + 1]) + Math.abs(A[i + 2] - B2[i + 2]) > 24) cnt[((y / C) | 0) * cw + ((x / C) | 0)]++; }
    let n = 0, x0 = cw, y0 = ch, x1 = -1, y1 = -1; for (let cy = 0; cy < ch; cy++) for (let cx = 0; cx < cw; cx++) if (cnt[cy * cw + cx] >= 13) { n++; if (cx < x0) x0 = cx; if (cx > x1) x1 = cx; if (cy < y0) y0 = cy; if (cy > y1) y1 = cy; }
    return n ? { x: Math.round(x0 * C / RS), y: Math.round(y0 * C / RS), w: Math.round((x1 - x0 + 1) * C / RS), h: Math.round((y1 - y0 + 1) * C / RS) } : null; };
  const recorte = (c) => overlapArea(c, CROP) / (CROP.w * CROP.h);
  const tMed = (b) => Math.min(b.end - 0.06, Math.max(b.at + (TD[b.trans] ?? 0) + 0.05, b.at + 0.55, ...Object.values(b.tp).map((x) => x + 0.5), b.etiqueta ? b.etiqueta.t + 0.45 : 0));
  OP.cajas = (t) => {
    const j = beatEn(t), b = BT[j]; if (!CALIENTES.has(b.lugar)) { for (let k = 0; k < 8; k++) draw(t); CALIENTES.add(b.lugar); }   // MEDIDO: el canvas software de Chromium converge tras ~7 dibujos de un lugar (rasterizado perezoso de las capas horneadas); antes de eso dos dibujos iguales difieren en ~1000 px
    draw(t); const A = pix().slice(), out = [];
    for (const p of b.piezas) { if (t < b.tp[p.id]) continue; OCULTAS.add(p.id); draw(t); const c = bbox(A, pix()); OCULTAS.delete(p.id); if (c) out.push({ id: p.id, tipo: p.tipo, principal: !!p.principal, sobre: p.sobre, caja: c, recorte: +recorte(c).toFixed(3) }); }
    if (b.etiqueta && t >= b.etiqueta.t) { const e = b.etiqueta; out.push({ id: 'etiqueta', tipo: 'etiqueta', caja: { x: Math.round(ETQ.x - e.w / 2 - 6), y: Math.round(ETQ.y - e.size * 0.78 - 6), w: Math.round(e.w + 12), h: Math.round(e.size * 1.56 + 12) }, size: e.size }); }   // la etiqueta la dibuja el motor con geometría conocida: su caja sale de la declaración, como la del subtítulo
    draw(t); return out;
  };
  OP.soloPieza = (id) => { SOLO = id || null; };
  OP.gl = OP.gl || (() => null);   // 7f.3: lo reemplaza mundo3d.js al crear el renderizador

  // ---------- tanda 7e: puertas que miden lo que se ve (píxeles, no declaraciones) ----------
  // capa(id, t): lo que la pieza `id` aporta al fotograma en t = fotograma solo con ella − fotograma sin piezas (el fondo y su cámara se cancelan; etiqueta, fx y subtítulo son iguales en ambos)
  const calentar = (b, t) => { if (!CALIENTES.has(b.lugar)) { for (let k = 0; k < 8; k++) draw(t); CALIENTES.add(b.lugar); } };
  const sinPiezas = (t) => { SOLO = '__ninguna__'; draw(t); return pix().slice(); };
  const capaDe = (id, t, N0) => { SOLO = id; draw(t); const S1 = pix(), n = S1.length, R = new Int16Array(n); for (let i = 0; i < n; i++) R[i] = S1[i] - N0[i]; return R; };
  const huellaCaja = (id, t, N0) => { SOLO = id; draw(t); const S1 = pix().slice(); return bbox(S1, N0); };   // caja REAL (CSS px) de la pieza en t, por celdas
  const cambioEn = (Ra, Rb, c) => {   // fracción de píxeles de la caja `c` (CSS px) cuya capa cambia (suma de canales > 24)
    const w = cv.width, x0 = Math.max(0, Math.floor((c.x - 8) * RS)), x1 = Math.min(w, Math.ceil((c.x + c.w + 8) * RS)), y0 = Math.max(0, Math.floor((c.y - 8) * RS)), y1 = Math.min(cv.height, Math.ceil((c.y + c.h + 8) * RS)); let n = 0, d = 0;
    for (let y = y0; y < y1; y += 2) for (let x = x0; x < x1; x += 2) { const i = (y * w + x) * 4; n++; if (Math.abs(Ra[i] - Rb[i]) + Math.abs(Ra[i + 1] - Rb[i + 1]) + Math.abs(Ra[i + 2] - Rb[i + 2]) > 24) d++; }
    return n ? d / n : 0;
  };
  const unionC = (a, b2) => (!a ? b2 : !b2 ? a : { x: Math.min(a.x, b2.x), y: Math.min(a.y, b2.y), w: Math.max(a.x + a.w, b2.x + b2.w) - Math.min(a.x, b2.x), h: Math.max(a.y + a.h, b2.y + b2.h) - Math.min(a.y, b2.y) });
  /** cambio de la pieza `id` en el beat `b` alrededor del instante `tw` (su palabra): entre tw−0,3 y tw+0,5 s (recortado al beat y fuera de la transición de entrada) y lo que ya cambiaba antes de que la pieza entrara (tw−LEAD) */
  function cambioPieza(b, id, tw) {
    const j = BT.indexOf(b), repetida = j > 0 && BT[j - 1].piezas.some((q) => q.id === id), ini = b.at + (repetida ? (TD[b.trans] ?? 0) : 0) + 0.03, ta = Math.max(ini, tw - 0.3), tb = Math.min(b.end - 0.03, Math.max(tw + 0.5, ta + 0.35)); if (tb - ta < 0.2) return { ventana: [+ta.toFixed(2), +tb.toFixed(2)], cambio: 0, antes: 0, caja: null, sinVentana: true };
    calentar(b, ta); CAM_FIJA = (ta + tb) / 2; const Na = sinPiezas(ta), Nb = sinPiezas(tb), Ra = capaDe(id, ta, Na), Rb = capaDe(id, tb, Nb), caja = unionC(huellaCaja(id, ta, Na), huellaCaja(id, tb, Nb));
    if (!caja) { CAM_FIJA = null; return { ventana: [+ta.toFixed(2), +tb.toFixed(2)], cambio: 0, antes: 0, caja: null }; }
    const tp = tw - LEAD - 0.02; let antes = 0, vacuo = true; if (tp - ta > 0.08) { vacuo = false; const Np = sinPiezas(tp), Rp = capaDe(id, tp, Np); antes = cambioEn(Ra, Rp, caja); }
    CAM_FIJA = null; return { ventana: [+ta.toFixed(2), +tb.toFixed(2)], cambio: +cambioEn(Ra, Rb, caja).toFixed(3), antes: +antes.toFixed(3), antesVacuo: vacuo, caja };
  }
  const sinFx = (fn) => { const f = SIN_FX, c = SIN_CAP; SIN_FX = true; SIN_CAP = true; try { return fn(); } finally { SIN_FX = f; SIN_CAP = c; SOLO = null; } };   // sin grano, tinte ni subtítulo: lo que se mide es la pieza
  OP.veCambio = () => sinFx(() => {   // cada `ve` del guion → pieza que lo cumple → píxeles que cambian en su caja alrededor de su palabra
    const out = [];
    G.lines.forEach((l, i) => { const ws = lineWords(i), bs = BT.filter((b) => b.linea === i);
      for (const v of l.ve || []) { const w = buscarPalabra(v.en, ws); let hallado = null;
        for (const b of bs) { const cum = (p) => p.cumple === v.que && norm(p.en || b.en || '') === norm(v.en); const p = b.piezas.find(cum);
          if (p) { hallado = { b, id: p.id, tipo: p.tipo }; break; }
          if (v.que === 'etiqueta' && b.etiqueta && norm(b.etiqueta.en || '') === norm(v.en)) { hallado = { b, id: 'etiqueta', tipo: 'etiqueta' }; break; }
          if (b.cumple.some((c) => c.que === v.que && norm(c.en) === norm(v.en))) {   // cumplido «por beat»: la pieza que lo hace, por orden: actor (sujeto/acción, o el que actúa en esa palabra) → pieza de ese `que` → pieza con esa palabra → rótulo → la primera que no es actor
            const w0 = norm(String(v.en).split(/\s+/)[0]), act = b.piezas.filter((x) => x.tipo === 'actor'), conW = act.find((x) => x.actua && [...String(x.actua).matchAll(/@w:(\S+)/g)].some((m) => norm(m[1]) === w0));
            const q = (['sujeto', 'accion'].includes(v.que) ? conW || act[0] : conW) || b.piezas.find((x) => x.cumple === v.que && x.tipo !== 'actor') || b.piezas.find((x) => norm(x.en || '') === norm(v.en)) || (v.que === 'etiqueta' ? b.piezas.find((x) => x.texto) : null) || b.piezas.find((x) => x.tipo !== 'actor') || b.piezas[0];
            hallado = { b, id: q.id, tipo: q.tipo, porBeat: true }; break; } }
        const base = { linea: l.id, que: v.que, en: v.en, t: w ? +w.s.toFixed(2) : null };
        if (!hallado || !w) { out.push({ ...base, pieza: null, ok: false, motivo: 'sin pieza' }); continue; }
        const { b, id, tipo } = hallado, actorV = tipo === 'actor', umbral = actorV ? 0.08 : 0.15; let r;
        if (id === 'etiqueta') { const e = b.etiqueta, ta = Math.max(b.at + (TD[b.trans] ?? 0) + 0.03, w.s - 0.3), tb = Math.min(b.end - 0.03, w.s + 0.5); calentar(b, ta);
          const A = sinPiezas(ta), B2 = sinPiezas(tb), c = { x: ETQ.x - e.w / 2, y: ETQ.y - e.size * 0.78, w: e.w, h: e.size * 1.56 }; r = { ventana: [+ta.toFixed(2), +tb.toFixed(2)], cambio: +cambioEn(Int16Array.from(A), Int16Array.from(B2), c).toFixed(3), antes: 0, antesVacuo: true, caja: c }; }
        else r = cambioPieza(b, id, w.s);
        const m = []; if (r.cambio < umbral) m.push(`cambia ${(100 * r.cambio).toFixed(1)} % de su caja (mínimo ${100 * umbral} %)`); if (!actorV && r.antes > 0.03) m.push(`ya cambia ${(100 * r.antes).toFixed(1)} % antes de su palabra (máximo 3 %)`);
        out.push({ ...base, beat: b.id, pieza: id, tipoPieza: actorV ? 'actor' : tipo, porBeat: !!hallado.porBeat, ventana: r.ventana, cambio: r.cambio, antes: r.antes, antesVacuo: r.antesVacuo, umbral, ok: m.length === 0, motivo: m.join('; ') }); } });
    SOLO = null; draw(0.01); return out;
  });
  /** 7e.3: cada gesto `@w:palabra` de un actor cambia su silueta ≥ 8 % de su caja entre tw−0,3 y tw+0,5 s */
  OP.actuacionPix = () => sinFx(() => {
    const out = [];
    for (const b of BT) for (const p of b.piezas) { if (p.tipo !== 'actor' || !p.actua) continue;
      const ws = lineWords(b.linea), gs = String(p.actua).split(';').map((x) => x.trim()).filter(Boolean).map((x) => (x.match(/@w:(\S+)/) || [])[1]).filter(Boolean);
      for (const g of gs) { const w = buscarPalabra(g, ws) || ws.find((x) => norm(x.w) === norm(g)); if (!w) { out.push({ beat: b.id, actor: p.id, palabra: g, ok: false, motivo: 'palabra no hallada' }); continue; }
        const r = cambioPieza(b, p.id, w.s); out.push({ beat: b.id, actor: p.id, palabra: g, t: +w.s.toFixed(2), ventana: r.ventana, cambio: r.cambio, ok: r.cambio >= 0.08, motivo: r.cambio >= 0.08 ? '' : `la silueta cambia ${(100 * r.cambio).toFixed(1)} % de su caja (mínimo 8 %)` }); } }
    SOLO = null; draw(0.01); return out;
  });
  OP.costuraPix = () => {   // 7e.5: último y primer fotograma del mundo (sin subtítulo ni fx), diferencia media del canal rojo como medir.mjs
    const f = SIN_FX, c = SIN_CAP; SIN_FX = true; SIN_CAP = true; calentar(BT[0], 0); draw(0); const A = pix().slice(); calentar(BT[BT.length - 1], T.dur - 0.02); draw(T.dur - 1 / 60); const B2 = pix(); let s = 0, n = 0; for (let i = 0; i < A.length; i += 4) { s += Math.abs(A[i] - B2[i]); n++; }
    SIN_FX = f; SIN_CAP = c; return +(s / n).toFixed(2);
  };
  const medir = () => {
    if (MEDIDAS) return MEDIDAS;
    const sub = captionBox('top7', 2), beats = [], fails = [], veto = [], caras = [];
    for (const b of BT) {
      const t = tMed(b), cs = OP.cajas(t), f = [], v = [], etq = cs.find((c) => c.tipo === 'etiqueta'), ps = cs.filter((c) => c.tipo !== 'etiqueta');
      for (const c of ps) {
        if (overlapArea(c.caja, sub) > 0) { f.push(`[v7/solape] ${b.id}: la pieza «${c.id}» toca el subtítulo`); v.push({ beat: b.id, zona: 'top7', contra: c.id }); }
        if (etq && overlapArea(c.caja, etq.caja) > 0) f.push(`[v7/solape] ${b.id}: la pieza «${c.id}» toca la etiqueta`);
        for (const u of UI_ZONES) if (overlapArea(c.caja, u) > 0) f.push(`[v7/solape] ${b.id}: la pieza «${c.id}» toca la zona de UI ${u.id}`);
        if (c.principal && c.recorte < 0.25) f.push(`[v7/tamano] ${b.id}: la pieza principal «${c.id}» ocupa ${(100 * c.recorte).toFixed(1)} % del recorte 3:4 (mínimo 25 %)`);
        if ((c.tipo === 'numero' || c.tipo === 'fecha') && c.recorte < 0.12) f.push(`[v7/tamano] ${b.id}: el ${c.tipo} «${c.id}» ocupa ${(100 * c.recorte).toFixed(1)} % del recorte 3:4 (mínimo 12 %)`);
      }
      if (etq) { if (overlapArea(etq.caja, sub) > 0) f.push(`[v7/solape] ${b.id}: la etiqueta toca el subtítulo`); for (const u of UI_ZONES) if (overlapArea(etq.caja, u) > 0) f.push(`[v7/solape] ${b.id}: la etiqueta toca la zona de UI ${u.id}`); if (etq.size < 54) f.push(`[v7/tamano] ${b.id}: el texto de la etiqueta mide ${etq.size} px (mínimo 54)`); }
      for (let a = 0; a < ps.length; a++) for (let c = a + 1; c < ps.length; c++) { if (ps[a].sobre === ps[c].id || ps[c].sobre === ps[a].id) continue; const s = overlapArea(ps[a].caja, ps[c].caja), m = Math.min(ps[a].caja.w * ps[a].caja.h, ps[c].caja.w * ps[c].caja.h); if (m && s / m > 0.15) f.push(`[v7/solape] ${b.id}: «${ps[a].id}» y «${ps[c].id}» se solapan ${Math.round(100 * s / m)} % (máximo 15 %)`); }
      for (const m of caraLibre(b)) { caras.push(m); if (m.frac > 0.03) f.push(`[v7/cara-tapada] ${b.id}: «${m.pieza}» tapa la cara de «${m.actor}» (${(100 * m.frac).toFixed(1)} % de la cara a ${m.t.toFixed(2)} s; máximo 3 %)`); }
      beats.push({ id: b.id, t: +t.toFixed(2), cajas: cs, fails: f }); fails.push(...f); veto.push(...v);
    }
    return (MEDIDAS = { beats, fails, veto, caras });
  };
  // El protagonista puede tocar o recibir objetos (sombrero, rayo, trébol en la mano): las piezas con `sobre: <actor>` no cuentan en el solape de 15 % contra ese actor,
  // pero NO pueden tapar su cara: se mide en píxeles (con y sin esas piezas) dentro del círculo de la cara, en varios instantes de su vida.
  function caraLibre(b) {
    const out = [], sob = b.piezas.filter((p) => p.sobre); if (!sob.length) return out;
    for (const p of sob) { const ac = b.piezas.find((q) => q.id === p.sobre && q.cara); if (!ac) continue;
      const t0 = b.tp[p.id], ts = [0.1, 0.25, 0.45, 0.7].map((d) => t0 + d).filter((t) => t < b.end - 0.04 && t > b.at + (TD[b.trans] ?? 0) + 0.02); let peor = 0, tp = ts[0] ?? t0;
      for (const t of ts) { if (!CALIENTES.has(b.lugar)) { for (let k = 0; k < 8; k++) draw(t); CALIENTES.add(b.lugar); }
        draw(t); const A = pix().slice(); OCULTAS.add(p.id); draw(t); const B2 = pix(); OCULTAS.delete(p.id);
        const cam = camEn(t, b), cr = ac.cara(), cx = ((cr.x - cam[0]) * cam[2] + W / 2) * RS, cy = ((cr.y - cam[1]) * cam[2] + H / 2) * RS, rr = cr.r * cam[2] * RS; let n = 0, d = 0;
        for (let y = Math.floor(cy - rr); y <= cy + rr; y++) for (let x = Math.floor(cx - rr); x <= cx + rr; x++) { if (Math.hypot(x - cx, y - cy) > rr) continue; const i = (y * cv.width + x) * 4; n++; if (Math.abs(A[i] - B2[i]) + Math.abs(A[i + 1] - B2[i + 1]) + Math.abs(A[i + 2] - B2[i + 2]) > 150) d++; }
        if (n && d / n > peor) { peor = d / n; tp = t; } }
      draw(ts[0] ?? b.at); out.push({ beat: b.id, pieza: p.id, actor: ac.id, t: tp, frac: +peor.toFixed(3) }); }
    return out;
  }
  OP.medidas = () => medir();
  const lumFrame = () => { const d = pix(); let s = 0, n = 0; for (let i = 0; i < d.length; i += 16) { s += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; n++; } return s / n / 255; };
  OP.saltos = () => {   // salto de luminancia de los velos de color y de los destellos (≤ 0,25)
    const out = [];
    BT.forEach((b, j) => { if (b.trans === 'color' && b.lugar !== BT[j - 1].lugar) { draw(b.at - VELO_T - 0.02); const l0 = lumFrame(); draw(b.at); const l1 = lumFrame(); draw(b.at + VELO_T + 0.02); const l2 = lumFrame(), dif = Math.abs(l1 - (l0 + l2) / 2); out.push({ id: b.id, tipo: 'color', lum: [l0, l1, l2].map((x) => +x.toFixed(3)), dif: +dif.toFixed(3), ok: dif <= 0.25 }); }
      for (const d of b.destellos) { draw(d.t - 0.03); const l0 = lumFrame(); draw(d.t + 0.06); const l1 = lumFrame(); out.push({ id: b.id, tipo: 'destello', lum: [l0, l1].map((x) => +x.toFixed(3)), dif: +Math.abs(l1 - l0).toFixed(3), ok: Math.abs(l1 - l0) <= 0.25 }); } });
    return out;
  };
  OP.mundoColor = () => {   // color dominante REAL de cada lugar (sin piezas ni etiqueta) contra su tono.dom
    const out = [], vistos = new Set(), prev = SOLO, fx = SIN_FX; SOLO = '__ninguna__'; SIN_ETQ = true; SIN_CAP = true;
    for (const b of BT) { if (vistos.has(b.lugar)) continue; vistos.add(b.lugar); draw(Math.min(b.end - 0.05, b.at + 0.75)); const d = pix(), h = L[b.lugar].tono.dom, c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
      let R = 0, Gg = 0, Bb = 0, n = 0, near = 0; for (let i = 0; i < d.length; i += 16) { R += d[i]; Gg += d[i + 1]; Bb += d[i + 2]; n++; if (Math.hypot(d[i] - c[0], d[i + 1] - c[1], d[i + 2] - c[2]) / 441.67 <= 0.2) near++; }
      const dist = Math.hypot(R / n - c[0], Gg / n - c[1], Bb / n - c[2]) / 441.67; out.push({ lugar: b.lugar, dom: h, media: [R / n, Gg / n, Bb / n].map(Math.round), dist: +dist.toFixed(3), share: +(near / n).toFixed(3), ok: dist <= 0.15 && near / n >= 0.3 }); }
    SOLO = prev; SIN_ETQ = false; SIN_CAP = false; SIN_FX = fx; return out;
  };

  // ---------- API OP (la de v5/v6) ----------
  OP.duration = () => T.dur; OP.draw = draw;
  OP.frame = (t, q = 0.92) => { draw(t); return cv.toDataURL('image/jpeg', q); };
  OP.veto = () => { const m = medir(); return { ok: m.veto.length === 0, fails: m.veto, resolved: [] }; };
  OP.planos = () => G.lines.map((l, i) => { const bs = BT.filter((b) => b.linea === i); return { id: l.id, at: +bs[0].at.toFixed(3), end: +bs[bs.length - 1].end.toFixed(3), kw: +bs[0].at.toFixed(3), hilo: null, hace: null, cambio: null, cap: 'top7', hero: null, dataBox: null, v: 7, beats: bs.length }; });
  OP.beats = () => BT.map((b) => ({ tm: +tMed(b).toFixed(2), id: b.id, linea: b.lid, at: +b.at.toFixed(3), end: +b.end.toFixed(3), dur: +b.dur.toFixed(2), lugar: b.lugar, encuadre: b.encuadre, trans: b.trans, piezas: b.piezas.map((p) => p.id), etiqueta: b.etiqueta ? b.etiqueta.texto : null, destellos: b.destellos.length }));
  OP.resumen = () => resumen; OP.avisos = () => avisos;
  OP.fits = () => captionFits({ size: ZONA.size });
  OP.captions = () => captionList().map((c) => ({ s: +c.s.toFixed(3), e: +c.e.toFixed(3), text: c.words.map((w) => (w.hi ? '*' : '') + w.txt).join(' ') }));
  OP.capAlpha = () => 1;
  OP.horno = () => horno();
  OP.bench = (n = 600, t0 = 0) => { const dt = 1 / 60, lim = T.dur - 1e-3; for (let k = 0; k < 10; k++) { draw(Math.min(lim, t0 + k * dt)); ctx.getImageData(0, 0, 1, 1); }
    const a = performance.now(); for (let k = 0; k < n; k++) { draw(Math.min(lim, t0 + (10 + k) * dt)); ctx.getImageData(0, 0, 1, 1); } return (performance.now() - a) / n; };
  OP.ready = true;
}
