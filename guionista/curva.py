#!/usr/bin/env python3
"""Alinear retención con el guion — «Ahora ya lo sabes» (Frente 3).

Dos caminos que NUNCA se mezclan:
1. Curva por segundo (p. ej. YouTube Studio): lista de % de audiencia que sigue
   viendo en el segundo t (índice = segundo). Por frase: pérdida en puntos y
   tasa de riesgo h = −d ln R / dt (salidas por segundo relativas a quien
   seguía). Frases de fuga = riesgo > k × mediana del PROPIO video.
2. Solo proxy (IG avg_watch, % visto = avg/duración): ubica la frase que se
   dice en el segundo promedio como `zona_proxy`, con bandera de honestidad.
   El promedio no dice dónde sale la gente: jamás se fabrica una curva con él.

Segmento de una frase = [inicio_i, inicio_{i+1}): la pausa tras la frase se
carga a esa frase. Solo librería estándar, determinista.
"""
from __future__ import annotations

import math
import statistics
import sys
from pathlib import Path

_AQUI = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
if str(_AQUI) not in sys.path:
    sys.path.insert(0, str(_AQUI))

K_FUGA = 2.0               # riesgo > 2× la mediana del video = frase de fuga
PISO_RIESGO = 0.001        # 0,1 %/s: si la mediana es ~0 (curva plana) no se dispara por ruido
SEG_MIN_S = 1.0            # con curva de 1 s, segmentos más cortos no se resuelven
HONESTIDAD_PROXY = ("proxy: el tiempo medio visto ubica la zona MEDIA de salida; no prueba que "
                    "la gente salga ahí ni cuánto. Sin curva no hay riesgo por frase.")

def _r(x, nd=4):
    return None if x is None else round(float(x), nd)

def validar_curva(curva) -> list:
    """Lista de % por segundo; None = segundo sin dato (no se interpola a través)."""
    if not isinstance(curva, (list, tuple)) or len(curva) < 2:
        raise ValueError("curva: lista de % por segundo con >= 2 puntos")
    out = []
    for i, v in enumerate(curva):
        if v is None:
            out.append(None)
            continue
        if isinstance(v, bool) or not isinstance(v, (int, float)) or math.isnan(v) or v < 0 or v > 400:
            raise ValueError(f"curva[{i}]={v!r} inválido (0..400 %, >100 = re-visionado)")
        out.append(float(v))
    return out

def R_en(curva: list, t: float):
    """Interpolación lineal entre segundos con dato; None fuera de rango o junto a un hueco."""
    if t is None or t < 0 or t > len(curva) - 1:
        return None
    i = int(math.floor(t))
    if i == len(curva) - 1:
        return curva[i]
    a, b = curva[i], curva[i + 1]
    if a is None or b is None:
        return None
    return a + (b - a) * (t - i)

def _lineas(x) -> list[dict]:
    return x["lineas"] if isinstance(x, dict) and "lineas" in x else list(x)

def segmentos(lineas, duracion_s=None) -> list[tuple[float, float]]:
    ls = _lineas(lineas)
    segs = []
    for i, l in enumerate(ls):
        s = float(l["inicio_s"])
        e = float(ls[i + 1]["inicio_s"]) if i + 1 < len(ls) else float(duracion_s or l["fin_s"])
        segs.append((s, max(e, float(l["fin_s"])) if i + 1 == len(ls) else e))
    return segs

def por_frase(lineas, curva, duracion_s=None, k=K_FUGA, excluir_gancho=True) -> dict:
    """Pérdida y riesgo por frase con curva real. La caída de los primeros segundos
    (deslizar) es envoltorio/frame 0: el gancho se reporta aparte y no entra a la mediana."""
    c = validar_curva(curva)
    ls = _lineas(lineas)
    filas = []
    for l, (s, e) in zip(ls, segmentos(ls, duracion_s)):
        rs, re_ = R_en(c, s), R_en(c, e)
        fila = {"i": l["i"], "rol": l["rol"], "texto": l["texto"], "inicio_s": _r(s, 3), "fin_s": _r(e, 3),
                "R_inicio": _r(rs, 3), "R_fin": _r(re_, 3), "perdida_pp": None, "riesgo_s": None,
                "resolucion_baja": (e - s) < SEG_MIN_S, "motivo": None}
        if rs is None or re_ is None:
            fila["motivo"] = "segmento fuera de la curva o junto a un segundo sin dato"
        elif rs <= 0 or re_ <= 0:
            fila["motivo"] = "curva en 0: riesgo no definido"
            fila["perdida_pp"] = _r(rs - re_, 3)
        else:
            fila["perdida_pp"] = _r(rs - re_, 3)
            fila["riesgo_s"] = _r((math.log(rs) - math.log(re_)) / (e - s), 5) if e > s else None
        filas.append(fila)
    base = [f["riesgo_s"] for f in filas if f["riesgo_s"] is not None and not f["resolucion_baja"]
            and not (excluir_gancho and f["rol"] == "gancho")]
    med = statistics.median(base) if base else None
    umbral = k * max(med, PISO_RIESGO) if med is not None else None
    for f in filas:
        f["riesgo_rel"] = _r(f["riesgo_s"] / max(med, PISO_RIESGO), 3) if (f["riesgo_s"] is not None and med is not None) else None
        f["fuga"] = bool(umbral is not None and f["riesgo_s"] is not None and not f["resolucion_baja"]
                         and not (excluir_gancho and f["rol"] == "gancho") and f["riesgo_s"] > umbral)
    g = next((f for f in filas if f["rol"] == "gancho"), None)
    return {"fuente": "curva_por_segundo", "k": k, "mediana_riesgo_s": _r(med, 5),
            "umbral_fuga_s": _r(umbral, 5), "caida_inicial_pp": g["perdida_pp"] if g else None,
            "frases_fuga": [f["i"] + 1 for f in filas if f["fuga"]], "frases": filas}

