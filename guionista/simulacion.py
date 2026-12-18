#!/usr/bin/env python3
"""Simulación con semilla del método de aprende.py — evidencia de que no promueve ruido.

Escenarios (todos pasan por aprende.evaluar + engine.rule_transition reales):
- nula_observacional: 30 videos, 10 rasgos binarios al azar, SIN efecto.
  Tasa de promoción falsa por rasgo y familiar (algún rasgo promovido).
  Comparación: lo que haría el motor solo (sin Holm ni compuertas) con los 10.
- nula_mirando_cada_dia: misma nula, evaluando al cierre de cada día (peeking):
  ingenua (α completo), plan Bonferroni α/K y monitoreo por defecto (no promueve).
- potencia_diseno: experimento de UNA variable (1 video experimental/día en
  cuadrado latino de slots, 2 controles), efecto real +15 % retención relativa,
  n = 8, 12, 20, 30 (+45, 60, 90 para hallar n_min) y su nula correspondiente;
  además efecto +30 % para n = 8..30 (qué se detecta con poco n).
- potencia_observacional: 30 videos, 10 rasgos, uno con +15 %.

Modelo de ruido (SUPUESTO, no medido: n=2 reales): % visto log-normal por red
(IG proxy 30 %, YouTube con curva 38 %), efecto de slot ±3 %, deriva +0,2 %/día,
efecto de video σ=0,20 compartido entre redes y ruido por red σ=0,10.
IG 16:30 = Trial (excluido). TikTok/Facebook sin retención (no se generan).
La base as-of se calcula con base_rapida, verificada igual a engine.base_para
por test (misma ventana 21 d, sin el propio video, caída a red sin slot).
"""
from __future__ import annotations

import json
import math
import random
import statistics
import sys
from datetime import date, timedelta
from pathlib import Path

_AQUI = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
for _p in (str(_AQUI), str(_AQUI.parent / "afinamiento")):
    if _p not in sys.path:
        sys.path.insert(0, _p)
import engine  # noqa: E402
import aprende  # noqa: E402
import experimentos  # noqa: E402

SEMILLA = 20261218
SLOTS = ("12:30", "16:30", "19:00")
MODELO = {
    "mu_pct_visto": {"instagram": 30.0, "youtube": 38.0},
    "fuente": {"instagram": "proxy_avg_watch", "youtube": "curva_studio"},
    "efecto_slot_log": {"12:30": -0.03, "16:30": 0.0, "19:00": 0.03},
    "deriva_log_dia": 0.002, "sigma_video": 0.20, "sigma_red": 0.10,
    "dias_historia": 7, "mundos": 5, "formatos": 2, "efecto_rel": 0.15,
    "nota": "ruido supuesto (no medido): con n=2 videos reales no hay forma de estimarlo; "
            "re-correr con sigma medida cuando haya >=30 videos con curva",
}
# valor que binariza a True / False para cada rasgo de aprende.RASGOS_BINARIOS
VALORES = {
    "micro_payoff_temprano": ("primer_payoff_s", 10.0, 25.0),
    "regancho_15_25": ("regancho_s", [20.0], [32.0]),
    "escalera_payoffs": ("max_hueco_sin_payoff_s", 12.0, 25.0),
    "payoff_principal_55": ("payoff_pct", 70.0, 45.0),
    "callback": ("callback", True, False),
    "anomalia_2_palabras": ("palabras_hasta_anomalia", 2, 4),
    "contexto_corto": ("racha_contexto_max", 2, 5),
    "ritmo_alto": ("palabras_por_s", 2.7, 2.4),
    "densidad_alta": ("densidad_payoffs_min", 6.0, 3.0),
    "gancho_cifra": ("tipo_gancho", "cifra", "anomalia"),
}
NOMBRES = list(aprende.RASGOS_BINARIOS)
assert set(NOMBRES) == set(VALORES)

def rasgos_desde_binarios(b: dict) -> dict:
    return {VALORES[k][0]: (VALORES[k][1] if v else VALORES[k][2]) for k, v in b.items()}

