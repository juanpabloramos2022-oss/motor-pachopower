// Pruebas del veto de subtítulos (auditoría 2026-12-18). Uso: node kit-visual/test-caption-zone.mjs
import assert from 'node:assert/strict';
import { assertCaptionSafe, transitSweeps, resolveCaptionZones } from './caption-zone.js';
let n = 0; const t = (name, fn) => { fn(); n++; console.log('PASS', name); };
const heroCentro = { x: 300, y: 620, w: 480, h: 560 };   // personaje en el centro (y 620-1180), caso típico Stick/Inside
t('escenas con hero al centro pasan el veto estático', () => {
  const sc = Array.from({ length: 6 }, (_, i) => ({ id: 'L' + i, hero: heroCentro }));
  assert.equal(assertCaptionSafe(sc).ok, true);
});
t('pero el subtítulo alterna y en cada viaje cruza al protagonista', () => {
  const sc = Array.from({ length: 6 }, (_, i) => ({ id: 'L' + i, hero: heroCentro }));
  const zs = resolveCaptionZones(sc).map((r) => r.zone);
  assert.deepEqual(zs, ['top', 'bottom', 'top', 'bottom', 'top', 'bottom']);
  const w = transitSweeps(sc);
  assert.equal(w.length, 5);
  assert.ok(w.every((x) => x.ms >= 60), JSON.stringify(w));
});
t('--estricto convierte el cruce en FAIL', () => {
  const sc = [{ id: 'a', hero: heroCentro }, { id: 'b', hero: heroCentro }];
  assert.equal(assertCaptionSafe(sc, { estricto: true }).ok, false);
});
t('capZone fijo (sin alternar) no viaja y no cruza', () => {
  const sc = Array.from({ length: 6 }, (_, i) => ({ id: 'L' + i, hero: heroCentro, capZone: 'top' }));
  assert.equal(transitSweeps(sc).length, 0);
  assert.equal(assertCaptionSafe(sc, { estricto: true }).ok, true);
});
t('sin hero declarado sigue siendo FAIL', () => {
  assert.equal(assertCaptionSafe([{ id: 'x' }]).ok, false);
});
console.log(`${n}/${n} PASS`);
