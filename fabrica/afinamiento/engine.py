#!/usr/bin/env python3
"""Motor determinista de afinamiento autónomo — Ahora ya lo sabes. v2 (2026-12-18, auditoría).

Principios: igual edad, mediana propia, retención manda, dato faltante != 0,
una variable por experimento, ninguna regla se promueve con anécdotas,
ningún score único manda (anti-Goodhart: compuertas + score).
No publica, no programa, no aprueba: solo clasifica y propone.

Cambios v2 (cada uno con prueba en tests/test_engine.py y evidencia en
../auditoria/):
  F01 base sin mirar al futuro: la mediana de un video usa SOLO días anteriores
      (ventana móvil 21 d), nunca al propio video ni a los posteriores.
  F02 guarda de tendencia: en un canal que crece, todo video nuevo supera la
      mediana vieja. Un hit exige >=2x contra su régimen Y contra la mediana
      reciente (7 d) de la red.
  F03 retención % visto RELATIVA a la mediana propia (la absoluta 55/70 marcaba
      rojo al 100% de los videos reales del día 1: 26,7% y 34,4%).
  F04 una sola definición de rojo/verde/fuerte para hit, flop, joya y score.
  F05 score social con los mismos pisos de tasa que la clasificación;
      «descubrimiento» fuera (≈100% constante en canal nuevo, no discrimina).
  F06 unidad = video: patrones de mundo y evidencia de reglas cuentan videos
      distintos, no publicaciones (1 video en 4 redes no es n=4).
  F07 promoción de reglas con prueba binomial contra azar (4/6 contra una
      mediana pasa por azar el 34% de las veces) y «ganó» medido contra
      control concurrente de la misma semana/red, no contra el pasado.
  F08 confirmación 72 h existe en código: serie/repetidor/largo solo con hit
      confirmado a 72 h en >=2 redes.
  F09 base jerárquica: si red×slot no llega a 7, cae a red sin slot (declarado),
      nunca a una base vacía hasta el día 21.
  F10 registro estricto: régimen (tipo_publicacion en IG, motor_version,
      duracion_s) obligatorio; nada se asume por defecto.
"""
from __future__ import annotations
import json, math, statistics, sys
from datetime import date, timedelta
from pathlib import Path

WINDOWS = ("2h", "24h", "72h", "7d")
DECISION_WINDOW = "24h"
CONFIRM_WINDOW = "72h"

# ---------- umbrales canónicos (copia verificada por test contra estado-afinamiento.json) ----------
UMBRALES = {
    "hit_indice": 2.0, "hit_fuerte": 3.0, "superhit": 5.0,
    "flop_indice": 0.4, "debil_indice": 0.7, "prometedor_indice": 1.3,
    "joya_tasa": 1.5, "senal_tasa": 1.5,
    "visto_rojo": 50, "visto_verde": 65, "visto_fuerte": 75,
    # % visto: relativo a la mediana propia del régimen (misma banda de duración)
    "pct_rel_rojo": 0.80, "pct_rel_verde": 1.10, "pct_rel_fuerte": 1.25,
    "pct_abs_piso_rojo": 15,          # catástrofe absoluta (<9 s en 60 s), vale sin base
    "min_vistas_tasa": 300, "piso_mediana_tasa": 0.5,
    "base_minima": {"sin_base": 7, "provisional": 14, "utilizable": 21},
    "ventana_base_dias": 21, "ventana_tendencia_dias": 7, "min_n_tendencia": 5,
    "graduacion_trial": 1.5,
    "regla_min_videos": 8, "regla_alfa": 0.10, "regla_min_redes": 2,
    "regla_ventana_degradar": 10,
}

# ---------- utilidades ----------
def median(vals):
    v = [x for x in vals if x is not None]
    return statistics.median(v) if v else None

def index(value, base):
    if value is None or base is None or base == 0:
        return None
    return value / base

def clamp(x, lo, hi):
    return max(lo, min(hi, x))

def log_ratio_score(idx, cap=3.0):
    """Índice -> 0..1 con rendimientos decrecientes (un viral no aplasta)."""
    if idx is None:
        return None
    return clamp(0.5 + 0.5 * math.log(max(idx, 1e-9)) / math.log(cap), 0.0, 1.0)

