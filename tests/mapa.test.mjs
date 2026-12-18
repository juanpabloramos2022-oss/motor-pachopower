// Tests del motor de mapas (kit-visual/mapa.js) sin navegador.   node --test tests/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { rutaVWN, rutaLineal, compilarCamara, camaraEn, colocarEtiquetas, checkMapa, cargarCapa, proyectarLL, arcoGeodesico, distAng, radioGlobo, MAPA } from '../kit-visual/mapa.js';
import { captionBox } from '../kit-visual/caption-zone.js';

const MUNDO = { lon: -38, lat: -8, w: MAPA.mundoW }, TALA = { lon: -67.83, lat: -29.8, w: 0.26 }, MAD = { lon: -3.7, lat: 40.42, w: 0.26 };
const cerca = (a, b, tol = 1e-6) => distAng(a, b) < tol && Math.abs(Math.log(a.w / b.w)) < tol;

test('van Wijk–Nuij: empieza y termina exacto, y en un viaje largo se aleja para que se entienda', () => {
  const r = rutaVWN(TALA, MAD);
  assert.ok(cerca(r.en(0), TALA) && cerca(r.en(1), MAD, 1e-5));
  const wMax = Math.max(...Array.from({ length: 51 }, (_, i) => r.en(i / 50).w));
  assert.ok(wMax > 4 * TALA.w, `se aleja (w máx ${wMax.toFixed(2)})`);
  const z = rutaVWN(TALA, { ...TALA, w: 0.1 });   // mismo punto: solo zoom
  assert.ok(cerca(z.en(1), { ...TALA, w: 0.1 }, 1e-5) && z.S > 0);
});

test('la cámara con intención es más lenta en pantalla que el zoom ingenuo con la misma duración', () => {
  const tomas = [{ tipo: 'viajar', at: 0, a: MAD, dura: 3 }];
  const B = compilarCamara(tomas, TALA), A = compilarCamara(tomas, TALA, { modo: 'lineal' });
  const pico = (S) => Math.max(...Array.from({ length: 180 }, (_, k) => camaraEn(S, k / 60).vel));
  assert.ok(pico(B) < pico(A) * 0.7, `B ${pico(B).toFixed(1)} vs A ${pico(A).toFixed(1)} px/f`);
  assert.ok(pico(B) <= MAPA.velMaxPx);
});

test('revelar = empuje corto desde donde está; la duración por defecto crece con la distancia', () => {
  const S = compilarCamara([{ tipo: 'establecer', at: 0, a: { lon: -64, lat: -35, w: 0.6 } }, { tipo: 'revelar', at: 3, a: TALA }, { tipo: 'viajar', at: 5, a: MAD }], MUNDO);
  assert.ok(Math.abs(S[1].a.w - 0.6 / 1.35) < 1e-9);
  assert.ok(S[2].t1 - S[2].t0 > S[1].t1 - S[1].t0);
  // reposo en los extremos de cada toma (inOutSine): sin tirón al arrancar
  assert.ok(camaraEn(S, S[2].t0).vel < 2 && camaraEn(S, S[2].t1 - 1 / 60).vel < 3);
});

test('determinista: mismas tomas → mismas cámaras', () => {
  const t = [{ tipo: 'establecer', at: 0.5, a: TALA }, { tipo: 'viajar', at: 4, a: MAD }];
  for (const s of [0.7, 2.2, 5.1]) assert.deepEqual(camaraEn(compilarCamara(t, MUNDO), s), camaraEn(compilarCamara(t, MUNDO), s));
});

test('etiquetas: nunca sobre subtítulo/UI/otra etiqueta; si no hay lugar, se omite (y se informa)', () => {
  const cap = captionBox('top', 1); cap.id = 'subtitulo';
  const cands = [{ id: 'a', texto: 'Argentina', x: 540, y: cap.y + cap.h + 30, prioridad: 10, size: 64 },
    { id: 'b', texto: 'Brasil', x: 560, y: cap.y + cap.h + 40, prioridad: 5, size: 54 },
    { id: 'rail', texto: 'Uruguay', x: 1000, y: 1000, prioridad: 4, size: 54 }];
  const r = colocarEtiquetas(cands, { vetos: [cap] });
  for (const p of r.puestas) assert.ok(p.caja.y >= cap.y + cap.h || p.caja.y + p.caja.h <= cap.y || p.caja.x > cap.x + cap.w);
  for (let i = 0; i < r.puestas.length; i++) for (let j = i + 1; j < r.puestas.length; j++) {
    const a = r.puestas[i].caja, b = r.puestas[j].caja; assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y);
  }
  assert.equal(r.puestas.length + r.fuera.length, 3);
  assert.ok(r.puestas.find((p) => p.id === 'rail')?.caja.x + 1 < 905 || r.fuera.some((f) => f.id === 'rail'));
});

test('etiqueta de país: centrada sobre su ancla si cabe (no sobre el país vecino)', () => {
  const r = colocarEtiquetas([{ id: 'p', texto: 'Argentina', x: 540, y: 1000, prioridad: 9, size: 64, area: true }]);
  const c = r.puestas[0].caja; assert.ok(Math.abs(c.x + c.w / 2 - 540) < 1e-9 && Math.abs(c.y + c.h / 2 - 1000) < 1e-9);
  const q = colocarEtiquetas([{ id: 'q', texto: 'Madrid', x: 540, y: 1000, prioridad: 9, size: 64 }]).puestas[0].caja;
  assert.ok(!(q.x < 540 && q.x + q.w > 540 && q.y < 1000 && q.y + q.h > 1000), 'un punto no queda tapado por su etiqueta');
});

test('veto: cámara que marea, etiqueta en vuelo, etiqueta tapando y bucle roto', () => {
  const cam = (vel, w = 1) => ({ lon: 0, lat: 0, w, vel });
  const caja = { x: 950, y: 900, w: 100, h: 60 };
  const r = checkMapa([{ t: 0, cam: cam(1) }, { t: 1, cam: cam(80), etiquetas: [{ id: 'x', caja: { x: 100, y: 800, w: 100, h: 60 }, alfa: 1 }] }, { t: 2, cam: cam(1), etiquetas: [{ id: 'y', caja, alfa: 1 }] }, { t: 3, cam: cam(1, 2) }]);
  const txt = r.map((x) => x.nivel + ' ' + x.msg).join('\n');
  assert.match(txt, /FAIL cámara a 80/); assert.match(txt, /ALERTA etiqueta «x» visible con la cámara en vuelo/);
  assert.match(txt, /FAIL etiqueta «y» tapa ui-rail/); assert.match(txt, /bucle/);
});

test('datos Natural Earth compactados: cargan, proyectan y el globo cabe en pantalla', () => {
  const c = cargarCapa(JSON.parse(fs.readFileSync(new URL('../mapas/datos/ne-110m.json', import.meta.url))));
  assert.ok(c.porA3.ARG && c.porA3.ESP && c.paises.length > 170);
  const [x, y, z] = proyectarLL(MUNDO, MUNDO.lon, MUNDO.lat); assert.ok(Math.abs(x - MAPA.cx) < 1e-6 && Math.abs(y - MAPA.cy) < 1e-6 && z > 0.999);
  assert.ok(radioGlobo(MAPA.mundoW) < 540 && radioGlobo(0.2) > 2000);
  const arco = arcoGeodesico(TALA, MAD); assert.equal(arco.length, 97);
  const mitad = arco[48]; assert.ok(Math.abs(Math.hypot(...mitad) - 1) < 1e-9);
});
