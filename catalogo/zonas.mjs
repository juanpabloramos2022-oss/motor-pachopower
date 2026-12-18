// zonas.mjs — cada pieza DECLARA dónde va su acción (medido, no estimado). Abre la escena de pieza de cada una en Chromium sin GPU,
// mide los píxeles del protagonista (con − sin pieza, sin subtítulo encima) y guarda su caja RELATIVA a su ancla y escala en
// kit-visual/zonas-datos.js. Con eso kit-visual/zonas.js da la caja de cualquier pieza en cualquier escena (cajaPieza) y elige la
// zona del subtítulo que no la tapa (caption-zone.js). Determinista; se regenera cuando cambia una pieza.
//   node catalogo/zonas.mjs            → reescribe kit-visual/zonas-datos.js e imprime el resumen
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = createRequire(import.meta.url)('playwright');
const { serve } = await import(pathToFileURL(path.join(RAIZ, 'banco-cine', 'serve.mjs')).href);
const CAT = JSON.parse(fs.readFileSync(path.join(RAIZ, 'catalogo', 'catalogo.json'), 'utf8'));
const MODS = ['kit-visual/espacio.js', 'kit-visual/cuerpo.js', 'kit-visual/animales.js', 'kit-visual/historia.js', 'kit-visual/receta-especie.js', 'kit-visual/objetos.js'];
const ids = CAT.piezas.filter((p) => MODS.includes(p.modulo) && p.familia !== 'fondos' && !['efecto.lupa', 'efecto.flechas'].includes(p.id)).map((p) => p.id);   // toda pieza que se dibuja sola
const srv = await serve(0), b = await chromium.launch({ args: ['--disable-gpu'] }), out = {};
for (const id of ids) {
  const pg = await b.newPage();
  await pg.goto(`http://127.0.0.1:${srv.address().port}/catalogo.html?escena=pieza&id=${id}&piel=insideOut&rs=0.5`); await pg.waitForFunction(() => window.OP?.ready);
  const r = await pg.evaluate(() => { const cajas = []; for (const t of [0.2, 0.8, 1.4, 2.0]) { const m = OP.identidad(t, { formato: 'insideOut' }); if (m.accion?.caja) cajas.push(m.accion.caja); } return { cajas, meta: OP.piezaMeta() }; });
  await pg.close();
  if (!r.cajas.length || !r.meta) continue;
  const u = r.cajas.reduce((a, c) => ({ x0: Math.min(a.x0, c.x), y0: Math.min(a.y0, c.y), x1: Math.max(a.x1, c.x + c.w), y1: Math.max(a.y1, c.y + c.h) }), { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 });
  // de cuadro a coordenadas de escena: escenaProd escala 1,08 alrededor de (540, 900)
  const aX = 540 + (r.meta.x - 540) * 1.08, aY = 900 + (r.meta.y - 900) * 1.08, base = r.meta.r ? 'r' : 's', k = (r.meta.r || r.meta.s) * 1.08;
  out[id] = { base, rel: [(u.x0 - aX) / k, (u.y0 - aY) / k, (u.x1 - u.x0) / k, (u.y1 - u.y0) / k].map((v) => +v.toFixed(3)) };
}
await b.close(); srv.close();
const js = `// GENERADO por catalogo/zonas.mjs — no editar a mano. Caja de la acción de cada pieza RELATIVA a su ancla (x, y) y a su escala\n// (base 's' = multiplicar por o.s; base 'r' = multiplicar por o.r): [x, y, ancho, alto].\nexport const ZONAS = ${JSON.stringify(out, null, 1)};\n`;
fs.writeFileSync(path.join(RAIZ, 'kit-visual', 'zonas-datos.js'), js);
console.log(`${Object.keys(out).length} piezas con zona de acción → kit-visual/zonas-datos.js`);