# ------------------------------------------------------------------ base rápida (== engine.base_para)
def base_rapida_factory(metrica="pct_visto", ventana="24h"):
    cache = {}
    def fn(r, con_dato):
        key = id(con_dato)
        if key not in cache:
            cache.clear()
            g1, g2 = {}, {}
            for x in con_dato:
                if not engine._m(x, ventana) or x.get("fallo_tecnico"):
                    continue
                item = (engine._fecha(x), x.get("video_id"), engine._m(x, ventana).get(metrica))
                g1.setdefault(engine.regimen_key(x), []).append(item)
                g2.setdefault(engine.regimen_key(x, con_slot=False), []).append(item)
            cache[key] = (g1, g2, con_dato)
        g1, g2, _ = cache[key]
        f = engine._fecha(r)
        if f is None:
            return {"n": 0, "nivel_base": "red_slot"}
        corte = f - timedelta(days=engine.UMBRALES["ventana_base_dias"])
        def sel(items):
            v = [(val) for (fx, vid, val) in items if fx is not None and corte <= fx < f and vid != r.get("video_id")]
            return {"n": len(v), metrica: engine.median(v)} if v else None
        b = sel(g1.get(engine.regimen_key(r), []))
        nivel = "red_slot"
        if not b or b["n"] < engine.UMBRALES["base_minima"]["sin_base"]:
            b2 = sel(g2.get(engine.regimen_key(r, con_slot=False), []))
            if b2 and b2["n"] >= engine.UMBRALES["base_minima"]["sin_base"]:
                b, nivel = b2, "red_sin_slot"
        b = dict(b or {"n": 0})
        b["nivel_base"] = nivel
        return b
    return fn

# ------------------------------------------------------------------ generación
D0 = date(2027, 1, 4)   # lunes: semanas ISO limpias

def _registro(vid, fecha, slot, red, valor, mundo, formato):
    return {"video_id": vid, "fecha": fecha.isoformat(), "slot": slot, "red": red, "mundo": mundo,
            "formato": formato, "arco": "paradoja", "tipo_gancho": "anomalia", "protagonista": "animal",
            "duracion_s": 61, "etiqueta": "explorar", "serie": False, "evergreen_o_noticia": "evergreen",
            "motor_version": "pachopower",
            "tipo_publicacion": "trial" if (red == "instagram" and slot == "16:30") else "feed",
            "metricas": {"24h": {"pct_visto": round(valor, 2), "edad_h": 24.0,
                                 "fuente": MODELO["fuente"][red]}}}

def generar(rng: random.Random, videos_plan: list[dict], efecto_rasgo: str | None, efecto_rel: float,
            sigma_video: float | None = None):
    """videos_plan: [{dia, slot, binarios|None}] (None = historia sin rasgos). Devuelve (registros, rasgos_por_video)."""
    sv = MODELO["sigma_video"] if sigma_video is None else sigma_video
    regs, ras = [], {}
    for k, p in enumerate(videos_plan):
        vid = f"v{k:03d}"
        fecha = D0 + timedelta(days=p["dia"])
        u = rng.gauss(0.0, sv)
        b = p.get("binarios")
        if b is not None:
            ras[vid] = rasgos_desde_binarios(b)
            if efecto_rasgo and b.get(efecto_rasgo):
                u += math.log(1.0 + efecto_rel)
        mundo = f"m{rng.randrange(MODELO['mundos'])}"
        formato = ("inside-out", "stick-story")[rng.randrange(MODELO["formatos"])]
        for red in ("instagram", "youtube"):
            lv = (math.log(MODELO["mu_pct_visto"][red]) + MODELO["efecto_slot_log"][p["slot"]]
                  + MODELO["deriva_log_dia"] * p["dia"] + u + rng.gauss(0.0, MODELO["sigma_red"]))
            regs.append(_registro(vid, fecha, p["slot"], red, math.exp(lv), mundo, formato))
    return regs, ras

def plan_observacional(rng, n_videos=30):
    H = MODELO["dias_historia"]
    plan = [{"dia": d, "slot": s, "binarios": None} for d in range(H) for s in SLOTS]
    for i in range(n_videos):
        plan.append({"dia": H + i // 3, "slot": SLOTS[i % 3],
                     "binarios": {nom: rng.random() < 0.5 for nom in NOMBRES}})
    return plan

def plan_diseno(rng, n_exp, rasgo="micro_payoff_temprano"):
    """1 experimental/día con slot de cuadrado latino (experimentos.cuadrado_latino), 2 controles."""
    H = MODELO["dias_historia"]
    plan = [{"dia": d, "slot": s, "binarios": None} for d in range(H) for s in SLOTS]
    slots_exp = experimentos.cuadrado_latino(n_exp, semilla=rng.randrange(1 << 30))
    for d in range(n_exp):
        for s in SLOTS:
            plan.append({"dia": H + d, "slot": s, "binarios": {rasgo: s == slots_exp[d]}})
    return plan

def _promovidos(ev: dict) -> list[str]:
    return [k for k, f in ev["rasgos"].items()
            if f["estado"] == "candidata" and (f.get("veredicto_motor") or {}).get("estado") == "vigente"]

