// escenas-motion.js — B: las MISMAS 4 frases con el sistema de motion de la tanda 2.
// Cómo leerlo: cada escena declara (1) continuidad: recibe/entrega/puente/fondo, (2) foco por palabra,
// (3) coreografía con tipos de acción del sistema (timeline). Nada de curvas inventadas por escena.
// FLAGS (para medir el costo de cada pieza en el banco): foco, cont, figura, mat, rapido (capas horneadas).
import { ctx, C, W, H, clamp, lerp, seg, rnd, circle, ell } from './core/lib.js';
import { L, Wd } from './core/timing.js';
import { glow, atmosphere, lightCone, floorDepth, prerender, drawPrerender, layer, ampAt } from './core/fx.js';
import * as K from './core/kit.js';
import { timeline, withState, tok, prog, EASE, settleAt } from './core/motion.js';
import { impacto, impactoShake, aguja, trazo, estela, pointAtLen } from './core/skills-motion.js';
import { makeFoco, focoAt, focoLuz, escalaFoco, miradaFn, atenuar } from './core/enfoque.js';
import { heroeInsideOut, poseBase, corazon, puno, fillMaterial, brilloMetal } from './core/figura.js';
import { beat } from './escenas-piloto.js';

export const FLAGS = { foco: 1, cont: 1, figura: 1, mat: 1, rapido: 1 };

