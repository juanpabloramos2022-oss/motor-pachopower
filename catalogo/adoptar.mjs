// adoptar.mjs — ADOPCIÓN A PRODUCCIÓN POR CAPAS, sin desincronizar. Nada se copia sin --aplicar; nada entra sin OK de Pablo.
//   node catalogo/adoptar.mjs plan                         capas, archivos (cierre de imports), estado de sus piezas y md5
//   node catalogo/adoptar.mjs copiar <capa> <destino>      SIMULA: qué archivo va a dónde y con qué md5 (no escribe)
//   node catalogo/adoptar.mjs copiar <capa> <destino> --aplicar   copia y escribe <destino>/catalogo-adoptado.json
//   node catalogo/adoptar.mjs verificar <destino>          ¿lo que hay en producción es byte a byte lo adoptado? (exit 1 si no)
// Reglas: (1) una capa solo se adopta si TODAS sus piezas están «aprobada» y la capa anterior ya está adoptada;
// (2) cada archivo va con su md5 y el commit del que salió; (3) los archivos van a <destino>/src/core/ (como kit.js del video 3);
// (4) vuelta atrás: el manifiesto guarda la capa anterior; `verificar` dice qué archivo cambió y `catalogo.mjs restaurar` lo trae
// de la versión aprobada (aprobado.lock.json).
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { execSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CAT = JSON.parse(fs.readFileSync(path.join(RAIZ, 'catalogo', 'catalogo.json'), 'utf8'));
export const CAPAS = [
  { capa: 0, nombre: 'núcleo y puerta de identidad', entradas: ['kit-visual/identidad.js', 'kit-visual/zonas.js', 'kit-visual/captions.js'], herramientas: ['kit-visual/check-identidad.mjs', 'kit-visual/check-identidad.py'],
    prueba: 'tests/identidad.test.mjs', nota: 'contrato de identidad + veto (subtítulo, tercio, frame 0, acción, órganos, accesorios por tema). captions.js = producción + el arreglo del frame 0 aprobado' },
  { capa: 1, nombre: 'rig de acciones, secundarios, fondos base y fallback', entradas: ['kit-visual/acciones.js', 'kit-visual/fondos.js', 'kit-visual/fallback.js'], prueba: 'tests/catalogo.test.mjs',
    nota: 'kit-stick.js y lib.js son byte a byte los de producción (kit.js / lib.js): copiarlos no cambia nada; se verifican por md5' },
  { capa: 2, nombre: 'espacio + casco burbuja (solo espacio)', entradas: ['kit-visual/espacio.js', 'kit-visual/accesorios.js'], prueba: 'tests/espacio.test.mjs' },
  { capa: 3, nombre: 'cuerpo (órganos, lupa)', entradas: ['kit-visual/cuerpo.js'], prueba: 'tests/cuerpo.test.mjs' },
  { capa: 4, nombre: 'animales de la serie', entradas: ['kit-visual/animales.js'], prueba: 'tests/animales.test.mjs' },
  { capa: 5, nombre: 'historia y planeta', entradas: ['kit-visual/historia.js'], prueba: 'tests/historia.test.mjs' },
  { capa: 7, nombre: 'pedidos del plan y receta de especies (ornitorrinco, rana, medusa, huevo, reloj de arena, hielo, arcoíris, río)', entradas: ['kit-visual/receta-especie.js', 'kit-visual/objetos.js'], prueba: 'tests/historia.test.mjs' },
  { capa: 6, nombre: 'director de actuación (mueve las 8 emociones aprobadas)', entradas: ['kit-visual/actuacion.js'], prueba: 'tests/catalogo.test.mjs',
    nota: 'las emociones están aprobadas; el módulo «motor.actuacion» (tanda 3) sigue en sombra: su OK de adopción es de Pablo' },
];
const md5 = (f) => crypto.createHash('md5').update(fs.readFileSync(path.join(RAIZ, f))).digest('hex');
const commit = () => { try { return execSync('git rev-parse --short HEAD', { cwd: RAIZ, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { return 'sin-git'; } };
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
const destinoDe = (dest, f) => path.join(dest, f.startsWith('kit-visual/') ? path.join('src', 'core', path.basename(f)) : f);
const MANIF = 'catalogo-adoptado.json';

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const [cmd = 'plan', a1, a2] = process.argv.slice(2).filter((x) => !x.startsWith('--')), aplicar = process.argv.includes('--aplicar');
  const plan = planCapas();
  if (cmd === 'plan') {
    for (const c of plan) {
      console.log(`CAPA ${c.capa} · ${c.nombre} · ${c.lista ? 'LISTA para adoptar' : 'NO lista (piezas sin OK)'} · requiere ${c.requiere.length ? c.requiere.join(', ') : '—'} · piezas ${c.piezas} ${JSON.stringify(c.estados)} · prueba ${c.prueba}`);
      if (c.nota) console.log(`   nota: ${c.nota}`);
      for (const x of c.archivos) console.log(`   ${x.md5.slice(0, 10)}  ${x.f}`);
      if (c.produccion.length) console.log(`   (del motor de producción, no se copian: ${c.produccion.join(', ')})`);
    }
  } else if (cmd === 'copiar') {
    const c = plan.find((x) => x.capa === +a1), dest = a2 && path.resolve(a2); if (!c || !dest) { console.error('uso: copiar <capa> <destino> [--aplicar]'); process.exit(2); }
    if (!c.lista) { console.error(`CAPA ${c.capa} NO LISTA: tiene piezas sin OK de Pablo ${JSON.stringify(c.estados)}`); process.exit(1); }
    const man = fs.existsSync(path.join(dest, MANIF)) ? JSON.parse(fs.readFileSync(path.join(dest, MANIF), 'utf8')) : { capas: {}, historial: [] };
    for (const k of [0, ...c.requiere]) if (k !== c.capa && !man.capas[k]) { console.error(`falta adoptar antes la CAPA ${k} (de la que depende por imports)`); process.exit(1); }
    for (const x of c.archivos) console.log(`${aplicar ? 'COPIA' : 'copiaría'} ${x.f} → ${path.relative(dest, destinoDe(dest, x.f))}  md5 ${x.md5}`);
    if (aplicar) {
      for (const x of c.archivos) { const d = destinoDe(dest, x.f); fs.mkdirSync(path.dirname(d), { recursive: true }); fs.copyFileSync(path.join(RAIZ, x.f), d); }
      if (man.capas[c.capa]) man.historial.push({ capa: c.capa, ...man.capas[c.capa], reemplazada: new Date().toISOString() });   // vuelta atrás: queda la anterior
      man.capas[c.capa] = { nombre: c.nombre, commit: commit(), fecha: new Date().toISOString(), archivos: Object.fromEntries(c.archivos.map((x) => [path.relative(dest, destinoDe(dest, x.f)), x.md5])) };
      fs.writeFileSync(path.join(dest, MANIF), JSON.stringify(man, null, 1)); console.log(`CAPA ${c.capa} adoptada en ${dest} (manifiesto ${MANIF})`);
    } else console.log('(simulación: agrega --aplicar para copiar)');
  } else if (cmd === 'verificar') {
    const dest = path.resolve(a1 || '.'), man = JSON.parse(fs.readFileSync(path.join(dest, MANIF), 'utf8')); let mal = 0;
    for (const [k, c] of Object.entries(man.capas)) for (const [f, h] of Object.entries(c.archivos)) {
      const p = path.join(dest, f), actual = fs.existsSync(p) ? crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex') : null;
      if (actual !== h) { mal++; console.log(`DESINCRONIZADO capa ${k}: ${f} (${actual ? 'cambió' : 'falta'}) — vuelve a copiar la capa o restaura desde el commit ${c.commit}`); }
    }
    console.log(mal ? `FAIL: ${mal} archivos no coinciden con lo adoptado` : 'OK: producción = lo adoptado, byte a byte'); process.exit(mal ? 1 : 0);
  }
}
