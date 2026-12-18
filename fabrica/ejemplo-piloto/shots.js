import { ctx, C, W, H, clamp, lerp, seg, eo, eio, eob, rnd, rr, circle, ell, line, bigText } from './core/lib.js';
import { L, T, Wd } from './core/timing.js';
import * as K from './core/kit.js';
import { glow, vignette, atmosphere, lightCone, contactShadow, floorDepth, layer, prerender,
  drawPrerender, act, jumpPose, follow, blink, ampAt, morph, eBack, eElastic, eSpring } from './core/fx.js';

// Piloto mejoras visuales 2026-12-17 — Inside Out «Tu corazón late unas 100.000 veces al día».
// Las 7 mejoras de fx.js en uso real: 1 luz/atmósfera · 2 sombra de contacto+suelo · 3 parallax
// · 4 actuación squash/anticipación · 5 boca visema por amplitud · 6 transiciones · 7 grano/color (main).
// Una frase = una escena. Frame 0 = último fotograma (bucle). Subtítulo y~1400, acción 220-1260.
export function buildShots() {
  const S = [], CUES = [], add = o => (S.push(o), o),
    cue = (t, type, o = {}) => CUES.push({ t: +t.toFixed(3), type, ...o }),
    cut = i => i === 0 ? 0 : L(i) - 0.08;
  const bg = c => { ctx.fillStyle = c; ctx.fillRect(-320, -320, W + 640, H + 640); };
  const beat = t => { const p = (t * 1.17) % 1; return Math.exp(-p * 7) + 0.45 * Math.exp(-Math.pow(p - 0.22, 2) * 90); };
  const sparks = (x, y, lt, n, col, rad = 300, seed = 0) => {
    for (let i = 0; i < n; i++) { const a = rnd(i + seed) * Math.PI * 2, p = (lt * 1.15 + rnd(i + seed + 9)) % 1;
      ctx.save(); ctx.globalAlpha = (1 - p) * 0.9; circle(x + Math.cos(a) * rad * p, y + Math.sin(a) * rad * p * 0.78, 5 + rnd(i + seed + 3) * 11, col); ctx.restore(); } };
  // héroe hablando: boca visema (5), sombra de contacto (2), respiración lenta (4).
  // REGLA (ojo de pablo 2026-12-17): el latido beat() va SOLO en el corazón y su glow,
  // nunca en el squash del cuerpo entero: el personaje vibraba al ritmo del corazón.
  const hero = (x, y, s, t, o = {}) => {
    const lift = o.lift || 0, feet = y + 620 * s;
    contactShadow(x, feet + 16, 235 * s, 0.34, lift);
    const sq = (o.squash ?? (Math.sin(t * 1.5) * 0.04));
    act(x, feet, sq, () => K.man({ x, y: y - lift * 210, s, mouth: 'talk', talk: ampAt(t),
      eyes: (o.eyes === 'wide' || !blink(t)) ? (o.eyes || 'n') : 'closed', brow: o.brow || 0, look: o.look || 0, arm: o.arm || K.ARM.down,
      armL: o.armL, finger: o.finger ?? null, xray: !!o.xray, organ: o.organ || 'heart',
      pulse: beat(t), holding: o.holding, smile: o.smile }));
  };
  const roomLit = (t, warm = 1) => {
    K.room();
    floorDepth(1560, '#D9CEB4', '#F1E9D8');
    glow(780, 430, 560, '#FFD98A', 0.5 * warm);            // luz de ventana (1)
    lightCone(800, 300, 1250, 2.25, 0.5, '#FFE9A8', 0.20 * warm);
    atmosphere(['#FFB35C', 0.10 * warm], ['#274B73', 0.13]);
  };
  const vesselBg = prerender('vessels-blur', g => {        // fondo pre-desenfocado (3)
    g.fillStyle = '#4A1220'; g.fillRect(-320, -320, W + 640, H + 640);
    for (let i = 0; i < 46; i++) {
      const x = rnd(i + 40) * W, y = rnd(i + 80) * H, r = 60 + rnd(i + 3) * 190;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2);
      g.fillStyle = i % 3 ? 'rgba(214,70,92,0.5)' : 'rgba(120,24,44,0.65)'; g.fill();
    }
    g.strokeStyle = 'rgba(255,140,150,0.55)'; g.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      g.lineWidth = 26 + rnd(i) * 40; g.beginPath();
      const y = 120 + i * 210; g.moveTo(-320, y);
      g.bezierCurveTo(260, y - 150 + rnd(i + 5) * 300, 760, y + 150 - rnd(i + 7) * 300, W + 320, y - 60);
      g.stroke();
    }
  }, { blur: 14 });
  const cells = (lt, n, seed, speed = 260, yBase = 760, spread = 620, col = '#E5485C') => {
    for (let i = 0; i < n; i++) {
      const u = (rnd(i + seed) + lt * speed / 1700) % 1;
      const x = lerp(-180, W + 180, u), y = yBase + (rnd(i + seed + 31) - 0.5) * spread + Math.sin(lt * 2 + i) * 16;
      const r = 17 + rnd(i + seed + 7) * 22;
      ell(x, y, r, r * 0.78, col); ell(x, y, r * 0.45, r * 0.34, '#B52A3E');
    }
  };
  const heartBig = (x, y, s, t, glowA = 0.55) => {
    glow(x, y, 430 * s, '#FF5A6E', glowA * (0.55 + beat(t) * 0.6));
    act(x, y + 130 * s, -beat(t) * 0.38, () => K.heart(x, y, s * 1.55, beat(t) * 0.7));
  };

  const hookScene = (lt, t) => {                            // frame 0 = frame final
    roomLit(t);
    hero(500, 880, 1.02, t, { xray: true, arm: K.ARM.point, finger: -0.4, brow: 0.5 });
    heartBig(800, 560, 1.05, t);
    sparks(800, 560, lt, 12, C.yellow, 330, 5);
  };

  const scenes = [
    { note: 'gancho: hombre rayos-X, corazón con luz, sombra, boca hablando', draw(lt, d, t) { hookScene(lt, t); },
      cues: [[0, 'heartbeat', { gain: 1 }], [0.85, 'heartbeat', { gain: 0.9 }], [1.7, 'heartbeat', { gain: 0.8 }]] },
    { note: 'puño vs corazón, pop elástico (4)', draw(lt, d, t) {
        roomLit(t);
        hero(330, 920, 0.94, t, { arm: K.ARM.point, finger: 0.9, look: 0.7 });
        const p = eElastic(seg(lt, 0.15, 1.1));
        ctx.save(); ctx.translate(760, 640); ctx.scale(p, p);
        ell(0, 30, 128, 118, C.skin);                              // puño
        for (let i = 0; i < 4; i++) ell(-88 + i * 58, -72, 34, 44, C.skin);
        ell(96, 44, 40, 66, C.skin, 0.5);
        ctx.strokeStyle = C.skinShade; ctx.lineWidth = 7;
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-58 + i * 58, -96); ctx.lineTo(-58 + i * 58, -34); ctx.stroke(); }
        ctx.restore();
        contactShadow(760, 1010, 190, 0.30, 0.25);
        heartBig(760, 380, 0.72, t, 0.4);
      }, cues: [[0.15, 'pop'], [0.9, 'heartbeat']] },
    { note: 'balanza 200-425 g, cono de luz (1,2)', draw(lt, d, t) {
        bg('#EFE9DC'); floorDepth(1500);
        glow(540, 300, 700, '#FFE9A8', 0.42);
        lightCone(540, 120, 1350, Math.PI / 2, 0.46, '#FFE9A8', 0.30);
        const tilt = Math.sin(lt * 1.7) * 0.05 * (1 - seg(lt, 0, 2.2) * 0.6) + 0.03;
        ctx.save(); ctx.translate(540, 560); ctx.rotate(tilt);
        line([[-380, 0], [380, 0]], C.ink, 18);
        for (const sd of [-1, 1]) {
          line([[sd * 380, 0], [sd * 380 - 95, 210]], C.ink, 8); line([[sd * 380, 0], [sd * 380 + 95, 210]], C.ink, 8);
          ctx.beginPath(); ctx.arc(sd * 380, 205, 118, 0.12 * Math.PI, 0.88 * Math.PI);
          ctx.strokeStyle = '#8A6A3A'; ctx.lineWidth = 26; ctx.stroke();
        }
        ctx.restore();
        line([[540, 560], [540, 1180]], C.ink, 26);
        rr(400, 1180, 280, 44, 16); ctx.fillStyle = C.ink; ctx.fill();
        contactShadow(540, 1250, 300, 0.32);
        heartBig(160 + Math.sin(tilt) * -560, 700, 0.78, t, 0.4);
        // pesas
        for (const [x, y, r] of [[920, 760, 74], [850, 830, 54], [985, 845, 46]]) {
          circle(x, y, r, '#3A4256'); circle(x - r * 0.3, y - r * 0.35, r * 0.22, '#7C8AA8');
          rr(x - 16, y - r - 34, 32, 40, 10); ctx.fillStyle = '#3A4256'; ctx.fill();
        }
        hero(540, 970, 0.58, t, { look: -0.5 });
      }, cues: [[0, 'whoosh'], [0.7, 'tock'], [1.4, 'heartbeat']] },
    { note: 'dentro del pecho: parallax 3 capas + fondo blur (3)', trans: { type: 'circle', dur: 0.42, cx: 500, cy: 780 },
      draw(lt, d, t) {
        const cam = { x: Math.sin(lt * 0.55) * 130, y: Math.cos(lt * 0.4) * 60, zoom: seg(lt, 0, d) * 0.22 };
        layer(0.25, cam, () => drawPrerender(vesselBg, 0, 0, 1.06));
        layer(0.6, cam, () => cells(lt, 16, 60, 190, 800, 900, '#C93A50'));
        layer(1.05, cam, () => { heartBig(540, 730, 1.55, t, 0.7); cells(lt, 10, 90, 420, 760, 560); });
        atmosphere(['#FF7A5C', 0.10], ['#2A060F', 0.30]);
      }, cues: [[0, 'whoosh'], [0.3, 'heartbeat', { gain: 1 }], [1.15, 'heartbeat'], [2.0, 'bubbles', { dur: 1.6, gain: 0.7 }]] },
    { note: 'morph corazón→cronómetro + jarra 5,7 L (6)', draw(lt, d, t) {
        bg('#EAF2F7'); floorDepth(1520, '#C9D6DE', '#E4EEF4', '#9FB4C2');
        glow(300, 340, 520, '#BFE3F2', 0.5);
        const p = eio(seg(lt, 0.35, 1.35));
        morph(360, 620, p,
          () => K.heart(0, 0, 1.15, beat(t) * 0.6),
          () => K.stopwatch(0, 0, 0.92, -Math.PI / 2 + seg(lt, 1.2, d) * Math.PI * 2), 1);
        contactShadow(360, 1010, 230, 0.28, 0.3);
        // jarra que se llena de rojo
        const fill = seg(lt, 0.5, d - 0.25);
        rr(700, 470, 260, 520, 34); ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill();
        ctx.save(); rr(700, 470, 260, 520, 34); ctx.clip();
        const fh = fill * 480;
        ctx.fillStyle = C.red; ctx.fillRect(700, 990 - fh, 260, fh);
        ell(830, 990 - fh, 130, 20, '#F0566B');
        for (let i = 0; i < 12; i++) circle(730 + rnd(i + 4) * 200, 990 - rnd(i + 9) * fh, 7 + rnd(i) * 9, 'rgba(255,255,255,0.5)');
        ctx.restore();
        rr(700, 470, 260, 520, 34); ctx.strokeStyle = '#7FA3B8'; ctx.lineWidth = 10; ctx.stroke();
        contactShadow(830, 1020, 210, 0.30);
        hero(540, 1030, 0.54, t, { look: 0.6 });
      }, cues: [[0.35, 'slide', { dur: 0.9 }], [1.3, 'tock'], [1.8, 'bubbles', { dur: 1.4, gain: 0.8 }]] },
    { note: 'día entero: sol→luna, tanque 7.500 L', draw(lt, d, t) {
        const u = seg(lt, 0, d);
        bg('#F6E7CE');
        atmosphere(['#FF9E57', 0.22 * (1 - u)], ['#1D2B52', 0.42 * u]);
        const ang = lerp(Math.PI * 1.08, -Math.PI * 0.08, u);
        const sx = 540 + Math.cos(ang) * 470, sy = 760 - Math.sin(ang) * 470;
        glow(sx, sy, 420, u < 0.72 ? '#FFD43B' : '#DCE9FF', 0.65);
        circle(sx, sy, 74, u < 0.72 ? '#FFD43B' : '#E8F0FF');
        if (u > 0.72) circle(sx + 30, sy - 16, 62, '#3A4A73');
        floorDepth(1480, '#CBB98F', '#EFE3C8');
        // tanque
        rr(240, 700, 600, 640, 40); ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fill();
        ctx.save(); rr(240, 700, 600, 640, 40); ctx.clip();
        const fh = seg(lt, 0.3, d - 0.2) * 600;
        ctx.fillStyle = C.red; ctx.fillRect(240, 1340 - fh, 600, fh);
        ell(540, 1340 - fh, 300, 26, '#F0566B');
        ctx.restore();
        rr(240, 700, 600, 640, 40); ctx.strokeStyle = '#8A97A8'; ctx.lineWidth = 12; ctx.stroke();
        for (let i = 1; i < 5; i++) line([[240, 700 + i * 128], [330, 700 + i * 128]], '#8A97A8', 7);
        contactShadow(540, 1370, 380, 0.32);
        heartBig(540, 470, 0.8, t, 0.45);
      }, cues: [[0, 'slide', { dur: 2.2, gain: 0.6 }], [1.2, 'heartbeat']] },
    { note: 'tinas parallax, primer plano borroso (3)', draw(lt, d, t) {
        bg('#E8F0F2');
        glow(880, 300, 520, '#FFE9A8', 0.45);
        const cam = { x: seg(lt, 0, d) * 260 - 130, y: 0, zoom: 0.10 };
        const tub = (x, y, s, fillU) => {
          ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
          rr(-230, -90, 460, 210, 60); ctx.fillStyle = C.white; ctx.fill();
          ctx.strokeStyle = '#9FB4C2'; ctx.lineWidth = 9; ctx.stroke();
          ell(0, -90, 230, 40, '#EAF4F8'); ctx.strokeStyle = '#9FB4C2'; ctx.lineWidth = 8;
          ctx.beginPath(); ctx.ellipse(0, -90, 230, 40, 0, 0, Math.PI * 2); ctx.stroke();
          line([[-205, -90], [-205, -190], [-140, -190]], '#7C8AA8', 17);
          circle(-205, -205, 24, '#7C8AA8');
          ctx.save(); rr(-230, -90, 460, 210, 60); ctx.clip();
          ctx.fillStyle = C.red; ctx.fillRect(-230, 120 - fillU * 190, 460, fillU * 190);
          ell(0, 120 - fillU * 190, 230, 22, '#F0566B'); ctx.restore();
          for (const sd of [-1, 1]) line([[sd * 170, 120], [sd * 195, 185]], '#7C8AA8', 16);
          ctx.restore();
        };
        layer(0.35, cam, () => { tub(240, 620, 0.62, seg(lt, 0.2, 1.6)); tub(830, 600, 0.62, seg(lt, 0.7, 2.1)); });
        layer(0.75, cam, () => { floorDepth(1180, '#C4D2D8', '#E2ECEF', '#9FB4C2');
          tub(540, 1020, 1.0, seg(lt, 0.4, d - 0.3)); contactShadow(540, 1230, 330, 0.3); });
        hero(540, 500, 0.56, t, { xray: true });
        layer(1.45, cam, () => { ctx.save(); ctx.globalAlpha = 0.92; tub(110, 1780, 1.15, 1); tub(990, 1820, 1.15, 1); ctx.restore(); });
      }, cues: [[0, 'whoosh'], [0.6, 'bubbles', { dur: 1.8 }], [1.6, 'heartbeat']] },
    { note: 're-gancho: foco teatral, imposible (1)', draw(lt, d, t) {
        bg('#141B2E');
        atmosphere(['#0B1220', 0.25], ['#000000', 0.4]);
        lightCone(540, 60, 1500, Math.PI / 2, 0.40, '#FFE9A8', 0.42);
        glow(540, 820, 560, '#FFE9A8', 0.30);
        floorDepth(1420, '#232E47', '#33415E', '#46587C');
        hero(400, 920, 0.96, t, { arm: K.ARM.mouth, brow: 0.9, eyes: 'wide', look: 0.8 });
        heartBig(790, 700, 1.0, t, 0.65);
        sparks(790, 700, lt, 10, C.cyan, 320, 21);
      }, cues: [[0, 'thud'], [0.5, 'heartbeat', { gain: 1 }]] },
    { note: 'nadie ordena: silla de control vacía, cables sueltos', draw(lt, d, t) {
        bg('#1C2739'); floorDepth(1460, '#27334A', '#35445E', '#46587C');
        glow(540, 420, 640, '#4FD1E8', 0.28);
        // pantalla de control apagada
        rr(240, 300, 600, 380, 30); ctx.fillStyle = '#0D1626'; ctx.fill();
        ctx.strokeStyle = '#3E5A78'; ctx.lineWidth = 10; ctx.stroke();
        ctx.save(); ctx.globalAlpha = 0.35 + 0.2 * Math.sin(lt * 7);
        line([[300, 490], [450, 490], [510, 400], [580, 580], [640, 490], [790, 490]], C.cyan, 10); ctx.restore();
        // silla vacía
        rr(455, 820, 170, 210, 34); ctx.fillStyle = '#31435F'; ctx.fill();
        rr(430, 1020, 220, 46, 20); ctx.fill();
        line([[540, 1066], [540, 1180]], '#31435F', 22);
        for (const a of [-0.9, -0.3, 0.3, 0.9]) line([[540, 1180], [540 + Math.sin(a) * 130, 1240]], '#31435F', 15);
        contactShadow(540, 1260, 240, 0.4);
        // cables desconectados con chispa muerta
        ctx.strokeStyle = '#5A6E8C'; ctx.lineWidth = 13; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(300, 680); ctx.bezierCurveTo(280, 900, 420, 980, 380, 1150); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(790, 680); ctx.bezierCurveTo(830, 880, 700, 990, 740, 1130); ctx.stroke();
        circle(380, 1162, 20, '#8AA0BC'); circle(740, 1142, 20, '#8AA0BC');
        heartBig(540, 1180, 0.5, t, 0.5);
      }, cues: [[0, 'buzz', { gain: 0.5 }], [0.8, 'heartbeat']] },
    { note: 'nodo sinusal: chispa nace arriba (zoom trans)', trans: { type: 'zoom', dur: 0.4, cx: 540, cy: 700 },
      draw(lt, d, t) {
        layer(0.3, { x: Math.sin(lt * 0.5) * 90, zoom: 0.12 }, () => drawPrerender(vesselBg, 0, 0, 1.05, 0.85));
        heartBig(540, 800, 1.9, t, 0.6);
        const p = (lt * 1.17) % 1, node = [455, 650];
        glow(node[0], node[1], 190 + beat(t) * 130, '#FFE45C', 0.85);
        circle(node[0], node[1], 30 + beat(t) * 12, '#FFE45C');
        circle(node[0], node[1], 15, C.white);
        for (let i = 0; i < 3; i++) {
          const r = ((p + i / 3) % 1) * 460;
          ctx.save(); ctx.globalAlpha = (1 - r / 460) * 0.75; ctx.strokeStyle = '#FFE45C'; ctx.lineWidth = 9;
          ctx.beginPath(); ctx.arc(node[0], node[1], r, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        }
        sparks(node[0], node[1], lt, 14, '#FFE45C', 260, 33);
        atmosphere(['#B45CFF', 0.13], ['#160A2A', 0.36]);
      }, cues: [[0, 'sparkle', { dur: 1.2 }], [0.4, 'heartbeat', { gain: 1 }], [1.25, 'heartbeat']] },
    { note: 'chispa recorre el músculo, contracción squash (4)', draw(lt, d, t) {
        layer(0.3, { x: -Math.sin(lt * 0.45) * 90, zoom: 0.1 }, () => drawPrerender(vesselBg, 0, 0, 1.05, 0.8));
        const sq = Math.sin(seg(lt, 0.2, d) * Math.PI * 4) * 0.30;
        act(540, 1040, sq, () => K.heart(540, 790, 2.85, beat(t) * 0.5));
        glow(540, 790, 620, '#FF5A6E', 0.35 + beat(t) * 0.3);
        // rayo que baja por el corazón
        const u = (lt * 1.17) % 1, pts = [[455, 650], [545, 760], [490, 870], [590, 950], [540, 1020]];
        ctx.save(); ctx.strokeStyle = '#FFE45C'; ctx.lineWidth = 13; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.shadowColor = '#FFE45C'; ctx.shadowBlur = 26;
        ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
        const total = pts.length - 1, upto = u * total;
        for (let i = 1; i <= total; i++) {
          const k = clamp(upto - (i - 1));
          if (k <= 0) break;
          ctx.lineTo(lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k));
        }
        ctx.stroke(); ctx.restore();
        sparks(540, 800, lt, 12, '#FFE45C', 420, 44);
      }, cues: [[0, 'sparkle', { dur: 1.4 }], [0.5, 'heartbeat', { gain: 1 }], [1.35, 'heartbeat']] },
    { note: 'fuera del cuerpo: corazón en pedestal (fade)', trans: { type: 'fade', dur: 0.38 },
      draw(lt, d, t) {
        bg('#20293E');
        lightCone(540, 40, 1450, Math.PI / 2, 0.38, '#DCE9FF', 0.36);
        floorDepth(1400, '#2A3650', '#3A4A6B', '#4E6288');
        rr(400, 1030, 280, 330, 26); ctx.fillStyle = '#46587C'; ctx.fill();
        rr(360, 990, 360, 52, 18); ctx.fillStyle = '#5A7099'; ctx.fill();
        contactShadow(540, 1380, 320, 0.45);
        heartBig(540, 760, 1.25, t, 0.75);
        sparks(540, 760, lt, 16, C.cyan, 430, 55);
        hero(215, 1010, 0.62, t, { eyes: 'wide', brow: 0.8, look: 0.8 });
      }, cues: [[0, 'whoosh'], [0.5, 'heartbeat', { gain: 1 }], [1.35, 'heartbeat'], [2.2, 'heartbeat', { gain: 0.8 }]] },
    { note: 'payoff: batería interna, suministro propio', draw(lt, d, t) {
        layer(0.3, { zoom: 0.14 }, () => drawPrerender(vesselBg, 0, 0, 1.05, 0.75));
        heartBig(540, 730, 1.7, t, 0.65);
        const p = eBack(seg(lt, 0.45, 1.15));
        ctx.save(); ctx.translate(540, 760); ctx.scale(p, p);
        rr(-105, -150, 210, 300, 30); ctx.fillStyle = '#22344F'; ctx.fill();
        ctx.strokeStyle = C.cyan; ctx.lineWidth = 9; ctx.stroke();
        rr(-42, -196, 84, 48, 12); ctx.fillStyle = '#22344F'; ctx.fill(); ctx.stroke();
        const lvl = 0.55 + beat(t) * 0.4;
        rr(-82, 128 - lvl * 250, 164, lvl * 250, 18); ctx.fillStyle = '#FFE45C'; ctx.fill();
        ctx.beginPath(); ctx.moveTo(18, -105); ctx.lineTo(-38, 12); ctx.lineTo(2, 12); ctx.lineTo(-20, 105);
        ctx.lineTo(46, -22); ctx.lineTo(4, -22); ctx.closePath(); ctx.fillStyle = C.ink; ctx.fill();
        ctx.restore();
        glow(540, 760, 480, '#FFE45C', 0.35 + beat(t) * 0.35);
        sparks(540, 760, lt, 18, '#FFE45C', 500, 66);
      }, cues: [[0.45, 'pop'], [0.8, 'sparkle', { dur: 1.3 }], [1.4, 'heartbeat', { gain: 1 }]] },
    { note: 'vuelta cada minuto: circuito corporal', draw(lt, d, t) {
        bg('#16233A'); atmosphere(['#0B1220', 0.2], ['#000000', 0.35]);
        glow(540, 760, 700, '#4FD1E8', 0.22);
        hero(540, 860, 1.0, t, { xray: true });
        // circuito: elipse de ruta con gota viajera
        ctx.save(); ctx.strokeStyle = C.cyan; ctx.globalAlpha = 0.55; ctx.lineWidth = 10; ctx.setLineDash([26, 22]);
        ctx.lineDashOffset = -lt * 190;
        ctx.beginPath(); ctx.ellipse(540, 820, 420, 560, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        const a = -Math.PI / 2 + seg(lt, 0.1, d - 0.15) * Math.PI * 2;
        const dx = 540 + Math.cos(a) * 420, dy = 820 + Math.sin(a) * 560;
        glow(dx, dy, 130, '#FF5A6E', 0.8); circle(dx, dy, 30, C.red); circle(dx - 9, dy - 10, 10, '#FFB3BC');
        const sw = eBack(seg(lt, 0.2, 0.9));
        ctx.save(); ctx.translate(880, 330); ctx.scale(sw * 0.42, sw * 0.42);
        K.stopwatch(0, 0, 1, -Math.PI / 2 + seg(lt, 0.2, d) * Math.PI * 2); ctx.restore();
      }, cues: [[0, 'slide', { dur: 2.0, gain: 0.7 }], [1.0, 'heartbeat'], [2.2, 'tock']] },
    { note: 'reparte oxígeno: autopista parallax (3)', draw(lt, d, t) {
        const cam = { x: seg(lt, 0, d) * 300 - 150, zoom: 0.08 };
        layer(0.3, cam, () => drawPrerender(vesselBg, 0, 0, 1.06, 0.9));
        layer(0.65, cam, () => cells(lt, 18, 120, 330, 700, 760, '#C93A50'));
        layer(1.1, cam, () => {
          cells(lt, 12, 150, 560, 820, 520);
          for (let i = 0; i < 9; i++) {                              // burbujas de oxígeno
            const u = (rnd(i + 200) + lt * 0.30) % 1;
            const x = lerp(-140, W + 140, u), y = 560 + rnd(i + 210) * 620 + Math.sin(lt * 3 + i) * 20;
            circle(x, y, 26, 'rgba(160,230,255,0.85)'); circle(x - 8, y - 9, 9, C.white);
          }
        });
        hero(255, 760, 0.66, t, { xray: true, look: 0.8 });
        const gu = seg(lt, 0.1, d - 0.2), gx = lerp(430, 900, gu), gy = 700 + Math.sin(lt * 2.4) * 90;
        glow(gx, gy, 190, '#FF5A6E', 0.85); circle(gx, gy, 52, C.red); circle(gx - 16, gy - 18, 17, '#FFB3BC');
        atmosphere(['#5C8AFF', 0.10], ['#2A060F', 0.30]);
      }, cues: [[0, 'whoosh'], [0.4, 'bubbles', { dur: 2.0 }], [1.5, 'heartbeat']] },
    { note: 'duermes: noche, luna, corazón bajo la cobija (wipe)', trans: { type: 'wipe', dur: 0.42 },
      draw(lt, d, t) {
        bg('#101A30');
        for (let i = 0; i < 70; i++) { ctx.save(); ctx.globalAlpha = 0.35 + rnd(i + 300) * 0.6;
          circle(rnd(i + 310) * W, rnd(i + 320) * 900, 2 + rnd(i) * 3.5, C.white); ctx.restore(); }
        glow(850, 300, 430, '#DCE9FF', 0.55);
        circle(850, 300, 82, '#E8F0FF'); circle(882, 278, 70, '#101A30');
        atmosphere(['#0B1220', 0.18], ['#000000', 0.38]);
        floorDepth(1440, '#1D2A47', '#2A3A5E', '#3A4E78');
        // cama
        rr(150, 1010, 780, 190, 40); ctx.fillStyle = '#31435F'; ctx.fill();
        rr(150, 880, 120, 330, 34); ctx.fillStyle = '#46587C'; ctx.fill();
        rr(270, 930, 250, 110, 44); ctx.fillStyle = C.white; ctx.fill();      // almohada
        const br = Math.sin(t * 1.5) * 10;
        ctx.beginPath(); ctx.moveTo(430, 1080);
        ctx.quadraticCurveTo(640, 900 + br, 930, 1020); ctx.lineTo(930, 1200); ctx.lineTo(430, 1200);
        ctx.closePath(); ctx.fillStyle = '#3A7BD5'; ctx.fill();               // cobija que respira
        ell(395, 960, 86, 78, C.skin);                                        // cabeza dormida
        ctx.beginPath(); ctx.arc(395, 930, 88, Math.PI * 1.02, Math.PI * 1.98); ctx.lineTo(483, 960);
        ctx.closePath(); ctx.fillStyle = C.hair; ctx.fill();
        ctx.strokeStyle = C.ink; ctx.lineWidth = 7; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(368, 962, 15, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(392, 1006); ctx.quadraticCurveTo(408, 1014, 424, 1004); ctx.stroke();
        glow(660, 1030 + br, 300, '#FF5A6E', 0.42 + beat(t) * 0.4);           // latido bajo la cobija
        for (let i = 0; i < 3; i++) {
          const u = (lt * 0.32 + i / 3) % 1;
          ctx.save(); ctx.globalAlpha = (1 - u) * 0.9;
          bigText('Z', 500 + u * 130, 880 - u * 230, 54 + u * 60, C.cyan, u * 0.4); ctx.restore();
        }
        contactShadow(540, 1230, 460, 0.45);
      }, cues: [[0, 'windgust', { dur: 2.0, gain: 0.5 }], [0.9, 'heartbeat', { gain: 0.9 }], [1.75, 'heartbeat', { gain: 0.8 }]] },
    { note: 'vida entera: morph corazón→calendario, línea de años (6)', draw(lt, d, t) {
        bg('#F4EFE2'); floorDepth(1500);
        glow(540, 380, 660, '#FFE9A8', 0.4);
        const p = eio(seg(lt, 0.4, 1.5));
        morph(540, 640, p,
          () => K.heart(0, 0, 1.5, beat(t) * 0.6),
          () => K.calendar(0, 0, 0.86, '♥', ''), 1);
        contactShadow(540, 1060, 300, 0.3 * (1 - p * 0.55), 0.25);
        // línea de vida con latidos acumulándose
        line([[120, 1240], [960, 1240]], '#B9AB8C', 12);
        const u = seg(lt, 0.3, d - 0.2);
        line([[120, 1240], [120 + 840 * u, 1240]], C.red, 14);
        for (let i = 0; i <= 8; i++) {
          const x = 120 + i * 105, on = u >= i / 8;
          circle(x, 1240, on ? 24 : 15, on ? C.red : '#D8CDB2');
          if (on) K.heart(x, 1150, 0.20 + (i % 3) * 0.05, beat(t + i) * 0.5);
        }
        hero(885, 1070, 0.46, t, {});
      }, cues: [[0.4, 'slide', { dur: 1.0 }], [1.5, 'tock'], [2.0, 'heartbeat', { gain: 1 }]] },
    { note: 'callback: salto con anticipación y aterrizaje (4,2)', trans: { type: 'fade', dur: 0.34 },
      draw(lt, d, t) {
        roomLit(t);
        const jp = jumpPose(seg(lt, 0.25, 1.75));
        hero(500, 880, 1.02, t, { xray: true, arm: K.ARM.wave, brow: 0.6, lift: jp.lift, squash: jp.squash * 0.45 });
        heartBig(800, 560, 1.05, t);
        sparks(800, 560, lt, 14, C.yellow, 350, 77);
      }, cues: [[0.25, 'boing'], [1.55, 'thud'], [1.9, 'heartbeat', { gain: 1 }]] },
    { note: 'cierre bucle frase incompleta = frame 0', draw(lt, d, t) { hookScene(lt, t); },
      cues: [[0, 'heartbeat', { gain: 0.9 }]] },
  ];

  scenes.forEach((sc, i) => {
    const st = cut(i);
    add({ id: 'S' + String(i + 1).padStart(2, '0'), at: st, cam: [540, 780], zoom: 0.06,
      note: sc.note, trans: sc.trans, draw: sc.draw });
    (sc.cues || []).forEach(c => cue(st + c[0], c[1], c[2] || {}));
  });
  return { shots: S, cues: CUES };
}
