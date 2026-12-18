// Tests del contrato de identidad y del veto de coherencia (tanda 4).   node --test tests/*.test.mjs
// PRUEBA DE ACEPTACIÓN PRINCIPAL: reconstrucciones del paquete del 2026-12-18 → video 2 (fuego griego, «Stick» con
// personajes ilustrados) FAIL por identidad; videos 1 (ajolote, Inside Out) y 3 (Anticitera, Stick nocturno) PASS.
// Con IDENTIDAD_REALES=/carpeta (v1.mp4 v2.mp4 v3.mp4 + v1.decl.json …) corre además el modo MP4 sobre los reales.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkIdentidad, CONTRATO } from '../kit-visual/identidad.js';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.env.SERVE_MODULE = path.join(RAIZ, 'banco-cine', 'serve.mjs');
const { correr } = await import('../kit-visual/check-identidad.mjs');

// ---------- unitarios del veto (muestras sintéticas: rápidos y exactos) ----------
const texto = (txt, o = {}) => ({ txt, capa: 'subtitulo', familia: 'Inter', peso: 900, size: 132, caja: { x: 150, y: 340, w: 640, h: 130 }, rellenos: ['#FFFFFF'], contornos: [{ color: '#1B2230', ancho: 29 }], alfa: 1, ...o });
const heroe = (o = {}) => ({ piel: 'stick', caja: { x: 100, y: 800, w: 400, h: 760 }, colores: { '#1C1C22': 12, '#FFFFFF': 1 }, sprites: 0, ...o });
const muestra = (t, o = {}) => ({ t, heroes: [heroe()], textos: [texto(t < 1 ? '100.000 VECES' : 'LATE')], oclusion: 0, mascara: { noExplicado: 0.01, rayosX: 0, tinta: 0.8, blanco: 0.04 },
  mundo: { luminancia: 0.6, contrasteTinta: 9, separacion: 60 }, tercio: { cobertura: 0.8, detalle: 0.06, movimiento: 2 }, ...o });
const DECL = { formato: 'stick', frame0: { clave: '100.000' }, escenas: [{ id: 'S1', t0: 0, t1: 10, formato: 'stick', piel: 'stick', mundo: 'claro', heroe: true }] };
const fallas = (r) => r.fails.join(' | ');

test('taxonomía: formato × protagonista por escena; solo PERSONA exige la piel del formato', () => {
  const io = (prot, heroes = []) => ({ formato: 'insideOut', frame0: {}, escenas: [{ id: 'S1', t0: 0, t1: 9, mundo: 'claro', protagonista: prot }] });
  const sin = (t) => muestra(t, { heroes: [], piezas: [{ id: 'animal.ajolote' }] });
  assert.notEqual(checkIdentidad(io('animal'), [sin(0), sin(2)]).veredicto, 'FAIL');           // video 1 real: Inside Out con ajolote
  assert.match(checkIdentidad(io('animal'), [muestra(0, { heroes: [] }), muestra(2, { heroes: [] })]).alertas.join(' '), /sin pieza de catálogo/);
  assert.match(fallas(checkIdentidad({ ...io('mapa') }, [sin(0)])), /protagonista «mapa» no es del formato insideOut/);
  assert.match(fallas(checkIdentidad({ formato: 'deepDive', escenas: [] }, [])), /DESCARTADO/);
  assert.notEqual(checkIdentidad({ formato: 'map-shorts', frame0: {}, escenas: [{ id: 'S1', t0: 0, t1: 9, mundo: 'libre' }] }, [muestra(0, { heroes: [] })]).veredicto, 'FAIL');
  // una piel de OTRO formato en la escena rompe identidad aunque el protagonista sea un animal
  assert.match(fallas(checkIdentidad(io('animal'), [muestra(0, { heroes: [heroe({ piel: 'stick' })], piezas: [{ id: 'x' }] })])), /piel «stick» dibujada en un video insideOut/);
});

test('veto: el caso limpio pasa', () => { assert.equal(checkIdentidad(DECL, [muestra(0), muestra(2), muestra(4)]).veredicto, 'PASS'); });