def _fecha(r):
    try:
        return date.fromisoformat(str(r.get("fecha"))[:10])
    except (TypeError, ValueError):
        return None

def _m(r, window=DECISION_WINDOW):
    """Métricas de una ventana; si la lectura declara edad fuera de tolerancia,
    esa ventana no existe (F11: 33 h no es «24 h»)."""
    m = ((r.get("metricas") or {}).get(window) or {})
    edad = m.get("edad_h") if isinstance(m, dict) else None
    if edad is not None and window in TOLERANCIA_EDAD_H:
        lo, hi = TOLERANCIA_EDAD_H[window]
        if not isinstance(edad, (int, float)) or not (lo <= edad <= hi):
            return {}
    return m if isinstance(m, dict) else {}

# ---------- registro ----------
REQUIRED_FEATURES = [
    "video_id", "fecha", "slot", "red", "mundo", "formato", "arco",
    "tipo_gancho", "protagonista", "duracion_s", "etiqueta",  # explotar/explorar/apuesta
    "serie", "evergreen_o_noticia", "motor_version", "tipo_publicacion",
]
DIALOGUE_FEATURES = [
    "primer_payoff_s", "regancho_s", "n_payoffs", "palabras", "frases",
    "payoff_pct", "verbo_fisico_pct", "frase_citable",
]
MOTOR_FEATURES = [
    "caption_style", "caption_zone_mix", "pachopower_piezas", "transiciones",
    "frame0_tipo", "cambios_visuales", "estatico_max_s", "render_s", "defectos_qa",
]
PROCESS_FEATURES = [
    "validador", "ok_pablo", "publicado_a_tiempo", "metadatos_unicos",
    "primer_comentario", "divulgacion_ia",
]
METRICS = [
    "views", "visto_deslizado_pct", "pct_visto", "compartidos_1000",
    "comentarios_1000", "seguidores_1000", "guardados_1000",
    "pct_no_seguidores", "likes_1000",
]
PCT_MAX_100 = ("visto_deslizado_pct", "pct_no_seguidores")
# F11: cada ventana declara su edad real de lectura; fuera de tolerancia no es esa ventana.
META_VENTANA = ("edad_h", "leido_en", "fuente")
TOLERANCIA_EDAD_H = {"2h": (1.5, 3.0), "24h": (22.0, 27.0), "72h": (68.0, 78.0), "7d": (160.0, 180.0)}
FORMATOS_PROHIBIDOS = {"deepdive", "nightfile", "talltale", "talltale3d", "stickman",
                       "stickmangenerico", "kazchart", "lemoopuscar"}
TIPOS_PUBLICACION = ("feed", "trial")

def _norm(s):
    return "".join(c for c in str(s or "").lower() if c.isalnum())

def validate_record(rec):
    """Devuelve lista de errores. Dato faltante debe ser None explícito, no ausente ni 0 inventado."""
    errs = []
    for f in REQUIRED_FEATURES:
        if rec.get(f) in (None, ""):
            errs.append(f"feature faltante: {f}")
    if rec.get("etiqueta") not in ("explotar", "explorar", "apuesta", None):
        errs.append("etiqueta invalida")
    if _norm(rec.get("formato")) in FORMATOS_PROHIBIDOS:
        errs.append("formato prohibido")
    if rec.get("tipo_publicacion") not in (None, "") and rec.get("tipo_publicacion") not in TIPOS_PUBLICACION:
        errs.append("tipo_publicacion invalido (feed|trial)")
    d = rec.get("duracion_s")
    if d is not None and (not isinstance(d, (int, float)) or d <= 0):
        errs.append("duracion_s invalida")
    if _fecha(rec) is None and rec.get("fecha") not in (None, ""):
        errs.append("fecha invalida (YYYY-MM-DD)")
    for w, m in (rec.get("metricas") or {}).items():
        if w not in WINDOWS:
            errs.append(f"ventana invalida: {w}")
        if not isinstance(m, dict):
            errs.append(f"ventana {w} sin dict de metricas")
            continue
        edad = m.get("edad_h")
        if edad is not None and w in TOLERANCIA_EDAD_H:
            lo, hi = TOLERANCIA_EDAD_H[w]
            if not isinstance(edad, (int, float)) or not (lo <= edad <= hi):
                errs.append(f"edad fuera de ventana {w}: {edad} h (tolerancia {lo}-{hi} h)")
        for k, v in m.items():
            if k in META_VENTANA:
                continue
            if k not in METRICS:
                errs.append(f"metrica desconocida: {k}")
            if v is not None and (isinstance(v, bool) or not isinstance(v, (int, float)) or v < 0):
                errs.append(f"metrica invalida {w}.{k}={v!r}")
                continue
            if k in PCT_MAX_100 and v is not None and v > 100:
                errs.append(f"porcentaje imposible {w}.{k}={v}")
            if k == "pct_visto" and v is not None and v > 200:
                errs.append(f"porcentaje imposible {w}.{k}={v}")
    exp = rec.get("experimento")
    if exp:
        if len(exp.get("variables", [])) != 1:
            errs.append("experimento debe probar exactamente 1 variable")
        if not exp.get("hipotesis") or not exp.get("valida_si"):
            errs.append("experimento sin hipotesis/valida_si pre-registrados")
    return errs

