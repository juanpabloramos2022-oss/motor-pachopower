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
const heroe = (o = {}) => ({ piel: 'stick', caja: { x: 100, y: 800, w: 400, h: 760 }, colores: { '#1B2230': 12, '#FFFFFF': 1 }, sprites: 0, ...o });
const muestra = (t, o = {}) => ({ t, heroes: [heroe()], textos: [texto(t < 1 ? '100.000 VECES' : 'LATE')], oclusion: 0, mascara: { noExplicado: 0.01, rayosX: 0, tinta: 0.8 },
  mundo: { luminancia: 0.6, contrasteTinta: 9 }, tercio: { cobertura: 0.8, detalle: 0.06, movimiento: 2 }, ...o });
const DECL = { formato: 'stick', frame0: { clave: '100.000' }, escenas: [{ id: 'S1', t0: 0, t1: 10, formato: 'stick', piel: 'stick', mundo: 'claro', heroe: true }] };
const fallas = (r) => r.fails.join(' | ');

test('veto: el caso limpio pasa', () => { assert.equal(checkIdentidad(DECL, [muestra(0), muestra(2), muestra(4)]).veredicto, 'PASS'); });

test('veto: formato declarado ≠ piel renderizada, escena con otro formato, personaje sin piel del kit', () => {
  assert.match(fallas(checkIdentidad(DECL, [muestra(0, { heroes: [heroe({ piel: 'insideOut' })] }), muestra(2)])), /piel renderizada «insideOut»/);
  assert.match(fallas(checkIdentidad({ ...DECL, escenas: [...DECL.escenas, { id: 'S2', t0: 10, t1: 12, formato: 'insideOut', mundo: 'claro' }] }, [muestra(0)])), /identidad constante/);
  assert.match(fallas(checkIdentidad(DECL, [muestra(0, { heroes: [] }), muestra(2, { heroes: [] })])), /ninguna piel del kit/);
});

test('veto: Stick con relleno de color, sprite pegado, ropa encima (oclusión) o píxeles fuera de paleta', () => {
  assert.match(fallas(checkIdentidad(DECL, [muestra(0, { heroes: [heroe({ colores: { '#1B2230': 9, '#6B2C91': 3 } })] })])), /relleno de color en el Stick: #6B2C91/);
  assert.match(fallas(checkIdentidad(DECL, [muestra(0, { heroes: [heroe({ sprites: 2 })] })])), /sprites/);
  assert.match(fallas(checkIdentidad(DECL, [muestra(0, { oclusion: 0.4 })])), /40 % del palito queda tapado/);
  assert.match(fallas(checkIdentidad(DECL, [muestra(0, { mascara: { noExplicado: 0.3, rayosX: 0, tinta: 0.4 } })])), /fuera de la paleta stick/);
});

test('veto: Inside Out sin rayos X; mundo claro/oscuro mal declarado o sin declarar; tinta ilegible de noche', () => {
  const io = { ...DECL, formato: 'insideOut', escenas: [{ ...DECL.escenas[0], formato: 'insideOut', piel: 'insideOut' }] };
  assert.match(fallas(checkIdentidad(io, [muestra(0, { heroes: [heroe({ piel: 'insideOut' })], mascara: { noExplicado: 0.02, rayosX: 0.05 } })])), /piel rayos X ausente/);
  assert.match(fallas(checkIdentidad(DECL, [muestra(0, { mundo: { luminancia: 0.05, contrasteTinta: 9 } })])), /declarada clara y mide/);
  assert.match(fallas(checkIdentidad({ ...DECL, escenas: [{ ...DECL.escenas[0], mundo: undefined }] }, [muestra(0)])), /mundo sin declarar/);
  const noche = { ...DECL, escenas: [{ ...DECL.escenas[0], mundo: 'oscuro' }] };
  assert.match(fallas(checkIdentidad(noche, [muestra(0, { mundo: { luminancia: 0.02, contrasteTinta: 1.4 } })])), /halo claro detrás/);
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
  assert.match(fallas(checkIdentidad(DECL, [muestra(0, { heroes: [heroe({ caja: { x: 100, y: 1200, w: 200, h: 380 } })] })])), /héroe diminuto/);
  assert.match(fallas(checkIdentidad(DECL, [muestra(0.5)])), /falta la muestra del frame 0/);
  assert.equal(CONTRATO.formatos.stick.accesorios.includes('casco-bizantino'), true);
});

// ---------- aceptación: páginas reales en Chromium (registro + máscara + mundo + tercio) ----------
const caso = (c) => correr({ page: `casos.html?caso=${c}`, paso: 1 });
test('ACEPTACIÓN: video 2 de hoy (fuego griego) FAIL por identidad; videos 1 y 3 PASS', async () => {
  const [v1, v2, v3] = [await caso('v1'), await caso('v2'), await caso('v3')];
  assert.equal(v1.veredicto, 'PASS', fallas(v1));
  assert.equal(v3.veredicto, 'PASS', fallas(v3));
  assert.equal(v2.veredicto, 'FAIL');
  assert.match(fallas(v2), /ninguna piel del kit lo dibujó/);       // la causa es la identidad, no otra cosa
  assert.match(fallas(v2), /frame 0 sin el héroe en su piel/);
});

test('el fuego griego rehecho en sombra (Stick + accesorios) PASA; las dos trampas (toga encima, tinta púrpura) FALLAN', async () => {
  const [b, c, d] = [await caso('v2b'), await caso('v2c'), await caso('v2d')];
  assert.equal(b.veredicto, 'PASS', fallas(b));
  assert.match(fallas(c), /palito queda tapado/);
  assert.match(fallas(d), /relleno de color en el Stick: #6B2C91/);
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

// ---------- opcional: los MP4 reales del paquete (modo MP4, heurístico) ----------
const REALES = process.env.IDENTIDAD_REALES;
test('reales (si IDENTIDAD_REALES apunta a v1/v2/v3 .mp4 + .decl.json): v2 FAIL, v1 y v3 no FAIL', { skip: !REALES }, () => {
  const run = (v) => { const r = spawnSync('python3', ['-I', path.join(RAIZ, 'kit-visual', 'check-identidad.py'), '--mp4', path.join(REALES, `${v}.mp4`), '--decl', path.join(REALES, `${v}.decl.json`)], { encoding: 'utf8' }); return JSON.parse(r.stdout); };
  assert.equal(run('v2').veredicto, 'FAIL'); assert.notEqual(run('v1').veredicto, 'FAIL'); assert.notEqual(run('v3').veredicto, 'FAIL');
});
void fs;
