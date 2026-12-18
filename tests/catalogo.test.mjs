// Tests del CATÁLOGO (fases 0 y 1).   node --test tests/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.env.SERVE_MODULE = path.join(RAIZ, 'banco-cine', 'serve.mjs');
const { CATALOGO, contrato, buscar } = await import('../catalogo/catalogo.mjs');
const { correr } = await import('../kit-visual/check-identidad.mjs');
const A = await import('../kit-visual/acciones.js');
const fallas = (r) => (r.fails || []).join(' | ');

// ---------- fase 0: registro + contrato ----------
test('registro: esquema completo, estados y familias válidos, ids únicos', () => {
  const ids = new Set();
  for (const p of CATALOGO.piezas) {
    for (const k of ['id', 'familia', 'mundo', 'estilos', 'modulo', 'funcion', 'estado', 'origen', 'alias']) assert.ok(p[k] != null, `${p.id}: falta ${k}`);
    assert.ok(CATALOGO.familias.includes(p.familia), `${p.id}: familia ${p.familia}`);
    assert.ok(['aprobada', 'sombra', 'propuesta'].includes(p.estado), `${p.id}: estado ${p.estado}`);
    assert.ok(!ids.has(p.id), `id repetido ${p.id}`); ids.add(p.id);
  }
  assert.ok(buscar({ familia: 'acciones' }).length >= 20);
  assert.ok(buscar({ estilo: 'insideOut', familia: 'personajes' }).length >= 2);
});

test('contrato: ninguna pieza «aprobada» lo rompe; gorro/corona siguen como propuesta (decide Pablo)', async () => {
  const rs = await Promise.all(CATALOGO.piezas.map((p) => contrato(p)));
  assert.deepEqual(rs.filter((r) => r.estado === 'aprobada' && r.contrato === 'incompleto').map((r) => r.id), []);
  assert.equal(rs.find((r) => r.id === 'accesorio.gorro-corona-casco').contrato, 'propuesta');   // gorro/corona: siguen vetados
  assert.ok(rs.filter((r) => r.id.startsWith('accion.')).every((r) => r.contrato === 'completo' && r.estado === 'aprobada'), 'cada acción: aprobada (Pablo, 18-dic) con muestra + test + registro');
  assert.ok(rs.filter((r) => r.d === false).length === 0, 'todo lo registrado existe en el código');
});

test('contrato con identidad (Chromium): la acción patear y el fallback pasan su escena de muestra', async () => {
  for (const id of ['accion.patear', 'efecto.fallback-bonito']) {
    const r = await contrato(CATALOGO.piezas.find((p) => p.id === id), { identidad: true, correr });
    assert.equal(r.a, true, `${id}: ${r.notas.join(' · ')}`); assert.equal(r.contrato, 'completo');
  }
});

// ---------- fase 1: acciones ----------
test('acciones: 20, cada una con antic → contacto → reacción → asentamiento ordenadas dentro de su duración', () => {
  assert.equal(A.LISTA_ACCIONES.length, 20);
  for (const id of A.LISTA_ACCIONES) {
    const a = A.ACCIONES[id], f = a.fases, orden = ['antic', 'contacto', 'reaccion', 'asentamiento'];
    assert.deepEqual(Object.keys(f), orden, id);
    orden.reduce((t, k) => { assert.ok(f[k][0] >= t - 1e-9 && f[k][1] > f[k][0] && f[k][1] <= a.dur + 1e-9, `${id}.${k}`); return f[k][1]; }, 0);
  }
});

test('acciones: deterministas y con pose completa (misma pose → dos pieles)', () => {
  for (const id of A.LISTA_ACCIONES) for (const t of [0, 0.37, 1.1]) {
    const p = A.accion(id, t); assert.deepEqual(p, A.accion(id, t));
    assert.equal(p.brazos.d.length + p.brazos.a.length + p.piernas.d.length + p.piernas.a.length, 8);
    assert.ok(Number.isFinite(p.rot) && Number.isFinite(p.lean) && ['calm', 'happy', 'worried', 'scared', 'determined', 'sleepy'].includes(p.mood), id);
  }
  assert.equal(A.faseEn('patear', 0.5), 'contacto'); assert.equal(A.accion('recibir-patada', 2.4).rot, -90);
});

test('secundarios: solo escala + un rasgo aprobado (pelo, barba, moño); otro rasgo → error, nunca accesorio', () => {
  assert.deepEqual(A.RASGOS, ['pelo', 'barba', 'moño']);
  assert.throws(() => A.stickPose(A.REPOSO, { x: 0, y: 0, rasgo: 'corona' }), /no aprobado/);
  assert.throws(() => A.insideOutPose(A.REPOSO, { x: 0, y: 0, rasgo: 'casco' }), /no aprobado/);
});

