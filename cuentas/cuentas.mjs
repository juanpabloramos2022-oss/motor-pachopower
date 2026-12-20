#!/usr/bin/env node
// cuentas.mjs — libro de cuentas del guion: qué pregunta abre cada frase, cuál paga y qué premio entrega.
// Las 8 piezas del reel se vuelven 4 cuentas que se miden en segundos reales, no casillas:
//   promesa pagada · siempre una pregunta viva · premios sin huecos (y uno antes de la zona de fuga) · bucle final→principio.
//
//   node cuentas/cuentas.mjs check guion.json [--voz dir/] [--historial cuentas/historial.json]   PASS / REVIEW / FAIL + tira
//   node cuentas/cuentas.mjs marcas guion.json > marcas.json        eventos con segundo (para cruzar con la curva de retención)
//   node cuentas/cuentas.mjs svg a.json [b.json ...] > escalera.svg  escalera visual (comparación hoy vs nuevo)
//   node cuentas/cuentas.mjs tiempos guion.json                      tiempos por frase (estimados o reales)
//   node cuentas/cuentas.mjs reparto guion.json                      reparto 2D/3D por frase y presupuesto de render (v7)
//
// Tiempos: si la frase trae `t: [ini, fin]` se usan; con --voz dir/ se leen las duraciones reales de dir/L01.wav…
// (VOZ-3 frase por frase); si no, se estiman con el modelo ajustado a 55 frases reales de VOZ-3 (error típico ±0,36 s).
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
// Umbrales: viven aquí y en cuentas.config.json (el analista mueve la zona de fuga cuando haya curvas reales).
export const CFG = {
  promesaMax: 9,          // s: la promesa termina antes de esto
  primerPremio: 13,       // s: primer premio ≥2 DESPUÉS del gancho termina antes de esto (retencion.md pedía <15)
  huecoMax: 8,            // s: entre dos premios cualquiera (hasta el payoff)
  escalon: 15,            // s: entre dos premios ≥2
  fuga: [16, 21],         // s: zona media de salida medida (proxy IG 17-dic). Antes: abrir/reabrir; dentro: premio ≥2
  abrirAntes: 8,          // s: la (re)apertura empieza en [fuga0 - abrirAntes, fuga0]
  vidaMin: 4,             // s: una pregunta no se paga entera antes de vivir esto (si no, no hubo curiosidad)
  contextoMax: 1,         // frases seguidas sin abrir, pagar ni premiar
  payoffMin: 0.55,        // fracción del video donde empieza el payoff, como mínimo
  durMin: 45, durMax: 75,
  palabras: [4, 11],
  similitudGancho: 0.6,   // ninguna frase posterior repite el gancho (Jaccard de palabras de contenido)
  muletillas: ['pero espera', 'lo más loco', 'pero eso no es todo', 'y además', 'no te lo vas a creer', 'atención', 'quédate hasta el final', 'spoiler'],
  prohibidas: ['¿sabías que', 'sabías que', '¿te has preguntado', 'el secreto oculto de'],
  historialN: 6,          // anti-plantilla: contra los últimos N guiones
  huellaIguales: 4,       // de 7 rasgos de la huella, tantos iguales a un mismo guion reciente = REVIEW
  // 6 · diálogo (tanda 4): escritura y temporización para VOZ-3 frase por frase
  promesaIdx: 1,          // la promesa vive en las 2 primeras frases (índice 0 o 1)
  claveLectura: 0.6,      // s: el cambio visual que dispara la clave debe verse al menos esto antes de la frase siguiente
  huecoVozMax: 600,       // ms: hueco entre frases; más es aire muerto (micropausa audible)
  pausaPayoff: [250, 500],// ms: la «toma» antes del payoff
  silabasSeg: [4.0, 7.8], // ritmo de la frase hablada
  metronomo: 0.08,        // 3 frases seguidas con duración dentro de ±8 % = REVIEW
  variacionMin: 0.15,     // coeficiente de variación mínimo de las duraciones
  capsCps: 22,            // caracteres por segundo máximos de un bloque de subtítulo
  // 7 · reparto 2D/3D (v7): costo medido en s de render por s de video, presupuesto por video en min, largo de toma en s
  // 7h · historia larga (formato: "historia"): duración y un giro (reapertura con premio ≥ 2) cada ≤ giroMax s
  historia: { durMin: 90, durMax: 110, giroMax: 20 },
  tres: { sLiviano: 1.8, sMaster: 2.8, minVideo: 25, toma: [6, 10], separacion: 15, minPuntos: 4 },
};
try { Object.assign(CFG, JSON.parse(fs.readFileSync(path.join(AQUI, 'cuentas.config.json'), 'utf8'))); } catch {}

// ---------- tiempos ----------
export const silabas = (s) => s.toLowerCase().replace(/[^a-záéíóúüñ ]/g, ' ').split(/\s+/).filter(Boolean).reduce((n, w) => n + (w.match(/[aeiouáéíóúü]+/g) || []).length, 0);
/** duración de una frase en VOZ-3: ajuste lineal a 55 frases reales (perseverance, pulpo, amígdala 18-dic). */
export const durVoz3 = (tts) => 1.3036 + 0.10645 * silabas(tts) + 0.168 * ((tts.match(/[,:;]/g) || []).length);
function durWav(f) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], { encoding: 'utf8' });
  return r.status ? null : +r.stdout.trim();
}
export function tiempos(G, { voz = null } = {}) {
  let t = G.lead ?? 0.25; const out = [];
  G.lines.forEach((L, i) => {
    if (L.t) { out.push({ s: L.t[0], e: L.t[1], fuente: 'real' }); t = L.t[1]; return; }
    let d = null, fuente = 'modelo';
    if (voz) { const f = path.join(voz, `${L.id}.wav`); if (fs.existsSync(f)) { d = durWav(f); fuente = 'voz'; } }
    if (d == null) d = durVoz3(L.tts || L.text);
    if (i > 0) t += (G.lines[i - 1].gap_ms ?? 180) / 1000;
    out.push({ s: t, e: t + d, fuente }); t += d;
  });
  return { lineas: out, dur: t + (G.outro ?? 0.4) };
}

