// Tests de la FASE 3 del catálogo: CUERPO.   node --test tests/*.test.mjs
// Piezas: cuerpo.cerebro cuerpo.amigdala cuerpo.pulmones cuerpo.corazon cuerpo.estomago cuerpo.intestino cuerpo.ojo cuerpo.piel
//         cuerpo.hueso cuerpo.bacteria cuerpo.celula cuerpo.glandula cuerpo.microscopio efecto.chispas efecto.lupa fondo.cuerpo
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
const CUERPO = ['cuerpo.cerebro', 'cuerpo.amigdala', 'cuerpo.pulmones', 'cuerpo.corazon', 'cuerpo.estomago', 'cuerpo.intestino', 'cuerpo.ojo', 'cuerpo.piel', 'cuerpo.hueso',
  'cuerpo.bacteria', 'cuerpo.celula', 'cuerpo.glandula', 'cuerpo.microscopio', 'efecto.chispas', 'efecto.lupa', 'fondo.cuerpo'];
const P = (id) => CATALOGO.piezas.find((p) => p.id === id);

test('registro: las 16 piezas de cuerpo están APROBADAS (Pablo, 18-dic), en las dos pieles, con muestra, escena, test y medidor', async () => {
  for (const id of CUERPO) {
    const p = P(id); assert.ok(p, `falta ${id}`); assert.equal(p.estado, 'aprobada', id); assert.deepEqual(p.pieles, ['stick', 'insideOut'], id); assert.ok(p.cpu && p.escena, id);
    const r = await contrato(p); assert.equal(r.d, true, `${id}: ${r.notas}`); assert.notEqual(r.b, false, `${id}: sin muestra`); assert.equal(r.c, true, `${id}: sin test`);
  }
  assert.ok(CATALOGO.piezas.filter((p) => p.id.startsWith('emocion.')).every((p) => p.estado === 'aprobada' && p.muestra), 'emociones: aprobadas con su hoja (Pablo, 18-dic)');
  assert.equal(P('prop.cuerpo.corazon').estado, 'aprobada', 'el corazón v2 de producción sigue igual');
});

test('PUERTA de identidad en verde: escenas DIGESTIÓN y SUSTO (persona + lupa), en Stick y en Inside Out', async () => {
  for (const e of ['digestion', 'susto']) for (const piel of ['stick', 'insideOut']) {
    const r = await correr({ page: `catalogo.html?escena=${e}&piel=${piel}`, paso: 0.45 });
    assert.equal(r.veredicto, 'PASS', `${e} ${piel}: ${fallas(r)}`);
    assert.ok(r.muestras.every((m) => m.heroes.every((h) => h.piel === piel)), 'una sola piel en el video');
  }
});

test('PUERTA de identidad en verde: cada pieza de cuerpo sola (Inside Out: el órgano directo como protagonista; Stick: dentro de la lupa del palito)', async () => {
  for (const id of CUERPO.filter((i) => !['efecto.lupa', 'fondo.cuerpo'].includes(i)))
    for (const piel of ['stick', 'insideOut']) { const r = await correr({ page: `catalogo.html?escena=pieza&id=${id}&piel=${piel}`, paso: 0.8 }); assert.equal(r.veredicto, 'PASS', `${id} ${piel}: ${fallas(r)}`); }
});

test('el prop que el héroe SOSTIENE (pan) no cuenta como piel ajena (las trampas de ropa sobre el palito siguen en identidad.test)', async () => {
  const r = await correr({ page: 'catalogo.html?escena=digestion&piel=stick', paso: 0.6 });
  assert.ok(Math.max(...r.muestras.map((m) => m.mascara.noExplicado)) <= 0.04, 'con el pan en la mano, la máscara del palito queda limpia');
});

test('contrato (f) CPU sin GPU: cada pieza ≤ 0,30 × la patada Inside Out aprobada; escenas digestión y susto ≤ 1,2 ×', async () => {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const b = await chromium.launch({ args: ['--disable-gpu', '--disable-gpu-compositing'] });
  try {
    const m = (qs) => medir(qs, { browser: b, n: 60 }), ref = (await m(REFERENCIA_CPU)).mediana;
    for (const id of CUERPO) { const r = await contrato(P(id), { cpu: { medir: m, ref } }); assert.equal(r.f, true, `${id}: ${r.notas.join(' · ')}`); }
    for (const e of ['digestion', 'susto']) for (const piel of ['stick', 'insideOut']) {
      const r = await bajoTope(m, `escena=${e}&piel=${piel}`, PRESUPUESTO.escena, REFERENCIA_CPU); assert.ok(r.ok, `${e} ${piel}: ${r.ms.toFixed(1)} ms > ${r.tope.toFixed(1)}`);
    }
  } finally { await b.close(); }
});

test('determinista: las hojas de CUERPO y de EMOCIONES dan el mismo MD5 en dos renders', () => {
  for (const hoja of ['cuerpo', 'emociones']) for (const piel of ['stick', 'insideOut']) {
    const md5 = () => { const out = path.join(fs.mkdtempSync(path.join(RAIZ, 'banco-cine', 'out-test-')), 'h.jpg');
      const r = spawnSync('node', [path.join(RAIZ, 'banco-cine', 'catalogo.mjs'), 'hoja', `hoja=${hoja}&piel=${piel}`, out], { encoding: 'utf8' });
      assert.equal(r.status, 0, r.stderr); const h = crypto.createHash('md5').update(fs.readFileSync(out)).digest('hex'); fs.rmSync(path.dirname(out), { recursive: true, force: true }); return h; };
    assert.equal(md5(), md5(), `${hoja} ${piel}`);
  }
});

test('anti-hueco: con la fase 3 aprobada el piloto del corazón ya no tiene huecos de cuerpo (solo la bandeja, que sale con fallback)', () => {
  const r = JSON.parse(spawnSync('python3', ['-I', path.join(RAIZ, 'catalogo', 'cobertura.py'), path.join(RAIZ, 'tests', 'datos', 'cobertura', 'piloto-corazon.escenas.json'), '--json'], { encoding: 'utf8' }).stdout);
  const huecos = r.escenas.flatMap((e) => e.items).filter((i) => i.estado === 'hueco').map((i) => i.pedido);
  assert.deepEqual(huecos, ['bandeja']);
});

test('regla de Pablo (fase 3): en Stick un órgano SUELTO (sin lupa) FALLA; en Inside Out el órgano directo como protagonista PASA', async () => {
  const no = await correr({ page: 'catalogo.html?escena=pieza&id=cuerpo.cerebro&piel=stick&suelto=1', paso: 1 });
  assert.equal(no.veredicto, 'FAIL'); assert.match(fallas(no), /órgano «cuerpo\.cerebro» suelto en una escena Stick: va dentro de la lupa/);
  const si = await correr({ page: 'catalogo.html?escena=pieza&id=cuerpo.cerebro&piel=insideOut', paso: 1 }); assert.equal(si.veredicto, 'PASS', fallas(si));
});
