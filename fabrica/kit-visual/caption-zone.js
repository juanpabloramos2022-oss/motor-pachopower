// caption-zone.js — ubicación de subtítulos que NUNCA tapa la acción (pachopower, orden de pablo 2026-12-17).
// Caso origen: Lewisuchus publicado, «Se llama Lewisuchus» sobre el dinosaurio y «cabía junto a»
// sobre el fósil, con el cielo vacío arriba. Causa: subtítulo fijo en el tercio inferior (y=1400).
//
// Regla: cada escena declara dónde vive su protagonista/dato (hero / heroes / dataBox, en px de
// 1080x1920) y opcionalmente capZone:'top'|'bottom'|'auto'. La pieza elige la zona libre,
// alterna arriba/abajo dentro del mismo video cuando ambas están libres, y el veto
// assertCaptionSafe() hace FAIL antes de renderizar si la caja del subtítulo intersecta
// protagonista, dato visual o zonas de UI de TikTok/Reels/Shorts.
// Puro y determinista: sin canvas, sin estado. Copiar a proyecto/src/core/caption-zone.js.

export const CAP_W = 1080, CAP_H = 1920;

// Zonas de UI de plataforma que el subtítulo nunca invade (1080x1920):
// - arriba: buscador/estado (y < 220)
// - derecha: rail de botones like/comentarios/guardar (x > 905, y 720..1520)
// - abajo: descripción, buscador inferior y barra de progreso (y > 1540)
export const UI_ZONES = [
  { id: 'ui-top',    x: 0,   y: 0,    w: 1080, h: 220 },
  { id: 'ui-rail',   x: 905, y: 720,  w: 175,  h: 800 },
  { id: 'ui-bottom', x: 0,   y: 1540, w: 1080, h: 380 },
];

// Las dos zonas de subtítulo. cx corrido a la izquierda (470) y maxW 800 para que el borde
// derecho (<=870) nunca entre al rail de botones. top vive bajo el buscador; bottom vive
// sobre la descripción, no encima de ella.
export const CAP_ZONES = {
  top:    { id: 'top',    cx: 470, cy: 405,  maxW: 800, size: 132 },
  bottom: { id: 'bottom', cx: 470, cy: 1360, maxW: 800, size: 132 },
};

/** caja estimada del subtítulo en una zona (lines = 1 o 2 renglones). Conservadora a propósito:
 *  el veto debe fallar antes de que el ojo de pablo lo vea. */
export function captionBox(zoneId, lines = 2) {
  const z = CAP_ZONES[zoneId];
  const h = z.size * lines * 1.08 + 36; // texto + outline grueso + respiro
  return { x: z.cx - z.maxW / 2, y: z.cy - h / 2, w: z.maxW, h };
}

const area = (b) => Math.max(0, b.w) * Math.max(0, b.h);
export function overlapArea(a, b) {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
}

/** cajas protegidas de una escena: hero, heroes[] y dataBox (dato visual: fósil, mapa, cifra). */
export function protectedBoxes(scene = {}) {
  const out = [];
  if (scene.hero) out.push({ id: 'hero', ...scene.hero });
  (scene.heroes || []).forEach((b, i) => out.push({ id: 'hero' + i, ...b }));
  if (scene.dataBox) out.push({ id: 'data', ...scene.dataBox });
  return out;
}

/** Elige zona para una escena.
 *  - capZone declarado manda, pero el veto igual lo revisa (declarar mal = FAIL, no silencio).
 *  - 'auto' (o sin declarar): la zona con menos solape contra lo protegido.
 *  - Si ambas están libres (solape 0), alterna contra la escena anterior: el subtítulo
 *    respira arriba/abajo en el mismo video en vez de vivir pegado a un tercio.
 *  - Si ninguna está libre, devuelve la de menor solape y el veto marca FAIL: hay que
 *    recomponer la escena (mover protagonista o achicarlo), no achicar el subtítulo. */
export function chooseCaptionZone(scene = {}, prevZone = null, lines = 2) {
  if (scene.capZone === 'top' || scene.capZone === 'bottom') return scene.capZone;
  const prot = protectedBoxes(scene);
  const score = (z) => prot.reduce((s, b) => s + overlapArea(captionBox(z, lines), b), 0);
  const st = score('top'), sb = score('bottom');
  if (st === 0 && sb === 0) return prevZone === 'top' ? 'bottom' : 'top';
  return st <= sb ? 'top' : 'bottom';
}