def _motor_solo(regs, ras, base_fn) -> int:
    """Qué promovería engine.rule_transition si se le mandaran los 10 rasgos sin Holm ni compuertas."""
    res = aprende.resultados_por_video(regs, base_fn=base_fn)
    n = 0
    for nom in NOMBRES:
        b = {v: aprende.binarizar(ras.get(v), nom) for v in res["videos"]}
        ev = aprende.evidencia_rasgo(res["videos"], b)
        ev = [{k: e[k] for k in ("aplicada", "gano", "red", "video_id", "fecha")} for e in ev]
        n += engine.rule_transition({"estado": "probando"}, ev)[0] == "vigente"
    return n

def wilson(k, n, z=1.96):
    if n == 0:
        return [None, None]
    p = k / n
    d = 1 + z * z / n
    c = (p + z * z / (2 * n)) / d
    h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return [round(max(0.0, c - h), 4), round(min(1.0, c + h), 4)]

def _tasa(k, n):
    return {"tasa": round(k / n, 4), "k": k, "n": n, "ic95": wilson(k, n)}

# ------------------------------------------------------------------ escenarios
def nula_observacional(temporadas, semilla=SEMILLA, n_videos=30, motor_solo=True):
    rng = random.Random(f"{semilla}-nula-obs-{n_videos}")
    fam = por_rasgo = solo = 0
    estados = {}
    for _ in range(temporadas):
        regs, ras = generar(rng, plan_observacional(rng, n_videos), None, 0.0)
        bf = base_rapida_factory()
        ev = aprende.evaluar(regs, ras, NOMBRES, base_fn=bf, confusion_modo="en_compuerta", mirada={"k": 1, "de": 1})
        pr = _promovidos(ev)
        fam += bool(pr)
        por_rasgo += len(pr)
        for f in ev["rasgos"].values():
            estados[f["estado"]] = estados.get(f["estado"], 0) + 1
        if motor_solo:
            solo += _motor_solo(regs, ras, bf) > 0
    out = {"temporadas": temporadas, "videos": n_videos, "rasgos": len(NOMBRES),
           "fp_por_rasgo": _tasa(por_rasgo, temporadas * len(NOMBRES)),
           "fp_familiar_holm": _tasa(fam, temporadas),
           "estados": dict(sorted(estados.items()))}
    if motor_solo:
        out["fp_familiar_motor_solo_sin_holm"] = _tasa(solo, temporadas)
    return out

