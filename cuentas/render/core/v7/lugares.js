// lugares.js (tanda 7b.4) — biblioteca de LUGARES del motor v7. lugar(id, {hora, dom, acento}) devuelve un escenario compatible con v6
// (capas con paralaje, luz, vivo, tono) más `clave: {x, y, col}` (la luz clave: de dónde viene y de qué color; sombras y luz de borde de v7 la leen),
// `suelo` (color del piso, para el rebote) y `grade` (pasada de atmósfera). Mínimo 5 capas; la última (d > 1) es de FRENTE, desenfocada y horneada.
// Coordenadas de mundo de v6: el piso está en y = SUELO (1500). Todo es función pura de la cámara y de S.t (ciclos que cierran: S.cic).
import { ctx, TAU, rnd } from '../lib.js';

export const SUELO = 1500;
export const LUGARES = ['bosque', 'pradera', 'cielo', 'estudio', 'fogata', 'interior'];
export const HORAS = ['dia', 'tarde', 'noche', 'amanecer'];

// paletas por hora: cielo [arriba, abajo], bruma, luz clave {x, y, col}, grade [arriba, abajo]
export const HORA = {
  dia:      { cielo: ['#9FC4E8', '#DCEBF5'], bruma: '#DCEBF5', clave: { x: 900, y: 260, col: '#FFF3D6' }, grade: [['#DCE6F2', 0.08], ['#F2E6C8', 0.06]] },
  tarde:    { cielo: ['#E9A36B', '#F6D9A8'], bruma: '#F6D9A8', clave: { x: 980, y: 900, col: '#FFB36B' }, grade: [['#F2C9A0', 0.1], ['#E8B58A', 0.08]] },
  noche:    { cielo: ['#141B3A', '#34437A'], bruma: '#34437A', clave: { x: 800, y: 200, col: '#BFD2FF' }, grade: [['#1B2550', 0.12], ['#2B3A6B', 0.1]] },
  amanecer: { cielo: ['#7F9BD6', '#F4C7A1'], bruma: '#F4C7A1', clave: { x: 120, y: 980, col: '#FFC896' }, grade: [['#C9D3F2', 0.08], ['#F4D4B0', 0.08]] },
};
export const mezcla = (a, b, k) => { const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16), c = (s) => Math.round(((x >> s) & 255) * (1 - k) + ((y >> s) & 255) * k); return '#' + [16, 8, 0].map((s) => c(s).toString(16).padStart(2, '0')).join(''); };
const grad = (y0, y1, a, b, x = -1500, w = 4000) => { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); ctx.fillStyle = g; ctx.fillRect(x, y0, w, y1 - y0); };
const colinas = (c, y0 = 1060, amp = 70) => () => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-1500, SUELO + 700); ctx.lineTo(-1500, y0); for (let x = -1500; x <= 2500; x += 100) ctx.lineTo(x, y0 - amp * Math.sin(x * 0.0021) - amp * 0.55 * Math.sin(x * 0.0057 + 1)); ctx.lineTo(2500, SUELO + 700); ctx.fill(); };
const pino = (x, y, s, c1, c2) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#5A4A44'; ctx.fillRect(-14, -70, 28, 70); for (let i = 0; i < 3; i++) { ctx.fillStyle = i % 2 ? c2 : c1; ctx.beginPath(); ctx.moveTo(0, -330 + i * 70); ctx.lineTo(-110 + i * 14, -110 - (2 - i) * 50); ctx.lineTo(110 - i * 14, -110 - (2 - i) * 50); ctx.closePath(); ctx.fill(); } ctx.restore(); };
const nube = (x, y, r, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x - r * 0.9, y + r * 0.2, r * 0.7, 0, TAU); ctx.arc(x - r * 0.1, y - r * 0.25, r, 0, TAU); ctx.arc(x + r * 0.9, y + r * 0.15, r * 0.75, 0, TAU); ctx.rect(x - r * 1.5, y + r * 0.2, r * 3, r * 0.75); ctx.fill(); };
const piso = (a, b, trazo) => () => { grad(SUELO - 90, SUELO + 900, a, b); ctx.strokeStyle = trazo; ctx.lineWidth = 5; ctx.lineCap = 'round'; for (let i = 0; i < 44; i++) { const x = -300 + i * 61, y = SUELO - 30 + ((i * 97) % 380); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 8, y - 22); ctx.moveTo(x + 10, y); ctx.lineTo(x + 14, y - 18); ctx.stroke(); } };
// capa de FRENTE: d > 1, desenfocada y horneada (borrosa = fuera de foco, separa al sujeto del fondo). Solo los bordes de abajo: nunca tapa el centro de la escena.
const frente = (dibujar) => ({ d: 1.3, caja: [-1500, SUELO + 150, 4000, 760], escala: 0.5, blur: 6, frente: true, dibujar });
const hojasFrente = (c1, c2) => () => { for (let i = 0; i < 9; i++) { const x = (i < 5 ? -300 + i * 150 : 1150 + (i - 5) * 150) + rnd(i) * 40, y = SUELO + 560 + rnd(i + 9) * 120, r = 120 + rnd(i + 3) * 90; ctx.fillStyle = i % 2 ? c1 : c2; ctx.beginPath(); ctx.ellipse(x, y, r * 1.3, r * 0.7, rnd(i + 5) - 0.5, 0, TAU); ctx.fill(); } };

