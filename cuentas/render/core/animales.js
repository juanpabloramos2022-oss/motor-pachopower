// animales.js — FASE 4 del catálogo: los ANIMALES DE LA SERIE en las dos pieles del canal.
//   ajolote · ratón · rata topo · pulpo · pez · abeja · reno · tardígrado · camarón mantis · fósil de dinosaurio
//   + fondos: agua, laboratorio, campo, madriguera, nieve
// PIEL de animal (decisión a confirmar por Pablo con la hoja):
//   insideOut → el animal APROBADO del video 1 (ajolote y ratón): formas suaves y redondas, sin contorno, panza más clara,
//               ojo de cuenta negra con brillo, sonrisa fina y rubor rosa. Colores de la especie.
//   stick     → el animal habla el mismo idioma que el palito: cuerpo de TINTA, ojos y boca blancos como person(), y UN solo
//               color de acento que identifica la especie (agallas del ajolote, rayas de la abeja, astas del reno, dientes de la
//               rata topo…). Así nunca se inventa una piel nueva en Stick.
// LIVIANO PARA CPU: vectores simples por cuadro (patas, tentáculos, alas se mueven); lo estático (fondos, fósil) en sprite.
import { ctx, W, H, TAU, clamp, lerp, rnd } from './lib.js';
import { sprite } from './figura.js';
import { abrirBloque, cerrarBloque } from './identidad.js';
import { tono } from './espacio.js';

export const TINTA = '#1C1C22';
// colores de especie (insideOut) y acento único (stick)
export const ESPECIE = {
  ajolote: { io: '#F7C1CC', panza: '#FFE3E9', extra: '#E85A7A', acento: '#E8838F' },
  raton: { io: '#B9BEC7', panza: '#E9ECF0', extra: '#F4A7B3', acento: '#E8838F' },
  'rata-topo': { io: '#F0B7A4', panza: '#F8D3C6', extra: '#FFF6DE', acento: '#FFF6DE' },
  pulpo: { io: '#F08A7A', panza: '#FFC2B4', extra: '#FFD9CF', acento: '#E8838F' },
  pez: { io: '#FFB35C', panza: '#FFE2B8', extra: '#F07A2A', acento: '#F2B23E' },
  abeja: { io: '#FFD43B', panza: '#FFE98A', extra: '#1A1A1E', acento: '#F2B23E' },
  reno: { io: '#A0704C', panza: '#EAD7BF', extra: '#6E4A30', acento: '#9C6B48' },
  tardigrado: { io: '#C9B9A6', panza: '#E4D8C8', extra: '#8E7E6C', acento: '#FFF6DE' },
  'camaron-mantis': { io: '#5BAE6A', panza: '#9FD8A8', extra: '#E2574C', acento: '#E2574C' },
};
export const bloque = (id, o) => abrirBloque(o.protagonista ? 'pieza' : 'prop', { id, estilo: o.piel || 'stick' });
/** color de una parte: en Stick todo es tinta salvo el acento de la especie */
export const col = (esp, parte, piel) => { const e = ESPECIE[esp]; if (piel !== 'insideOut') return parte === 'acento' ? e.acento : TINTA; return { cuerpo: e.io, panza: e.panza, extra: e.extra, acento: e.extra, oscuro: tono(e.io, -0.18) }[parte]; };
/** relleno suave (video 1): base + sombra interior leve abajo-derecha + luz arriba-izquierda; sin contorno. En Stick: tinta plana. */
export function forma(path, color, piel, d = 8) {
  ctx.beginPath(); path(); ctx.fillStyle = color; ctx.fill();
  if (piel !== 'insideOut') return;
  ctx.save(); ctx.beginPath(); path(); ctx.clip();
  ctx.beginPath(); ctx.rect(-3000, -3000, 6000, 6000); ctx.save(); ctx.translate(-d, -d); path(); ctx.restore(); ctx.fillStyle = 'rgba(40,20,40,0.12)'; ctx.fill('evenodd');
  ctx.beginPath(); ctx.rect(-3000, -3000, 6000, 6000); ctx.save(); ctx.translate(d * 0.6, d * 0.6); path(); ctx.restore(); ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fill('evenodd');
  ctx.restore();
}
export const elipse = (x, y, rx, ry, a = 0) => () => ctx.ellipse(x, y, rx, ry, a, 0, TAU);
/** CARA: ojo y sonrisa. insideOut = cuenta negra con brillo + sonrisa + rubor (video 1); stick = ojo blanco con pupila de tinta + boca blanca (person()) */
export function ojo(x, y, r, piel, { blink = 0, mira = [0.3, 0] } = {}) {
  if (piel === 'insideOut') {
    ctx.fillStyle = '#111111'; ctx.beginPath(); ctx.ellipse(x, y, r, r * Math.max(0.12, 1 - blink), 0, 0, TAU); ctx.fill();
    if (blink < 0.5) { ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(x - r * 0.32, y - r * 0.32, r * 0.32, 0, TAU); ctx.fill(); }
  } else {
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.ellipse(x, y, r * 1.05, r * 1.35 * Math.max(0.1, 1 - blink), 0, 0, TAU); ctx.fill();
    if (blink < 0.5) { ctx.fillStyle = TINTA; ctx.beginPath(); ctx.arc(x + mira[0] * r * 0.4, y + mira[1] * r * 0.4, r * 0.55, 0, TAU); ctx.fill(); }
  }
}
export function sonrisa(x, y, r, piel, rubor = true) {
  ctx.strokeStyle = piel === 'insideOut' ? '#6B2A2A' : '#FFFFFF'; ctx.lineWidth = r * 0.28; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(x, y - r * 0.5, r * 1.1, 0.35 * Math.PI, 0.75 * Math.PI); ctx.stroke();
  if (rubor && piel === 'insideOut') { ctx.fillStyle = 'rgba(229,122,138,0.45)'; ctx.beginPath(); ctx.ellipse(x - r * 1.9, y - r * 0.8, r * 1.0, r * 0.6, 0, 0, TAU); ctx.fill(); }
}
export const parpadeo = (lt, seed = 0) => { const ph = (lt + rnd(seed) * 3) % 3.4; return ph < 0.12 ? Math.sin(ph / 0.12 * Math.PI) : 0; };
/** pata corta con pie de dedos (cuadrúpedos chicos del video 1). a = ángulo de la zancada */
export function pataCorta(x, y, largo, ancho, a, color, pie, piel) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  forma(() => ctx.roundRect(-ancho / 2, 0, ancho, largo, ancho / 2), color, piel, 3);
  ctx.fillStyle = pie; for (const dx of [-1, 0, 1]) { ctx.beginPath(); ctx.ellipse(dx * ancho * 0.45 + ancho * 0.25, largo, ancho * 0.22, ancho * 0.5, dx * 0.5, 0, TAU); ctx.fill(); }
  ctx.restore();
}
/** abre transformación del animal: (x, y) = suelo bajo el cuerpo (caminantes) o centro (nadadores); dir 1 mira a la derecha */
export function base(o, fn) { const { x = 540, y = 1200, s = 1, dir = 1 } = o; ctx.save(); ctx.translate(x, y); ctx.scale(s * dir, s); fn(); ctx.restore(); }

