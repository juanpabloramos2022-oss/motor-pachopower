#!/usr/bin/env python3
"""check-identidad.py — veto de coherencia de identidad para la puerta (tanda 4). Solo stdlib + ffmpeg.

Dos entradas posibles:
  A) --registro identidad.json   resultado de check-identidad.mjs (MODO REGISTRO: el fiable). Se lee y se devuelve.
  B) --mp4 video.mp4 --decl decl.json   MODO MP4 (heurístico) para videos SIN registro (p. ej. los ya publicados).
     decl = {formato, escenas:[{id,t0,t1,mundo,heroeCaja:{x,y,w,h}}], subtitulo:{zona:'top'|'bottom'}}
     Si una escena no trae heroeCaja, se usa la caja `hero` de la línea del script.json (--script), la misma que ya
     exige check-captions.mjs.

Modo MP4, por escena (3 muestras): dentro de la caja del héroe se separa el fondo (paleta del anillo de 24 px
alrededor de la caja) de lo que es figura.
  · Stick: la figura tiene que ser tinta (o papel de la cabeza). Píxeles de figura que no son tinta, papel ni mezcla
    tinta↔fondo = «relleno ajeno» (ropa, piel, color). FAIL si > 12 % de la caja; FAIL si hay > 3 % de tono de piel
    humana (regla RGB de Kovac) — el Stick no tiene piel.
  · Inside Out: FAIL si el traje azul noche + huesos cian no llega al 8 % de la caja.
  · Mundo claro/oscuro: mediana de luminancia fuera de la franja del subtítulo.  · Tercio inferior: detalle y movimiento.
  · Frame 0 y firma del subtítulo: NO verificables sin registro → se informan como ALERTA (no se inventa un PASS).
Salida JSON; exit 1 = FAIL.
"""
import argparse, json, math, subprocess, sys
from pathlib import Path

W, H = 540, 960                    # análisis a media resolución; las cajas vienen en px de 1080×1920
K = W / 1080
TINTA = (0x1B, 0x22, 0x30)
NAVY, NAVY2, CIAN = (0x17, 0x30, 0x5A), (0x0F, 0x21, 0x42), (0x7F, 0xE3, 0xF5)
U = {"stick_ajeno_max": 0.12, "stick_piel_max": 0.03, "io_rayos_min": 0.08, "claro_min": 0.25, "oscuro_max": 0.12,
     "tercio_detalle_min": 0.018, "tercio_mov_min": 1.2, "tercio_vacio_max": 0.5}


def frame(mp4, t):
    r = subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-ss", f"{t:.3f}", "-i", str(mp4), "-frames:v", "1",
                        "-vf", f"scale={W}:{H}:flags=area", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True)
    if r.returncode or len(r.stdout) < W * H * 3:
        raise SystemExit(f"FAIL leyendo {mp4} en t={t}")
    return r.stdout


def px(b, x, y):
    i = (y * W + x) * 3
    return b[i], b[i + 1], b[i + 2]


def lin(v):
    v /= 255
    return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4


def lum(p):
    return 0.2126 * lin(p[0]) + 0.7152 * lin(p[1]) + 0.0722 * lin(p[2])


def d1(a, b):
    return abs(a[0] - b[0]) + abs(a[1] - b[1]) + abs(a[2] - b[2])


def piel_humana(p):   # Kovac et al. 2003, luz diurna
    r, g, b = p
    return r > 95 and g > 40 and b > 20 and max(p) - min(p) > 15 and abs(r - g) > 15 and r > g and r > b


def mezcla(p, a, b):  # residuo de p contra la mezcla α·a + (1−α)·b
    d = [a[i] - b[i] for i in range(3)]
    dd = sum(x * x for x in d)
    al = 1.0 if dd < 1 else max(0.0, min(1.0, sum((p[i] - b[i]) * d[i] for i in range(3)) / dd))
    return math.sqrt(sum((p[i] - (b[i] + al * d[i])) ** 2 for i in range(3)))


