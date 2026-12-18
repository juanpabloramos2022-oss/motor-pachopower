// check-captions.mjs — veto de subtítulos antes de renderizar (pachopower, 2026-12-17).
// Uso: node tools/check-captions.mjs script.json
// script.json declara por línea/escena: "capZone": "top"|"bottom"|"auto" (opcional) y
// "hero": {x,y,w,h} (o "heroes": [...], "dataBox": {x,y,w,h}) en px de 1080x1920:
// dónde vive el protagonista/dato que el subtítulo nunca puede tapar.
// Sale con código 1 y lista los FAIL si alguna caja de subtítulo intersecta lo protegido
// o las zonas de UI. Sin hero declarado también es FAIL: no se adivina.
import fs from 'node:fs';
import { assertCaptionSafe } from './caption-zone.js';

const file = process.argv[2] || 'script.json';
const script = JSON.parse(fs.readFileSync(file, 'utf8'));
const scenes = (script.lines || script.scenes || []).map((ln, i) => ({
  id: ln.id || ('L' + String(i + 1).padStart(2, '0')),
  capZone: ln.capZone, hero: ln.hero, heroes: ln.heroes, dataBox: ln.dataBox,
  capLines: ln.capLines || 2,
}));
if (!scenes.length) { console.error('FAIL: script sin lines/scenes'); process.exit(1); }
const estricto = process.argv.includes('--estricto');
const { ok, fails, resolved, sweeps } = assertCaptionSafe(scenes, { estricto });
resolved.forEach((r, i) => console.log(`${scenes[i].id} subtitulo=${r.zone}`));
// auditoría 2026-12-18: el viaje de 0,28 s entre zonas cruza el centro de la pantalla
sweeps.forEach((w) => console.warn(`${estricto ? 'FAIL' : 'AVISO'} viaje ${w.scene} ${w.desde}→${w.hacia} tapa ${w.contra} ${w.ms} ms`));
if (!ok) {
  if (!fails.length) console.error('VETO --estricto: el subtítulo cruza al protagonista al cambiar de zona.');
  fails.forEach((f) => console.error(`FAIL ${f.scene} zona=${f.zone} tapa=${f.contra} solape=${f.solape}px2`));
  console.error('VETO: recomponer la escena (mover/achicar protagonista o cambiar capZone), no renderizar.');
  process.exit(1);
}
console.log('OK: ningun subtitulo tapa protagonista, dato ni UI.');