/** tiempos por palabra: reales (words = [{w,line,s,e}] de build_audio.py) o repartidos por sílabas + pausa tras , ; : */
export function palabras(G, lineas, words = null) {
  if (words) return words.map((w) => ({ w: w.w ?? w.word ?? w.text, line: w.line, s: +w.s, e: +w.e }));
  const out = [];
  G.lines.forEach((L, i) => {
    const toks = L.text.split(/\s+/).filter(Boolean);
    const wts = toks.map((x) => Math.max(1, silabas(x)) + (/[,;:]$/.test(x) ? 0.6 : 0)), tot = wts.reduce((p, q) => p + q, 0);
    const s0 = lineas[i].s + 0.04, d = lineas[i].e - lineas[i].s - 0.1; let wt = s0;
    toks.forEach((w, k) => { const ws = d * (wts[k] - (/[,;:]$/.test(w) ? 0.6 : 0)) / tot, wd = d * wts[k] / tot; out.push({ w, line: i, s: +wt.toFixed(3), e: +(wt + ws).toFixed(3) }); wt += wd; });
  });
  return out;
}

// ---------- utilidades de texto ----------
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ ]/g, ' ').replace(/\s+/g, ' ').trim();
const VACIAS = new Set('el la los las un una unos unas y o de del a al en con por para que se su sus es era no lo le les mas muy como ya te tu mi este esta ese esa eso pero sin sobre cada'.split(' '));
const contenido = (s) => new Set(norm(s).split(' ').filter((w) => w.length > 2 && !VACIAS.has(w)));
const jaccard = (a, b) => { const A = contenido(a), B = contenido(b); if (!A.size || !B.size) return 0; let n = 0; for (const x of A) if (B.has(x)) n++; return n / (A.size + B.size - n); };

