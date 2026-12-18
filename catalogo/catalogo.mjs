// catalogo.mjs — LECTOR del catálogo + CONTRATO DE PIEZA ejecutable (fase 0). Sin npm (Node 22+).
//   node catalogo/catalogo.mjs lista [familia|estilo]          piezas registradas
//   node catalogo/catalogo.mjs contrato [id] [--identidad] [--cpu]   verifica el contrato; exit 1 si una pieza «aprobada» lo rompe
// CONTRATO (pieza sin contrato = no existe para producción):
//   (a) identidad: su escena de muestra pasa check-identidad (Stick tinta person() / Inside Out piel fija), con
//       (e) veto de subtítulo (firma) y tercio inferior incluidos — con --identidad, abre Chromium (CDP, sin npm)
//   (b) muestra: la hoja/video de su familia existe (para el veredicto de Pablo)
//   (c) test: el test declarado existe (los tests del catálogo verifican determinismo MD5)
//   (d) registro: campos completos, módulo existente y la función exportada de verdad
//   (f) CPU (la VM de pacho no tiene GPU): con --cpu mide la pieza sola en Chromium sin GPU, en cada piel, a tamaño de
//       protagonista; su mediana por cuadro no puede pasar de PRESUPUESTO × la mediana de la patada Inside Out aprobada
//       medida en la MISMA corrida (relativo: vale igual en esta máquina y en la VM)
// Lo heredado de producción sin muestra/test propio queda «heredado» (usable, con deuda de contrato a saldar).
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const CATALOGO = JSON.parse(fs.readFileSync(path.join(RAIZ, 'catalogo', 'catalogo.json'), 'utf8'));
const CAMPOS = ['id', 'familia', 'mundo', 'estilos', 'modulo', 'funcion', 'estado', 'origen', 'alias'];
const ESTILOS = ['stick', 'insideOut', 'paperAtlas', 'mapShorts'];
const SIN_IDENTIDAD = new Set(['motor', 'transiciones']);
/** (f) presupuesto de CPU por cuadro, relativo a la patada Inside Out aprobada (≈ 17 ms a 1080×1920 en esta máquina) */
export const PRESUPUESTO = { pieza: 0.30, fondo: 0.30, escena: 1.2, primerCuadroMs: 120 };
export const REFERENCIA_CPU = 'escena=patada&piel=insideOut';   // no dibujan personajes ni mundo: su contrato es test + muestra + registro

export const pieza = (id) => CATALOGO.piezas.find((p) => p.id === id) || null;
export const buscar = ({ familia, estilo, estado } = {}) => CATALOGO.piezas.filter((p) => (!familia || p.familia === familia) && (!estilo || p.estilos.includes(estilo)) && (!estado || p.estado === estado));