test('veto: formato declarado ≠ piel renderizada, escena con otro formato, personaje sin piel del kit', () => {
  assert.match(fallas(checkIdentidad(DECL, [muestra(0, { heroes: [heroe({ piel: 'insideOut' })] }), muestra(2)])), /piel «insideOut» dibujada en un video stick/);
  assert.match(fallas(checkIdentidad({ ...DECL, escenas: [...DECL.escenas, { id: 'S2', t0: 10, t1: 12, formato: 'insideOut', mundo: 'claro' }] }, [muestra(0)])), /identidad constante/);
  assert.match(fallas(checkIdentidad(DECL, [muestra(0, { heroes: [] }), muestra(2, { heroes: [] })])), /ninguna piel del kit/);
});

test('veto: Stick con relleno de color, sprite pegado, ropa encima (oclusión) o píxeles fuera de paleta', () => {
  assert.match(fallas(checkIdentidad(DECL, [muestra(0, { heroes: [heroe({ colores: { '#1C1C22': 9, '#6B2C91': 3 } })] })])), /relleno de color en el Stick: #6B2C91/);
  assert.match(fallas(checkIdentidad(DECL, [muestra(0, { mascara: { noExplicado: 0.01, rayosX: 0, tinta: 0.5, blanco: 0.26 } })])), /cabeza blanca/);
  assert.match(fallas(checkIdentidad(DECL, [muestra(0, { heroes: [heroe({ cap: '#6B2C91' })] })])), /accesorio «#6B2C91» sin aprobación de Pablo/);
  assert.match(fallas(checkIdentidad(DECL, [muestra(0, { heroes: [heroe({ sprites: 2 })] })])), /sprites/);
  assert.match(fallas(checkIdentidad(DECL, [muestra(0, { oclusion: 0.4 })])), /40 % del palito queda tapado/);
  assert.match(fallas(checkIdentidad(DECL, [muestra(0, { mascara: { noExplicado: 0.3, rayosX: 0, tinta: 0.4, blanco: 0.02 } })])), /fuera de la paleta stick/);
});

test('veto: Inside Out sin rayos X; mundo claro/oscuro mal declarado o sin declarar; palito que se pierde en el fondo', () => {
  const io = { ...DECL, formato: 'insideOut', escenas: [{ ...DECL.escenas[0], formato: 'insideOut', piel: 'insideOut' }] };
  assert.match(fallas(checkIdentidad(io, [muestra(0, { heroes: [heroe({ piel: 'insideOut' })], mascara: { noExplicado: 0.02, rayosX: 0.05 } })])), /piel rayos X ausente/);
  assert.match(fallas(checkIdentidad(DECL, [muestra(0, { mundo: { luminancia: 0.05, contrasteTinta: 9, separacion: 60 } })])), /declarada clara y mide/);
  assert.match(fallas(checkIdentidad({ ...DECL, escenas: [{ ...DECL.escenas[0], mundo: undefined }] }, [muestra(0)])), /mundo sin declarar/);
  // el video 3 real es noche cerrada (contraste de luminancia ≈ 1,3:1) y se lee por silueta: eso PASA
  const noche = { ...DECL, escenas: [{ ...DECL.escenas[0], mundo: 'oscuro' }] };
  assert.equal(checkIdentidad(noche, [muestra(0, { mundo: { luminancia: 0.02, contrasteTinta: 1.3, separacion: 33 } })]).veredicto, 'PASS');
  assert.match(fallas(checkIdentidad(noche, [muestra(0, { mundo: { luminancia: 0.02, contrasteTinta: 1.1, separacion: 12 } })])), /silueta ilegible/);
});

test('veto: firma base del subtítulo, dos capas de texto, texto fuera de márgenes', () => {
  assert.match(fallas(checkIdentidad(DECL, [muestra(0), muestra(2, { textos: [texto('LATE', { familia: 'Comic Sans MS' })] })])), /fuente «Comic Sans MS»/);
  assert.match(fallas(checkIdentidad(DECL, [muestra(0), muestra(2, { textos: [texto('LATE', { contornos: [] })] })])), /sin contorno tinta/);
  assert.match(fallas(checkIdentidad(DECL, [muestra(0), muestra(2, { textos: [texto('LATE', { rellenos: ['#FF0000'] })] })])), /relleno #FF0000/);
  assert.match(fallas(checkIdentidad(DECL, [muestra(0), muestra(2, { textos: [texto('LATE'), texto('OTRA', { caja: { x: 150, y: 1300, w: 600, h: 130 } })] })])), /dos capas de texto/);
  assert.match(fallas(checkIdentidad(DECL, [muestra(0), muestra(2, { textos: [texto('LATE', { caja: { x: 10, y: 340, w: 900, h: 130 } })] })])), /fuera de los márgenes/);
  // la firma 'base' acepta el cian del versus; la propuesta 'unica' no
  const cian = muestra(2, { textos: [texto('LATE', { rellenos: ['#4FD1E8'] })] });
  assert.equal(checkIdentidad(DECL, [muestra(0), cian]).veredicto, 'PASS');
  assert.match(fallas(checkIdentidad({ ...DECL, subtitulo: { modo: 'unica' } }, [muestra(0), cian])), /relleno #4FD1E8/);
});

test('veto: tercio inferior vacío y plantilla de frame 0 (gancho con la clave, héroe en su piel y no diminuto)', () => {
  const vac = (t) => muestra(t, { tercio: { cobertura: 0.1, detalle: 0.02, movimiento: 1 } });
  assert.match(fallas(checkIdentidad(DECL, [vac(0), vac(2), vac(4)])), /tercio inferior vacío/);
  assert.match(fallas(checkIdentidad(DECL, [muestra(0, { textos: [texto('LATE UNAS')] })])), /no muestra la anomalía/);
  // gancho chico en el frame 0 = FAIL desde la decisión de Pablo (captions.js sin pop-in en el primer bloque)
  assert.match(fallas(checkIdentidad(DECL, [muestra(0, { textos: [texto('100.000 VECES', { size: 86 })] })])), /pop-in/);
  // la palabra clave en tinta sobre la caja amarilla (marcador de producción) no lleva contorno y pasa la firma
  assert.equal(checkIdentidad(DECL, [muestra(0), muestra(2, { textos: [texto('computadora', { rellenos: ['#1C1C22'], contornos: [] })] })]).veredicto, 'PASS');
  assert.match(fallas(checkIdentidad(DECL, [muestra(0, { heroes: [heroe({ caja: { x: 100, y: 1200, w: 200, h: 380 } })] })])), /héroe diminuto/);
  assert.match(fallas(checkIdentidad(DECL, [muestra(0.5)])), /falta la muestra del frame 0/);
  assert.deepEqual(CONTRATO.formatos.stick.accesorios, []);   // ningún accesorio aprobado todavía (decide Pablo con muestra)
});

// ---------- aceptación: páginas reales en Chromium (registro + máscara + mundo + tercio) ----------
const caso = (c) => correr({ page: `casos.html?caso=${c}`, paso: 1 });
test('ACEPTACIÓN: video 2 de hoy (fuego griego) FAIL por identidad; videos 1 y 3 PASS', async () => {
  const [v1, v2, v3] = [await caso('v1'), await caso('v2'), await caso('v3')];
  assert.notEqual(v1.veredicto, 'FAIL', fallas(v1));
  assert.notEqual(v3.veredicto, 'FAIL', fallas(v3));
  assert.equal(v2.veredicto, 'FAIL');
  assert.match(fallas(v2), /ninguna piel del kit lo dibujó/);       // la causa es la identidad, no otra cosa
  assert.match(fallas(v2), /frame 0 sin el héroe en su piel/);
});

test('fuego griego rehecho en sombra (Stick del canal, sin accesorios) PASA; trampas: toga encima, cabeza blanca, gorro → FALLAN', async () => {
  const [b, c, d, e] = [await caso('v2b'), await caso('v2c'), await caso('v2d'), await caso('v2e')];
  assert.notEqual(b.veredicto, 'FAIL', fallas(b));
  assert.match(fallas(c), /palito queda tapado/);
  assert.match(fallas(d), /cabeza blanca/);                     // el Stick de las tandas 2–3 que Pablo rechazó
  assert.match(fallas(e), /accesorio .* sin aprobación de Pablo/);
});

test('control: el héroe de PRODUCCIÓN del video 3 (person() de kit-stick.js, mismos parámetros que shots.js) pasa', async () => {
  const r = await caso('v3'); assert.notEqual(r.veredicto, 'FAIL', fallas(r));
  assert.ok(r.muestras.every((m) => m.heroes.every((h) => h.piel === 'stick')));
});

test('banco de actuación: el veto caza el tercio inferior vacío de la tanda 3 y pasa el arreglado (ambas pieles)', async () => {
  const vacio = await correr({ page: 'index.html?tercio=vacio&etiqueta=0', paso: 2 });
  assert.match(fallas(vacio), /tercio inferior vacío/);
  for (const q of ['etiqueta=0', 'etiqueta=0&perfil=stick']) { const r = await correr({ page: `index.html?${q}`, paso: 2 }); assert.notEqual(r.veredicto, 'FAIL', q + ': ' + fallas(r)); }
});

test('mapa: el título de la tanda 3 se salía de los márgenes (FAIL); el ajustado no', async () => {
  assert.match(fallas(await correr({ page: 'mapa.html?v=B&titulo=viejo', paso: 1 })), /DE AQUÍ A ALLÁ.*fuera de los márgenes/);
  assert.notEqual((await correr({ page: 'mapa.html?v=B', paso: 1 })).veredicto, 'FAIL');
});

test('determinista: misma página → mismo resultado del veto (salvo el tiempo medido)', async () => {
  const limpia = (r) => JSON.stringify({ ...r, ms_por_muestra: 0 });
  assert.equal(limpia(await caso('v2b')), limpia(await caso('v2b')));
});

// ---------- ACEPTACIÓN sobre los MP4 REALES del 18-dic (IDENTIDAD_REALES=carpeta con video-01/02-liviano.mp4) ----------
const REALES = process.env.IDENTIDAD_REALES;
test('REALES: video 2 (fuego griego vestido) FAIL por identidad; video 1 (Inside Out, ajolote) no FAIL', { skip: !REALES }, () => {
  const run = (n) => { const r = spawnSync('python3', ['-I', path.join(RAIZ, 'kit-visual', 'check-identidad.py'), '--mp4', path.join(REALES, `video-0${n}-liviano.mp4`), '--decl', path.join(RAIZ, 'tests', 'datos', `video${n}-real.decl.json`)], { encoding: 'utf8' }); return JSON.parse(r.stdout); };
  const v2 = run(2); assert.equal(v2.veredicto, 'FAIL'); assert.match(v2.fails.join(' '), /cabeza de tinta del canal/);
  assert.notEqual(run(1).veredicto, 'FAIL');
});

// ---------- calibración contra el video 3 REAL (si está el MP4: IDENTIDAD_VIDEO3=/ruta/video-03-liviano.mp4) ----------
const V3 = process.env.IDENTIDAD_VIDEO3;
test('video 3 real (Anticitera, modo MP4): el palito se detecta solo y NO falla', { skip: !V3 }, () => {
  const decl = path.join(RAIZ, 'tests', 'datos', 'video3-real.decl.json');
  const r = spawnSync('python3', ['-I', path.join(RAIZ, 'kit-visual', 'check-identidad.py'), '--mp4', V3, '--decl', decl], { encoding: 'utf8' });
  const d = JSON.parse(r.stdout); assert.notEqual(d.veredicto, 'FAIL', d.fails.join(' | '));
  assert.ok(d.medidas.every((m) => m.caja_detectada !== false));
});

const MP4_REHECHO = path.join(RAIZ, 'muestras', 'tanda4', 'stick-fuego-griego-rehecho-720x1280-60.mp4');
test('modo MP4 sobre la muestra del fuego griego rehecho (noche cerrada, sin anillo de fondo «claro»): no falla', { skip: !fs.existsSync(MP4_REHECHO) && 'la muestra va aparte del ZIP de código' }, () => {
  const mp4 = MP4_REHECHO;
  const r = spawnSync('python3', ['-I', path.join(RAIZ, 'kit-visual', 'check-identidad.py'), '--mp4', mp4, '--decl', path.join(RAIZ, 'tests', 'datos', 'rehecho.decl.json')], { encoding: 'utf8' });
  assert.equal(r.status === 0 || r.status === 1, true, r.stderr); const d = JSON.parse(r.stdout); assert.notEqual(d.veredicto, 'FAIL', d.fails.join(' | '));
});