// ---------- el libro de cuentas ----------
export function cuentas(G, opts = {}) {
  const C = G.cuentas || {}, { lineas: T, dur } = tiempos(G, opts), L = G.lines, n = L.length;
  const fail = [], review = [], ok = [];
  const F = (c, m) => (c ? ok : fail).push(m), R = (c, m) => { if (!c) review.push(m); };
  const last = n - 1, iPay = L.findIndex((l) => l.payoff), payS = iPay >= 0 ? T[iPay].s : dur;
  const esCierre = (i) => i === last || L[i].cierre;

  // 0 · forma
  F(L.every((l) => !CFG.prohibidas.some((p) => norm(l.text).includes(norm(p)))), 'sin «¿Sabías que?» ni aperturas prohibidas');
  const hist = G.formato === 'historia', [dMin, dMax] = hist ? [CFG.historia.durMin, CFG.historia.durMax] : [CFG.durMin, CFG.durMax];
  F(dur >= dMin && dur <= dMax, `duración ${dur.toFixed(1)} s dentro de ${dMin}–${dMax}${hist ? ' (historia)' : ''}`);
  if (hist) {   // 7h · giro: reapertura con premio ≥ 2; del fin del gancho al primero, entre giros y del último al payoff
    const giros = L.map((l, i) => ({ i, t: T[i].e })).filter((x) => (L[x.i].reabre || []).length && (L[x.i].premio || 0) >= 2 && x.i > 0), mx = CFG.historia.giroMax;
    const marcas = [{ t: T[0].e, id: 'gancho' }, ...giros.map((x) => ({ t: x.t, id: L[x.i].id })), { t: payS, id: iPay >= 0 ? `payoff ${L[iPay].id}` : 'fin' }];
    const mal = []; for (let k = 1; k < marcas.length; k++) if (marcas[k].t - marcas[k - 1].t > mx) mal.push(`${marcas[k - 1].id} → ${marcas[k].id}: ${(marcas[k].t - marcas[k - 1].t).toFixed(1)} s`);
    F(!mal.length, mal.length ? `[historia/giro] sin giro (reapertura con premio ≥ 2) en más de ${mx} s: ${mal.join('; ')}` : `giros cada ≤ ${mx} s (${giros.length}: ${giros.map((x) => L[x.i].id + '@' + x.t.toFixed(1)).join(', ')})`);
  }
  L.forEach((l, i) => { const w = l.text.split(/\s+/).length; if (i !== last && (w < CFG.palabras[0] || w > CFG.palabras[1])) review.push(`${l.id}: ${w} palabras (regla ${CFG.palabras.join('–')})`); });

  // 1 · preguntas: abrir → pagar
  const P = {};   // id → { abre: i, reabre: [i], parciales: [i], total: i }
  L.forEach((l, i) => {
    for (const q of l.abre || []) { if (P[q]) fail.push(`${l.id}: «${q}» ya estaba abierta (usa reabre)`); P[q] = { abre: i, reabre: [], parciales: [], total: null }; }
    for (const q of l.reabre || []) { if (!P[q] || P[q].total != null) fail.push(`${l.id}: reabre «${q}» que no está viva`); else P[q].reabre.push(i); }
    for (const [q, k] of Object.entries(l.paga || {})) {
      if (!P[q]) { fail.push(`${l.id}: paga «${q}» que nunca se abrió`); continue; }
      if (P[q].total != null) { fail.push(`${l.id}: paga «${q}» que ya estaba pagada`); continue; }
      if (k === 'total') P[q].total = i; else P[q].parciales.push(i);
    }
  });
  for (const [q, p] of Object.entries(P)) {
    if (p.total == null) fail.push(`«${q}» queda debiendo: nunca se paga entera`);
    else {
      const vida = T[p.total].e - T[p.abre].s;
      if (p.total === p.abre || vida < CFG.vidaMin) fail.push(`«${q}» se paga a los ${vida.toFixed(1)} s de abrirse: mata la curiosidad (mín ${CFG.vidaMin} s)`);
      if (p.total === last) fail.push(`«${q}» se paga en la frase del bucle`);
    }
  }
  const prom = L.findIndex((l) => l.promesa), qProm = prom >= 0 ? [...(L[prom].abre || []), ...(L[prom].reabre || [])] : [];
  F(prom >= 0 && T[prom].e <= CFG.promesaMax, prom >= 0 ? `promesa (${L[prom].id}) termina a ${T[prom].e.toFixed(1)} s (máx ${CFG.promesaMax})` : 'no hay promesa: el espectador no sabe qué se lleva si se queda');
  if (prom >= 0) {
    F(qProm.length > 0, 'la promesa abre al menos una pregunta');
    F(qProm.every((q) => P[q] && P[q].total != null), 'todo lo prometido se paga entero');
    F(iPay >= 0 && qProm.some((q) => P[q] && P[q].total === iPay), 'el payoff paga la promesa');
  }
  F(iPay >= 0, iPay >= 0 ? `payoff ${L[iPay].id} a ${T[iPay].s.toFixed(1)} s (${(100 * T[iPay].s / dur).toFixed(0)} %)` : 'no hay frase payoff');
  if (iPay >= 0) R(T[iPay].s / dur >= CFG.payoffMin, `payoff temprano: ${(100 * T[iPay].s / dur).toFixed(0)} % < ${100 * CFG.payoffMin} %`);
  // spoiler: el remate no se dice antes del payoff
  const sp = (C.spoiler || []).map(norm);
  const spoilers = []; L.slice(0, Math.max(0, iPay)).forEach((l) => { for (const w of sp) if ((' ' + norm(l.text) + ' ').includes(' ' + w + ' ')) spoilers.push(`${l.id} dice «${w}» antes del payoff`); });
  F(!spoilers.length, spoilers.length ? spoilers.join('; ') : 'nada del remate se dice antes del payoff');

  // 2 · siempre una pregunta viva entre el gancho y el payoff
  const viva = (t) => Object.values(P).filter((p) => T[p.abre].s <= t && (p.total == null || T[p.total].e > t)).length;
  let muertos = []; for (let t = T[0].e; t < payS; t += 0.1) if (!viva(t)) muertos.push(t);
  F(!muertos.length, muertos.length ? `sin pregunta viva desde ${muertos[0].toFixed(1)} s (${(muertos.length / 10).toFixed(1)} s en total)` : 'siempre hay una pregunta viva hasta el payoff');

  // 3 · premios
  const prem = L.map((l, i) => ({ i, p: l.premio || 0, t: T[i].e })).filter((x) => x.p > 0);
  const p2 = prem.filter((x) => x.p >= 2 && x.i > 0);
  F(p2.length && p2[0].t <= CFG.primerPremio, p2.length ? `primer premio fuerte (${L[p2[0].i].id}) a ${p2[0].t.toFixed(1)} s (máx ${CFG.primerPremio})` : 'ningún premio fuerte');
  const hitos = [T[0].e, ...prem.filter((x) => x.t <= T[Math.max(0, iPay)].e).map((x) => x.t)];
  let hMax = 0, hEn = 0; for (let k = 1; k < hitos.length; k++) if (hitos[k] - hitos[k - 1] > hMax) { hMax = hitos[k] - hitos[k - 1]; hEn = hitos[k - 1]; }
  F(hMax <= CFG.huecoMax, `hueco máximo sin premio ${hMax.toFixed(1)} s desde ${hEn.toFixed(1)} s (máx ${CFG.huecoMax})`);
  const h2 = [T[0].e, ...p2.map((x) => x.t)]; let e2 = 0; for (let k = 1; k < h2.length; k++) e2 = Math.max(e2, h2[k] - h2[k - 1]);
  F(e2 <= CFG.escalon, `escalón máximo entre premios fuertes ${e2.toFixed(1)} s (máx ${CFG.escalon})`);
  // zona de fuga
  const [f0, f1] = CFG.fuga;
  const aper = L.map((l, i) => ({ i, s: T[i].s, k: (l.abre || []).length + (l.reabre || []).length })).filter((x) => x.k && x.i > 0 && x.s >= f0 - CFG.abrirAntes && x.s <= f0);
  F(aper.length > 0, aper.length ? `curiosidad (re)abierta antes de la zona de fuga: ${aper.map((x) => L[x.i].id + '@' + x.s.toFixed(1)).join(', ')}` : `nada se abre ni reabre entre ${f0 - CFG.abrirAntes} y ${f0} s`);
  const enZona = prem.filter((x) => x.p >= 2 && x.t >= f0 && x.t <= f1);
  F(enZona.length > 0, enZona.length ? `premio fuerte dentro de la zona ${f0}–${f1} s: ${enZona.map((x) => L[x.i].id).join(', ')}` : `ningún premio fuerte entre ${f0} y ${f1} s (zona de fuga medida)`);
  // contexto sin pago
  let run = 0, peor = 0, peorEn = null;
  L.forEach((l, i) => { const util = (l.premio || 0) > 0 || (l.abre || []).length || (l.reabre || []).length || Object.keys(l.paga || {}).length || l.promesa || esCierre(i); run = util ? 0 : run + 1; if (run > peor) { peor = run; peorEn = l.id; } });
  F(peor <= CFG.contextoMax, peor ? `racha de contexto sin pago: ${peor} frase(s) hasta ${peorEn} (máx ${CFG.contextoMax})` : 'cada frase abre, paga o premia');

  // 4 · bucle final → principio
  F(/^ahora ya sabes que\s*(\.\.\.|…)$/i.test(L[last].text.trim()), 'última frase «Ahora ya sabes que...» incompleta');
  const rep = L.slice(1, last).map((l) => ({ id: l.id, j: jaccard(l.text, L[0].text) })).filter((x) => x.j >= CFG.similitudGancho);
  F(!rep.length, rep.length ? `repite el gancho: ${rep.map((x) => x.id).join(', ')}` : 'el gancho no se repite como copia');
  // hilo
  if (C.hilo) {
    const st = L.map((l) => l.hilo || null), cambios = []; for (let i = 1; i < n; i++) if (st[i] && st[i] !== st[i - 1]) cambios.push(i);
    const distintos = new Set(st.filter(Boolean)).size;
    if (G.contrato === 've') { const n = st.filter(Boolean).length; F(n >= 4 && st[0] && st[last], `el hilo está en ${n} frases (mín 4, primera y última incluidas)`); }
    else F(st.every(Boolean), 'el hilo está en todas las frases');
    F(distintos >= 4, `el hilo pasa por ${distintos} estados (mín 4)`);
    F(st[0] === st[last], `el hilo vuelve al estado del principio (${st[0]} → ${st[last]})`);
    const vacios = cambios.filter((i) => !(L[i].premio || (L[i].abre || []).length || (L[i].reabre || []).length || Object.keys(L[i].paga || {}).length || esCierre(i)));
    F(!vacios.length, vacios.length ? `el hilo cambia sin cargar información en ${vacios.map((i) => L[i].id).join(', ')}` : 'cada cambio del hilo carga información');
  } else F(!!C.sin_hilo, C.sin_hilo ? `sin hilo, a propósito: ${C.sin_hilo}` : 'ni hilo ni razón para no tenerlo (cuentas.sin_hilo)');

  // 6 · diálogo: verbatim, clave que dispara el cambio, ritmo y pausas (antes de gastar voz o render)
  const D = dialogo(G, T, opts);
  fail.push(...D.fail); review.push(...D.review); ok.push(...D.ok);
  // 7 · se ve (v7): todo lo mencionado tiene imagen declarada
  const V = G.contrato === 've' ? seVe(G) : null;
  if (V) { fail.push(...V.fail); review.push(...V.review); ok.push(...V.ok); }

  // 5 · anti-plantilla
  const mul = []; L.forEach((l) => { for (const m of CFG.muletillas) if (norm(l.text).includes(norm(m))) mul.push(`${l.id} «${m}»`); });
  R(mul.length <= 1, `muletillas: ${mul.join(', ')}`);
  if (opts.historial) {
    const H = (JSON.parse(fs.readFileSync(opts.historial, 'utf8')).videos || []).filter((v) => v.id !== G.id).slice(-CFG.historialN), hu = C.huella || {};
    for (const v of H) {
      const iguales = Object.keys(hu).filter((k) => v.huella?.[k] && v.huella[k] === hu[k]);
      R(iguales.length < CFG.huellaIguales, `huella casi igual a «${v.id}»: ${iguales.join(', ')}`);
      for (const m of mul) if ((v.muletillas || []).some((x) => m.includes(x))) review.push(`muletilla repetida con «${v.id}»: ${m}`);
      R(norm(v.gancho4 || '') !== norm(L[0].text.split(/\s+/).slice(0, 4).join(' ')), `mismas 4 primeras palabras que «${v.id}»`);
    }
    if (H.length) R(H[H.length - 1].huella?.bucles !== hu.bucles, `misma forma de abrir bucles que el video anterior (${hu.bucles})`);
  }
  const estado = fail.length ? 'FAIL' : review.length ? 'REVIEW' : 'PASS';
  return { estado, fail, review, ok, T, dur, P, iPay, prom, ritmo: D.ritmo, completitud: V?.completitud || null };
}

