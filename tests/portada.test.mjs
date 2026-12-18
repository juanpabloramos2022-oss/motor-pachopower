// Tests del frame 0 (kit-visual/portada.js), sin navegador: plan, vetos estáticos y medición por píxeles sintéticos.
//   node --test tests/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { textoGancho, planFrame0, variantesFrame0, checkFrame0, medirFrame0, COMPOSICIONES, F0 } from '../kit-visual/portada.js';

const SPEC = { gancho: 'Late unas 100.000 veces diarias tu corazón incansable.', clave: '100.000', objeto: { id: 'corazon', palabra: 'corazón' }, payoff: ['nadie', 'suministro'] };
const fails = (r) => r.filter((x) => x.nivel === 'FAIL').map((x) => x.msg);

test('texto del frame 0 = prefijo verbatim del gancho hasta la anomalía + su unidad', () => {
  assert.equal(textoGancho(SPEC.gancho, '100.000'), 'Late unas 100.000 veces');
  assert.equal(textoGancho(SPEC.gancho, 'inexistente'), null);
});

test('las 3 composiciones pasan los vetos con el gancho real', () => {
  const vs = variantesFrame0(SPEC);
  assert.deepEqual(vs.map((p) => p.composicion), ['escala', 'reaccion', 'dato']);
  for (const p of vs) assert.ok(p.size >= F0.sizeMin && p.lineas.length <= F0.maxLineas);
});

test('el frame 0 de hoy (primer chunk «LATE UNAS») no promete la anomalía → FAIL', () => {
  const p = planFrame0({ ...SPEC, texto: 'Late unas', composicion: 'reaccion' });
  assert.ok(fails(checkFrame0(p, SPEC)).some((m) => /clave/.test(m)));
});

test('promesa ≠ gancho, anomalía tardía, spoiler y objeto no nombrado → FAIL', () => {
  const p1 = planFrame0({ ...SPEC, texto: 'Late 100.000 veces', composicion: 'escala' });
  assert.ok(fails(checkFrame0(p1, SPEC)).some((m) => /prefijo verbatim/.test(m)));
  const tarde = { ...SPEC, gancho: 'Tu corazón incansable late unas 100.000 veces diarias.' };
  assert.ok(fails(checkFrame0(planFrame0({ ...tarde, composicion: 'escala' }), tarde)).some((m) => /llega en la palabra/.test(m)));
  const spoil = { ...SPEC, payoff: ['veces'] };
  assert.ok(fails(checkFrame0(planFrame0({ ...spoil, composicion: 'escala' }), spoil)).some((m) => /spoiler/.test(m)));
  const sinObj = { ...SPEC, objeto: { id: 'cerebro', palabra: 'cerebro' } };
  assert.ok(fails(checkFrame0(planFrame0({ ...sinObj, composicion: 'escala' }), sinObj)).some((m) => /no se nombra/.test(m)));
});

test('geometría: texto que tapa el objeto o invade la UI → FAIL (regresión: arterias del corazón gigante)', () => {
  const p = planFrame0({ ...SPEC, composicion: 'escala' });
  const tapa = { ...p, cajas: { ...p.cajas, objeto: { x: 300, y: p.caja.y + p.caja.h - 10, w: 400, h: 400 } } };
  assert.ok(fails(checkFrame0(tapa, SPEC)).some((m) => /tapa objeto/.test(m)));
  const ui = { ...p, caja: { ...p.caja, y: 120 } };
  assert.ok(fails(checkFrame0(ui, SPEC)).some((m) => /ui-top/.test(m)));
  const o = COMPOSICIONES.escala.objeto; assert.ok(p.cajas.objeto.y <= o.cy - o.r * 1.2, 'la caja del objeto incluye lo que sobresale arriba');
});

test('gancho que no entra a ≥96 px en 3 líneas → FAIL (reescribir, no achicar)', () => {
  const largo = { ...SPEC, gancho: 'Extraordinariamente 100.000 incomprensiblemente desproporcionadamente', clave: '100.000' };
  const p = planFrame0({ ...largo, texto: largo.gancho, composicion: 'escala' });
  assert.ok(fails(checkFrame0(p, largo)).length > 0);
});

// medición por píxeles con imágenes sintéticas de 108×192 (k = 0,1)
function img(W, H, fn) { const a = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const [r, g, b] = fn(x, y), i = (y * W + x) * 4; a[i] = r; a[i + 1] = g; a[i + 2] = b; a[i + 3] = 255; } return a; }
const W = 108, H = 192, enTexto = (x, y) => y >= 32 && y < 44 && x >= 20 && x < 88 && (x % 6 < 3);
const glifos = img(W, H, (x, y) => (enTexto(x, y) ? [255, 255, 255] : [0, 0, 0]));
const cajas = { texto: { x: 150, y: 300, w: 800, h: 200 }, heroe: { x: 100, y: 900, w: 300, h: 700 }, objeto: { x: 600, y: 900, w: 300, h: 300 } };

test('píxeles: texto blanco sobre pill oscura pasa; texto claro sobre fondo claro → FAIL de contraste', () => {
  const bueno = img(W, H, (x, y) => (enTexto(x, y) ? [255, 255, 255] : y > 28 && y < 48 ? [20, 24, 36] : (x * 7 + y * 3) % 50 > 25 ? [200, 120, 120] : [240, 230, 210]));
  const m = medirFrame0(bueno, glifos, W, H, cajas);
  assert.ok(m.medidas.contraste > 10, JSON.stringify(m.medidas));
  assert.ok(!m.vetos.some((v) => /contraste/.test(v.msg)));
  const malo = img(W, H, (x, y) => (enTexto(x, y) ? [250, 245, 235] : [235, 228, 212]));
  assert.ok(fails(medirFrame0(malo, glifos, W, H, cajas).vetos).some((m) => /contraste/.test(m)));
});

test('píxeles: frame 0 plano → FAIL; detalle fuera de las cajas → ALERTA de foco', () => {
  const plano = img(W, H, () => [128, 128, 128]);
  assert.ok(fails(medirFrame0(plano, glifos, W, H, cajas).vetos).some((m) => /plano/.test(m)));
  const ruido = img(W, H, (x, y) => ((x * 13 + y * 7) % 9 < 4 ? [255, 255, 255] : [0, 0, 0]));
  const r = medirFrame0(ruido, glifos, W, H, { texto: { x: 0, y: 0, w: 100, h: 100 } });
  assert.ok(r.medidas.foco < F0.focoMin && r.vetos.some((v) => /recargado/.test(v.msg)));
});
