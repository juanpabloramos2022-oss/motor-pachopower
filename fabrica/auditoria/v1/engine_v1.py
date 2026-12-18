#!/usr/bin/env python3
"""Motor determinista de afinamiento autónomo — Ahora ya lo sabes.

Principios: igual edad, mediana propia, retención manda, dato faltante != 0,
una variable por experimento, ninguna regla se promueve con anécdotas,
ningún score único manda (anti-Goodhart: compuertas + score).
No publica, no programa, no aprueba: solo clasifica y propone.
"""
from __future__ import annotations
import json, math, statistics, sys
from dataclasses import dataclass, field, asdict
from pathlib import Path

WINDOWS = ("2h", "24h", "72h", "7d")
DECISION_WINDOW = "24h"
CONFIRM_WINDOW = "72h"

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

# ---------- registro ----------
REQUIRED_FEATURES = [
    "video_id", "fecha", "slot", "red", "mundo", "formato", "arco",
    "tipo_gancho", "protagonista", "duracion_s", "etiqueta",  # explotar/explorar/apuesta
    "serie", "evergreen_o_noticia",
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

def validate_record(rec):
    """Devuelve lista de errores. Dato faltante debe ser None explícito, no ausente ni 0 inventado."""
    errs = []
    for f in REQUIRED_FEATURES:
        if rec.get(f) in (None, ""):
            errs.append(f"feature faltante: {f}")
    if rec.get("etiqueta") not in ("explotar", "explorar", "apuesta", None):
        errs.append("etiqueta invalida")
    if rec.get("formato") in ("deep-dive", "night-file", "tall-tale", "stickman", "kazchart"):
        errs.append("formato prohibido")
    for w, m in (rec.get("metricas") or {}).items():
        if w not in WINDOWS:
            errs.append(f"ventana invalida: {w}")
        for k, v in m.items():
            if k not in METRICS:
                errs.append(f"metrica desconocida: {k}")
            if v is not None and (not isinstance(v, (int, float)) or v < 0):
                errs.append(f"metrica invalida {w}.{k}={v!r}")
            if k.endswith("_pct") or k == "pct_visto":
                if v is not None and v > 200:
                    errs.append(f"porcentaje imposible {w}.{k}={v}")
    # experimento: una sola variable
    exp = rec.get("experimento")
    if exp:
        if len(exp.get("variables", [])) != 1:
            errs.append("experimento debe probar exactamente 1 variable")
        if not exp.get("hipotesis") or not exp.get("valida_si"):
            errs.append("experimento sin hipotesis/valida_si pre-registrados")
    return errs

# ---------- medianas ----------
def regimen_key(r):
    """Régimen comparable: red×slot×tipo publicación×motor×banda duración.
    Trial nunca se compara contra feed; pachopower nunca contra pre-pachopower."""
    dur = r.get("duracion_s") or 0
    banda = "corta<45" if dur < 45 else ("media45-75" if dur <= 75 else "larga>75")
    return "|".join([r["red"], r["slot"], r.get("tipo_publicacion", "feed"),
                     r.get("motor_version", "pachopower"), banda])

def baselines(records, window=DECISION_WINDOW):
    """Medianas por régimen y por red, solo registros maduros de esa ventana."""
    by_rs, by_r = {}, {}
    for r in records:
        m = (r.get("metricas") or {}).get(window)
        if not m or r.get("fallo_tecnico"):
            continue
        by_rs.setdefault(regimen_key(r), []).append(m)
        by_r.setdefault(r["red"], []).append(m)
    def med_of(group):
        return {k: median([m.get(k) for m in group]) for k in METRICS} | {"n": len(group)}
    return {
        "red_slot": {k: med_of(v) for k, v in by_rs.items()},
        "red": {k: med_of(v) for k, v in by_r.items()},
    }

def base_state(n):
    if n < 7: return "sin_base"
    if n < 14: return "provisional"
    if n < 21: return "utilizable"
    return "estable"

RATE_FLOORS = {"compartidos_1000": 0.5, "seguidores_1000": 0.5,
               "guardados_1000": 0.5, "comentarios_1000": 0.5}
MIN_VIEWS_RATE = 300
def rate_index(m, base, key):
    """Índice de tasa solo con denominador y piso: mediana 0 o 100 vistas
    no fabrican un hit. Sin base para la tasa = None declarado."""
    if not base or m.get("views") is None or m["views"] < MIN_VIEWS_RATE:
        return None
    b = base.get(key)
    if b is None or b < RATE_FLOORS.get(key, 0.5):
        return None
    return index(m.get(key), b)

def completeness(records):
    """Puerta de completitud: sin >=2 redes con retención 24h no hay
    veredicto global ni validación de serie. Faltante != flop."""
    redes_ret = {r["red"] for r in records
                 if ((r.get("metricas") or {}).get(DECISION_WINDOW) or {}).get("pct_visto") is not None
                 or ((r.get("metricas") or {}).get(DECISION_WINDOW) or {}).get("visto_deslizado_pct") is not None}
    redes_views = {r["red"] for r in records
                   if ((r.get("metricas") or {}).get(DECISION_WINDOW) or {}).get("views") is not None}
    return {"redes_con_retencion_24h": sorted(redes_ret),
            "redes_con_views_24h": sorted(redes_views),
            "veredicto_global_permitido": len(redes_ret) >= 2 and len(redes_views) >= 3}

# ---------- clasificación ----------
def classify(rec, base):
    """Veredicto por registro red×ventana 24h. Sin base: solo guardarraíles."""
    m = (rec.get("metricas") or {}).get(DECISION_WINDOW)
    if not m:
        return {"veredicto": "sin_dato_24h", "motivo": "no hay medicion madura; no juzgar"}
    n = base.get("n", 0) if base else 0
    estado = base_state(n)
    idx_views = index(m.get("views"), base.get("views")) if base else None
    idx_share = rate_index(m, base, "compartidos_1000")
    idx_foll = rate_index(m, base, "seguidores_1000")
    visto, pct = m.get("visto_deslizado_pct"), m.get("pct_visto")
    ret_roja = (visto is not None and visto < 50) or (pct is not None and pct < 55)
    ret_verde = (visto is None or visto >= 65) and (pct is None or pct >= 70) and (visto is not None or pct is not None)
    out = {"estado_base": estado, "n_base": n, "indice_views": idx_views,
           "indice_compartidos": idx_share, "indice_seguidores": idx_foll,
           "retencion_roja": ret_roja, "retencion_verde": ret_verde}
    if estado == "sin_base" or idx_views is None:
        # guardarraíles absolutos solamente
        if visto is not None and pct is not None:
            if visto >= 65 and pct < 55:
                out |= {"veredicto": "gancho_promete_guion_no_paga",
                        "accion": "corregir payoff temprano/re-gancho; no matar tema"}
            elif visto < 50 and pct >= 70:
                out |= {"veredicto": "joya_mal_envuelta",
                        "accion": "retest frame0/titulo/primeras 4 palabras"}
            elif visto < 50 and pct < 55:
                out |= {"veredicto": "debil_guardarrail", "accion": "causa clasificada; no repetir mundo+gancho"}
            else:
                out |= {"veredicto": "sin_base_lectura_guardarrail", "accion": "seguir midiendo 24/72h"}
        else:
            out |= {"veredicto": "sin_base_dato_parcial", "accion": "declarar faltante; no inventar"}
        return out
    fuertes = sum([
        visto is not None and visto >= 65,
        pct is not None and pct >= 80,
        idx_share is not None and idx_share >= 1.5,
        idx_foll is not None and idx_foll >= 1.5,
    ])
    if idx_views >= 2 and ret_roja:
        v, a = "falso_hit", "auditar promesa vs payoff; no explotar tal cual (aunque sea viral)"
    elif idx_views >= 5:
        v, a = "superhit", "follow-up mundo 19:00 24-48h; serie candidata; no subir volumen"
    elif idx_views >= 2 and fuertes >= 2:
        v, a = "hit", "follow-up angulo nuevo 48h; mundo sube peso"
    elif idx_views < 0.7 and ret_verde and ((idx_share or 0) >= 1.5 or (idx_foll or 0) >= 1.5):
        v, a = "joya_oculta", "retest envoltorio slot igual o mejor en 7d"
    elif idx_views < 0.4 and ((visto is not None and visto < 55) or (pct is not None and pct < 60)):
        v, a = "flop", "clasificar causa; no repetir mundo+gancho"
    elif idx_views >= 1.3 and not ret_roja:
        v, a = "prometedor", "segundo video del mundo en la semana"
    elif idx_views < 0.7 or ret_roja:
        v, a = "debil", "segundo de fuga + max 3 correcciones"
    else:
        v, a = "normal", "alimenta mediana; nada mas"
    out |= {"veredicto": v, "accion": a, "senales_fuertes": fuertes}
    return out

# ---------- score compuesto anti-Goodhart ----------
WEIGHTS = {  # retención y valor social pesan más que vistas
    "retencion": 0.35, "vistas": 0.20, "compartidos": 0.15,
    "seguidores": 0.15, "guardados": 0.05, "comentarios": 0.05, "descubrimiento": 0.05,
}
def composite_score(rec, base):
    """Score 0..1 SOLO para ordenar dentro de la misma red×slot×ventana.
    Compuertas: retención roja tapa el score a 0.49 (no se puede comprar con vistas);
    sin retención medida el score es None (no se ordena a ciegas)."""
    m = (rec.get("metricas") or {}).get(DECISION_WINDOW)
    if not m or not base:
        return None
    visto, pct = m.get("visto_deslizado_pct"), m.get("pct_visto")
    if visto is None and pct is None:
        return None
    ret_parts = []
    if visto is not None: ret_parts.append(clamp((visto - 40) / 45, 0, 1))
    if pct is not None: ret_parts.append(clamp((pct - 40) / 70, 0, 1))
    parts = {
        "retencion": sum(ret_parts) / len(ret_parts),
        "vistas": log_ratio_score(index(m.get("views"), base.get("views"))),
        "compartidos": log_ratio_score(index(m.get("compartidos_1000"), base.get("compartidos_1000"))),
        "seguidores": log_ratio_score(index(m.get("seguidores_1000"), base.get("seguidores_1000"))),
        "guardados": log_ratio_score(index(m.get("guardados_1000"), base.get("guardados_1000"))),
        "comentarios": log_ratio_score(index(m.get("comentarios_1000"), base.get("comentarios_1000"))),
        "descubrimiento": clamp((m.get("pct_no_seguidores") or 0) / 100, 0, 1) if m.get("pct_no_seguidores") is not None else None,
    }
    avail = {k: v for k, v in parts.items() if v is not None}
    if "retencion" not in avail or len(avail) < 3:
        return None
    wsum = sum(WEIGHTS[k] for k in avail)
    score = sum(WEIGHTS[k] * v for k, v in avail.items()) / wsum
    if (visto is not None and visto < 50) or (pct is not None and pct < 55):
        score = min(score, 0.49)  # compuerta anti clickbait
    return round(score, 4)

# ---------- ciclo de vida de reglas aprendidas ----------
# hipotesis -> probando -> vigente -> degradada -> retirada
# Promoción exige evidencia repetida; degradación exige contraevidencia repetida.
# Reglas de pablo (veredictos) NO entran aquí: son inmutables por el sistema.
PROMOTE_MIN_N = 6          # videos con la variable aplicada
PROMOTE_MIN_WINS = 4       # de ellos, mejores que su mediana en retención o score
DEMOTE_MIN_N = 6
DEMOTE_MAX_WINS = 1

def rule_transition(rule, evidence):
    """evidence: lista de dicts {aplicada: bool, gano: bool, red, fecha}"""
    ev = [e for e in evidence if e.get("aplicada")]
    n, wins = len(ev), sum(1 for e in ev if e.get("gano"))
    redes = len({e.get("red") for e in ev if e.get("gano")})
    estado = rule.get("estado", "hipotesis")
    if estado in ("hipotesis", "probando"):
        if n >= PROMOTE_MIN_N and wins >= PROMOTE_MIN_WINS and redes >= 2:
            return "vigente", f"promovida: {wins}/{n} ganaron en {redes} redes"
        if n >= DEMOTE_MIN_N and wins <= DEMOTE_MAX_WINS:
            return "retirada", f"retirada sin promover: {wins}/{n}"
        return "probando", f"probando: {wins}/{n}, faltan {max(0, PROMOTE_MIN_N-n)} evidencias"
    if estado == "vigente":
        recientes = ev[-DEMOTE_MIN_N:]
        if len(recientes) >= DEMOTE_MIN_N and sum(1 for e in recientes if e.get("gano")) <= DEMOTE_MAX_WINS:
            return "degradada", "contraevidencia repetida en ultimas 6 aplicaciones"
        return "vigente", f"sostiene: {wins}/{n}"
    if estado == "degradada":
        recientes = ev[-PROMOTE_MIN_N:]
        if len(recientes) >= PROMOTE_MIN_N and sum(1 for e in recientes if e.get("gano")) >= PROMOTE_MIN_WINS:
            return "vigente", "recuperada con evidencia nueva"
        if n >= 12 and wins <= 2:
            return "retirada", "degradada sin recuperacion"
        return "degradada", f"en observacion: {wins}/{n}"
    return estado, "terminal"

# ---------- patrones ----------
def patterns(records, verdicts):
    """Detecta patrones que exigen respuesta (no anécdotas)."""
    alerts = []
    by_red = {}
    for r, v in zip(records, verdicts):
        by_red.setdefault(r["red"], []).append((r, v["veredicto"]))
    for red, items in by_red.items():
        ult7 = items[-21:]  # ~7 dias x 3 slots en esa red
        flops = sum(1 for _, v in ult7 if v == "flop")
        if flops >= 3:
            alerts.append({"tipo": "3_flops_red", "red": red,
                           "accion": "revisar envoltorio/metadatos/horario/cuenta antes de culpar temas"})
        rojas = sum(1 for r, _ in ult7
                    if ((r.get("metricas") or {}).get(DECISION_WINDOW) or {}).get("pct_visto") is not None
                    and ((r.get("metricas") or {}).get(DECISION_WINDOW) or {}).get("pct_visto") < 55)
        con_dato = sum(1 for r, _ in ult7
                       if ((r.get("metricas") or {}).get(DECISION_WINDOW) or {}).get("pct_visto") is not None)
        if con_dato >= 6 and rojas / con_dato >= 0.5:
            alerts.append({"tipo": "retencion_roja_semanal", "red": red,
                           "accion": "problema de guion/ritmo: bajar exploracion de temas, subir correccion de estructura"})
    by_mundo = {}
    for r, v in zip(records, verdicts):
        by_mundo.setdefault(r["mundo"], []).append(v["veredicto"])
    for mundo, vs in by_mundo.items():
        if len(vs) >= 3 and all(v in ("debil", "flop") for v in vs[-3:]):
            alerts.append({"tipo": "mundo_agotado", "mundo": mundo,
                           "accion": "pausa 14 dias; vuelve como exploracion con angulo distinto"})
        hits = sum(1 for v in vs if v in ("hit", "superhit"))
        if hits >= 2:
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
def mix_check(semana, fase):
    """semana: lista de etiquetas de slots ya asignados (<=21)."""
    objetivo = MIX[fase]
    cuenta = {k: semana.count(k) for k in objetivo}
    faltan = {k: objetivo[k] - cuenta[k] for k in objetivo}
    return {"fase": fase, "cuenta": cuenta, "objetivo": objetivo, "faltan": faltan,
            "ok": all(v >= 0 for v in faltan.values()) and len(semana) <= 21}

# ---------- CLI ----------
def analyze(records):
    errs = {r.get("video_id", "?"): validate_record(r) for r in records}
    errs = {k: v for k, v in errs.items() if v}
    bases = baselines(records)
    resultados = []
    for r in records:
        base = bases["red_slot"].get(regimen_key(r), {})
        # la base incluye al propio registro: con n<7 no se usa indice; con n>=7 el efecto es menor y se declara
        c = classify(r, base)
        c["score"] = composite_score(r, base)
        c["video_id"], c["red"], c["slot"] = r.get("video_id"), r["red"], r["slot"]
        resultados.append(c)
    return {"errores_registro": errs, "bases": bases, "resultados": resultados,
            "completitud": completeness(records),
            "alertas_patron": patterns(records, resultados)}

if __name__ == "__main__":
    data = json.loads(Path(sys.argv[1]).read_text()) if len(sys.argv) > 1 else json.load(sys.stdin)
    records = data["registros"] if isinstance(data, dict) else data
    print(json.dumps(analyze(records), ensure_ascii=False, indent=2))
