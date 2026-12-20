// lugares3d.js (tanda 7f.4) — LUGARES 3D: `lugar3d(id, opts)` devuelve un lugar del motor v7 con `tipo: '3d'`, `tono`, `clave`, `suelo`, `grade` y `render(S)`.
// El motor 2D llama render(S) como fondo del beat (S.t, S.toma = {at, end} de la toma, S.RS, S.off3d). Materiales planos (Lambert, flatShading) con la paleta de `tono` y la
// MISMA luz clave que los lugares 2D (misma dirección y color: viene de la hora).  Iniciales: `terreno`, `monumento`, `volumen`.
//   lugar3d('terreno',  { hora, recorrido:[{tipo:'travelling'|'bajada'|'subida'|'orbita', dur, ...}], rayos: 7 })   relieve de pocos polígonos + n hitos amarillos + pinos lejanos
//   lugar3d('monumento',{ hora, materia: 'piedra'|'madera'|'metal'|'oro', recorrido })                               un objeto con materia sobre un plinto
//   lugar3d('volumen',  { hora, cantidad: 3000, forma: 'pila'|'campo', recorrido })                                  cantidad como pila o campo de unidades (InstancedMesh, hasta 5000)
import { HORA, mezcla } from '../lugares.js';
import { crearMundo3d, THREE } from './mundo3d.js';
import { recorrido } from './camara3d.js';

const MATERIA = { piedra: '#9A9AA6', madera: '#9A6B3F', metal: '#B8C0CC', oro: '#E3B93C' };
const REC = {   // recorridos por defecto (unidades de mundo ≈ metros)
  terreno: [{ tipo: 'travelling', dur: 0.5, de: [-16, 11, 112], a: [16, 9, 104], mira: [-8, 9, -10], mira1: [8, 9, -10] }, { tipo: 'bajada', dur: 0.5, de: [16, 9, 104], a: [8, 2.6, 66], mira: [8, 9, -10], mira1: [0, 8, -12] }],
  monumento: [{ tipo: 'orbita', centro: [0, 0, 0], radio: 40, altura: 12, a0: -0.6, a1: 0.6, mira: [0, 7, 0] }],
  volumen: [{ tipo: 'subida', de: [0, 8, 70], a: [0, 40, 95], mira: [0, 6, 0] }],
};
const hex = (c) => new THREE.Color(c);
const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const rnd = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

function cielo(h, bruma) {   // cúpula con degradado vertical (colores del lugar 2D: cielo[0] arriba, cielo[1] en el horizonte)
  const g = new THREE.SphereGeometry(900, 24, 12), pos = g.attributes.position, col = new Float32Array(pos.count * 3), a = hex(h.cielo[0]), b = hex(h.cielo[1]);
  for (let i = 0; i < pos.count; i++) { const k = Math.min(1, Math.max(0, pos.getY(i) / 500)), c = b.clone().lerp(a, Math.sqrt(k)); col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
}
function luces(esc, h, rango) {   // luz clave: viene del MISMO lado y color que la de los lugares 2D (clave.x > 540 = por la derecha)
  const c = h.clave, lado = c.x >= 540 ? 1 : -1, alta = 1 - Math.min(1, c.y / 1100);
  const sol = new THREE.DirectionalLight(hex(c.col), 0.5 * Math.PI); sol.position.set(lado * 90, 40 + 90 * alta, 55); sol.target.position.set(0, 0, 0); sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024); const s = sol.shadow.camera; s.left = -rango; s.right = rango; s.top = rango; s.bottom = -rango; s.near = 10; s.far = 400; sol.shadow.bias = -0.002;
  esc.add(sol, sol.target, new THREE.HemisphereLight(hex('#FFF1DA'), hex('#C9CF98'), 0.82 * Math.PI));
}
function base(h, bruma, rango) { const esc = new THREE.Scene(); esc.background = hex(h.cielo[1]); esc.fog = new THREE.Fog(hex(bruma), 90, 520); esc.add(cielo(h, bruma)); luces(esc, h, rango); return esc; }