def nula_mirando_cada_dia(temporadas, semilla=SEMILLA, n_videos=30):
    """Peeking: evaluar al cierre de cada día. Tres políticas sobre las MISMAS temporadas:
    ingenua (α completo cada día), plan Bonferroni (α/K con K = días mirados) y monitoreo
    (sin mirada declarada: lo que hace aprende.evaluar por defecto)."""
    rng = random.Random(f"{semilla}-nula-peek-{n_videos}")
    H = MODELO["dias_historia"]
    dias = list(range(H + 2, H + (n_videos + 2) // 3))     # mira al cierre de cada día
    K = len(dias)
    fam = {"ingenua": 0, "bonferroni": 0, "monitoreo": 0}
    for _ in range(temporadas):
        regs, ras = generar(rng, plan_observacional(rng, n_videos), None, 0.0)
        hit = {k: False for k in fam}
        for j, d in enumerate(dias, 1):
            corte = (D0 + timedelta(days=d)).isoformat()
            sub = [r for r in regs if r["fecha"] <= corte]
            res = aprende.resultados_por_video(sub, base_fn=base_rapida_factory())
            for pol, mir in (("ingenua", {"k": 1, "de": 1}), ("bonferroni", {"k": j, "de": K}), ("monitoreo", None)):
                if not hit[pol]:
                    ev = aprende.evaluar(sub, ras, NOMBRES, confusion_modo="en_compuerta", resultados=res, mirada=mir)
                    hit[pol] = bool(_promovidos(ev))
        for k in fam:
            fam[k] += hit[k]
    return {"temporadas": temporadas, "videos": n_videos, "miradas": K,
            "fp_familiar_ingenua_alfa_completo_cada_dia": _tasa(fam["ingenua"], temporadas),
            "fp_familiar_plan_bonferroni_alfa_sobre_K": _tasa(fam["bonferroni"], temporadas),
            "fp_familiar_monitoreo_por_defecto": _tasa(fam["monitoreo"], temporadas)}

def diseno(temporadas, n_exp, efecto_rel, semilla=SEMILLA, sigma_video=None, rasgo="micro_payoff_temprano"):
    tag = f"{semilla}-diseno-{n_exp}-{efecto_rel}-{sigma_video}"
    rng = random.Random(tag)
    k = 0
    for _ in range(temporadas):
        regs, ras = generar(rng, plan_diseno(rng, n_exp, rasgo), rasgo if efecto_rel else None, efecto_rel, sigma_video)
        ev = aprende.evaluar(regs, ras, [rasgo], base_fn=base_rapida_factory(), confusion_modo="en_compuerta", mirada={"k": 1, "de": 1})
        k += bool(_promovidos(ev))
    return _tasa(k, temporadas)

def potencia_observacional(temporadas, semilla=SEMILLA, n_videos=30, efecto_rel=0.15):
    rng = random.Random(f"{semilla}-pot-obs-{n_videos}")
    k = otros = 0
    for _ in range(temporadas):
        regs, ras = generar(rng, plan_observacional(rng, n_videos), "micro_payoff_temprano", efecto_rel)
        pr = _promovidos(aprende.evaluar(regs, ras, NOMBRES, base_fn=base_rapida_factory(), confusion_modo="en_compuerta", mirada={"k": 1, "de": 1}))
        k += "micro_payoff_temprano" in pr
        otros += any(p != "micro_payoff_temprano" for p in pr)
    return {"temporadas": temporadas, "videos": n_videos, "potencia_rasgo_con_efecto": _tasa(k, temporadas),
            "fp_familiar_otros_9": _tasa(otros, temporadas)}

def correr(temporadas=2000, temporadas_potencia=1000, temporadas_peek=500, ns=(8, 12, 20, 30), ns_extra=(45, 60, 90)):
    out = {"version": "guionista-simulacion-v1-2026-12-18", "semilla": SEMILLA, "modelo": MODELO,
           "criterio_promocion": "estado candidata en aprende Y engine.rule_transition devuelve vigente",
           "alfa": engine.UMBRALES["regla_alfa"]}
    out["nula_observacional"] = nula_observacional(temporadas)
    out["nula_mirando_cada_dia"] = nula_mirando_cada_dia(temporadas_peek)
    pot = {}
    for n in tuple(ns) + tuple(ns_extra):
        pot[str(n)] = {"potencia": diseno(temporadas_potencia, n, MODELO["efecto_rel"]),
                       "fp_nula": diseno(temporadas_potencia, n, 0.0)}
    out["potencia_diseno"] = {"efecto_rel": MODELO["efecto_rel"], "temporadas_por_n": temporadas_potencia,
                              "experimentales_por_dia": 1, "controles_por_dia": 2, "por_n": pot}
    out["potencia_diseno_efecto_30"] = {str(n): diseno(temporadas_potencia // 2, n, 0.30) for n in ns}
    out["sensibilidad_sigma_video_030"] = {str(n): diseno(temporadas_potencia // 2, n, MODELO["efecto_rel"], sigma_video=0.30)
                                           for n in (30, 60)}
    out["potencia_observacional"] = potencia_observacional(temporadas_potencia)
    obj = 0.80
    alcanza = [int(n) for n, v in pot.items() if v["potencia"]["tasa"] >= obj]
    out["n_min"] = {"objetivo_potencia": obj, "n_min": min(alcanza) if alcanza else None,
                    "regla": "menor n de la tabla con potencia >= objetivo; si ninguno, n=None y el experimento "
                             "solo puede detectar efectos mayores a +15 %"}
    out["verificacion_rapida"] = verificacion_rapida()
    return out

def verificacion_rapida():
    """Subconjunto pequeño que el test recalcula byte a byte (determinismo)."""
    return {"nula_observacional_60": nula_observacional(60, motor_solo=False),
            "diseno_n8_efecto_60": diseno(60, 8, MODELO["efecto_rel"])}

if __name__ == "__main__":
    import argparse
    ap = argparse.ArgumentParser()
    ap.add_argument("--temporadas", type=int, default=2000)
    ap.add_argument("--potencia", type=int, default=1000)
    ap.add_argument("--peek", type=int, default=500)
    ap.add_argument("--salida", default=str(_AQUI / "resultados-simulacion.json"))
    a = ap.parse_args()
    res = correr(a.temporadas, a.potencia, a.peek)
    Path(a.salida).write_text(json.dumps(res, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(json.dumps({k: res[k] for k in ("nula_observacional", "nula_mirando_cada_dia", "n_min")}, ensure_ascii=False, indent=1))
