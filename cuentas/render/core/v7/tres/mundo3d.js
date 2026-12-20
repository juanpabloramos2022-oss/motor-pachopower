// mundo3d.js (tanda 7f.3) — UN solo WebGLRenderer del tamaño del lienzo (three 0.187, vendorizada en render/vendor/three; sin npm ni CDN).
// El motor 2D pega su resultado como fondo del beat con ctx.drawImage (lugares3d.js). Cada fotograma es función pura de t: las sombras se hornean UNA vez
// por toma (shadowMap.autoUpdate = false) porque solo se mueve la cámara. `sombras`: 'horneadas' (por defecto) | 'vivas' | 'no'.
// Colores sin gestión de color (ColorManagement off, salida lineal): un hex de `tono` sale igual en píxeles que en los lugares 2D.
import * as THREE from '../../../vendor/three/three.module.js';
export { THREE };
THREE.ColorManagement.enabled = false;
const MUNDOS = new Map();
/** crearMundo3d(RS, {antialias, sombras}) → { THREE, renderer, canvas, w, h, sombras, hornear(), pegar(ctx) }. Un renderizador por (tamaño, antialias, sombras). Sin contexto WebGL: error [v7/3d-sin-webgl]. */
export function crearMundo3d(RS, { antialias = false, sombras = 'horneadas' } = {}) {
  const w = Math.round(1080 * RS), h = Math.round(1920 * RS), key = `${w}x${h}|${antialias ? 1 : 0}|${sombras}`;
  if (MUNDOS.has(key)) return MUNDOS.get(key);
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  let renderer; try { renderer = new THREE.WebGLRenderer({ canvas, antialias, preserveDrawingBuffer: true, powerPreference: 'low-power' }); } catch (e) { throw new Error(`[v7/3d-sin-webgl] no hay contexto WebGL (${e.message}); lanza Chromium con TRES=1 (swiftshader) o con GPU`); }
  if (!renderer.getContext()) throw new Error('[v7/3d-sin-webgl] el renderizador no obtuvo contexto WebGL');
  renderer.setPixelRatio(1); renderer.setSize(w, h, false); renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.shadowMap.enabled = sombras !== 'no'; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = sombras === 'vivas';
  const m = { THREE, renderer, canvas, w, h, sombras, hechas: new WeakSet(),
    /** dibuja la escena con la cámara; las sombras horneadas se calculan la primera vez que se dibuja ESA escena */
    dibujar(escena, camara) { if (sombras === 'horneadas' && !this.hechas.has(escena)) { renderer.shadowMap.needsUpdate = true; this.hechas.add(escena); } renderer.render(escena, camara); },
    pegar(ctx, W = 1080, H = 1920) { ctx.drawImage(canvas, 0, 0, W, H); } };
  MUNDOS.set(key, m); if (globalThis.OP) globalThis.OP.gl = () => renderer;   // OP.gl(): el renderizador (7f.3)
  return m;
}
