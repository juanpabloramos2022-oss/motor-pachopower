// actuacion.js — pachopower · DIRECTOR DE ACTUACIÓN (tanda 3, 2026-12-18).
// Hoy el héroe se mueve (respira, parpadea, habla, mira lo nombrado) pero reacciona parejo. Este módulo le da
// INTENCIÓN: emociones con arco (anticipa → ataca → sostiene vivo → suelta), mirada con propósito, manos que
// actúan el dato, timing cómico (pausa antes del payoff, doble toma, reacción retrasada, remate) y
// PERSONALIDAD por estilo (Inside Out actúa con la cara; Stick Story con el cuerpo; un prop de mapa con su forma).
//
// Se declara en UNA línea por beat, desde el guion (script.json → lines[i].actua) o desde shots.js:
//   actua: 'asombro .8 @w:100.000 mira:corazon manos:cabeza timing:doble-toma'
//   actua: 'curiosidad .6 @w:puño mira:puno manos:muestra/90'
//   actua: 'alivio .7 @w:solamente mira:camara manos:pecho timing:pausa'
// Gramática: <emoción> [intensidad 0..1 | 80%] [@momento] [mira:<objetivo>] [manos:<gesto>[/<px>]]
//            [postura:<erguido|encogido|inclinado|atras>] [timing:<directo|pausa|doble-toma|retrasada|remate>] [dura:<s>]
//   @momento = @w:palabra (tiempo real de words.json) · @1.25 (segundos del video) · omitido = inicio de su línea.
//   mira     = id de un elemento de la escena (els) · camara · arriba · abajo · lejos · nada
//   manos    = señala (al objetivo de mira) · muestra/<media apertura px> · cabeza · cubre · pecho · barbilla ·
//              arriba · encoge · aparta · cadera · reposo
//
// Contrato con figura.js: el director SOLO devuelve campos de pose (lista blanca CAMPOS_POSE). Nunca escala el
// cuerpo, nunca toca colores ni proporciones (identidad constante) y no conoce el pulso de ningún elemento
// (anti-pulso por construcción: no hay canal por donde el latido de un órgano llegue al héroe).
// Todo es función pura de t (sin estado, sin Math.random): mismo t → misma pose → mismos bytes.
import { clamp, lerp, rnd } from './lib.js';
import { EASE } from './motion.js';

