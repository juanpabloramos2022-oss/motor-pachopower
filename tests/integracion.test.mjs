// Tests de INTEGRACIÓN del catálogo en el flujo diario.   node --test tests/*.test.mjs
// veto de la acción (subtítulo y frame 0) · falsos positivos de la puerta (prop en la mano, lupa, casco, animales de tinta, registro y MP4)
// · escena estrés en CPU sin GPU · zonas de acción · sonido diegético por pieza · versiones y vuelta atrás · adopción por capas · pedidos
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import os from 'node:os'; import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.env.SERVE_MODULE = path.join(RAIZ, 'banco-cine', 'serve.mjs');
const { CATALOGO, PRESUPUESTO, REFERENCIA_CPU } = await import('../catalogo/catalogo.mjs');
const { correr } = await import('../kit-visual/check-identidad.mjs');
const { medir, bajoTope } = await import('../banco-cine/perf.mjs');
const fallas = (r) => (r.fails || []).join(' | ');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'catalogo-'));

test('veto de la ACCIÓN: la pieza detrás del subtítulo FALLA; el protagonista fuera del cuadro en el frame 0 FALLA; bien puesto PASA', async () => {
  const tapa = await correr({ page: 'catalogo.html?escena=pieza&id=animal.pez&piel=stick&bajo=1', paso: 0.6 });
  assert.equal(tapa.veredicto, 'FAIL'); assert.match(fallas(tapa), /el subtítulo tapa la acción/);
  const fuera = await correr({ page: 'catalogo.html?escena=pieza&id=espacio.sol&piel=insideOut&fuera=1', paso: 0.6 });
  assert.equal(fuera.veredicto, 'FAIL'); assert.match(fallas(fuera), /frame 0: el protagonista apenas se ve/);
  const ok = await correr({ page: 'catalogo.html?escena=pieza&id=animal.pez&piel=stick', paso: 0.6 }); assert.equal(ok.veredicto, 'PASS', fallas(ok));
  assert.ok(ok.muestras.every((m) => m.accion && m.accion.area > 0.03 && m.accion.bajoSubtitulo < 0.15));
});

test('sin FALSOS POSITIVOS en el registro: pan en la mano + reno de tinta + lupa (escena mixta), casco en espacio, digestión — PASS en las dos pieles', async () => {
  for (const e of ['mixta', 'astronauta', 'digestion']) for (const piel of ['stick', 'insideOut']) {
    const r = await correr({ page: `catalogo.html?escena=${e}&piel=${piel}`, paso: 0.5 }); assert.equal(r.veredicto, 'PASS', `${e} ${piel}: ${fallas(r)}`);
  }
});

test('sin FALSOS POSITIVOS en el modo MP4 (Python): casco, pan en la mano, lupa y animal de tinta junto al palito no dan FAIL', () => {
  const d = tmp();
  for (const e of ['astronauta', 'mixta', 'digestion']) {
    const mp4 = path.join(d, `${e}.mp4`), decl = path.join(d, `${e}.json`);
    const r = spawnSync('node', [path.join(RAIZ, 'banco-cine', 'catalogo.mjs'), 'video', `escena=${e}&piel=stick`, mp4, '--rs=0.5'], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr);
    const dj = spawnSync('node', ['-e', `
      const { createRequire } = require('node:module'); const { chromium } = createRequire(${JSON.stringify(path.join(RAIZ, 'banco-cine', 'perf.mjs'))})('playwright');
      (async () => { const { serve } = await import(${JSON.stringify('file://' + path.join(RAIZ, 'banco-cine', 'serve.mjs'))}); const s = await serve(0), b = await chromium.launch(), p = await b.newPage();
        await p.goto('http://127.0.0.1:' + s.address().port + '/catalogo.html?escena=${e}&piel=stick'); await p.waitForFunction(() => window.OP?.ready);
        const decl = await p.evaluate(() => OP.decl()); decl.escenas.forEach((x) => { x.protagonista = 'persona'; }); process.stdout.write(JSON.stringify(decl)); await b.close(); s.close(); })();`], { encoding: 'utf8' });
    fs.writeFileSync(decl, dj.stdout);
    const py = spawnSync('python3', ['-I', path.join(RAIZ, 'kit-visual', 'check-identidad.py'), '--mp4', mp4, '--decl', decl], { encoding: 'utf8' });
    const v = JSON.parse(py.stdout); assert.notEqual(v.veredicto, 'FAIL', `${e} MP4: ${(v.fails || []).join(' | ')}`);
  }
  fs.rmSync(d, { recursive: true, force: true });
});