# ---------- régimen y medianas ----------
def banda_duracion(r):
    dur = r.get("duracion_s")
    if not isinstance(dur, (int, float)) or dur <= 0:
        return "duracion_desconocida"     # F10: nunca cae a «corta» por defecto
    return "corta<45" if dur < 45 else ("media45-75" if dur <= 75 else "larga>75")

def _campo(r, k):
    v = r.get(k)
    return str(v) if v not in (None, "") else f"{k}_desconocido"

def regimen_key(r, con_slot=True):
    """Régimen comparable: red×slot×tipo publicación×motor×banda duración.
    Trial nunca contra feed; pachopower nunca contra pre-pachopower. Campo
    ausente = régimen propio «desconocido» (aislado), jamás un default."""
    parts = [r["red"]] + ([r["slot"]] if con_slot else []) + [
        _campo(r, "tipo_publicacion"), _campo(r, "motor_version"), banda_duracion(r)]
    return "|".join(parts)

def _med_of(group):
    return {k: median([m.get(k) for m in group]) for k in METRICS} | {"n": len(group)}

def baselines(records, window=DECISION_WINDOW, as_of=None, dias=None, excluir_video=None):
    """Medianas por régimen y por red. Con as_of (fecha del video juzgado) usa
    SOLO registros de días anteriores dentro de la ventana móvil (F01). Sin
    as_of se comporta como inventario histórico (no usar para juzgar)."""
    dias = UMBRALES["ventana_base_dias"] if dias is None else dias
    corte = as_of - timedelta(days=dias) if as_of else None
    by_rs, by_rns, by_r = {}, {}, {}
    for r in records:
        m = _m(r, window)
        if not m or r.get("fallo_tecnico"):
            continue
        if excluir_video is not None and r.get("video_id") == excluir_video:
            continue
        if as_of is not None:
            f = _fecha(r)
            if f is None or not (corte <= f < as_of):
                continue
        by_rs.setdefault(regimen_key(r), []).append(m)
        by_rns.setdefault(regimen_key(r, con_slot=False), []).append(m)
        by_r.setdefault(r["red"], []).append(m)
    return {
        "red_slot": {k: _med_of(v) for k, v in by_rs.items()},
        "red_sin_slot": {k: _med_of(v) for k, v in by_rns.items()},
        "red": {k: _med_of(v) for k, v in by_r.items()},
    }

def base_state(n):
    bm = UMBRALES["base_minima"]
    if n < bm["sin_base"]: return "sin_base"
    if n < bm["provisional"]: return "provisional"
    if n < bm["utilizable"]: return "utilizable"
    return "estable"

