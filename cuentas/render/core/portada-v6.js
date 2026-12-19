// portada-v6.js (tanda 6d) — título corto y firma «bombillo-ojo dorado» de la portada del motor v6. Solo lo usa portada.mjs (un fotograma fuera del render: no cuesta presupuesto).
// Todo en coordenadas del lienzo 1080×1920. El recorte 3:4 que enseña la cuadrícula es y 240–1680; el título vive en su tercio superior (240–720) y la firma abajo en el centro.
export const TITULO_MAX = { palabras: 5, chars: 28 };
export const CROP = { y0: 240, y1: 1680 };
export const FIRMA = { cx: 540, cy: 1528, r: 110 };         // misma en todos los videos; caja 220×220 → y 1418–1638 (margen 42 al borde del 3:4). 6e: de r 75 a 110 para que el ojo se distinga a 120×160 (el ojo mide ≈ 11 px)
export const ZONA_TITULO = { y0: 270, y1: 720, maxW: 860 }; // tercio superior del 3:4
export const TAM_MIN = 100;                                 // alto de fuente mínimo: a 120×160 de miniatura (÷ 9) deja ≥ 8 px de letra
const INK = '#1C1C22', ORO = '#F6C945';
const STOP = new Set('de la el los las un una unos unas y o a en con por para que se su sus al del lo es son fue ser este esta esto estos estas como mas muy pero sin sobre entre cuando donde porque tiene tienen hay'.split(' '));
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ ]/g, ' ').split(/\s+/).filter(Boolean);

/** Reglas del título: ≤ 5 palabras, ≤ 28 caracteres, sin spoiler (ninguna palabra de contenido —≥ 4 letras, no relleno— de la frase del payoff). Devuelve [mensaje]. */
export function validarTitulo(titulo, payoffTexto) {
  const e = [];
  if (!titulo || !titulo.trim()) return ['falta portada_titulo en el guion'];
  const ws = titulo.trim().split(/\s+/);
  if (ws.length > TITULO_MAX.palabras) e.push(`título de ${ws.length} palabras (tope ${TITULO_MAX.palabras})`);
  if (titulo.trim().length > TITULO_MAX.chars) e.push(`título de ${titulo.trim().length} caracteres (tope ${TITULO_MAX.chars})`);
  const pay = new Set(norm(payoffTexto || '').filter((w) => w.length >= 4 && !STOP.has(w)));
  const dup = norm(titulo).filter((w) => pay.has(w)); if (dup.length) e.push(`spoiler: «${[...new Set(dup)].join(', ')}» está en la frase del payoff`);
  return e;
}

/** Firma: bombilla de contorno dorado con un ojo blanco dentro del vidrio. Determinista (sin azar ni reloj). */
export function dibujarFirma(g, { cx, cy, r } = FIRMA) {
  g.save(); g.translate(cx, cy); g.lineJoin = 'round'; g.lineCap = 'round';
  const R = r * 0.74, vy = -r * 0.16;                     // vidrio: círculo + cuello hacia la base
  const vidrio = () => { g.beginPath(); g.arc(0, vy, R, Math.PI * 0.78, Math.PI * 0.22, false); g.lineTo(r * 0.28, r * 0.62); g.lineTo(-r * 0.28, r * 0.62); g.closePath(); };
  vidrio(); g.fillStyle = 'rgba(28,28,34,0.62)'; g.fill();
  g.lineWidth = r * 0.13; g.strokeStyle = ORO; g.stroke();
  for (const y of [0.74, 0.9]) { g.beginPath(); g.moveTo(-r * 0.27, r * y); g.lineTo(r * 0.27, r * y); g.stroke(); }   // rosca de la base
  g.lineWidth = r * 0.07; g.beginPath(); g.moveTo(-r * 0.12, r * 1.0); g.lineTo(r * 0.12, r * 1.0); g.stroke();
  g.beginPath(); g.moveTo(-R * 0.62, vy); g.quadraticCurveTo(0, vy - R * 0.62, R * 0.62, vy); g.quadraticCurveTo(0, vy + R * 0.62, -R * 0.62, vy); g.closePath();   // ojo blanco
  g.fillStyle = '#FFFFFF'; g.fill(); g.lineWidth = r * 0.035; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.arc(0, vy, R * 0.27, 0, Math.PI * 2); g.fillStyle = ORO; g.fill();                       // iris dorado
  g.beginPath(); g.arc(0, vy, R * 0.12, 0, Math.PI * 2); g.fillStyle = INK; g.fill();                       // pupila
  g.beginPath(); g.arc(-R * 0.07, vy - R * 0.08, R * 0.05, 0, Math.PI * 2); g.fillStyle = '#FFFFFF'; g.fill();
  g.restore();
  return { x: cx - r, y: cy - r, w: 2 * r, h: 2 * r };
}

/** Título: blanco con contorno tinta, en 1–2 renglones centrados en la zona superior del 3:4; reduce la fuente hasta que cabe en ZONA_TITULO.maxW. Devuelve {box, size, lines}. */
export function dibujarTitulo(g, titulo, dibujar = true) {
  const ws = titulo.trim().split(/\s+/), partir = (n) => [ws.slice(0, n).join(' '), ws.slice(n).join(' ')].filter(Boolean);
  g.save(); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
  let mejor = null;
  for (const lines of ws.length > 2 ? [[ws.join(' ')], ...Array.from({ length: ws.length - 1 }, (_, i) => partir(i + 1))] : [[ws.join(' ')], ...(ws.length === 2 ? [partir(1)] : [])]) {
    let size = 140; g.font = `900 ${size}px Inter`; const w0 = Math.max(...lines.map((l) => g.measureText(l).width)); size = Math.min(140, Math.floor(size * ZONA_TITULO.maxW / w0));
    if (!mejor || (mejor.lines.length > 1 || mejor.size < 110) && size > mejor.size) mejor = { lines, size };   // un renglón si cabe a ≥ 110 px (ocupa menos alto); si no, el reparto que da la letra más grande
  }
  const { lines, size } = mejor; g.font = `900 ${size}px Inter`; const lh = size * 1.02, h = lh * lines.length, yTop = ZONA_TITULO.y0 + 10, w = Math.max(...lines.map((l) => g.measureText(l).width));
  if (dibujar) lines.forEach((l, i) => { const y = yTop + lh * (i + 0.82); g.lineWidth = size * 0.2; g.strokeStyle = INK; g.strokeText(l, 540, y); g.fillStyle = '#FFFFFF'; g.fillText(l, 540, y); });
  g.restore();
  return { size, lines, box: { x: Math.round(540 - w / 2 - size * 0.1), y: Math.round(yTop), w: Math.round(w + size * 0.2), h: Math.round(h) } };
}
