#!/usr/bin/env python3
"""Demo sobre datos reales del día 1 (2026-12-17) -> guionista/demo-dia1.json.

Reconstruye los guiones desde dia1/*.md y ejemplo-piloto (ver guionista/dia1/),
extrae rasgos, compara los tiempos estimados con los segundos que retención
anotó el 2026-12-17, ubica la zona proxy de IG, corre el linter y aprende.evaluar
sobre los registros semilla reales. Veredicto honesto: n insuficiente.
Determinista: sin fechas de ejecución ni tiempos medidos dentro del JSON.
"""
from __future__ import annotations

import copy
import json
import sys
from pathlib import Path

_AQUI = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
for _p in (str(_AQUI), str(_AQUI.parent / "afinamiento")):
    if _p not in sys.path:
        sys.path.insert(0, _p)
import engine  # noqa: E402
import rasgos as R  # noqa: E402
import curva as C  # noqa: E402
import aprende as A  # noqa: E402
import linter_guion as L  # noqa: E402
import experimentos as X  # noqa: E402

AF = _AQUI.parent / "afinamiento"
GUIONES = {  # video_id del registro -> archivo reconstruido
    "Lewisuchus": "lewisuchus.script.json",
    "rata topo desnuda (semilla serie)": "rata-topo.script.json",
    "oceanos OSIRIS-APEX": "oceanos.script.json",
}
# segundos anotados por retención 2026-12-17 sobre el video publicado (línea 1-based)
ANCLAS = {
    "Lewisuchus": [(5, "inicio", 12.9), (5, "fin", 16.3), (6, "inicio", 16.4), (9, "inicio", 27.1)],
    "rata topo desnuda (semilla serie)": [(7, "inicio", 18.2), (8, "fin", 23.0), (9, "inicio", 23.3), (10, "inicio", 27.1)],
}

MICROGANCHO_V1 = {  # frase 20 del .md (v1), la que Pablo corrigió 2026-12-17 08:30
    "lewisuchus.script.json": "Y medía solo un metro...",
    "rata-topo.script.json": "Y todo empieza porque...",
    "oceanos.script.json": "Y todo empezó con ese punto...",
}

def _v1(script: dict, arch: str) -> dict | None:
    """Variante v1 del bucle: «ahora ya lo sabes.» + microgancho (el piloto nació con v2: None)."""
    if arch not in MICROGANCHO_V1:
        return None
    s = copy.deepcopy(script)
    mg = MICROGANCHO_V1[arch]
    s["lines"] = s["lines"][:-1] + [{"text": "ahora ya lo sabes.", "tts": "ahora ya lo sabes.", "caps": "AHORA YA LO SABES"},
                                    {"text": mg, "tts": mg, "caps": mg.upper()}]
    return s