test('costo REAL en escena completa (héroe + fondo pesado + animal + lupa + efectos + subtítulos): puerta PASS y ≤ 1,5 × la patada Inside Out', async () => {
  for (const piel of ['stick', 'insideOut']) { const r = await correr({ page: `catalogo.html?escena=estres&piel=${piel}`, paso: 0.6 }); assert.equal(r.veredicto, 'PASS', `${piel}: ${fallas(r)}`); }
  const { chromium } = createRequire(import.meta.url)('playwright'); const b = await chromium.launch({ args: ['--disable-gpu', '--disable-gpu-compositing'] });
  try { const m = (qs) => medir(qs, { browser: b, n: 60 }); for (const piel of ['stick', 'insideOut']) { const r = await bajoTope(m, `escena=estres&piel=${piel}`, PRESUPUESTO.peorCaso, REFERENCIA_CPU); assert.ok(r.ok, `estrés ${piel}: ${r.ms.toFixed(1)} ms > ${r.tope.toFixed(1)}`); } }
  finally { await b.close(); }
});

test('ZONAS de acción: toda pieza que se dibuja sola declara su caja medida; el subtítulo elige la zona que no la tapa', async () => {
  const { ZONAS } = await import('../kit-visual/zonas-datos.js'), Z = await import('../kit-visual/zonas.js');
  const MODS = ['kit-visual/espacio.js', 'kit-visual/cuerpo.js', 'kit-visual/animales.js', 'kit-visual/historia.js', 'kit-visual/receta-especie.js', 'kit-visual/objetos.js'];
  const deben = CATALOGO.piezas.filter((p) => MODS.includes(p.modulo) && p.familia !== 'fondos' && !['efecto.lupa', 'efecto.flechas'].includes(p.id)).map((p) => p.id);   // lupa y flechas actúan SOBRE otra pieza
  assert.deepEqual(deben.filter((id) => !ZONAS[id]), []);
  const abajo = Z.cajaPieza('historia.barco', { x: 540, y: 1500, s: 1.2 }); assert.equal(Z.zonaSubtitulo([abajo]), 'top');           // barco abajo → subtítulo arriba
  const arriba = Z.cajaPieza('espacio.sol', { x: 540, y: 400, r: 170 }); assert.equal(Z.zonaSubtitulo([arriba]), 'bottom');           // sol arriba → subtítulo abajo
  const e = Z.encajar('animal.reno', Z.ZONA_ACCION.bottom), c = Z.cajaPieza('animal.reno', e), zona = Z.ZONA_ACCION.bottom;
  assert.ok(c.x >= zona.x - 1 && c.y >= zona.y - 1 && c.x + c.w <= zona.x + zona.w + 1 && c.y + c.h <= zona.y + zona.h + 1, 'encajar deja la pieza entera en la zona libre');
});

test('SONIDO diegético por pieza: cada pieza visual nueva declara su receta, la receta existe y suena igual en dos renders', () => {
  const lista = spawnSync('python3', ['-I', path.join(RAIZ, 'sonido', 'diegeticos.py'), 'lista'], { encoding: 'utf8' }).stdout.split('\n').map((l) => l.split(/\s+/)[0]).filter(Boolean);
  const MODS = ['kit-visual/espacio.js', 'kit-visual/cuerpo.js', 'kit-visual/animales.js', 'kit-visual/historia.js', 'kit-visual/receta-especie.js', 'kit-visual/objetos.js', 'kit-visual/accesorios.js'];
  for (const p of CATALOGO.piezas.filter((x) => MODS.includes(x.modulo))) { assert.ok(lista.includes(p.sonido), `${p.id}: sonido «${p.sonido}»`); for (const s of Object.values(p.sonidos || {})) assert.ok(lista.includes(s), `${p.id}: ${s}`); }
  const d = tmp(), md5 = (n) => { const f = path.join(d, n); assert.equal(spawnSync('python3', ['-I', path.join(RAIZ, 'sonido', 'diegeticos.py'), 'render', 'latido', f]).status, 0); return crypto.createHash('md5').update(fs.readFileSync(f)).digest('hex'); };
  assert.equal(md5('a.wav'), md5('b.wav')); fs.rmSync(d, { recursive: true, force: true });
});

test('VERSIONES: lo aprobado está sellado (lock) y no cambió; una pieza RETIRADA pasa a hueco con fallback en la cobertura', () => {
  const v = spawnSync('node', [path.join(RAIZ, 'catalogo', 'catalogo.mjs'), 'verificar'], { encoding: 'utf8' }); assert.equal(v.status, 0, v.stdout);
  const d = tmp(), cat = JSON.parse(fs.readFileSync(path.join(RAIZ, 'catalogo', 'catalogo.json'), 'utf8'));
  const p = cat.piezas.find((x) => x.id === 'espacio.rover'); p.retirada = { fecha: '2026-12-19', motivo: 'rompió un video', estadoPrevio: p.estado }; p.estado = 'retirada';
  fs.writeFileSync(path.join(d, 'cat.json'), JSON.stringify(cat));
  const py = spawnSync('python3', ['-I', '-c', `import importlib.util,json,sys; s=importlib.util.spec_from_file_location('c', ${JSON.stringify(path.join(RAIZ, 'catalogo', 'cobertura.py'))}); c=importlib.util.module_from_spec(s); s.loader.exec_module(c)
idx,plan=c.cargar(${JSON.stringify(path.join(d, 'cat.json'))}, ${JSON.stringify(path.join(RAIZ, 'catalogo', 'demanda.json'))}); print(json.dumps(c.clasificar('rover','insideOut',idx,plan,'espacio','protagonista')))`], { encoding: 'utf8' });
  const it = JSON.parse(py.stdout); assert.equal(it.estado, 'hueco'); assert.match(it.motivo, /retirada/); assert.match(it.salida, /FALLBACK BONITO/);
  fs.rmSync(d, { recursive: true, force: true });
});

