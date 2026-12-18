#!/usr/bin/env python3
"""Diseñador de experimentos de guion de UNA variable — «Ahora ya lo sabes» (Frente 3).

Sin romper la parrilla 12:30/16:30/19:00:
- Máximo 1 video experimental de 3 por día (configurable), sale de la cuota
  «explorar» semanal (engine.MIX[fase]) y nunca 2 experimentos en el mismo video.
- Slot del video experimental por cuadrado latino: en cada bloque de 3 días el
  experimental pasa una vez por cada slot (el slot no se confunde con la variable).
- IG 16:30 es Trial Reel: ese registro queda fuera del análisis (sus otras redes
  cuentan); el cuadrado latino lo reparte parejo entre brazos.
- Constantes declaradas que el guion debe mantener (todo menos la variable y
  los rasgos acoplados a ella).
- Hipótesis + valida_si + n_min (de resultados-simulacion.json) + regla de
  parada: no mirar antes de n_min; decidir a T+72 h del video n_min.
Salida compatible con `experimentos_activos` de estado-afinamiento.json y con
el bloque `experimento` que engine.validate_record exige en cada registro.
Nada se publica ni se activa sin OK de Pablo: el diseño nace «propuesto».
"""
from __future__ import annotations

import json
import random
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

SLOTS = ("12:30", "16:30", "19:00")
SLOT_TRIAL_IG = "16:30"
RESULTADOS_SIM = _AQUI / "resultados-simulacion.json"

# brazo experimental / control legibles para el guionista
BRAZOS = {
    "micro_payoff_temprano": ("primer dato que paga el gancho ANTES del s 15", "primer dato que paga el gancho en el s 15 o después"),
    "regancho_15_25": ("un re-gancho entre el s 15 y el 25", "ningún re-gancho entre el s 15 y el 25"),
    "escalera_payoffs": ("ningún tramo > 15 s sin payoff", "al menos un tramo > 15 s sin payoff"),
    "payoff_principal_55": ("payoff principal al 55 % o después", "payoff principal antes del 55 %"),
    "callback": ("penúltima frase = callback al gancho", "sin callback (penúltima frase nueva)"),
    "anomalia_2_palabras": ("anomalía completa en las 2 primeras palabras", "anomalía en las palabras 3-4"),
    "contexto_corto": ("máx 2 frases de contexto seguidas", "3 o más frases de contexto seguidas"),
    "ritmo_alto": (">= 2,6 palabras/s", "< 2,6 palabras/s"),
    "densidad_alta": (">= 5 payoffs por minuto", "< 5 payoffs por minuto"),
    "gancho_cifra": ("gancho con cifra", "gancho sin cifra (anomalía/contradicción)"),
}
ACOPLADOS = {
    "micro_payoff_temprano": {"primer_payoff_s", "max_hueco_sin_payoff_s", "n_payoffs", "densidad_payoffs_min"},
    "regancho_15_25": {"regancho_s"},
    "escalera_payoffs": {"max_hueco_sin_payoff_s", "n_payoffs", "densidad_payoffs_min", "primer_payoff_s"},
    "payoff_principal_55": {"payoff_pct"},
    "callback": {"callback"},
    "anomalia_2_palabras": {"palabras_hasta_anomalia", "tipo_gancho"},
    "contexto_corto": {"racha_contexto_max"},
    "ritmo_alto": {"palabras_por_s", "palabras", "duracion_s"},
    "densidad_alta": {"densidad_payoffs_min", "n_payoffs", "max_hueco_sin_payoff_s"},
    "gancho_cifra": {"tipo_gancho", "palabras_hasta_anomalia"},
}
# rango que el guion debe mantener (min, max) o valor exacto; None = sin límite
CONSTANTES = {
    "bucle_ok": True,                          # ley de Pablo
    "palabras_hasta_anomalia": (1, 4),         # ley de Pablo
    "frases_fuera_4_10": (0, 0),
    "duracion_s": (55.0, 70.0),
    "palabras": (140, 165),
    "frases": (17, 21),
    "callback": True,
    "payoff_pct": (55.0, None),
    "regancho_s": "alguno_15_25",
    "racha_contexto_max": (0, 3),
}