function suelo3d(esc, c1, c2, plano = 520, seg = 40) {   // relieve de pocos polígonos: llano al centro, ondulado hacia afuera
  const g = new THREE.PlaneGeometry(plano, plano, seg, seg); g.rotateX(-Math.PI / 2); const p = g.attributes.position, col = new Float32Array(p.count * 3), a = hex(c1), b = hex(c2);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), k = suave(40, 150, Math.hypot(x, z)), y = k * (9 * Math.sin(x * 0.034 + 1) + 7 * Math.sin(z * 0.029) + 3.5 * Math.sin((x + z) * 0.071)); p.setY(i, y); const c = a.clone().lerp(b, Math.min(1, Math.max(0, 0.45 + y / 26))); col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })); m.receiveShadow = true; esc.add(m); return m;
}
function rayoGeo(w, h) {   // el hito de 7d en 3D: el mismo zigzag amarillo, extruido (base en y = 0)
  const P = [[-1.3, 1], [0.7, 1], [0.1, 0.56], [1.1, 0.56], [-0.9, 0], [-0.3, 0.42], [-1.2, 0.42]], s = new THREE.Shape(); P.forEach(([x, y], i) => (i ? s.lineTo(x * w, y * h) : s.moveTo(x * w, y * h)));
  const g = new THREE.ExtrudeGeometry(s, { depth: w * 0.9, bevelEnabled: false }); g.translate(0, 0, -w * 0.45); return g;
}
function pinos(esc, n, h) {   // pinos lejanos instanciados (dan paralaje y escala)
  const cono = new THREE.ConeGeometry(5, 18, 6), tronco = new THREE.CylinderGeometry(0.8, 0.8, 3, 5), mc = new THREE.InstancedMesh(cono, new THREE.MeshLambertMaterial({ color: hex(mezcla('#6B9A7A', h.bruma, 0.45)), flatShading: true }), n), mt = new THREE.InstancedMesh(tronco, new THREE.MeshLambertMaterial({ color: hex('#5A4A44') }), n), M = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { const x = (rnd(i) - 0.5) * 420, z = -(28 + rnd(i + 9) * 240), k = 0.8 + rnd(i + 3) * 1.1, y = suave(40, 150, Math.hypot(x, z)) * (9 * Math.sin(x * 0.034 + 1) + 7 * Math.sin(z * 0.029) + 3.5 * Math.sin((x + z) * 0.071));
    M.compose(new THREE.Vector3(x, y + 12 * k, z), new THREE.Quaternion(), new THREE.Vector3(k, k, k)); mc.setMatrixAt(i, M); M.compose(new THREE.Vector3(x, y + 1.5 * k, z), new THREE.Quaternion(), new THREE.Vector3(k, k, k)); mt.setMatrixAt(i, M); }
  mc.castShadow = true; esc.add(mc, mt);
}