/** frase clave: `clave` explícita o la primera palabra con * en caps */
export const claveDe = (l) => l.clave || ((l.caps || '').split(/\s+/).find((w) => w.startsWith('*')) || '').replace(/^\*/, '') || null;
const capsPlano = (c) => c.replace(/\*/g, '').replace(/\s*\|\s*/g, ' ').replace(/\s+/g, ' ').trim();

export function dialogo(G, T, opts = {}) {
  const L = G.lines, n = L.length, last = n - 1, fail = [], review = [], ok = [];
  const W = palabras(G, T, opts.words || null), ritmo = [];
  const nrm = (x) => norm(x).replace(/ /g, '');
  // verbatim caps ↔ texto (lo que se lee = lo que se oye)
  const malCaps = L.filter((l) => l.caps && capsPlano(l.caps) !== l.text.replace(/\s+/g, ' ').trim()).map((l) => l.id);
  if (malCaps.length) fail.push(`subtítulo no verbatim: ${malCaps.join(', ')}`); else ok.push('subtítulos verbatim contra el texto de la voz');
  // promesa en las 2 primeras frases
  const prom = L.findIndex((l) => l.promesa);
  if (prom > CFG.promesaIdx) fail.push(`promesa en la frase ${prom + 1}: debe estar en las ${CFG.promesaIdx + 1} primeras`);
  // clave por frase y su tiempo de lectura
  const sinClave = [], tarde = [], sinCambio = [];
  L.forEach((l, i) => {
    const ws = W.filter((w) => w.line === i), dur = T[i].e - T[i].s, sil = silabas(l.tts || l.text), gap = i ? (L[i - 1].gap_ms ?? 180) : 0;
    const c = claveDe(l), cw = c ? ws.find((w) => nrm(w.w) === nrm(c)) : null;
    const kw = (cw ? cw.s : T[i].s) - 0.12, sig = i < last ? T[i + 1].s - 0.12 : T[i].e + (G.outro ?? 0.4);
    ritmo.push({ id: l.id, dur: +dur.toFixed(2), sil_s: +(sil / dur).toFixed(2), hueco_ms: gap, clave: c, clave_desfase: +(kw - T[i].s).toFixed(2), clave_visible: +(sig - kw).toFixed(2) });
    if (i === last) return;
    if (!cw) sinClave.push(l.id + (c ? ` («${c}» no está en el texto)` : ''));
    else if (sig - kw < CFG.claveLectura) tarde.push(`${l.id} «${c}» ${(sig - kw).toFixed(2)} s`);
    if (i > 0 && !(l.hace || l.cambio || (l.hilo && l.hilo !== L[i - 1].hilo))) sinCambio.push(l.id);
  });
  if (sinClave.length) fail.push(`sin palabra clave que dispare el cambio: ${sinClave.join(', ')}`); else ok.push('cada frase tiene palabra clave en su texto');
  if (tarde.length) fail.push(`el cambio de la clave no alcanza a leerse (mín ${CFG.claveLectura} s): ${tarde.join('; ')}`); else ok.push(`cada cambio se ve ≥ ${CFG.claveLectura} s antes de la frase siguiente`);
  if (sinCambio.length) fail.push(`frase sin cambio visible declarado (hilo, hace o cambio): ${sinCambio.join(', ')}`); else ok.push('una frase = un cambio visible declarado');
  // pausas
  const largos = L.slice(1).map((l, k) => ({ id: l.id, g: L[k].gap_ms ?? 180 })).filter((x) => x.g > CFG.huecoVozMax);
  if (largos.length) fail.push(`aire muerto entre frases (> ${CFG.huecoVozMax} ms): ${largos.map((x) => `${x.id} ${x.g} ms`).join(', ')}`); else ok.push(`ningún hueco de voz pasa de ${CFG.huecoVozMax} ms`);
  const iPay = L.findIndex((l) => l.payoff);
  if (iPay > 0) { const g = L[iPay - 1].gap_ms ?? 180; if (g < CFG.pausaPayoff[0] || g > CFG.pausaPayoff[1]) review.push(`pausa antes del payoff ${g} ms (toma ${CFG.pausaPayoff.join('–')} ms)`); else ok.push(`toma antes del payoff: ${g} ms`); }
  // ritmo
  const [s0, s1] = CFG.silabasSeg;
  ritmo.slice(0, last).forEach((r) => { if (r.sil_s < s0 || r.sil_s > s1) review.push(`${r.id}: ${r.sil_s} sílabas/s (ritmo ${s0}–${s1})`); });
  const ds = ritmo.slice(0, last).map((r) => r.dur), m = ds.reduce((p, q) => p + q, 0) / ds.length, cv = Math.sqrt(ds.reduce((p, q) => p + (q - m) ** 2, 0) / ds.length) / m;
  const metro = []; for (let i = 2; i < ds.length; i++) { const a = Math.min(ds[i - 2], ds[i - 1], ds[i]), b = Math.max(ds[i - 2], ds[i - 1], ds[i]); if (b / a - 1 <= 2 * CFG.metronomo) metro.push(ritmo[i - 1].id); }
  if (metro.length) review.push(`metrónomo (3 frases casi iguales) alrededor de: ${metro.join(', ')}`);
  if (cv < CFG.variacionMin) review.push(`ritmo plano: variación de duraciones ${cv.toFixed(2)} (mín ${CFG.variacionMin})`); else ok.push(`variación de duraciones ${cv.toFixed(2)}`);
  // VOZ-3: los números van deletreados en tts
  const dig = L.filter((l) => /\d/.test(l.text) && (!l.tts || /\d/.test(l.tts))).map((l) => l.id);
  if (dig.length) review.push(`números sin deletrear en tts (VOZ-3 los lee a su modo): ${dig.join(', ')}`);
  // subtítulo legible: caracteres por segundo de cada bloque
  const rapidos = [];
  L.forEach((l, i) => {
    if (!l.caps) return; const ws = W.filter((w) => w.line === i); let k = 0;
    for (const blk of l.caps.split('|')) {
      const nw = blk.trim().split(/\s+/).filter(Boolean).length; if (!nw) continue;
      const a = ws[k], b = ws[Math.min(ws.length - 1, k + nw - 1)], txt = capsPlano(blk); k += nw;
      if (!a || !b) continue; const d = Math.max(0.3, b.e - a.s + 0.28);
      if (txt.length / d > CFG.capsCps) rapidos.push(`${l.id} «${txt}» ${(txt.length / d).toFixed(0)} c/s`);
    }
  });
  if (rapidos.length) review.push(`subtítulo rápido (> ${CFG.capsCps} c/s): ${rapidos.join('; ')}`);
  return { fail, review, ok, ritmo, words: W };
}

