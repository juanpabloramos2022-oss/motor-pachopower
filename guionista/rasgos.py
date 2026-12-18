#!/usr/bin/env python3
"""Rasgos de guion registrables por video — «Ahora ya lo sabes» (Frente 3).

Extrae de un script.json (lines[{text,tts,caps,gap_ms?,rol?}]) y, si existen,
de data/lines.json ({duration, lines[{i,text,start,end}]}) y data/words.json
([{w,line,s,e}]) un juego de rasgos con nombre y versión fijos para que entren
directo en los registros del afinamiento v2 (mismos nombres que
engine.DIALOGUE_FEATURES).

Honestidad:
- Sin lines.json los tiempos se ESTIMAN (tasa de palabras + sílabas) y todo el
  resultado lleva `estimado: True`.
- Cada línea puede declarar `rol`; si falta, se infiere por heurística y la
  línea queda marcada `inferido: True` (y el conteo va en meta).
- Lo que no se puede medir es None, jamás 0.

Solo librería estándar; determinista (mismo input = mismos bytes).
"""
from __future__ import annotations

import json
import re
import sys
import unicodedata
from pathlib import Path

_AQUI = Path(__file__).resolve().parent
sys.dont_write_bytecode = True  # no dejar .pyc dentro de afinamiento/
for _p in (str(_AQUI), str(_AQUI.parent / "afinamiento")):
    if _p not in sys.path:
        sys.path.insert(0, _p)
import engine  # noqa: E402

RASGOS_VERSION = "guionista-rasgos-v1-2026-12-18"

ROLES = ("gancho", "contexto", "micro_payoff", "regancho", "payoff", "callback", "cierre")
ROLES_PAYOFF = ("micro_payoff", "payoff")
TIPOS_GANCHO = ("anomalia", "cifra", "pregunta", "contradiccion", "pov", "versus", "otro")

# Orden canónico de los rasgos registrables (los de engine.DIALOGUE_FEATURES incluidos).
CAMPOS_RASGOS = (
    "tipo_gancho", "palabras_hasta_anomalia", "primer_payoff_s", "regancho_s",
    "n_payoffs", "densidad_payoffs_min", "max_hueco_sin_payoff_s", "payoff_pct",
    "callback", "bucle_ok", "racha_contexto_max", "palabras", "frases",
    "palabras_por_s", "frases_fuera_4_10", "verbo_fisico_pct", "frase_citable",
    "duracion_s",
)

# Voz 3 medida en el piloto corazón: 147 palabras, 60,7 s con lead/outro/pausas => ~2,6 pal/s.
TASA_PALABRAS_S = 2.6
LEAD_S, OUTRO_S, GAP_S = 0.25, 0.35, 0.18      # defaults de kit-visual/build_audio.py
MIN_PAL, MAX_PAL_OBJ, MAX_PAL_TOPE = 4, 10, 11  # dialogo-atrapador: 4-10, máx 11