def paleta_anillo(b, caja, n=8, ancho=24):
    x0, y0 = int(caja["x"] * K), int(caja["y"] * K)
    x1, y1 = int((caja["x"] + caja["w"]) * K), int((caja["y"] + caja["h"]) * K)
    r = max(4, int(ancho * K)); cuenta = {}
    for y in range(max(0, y0 - r), min(H, y1 + r), 2):
        for x in range(max(0, x0 - r), min(W, x1 + r), 2):
            if x0 <= x < x1 and y0 <= y < y1:
                continue
            p = px(b, x, y); q = (p[0] >> 4, p[1] >> 4, p[2] >> 4)
            cuenta[q] = cuenta.get(q, 0) + 1
    top = sorted(cuenta.items(), key=lambda kv: (-kv[1], kv[0]))
    pal = [(q[0] * 16 + 8, q[1] * 16 + 8, q[2] * 16 + 8) for q, _ in top]
    # el anillo puede tocar al propio héroe (brazos abiertos): sus colores de piel NO son fondo
    piel = (TINTA, NAVY, NAVY2, CIAN, (255, 255, 255))
    return [c for c in pal if min(d1(c, q) for q in piel) > 60][:n]


def analizar_caja(b, caja, formato):
    pal = paleta_anillo(b, caja)
    x0, y0 = max(0, int(caja["x"] * K)), max(0, int(caja["y"] * K))
    x1, y1 = min(W, int((caja["x"] + caja["w"]) * K)), min(H, int((caja["y"] + caja["h"]) * K))
    n = ajeno = piel = rayos = 0
    for y in range(y0, y1, 2):
        for x in range(x0, x1, 2):
            p = px(b, x, y); n += 1
            if any(d1(p, c) < 46 for c in pal):
                continue                                         # fondo
            if piel_humana(p) and not any(d1(p, c) < 90 for c in pal):
                piel += 1
            if d1(p, NAVY) < 70 or d1(p, NAVY2) < 60 or d1(p, CIAN) < 80:
                rayos += 1
            if formato == "stick":
                if d1(p, TINTA) < 80 or min(p) > 225:
                    continue                                     # tinta o papel de la cabeza
                if min(mezcla(p, TINTA, c) for c in pal) < 26 or min(mezcla(p, (255, 255, 255), c) for c in pal) < 26:
                    continue                                     # borde suavizado tinta/papel sobre el fondo
                ajeno += 1
    n = max(1, n)
    return {"ajeno": round(ajeno / n, 4), "piel": round(piel / n, 4), "rayosX": round(rayos / n, 4)}