// =============================================================================================
// 1 · EMOCIONES: qué cambia (delta sobre la pose neutra) y CÓMO llega (curva con intención)
//    cara: brow (cejas ±1) · cejaAsim (una ceja arriba ±1) · ojo (apertura ×) · pupila (×) · lid (párpado 0..1)
//          · smile (−1..1) · bocaO (boca abierta 0..1 sin hablar)
//    cabeza: headTilt (rad) · headRot (giro 3/4, rad) · headDY (px, − = arriba/atrás)
//    cuerpo: hombros (px, + = arriba) · hipDrop (px, rodillas) · lift (px, despega) · inclina (rad hacia el objetivo)
//    ataque: dur (s) + curva + antic (fracción de anticipación contraria) · suelta: s de liberación
//    cadena: retraso cara→cabeza→cuerpo→manos (acción superpuesta); el susto es reflejo: casi simultáneo.
// =============================================================================================
export const EMOCIONES = {
  neutro: { cara: {}, cabeza: {}, cuerpo: {}, manos: 'reposo', ataque: { dur: 0.35, ease: 'inOutSine', antic: 0 }, suelta: 0.5, cadena: 1 },
  curiosidad: { cara: { brow: 0.35, cejaAsim: 0.55, ojo: 0.06, pupila: 0.15, smile: 0.08 }, cabeza: { headTilt: 0.11, headDY: 4 },
    cuerpo: { inclina: 0.035, hombros: 4 }, manos: 'barbilla', ataque: { dur: 0.5, ease: 'inOutSine', antic: 0 }, suelta: 0.6, cadena: 1.2 },
  duda: { cara: { brow: -0.3, cejaAsim: -0.65, ojo: -0.08, lid: 0.22, smile: -0.2 }, cabeza: { headTilt: -0.09, headRot: -0.08 },
    cuerpo: { hombros: 14, inclina: -0.015 }, manos: 'encoge', ataque: { dur: 0.45, ease: 'inOutCubic', antic: 0.1 }, suelta: 0.55, cadena: 1.1 },
  susto: { cara: { brow: 0.95, ojo: 0.26, pupila: -0.4, bocaO: 0.55, smile: -0.65 }, cabeza: { headDY: -12, headTilt: -0.04 },
    cuerpo: { hombros: 26, lift: 22, inclina: -0.05 }, manos: 'defensa', ataque: { dur: 0.13, ease: 'outExpo', antic: 0 }, suelta: 0.8, cadena: 0.3, temblor: 0.6 },
  asombro: { cara: { brow: 1.0, ojo: 0.22, pupila: 0.38, bocaO: 0.72, smile: -0.05 }, cabeza: { headDY: -9 },
    cuerpo: { hombros: 12, lift: 10, inclina: -0.02 }, manos: 'abiertas', ataque: { dur: 0.38, ease: 'outBack', antic: 0.22, over: 1.9 }, suelta: 0.9, cadena: 1 },
  alivio: { cara: { brow: 0.18, lid: 0.42, smile: 0.42, ojo: -0.05 }, cabeza: { headTilt: 0.05, headDY: 6 },
    cuerpo: { hombros: -12, hipDrop: 22, respira: 1.0 }, manos: 'pecho', ataque: { dur: 0.62, ease: 'outCubic', antic: 0.12 }, suelta: 0.8, cadena: 1.3 },
  euforia: { cara: { brow: 0.7, ojo: 0.1, pupila: 0.25, bocaO: 0.45, smile: 0.75 }, cabeza: { headDY: -6, headTilt: 0.05 },
    cuerpo: { hombros: 14, lift: 44 }, manos: 'arriba', ataque: { dur: 0.32, ease: 'outBack', antic: 0.25, over: 2.2 }, suelta: 0.7, cadena: 0.9 },
  asco: { cara: { brow: -0.55, cejaAsim: 0.3, ojo: -0.2, lid: 0.3, smile: -0.75, bocaO: 0.12 }, cabeza: { headTilt: -0.12, headRot: -0.18, headDY: -4 },
    cuerpo: { hombros: 16, inclina: -0.045 }, manos: 'aparta', ataque: { dur: 0.3, ease: 'outQuart', antic: 0 }, suelta: 0.6, cadena: 0.8 },
};
export const TIMINGS = ['directo', 'pausa', 'doble-toma', 'retrasada', 'remate'];
export const MIRADAS_ESPECIALES = ['camara', 'arriba', 'abajo', 'lejos', 'nada'];
export const POSTURAS = {
  erguido: { hombros: -6, headDY: -3 }, encogido: { hombros: 18, hipDrop: 26, headDY: 8 },
  inclinado: { inclina: 0.05 }, atras: { inclina: -0.04, headDY: -8 },
};
const MANOS_DE = { señala: 'señala', muestra: 'abierta', defensa: 'abierta', abiertas: 'abierta', suelta: 'abierta', cabeza: 'abierta', cubre: 'abierta', pecho: 'abierta', barbilla: 'puño', arriba: 'puño', encoge: 'abierta', cadera: 'puño', aparta: 'abierta', reposo: 'abierta' };
const ALIAS_GESTO = { cabeza: 'abiertas', cubre: 'defensa' };   // nombres viejos (tanda 3) → gesto que no cruza la cara
const SIMETRICAS = new Set(['muestra', 'defensa', 'abiertas', 'suelta', 'cabeza', 'cubre', 'arriba', 'encoge', 'cadera']);
// valores neutros de los canales (los de poseBase de figura.js; ojo/pupila son multiplicadores)
const NEUTRO = { brow: 0, cejaAsim: 0, ojo: 1, pupila: 1, lid: 0.12, smile: 0.25, bocaO: 0, headTilt: 0, headRot: 0, headDY: 0, hombros: 0, hipDrop: 0, lift: 0, lean: 0 };
const CANALES_CARA = ['brow', 'cejaAsim', 'ojo', 'pupila', 'lid', 'smile', 'bocaO'];
const CANALES_CABEZA = ['headTilt', 'headRot', 'headDY'];
const CANALES_CUERPO = ['hombros', 'hipDrop', 'lift', 'inclina', 'respira'];
/** campos que el director puede escribir en la pose. Cualquier otro = FAIL del veto (identidad/anti-pulso). */
export const CAMPOS_POSE = new Set(['brow', 'cejaAsim', 'ojo', 'pupila', 'lid', 'smile', 'bocaO', 'headTilt', 'headRot', 'headDY',
  'hombros', 'hipDrop', 'lift', 'lean', 'breath', 'armL', 'armR', 'handL', 'handR', 'saccades']);