# ---------------------------------------------------------------- texto
def sin_acentos(s: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn")

def normalizar(s: str) -> str:
    s = sin_acentos(str(s or "")).lower().replace("…", "...")
    return re.sub(r"\s+", " ", s).strip()

_RE_TOKEN = re.compile(r"\w+(?:[.,'’]\w+)*%?")

def tokens(s: str) -> list[str]:
    """Palabras como las cuenta el canal: «5,3%», «100.000» y «CO₂» = 1 palabra; «...» no cuenta."""
    return _RE_TOKEN.findall(str(s or ""))

def n_palabras(s: str) -> int:
    return len(tokens(s))

def silabas(palabra: str) -> int:
    p = normalizar(palabra)
    if any(c.isdigit() for c in p):          # cifra sin pasar a letra: estimación gruesa
        return max(2, 2 * sum(c.isdigit() for c in p))
    return max(1, len(re.findall(r"[aeiouy]+", p)))

NUMEROS_LETRA = {
    "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once",
    "doce", "trece", "catorce", "quince", "dieciseis", "diecisiete", "dieciocho",
    "diecinueve", "veinte", "veintiun", "veintiuno", "veintidos", "veintitres",
    "veinticuatro", "veinticinco", "veintiseis", "veintisiete", "veintiocho",
    "veintinueve", "treinta", "cuarenta", "cincuenta", "sesenta", "setenta", "ochenta",
    "noventa", "cien", "ciento", "doscientos", "trescientos", "cuatrocientos",
    "quinientos", "seiscientos", "setecientos", "ochocientos", "novecientos", "mil",
    "millon", "millones", "billon", "billones", "mitad", "doble", "triple",
}
_RE_FECHA = re.compile(r"\b(hace\b.*\banos|siglo|\b1\d{3}\b|\b20\d{2}\b|milenio)")

_MODISMOS_NUMERICOS = ("tres dimensiones", "dos puntos", "una y otra vez")

def tiene_cifra(*textos: str) -> bool:
    for t in textos:
        n = normalizar(t)
        for m in _MODISMOS_NUMERICOS:   # número que no es dato
            n = n.replace(m, " ")
        if re.search(r"\d", n) or "por ciento" in n:
            return True
        if any(w in NUMEROS_LETRA for w in re.findall(r"[a-z]+", n)):
            return True
    return False

def es_fecha(*textos: str) -> bool:
    """Una cifra de fecha/edad («hace 236 millones de años») es contexto, no payoff
    (así lo leyó retención 2026-12-17 en Lewisuchus)."""
    return any(_RE_FECHA.search(normalizar(t)) for t in textos)

# ---------------------------------------------------------------- roles
_RE_REGANCHO = [re.compile(p) for p in (
    r"\bpero espera\b", r"^espera\b", r"\b(algo|lo) (todavia |aun )?mas (raro|extrano|loco|increible|dificil)\b",
    r"\blo (imposible|raro|extrano|increible|curioso)\b", r"\by (aqui|ahi) viene\b",
    r"\bpero hay (algo|un problema|un detalle)\b",
)]
_RE_CIERRE_BUCLE = re.compile(r"^ahora ya sabes que\s*(\.\.\.)?$")
_RE_CIERRE = re.compile(r"^(y )?ahora ya (lo )?sabes\b")
_STOP = {
    "pero", "porque", "entonces", "tambien", "todavia", "cuando", "donde", "desde", "hasta",
    "sobre", "entre", "nunca", "nadie", "nada", "ahora", "sabes", "solo", "tiene", "tenia",
    "estaba", "estan", "este", "esta", "esto", "esos", "esas", "ellos", "otra", "otro",
    "mismo", "misma", "cada", "todo", "toda", "todos", "todas", "parte", "algo", "como",
}

def _raices(s: str) -> set[str]:
    return {w[:5] for w in re.findall(r"[a-z]+", normalizar(s)) if len(w) >= 5 and w not in _STOP}

def _es_regancho(txt: str, i: int) -> bool:
    n = normalizar(txt)
    if i > 0 and ("?" in n or "¿" in n):
        return True
    return any(r.search(n) for r in _RE_REGANCHO)

def _es_revelacion(txt: str) -> bool:
    """Palabra reveladora tras dos puntos («No era dinosaurio: era ...»)."""
    n = normalizar(txt)
    if ":" not in n:
        return False
    return len(tokens(n.split(":", 1)[1])) >= 1 and not n.startswith("pero espera")

def inferir_roles(lineas: list[dict]) -> list[tuple[str, bool]]:
    """Devuelve [(rol, inferido)]. Rol declarado manda; si falta, heurística."""
    n = len(lineas)
    textos = [str(l.get("text", "")) for l in lineas]
    tts = [str(l.get("tts") or l.get("text", "")) for l in lineas]
    out: list[tuple[str | None, bool]] = []
    for l in lineas:
        r = l.get("rol")
        if r is not None and r not in ROLES:
            raise ValueError(f"rol desconocido {r!r} (válidos: {', '.join(ROLES)})")
        out.append((r, False) if r else (None, True))
    def libre(i):
        return out[i][0] is None
    # cierre: última línea «ahora ya sabes que...» / «ahora ya lo sabes»
    if n and libre(n - 1) and _RE_CIERRE.search(normalizar(textos[-1])):
        out[n - 1] = ("cierre", True)
    i_cierre = next((i for i in range(n) if out[i][0] == "cierre"), n)
    if n and libre(0):
        out[0] = ("gancho", True)
    # callback: línea previa al cierre que retoma raíces del primer 25 % (mín. 4 líneas)
    ic = i_cierre - 1
    if 1 < ic < n and libre(ic):
        temprano = set().union(*[_raices(textos[j]) for j in range(min(n, max(4, n // 4)))])
        if _raices(textos[ic]) & temprano:
            out[ic] = ("callback", True)
    for i in range(n):
        if not libre(i):
            continue
        if _es_regancho(textos[i], i):
            out[i] = ("regancho", True)
        elif (tiene_cifra(textos[i], tts[i]) and not es_fecha(textos[i], tts[i])) or _es_revelacion(textos[i]):
            out[i] = ("micro_payoff", True)
    # payoff principal: si nadie lo declaró, el último candidato en la segunda mitad
    if not any(r == "payoff" for r, _ in out):
        cands = [i for i in range(n) if out[i] == ("micro_payoff", True) and i >= n / 2 and i < i_cierre]
        if cands:
            out[cands[-1]] = ("payoff", True)
    return [(r if r else "contexto", inf) for r, inf in out]

# ---------------------------------------------------------------- tipo de gancho
_RE_POV = re.compile(r"^(pov\b|eres\b|imagina que eres|si fueras|tu eres)")
_RE_VERSUS = re.compile(r"\b(vs\.?|versus|contra)\b|\bmas \w+ que\b")
_RE_CONTRA = re.compile(r", pero\b|\bpero sigue\b|\by aun asi\b|\bsin embargo\b|\bno es .+, es\b|\baunque\b")
_MARCAS_ANOMALIA = {
    "apenas", "solo", "nunca", "jamas", "sin", "nadie", "imposible", "raro", "rarisimo",
    "extrano", "nos", "delataron", "mintieron", "prohibido", "invisible", "muerto", "vivo",
}

def _pos_anomalia(linea: dict, texto: str) -> tuple[int | None, str]:
    """Índice (1-based) de la ÚLTIMA palabra de la anomalía en la primera línea.
    Declarada (`anomalia`: subcadena del texto) manda; si no, primera marca
    heurística (cifra o palabra de rareza)."""
    toks = [normalizar(t) for t in tokens(texto)]
    dec = linea.get("anomalia")
    if dec:
        dt = [normalizar(t) for t in tokens(dec)]
        for i in range(len(toks) - len(dt) + 1):
            if toks[i:i + len(dt)] == dt:
                return i + len(dt), "declarada"
        return None, "declarada_no_encontrada"
    for i, t in enumerate(toks):
        if any(c.isdigit() for c in t) or t in NUMEROS_LETRA or t in _MARCAS_ANOMALIA:
            return i + 1, "heuristica"
    return None, "no_localizada"

def clasificar_gancho(texto: str, pos_anomalia: int | None) -> str:
    n = normalizar(texto)
    if "?" in n or "¿" in n:
        return "pregunta"
    if _RE_POV.search(n):
        return "pov"
    if _RE_VERSUS.search(n):
        return "versus"
    if _RE_CONTRA.search(n):
        return "contradiccion"
    if tiene_cifra(texto) and not es_fecha(texto):
        return "cifra"
    return "anomalia" if pos_anomalia is not None else "otro"

# ---------------------------------------------------------------- bucle
def evaluar_bucle(lineas: list[dict]) -> tuple[bool, str]:
    """Bucle del canal: última línea EXACTA «ahora ya sabes que...» (incompleta) y la
    primera línea la completa gramaticalmente (afirmación, no pregunta ni conector)."""
    if len(lineas) < 2:
        return False, "guion demasiado corto"
    ult = normalizar(lineas[-1].get("text", ""))
    if not _RE_CIERRE_BUCLE.match(ult) or not ult.endswith("..."):
        return False, f"última línea no es «ahora ya sabes que...»: {lineas[-1].get('text', '')!r}"
    pri = normalizar(lineas[0].get("text", ""))
    if not pri or pri.startswith(("¿", "?")) or "?" in pri:
        return False, "la primera línea es pregunta: no completa «ahora ya sabes que...»"
    if re.match(r"^(y|pero|por eso|ahora ya|entonces|asi)\b", pri):
        return False, "la primera línea empieza con conector: no completa la frase del bucle"
    if normalizar(lineas[0].get("text", "")) == normalizar(lineas[-2].get("text", "")):
        return False, "la penúltima repite la primera (microgancho repetido)"
    return True, "ok"

# ---------------------------------------------------------------- tiempos
def _gaps(script: dict) -> list[float]:
    g0 = script.get("gap", GAP_S)
    return [(l["gap_ms"] / 1000.0) if l.get("gap_ms") is not None else float(g0) for l in script["lines"]]

def estimar_tiempos(script: dict, duracion_s: float | None = None,
                    tasa_palabras_s: float = TASA_PALABRAS_S) -> tuple[list[tuple[float, float]], float, str]:
    """Tiempos estimados por línea. Habla total = palabras TTS / tasa (o, si se
    conoce la duración real del video, lo que queda tras lead/outro/pausas);
    se reparte entre líneas en proporción a sus sílabas TTS. Formato build_audio."""
    lines = script["lines"]
    lead, outro = float(script.get("lead", LEAD_S)), float(script.get("outro", OUTRO_S))
    gaps = _gaps(script)
    tts = [str(l.get("tts") or l.get("text", "")) for l in lines]
    sil = [sum(silabas(w) for w in tokens(t)) or 1 for t in tts]
    if duracion_s:
        habla = duracion_s - lead - outro - sum(gaps)
        metodo = "duracion_conocida_repartida_por_silabas"
        if habla <= 0:
            raise ValueError("duracion_s no alcanza para lead+outro+pausas")
    else:
        habla = sum(n_palabras(t) for t in tts) / tasa_palabras_s
        metodo = f"tasa_{tasa_palabras_s}_pal_s_repartida_por_silabas"
    tot = sum(sil)
    t, out = lead, []
    for s, g in zip(sil, gaps):
        d = habla * s / tot
        out.append((round(t, 3), round(t + d, 3)))
        t += d + g
    return out, round(lead + habla + sum(gaps) + outro, 3), metodo

def _r(x, nd=2):
    return None if x is None else round(float(x), nd)

# ---------------------------------------------------------------- extractor
def extraer(script: dict, lines_json: dict | None = None, words_json: list | None = None,
            duracion_s: float | None = None, tasa_palabras_s: float = TASA_PALABRAS_S) -> dict:
    if not isinstance(script, dict) or not isinstance(script.get("lines"), list) or not script["lines"]:
        raise ValueError("script.json sin lines[]")
    lineas = script["lines"]
    for i, l in enumerate(lineas):
        if not isinstance(l, dict) or not str(l.get("text", "")).strip():
            raise ValueError(f"línea {i + 1} sin text")
    adv: list[str] = []
    estimado = True
    tiempos = None
    if lines_json:
        lj = lines_json.get("lines") or []
        if len(lj) != len(lineas):
            adv.append(f"lines.json tiene {len(lj)} líneas y script {len(lineas)}: se estiman tiempos")
        else:
            for a, b in zip(lj, lineas):
                if normalizar(a.get("text", "")) != normalizar(b.get("text", "")):
                    adv.append(f"línea {a.get('i')}: texto de lines.json != script (verbatim roto)")
            tiempos = [(float(a["start"]), float(a["end"])) for a in lj]
            mal = [i + 1 for i, (s, e) in enumerate(tiempos)
                   if s < 0 or e < s or (i and s < tiempos[i - 1][1] - 1e-6)]
            if mal:
                adv.append(f"lines.json con tiempos imposibles (líneas {mal}): se estiman tiempos")
                tiempos = None
            else:
                dur = float(lines_json.get("duration") or (tiempos[-1][1] + OUTRO_S))
                estimado, metodo = False, "lines.json"
    if tiempos is None:
        tiempos, dur, metodo = estimar_tiempos(script, duracion_s, tasa_palabras_s)
        if duracion_s:
            dur = float(duracion_s)

    roles = inferir_roles(lineas)
    textos = [str(l["text"]) for l in lineas]
    pal = [n_palabras(t) for t in textos]
    det = []
    for i, (l, (rol, inf), (s, e)) in enumerate(zip(lineas, roles, tiempos)):
        det.append({"i": i, "texto": textos[i], "rol": rol, "inferido": inf,
                    "inicio_s": _r(s, 3), "fin_s": _r(e, 3), "palabras": pal[i]})

    # anomalía y gancho
    pos, fuente_anom = _pos_anomalia(lineas[0], textos[0])
    if fuente_anom == "declarada_no_encontrada":
        adv.append("anomalia declarada no aparece en la primera línea")
    tipo = clasificar_gancho(textos[0], pos)

    pay = [d for d in det if d["rol"] in ROLES_PAYOFF]
    pay_t = [d["inicio_s"] for d in pay]
    primer = pay_t[0] if pay_t else None
    principal = [d for d in det if d["rol"] == "payoff"]
    payoff_pct = _r(100.0 * principal[-1]["inicio_s"] / dur, 1) if principal and dur else None
    regancho = [d["inicio_s"] for d in det if d["rol"] == "regancho"]
    fin_contenido = next((d["inicio_s"] for d in det if d["rol"] == "cierre"), dur)
    if pay_t:
        hitos = [0.0] + pay_t + [fin_contenido]
        hueco = max(b - a for a, b in zip(hitos, hitos[1:]))
    else:
        hueco = None
    racha = mejor = 0
    t_racha = mejor_t = 0.0
    for d in det:
        if d["rol"] == "contexto":
            racha += 1
            t_racha += d["fin_s"] - d["inicio_s"]
            if racha > mejor:
                mejor, mejor_t = racha, t_racha
        else:
            racha, t_racha = 0, 0.0
    bucle, motivo_bucle = evaluar_bucle(lineas)
    callback = any(d["rol"] == "callback" for d in det)

    # verbo físico: solo si TODAS las líneas lo declaran
    vf = [l.get("verbo_fisico") for l in lineas]
    verbo_pct = _r(100.0 * sum(bool(v) for v in vf) / len(vf), 1) if all(v is not None for v in vf) else None
    ficha = script.get("ficha") or {}
    cit = ficha.get("frase_citable")
    frase_citable = None
    if cit:
        ncit = normalizar(cit).rstrip(".")
        frase_citable = n_palabras(cit) <= 10 and any(ncit in normalizar(t) for t in textos)

    # words.json (build_audio reparte por longitud dentro de la frase: NO es alineación forzada)
    dato_s = None
    if words_json and pay:
        li = pay[0]["i"]
        for w in words_json:
            if w.get("line") == li and tiene_cifra(str(w.get("w", ""))):
                dato_s = _r(w.get("s"), 3)
                break

    fuera = [d["i"] + 1 for d in det if not (MIN_PAL <= d["palabras"] <= MAX_PAL_OBJ)]
    rasgos = {
        "tipo_gancho": tipo,
        "palabras_hasta_anomalia": pos,
        "primer_payoff_s": _r(primer),
        "regancho_s": [_r(x) for x in regancho],
        "n_payoffs": len(pay),
        "densidad_payoffs_min": _r(len(pay) / (dur / 60.0)) if dur else None,
        "max_hueco_sin_payoff_s": _r(hueco),
        "payoff_pct": payoff_pct,
        "callback": callback,
        "bucle_ok": bucle,
        "racha_contexto_max": mejor,
        "palabras": sum(pal),
        "frases": len(lineas),
        "palabras_por_s": _r(sum(pal) / dur) if dur else None,
        "frases_fuera_4_10": len(fuera),
        "verbo_fisico_pct": verbo_pct,
        "frase_citable": frase_citable,
        "duracion_s": _r(dur),
    }
    assert tuple(rasgos) == CAMPOS_RASGOS
    return {
        "version": RASGOS_VERSION,
        "rasgos": rasgos,
        "meta": {
            "estimado": estimado,
            "metodo_tiempos": metodo,
            "roles_inferidos": sum(1 for d in det if d["inferido"]),
            "roles_declarados": sum(1 for d in det if not d["inferido"]),
            "anomalia_fuente": fuente_anom,
            "bucle_motivo": motivo_bucle,
            "racha_contexto_max_s": _r(mejor_t),
            "frases_fuera_4_10_idx": fuera,
            "primer_payoff_dato_s": dato_s,
            "words_json": bool(words_json),
            "advertencias": adv,
        },
        "lineas": det,
    }

def para_registro(resultado: dict, registro: dict | None = None) -> dict:
    """Campos listos para fusionar en un registro del afinamiento (video×red).
    No pisa un tipo_gancho etiquetado a mano: si difiere, lo declara."""
    r = resultado["rasgos"]
    out = {k: r[k] for k in engine.DIALOGUE_FEATURES if k in r}
    out |= {k: r[k] for k in CAMPOS_RASGOS if k not in out and k not in ("tipo_gancho", "duracion_s")}
    out["rasgos_version"] = resultado["version"]
    out["rasgos_estimado"] = resultado["meta"]["estimado"]
    if registro is None or registro.get("tipo_gancho") in (None, ""):
        out["tipo_gancho"] = r["tipo_gancho"]
    elif registro.get("tipo_gancho") != r["tipo_gancho"]:
        out["tipo_gancho_auto"] = r["tipo_gancho"]
    return out

def cargar(ruta_script: str | Path, ruta_lines=None, ruta_words=None):
    """Lee script.json y busca data/lines.json y data/words.json junto a él (layout build_audio)."""
    p = Path(ruta_script)
    script = json.loads(p.read_text(encoding="utf-8"))
    def busca(explicita, nombre):
        if explicita:
            return json.loads(Path(explicita).read_text(encoding="utf-8"))
        for c in (p.parent / "data" / nombre, p.parent / nombre):
            if c.exists():
                return json.loads(c.read_text(encoding="utf-8"))
        return None
    return script, busca(ruta_lines, "lines.json"), busca(ruta_words, "words.json")

if __name__ == "__main__":
    import argparse
    ap = argparse.ArgumentParser(description="Rasgos de guion registrables (Frente 3)")
    ap.add_argument("script")
    ap.add_argument("--lines")
    ap.add_argument("--words")
    ap.add_argument("--duracion", type=float)
    a = ap.parse_args()
    s, lj, wj = cargar(a.script, a.lines, a.words)
    print(json.dumps(extraer(s, lj, wj, a.duracion), ensure_ascii=False, indent=1))
