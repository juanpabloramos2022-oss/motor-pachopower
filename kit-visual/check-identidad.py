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
  · Stick (si no hay caja declarada, el palito se DETECTA: componente de tinta neutra más alto, ≥ 14 % del cuadro):
    la figura es tinta con cara blanca mínima. FAIL si > 20 % de la caja es «relleno ajeno» (ni tinta ni cara ni mezcla
    con el fondo: ropa, piel, color), si hay > 3 % de tono de piel humana (Kovac), si > 20 % de la figura es blanca
    (cabeza blanca) o si la tinta se separa < 24 (L1) del fondo. Calibrado contra el video 3 real (Anticitera).
  · Inside Out: FAIL si el traje azul noche + huesos cian no llega al 8 % de la caja.
  · Mundo claro/oscuro: mediana de luminancia fuera de la franja del subtítulo.  · Tercio inferior: detalle y movimiento.
  · Frame 0 y firma del subtítulo: NO verificables sin registro → se informan como ALERTA (no se inventa un PASS).
Salida JSON; exit 1 = FAIL.
"""
import argparse, json, math, subprocess, sys
from pathlib import Path

W, H = 540, 960                    # análisis a media resolución; las cajas vienen en px de 1080×1920
K = W / 1080
TINTA = (0x1C, 0x1C, 0x22)          # P.ink de kit-stick.js (video 3)
NAVY, NAVY2, CIAN = (0x17, 0x30, 0x5A), (0x0F, 0x21, 0x42), (0x7F, 0xE3, 0xF5)
U = {"stick_cabeza_min": 0.45, "stick_ajeno_max": 0.2, "stick_piel_max": 0.03, "stick_blanco_max": 0.2, "stick_separacion_min": 24, "io_rayos_min": 0.08, "claro_min": 0.25, "oscuro_max": 0.12,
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


def piel_humana(p):   # Kovac et al. 2003 (luz diurna) + saturación de piel real: madera y bronce no son piel
    r, g, b = p
    s = (max(p) - min(p)) / max(p) if max(p) else 0
    return r > 95 and g > 40 and b > 20 and max(p) - min(p) > 15 and abs(r - g) > 15 and r > g and r > b and 0.15 <= s <= 0.55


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
    out = [c for c in pal if min(d1(c, q) for q in piel) > 60][:n]
    # noche cerrada: el fondo puede estar a menos de 60 del azul del traje; entonces basta con no ser tinta ni blanco
    return out or [c for c in pal if d1(c, TINTA) > 24 and min(c) < 225][:n] or [(128, 128, 128)]


def detectar_palito(b):
    """caja (px 1080×1920) del palito más alto: componente conexo de píxeles de TINTA (L1 < 32 contra P.ink y neutros) cuya
    altura sea ≥ 14 % del cuadro. Sin cajas declaradas, así se encuentra al héroe Stick en un MP4."""
    paso, w, h = 2, W // 2, H // 2
    tinta = bytearray(w * h)
    for y in range(h):
        for x in range(w):
            q = px(b, x * paso, y * paso)
            if d1(q, TINTA) < 32 and max(q) - min(q) < 16:      # tinta = oscura Y NEUTRA (el azul noche del mundo no lo es)
                tinta[y * w + x] = 1
    visto, mejor = bytearray(w * h), None
    for i0 in range(w * h):
        if not tinta[i0] or visto[i0]:
            continue
        pila, x0, y0, x1, y1, n, pts = [i0], w, h, 0, 0, 0, []
        visto[i0] = 1
        while pila:
            i = pila.pop(); y, x = divmod(i, w); n += 1; pts.append((x, y))
            x0, y0, x1, y1 = min(x0, x), min(y0, y), max(x1, x), max(y1, y)
            for j in (i - 1, i + 1, i - w, i + w):
                if 0 <= j < w * h and tinta[j] and not visto[j] and abs((j % w) - x) <= 1:
                    visto[j] = 1; pila.append(j)
        alto = (y1 - y0 + 1) / h
        if alto >= 0.14 and (mejor is None or alto > mejor[0]):
            # el cuerpo de person() ocupa ±0,34 de su altura alrededor de la CABEZA: si el brazo toca un objeto de tinta
            # (el eje de un dial), la caja no se estira hasta él
            cab = [x for x, y in pts if y <= y0 + (y1 - y0) * 0.18]
            hx = sum(cab) / len(cab); half = (y1 - y0 + 1) * 0.36
            # CABEZA DE TINTA: en person() la cabeza es un disco lleno (r = 0,105·h). Se mide qué fracción del cuadrado
            # de la cabeza es tinta: disco lleno ≈ 0,6–0,8; contorno de una cara ilustrada o cabeza blanca ≈ 0,1–0,3
            r = max(2, int((y1 - y0 + 1) * 0.105)); cy = y0 + r; llenos = tot = 0
            for yy in range(max(0, cy - r), min(h, cy + r + 1)):
                for xx in range(max(0, int(hx) - r), min(w, int(hx) + r + 1)):
                    tot += 1; llenos += tinta[yy * w + xx]
            mejor = (alto, max(x0, hx - half), y0, min(x1, hx + half), y1, round(llenos / max(1, tot), 3))
    if not mejor:
        return None
    _, x0, y0, x1, y1, cabeza = mejor; f = paso / K
    # franja pegada a la tinta (±8 celdas de 2 px = ±16 px a 540): ahí estaría una toga o ropa dibujada encima
    r, cerca = 8, bytearray(w * h)
    for y in range(max(0, int(y0) - r), min(h, int(y1) + r + 1)):
        for x in range(max(0, int(x0) - r), min(w, int(x1) + r + 1)):
            if tinta[y * w + x]:
                for yy in range(max(0, y - r), min(h, y + r + 1), 2):
                    base = yy * w
                    for xx in range(max(0, x - r), min(w, x + r + 1), 2):
                        cerca[base + xx] = 1
    return {"x": x0 * f - 12, "y": y0 * f - 12, "w": (x1 - x0 + 1) * f + 24, "h": (y1 - y0 + 1) * f + 24, "cabeza_tinta": cabeza,
            "_cerca": lambda X, Y: cerca[min(h - 1, Y // paso) * w + min(w - 1, X // paso)] or cerca[min(h - 1, Y // paso + 1) * w + min(w - 1, X // paso)]}


def separacion(b, caja):
    x0, y0 = int(caja["x"] * K), int(caja["y"] * K); x1, y1 = int((caja["x"] + caja["w"]) * K), int((caja["y"] + caja["h"]) * K)
    r, ds = 12, []
    for y in range(max(0, y0 - r), min(H, y1 + r), 2):
        for x in range(max(0, x0 - r), min(W, x1 + r), 2):
            if not (x0 <= x < x1 and y0 <= y < y1):
                ds.append(d1(px(b, x, y), TINTA))
    ds.sort()
    return ds[len(ds) // 2] if ds else None


def analizar_caja(b, caja, formato):
    pal = paleta_anillo(b, caja)
    x0, y0 = max(0, int(caja["x"] * K)), max(0, int(caja["y"] * K))
    x1, y1 = min(W, int((caja["x"] + caja["w"]) * K)), min(H, int((caja["y"] + caja["h"]) * K))
    n = ajeno = piel = rayos = figura = blanco = 0
    cerca = caja.get("_cerca")
    for y in range(y0, y1, 2):
        for x in range(x0, x1, 2):
            if cerca and not cerca(x, y):
                continue                                         # palito detectado: solo la franja pegada a la tinta
            p = px(b, x, y); n += 1
            if d1(p, TINTA) < 32 and max(p) - min(p) < 16:
                figura += 1; continue                            # tinta neutra: figura (antes que el fondo: de noche el fondo queda cerca)
            if any(d1(p, c) < 46 for c in pal):
                continue                                         # fondo
            figura += 1
            if min(p) > 225:
                blanco += 1
            if piel_humana(p) and not any(d1(p, c) < 90 for c in pal):
                piel += 1
            if (formato != "stick" and (d1(p, NAVY) < 70 or d1(p, NAVY2) < 60)) or d1(p, CIAN) < 80:
                rayos += 1                                       # en Stick solo cuenta el cian de los huesos: el azul noche es del MUNDO
            if formato == "stick":
                if d1(p, TINTA) < 80 or min(p) > 225:
                    continue                                     # tinta o papel de la cabeza
                if min(mezcla(p, TINTA, c) for c in pal) < 26 or min(mezcla(p, (255, 255, 255), c) for c in pal) < 26:
                    continue                                     # borde suavizado tinta/papel sobre el fondo
                ajeno += 1
    n = max(1, n)
    return {"ajeno": round(ajeno / n, 4), "piel": round(piel / n, 4), "rayosX": round(rayos / n, 4), "blanco": round(blanco / max(1, figura), 4),
            "separacion": separacion(b, caja)}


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
    ALIAS = {"mapa": "mapShorts", "map-shorts": "mapShorts", "paper-atlas": "paperAtlas", "inside-out": "insideOut", "stick-story": "stick"}
    PROT = {"stick": ["persona", "animal", "objeto"], "insideOut": ["persona", "animal", "cuerpo", "objeto"],
            "paperAtlas": ["mapa", "objeto", "animal", "persona"], "mapShorts": ["mapa"]}
    fmt = ALIAS.get(decl.get("formato"), decl.get("formato"))
    if fmt not in PROT:
        return {"modo": "mp4", "veredicto": "FAIL", "fails": [f"formato «{fmt}» fuera del contrato"], "alertas": [], "medidas": []}
    lineas = (script or {}).get("lines") or []
    zona = (decl.get("subtitulo") or {}).get("zona", "top")
    vacios = total = 0
    for e in decl.get("escenas") or []:
        pr = e.get("protagonista") or ("persona" if fmt in ("stick", "insideOut") else "mapa")
        if pr not in PROT[fmt]:
            fails.append(f"escena {e['id']}: protagonista «{pr}» no es del formato {fmt}")
        e = {**e, "heroe": pr == "persona" and fmt in ("stick", "insideOut")}
        if pr not in ("persona", "mapa"):
            alertas.append(f"escena {e['id']}: protagonista {pr}: su pieza de catálogo solo se verifica con registro")
        caja = e.get("heroeCaja")
        if not caja:
            for ln in lineas:
                if ln.get("start") is not None and ln.get("hero") and e["t0"] <= ln["start"] < e["t1"]:
                    caja = ln["hero"]; break
        ts = [e["t0"] + (e["t1"] - e["t0"]) * f for f in (0.2, 0.5, 0.8)]
        for t in ts:
            b = frame(mp4, t); o = frame(mp4, max(0.0, t - 0.5)); m = {"escena": e["id"], "t": round(t, 3)}
            c = caja
            if not c and fmt == "stick" and e.get("heroe", True):
                c = detectar_palito(b); m["caja_detectada"] = bool(c)
            if c and e.get("heroe", True):
                m.update(analizar_caja(b, c, fmt))
                if "cabeza_tinta" in c:
                    m["cabeza_tinta"] = c["cabeza_tinta"]
            m["mundo"] = mundo(b, zona); m["tercio_detalle"], m["tercio_mov"] = tercio(b, o)
            medidas.append(m); total += 1
            if m["tercio_detalle"] < U["tercio_detalle_min"] and m["tercio_mov"] < U["tercio_mov_min"]:
                vacios += 1
        if e.get("heroe", True):
            ms = [m for m in medidas if m["escena"] == e["id"] and "ajeno" in m]
            if not ms:
                fails.append(f"escena {e['id']}: no se encontró al héroe (ni caja declarada ni palito de tinta detectable): fail-closed")
            elif fmt == "stick":
                aj, pi, rx = max(m["ajeno"] for m in ms), max(m["piel"] for m in ms), max(m["rayosX"] for m in ms)
                bl = max(m["blanco"] for m in ms); seps = [m["separacion"] for m in ms if m.get("separacion") is not None]
                cab = [m["cabeza_tinta"] for m in ms if "cabeza_tinta" in m]
                if cab and sorted(cab)[len(cab) // 2] < U["stick_cabeza_min"]:
                    fails.append(f"escena {e['id']}: la figura no tiene la cabeza de tinta del canal (llenado {sorted(cab)[len(cab) // 2]:.2f} < {U['stick_cabeza_min']}): persona ilustrada o cabeza blanca")
                if bl > U["stick_blanco_max"]:
                    fails.append(f"escena {e['id']}: {bl * 100:.0f} % de la figura es blanca: cabeza blanca, no es el Stick del canal (cabeza de tinta)")
                if seps and min(seps) < U["stick_separacion_min"]:
                    fails.append(f"escena {e['id']}: la tinta se separa {min(seps)} del fondo (< {U['stick_separacion_min']}): silueta ilegible")
                if len(ms) < 3:
                    alertas.append(f"escena {e['id']}: héroe visible solo en {len(ms)}/3 muestras")
                if aj > U["stick_ajeno_max"]:
                    fails.append(f"escena {e['id']}: {aj * 100:.0f} % de la caja del héroe es relleno ajeno a la tinta (ropa/color) en un Stick")
                if pi > U["stick_piel_max"]:
                    fails.append(f"escena {e['id']}: {pi * 100:.1f} % de tono de piel humana en la caja del héroe: el Stick no tiene piel")
                if rx > 0.08:
                    fails.append(f"escena {e['id']}: huesos cian de la piel rayos X ({rx * 100:.0f} %) en un video Stick")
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
        if e.get("mundo") == "libre":
            alertas.append(f"escena {e['id']}: mundo «libre» (video sin escenas declaradas): claro/oscuro no verificado")
        elif e.get("mundo") not in ("claro", "oscuro"):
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