// =============================================================================================
// 2 · PERSONALIDAD por estilo (misma emoción, otra actuación). Un video = un perfil (identidad constante).
//    Inside Out: actor de cara (rasgos completos), cuerpo contenido, transiciones suaves y holds vivos.
//    Stick Story: cara mínima a propósito (sin «carita flotante que cambia de expresión»): sin cejas, solo ojos
//                 y boca chicos; la emoción la carga el CUERPO, más grande, más rápido y pose a pose (holds firmes).
// =============================================================================================
export const PERFILES = {
  insideOut: { cara: 1, cabeza: 1, cuerpo: 1, manos: 1, durK: 1, holdVida: 1, sobreimpulso: 1,
    caraPermitida: null },
  stick: { cara: 0.6, cabeza: 1.35, cuerpo: 1.45, manos: 1.15, durK: 0.8, holdVida: 0.45, sobreimpulso: 1.25,
    caraPermitida: new Set(['ojo', 'lid', 'bocaO', 'smile']),
    manosSustituye: { pecho: 'suelta', barbilla: 'cadera' } },   // en Stick un brazo de tinta cruzando torso o cara se lee roto: alivio = brazos sueltos, curiosidad = manos en la cadera
};

// =============================================================================================
// 3 · PARSER de la línea declarativa
// =============================================================================================
/** 'asombro .8 @w:100.000 mira:corazon manos:muestra/90 timing:doble-toma' → objeto beat. Lanza Error si no cuadra. */
export function parseActua(txt, extra = {}) {
  if (typeof txt === 'object' && txt) return { ...txt, ...extra };
  const toks = String(txt || '').trim().split(/\s+/).filter(Boolean);
  if (!toks.length) throw new Error('actua vacío');
  const b = { emocion: toks[0].toLowerCase(), intensidad: 0.75, timing: 'directo', ...extra };
  if (!EMOCIONES[b.emocion]) throw new Error(`actua: emoción desconocida «${toks[0]}» (válidas: ${Object.keys(EMOCIONES).join(', ')})`);
  for (const tk of toks.slice(1)) {
    if (/^(\d*\.?\d+)%?$/.test(tk)) { let v = parseFloat(tk); if (tk.endsWith('%') || v > 1) v /= 100; b.intensidad = clamp(v); continue; }
    if (tk.startsWith('@')) { const a = tk.slice(1); b.at = /^-?\d*\.?\d+$/.test(a) ? parseFloat(a) : a; continue; }
    const m = tk.match(/^([a-záéíóúñ-]+):(.+)$/i); if (!m) throw new Error(`actua: token no entendido «${tk}» en «${txt}»`);
    const k = m[1].toLowerCase(), v = m[2];
    if (k === 'mira') b.mira = v;
    else if (k === 'manos') { const [g, px] = v.split('/'); if (!MANOS_DE[g]) throw new Error(`actua: gesto de manos desconocido «${g}»`); b.manos = g; if (px) b.abre = +px; }
    else if (k === 'postura') { if (!POSTURAS[v]) throw new Error(`actua: postura desconocida «${v}»`); b.postura = v; }
    else if (k === 'timing') { if (!TIMINGS.includes(v)) throw new Error(`actua: timing desconocido «${v}»`); b.timing = v; }
    else if (k === 'dura') b.dura = +v;
    else throw new Error(`actua: clave desconocida «${k}»`);
  }
  return b;
}

// =============================================================================================
// 4 · COMPILAR: beats → segmentos con tiempos absolutos. wordTime(palabra, linea) → s (de words.json real).
// =============================================================================================
export const LEAD = 0.12;          // los ojos llegan antes que el oído (igual que enfoque.js)
export const PAUSA = 0.32;         // «toma» antes del payoff: 0,2–0,5 s (más = aire muerto)
const RETRASO = 0.38;              // reacción retrasada: el oído procesa, luego el cuerpo
export function compilar(beats, { wordTime = null, perfil = 'insideOut', lineStart = null } = {}) {
  const P = PERFILES[perfil]; if (!P) throw new Error('actuacion: perfil desconocido ' + perfil);
  const out = [];
  beats.forEach((raw, i) => {
    const b = parseActua(raw.actua ?? raw, raw.actua ? { linea: raw.linea, at: raw.at } : {});
    let at = b.at;
    if (typeof at === 'string' && at.startsWith('w:')) { if (!wordTime) throw new Error('actuacion: falta wordTime para ' + at); at = wordTime(at.slice(2), b.linea ?? null); }
    if (at == null && b.linea != null && lineStart) at = lineStart(b.linea);
    if (typeof at !== 'number' || !isFinite(at)) throw new Error(`actuacion: beat ${i} sin momento (@w:palabra o @segundos)`);
    const E = EMOCIONES[b.emocion], dur = E.ataque.dur * P.durK, k = b.intensidad;
    const m0 = ALIAS_GESTO[b.manos ?? E.manos] || (b.manos ?? E.manos), manosModo = P.manosSustituye?.[m0] || m0;
    const seg = { i, id: b.id ?? `b${i}`, ...b, at, E, dur, k, perfil, t0: at - LEAD, manosModo };
    // timing → dónde empieza el ataque y qué pasa antes
    if (b.timing === 'pausa') { seg.pausa = [at - PAUSA, at]; seg.t0 = at - 0.02; seg.golpe = true; seg.dur = dur * 0.7; }
    else if (b.timing === 'retrasada') seg.t0 = at + RETRASO;
    else if (b.timing === 'doble-toma') { seg.toma = [at - LEAD, at + 0.22, at + 0.58]; seg.t0 = at + 0.58; seg.dur = Math.max(0.3, Math.min(dur, 0.34)); seg.k = clamp(k * 1.2, 0, 1.15); }
    else if (b.timing === 'remate') seg.remate = at + Math.max(0.65, dur + 0.35);
    out.push(seg);
  });
  out.sort((a, b) => a.t0 - b.t0);
  for (let j = 0; j < out.length; j++) { out[j].prev = j ? out[j - 1] : null; out[j].next = out[j + 1] || null; }
  return out;
}