def cuadrado_latino(n_dias: int, semilla: int = 0, slots=SLOTS) -> list[str]:
    """Slot del experimental por día. Bloques de 3 días = filas rotadas de un cuadrado
    latino 3×3 con orden de columnas barajado por semilla fija: cada bloque cubre los 3 slots."""
    rng = random.Random(f"cuadrado-latino-{semilla}")
    base = list(slots)
    rng.shuffle(base)
    k = len(base)
    filas = [[base[(i + j) % k] for j in range(k)] for i in range(k)]
    out, b = [], 0
    while len(out) < n_dias:
        out.extend(filas[b % k])
        b += 1
    return out[:n_dias]

def tabla_potencia(ruta=RESULTADOS_SIM) -> dict | None:
    p = Path(ruta)
    if not p.exists():
        return None
    return json.loads(p.read_text(encoding="utf-8"))

def n_min_desde_simulacion(sim: dict | None, objetivo: float = 0.80) -> dict:
    piso = engine.UMBRALES["regla_min_videos"]
    if not sim:
        return {"n_min": None, "potencia": None, "advertencia": "sin resultados-simulacion.json: correr simulacion.py"}
    por_n = sim["potencia_diseno"]["por_n"]
    filas = sorted((int(n), v["potencia"]["tasa"]) for n, v in por_n.items())
    ok = [(n, p) for n, p in filas if p >= objetivo and n >= piso]
    if ok:
        n, p = ok[0]
        e30 = sim.get("potencia_diseno_efecto_30") or {}
        alt = sorted(int(k) for k, v in e30.items() if v["tasa"] >= objetivo and int(k) >= piso)
        return {"n_min": n, "potencia": p, "objetivo": objetivo, "advertencia": None,
                "efecto_rel": sim["potencia_diseno"]["efecto_rel"],
                "n_min_si_efecto_30": alt[0] if alt else None,
                "potencia_efecto_30_por_n": {k: v["tasa"] for k, v in sorted(e30.items(), key=lambda kv: int(kv[0]))}}
    n, p = filas[-1]
    return {"n_min": None, "n_max_simulado": n, "potencia": p, "objetivo": objetivo,
            "advertencia": f"ningún n de la tabla llega a potencia {objetivo:.0%} para +{sim['potencia_diseno']['efecto_rel']:.0%}; "
                           f"con n={n} la potencia es {p:.0%}: un «no promovida» NO prueba que el rasgo no sirva"}

def constantes_para(variable: str) -> dict:
    return {k: v for k, v in CONSTANTES.items() if k not in ACOPLADOS[variable]}

def verificar_constantes(rasgos: dict, experimento: dict) -> list[str]:
    """Violaciones de las constantes declaradas (el experimento queda contaminado si hay alguna)."""
    out = []
    for k, c in experimento["constantes"].items():
        v = rasgos.get(k)
        if v is None:
            out.append(f"{k}: sin medir (None)")
        elif c == "alguno_15_25":
            if not any(15 <= x <= 25 for x in v):
                out.append(f"{k}={v}: debe haber un re-gancho entre 15 y 25 s")
        elif isinstance(c, (list, tuple)):
            lo, hi = c
            if (lo is not None and v < lo) or (hi is not None and v > hi):
                out.append(f"{k}={v}: fuera de [{lo}, {hi}]")
        elif v != c:
            out.append(f"{k}={v!r}: debe ser {c!r}")
    return out

