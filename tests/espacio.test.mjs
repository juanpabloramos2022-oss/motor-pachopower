// Tests de la FASE 2 del catálogo: ESPACIO.   node --test tests/*.test.mjs
// Piezas: espacio.cohete espacio.rover espacio.telescopio espacio.planeta espacio.sol espacio.agujero-negro espacio.meteorito
//         espacio.galaxia espacio.sonda espacio.destello fondo.espacio fondo.marte fondo.plataforma
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.env.SERVE_MODULE = path.join(RAIZ, 'banco-cine', 'serve.mjs');
const { CATALOGO, contrato, PRESUPUESTO, REFERENCIA_CPU } = await import('../catalogo/catalogo.mjs');
const { correr } = await import('../kit-visual/check-identidad.mjs');
const { medir } = await import('../banco-cine/perf.mjs');
const fallas = (r) => (r.fails || []).join(' | ');
const ESPACIO = ['espacio.cohete', 'espacio.rover', 'espacio.telescopio', 'espacio.planeta', 'espacio.sol', 'espacio.agujero-negro', 'espacio.meteorito', 'espacio.galaxia', 'espacio.sonda', 'espacio.destello', 'fondo.espacio', 'fondo.marte', 'fondo.plataforma'];
const P = (id) => CATALOGO.piezas.find((p) => p.id === id);

test('registro: las 13 piezas de espacio están APROBADAS (Pablo, 18-dic), en las dos pieles, con muestra, escena o medidor', async () => {
  for (const id of ESPACIO) {
    const p = P(id); assert.ok(p, `falta ${id}`);
    assert.equal(p.estado, 'aprobada', id); assert.deepEqual(p.pieles, ['stick', 'insideOut'], id); assert.ok(p.cpu, `${id}: sin medidor de CPU`);
    const r = await contrato(p); assert.equal(r.d, true, `${id}: ${r.notas}`); assert.notEqual(r.b, false, `${id}: sin muestra`); assert.equal(r.c, true, `${id}: sin test`);
  }
  const casco = P('accesorio.casco-burbuja'); assert.equal(casco.estado, 'aprobada'); assert.deepEqual(casco.temas, ['espacio'], 'el casco está aprobado SOLO para espacio');
});

test('rover: el brazo extendido llega al suelo delante; plegado queda delante del chasis (geometría pura, determinista)', async () => {
  const { brazoRover } = await import('../kit-visual/espacio.js');
  const ext = brazoRover(1).mun, pleg = brazoRover(0).mun;
  assert.ok(ext[0] > 300 && ext[1] > -60 && ext[1] < -10, `extendido ${ext}`);   // + la broca (48 px) toca la roca
  assert.ok(pleg[0] > 150 && pleg[0] < 260 && pleg[1] < -150, `plegado ${pleg}`);
  assert.deepEqual(brazoRover(0.37), brazoRover(0.37));
});

test('PUERTA de identidad en verde: escena COHETE y escena ROVER, en Stick y en Inside Out', async () => {
  for (const e of ['cohete', 'rover']) for (const piel of ['stick', 'insideOut']) {
    const r = await correr({ page: `catalogo.html?escena=${e}&piel=${piel}`, paso: 0.4 });
    assert.equal(r.veredicto, 'PASS', `${e} ${piel}: ${fallas(r)}`);
    assert.ok(r.muestras.some((m) => (m.piezas || []).some((x) => x.id === `espacio.${e}`)), `${e}: la pieza protagonista se registra como pieza`);
  }
});

test('PUERTA de identidad en verde: cada pieza sola como protagonista (telescopio, sol, agujero negro, meteorito, galaxia, sonda)', async () => {
  for (const id of ['espacio.telescopio', 'espacio.sol', 'espacio.agujero-negro', 'espacio.meteorito', 'espacio.galaxia', 'espacio.sonda'])
    for (const piel of ['stick', 'insideOut']) { const r = await correr({ page: `catalogo.html?escena=pieza&id=${id}&piel=${piel}`, paso: 0.6 }); assert.equal(r.veredicto, 'PASS', `${id} ${piel}: ${fallas(r)}`); }
});

