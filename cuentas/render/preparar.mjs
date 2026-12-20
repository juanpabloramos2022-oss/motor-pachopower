#!/usr/bin/env node
// preparar.mjs — de guion.json a build/<id>/: voz frase por frase, tiempos, mezcla. Corre en paralelo con otros (no renderiza).
//   node cuentas/render/preparar.mjs guion.json --voz dir/ [--words words.json]   producción: dir/L01.wav… son VOZ-3 frase por frase (no se tocan)
//   node cuentas/render/preparar.mjs guion.json --voz-guia      muestra: voz guía espeak-ng/mbrola estirada a la duración que
//                                                               el modelo VOZ-3 predice (para que los tiempos sean los de VOZ-3)
//   node cuentas/render/preparar.mjs guion.json --puerta-mp4 video.mp4   (7g.3) solo mide el audio de un MP4 contra la puerta de audio (guion con contrato `ve`)
// Salida: build/<id>/{guion.json, timing.json, voz/Lxx.wav, data/mix.wav}. Luego: render.mjs (capture-v2 en fila) y hoja.mjs.
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { tiempos, durVoz3, cuentas, palabras, reparto } from '../cuentas.mjs';
import { EFECTOS, cama } from './sonido7.mjs';

const RENDER = path.dirname(fileURLToPath(import.meta.url)), SR = 48000;
const a = process.argv.slice(2), gi = a.find((x) => x.endsWith('.json')), vozDir = a.includes('--voz') ? a[a.indexOf('--voz') + 1] : null, guia = a.includes('--voz-guia'), wordsF = a.includes('--words') ? a[a.indexOf('--words') + 1] : null;
const mp4G = a.includes('--puerta-mp4') ? a[a.indexOf('--puerta-mp4') + 1] : null;
if (!gi || (!vozDir && !guia && !mp4G)) { console.log('uso: preparar.mjs guion.json (--voz dir/ | --voz-guia)'); process.exit(1); }
const G = JSON.parse(fs.readFileSync(gi, 'utf8')), OUT = path.join(RENDER, 'build', G.id), VOZ = path.join(OUT, 'voz');
fs.mkdirSync(path.join(OUT, 'data'), { recursive: true }); fs.mkdirSync(VOZ, { recursive: true });
const run = (cmd, args) => { const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 28 }); if (r.status) throw new Error(cmd + ' ' + args.join(' ') + '\n' + r.stderr); return r; };
const durDe = (f) => +run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).stdout.trim();

const wavF32 = (f, x, ch = 1) => { const hdr = Buffer.alloc(44), body = Buffer.from(x.buffer, x.byteOffset, x.byteLength);
  hdr.write('RIFF', 0); hdr.writeUInt32LE(36 + body.length, 4); hdr.write('WAVE', 8); hdr.write('fmt ', 12); hdr.writeUInt32LE(16, 16); hdr.writeUInt16LE(3, 20); hdr.writeUInt16LE(ch, 22);
  hdr.writeUInt32LE(SR, 24); hdr.writeUInt32LE(SR * 4 * ch, 28); hdr.writeUInt16LE(4 * ch, 32); hdr.writeUInt16LE(32, 34); hdr.write('data', 36); hdr.writeUInt32LE(body.length, 40); fs.writeFileSync(f, Buffer.concat([hdr, body])); };
const V7 = G.contrato === 've', DATA = path.join(OUT, 'data');
// 7g: medidas de audio con ffmpeg (ebur128 con pico real; silencedetect a −50 dB)
const medir = (f, af = '') => { const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', f, '-af', (af ? af + ',' : '') + 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1 << 28 }), t = r.stderr.slice(r.stderr.lastIndexOf('Summary:'));
  return { lufs: +/I:\s+(-?[\d.]+) LUFS/.exec(t)?.[1], pico: +/Peak:\s+(-?[\d.]+) dBFS/.exec(t)?.[1] }; };
const silencios = (f) => { const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', f, '-af', 'silencedetect=noise=-50dB:d=0.25', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1 << 28 });
  return [...r.stderr.matchAll(/silence_duration: ([\d.]+)/g)].map((m) => +m[1]); };
// 7g.3 puerta de audio: −10,5…−9,5 LUFS, pico real ≤ −1 dB, voz ≥ 12 LU sobre efectos+cama, 0 silencios > 0,25 s
const puertaAudio = (f, rel) => { const m = medir(f), sil = silencios(f), c = [
  ['volumen −10,5…−9,5 LUFS', m.lufs >= -10.5 && m.lufs <= -9.5, m.lufs + ' LUFS'], ['pico real ≤ −1 dB', m.pico <= -1, m.pico + ' dBTP'],
  ['voz ≥ 12 LU sobre efectos+cama', rel == null || rel >= 12, rel == null ? 'sin buses (solo MP4: ver data/puerta-audio.json)' : rel.toFixed(1) + ' LU'], ['0 silencios > 0,25 s', !sil.length, sil.length + (sil.length ? ' (' + sil.join(', ') + ' s)' : '')]];
  return { archivo: path.basename(f), ...m, voz_sobre_resto_LU: rel, silencios: sil, puerta: c.every((x) => x[1]) ? 'PASS' : 'FAIL', checks: c.map(([n, ok, v]) => `${ok ? 'OK  ' : 'FAIL'} ${n}: ${v}`) }; };
