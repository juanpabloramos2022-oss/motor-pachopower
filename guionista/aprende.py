#!/usr/bin/env python3
"""Aprender de retención con n pequeño, sin promover ruido — «Ahora ya lo sabes» (Frente 3).

Método (unidad = VIDEO, nunca video×red):
1. Rasgo binarizado (p. ej. primer_payoff_s < 15) desde rasgos.py.
2. Resultado por registro = ln(métrica / mediana de SU régimen) con
   engine.base_para (as-of, sin el propio video, red×slot×feed/Trial×motor×banda).
   La base se calcula solo con registros que SÍ tienen la métrica (corrige el
   n inflado de engine: ver LEEME). Trial excluido por defecto. Faltante = None.
3. «Ganó» = supera la mediana de los videos SIN el rasgo, misma red y misma
   semana ISO (control concurrente, ≥2 controles). Formato de evidencia de
   engine.evidencia_con_control: {aplicada, gano, red, video_id, fecha}.
4. Por video (engine._por_video: mayoría de redes, empate = no ganó) ->
   prueba exacta de signo (engine.binom_cola) + posterior Beta con prior
   escéptico Beta(5,5) + Holm sobre todos los rasgos evaluados a la vez.
5. Compuertas para «candidata»: n ≥ 8 videos, p_Holm ≤ 0,10, ganó en ≥2 redes,
   no solo-proxy (los videos sin ningún dato de curva no cuentan para el motor),
   sin confusión con mundo/formato/slot/motor/banda.
6. NUNCA declara vigente: solo una candidata se manda a engine.rule_transition,
   que decide. Reglas vigente_por_pablo: ley, fuera del ciclo.
7. Anti-peeking: sin `mirada` declarada es MONITOREO y nada llega a candidata
   (mirar cada día con α completo da 20,8 % de promoción falsa en la nula: ver
   resultados-simulacion.json). Una mirada es {"k": j, "de": K} de un plan
   pre-registrado y usa α/K (Bonferroni entre miradas). Experimento de diseño:
   una sola mirada a n_min => {"k": 1, "de": 1}.

Estados: sin_datos / senal_debil / probando / candidata.
"""
from __future__ import annotations

import json
import math
import random
import statistics
import sys
import zlib
from datetime import date
from pathlib import Path

_AQUI = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
for _p in (str(_AQUI), str(_AQUI.parent / "afinamiento")):
    if _p not in sys.path:
        sys.path.insert(0, _p)
import engine  # noqa: E402

U = engine.UMBRALES
PRIOR_A, PRIOR_B = 5, 5            # escéptico: equivale a 10 videos previos mitad y mitad
CONFUSION_CAMPOS = ("mundo", "formato", "slot", "motor_version", "banda_duracion")
CONFUSION_TV_MIN = 0.4             # distancia de variación total mínima para alertar
CONFUSION_P = 0.01                 # permutación por campo (≈0,05 Bonferroni sobre 5 campos)
CONFUSION_PERM = 500
MIN_CONTROLES = 2                  # igual que engine.evidencia_con_control

RASGOS_BINARIOS = {
    "micro_payoff_temprano": {"rasgo": "primer_payoff_s", "op": "<", "umbral": 15, "regla_id": "micro-payoff-antes-15s"},
    "regancho_15_25": {"rasgo": "regancho_s", "op": "alguno_en", "umbral": [15, 25], "regla_id": "regancho-15-25s"},
    "escalera_payoffs": {"rasgo": "max_hueco_sin_payoff_s", "op": "<=", "umbral": 15, "regla_id": "escalera-payoffs-12-15s"},
    "payoff_principal_55": {"rasgo": "payoff_pct", "op": ">=", "umbral": 55, "regla_id": None},
    "callback": {"rasgo": "callback", "op": "es", "umbral": True, "regla_id": None},
    "anomalia_2_palabras": {"rasgo": "palabras_hasta_anomalia", "op": "<=", "umbral": 2, "regla_id": None},
    "contexto_corto": {"rasgo": "racha_contexto_max", "op": "<=", "umbral": 2, "regla_id": None},
    "ritmo_alto": {"rasgo": "palabras_por_s", "op": ">=", "umbral": 2.6, "regla_id": None},
    "densidad_alta": {"rasgo": "densidad_payoffs_min", "op": ">=", "umbral": 5, "regla_id": None},
    "gancho_cifra": {"rasgo": "tipo_gancho", "op": "es", "umbral": "cifra", "regla_id": None},
}

def binarizar(rasgos: dict | None, nombre: str):
    """True/False, o None si el rasgo falta (faltante no es «no»)."""
    d = RASGOS_BINARIOS[nombre]
    if not rasgos:
        return None
    v = rasgos.get(d["rasgo"])
    if v is None:
        return None
    op, u = d["op"], d["umbral"]
    if op == "<": return v < u
    if op == "<=": return v <= u
    if op == ">=": return v >= u
    if op == "es": return v == u
    if op == "alguno_en": return any(u[0] <= x <= u[1] for x in v)
    raise ValueError(op)