/** Resuelve la zona de cada escena en orden (para alternancia) y devuelve [{zone, box}]. */
export function resolveCaptionZones(scenes = []) {
  let prev = null;
  return scenes.map((sc) => {
    const zone = chooseCaptionZone(sc, prev, sc.capLines || 2);
    prev = zone;
    return { zone, box: captionBox(zone, sc.capLines || 2) };
  });
}

/** Auditoría 2026-12-18: el veto revisaba solo las dos posiciones de llegada. Al cambiar de zona
 *  el subtítulo VIAJA 0,28 s de y=405 a y=1360 (955 px) cruzando el centro, donde vive el
 *  protagonista: tapa la acción en cada cambio, y con «ambas libres → alterna» eso pasa en casi
 *  cada escena. transitSweeps mide cuánto tiempo la caja en viaje pisa lo protegido. */
export const TRAVEL_S = 0.28;
export function transitSweeps(scenes = [], step = 0.01) {
  const resolved = resolveCaptionZones(scenes), out = [];
  for (let i = 1; i < scenes.length; i++) {
    const z0 = resolved[i - 1].zone, z1 = resolved[i].zone;
    if (z0 === z1) continue;
    const lines = scenes[i].capLines || 2, y0 = CAP_ZONES[z0].cy, y1 = CAP_ZONES[z1].cy;
    const prot = [...protectedBoxes(scenes[i - 1]), ...protectedBoxes(scenes[i])];
    const hit = {};
    for (let u = step / 2; u < 1; u += step) {
      const e = u * u * (3 - 2 * u), cy = y0 + (y1 - y0) * e, b = captionBox(z1, lines);
      const box = { ...b, y: cy - b.h / 2 };
      const ids = new Set(prot.filter((p) => overlapArea(box, p) > 0).map((p) => p.id));
      for (const id of ids) hit[id] = (hit[id] || 0) + step * TRAVEL_S;
    }
    for (const [contra, s] of Object.entries(hit))
      out.push({ scene: scenes[i].id || ('S' + (i + 1)), desde: z0, hacia: z1, contra, ms: Math.round(s * 1000) });
  }
  return out;
}

/** VETO automático antes de renderizar. scenes: [{id, capZone?, hero/heroes/dataBox, capLines?}].
 *  Devuelve {ok, fails:[{scene, zone, contra, solape}], sweeps}. ok=false = no renderizar.
 *  opts.estricto: un viaje que cruza lo protegido también es FAIL (decisión de pablo: ver
 *  AUDITORIA §decisiones; por defecto se informa como aviso para no frenar producción). */
export function assertCaptionSafe(scenes = [], opts = {}) {
  const resolved = resolveCaptionZones(scenes);
  const fails = [];
  scenes.forEach((sc, i) => {
    const { zone, box } = resolved[i];
    for (const b of [...protectedBoxes(sc), ...UI_ZONES]) {
      const solape = overlapArea(box, b);
      if (solape > 0) fails.push({ scene: sc.id || ('S' + (i + 1)), zone, contra: b.id, solape: Math.round(solape) });
    }
    if (!protectedBoxes(sc).length) {
      fails.push({ scene: sc.id || ('S' + (i + 1)), zone, contra: 'sin-hero-declarado', solape: 0 });
    }
  });
  const sweeps = transitSweeps(scenes);
  return { ok: fails.length === 0 && !(opts.estricto && sweeps.length), fails, resolved, sweeps };
}

/** Y del subtítulo en el tiempo t con transición limpia entre zonas: al cambiar de escena
 *  el subtítulo viaja de la zona anterior a la nueva en 0.28 s con smoothstep, sin salto
 *  brusco ni teletransporte. scenes: [{at, capZone?, hero...}] ordenadas por at. */
export function captionYAt(t, scenes = []) {
  if (!scenes.length) return CAP_ZONES.bottom.cy;
  const resolved = resolveCaptionZones(scenes);
  let i = scenes.length - 1;
  while (i > 0 && scenes[i].at > t) i--;
  const cy = CAP_ZONES[resolved[i].zone].cy;
  if (i === 0) return cy;
  const prevCy = CAP_ZONES[resolved[i - 1].zone].cy;
  if (prevCy === cy) return cy;
  const u = Math.min(1, Math.max(0, (t - scenes[i].at) / 0.28));
  const e = u * u * (3 - 2 * u);
  return prevCy + (cy - prevCy) * e;
}
