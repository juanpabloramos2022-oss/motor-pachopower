#!/usr/bin/env python3
"""Linter pre-producción de script.json — «Ahora ya lo sabes» (Frente 3).

FAIL (reglas de Pablo / canal, bloquean):
  L01 anomalía dentro de las primeras 4 palabras (declarable con `anomalia` en la línea 1)
  L02 prohibido «¿Sabías que?», «¿Te has preguntado?», «El secreto oculto de»
  L03 frases de 4–10 palabras, tope 11 (11 = alerta; <4 o >11 = FAIL)
  L04 bucle final exacto «ahora ya sabes que...» + primera línea que lo completa
ALERTA (hipótesis en prueba, NUNCA bloquean):
  A01 micro-payoff < 15 s · A02 re-gancho 15–25 s · A03 payoff principal ≥55 %
  (≥65 % en ~60 s si el micro-payoff ya pagó) · A04 escalera ≤15 s sin payoff ·
  A05 callback · A06 ≤2 frases de contexto seguidas · A07 presupuesto 60 s
  (145–160 palabras, 18–20 frases) · A08 constantes del experimento activo
Uso: python3 -I guionista/linter_guion.py script.json [--lines L] [--words W]
     [--duracion S] [--experimento exp.json] [--json]
Salida 0 = sin FAIL, 1 = FAIL, 2 = entrada ilegible.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

_AQUI = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
if str(_AQUI) not in sys.path:
    sys.path.insert(0, str(_AQUI))
import rasgos as R  # noqa: E402

VERSION = "guionista-linter-v1-2026-12-18"
PROHIBIDAS = (("sabias que", "«¿Sabías que?»"), ("te has preguntado", "«¿Te has preguntado?»"),
              ("el secreto oculto de", "«El secreto oculto de»"))
ESTADO_DEFAULT = _AQUI.parent / "afinamiento" / "estado-afinamiento.json"
HIPOTESIS_REGLA = {"A01": "micro-payoff-antes-15s", "A02": "regancho-15-25s", "A04": "escalera-payoffs-12-15s"}

def _n(x):
    return "None" if x is None else (f"{x:.1f}".replace(".", ",") if isinstance(x, float) else str(x))

def lint(script: dict, lines_json=None, words_json=None, duracion_s=None,
         experimento: dict | None = None, reglas: list | None = None) -> dict:
    fallos, alertas, info = [], [], []
    res = R.extraer(script, lines_json, words_json, duracion_s)
    ra, meta, lin = res["rasgos"], res["meta"], res["lineas"]
    # ---------------- FAIL
    p = ra["palabras_hasta_anomalia"]
    if p is None or p > 4:
        why = {"declarada_no_encontrada": "la `anomalia` declarada no está en la línea 1",
               "no_localizada": "no se localiza (declárala con `anomalia` en la línea 1 o reescribe)"}.get(meta["anomalia_fuente"], f"termina en la palabra {p}")
        fallos.append({"id": "L01", "regla": "anomalía en las primeras 4 palabras", "detalle": why})
    for i, l in enumerate(script["lines"]):
        for campo in ("text", "tts"):
            t = " ".join(re.findall(r"[a-z0-9]+", R.normalizar(l.get(campo) or "")))
            for pat, nom in PROHIBIDAS:
                if re.search(rf"\b{pat}\b", t):
                    fallos.append({"id": "L02", "regla": "fórmula prohibida",
                                   "detalle": f"{nom} en {campo} de la línea {i + 1}"})
    for d in lin:
        if d["palabras"] < R.MIN_PAL or d["palabras"] > R.MAX_PAL_TOPE:
            fallos.append({"id": "L03", "regla": "frase de 4–10 palabras (tope 11)",
                           "detalle": f"línea {d['i'] + 1}: {d['palabras']} palabras «{d['texto']}»"})
        elif d["palabras"] == R.MAX_PAL_TOPE:
            alertas.append({"id": "L03", "hipotesis": None, "detalle": f"línea {d['i'] + 1}: 11 palabras (tope; objetivo ≤10)"})
    if not ra["bucle_ok"]:
        fallos.append({"id": "L04", "regla": "bucle «ahora ya sabes que...» → primera línea", "detalle": meta["bucle_motivo"]})
    # ---------------- ALERTA (hipótesis)
    est = {r.get("id"): r.get("estado") for r in (reglas or [])}
    def alerta(aid, txt):
        rid = HIPOTESIS_REGLA.get(aid)
        alertas.append({"id": aid, "hipotesis": rid, "estado_regla": est.get(rid) if rid else None, "detalle": txt})
    pp = ra["primer_payoff_s"]
    if pp is None or pp >= 15:
        alerta("A01", f"primer payoff a {_n(pp)} s (hipótesis: < 15 s)")
    if not any(15 <= x <= 25 for x in ra["regancho_s"]):
        alerta("A02", f"re-ganchos en {ra['regancho_s']} s: ninguno entre 15 y 25 s")
    dur = ra["duracion_s"] or 0
    umbral = 65.0 if (55 <= dur <= 75 and pp is not None and pp < 15) else 55.0
    if ra["payoff_pct"] is None or ra["payoff_pct"] < umbral:
        alerta("A03", f"payoff principal al {_n(ra['payoff_pct'])} % (hipótesis: ≥{umbral:.0f} %)")
    if ra["max_hueco_sin_payoff_s"] is None or ra["max_hueco_sin_payoff_s"] > 15:
        alerta("A04", f"tramo máximo sin payoff {_n(ra['max_hueco_sin_payoff_s'])} s (hipótesis: ≤15 s)")
    if not ra["callback"]:
        alerta("A05", "sin callback en la penúltima frase")
    if ra["racha_contexto_max"] > 2:
        alerta("A06", f"{ra['racha_contexto_max']} frases de contexto seguidas ({_n(meta['racha_contexto_max_s'])} s) sin payoff ni re-gancho")
    if 55 <= dur <= 75 and not (145 <= ra["palabras"] <= 160 and 18 <= ra["frases"] <= 20):
        alerta("A07", f"presupuesto 60 s: {ra['palabras']} palabras / {ra['frases']} frases (skill: 145–160 / 18–20)")
    if experimento:
        import experimentos as X
        for v in X.verificar_constantes(ra, experimento):
            alerta("A08", f"experimento «{experimento.get('id')}» contaminado: {v}")
    # ---------------- INFO
    if meta["estimado"]:
        info.append(f"tiempos ESTIMADOS ({meta['metodo_tiempos']}): los segundos son aproximados; con data/lines.json son reales")
    if meta["roles_inferidos"]:
        info.append(f"{meta['roles_inferidos']} roles inferidos por heurística (declara `rol` por línea para fijarlos)")
    info.extend(meta["advertencias"])
    return {"version": VERSION, "resultado": "FAIL" if fallos else "PASS", "fallos": fallos,
            "alertas": alertas, "info": info, "rasgos": ra}

def _texto(r: dict, nombre: str) -> str:
    out = [f"{VERSION} — {nombre}"]
    for f in r["fallos"]:
        out.append(f"FAIL   {f['id']} {f['regla']}: {f['detalle']}")
    for a in r["alertas"]:
        tag = f" [hipótesis {a['hipotesis']}: {a.get('estado_regla') or 'sin estado'}]" if a.get("hipotesis") else " [hipótesis, no bloquea]"
        out.append(f"ALERTA {a['id']}{tag} {a['detalle']}")
    for i in r["info"]:
        out.append(f"INFO   {i}")
    out.append(f"RESULTADO: {r['resultado']} ({len(r['fallos'])} FAIL, {len(r['alertas'])} ALERTA)")
    return "\n".join(out)

def main(argv=None) -> int:
    import argparse
    ap = argparse.ArgumentParser(description="Linter de guion: reglas de Pablo = FAIL, hipótesis = ALERTA")
    ap.add_argument("script")
    ap.add_argument("--lines")
    ap.add_argument("--words")
    ap.add_argument("--duracion", type=float)
    ap.add_argument("--experimento", help="JSON de un experimento (experimentos.disenar)")
    ap.add_argument("--estado", default=str(ESTADO_DEFAULT))
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args(argv)
    try:
        script, lj, wj = R.cargar(a.script, a.lines, a.words)
        exp = json.loads(Path(a.experimento).read_text(encoding="utf-8")) if a.experimento else None
        reglas = None
        if a.estado and Path(a.estado).exists():
            reglas = json.loads(Path(a.estado).read_text(encoding="utf-8")).get("reglas_aprendidas")
        dur = a.duracion if a.duracion else script.get("duracion_real_s")
        r = lint(script, lj, wj, dur, exp, reglas)
    except (OSError, ValueError, KeyError, TypeError) as e:
        print(f"ERROR entrada ilegible: {e}", file=sys.stderr)
        return 2
    print(json.dumps(r, ensure_ascii=False, indent=1) if a.json else _texto(r, a.script))
    return 1 if r["fallos"] else 0

if __name__ == "__main__":
    sys.exit(main())