# ------------------------------------------------------------------ resultado por video
def _fuente(r: dict, m: dict) -> str:
    f = m.get("fuente") or r.get("fuente_retencion") or ""
    return "curva" if "curva" in str(f).lower() else "proxy"

def _sem(f: str):
    d = date.fromisoformat(str(f)[:10])
    return d.isocalendar()[:2]

def resultados_por_video(registros: list[dict], metrica: str = "pct_visto", ventana: str = engine.DECISION_WINDOW,
                         incluir_trial: bool = False, base_fn=None) -> dict:
    """{video_id: {fecha, contexto, redes{red: {rel, valor, base, n_base, nivel_base, fuente}}}} + exclusiones.
    base_fn(registro, registros_con_dato) permite inyectar una base equivalente (simulación)."""
    def valor(r):
        v = engine._m(r, ventana).get(metrica)
        return v if (v is not None and not isinstance(v, bool) and v > 0) else None
    con_dato = [r for r in registros if valor(r) is not None and not r.get("fallo_tecnico")]
    excl = {"trial": [], "sin_dato": [], "cero_sospechoso": [], "sin_base": [], "duplicado": []}
    videos: dict[str, dict] = {}
    for r in registros:
        clave = f"{r.get('video_id')}|{r.get('red')}"
        if r.get("tipo_publicacion") == "trial" and not incluir_trial:
            excl["trial"].append(clave); continue
        m = engine._m(r, ventana)
        v = m.get(metrica)
        if v is None or r.get("fallo_tecnico"):
            excl["sin_dato"].append(clave); continue
        if v <= 0:
            excl["cero_sospechoso"].append(clave); continue
        b = base_fn(r, con_dato) if base_fn else engine.base_para(r, con_dato, ventana)
        med = b.get(metrica)
        if b.get("n", 0) < U["base_minima"]["sin_base"] or not med:
            excl["sin_base"].append(clave); continue
        vid = str(r["video_id"])
        d = videos.setdefault(vid, {"fecha": r.get("fecha"), "contexto": {
            "mundo": r.get("mundo"), "formato": r.get("formato"), "slot": r.get("slot"),
            "motor_version": r.get("motor_version"), "banda_duracion": engine.banda_duracion(r)}, "redes": {}})
        if r["red"] in d["redes"]:
            excl["duplicado"].append(clave); continue
        d["redes"][r["red"]] = {"rel": math.log(v / med), "valor": v, "base": med, "n_base": b["n"],
                                "nivel_base": b.get("nivel_base"), "fuente": _fuente(r, m)}
    return {"metrica": metrica, "ventana": ventana, "videos": videos,
            "excluidos": {k: sorted(v) for k, v in excl.items()}}

# ------------------------------------------------------------------ evidencia y estadística
def evidencia_rasgo(videos: dict, binario: dict) -> list[dict]:
    """Evidencia en formato engine.evidencia_con_control (+ «fuente»). Control concurrente:
    videos SIN el rasgo, misma red y semana ISO (ya relativos a su régimen)."""
    ev = []
    for vid in sorted(videos):
        if binario.get(vid) is not True:
            continue
        d = videos[vid]
        for red in sorted(d["redes"]):
            x = d["redes"][red]
            ctrl = [videos[c]["redes"][red]["rel"] for c in videos
                    if c != vid and binario.get(c) is False and red in videos[c]["redes"]
                    and _sem(videos[c]["fecha"]) == _sem(d["fecha"])]
            if len(ctrl) < MIN_CONTROLES:
                continue
            ev.append({"aplicada": True, "gano": x["rel"] > statistics.median(ctrl), "red": red,
                       "video_id": vid, "fecha": d["fecha"], "fuente": x["fuente"]})
    return ev

def posterior_mayor_05(k: int, n: int, a0: int = PRIOR_A, b0: int = PRIOR_B) -> float:
    """P(θ > 0,5 | k de n) con prior Beta(a0,b0) entero: I_x(a,b) = P(Bin(a+b−1,x) ≥ a)."""
    a, b = a0 + k, b0 + n - k
    return 1.0 - engine.binom_cola(a, a + b - 1, 0.5)

def holm(pvals: dict) -> dict:
    """Ajuste de Holm (step-down), m = número de rasgos evaluados a la vez."""
    orden = sorted(pvals, key=lambda k: (pvals[k], k))
    m, prev, out = len(orden), 0.0, {}
    for j, k in enumerate(orden):
        prev = max(prev, min(1.0, (m - j) * pvals[k]))
        out[k] = prev
    return out