// ---------- 7a · lo mencionado se ve (v7) ----------
const NUM = new Set('cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciseis diecisiete dieciocho diecinueve veinte veintiuno veintidos veintitres veinticuatro veinticinco veintiseis veintisiete veintiocho veintinueve treinta cuarenta cincuenta sesenta setenta ochenta noventa cien ciento doscientos trescientos cuatrocientos quinientos seiscientos setecientos ochocientos novecientos mil millon millones'.split(' '));
const UNIDADES = new Set('anos metros kilometros km kilos kilogramos gramos segundos minutos horas dias semanas meses grados veces litros'.split(' '));
const NO_NOMBRE = new Set(['segun', 'ahora', 'aun', 'asi', 'entonces', 'tambien', 'hoy', 'luego', 'despues', 'cuando', 'mientras']);
/** cifras, numerales, años, «N de cada M», unidades y nombres propios de una frase: lo que el espectador oye y debe ver. */
export function mencionables(text) {
  const tk = text.split(/\s+/).filter(Boolean).map((raw) => { const p = raw.replace(/^[¿¡"«(]+|[.,;:!?"»)…]+$/g, ''); return { raw, p, n: norm(p) }; });
  const out = [], inicio = (i) => i === 0 || /[.!?…]$/.test(tk[i - 1].raw);
  const txt = (a, b) => tk.slice(a, b + 1).map((t) => t.p).join(' ');
  const numEnd = (i) => { let j = i; for (;;) { if (tk[j + 1] && NUM.has(tk[j + 1].n)) j++; else if (tk[j + 1]?.n === 'y' && tk[j + 2] && NUM.has(tk[j + 2].n)) j += 2; else return j; } };
  for (let i = 0; i < tk.length; i++) {
    const t = tk[i]; let j = i, tipo = null;
    if (/^\d+$/.test(t.p)) { tipo = /^(1[0-9]|20)\d\d$/.test(t.p) ? 'año' : 'cifra'; }
    else if (NUM.has(t.n)) { j = numEnd(i); tipo = 'numeral'; }
    if (tipo) {
      const s = norm(txt(i, j));
      if (tk[j + 1]?.n === 'de' && tk[j + 2]?.n === 'cada' && tk[j + 3] && (NUM.has(tk[j + 3].n) || /^\d+$/.test(tk[j + 3].p))) { j = tk[j + 3].p && /^\d+$/.test(tk[j + 3].p) ? j + 3 : numEnd(j + 3); tipo = 'proporcion'; }
      else if (tk[j + 1] && UNIDADES.has(tk[j + 1].n)) { j++; tipo = 'unidad'; }
      else if (tipo === 'numeral' && /^(mil (setecientos|ochocientos|novecientos)|dos mil)/.test(s)) tipo = 'año';
      out.push({ tipo, texto: txt(i, j) }); i = j; continue;
    }
    if (/^\p{Lu}/u.test(t.p)) {
      let k = i; while (tk[k + 1] && /^\p{Lu}/u.test(tk[k + 1].p) && !NUM.has(tk[k + 1].n)) k++;
      let a = i; if (inicio(i) && (VACIAS.has(t.n) || NO_NOMBRE.has(t.n) || k === i)) a = i + 1;
      if (a <= k) { out.push({ tipo: 'nombre', texto: txt(a, k) }); } i = k;
    }
  }
  return out;
}

