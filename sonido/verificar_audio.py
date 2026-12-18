#!/usr/bin/env python3
"""verificar_audio.py — puerta de sonido ejecutable (tanda 3). Mide; no supone.

  python3 -I sonido/verificar_audio.py master.(wav|mp4) [--stems carpeta] [--lufs -14] [--tp -1.5]

Sobre el archivo final (WAV o el MP4 ya con AAC, que es lo que sube):
  · loudness integrado (ebur128)           FAIL si |I − objetivo| > 1,0 LU · ALERTA > 0,5
  · true peak (ebur128 peak=true)          FAIL si > −1,0 dBTP · ALERTA si > objetivo (−1,5)
  · aire muerto                            FAIL si hay ≥ 0,8 s seguidos por debajo de −45 dBFS RMS (pantalla muerta en audio)
  · costura del bucle                      ALERTA si el salto de nivel fin→inicio supera 6 dB (se oye el corte al reiniciar)
Con --stems (los que escribe mezcla.py: voz.wav, fondo.wav, efectos.wav, estructura.json):
  · voz sobre fondo en cada frase           FAIL si la mediana < 10 dB · ALERTA < 14 dB (inteligibilidad en celular)
  · silencio diseñado                       FAIL si el fondo en la pausa no cae ≥ 20 dB contra los 0,6 s previos
  · fondo vivo                              ALERTA si el fondo es mudo (< −60 dBFS) en más del 30 % del video
Exit 1 = FAIL (no entregar). Imprime JSON con cada medida.
"""
import argparse, json, math, re, subprocess, sys
from array import array
from operator import mul
from pathlib import Path

SRA = 8000      # análisis de nivel a 8 kHz mono (RMS); el loudness y el true peak se miden a tasa completa


def pcm(path):
    r = subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-i", str(path), "-ac", "1", "-ar", str(SRA), "-f", "s16le", "-"], capture_output=True)
    if r.returncode: sys.exit("FAIL leyendo " + str(path))
    a = array("h"); a.frombytes(r.stdout); return a


def rms_db(a, t0, t1):
    i0, i1 = max(0, int(t0 * SRA)), min(len(a), int(t1 * SRA))
    if i1 <= i0: return -120.0
    b = a[i0:i1]; ms = sum(map(mul, b, b)) / len(b)
    return 10 * math.log10(max(ms, 1e-3) / 32768.0 ** 2)


def loudness(path):
    r = subprocess.run(["ffmpeg", "-nostdin", "-hide_banner", "-i", str(path), "-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-"], capture_output=True, text=True)
    txt = r.stderr[r.stderr.rfind("Summary:"):]
    g = lambda pat: (lambda m: float(m.group(1)) if m else None)(re.search(pat, txt, re.S))
    return {"I": g(r"I:\s+(-?[\d.]+) LUFS"), "LRA": g(r"LRA:\s+(-?[\d.]+) LU"), "TP": g(r"Peak:\s+(-?[\d.]+) dBFS")}


def verificar(master, stems=None, lufs=-14.0, tp=-1.5):
    fails, alertas, med = [], [], {}
    lu = loudness(master); med["loudness"] = lu
    if lu["I"] is None: fails.append("sin medida de loudness (¿audio?)")
    else:
        if abs(lu["I"] - lufs) > 1.0: fails.append(f"loudness {lu['I']} LUFS fuera de {lufs}±1")
        elif abs(lu["I"] - lufs) > 0.5: alertas.append(f"loudness {lu['I']} LUFS a más de 0,5 LU de {lufs}")
    if lu["TP"] is not None:
        if lu["TP"] > -1.0: fails.append(f"true peak {lu['TP']} dBTP > −1,0")
        elif lu["TP"] > tp: alertas.append(f"true peak {lu['TP']} dBTP > {tp}")
    a = pcm(master); D = len(a) / SRA; med["duracion_s"] = round(D, 3)
    # aire muerto: ventanas de 100 ms
    run, peor = 0, 0
    for k in range(int(D * 10)):
        if rms_db(a, k / 10, (k + 1) / 10) < -45: run += 1; peor = max(peor, run)
        else: run = 0
    med["aire_muerto_max_s"] = peor / 10
    if peor >= 8: fails.append(f"{peor / 10:.1f} s seguidos por debajo de −45 dBFS (aire muerto)")
    # costura: nivel de los últimos 0,3 s contra los primeros 0,3 s (sin voz al borde: es el fondo lo que suena)
    fin, ini = rms_db(a, D - 0.3, D), rms_db(a, 0, 0.3); med["costura_db"] = round(fin - ini, 2)
    if abs(fin - ini) > 6: alertas.append(f"costura del bucle: salto de {fin - ini:+.1f} dB al reiniciar")
    if stems:
        S = Path(stems); est = json.loads((S / "estructura.json").read_text())
        voz, fondo = pcm(S / "voz.wav"), pcm(S / "fondo.wav")
        rel = []
        for t0, t1 in est["lineas"]:
            v = rms_db(voz, t0, t1)
            # el fondo se mide en la misma frase sin las ventanas de silencio diseñado
            f = rms_db(fondo, t0, t1)
            if v > -60: rel.append(v - f)
        rel.sort(); med["voz_sobre_fondo_db"] = {"mediana": round(rel[len(rel) // 2], 1) if rel else None, "minimo": round(rel[0], 1) if rel else None}
        if rel:
            if rel[len(rel) // 2] < 10: fails.append(f"voz sobre fondo {rel[len(rel) // 2]:.1f} dB (< 10): la voz no se entiende en celular")
            elif rel[len(rel) // 2] < 14: alertas.append(f"voz sobre fondo {rel[len(rel) // 2]:.1f} dB (< 14)")
        caidas = []
        for t0, t1 in est["pausas"]:
            antes, dentro = rms_db(fondo, t0 - 0.6, t0 - 0.05), rms_db(fondo, t0 + 0.06, t1 - 0.03)
            caidas.append(round(antes - dentro, 1))
            if antes - dentro < 20: fails.append(f"silencio diseñado en {t0:.2f}s cae solo {antes - dentro:.1f} dB (< 20)")
        med["silencio_diseñado_caida_db"] = caidas
        mudo = sum(1 for k in range(int(D * 10)) if rms_db(fondo, k / 10, (k + 1) / 10) < -60) / max(1, int(D * 10))
        med["fondo_mudo_pct"] = round(100 * mudo, 1)
        if mudo > 0.3: alertas.append(f"fondo mudo en {100 * mudo:.0f} % del video (sin ambiente ni cama)")
    return {"archivo": str(master), "medidas": med, "alertas": alertas, "fails": fails,
            "veredicto": "FAIL - NO ENTREGAR" if fails else ("PASS con alertas" if alertas else "PASS")}


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("master"); ap.add_argument("--stems")
    ap.add_argument("--lufs", type=float, default=-14.0); ap.add_argument("--tp", type=float, default=-1.5)
    a = ap.parse_args(); r = verificar(a.master, a.stems, a.lufs, a.tp)
    print(json.dumps(r, ensure_ascii=False, indent=1)); sys.exit(1 if r["fails"] else 0)