// curva de entrada de un segmento con su intención (anticipación contraria + curva propia; puede pasar de 1)
function entrada(seg, t, retraso = 0) {
  const E = seg.E, P = PERFILES[seg.perfil], d = seg.dur, u = (t - seg.t0 - retraso) / d;
  if (u <= 0) {
    const a = E.ataque.antic; if (!a) return 0;
    const ua = (t - (seg.t0 - d * a) - retraso) / (d * a);       // la anticipación se COME del tiempo previo: el golpe no se corre
    return ua <= 0 || ua >= 1 ? 0 : -Math.sin(ua * Math.PI) * 0.16;
  }
  if (u >= 1) return 1;
  const f = EASE[E.ataque.ease];
  if (E.ataque.ease === 'outBack') return f(u, (E.ataque.over ?? 1.7) * P.sobreimpulso);
  return f(u);
}
/** peso del segmento en t, con cruce: cuando entra el siguiente, este se apaga con la entrada del otro
 *  (no hay dos emociones peleando). `dura` explícito suelta antes con su tiempo de liberación. */
function peso(seg, t, retraso = 0) {
  let w = entrada(seg, t, retraso);
  if (seg.dura != null) { const tr = seg.t0 + seg.dur + seg.dura + retraso; if (t > tr) w *= 1 - EASE.inOutSine(clamp((t - tr) / seg.E.suelta)); }
  if (seg.next) { const n = clamp(entrada(seg.next, t, retraso)); w *= 1 - n; }
  return w;
}