def base_para(rec, records, window=DECISION_WINDOW):
    """F01+F09: base as-of la fecha del video, sin él, con caída jerárquica declarada."""
    f = _fecha(rec)
    bs = baselines(records, window, as_of=f, excluir_video=rec.get("video_id")) if f else baselines([], window)
    b = bs["red_slot"].get(regimen_key(rec))
    nivel = "red_slot"
    if not b or b["n"] < UMBRALES["base_minima"]["sin_base"]:
        b2 = bs["red_sin_slot"].get(regimen_key(rec, con_slot=False))
        if b2 and b2["n"] >= UMBRALES["base_minima"]["sin_base"]:
            b, nivel = b2, "red_sin_slot"
    b = dict(b or {"n": 0})
    b["nivel_base"] = nivel
    # F02: mediana reciente de la red (mismo tipo/motor/banda, sin slot), últimos 7 días
    if f:
        rec7 = baselines(records, window, as_of=f, dias=UMBRALES["ventana_tendencia_dias"],
                         excluir_video=rec.get("video_id"))["red_sin_slot"].get(regimen_key(rec, con_slot=False))
        if rec7 and rec7["n"] >= UMBRALES["min_n_tendencia"]:
            b["views_reciente_red"] = rec7.get("views")
    return b

def rate_index(m, base, key):
    """Índice de tasa solo con denominador y piso: mediana 0 o 100 vistas
    no fabrican un hit. Sin base para la tasa = None declarado."""
    if not base or m.get("views") is None or m["views"] < UMBRALES["min_vistas_tasa"]:
        return None
    b = base.get(key)
    if b is None or b < UMBRALES["piso_mediana_tasa"]:
        return None
    return index(m.get(key), b)

def completeness(records):
    """Puerta de completitud: sin >=2 redes con retención 24h no hay
    veredicto global ni validación de serie. Faltante != flop."""
    redes_ret = {r["red"] for r in records
                 if _m(r).get("pct_visto") is not None or _m(r).get("visto_deslizado_pct") is not None}
    redes_views = {r["red"] for r in records if _m(r).get("views") is not None}
    return {"redes_con_retencion_24h": sorted(redes_ret),
            "redes_con_views_24h": sorted(redes_views),
            "veredicto_global_permitido": len(redes_ret) >= 2 and len(redes_views) >= 3}

# ---------- retención: UNA definición (F03/F04) ----------
def retencion_estado(m, base):
    """Devuelve dict {visto, pct, global} con valores rojo|neutro|verde|fuerte|None.
    visto/deslizado: absoluto (IG proxy 100-skip, YT nativo).
    % visto: relativo a la mediana propia del régimen si hay base (n>=7);
    sin base solo existe el piso absoluto de catástrofe (no hay «verde» sin base)."""
    U = UMBRALES
    visto, pct = m.get("visto_deslizado_pct"), m.get("pct_visto")
    ev = None
    if visto is not None:
        ev = ("rojo" if visto < U["visto_rojo"] else "fuerte" if visto >= U["visto_fuerte"]
              else "verde" if visto >= U["visto_verde"] else "neutro")
    ep = None
    if pct is not None:
        med = (base or {}).get("pct_visto")
        con_base = base_state((base or {}).get("n", 0)) != "sin_base" and med
        if pct < U["pct_abs_piso_rojo"]:
            ep = "rojo"
        elif con_base:
            rel = pct / med
            ep = ("rojo" if rel < U["pct_rel_rojo"] else "fuerte" if rel >= U["pct_rel_fuerte"]
                  else "verde" if rel >= U["pct_rel_verde"] else "neutro")
        else:
            ep = "neutro"
    estados = [e for e in (ev, ep) if e is not None]
    if not estados:
        g = None
    elif "rojo" in estados:
        g = "rojo"
    elif all(e in ("verde", "fuerte") for e in estados):
        g = "fuerte" if all(e == "fuerte" for e in estados) else "verde"
    else:
        g = "neutro"
    return {"visto": ev, "pct": ep, "global": g}

