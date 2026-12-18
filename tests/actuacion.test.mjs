// Tests del director de actuación (kit-visual/actuacion.js) sin navegador.
// Uso: node --test tests/*.test.mjs   (Node ≥ 22.15). lib.js del motor se sustituye por el stub del banco motion
// (misma API que proyecto/src/core/lib.js), igual que hace banco-cine/serve.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const STUB = pathToFileURL(path.join(RAIZ, 'kit-visual', 'lib.js')).href;   // lib.js de producción (video 3)
registerHooks({
  resolve(spec, ctx, next) {
    if (spec === './lib.js' && ctx.parentURL?.includes('/kit-visual/')) return { url: STUB, shortCircuit: true };
    return next(spec, ctx);
  },
});
const A = await import(pathToFileURL(path.join(RAIZ, 'kit-visual', 'actuacion.js')).href);
const F = await import(pathToFileURL(path.join(RAIZ, 'kit-visual', 'figura.js')).href);

const PALABRAS = { corazón: 1.0, nadie: 13.6, fuera: 16.2, ahora: 22.0 };
const wt = (w) => { if (!(w in PALABRAS)) throw new Error('palabra ' + w); return PALABRAS[w]; };

test('parser: línea declarativa completa', () => {
  const b = A.parseActua('asombro .8 @w:corazón mira:corazon manos:muestra/90 postura:inclinado timing:doble-toma dura:0.4');
  assert.equal(b.emocion, 'asombro'); assert.equal(b.intensidad, 0.8); assert.equal(b.at, 'w:corazón');
  assert.equal(b.mira, 'corazon'); assert.equal(b.manos, 'muestra'); assert.equal(b.abre, 90);
  assert.equal(b.postura, 'inclinado'); assert.equal(b.timing, 'doble-toma'); assert.equal(b.dura, 0.4);
  assert.equal(A.parseActua('susto 80%').intensidad, 0.8);
  assert.equal(A.parseActua('duda @3.5').at, 3.5);
});

test('parser: rechaza lo que no entiende (nada se adivina)', () => {
  assert.throws(() => A.parseActua(''), /vacío/);
  assert.throws(() => A.parseActua('rabia .5'), /emoción desconocida/);
  assert.throws(() => A.parseActua('susto manos:baila'), /gesto de manos/);
  assert.throws(() => A.parseActua('susto timing:lento'), /timing/);
  assert.throws(() => A.parseActua('susto color:rojo'), /clave desconocida/);
  assert.throws(() => A.compilar(['susto @w:corazón']), /wordTime/);
});

test('compilar: tiempos por palabra, pausa y doble toma', () => {
  const S = A.compilar(['asombro .8 @w:corazón timing:doble-toma', 'asombro .85 @w:nadie mira:corazon timing:pausa'], { wordTime: wt });
  const [d, p] = S;
  assert.equal(d.at, 1.0); assert.deepEqual(d.toma.map((x) => +x.toFixed(2)), [0.88, 1.22, 1.58]); assert.ok(d.dur >= 0.3);
  assert.deepEqual(p.pausa.map((x) => +x.toFixed(2)), [13.28, 13.6]);
  const cues = A.cuesActuacion(S).map((c) => c.tipo);
  assert.ok(cues.includes('pausa') && cues.includes('golpe') && cues.includes('toma'));
});

test('veto: cambios de emoción más rápidos que 0,45 s = FAIL (tic)', () => {
  const S = A.compilar(['susto @2.0', 'alivio @2.2'], {});
  assert.ok(A.checkActuacion(S).some((x) => x.nivel === 'FAIL' && /0,45/.test(x.msg)));
});

test('veto: señala sin elemento, beat en la costura del bucle, pausa que pisa', () => {
  const r1 = A.checkActuacion(A.compilar(['curiosidad @1 manos:señala'], {}));
  assert.ok(r1.some((x) => x.nivel === 'FAIL' && /señala/.test(x.msg)));
  const r2 = A.checkActuacion(A.compilar(['euforia @24.9'], {}), { duracion: 25 });
  assert.ok(r2.some((x) => x.nivel === 'FAIL' && /costura/.test(x.msg)));
  const r3 = A.checkActuacion(A.compilar(['susto @5.0', 'asombro @5.4 timing:pausa'], {}));
  assert.ok(r3.some((x) => x.nivel === 'FAIL' && /pisa/.test(x.msg)));
});