test('contrato (f) CPU sin GPU: cada pieza y cada fondo ≤ 0,30 × la patada Inside Out aprobada; escenas cohete y rover ≤ 1,2 ×', async () => {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const b = await chromium.launch({ args: ['--disable-gpu', '--disable-gpu-compositing'] });
  try {
    const m = (qs) => medir(qs, { browser: b, n: 60 }), ref = (await m(REFERENCIA_CPU)).mediana;
    for (const id of ESPACIO) { const r = await contrato(P(id), { cpu: { medir: m, ref } }); assert.equal(r.f, true, `${id}: ${r.notas.join(' · ')}`); }
    for (const e of ['cohete', 'rover']) for (const piel of ['stick', 'insideOut']) {
      const r = await m(`escena=${e}&piel=${piel}`); assert.ok(r.mediana <= PRESUPUESTO.escena * ref, `${e} ${piel}: ${r.mediana.toFixed(1)} ms > ${(PRESUPUESTO.escena * ref).toFixed(1)}`);
    }
  } finally { await b.close(); }
});

test('determinista: la hoja de ESPACIO da el mismo MD5 en dos renders (Stick e Inside Out)', () => {
  for (const piel of ['stick', 'insideOut']) {
    const md5 = () => { const out = path.join(fs.mkdtempSync(path.join(RAIZ, 'banco-cine', 'out-test-')), 'h.jpg');
      const r = spawnSync('node', [path.join(RAIZ, 'banco-cine', 'catalogo.mjs'), 'hoja', `hoja=espacio&piel=${piel}`, out], { encoding: 'utf8' });
      assert.equal(r.status, 0, r.stderr); const h = crypto.createHash('md5').update(fs.readFileSync(out)).digest('hex'); fs.rmSync(path.dirname(out), { recursive: true, force: true }); return h; };
    assert.equal(md5(), md5(), piel);
  }
});

const cob = (g) => { const r = spawnSync('python3', ['-I', path.join(RAIZ, 'catalogo', 'cobertura.py'), path.join(RAIZ, 'tests', 'datos', 'cobertura', `${g}.escenas.json`), '--json'], { encoding: 'utf8' }); return JSON.parse(r.stdout); };
test('anti-hueco: la plantilla de rover en Marte queda CUBIERTA (la fase 2 está aprobada)', () => {
  const r = cob('rover-marte'); assert.equal(r.veredicto, 'CUBIERTO');
  const items = r.escenas.flatMap((e) => e.items);
  assert.ok(items.every((i) => i.estado !== 'hueco' && i.estado !== 'bloqueado'), JSON.stringify(items.filter((i) => i.estado === 'hueco')));
  assert.ok(items.every((i) => i.estado === 'cubierto'), JSON.stringify(items.filter((i) => i.estado !== 'cubierto')));
});

test('casco burbuja: aprobado SOLO en espacio — astronauta PASA en las dos pieles; el mismo casco en otro tema FALLA; la cobertura lo bloquea fuera de espacio', async () => {
  for (const piel of ['stick', 'insideOut']) {
    const ok = await correr({ page: `catalogo.html?escena=astronauta&piel=${piel}`, paso: 0.5 }); assert.equal(ok.veredicto, 'PASS', `${piel}: ${fallas(ok)}`);
    assert.ok(ok.muestras.some((m) => (m.accesorios || []).includes('casco-burbuja')), 'el casco se registra como accesorio');
    for (const tema of ['cuerpo', 'historia']) { const no = await correr({ page: `catalogo.html?escena=astronauta&piel=${piel}&tema=${tema}`, paso: 1 }); assert.equal(no.veredicto, 'FAIL'); assert.match(fallas(no), /casco-burbuja» aprobado solo para espacio/); }
  }
  const tmp = fs.mkdtempSync(path.join(RAIZ, 'banco-cine', 'out-test-')), g = path.join(tmp, 'g.json');
  const guion = (mundo) => ({ guion: 'prueba casco', formato: 'stick', mundo, escenas: [{ id: 'S1', protagonista: { tipo: 'persona' }, accion: 'señalar', props: ['casco de astronauta'], fondo: 'noche' }] });
  const correrCob = (mundo) => { fs.writeFileSync(g, JSON.stringify(guion(mundo))); const r = spawnSync('python3', ['-I', path.join(RAIZ, 'catalogo', 'cobertura.py'), g, '--json'], { encoding: 'utf8' }); return JSON.parse(r.stdout).escenas[0].items.find((i) => i.pedido === 'casco de astronauta'); };
  assert.equal(correrCob('espacio').estado, 'cubierto'); const fuera = correrCob('historia'); assert.equal(fuera.estado, 'bloqueado'); assert.match(fuera.motivo, /solo para espacio/);
  fs.rmSync(tmp, { recursive: true, force: true });
});