# ---------- clasificación ----------
def classify(rec, base, window=DECISION_WINDOW):
    """Veredicto por registro red×ventana. Sin base: solo guardarraíles."""
    U = UMBRALES
    m = _m(rec, window)
    if not m:
        return {"veredicto": f"sin_dato_{window}", "motivo": "no hay medicion madura; no juzgar"}
    base = base or {}
    n = base.get("n", 0)
    estado = base_state(n)
    idx_views = index(m.get("views"), base.get("views")) if estado != "sin_base" else None
    idx_rec = index(m.get("views"), base.get("views_reciente_red"))
    idx_share = rate_index(m, base, "compartidos_1000")
    idx_foll = rate_index(m, base, "seguidores_1000")
    ret = retencion_estado(m, base)
    roja, verde = ret["global"] == "rojo", ret["global"] in ("verde", "fuerte")
    out = {"estado_base": estado, "n_base": n, "nivel_base": base.get("nivel_base"),
           "indice_views": idx_views, "indice_views_reciente_red": idx_rec,
           "indice_compartidos": idx_share, "indice_seguidores": idx_foll,
           "retencion": ret, "retencion_roja": roja, "retencion_verde": verde}
    if idx_views is None:
        ev, ep = ret["visto"], ret["pct"]
        if ev in ("verde", "fuerte") and ep == "rojo":
            out |= {"veredicto": "gancho_promete_guion_no_paga",
                    "accion": "corregir payoff temprano/re-gancho; no matar tema"}
        elif ev == "rojo" and ep in ("verde", "fuerte"):
            out |= {"veredicto": "joya_mal_envuelta", "accion": "retest frame0/titulo/primeras 4 palabras"}
        elif roja:
            out |= {"veredicto": "debil_guardarrail", "accion": "causa clasificada; no repetir mundo+gancho"}
        elif ret["global"] is not None:
            out |= {"veredicto": "sin_base_lectura_guardarrail", "accion": "seguir midiendo 24/72h"}
        else:
            out |= {"veredicto": "sin_base_dato_parcial", "accion": "declarar faltante; no inventar"}
        return out
    fuertes = sum([
        ret["visto"] == "fuerte",
        ret["pct"] == "fuerte",
        idx_share is not None and idx_share >= U["senal_tasa"],
        idx_foll is not None and idx_foll >= U["senal_tasa"],
    ])
    tendencia_ok = idx_rec is None or idx_rec >= U["hit_indice"]
    if idx_views >= U["hit_indice"] and roja:
        v, a = "falso_hit", "auditar promesa vs payoff; no explotar tal cual (aunque sea viral)"
    elif idx_views >= U["hit_indice"] and not tendencia_ok:
        v, a = "prometedor", "supera su régimen pero no la mediana reciente de la red: el canal crece, no es hit"
    elif idx_views >= U["superhit"]:
        v, a = "superhit", "follow-up mundo 19:00 24-48h; serie/repetidor solo tras confirmar 72h"
    elif idx_views >= U["hit_indice"] and fuertes >= 2:
        v, a = "hit", "follow-up angulo nuevo 48h; serie/repetidor solo tras confirmar 72h"
    elif idx_views < U["debil_indice"] and verde and ((idx_share or 0) >= U["joya_tasa"] or (idx_foll or 0) >= U["joya_tasa"]):
        v, a = "joya_oculta", "retest envoltorio slot igual o mejor en 7d"
    elif idx_views < U["flop_indice"] and roja:
        v, a = "flop", "clasificar causa; no repetir mundo+gancho"
    elif idx_views >= U["prometedor_indice"] and not roja:
        v, a = "prometedor", "segundo video del mundo en la semana"
    elif idx_views < U["debil_indice"] or roja:
        v, a = "debil", "zona de fuga + max 3 correcciones como hipotesis"
    else:
        v, a = "normal", "alimenta mediana; nada mas"
    out |= {"veredicto": v, "accion": a, "senales_fuertes": fuertes}
    return out