// =============================================================================================
// AJOLOTE (video 1) — o: { x, y (suelo), s, piel, dir, paso (fase de caminar, rad), agallas 0..1 }
// =============================================================================================
export function ajolote(lt, o = {}) {
  const { piel = 'stick', paso = lt * 4 } = o, B = bloque('animal.ajolote', o), c = (p) => col('ajolote', p, piel), bob = Math.sin(paso * 2) * 3;
  base(o, () => {
    const pie = piel === 'insideOut' ? '#F59AAE' : TINTA;
    pataCorta(-80, -62, 50, 26, Math.sin(paso) * 0.35, c('cuerpo'), pie, piel); pataCorta(70, -62, 50, 26, -Math.sin(paso) * 0.35, c('cuerpo'), pie, piel);
    ctx.translate(0, bob);
    const cola = Math.sin(lt * 2.4) * 18;
    forma(() => { ctx.moveTo(-140, -120); ctx.quadraticCurveTo(-230, -110 + cola * 0.5, -290, -100 + cola); ctx.quadraticCurveTo(-220, -70 + cola * 0.4, -140, -70); ctx.closePath(); }, c('cuerpo'), piel, 5);
    forma(elipse(-20, -100, 150, 68), c('cuerpo'), piel);
    forma(elipse(-20, -78, 104, 34), c('panza'), piel, 4);
    // agallas: tres plumas a cada lado de la cabeza, el rasgo de la especie (acento en Stick)
    const ag = c('acento'), w = Math.sin(lt * 5) * 0.12;
    for (const [ax, ay, a] of [[150, -175, -1.9], [172, -168, -1.45], [192, -150, -1.0]]) { ctx.save(); ctx.translate(ax, ay); ctx.rotate(a + w); ctx.strokeStyle = ag; ctx.lineCap = 'round'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -46); ctx.stroke(); ctx.lineWidth = 6; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(0, -12 - k * 10); ctx.lineTo(-12, -20 - k * 10); ctx.moveTo(0, -12 - k * 10); ctx.lineTo(12, -20 - k * 10); ctx.stroke(); } ctx.restore(); }
    forma(elipse(140, -112, 78, 66), c('cuerpo'), piel);
    pataCorta(-60, -58, 54, 28, -Math.sin(paso) * 0.35, c('cuerpo'), pie, piel); pataCorta(95, -58, 54, 28, Math.sin(paso) * 0.35, c('cuerpo'), pie, piel);
    const bl = parpadeo(lt, 1); ojo(122, -124, 11, piel, { blink: bl }); ojo(172, -124, 11, piel, { blink: bl }); sonrisa(148, -96, 12, piel);
  });
  cerrarBloque(B);
}
// =============================================================================================
// RATÓN (video 1) — o: { x, y, s, piel, dir, paso }
// =============================================================================================
export function raton(lt, o = {}) {
  const { piel = 'stick', paso = lt * 5 } = o, B = bloque('animal.raton', o), c = (p) => col('raton', p, piel), bob = Math.sin(paso * 2) * 2.5;
  base(o, () => {
    const pie = piel === 'insideOut' ? '#F4A7B3' : TINTA;
    ctx.strokeStyle = piel === 'insideOut' ? '#F4A7B3' : TINTA; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-150, -80); ctx.bezierCurveTo(-230, -60, -260, -120 + Math.sin(lt * 2) * 14, -330, -90); ctx.stroke();   // cola
    pataCorta(-90, -55, 44, 24, Math.sin(paso) * 0.4, c('oscuro') || c('cuerpo'), pie, piel); pataCorta(60, -55, 44, 24, -Math.sin(paso) * 0.4, c('oscuro') || c('cuerpo'), pie, piel);
    ctx.translate(0, bob);
    forma(elipse(-30, -110, 150, 72), c('cuerpo'), piel);
    forma(elipse(-40, -88, 100, 36), c('panza'), piel, 4);
    forma(() => { ctx.moveTo(70, -170); ctx.bezierCurveTo(150, -180, 200, -130, 230, -108); ctx.bezierCurveTo(200, -80, 130, -60, 70, -74); ctx.closePath(); }, c('cuerpo'), piel);   // cabeza en punta
    forma(elipse(110, -182, 34, 34), c('cuerpo'), piel, 4); ctx.fillStyle = piel === 'insideOut' ? '#F4A7B3' : c('acento'); ctx.beginPath(); ctx.arc(110, -182, 19, 0, TAU); ctx.fill();   // oreja
    ctx.fillStyle = piel === 'insideOut' ? '#E2574C' : c('acento'); ctx.beginPath(); ctx.arc(229, -108, 8, 0, TAU); ctx.fill();                             // nariz
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2.5; for (const k of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(222, -106); ctx.lineTo(280, -112 + k * 12 + Math.sin(lt * 6) * 2); ctx.stroke(); }   // bigotes
    pataCorta(-70, -50, 48, 26, -Math.sin(paso) * 0.4, c('cuerpo'), pie, piel); pataCorta(80, -50, 48, 26, Math.sin(paso) * 0.4, c('cuerpo'), pie, piel);
    ojo(168, -126, 10, piel, { blink: parpadeo(lt, 2) }); sonrisa(178, -96, 8, piel, false);
  });
  cerrarBloque(B);
}
// =============================================================================================
// RATA TOPO (rata topo desnuda): cuerpo largo y arrugado, ojos mínimos, dientes enormes — o: { x, y, s, piel, dir, paso, cava 0..1 }
// =============================================================================================
export function rataTopo(lt, o = {}) {
  const { piel = 'stick', paso = lt * 5, cava = 0 } = o, B = bloque('animal.rata-topo', o), c = (p) => col('rata-topo', p, piel), bob = Math.sin(paso * 2) * 2;
  base(o, () => {
    const pie = piel === 'insideOut' ? '#E79A86' : TINTA;
    pataCorta(-110, -45, 36, 24, Math.sin(paso) * 0.4, c('cuerpo'), pie, piel); pataCorta(70, -45, 36, 24, -Math.sin(paso) * 0.4, c('cuerpo'), pie, piel);
    ctx.translate(0, bob);
    ctx.strokeStyle = c('cuerpo'); ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-180, -80); ctx.quadraticCurveTo(-230, -70, -250, -50); ctx.stroke();   // cola corta
    forma(() => { ctx.moveTo(-190, -80); ctx.bezierCurveTo(-190, -150, -60, -150, 60, -140); ctx.bezierCurveTo(170, -132, 230, -110, 230, -82); ctx.bezierCurveTo(230, -56, 160, -46, 60, -46); ctx.bezierCurveTo(-60, -46, -190, -30, -190, -80); ctx.closePath(); }, c('cuerpo'), piel, 9);
    if (piel === 'insideOut') forma(elipse(-10, -62, 140, 18), c('panza'), piel, 3);
    ctx.strokeStyle = piel === 'insideOut' ? 'rgba(160,80,60,0.35)' : 'rgba(255,246,222,0.18)'; ctx.lineWidth = 4; ctx.lineCap = 'round';   // arrugas
    for (let i = 0; i < 8; i++) { const xx = -150 + i * 40; ctx.beginPath(); ctx.moveTo(xx, -130 + Math.abs(i - 4) * 2); ctx.quadraticCurveTo(xx + 10, -100, xx - 4, -70); ctx.stroke(); }
    const ch = cava > 0 ? Math.abs(Math.sin(lt * 18)) * 6 * cava : 0;                                                                      // los dientes castañetean al cavar
    ctx.fillStyle = c('acento'); ctx.beginPath(); ctx.roundRect(214, -92 + ch * 0.3, 14, 40, 5); ctx.roundRect(232, -90 - ch * 0.3, 14, 36, 5); ctx.fill();   // incisivos (rasgo de la especie)
    ctx.fillStyle = piel === 'insideOut' ? '#C97C68' : 'rgba(255,255,255,0.0)'; ctx.beginPath(); ctx.arc(226, -96, 7, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2; for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(218, -100); ctx.lineTo(262, -112 + k * 10); ctx.stroke(); }
    ojo(176, -112, 5, piel, { blink: parpadeo(lt, 3) });
    pataCorta(-80, -42, 40, 26, -Math.sin(paso) * 0.4, c('cuerpo'), pie, piel); pataCorta(110, -42, 40, 26, Math.sin(paso) * 0.4, c('cuerpo'), pie, piel);
  });
  cerrarBloque(B);
}
// =============================================================================================
// PULPO — o: { x, y (centro del manto), s, piel, dir, nada 0..1 (impulso a chorro) }
// =============================================================================================
/** brazo de pulpo: sale hacia afuera y abajo, y se enrolla en la punta (lado = −1 izquierda, +1 derecha) */
function tentaculo(x0, y0, ang, largo, ancho, lado, fase, lt, color, ventosa) {
  const pts = [[x0, y0]]; let a = ang, x = x0, y = y0; const n = 16, paso = largo / n;
  for (let i = 1; i <= n; i++) { const u = i / n; a = ang + lado * u * u * 2.6 + Math.sin(lt * 2.2 + fase + u * 3) * 0.22 * u; x += Math.sin(a) * paso; y += Math.cos(a) * paso; pts.push([x, y]); }
  const nrm = (i) => { const p0 = pts[Math.max(0, i - 1)], p1 = pts[Math.min(n, i + 1)], dx = p1[0] - p0[0], dy = p1[1] - p0[1], L = Math.hypot(dx, dy) || 1; return [-dy / L, dx / L]; };
  const w = (i) => ancho * (1 - (i / n) * 0.82);
  ctx.beginPath(); for (let i = 0; i <= n; i++) { const [nx, ny] = nrm(i); i ? ctx.lineTo(pts[i][0] + nx * w(i), pts[i][1] + ny * w(i)) : ctx.moveTo(pts[i][0] + nx * w(i), pts[i][1] + ny * w(i)); }
  for (let i = n; i >= 0; i--) { const [nx, ny] = nrm(i); ctx.lineTo(pts[i][0] - nx * w(i), pts[i][1] - ny * w(i)); } ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  ctx.fillStyle = ventosa; for (let i = 2; i < n - 1; i += 2) { const [nx, ny] = nrm(i), k = -lado * 0.45; ctx.beginPath(); ctx.arc(pts[i][0] + nx * w(i) * k, pts[i][1] + ny * w(i) * k, w(i) * 0.3, 0, TAU); ctx.fill(); }
}
export function pulpo(lt, o = {}) {
  const { piel = 'stick', nada = 0 } = o, B = bloque('animal.pulpo', o), c = (p) => col('pulpo', p, piel), jet = nada * Math.max(0, Math.sin(lt * 4));
  base(o, () => {
    const ven = piel === 'insideOut' ? c('extra') : c('acento'), brazo = piel === 'insideOut' ? tono(c('cuerpo'), -0.06) : TINTA;
    // 8 brazos: los de atrás más oscuros, abiertos hacia los lados (no cuelgan derechos: no es una medusa)
    const brazos = [[-60, -1.0, -1, 0], [60, 1.0, 1, 1], [-30, -0.45, -1, 2], [30, 0.45, 1, 3], [-75, -1.5, -1, 4], [75, 1.5, 1, 5], [-12, -0.15, -1, 6], [12, 0.15, 1, 7]];
    brazos.forEach(([bx, a, lado, f], i) => tentaculo(bx, 20, a * (1 + jet * 0.4), 230 + jet * 40 - (i < 2 ? 20 : 0), 24, lado, f * 1.1, lt, i < 2 ? tono(brazo === TINTA ? '#2A2A33' : brazo, -0.08) : brazo, ven));
    forma(() => { ctx.ellipse(0, -10, 92, 60, 0, 0, TAU); }, c('cuerpo'), piel, 8);                                               // cabeza (donde nacen los brazos)
    ctx.save(); ctx.translate(0, -70); ctx.rotate(-0.12); ctx.scale(1 - jet * 0.1, 1 + jet * 0.12);
    forma(() => { ctx.moveTo(-80, 30); ctx.bezierCurveTo(-130, -60, -90, -200, 10, -200); ctx.bezierCurveTo(110, -200, 130, -70, 80, 30); ctx.closePath(); }, c('cuerpo'), piel, 12);   // manto (bulbo)
    if (piel === 'insideOut') { ctx.fillStyle = 'rgba(255,255,255,0.3)'; for (const [a2, b2, r] of [[-40, -130, 14], [30, -160, 9], [55, -100, 11]]) { ctx.beginPath(); ctx.arc(a2, b2, r, 0, TAU); ctx.fill(); } }
    ctx.restore();
    if (piel === 'insideOut') for (const ex of [-40, 40]) { ctx.fillStyle = tono(c('cuerpo'), 0.25); ctx.beginPath(); ctx.arc(ex, -22, 24, 0, TAU); ctx.fill(); }
    const bl = parpadeo(lt, 4); ojo(-40, -22, 14, piel, { blink: bl }); ojo(40, -22, 14, piel, { blink: bl }); sonrisa(0, 18, 11, piel);
  });
  cerrarBloque(B);
}
// =============================================================================================
// PEZ — o: { x, y (centro), s, piel, dir }
// =============================================================================================
export function pez(lt, o = {}) {
  const { piel = 'stick' } = o, B = bloque('animal.pez', o), c = (p) => col('pez', p, piel), cola = Math.sin(lt * 7) * 0.35;
  base(o, () => {
    ctx.translate(0, Math.sin(lt * 1.5) * 8);
    ctx.save(); ctx.translate(-120, 0); ctx.rotate(cola); forma(() => { ctx.moveTo(10, 0); ctx.lineTo(-90, -70); ctx.quadraticCurveTo(-60, 0, -90, 70); ctx.closePath(); }, c('acento'), piel, 5); ctx.restore();
    forma(() => { ctx.moveTo(-40, -50); ctx.quadraticCurveTo(10, -120, 70, -62); ctx.lineTo(-20, -60); ctx.closePath(); }, c('acento'), piel, 4);   // aleta dorsal
    forma(() => { ctx.moveTo(-140, 0); ctx.bezierCurveTo(-90, -90, 90, -100, 150, 0); ctx.bezierCurveTo(90, 100, -90, 90, -140, 0); ctx.closePath(); }, c('cuerpo'), piel, 10);
    if (piel === 'insideOut') { ctx.save(); ctx.beginPath(); ctx.moveTo(-140, 0); ctx.bezierCurveTo(-90, -90, 90, -100, 150, 0); ctx.bezierCurveTo(90, 100, -90, 90, -140, 0); ctx.clip(); ctx.fillStyle = c('extra'); for (const xx of [-60, 10]) { ctx.beginPath(); ctx.ellipse(xx, 0, 14, 90, 0, 0, TAU); ctx.fill(); } ctx.restore(); }
    else { ctx.fillStyle = c('acento'); for (const xx of [-60, 10]) { ctx.beginPath(); ctx.ellipse(xx, 0, 10, 70, 0, 0, TAU); ctx.fill(); } }
    ctx.strokeStyle = piel === 'insideOut' ? 'rgba(160,70,20,0.45)' : 'rgba(255,255,255,0.35)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(70, 0, 46, -0.9, 0.9); ctx.stroke();   // agalla
    ojo(105, -16, 13, piel, { blink: 0 }); sonrisa(128, 22, 7, piel, false);
    forma(() => { ctx.moveTo(30, 30); ctx.quadraticCurveTo(10, 70 + Math.sin(lt * 5) * 10, -20, 60); ctx.closePath(); }, c('acento'), piel, 3);   // aleta pectoral
  });
  cerrarBloque(B);
}
// =============================================================================================
// ABEJA — o: { x, y (centro), s, piel, dir }
// =============================================================================================
export function abeja(lt, o = {}) {
  const { piel = 'stick' } = o, B = bloque('animal.abeja', o), io = piel === 'insideOut', ala = Math.abs(Math.sin(lt * 38));
  base(o, () => {
    ctx.translate(0, Math.sin(lt * 3) * 10);
    ctx.fillStyle = io ? 'rgba(191,227,255,0.65)' : 'rgba(255,246,222,0.55)';                                                  // alas que baten
    for (const [dx, k] of [[-10, 1], [20, 0.8]]) { ctx.save(); ctx.translate(dx, -60); ctx.scale(1, 0.35 + ala * 0.65); ctx.beginPath(); ctx.ellipse(-20 * k, -60 * k, 34 * k, 62 * k, -0.4, 0, TAU); ctx.fill(); ctx.restore(); }
    forma(() => { ctx.moveTo(-150, 0); ctx.lineTo(-120, -8); ctx.lineTo(-120, 8); ctx.closePath(); }, TINTA, piel, 1);                // aguijón
    forma(elipse(-40, 0, 90, 66), io ? ESPECIE.abeja.io : TINTA, piel, 8);
    ctx.save(); ctx.beginPath(); ctx.ellipse(-40, 0, 90, 66, 0, 0, TAU); ctx.clip(); ctx.fillStyle = io ? TINTA : ESPECIE.abeja.acento; for (const xx of [-90, -45, 0]) ctx.fillRect(xx, -70, 20, 140); ctx.restore();   // rayas (el rasgo)
    forma(elipse(70, -10, 52, 48), io ? '#3A2E2A' : TINTA, piel, 5);
    ctx.strokeStyle = TINTA; ctx.lineWidth = 5; ctx.lineCap = 'round'; for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(80, -50); ctx.quadraticCurveTo(95 + k * 15, -100, 110 + k * 20, -104); ctx.stroke(); ctx.beginPath(); ctx.arc(110 + k * 20, -104, 6, 0, TAU); ctx.fillStyle = TINTA; ctx.fill(); }
    for (const xx of [-60, -20, 20]) { ctx.beginPath(); ctx.moveTo(xx, 60); ctx.lineTo(xx - 8 + Math.sin(lt * 6 + xx) * 4, 92); ctx.stroke(); }
    if (io) { ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.ellipse(92, -22, 13, 16, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#111111'; ctx.beginPath(); ctx.arc(96, -20, 8, 0, TAU); ctx.fill(); ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(93, -23, 3, 0, TAU); ctx.fill(); sonrisa(92, 14, 7, piel, false); }
    else { ojo(92, -18, 11, piel, { blink: parpadeo(lt, 5) }); sonrisa(90, 14, 7, piel, false); }
  });
  cerrarBloque(B);
}
// =============================================================================================
// RENO — cuadrúpedo alto con astas — o: { x, y (suelo), s, piel, dir, paso }
// =============================================================================================
function pataLarga(x, y, a, b, color, casco, piel) {   // muslo + caña con rodilla
  const L1 = 90, L2 = 95, k = [x + Math.sin(a) * L1, y + Math.cos(a) * L1], e = [k[0] + Math.sin(a + b) * L2, k[1] + Math.cos(a + b) * L2];
  ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineWidth = 22; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(k[0], k[1]); ctx.lineTo(e[0], e[1]); ctx.stroke();
  ctx.fillStyle = casco; ctx.beginPath(); ctx.roundRect(e[0] - 14, e[1] - 6, 28, 16, 5); ctx.fill(); void piel;
}
export function reno(lt, o = {}) {
  const { piel = 'stick', paso = lt * 4 } = o, B = bloque('animal.reno', o), c = (p) => col('reno', p, piel), io = piel === 'insideOut';
  base(o, () => {
    const cuerpoY = -205, osc = io ? c('oscuro') : TINTA, casco = io ? '#3A2E2A' : TINTA, sw = Math.sin(paso) * 0.35;
    pataLarga(-110, cuerpoY + 30, -sw, Math.max(0, sw) * 0.6, osc, casco, piel); pataLarga(90, cuerpoY + 30, sw, Math.max(0, -sw) * 0.6, osc, casco, piel);
    ctx.translate(0, Math.abs(Math.sin(paso)) * -4);
    forma(elipse(-10, cuerpoY, 160, 70), c('cuerpo'), piel);
    if (io) forma(elipse(-20, cuerpoY + 30, 110, 30), c('panza'), piel, 4);
    forma(elipse(-168, cuerpoY - 30, 18, 14), io ? '#FFFFFF' : c('acento'), piel, 2);                                         // colita
    forma(() => { ctx.moveTo(100, cuerpoY - 30); ctx.lineTo(160, cuerpoY - 140); ctx.lineTo(200, cuerpoY - 120); ctx.lineTo(150, cuerpoY + 10); ctx.closePath(); }, c('cuerpo'), piel, 6);   // cuello
    if (io) forma(() => { ctx.moveTo(130, cuerpoY - 40); ctx.lineTo(170, cuerpoY - 110); ctx.lineTo(186, cuerpoY - 96); ctx.lineTo(150, cuerpoY - 10); ctx.closePath(); }, c('panza'), piel, 3);
    // astas (el rasgo; acento en Stick)
    ctx.strokeStyle = io ? c('extra') : c('acento'); ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const [bx, k] of [[165, 1], [190, 0.85]]) { const by = cuerpoY - 175; ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx - 30 * k, by - 70 * k, bx - 10 * k, by - 120 * k); ctx.moveTo(bx - 22 * k, by - 50 * k); ctx.lineTo(bx - 60 * k, by - 80 * k); ctx.moveTo(bx - 20 * k, by - 90 * k); ctx.lineTo(bx + 20 * k, by - 120 * k); ctx.moveTo(bx - 8 * k, by - 30 * k); ctx.lineTo(bx + 30 * k, by - 50 * k); ctx.stroke(); }
    forma(() => { ctx.moveTo(150, cuerpoY - 170); ctx.bezierCurveTo(200, cuerpoY - 200, 240, cuerpoY - 160, 270, cuerpoY - 130); ctx.bezierCurveTo(270, cuerpoY - 105, 230, cuerpoY - 100, 200, cuerpoY - 104); ctx.bezierCurveTo(170, cuerpoY - 110, 150, cuerpoY - 130, 150, cuerpoY - 170); ctx.closePath(); }, c('cuerpo'), piel, 6);   // cabeza
    forma(elipse(160, cuerpoY - 178, 22, 11, -0.6), c('cuerpo'), piel, 2);                                                          // oreja
    ctx.fillStyle = io ? '#3A2E2A' : '#FFFFFF'; ctx.beginPath(); ctx.arc(266, cuerpoY - 128, 9, 0, TAU); ctx.fill();               // hocico (oscuro, nunca rojo)
    ojo(214, cuerpoY - 150, 9, piel, { blink: parpadeo(lt, 6) }); sonrisa(244, cuerpoY - 108, 6, piel, false);
    pataLarga(-80, cuerpoY + 34, sw, Math.max(0, -sw) * 0.6, c('cuerpo'), casco, piel); pataLarga(120, cuerpoY + 34, -sw, Math.max(0, sw) * 0.6, c('cuerpo'), casco, piel);
  });
  cerrarBloque(B);
}
// =============================================================================================
// TARDÍGRADO (oso de agua): cuerpo de 4 segmentos, 8 patitas con garras, boca en tubo — o: { x, y (suelo), s, piel, dir }
// =============================================================================================
export function tardigrado(lt, o = {}) {
  const { piel = 'stick' } = o, B = bloque('animal.tardigrado', o), c = (p) => col('tardigrado', p, piel), io = piel === 'insideOut';
  base(o, () => {
    const patas = [-120, -45, 30, 105];
    for (let i = 0; i < 4; i++) { const a = Math.sin(lt * 5 + i * 1.4) * 0.35; ctx.save(); ctx.translate(patas[i] + 10, -50); ctx.rotate(a); forma(() => ctx.roundRect(-16, 0, 32, 48, 14), io ? c('oscuro') : TINTA, piel, 3); ctx.restore(); }
    ctx.translate(0, Math.sin(lt * 3) * 3);
    forma(() => { ctx.moveTo(-180, -90); for (let i = 0; i <= 4; i++) { const xx = -180 + i * 85; ctx.quadraticCurveTo(xx + 42, -170, xx + 85, -150 + (i === 4 ? 60 : 0)); } ctx.bezierCurveTo(200, -40, 120, -40, 0, -40); ctx.bezierCurveTo(-120, -40, -190, -40, -180, -90); ctx.closePath(); }, c('cuerpo'), piel, 10);
    ctx.strokeStyle = io ? 'rgba(110,90,70,0.4)' : 'rgba(255,246,222,0.18)'; ctx.lineWidth = 5; for (let i = 1; i < 4; i++) { const xx = -180 + i * 85; ctx.beginPath(); ctx.moveTo(xx, -140); ctx.quadraticCurveTo(xx + 8, -90, xx, -44); ctx.stroke(); }
    for (let i = 0; i < 4; i++) { const a = -Math.sin(lt * 5 + i * 1.4) * 0.35; ctx.save(); ctx.translate(patas[i], -46); ctx.rotate(a); forma(() => ctx.roundRect(-18, 0, 36, 52, 15), c('cuerpo'), piel, 3);
      ctx.strokeStyle = io ? '#5A4E40' : c('acento'); ctx.lineWidth = 4; ctx.lineCap = 'round'; for (const dx of [-10, 0, 10]) { ctx.beginPath(); ctx.moveTo(dx, 50); ctx.lineTo(dx + 4, 64); ctx.stroke(); } ctx.restore(); }   // garritas (acento)
    forma(elipse(196, -96, 22, 18), io ? c('oscuro') : TINTA, piel, 3); ctx.fillStyle = io ? '#5A4E40' : c('acento'); ctx.beginPath(); ctx.arc(212, -96, 7, 0, TAU); ctx.fill();   // boca en tubo
    ojo(160, -126, 8, piel, { blink: parpadeo(lt, 7) });
  });
  cerrarBloque(B);
}
// =============================================================================================
// CAMARÓN MANTIS — cuerpo segmentado, ojos en pedúnculo, mazas que golpean — o: { x, y (suelo), s, piel, dir, golpe 0..1 }
// =============================================================================================
export function camaronMantis(lt, o = {}) {
  const { piel = 'stick', golpe = 0 } = o, B = bloque('animal.camaron-mantis', o), c = (p) => col('camaron-mantis', p, piel), io = piel === 'insideOut';
  base(o, () => {
    ctx.translate(0, Math.sin(lt * 2) * 3);
    const pata = io ? '#F07A2A' : TINTA;
    ctx.strokeStyle = pata; ctx.lineWidth = 7; ctx.lineCap = 'round'; for (let i = 0; i < 6; i++) { const xx = -150 + i * 42; ctx.beginPath(); ctx.moveTo(xx, -48); ctx.lineTo(xx - 4 + Math.sin(lt * 8 + i) * 7, -8); ctx.stroke(); }   // patitas nadadoras
    forma(() => { ctx.moveTo(-250, -80); ctx.lineTo(-330, -140); ctx.quadraticCurveTo(-345, -80, -330, -22); ctx.closePath(); }, io ? '#4FD1E8' : c('acento'), piel, 4);   // abanico de la cola
    for (let i = 0; i < 6; i++) { const xx = -250 + i * 50, h = 64 + Math.sin(i / 5 * Math.PI) * 18;                                                      // placas del abdomen
      forma(() => ctx.roundRect(xx, -86 - h / 2 + 6, 58, h, 18), io ? (i % 2 ? c('cuerpo') : tono(c('cuerpo'), 0.14)) : (i % 2 ? TINTA : '#24242C'), piel, 5); }
    forma(() => ctx.roundRect(50, -140, 120, 100, 34), io ? tono(c('cuerpo'), -0.1) : TINTA, piel, 6);                                                 // caparazón
    ctx.strokeStyle = io ? '#F07A2A' : TINTA; ctx.lineWidth = 4; for (const k of [0, 1]) { ctx.beginPath(); ctx.moveTo(160, -120); ctx.quadraticCurveTo(230, -200 - k * 20, 290 + k * 20, -170 - k * 30); ctx.stroke(); }   // antenas
    forma(() => ctx.ellipse(190, -118, 26, 12, -0.5, 0, TAU), io ? '#E57A8A' : c('acento'), piel, 2);                                                 // escama antenal
    // maza: plegada (0) → golpe (1), el rasgo de la especie
    const k = clamp(golpe), a1 = lerp(-0.2, -1.5, k), L = lerp(50, 120, k);
    ctx.save(); ctx.translate(150, -60); ctx.rotate(-a1); ctx.strokeStyle = io ? c('extra') : c('acento'); ctx.lineWidth = 18; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -50); ctx.lineTo(L * 0.45, -50 - L * 0.3); ctx.stroke();
    ctx.fillStyle = io ? c('extra') : c('acento'); ctx.beginPath(); ctx.arc(L * 0.45, -50 - L * 0.3, 17, 0, TAU); ctx.fill(); ctx.restore();
    if (k > 0.6) { ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 4; for (let i = 0; i < 5; i++) { const a = -0.6 + i * 0.3; ctx.beginPath(); ctx.moveTo(290 + Math.cos(a) * 20, -100 + Math.sin(a) * 20); ctx.lineTo(290 + Math.cos(a) * 50, -100 + Math.sin(a) * 50); ctx.stroke(); } }
    // ojos en pedúnculo (Inside Out: de colores — ven más colores que nosotros)
    for (const [ex, ey] of [[140, -190], [165, -182]]) { ctx.strokeStyle = io ? tono(c('cuerpo'), -0.25) : TINTA; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(140, -135); ctx.lineTo(ex, ey); ctx.stroke();
      if (io) { const gr = ctx.createLinearGradient(ex - 14, ey, ex + 14, ey); gr.addColorStop(0, '#E57A8A'); gr.addColorStop(0.5, '#FFD43B'); gr.addColorStop(1, '#4FD1E8'); ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(ex, ey, 14, 18, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#111111'; ctx.fillRect(ex - 12, ey - 2, 24, 4); }
      else ojo(ex, ey, 10, piel, { blink: 0 }); }
  });
  cerrarBloque(B);
}
// =============================================================================================
// FÓSIL DE DINOSAURIO en la roca (huesos color hueso en las dos pieles: es un objeto, no un animal vivo) — o: { x, y (centro), s, piel, brillo 0..1 }
// =============================================================================================
function fosilSprite(piel) {
  const io = piel === 'insideOut', hueso = io ? '#F4F1EA' : '#FFF6DE', roca = io ? '#C9B496' : '#3E3446', rocaOsc = io ? '#A8946F' : '#2E2836';
  return sprite('an-fosil-' + piel, 620, 380, (g) => {
    g.translate(310, 190);
    g.fillStyle = roca; g.beginPath(); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, r = 1 + (rnd(i * 2.7) - 0.5) * 0.12; g.lineTo(Math.cos(a) * 290 * r, Math.sin(a) * 170 * r); } g.closePath(); g.fill();
    g.fillStyle = rocaOsc; for (let i = 0; i < 18; i++) { g.beginPath(); g.ellipse((rnd(i) - 0.5) * 480, (rnd(i * 3) - 0.5) * 260, 10 + rnd(i * 5) * 16, 6 + rnd(i * 7) * 8, rnd(i), 0, TAU); g.fill(); }
    g.strokeStyle = hueso; g.fillStyle = hueso; g.lineCap = 'round'; g.lineJoin = 'round';
    g.lineWidth = 12; g.beginPath(); g.moveTo(-230, 20); g.quadraticCurveTo(-120, -50, 0, -40); g.quadraticCurveTo(90, -34, 150, -70); g.stroke();   // columna y cola
    for (let i = 0; i < 16; i++) { const u = i / 15, x = lerp(-220, 140, u), y = -30 - Math.sin(u * Math.PI) * 30 + (u < 0.4 ? (0.4 - u) * 100 : 0); g.beginPath(); g.arc(x, y, 9 - u * 2, 0, TAU); g.fill(); }   // vértebras
    g.lineWidth = 7; for (let i = 0; i < 6; i++) { const x = -30 + i * 22; g.beginPath(); g.moveTo(x, -38); g.quadraticCurveTo(x + 14, 10, x + 4, 50); g.stroke(); }   // costillas
    g.lineWidth = 12; g.beginPath(); g.moveTo(80, -40); g.lineTo(60, 40); g.lineTo(90, 110); g.moveTo(-60, -40); g.lineTo(-80, 40); g.lineTo(-50, 110); g.stroke();   // patas
    g.beginPath(); g.moveTo(150, -70); g.lineTo(200, -110); g.lineTo(260, -96); g.lineTo(250, -66); g.lineTo(196, -60); g.closePath(); g.fill();   // cráneo
    g.fillStyle = roca; g.beginPath(); g.arc(214, -88, 9, 0, TAU); g.fill(); g.strokeStyle = roca; g.lineWidth = 3; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(205 + i * 9, -66); g.lineTo(207 + i * 9, -74); g.stroke(); }
  });
}
export function fosil(lt, o = {}) {
  const { x = 540, y = 800, s = 1, piel = 'stick', brillo = 0.6 } = o, B = bloque('animal.dinosaurio-fosil', o);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.drawImage(fosilSprite(piel), -310, -190);
  const gl = (lt * 0.5) % 1; ctx.fillStyle = `rgba(255,255,255,${0.5 * brillo * Math.sin(gl * Math.PI)})`; ctx.save(); ctx.translate(-260 + gl * 520, 0); ctx.rotate(0.3); ctx.fillRect(-10, -160, 20, 320); ctx.restore();   // reflejo que barre
  ctx.restore(); cerrarBloque(B);
}