/** (d) registro: el módulo existe y exporta lo que dice (nombre simple, OBJETO.clave o accion('id')) */
async function exporta(p) {
  if (p.estado === 'propuesta') return { ok: true, nota: 'propuesta: no tiene código hasta el OK de Pablo' };
  const f = path.join(RAIZ, p.modulo); if (!fs.existsSync(f)) return { ok: false, nota: `no existe ${p.modulo}` };
  const src = fs.readFileSync(f, 'utf8');
  for (const fn of String(p.funcion).split('|')) {
    if (fn === '*') continue;
    const acc = fn.match(/^accion\('(.+)'\)$/), obj = fn.match(/^(\w+)\.([\w-]+)$/), tr = fn.match(/^transition\('(\w+)'\)$/);
    if (acc) { const m = await import(pathToFileURL(f).href).catch(() => null); if (!m?.ACCIONES?.[acc[1]]) return { ok: false, nota: `acción «${acc[1]}» no está en ACCIONES` }; }
    else if (obj) { if (!new RegExp(`export const ${obj[1]}\\b`).test(src) || !src.includes(obj[2])) return { ok: false, nota: `${fn} no exportado` }; }
    else if (tr) { if (!src.includes(`'${tr[1]}'`)) return { ok: false, nota: `transición «${tr[1]}» no está en fx.js` }; }
    else if (!new RegExp(`export (async )?function ${fn}\\b|export const ${fn}\\b`).test(src)) return { ok: false, nota: `«${fn}» no exportado por ${p.modulo}` };
  }
  return { ok: true };
}
export async function contrato(p, { identidad = false, correr = null, cpu = null } = {}) {
  const r = { id: p.id, estado: p.estado, a: null, b: null, c: null, d: null, f: null, notas: [] };
  const faltan = CAMPOS.filter((k) => p[k] == null); const malos = (p.estilos || []).filter((e) => !ESTILOS.includes(e));
  const ex = await exporta(p);
  r.d = !faltan.length && !malos.length && ex.ok; if (!r.d) r.notas.push([faltan.length && `faltan ${faltan}`, malos.length && `estilos inválidos ${malos}`, ex.nota].filter(Boolean).join('; '));
  // las muestras viajan aparte de codigo-*.zip: sin carpeta muestras/ no se puede verificar (b = null), no es un fallo
  const sinMuestras = !fs.existsSync(path.join(RAIZ, 'muestras')) && p.muestra && p.muestra.split('|').every((m) => m.startsWith('muestras/'));
  r.b = sinMuestras ? null : p.muestra ? p.muestra.split('|').every((m) => fs.existsSync(path.join(RAIZ, m))) : false;
  if (r.b === false) r.notas.push(p.muestra ? 'falta la muestra en disco' : 'sin muestra'); else if (r.b === null) r.notas.push('muestra aparte (no va en el ZIP de código)');
  if (p.test) { const [f, nombre] = p.test.split('::'); const ff = path.join(RAIZ, f); r.c = fs.existsSync(ff) && (!nombre || fs.readFileSync(ff, 'utf8').includes(nombre)); if (!r.c) r.notas.push('test declarado no encontrado'); }
  else { r.c = false; r.notas.push('sin test'); }
  if (identidad && p.escena && correr) {
    const res = [];
    for (const piel of p.pieles || ['stick']) res.push(await correr({ page: `catalogo.html?${p.escena}&piel=${piel}`, paso: 1 }));
    r.a = res.every((x) => x.veredicto !== 'FAIL'); if (!r.a) r.notas.push('identidad: ' + res.flatMap((x) => x.fails).slice(0, 2).join(' | '));
  } else r.a = p.escena || SIN_IDENTIDAD.has(p.familia) ? null : (p.origen.startsWith('produccion') ? null : false);
  if (cpu && p.cpu) {   // (f) CPU: cpu = { medir, ref (ms de la referencia) }
    // por piel: mide pieza + referencia juntas y, si no entra, repite hasta 3 veces (la carga ajena solo infla tiempos)
    const factor = p.familia === 'fondos' ? PRESUPUESTO.fondo : PRESUPUESTO.pieza, { bajoTope } = await import(pathToFileURL(path.join(RAIZ, 'banco-cine', 'perf.mjs')).href), ms = [];
    for (const piel of p.pieles || ['stick']) ms.push(await bajoTope(cpu.medir, `${p.cpu}&piel=${piel}`, factor, REFERENCIA_CPU));
    const peor = ms.reduce((a, b) => (b.razon > a.razon ? b : a)), primero = Math.max(...ms.map((m) => m.primero)), tope = peor.tope;
    r.f = ms.every((x) => x.ok) && primero <= PRESUPUESTO.primerCuadroMs; r.cpu = { ms: +peor.ms.toFixed(2), tope: +tope.toFixed(2), primero: +primero.toFixed(1) };
    if (!r.f) r.notas.push(`CPU ${peor.toFixed(1)} ms/cuadro (tope ${tope.toFixed(1)}) · primer cuadro ${primero.toFixed(0)} ms`);
  }
  const completo = r.b !== false && r.c && r.d && r.a !== false && r.f !== false;
  r.contrato = p.estado === 'propuesta' ? 'propuesta' : completo ? 'completo' : p.origen.startsWith('produccion') && r.d ? 'heredado' : 'incompleto';
  return r;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const [cmd = 'lista', arg] = process.argv.slice(2).filter((a) => !a.startsWith('--')), conId = process.argv.includes('--identidad'), conCpu = process.argv.includes('--cpu');
  if (cmd === 'lista') {
    const ps = arg ? CATALOGO.piezas.filter((p) => p.familia === arg || p.estilos.includes(arg)) : CATALOGO.piezas;
    for (const p of ps) console.log(`${p.estado.padEnd(9)} ${p.familia.padEnd(12)} ${p.id.padEnd(34)} ${p.estilos.join(',')}`);
    console.log(`${ps.length} piezas`);
  } else if (cmd === 'contrato') {
    let correr = null;
    if (conId) { process.env.SERVE_MODULE ||= path.join(RAIZ, 'banco-cine', 'serve.mjs'); ({ correr } = await import(pathToFileURL(path.join(RAIZ, 'kit-visual', 'check-identidad.mjs')).href)); }
    let cpu = null, nav = null;
    if (conCpu) { const { createRequire } = await import('node:module'); const { chromium } = createRequire(import.meta.url)('playwright'); nav = await chromium.launch({ args: ['--disable-gpu', '--disable-gpu-compositing'] });
      const { medir } = await import(pathToFileURL(path.join(RAIZ, 'banco-cine', 'perf.mjs')).href); const m = (qs) => medir(qs, { browser: nav, n: 60 });
      cpu = { medir: m, ref: (await m(REFERENCIA_CPU)).mediana }; console.log(`CPU referencia (patada Inside Out aprobada): ${cpu.ref.toFixed(2)} ms/cuadro a 1080×1920`); }
    const ps = arg ? [pieza(arg)].filter(Boolean) : CATALOGO.piezas, out = [];
    for (const p of ps) out.push(await contrato(p, { identidad: conId, correr, cpu }));
    if (nav) await nav.close();
    const cuenta = out.reduce((a, r) => ({ ...a, [r.contrato]: (a[r.contrato] || 0) + 1 }), {});
    for (const r of out) console.log(`${r.contrato.padEnd(10)} ${r.id.padEnd(34)} a=${r.a} b=${r.b} c=${r.c} d=${r.d} f=${r.f}${r.cpu ? ` (${r.cpu.ms}/${r.cpu.tope} ms)` : ''} ${r.notas.join(' · ')}`);
    console.log('RESUMEN', JSON.stringify(cuenta));
    const rotas = out.filter((r) => r.estado === 'aprobada' && r.contrato === 'incompleto');
    if (rotas.length) { console.log('FAIL: piezas «aprobadas» sin contrato:', rotas.map((r) => r.id).join(', ')); process.exit(1); }
  }
}