# ---------- score compuesto anti-Goodhart ----------
WEIGHTS = {  # retención y valor social pesan más que vistas; suma 1.0
    "retencion": 0.35, "vistas": 0.20, "compartidos": 0.15,
    "seguidores": 0.15, "guardados": 0.075, "comentarios": 0.075,
}
def composite_score(rec, base, window=DECISION_WINDOW):
    """Score 0..1 SOLO para ordenar dentro del mismo régimen y ventana.
    Compuertas: retención roja tapa a 0.49; sin retención medida = None;
    tasas sociales solo con los pisos de rate_index (F05)."""
    m = _m(rec, window)
    if not m or not base or base_state(base.get("n", 0)) == "sin_base":
        return None
    visto, pct = m.get("visto_deslizado_pct"), m.get("pct_visto")
    ret_parts = []
    if visto is not None:
        ret_parts.append(clamp((visto - 40) / 45, 0, 1))
    if pct is not None and base.get("pct_visto"):
        ret_parts.append(log_ratio_score(pct / base["pct_visto"], cap=1.5))
    if not ret_parts:
        return None
    parts = {
        "retencion": sum(ret_parts) / len(ret_parts),
        "vistas": log_ratio_score(index(m.get("views"), base.get("views"))),
        "compartidos": log_ratio_score(rate_index(m, base, "compartidos_1000")),
        "seguidores": log_ratio_score(rate_index(m, base, "seguidores_1000")),
        "guardados": log_ratio_score(rate_index(m, base, "guardados_1000")),
        "comentarios": log_ratio_score(rate_index(m, base, "comentarios_1000")),
    }
    avail = {k: v for k, v in parts.items() if v is not None}
    if len(avail) < 3:
        return None
    wsum = sum(WEIGHTS[k] for k in avail)
    score = sum(WEIGHTS[k] * v for k, v in avail.items()) / wsum
    if retencion_estado(m, base)["global"] == "rojo":
        score = min(score, 0.49)
    return round(score, 4)

# ---------- unidad = video (F06/F08) ----------
HITS = ("hit", "superhit")
MALOS = ("debil", "flop", "debil_guardarrail")

def agregar_por_video(records, resultados):
    """Un veredicto por video desde sus redes. Conservador: hit solo si >=2 redes
    lo dicen; flop/debil si >=2 redes lo dicen; 1 red sola = «senal_1_red»."""
    por = {}
    for r, c in zip(records, resultados):
        por.setdefault(r["video_id"], {"fecha": r.get("fecha"), "mundo": r.get("mundo"),
                                       "redes": {}})["redes"][r["red"]] = c
    out = {}
    for vid, d in por.items():
        vs = [c.get("veredicto") for c in d["redes"].values()
              if c.get("veredicto") and not str(c.get("veredicto")).startswith("sin_")]
        conf = [c.get("confirmacion_72h") for c in d["redes"].values()]
        n_hit = sum(v in HITS for v in vs)
        n_mal = sum(v in MALOS for v in vs)
        n_falso = sum(v == "falso_hit" for v in vs)
        if len(vs) == 1:  # una sola red con veredicto: vale para pausar, no para explotar
            v1 = vs[0]
            vv = ("senal_1_red" if v1 in HITS else "flop" if v1 == "flop"
                  else "debil" if v1 in MALOS else "falso_hit" if v1 == "falso_hit" else "normal_o_sin_base")
        elif n_falso >= 2:
            vv = "falso_hit"
        elif n_hit >= 2:
            vv = "hit"
        elif n_mal * 2 > len(vs) and n_hit == 0:
            vv = "flop" if sum(v == "flop" for v in vs) >= 2 else "debil"
        elif n_hit == 1:
            vv = "senal_1_red"
        else:
            vv = "normal_o_sin_base"
        confirmado = sum(c == "confirma" for c in conf) >= 2
        out[vid] = {"fecha": d["fecha"], "mundo": d["mundo"], "veredicto_video": vv,
                    "redes": {k: c.get("veredicto") for k, c in d["redes"].items()},
                    "hit_confirmado_72h": vv == "hit" and confirmado,
                    "puede_serie_o_repetidor": vv == "hit" and confirmado}
    return out

# ---------- ciclo de vida de reglas aprendidas (F07) ----------
def binom_cola(k, n, p=0.5):
    """P(X >= k) con X ~ Bin(n, p): probabilidad de ver k o más «ganó» por azar."""
    return sum(math.comb(n, i) * p**i * (1 - p)**(n - i) for i in range(k, n + 1))

def _por_video(evidence):
    """Evidencia por publicación -> una por video (mayoría de redes; empate = no ganó)."""
    vids = {}
    for i, e in enumerate(evidence):
        if not e.get("aplicada"):
            continue
        vid = e.get("video_id") or f"_sin_id_{i}"
        vids.setdefault(vid, {"fecha": e.get("fecha"), "g": 0, "n": 0, "redes_g": set()})
        v = vids[vid]; v["n"] += 1
        if e.get("gano"):
            v["g"] += 1; v["redes_g"].add(e.get("red"))
    out = [{"video_id": k, "fecha": v["fecha"], "gano": v["g"] * 2 > v["n"], "redes_g": v["redes_g"]}
           for k, v in vids.items()]
    return sorted(out, key=lambda x: str(x["fecha"] or ""))

