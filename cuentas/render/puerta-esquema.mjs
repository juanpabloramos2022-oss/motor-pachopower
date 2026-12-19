#!/usr/bin/env node
// puerta-esquema.mjs (tanda 5) — chequeo LOCAL del script que recibe puerta-entrega.py (no la reemplaza: la puerta final la corre Muse).
//   node cuentas/render/puerta-esquema.mjs cuentas/muestras/<id>-script.json   → PASS / FAIL (una línea por fallo), exit 1 si falla
// Comprueba: líneas con id/text/caps verbatim · hero y dataBox {x,y,w,h} enteros dentro de 1080×1920 · capZone top|bottom · start<end≤dur en orden sin solape
// · hero y dataBox no se solapan con la caja del subtítulo de su zona.
import fs from 'node:fs'; import { captionBox, overlapArea, UI_ZONES } from './core/caption-zone.js';
const f = process.argv[2]; if (!f) { console.log('uso: puerta-esquema.mjs script.json'); process.exit(2); }
const S = JSON.parse(fs.readFileSync(f, 'utf8')), fails = [], norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ]/g, '');
const caja = (b) => b && ['x', 'y', 'w', 'h'].every((k) => Number.isInteger(b[k])) && b.w > 0 && b.h > 0 && b.x >= 0 && b.y >= 0 && b.x + b.w <= 1080 && b.y + b.h <= 1920;
if (!(S.dur > 0)) fails.push('dur ausente'); if (S.fps !== 60) fails.push('fps debe ser 60'); if (!Array.isArray(S.size) || S.size[0] !== 1080 || S.size[1] !== 1920) fails.push('size debe ser [1080,1920]');
let fin = 0;
for (const l of S.lines || []) {
  const q = (m) => fails.push(`${l.id}: ${m}`);
  if (!l.id || !l.text || !l.caps) { q('falta id/text/caps'); continue; }
  if (norm(l.caps) !== norm(l.text)) q('caps no es verbatim de text');
  for (const k of ['hero', 'dataBox']) { if (!caja(l[k])) q(`${k} ausente o inválido ${JSON.stringify(l[k])}`); }
  if (!['top', 'bottom'].includes(l.capZone)) { q('capZone debe ser top|bottom'); continue; }
  if (!(l.start >= 0 && l.end > l.start && l.end <= S.dur + 1e-3)) q(`tiempos inválidos start=${l.start} end=${l.end} dur=${S.dur}`);
  if (l.start < fin - 1e-3) q(`solapa con la frase anterior (start ${l.start} < ${fin})`); fin = l.end;
  const cb = captionBox(l.capZone, 2);
  for (const k of ['hero', 'dataBox']) if (caja(l[k]) && overlapArea(l[k], cb) > 0) q(`${k} ${JSON.stringify(l[k])} solapa el subtítulo ${l.capZone} (${overlapArea(l[k], cb)} px²)`);
  for (const k of ['hero', 'dataBox']) for (const u of UI_ZONES) if (caja(l[k]) && overlapArea(l[k], u) > 0) q(`${k} toca la zona de UI de plataforma ${u.id}`);
  if (caja(l.hero) && caja(l.dataBox) && overlapArea(l.hero, l.dataBox) > 0.15 * l.dataBox.w * l.dataBox.h) q('el dato se mete más de 15 % en el héroe');
}
if (!(S.lines || []).length) fails.push('sin líneas');
console.log(fails.length ? `FAIL (${fails.length})\n` + fails.join('\n') : `PASS (${S.lines.length} frases, dur ${S.dur})`); process.exit(fails.length ? 1 : 0);