test('PRUEBA REINA «uno patea, el otro cae»: puerta en verde en Stick y en Inside Out, con secundario de rasgo', async () => {
  for (const piel of ['stick', 'insideOut']) {
    const r = await correr({ page: `catalogo.html?escena=patada&piel=${piel}`, paso: 0.5 });
    assert.equal(r.veredicto, 'PASS', `${piel}: ${fallas(r)}`);
    const m = r.muestras.find((x) => x.t >= 1.15);
    assert.ok(m.heroes.filter((h) => h.piel === piel && !h.rasgo).length >= 1 && m.heroes.some((h) => h.rasgo === 'pelo'), piel);
    assert.ok(r.muestras.every((x) => x.heroes.every((h) => h.piel === piel)), 'una sola piel en el video');
  }
});

test('fallback bonito (silueta + foco + dato gigante como única capa): puerta en verde en las dos pieles', async () => {
  for (const piel of ['stick', 'insideOut']) { const r = await correr({ page: `catalogo.html?escena=fallback&piel=${piel}`, paso: 1 }); assert.equal(r.veredicto, 'PASS', `${piel}: ${fallas(r)}`); }
});

test('determinista: la hoja de acciones da el mismo MD5 en dos renders', () => {
  const md5 = () => { const out = path.join(fs.mkdtempSync(path.join(RAIZ, 'banco-cine', 'out-test-')), 'h.jpg');
    const r = spawnSync('node', [path.join(RAIZ, 'banco-cine', 'catalogo.mjs'), 'hoja', 'hoja=acciones&piel=stick', out], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr); const h = crypto.createHash('md5').update(fs.readFileSync(out)).digest('hex'); fs.rmSync(path.dirname(out), { recursive: true, force: true }); return h; };
  assert.equal(md5(), md5());
});

// ---------- anti-hueco sobre 3 guiones reales del día 1 ----------
const cob = (g) => { const r = spawnSync('python3', ['-I', path.join(RAIZ, 'catalogo', 'cobertura.py'), path.join(RAIZ, 'tests', 'datos', 'cobertura', `${g}.escenas.json`), '--json'], { encoding: 'utf8' }); return { code: r.status, ...JSON.parse(r.stdout) }; };
const item = (r, esc, pedido) => r.escenas.find((e) => e.id === esc).items.find((i) => i.pedido === pedido);
test('cobertura ESPACIO (océanos, Stick): con la fase 2 aprobada queda todo CUBIERTO salvo las «olas» (fase 5 → fallback); el casco va porque es espacio', () => {
  const r = cob('oceanos'); assert.equal(r.veredicto, 'HUECO'); assert.equal(r.code, 1);
  assert.equal(item(r, 'S1', 'tierra').estado, 'cubierto'); assert.equal(item(r, 'S1', 'tierra').pieza, 'espacio.planeta');
  assert.equal(item(r, 'S5', 'casco de astronauta').estado, 'cubierto');          // aprobado por Pablo SOLO para espacio
  assert.equal(item(r, 'S9', 'telescopio').estado, 'cubierto'); assert.equal(item(r, 'S9', 'mirar-telescopio').estado, 'cubierto');
  assert.equal(item(r, 'S7', 'olas').estado, 'hueco'); assert.match(item(r, 'S7', 'olas').construir, /planeta\.mar \(fase 5/); assert.match(item(r, 'S7', 'olas').salida, /FALLBACK BONITO/);
  assert.equal(r.resumen.cubierto, 9);
});
test('cobertura CUERPO (piloto corazón, Inside Out): corazón y puño cubiertos; cerebro y chispas cubiertos (fase 3 aprobada); bandeja sale con fallback', () => {
  const r = cob('piloto-corazon');
  assert.equal(item(r, 'S2', 'puño').estado, 'cubierto'); assert.equal(item(r, 'S1', 'corazón').estado, 'cubierto');
  assert.equal(item(r, 'S5', 'cerebro').estado, 'cubierto'); assert.equal(item(r, 'S5', 'cerebro').pieza, 'cuerpo.cerebro');   // fase 3 aprobada
  assert.equal(item(r, 'S6', 'bandeja').estado, 'hueco'); assert.match(item(r, 'S6', 'bandeja').salida, /FALLBACK BONITO/);
  assert.equal(item(r, 'S1', 'personaje.insideOut.heroe').estado, 'cubierto');
});
test('cobertura ANIMAL (rata topo, Inside Out con protagonista animal): la rata topo ya existe (fase 4 en sombra); el medidor existe solo en Stick', () => {
  const r = cob('rata-topo');
  assert.equal(item(r, 'S1', 'rata topo').estado, 'parcial'); assert.equal(item(r, 'S1', 'rata topo').pieza, 'animal.rata-topo');   // fase 4 en sombra
  assert.equal(item(r, 'S4', 'medidor').estado, 'parcial'); assert.match(item(r, 'S4', 'medidor').motivo, /existe para stick/);
});