def _tv(a: list, b: list) -> float:
    cats = sorted({str(x) for x in a} | {str(x) for x in b})
    return 0.5 * sum(abs(sum(str(x) == c for x in a) / len(a) - sum(str(x) == c for x in b) / len(b)) for c in cats)

def confusion(videos: dict, binario: dict, nombre: str) -> list[dict]:
    """Alerta si el rasgo co-varía con mundo/formato/slot/motor/banda más de lo que da el azar
    (permutación determinista, semilla = crc32 del rasgo y los videos)."""
    vids = sorted(v for v in videos if binario.get(v) is not None)
    lab = [binario[v] for v in vids]
    if sum(lab) < 3 or len(lab) - sum(lab) < 3:
        return []
    rng = random.Random(zlib.crc32(("|".join([nombre] + vids)).encode()))
    alertas = []
    for campo in CONFUSION_CAMPOS:
        vals = [videos[v]["contexto"].get(campo) for v in vids]
        if len({str(x) for x in vals}) < 2:
            continue
        obs = _tv([x for x, l in zip(vals, lab) if l], [x for x, l in zip(vals, lab) if not l])
        if obs < CONFUSION_TV_MIN:
            continue
        perm, ge = lab[:], 0
        for _ in range(CONFUSION_PERM):
            rng.shuffle(perm)
            ge += _tv([x for x, l in zip(vals, perm) if l], [x for x, l in zip(vals, perm) if not l]) >= obs - 1e-12
        p = (1 + ge) / (1 + CONFUSION_PERM)
        if p <= CONFUSION_P:
            alertas.append({"campo": campo, "tv": round(obs, 3), "p_perm": round(p, 4)})
    return alertas