// =============================================================================================
// 5 · POSE: fusiona la actuación sobre la pose viva (poseBase). Devuelve campos de pose (lista blanca).
//     ctx = { heroX, els(t) → {id:{x,y,r}}, ojo:[x,y] (mundo) }
// =============================================================================================
const RETRASOS = { cara: 0, cabeza: 0.06, cuerpo: 0.12, manos: 0.16 };       // ojos → cara → cabeza → cuerpo → manos
function lado(seg, c) {   // +1 si el objetivo de mirada está a la derecha del héroe
  if (!seg.mira || !c?.els) return 1;
  const e = c.els(seg.at)?.[seg.mira]; return e ? Math.sign(e.x - (c.heroX ?? 540)) || 1 : 1;
}
/** qué hace el brazo L/R en un beat: {modo, mano} o {target, stop, mano} para señalar. */
function gestoBrazo(seg, lado2, t, c) {
  if (!seg) return { modo: 'reposo', mano: 'abierta' };
  const modo = seg.manosModo || 'reposo';
  if (modo === 'señala') {
    const el = seg.mira && c.els ? c.els(t)?.[seg.mira] : null; if (!el) return { modo: 'reposo', mano: 'abierta' };
    const der = el.x >= (c.heroX ?? 540);
    return (der ? 'R' : 'L') === lado2 ? { target: [el.x, el.y], stop: (el.r || 40) * 0.6, mano: 'señala' } : { modo: 'reposo', mano: 'abierta' };
  }
  if (SIMETRICAS.has(modo)) return { modo, mano: MANOS_DE[modo] };
  if (modo === 'pecho') return lado2 === 'L' ? { modo, mano: MANOS_DE[modo] } : { modo: 'reposo', mano: 'abierta' };
  if (modo === 'reposo') return { modo, mano: 'abierta' };
  return lado2 === 'R' ? { modo, mano: MANOS_DE[modo] } : { modo: 'reposo', mano: 'abierta' };
}
export function poseActuada(S, t, base, c = {}) {
  const out = {}, P = PERFILES[S[0]?.perfil || 'insideOut'];
  const acc = {}; for (const k of Object.keys(NEUTRO)) acc[k] = 0; acc.inclina = 0; acc.respira = 0;
  const add = (grp, ch, v) => { acc[ch] = (acc[ch] || 0) + v; };
  for (const seg of S) {
    const E = seg.E, k = seg.k, cad = E.cadena;
    for (const [grp, chs] of [['cara', CANALES_CARA], ['cabeza', CANALES_CABEZA], ['cuerpo', CANALES_CUERPO]]) {
      const w = peso(seg, t, RETRASOS[grp] * cad); if (Math.abs(w) < 1e-4) continue;
      const src = E[grp] || {}, post = seg.postura ? POSTURAS[seg.postura] : {};
      for (const ch of chs) {
        let v = (src[ch] || 0) + (grp !== 'cara' ? (post[ch] || 0) : 0);
        if (!v) continue;
        if (grp === 'cara' && P.caraPermitida && !P.caraPermitida.has(ch)) continue;    // Stick: sin cejas ni pupila
        v *= k * P[grp];
        if (ch === 'inclina') v *= lado(seg, c);
        add(grp, ch, v * w);
      }
    }
  }
  // vida en el sostenido: deriva lenta y chica (moving hold) — sin ella la pose se congela y se lee muñeco
  const vida = P.holdVida * 0.06;
  for (const ch of ['brow', 'headTilt', 'hombros']) if (acc[ch]) acc[ch] *= 1 + Math.sin(t * 1.7 + ch.length) * vida;
  // timing: pausa = «toma» (el cuerpo se arma y se queda quieto; respiración contenida) · doble toma · temblor
  let contiene = 0;
  for (const seg of S) {
    if (seg.pausa && t >= seg.pausa[0] - 0.05 && t < seg.pausa[1] + 0.12) {
      const u = clamp((t - seg.pausa[0]) / (seg.pausa[1] - seg.pausa[0])), ramp = EASE.outCubic(clamp(u * 3)) * (1 - clamp((t - seg.pausa[1]) / 0.12));
      contiene = Math.max(contiene, ramp); acc.ojo += 0.07 * ramp; acc.hipDrop += 9 * ramp * P.cuerpo; acc.brow += 0.12 * ramp;
    }
    if (seg.toma) {                                           // 1) mira con cara neutra 2) aparta y «procesa» 3) vuelve de golpe
      const [a, b] = seg.toma;
      if (t >= a && t < b) acc.headRot += 0.02;
      else if (t >= b && t < seg.toma[2]) { const u = clamp((t - b) / (seg.toma[2] - b)); acc.headRot += -0.16 * Math.sin(u * Math.PI) * P.cabeza; acc.smile += 0.05; }
    }
    if (seg.E.temblor) { const u = (t - seg.t0) / 0.55; if (u > 0 && u < 1) { const env = (1 - u) * (1 - u) * seg.E.temblor * seg.k;
      acc.hombros += Math.sin((t - seg.t0) * 2 * Math.PI * 11) * 3.2 * env; acc.headRot += Math.sin((t - seg.t0) * 2 * Math.PI * 9.3 + 1) * 0.012 * env; } }
  }
  // → campos de pose
  for (const ch of ['brow', 'cejaAsim', 'smile', 'bocaO', 'headTilt', 'headRot', 'headDY', 'hombros', 'hipDrop', 'lift']) if (acc[ch]) out[ch] = (base[ch] ?? NEUTRO[ch]) + acc[ch];
  if (acc.ojo) out.ojo = (base.ojo ?? 1) + acc.ojo;
  if (acc.pupila) out.pupila = (base.pupila ?? 1) + acc.pupila;
  if (acc.lid) out.lid = clamp((base.lid ?? NEUTRO.lid) + acc.lid, 0, 0.85);
  if (acc.inclina) out.lean = (base.lean ?? 0) + acc.inclina;
  if (acc.respira || contiene) out.breath = (base.breath ?? 0) * (1 - 0.85 * contiene) * (1 + 1.6 * clamp(acc.respira));   // alivio = exhalación grande; pausa = aire contenido
  if (out.lift != null) out.lift = Math.max(0, out.lift);
  if (out.hipDrop != null) out.hipDrop = Math.max(-10, out.hipDrop);
  if (out.bocaO != null) out.bocaO = clamp(out.bocaO, 0, 0.9);
  if (out.smile != null) out.smile = clamp(out.smile, -1, 1.1);
  // manos: manda el ÚLTIMO beat que ya arrancó (con su retraso de cadena); cada brazo mezcla desde lo que hacía
  // en el beat anterior hacia lo que pide este (sin saltos), y vuelve a reposo si el beat declara `dura`.
  let cur = null; for (const seg of S) if (t >= seg.t0 + RETRASOS.manos * seg.E.cadena - seg.dur * (seg.E.ataque.antic || 0)) cur = seg;
  if (cur) {
    const ret = RETRASOS.manos * cur.E.cadena, pin = entrada(cur, t, ret);
    let rel = 1; if (cur.dura != null) { const tr = cur.t0 + cur.dur + cur.dura + ret; rel = 1 - EASE.inOutSine(clamp((t - tr) / cur.E.suelta)); }
    for (const lado2 of ['L', 'R']) {
      const quiere = gestoBrazo(cur, lado2, t, c), tenia = gestoBrazo(cur.prev, lado2, t, c);
      if (quiere.modo === 'reposo' && tenia.modo === 'reposo') continue;
      let spec;
      const de = tenia.target ? tenia.target : tenia.modo;
      if (rel < 1) spec = quiere.target ? { target: quiere.target, stop: quiere.stop, p: clamp(rel), de: 'reposo' } : { modo: quiere.modo, p: clamp(rel), de: 'reposo', abre: cur.abre };
      else if (quiere.target) spec = { target: quiere.target, stop: quiere.stop, p: clamp(pin * P.manos), de };
      else spec = { modo: quiere.modo, p: clamp(pin * P.manos, -0.1, 1.12), de, abre: quiere.modo === 'muestra' ? cur.abre : (tenia.modo === 'muestra' ? cur.prev?.abre : undefined) };
      out['arm' + lado2] = spec;
      out['hand' + lado2] = (pin > 0.3 && rel > 0.3 ? quiere.mano : tenia.mano) || 'abierta';
    }
  }
  return out;
}