const FAB3 = {
  terreno: (o, h, bruma) => { const esc = base(h, bruma, 70); suelo3d(esc, '#C4D07A', '#A5BE7E'); pinos(esc, 90, { bruma });
    const n = o.rayos ?? 7, g = rayoGeo(2.2, 1), mat = new THREE.MeshLambertMaterial({ color: hex('#E9B93A'), flatShading: true });
    for (let i = 0; i < n; i++) { const m = new THREE.Mesh(g, mat), alto = 13 + 6 * rnd(i + 31); m.scale.set(1, alto, 1); m.position.set((i - (n - 1) / 2) * 6.6 + (rnd(i + 51) - 0.5) * 2, 0, -((i * 3) % 5) * 6 - rnd(i + 61) * 3); m.castShadow = true; esc.add(m); }
    return { esc, suelo: '#9DB560' }; },
  monumento: (o, h, bruma) => { const esc = base(h, bruma, 40); suelo3d(esc, '#B4C46C', '#8FAE6E'); const c = hex(MATERIA[o.materia ?? 'piedra'] ?? MATERIA.piedra), mat = new THREE.MeshLambertMaterial({ color: c, flatShading: true }),
      plinto = new THREE.Mesh(new THREE.BoxGeometry(10, 3, 10), new THREE.MeshLambertMaterial({ color: hex(mezcla('#9A9AA6', bruma, 0.2)), flatShading: true })), torre = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.4, 13, 6), mat);
    plinto.position.y = 1.5; torre.position.y = 3 + 6.5; plinto.castShadow = torre.castShadow = true; plinto.receiveShadow = true; esc.add(plinto, torre); pinos(esc, 40, { bruma }); return { esc, suelo: '#9DB560' }; },
  volumen: (o, h, bruma) => { const esc = base(h, bruma, 60); suelo3d(esc, '#B4C46C', '#8FAE6E'); const N = Math.min(5000, o.cantidad ?? 3000), forma = o.forma ?? 'pila', im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: hex('#F6C945'), flatShading: true }), N), M = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let i = 0; i < N; i++) { let x, y, z; if (forma === 'campo') { const c = Math.ceil(Math.sqrt(N)); x = ((i % c) - c / 2) * 1.5; z = (Math.floor(i / c) - c / 2) * 1.5; y = 0.5; } else { const a = rnd(i) * 6.2832, r = Math.sqrt(rnd(i + 7)) * 30 * (1 - 0.8 * rnd(i + 3)); x = Math.cos(a) * r; z = Math.sin(a) * r; y = Math.max(0.5, 18 * (1 - r / 30)) * (0.6 + 0.4 * rnd(i + 5)); }
      M.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1)); im.setMatrixAt(i, M); } im.castShadow = true; esc.add(im); return { esc, suelo: '#9DB560' }; },
};

export function lugar3d(id, o = {}) {
  const f = FAB3[id]; if (!f) throw new Error(`[v7/3d-lugar] «${id}» no existe en lugares3d (${Object.keys(FAB3).join(' | ')})`);
  const hora = o.hora ?? 'tarde', h = HORA[hora]; if (!h) throw new Error(`[v7/3d-lugar] hora «${hora}» no existe`);
  const pose = recorrido(o.recorrido ?? REC[id]), sueloC = id === 'terreno' ? '#9DB560' : '#9DB560', dom = o.dom ?? mezcla(h.cielo[1], sueloC, 0.5);
  let mundo = null, escena = null, cam = null;
  const L = { id: `${id}3d`, tipo: '3d', vista: 'frontal', tono: { dom, acento: o.acento ?? '#F6C945', clave: hora === 'noche' ? 'oscura' : 'clara' }, clave: { ...h.clave }, grade: h.grade, hora, suelo: sueloC, capas: [], toma3d: id, THREE,
    /** cámara 3D del fotograma (para anclar piezas 2D); crea el mundo la primera vez */
    camaraEn(S) { if (!mundo) { mundo = crearMundo3d(S.RS ?? 1, { antialias: !!o.antialias, sombras: o.sombras ?? 'horneadas' }); escena = f(o, h, h.bruma).esc; cam = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.5, 1500); }
      const u = S.toma ? (S.t - S.toma.at) / Math.max(1e-3, S.toma.end - S.toma.at) : 0, p = pose(u); cam.fov = p.fov; cam.position.set(...p.pos); cam.lookAt(...p.mira); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return cam; },
    render(S) { const ctx = S.ctx;
      if (S.off3d) { const g = ctx.createLinearGradient(0, 0, 0, 1920); g.addColorStop(0, h.cielo[0]); g.addColorStop(0.55, h.cielo[1]); g.addColorStop(0.56, sueloC); g.addColorStop(1, mezcla(sueloC, '#808080', 0.3)); ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 1920); return; }   // ?off=3d: degradado del tono
      const c = this.camaraEn(S); mundo.dibujar(escena, c); mundo.pegar(ctx); },
    pose, mundoDe: () => ({ mundo, escena, cam }) };
  return L;
}
