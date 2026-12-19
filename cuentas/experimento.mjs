#!/usr/bin/env node
// experimento.mjs — comparación justa A (diálogo-atrapador de hoy) vs B (cuentas), preregistrada. Sin dependencias.
//   node cuentas/experimento.mjs plan --inicio 2026-12-22 --bloques 10 --semilla 7 > plan.csv
//   node cuentas/experimento.mjs analizar resultados.csv          (columnas abajo)
//   node cuentas/experimento.mjs potencia [--sd 0.33] [--efecto 0.20]
//
// Diseño (ver EXPERIMENTO.md): bloque = 2 días seguidos; en cada slot (12:30, 16:30, 19:00) un día va A y el otro B, al azar
// con semilla fija ANTES de elegir temas. Así cada par comparte slot y casi la misma edad de cuenta; el tema cae al azar
// en cualquiera de los dos brazos. Métrica principal: % visto de Instagram a 24 h exactas (avg_watch / duración), única
// red con dato hoy; las demás redes se reportan aparte, nunca se suman. Análisis por pares: log(B/A) dentro de slot y bloque.
//
// resultados.csv: bloque,slot,brazo,video,piel,duracion_s,avg_watch_s,visto_pct,coment_promesa_rota,edad_h
//   visto_pct = 100 − skip (guardarraíl del gancho); coment_promesa_rota = comentarios tipo «no dijo lo que prometió» / «clickbait».
import fs from 'node:fs';

const SLOTS = ['12:30', '16:30', '19:00'];
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

// ---- reglas preregistradas (no se cambian con el experimento en marcha) ----
export const REGLA = {
  edad_h: 24,                 // se mide a 24 h exactas (±1 h); confirmación a 72 h con la misma regla
  pares_min: 9,               // primera lectura: 3 bloques = 6 días = 9 pares
  pares_max: 30,              // lectura final: 10 bloques = 20 días
  promover: { ratio_min: 1.10, prob_min: 0.9 },  // B gana si la mediana de B/A ≥ +10 % y P(B>A) bootstrap ≥ 90 %
  parar_dano: { pares_perdidos: 7, de: 9 },       // en cualquier lectura de 9 pares, si B pierde ≥7: se para
  guardarrail: { visto_pp: -5, promesa_rota_max: 2 },  // gancho: B no cae >5 pp en visto/deslizado; ≤2 videos B con quejas de promesa
  duracion: [52, 66],         // los dos brazos apuntan a la misma ventana de duración: la duración no puede ser la palanca
};