def construir() -> dict:
    semilla = json.loads((AF / "registros-semilla-2026-12-17.json").read_text(encoding="utf-8"))["registros"]
    estado = json.loads((AF / "estado-afinamiento.json").read_text(encoding="utf-8"))
    reglas = estado["reglas_aprendidas"]
    guiones, rasgos_por_video = {}, {}
    for vid, arch in list(GUIONES.items()) + [("piloto-corazon (no publicado)", "piloto-corazon.script.json")]:
        s = json.loads((_AQUI / "dia1" / arch).read_text(encoding="utf-8"))
        res = R.extraer(s, duracion_s=s["duracion_real_s"])
        lint = L.lint(s, duracion_s=s["duracion_real_s"], reglas=reglas)
        v1 = _v1(s, arch)
        lint_v1 = L.lint(v1, duracion_s=s["duracion_real_s"], reglas=reglas) if v1 else None
        anclas = []
        for ln, borde, seg in ANCLAS.get(vid, []):
            est = res["lineas"][ln - 1]["inicio_s" if borde == "inicio" else "fin_s"]
            anclas.append({"linea": ln, "borde": borde, "anotado_s": seg, "estimado_s": round(est, 2),
                           "error_s": round(est - seg, 2)})
        g = {"archivo": f"guionista/dia1/{arch}", "reconstruccion": s.get("_reconstruccion"),
             "duracion_real_s": s["duracion_real_s"], "rasgos": res["rasgos"], "meta": res["meta"],
             "roles": [{"linea": d["i"] + 1, "rol": d["rol"], "inferido": d["inferido"], "inicio_s": d["inicio_s"]}
                       for d in res["lineas"] if d["rol"] != "contexto"],
             "contraste_tiempos_estimados": anclas or None,
             "linter": {"resultado": lint["resultado"], "fallos": [f["id"] for f in lint["fallos"]],
                        "alertas": [a["id"] for a in lint["alertas"]]},
             "linter_con_bucle_v1": ({"resultado": lint_v1["resultado"], "fallos": [f["id"] for f in lint_v1["fallos"]],
                                      "detalle": [f["detalle"] for f in lint_v1["fallos"]]} if lint_v1 else None)}
        reg_ig = next((r for r in semilla if r["video_id"] == vid and r["red"] == "instagram"), None)
        if reg_ig is not None:
            lt = reg_ig.get("lectura_temprana") or {}
            g["registro_campos_dialogo"] = R.para_registro(res, reg_ig)
            g["zona_proxy_ig"] = C.zona_proxy(res, pct_visto=lt.get("pct_visto"), duracion_s=reg_ig.get("duracion_s"),
                                              edad_h=lt.get("edad_h"))
            g["curva_por_segundo"] = None
            z = g["zona_proxy_ig"]
            if z["frase"] and anclas:
                err = max(abs(x["error_s"]) for x in anclas)
                ini = res["lineas"][z["frase"] - 1]["inicio_s"]
                fin = res["lineas"][z["frase"]]["inicio_s"] if z["frase"] < len(res["lineas"]) else res["rasgos"]["duracion_s"]
                cerca = [f for f, borde in ((z["frase"] - 1, ini), (z["frase"] + 1, fin)) if abs(z["segundo_proxy"] - borde) <= err]
                z["margen_estimacion_s"] = err
                z["ambigua_con_frase"] = cerca or None
            rasgos_por_video[vid] = res["rasgos"]
        guiones[vid] = g
    errores = {f"{r['video_id']}|{r['red']}": engine.validate_record(r) for r in semilla}
    ev = A.evaluar(semilla, rasgos_por_video, reglas=reglas)
    resumen = {k: {"estado": f["estado"], "n": f["n"], "motivo": f["motivo"],
                   "veredicto_motor": f["veredicto_motor"]} for k, f in ev["rasgos"].items()}
    ids_guion = {d["regla_id"] for d in A.RASGOS_BINARIOS.values() if d["regla_id"]}
    motor = {r["id"]: list(engine.rule_transition(r, r.get("evidencia") or []))
             for r in reglas if r.get("id") in ids_guion}
    nm = X.n_min_desde_simulacion(X.tabla_potencia())
    n_ev = max(f["n"] for f in ev["rasgos"].values())
    return {
        "version": "guionista-demo-dia1-v1",
        "datos": "registros-semilla-2026-12-17.json (lecturas tempranas 2,5-9,1 h; ninguna en ventana 24 h)",
        "guiones": guiones,
        "registros_errores_validate_record": {k: v for k, v in errores.items() if v},
        "aprende": {"veredicto": ev["veredicto"], "n_videos_con_resultado": ev["n_videos_con_resultado"],
                    "excluidos": ev["excluidos"], "rasgos": resumen},
        "motor_reglas_en_prueba": motor,
        "n_necesario_segun_simulacion": nm,
        "veredicto": (f"n insuficiente, nada se promueve: {n_ev} videos con evidencia de 24 h "
                      f"(mínimo {engine.UMBRALES['regla_min_videos']}; n_min de diseño {nm['n_min']}). "
                      "Las alertas del linter sobre Lewisuchus y rata topo coinciden con el diagnóstico de retención "
                      "(payoff tardío), pero son hipótesis: n=2 con proxy y edades desiguales no prueban nada."),
        "lo_que_falta": [
            "data/lines.json reales de los 3 videos (los tiempos aquí son estimados; contraste con anclas de retención incluido)",
            "tipo_publicacion y motor_version en los 9 registros (validate_record los marca faltantes)",
            "lecturas 24 h/72 h en ventana de edad (las de hoy son 2,5-9,1 h y no cuentan)",
            "curva por segundo (YouTube Studio): sin ella nada se promueve, solo zona_proxy",
            "tts de rata topo y gap_ms reconstruidos por el reconstructor, no los del proyecto",
            "rol micro_payoff y anomalía: inferidos/declarados por el reconstructor, no por el autor",
        ],
    }

if __name__ == "__main__":
    out = json.dumps(construir(), ensure_ascii=False, indent=1, default=list) + "\n"
    if "--stdout" in sys.argv:
        print(out, end="")
    else:
        (_AQUI / "demo-dia1.json").write_text(out, encoding="utf-8")
        print("demo-dia1.json escrito")