def mundo(b, zona):
    # caja del subtítulo (zona top/bottom de caption-zone.js, 2 líneas + pill) en px de 540×960: no es el mundo
    ey = (140, 290) if zona == "top" else (600, 760)
    ls = sorted(lum(px(b, x, y)) for y in range(0, H, 4) for x in range(0, W, 4) if not (ey[0] <= y < ey[1] and 25 <= x < 445))
    return round(ls[len(ls) // 2], 4)


def tercio(b, otro):
    y0, y1 = int(1280 * K), int(1540 * K)
    L = lambda bb, x, y: 0.299 * bb[(y * W + x) * 3] + 0.587 * bb[(y * W + x) * 3 + 1] + 0.114 * bb[(y * W + x) * 3 + 2]
    det = n = mov = 0
    for y in range(y0 + 1, y1 - 1, 2):
        for x in range(1, W - 1, 2):
            if math.hypot(L(b, x + 1, y) - L(b, x - 1, y), L(b, x, y + 1) - L(b, x, y - 1)) > 24:
                det += 1
            i = (y * W + x) * 3
            mov += (abs(b[i] - otro[i]) + abs(b[i + 1] - otro[i + 1]) + abs(b[i + 2] - otro[i + 2])) / 3
            n += 1
    return round(det / n, 4), round(mov / n, 3)


def modo_mp4(mp4, decl, script=None):
    fails, alertas, medidas = [], [], []
    fmt = decl.get("formato")
    if fmt not in ("stick", "insideOut", "mapa"):
        return {"modo": "mp4", "veredicto": "FAIL", "fails": [f"formato «{fmt}» fuera del contrato"], "alertas": [], "medidas": []}
    lineas = (script or {}).get("lines") or []
    zona = (decl.get("subtitulo") or {}).get("zona", "top")
    vacios = total = 0
    for e in decl.get("escenas") or []:
        caja = e.get("heroeCaja")
        if not caja:
            for ln in lineas:
                if ln.get("start") is not None and ln.get("hero") and e["t0"] <= ln["start"] < e["t1"]:
                    caja = ln["hero"]; break
        ts = [e["t0"] + (e["t1"] - e["t0"]) * f for f in (0.2, 0.5, 0.8)]
        for t in ts:
            b = frame(mp4, t); o = frame(mp4, max(0.0, t - 0.5)); m = {"escena": e["id"], "t": round(t, 3)}
            if caja and fmt != "mapa" and e.get("heroe", True):
                m.update(analizar_caja(b, caja, fmt))
            m["mundo"] = mundo(b, zona); m["tercio_detalle"], m["tercio_mov"] = tercio(b, o)
            medidas.append(m); total += 1
            if m["tercio_detalle"] < U["tercio_detalle_min"] and m["tercio_mov"] < U["tercio_mov_min"]:
                vacios += 1
        if fmt != "mapa" and e.get("heroe", True):
            ms = [m for m in medidas if m["escena"] == e["id"] and "ajeno" in m]
            if not caja:
                fails.append(f"escena {e['id']}: sin caja de héroe declarada (heroeCaja o hero del script): fail-closed")
            elif fmt == "stick":
                aj, pi, rx = max(m["ajeno"] for m in ms), max(m["piel"] for m in ms), max(m["rayosX"] for m in ms)
                if aj > U["stick_ajeno_max"]:
                    fails.append(f"escena {e['id']}: {aj * 100:.0f} % de la caja del héroe es relleno ajeno a la tinta (ropa/color) en un Stick")
                if pi > U["stick_piel_max"]:
                    fails.append(f"escena {e['id']}: {pi * 100:.1f} % de tono de piel humana en la caja del héroe: el Stick no tiene piel")
                if rx > 0.15:
                    fails.append(f"escena {e['id']}: piel rayos X ({rx * 100:.0f} %) en un video Stick")
            elif fmt == "insideOut":
                rx = min(m["rayosX"] for m in ms)
                if rx < U["io_rayos_min"]:
                    fails.append(f"escena {e['id']}: sin piel rayos X en la caja del héroe ({rx * 100:.1f} % < {U['io_rayos_min'] * 100:.0f} %)")
        ms_e = [m for m in medidas if m["escena"] == e["id"]]
        med = sorted(m["mundo"] for m in ms_e)[len(ms_e) // 2]
        if e.get("mundo") == "claro" and med < U["claro_min"]:
            fails.append(f"escena {e['id']}: declarada clara y mide {med}")
        if e.get("mundo") == "oscuro" and med > U["oscuro_max"]:
            fails.append(f"escena {e['id']}: declarada oscura y mide {med}")
        if e.get("mundo") not in ("claro", "oscuro"):
            fails.append(f"escena {e['id']}: mundo sin declarar (claro/oscuro)")
    if total and vacios / total > U["tercio_vacio_max"]:
        fails.append(f"tercio inferior vacío en {vacios}/{total} muestras")
    alertas.append("modo MP4: firma del subtítulo y plantilla de frame 0 no verificables sin registro (instrumentarOP)")
    return {"modo": "mp4", "veredicto": "FAIL" if fails else "ALERTA", "fails": fails, "alertas": alertas, "medidas": medidas}


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--registro"); ap.add_argument("--mp4"); ap.add_argument("--decl"); ap.add_argument("--script")
    a = ap.parse_args(argv)
    if a.registro:
        r = json.loads(Path(a.registro).read_text(encoding="utf-8")); r.pop("muestras", None); r["modo"] = "registro"
    elif a.mp4 and a.decl:
        r = modo_mp4(a.mp4, json.loads(Path(a.decl).read_text(encoding="utf-8")),
                     json.loads(Path(a.script).read_text(encoding="utf-8")) if a.script else None)
    else:
        ap.error("--registro identidad.json  o  --mp4 video.mp4 --decl decl.json")
    print(json.dumps(r, ensure_ascii=False, indent=1))
    return 1 if r["veredicto"] == "FAIL" else 0


if __name__ == "__main__":
    sys.exit(main())