def rule_transition(rule, evidence):
    """evidence: [{aplicada, gano, red, video_id, fecha}] (ideal: de evidencia_con_control).
    Promueve solo si P(azar) <= alfa sobre videos distintos, n >= 8, ganando en >= 2 redes."""
    U = UMBRALES
    vids = _por_video(evidence)
    n, wins = len(vids), sum(v["gano"] for v in vids)
    redes = len(set().union(*[v["redes_g"] for v in vids if v["gano"]])) if wins else 0
    p = binom_cola(wins, n) if n else 1.0
    estado = rule.get("estado", "hipotesis")
    if estado in ("hipotesis", "probando"):
        if n >= U["regla_min_videos"] and p <= U["regla_alfa"] and redes >= U["regla_min_redes"]:
            return "vigente", f"promovida: {wins}/{n} videos, p_azar={p:.3f}, {redes} redes"
        if n >= 12 and wins * 2 <= n:
            return "retirada", f"retirada sin promover: {wins}/{n} videos (no supera azar)"
        if n == 0:
            return estado, "sin aplicaciones todavía"
        return "probando", f"probando: {wins}/{n} videos, p_azar={p:.3f}"
    k = U["regla_ventana_degradar"]
    rec = vids[-k:]
    wr = sum(v["gano"] for v in rec)
    if estado == "vigente":
        if len(rec) >= k and wr * 2 <= k:
            return "degradada", f"ultimos {k} videos: {wr}/{k} (no supera azar)"
        return "vigente", f"sostiene: {wins}/{n}"
    if estado == "degradada":
        if len(rec) >= k and binom_cola(wr, k) <= U["regla_alfa"]:
            return "vigente", f"recuperada: {wr}/{k}"
        if len(rec) >= k and wr <= 3:
            return "retirada", f"degradada sin recuperacion: {wr}/{k}"
        return "degradada", f"en observacion: {wr}/{len(rec)}"
    return estado, "terminal"

def _semana(f):
    iso = f.isocalendar()
    return (iso[0], iso[1])

def evidencia_con_control(records, regla_id, window=DECISION_WINDOW, metrica="views"):
    """«Ganó» = la publicación con la regla supera la mediana de las publicaciones
    SIN la regla de la misma red y misma semana ISO (control concurrente).
    Sin control concurrente (n<2) esa publicación no cuenta como evidencia."""
    grupos = {}
    for r in records:
        f, v = _fecha(r), _m(r, window).get(metrica)
        if f is None or v is None:
            continue
        aplicada = regla_id in (r.get("reglas_aplicadas") or [])
        grupos.setdefault((r["red"], _semana(f)), []).append((r, v, aplicada))
    ev = []
    for items in grupos.values():
        ctrl = [v for _, v, a in items if not a]
        if len(ctrl) < 2:
            continue
        med = statistics.median(ctrl)
        for r, v, a in items:
            if a:
                ev.append({"aplicada": True, "gano": v > med, "red": r["red"],
                           "video_id": r["video_id"], "fecha": r.get("fecha")})
    return ev