if (mp4G) { const prev = path.join(DATA, 'puerta-audio.json'), rel = fs.existsSync(prev) ? JSON.parse(fs.readFileSync(prev, 'utf8')).voz_sobre_resto_LU : null, P = puertaAudio(mp4G, rel); console.log(P.checks.join('\n') + '\npuerta audio MP4: ' + P.puerta); fs.writeFileSync(path.join(DATA, 'puerta-audio-mp4.json'), JSON.stringify(P, null, 1)); process.exit(P.puerta === 'PASS' ? 0 : 1); }
// 1 · voz
for (const L of G.lines) {
  const dst = path.join(VOZ, L.id + '.wav');
  if (vozDir) { fs.copyFileSync(path.join(vozDir, L.id + '.wav'), dst); continue; }
  const raw = path.join(VOZ, L.id + '.raw.wav');
  run('espeak-ng', ['-v', 'mb-es2', '-s', '150', '-w', raw, (L.tts || L.text).replace(/\.\.\.$/, '')]);
  run('ffmpeg', ['-v', 'error', '-y', '-i', raw, '-af', 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse', '-ar', String(SR), '-ac', '1', raw + '.t.wav']);
  const objetivo = durVoz3(L.tts || L.text) - 0.06, real = durDe(raw + '.t.wav');
  let r = real / objetivo; const tempos = []; while (r > 2) { tempos.push(2); r /= 2; } while (r < 0.5) { tempos.push(0.5); r /= 0.5; } tempos.push(r);
  run('ffmpeg', ['-v', 'error', '-y', '-i', raw + '.t.wav', '-af', tempos.map((x) => `atempo=${x.toFixed(4)}`).join(',') + `,apad=whole_dur=${objetivo + 0.06}`, '-ar', String(SR), '-ac', '1', dst]);
  fs.rmSync(raw); fs.rmSync(raw + '.t.wav');
}
// 2 · tiempos (los de la voz que quedó en build/voz: real en producción, modelo VOZ-3 en la muestra)
const { lineas, dur } = tiempos(G, { voz: VOZ });
// palabras: reales con --words (words.json de build_audio.py), si no repartidas por sílabas + pausa en comas
const words = palabras(G, lineas, wordsF ? JSON.parse(fs.readFileSync(wordsF, 'utf8')) : null);
fs.writeFileSync(path.join(OUT, 'timing.json'), JSON.stringify({ dur: +dur.toFixed(3), fuente: vozDir ? 'VOZ-3' : 'guia-estirada-a-modelo-VOZ-3', words_reales: !!wordsF, lines: lineas.map((x, i) => ({ i, text: G.lines[i].text, start: +x.s.toFixed(3), end: +x.e.toFixed(3) })), words }, null, 1));
// 7f: el reparto 2D/3D que aprobó el papel viaja con el guion (solo los guiones con contrato «ve», o sea v7): plano7 rechaza un beat 3D fuera de estas frases
const GOUT = G.contrato === 've' ? (() => { const R = reparto(G); return { ...G, reparto3d: { lineas: R.tomas.flatMap((t) => G.lines.slice(t.desde, t.hasta + 1).map((l) => l.id)), maxS: +R.maxS.toFixed(2) } }; })() : G;
fs.writeFileSync(path.join(OUT, 'guion.json'), JSON.stringify(GOUT, null, 1));

// 3 · mezcla: voz + capa de sonido de las cuentas (pregunta = subida corta, premio = toque, payoff = acorde) + cama baja
const N = Math.ceil((dur + 0.2) * SR);
if (V7) { // 7g.2 · v7: tres buses (voz, efectos, cama)
  const voz = new Float32Array(N), efx = new Float32Array(N), nrm = (x) => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ]/g, '');
  G.lines.forEach((L, i) => {
    const r = spawnSync('ffmpeg', ['-v', 'error', '-i', path.join(VOZ, L.id + '.wav'), '-f', 'f32le', '-ac', '1', '-ar', String(SR), '-'], { maxBuffer: 1 << 28 });
    const v = new Float32Array(r.stdout.buffer, r.stdout.byteOffset, r.stdout.length / 4), o = Math.round(lineas[i].s * SR);
    for (let k = 0; k < v.length && o + k < N; k++) voz[o + k] += v[k] * 0.9;
  });
  const GE = 0.12, ponerFx = (t, nombre, g = 1, ...arg) => { const x = EFECTOS[nombre](...arg), o = Math.max(0, Math.round(t * SR)); for (let k = 0; k < x.length && o + k < N; k++) efx[o + k] += x[k] * GE * g; };
  const QUE = { numero: 'tic', accion: 'golpe', sujeto: 'pop', objeto: 'pop', etiqueta: 'pop', lugar: 'barrido', fecha: 'ding' }, vistos = {};
  const tomas = reparto(G).tomas, en3d = (i) => tomas.some((t) => i >= t.desde && i <= t.hasta);
  G.lines.forEach((L, i) => {
    if (i) ponerFx(lineas[i].s - 0.12, 'barrido', 0.5);                                              // cambio de frase
    for (const v of L.ve || []) {                                                                    // un efecto por cada ve, en su palabra
      const w = words.find((x) => x.line === i && nrm(x.w) === nrm(v.en)) || words.find((x) => x.line === i), t = (w ? w.s : lineas[i].s), n = vistos[t.toFixed(2)] = (vistos[t.toFixed(2)] || 0) + 1;
      ponerFx(t + (n - 1) * 0.06, QUE[v.que] || 'pop', v.que === 'accion' ? 1.2 : 1, ...(v.que === 'objeto' ? [] : []));
    }
    if ((L.reabre || []).length) ponerFx(lineas[i].s - 0.3, 'latido', 1.2);
    if (L.payoff) ponerFx(lineas[i].e, 'ding', 1.2);
    if (en3d(i) && !en3d(i - 1)) { ponerFx(lineas[i].s, 'trueno', 1); }                                // toma 3D: trueno de entrada…
    if (en3d(i)) { const d = lineas[i].e - lineas[i].s; ponerFx(lineas[i].s, 'viento', 0.45, d); }       // …y viento mientras dura
  });
  const camaB = cama(dur + 0.2).map((x) => x * 0.1), pad = new Float32Array(N); pad.set(camaB.subarray(0, N));
  const f = (n) => path.join(DATA, n);
  wavF32(f('bus-voz.wav'), voz); wavF32(f('bus-efectos.wav'), efx); wavF32(f('bus-cama-cruda.wav'), pad);
  // la cama baja 12 dB bajo la voz (sidechain)
  run('ffmpeg', ['-v', 'error', '-y', '-i', f('bus-cama-cruda.wav'), '-i', f('bus-voz.wav'), '-filter_complex', '[0:a][1:a]sidechaincompress=threshold=0.0166:ratio=20:attack=30:release=400:makeup=1[d]', '-map', '[d]', '-c:a', 'pcm_f32le', f('bus-cama.wav')]);
  fs.rmSync(f('bus-cama-cruda.wav'));
  const MIXF = '[0:a][1:a][2:a]amix=inputs=3:normalize=0:duration=longest';
  run('ffmpeg', ['-v', 'error', '-y', '-i', f('bus-voz.wav'), '-i', f('bus-efectos.wav'), '-i', f('bus-cama.wav'), '-filter_complex', MIXF + ',acompressor=threshold=0.02:ratio=8:attack=3:release=80:makeup=24[m]', '-map', '[m]', '-c:a', 'pcm_f32le', f('mix-crudo.wav')]);
  // normalización en dos pasadas hacia −10 LUFS con pico real ≤ −1 dB MEDIDO EN EL MP4. Pasada 1: mide la mezcla comprimida. Pasada 2: limitador de pico + ganancia + saturador atan, y re-mide pasando la mezcla por el mismo
  // AAC 192k de capture-v2.mjs (el AAC sube el pico real ~1,3 dB). La ganancia se barre de 0 a 30 dB (el saturador acota el pico, así que no es monótono): la que da más sonoridad con pico en el MP4 ≤ −1,05 dB y sin pasar de −10 LUFS. Medido con la voz guía: entre sonoridad y pico real
  // hay ≥ ~10 dB aun con limitador + saturador (loudnorm y alimiter solos dan 17 dB), y −10 LUFS con ≤ −1 dBTP pide ≤ 9: gana el pico, y la puerta de volumen dice cuánto falta.
  const norm = (g) => run('ffmpeg', ['-v', 'error', '-y', '-i', f('mix-crudo.wav'), '-af', `alimiter=limit=0.35:level=0:attack=5:release=50,volume=${g.toFixed(3)}dB,asoftclip=type=atan:threshold=0.25:output=2.0`, '-ar', String(SR), '-ac', '2', '-c:a', 'pcm_f32le', f('mix.wav')]);
  const enAac = () => { const t = f('mix-aac.m4a'); run('ffmpeg', ['-v', 'error', '-y', '-i', f('mix.wav'), '-c:a', 'aac', '-b:a', '192k', t]); const M = medir(t); fs.rmSync(t); return M; };
  const p1 = medir(f('mix-crudo.wav')); let mejor = null;
  for (let g = 0; g <= 30; g += 2) { norm(g); const M = enAac(); if (M.pico <= -1.05 && M.lufs <= -9.5 && (!mejor || M.lufs > mejor.M.lufs)) mejor = { g, M }; }
  for (let g = mejor.g - 1; g <= mejor.g + 3; g += 0.25) { norm(g); const M = enAac(); if (M.pico <= -1.05 && M.lufs <= -9.5 && M.lufs > mejor.M.lufs) mejor = { g, M }; }
  const sat = { gan_dB: mejor.g, pasada1: p1, mp4: mejor.M }; norm(sat.gan_dB);
  fs.rmSync(f('mix-crudo.wav'));
  // voz contra efectos+cama, mismo bus y misma ganancia: diferencia de sonoridad integrada
  run('ffmpeg', ['-v', 'error', '-y', '-i', f('bus-efectos.wav'), '-i', f('bus-cama.wav'), '-filter_complex', '[0:a][1:a]amix=inputs=2:normalize=0:duration=longest[m]', '-map', '[m]', '-c:a', 'pcm_f32le', f('bus-resto.wav')]);
  const bv = medir(f('bus-voz.wav')), be = medir(f('bus-efectos.wav')), bc = medir(f('bus-cama.wav')), br = medir(f('bus-resto.wav')); fs.rmSync(f('bus-resto.wav'));
  run('ffmpeg', ['-v', 'error', '-y', '-i', f('mix.wav'), '-c:a', 'aac', '-b:a', '192k', f('mix-aac.m4a')]); const P = puertaAudio(f('mix-aac.m4a'), +(bv.lufs - br.lufs).toFixed(2)); fs.rmSync(f('mix-aac.m4a')); P.archivo = 'mix.wav → AAC 192k (como el MP4)'; P.saturador = sat; P.buses = { voz: bv, efectos: be, cama_con_duck: bc, efectos_mas_cama: br };
  fs.writeFileSync(f('puerta-audio.json'), JSON.stringify(P, null, 1)); console.log(P.checks.join('\n') + '\npuerta audio: ' + P.puerta); if (P.puerta !== 'PASS') process.exitCode = 1;
} else {
const mix = new Float32Array(N);
G.lines.forEach((L, i) => {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', path.join(VOZ, L.id + '.wav'), '-f', 'f32le', '-ac', '1', '-ar', String(SR), '-'], { maxBuffer: 1 << 28 });
  const v = new Float32Array(r.stdout.buffer, r.stdout.byteOffset, r.stdout.length / 4), o = Math.round(lineas[i].s * SR);
  for (let k = 0; k < v.length && o + k < N; k++) mix[o + k] += v[k] * 0.9;
});
const tono = (t0, f0, f1, dd, amp) => { const o = Math.round(t0 * SR), n = Math.round(dd * SR); let ph = 0;
  for (let k = 0; k < n && o + k < N; k++) { const u = k / n, f = f0 + (f1 - f0) * u; ph += 2 * Math.PI * f / SR; mix[o + k] += Math.sin(ph) * amp * Math.min(1, k / (0.01 * SR)) * Math.pow(1 - u, 2.2); } };
G.lines.forEach((L, i) => {
  if ((L.abre || []).length || (L.reabre || []).length) tono(lineas[i].s - 0.05, 300, 620, 0.32, 0.05);
  if (L.payoff) { for (const f of [523, 659, 784]) tono(lineas[i].e, f, f, 0.9, 0.035); }
  else if ((L.premio || 0) >= 2) tono(lineas[i].e - 0.05, 1320, 1180, 0.16, 0.045);
});
for (let k = 0; k < N; k++) { const t = k / SR; mix[k] += 0.012 * (Math.sin(2 * Math.PI * 55 * t) + 0.6 * Math.sin(2 * Math.PI * 82.4 * t)) * (0.7 + 0.3 * Math.sin(2 * Math.PI * 0.07 * t)); }
const crudo = path.join(OUT, 'data', 'mix-crudo.wav'); wavF32(crudo, mix);
run('ffmpeg', ['-v', 'error', '-y', '-i', crudo, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', String(SR), '-ac', '2', path.join(OUT, 'data', 'mix.wav')]); fs.rmSync(crudo);
}
const R = cuentas(G, { voz: VOZ });
console.log(`${G.id}: ${G.lines.length} frases, ${dur.toFixed(2)} s, voz ${vozDir ? 'VOZ-3' : 'GUÍA (no VOZ-3)'}, cuentas ${R.estado}${R.fail.length ? ' · ' + R.fail.join(' · ') : ''}`);
