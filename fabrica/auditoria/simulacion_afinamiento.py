#!/usr/bin/env python3
"""Simulación con datos sintéticos + semilla día 1: ¿el afinamiento v1 se engaña?
Compara engine v1 (auditoria/v1/engine_v1.py) con v2 (afinamiento/engine.py).
Correr desde fabrica/:  python3 -I auditoria/simulacion_afinamiento.py
Determinista (semillas fijas)."""
import importlib.util, json, random, statistics, sys
from datetime import date, timedelta
from pathlib import Path
F = Path(__file__).resolve().parents[1]

def load(name, path):
    spec = importlib.util.spec_from_file_location(name, path); m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m); return m
v1 = load("engine_v1", F / "auditoria/v1/engine_v1.py")
v2 = load("engine_v2", F / "afinamiento/engine.py")
REDES = ("tiktok", "instagram", "facebook", "youtube")
D0 = date(2026, 12, 18)

def canal(dias=21, crecimiento=0.0, seed=1, regla=None):
    """3 videos/día × 4 redes. Calidad latente por video (compartida entre redes),
    ruido por red, tendencia de canal. `regla`: aplicada al azar al 50% de videos,
    SIN efecto real (hipótesis nula)."""
    rng = random.Random(seed); recs = []
    for d in range(dias):
        for s, slot in enumerate(("12:30", "16:30", "19:00")):
            vid = f"d{d}s{s}"; q = rng.lognormvariate(0, 0.45)
            aplica = regla is not None and rng.random() < 0.5
            for red in REDES:
                views = int(400 * (1 + crecimiento) ** d * q * rng.lognormvariate(0, 0.35))
                pct = max(8, min(90, rng.gauss(30, 5) + 6 * (q - 1)))
                visto = max(30, min(95, rng.gauss(68, 6))) if red in ("instagram", "youtube") else None
                r = {"video_id": vid, "fecha": (D0 + timedelta(days=d)).isoformat(), "slot": slot, "red": red,
                     "mundo": rng.choice(["cuerpo", "animales", "espacio", "historia", "mapas"]),
                     "formato": "stick-story", "arco": "paradoja", "tipo_gancho": "anomalia",
                     "protagonista": "animal", "duracion_s": 61, "etiqueta": "explorar", "serie": False,
                     "evergreen_o_noticia": "evergreen", "motor_version": "pachopower", "tipo_publicacion": "feed",
                     "reglas_aplicadas": [regla] if aplica else [],
                     "metricas": {"24h": {"views": views, "pct_visto": round(pct, 1), "visto_deslizado_pct": visto,
                                          "compartidos_1000": round(rng.lognormvariate(0.5, 0.6), 2),
                                          "seguidores_1000": round(rng.lognormvariate(0, 0.6), 2)}}}
                recs.append(r)
    return recs

def cuenta(res, campo="veredicto"):
    out = {}
    for c in res["resultados"]:
        out[c[campo]] = out.get(c[campo], 0) + 1
    return dict(sorted(out.items()))

def evidencia_v1(recs, regla):
    """Cómo v1 arma evidencia: cada publicación con la regla «gana» si supera la mediana
    histórica de su régimen (todo el historial, incluida ella)."""
    b = v1.baselines(recs)
    ev = []
    for r in recs:
        if regla in r["reglas_aplicadas"]:
            med = b["red_slot"][v1.regimen_key(r)]["views"]
            ev.append({"aplicada": True, "gano": r["metricas"]["24h"]["views"] > med, "red": r["red"]})
    return ev

def promocion_nula(engine, crecimiento, n_sim=300, dias=14):
    prom = 0
    for k in range(n_sim):
        recs = canal(dias=dias, crecimiento=crecimiento, seed=100 + k, regla="x")
        if engine is v1:
            # v1: el verificador agrega evidencia en orden de llegada; ultimas apariciones
            estado = v1.rule_transition({"estado": "probando"}, evidencia_v1(recs, "x"))[0]
        else:
            estado = v2.rule_transition({"estado": "probando"}, v2.evidencia_con_control(recs, "x"))[0]
        prom += estado == "vigente"
    return prom / n_sim

def main():
    out = {}
    # 1) canal estable, 21 días: ¿cuántos veredictos «rojo»/hit/falso_hit?
    for nombre, crec in (("estable", 0.0), ("crece_8pct_dia", 0.08)):
        recs = canal(crecimiento=crec, seed=11)
        r1, r2 = v1.analyze(recs), v2.analyze(recs)
        out[f"{nombre}_v1_veredictos"] = cuenta(r1)
        out[f"{nombre}_v2_veredictos"] = cuenta(r2)
        out[f"{nombre}_v1_pct_retencion_roja"] = round(100 * sum(c.get("retencion_roja", False) for c in r1["resultados"]) / len(recs), 1)
        out[f"{nombre}_v2_pct_retencion_roja"] = round(100 * sum(c.get("retencion_roja", False) for c in r2["resultados"]) / len(recs), 1)
        out[f"{nombre}_v1_alertas_mundo"] = sorted({a["tipo"] for a in r1["alertas_patron"]})
        out[f"{nombre}_v2_alertas_mundo"] = sorted({a["tipo"] for a in r2["alertas_patron"]})
    # 2) regla SIN efecto: ¿cuántas veces se vuelve «vigente»?
    for crec in (0.0, 0.05):
        out[f"regla_nula_promovida_v1_crec{crec}"] = promocion_nula(v1, crec)
        out[f"regla_nula_promovida_v2_crec{crec}"] = promocion_nula(v2, crec)
    # 3) semilla día 1 real: % visto IG 26,7 y 34,4 contra umbrales canónicos v1
    sem = json.loads((F / "afinamiento/registros-semilla-2026-12-17.json").read_text())["registros"]
    ig = [r for r in sem if r["red"] == "instagram" and r["lectura_temprana"]["pct_visto"] is not None]
    out["semilla_ig_pct_visto"] = [r["lectura_temprana"]["pct_visto"] for r in ig]
    out["semilla_ig_rojo_con_umbral_v1_55"] = [r["lectura_temprana"]["pct_visto"] < 55 for r in ig]
    out["semilla_errores_registro_v2"] = {r["video_id"] + "|" + r["red"]: v2.validate_record(r) for r in sem[:2]}
    print(json.dumps(out, ensure_ascii=False, indent=1))

if __name__ == "__main__":
    main()