export function buildMotion() {
  const S = [], cut = (i) => i === 0 ? 0 : L(i) - 0.08, at = (i) => cut(i);
  const lw = (w, line, i) => Wd(w, line) - at(i);           // palabra → segundo local de la escena i
  const luzVentana = { x: 930, y: 330, color: '#FFE6B0' };
  const HERO = { x: 400, y: 1500, s: 0.92 };
  let heroPose = null;

  // ---------- cuarto (S1 nítido, S2 desenfocado: el corte se lee como cambio de foco) ----------
  const cuarto = (g) => {
    g.fillStyle = '#C9E3F1'; g.beginPath(); g.roundRect(700, 250, 300, 400, 16); g.fill();
    let gr = g.createLinearGradient(700, 250, 1000, 650); gr.addColorStop(0, 'rgba(255,255,255,0.65)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fill();
    g.lineWidth = 16; g.strokeStyle = '#FFFFFF'; g.stroke(); g.lineWidth = 10; g.beginPath(); g.moveTo(850, 250); g.lineTo(850, 650); g.moveTo(700, 450); g.lineTo(1000, 450); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.ellipse(790, 330, 64, 26, 0, 0, Math.PI * 2); g.ellipse(830, 318, 40, 24, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#4A3A2A'; g.beginPath(); g.roundRect(72, 322, 196, 146, 10); g.fill(); g.fillStyle = '#F0B35A'; g.fillRect(86, 336, 168, 118);
    g.fillStyle = '#C0703A'; g.beginPath(); g.moveTo(92, 448); g.lineTo(150, 384); g.lineTo(192, 424); g.lineTo(230, 396); g.lineTo(250, 448); g.closePath(); g.fill();
    g.fillStyle = '#FFE08A'; g.beginPath(); g.arc(214, 366, 16, 0, Math.PI * 2); g.fill();
    // maceta con volumen
    g.fillStyle = '#B85A33'; g.beginPath(); g.moveTo(66, 1290); g.lineTo(194, 1290); g.lineTo(178, 1430); g.lineTo(82, 1430); g.closePath(); g.fill();
    g.fillStyle = '#D9774A'; g.fillRect(58, 1276, 144, 26);
    for (let i = 0; i < 7; i++) { g.save(); g.translate(130, 1280); g.rotate((i - 3) * 0.32); g.fillStyle = i % 2 ? '#3E9A4A' : '#2F7F3D';
      g.beginPath(); g.ellipse(0, -90 - (i % 3) * 18, 24, 96, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
    // zócalo + piso de madera con fuga
    g.fillStyle = '#E7DCC6'; g.fillRect(-320, 1400, W + 640, 26);
    gr = g.createLinearGradient(0, 1426, 0, H + 320); gr.addColorStop(0, '#D9C29C'); gr.addColorStop(1, '#BE9E72'); g.fillStyle = gr; g.fillRect(-320, 1426, W + 640, H + 320 - 1426);
    g.strokeStyle = 'rgba(120,85,50,0.35)'; g.lineWidth = 4; for (let i = 0; i <= 12; i++) { const bx = -700 + i * 210; g.beginPath(); g.moveTo(540 + (bx - 540) * 0.25, 1426); g.lineTo(bx, H + 320); g.stroke(); }
  };
  const cuartoN = prerender('m-cuarto', cuarto), cuartoB = prerender('m-cuarto-b', cuarto, { blur: 10 });
  const vasos = prerender('m-vasos', (g) => {
    g.fillStyle = '#4A1220'; g.fillRect(-320, -320, W + 640, H + 640);
    for (let i = 0; i < 46; i++) { const x = rnd(i + 40) * W, y = rnd(i + 80) * H, r = 60 + rnd(i + 3) * 190;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = i % 3 ? 'rgba(214,70,92,0.5)' : 'rgba(120,24,44,0.65)'; g.fill(); }
    g.strokeStyle = 'rgba(255,140,150,0.5)'; g.lineCap = 'round';
    for (let i = 0; i < 9; i++) { g.lineWidth = 26 + rnd(i) * 40; g.beginPath(); const y = 120 + i * 210; g.moveTo(-320, y);
      g.bezierCurveTo(260, y - 150 + rnd(i + 5) * 300, 760, y + 150 - rnd(i + 7) * 300, W + 320, y - 60); g.stroke(); }
  }, { blur: 16 });

  const brillo = (x, y, r, a, t) => glow(x, y, r, '#FF5A6E', a * (0.55 + beat(t) * 0.6));   // el pulso: SOLO el glow del corazón
  const heartDraw = (x, y, s, t) => FLAGS.mat ? corazon(x, y, s, beat(t) * 0.8, 1) : K.heart(x, y, s * 1.0, beat(t) * 0.7);
  const talk = (t) => ampAt(t);
  // héroe: piel nueva (figura.js) o la del piloto si se apaga el flag (para medir)
  const heroe = (t, x, y, s, poseFn, o) => {
    if (FLAGS.figura) return heroeInsideOut(t, x, y, s, poseFn, o);
    const p = poseFn(t); K.man({ x, y: y - 620 * s, s, talk: p.talk, xray: true, arm: p.armR.target ? K.ARM.point : K.ARM.down, pulse: beat(t) }); return null;
  };

  // =============================== S1 · gancho «Late unas 100.000 veces al día» ===============================
  {
    const i = 0, tLate = lw('late', 0, i), t100 = lw('100.000', 0, i), tDia = lw('día', 0, i);
    const HB = { x: 790, y: 770, s: 1.02 };
    // pose del héroe (compartida con S2: es el MISMO héroe en el MISMO cuarto, la cámara solo se movió)
    const G = tok('gesto', { seed: 11 });
    heroPose = (lt, heart) => (tt) => { const lt2 = tt - at(0);   // tiempo local de S1 (continúa en S2)
      return poseBase(tt, { talk: talk(tt), brow: lt2 > t100 - 0.1 ? 0.55 : 0.2, smile: 0.35,
        armR: { target: [heart[0] - 20, heart[1] + 20], stop: 150, p: clamp(prog(lt2, tLate - 0.2, G), -0.2, 1.2) }, handR: prog(lt2, tLate - 0.2, G) > 0.25 ? 'señala' : 'abierta',
        hipDrop: settleAt(lt2, t100 - 0.05, 10), saccades: [tLate, t100, tDia].map((x) => x + at(0) - 0.12) }); };
    const flot = (lt, d) => Math.sin(lt * 1.3) * 12 * (1 - seg(lt, d - 0.45, d));      // flota, y se aquieta para entregar exacto
    const els = (lt, d) => ({ heart: { x: HB.x, y: HB.y + flot(lt, d), r: 150 * HB.s }, heroe: { x: 400, y: 900, r: 230 } });
    const sh = {
      id: 'B1', line: 0, at: at(i), note: 'gancho: héroe señala con anticipación, foco viaja, impacto en «100.000»',
      hero: { x: 250, y: 660, w: 330, h: 860 }, dataBox: { x: 630, y: 610, w: 320, h: 330 }, capZone: 'top',
      fondo: { a: '#F4EBDA', b: '#E6D8BF' }, entrega: { x: HB.x, y: HB.y, s: HB.s }, cam: [560, 900], deriva: 0.025,
      foco: [{ w: 'late', el: 'heart', canales: ['mirada', 'luz', 'escala', 'mano'] }, { w: '100.000', el: 'heart', canales: ['mirada', 'luz'] }],
      impactos: [t100],
    };
    sh.draw = (lt, d, t) => {
      const E = els(lt, d), F = sh._F;
      drawPrerender(cuartoN, 0, 0, 1);
      glow(luzVentana.x, luzVentana.y + 80, 600, '#FFD98A', 0.45); lightCone(860, 300, 1300, 2.2, 0.45, '#FFE9A8', 0.18);
      const mir = FLAGS.foco ? (tt) => { const st = focoAt(F, tt - at(i), els(tt - at(i), d)); return st.el === 'heart' ? [st.x, st.y] : null; } : null;
      heroe(t, HERO.x, HERO.y, HERO.s, heroPose(lt, [E.heart.x, E.heart.y]), { luz: luzVentana, mirada: mir, organo: (x, y, s) => { brillo(x, y, 90 * s, 0.6, t); heartDraw(x, y, 0.3 * s, t); } });
      const k = FLAGS.foco ? escalaFoco(F, 'heart', lt) : 1;
      brillo(E.heart.x, E.heart.y, 440, 0.55, t);
      heartDraw(E.heart.x, E.heart.y, HB.s * k, t);
      impacto(lt, t100, { x: E.heart.x, y: E.heart.y, r: 170, color: '#FFE45C' });
      if (FLAGS.foco) focoLuz(focoAt(F, lt, E), { rapido: !!FLAGS.rapido });
    };
    sh.els = els; S.push(sh);
  }
  // =============================== S2 · «Del tamaño de tu puño» ===============================
  {
    const i = 1, tTam = lw('tamaño', 1, i), tPuno = lw('puño', 1, i);
    const H0 = { x: 470, y: 800, s: 1.02 }, FI = { x: 790, y: 830, s: 0.86 };
    const OFF = [H0.x - 790, H0.y - 770];       // S2 = mundo de S1 desplazado: el corazón quedó en H0
    const sh = {
      id: 'B2', line: 1, at: at(i), note: 'cámara sigue al corazón; puño entra en arco; el corazón viaja encima del puño',
      dataBox: { x: 300, y: 620, w: 660, h: 520 }, hero: { x: 0, y: 650, w: 230, h: 900 }, capZone: 'top',
      fondo: { a: '#F3E4CC', b: '#E2CDAA' }, puente: 'sigue', recibe: { x: H0.x, y: H0.y, s: H0.s }, focoHereda: 'heart', cam: [620, 850], deriva: 0.03,
      foco: [{ w: 'tamaño', el: 'heart', canales: ['mirada', 'luz'] }, { w: 'puño', el: 'fist', canales: ['mirada', 'luz', 'escala'] }],
    };
    const tl = timeline('B2', [
      { el: 'fist', tipo: 'entrar', at: tTam + 0.05, from: [1000, 1500], to: [FI.x, FI.y], energia: 'golpe', bend: -0.22 },
      { el: 'fist', tipo: 'enfatizar', at: tPuno },
      { el: 'heart', tipo: 'viajar', at: tPuno + 0.12, from: [H0.x, H0.y], to: [FI.x, FI.y - 40], bend: 0.3 },
      { el: 'heart', tipo: 'escalar', at: tPuno + 0.12, de: 1, a: FI.s * 0.96 },
    ]);
    const heartSt = (lt) => tl.st('heart', lt, { x: H0.x, y: H0.y, s: H0.s });
    const els = (lt) => { const h = heartSt(lt), f = tl.st('fist', lt, { x: FI.x, y: FI.y, s: 1 }); return { heart: { x: h.x, y: h.y, r: 150 * h.s }, fist: { x: f.x, y: f.y, r: 150 * Math.max(0.3, f.s) } }; };
    sh.draw = (lt, d, t) => {
      const F = sh._F, E = els(lt);
      ctx.save(); ctx.translate(OFF[0], OFF[1]);
      const fb = EASE.inOutSine(seg(lt, 0.05, 0.55));                 // cambio de foco: el fondo se va desenfocando
      if (fb < 1) drawPrerender(cuartoN, 0, 0, 1); if (fb > 0) drawPrerender(cuartoB, 0, 0, 1, fb);
      glow(luzVentana.x, luzVentana.y + 80, 600, '#FFD98A', 0.45);
      const mir = FLAGS.foco ? (tt) => { const st = focoAt(F, tt - at(i), els(tt - at(i))); return st.el ? [st.x - OFF[0], st.y - OFF[1]] : null; } : null;
      heroe(t, HERO.x, HERO.y, HERO.s, heroPose(lt, [E.heart.x - OFF[0], E.heart.y - OFF[1]]), { luz: luzVentana, mirada: mir,
        organo: (x, y, s) => { brillo(x, y, 90 * s, 0.6, t); heartDraw(x, y, 0.3 * s, t); } });
      ctx.restore();
      // puño: entra en arco con estiramiento por velocidad; respira en «puño»
      const fs = tl.st('fist', lt, { x: FI.x, y: FI.y, s: FI.s });
      const kf = FLAGS.foco ? escalaFoco(F, 'fist', lt) : 1;
      withState({ ...fs, s: fs.s * kf }, () => FLAGS.mat ? puno(0, 0, 1) : (ell(0, 30, 128, 118, C.skin), ell(0, -60, 120, 50, C.skin)));
      // corazón: viaja en arco hasta quedar encima del puño, semitransparente para comparar tamaños
      const hs = heartSt(lt), ov = clamp(seg(lt, tPuno + 0.2, tPuno + 0.6));
      brillo(hs.x, hs.y, 380 * hs.s, 0.5 * (1 - ov * 0.4), t);
      ctx.save(); ctx.globalAlpha = 1 - ov * 0.32; withState(hs, () => heartDraw(0, 0, 1, t)); ctx.restore();
      if (FLAGS.foco) focoLuz(focoAt(F, lt, E), { rapido: !!FLAGS.rapido });
    };
    // entrega: donde queda el corazón al final (encima del puño)
    sh.entrega = { x: FI.x, y: FI.y - 40, s: H0.s * FI.s * 0.96 };
    sh.els = els; S.push(sh);
  }
  // =============================== S3 · «Pesa entre 200 y 425 gramos» ===============================
  {
    const i = 2, t200 = lw('200', 2, i), t425 = lw('425', 2, i), tPesa = lw('pesa', 2, i), tGr = lw('gramos', 2, i);
    const PV = { x: 540, y: 770 }, ARM = 330, CUELGA = 190, tLand = 0.6;
    const R0 = { x: 850, y: 690, s: 0.64 };
    // inclinación: arranca con las pesas abajo (izq), el corazón cae y la balanza se va hacia él con resorte
    const tiltAt = (lt) => { const base = -0.1; if (lt < tLand) return base; const goal = 0.07 + 0.03 * seg(lt, t425, t425 + 0.6);
      const u = lt - tLand, w = Math.sqrt(120), z = 0.28, wd = w * Math.sqrt(1 - z * z); return goal + (base - goal) * Math.exp(-z * w * u) * Math.cos(wd * u); };
    const pan = (lt, sd) => { const a = tiltAt(lt) * sd; return [PV.x + sd * Math.cos(tiltAt(lt)) * ARM, PV.y + Math.sin(tiltAt(lt)) * ARM * sd + CUELGA]; };
    const T = tok('caer', { seed: 3, dist: 230 });
    const heartPos = (lt) => {
      const [px, py] = pan(lt, 1), rest = [px, py - 62];
      if (lt >= tLand) return { x: rest[0], y: rest[1], s: R0.s, st: { ang: Math.PI / 2, k: -settleAt(lt, tLand, 0.2) * 0.9 } };
      const fallAt = 0.3, u = clamp((lt - fallAt) / (tLand - fallAt)), e = EASE.inQuad(u), p0 = pan(tLand, 1);
      return { x: lerp(R0.x, p0[0], e), y: lerp(R0.y, p0[1] - 62, e), s: R0.s, st: u > 0 && u < 1 ? { ang: Math.PI / 2, k: 0.16 * e } : null };
    };
    const end = cut(3) - at(i), hEnd = heartPos(end);
    const dialPos = [PV.x, 1185];
    const els = (lt) => { const h = heartPos(lt); return { heart: { x: h.x, y: h.y, r: 150 * h.s }, dial: { x: dialPos[0], y: dialPos[1], r: 110 } }; };
    const sh = {
      id: 'B3', line: 2, at: at(i), note: 'cámara retrocede revelando la balanza; corazón cae, asienta; aguja con follow-through',
      dataBox: { x: 140, y: 620, w: 820, h: 820 }, capZone: 'top',
      fondo: { a: '#EEF1EE', b: '#D7DFE3' }, puente: 'sigue', recibe: { x: R0.x, y: R0.y, s: R0.s }, focoHereda: 'heart', cam: [540, 980], deriva: 0.035, seguirDur: 0.62,
      entrega: { x: hEnd.x, y: hEnd.y, s: R0.s, color: '#B8263E' },
      foco: [{ w: 'pesa', el: 'heart', canales: ['luz', 'escala'] }, { w: '200', el: 'dial', canales: ['luz'] }, { w: 'gramos', el: 'heart', canales: ['luz'] }],
    };
    const metal = (pathFn, base, x0, y0, x1, y1, pos) => { if (FLAGS.mat) { fillMaterial(ctx, pathFn, 'metal', base, { alpha: 0.4, scale: 1.2 }); brilloMetal(ctx, pathFn, x0, y0, x1, y1, pos); } else { pathFn(); ctx.fillStyle = base; ctx.fill(); } };
    sh.draw = (lt, d, t) => {
      const F = sh._F, E = els(lt), tilt = tiltAt(lt);
      floorDepth(1440, '#CBD3D6', '#E6ECEE', '#AFBCC3');
      lightCone(540, 60, 1400, Math.PI / 2, 0.42, '#FFF1CF', 0.28); glow(540, 360, 680, '#FFF1CF', 0.4);
      // sombra de contacto del pie
      ctx.save(); ctx.translate(540, 1442); ctx.scale(1, 0.2); const gs = ctx.createRadialGradient(0, 0, 0, 0, 0, 330); gs.addColorStop(0, 'rgba(20,20,30,0.32)'); gs.addColorStop(1, 'rgba(20,20,30,0)'); ctx.fillStyle = gs; ctx.beginPath(); ctx.arc(0, 0, 330, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      // pie + columna (latón) con banda especular fija; base
      metal(() => { ctx.beginPath(); ctx.roundRect(510, PV.y, 60, 1400 - PV.y, 24); }, '#B8893A', 510, 0, 570, 0, 0.32);
      metal(() => { ctx.beginPath(); ctx.roundRect(370, 1390, 340, 50, 18); }, '#8F6A2C', 370, 0, 710, 0, 0.3);
      // dial: aguja que cuenta 0→200→425 con sobrepaso
      const dial = dialPos; ctx.beginPath(); ctx.arc(dial[0], dial[1], 108, 0, Math.PI * 2); ctx.fillStyle = '#F7F4EC'; ctx.fill(); ctx.lineWidth = 14; ctx.strokeStyle = '#8F6A2C'; ctx.stroke();
      for (let k = 0; k <= 10; k++) { const a = lerp(-2.4, -0.74, k / 10) ; ctx.strokeStyle = k % 5 ? '#9AA3A8' : C.ink; ctx.lineWidth = k % 5 ? 4 : 7;
        ctx.beginPath(); ctx.moveTo(dial[0] + Math.cos(a) * 78, dial[1] + Math.sin(a) * 78); ctx.lineTo(dial[0] + Math.cos(a) * 94, dial[1] + Math.sin(a) * 94); ctx.stroke(); }
      const ang = lt < t425 - 0.05 ? aguja(lt, t200 - 0.06, 0, 200, { min: 0, max: 500, seed: 4 }) : aguja(lt, t425 - 0.06, 200, 425, { min: 0, max: 500, seed: 5 });
      ctx.save(); ctx.translate(dial[0], dial[1]); ctx.rotate(ang); ctx.fillStyle = C.red; ctx.beginPath(); ctx.moveTo(-14, 6); ctx.lineTo(86, 0); ctx.lineTo(-14, -6); ctx.closePath(); ctx.fill(); ctx.restore();
      circle(dial[0], dial[1], 13, C.ink);
      // brazo de la balanza (rota con resorte) — la banda especular corre con la inclinación
      ctx.save(); ctx.translate(PV.x, PV.y); ctx.rotate(tilt);
      metal(() => { ctx.beginPath(); ctx.roundRect(-ARM - 20, -14, ARM * 2 + 40, 28, 14); }, '#C99A45', -ARM, 0, ARM, 0, 0.5 + tilt * 3.2);
      ctx.restore(); circle(PV.x, PV.y, 26, '#7A5A22'); circle(PV.x - 7, PV.y - 7, 9, '#E9C98A');
      for (const sd of [-1, 1]) {
        const [px, py] = pan(lt, sd), top = [PV.x + sd * Math.cos(tilt) * ARM, PV.y + Math.sin(tilt) * ARM * sd];
        ctx.strokeStyle = '#6B5A3A'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(top[0], top[1]); ctx.lineTo(px - 105, py); ctx.moveTo(top[0], top[1]); ctx.lineTo(px + 105, py); ctx.stroke();
        metal(() => { ctx.beginPath(); ctx.ellipse(px, py + 10, 125, 34, 0, 0, Math.PI); ctx.lineTo(px - 125, py + 10); ctx.closePath(); }, '#B8893A', px - 125, 0, px + 125, 0, 0.35 + tilt * sd * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.beginPath(); ctx.ellipse(px, py + 6, 118, 14, 0, 0, Math.PI * 2); ctx.fill();
        if (sd < 0) for (const [dx, dy, r] of [[-56, -44, 46], [10, -58, 60], [70, -36, 38]]) {        // pesas de hierro
          const x = px + dx, y = py + dy + r * 0.35, w0 = r * 0.72, w1 = r * 1.0, hh = r * 1.05;   // pesa de campana: silueta que se lee
          const body = () => { ctx.beginPath(); ctx.moveTo(x - w0, y - hh * 0.55); ctx.lineTo(x + w0, y - hh * 0.55); ctx.lineTo(x + w1, y + hh * 0.45); ctx.quadraticCurveTo(x, y + hh * 0.6, x - w1, y + hh * 0.45); ctx.closePath(); };
          metal(() => { ctx.beginPath(); ctx.arc(x, y - hh * 0.55 - r * 0.22, r * 0.3, 0, Math.PI * 2); }, '#6B7590', x - r * 0.3, 0, x + r * 0.3, 0, 0.35);
          metal(body, '#5E6880', x - w1, 0, x + w1, 0, 0.28); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(x - w0 * 0.8, y - hh * 0.5, w0 * 1.6, 5); }
      }
      // corazón que cae (estira en la caída, aplasta al tocar el plato)
      const h = heartPos(lt), kz = FLAGS.foco ? escalaFoco(F, 'heart', lt) : 1;
      brillo(h.x, h.y, 300, 0.45, t);
      withState({ x: h.x, y: h.y, s: h.s * kz, rot: 0, a: 1, st: h.st }, () => heartDraw(0, 0, 1, t));
      if (lt > tLand && lt < tLand + 0.5) impacto(lt, tLand, { x: h.x, y: h.y + 50, r: 70, color: '#FFFFFF', rayas: 6, fuerza: 0.6 });
      if (FLAGS.foco) focoLuz(focoAt(F, lt, E), { rapido: !!FLAGS.rapido });
    };
    sh.els = els; sh.cues = [[tLand, 'thud'], [t200, 'tock'], [t425, 'tock']]; S.push(sh);
  }
  // =============================== S4 · «Y cada golpe empuja sangre» ===============================
  {
    const i = 3, tGolpe = lw('golpe', 3, i), tEmp = lw('empuja', 3, i), tSan = lw('sangre', 3, i);
    const HC = { x: 540, y: 930, s: 1.55 };
    const ruta = []; for (let k = 0; k <= 40; k++) { const u = k / 40; ruta.push([lerp(620, 1220, u), 930 + Math.sin(u * 3.2 + 0.4) * 190 - u * 200]); }
    const ruta2 = ruta.map(([x, y]) => [1080 - x, y + 120]);
    const els = (lt) => ({ heart: { x: HC.x, y: HC.y, r: 150 * HC.s * 0.9 }, sangre: { x: 900, y: 760, r: 170 } });
    const sh = {
      id: 'B4', line: 3, at: at(i), note: 'atraviesa: entramos al corazón; golpe con impacto+temblor anclado; la sangre sale trazando la ruta',
      dataBox: { x: 250, y: 640, w: 580, h: 560 }, capZone: 'top',
      fondo: { a: '#5A1424', b: '#2A060F' }, puente: 'atraviesa', recibe: { x: HC.x, y: HC.y, s: HC.s }, cam: [540, 930], deriva: 0.05,
      foco: [{ w: 'golpe', el: 'heart', canales: ['luz', 'escala'] }, { w: 'sangre', el: 'sangre', canales: ['luz'] }],
      impactos: [tGolpe],
    };
    const golpe = (lt) => { const u = lt - tGolpe; return u < 0 ? 0 : Math.exp(-u * 5) * Math.sin(Math.min(u * 18, Math.PI)); };
    sh.draw = (lt, d, t) => {
      const F = sh._F, E = els(lt), cam = { x: Math.sin(lt * 0.5) * 60, y: 0, zoom: seg(lt, 0, d) * 0.08 };
      layer(0.25, cam, () => drawPrerender(vasos, 0, 0, 1.06));
      // glóbulos: velocidad base + acelerón en «empuja» (función cerrada: posición = integral de la velocidad)
      const push = (tt) => tt < tEmp ? 0 : (tt - tEmp) * 900 - (1 - Math.exp(-(tt - tEmp) * 2.5)) * 900 / 2.5 * 0.4;
      layer(0.7, cam, () => { for (let k = 0; k < 22; k++) {
        const pos = (tt) => { const u = (rnd(k + 7) + (tt * 150 + push(tt)) / 1700) % 1; return [lerp(-180, W + 180, u), 640 + rnd(k + 31) * 820 + Math.sin(tt * 2 + k) * 14]; };
        const [x, y] = pos(lt); if (Math.abs(x - pos(lt - 1 / 30)[0]) > 600) continue;
        estela(lt, pos, { width: 26, color: '#FF8A9A', alpha: 0.4, minSpeed: 380, len: 0.16 });
        const r = 18 + rnd(k + 3) * 20; ell(x, y, r, r * 0.78, '#D23A52'); ell(x, y, r * 0.45, r * 0.34, '#A8243A'); } });
      const kz = (FLAGS.foco ? escalaFoco(F, 'heart', lt) : 1) * (1 + golpe(lt) * 0.06);
      brillo(HC.x, HC.y, 620, 0.7, t);
      heartDraw(HC.x, HC.y, HC.s * kz, t);
      impacto(lt, tGolpe, { x: HC.x, y: HC.y, r: 260, color: '#FFE45C', rayas: 14 });
      // la sangre sale del corazón trazando su ruta (punto líder + cola) en «empuja»
      trazo(lt, tEmp - 0.05, ruta, { color: '#FF6F82', width: 18, dur: 0.75, cola: 0.55 });
      trazo(lt, tEmp + 0.05, ruta2, { color: '#FF6F82', width: 14, dur: 0.8, cola: 0.55 });
      atmosphere(['#FF7A5C', 0.08], ['#2A060F', 0.28]);
      if (FLAGS.foco) focoLuz(focoAt(F, lt, E), { fuerza: 0.36, color: '#12020A', rapido: !!FLAGS.rapido });
    };
    sh.els = els; S.push(sh);
  }
  // resolver foco con los tiempos por palabra (Wd) una vez
  S.forEach((sh) => { sh._F = makeFoco(sh, (w, line) => Wd(w, line)); });
  return S;
}