if (a[0] === 'plan') {
  const r = rng(+opt('semilla', 7)), n = +opt('bloques', 10), d0 = new Date(opt('inicio', '2026-12-22') + 'T12:00:00Z');
  console.log('bloque,fecha,slot,brazo');
  for (let b = 0; b < n; b++) {
    // cada día del bloque lleva una mezcla (2A+1B o 1A+2B), cada slot ve A y B una vez
    const primero = SLOTS.map(() => (r() < 0.5 ? 'A' : 'B'));
    if (primero.every((x) => x === primero[0])) primero[Math.floor(r() * 3)] = primero[0] === 'A' ? 'B' : 'A';
    for (const dia of [0, 1]) {
      const f = new Date(d0.getTime() + (2 * b + dia) * 864e5).toISOString().slice(0, 10);
      SLOTS.forEach((s, k) => console.log([b + 1, f, s, dia === 0 ? primero[k] : (primero[k] === 'A' ? 'B' : 'A')].join(',')));
    }
  }
} else if (a[0] === 'analizar') {
  const [cab, ...filas] = fs.readFileSync(a[1], 'utf8').trim().split('\n'), K = cab.split(',');
  const R = filas.map((l) => Object.fromEntries(l.split(',').map((v, i) => [K[i], isNaN(+v) || v === '' ? v : +v])));
  const fuera = R.filter((x) => Math.abs(x.edad_h - REGLA.edad_h) > 1 || x.duracion_s < REGLA.duracion[0] || x.duracion_s > REGLA.duracion[1]);
  const ok = R.filter((x) => !fuera.includes(x)), pares = [];
  for (const b of new Set(ok.map((x) => x.bloque))) for (const s of SLOTS) {
    const A = ok.find((x) => x.bloque === b && x.slot === s && x.brazo === 'A'), B = ok.find((x) => x.bloque === b && x.slot === s && x.brazo === 'B');
    if (A && B && A.avg_watch_s > 0 && B.avg_watch_s > 0) pares.push({ b, s, lr: Math.log((B.avg_watch_s / B.duracion_s) / (A.avg_watch_s / A.duracion_s)), dv: B.visto_pct - A.visto_pct, A: A.video, B: B.video });
  }
  const n = pares.length, gana = pares.filter((p) => p.lr > 0).length, med = (v) => { const s = [...v].sort((x, y) => x - y); return s.length ? (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2 : NaN; };
  const r = rng(11), boot = []; for (let k = 0; k < 4000; k++) { const m = []; for (let j = 0; j < n; j++) m.push(pares[Math.floor(r() * n)].lr); boot.push(med(m)); } boot.sort((x, y) => x - y);
  const q = (p) => Math.exp(boot[Math.floor(p * (boot.length - 1))]), pB = boot.filter((x) => x > 0).length / boot.length;
  const dvMed = med(pares.map((p) => p.dv)), rotas = ok.filter((x) => x.brazo === 'B' && x.coment_promesa_rota > 0).length;
  console.log(`pares válidos ${n} (descartados por edad/duración: ${fuera.length}) · B gana ${gana}/${n}`);
  console.log(`% visto B/A: mediana ×${Math.exp(med(pares.map((p) => p.lr))).toFixed(2)}  IC80 [×${q(0.1).toFixed(2)}, ×${q(0.9).toFixed(2)}]  P(B>A) ${(100 * pB).toFixed(0)} %`);
  console.log(`guardarraíles: visto/deslizado B−A mediana ${dvMed.toFixed(1)} pp (mín ${REGLA.guardarrail.visto_pp}) · videos B con queja de promesa ${rotas} (máx ${REGLA.guardarrail.promesa_rota_max})`);
  let v = 'SEGUIR';
  if (dvMed < REGLA.guardarrail.visto_pp || rotas > REGLA.guardarrail.promesa_rota_max) v = 'PARAR: guardarraíl roto';
  else if (n >= 9 && n - gana >= REGLA.parar_dano.pares_perdidos * n / REGLA.parar_dano.de) v = 'PARAR: B pierde';
  else if (n >= REGLA.pares_min && Math.exp(med(pares.map((p) => p.lr))) >= REGLA.promover.ratio_min && pB >= REGLA.promover.prob_min) v = n >= REGLA.pares_max ? 'PROMOVER (confirmar a 72 h)' : 'B adelante: seguir hasta pares_max o confirmar a 72 h';
  else if (n >= REGLA.pares_max) v = 'SIN DIFERENCIA CREÍBLE: quedarse con A (más simple) o decidir por producción';
  console.log('veredicto:', v);
} else if (a[0] === 'potencia') {
  // ¿cuántos pares hacen falta? simulación con ruido entre videos en log(% visto) = sd (supuesto: CV ~35 % → sd 0,33)
  const sd = +opt('sd', 0.33), ef = Math.log(1 + +opt('efecto', 0.2)), r = rng(5), gauss = () => Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(2 * Math.PI * r());
  console.log(`ruido sd=${sd} por video (log), efecto real +${(100 * (Math.exp(ef) - 1)).toFixed(0)} %: probabilidad de que la regla PROMUEVA`);
  for (const n of [9, 15, 21, 30, 45]) {
    let prom = 0, falso = 0; const S = 600;
    for (let s = 0; s < S; s++) for (const e of [ef, 0]) {
      const lr = Array.from({ length: n }, () => e + sd * Math.SQRT2 * gauss()), med = (v) => { const x = [...v].sort((p, q) => p - q); return (x[(n - 1) >> 1] + x[n >> 1]) / 2; };
      const bt = []; for (let k = 0; k < 300; k++) bt.push(med(Array.from({ length: n }, () => lr[Math.floor(r() * n)])));
      const okp = Math.exp(med(lr)) >= REGLA.promover.ratio_min && bt.filter((x) => x > 0).length / bt.length >= REGLA.promover.prob_min;
      if (okp) e ? prom++ : falso++;
    }
    console.log(`  ${String(n).padStart(2)} pares (${Math.ceil(n / 3) * 2} días): promueve si es real ${(100 * prom / S).toFixed(0)} % · promueve sin efecto (falso positivo) ${(100 * falso / S).toFixed(0)} %`);
  }
} else console.log('uso: plan | analizar resultados.csv | potencia');