/** objetivo de mirada en t (mundo) o undefined si el director no opina (entonces manda enfoque.js / reposo).
 *  camara = mira al espectador (ojos al frente). La doble toma aparta la mirada y vuelve. */
export function miradaActuada(S, t, c = {}) {
  let cur = null; for (const seg of S) if (t >= seg.at - LEAD - 0.02) cur = seg;
  if (!cur || !cur.mira || cur.mira === 'nada') return undefined;
  const ojo = c.ojo || [c.heroX ?? 540, 900];
  const obj = (id) => {
    if (id === 'camara') return null;                                        // null = mirar al frente (look 0,0)
    if (id === 'arriba') return [ojo[0] + 60, ojo[1] - 700];
    if (id === 'abajo') return [ojo[0] + 40, ojo[1] + 700];
    if (id === 'lejos') return [ojo[0] - 900, ojo[1] - 60];
    const e = c.els ? c.els(t)?.[id] : null; return e ? [e.x, e.y] : undefined;
  };
  if (cur.toma && t >= cur.toma[1] && t < cur.toma[2]) return [ojo[0] - 700 * lado(cur, c), ojo[1] + 120];   // aparta: «procesa»
  // micro-sacadas en sostenidos largos: el ojo vivo nunca está clavado (±14 px, cada ~0,9 s, determinista)
  const base = obj(cur.mira); if (base === undefined || base === null) return base;
  const hold = t - cur.at, n = Math.floor(hold / 0.9);
  if (hold > 0.9) return [base[0] + (rnd(n * 3.1 + cur.i) - 0.5) * 28, base[1] + (rnd(n * 7.7 + cur.i) - 0.5) * 20];
  return base;
}
/** instantes de cambio de mirada → parpadeo en el giro (figura.js parpadea en p.saccades). */
export function sacadas(S) { const out = []; for (const seg of S) { out.push(seg.at - LEAD); if (seg.toma) out.push(seg.toma[1], seg.toma[2]); } return out; }

/** Envuelve una poseFn de escena: poseFn(t) de siempre + la actuación encima. `c` = contexto de la escena.
 *  Uso: heroeInsideOut(t, x, y, s, conActuacion(S, (t) => poseBase(t, {...}), c), { mirada: miradaCon(S, focoFn, c) }) */
export function conActuacion(S, poseFn, c = {}) {
  const sac = sacadas(S);
  return (t) => { const b = poseFn(t), a = poseActuada(S, t, b, c); return { ...b, ...a, saccades: [...(b.saccades || []), ...sac] }; };
}
/** mirada combinada: el director manda cuando declara `mira`; si no, el foco por palabra (enfoque.js) o reposo. */
export function miradaCon(S, focoFn, c = {}) {
  return (t) => { const a = miradaActuada(S, t, c); return a !== undefined ? a : (focoFn ? focoFn(t) : null); };   // null = al frente (cámara)
}