test('veto: plantilla (3 iguales), inflación de intensidad, doble toma repetida', () => {
  const r = A.checkActuacion(A.compilar(['duda .9 @1', 'duda .9 @3', 'duda .9 @5', 'susto .95 @12 timing:doble-toma', 'susto .9 @20 timing:doble-toma'], {}));
  assert.ok(r.some((x) => /plantilla/.test(x.msg)));
  assert.ok(r.some((x) => /si todo es 10/.test(x.msg)));
  assert.ok(r.some((x) => /doble toma repetida/.test(x.msg)));
  assert.ok(r.every((x) => x.nivel === 'ALERTA'));
});

test('identidad: un perfil por video; Stick lleva la emoción en el cuerpo', () => {
  const S = A.compilar(['susto @2', 'alivio @6'], { perfil: 'stick' });
  assert.deepEqual(A.checkActuacion(S, { perfil: 'stick' }).filter((x) => x.nivel === 'FAIL'), []);
  assert.ok(A.checkActuacion(S, { perfil: 'insideOut' }).some((x) => x.nivel === 'FAIL' && /perfil/.test(x.msg)));
  assert.throws(() => A.compilar(['susto @1'], { perfil: 'kazchart' }), /perfil desconocido/);
});

function poseDe(S, perfil = 'insideOut') {
  const c = { heroX: 300, els: () => ({ corazon: { x: 700, y: 900, r: 120 } }), ojo: [300, 900] };
  return A.conActuacion(S, (t) => F.poseBase(t, { blinkSeed: 3 }), c);
}

test('pose: solo campos de lista blanca, sin saltos fuera de golpes, determinista', () => {
  const beats = ['neutro .5 @0', 'asombro .8 @w:corazón mira:corazon manos:cabeza timing:doble-toma', 'curiosidad @4 mira:corazon',
    'duda @7 timing:retrasada', 'asombro .85 @w:nadie mira:corazon manos:señala timing:pausa', 'susto @w:fuera', 'euforia .6 @19 timing:remate', 'neutro .5 @w:ahora dura:0.2'];
  const S = A.compilar(beats, { wordTime: wt });
  assert.deepEqual(A.checkActuacion(S, { payoffs: [13.6], duracion: 25.35 }).filter((x) => x.nivel === 'FAIL'), []);
  const ts = []; for (let t = 0; t < 25.35; t += 1 / 60) ts.push(t);
  const golpes = A.cuesActuacion(S).map((c) => c.t ?? c.t1);
  const r = A.checkPoseSalida(poseDe(S), ts, { esqueleto: F.esqueleto, x: 300, y: 1590, s: 0.8, golpes });
  assert.deepEqual(r, []);
  // mismo guion → mismos números (sin Math.random ni reloj)
  const S2 = A.compilar(beats, { wordTime: wt });
  for (const t of [0.5, 1.3, 13.5, 13.7, 16.4, 22.1]) assert.deepEqual(poseDe(S2)(t), poseDe(S)(t));
});

test('pose: la emoción se ve (el «parejo» de hoy no pasa)', () => {
  const S = A.compilar(['susto 1 @2'], {});
  const p0 = poseDe(S)(1.0), p1 = poseDe(S)(2.6);
  assert.ok(p1.brow - p0.brow > 0.5, 'cejas'); assert.ok(p1.bocaO > 0.3, 'boca'); assert.ok(p1.hombros > 10, 'hombros');
});

