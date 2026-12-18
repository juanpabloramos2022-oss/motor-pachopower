// escenas-piloto.js — A: las 4 primeras frases del piloto corazón tal como las anima hoy pachopower
// (mismo código de shots.js del piloto: corte seco + destello, punch-in 8 % + deriva 6 %, pop elástico,
// iris amarillo al pecho). Solo cambia el kit (kit-piloto.js es réplica aproximada del kit real).
import { ctx, C, W, H, clamp, lerp, seg, rnd, rr, circle, ell, line } from './core/lib.js';
import { L } from './core/timing.js';
import * as K from './core/kit.js';
import { glow, atmosphere, lightCone, contactShadow, floorDepth, layer, prerender, drawPrerender, act, blink, ampAt, eElastic } from './core/fx.js';

export const beat = (t) => { const p = (t * 1.17) % 1; return Math.exp(-p * 7) + 0.45 * Math.exp(-Math.pow(p - 0.22, 2) * 90); };

export function buildPiloto() {
  const S = [], cut = (i) => i === 0 ? 0 : L(i) - 0.08;
  const bg = (c) => { ctx.fillStyle = c; ctx.fillRect(-320, -320, W + 640, H + 640); };
  const sparks = (x, y, lt, n, col, rad = 300, seed = 0) => {
    for (let i = 0; i < n; i++) { const a = rnd(i + seed) * Math.PI * 2, p = (lt * 1.15 + rnd(i + seed + 9)) % 1;
      ctx.save(); ctx.globalAlpha = (1 - p) * 0.9; circle(x + Math.cos(a) * rad * p, y + Math.sin(a) * rad * p * 0.78, 5 + rnd(i + seed + 3) * 11, col); ctx.restore(); } };
  const hero = (x, y, s, t, o = {}) => {
    const feet = y + 620 * s; contactShadow(x, feet + 16, 235 * s, 0.34, 0);
    act(x, feet, Math.sin(t * 1.5) * 0.04, () => K.man({ x, y, s, talk: ampAt(t), eyes: (o.eyes === 'wide' || !blink(t)) ? (o.eyes || 'n') : 'closed',
      brow: o.brow || 0, look: o.look || 0, arm: o.arm || K.ARM.down, xray: !!o.xray, pulse: beat(t) }));
  };
  const roomLit = () => { K.room(); floorDepth(1560, '#D9CEB4', '#F1E9D8'); glow(780, 430, 560, '#FFD98A', 0.5);
    lightCone(800, 300, 1250, 2.25, 0.5, '#FFE9A8', 0.20); atmosphere(['#FFB35C', 0.10], ['#274B73', 0.13]); };
  const vesselBg = prerender('vessels-blur', (g) => {
    g.fillStyle = '#4A1220'; g.fillRect(-320, -320, W + 640, H + 640);
    for (let i = 0; i < 46; i++) { const x = rnd(i + 40) * W, y = rnd(i + 80) * H, r = 60 + rnd(i + 3) * 190;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = i % 3 ? 'rgba(214,70,92,0.5)' : 'rgba(120,24,44,0.65)'; g.fill(); }
    g.strokeStyle = 'rgba(255,140,150,0.55)'; g.lineCap = 'round';
    for (let i = 0; i < 9; i++) { g.lineWidth = 26 + rnd(i) * 40; g.beginPath(); const y = 120 + i * 210; g.moveTo(-320, y);
      g.bezierCurveTo(260, y - 150 + rnd(i + 5) * 300, 760, y + 150 - rnd(i + 7) * 300, W + 320, y - 60); g.stroke(); }
  }, { blur: 14 });
  const cells = (lt, n, seed, speed = 260, yBase = 760, spread = 620, col = '#E5485C') => {
    for (let i = 0; i < n; i++) { const u = (rnd(i + seed) + lt * speed / 1700) % 1;
      const x = lerp(-180, W + 180, u), y = yBase + (rnd(i + seed + 31) - 0.5) * spread + Math.sin(lt * 2 + i) * 16, r = 17 + rnd(i + seed + 7) * 22;
      ell(x, y, r, r * 0.78, col); ell(x, y, r * 0.45, r * 0.34, '#B52A3E'); } };
  const heartBig = (x, y, s, t, glowA = 0.55) => { glow(x, y, 430 * s, '#FF5A6E', glowA * (0.55 + beat(t) * 0.6));
    act(x, y + 130 * s, -beat(t) * 0.38, () => K.heart(x, y, s * 1.55, beat(t) * 0.7)); };

  const scenes = [
    { note: 'gancho', hero: { x: 250, y: 600, w: 380, h: 960 }, dataBox: { x: 640, y: 600, w: 320, h: 320 },
      draw(lt, d, t) { roomLit(); hero(500, 880, 1.02, t, { xray: true, arm: K.ARM.point, brow: 0.5 }); heartBig(800, 560, 1.05, t); sparks(800, 560, lt, 12, C.yellow, 330, 5); } },
    { note: 'puño vs corazón, pop elástico', hero: { x: 150, y: 560, w: 360, h: 900 }, dataBox: { x: 620, y: 230, w: 300, h: 560 },
      draw(lt, d, t) { roomLit(); hero(330, 920, 0.94, t, { arm: K.ARM.point, look: 0.7 });
        const p = eElastic(seg(lt, 0.15, 1.1)); ctx.save(); ctx.translate(760, 640); ctx.scale(p, p);
        ell(0, 30, 128, 118, C.skin); for (let i = 0; i < 4; i++) ell(-88 + i * 58, -72, 34, 44, C.skin); ell(96, 44, 40, 66, C.skin, 0.5);
        ctx.strokeStyle = C.skinShade; ctx.lineWidth = 7; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-58 + i * 58, -96); ctx.lineTo(-58 + i * 58, -34); ctx.stroke(); }
        ctx.restore(); contactShadow(760, 1010, 190, 0.30, 0.25); heartBig(760, 380, 0.72, t, 0.4); } },
    { note: 'balanza 200-425 g', hero: { x: 380, y: 900, w: 320, h: 560 }, dataBox: { x: 120, y: 520, w: 840, h: 700 }, capZone: 'top',
      draw(lt, d, t) { bg('#EFE9DC'); floorDepth(1500); glow(540, 300, 700, '#FFE9A8', 0.42); lightCone(540, 120, 1350, Math.PI / 2, 0.46, '#FFE9A8', 0.30);
        const tilt = Math.sin(lt * 1.7) * 0.05 * (1 - seg(lt, 0, 2.2) * 0.6) + 0.03;
        ctx.save(); ctx.translate(540, 560); ctx.rotate(tilt); line([[-380, 0], [380, 0]], C.ink, 18);
        for (const sd of [-1, 1]) { line([[sd * 380, 0], [sd * 380 - 95, 210]], C.ink, 8); line([[sd * 380, 0], [sd * 380 + 95, 210]], C.ink, 8);
          ctx.beginPath(); ctx.arc(sd * 380, 205, 118, 0.12 * Math.PI, 0.88 * Math.PI); ctx.strokeStyle = '#8A6A3A'; ctx.lineWidth = 26; ctx.stroke(); }
        ctx.restore(); line([[540, 560], [540, 1180]], C.ink, 26); rr(400, 1180, 280, 44, 16); ctx.fillStyle = C.ink; ctx.fill(); contactShadow(540, 1250, 300, 0.32);
        heartBig(160 + Math.sin(tilt) * -560, 700, 0.78, t, 0.4);
        for (const [x, y, r] of [[920, 760, 74], [850, 830, 54], [985, 845, 46]]) { circle(x, y, r, '#3A4256'); circle(x - r * 0.3, y - r * 0.35, r * 0.22, '#7C8AA8'); rr(x - 16, y - r - 34, 32, 40, 10); ctx.fillStyle = '#3A4256'; ctx.fill(); }
        hero(540, 970, 0.58, t, { look: -0.5 }); } },
    { note: 'dentro del pecho: parallax + iris', trans: { type: 'circle', dur: 0.42, cx: 500, cy: 780 }, dataBox: { x: 290, y: 430, w: 500, h: 620 }, capZone: 'bottom',
      draw(lt, d, t) { const cam = { x: Math.sin(lt * 0.55) * 130, y: Math.cos(lt * 0.4) * 60, zoom: seg(lt, 0, d) * 0.22 };
        layer(0.25, cam, () => drawPrerender(vesselBg, 0, 0, 1.06)); layer(0.6, cam, () => cells(lt, 16, 60, 190, 800, 900, '#C93A50'));
        layer(1.05, cam, () => { heartBig(540, 730, 1.55, t, 0.7); cells(lt, 10, 90, 420, 760, 560); }); atmosphere(['#FF7A5C', 0.10], ['#2A060F', 0.30]); } },
  ];
  scenes.forEach((sc, i) => S.push({ id: 'A' + (i + 1), at: cut(i), cam: [540, 780], zoom: 0.06, line: i, ...sc }));
  return S;
}
