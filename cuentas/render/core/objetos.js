// objetos.js — PIEZAS PEDIDAS POR EL PLAN (anti-hueco antes de necesitarlas): huevo · reloj de arena · cristales de hielo ·
// arcoíris · fondo río. Las pidió `cobertura.py --plan` para los episodios 3, 5, 6 y 7 de la serie; se construyen en sombra con el
// mismo método aprobado (vol() por piel, liviano en CPU) y esperan el OK de Pablo a su hoja. Si el OK no llega a tiempo, ese video
// sale con FALLBACK BONITO: nunca se descarta el tema ni se improvisa.
import { ctx, W, H, TAU, clamp, lerp, rnd } from './lib.js';
import { sprite } from './figura.js';
import { abrirBloque, cerrarBloque } from './identidad.js';
import { vol, circ, rrp, tono } from './espacio.js';

const bloque = (id, o) => abrirBloque(o.protagonista ? 'pieza' : 'prop', { id, estilo: o.piel || 'stick' });
const io_ = (piel) => piel === 'insideOut';

// HUEVO (con eclosión) — o: { x, y (centro), s, piel, eclosiona 0..1 }
const huevoPath = (g) => { g.moveTo(0, -150); g.bezierCurveTo(95, -150, 120, 10, 110, 50); g.bezierCurveTo(95, 130, -95, 130, -110, 50); g.bezierCurveTo(-120, 10, -95, -150, 0, -150); g.closePath(); };
function huevoSprite(piel) {
  return sprite('ob-huevo-' + piel, 300, 340, (g) => { g.translate(150, 180); vol(g, piel, huevoPath, io_(piel) ? '#F4ECDC' : '#FFF6DE', { d: 14, brillo: [-40, -90, 18], deco: (g) => { g.fillStyle = io_(piel) ? '#D9C9A8' : '#E3D3B0'; for (let i = 0; i < 12; i++) { g.beginPath(); g.ellipse((rnd(i) - 0.5) * 160, (rnd(i * 3) - 0.5) * 220, 5 + rnd(i * 5) * 7, 4 + rnd(i * 7) * 4, rnd(i), 0, TAU); g.fill(); } } }); });
}
export function huevo(lt, o = {}) {
  const { x = 540, y = 800, s = 1, piel = 'stick', eclosiona = 0 } = o, B = bloque('objeto.huevo', o), k = clamp(eclosiona);
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(lt * (4 + k * 14)) * (0.03 + k * 0.08)); ctx.scale(s, s); ctx.drawImage(huevoSprite(piel), -150, -180);
  if (k > 0) { ctx.strokeStyle = io_(piel) ? '#6B4A2A' : '#1C1C22'; ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.beginPath(); const n = Math.ceil(8 * k); ctx.moveTo(-100, -20); for (let i = 1; i <= n; i++) ctx.lineTo(-100 + i * 25, -20 + (i % 2 ? -22 : 18)); ctx.stroke(); }
  ctx.restore(); cerrarBloque(B);
}
// RELOJ DE ARENA (la arena baja) — o: { x, y (centro), s, piel, avance 0..1 (cuánta arena cayó; por defecto ciclo de 6 s) }
export function relojArena(lt, o = {}) {
  const { x = 540, y = 800, s = 1, piel = 'stick' } = o, B = bloque('objeto.reloj-arena', o), io = io_(piel), a = o.avance ?? ((lt / 6) % 1);
  const madera = io ? '#A8744C' : '#9C6B48', arena = io ? '#F2C96B' : '#F2B23E', vidrio = io ? 'rgba(191,227,255,0.35)' : 'rgba(159,211,236,0.22)';
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const bulbo = (sg) => { ctx.beginPath(); ctx.moveTo(-100, sg * 190); ctx.bezierCurveTo(-100, sg * 90, -14, sg * 40, -12, 0); ctx.lineTo(12, 0); ctx.bezierCurveTo(14, sg * 40, 100, sg * 90, 100, sg * 190); ctx.closePath(); };
  ctx.fillStyle = vidrio; bulbo(-1); ctx.fill(); bulbo(1); ctx.fill();
  ctx.save(); bulbo(-1); ctx.clip(); ctx.fillStyle = arena; const top = lerp(-60, -2, a); ctx.fillRect(-110, top, 220, -top); ctx.restore();          // arriba se vacía
  ctx.save(); bulbo(1); ctx.clip(); ctx.fillStyle = arena; const alto = 150 * a; ctx.beginPath(); ctx.moveTo(-110, 190); ctx.lineTo(-110, 190 - alto * 0.6); ctx.quadraticCurveTo(0, 190 - alto * 1.4, 110, 190 - alto * 0.6); ctx.lineTo(110, 190); ctx.closePath(); ctx.fill(); ctx.restore();   // abajo se llena (montoncito)
  if (a < 0.98) { ctx.fillStyle = arena; ctx.fillRect(-3, 0, 6, 190 - 150 * a * 1.2); }                                              // el hilo que cae
  ctx.strokeStyle = io ? 'rgba(255,255,255,0.8)' : 'rgba(255,246,222,0.6)'; ctx.lineWidth = 4; bulbo(-1); ctx.stroke(); bulbo(1); ctx.stroke();
  ctx.fillStyle = madera; for (const sy of [-1, 1]) { ctx.beginPath(); ctx.roundRect(-130, sy * 190 - (sy < 0 ? 26 : 0), 260, 26, 8); ctx.fill(); } ctx.fillRect(-122, -170, 14, 340); ctx.fillRect(108, -170, 14, 340);
  ctx.restore(); cerrarBloque(B);
}
// CRISTALES DE HIELO (crecen y brillan) — o: { x, y, r, piel, crece 0..1 }
export function cristalesHielo(lt, o = {}) {
  const { x = 540, y = 800, r = 220, piel = 'stick' } = o, B = bloque('efecto.cristales-hielo', o), k = o.crece ?? (0.8 + 0.2 * Math.sin(lt * 1.5)), io = io_(piel);   // por defecto ya crecido: el frame 0 tiene que mostrarlo
  ctx.save(); ctx.translate(x, y); ctx.rotate(lt * 0.05); ctx.strokeStyle = io ? '#BFE3FF' : '#9FD3EC'; ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) { ctx.save(); ctx.rotate(i / 6 * TAU); const L = r * k; ctx.lineWidth = 20; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -L); ctx.stroke(); ctx.lineWidth = 6;
    for (let j = 1; j <= 3; j++) { const yy = -L * j / 4, b = L * (0.32 - j * 0.06); ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(-b, yy - b); ctx.moveTo(0, yy); ctx.lineTo(b, yy - b); ctx.stroke(); } ctx.restore(); }
  ctx.fillStyle = io ? '#FFFFFF' : '#FFF6DE'; ctx.beginPath(); ctx.arc(0, 0, 18, 0, TAU); ctx.fill();
  const gl = (Math.sin(lt * 3) + 1) / 2; ctx.globalAlpha = gl; ctx.beginPath(); ctx.arc(r * k * 0.5, -r * k * 0.5, 8, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
  ctx.restore(); cerrarBloque(B);
}
// ARCOÍRIS / ESPECTRO (aparece barriendo) — o: { x, y (centro del arco), r, piel, aparece 0..1, bandas (7 humano; 12 = más colores) }
export function arcoiris(lt, o = {}) {
  const { x = 540, y = 1000, r = 380, piel = 'stick', bandas = 7 } = o, B = bloque('efecto.arcoiris', o), ap = o.aparece ?? 1;   // en escena se anima con o.aparece; por defecto entero (frame 0)
  const cols = io_(piel) ? ['#D62839', '#F07A2A', '#FFD43B', '#5BAE6A', '#4FD1E8', '#3A7BD5', '#9B6BD8'] : ['#E2574C', '#F2994A', '#F2B23E', '#6DB36A', '#9FD3EC', '#3F7FB5', '#8E6BB8'];
  ctx.save(); ctx.translate(x, y); const w = r * 0.5 / bandas;
  for (let i = 0; i < bandas; i++) { const t = bandas === 7 ? i : i * 6 / (bandas - 1), c0 = cols[Math.floor(t)], c1 = cols[Math.min(6, Math.ceil(t))]; ctx.strokeStyle = t % 1 ? c1 : c0; ctx.lineWidth = w + 1; ctx.beginPath(); ctx.arc(0, 0, r - i * w, Math.PI, Math.PI + Math.PI * ap); ctx.stroke(); }
  ctx.restore(); cerrarBloque(B);
}
// FONDO RÍO (orillas con pasto y agua que corre) — stick noche (oscuro) · insideOut día (claro)
const FW = W + 600, FH = H + 600;
function rioSprite(piel) {
  const io = io_(piel);
  return sprite('ob-rio-' + piel, FW, FH, (g) => {
    g.translate(300, 300);
    const gr = g.createLinearGradient(0, -300, 0, 1000); gr.addColorStop(0, io ? '#9FD0EC' : '#14213D'); gr.addColorStop(1, io ? '#E4F3FA' : '#1D3557'); g.fillStyle = gr; g.fillRect(-300, -300, FW, FH);
    if (!io) for (let i = 0; i < 40; i++) { g.globalAlpha = 0.4 + rnd(i) * 0.5; g.fillStyle = '#FFF6DE'; g.beginPath(); g.arc(rnd(i * 4.4) * W, rnd(i * 2.2) * 760, 2 + rnd(i * 3) * 2.5, 0, TAU); g.fill(); } g.globalAlpha = 1;
    g.fillStyle = io ? '#7FB85E' : '#1A302A'; g.fillRect(-300, 900, FW, 1100);
    g.fillStyle = io ? '#4E8CC8' : '#16305A'; g.beginPath(); g.moveTo(-300, 1120); g.bezierCurveTo(300, 1060, 700, 1180, 1380, 1100); g.lineTo(1380, 1500); g.bezierCurveTo(700, 1560, 300, 1440, -300, 1520); g.closePath(); g.fill();
    g.fillStyle = io ? '#5E9E4E' : '#14262A'; for (let i = 0; i < 30; i++) { const x = rnd(i * 5.1) * W, y = i % 2 ? 1060 - rnd(i) * 80 : 1540 + rnd(i) * 200; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 8, y - 40); g.lineTo(x + 8, y - 36); g.closePath(); g.fill(); }
  });
}
export function fondoRio(lt, o = {}) {
  const { piel = 'stick' } = o; ctx.drawImage(rioSprite(piel), -300, -300);
  ctx.strokeStyle = io_(piel) ? 'rgba(255,255,255,0.6)' : 'rgba(255,246,222,0.3)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (let i = 0; i < 14; i++) { const ph = (lt * 0.15 + rnd(i * 2)) % 1, x = -100 + ph * (W + 200), y = 1160 + rnd(i * 3) * 320; ctx.globalAlpha = Math.sin(ph * Math.PI); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 60, y - 4); ctx.stroke(); }
  ctx.globalAlpha = 1;
}
export const PIEZAS_OBJETOS = { 'objeto.huevo': (lt, o) => huevo(lt, { eclosiona: Math.max(0, (lt % 3) - 1.5) / 1.5, ...o }), 'objeto.reloj-arena': relojArena, 'efecto.cristales-hielo': cristalesHielo, 'efecto.arcoiris': arcoiris };
export const FONDOS_OBJETOS = { 'fondo.rio': fondoRio };
void H; void circ; void rrp; void tono;