def zona_proxy(lineas, avg_watch_s=None, pct_visto=None, duracion_s=None, edad_h=None) -> dict:
    """Frase que se dice en el segundo promedio. Nunca produce curva ni riesgo."""
    out = {"fuente": "proxy", "curva": None, "riesgo_por_frase": None, "honestidad": HONESTIDAD_PROXY,
           "segundo_proxy": None, "frase": None, "rol": None, "texto": None, "motivo": None,
           "lectura_24h": None if edad_h is None else (22.0 <= edad_h <= 27.0)}
    ls = _lineas(lineas)
    if avg_watch_s is None and (pct_visto is None or not duracion_s):
        out["motivo"] = "sin avg_watch ni % visto con duración: sin zona (dato faltante, no 0)"
        return out
    t = float(avg_watch_s) if avg_watch_s is not None else float(pct_visto) / 100.0 * float(duracion_s)
    out["segundo_proxy"] = _r(t, 2)
    if pct_visto is not None and pct_visto > 100:
        out["motivo"] = "% visto > 100 (re-visionado/bucle): el promedio no ubica una frase"
        return out
    segs = segmentos(ls, duracion_s)
    for l, (s, e) in zip(ls, segs):
        if s <= t < e:
            out.update(frase=l["i"] + 1, rol=l["rol"], texto=l["texto"])
            return out
    out["motivo"] = "segundo promedio fuera del guion (antes de la primera frase o tras el cierre)"
    return out

def analizar(lineas, curva=None, proxy: dict | None = None, duracion_s=None) -> dict:
    """Con curva: por_frase. Sin curva: solo zona_proxy declarada. Ambos si hay ambos, separados."""
    out = {"curva": None, "proxy": None}
    if curva is not None:
        out["curva"] = por_frase(lineas, curva, duracion_s)
    if proxy:
        out["proxy"] = zona_proxy(lineas, duracion_s=duracion_s, **proxy)
    return out

def agregar_por_rol(analisis: list[dict]) -> dict:
    """analisis: [{video_id, red, por_frase: salida de por_frase}].
    Unidad = VIDEO: varias redes de un mismo video se resumen primero (mediana) y
    cuentan UNA vez. Por rol: riesgo del rol / mediana del propio video."""
    por_video: dict[str, dict[str, list[float]]] = {}
    for a in analisis:
        pf = a["por_frase"]
        med = pf.get("mediana_riesgo_s")
        if med is None:
            continue
        acum: dict[str, list[float]] = {}
        for f in pf["frases"]:
            if f["riesgo_s"] is None or f["resolucion_baja"]:
                continue
            dur = f["fin_s"] - f["inicio_s"]
            acum.setdefault(f["rol"], [0.0, 0.0])
            acum[f["rol"]][0] += f["riesgo_s"] * dur
            acum[f["rol"]][1] += dur
        v = por_video.setdefault(str(a["video_id"]), {})
        for rol, (num, den) in acum.items():
            if den > 0:
                v.setdefault(rol, []).append((num / den) / max(med, PISO_RIESGO))
    roles: dict[str, list[float]] = {}
    for vid in sorted(por_video):
        for rol, vals in por_video[vid].items():
            roles.setdefault(rol, []).append(statistics.median(vals))
    return {"unidad": "video", "n_videos": len(por_video),
            "por_rol": {rol: {"n_videos": len(v), "riesgo_rel_mediana": _r(statistics.median(v), 3),
                              "videos_sobre_1": sum(x > 1 for x in v)}
                        for rol, v in sorted(roles.items())}}
