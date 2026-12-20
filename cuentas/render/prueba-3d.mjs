#!/usr/bin/env node
// prueba-3d.mjs (tanda 7f.7) — prueba cada error [v7/3d-…] del planificador sobre Sullivan v7: rompe una cosa y espera su error; sin romper, hoja sin errores 3D.
//   node cuentas/render/prueba-3d.mjs        (necesita build/sullivan-siete-rayos-v7 preparado)
import { spawnSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const R = path.dirname(fileURLToPath(import.meta.url)), ID = 'sullivan-siete-rayos-v7', GJ = path.join(R, 'build', ID, 'guion.json'), orig = fs.readFileSync(GJ, 'utf8');
const casos = [
  { n: 'sin-romper', q: '', esp: null },
  { n: '3d-duracion', q: 'romper3d=duracion', esp: '[v7/3d-duracion]' },
  { n: '3d-extremo', q: 'romper3d=extremo', esp: '[v7/3d-extremo]', parche: (g) => { g.reparto3d.lineas.push('L01'); } },
  { n: '3d-corte (entrada)', q: 'romper3d=corte-entrada', esp: '[v7/3d-corte]' },
  { n: '3d-corte (salida)', q: 'romper3d=corte-salida', esp: '[v7/3d-corte]' },
  { n: '3d-actor', q: 'romper3d=actor-grande', esp: '[v7/3d-actor]' },
  { n: '3d-sin-reparto', q: '', esp: '[v7/3d-sin-reparto]', parche: (g) => { g.reparto3d.lineas = []; } },
  { n: '3d-presupuesto', q: '', esp: '[v7/3d-presupuesto]', parche: (g) => { g.reparto3d.maxS = 5; } },
];
let mal = 0;
try { for (const c of casos) {
  const g = JSON.parse(orig); if (c.parche) c.parche(g); fs.writeFileSync(GJ, JSON.stringify(g, null, 1));
  const r = spawnSync('node', [path.join(R, 'hoja.mjs'), ID, '--fit-review', ...(c.q ? ['--q=' + c.q] : [])], { encoding: 'utf8' }), out = (r.stdout || '') + (r.stderr || ''), hay = out.match(/\[v7\/3d-[a-z-]+\]/g) || [];
  const ok = c.esp ? hay.includes(c.esp) : hay.length === 0 && /veto subtítulos: OK/.test(out) && !/FAIL/.test(out);
  console.log(`${ok ? 'OK  ' : 'MAL '} ${c.n.padEnd(20)} esperado ${c.esp ?? 'ninguno'} · salió ${hay[0] ?? (/FAIL/.test(out) ? 'otro FAIL' : 'sin errores 3d')}`); if (!ok) mal++;
} } finally { fs.writeFileSync(GJ, orig); }
process.exit(mal ? 1 : 0);