# ---------- patrones (F06) ----------
def patterns(records, verdicts, por_video=None):
    """Patrones que exigen respuesta. Red: últimos 7 días por fecha.
    Mundo: cuenta VIDEOS distintos (agregados), no publicaciones."""
    alerts = []
    fechas = [f for f in (_fecha(r) for r in records) if f]
    hoy = max(fechas) if fechas else None
    by_red = {}
    for r, v in zip(records, verdicts):
        f = _fecha(r)
        if hoy and f and (hoy - f).days < 7:
            by_red.setdefault(r["red"], []).append((r, v))
    for red, items in by_red.items():
        if sum(1 for _, v in items if v.get("veredicto") == "flop") >= 3:
            alerts.append({"tipo": "3_flops_red", "red": red,
                           "accion": "revisar envoltorio/metadatos/horario/cuenta antes de culpar temas"})
        con_dato = [v for _, v in items if (v.get("retencion") or {}).get("pct") is not None]
        rojas = sum(1 for v in con_dato if v["retencion"]["pct"] == "rojo")
        if len(con_dato) >= 6 and rojas / len(con_dato) >= 0.5:
            alerts.append({"tipo": "retencion_roja_semanal", "red": red,
                           "accion": "problema de guion/ritmo: bajar exploracion de temas, subir correccion de estructura"})
    por_video = por_video if por_video is not None else agregar_por_video(records, verdicts)
    by_mundo = {}
    for vid, d in sorted(por_video.items(), key=lambda kv: str(kv[1]["fecha"] or "")):
        by_mundo.setdefault(d["mundo"], []).append(d["veredicto_video"])
    for mundo, vs in by_mundo.items():
        if len(vs) >= 3 and all(v in ("debil", "flop") for v in vs[-3:]):
            alerts.append({"tipo": "mundo_agotado", "mundo": mundo, "videos": len(vs),
                           "accion": "pausa 14 dias; vuelve como exploracion con angulo distinto"})
        if sum(1 for v in vs if v == "hit") >= 2:
            alerts.append({"tipo": "mundo_probado", "mundo": mundo,
                           "accion": "entra a bloque explotar (techo mezcla post-hit 7 dias)"})
    return alerts

# ---------- mezcla semanal ----------
MIX = {
    "aprendizaje": {"explotar": 10, "explorar": 7, "apuesta": 4},
    "regimen": {"explotar": 13, "explorar": 5, "apuesta": 3},
    "post_hit": {"explotar": 16, "explorar": 3, "apuesta": 2},
    "correccion": {"explotar": 8, "explorar": 9, "apuesta": 4},
}
def mix_check(semana, fase, hits_confirmados=None):
    """semana: etiquetas de slots asignados (<=21). «explotar» sin ningún hit
    confirmado ni mundo probado no existe: se declara y cuenta como explorar."""
    objetivo = dict(MIX[fase])
    aviso = None
    if hits_confirmados == 0 and objetivo["explotar"]:
        aviso = "sin hit confirmado: explotar=0 hasta tener uno; esos slots son explorar con mejor apuesta"
        objetivo = {"explotar": 0, "explorar": objetivo["explorar"] + objetivo["explotar"], "apuesta": objetivo["apuesta"]}
    cuenta = {k: semana.count(k) for k in objetivo}
    faltan = {k: objetivo[k] - cuenta[k] for k in objetivo}
    return {"fase": fase, "cuenta": cuenta, "objetivo": objetivo, "faltan": faltan, "aviso": aviso,
            "ok": all(v >= 0 for v in faltan.values()) and len(semana) <= 21}

# ---------- CLI ----------
def analyze(records):
    errs = {r.get("video_id", "?") + "|" + str(r.get("red")): validate_record(r) for r in records}
    errs = {k: v for k, v in errs.items() if v}
    resultados = []
    for r in records:
        base = base_para(r, records)
        c = classify(r, base)
        c["score"] = composite_score(r, base)
        if _m(r, CONFIRM_WINDOW):
            c72 = classify(r, base_para(r, records, CONFIRM_WINDOW), CONFIRM_WINDOW)
            mismo = (c.get("veredicto") in HITS) == (c72.get("veredicto") in HITS)
            c["confirmacion_72h"] = "confirma" if mismo else "revierte"
            c["veredicto_72h"] = c72.get("veredicto")
        else:
            c["confirmacion_72h"] = None
        c["video_id"], c["red"], c["slot"] = r.get("video_id"), r["red"], r["slot"]
        resultados.append(c)
    pv = agregar_por_video(records, resultados)
    return {"version": "afinamiento-v2-2026-12-18", "errores_registro": errs,
            "inventario_bases": baselines(records), "resultados": resultados,
            "por_video": pv, "completitud": completeness(records),
            "alertas_patron": patterns(records, resultados, pv)}

if __name__ == "__main__":
    data = json.loads(Path(sys.argv[1]).read_text()) if len(sys.argv) > 1 else json.load(sys.stdin)
    records = data["registros"] if isinstance(data, dict) else data
    print(json.dumps(analyze(records), ensure_ascii=False, indent=2, default=list))