def disenar(variable: str, hipotesis: str, valida_si: str, desde: str, semilla: int = 0,
            max_por_dia: int = 1, sim: dict | None = None, n_objetivo: int | None = None) -> dict:
    if isinstance(variable, (list, tuple)):
        if len(variable) != 1:
            raise ValueError("un experimento prueba exactamente 1 variable")
        variable = variable[0]
    if variable not in aprende.RASGOS_BINARIOS:
        raise ValueError(f"variable desconocida {variable!r}: {', '.join(aprende.RASGOS_BINARIOS)}")
    if not hipotesis or not valida_si:
        raise ValueError("hipótesis y valida_si se pre-registran antes de producir")
    date.fromisoformat(desde)
    nm = n_min_desde_simulacion(sim if sim is not None else tabla_potencia())
    if n_objetivo:
        n = max(int(n_objetivo), engine.UMBRALES["regla_min_videos"])
        adv = (None if n == nm["n_min"] else
               f"n={n} elegido a mano (n_min de la tabla: {nm['n_min']}): la potencia para +15 % no es la de la tabla")
    else:
        n = nm["n_min"] or nm.get("n_max_simulado") or engine.UMBRALES["regla_min_videos"]
        adv = nm["advertencia"]
    exp_s, ctrl_s = BRAZOS[variable]
    d = aprende.RASGOS_BINARIOS[variable]
    return {
        "id": f"guion-{variable}-{desde}",
        "tipo": "guion_una_variable",
        "dueno": "estratega",
        "estado": "propuesto",
        "requiere_ok_pablo": True,
        "variables": [variable],
        "rasgo": d["rasgo"], "regla_id": d["regla_id"],
        "brazo_experimental": exp_s, "brazo_control": ctrl_s,
        "hipotesis": hipotesis, "valida_si": valida_si,
        "n_min": n, "potencia_esperada": nm["potencia"] if n == (nm["n_min"] or nm.get("n_max_simulado")) else None,
        "advertencia_potencia": adv,
        "potencia_si_efecto_30": nm.get("potencia_efecto_30_por_n"),
        "duracion_estimada_dias": -(-n // max_por_dia),
        "constantes": constantes_para(variable),
        "fuera_del_guion": "voz, motor, estilo y subtítulos como siempre (rotación normal); frame 0 y título "
                           "NO cambian como parte de este experimento (eso es carril Probador)",
        "cuota": "explorar", "max_experimentales_por_dia": max_por_dia,
        "trial_ig_1630": "registro IG 16:30 (Trial) excluido del análisis; slot balanceado por cuadrado latino",
        "analisis": {"metrica": "pct_visto", "ventana": engine.DECISION_WINDOW, "confirmacion": engine.CONFIRM_WINDOW,
                     "control": "videos sin la variable, misma red y semana ISO, relativos a su régimen",
                     "decide": "aprende.evaluar -> engine.rule_transition (nunca a mano)"},
        "regla_parada": {
            "no_mirar_antes_de_n": n,
            "decidir": f"a T+72 h del video experimental número {n} (confirmación 72 h)",
            "una_sola_mirada": True,
            "mirada": {"k": 1, "de": 1},
            "si_no_promueve": "cerrar como inconcluso; no repetir el mismo experimento sin cambiar el efecto buscado",
            "aborto_solo_por": "veto de calidad o FAIL de linter/puerta; nunca por mirar resultados parciales",
        },
        "desde": desde, "semilla": semilla,
    }

def planificar(experimentos: list[dict], dias: int | None = None, max_por_dia: int = 1,
               fase: str = "aprendizaje") -> dict:
    """Asignación diaria: ≤ max_por_dia experimentales/día, ≤ cuota explorar/semana, slots
    distintos (nunca 2 experimentos en un mismo video). Devuelve {asignacion, balance, avisos}."""
    if not experimentos:
        return {"asignacion": [], "balance": {}, "avisos": []}
    ids = [e["id"] for e in experimentos]
    if len(set(ids)) != len(ids):
        raise ValueError("ids de experimento repetidos")
    if max_por_dia < 1 or max_por_dia > len(SLOTS):
        raise ValueError("max_por_dia entre 1 y 3")
    cuota = engine.MIX[fase]["explorar"]
    inicio = min(date.fromisoformat(e["desde"]) for e in experimentos)
    pend = {e["id"]: e["n_min"] for e in experimentos}
    seq = {e["id"]: cuadrado_latino(e["n_min"] * 3 + 3, e.get("semilla", 0)) for e in experimentos}
    usados = {e["id"]: 0 for e in experimentos}
    por_semana: dict = {}
    asign, avisos, rr = [], [], 0
    limite = dias if dias is not None else 7 * sum(pend.values())
    for d in range(limite):
        if not any(pend.values()):
            break
        f = inicio + timedelta(days=d)
        sem = f.isocalendar()[:2]
        ocup: dict[str, str] = {}
        activos = [e for e in experimentos if pend[e["id"]] > 0 and date.fromisoformat(e["desde"]) <= f]
        for j in range(len(activos)):
            if len(ocup) >= max_por_dia:
                break
            if por_semana.get(sem, 0) >= cuota:
                avisos.append(f"{f}: cuota explorar semanal ({cuota}) agotada")
                break
            e = activos[(rr + j) % len(activos)]
            s = seq[e["id"]]
            k = usados[e["id"]]
            while s[k] in ocup:              # slot ya usado hoy por otro experimento
                k += 1
            slot = s[k]
            s[k], s[usados[e["id"]]] = s[usados[e["id"]]], s[k]
            usados[e["id"]] += 1
            ocup[slot] = e["id"]
            pend[e["id"]] -= 1
            por_semana[sem] = por_semana.get(sem, 0) + 1
        rr += 1
        for slot in SLOTS:
            if slot in ocup:
                asign.append({"fecha": f.isoformat(), "slot": slot, "brazo": "experimental", "experimento": ocup[slot],
                              "ig_trial_excluido": slot == SLOT_TRIAL_IG})
            elif ocup:
                asign.append({"fecha": f.isoformat(), "slot": slot, "brazo": "control",
                              "controla": sorted(ocup.values()), "ig_trial_excluido": slot == SLOT_TRIAL_IG})
    if any(pend.values()):
        avisos.append(f"faltan videos experimentales al cierre del plan: {pend}")
    balance = {}
    for e in experimentos:
        ss = [a["slot"] for a in asign if a.get("experimento") == e["id"]]
        balance[e["id"]] = {s: ss.count(s) for s in SLOTS}
    return {"asignacion": asign, "balance": balance, "avisos": avisos, "cuota_explorar_semana": cuota}

def experimento_para_registro(exp: dict, brazo: str) -> dict:
    """Bloque `experimento` del registro video×red (pasa engine.validate_record)."""
    if brazo not in ("experimental", "control"):
        raise ValueError("brazo experimental|control")
    return {"id": exp["id"], "variables": list(exp["variables"]), "hipotesis": exp["hipotesis"],
            "valida_si": exp["valida_si"], "brazo": brazo}

def checklist(experimentos: list[dict], plan: dict, fecha: str) -> dict:
    """Checklist del día para el guionista (lo que debe hacer en cada slot)."""
    por_id = {e["id"]: e for e in experimentos}
    items = []
    for a in [x for x in plan["asignacion"] if x["fecha"] == fecha]:
        if a["brazo"] == "experimental":
            e = por_id[a["experimento"]]
            ins = [f"EXPERIMENTAL «{e['id']}»: {e['brazo_experimental']}",
                   "mantener constantes: " + ", ".join(sorted(e["constantes"])),
                   "declarar en la ficha: experimento (id, variable, hipótesis, valida_si) y brazo experimental"]
        else:
            ins = [f"CONTROL de {', '.join(a['controla'])}: " + "; ".join(por_id[i]["brazo_control"] for i in a["controla"]),
                   "no aplicar la variable del experimento; el resto, como siempre"]
        if a["ig_trial_excluido"]:
            ins.append("IG 16:30 sale como Trial: ese registro no entra al análisis (las otras 3 redes sí)")
        items.append({"slot": a["slot"], "brazo": a["brazo"], "instrucciones": ins})
    return {"fecha": fecha, "items": items, "pasos_comunes": [
        "correr python3 -I guionista/linter_guion.py script.json (FAIL = se rehace; ALERTA = hipótesis, decide el guionista)",
        "registrar rasgos (rasgos.py) en el registro del video; bloque experimento en las 4 redes",
        "no mirar resultados del experimento antes de n_min; nada se publica sin OK de Pablo",
    ] if items else ["sin experimento de guion hoy: guion normal, registrar rasgos igual"]}

def _cli():
    import argparse
    ap = argparse.ArgumentParser(description="Experimentos de guion de una variable")
    sub = ap.add_subparsers(dest="cmd", required=True)
    d = sub.add_parser("disenar")
    d.add_argument("--variable", required=True, choices=sorted(aprende.RASGOS_BINARIOS))
    d.add_argument("--desde", required=True)
    d.add_argument("--hipotesis", default=None)
    d.add_argument("--valida-si", default=None)
    d.add_argument("--max-por-dia", type=int, default=1)
    d.add_argument("--checklist", help="fecha YYYY-MM-DD para el checklist")
    a = ap.parse_args()
    hip = a.hipotesis or f"El brazo «{BRAZOS[a.variable][0]}» retiene más que «{BRAZOS[a.variable][1]}» en este canal"
    val = a.valida_si or "aprende.evaluar => candidata y engine.rule_transition => vigente (n>=n_min, p_holm<=0,10, >=2 redes, con curva)"
    try:
        exp = disenar(a.variable, hip, val, a.desde, max_por_dia=a.max_por_dia)
        plan = planificar([exp], max_por_dia=a.max_por_dia)
    except ValueError as e:
        print(f"ERROR: {e}", file=sys.stderr)
        sys.exit(2)
    out = {"experimentos_activos": [exp], "plan": plan}
    if a.checklist:
        out["checklist"] = checklist([exp], plan, a.checklist)
    print(json.dumps(out, ensure_ascii=False, indent=1))

if __name__ == "__main__":
    _cli()