const QUE_VE = ['sujeto', 'objeto', 'accion', 'lugar', 'numero', 'fecha', 'comparacion', 'etiqueta'];
const enTexto = (hay, aguja) => (' ' + norm(hay) + ' ').includes(' ' + norm(aguja) + ' ');
export function seVe(G) {
  const fail = [], review = [], ok = []; let N = 0, M = 0;
  G.lines.forEach((l) => {
    const ve = l.ve || [], omite = (l.ve_omite || []).map((o) => (typeof o === 'string' ? o : o.texto));
    if (!ve.length) fail.push(`[ve/frase-sin-imagen] ${l.id}: la frase no declara qué se ve (ve)`);
    for (const e of ve) {
      if (!QUE_VE.includes(e.que)) fail.push(`[ve/que] ${l.id}: «${e.que}» no es un tipo de ve (${QUE_VE.join(', ')})`);
      if (!e.en || !enTexto(l.text, e.en)) fail.push(`[ve/en] ${l.id}: «${e.en ?? ''}» no está en el texto de la frase`);
      if (e.que === 'etiqueta') {
        const t = (e.texto || '').trim(), bloques = (l.caps || '').split('|').map((b) => norm(capsPlano(b)));
        if (!t || t.split(/\s+/).length > 4 || t.length > 22 || bloques.includes(norm(t))) fail.push(`[ve/etiqueta] ${l.id}: «${t}» (≤ 4 palabras, ≤ 22 caracteres y distinta de un bloque de subtítulo)`);
      }
    }
    if (ve.length && ve.every((e) => e.que === 'etiqueta')) review.push(`[ve/abstracta] ${l.id}: solo etiqueta, ninguna imagen que mostrar`);
    for (const m of mencionables(l.text)) {
      M++;
      if (ve.some((e) => e.en && (enTexto(e.en, m.texto) || enTexto(m.texto, e.en))) || omite.some((o) => enTexto(o, m.texto) || enTexto(m.texto, o))) N++;
      else fail.push(`[ve/sin-imagen] ${l.id}: «${m.texto}» (${m.tipo}) se dice y no tiene imagen ni ve_omite`);
    }
  });
  const completitud = { N, M, pct: M ? Math.round(100 * N / M) : 100 };
  ok.push(`completitud en papel ${N}/${M} (${completitud.pct} %)`);
  return { fail, review, ok, completitud };
}

// ---------- 7a · reparto de tomas 2D / 3D ----------
/** puntos por frase según lo declarado en `ve`; devuelve {p, por:[razones]} */
export function puntos3d(l) {
  const ve = l.ve || [], por = []; let p = 0;
  const add = (v, r) => { p += v; por.push(`${v > 0 ? '+' : ''}${v} ${r}`); };
  if (ve.some((e) => e.que === 'lugar')) add(2, 'lugar al que llega la cámara');
  if (ve.some((e) => e.que === 'comparacion' && e.tamanos)) add(2, 'escala: la perspectiva es el dato');
  if (ve.some((e) => ['bajar', 'subir', 'cruzar', 'rodear', 'caer'].includes(e.camara))) add(2, 'recorrido de cámara');
  if (ve.some((e) => e.que === 'numero' && e.volumen)) add(2, 'dato monumental (volumen)');
  if ((l.premio || 0) >= 2 || l.payoff) add(1, 'premio ≥ 2 o payoff');
  if (ve.some((e) => ['sujeto', 'accion'].includes(e.que) && ['primero', 'medio'].includes(e.plano))) add(-3, 'sujeto actuando en primer plano o medio');
  const pregunta = (l.abre || []).length || (l.reabre || []).length || l.text.trim().startsWith('¿');
  const contador = ve.some((e) => e.que === 'numero') && !ve.some((e) => e.que === 'numero' && e.volumen);
  if (pregunta || contador || (ve.length && ve.every((e) => e.que === 'etiqueta')) || ve.some((e) => e.lista)) add(-3, pregunta ? 'beat de pregunta' : contador ? 'contador sin volumen' : 'lista o etiqueta sola');
  return { p, por };
}

export function reparto(G, opts = {}) {
  const K = CFG.tres, { lineas: T } = tiempos(G, opts), L = G.lines, last = L.length - 1, fail = [], review = [];
  const maxS = K.minVideo * 60 / (K.sLiviano + K.sMaster), minDe = (s) => s * (K.sLiviano + K.sMaster) / 60;
  const fila = L.map((l, i) => {
    const q = puntos3d(l), t = l.toma3d || {}; if (t.forzar || t.vetar) review.push(`[3d/${t.forzar ? 'forzada' : 'vetada'}] ${l.id}: ${t.razon || 'sin razón'}`);
    const cand = !t.vetar && (t.forzar || (q.p >= K.minPuntos && i > 0 && i < last));
    return { i, id: l.id, p: q.p, por: q.por, cand, forzar: !!t.forzar, s: T[i].e - T[i].s };
  });
  // grupos de frases seguidas candidatas = una toma posible
  const grupos = []; fila.forEach((f) => { if (!f.cand) return; const g = grupos[grupos.length - 1]; if (g && g.hasta === f.i - 1) { g.hasta = f.i; } else grupos.push({ desde: f.i, hasta: f.i }); });
  // la toma se cuenta desde el corte de entrada: la pausa previa a la primera frase es donde corre la transición (objeto/empuje/color)
  grupos.forEach((g) => { g.s = T[g.hasta].e - T[g.desde].s + (g.desde > 0 ? (L[g.desde - 1].gap_ms ?? 180) / 1000 : 0); g.pts = fila.slice(g.desde, g.hasta + 1).reduce((a, f) => a + f.p, 0); g.forzada = fila.slice(g.desde, g.hasta + 1).some((f) => f.forzar); });
  const motor = fila.map(() => ({ m: '2D', razon: 'sin señal de 3D' })), tomas = [];
  const tag = (g) => `${L[g.desde].id}–${L[g.hasta].id}`;
  for (const g of grupos) {
    if (g.desde === 0 || g.hasta === last) fail.push(`[3d/borde] ${tag(g)}: la portada y la costura del bucle se quedan en 2D`);
    if (g.s < K.toma[0] || g.s > K.toma[1]) { if (g.forzada) fail.push(`[3d/duracion] ${tag(g)}: ${g.s.toFixed(1)} s fuera de ${K.toma.join('–')} s`); else for (let i = g.desde; i <= g.hasta; i++) motor[i].razon = `candidata ${tag(g)} de ${g.s.toFixed(1)} s: fuera de ${K.toma.join('–')} s`; g.fuera = true; }
  }
  // elegir por puntos hasta agotar el presupuesto; 2 tomas solo si caben y las separan ≥ 15 s
  let usado = 0;
  for (const g of grupos.filter((x) => !x.fuera && x.desde > 0 && x.hasta < last).sort((a, b) => (b.forzada - a.forzada) || b.pts - a.pts)) {
    const sep = tomas.every((t) => g.desde > t.hasta ? T[g.desde].s - T[t.hasta].e >= K.separacion : T[t.desde].s - T[g.hasta].e >= K.separacion);
    if (usado + g.s > maxS + 1e-9) { if (g.forzada) fail.push(`[3d/presupuesto] ${tag(g)}: ${(usado + g.s).toFixed(1)} s de 3D superan el tope de ${maxS.toFixed(1)} s (${K.minVideo} min)`); else for (let i = g.desde; i <= g.hasta; i++) motor[i].razon = 'sin presupuesto'; continue; }
    if (tomas.length >= 2 || (tomas.length === 1 && !sep)) { for (let i = g.desde; i <= g.hasta; i++) motor[i].razon = tomas.length >= 2 ? 'ya hay 2 tomas' : 'a menos de 15 s de otra toma'; continue; }
    tomas.push(g); usado += g.s; for (let i = g.desde; i <= g.hasta; i++) motor[i] = { m: '3D', razon: 'toma ' + tag(g) };
  }
  tomas.sort((a, b) => a.desde - b.desde);
  return { fila, motor, tomas, usado, maxS, minutos: minDe(usado), minDe, fail, review };
}