test('ADOPCIÓN por capas: respeta dependencias, copia con md5 y respaldo, detecta la desincronización y DESHACE sin git', () => {
  const d = tmp(), run = (...a) => spawnSync('node', [path.join(RAIZ, 'catalogo', 'adoptar.mjs'), ...a], { encoding: 'utf8' });
  assert.notEqual(run('copiar', '2', d, '--aplicar').status, 0, 'sin las capas 0 y 1 no se puede adoptar espacio');
  fs.mkdirSync(path.join(d, 'src', 'core'), { recursive: true }); fs.writeFileSync(path.join(d, 'src', 'core', 'lib.js'), '// lib.js de producción (simulado)\n');
  for (const k of ['0', '1', '2', '3', '4']) assert.equal(run('copiar', k, d, '--aplicar').status, 0, `capa ${k}`);
  assert.equal(run('verificar', d).status, 0);
  fs.appendFileSync(path.join(d, 'src', 'core', 'animales.js'), '\n// tocado a mano\n');
  const v = run('verificar', d); assert.equal(v.status, 1); assert.match(v.stdout, /DESINCRONIZADO capa 4: src\/core\/animales\.js/);
  assert.equal(run('deshacer', '4', d).status, 0); assert.ok(!fs.existsSync(path.join(d, 'src', 'core', 'animales.js')), 'la capa 4 se retiró (no existía antes)');
  assert.equal(run('verificar', d).status, 0, 'tras deshacer, producción = lo adoptado');
  assert.equal(run('deshacer', '0', d).status, 0); assert.equal(fs.readFileSync(path.join(d, 'src', 'core', 'lib.js'), 'utf8'), '// lib.js de producción (simulado)\n', 'deshacer devuelve el archivo que la capa pisó');
  fs.rmSync(d, { recursive: true, force: true });
});

test('INTEGRAR en Muse: por defecto TODAS las capas con OK de adopción (catálogo completo), en orden, verificando byte a byte', () => {
  const d = tmp(), r = spawnSync('node', [path.join(RAIZ, 'catalogo', 'adoptar.mjs'), 'integrar', d, '--aplicar', '--sin-pruebas'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr); assert.match(r.stdout, /capas 0 → 1 → 2 → 3 → 4 → 5 → 7 → 6/); assert.match(r.stdout, /requisitos OK/); assert.match(r.stdout, /sello OK/);
  const man = JSON.parse(fs.readFileSync(path.join(d, 'catalogo-adoptado.json'), 'utf8')); assert.deepEqual(Object.keys(man.capas).sort(), ['0', '1', '2', '3', '4', '5', '6', '7']);
  for (const f of ['historia.js', 'receta-especie.js', 'objetos.js', 'actuacion.js', 'espacio.js']) assert.ok(fs.existsSync(path.join(d, 'src', 'core', f)), f);
  assert.ok(Object.values(man.capas).every((c) => c.okAdopcion), 'cada capa adoptada lleva su OK de adopción');
  fs.rmSync(d, { recursive: true, force: true });
});

test('PEDIDOS del plan: un tema que pide una pieza que no existe genera el pedido con quién, para cuándo y qué sale si no llega', () => {
  const d = tmp();
  fs.writeFileSync(path.join(d, 'jirafa.escenas.json'), JSON.stringify({ guion: 'jirafa (prueba)', fecha: '2027-01-10', formato: 'insideOut', mundo: 'animales',
    escenas: [{ id: 'S1', lineas: [1], protagonista: { tipo: 'animal', pieza: 'jirafa' }, fondo: 'campo' }, { id: 'S2', lineas: [2], protagonista: { tipo: 'animal', pieza: 'pulpo' }, fondo: 'agua' }] }));
  const r = spawnSync('python3', ['-I', path.join(RAIZ, 'catalogo', 'cobertura.py'), '--plan', d, '--hoy=2027-01-01', '--json'], { encoding: 'utf8' });
  const ps = JSON.parse(r.stdout); assert.equal(ps.length, 1); const p = ps[0];
  assert.equal(p.pedido, 'jirafa'); assert.equal(p.estado, 'hueco'); assert.equal(p.limite, '2027-01-07'); assert.match(p.quien, /Claude construye en sombra/); assert.match(p.si_no_llega, /FALLBACK BONITO/);
  fs.rmSync(d, { recursive: true, force: true });
});
