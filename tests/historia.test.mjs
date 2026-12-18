// Tests de la FASE 5 del catálogo: HISTORIA Y PLANETA + receta de especies + pedidos del plan.   node --test tests/*.test.mjs
// Piezas: historia.barco historia.muralla historia.piramide historia.templo historia.letrina historia.daga historia.calendario-maya
//         historia.ciudad-sumergida historia.pan-pompeya planeta.mar planeta.desierto planeta.volcan planeta.ciudad-noche planeta.bosque
//         planeta.tunel animal.ornitorrinco animal.rana animal.medusa objeto.huevo objeto.reloj-arena efecto.cristales-hielo
//         efecto.arcoiris fondo.rio
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.env.SERVE_MODULE = path.join(RAIZ, 'banco-cine', 'serve.mjs');
const { CATALOGO, contrato, PRESUPUESTO, REFERENCIA_CPU } = await import('../catalogo/catalogo.mjs');
const { correr } = await import('../kit-visual/check-identidad.mjs');
const { medir, bajoTope } = await import('../banco-cine/perf.mjs');
const fallas = (r) => (r.fails || []).join(' | ');
const HIST = ['historia.barco', 'historia.muralla', 'historia.piramide', 'historia.templo', 'historia.letrina', 'historia.daga', 'historia.calendario-maya', 'historia.ciudad-sumergida', 'historia.pan-pompeya'];
const PLANETA = ['planeta.mar', 'planeta.desierto', 'planeta.volcan', 'planeta.ciudad-noche', 'planeta.bosque', 'planeta.tunel'];
const NUEVAS = ['animal.ornitorrinco', 'animal.rana', 'animal.medusa', 'objeto.huevo', 'objeto.reloj-arena', 'efecto.cristales-hielo', 'efecto.arcoiris'];
const TODAS = [...HIST, ...PLANETA, ...NUEVAS, 'fondo.rio'];
const P = (id) => CATALOGO.piezas.find((p) => p.id === id);

test('registro: las 23 piezas de la fase 5 (historia, planeta, receta de especies y pedidos del plan) están en SOMBRA, dos pieles, con muestra, escena, test, medidor y sonido', async () => {
  for (const id of TODAS) {
    const p = P(id); assert.ok(p, `falta ${id}`); assert.equal(p.estado, 'sombra', id); assert.deepEqual(p.pieles, ['stick', 'insideOut'], id); assert.ok(p.cpu && p.escena && p.sonido, id);
    const r = await contrato(p); assert.equal(r.d, true, `${id}: ${r.notas}`); assert.notEqual(r.b, false, `${id}: sin muestra`); assert.equal(r.c, true, `${id}: sin test`);
  }
});

test('PUERTA de identidad en verde: escenas POMPEYA (héroe + lupa al pan) y DROMÓN (fuego griego), en Stick y en Inside Out', async () => {
  for (const [e, id] of [['pompeya', 'historia.pan-pompeya'], ['dromon', 'historia.barco']]) for (const piel of ['stick', 'insideOut']) {
    const r = await correr({ page: `catalogo.html?escena=${e}&piel=${piel}`, paso: 0.45 }); assert.equal(r.veredicto, 'PASS', `${e} ${piel}: ${fallas(r)}`);
    assert.ok(r.muestras.some((m) => (m.piezas || []).some((x) => x.id === id)), `${e}: ${id} registrada como pieza`);
  }
});

test('PUERTA de identidad en verde: cada pieza nueva sola (historia, especies de la receta, pedidos del plan), en las dos pieles', async () => {
  for (const id of [...HIST, ...NUEVAS]) for (const piel of ['stick', 'insideOut']) {
    const r = await correr({ page: `catalogo.html?escena=pieza&id=${id}&piel=${piel}`, paso: 0.8 }); assert.equal(r.veredicto, 'PASS', `${id} ${piel}: ${fallas(r)}`);
  }
});

test('contrato (f) CPU sin GPU: las 23 piezas ≤ 0,30 × la patada Inside Out aprobada; escenas pompeya y dromón ≤ 1,2 ×', async () => {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const b = await chromium.launch({ args: ['--disable-gpu', '--disable-gpu-compositing'] });
  try {
    const m = (qs) => medir(qs, { browser: b, n: 60 }), ref = (await m(REFERENCIA_CPU)).mediana;
    for (const id of TODAS) { const r = await contrato(P(id), { cpu: { medir: m, ref } }); assert.equal(r.f, true, `${id}: ${r.notas.join(' · ')}`); }
    for (const e of ['pompeya', 'dromon']) for (const piel of ['stick', 'insideOut']) { const r = await bajoTope(m, `escena=${e}&piel=${piel}`, PRESUPUESTO.escena, REFERENCIA_CPU); assert.ok(r.ok, `${e} ${piel}: ${r.ms.toFixed(1)} ms > ${r.tope.toFixed(1)}`); }
  } finally { await b.close(); }
});

test('determinista: hojas de HISTORIA (dos pieles), RECETA DE ESPECIES y PEDIDOS DEL PLAN dan el mismo MD5 en dos renders', () => {
  for (const q of ['hoja=historia&piel=stick', 'hoja=historia&piel=insideOut', 'hoja=receta', 'hoja=pedidos']) {
    const md5 = () => { const out = path.join(fs.mkdtempSync(path.join(RAIZ, 'banco-cine', 'out-test-')), 'h.jpg');
      const r = spawnSync('node', [path.join(RAIZ, 'banco-cine', 'catalogo.mjs'), 'hoja', q, out], { encoding: 'utf8' });
      assert.equal(r.status, 0, r.stderr); const h = crypto.createHash('md5').update(fs.readFileSync(out)).digest('hex'); fs.rmSync(path.dirname(out), { recursive: true, force: true }); return h; };
    assert.equal(md5(), md5(), q);
  }
});

test('receta de especies: una especie nueva se arma con la receta y queda con la piel del canal (tinta + acento en Stick; video 1 en IO)', async () => {
  const R = await import('../kit-visual/receta-especie.js'), A = await import('../kit-visual/animales.js');
  for (const id of ['animal.ornitorrinco', 'animal.rana', 'animal.medusa']) { assert.equal(typeof R.ESPECIES_RECETA[id], 'function', id); const k = id.split('.')[1]; assert.ok(A.ESPECIE[k]?.acento && A.ESPECIE[k]?.io, `${id}: colores de la receta`); assert.ok(A.HABITAT[id], `${id}: hábitat`); }
});

test('anti-hueco del PLAN: los próximos episodios de la serie ya no tienen huecos — todo PARCIAL (falta solo el OK) y con fecha límite', () => {
  const r = spawnSync('python3', ['-I', path.join(RAIZ, 'catalogo', 'cobertura.py'), '--plan', path.join(RAIZ, 'tests', 'datos', 'cobertura', 'plan'), '--hoy=2026-12-18', '--json'], { encoding: 'utf8' });
  const ps = JSON.parse(r.stdout);
  assert.equal(ps.filter((p) => p.estado === 'hueco').length, 0, JSON.stringify(ps.filter((p) => p.estado === 'hueco').map((p) => p.pieza)));
  const orn = ps.find((p) => p.pieza === 'animal.ornitorrinco'); assert.equal(orn.primera_fecha, '2026-12-23'); assert.equal(orn.limite, '2026-12-21'); assert.match(orn.quien, /Pablo/); assert.match(orn.si_no_llega, /FALLBACK BONITO/);
});