// =============================================================================================
// FONDOS de los animales (sprite pintado una vez + pocas cosas por cuadro)
// =============================================================================================
const FW = W + 600, FH = H + 600;
function fondoSprite(clave, piel, pintar) { return sprite(`an-fondo-${clave}-${piel}`, FW, FH, (g) => { g.translate(300, 300); pintar(g, piel === 'insideOut'); }); }
const grad = (g, a, b, y0 = -300, y1 = 1620) => { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, a); gr.addColorStop(1, b); return gr; };
/** AGUA (el mar del video 1: azul verdoso oscuro, haces de luz, algas y burbujas) — mundo oscuro en las dos pieles */
export function fondoAgua(lt, o = {}) {
  const { piel = 'stick' } = o, io = piel === 'insideOut';
  ctx.drawImage(fondoSprite('agua', piel, (g, io) => {
    g.fillStyle = grad(g, io ? '#1F5A6A' : '#14304A', io ? '#0E2E3C' : '#0B1A2E'); g.fillRect(-300, -300, FW, FH);
    g.fillStyle = io ? 'rgba(191,227,255,0.07)' : 'rgba(159,211,236,0.05)'; for (const [x, w] of [[200, 160], [560, 110], [860, 140]]) { g.beginPath(); g.moveTo(x, -300); g.lineTo(x + w, -300); g.lineTo(x + w * 2.2, 1700); g.lineTo(x - w * 0.6, 1700); g.closePath(); g.fill(); }
    g.fillStyle = io ? '#2A3C46' : '#101A28'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(rnd(i * 3.1) * 1200 - 60, 1500 + rnd(i) * 140, 140 + rnd(i * 5) * 120, 90, 0, 0, TAU); g.fill(); }   // rocas del fondo
  }), -300, -300);
  ctx.strokeStyle = io ? '#2F7A4A' : '#1F4A3A'; ctx.lineCap = 'round';                                                    // algas que se mecen
  for (let i = 0; i < 14; i++) { const x = 30 + i * 78 + rnd(i) * 30, h = 160 + rnd(i * 2) * 200; ctx.lineWidth = 7 + rnd(i * 3) * 5; ctx.beginPath(); ctx.moveTo(x, 1640); ctx.quadraticCurveTo(x + Math.sin(lt * 1.2 + i) * 30, 1640 - h * 0.5, x + Math.sin(lt * 1.2 + i + 1) * 40, 1640 - h); ctx.stroke(); }
  ctx.strokeStyle = io ? 'rgba(191,227,255,0.55)' : 'rgba(255,246,222,0.4)'; ctx.lineWidth = 3;                              // burbujas
  for (let i = 0; i < 16; i++) { const ph = (lt * (0.08 + rnd(i) * 0.06) + rnd(i * 5)) % 1, x = rnd(i * 7.7) * W + Math.sin(lt * 2 + i) * 10, y = H + 100 - ph * (H + 300); ctx.beginPath(); ctx.arc(x, y, 6 + rnd(i * 3) * 12, 0, TAU); ctx.stroke(); }
}
/** LABORATORIO (el del video 1: claro, gris, tubos de colores en el piso) — insideOut claro; stick de noche */
export function fondoLaboratorio(lt, o = {}) {
  const { piel = 'stick' } = o;
  ctx.drawImage(fondoSprite('lab', piel, (g, io) => {
    g.fillStyle = grad(g, io ? '#F2F4F6' : '#1D2840', io ? '#DCE1E6' : '#141C30'); g.fillRect(-300, -300, FW, FH);
    g.fillStyle = io ? 'rgba(255,255,255,0.5)' : 'rgba(255,246,222,0.06)'; g.beginPath(); g.moveTo(380, -300); g.lineTo(700, -300); g.lineTo(820, 1260); g.lineTo(260, 1260); g.closePath(); g.fill();
    g.fillStyle = io ? '#C9D0D8' : '#24365A'; g.fillRect(-300, 1260, FW, 700); g.fillStyle = io ? '#B5BDC7' : '#1B2A44'; g.fillRect(-300, 1260, FW, 14);
    const tubos = ['#F29AA7', '#9FE3EE', '#FFE07A', '#A8DDA0', '#C4A8E8'];
    tubos.forEach((cc, i) => { const x = 110 + i * 205; g.fillStyle = io ? 'rgba(255,255,255,0.75)' : 'rgba(255,246,222,0.25)'; g.beginPath(); g.roundRect(x - 34, 1340, 68, 150, 16); g.fill(); g.fillStyle = cc; g.beginPath(); g.roundRect(x - 26, 1410, 52, 72, 12); g.fill(); });
  }), -300, -300);
}
/** CAMPO (cielo, colinas y flores) — insideOut de día claro; stick de noche */
export function fondoCampo(lt, o = {}) {
  const { piel = 'stick' } = o;
  ctx.drawImage(fondoSprite('campo', piel, (g, io) => {
    g.fillStyle = grad(g, io ? '#8FC6E8' : '#14213D', io ? '#DDF0F8' : '#1D3557', -300, 1100); g.fillRect(-300, -300, FW, FH);
    if (!io) for (let i = 0; i < 40; i++) { g.globalAlpha = 0.4 + rnd(i) * 0.5; g.fillStyle = '#FFF6DE'; g.beginPath(); g.arc(rnd(i * 4.4) * W, rnd(i * 2.2) * 800, 2 + rnd(i * 3) * 2.5, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
    for (const [y0, cc] of [[980, io ? '#9CCB7A' : '#1F3A34'], [1120, io ? '#7FB85E' : '#1A302A']]) { g.fillStyle = cc; g.beginPath(); g.moveTo(-300, 1700); for (let x = -300; x <= W + 300; x += 60) g.lineTo(x, y0 - 70 * Math.sin(x * 0.004 + y0)); g.lineTo(W + 300, 1700); g.closePath(); g.fill(); }
    for (let i = 0; i < 26; i++) { const x = rnd(i * 6.1) * W, y = 1200 + rnd(i * 2.9) * 380; g.strokeStyle = io ? '#5BAE6A' : '#2A4A3A'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 30); g.stroke(); g.fillStyle = ['#F29AA7', '#FFE07A', '#FFFFFF', '#C4A8E8'][i % 4]; g.globalAlpha = io ? 1 : 0.55; for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; g.beginPath(); g.arc(x + Math.cos(a) * 8, y - 30 + Math.sin(a) * 8, 6, 0, TAU); g.fill(); } g.globalAlpha = 1; }
  }), -300, -300);
}
/** MADRIGUERA (corte bajo tierra con túnel y cámaras) — oscuro en las dos pieles (es bajo tierra) */
export function fondoMadriguera(lt, o = {}) {
  const { piel = 'stick' } = o;
  ctx.drawImage(fondoSprite('madriguera', piel, (g, io) => {
    g.fillStyle = grad(g, io ? '#5A3A2A' : '#2A1E1A', io ? '#3E281E' : '#1C1412'); g.fillRect(-300, -300, FW, FH);
    g.fillStyle = io ? '#7FB85E' : '#1F3A34'; g.fillRect(-300, -300, FW, 420); g.fillStyle = io ? '#BFE3F2' : '#14213D'; g.fillRect(-300, -300, FW, 360);   // cielo y pasto arriba
    g.fillStyle = io ? 'rgba(255,220,180,0.10)' : 'rgba(255,246,222,0.05)'; for (let i = 0; i < 60; i++) { g.beginPath(); g.ellipse(rnd(i * 2.3) * FW - 300, 160 + rnd(i * 3.1) * 1700, 8 + rnd(i) * 22, 5 + rnd(i * 5) * 10, rnd(i * 7), 0, TAU); g.fill(); }   // piedritas
    g.strokeStyle = io ? 'rgba(200,150,100,0.35)' : 'rgba(120,90,70,0.35)'; g.lineWidth = 5; for (let i = 0; i < 9; i++) { const x = rnd(i * 9.1) * W; g.beginPath(); g.moveTo(x, 120); g.bezierCurveTo(x + 30, 300, x - 40, 420, x + 10, 560); g.stroke(); }   // raíces
    g.fillStyle = io ? '#8A5E44' : '#4E3A30'; g.beginPath(); g.moveTo(-300, 980); g.bezierCurveTo(200, 920, 600, 1060, 1380, 960); g.lineTo(1380, 1250); g.bezierCurveTo(600, 1330, 200, 1200, -300, 1250); g.closePath(); g.fill();   // túnel
    g.beginPath(); g.ellipse(860, 760, 180, 120, 0, 0, TAU); g.fill(); g.fillRect(760, 780, 120, 240);                                                     // cámara
    g.fillStyle = io ? '#A87A5A' : '#4A362E'; g.fillRect(-300, 1236, FW, 14);
  }), -300, -300);
}
/** NIEVE (tundra con copos) — insideOut de día claro; stick de noche */
export function fondoNieve(lt, o = {}) {
  const { piel = 'stick' } = o, io = piel === 'insideOut';
  ctx.drawImage(fondoSprite('nieve', piel, (g, io) => {
    g.fillStyle = grad(g, io ? '#BFD8EE' : '#14213D', io ? '#EEF5FA' : '#22345A', -300, 1100); g.fillRect(-300, -300, FW, FH);
    if (!io) for (let i = 0; i < 40; i++) { g.globalAlpha = 0.4 + rnd(i) * 0.5; g.fillStyle = '#FFF6DE'; g.beginPath(); g.arc(rnd(i * 4.4) * W, rnd(i * 2.2) * 800, 2 + rnd(i * 3) * 2.5, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
    for (const [y0, cc] of [[960, io ? '#DCE8F2' : '#2E4266'], [1120, io ? '#F6FAFD' : '#3A4E74']]) { g.fillStyle = cc; g.beginPath(); g.moveTo(-300, 1700); for (let x = -300; x <= W + 300; x += 60) g.lineTo(x, y0 - 60 * Math.sin(x * 0.003 + y0)); g.lineTo(W + 300, 1700); g.closePath(); g.fill(); }
    g.fillStyle = io ? '#5C7A68' : '#1C2E2A'; for (const x of [80, 180, 960]) { g.beginPath(); g.moveTo(x, 880); g.lineTo(x - 50, 1040); g.lineTo(x + 50, 1040); g.closePath(); g.fill(); g.beginPath(); g.moveTo(x, 820); g.lineTo(x - 36, 940); g.lineTo(x + 36, 940); g.closePath(); g.fill(); }
  }), -300, -300);
  ctx.fillStyle = io ? 'rgba(255,255,255,0.9)' : 'rgba(255,246,222,0.7)';                                                    // copos
  for (let i = 0; i < 30; i++) { const ph = (lt * (0.06 + rnd(i) * 0.05) + rnd(i * 3)) % 1, x = rnd(i * 5.5) * W + Math.sin(lt + i) * 20, y = -40 + ph * (H + 80); ctx.beginPath(); ctx.arc(x, y, 3 + rnd(i * 2) * 4, 0, TAU); ctx.fill(); }
}

// =============================================================================================
// FLECHAS de flujo (aire, agua, sangre…) que avanzan por una curva — o: { x0, y0, x1, y1, curva (px), n, color, piel, ancho }
// =============================================================================================
export function flechas(lt, o = {}) {
  const { x0 = 200, y0 = 900, x1 = 880, y1 = 900, curva = -120, n = 4, piel = 'stick', ancho = 1 } = o, B = bloque('efecto.flechas', o);
  const color = o.color || (piel === 'insideOut' ? '#4FD1E8' : '#FFF6DE'), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 + curva;
  const en = (u) => [(1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * cx + u * u * x1, (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * cy + u * u * y1];
  ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.setLineDash([18 * ancho, 22 * ancho]); ctx.lineDashOffset = -lt * 120; ctx.globalAlpha = 0.5; ctx.lineWidth = 6 * ancho;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
  for (let i = 0; i < n; i++) { const u = (lt * 0.35 + i / n) % 1, [x, y] = en(u), [x2, y2] = en(Math.min(1, u + 0.01)), a = Math.atan2(y2 - y, x2 - x), k = 22 * ancho;
    ctx.globalAlpha = Math.sin(u * Math.PI); ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(-k * 0.7, -k * 0.75); ctx.lineTo(-k * 0.3, 0); ctx.lineTo(-k * 0.7, k * 0.75); ctx.closePath(); ctx.fill(); ctx.restore(); }
  ctx.restore(); cerrarBloque(B);
}
// =============================================================================================
// CÁMARA DE LABORATORIO (caja de vidrio sellada con manómetro y tubo) — o: { x, y (piso), s, piel, nivel 0..1 (aguja del manómetro) }
// =============================================================================================
function camaraSprite(piel) {
  const io = piel === 'insideOut', metal = io ? '#5A6782' : '#3B4A63', vidrio = io ? 'rgba(191,227,255,0.22)' : 'rgba(159,211,236,0.14)', filo = io ? 'rgba(255,255,255,0.8)' : 'rgba(255,246,222,0.6)';
  return sprite('an-camara-' + piel, 620, 520, (g) => {
    g.translate(310, 500);
    g.fillStyle = metal; g.beginPath(); g.roundRect(-290, -40, 580, 40, 10); g.fill(); g.beginPath(); g.roundRect(-290, -420, 580, 30, 10); g.fill();
    g.fillStyle = vidrio; g.fillRect(-280, -392, 560, 352); g.strokeStyle = filo; g.lineWidth = 5; g.strokeRect(-280, -392, 560, 352);
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.moveTo(-250, -380); g.lineTo(-200, -380); g.lineTo(-260, -60); g.lineTo(-280, -60); g.closePath(); g.fill();
    g.strokeStyle = metal; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.moveTo(280, -300); g.lineTo(300, -300); g.quadraticCurveTo(310, -460, 200, -470); g.stroke();   // tubo
    g.fillStyle = metal; g.beginPath(); g.arc(180, -470, 34, 0, TAU); g.fill(); g.fillStyle = io ? '#F4F1EA' : '#FFF6DE'; g.beginPath(); g.arc(180, -470, 26, 0, TAU); g.fill();   // manómetro
  });
}
export function camaraLab(lt, o = {}) {
  const { x = 540, y = 1240, s = 1, piel = 'stick', nivel = 0.5 } = o, B = bloque('prop.camara-lab', o);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.drawImage(camaraSprite(piel), -310, -500);
  const a = Math.PI * (0.8 + 1.4 * clamp(nivel)) + Math.sin(lt * 9) * 0.02; ctx.strokeStyle = '#E2574C'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(180, -470); ctx.lineTo(180 + Math.cos(a) * 20, -470 + Math.sin(a) * 20); ctx.stroke();
  ctx.restore(); cerrarBloque(B);
}

/** registro de la fase 4: id → función (hoja, contrato y medidor de CPU) */
export const PIEZAS_ANIMALES = {
  'animal.ajolote': ajolote, 'animal.raton': raton, 'animal.rata-topo': (lt, o) => rataTopo(lt, { cava: 0.6, ...o }), 'animal.pulpo': (lt, o) => pulpo(lt, { nada: 0.6, ...o }),
  'animal.pez': pez, 'animal.abeja': abeja, 'animal.reno': reno, 'animal.tardigrado': tardigrado, 'animal.camaron-mantis': (lt, o) => camaronMantis(lt, { golpe: (lt % 1.5) < 0.2 ? 1 : 0, ...o }),
  'animal.dinosaurio-fosil': fosil, 'efecto.flechas': (lt, o) => flechas(lt, { ...o, x0: (o.x || 540) - 320, x1: (o.x || 540) + 320, y0: o.y || 900, y1: o.y || 900 }), 'prop.camara-lab': (lt, o) => camaraLab(lt, { nivel: 0.5 + 0.4 * Math.sin(lt), ...o }),
};
export const FONDOS_ANIMALES = { 'fondo.agua': fondoAgua, 'fondo.laboratorio': fondoLaboratorio, 'fondo.campo': fondoCampo, 'planeta.madriguera': fondoMadriguera, 'planeta.nieve': fondoNieve };
/** dónde vive cada animal (fondo por defecto en su escena de muestra) */
export const HABITAT = { 'animal.ajolote': 'fondo.agua', 'animal.raton': 'fondo.laboratorio', 'animal.rata-topo': 'planeta.madriguera', 'animal.pulpo': 'fondo.agua', 'animal.pez': 'fondo.agua',
  'animal.abeja': 'fondo.campo', 'animal.reno': 'planeta.nieve', 'animal.tardigrado': 'fondo.agua', 'animal.camaron-mantis': 'fondo.agua', 'animal.dinosaurio-fosil': 'planeta.madriguera',
  'efecto.flechas': 'planeta.madriguera', 'prop.camara-lab': 'fondo.laboratorio' };
void H;