function base(id, o, h, suelo = '#808080') {
  const dom = o.dom ?? mezcla(h.cielo[1], suelo, 0.5), acento = o.acento ?? '#F6C945';
  return { id, vista: 'frontal', tono: { dom, acento, clave: o.hora === 'noche' ? 'oscura' : 'clara' }, clave: { ...h.clave }, grade: h.grade, hora: o.hora ?? 'dia' };
}

const FAB = {
  bosque: (o, h) => ({ ...base('bosque', o, h, '#6E9A58'), suelo: '#6E9A58',
    capas: [
      { d: 0, caja: [-1500, -2000, 4000, 4500], escala: 0.25, dibujar: () => { grad(-2000, SUELO, h.cielo[0], h.cielo[1]); ctx.fillStyle = h.cielo[1]; ctx.fillRect(-1500, SUELO, 4000, 1000); } },
      { d: 0.3, caja: [-1500, 900, 4000, 1350], escala: 0.5, horno: true, bruma: h.bruma, dibujar: colinas(mezcla('#8FA79B', h.bruma, 0.3)) },
      { d: 0.55, caja: [-1500, 900, 4000, 1350], escala: 0.5, bruma: h.bruma, dibujar: () => { ctx.fillStyle = mezcla('#5F8A6F', h.bruma, 0.3); ctx.fillRect(-1500, SUELO - 110, 4000, 800); for (let i = -6; i < 14; i++) pino(i * 190 + ((i * 37) % 60), SUELO - 150 + ((i * 53) % 40), 0.42, '#4E7A63', '#6B9A7A'); } },
      { d: 0.8, caja: [-1500, 700, 4000, 1500], escala: 0.5, horno: true, bruma: h.bruma, dibujar: () => { ctx.fillStyle = '#4A7A5C'; ctx.fillRect(-1500, SUELO - 70, 4000, 800); for (let i = -4; i < 10; i++) pino(i * 330 + ((i * 71) % 90), SUELO - 60 + ((i * 29) % 30), 0.95 + 0.25 * rnd(i), '#3E6B52', '#5C8F6B'); } },
      { d: 1, caja: [-1500, SUELO - 90, 4000, 1000], escala: 1, dibujar: piso('#85B06A', '#6E9A58', 'rgba(40,80,40,0.35)') },
      frente(hojasFrente('#2F5A3F', '#3E6B52')),
    ],
    luz: [{ tipo: 'haces', x: h.clave.x, y: h.clave.y - 120, ang: 2.0, n: 5, abre: 0.7, largo: 2300, col: h.clave.col, a: 0.16 }],
    vivo: (S) => { const d = Math.sin(TAU * S.t / S.cic(12)); nube(180 + 30 * d, 330, 110, mezcla('#FFFFFF', h.cielo[1], 0.4)); nube(820 - 30 * d, 230, 130, mezcla('#FFFFFF', h.cielo[1], 0.6)); } }),
  pradera: (o, h) => ({ ...base('pradera', o, h, '#9DB560'), suelo: '#9DB560',
    capas: [
      { d: 0, caja: [-1500, -2000, 4000, 4500], escala: 0.25, dibujar: () => { grad(-2000, SUELO, h.cielo[0], h.cielo[1]); ctx.fillStyle = h.cielo[1]; ctx.fillRect(-1500, SUELO, 4000, 1000); } },
      { d: 0.2, caja: [-1500, 900, 4000, 1350], escala: 0.5, horno: true, bruma: h.bruma, dibujar: colinas(mezcla('#A8B98A', h.bruma, 0.4), 1010, 55) },
      { d: 0.45, caja: [-1500, 900, 4000, 1350], escala: 0.5, horno: true, bruma: h.bruma, dibujar: colinas(mezcla('#8FAE6E', h.bruma, 0.2), 1130, 70) },
      { d: 0.75, caja: [-1500, 1000, 4000, 1100], escala: 0.5, bruma: h.bruma, dibujar: () => { ctx.fillStyle = '#86A860'; ctx.fillRect(-1500, SUELO - 80, 4000, 800); for (let i = -5; i < 12; i++) { const x = i * 260 + rnd(i) * 80, y = SUELO - 70; ctx.fillStyle = '#7A6A4E'; ctx.fillRect(x - 6, y - 130, 12, 130); ctx.fillStyle = '#5E8A4A'; ctx.beginPath(); ctx.arc(x, y - 170, 80 + rnd(i + 4) * 30, 0, TAU); ctx.fill(); } } },
      { d: 1, caja: [-1500, SUELO - 90, 4000, 1000], escala: 1, dibujar: piso('#B4C46C', '#9DB560', 'rgba(70,100,40,0.35)') },
      frente(hojasFrente('#6E8F3F', '#86A44E')),
    ],
    luz: [{ tipo: 'resplandor', x: h.clave.x, y: h.clave.y, r: 640, col: h.clave.col, a: 0.34 }],
    vivo: (S) => { const d = Math.sin(TAU * S.t / S.cic(14)); nube(240 + 40 * d, 300, 120, mezcla('#FFFFFF', h.cielo[1], 0.5)); nube(900 - 30 * d, 420, 90, mezcla('#FFFFFF', h.cielo[1], 0.65)); } }),
  cielo: (o, h) => ({ ...base('cielo', o, h, '#DDE7F2'), suelo: '#DDE7F2',
    capas: [
      { d: 0, caja: [-1500, -2000, 4000, 4200], escala: 0.25, dibujar: () => grad(-2000, 2200, h.cielo[0], h.cielo[1]) },
      { d: 0.2, caja: [-1500, 300, 4000, 900], escala: 0.5, horno: true, dibujar: () => { for (let i = 0; i < 7; i++) nube(-1200 + i * 480 + rnd(i) * 120, 700 + rnd(i + 3) * 300, 150 + rnd(i + 5) * 60, mezcla('#FFFFFF', h.cielo[1], 0.35)); } },
      { d: 0.5, caja: [-1500, 500, 4000, 1000], escala: 0.5, horno: true, dibujar: () => { for (let i = 0; i < 6; i++) nube(-1000 + i * 520 + rnd(i + 7) * 100, 1000 + rnd(i + 8) * 260, 190 + rnd(i + 2) * 70, '#FFFFFF'); } },
      { d: 0.8, caja: [-1500, 1100, 4000, 700], escala: 0.5, horno: true, dibujar: () => { for (let i = 0; i < 5; i++) nube(-800 + i * 620 + rnd(i + 1) * 90, 1450 + rnd(i + 6) * 120, 260 + rnd(i + 9) * 60, mezcla('#FFFFFF', h.cielo[1], 0.2)); } },
      { d: 1, caja: [-1500, SUELO - 90, 4000, 1000], escala: 0.5, dibujar: () => { grad(SUELO - 90, SUELO + 900, mezcla('#FFFFFF', h.cielo[1], 0.1), '#FFFFFF'); } },
      frente(() => { for (let i = 0; i < 6; i++) nube(-400 + i * 480, SUELO + 640 + rnd(i) * 100, 200 + rnd(i + 4) * 80, '#FFFFFF'); }),
    ],
    luz: [{ tipo: 'resplandor', x: h.clave.x, y: h.clave.y, r: 700, col: h.clave.col, a: 0.4 }],
    vivo: (S) => { const d = Math.sin(TAU * S.t / S.cic(10)); nube(300 + 50 * d, 700, 120, '#FFFFFF'); } }),
  estudio: (o, h) => ({ ...base('estudio', { ...o, dom: o.dom ?? '#CFC8E6' }, h), suelo: '#B7A9D6',
    capas: [
      { d: 0, caja: [-1500, -2000, 4000, 4500], escala: 0.25, dibujar: () => { grad(-2000, SUELO, '#E4DEF5', '#CFC8E6'); ctx.fillStyle = '#CFC8E6'; ctx.fillRect(-1500, SUELO, 4000, 1000); } },
      { d: 0.35, caja: [-1500, 400, 4000, 1100], escala: 0.5, horno: true, dibujar: () => { ctx.fillStyle = 'rgba(120,108,170,0.18)'; for (let i = -4; i < 9; i++) ctx.fillRect(i * 330, 520, 150, 980); } },
      { d: 0.6, caja: [-1500, 700, 4000, 800], escala: 0.5, horno: true, dibujar: () => { for (let i = 0; i < 4; i++) { ctx.fillStyle = '#9C8FC2'; ctx.fillRect(-200 + i * 560, 1060, 300, 440); ctx.fillStyle = '#7F72AA'; ctx.fillRect(-200 + i * 560, 1060, 300, 26); } } },
      { d: 0.85, caja: [-1500, 1200, 4000, 400], escala: 0.5, dibujar: () => { grad(1380, SUELO, 'rgba(255,255,255,0)', 'rgba(120,108,170,0.25)'); } },
      { d: 1, caja: [-1500, SUELO - 90, 4000, 1000], escala: 1, dibujar: () => grad(SUELO - 90, SUELO + 900, '#B7A9D6', '#9486BC') },
      frente(() => { ctx.fillStyle = '#6F628F'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(-250 + i * 520, SUELO + 700, 130, 60, 0, 0, TAU); ctx.fill(); } }),
    ],
    luz: [{ tipo: 'foco', x: 560, y: 80, y1: 1480, r: 520, col: '#FFFFFF', a: 0.3, oscuro: 0.18 }],
    vivo: () => {} }),
  fogata: (o, h) => ({ ...base('fogata', { ...o, hora: 'noche' }, HORA.noche), tono: { dom: o.dom ?? '#1F2850', acento: o.acento ?? '#FFB347', clave: 'oscura' }, clave: { x: 540, y: 1400, col: '#FFB36B' }, suelo: '#2B3A55',
    capas: [
      { d: 0, caja: [-1500, -2000, 4000, 4500], escala: 0.25, dibujar: () => { grad(-2000, SUELO, '#0E1430', '#26325E'); ctx.fillStyle = '#FFFFFF'; for (let i = 0; i < 60; i++) { ctx.globalAlpha = 0.25 + 0.5 * rnd(i + 2); ctx.beginPath(); ctx.arc(-1400 + rnd(i) * 3800, -1800 + rnd(i + 9) * 3000, 2 + 3 * rnd(i + 4), 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; ctx.fillStyle = '#26325E'; ctx.fillRect(-1500, SUELO, 4000, 1000); } },
      { d: 0.3, caja: [-1500, 900, 4000, 1350], escala: 0.5, horno: true, bruma: '#26325E', dibujar: colinas('#16203F') },
      { d: 0.6, caja: [-1500, 900, 4000, 1350], escala: 0.5, bruma: '#26325E', dibujar: () => { ctx.fillStyle = '#1B2B44'; ctx.fillRect(-1500, SUELO - 110, 4000, 800); for (let i = -6; i < 14; i++) pino(i * 190 + ((i * 37) % 60), SUELO - 150 + ((i * 53) % 40), 0.45, '#1A2C3F', '#22394F'); } },
      { d: 0.85, caja: [-1500, 1100, 4000, 1000], escala: 0.5, horno: true, dibujar: () => { ctx.fillStyle = '#2A3550'; ctx.fillRect(-1500, SUELO - 40, 4000, 700); for (let i = 0; i < 7; i++) { ctx.fillStyle = '#3A3F55'; ctx.beginPath(); ctx.ellipse(-400 + i * 330 + rnd(i) * 60, SUELO - 20, 60 + 30 * rnd(i + 3), 36, 0, 0, TAU); ctx.fill(); } } },
      { d: 1, caja: [-1500, SUELO - 90, 4000, 1000], escala: 1, dibujar: piso('#2E3A55', '#222C45', 'rgba(10,16,30,0.5)') },
      frente(hojasFrente('#0F1A2E', '#16233A')),
    ],
    luz: [{ tipo: 'resplandor', x: 540, y: 1400, r: 760, col: '#FF9A3C', a: 0.5 }],
    vivo: (S) => { const d = Math.sin(TAU * 3 * S.t / S.cic(6)), e = Math.sin(TAU * 2 * S.t / S.cic(4)); ctx.save(); ctx.translate(540, SUELO - 20); ctx.fillStyle = '#FF9A3C'; ctx.beginPath(); ctx.moveTo(-70, 0); ctx.quadraticCurveTo(-40 + 8 * d, -150, 0 + 10 * e, -220 - 12 * d); ctx.quadraticCurveTo(50 - 8 * e, -140, 70, 0); ctx.fill(); ctx.fillStyle = '#FFE08A'; ctx.beginPath(); ctx.moveTo(-34, 0); ctx.quadraticCurveTo(-16, -90, 4 * e, -130); ctx.quadraticCurveTo(30, -80, 34, 0); ctx.fill(); ctx.restore(); } }),
  interior: (o, h) => ({ ...base('interior', { ...o, dom: o.dom ?? '#D1B28D' }, h), suelo: '#B98B5E', clave: { x: 220, y: 560, col: '#FFE2B0' },
    capas: [
      { d: 0, caja: [-1500, -2000, 4000, 4500], escala: 0.25, dibujar: () => { grad(-2000, SUELO, '#EEE0C6', '#E0CBA6'); ctx.fillStyle = '#E0CBA6'; ctx.fillRect(-1500, SUELO, 4000, 1000); } },
      { d: 0.4, caja: [-1500, 300, 4000, 1200], escala: 0.5, horno: true, dibujar: () => { ctx.fillStyle = '#C7B08A'; for (let i = -4; i < 9; i++) ctx.fillRect(i * 280, 300, 14, 1200); ctx.fillStyle = '#A9C6DC'; ctx.fillRect(120, 520, 280, 340); ctx.strokeStyle = '#7B6446'; ctx.lineWidth = 12; ctx.strokeRect(120, 520, 280, 340); ctx.beginPath(); ctx.moveTo(260, 520); ctx.lineTo(260, 860); ctx.stroke(); } },
      { d: 0.65, caja: [-1500, 800, 4000, 700], escala: 0.5, horno: true, dibujar: () => { ctx.fillStyle = '#9E7A52'; ctx.fillRect(40, 1120, 520, 380); ctx.fillStyle = '#B98B5E'; ctx.fillRect(40, 1120, 520, 30); ctx.fillStyle = '#7C5D3C'; ctx.fillRect(700, 960, 300, 540); ctx.fillStyle = '#C9A877'; for (let i = 0; i < 3; i++) ctx.fillRect(716, 990 + i * 150, 268, 24); } },
      { d: 0.85, caja: [-1500, 1300, 4000, 300], escala: 0.5, dibujar: () => grad(1400, SUELO, 'rgba(255,255,255,0)', 'rgba(90,60,30,0.2)') },
      { d: 1, caja: [-1500, SUELO - 90, 4000, 1000], escala: 1, dibujar: () => { grad(SUELO - 90, SUELO + 900, '#B98B5E', '#9A6F46'); ctx.strokeStyle = 'rgba(70,40,20,0.3)'; ctx.lineWidth = 4; for (let i = 0; i < 20; i++) { ctx.beginPath(); ctx.moveTo(-1500, SUELO + i * 40); ctx.lineTo(2500, SUELO + i * 40); ctx.stroke(); } } },
      frente(() => { ctx.fillStyle = '#6E4C2C'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(-250 + i * 640, SUELO + 700, 150, 70, 0, 0, TAU); ctx.fill(); } }),
    ],
    luz: [{ tipo: 'haces', x: 260, y: 560, ang: 0.45, n: 4, abre: 0.4, largo: 2000, col: '#FFE2B0', a: 0.16 }],
    vivo: () => {} }),
};

/** lugar(id, {hora, dom, acento}) → escenario v6 + clave, suelo, grade. */
export function lugar(id, o = {}) {
  const f = FAB[id]; if (!f) throw new Error(`[v7/lugar] «${id}» no existe en la biblioteca (${LUGARES.join(' | ')})`);
  const hora = o.hora ?? 'dia'; if (!HORA[hora]) throw new Error(`[v7/lugar] hora «${hora}» no existe (${HORAS.join(' | ')})`);
  return f({ ...o, hora }, HORA[hora]);
}