// ---------- tira de texto (un carácter = 1 s) ----------
export function tira(G, R) {
  const { T, dur, P } = R, L = G.lines, n = Math.ceil(dur), cols = { prem: [], viva: [], ev: [] };
  const viva = (t) => Object.values(P).filter((p) => T[p.abre].s <= t && (p.total == null || T[p.total].e > t)).length;
  for (let s = 0; s < n; s++) {
    let pr = 0; L.forEach((l, i) => { if (T[i].e >= s && T[i].e < s + 1) pr = Math.max(pr, l.premio || 0); });
    cols.prem.push(' ·■★'[pr] || ' '); cols.viva.push(String(Math.min(9, viva(s + 0.5))));
    let ev = s >= CFG.fuga[0] && s < CFG.fuga[1] ? '░' : ' ';
    L.forEach((l, i) => { if (T[i].s >= s && T[i].s < s + 1) { if ((l.abre || []).length || (l.reabre || []).length) ev = '?'; if (l.promesa) ev = 'P'; if (i === R.iPay) ev = '!'; } });
    cols.ev.push(ev);
  }
  const reg = (s) => s.match(/.{1,10}/g).join('|');
  return [`seg     ${reg(Array.from({ length: n }, (_, s) => (s % 10 === 0 ? String(s / 10 % 10) : ' ')).join(''))}`,
    `premio  ${reg(cols.prem.join(''))}   · detalle ■ dato fuerte ★ payoff`,
    `vivas   ${reg(cols.viva.join(''))}   preguntas abiertas`,
    `eventos ${reg(cols.ev.join(''))}   ? abre  P promesa  ! payoff  ░ zona de fuga`].join('\n');
}

// ---------- marcas para el analista ----------
export function marcas(G, R) {
  const ev = []; G.lines.forEach((l, i) => {
    const t = +R.T[i].s.toFixed(2);
    if (l.promesa) ev.push({ t, tipo: 'promesa', id: l.id });
    for (const q of l.abre || []) ev.push({ t, tipo: 'abre', q, id: l.id });
    for (const q of l.reabre || []) ev.push({ t, tipo: 'reabre', q, id: l.id });
    for (const [q, k] of Object.entries(l.paga || {})) ev.push({ t: +R.T[i].e.toFixed(2), tipo: 'paga-' + k, q, id: l.id });
    if (l.premio) ev.push({ t: +R.T[i].e.toFixed(2), tipo: 'premio', nivel: l.premio, id: l.id });
    if (i === R.iPay) ev.push({ t, tipo: 'payoff', id: l.id });
    if (l.hilo && (i === 0 || l.hilo !== G.lines[i - 1].hilo)) ev.push({ t, tipo: 'hilo', estado: l.hilo, id: l.id });
  });
  return { id: G.id, titulo: G.title, dur: +R.dur.toFixed(2), estado: R.estado, fuente_tiempos: [...new Set(R.T.map((x) => x.fuente))], huella: G.cuentas?.huella || null, eventos: ev, ritmo: R.ritmo };
}

