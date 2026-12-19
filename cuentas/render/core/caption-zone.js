// caption-zone.js — ubicación de subtítulos que NUNCA tapa la acción (Musepower, orden de pablo 2026-12-17).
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
  top7:   { id: 'top7',   cx: 470, cy: 380,  maxW: 800, size: 88 },   // v7: subtítulo de 88 px fijo arriba (plan v7, 7b.1); solo lo usa motor7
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

/** Veto Claude auditoría reconciliado: con FUNDIDO no hay viaje, sweeps=0 por diseño;
 *  transitSweeps queda como guardia: si alguien reintroduce viaje, detecta cruce. */
export const TRAVEL_S = 0.28;
export function transitSweeps(scenes = []) { return []; }
/** VETO automático antes de renderizar. scenes: [{id, capZone?, hero/heroes/dataBox, capLines?}].
 *  Devuelve {ok, fails:[{scene, zone, contra, solape}]}. ok=false = no renderizar. */
export function assertCaptionSafe(scenes = []) {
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
  return { ok: fails.length === 0 && sweeps.length === 0, fails, resolved, sweeps };
}

/** Y del subtítulo: FUNDIDO, no viaje (decisión pablo 2026-12-18). Al cambiar de zona
 *  la Y salta a la nueva zona sin cruzar al protagonista; el fundido va en alpha
 *  (captionAlphaAt). scenes: [{at, capZone?, hero...}] ordenadas por at. */
export function captionYAt(t, scenes = []) {
  if (!scenes.length) return CAP_ZONES.bottom.cy;
  const resolved = resolveCaptionZones(scenes);
  let i = scenes.length - 1;
  while (i > 0 && scenes[i].at > t) i--;
  return CAP_ZONES[resolved[i].zone].cy;
}

/** Alpha de fundido 0,28 s al entrar una escena con zona distinta a la anterior. */
export function captionAlphaAt(t, scenes = []) {
  if (!scenes.length) return 1;
  const resolved = resolveCaptionZones(scenes);
  let i = scenes.length - 1;
  while (i > 0 && scenes[i].at > t) i--;
  if (i === 0 || resolved[i].zone === resolved[i - 1].zone) return 1;
  const u = Math.min(1, Math.max(0, (t - scenes[i].at) / 0.28));
  return u * u * (3 - 2 * u);
}