// =============================================================================================
// 6 · CUES para el sonido (sonido/mezcla.py): el silencio diseñado y el impacto caen donde actúa el héroe.
// =============================================================================================
export function cuesActuacion(S) {
  const out = [];
  for (const seg of S) {
    if (seg.pausa) out.push({ tipo: 'pausa', t0: +seg.pausa[0].toFixed(3), t1: +seg.pausa[1].toFixed(3) }, { tipo: 'golpe', t: +seg.at.toFixed(3), emocion: seg.emocion });
    if (seg.toma) out.push({ tipo: 'toma', t: +seg.toma[2].toFixed(3) });
    if (['susto', 'asombro', 'euforia'].includes(seg.emocion) && seg.k >= 0.6 && !seg.pausa) out.push({ tipo: 'reaccion', t: +seg.t0.toFixed(3), emocion: seg.emocion });
  }
  return out.sort((a, b) => (a.t ?? a.t0) - (b.t ?? b.t0));
}

// =============================================================================================
// 7 · TRANSFERENCIA a Paper Atlas / Map Shorts: la misma emoción actúa un PROP (pin, bandera, órgano, mapa).
//     Devuelve {dx, dy, sx, sy, rot} para aplicar AL PROP (escala permitida: es el objeto, no el héroe).
// =============================================================================================
export function actuarProp(S, t, { tam = 100 } = {}) {
  let sx = 1, sy = 1, dy = 0, dx = 0, rot = 0;
  for (const seg of S) {
    const w = peso(seg, t), k = seg.k; if (Math.abs(w) < 1e-4) continue;
    switch (seg.emocion) {
      case 'asombro': sy += 0.22 * k * w; sx -= 0.1 * k * w; dy -= tam * 0.25 * k * w; break;                 // se estira hacia arriba
      case 'susto': sy -= 0.16 * k * w; sx += 0.12 * k * w; dy -= tam * 0.4 * k * Math.max(0, w);              // brinco aplastado
        { const u = (t - seg.t0) / 0.55; if (u > 0 && u < 1) dx += Math.sin((t - seg.t0) * 2 * Math.PI * 11) * tam * 0.04 * (1 - u) * k; } break;
      case 'curiosidad': rot += 0.18 * k * w * lado(seg, {}); break;
      case 'duda': rot -= 0.1 * k * w; sx += 0.04 * k * w; break;
      case 'alivio': sy -= 0.07 * k * w; sx += 0.07 * k * w; dy += tam * 0.06 * k * w; break;                  // se desinfla
      case 'euforia': { const hop = Math.abs(Math.sin((t - seg.t0) * Math.PI * 2.2)) * (t > seg.t0 ? 1 : 0) * Math.max(0, 1 - (t - seg.t0) / 1.4); dy -= tam * 0.5 * k * hop * w; } break;
      case 'asco': rot -= 0.14 * k * w; sx -= 0.08 * k * w; break;
    }
  }
  return { dx, dy, sx, sy, rot };
}