// ---------- escalera SVG (comparación) ----------
export function svg(lista) {
  const Wd = 1500, fila = 330, x0 = 210, esc = (Wd - x0 - 40) / 75, H = 70 + lista.length * fila;
  const X = (t) => x0 + t * esc, out = [];
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${Wd}" height="${H}" font-family="Inter,Arial,sans-serif"><rect width="100%" height="100%" fill="#FBF8F2"/>`);
  for (let s = 0; s <= 75; s += 5) out.push(`<line x1="${X(s)}" y1="40" x2="${X(s)}" y2="${H - 10}" stroke="#E6E0D4"/><text x="${X(s)}" y="30" font-size="15" text-anchor="middle" fill="#7A7468">${s}s</text>`);
  lista.forEach(({ G, R, etiqueta }, k) => {
    const y = 60 + k * fila, { T, P, dur } = R, col = { 1: '#9BB7D4', 2: '#3A7BD5', 3: '#D62839' };
    out.push(`<rect x="${X(CFG.fuga[0])}" y="${y}" width="${X(CFG.fuga[1]) - X(CFG.fuga[0])}" height="${fila - 30}" fill="#F7D9D9" opacity="0.7"/>`);
    out.push(`<text x="12" y="${y + 24}" font-size="20" font-weight="800" fill="#1C1C22">${etiqueta}</text><text x="12" y="${y + 50}" font-size="16" fill="${R.estado === 'PASS' ? '#2E7D32' : R.estado === 'REVIEW' ? '#B26A00' : '#C62828'}">${R.estado} · ${R.fail.length} fallos</text>`);
    out.push(`<text x="12" y="${y + 74}" font-size="14" fill="#7A7468">${dur.toFixed(1)} s</text>`);
    // premios (barras hacia arriba desde la base)
    const base = y + 150;
    out.push(`<line x1="${X(0)}" y1="${base}" x2="${X(dur)}" y2="${base}" stroke="#1C1C22" stroke-width="2"/>`);
    G.lines.forEach((l, i) => { if (!l.premio) return; const h = l.premio * 34; out.push(`<rect x="${X(T[i].e) - 5}" y="${base - h}" width="10" height="${h}" rx="3" fill="${col[l.premio]}"/>`); });
    G.lines.forEach((l, i) => { if (l.promesa) out.push(`<text x="${X(T[i].s)}" y="${base + 22}" font-size="14" font-weight="700" fill="#6A1B9A">promesa</text>`); if (i === R.iPay) out.push(`<text x="${X(T[i].s)}" y="${base - 112}" font-size="14" font-weight="700" fill="#D62839">payoff</text>`); });
    // preguntas: una barra por pregunta, de abrir a pagar entera; rombos = pagos parciales
    Object.entries(P).forEach(([q, p], j) => {
      const yy = base + 40 + j * 22, a = T[p.abre].s, b = p.total != null ? T[p.total].e : dur;
      out.push(`<rect x="${X(a)}" y="${yy - 7}" width="${Math.max(2, X(b) - X(a))}" height="14" rx="7" fill="${p.total != null ? '#F2B23E' : '#C62828'}" opacity="0.85"/><text x="${X(a) - 6}" y="${yy + 5}" font-size="13" text-anchor="end" fill="#5A5448">${q}</text>`);
      for (const r of p.reabre) out.push(`<circle cx="${X(T[r].s)}" cy="${yy}" r="6" fill="#fff" stroke="#1C1C22" stroke-width="2"/>`);
      for (const r of p.parciales) out.push(`<rect x="${X(T[r].e) - 5}" y="${yy - 5}" width="10" height="10" transform="rotate(45 ${X(T[r].e)} ${yy})" fill="#1C1C22"/>`);
    });
  });
  out.push(`<text x="${Wd - 20}" y="${H - 14}" font-size="13" text-anchor="end" fill="#7A7468">barras arriba: premio (1 detalle · 2 dato fuerte · 3 payoff) · barras abajo: preguntas abiertas (◆ pago parcial, ○ reabre) · rosa: zona de fuga medida ${CFG.fuga.join('–')} s</text></svg>`);
  return out.join('\n');
}

// ---------- CLI ----------
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), opt = (k) => { const i = a.indexOf(k); return i >= 0 ? a.splice(i, 2)[1] : null; };
  const voz = opt("--voz"), historial = opt("--historial"), wf = opt("--words"), words = wf ? JSON.parse(fs.readFileSync(wf, 'utf8')) : null, [cmd, ...files] = a.filter((x) => !x.startsWith("--"));
  const leer = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
  if (cmd === 'check') {
    let peor = 0;
    for (const f of files) {
      const G = leer(f), R = cuentas(G, { voz, historial, words });
      console.log(`\n== ${G.id || path.basename(f)} · ${G.title} · ${R.dur.toFixed(1)} s · tiempos ${[...new Set(R.T.map((x) => x.fuente))].join('+')} → ${R.estado}`);
      console.log(tira(G, R));
      for (const m of R.fail) console.log('  ✗ ' + m); for (const m of R.review) console.log('  ~ ' + m);
      if (R.completitud) console.log(`  · completitud en papel ${R.completitud.N}/${R.completitud.M} (${R.completitud.pct} %)`);
      if (a.includes('--ok')) for (const m of R.ok) console.log('  ✓ ' + m);
      peor = Math.max(peor, R.estado === 'FAIL' ? 2 : R.estado === 'REVIEW' ? 1 : 0);
    }
    process.exit(peor === 2 ? 1 : 0);
  } else if (cmd === 'marcas') { const G = leer(files[0]); console.log(JSON.stringify(marcas(G, cuentas(G, { voz, words })), null, 1)); }
  else if (cmd === 'reparto') {
    const G = leer(files[0]), R = reparto(G, { voz });
    console.log(`\n== reparto 2D/3D · ${G.id} · presupuesto ${CFG.tres.minVideo} min = ${R.maxS.toFixed(1)} s de 3D (liviano ${CFG.tres.sLiviano} + master ${CFG.tres.sMaster} s por s)`);
    R.fila.forEach((f, i) => console.log(`  ${f.id}  ${R.motor[i].m}  ${String(f.p).padStart(2)} pts  ${f.s.toFixed(1)} s  ${R.motor[i].m === '3D' ? '★ ' : ''}${R.motor[i].razon}${f.por.length ? '  [' + f.por.join('; ') + ']' : ''}`));
    R.tomas.forEach((t) => console.log(`  toma ${G.lines[t.desde].id}–${G.lines[t.hasta].id}: ${t.s.toFixed(1)} s · ≈ ${R.minDe(t.s).toFixed(1)} min de render (liviano ${(t.s * CFG.tres.sLiviano / 60).toFixed(1)} + master ${(t.s * CFG.tres.sMaster / 60).toFixed(1)})`));
    console.log(`  total 3D ${R.usado.toFixed(1)} s ≈ ${R.minutos.toFixed(1)} min de ${CFG.tres.minVideo}`);
    for (const m of R.fail) console.log('  ✗ ' + m); for (const m of R.review) console.log('  ~ ' + m);
    process.exit(R.fail.length ? 1 : 0);
  }
  else if (cmd === 'svg') { console.log(svg(files.map((f) => { const [ff, et] = f.split('='); const G = leer(ff); return { G, R: cuentas(G, { voz }), etiqueta: et || G.id }; }))); }
  else if (cmd === 'tiempos') { const G = leer(files[0]), { lineas, dur } = tiempos(G, { voz }); lineas.forEach((x, i) => console.log(G.lines[i].id, x.s.toFixed(2), x.e.toFixed(2), x.fuente, G.lines[i].text)); console.log('dur', dur.toFixed(2)); }
  else console.log('uso: check | reparto | marcas | svg | tiempos  (ver cabecera)');
}
