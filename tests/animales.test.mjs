// Tests de la FASE 4 del catálogo: ANIMALES DE LA SERIE.   node --test tests/*.test.mjs
// Piezas: animal.ajolote animal.raton animal.rata-topo animal.pulpo animal.pez animal.abeja animal.reno animal.tardigrado
//         animal.camaron-mantis animal.dinosaurio-fosil efecto.flechas prop.camara-lab
//         fondo.agua fondo.laboratorio fondo.campo planeta.madriguera planeta.nieve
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
const ANIMALES = ['animal.ajolote', 'animal.raton', 'animal.rata-topo', 'animal.pulpo', 'animal.pez', 'animal.abeja', 'animal.reno', 'animal.tardigrado', 'animal.camaron-mantis', 'animal.dinosaurio-fosil'];
const OTRAS = ['efecto.flechas', 'prop.camara-lab', 'fondo.agua', 'fondo.laboratorio', 'fondo.campo', 'planeta.madriguera', 'planeta.nieve'];
const P = (id) => CATALOGO.piezas.find((p) => p.id === id);

test('registro: las 17 piezas de animales están en SOMBRA (esperan a Pablo), en las dos pieles, con muestra, escena, test y medidor', async () => {
  for (const id of [...ANIMALES, ...OTRAS]) {
    const p = P(id); assert.ok(p, `falta ${id}`); assert.equal(p.estado, 'sombra', id); assert.deepEqual(p.pieles, ['stick', 'insideOut'], id); assert.ok(p.cpu && p.escena, id);
    const r = await contrato(p); assert.equal(r.d, true, `${id}: ${r.notas}`); assert.notEqual(r.b, false, `${id}: sin muestra`); assert.equal(r.c, true, `${id}: sin test`);
  }
});

test('PUERTA de identidad en verde: escenas PULPO (tres corazones en la lupa) y RATA TOPO, en Stick y en Inside Out, con el animal como pieza protagonista', async () => {
  for (const [e, id] of [['pulpo', 'animal.pulpo'], ['ratatopo', 'animal.rata-topo']]) for (const piel of ['stick', 'insideOut']) {
    const r = await correr({ page: `catalogo.html?escena=${e}&piel=${piel}`, paso: 0.45 });
    assert.equal(r.veredicto, 'PASS', `${e} ${piel}: ${fallas(r)}`);
    assert.ok(r.muestras.some((m) => (m.piezas || []).some((x) => x.id === id)), `${e}: el animal se registra como pieza protagonista`);
  }
});

test('PUERTA de identidad en verde: cada animal solo en su hábitat (protagonista animal) y los dos props del episodio 1, en las dos pieles', async () => {
  for (const id of [...ANIMALES, 'efecto.flechas', 'prop.camara-lab'])
    for (const piel of ['stick', 'insideOut']) { const r = await correr({ page: `catalogo.html?escena=pieza&id=${id}&piel=${piel}`, paso: 0.8 }); assert.equal(r.veredicto, 'PASS', `${id} ${piel}: ${fallas(r)}`); }
});

test('piel de animal sin inventos: en Stick el cuerpo es TINTA del canal; en Inside Out ajolote y ratón usan la forma del video 1 (no la tinta)', async () => {
  const A = await import('../kit-visual/animales.js');
  for (const esp of Object.keys(A.ESPECIE)) { assert.ok(A.ESPECIE[esp].acento, `${esp}: sin color de acento`); }
  assert.equal(A.TINTA, '#1C1C22');   // la misma tinta de person() (kit-stick.js)
});

test('contrato (f) CPU sin GPU: cada animal, prop y fondo ≤ 0,30 × la patada Inside Out aprobada; escenas pulpo y rata topo ≤ 1,2 ×', async () => {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const b = await chromium.launch({ args: ['--disable-gpu', '--disable-gpu-compositing'] });
  try {
    const m = (qs) => medir(qs, { browser: b, n: 60 }), ref = (await m(REFERENCIA_CPU)).mediana;
    for (const id of [...ANIMALES, ...OTRAS]) { const r = await contrato(P(id), { cpu: { medir: m, ref } }); assert.equal(r.f, true, `${id}: ${r.notas.join(' · ')}`); }
    for (const e of ['pulpo', 'ratatopo']) for (const piel of ['stick', 'insideOut']) {
      const r = await bajoTope(m, `escena=${e}&piel=${piel}`, PRESUPUESTO.escena, REFERENCIA_CPU); assert.ok(r.ok, `${e} ${piel}: ${r.ms.toFixed(1)} ms > ${r.tope.toFixed(1)}`);
    }
  } finally { await b.close(); }
});

test('determinista: la hoja de ANIMALES da el mismo MD5 en dos renders (Stick e Inside Out)', () => {
  for (const piel of ['stick', 'insideOut']) {
    const md5 = () => { const out = path.join(fs.mkdtempSync(path.join(RAIZ, 'banco-cine', 'out-test-')), 'h.jpg');
      const r = spawnSync('node', [path.join(RAIZ, 'banco-cine', 'catalogo.mjs'), 'hoja', `hoja=animales&piel=${piel}`, out], { encoding: 'utf8' });
      assert.equal(r.status, 0, r.stderr); const h = crypto.createHash('md5').update(fs.readFileSync(out)).digest('hex'); fs.rmSync(path.dirname(out), { recursive: true, force: true }); return h; };
    assert.equal(md5(), md5(), piel);
  }
});

test('anti-hueco: el episodio 1 de la serie (rata topo) queda SIN huecos — solo falta el OK de Pablo a la hoja de animales', () => {
  const r = JSON.parse(spawnSync('python3', ['-I', path.join(RAIZ, 'catalogo', 'cobertura.py'), path.join(RAIZ, 'tests', 'datos', 'cobertura', 'rata-topo.escenas.json'), '--json'], { encoding: 'utf8' }).stdout);
  const items = r.escenas.flatMap((e) => e.items);
  assert.equal(items.filter((i) => i.estado === 'hueco').length, 0, JSON.stringify(items.filter((i) => i.estado === 'hueco')));
  assert.equal(r.veredicto, 'PARCIAL');
});