// =============================================================================================
// 8 · VETO (correr junto a checkContinuidad/checkFoco/check-captions antes de renderizar)
// =============================================================================================
/** valida la lista de beats compilados. Devuelve [{nivel:'FAIL'|'ALERTA', msg}]. opts.payoffs = [s] del guion. */
export function checkActuacion(S, { perfil = null, payoffs = null, duracion = null } = {}) {
  const out = [], f = (nivel, msg) => out.push({ nivel, msg });
  const perfiles = new Set(S.map((s) => s.perfil)); if (perfiles.size > 1) f('FAIL', `más de un perfil en el mismo video (${[...perfiles].join(', ')}): identidad constante`);
  if (perfil && S.some((s) => s.perfil !== perfil)) f('FAIL', `perfil distinto al del estilo del video (${perfil})`);
  for (let i = 1; i < S.length; i++) {
    const dt = S[i].t0 - S[i - 1].t0;
    if (dt < 0.45) f('FAIL', `${S[i].id}: cambio de emoción a ${dt.toFixed(2)} s del anterior (<0,45 s = tic, no actuación)`);
  }
  for (let i = 2; i < S.length; i++) if (S[i].emocion === S[i - 1].emocion && S[i].emocion === S[i - 2].emocion && S[i].timing === S[i - 1].timing)
    f('ALERTA', `${S[i].id}: tres beats seguidos «${S[i].emocion}» con el mismo timing: plantilla, variar intensidad/timing/manos`);
  const altos = S.filter((s) => s.k >= 0.85).length; if (S.length >= 4 && altos / S.length > 0.3) f('ALERTA', `${altos}/${S.length} beats a intensidad ≥0,85: si todo es 10 nada es 10 (máx. ~30 %)`);
  const tomas = S.filter((s) => s.toma).map((s) => s.at); for (let i = 1; i < tomas.length; i++) if (tomas[i] - tomas[i - 1] < 20) f('ALERTA', `doble toma repetida a ${(tomas[i] - tomas[i - 1]).toFixed(1)} s: el recurso se gasta (máx. 1 cada 20 s)`);
  for (const s of S) {
    if (s.pausa && payoffs && !payoffs.some((p) => Math.abs(p - s.at) < 0.6)) f('ALERTA', `${s.id}: 'pausa' que no cae en un payoff del guion (la pausa promete un golpe)`);
    if (s.pausa && s.prev && s.pausa[0] < s.prev.t0 + 0.3) f('FAIL', `${s.id}: la pausa pisa la reacción anterior`);
    if (s.manosModo === 'señala' && (!s.mira || MIRADAS_ESPECIALES.includes(s.mira))) f('FAIL', `${s.id}: manos:señala sin elemento en 'mira'`);
    if (s.perfil === 'stick') {
      const cuerpo = Object.values(s.E.cuerpo || {}).reduce((a, v) => a + Math.abs(v), 0) + (s.manosModo !== 'reposo' ? 20 : 0) + (s.postura ? 10 : 0);
      if (s.emocion !== 'neutro' && cuerpo < 12) f('FAIL', `${s.id}: en Stick Story la emoción debe ir en el cuerpo (cara mínima, sin carita flotante)`);
    }
    if (duracion != null && s.at > duracion - 0.25) f('FAIL', `${s.id}: beat en la costura del bucle (último 0,25 s): el final debe empatar con el frame 0`);
  }
  return out;
}
/** veto de la POSE que sale (correr sobre fotogramas): solo campos de la lista blanca y sin saltos.
 *  saltoMax en px de articulación por fotograma a 60 fps, salvo en golpes declarados (pausa→golpe, toma). */
export function checkPoseSalida(poseFn, ts, { esqueleto = null, x = 540, y = 1500, s = 1, golpes = [], saltoMax = 38 } = {}) {
  const out = [], cruces = []; let prev = null;
  for (const t of ts) {
    const p = poseFn(t);
    for (const k of Object.keys(p)) if (!CAMPOS_POSE.has(k) && !(k in NEUTRO) && !['sway', 'breath', 'gaze', 'look', 'feet', 'talk', 't', 'blinkSeed'].includes(k)) out.push({ nivel: 'FAIL', msg: `t=${t.toFixed(3)}: campo de pose fuera de lista blanca «${k}»` });
    if (esqueleto) {
      const J = esqueleto(x, y, s, p), pts = [J.hip, J.neck, J.head.c, ...J.arms.map((a) => a.wr), ...J.legs.map((l) => l.knee)];
      // tanda 4: ningún brazo cruza la cara ni el cuello (salvo los gestos que van a la cara a propósito)
      J.arms.forEach((a, k) => {
        const A = k ? p.armR : p.armL, modo = A?.modo, aLaCara = ['boca', 'barbilla'].includes(modo) || ['boca', 'barbilla'].includes(A?.de);
        if (aLaCara || A?.target) return;
        const R = J.head.r, dCara = Math.min(distSeg(J.head.c, a.el, a.wr), distSeg(J.head.c, a.sh, a.el)), dCuello = distSeg(J.neck, a.el, a.wr);
        if (dCara < R * 0.95 || dCuello < R * 0.3) cruces.push({ t, lado: k ? 'R' : 'L', modo: modo || '-', d: Math.round(Math.min(dCara / R, dCuello / R) * 100) / 100 });
      });
      if (prev) { const d = Math.max(...pts.map((q, i) => Math.hypot(q[0] - prev[i][0], q[1] - prev[i][1])));
        if (d > saltoMax && !golpes.some((g) => t > g - 0.05 && t < g + 0.45)) out.push({ nivel: 'ALERTA', msg: `t=${t.toFixed(3)}: salto de ${d.toFixed(0)} px en un fotograma fuera de un golpe declarado` }); }
      prev = pts;
    }
  }
  if (cruces.length) out.push({ nivel: 'FAIL', msg: `brazo cruzando la cara o el cuello en ${cruces.length} fotogramas (desde t=${cruces[0].t.toFixed(2)}, gesto «${cruces[0].modo}»)`, cruces: cruces.slice(0, 5) });
  return out;
}
function distSeg(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2)); return Math.hypot(p[0] - a[0] - u * dx, p[1] - a[1] - u * dy); }