# ------------------------------------------------------------------ evaluación
def evaluar(registros: list[dict], rasgos_por_video: dict, nombres=None, reglas: list | None = None,
            metrica: str = "pct_visto", incluir_trial: bool = False, base_fn=None,
            confusion_modo: str = "siempre", resultados: dict | None = None,
            mirada: dict | None = None) -> dict:
    """registros: los del afinamiento (video×red). rasgos_por_video: {video_id: rasgos (dict de rasgos.py)}.
    reglas: reglas_aprendidas de estado-afinamiento.json (para saber su estado actual)."""
    nombres = list(nombres or RASGOS_BINARIOS)
    if mirada is not None:
        k_m, de_m = int(mirada["k"]), int(mirada["de"])
        if not (1 <= k_m <= de_m):
            raise ValueError("mirada {k, de} con 1 <= k <= de (plan pre-registrado)")
        alfa = U["regla_alfa"] / de_m
    else:
        alfa = U["regla_alfa"]
    res = resultados or resultados_por_video(registros, metrica, incluir_trial=incluir_trial, base_fn=base_fn)
    videos = res["videos"]
    estado_regla = {r.get("id"): r.get("estado") for r in (reglas or [])}
    filas, pvals = {}, {}
    for nom in nombres:
        binario = {vid: binarizar(rasgos_por_video.get(vid), nom) for vid in videos}
        ev = evidencia_rasgo(videos, binario)
        pv = engine._por_video(ev)
        n, k = len(pv), sum(v["gano"] for v in pv)
        redes_g = sorted(set().union(*[v["redes_g"] for v in pv if v["gano"]])) if k else []
        curva_vids = {e["video_id"] for e in ev if e["fuente"] == "curva"}
        ev_motor = [{kk: e[kk] for kk in ("aplicada", "gano", "red", "video_id", "fecha")}
                    for e in ev if e["video_id"] in curva_vids]
        p = engine.binom_cola(k, n) if n else 1.0
        pvals[nom] = p
        filas[nom] = {
            "rasgo": RASGOS_BINARIOS[nom]["rasgo"], "regla_id": RASGOS_BINARIOS[nom]["regla_id"],
            "n_videos_con_rasgo": sum(1 for v in binario.values() if v is True),
            "n_videos_control": sum(1 for v in binario.values() if v is False),
            "n_videos_sin_rasgo_medible": sum(1 for v in binario.values() if v is None),
            "n": n, "ganados": k, "redes_ganadas": redes_g, "p_signo": round(p, 5),
            "posterior_p_mejor": round(posterior_mayor_05(k, n), 4),
            "n_videos_con_curva": len(curva_vids & {v["video_id"] for v in pv}),
            "solo_proxy": n > 0 and not curva_vids,
            "evidencia": ev, "_ev_motor": ev_motor, "_binario": binario,
        }
    ph = holm(pvals)
    algun_vigente = False
    for nom in nombres:
        f = filas[nom]
        f["p_holm"] = round(ph[nom], 5)
        n, k = f["n"], f["ganados"]
        bloqueos, alertas = [], []
        if confusion_modo == "siempre":
            alertas = confusion(videos, f["_binario"], nom)
        if n == 0:
            estado, motivo = "sin_datos", "sin videos con rasgo + resultado de retención + ≥2 controles concurrentes"
        elif n < U["regla_min_videos"]:
            estado, motivo = "senal_debil", f"n={n} videos < {U['regla_min_videos']}: no se interpreta"
        else:
            if k * 2 <= n:
                bloqueos.append("no_supera_azar_en_contra_o_empate")
            if ph[nom] > alfa:
                bloqueos.append(f"p_holm={ph[nom]:.3f} > {alfa:.4g}")
            if len(f["redes_ganadas"]) < U["regla_min_redes"]:
                bloqueos.append("gana en < 2 redes")
            if f["solo_proxy"]:
                bloqueos.append("solo_proxy: sin curva no se promueve")
            elif len(engine._por_video(f["_ev_motor"])) < U["regla_min_videos"]:
                bloqueos.append("videos con curva < 8")
            if not bloqueos and confusion_modo != "siempre":
                alertas = confusion(videos, f["_binario"], nom)
            if alertas:
                bloqueos.append("confusion: " + ", ".join(a["campo"] for a in alertas))
            if mirada is None and not bloqueos:
                bloqueos.append("monitoreo: pasaría compuertas, pero solo una mirada declarada del plan promueve")
            estado = "probando" if bloqueos else "candidata"
            motivo = "; ".join(bloqueos) if bloqueos else "pasa compuertas: decide engine.rule_transition"
        f.update(estado=estado, motivo=motivo, alerta_confusion=alertas)
        actual = estado_regla.get(f["regla_id"], "probando") if f["regla_id"] else "probando"
        if actual == "vigente_por_pablo":
            f["veredicto_motor"] = {"estado": actual, "motivo": "ley de Pablo: fuera del ciclo"}
        elif estado == "candidata" or actual in ("vigente", "degradada"):
            st, why = engine.rule_transition({"estado": actual}, f["_ev_motor"])
            f["veredicto_motor"] = {"desde": actual, "estado": st, "motivo": why}
            algun_vigente |= (st == "vigente" and actual != "vigente")
        else:
            f["veredicto_motor"] = {"desde": actual, "estado": None, "motivo": "no enviada al motor: " + motivo}
        f["evidencia_para_motor"] = f.pop("_ev_motor") if (estado == "candidata" or actual in ("vigente", "degradada")) else []
        f.pop("_ev_motor", None)
        f.pop("_binario")
    max_n = max([f["n"] for f in filas.values()] or [0])
    if algun_vigente:
        veredicto = "propuesta de promoción calculada por engine.rule_transition: la registra el verificador en el ledger; no se aplica sola"
    elif max_n < U["regla_min_videos"]:
        veredicto = f"n insuficiente (máx {max_n} videos con evidencia < {U['regla_min_videos']}): nada se promueve"
    else:
        veredicto = "sin promoción: ningún rasgo supera Holm + compuertas"
    return {"version": "guionista-aprende-v1-2026-12-18", "metrica": metrica, "unidad": "video",
            "mirada": mirada, "alfa_mirada": round(alfa, 5),
            "n_videos_con_resultado": len(videos), "excluidos": res["excluidos"],
            "rasgos_evaluados": len(nombres), "veredicto": veredicto, "rasgos": filas}

def _cli():
    import argparse
    ap = argparse.ArgumentParser(description="Evalúa rasgos de guion contra retención (no promueve: propone)")
    ap.add_argument("registros", help="JSON con {registros:[...]} del afinamiento")
    ap.add_argument("rasgos", help="JSON {video_id: rasgos} (salida de rasgos.py, campo rasgos)")
    ap.add_argument("--estado", help="estado-afinamiento.json (estado actual de las reglas)")
    ap.add_argument("--metrica", default="pct_visto")
    ap.add_argument("--mirada", help="k/K de un plan pre-registrado (p. ej. 1/1); sin ella = monitoreo")
    a = ap.parse_args()
    mir = None
    if a.mirada:
        k_m, de_m = a.mirada.split("/")
        mir = {"k": int(k_m), "de": int(de_m)}
    regs = json.loads(Path(a.registros).read_text(encoding="utf-8"))
    regs = regs["registros"] if isinstance(regs, dict) else regs
    ras = json.loads(Path(a.rasgos).read_text(encoding="utf-8"))
    reglas = json.loads(Path(a.estado).read_text(encoding="utf-8")).get("reglas_aprendidas") if a.estado else None
    print(json.dumps(evaluar(regs, ras, reglas=reglas, metrica=a.metrica, mirada=mir), ensure_ascii=False, indent=1, default=list))

if __name__ == "__main__":
    _cli()
