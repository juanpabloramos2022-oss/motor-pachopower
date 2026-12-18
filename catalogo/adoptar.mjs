// adoptar.mjs — ADOPCIÓN A PRODUCCIÓN POR CAPAS, sin desincronizar. Nada se copia sin --aplicar; nada entra sin OK de Pablo.
//   node catalogo/adoptar.mjs plan                         capas, archivos (cierre de imports), estado de sus piezas y md5
//   node catalogo/adoptar.mjs copiar <capa> <destino>      SIMULA: qué archivo va a dónde y con qué md5 (no escribe)
//   node catalogo/adoptar.mjs copiar <capa> <destino> --aplicar   copia y escribe <destino>/catalogo-adoptado.json
//   node catalogo/adoptar.mjs verificar <destino>          ¿lo que hay en producción es byte a byte lo adoptado? (exit 1 si no)
//   node catalogo/adoptar.mjs integrar <destino> [--aplicar] [--capas=0,1,2,3,4,6]
//        INTEGRACIÓN PROBADA POR CAPAS (lo que se corre en Muse): requisitos → sello del paquete → por cada capa, en orden:
//        corre SUS pruebas en esta máquina (CPU incluida) → si pasan, la copia (con respaldo de lo que pisa) → verifica md5.
//        Si una capa falla, se detiene ahí y producción queda como estaba en esa capa. Sin --aplicar solo prueba y simula.
//   node catalogo/adoptar.mjs deshacer <capa> <destino>    vuelta atrás SIN git: devuelve los archivos que esa capa pisó (respaldo)
// Reglas: (1) una capa solo se adopta si TODAS sus piezas están «aprobada» y las capas de las que depende ya están adoptadas;
// (2) cada archivo va con su md5 y el commit del que salió; (3) los archivos van a <destino>/src/core/ (como kit.js del video 3);
// (4) vuelta atrás: el manifiesto guarda la capa anterior; `verificar` dice qué archivo cambió y `catalogo.mjs restaurar` lo trae
// de la versión aprobada (aprobado.lock.json).
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { execSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CAT = JSON.parse(fs.readFileSync(path.join(RAIZ, 'catalogo', 'catalogo.json'), 'utf8'));
export const CAPAS = [
  { capa: 0, nombre: 'núcleo y puerta de identidad', okAdopcion: 'Pablo 2026-12-18', entradas: ['kit-visual/identidad.js', 'kit-visual/zonas.js', 'kit-visual/captions.js'], herramientas: ['kit-visual/check-identidad.mjs', 'kit-visual/check-identidad.py'],
    prueba: 'tests/identidad.test.mjs', nota: 'contrato de identidad + veto (subtítulo, tercio, frame 0, acción, órganos, accesorios por tema). captions.js = producción + el arreglo del frame 0 aprobado' },
  { capa: 1, nombre: 'rig de acciones, secundarios, fondos base y fallback', okAdopcion: 'Pablo 2026-12-18', entradas: ['kit-visual/acciones.js', 'kit-visual/fondos.js', 'kit-visual/fallback.js'], prueba: 'tests/catalogo.test.mjs',
    nota: 'kit-stick.js y lib.js son byte a byte los de producción (kit.js / lib.js): copiarlos no cambia nada; se verifican por md5' },
  { capa: 2, nombre: 'espacio + casco burbuja (solo espacio)', okAdopcion: 'Pablo 2026-12-18', entradas: ['kit-visual/espacio.js', 'kit-visual/accesorios.js'], prueba: 'tests/espacio.test.mjs' },
  { capa: 3, nombre: 'cuerpo (órganos, lupa)', okAdopcion: 'Pablo 2026-12-18', entradas: ['kit-visual/cuerpo.js'], prueba: 'tests/cuerpo.test.mjs' },
  { capa: 4, nombre: 'animales de la serie', okAdopcion: 'Pablo 2026-12-18', entradas: ['kit-visual/animales.js'], prueba: 'tests/animales.test.mjs' },
  { capa: 5, nombre: 'historia y planeta', okAdopcion: null, entradas: ['kit-visual/historia.js'], prueba: 'tests/historia.test.mjs', nota: 'piezas aprobadas (fase 5); para adoptarla en producción falta el OK de adopción de Pablo: --capas=…,5' },
  { capa: 7, nombre: 'pedidos del plan y receta de especies (ornitorrinco, rana, medusa, huevo, reloj de arena, hielo, arcoíris, río)', entradas: ['kit-visual/receta-especie.js', 'kit-visual/objetos.js'], prueba: 'tests/historia.test.mjs', okAdopcion: null, nota: 'piezas aprobadas (fase 5); adopción con el OK de Pablo: --capas=…,7' },
  { capa: 6, nombre: 'director de actuación (mueve las 8 emociones aprobadas)', okAdopcion: 'Pablo 2026-12-18', entradas: ['kit-visual/actuacion.js'], prueba: 'tests/catalogo.test.mjs',
    nota: 'OK de adopción de Pablo (18-dic): el director mueve las 8 emociones aprobadas' },
];
const md5 = (f) => crypto.createHash('md5').update(fs.readFileSync(path.join(RAIZ, f))).digest('hex');
const commit = () => { try { return execSync('git rev-parse --short HEAD', { cwd: RAIZ, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); }
  catch { try { return 'lock:' + JSON.parse(fs.readFileSync(path.join(RAIZ, 'catalogo', 'aprobado.lock.json'), 'utf8')).commit.slice(0, 10); } catch { return 'sin-git'; } } };   // en Muse (ZIP sin git) manda el commit del sello
/** cierre de imports relativos de un módulo (los que no están en el repo son del motor de producción: se listan aparte) */
function cierre(entradas) {
  const vistos = new Set(), faltan = new Set(), pila = [...entradas];
  while (pila.length) {
    const f = pila.pop(); if (vistos.has(f)) continue;
    if (!fs.existsSync(path.join(RAIZ, f))) { faltan.add(f); continue; } vistos.add(f);
    if (!f.endsWith('.js') && !f.endsWith('.mjs')) continue;
    for (const m of fs.readFileSync(path.join(RAIZ, f), 'utf8').matchAll(/^import[^\n]*from '(\.\/[^']+)'/gm)) pila.push(path.posix.join(path.posix.dirname(f), m[1]));
  }
  return { archivos: [...vistos].sort(), produccion: [...faltan].sort() };
}
/** cada archivo pertenece a la PRIMERA capa que lo necesita (así una capa nueva nunca reescribe la anterior) */
export function planCapas() {
  const asignado = new Map();
  return CAPAS.map((c) => {
    const { archivos, produccion } = cierre([...c.entradas, ...(c.herramientas || [])]);
    const propios = archivos.filter((f) => !asignado.has(f)); propios.forEach((f) => asignado.set(f, c.capa));
    const requiere = [...new Set(archivos.filter((f) => asignado.has(f) && asignado.get(f) !== c.capa).map((f) => asignado.get(f)))].sort();   // capas de las que DEPENDE (por imports)
    const mods = new Set(c.entradas), piezas = CAT.piezas.filter((p) => mods.has(p.modulo));
    const estados = piezas.reduce((a, p) => ({ ...a, [p.estado]: (a[p.estado] || 0) + 1 }), {});
    const lista = piezas.length > 0 && piezas.every((p) => p.estado === 'aprobada');
    return { ...c, requiere, archivos: propios.map((f) => ({ f, md5: md5(f) })), produccion, piezas: piezas.length, estados, lista: c.capa === 0 ? true : lista };
  });
}
const leerManif = (dest) => (fs.existsSync(path.join(dest, MANIF)) ? JSON.parse(fs.readFileSync(path.join(dest, MANIF), 'utf8')) : { capas: {}, historial: [], respaldos: [] });
/** copia una capa (o la simula). Respalda lo que pisa en <destino>/.catalogo-respaldo/<fecha>/ para poder deshacer sin git. */
export function adoptarCapa(c, dest, aplicar, log = console.log) {
  if (!c.lista) return { ok: false, error: `CAPA ${c.capa} NO LISTA: tiene piezas sin OK de Pablo ${JSON.stringify(c.estados)}` };
  const man = leerManif(dest); man.respaldos ||= [];
  for (const k of [0, ...c.requiere]) if (k !== c.capa && !man.capas[k]) return { ok: false, error: `falta adoptar antes la CAPA ${k} (de la que depende por imports)` };
  for (const x of c.archivos) log(`${aplicar ? 'COPIA' : 'copiaría'} ${x.f} → ${path.relative(dest, destinoDe(dest, x.f))}  md5 ${x.md5}`);
  if (!aplicar) { log('(simulación: agrega --aplicar para copiar)'); return { ok: true }; }
  const sello = new Date().toISOString().replace(/[:.]/g, '-'), dir = path.join('.catalogo-respaldo', `${sello}-capa${c.capa}`), resp = {};
  for (const x of c.archivos) {
    const d = destinoDe(dest, x.f), rel = path.relative(dest, d); resp[rel] = fs.existsSync(d);
    if (resp[rel]) { const b = path.join(dest, dir, rel); fs.mkdirSync(path.dirname(b), { recursive: true }); fs.copyFileSync(d, b); }
    fs.mkdirSync(path.dirname(d), { recursive: true }); fs.copyFileSync(path.join(RAIZ, x.f), d);
  }
  if (man.capas[c.capa]) man.historial.push({ capa: c.capa, ...man.capas[c.capa], reemplazada: new Date().toISOString() });   // vuelta atrás: queda la anterior
  man.respaldos.push({ capa: c.capa, dir, archivos: resp });
  man.capas[c.capa] = { nombre: c.nombre, commit: commit(), fecha: new Date().toISOString(), okAdopcion: c.okAdopcion || null, archivos: Object.fromEntries(c.archivos.map((x) => [path.relative(dest, destinoDe(dest, x.f)), x.md5])) };
  fs.writeFileSync(path.join(dest, MANIF), JSON.stringify(man, null, 1)); log(`CAPA ${c.capa} adoptada en ${dest} (manifiesto ${MANIF}; respaldo en ${dir})`);
  return { ok: true };
}
function verificarDestino(dest) {
  const man = leerManif(dest); let mal = 0, msgs = [];
  for (const [k, c] of Object.entries(man.capas)) for (const [f, h] of Object.entries(c.archivos)) {
    const p = path.join(dest, f), actual = fs.existsSync(p) ? crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex') : null;
    if (actual !== h) { mal++; msgs.push(`DESINCRONIZADO capa ${k}: ${f} (${actual ? 'cambió' : 'falta'}) — vuelve a copiar la capa o deshaz: node catalogo/adoptar.mjs deshacer ${k} <destino>`); }
  }
  return { mal, msgs };
}
/** requisitos de la máquina (Muse): Node ≥ 20, Playwright con su Chromium, ffmpeg y python3 */
async function requisitos() {
  const fallas = []; const v = +process.versions.node.split('.')[0]; if (v < 20) fallas.push(`Node ${process.versions.node} (se necesita ≥ 20)`);
  try { const { createRequire } = await import('node:module'); const { chromium } = createRequire(import.meta.url)('playwright'); const b = await chromium.launch({ args: ['--disable-gpu'] }); await b.close(); }
  catch (e) { fallas.push(`Playwright/Chromium no arranca (${String(e.message).split('\n')[0]})`); }
  for (const [cmd, args] of [['ffmpeg', ['-version']], ['python3', ['--version']]]) { const { spawnSync } = await import('node:child_process'); const r = spawnSync(cmd, args); if (r.status !== 0) fallas.push(`falta ${cmd}`); }
  return fallas;
}
/** INTEGRACIÓN PROBADA POR CAPAS: prueba cada capa en ESTA máquina y solo si pasa la copia; se detiene en la primera que falle */
export async function integrar(plan, dest, aplicar) {
  if (!dest) { console.error('uso: integrar <destino-del-motor> [--aplicar] [--capas=0,1,2,3,4,6]'); return 2; }
  const pedidas = (process.argv.find((a) => a.startsWith('--capas=')) || '').slice(8), sinPruebas = process.argv.includes('--sin-pruebas');
  const orden = pedidas ? pedidas.split(',').map(Number) : plan.filter((c) => c.okAdopcion).map((c) => c.capa);
  console.log(`INTEGRACIÓN en ${dest} · capas ${orden.join(' → ')} · ${aplicar ? 'APLICANDO' : 'simulación (sin --aplicar no se copia nada)'}`);
  const req = await requisitos(); if (req.length) { console.error('REQUISITOS: ' + req.join(' · ')); return 1; } console.log('requisitos OK (Node, Playwright+Chromium, ffmpeg, python3)');
  const { spawnSync } = await import('node:child_process');
  const sello = spawnSync('node', [path.join(RAIZ, 'catalogo', 'catalogo.mjs'), 'verificar'], { encoding: 'utf8' });
  if (sello.status !== 0) { console.error('el PAQUETE no coincide con lo aprobado (aprobado.lock.json):\n' + sello.stdout); return 1; } console.log('sello OK: el paquete es byte a byte lo aprobado');
  fs.mkdirSync(dest, { recursive: true });
  for (const k of orden) {
    const c = plan.find((x) => x.capa === k); if (!c) { console.error(`no existe la capa ${k}`); return 2; }
    if (!c.okAdopcion && !pedidas) { console.error(`CAPA ${k}: sin OK de adopción de Pablo`); return 1; }
    console.log(`\n── CAPA ${k} · ${c.nombre}${c.okAdopcion ? ` · OK de adopción: ${c.okAdopcion}` : ' · (pedida a mano con --capas)'}`);
    if (!sinPruebas) {
      // las pruebas corren en un proceso aparte, sin stdin y con la salida a un registro (nada se queda esperando una tubería);
      // tope de 40 min por capa: si se pasa, se corta y la capa NO se copia
      const logDir = path.join(dest, '.catalogo-pruebas'); fs.mkdirSync(logDir, { recursive: true }); const log = path.join(logDir, `capa-${k}.log`), fd = fs.openSync(log, 'w');
      const t0 = Date.now(), { spawn } = await import('node:child_process');
      const hijo = spawn('node', ['--test', '--test-concurrency=1', path.join(RAIZ, c.prueba)], { cwd: RAIZ, stdio: ['ignore', fd, fd], env: { ...process.env, SERVE_MODULE: path.join(RAIZ, 'banco-cine', 'serve.mjs') } });
      const reloj = setTimeout(() => hijo.kill('SIGKILL'), 40 * 60 * 1000);
      const codigo = await new Promise((ok) => hijo.on('exit', (c2) => ok(c2))); clearTimeout(reloj); fs.closeSync(fd);
      const out = fs.readFileSync(log, 'utf8'), res = (out.match(/^# (pass|fail|skipped) \d+/gm) || []).join(' · ');
      if (codigo !== 0) { console.error(`PRUEBAS de la capa ${k} FALLARON (${res || 'cortadas'}) — no se copia nada de esta capa; producción queda como estaba. Registro: ${log}\n` + (out.match(/^not ok .*$/gm) || []).join('\n')); return 1; }
      console.log(`pruebas ${c.prueba}: OK (${res}) en ${((Date.now() - t0) / 1000).toFixed(0)} s · registro ${path.relative(dest, log)}`);
    }
    const a = adoptarCapa(c, dest, aplicar); if (!a.ok) { console.error(a.error); return 1; }
    if (aplicar) { const v = verificarDestino(dest); if (v.mal) { console.error(v.msgs.join('\n')); return 1; } console.log('verificación: producción = lo probado, byte a byte'); }
  }
  console.log(`\nINTEGRACIÓN ${aplicar ? 'HECHA' : 'SIMULADA'}: capas ${orden.join(', ')}. Vuelta atrás de una capa: node catalogo/adoptar.mjs deshacer <capa> ${dest}`);
  return 0;
}
const destinoDe = (dest, f) => path.join(dest, f.startsWith('kit-visual/') ? path.join('src', 'core', path.basename(f)) : f);
const MANIF = 'catalogo-adoptado.json';

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const [cmd = 'plan', a1, a2] = process.argv.slice(2).filter((x) => !x.startsWith('--')), aplicar = process.argv.includes('--aplicar');
  const plan = planCapas();
  if (cmd === 'plan') {
    for (const c of plan) {
      console.log(`CAPA ${c.capa} · ${c.nombre} · ${c.lista ? 'LISTA' : 'NO lista (piezas sin OK)'} · ${c.okAdopcion ? 'OK de adopción ' + c.okAdopcion : 'sin OK de adopción'} · requiere ${c.requiere.length ? c.requiere.join(', ') : '—'} · piezas ${c.piezas} ${JSON.stringify(c.estados)} · prueba ${c.prueba}`);
      if (c.nota) console.log(`   nota: ${c.nota}`);
      for (const x of c.archivos) console.log(`   ${x.md5.slice(0, 10)}  ${x.f}`);
      if (c.produccion.length) console.log(`   (del motor de producción, no se copian: ${c.produccion.join(', ')})`);
    }
  } else if (cmd === 'copiar') {
    const c = plan.find((x) => x.capa === +a1), dest = a2 && path.resolve(a2); if (!c || !dest) { console.error('uso: copiar <capa> <destino> [--aplicar]'); process.exit(2); }
    const r = adoptarCapa(c, dest, aplicar); if (!r.ok) { console.error(r.error); process.exit(1); }
  } else if (cmd === 'integrar') {
    process.exit(await integrar(plan, a1 && path.resolve(a1), aplicar));
  } else if (cmd === 'deshacer') {
    const dest = a2 && path.resolve(a2), man = leerManif(dest), ult = [...(man.respaldos || [])].reverse().find((r) => r.capa === +a1);
    if (!ult) { console.error(`no hay respaldo de la capa ${a1} en ${dest}`); process.exit(1); }
    for (const [f, estaba] of Object.entries(ult.archivos)) { const d = path.join(dest, f); if (estaba) fs.copyFileSync(path.join(dest, ult.dir, f), d); else fs.rmSync(d, { force: true }); console.log(`${estaba ? 'DEVUELTO' : 'QUITADO (no existía antes)'} ${f}`); }
    const prev = [...man.historial].reverse().find((h) => h.capa === +a1); if (prev) { const { capa, reemplazada, ...resto } = prev; man.capas[a1] = resto; } else delete man.capas[a1];
    man.respaldos = man.respaldos.filter((r) => r !== ult); fs.writeFileSync(path.join(dest, MANIF), JSON.stringify(man, null, 1)); console.log(`CAPA ${a1}: vuelta atrás hecha en ${dest}`);
  } else if (cmd === 'verificar') {
    const v = verificarDestino(path.resolve(a1 || '.')); for (const m of v.msgs) console.log(m);
    console.log(v.mal ? `FAIL: ${v.mal} archivos no coinciden con lo adoptado` : 'OK: producción = lo adoptado, byte a byte'); process.exit(v.mal ? 1 : 0);
  }
}