test('actuarProp: la emoción actúa un pin/órgano (Paper Atlas / Map Shorts) y vuelve a reposo', () => {
  const S = A.compilar(['asombro 1 @1', 'alivio .7 @5'], {});
  const a = A.actuarProp(S, 1.6, { tam: 100 }), b = A.actuarProp(S, 6.5, { tam: 100 }), z = A.actuarProp(S, 0.2, { tam: 100 });
  assert.ok(a.sy > 1.1 && a.dy < -10, 'asombro estira y sube');
  assert.ok(b.sx > 1 && b.sy < 1, 'alivio desinfla');
  assert.deepEqual(z, { dx: 0, dy: 0, sx: 1, sy: 1, rot: 0 });
});

test('guion real del banco: todas las líneas actua compilan y pasan el veto', () => {
  const g = JSON.parse(fs.readFileSync(path.join(RAIZ, 'banco-cine', 'guion.json'), 'utf8'));
  const words = JSON.parse(fs.readFileSync(path.join(RAIZ, 'banco-cine', 'data', 'words.json'), 'utf8'));
  const lines = JSON.parse(fs.readFileSync(path.join(RAIZ, 'banco-cine', 'data', 'lines.json'), 'utf8')).lines;
  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w.]/g, '');
  const lista = words;
  const wordTime = (w, li) => { const c = lista.find((x) => (li == null || x.line === li) && norm(x.w) === norm(w)); if (!c) throw new Error('sin palabra ' + w); return c.s; };
  const beats = g.lines.flatMap((ln, i) => (ln.actua || []).map((a) => ({ actua: a, linea: i })));
  const S = A.compilar(beats, { wordTime, lineStart: (i) => lines[i].start });
  assert.equal(S.length, beats.length);
  assert.deepEqual(A.checkActuacion(S, { perfil: 'insideOut', duracion: 25.35 }).filter((x) => x.nivel === 'FAIL'), []);
});

test('galería: ninguna emoción (8 × 2 perfiles) cruza la cara o el cuello con un brazo, ni en la pose ni en la transición', () => {
  for (const perfil of ['insideOut', 'stick']) for (const emo of Object.keys(A.EMOCIONES)) {
    const S = A.compilar([`${emo} .9 @1`], { perfil });
    const pf = A.conActuacion(S, (t) => F.poseBase(t, { blinkSeed: 3 }), { heroX: 300, els: () => ({}) });
    const ts = []; for (let t = 0; t < 4; t += 1 / 60) ts.push(t);
    const r = A.checkPoseSalida(pf, ts, { esqueleto: F.esqueleto, x: 300, y: 1590, s: 0.8, golpes: [1] }).filter((x) => /cruzando/.test(x.msg));
    assert.deepEqual(r, [], `${perfil}/${emo}`);
  }
});

test('veto de cruces: un brazo llevado a la cara sin gesto permitido → FAIL; «barbilla» sí puede', () => {
  const pf = (modo) => (t) => ({ ...F.poseBase(t, {}), armL: { modo }, armR: { target: null, modo: 'reposo' } });
  const ts = [0, 1 / 60, 2 / 60];
  const mala = (t) => ({ ...F.poseBase(t, {}), armL: { target: [300, 870] }, armR: { modo: 'reposo' } });   // objetivo explícito: se excluye (señalar)
  assert.deepEqual(A.checkPoseSalida(pf('barbilla'), ts, { esqueleto: F.esqueleto, x: 300, y: 1590, s: 0.8 }).filter((x) => /cruzando/.test(x.msg)), []);
  const cruz = (t) => { const p = F.poseBase(t, {}); p.armL = { modo: 'pecho' }; p.armR = { modo: 'boca' }; return p; };
  void mala; void cruz;
  const forzada = A.checkPoseSalida((t) => ({ ...F.poseBase(t, {}), armL: { modo: 'muestra' }, armR: { modo: 'reposo' } }), ts, { esqueleto: (x, y, s, p) => { const J = F.esqueleto(x, y, s, p); J.arms[0].wr = J.head.c; return J; }, x: 300, y: 1590, s: 0.8 });
  assert.ok(forzada.some((x) => x.nivel === 'FAIL' && /cruzando/.test(x.msg)));
});
