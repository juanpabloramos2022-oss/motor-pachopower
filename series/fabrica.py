#!/usr/bin/env python3
"""Fábrica de series — Ahora ya lo sabes (Frente 6, 2026-12-18).

Qué hace (solo propone; nunca produce, programa ni publica — eso exige OK exacto de Pablo):
  1. Ficha de serie: promesa (una frase, sin frecuencia), estilo fijo, mundo, regla.
  2. Arco de ~7 episodios desde candidatos con optimizador determinista (búsqueda
     en haz con desempate sembrado; exhaustiva si el espacio es pequeño).
  3. Callback entre episodios SIN secuestro + validador `check_secuestro`.
  4. Nacimiento conectado al afinamiento (engine.analyze / agregar_por_video).
  5. Muerte/pausa con veredictos del engine a T+72 h.
  6. Calendario dentro del techo 70/30 (máx 6 de 21 por semana), nunca 2 por día.
  7. Hoja de producción que rota lo que debe rotar y fija la firma; chequeo anti-plantilla.

Solo librería estándar. Determinista: mismo input = mismos bytes (JSON con sort_keys,
sin fechas de reloj, sin aleatoriedad no sembrada).

Uso:
  python3 series/fabrica.py plan series/candidatos/animales-que-rompen-una-regla.json \
      --registros afinamiento/registros-semilla-2026-12-17.json --hoy 2026-12-18
  python3 series/fabrica.py secuestro guion.txt [--episodio 3 --publicados 1,2]
  python3 series/fabrica.py bench
"""
from __future__ import annotations

import hashlib
import json
import math
import re
import statistics
import sys
import time
import unicodedata
from datetime import date, timedelta
from pathlib import Path

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI.parent / "afinamiento"))
_bytecode_previo = sys.dont_write_bytecode
sys.dont_write_bytecode = True          # nunca escribir .pyc dentro de afinamiento/ (solo lectura)
import engine  # noqa: E402  (motor de afinamiento v2, solo lectura)
sys.dont_write_bytecode = _bytecode_previo

VERSION = "fabrica-series-v1-2026-12-18"

# ---------------------------------------------------------------- constantes del canal
SLOTS = ("12:30", "16:30", "19:00")
SLOT_TRIAL_IG = "16:30"                 # ley de Pablo: IG 16:30 = Trial Reel
VIDEOS_POR_DIA = 3
TECHO_SERIE = 0.30                      # 70/30 es techo, no cuota
MAX_EPISODIOS = 7                       # por temporada
SEPARACION_DIAS = (2, 3)
INDICE_TEMPORADA_2 = 1.3                # = UMBRALES["prometedor_indice"] del engine
ESTILOS_PREDETERMINADOS = ("inside-out", "stick-story")
ESTILOS_SOLO_SI_TEMA = ("paper-atlas", "map-shorts")
ESCALAS = ("micro", "humana", "planeta")
ARCOS = ("paradoja", "versus", "escala", "error_arreglo", "pov_dilema", "ranking", "que_pasaria_si")
TIPOS_GANCHO = ("anomalia", "cifra_imposible", "contraste", "accion_en_curso", "mito_roto", "pregunta_pov")
ESTILOS_SUBTITULO = ("karaoke", "pop", "versus", "marcador", "ronald-caja")
HOLDS_VISUALES = ("congela_dato", "macro_lento", "reaccion_fija", "split_comparativo", "contraluz_silueta")
EJES = ("familia_regla", "escala", "estilo", "tipo_gancho", "arco")
MIN_EJES_DISTINTOS = 3
MAX_REPETICION_EJE = 3
UMBRAL_JACCARD_GANCHO = 0.5
MAX_MISMO_PREFIJO = 2
SIM_VETO, SIM_ALERTA = 0.78, 0.72
SHINGLE_K = 3
ANCHO_HAZ = 600
LIMITE_EXHAUSTIVO = 300_000             # hojas estimadas; por debajo se busca exhaustivo
TIPOS_FUENTE_PRIMARIA = ("paper", "museo", "universidad", "agencia_cientifica", "dataset_oficial")
FIRMA_FIJA = {
    "voz": "VOZ-3 frase por frase (tiempos reales palabra por palabra)",
    "subtitulo": "verbatim 1:1, una capa por beat, anti-spoiler, nunca tapa protagonista/dato",
    "cierre": "penúltima frase consecuencia/callback propio → «ahora ya sabes que...» (sin doble cierre)",
    "bucle": "última línea «ahora ya sabes que...» incompleta; la primera línea la completa al reiniciar; último fotograma = composición del frame 0",
    "identidad": "bombillo-ojo dorado, color y grano del canal (pachopower)",
    "fact_check": "≥1 claim con fuente primaria citada; «sugiere» nunca se narra como «demuestra»",
}
OK_PABLO = "Nada se produce ni se publica sin OK exacto de Pablo al paquete de la mañana; silencio nunca es sí."


# ---------------------------------------------------------------- utilidades deterministas
def _h(*partes) -> str:
    return hashlib.sha256("|".join(str(p) for p in partes).encode("utf-8")).hexdigest()


def _fecha(s) -> date:
    return date.fromisoformat(str(s)[:10])


def slug(texto: str) -> str:
    t = normalizar(texto)
    return re.sub(r"\s+", "-", t).strip("-") or "serie"


# ---------------------------------------------------------------- normalización de texto
_CONFUSABLES = str.maketrans({
    "а": "a", "е": "e", "о": "o", "р": "p", "с": "c", "х": "x", "у": "y", "і": "i", "ј": "j",
    "ѕ": "s", "ԁ": "d", "ɡ": "g", "Α": "a", "Ε": "e", "Ο": "o", "Ρ": "p", "Τ": "t", "ο": "o",
    "ν": "v", "є": "e", "Є": "e", "ӏ": "l", "А": "a", "Е": "e", "О": "o", "Р": "p", "С": "c", "Т": "t", "Х": "x", "…": " ",
})
_LEET = str.maketrans({"0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s"})


def normalizar_sin_fusion(texto) -> str:
    t = str(texto or "").translate(_CONFUSABLES)
    t = unicodedata.normalize("NFKD", t)
    t = "".join(ch for ch in t if unicodedata.category(ch) not in ("Mn", "Cf", "Cc") or ch in "\n\t")
    t = t.casefold()
    return re.sub(r"[^0-9a-zñ@$]+", " ", t.replace("ñ", "n")).strip()


def normalizar(texto) -> str:
    """minúsculas, sin tildes ni signos, sin caracteres invisibles, homoglifos
    cirílicos/griegos a latino, y letras sueltas espaciadas unidas
    («c o n t i n u a r á» → «continuara»)."""
    toks = normalizar_sin_fusion(texto).split()
    out, run = [], []
    for tok in toks:
        if len(tok) == 1:
            run.append(tok)
            continue
        if len(run) >= 3:
            out.append("".join(run))
        else:
            out.extend(run)
        run = []
        out.append(tok)
    if len(run) >= 3:
        out.append("".join(run))
    else:
        out.extend(run)
    return " ".join(out).replace("@", "a").replace("$", "s")


def _variantes(texto) -> list[str]:
    """Variantes contra evasión: base, leet en tokens mixtos, letras repetidas colapsadas."""
    base = normalizar(texto)
    leet = " ".join(tok.translate(_LEET) if re.search(r"[a-z]", tok) and re.search(r"[0-9@$]", tok) else tok
                    for tok in str(texto or "").split())
    v2 = normalizar(leet)
    v3 = re.sub(r"([a-z])\1+", r"\1", v2)
    # separadores dentro de palabra («sigue-me», «con.ti.nua.rá», «sí_gue_me») unidos
    v4 = normalizar(re.sub(r"(?<=\w)[-_.·•*'’/|+~]+(?=\w)", "", unicodedata.normalize("NFKC", str(texto or "").translate(_CONFUSABLES))))
    out = []
    for v in (base, v2, v3, v4):
        if v not in out:
            out.append(v)
    return out


def tokens(texto) -> list[str]:
    return normalizar(texto).split()


# ---------------------------------------------------------------- validador de secuestro
_NUM = r"(\d+|uno|dos|tres|cuatro|cinco|seis|siete|i|ii|iii|iv|v)"
_MEDIO = r"(video|videos|episodio|capitulo|cap|short|reel|clip|entrega|parte|post|publicacion|historia)"
_DECIR = r"(cuento|digo|explico|revelo|muestro|enseno|contamos|decimos|cuenta|dice)"
_DECIR_FUT = r"(contare|dire|explicare|revelare|mostrare|ensenare|contaremos|diremos)"
_CUANDO = r"(manana|despues|luego|otro dia|en otro|en otra|en el proximo|en la proxima|en el siguiente|la proxima|mas adelante|pronto|en breve|el lunes|el martes|el miercoles|el jueves|el viernes|el sabado|el domingo)"
PATRONES_SECUESTRO = [
    ("parte_n", rf"\b(parte|part|pt) ?{_NUM}\b"),
    ("parte_n", rf"\b(primera|segunda|tercera|cuarta|ultima|1a|2a|3a) parte\b"),
    ("parte_n", rf"\b{_NUM} ?(de|/) ?{_NUM} ?(partes)?\b(?=.*\bparte)"),
    ("proximo_medio", rf"\b(en|para) (el|la|un|una|otro|otra) (proxim[oa]|siguiente|otro|otra|nuevo|nueva) {_MEDIO}\b"),
    ("proximo_medio", r"\ben (el|la) proxim[oa]\b(?! (segundo|segundos|minuto|minutos|latido|latidos|instante|paso|pasos|metro|metros|ano|anos|siglo|siglos|dia|dias|hora|horas|generacion|ciclo|muda|vuelta))"),
    ("proximo_medio", rf"\b(proxim[oa]|siguiente) {_MEDIO}\b"),
    ("manana_te_cuento", rf"\b{_CUANDO} (te|les|os|se) (lo |la |los |las )?{_DECIR}\b"),
    ("manana_te_cuento", rf"\b(te|les|os) (lo |la |los |las )?({_DECIR}|{_DECIR_FUT}) {_CUANDO}\b"),
    ("manana_te_cuento", rf"\b(te|les|os) (lo |la |los |las )?({_DECIR}|{_DECIR_FUT}) en (el|la|otro|otra|un|una) {_MEDIO}\b"),
    ("manana_te_cuento", rf"\b(ya )?(te|les) (lo |la )?{_DECIR_FUT} (despues|luego|manana|pronto)\b"),
    ("sigueme_para", r"\bsigue ?(me|nos) (para|y) (saber|ver|descubrir|enterarte|conocer|mas|el final|la parte|la respuesta|la segunda|no perderte)\b"),
    ("sigueme_para", r"\bsigue (para|y) (saber como termina|ver como termina|el final|la parte|la respuesta|la segunda)\b"),
    ("proximo_medio", r"\ben (el|la) siguiente\b(?! (segundo|segundos|minuto|minutos|latido|latidos|instante|paso|pasos|metro|metros|ano|anos|siglo|siglos|dia|dias|hora|horas|generacion|ciclo|muda|vuelta|fase|etapa|celula|capa))"),
    ("proximo_medio", r"\bnos vemos (manana|en el|en la|pronto|luego|despues|el proximo|la proxima)\b"),
    ("respuesta_despues", r"\b(manana|despues|luego|pronto|otro dia) (con|traigo|te traigo|llega|viene|sale) (la )?(respuesta|el final|la segunda|el resto|lo que paso)\b"),
    ("respuesta_despues", r"\b(esto|la historia) no (termina|acaba) aqui\b"),
    ("respuesta_despues", rf"\b(lo|la|los|las) (veras|sabras|descubriras|conoceras) (pronto|manana|despues|luego|en (el|la|un|una|otro|otra) ((proxim[oa]|siguiente|otro|otra|nuevo|nueva) )?{_MEDIO})\b"),
    ("respuesta_despues", r"\b(manana|pronto) (la |el )?(respuesta|final|desenlace|segunda parte|resto)\b"),
    ("respuesta_despues", r"\bquieres (saber|ver|conocer) (el final|la respuesta|como termina|que paso)\b.{0,40}\b(comenta|sigue|siguenos|sigueme|dale|escribe)\b"),
    ("sigueme_para", r"\b(dale|da|danos|dame) (follow|seguir) (para|y) (saber|ver|descubrir|la|el)\b"),
    ("sigueme_para", r"\bactiva (la )?(campanita|notificaciones) (para|y) (saber|ver|descubrir)\b"),
    ("continuara", r"\b(continuara|continuaran|to be continued|se continua|sera continuado|continua en|sigue en (el|la) (proxim|siguiente))"),
    ("no_te_lo_dire", r"\bno (te |les |os )?(lo |la |los |las )?(voy a|vamos a|pienso|quiero) (decir|contar|revelar|explicar|spoilear|mostrar|dar la respuesta)\b"),
    ("no_te_lo_dire", rf"\bno (te |les |os )?(lo |la |los |las )?{_DECIR_FUT}\b"),
    ("no_te_lo_dire", r"\b(eso|la respuesta|el final|el resto|lo demas) (lo )?(dejo|guardo|dejamos|guardamos) para\b"),
    ("respuesta_despues", rf"\b(la )?respuesta (llega |esta |va |viene |sale )?(en|el|la|para) (el |la |otro |otra )?(proxim|siguiente|manana|otro|otra|despues|luego|{_MEDIO})"),
    ("respuesta_despues", r"\bdescubrelo (en|manana|despues|luego|pronto)\b"),
    ("respuesta_despues", r"\b(el )?final (esta |va )?en (mi |el |la )?(perfil|bio|siguiente|proxim|otro|otra)\b"),
    ("respuesta_despues", r"\bsi (llegamos|llega|llegan) a .{0,25}\b(likes|me gusta|comentarios|seguidores|compartidos)\b"),
    ("callback_futuro", r"\b(el|al|la|del) (siguiente|proxim[oa]) (animal|protagonista|bicho|criatura|especie)\b"),
    ("callback_futuro", r"\bmas adelante (en (la|esta) serie|veras|conoceras|sabras|te|lo)\b"),
    ("callback_futuro", r"\b(pronto|luego|despues|manana) (conoceras|veras|sabras|descubriras)\b"),
    ("callback_futuro", r"\b(en|de) (un|otro) (episodio|capitulo) (futuro|que viene|proximo)\b"),
]
_PATRONES_RE = [(k, re.compile(p)) for k, p in PATRONES_SECUESTRO]
_APERTURAS_PROHIBIDAS = ("sabias que", "te has preguntado", "el secreto oculto de", "que", "por que")
_RE_EPISODIO = re.compile(rf"\b(episodio|capitulo|ep|cap) ?{_NUM}\b")
_NUM_TXT = {"uno": 1, "dos": 2, "tres": 3, "cuatro": 4, "cinco": 5, "seis": 6, "siete": 7,
            "i": 1, "ii": 2, "iii": 3, "iv": 4, "v": 5}
CIERRE_NORM = "ahora ya sabes que"


def _lineas_guion(guion):
    """Acepta str (líneas; prefijo opcional «[rol]»), lista de str/dict o dict
    {"lineas": [...], "callback_atras": {...}}. Devuelve (lineas[{texto,rol}], callback|None)."""
    callback = None
    if isinstance(guion, dict):
        callback = guion.get("callback_atras")
        crudas = guion.get("lineas") or []
    elif isinstance(guion, str):
        crudas = guion.splitlines()
    else:
        crudas = list(guion or [])
    out = []
    for x in crudas:
        if isinstance(x, dict):
            texto, rol = str(x.get("texto") or ""), (x.get("rol") or None)
        else:
            texto, rol = str(x), None
            m = re.match(r"^\s*\[([^\]]+)\]\s*(.*)$", texto)
            if m:
                rol, texto = m.group(1), m.group(2)
        rol = normalizar(rol).replace(" ", "_") if rol else None
        if texto.strip():
            out.append({"texto": texto.strip(), "rol": rol})
    return out, callback


def _num_ep(tok) -> int | None:
    if tok.isdigit():
        return int(tok)
    return _NUM_TXT.get(tok)


def _frases(texto) -> int:
    return len([s for s in re.split(r"[.!?¡¿]+", str(texto)) if normalizar(s)])


# Silabeo evasivo («Te-lo-cuen-to ma-ña-na»): patrones compactos SOLO sobre fragmentos unidos por
# separadores; aplicarlos al texto entero daría falsos positivos («continúa rápido» → «continuarapido»).
_RX_FRAGMENTO = re.compile(r"[^\s]+(?:[-_.·•*'’/|+~]+[^\s]+)+")
_COMPACTOS = [re.compile(p) for p in (
    r"continuar(a|an)", r"sigue(me|nos)", r"(te|les)(lo|la)?(cuento|digo|explico|revelo|muestro|contare|dire|explicare)",
    r"parte(\d+|uno|dos|tres|i{1,3})$", r"(proxim[oa]|siguiente)(video|episodio|capitulo|parte)", r"novoyadecir|noteloyoyadecir|notelodire")]


def frases_secuestro(texto) -> list[tuple[str, str]]:
    """[(regla, fragmento)] de frases de secuestro en un texto, resistente a variantes."""
    out = []
    for var in _variantes(texto):
        for regla, rx in _PATRONES_RE:
            m = rx.search(var)
            if m and (regla, m.group(0)) not in out:
                out.append((regla, m.group(0)))
    sueltas = re.findall(r"(?:(?<![a-z0-9])[a-z0-9](?: +|$)){4,}", re.sub(r"[^0-9a-z]+", " ", normalizar_sin_fusion(texto)))
    for frag in _RX_FRAGMENTO.findall(str(texto or "").translate(_CONFUSABLES)) + sueltas:
        compacto = normalizar(frag).replace(" ", "")
        compacto = re.sub(r"([a-z])\1+", r"\1", compacto)
        if any(rx.search(compacto) for rx in _COMPACTOS) and ("evasion_silabeo", frag) not in out:
            out.append(("evasion_silabeo", frag))
    return out


def check_secuestro(guion, episodio: int | None = None, publicados=None, protagonistas=None) -> dict:
    """FAIL si el guion secuestra la respuesta o rompe el bucle del canal.

    protagonistas: {num_episodio: [nombres/alias]} para detectar menciones al futuro
    (episodio > actual o no publicado) y callbacks en las primeras 4 palabras.
    publicados: conjunto de números de episodio YA publicados."""
    publicados = set(publicados or [])
    protagonistas = {int(k): ([v] if isinstance(v, str) else list(v)) for k, v in (protagonistas or {}).items()}
    lineas, callback = _lineas_guion(guion)
    fallos, avisos = [], []

    def falla(regla, detalle, linea=None):
        fallos.append({"regla": regla, "detalle": detalle, "linea": linea})

    if not lineas:
        falla("guion_vacio", "sin líneas")
        return {"resultado": "FAIL", "fallos": fallos, "avisos": avisos}

    # 1) frases de secuestro (todas las variantes, por línea y del guion entero)
    vistos = set()
    unidades = [(i, l["texto"]) for i, l in enumerate(lineas)] + [(None, " ".join(l["texto"] for l in lineas))]
    for i, texto in unidades:
        for regla, frag in frases_secuestro(texto):
            if (regla, frag) not in vistos:
                vistos.add((regla, frag))
                falla(regla, f"«{frag}»", i)
    # 2) número de episodio citado: futuro o no publicado = callback al futuro
    if episodio is not None:
        for i, l in enumerate(lineas):
            for var in _variantes(l["texto"]):
                for m in _RE_EPISODIO.finditer(var):
                    n = _num_ep(m.group(2))
                    if n is not None and (n >= episodio or n not in publicados):
                        falla("callback_futuro", f"cita episodio {n} (actual {episodio}, publicados {sorted(publicados)})", i)
    # 3) protagonistas de episodios futuros / no publicados nombrados en el guion
    if episodio is not None and protagonistas:
        todo = [(i, _variantes(l["texto"])) for i, l in enumerate(lineas)]
        for n, nombres in sorted(protagonistas.items()):
            if n == episodio:
                continue
            futuro = n > episodio or n not in publicados
            for nombre in nombres:
                nn = normalizar(nombre)
                if not nn:
                    continue
                rx = re.compile(rf"\b{re.escape(nn)}\b")
                for i, vars_ in todo:
                    if any(rx.search(v) for v in vars_):
                        if futuro:
                            falla("callback_futuro", f"nombra a «{nombre}» del episodio {n}, aún no publicado/futuro", i)
                        break
        # pasado en las primeras 4 palabras
        primeras = " ".join(tokens(" ".join(l["texto"] for l in lineas))[:4])
        for n, nombres in protagonistas.items():
            if n < episodio:
                for nombre in nombres:
                    nn = normalizar(nombre)
                    if nn and re.search(rf"\b{re.escape(nn)}\b", primeras):
                        falla("callback_en_gancho", f"«{nombre}» (episodio {n}) en las primeras 4 palabras", 0)
    # 4) payoff obligatorio
    roles = [l["rol"] for l in lineas]
    if "payoff" not in roles:
        falla("sin_payoff", "ninguna línea marcada como payoff: cada episodio paga su respuesta")
    # 5) callback_atras: ≤1 frase, no en primeras 4 palabras, no es payoff, apunta a publicado anterior
    cb_lineas = [i for i, r in enumerate(roles) if r == "callback_atras"]
    if callback or cb_lineas:
        cb = dict(callback or {})
        cb_texto = cb.get("texto") or (lineas[cb_lineas[0]]["texto"] if cb_lineas else "")
        cb_ep = cb.get("episodio")
        if len(cb_lineas) > 1:
            falla("callback_multiple", f"{len(cb_lineas)} líneas callback (máx 1)")
        if _frases(cb_texto) > 1:
            falla("callback_largo", "callback de más de una frase")
        if cb_lineas and cb_lineas[0] == 0:
            falla("callback_en_gancho", "el callback ocupa la primera línea (primeras 4 palabras)", 0)
        elif cb_texto:
            cbn = normalizar(cb_texto)
            primeras = " ".join(tokens(" ".join(l["texto"] for l in lineas))[:4])
            if primeras and cbn.startswith(primeras):
                falla("callback_en_gancho", "el callback está en las primeras 4 palabras", 0)
        if cb_texto and any(r == "payoff" and normalizar(lineas[i]["texto"]) == normalizar(cb_texto)
                            for i, r in enumerate(roles)):
            falla("callback_como_payoff", "el callback no puede ser la línea de payoff")
        if cb_ep is not None and episodio is not None:
            if int(cb_ep) >= episodio:
                falla("callback_futuro", f"callback_atras apunta al episodio {cb_ep} (actual {episodio})")
            elif int(cb_ep) not in publicados:
                falla("callback_no_publicado", f"callback al episodio {cb_ep}, que no está publicado")
        elif cb_ep is None and callback:
            falla("callback_sin_episodio", "callback_atras sin episodio de origen declarado")
    # 6) cierre y bucle
    ultima = normalizar(lineas[-1]["texto"])
    if ultima != CIERRE_NORM:
        if CIERRE_NORM in ultima:
            falla("bucle_roto", "la última línea completa la frase: debe quedar «ahora ya sabes que...» incompleta", len(lineas) - 1)
        else:
            falla("sin_cierre_bucle", "el guion no termina en «ahora ya sabes que...»", len(lineas) - 1)
    for i, l in enumerate(lineas[:-1]):
        if CIERRE_NORM in normalizar(l["texto"]) and i < len(lineas) - 1:
            avisos.append(f"línea {i}: «ahora ya sabes que» antes del final (¿doble cierre?)")
    primera = normalizar(lineas[0]["texto"])
    for ap in _APERTURAS_PROHIBIDAS:
        if primera == ap or primera.startswith(ap + " "):
            falla("bucle_no_completa", f"la primera línea empieza por «{ap}»: «ahora ya sabes que» + ella no es gramatical / apertura prohibida", 0)
            break
    if lineas[0]["texto"].rstrip().endswith("?"):
        falla("bucle_no_completa", "la primera línea es pregunta: no completa «ahora ya sabes que...»", 0)
    if "payoff" in roles:
        ip = roles.index("payoff")
        if ip < 0.5 * (len(lineas) - 1):
            avisos.append(f"payoff en la línea {ip} de {len(lineas)}: el canal pide payoff principal ≥55%")
    if any("pendiente" in normalizar(l["texto"]).split() for l in lineas):
        avisos.append("guion con marcadores PENDIENTE: esqueleto, no producible")
    avisos.append("revisar a oído que «ahora ya sabes que» + primera línea suena gramatical")
    return {"resultado": "FAIL" if fallos else "PASS", "fallos": fallos, "avisos": avisos}


# ---------------------------------------------------------------- anti-plantilla
def jaccard(a, b) -> float:
    a, b = set(a), set(b)
    return len(a & b) / len(a | b) if a | b else 0.0


def shingles(texto, k=SHINGLE_K) -> set:
    t = tokens(texto)
    if len(t) < k:
        return {tuple(t)} if t else set()
    return {tuple(t[i:i + k]) for i in range(len(t) - k + 1)}


def _texto_guion_sin_firma(guion) -> str:
    lineas, _ = _lineas_guion(guion)
    return " ".join(l["texto"] for l in lineas if normalizar(l["texto"]) != CIERRE_NORM)


def similitud_guiones(a, b) -> float:
    """Jaccard de shingles de 3 tokens; la línea de cierre (firma obligatoria) no cuenta."""
    return round(jaccard(shingles(_texto_guion_sin_firma(a)), shingles(_texto_guion_sin_firma(b))), 4)


def check_anti_plantilla(episodios: list[dict]) -> dict:
    """episodios: [{episodio, gancho, guion?, estilo_subtitulo?, hold_visual?}] en orden."""
    fallos, alertas, pares = [], [], []
    g4 = {e["episodio"]: tokens(e.get("gancho", ""))[:4] for e in episodios}
    for i, a in enumerate(episodios):
        for b in episodios[i + 1:]:
            j = round(jaccard(g4[a["episodio"]], g4[b["episodio"]]), 4)
            pares.append({"a": a["episodio"], "b": b["episodio"], "jaccard_4": j})
            if j > UMBRAL_JACCARD_GANCHO:
                fallos.append(f"ganchos ep{a['episodio']}/ep{b['episodio']} comparten primeras 4 palabras (Jaccard {j} > {UMBRAL_JACCARD_GANCHO})")
    prefijos = {}
    for e in episodios:
        p = " ".join(g4[e["episodio"]][:2])
        if p:
            prefijos.setdefault(p, []).append(e["episodio"])
    for p, eps in sorted(prefijos.items()):
        if len(eps) > MAX_MISMO_PREFIJO:
            fallos.append(f"prefijo de gancho «{p}» en {len(eps)} episodios {eps} (máx {MAX_MISMO_PREFIJO})")
    sims = []
    con_guion = [e for e in episodios if e.get("guion")]
    for i, a in enumerate(con_guion):
        for b in con_guion[i + 1:]:
            s = similitud_guiones(a["guion"], b["guion"])
            sims.append({"a": a["episodio"], "b": b["episodio"], "similitud": s})
            if s >= SIM_VETO:
                fallos.append(f"guiones ep{a['episodio']}/ep{b['episodio']} similitud {s} ≥ {SIM_VETO} (veto)")
            elif s >= SIM_ALERTA:
                alertas.append(f"guiones ep{a['episodio']}/ep{b['episodio']} similitud {s} ≥ {SIM_ALERTA} (alerta)")
    for campo in ("estilo_subtitulo", "hold_visual", "arco"):
        for a, b in zip(episodios, episodios[1:]):
            if a.get(campo) and a.get(campo) == b.get(campo):
                fallos.append(f"{campo} repetido consecutivo ep{a['episodio']}→ep{b['episodio']}: {a[campo]}")
    for a, b in zip(episodios, episodios[1:]):
        if a.get("escala_frame0") and a.get("escala_frame0") == b.get("escala_frame0"):
            alertas.append(f"escala de frame 0 repetida ep{a['episodio']}→ep{b['episodio']}: {a['escala_frame0']}")
    veredicto = "FAIL" if fallos else ("REVIEW" if alertas else "PASS")
    if not con_guion:
        alertas.append("sin guiones escritos: la similitud de guion (≥0,78 veto / ≥0,72 alerta) se corre al escribirlos")
    return {"veredicto": veredicto, "fallos": fallos, "alertas": alertas,
            "pares_gancho": pares, "prefijos": prefijos, "similitud_guiones": sims}


# ---------------------------------------------------------------- ficha de serie
_RX_FRECUENCIA = re.compile(
    r"\b(cada (dia|noche|manana|tarde|semana|mes|lunes|martes|miercoles|jueves|viernes|sabado|domingo|\d+|dos|tres)"
    r"|todos los (dias|lunes|martes|miercoles|jueves|viernes|sabados|domingos|meses)|todas las (semanas|noches|tardes)"
    r"|diari[oa]s?|semanal(es|mente)?|a diario|\d+ (veces|videos|episodios)|nuevo episodio|nuevos episodios"
    r"|sin falta|siempre a las|lunes a viernes|cada vez que subo)\b")


def check_ficha(ficha: dict) -> list[str]:
    errs = []
    for k in ("nombre", "promesa", "estilo_fijo", "mundo", "regla_serie"):
        if not ficha.get(k):
            errs.append(f"ficha sin {k}")
    p = str(ficha.get("promesa") or "")
    if _frases(p) != 1:
        errs.append("la promesa debe ser una sola frase")
    for v in _variantes(p):
        m = _RX_FRECUENCIA.search(v)
        if m:
            errs.append(f"la promesa promete frecuencia: «{m.group(0)}» (regla 11 de Pablo)")
            break
    est = (ficha.get("estilo_fijo") or {}).get("formato_base")
    if est and est not in ESTILOS_PREDETERMINADOS:
        errs.append(f"formato_base {est} no es predeterminado (Inside Out / Stick Story)")
    return errs


# ---------------------------------------------------------------- candidatos
def fuente_valida(f) -> bool:
    """Fuente primaria = dict con referencia, tipo primario, quién y cuándo verificó.
    Un texto («PENDIENTE_VERIFICAR», «wikipedia», «según paquete») NO cuenta."""
    if not isinstance(f, dict):
        return False
    return (bool(str(f.get("referencia") or "").strip()) and f.get("tipo") in TIPOS_FUENTE_PRIMARIA
            and bool(str(f.get("verificado_por") or "").strip()) and bool(str(f.get("fecha_verificacion") or "").strip()))


def stick_prohibido(c: dict) -> str | None:
    if c.get("escala") == "planeta" or c.get("tema_cartografico"):
        return "Stick Story nunca en escala cartográfica/planeta"
    if c.get("corte_subterraneo"):
        return "Stick Story nunca en corte subterráneo"
    return None


def validar_candidato(c: dict) -> dict:
    """Devuelve copia normalizada con estilos/ganchos/arcos válidos, estado_fuente y motivos."""
    c = json.loads(json.dumps(c))
    motivos, descartes = [], []
    for k in ("id", "protagonista", "regla_rota", "familia_regla", "mecanismo", "escala"):
        if not c.get(k):
            motivos.append(f"falta {k}")
    if c.get("escala") not in ESCALAS:
        motivos.append(f"escala inválida {c.get('escala')!r} (micro/humana/planeta)")
    estilos = c.get("estilos") or ([c["estilo"]] if c.get("estilo") else [])
    validos = []
    for e in estilos:
        if engine._norm(e) in engine.FORMATOS_PROHIBIDOS:
            descartes.append(f"{e}: formato descartado por Pablo")
        elif e in ESTILOS_SOLO_SI_TEMA and not (c.get("tema_pide_mapa") or c.get("orden_pablo_estilo")):
            descartes.append(f"{e}: solo si el tema lo pide o Pablo lo dice")
        elif e == "stick-story" and stick_prohibido(c):
            descartes.append(f"stick-story: {stick_prohibido(c)}")
        elif e in ESTILOS_PREDETERMINADOS + ESTILOS_SOLO_SI_TEMA:
            validos.append(e)
        else:
            descartes.append(f"{e}: estilo desconocido")
    if not validos:
        motivos.append("sin estilo válido")
    ganchos = {}
    for tipo, texto in sorted((c.get("ganchos") or {}).items()):
        n = normalizar(texto)
        if tipo not in TIPOS_GANCHO:
            descartes.append(f"gancho {tipo}: tipo desconocido")
        elif any(n == ap or n.startswith(ap + " ") for ap in ("sabias que", "te has preguntado", "el secreto oculto de")):
            descartes.append(f"gancho {tipo}: apertura prohibida")
        elif frases_secuestro(texto):
            descartes.append(f"gancho {tipo}: secuestro en el gancho ({frases_secuestro(texto)[0][1]})")
        else:
            ganchos[tipo] = texto
    if not ganchos:
        motivos.append("sin gancho válido")
    arcos = [a for a in (c.get("arcos") or ([c["arco"]] if c.get("arco") else [])) if a in ARCOS]
    for a in (c.get("arcos") or []):
        if a not in ARCOS:
            descartes.append(f"arco {a}: desconocido")
    if not arcos:
        motivos.append("sin arco válido")
    it = c.get("intensidad_estimada")
    if not isinstance(it, (int, float)) or isinstance(it, bool) or not (1 <= it <= 5):
        if not c.get("es_semilla"):
            motivos.append("intensidad_estimada fuera de 1..5")
    c["estilos_validos"], c["ganchos_validos"], c["arcos_validos"] = validos, ganchos, sorted(set(arcos), key=ARCOS.index)
    c["verificado"] = fuente_valida(c.get("fuente_primaria"))
    c["estado_fuente"] = "VERIFICADA" if c["verificado"] else "PENDIENTE_VERIFICAR"
    if c.get("fact_check_fallido"):
        motivos.append("fact-check fallido: el dato no aparece en la fuente primaria")
    c["descartes"], c["motivos_exclusion"] = descartes, motivos
    c["valido"] = not motivos
    return c


# ---------------------------------------------------------------- optimizador de arco
def picos_para(n: int) -> tuple[int, ...]:
    m = math.ceil(n / 2)
    return tuple(p for p in (m, m + 1) if 2 <= p <= n - 1) or (n,)


def curva_objetivo(n: int) -> dict[int, float]:
    """ep1 = semilla (fuera de la curva); sube hacia el pico de mitad; respiro; final fuerte."""
    pk = picos_para(n)
    obj = {}
    for k in range(2, n + 1):
        if k in pk:
            obj[k] = 5.0 if k == pk[0] else 4.5
        elif k == n:
            obj[k] = 4.5
        elif k < pk[0]:
            obj[k] = 3.0 + 0.5 * (k - 2)
        else:
            obj[k] = 3.5
    return obj


def _ep(c: dict, combo: dict, k: int) -> dict:
    return {"episodio": k, "id": c["id"], "protagonista": c["protagonista"], "familia_regla": c["familia_regla"],
            "escala": c["escala"], "estilo": combo["estilo"], "tipo_gancho": combo["tipo_gancho"],
            "arco": combo["arco"], "intensidad": c.get("intensidad_estimada"), "verificado": c["verificado"]}


def _combos(c: dict) -> list[dict]:
    return [{"estilo": e, "tipo_gancho": g, "arco": a}
            for e in c["estilos_validos"] for g in sorted(c["ganchos_validos"]) for a in c["arcos_validos"]]


def ejes_distintos(a: dict, b: dict) -> int:
    return sum(a.get(k) != b.get(k) for k in EJES)


def _cuenta_ok(seq: list[dict], estilo_base: str) -> list[str]:
    errs = []
    for eje in EJES:
        cuenta = {}
        for e in seq:
            cuenta[e[eje]] = cuenta.get(e[eje], 0) + 1
        for v, n in sorted(cuenta.items()):
            if eje == "estilo" and v == estilo_base:
                continue           # estilo fijo de la serie: exento (2 estilos no pueden repartir 7 en ≤3)
            if n > MAX_REPETICION_EJE:
                errs.append(f"{eje}={v} aparece {n} veces (máx {MAX_REPETICION_EJE})")
    return errs


def verificar_arco(seq: list[dict], estilo_base: str = "inside-out") -> list[str]:
    """Verificador independiente del optimizador (lo usan los tests y el plan)."""
    errs = []
    for a, b in zip(seq, seq[1:]):
        d = ejes_distintos(a, b)
        if d < MIN_EJES_DISTINTOS:
            errs.append(f"ep{a['episodio']}→ep{b['episodio']} difieren en {d} ejes (mín {MIN_EJES_DISTINTOS})")
        if a["arco"] == b["arco"]:
            errs.append(f"arco {a['arco']} repetido seguido ep{a['episodio']}→ep{b['episodio']}")
    errs += _cuenta_ok(seq, estilo_base)
    if len(seq) > MAX_EPISODIOS:
        errs.append(f"{len(seq)} episodios > {MAX_EPISODIOS} por temporada")
    ids = [e["id"] for e in seq]
    if len(set(ids)) != len(ids):
        errs.append("protagonista repetido en la temporada")
    for e in seq:
        if e["estilo"] == "stick-story" and (e["escala"] == "planeta" or e.get("corte_subterraneo") or e.get("tema_cartografico")):
            errs.append(f"ep{e['episodio']}: Stick Story con escala cartográfica/corte subterráneo")
    n = len(seq)
    if n >= 4:
        ints = {e["episodio"]: e["intensidad"] for e in seq if e["episodio"] >= 2}
        if all(isinstance(v, (int, float)) for v in ints.values()):
            pk = picos_para(n)
            top = max(ints.values())
            if max(ints[p] for p in pk) != top:
                errs.append(f"pico de intensidad fuera de ep{'/'.join(map(str, pk))}")
            if any(ints[k] >= top for k in ints if k < pk[0]):
                errs.append("un episodio anterior al pico iguala o supera el pico")
            orden = sorted(ints.values(), reverse=True)
            corte = orden[max(0, math.ceil((n - 1) / 3) - 1)]
            if ints[n] < corte:
                errs.append(f"final débil: ep{n} intensidad {ints[n]} < tercil superior ({corte})")
    return errs


def _puntaje_paso(seq: list[dict], obj: dict) -> float:
    e = seq[-1]
    s = 0.0
    if e["episodio"] in obj and isinstance(e["intensidad"], (int, float)):
        s -= (e["intensidad"] - obj[e["episodio"]]) ** 2
    if len(seq) >= 2:
        s += 0.25 * (ejes_distintos(seq[-2], e) - MIN_EJES_DISTINTOS)
    if e["verificado"]:
        s += 0.5
    return s


def _poda(seq: list[dict], n: int, estilo_base: str, estricto: bool) -> bool:
    """True = rama inválida. Restricciones exactas (no heurísticas)."""
    e = seq[-1]
    if len(seq) >= 2:
        p = seq[-2]
        if ejes_distintos(p, e) < MIN_EJES_DISTINTOS or p["arco"] == e["arco"]:
            return True
    for eje in EJES:
        if eje == "estilo" and e["estilo"] == estilo_base:
            continue
        if sum(x[eje] == e[eje] for x in seq) > MAX_REPETICION_EJE:
            return True
    if not estricto:
        return False
    pk = picos_para(n)
    k = e["episodio"]
    ints = {x["episodio"]: x["intensidad"] for x in seq if x["episodio"] >= 2}
    if k == max(pk):
        top_pk = max(ints[p] for p in pk)
        if any(ints[j] >= top_pk for j in ints if j < pk[0]):
            return True
    if k > max(pk):
        top_pk = max(ints[p] for p in pk)
        if e["intensidad"] > top_pk:
            return True
    if k == n and n >= 4:
        orden = sorted(ints.values(), reverse=True)
        if ints[n] < orden[max(0, math.ceil((n - 1) / 3) - 1)]:
            return True
    return False


def optimizar_arco(fijos: list[dict], pool: list[dict], n: int, estilo_base: str,
                   semilla_rng: str, ancho: int | None = ANCHO_HAZ) -> dict:
    """Búsqueda en haz (ancho=None → exhaustiva). fijos = episodios ya publicados (prefijo).
    Desempate determinista: sha256(semilla_rng + secuencia)."""
    obj = curva_objetivo(n)
    pool = sorted(pool, key=lambda c: c["id"])
    combos = {c["id"]: _combos(c) for c in pool}
    nodos = 0
    for estricto in (True, False):
        estados = [(sum(_puntaje_paso(fijos[:i + 1], obj) for i in range(len(fijos))), fijos)]
        for k in range(len(fijos) + 1, n + 1):
            nuevos = []
            for puntaje, seq in estados:
                usados = {x["id"] for x in seq}
                for c in pool:
                    if c["id"] in usados:
                        continue
                    for combo in combos[c["id"]]:
                        nodos += 1
                        ep = _ep(c, combo, k)
                        ep["corte_subterraneo"] = bool(c.get("corte_subterraneo"))
                        s2 = seq + [ep]
                        if _poda(s2, n, estilo_base, estricto):
                            continue
                        nuevos.append((round(puntaje + _puntaje_paso(s2, obj), 9), s2))
            clave = lambda t: (-t[0], _h(semilla_rng, "|".join(f"{x['id']}:{x['estilo']}:{x['tipo_gancho']}:{x['arco']}" for x in t[1])))
            nuevos.sort(key=clave)
            estados = nuevos if ancho is None else nuevos[:ancho]
            if not estados:
                break
        if estados and len(estados[0][1]) == n:
            mejor = estados[0]
            return {"secuencia": mejor[1], "puntaje": mejor[0], "curva_cumple": estricto,
                    "nodos_evaluados": nodos, "modo": "exhaustivo" if ancho is None else f"haz({ancho})",
                    "curva_objetivo": {str(k): v for k, v in obj.items()}}
    return {"secuencia": None, "puntaje": None, "curva_cumple": False, "nodos_evaluados": nodos,
            "modo": "exhaustivo" if ancho is None else f"haz({ancho})", "curva_objetivo": {str(k): v for k, v in obj.items()}}


def optimo_exacto(fijos: list[dict], pool: list[dict], n: int, estilo_base: str) -> dict:
    """Ramificación y acotación (exacta) con la misma función de puntaje y las mismas podas
    estrictas que el haz. Sirve para certificar que el haz no perdió el óptimo."""
    obj = curva_objetivo(n)
    pool = sorted(pool, key=lambda c: c["id"])
    combos = {c["id"]: _combos(c) for c in pool}
    # cota superior optimista por posición: mejor término de intensidad + bonus máximos
    mejor_pos = {k: max(-((c.get("intensidad_estimada") or 0) - obj[k]) ** 2 + (0.5 if c["verificado"] else 0.0)
                        for c in pool) for k in range(len(fijos) + 1, n + 1)}
    bonus_ady = 0.25 * (len(EJES) - MIN_EJES_DISTINTOS)
    resto = {k: sum(mejor_pos[j] + bonus_ady for j in range(k, n + 1)) for k in range(len(fijos) + 1, n + 2)}
    resto[n + 1] = 0.0
    best = [-math.inf, None]
    nodos = [0]

    def dfs(seq, puntaje):
        k = len(seq) + 1
        if k > n:
            if puntaje > best[0] + 1e-12:
                best[0], best[1] = puntaje, list(seq)
            return
        if puntaje + resto[k] <= best[0] + 1e-12:
            return
        usados = {x["id"] for x in seq}
        for c in pool:
            if c["id"] in usados:
                continue
            for combo in combos[c["id"]]:
                nodos[0] += 1
                ep = dict(_ep(c, combo, k), corte_subterraneo=bool(c.get("corte_subterraneo")))
                s2 = seq + [ep]
                if _poda(s2, n, estilo_base, True):
                    continue
                dfs(s2, puntaje + _puntaje_paso(s2, obj))

    dfs(list(fijos), sum(_puntaje_paso(fijos[:i + 1], obj) for i in range(len(fijos))))
    return {"puntaje": round(best[0], 9) if best[1] else None, "secuencia": best[1], "nodos": nodos[0]}


def _estimar_espacio(pool, n_libres) -> int:
    if n_libres <= 0:
        return 1
    m = len(pool)
    perms = math.perm(m, n_libres) if m >= n_libres else 0
    prom = statistics.mean(len(_combos(c)) for c in pool) if pool else 0
    return int(perms * prom ** n_libres)


# ---------------------------------------------------------------- nacimiento (engine)
def _ret_video(resultados: list[dict], clave="retencion") -> dict:
    estados = [((c.get(clave) or {}).get("global")) for c in resultados]
    con = [e for e in estados if e is not None]
    rojas = sum(e == "rojo" for e in con)
    return {"redes_con_dato": len(con), "rojas": rojas,
            "roja": (rojas * 2 >= len(con)) if con else None}


def evaluar_nacimiento(registros: list[dict], semilla_id: str, candidatos: list[dict],
                       orden_pablo: bool = False) -> dict:
    """La serie nace si: semilla hit_confirmado_72h (engine) Y el hit se sostiene a 72 h
    en ≥2 de las redes que lo dieron (corrige defecto del engine) Y completitud del
    engine Y retención no roja Y ≥3 candidatos con fuente primaria verificada.
    O con orden_pablo explícita (queda registrada; los episodios igual exigen fact-check)."""
    verificados = sorted(c["id"] for c in candidatos if c.get("verificado") and c.get("valido") and not c.get("es_semilla"))
    recs = [r for r in registros if r.get("video_id") == semilla_id]
    out = {"semilla": semilla_id, "registros_semilla": len(recs), "candidatos_verificados": verificados,
           "orden_pablo": bool(orden_pablo)}
    errores = sorted({e for r in recs for e in engine.validate_record(r)})
    out["errores_registro_semilla"] = errores
    if recs:
        res = engine.analyze(registros)
        pv = res["por_video"].get(semilla_id, {})
        mios = [c for c in res["resultados"] if c.get("video_id") == semilla_id]
        c72 = []
        for r in recs:
            if engine._m(r, engine.CONFIRM_WINDOW):
                c72.append(engine.classify(r, engine.base_para(r, registros, engine.CONFIRM_WINDOW), engine.CONFIRM_WINDOW))
        redes_hit_24 = sorted(c["red"] for c in mios if c.get("veredicto") in engine.HITS)
        redes_hit_sostenido = sorted(c["red"] for c in mios
                                     if c.get("veredicto") in engine.HITS and c.get("veredicto_72h") in engine.HITS)
        bases = [engine.base_para(r, registros) for r in recs]
        comp = engine.completeness(recs)
        ret24 = _ret_video(mios)
        ret72 = _ret_video(c72) if c72 else {"redes_con_dato": 0, "rojas": 0, "roja": None}
        ret = ret72 if ret72["redes_con_dato"] else ret24
        out.update({
            "veredicto_video_24h": pv.get("veredicto_video"),
            "veredictos_red_24h": {c["red"]: c.get("veredicto") for c in mios},
            "veredictos_red_72h": {c["red"]: c.get("veredicto_72h") for c in mios},
            "engine_hit_confirmado_72h": bool(pv.get("hit_confirmado_72h")),
            "redes_hit_24h": redes_hit_24, "redes_hit_sostenido_72h": redes_hit_sostenido,
            "n_base_por_red": {r["red"]: b.get("n", 0) for r, b in zip(recs, bases)},
            "completitud_engine": comp, "retencion": ret,
        })
    else:
        pv, redes_hit_sostenido, comp, ret = {}, [], {"veredicto_global_permitido": False}, {"roja": None}
        out.update({"veredicto_video_24h": None, "engine_hit_confirmado_72h": False,
                    "redes_hit_sostenido_72h": [], "n_base_por_red": {}, "completitud_engine": comp, "retencion": ret})
    hit_ok = bool(pv.get("hit_confirmado_72h")) and len(redes_hit_sostenido) >= 2
    ret_ok = ret.get("roja") is False
    comp_ok = bool(comp.get("veredicto_global_permitido"))
    cand_ok = len(verificados) >= 3
    falta = []
    if not recs:
        falta.append("no hay registros del video semilla")
    if any("feature faltante" in e for e in out["errores_registro_semilla"]):
        falta.append("registro incompleto (régimen): " + ", ".join(e.split(": ")[1] for e in out["errores_registro_semilla"] if "feature faltante" in e))
    if not any(engine._m(r, "24h") for r in recs):
        falta.append("sin lectura 24 h madura (edad 22–27 h) en ninguna red")
    if not any(engine._m(r, "72h") for r in recs):
        falta.append("sin lectura 72 h (edad 68–78 h): no hay confirmación")
    if out["n_base_por_red"] and max(out["n_base_por_red"].values()) < engine.UMBRALES["base_minima"]["sin_base"]:
        falta.append(f"base insuficiente: n={max(out['n_base_por_red'].values())} < {engine.UMBRALES['base_minima']['sin_base']} videos previos del régimen (sin base el engine nunca declara hit)")
    if pv.get("hit_confirmado_72h") and len(redes_hit_sostenido) < 2:
        falta.append("el engine marca hit_confirmado_72h pero el hit NO se sostiene a 72 h en ≥2 redes (defecto engine: cuenta redes no-hit como «confirma»)")
    elif not pv.get("hit_confirmado_72h"):
        falta.append(f"semilla no es hit_confirmado_72h (veredicto video: {pv.get('veredicto_video')})")
    if not comp_ok:
        falta.append("completitud del engine: retención 24 h en ≥2 redes y views en ≥3")
    if ret.get("roja") is None:
        falta.append("retención de la semilla sin medir")
    elif ret.get("roja"):
        falta.append("retención de la semilla ROJA")
    if not cand_ok:
        falta.append(f"candidatos con fuente primaria verificada: {len(verificados)} de 3 mínimos")
    malo = pv.get("veredicto_video") in ("flop", "debil", "falso_hit") and any(engine._m(r, "72h") for r in recs)
    if hit_ok and ret_ok and comp_ok and cand_ok:
        estado, nace, via = "nace", True, "hit_confirmado_72h"
    elif orden_pablo:
        estado, nace, via = "nace_por_orden_pablo", True, "orden_pablo"
    elif malo:
        estado, nace, via = "archivada", False, None
    else:
        estado, nace, via = "candidata_en_observacion", False, None
    out.update({"estado": estado, "nace": nace, "via": via, "falta": [] if nace and via != "orden_pablo" else falta,
                "condiciones": {"hit_confirmado_72h_sostenido": hit_ok, "retencion_no_roja": ret_ok,
                                "completitud_engine": comp_ok, "tres_candidatos_verificados": cand_ok}})
    if via == "orden_pablo":
        out["nota"] = "nace por orden explícita de Pablo sin hit confirmado: cuenta como «apuesta» en la mezcla; cada episodio exige fuente primaria y OK."
    return out


# ---------------------------------------------------------------- medición de episodios y muerte/pausa
def medir_episodio(registros: list[dict], video_id: str) -> dict:
    """Veredicto del engine a T+72 h (por red → agregar_por_video), índice = mediana
    de índices de vistas de las redes, retención roja si ≥ la mitad de las redes con dato."""
    recs = [r for r in registros if r.get("video_id") == video_id and engine._m(r, engine.CONFIRM_WINDOW)]
    if not recs:
        return {"video_id": video_id, "madura": False, "veredicto": None, "indice": None, "retencion_roja": None}
    res = [engine.classify(r, engine.base_para(r, registros, engine.CONFIRM_WINDOW), engine.CONFIRM_WINDOW) for r in recs]
    agg = engine.agregar_por_video(recs, res)[video_id]
    idx = [c.get("indice_views") for c in res if c.get("indice_views") is not None]
    ret = _ret_video(res)
    return {"video_id": video_id, "madura": True, "veredicto": agg["veredicto_video"], "redes": agg["redes"],
            "indice": round(statistics.median(idx), 4) if idx else None, "retencion_roja": ret["roja"]}


def evaluar_salud(medidos: list[dict], publicados: int, reanudada_tras: int | None = None) -> dict:
    """medidos: [{episodio, veredicto, indice, retencion_roja}] en orden (solo T+72 h maduros).
    Reglas: 2 «debil» seguidos (flop cuenta como ≥débil) → pausa; 1 flop con retención roja → pausa;
    retención roja en 2 de los últimos 3 → pausa; 3 caídas seguidas del índice → el próximo es el
    último (y completo); máx 7; temporada 2 solo si mediana del índice ≥1,3."""
    m = sorted([x for x in medidos if x.get("veredicto")], key=lambda x: x["episodio"])
    if reanudada_tras is not None:
        m = [x for x in m if x["episodio"] > reanudada_tras]
    motivos, estado = [], "activa"
    malos = ("debil", "flop", "debil_guardarrail")
    for a, b in zip(m, m[1:]):
        if a["veredicto"] in malos and b["veredicto"] in malos and b["episodio"] == a["episodio"] + 1:
            motivos.append(f"pausa: ep{a['episodio']} y ep{b['episodio']} débiles seguidos")
    for x in m:
        if x["veredicto"] == "flop" and x.get("retencion_roja"):
            motivos.append(f"pausa: ep{x['episodio']} flop con retención roja")
    for i in range(len(m)):
        ult3 = m[max(0, i - 2):i + 1]
        if len(ult3) >= 2 and sum(bool(x.get("retencion_roja")) for x in ult3) >= 2:
            motivos.append(f"pausa: retención roja en {sum(bool(x.get('retencion_roja')) for x in ult3)} de los últimos {len(ult3)} (hasta ep{m[i]['episodio']})")
            break
    if motivos:
        estado = "pausada"
    idx = [(x["episodio"], x.get("indice")) for x in m]
    racha, ultimo_aviso = 0, None
    for (ea, ia), (eb, ib) in zip(idx, idx[1:]):
        if ia is not None and ib is not None and eb == ea + 1 and ib < ia:
            racha += 1
            if racha >= 3:
                ultimo_aviso = eb
        else:
            racha = 0
    if ultimo_aviso and estado == "activa":
        estado = "ultimo_episodio_siguiente"
        motivos.append(f"3 caídas seguidas del índice hasta ep{ultimo_aviso}: el próximo es el último y se entrega completo")
    if publicados >= MAX_EPISODIOS:
        estado = "temporada_cerrada"
        motivos.append(f"{publicados} episodios publicados = máximo de temporada")
    indices = [x["indice"] for x in m if x.get("indice") is not None]
    med = round(statistics.median(indices), 4) if indices else None
    t2 = None
    if estado in ("temporada_cerrada",) or (estado == "ultimo_episodio_siguiente" and publicados >= MAX_EPISODIOS):
        t2 = med is not None and med >= INDICE_TEMPORADA_2
    return {"estado": estado, "motivos": motivos, "mediana_indice": med, "temporada_2": t2,
            "regla_temporada_2": f"solo si la mediana del índice de la temporada ≥ {INDICE_TEMPORADA_2}",
            "episodios_medidos": len(m)}


# ---------------------------------------------------------------- calendario 70/30
def techo_semanal(videos_por_dia=VIDEOS_POR_DIA) -> int:
    return math.floor(TECHO_SERIE * videos_por_dia * 7 + 1e-9)


def check_calendario(entradas: list[dict], videos_por_dia=VIDEOS_POR_DIA, ocupados=None) -> list[str]:
    """entradas: [{episodio, fecha, slot}] de UNA serie; ocupados: episodios de otras series."""
    errs = []
    todas = [dict(e, _serie="esta") for e in entradas] + [dict(o, _serie=o.get("serie", "otra")) for o in (ocupados or [])]
    por_dia = {}
    for e in todas:
        por_dia.setdefault(e["fecha"], []).append(e)
    for d, es in sorted(por_dia.items()):
        if len(es) > 1:
            errs.append(f"{d}: {len(es)} episodios de serie el mismo día (máx 1)")
    techo = techo_semanal(videos_por_dia)
    sem = {}
    for e in todas:
        iso = _fecha(e["fecha"]).isocalendar()
        sem.setdefault((iso[0], iso[1]), []).append(e)
    for (y, w), es in sorted(sem.items()):
        if len(es) > techo:
            errs.append(f"semana {y}-W{w:02d}: {len(es)} episodios de serie > techo {techo} de {videos_por_dia * 7} (30%)")
    fechas = sorted(_fecha(e["fecha"]) for e in todas)
    for f in fechas:
        n = sum(1 for g in fechas if f <= g < f + timedelta(days=7))
        if n > techo:
            errs.append(f"ventana 7 días desde {f}: {n} > techo {techo}")
            break
    orden = sorted(entradas, key=lambda e: (e["fecha"], e["slot"]))
    for a, b in zip(orden, orden[1:]):
        gap = (_fecha(b["fecha"]) - _fecha(a["fecha"])).days
        if gap not in SEPARACION_DIAS:
            errs.append(f"ep{a.get('episodio')}→ep{b.get('episodio')}: separación {gap} días (debe ser 2–3)")
        if a["slot"] == b["slot"]:
            errs.append(f"ep{a.get('episodio')}→ep{b.get('episodio')}: mismo slot {a['slot']} seguido (rotar)")
    for e in entradas:
        if e["slot"] not in SLOTS:
            errs.append(f"slot inválido {e['slot']}")
    return errs


def planificar_calendario(episodios: list[int], inicio: str, slot_previo: str | None = None,
                          protegidos: tuple = (), ocupados=None, videos_por_dia=VIDEOS_POR_DIA) -> dict:
    """Búsqueda exhaustiva (2 separaciones × 3 slots por episodio). Restricciones: 2–3 días,
    rotar slot (también respecto a la semilla), nunca domingo 16:30 (repetidor dominical),
    episodios protegidos (pico y final) fuera de 16:30 para que IG los dé en feed a seguidores,
    16:30 en ≤ ⌈m/3⌉ episodios, techo semanal 30% contando otras series, 1 por día.
    Objetivo: terminar antes, luego reparto de slots parejo (rotar los 3), luego orden lexicográfico."""
    ocupados = list(ocupados or [])
    dias_ocupados = {o["fecha"] for o in ocupados}
    m = len(episodios)
    max_1630 = math.ceil(m / 3)
    mejor = [None]
    t0 = _fecha(inicio)

    def costo(sol):
        slots = [s for _, s in sol]
        reparto = sum(abs(slots.count(s) - m / 3) for s in SLOTS)
        return ((sol[-1][0] - t0).days, round(reparto, 6), tuple((d.isoformat(), s) for d, s in sol))

    def rec(i, sol):
        if i == m:
            ent = [{"episodio": episodios[j], "fecha": d.isoformat(), "slot": s} for j, (d, s) in enumerate(sol)]
            if check_calendario(ent, videos_por_dia, ocupados):
                return
            c = costo(sol)
            if mejor[0] is None or c < mejor[0][0]:
                mejor[0] = (c, list(sol))
            return
        fechas = [t0] if i == 0 else [sol[-1][0] + timedelta(days=g) for g in SEPARACION_DIAS]
        for d in fechas:
            if d.isoformat() in dias_ocupados:
                continue
            for s in SLOTS:
                prev = sol[-1][1] if sol else slot_previo
                if s == prev:
                    continue
                if s == SLOT_TRIAL_IG and (d.weekday() == 6 or episodios[i] in protegidos):
                    continue
                if s == SLOT_TRIAL_IG and sum(x[1] == SLOT_TRIAL_IG for x in sol) >= max_1630:
                    continue
                rec(i + 1, sol + [(d, s)])

    # si el día de inicio está ocupado o no hay solución, desplazar el inicio hasta 7 días
    for desplazo in range(0, 8):
        t0 = _fecha(inicio) + timedelta(days=desplazo)
        mejor[0] = None
        rec(0, [])
        if mejor[0]:
            break
    if not mejor[0]:
        return {"ok": False, "entradas": [], "motivo": "sin calendario que cumpla 70/30, 2–3 días y rotación"}
    entradas = []
    for ep, (d, s) in zip(episodios, mejor[0][1]):
        entradas.append({"episodio": ep, "fecha": d.isoformat(), "dia": ("lun", "mar", "mié", "jue", "vie", "sáb", "dom")[d.weekday()],
                         "slot": s, "instagram": "trial" if s == SLOT_TRIAL_IG else "feed"})
    return {"ok": True, "entradas": entradas, "techo_semanal": techo_semanal(videos_por_dia),
            "fallos": check_calendario(entradas, videos_por_dia, ocupados)}


POLITICA_TRIAL_IG = (
    "IG 16:30 es Trial Reel por ley de Pablo y no se toca. Un episodio que cae a las 16:30 sale en IG como Trial "
    "(llega primero a no seguidores) y en YouTube/TikTok/Facebook normal. Es coherente con la serie porque cada "
    "episodio se entiende y paga solo (0% secuestro): el Trial mide el episodio como pieza independiente. Lo que se "
    "pierde en IG es el reconocimiento de serie por seguidores, por eso: (1) el pico (ep4–5) y el final nunca van a "
    "16:30; (2) máximo ⌈m/3⌉ episodios en 16:30; (3) el engine compara esos registros IG solo contra el régimen "
    "trial (regimen_key separa trial/feed), nunca contra feed; (4) domingo 16:30 queda para el repetidor de hits.")


# ---------------------------------------------------------------- hojas de producción
def _rotar(opciones, previo, usados, clave):
    libres = [o for o in opciones if o != previo]
    return sorted(libres, key=lambda o: (usados.get(o, 0), _h(clave, o)))[0]


def hojas_produccion(seq: list[dict], cand: dict[str, dict], ficha: dict, nacimiento: dict,
                     semilla_rng: str, calendario: dict | None) -> list[dict]:
    hojas, usados_sub, usados_hold = [], {}, {}
    prev_sub = prev_hold = None
    cal = {e["episodio"]: e for e in (calendario or {}).get("entradas", [])}
    protagonistas = {e["episodio"]: [cand[e["id"]]["protagonista"]] + list(cand[e["id"]].get("alias") or []) for e in seq}
    for e in seq:
        c = cand[e["id"]]
        k = e["episodio"]
        if c.get("es_semilla"):
            sub = c.get("estilo_subtitulo_publicado") or "karaoke"
            hold = c.get("hold_publicado") or "macro_lento"
        else:
            sub = _rotar(ESTILOS_SUBTITULO, prev_sub, usados_sub, f"{semilla_rng}|sub|{k}")
            hold = _rotar(HOLDS_VISUALES, prev_hold, usados_hold, f"{semilla_rng}|hold|{k}")
        usados_sub[sub] = usados_sub.get(sub, 0) + 1
        usados_hold[hold] = usados_hold.get(hold, 0) + 1
        prev_sub, prev_hold = sub, hold
        gancho = c["ganchos_validos"].get(e["tipo_gancho"]) or ""
        callback = None
        if k >= 3 and k % 2 == 1:          # opcional y no en todos (si no, se vuelve plantilla)
            j = k - 2
            pj = next(x for x in seq if x["episodio"] == j)
            frase = cand[pj["id"]].get("frase_callback")
            if frase:
                callback = {"cita_episodio": j, "texto": frase,
                            "condicion": f"solo si el ep{j} está publicado y verificado en bóveda al producir; si no, se borra la línea",
                            "posicion": "zona re-gancho (15–25 s); nunca primeras 4 palabras ni línea de payoff; 1 frase"}
        esqueleto = [
            {"rol": "gancho", "texto": gancho},
            {"rol": "micro_payoff", "texto": f"PENDIENTE: cifra clave verificada ({c.get('cifra_clave') or 'sin cifra'})"},
            {"rol": "regancho", "texto": "PENDIENTE: giro con cambio visual"},
        ]
        if callback:
            esqueleto.append({"rol": "callback_atras", "texto": callback["texto"]})
        esqueleto += [
            {"rol": "payoff", "texto": f"PENDIENTE: mecanismo verificado: {c['mecanismo']}"},
            {"rol": "consecuencia", "texto": "PENDIENTE: consecuencia o callback al propio gancho"},
            {"rol": "cierre", "texto": "Ahora ya sabes que..."},
        ]
        if c.get("es_semilla"):
            esqueleto = []
            chk = {"resultado": "n/a (ya publicado)", "fallos": []}
        else:
            chk = check_secuestro({"lineas": esqueleto, "callback_atras": ({"episodio": callback["cita_episodio"], "texto": callback["texto"]} if callback else None)},
                                  episodio=k, publicados=set(range(1, k)), protagonistas=protagonistas)
        if c.get("es_semilla"):
            estado, producible = "publicado", False
        elif not c["verificado"]:
            estado, producible = "pendiente_verificar", False
        elif not nacimiento.get("nace"):
            estado, producible = "verificado_serie_no_nacida", False
        else:
            estado, producible = "listo_para_guion_requiere_ok_pablo", True
        hoja = {
            "episodio": k, "id": c["id"], "protagonista": c["protagonista"], "estado": estado,
            "producible_tras_ok_pablo": producible, "requiere_ok_pablo": True,
            "regla_rota": c["regla_rota"], "mecanismo": c["mecanismo"], "cifra_clave": c.get("cifra_clave"),
            "fuente_primaria": c.get("fuente_primaria") if c["verificado"] else None,
            "estado_fuente": c["estado_fuente"], "verificar": c.get("verificar"),
            "ficha_4_lineas": {"creencia_erronea": c.get("creencia_erronea"), "fuerza_conflicto": c.get("fuerza_conflicto"),
                               "pieza_que_resuelve": c["mecanismo"], "frase_citable": "PENDIENTE (≤10 palabras, tras fact-check)"},
            "fijos": dict(FIRMA_FIJA, mundo=ficha["mundo"], formato_base=ficha["estilo_fijo"]["formato_base"]),
            "rota": {"estilo": e["estilo"], "estilo_subtitulo": sub, "escala_frame0": e["escala"],
                     "tipo_gancho": e["tipo_gancho"], "gancho_candidato": gancho, "arco": e["arco"], "hold_visual": hold},
            "intensidad_estimada": e["intensidad"],
            "callback_atras": callback,
            "enlace_siguiente": None if k == seq[-1]["episodio"] else {
                "donde": "comentario fijado + descripción (FUERA del guion hablado)",
                "cuando": f"solo después de publicar el ep{k + 1} y verificar su link en bóveda; antes, nada",
                "forma": "enlace a un video completo («otro animal que rompe una regla»), nunca «parte 2» ni promesa de respuesta"},
            "esqueleto_guion": esqueleto, "check_secuestro_esqueleto": chk["resultado"],
            "check_secuestro_fallos": chk["fallos"],
            "calendario": cal.get(k),
        }
        hojas.append(hoja)
    return hojas


# ---------------------------------------------------------------- plan completo
def _etiqueta_mezcla(nacimiento):
    return "explotar" if nacimiento.get("via") == "hit_confirmado_72h" else "apuesta"


def generar_plan(entrada: dict, registros: list[dict] | None = None, hoy: str = "2026-12-18",
                 orden_pablo: bool = False, fase_mezcla: str = "aprendizaje", ancho: int | None = ANCHO_HAZ,
                 certificar: bool = True) -> dict:
    ficha = entrada["ficha"]
    semilla_rng = str(entrada.get("semilla_rng") or ficha.get("nombre"))
    errs_ficha = check_ficha(ficha)
    estilo_base = (ficha.get("estilo_fijo") or {}).get("formato_base", "inside-out")
    semilla = validar_candidato(dict(entrada["semilla"], es_semilla=True))
    cands, vistos_id = [], {str(entrada["semilla"].get("id"))}
    for c in sorted(entrada.get("candidatos", []), key=lambda c: json.dumps(c, sort_keys=True, ensure_ascii=False)):
        v = validar_candidato(c)
        if str(c.get("id")) in vistos_id:
            v["valido"], v["motivos_exclusion"] = False, v["motivos_exclusion"] + ["id duplicado (se conserva el primero en orden canónico)"]
        vistos_id.add(str(c.get("id")))
        cands.append(v)
    cands.sort(key=lambda c: str(c.get("id")))
    validos = [c for c in cands if c["valido"]]
    excluidos = [{"id": c.get("id"), "motivos": c["motivos_exclusion"]} for c in cands if not c["valido"]]
    cand = {c["id"]: c for c in validos}
    cand[semilla["id"]] = semilla
    fijos = [dict(_ep(semilla, {"estilo": semilla["estilos_validos"][0], "tipo_gancho": sorted(semilla["ganchos_validos"])[0],
                                "arco": semilla["arcos_validos"][0]}, 1), corte_subterraneo=bool(semilla.get("corte_subterraneo")))]
    for i, pub in enumerate(entrada.get("episodios_publicados") or [], start=2):
        c = cand[pub["id"]]
        fijos.append(dict(_ep(c, pub, i), corte_subterraneo=bool(c.get("corte_subterraneo"))))
    pool = [c for c in validos if c["id"] not in {f["id"] for f in fijos}]
    n = min(MAX_EPISODIOS, len(fijos) + len(pool))
    espacio = _estimar_espacio(pool, n - len(fijos))
    modo_ancho = None if espacio <= LIMITE_EXHAUSTIVO else ancho
    opt = optimizar_arco(fijos, pool, n, estilo_base, semilla_rng, modo_ancho) if n >= 3 else \
        {"secuencia": None, "curva_cumple": False, "modo": "insuficiente", "nodos_evaluados": 0}
    seq = opt["secuencia"] or []
    certificado = None
    if certificar and seq and len(pool) <= 10 and modo_ancho is not None:
        ex = optimo_exacto(fijos, pool, n, estilo_base)
        certificado = {"puntaje_exacto": ex["puntaje"], "nodos": ex["nodos"],
                       "haz_alcanza_optimo": ex["puntaje"] is not None and abs(ex["puntaje"] - opt["puntaje"]) < 1e-9}
    en_arco = {e["id"] for e in seq}
    reserva = [{"id": c["id"], "protagonista": c["protagonista"], "estado_fuente": c["estado_fuente"],
                "motivo": "reserva: no entra en el arco óptimo; sustituye a un episodio que caiga en fact-check"}
               for c in pool if c["id"] not in en_arco]
    nacimiento = evaluar_nacimiento(registros or [], semilla.get("video_id") or semilla["id"], validos + [semilla], orden_pablo)
    # calendario: arranca tras la confirmación 72 h de la semilla (o mañana si nace por orden)
    pub_semilla = _fecha(semilla.get("fecha_publicacion") or hoy)
    inicio = max(pub_semilla + timedelta(days=4), _fecha(hoy) + timedelta(days=1))
    eps_pend = [e["episodio"] for e in seq if e["episodio"] > len(fijos)]
    protegidos = tuple(sorted(set(picos_para(n)) | {n})) if seq else ()
    cal = planificar_calendario(eps_pend, inicio.isoformat(), slot_previo=semilla.get("slot"), protegidos=protegidos,
                                ocupados=entrada.get("ocupados_otras_series")) if eps_pend else {"ok": False, "entradas": []}
    cal["estado"] = "propuesto_requiere_ok_pablo" if nacimiento["nace"] else "HIPOTETICO_no_programar"
    cal["politica_trial_ig"] = POLITICA_TRIAL_IG
    etiqueta = _etiqueta_mezcla(nacimiento)
    por_sem = {}
    for e in cal.get("entradas", []):
        iso = _fecha(e["fecha"]).isocalendar()
        por_sem[f"{iso[0]}-W{iso[1]:02d}"] = por_sem.get(f"{iso[0]}-W{iso[1]:02d}", 0) + 1
    cupo = engine.MIX[fase_mezcla][etiqueta] if not (etiqueta == "explotar" and not nacimiento["nace"]) else 0
    cal["mezcla_engine"] = {"fase": fase_mezcla, "etiqueta_episodios": etiqueta, "cupo_semanal_fase": cupo,
                            "episodios_por_semana": por_sem,
                            "aviso": [f"{w}: la serie usa {k} de {cupo} cupos «{etiqueta}» de la fase {fase_mezcla}"
                                      for w, k in sorted(por_sem.items()) if k >= cupo]}
    hojas = hojas_produccion(seq, cand, ficha, nacimiento, semilla_rng, cal) if seq else []
    anti = check_anti_plantilla([{"episodio": h["episodio"], "gancho": h["rota"]["gancho_candidato"],
                                  "estilo_subtitulo": h["rota"]["estilo_subtitulo"], "hold_visual": h["rota"]["hold_visual"],
                                  "arco": h["rota"]["arco"], "escala_frame0": h["rota"]["escala_frame0"],
                                  "guion": (entrada.get("guiones") or {}).get(h["id"])} for h in hojas])
    medidos = []
    for e in seq:
        vid = cand[e["id"]].get("video_id")
        if vid and registros:
            med = medir_episodio(registros, vid)
            if med["madura"]:
                medidos.append(dict(med, episodio=e["episodio"]))
    salud = evaluar_salud(medidos, publicados=len(fijos))
    producibles = [h["episodio"] for h in hojas if h["producible_tras_ok_pablo"]]
    plan = {
        "version": VERSION, "engine": "afinamiento-v2 (engine.py, solo lectura)", "hoy": hoy,
        "id": slug(ficha["nombre"]), "ok_pablo": OK_PABLO,
        "ficha": ficha, "ficha_errores": errs_ficha,
        "nacimiento": nacimiento,
        "candidatos": [{"id": c["id"], "protagonista": c["protagonista"], "estado_fuente": c["estado_fuente"],
                        "estilos_validos": c["estilos_validos"], "descartes": c["descartes"],
                        "en_arco": c["id"] in en_arco} for c in [semilla] + validos],
        "excluidos": excluidos, "reserva": reserva,
        "arco": {"episodios": seq, "n": n, "modo_busqueda": opt.get("modo"), "espacio_estimado": espacio,
                 "nodos_evaluados": opt.get("nodos_evaluados"), "puntaje": opt.get("puntaje"), "certificado_exacto": certificado,
                 "curva_cumple": opt.get("curva_cumple"), "curva_objetivo": opt.get("curva_objetivo"),
                 "picos": list(picos_para(n)) if n >= 3 else [], "verificacion": verificar_arco(seq, estilo_base) if seq else ["sin arco"],
                 "estado": "provisional (candidatos sin fuente)" if any(not e["verificado"] for e in seq[1:]) else "verificado"},
        "calendario": cal, "hojas": hojas, "anti_plantilla": anti, "salud_temporada": salud,
        "resumen": {
            "nace_hoy": nacimiento["nace"], "estado_serie": nacimiento["estado"],
            "episodios_producibles_hoy": producibles,
            "episodios_pendientes_fact_check": [h["episodio"] for h in hojas if h["estado"] == "pendiente_verificar"],
        },
    }
    plan["disparadores"] = disparadores(plan)
    return plan


# ---------------------------------------------------------------- markdown legible
def plan_a_markdown(plan: dict) -> str:
    f, nac, arco, cal = plan["ficha"], plan["nacimiento"], plan["arco"], plan["calendario"]
    L = [f"# Plan de serie — {f['nombre']}", "",
         f"Generado por `{plan['version']}` para el {plan['hoy']}. **{plan['ok_pablo']}**", "",
         "## Ficha", "",
         f"- **Promesa:** {f['promesa']}",
         f"- **Estilo fijo:** formato base {f['estilo_fijo']['formato_base']}; {f['estilo_fijo'].get('nota', '')}",
         f"- **Mundo:** {f['mundo']}",
         f"- **Regla de la serie:** {f['regla_serie']}",
         f"- **Errores de ficha:** {', '.join(plan['ficha_errores']) or 'ninguno'}", "",
         "## Nacimiento", "",
         f"- **Estado:** `{nac['estado']}` — nace hoy: **{'SÍ' if nac['nace'] else 'NO'}**" + (f" (vía {nac['via']})" if nac.get("via") else ""),
         f"- Veredicto engine del video semilla (24 h): `{nac.get('veredicto_video_24h')}`; hit_confirmado_72h (engine): `{nac.get('engine_hit_confirmado_72h')}`; "
         f"redes con hit sostenido a 72 h: {nac.get('redes_hit_sostenido_72h') or 'ninguna'}",
         f"- Base por red (n videos previos del régimen): {nac.get('n_base_por_red')}",
         f"- Candidatos con fuente primaria verificada: {len(nac['candidatos_verificados'])} de 3", ""]
    if nac.get("falta"):
        titulo = "Qué faltaría para que naciera por hit (nace por orden de Pablo)" if nac["nace"] else "Qué falta para que nazca"
        L += [f"**{titulo}:**", ""] + [f"- {x}" for x in nac["falta"]] + [""]
    if plan.get("disparadores"):
        L += ["**Qué lo dispararía:**", ""] + [f"- {x}" for x in plan["disparadores"]] + [""]
    L += ["## Arco", "",
          f"Búsqueda `{arco['modo_busqueda']}` · espacio estimado {arco['espacio_estimado']:,} · nodos {arco['nodos_evaluados']:,} · "
          f"curva cumple: {arco['curva_cumple']} · picos ep{'/'.join(map(str, arco['picos']))} · estado: {arco['estado']}",
          f"Puntaje {arco['puntaje']} · certificado exacto (ramificación y acotación): {arco['certificado_exacto']}", "",
          "| Ep | Protagonista | Familia de regla | Escala | Estilo | Gancho | Arco | Intensidad est. | Fuente |",
          "|---|---|---|---|---|---|---|---|---|"]
    for e in arco["episodios"]:
        L.append(f"| {e['episodio']} | {e['protagonista']} | {e['familia_regla']} | {e['escala']} | {e['estilo']} | {e['tipo_gancho']} | "
                 f"{e['arco']} | {e['intensidad'] if e['intensidad'] is not None else 'semilla'} | {'verificada' if e['verificado'] else 'PENDIENTE_VERIFICAR'} |")
    L += ["", f"Verificación del arco: {'; '.join(arco['verificacion']) or 'PASS (≥3 ejes distintos entre vecinos, ≤3 por valor, arco sin repetir seguido, pico y final)'}", ""]
    if plan["reserva"]:
        L += ["Reserva: " + ", ".join(f"{r['protagonista']} ({r['estado_fuente']})" for r in plan["reserva"]), ""]
    if plan["excluidos"]:
        L += ["Excluidos: " + "; ".join(f"{x['id']}: {', '.join(x['motivos'])}" for x in plan["excluidos"]), ""]
    descartes = [(c["protagonista"], d) for c in plan["candidatos"] for d in c["descartes"]]
    if descartes:
        L += ["Opciones descartadas por regla: " + "; ".join(f"{p} — {d}" for p, d in descartes), ""]
    L += ["## Calendario", "", f"Estado: **{cal['estado']}** · techo semanal {cal.get('techo_semanal')} de 21 · fallos: {cal.get('fallos') or 'ninguno'}", "",
          "| Ep | Fecha | Día | Slot | Instagram |", "|---|---|---|---|---|"]
    for e in cal.get("entradas", []):
        L.append(f"| {e['episodio']} | {e['fecha']} | {e['dia']} | {e['slot']} | {e['instagram']} |")
    L += ["", f"Mezcla (engine.MIX): {cal['mezcla_engine']['etiqueta_episodios']} · fase {cal['mezcla_engine']['fase']} · "
              f"cupo {cal['mezcla_engine']['cupo_semanal_fase']}/semana · {cal['mezcla_engine']['episodios_por_semana']}"]
    for a in cal["mezcla_engine"]["aviso"]:
        L.append(f"- Aviso: {a}")
    L += ["", f"**Trial IG 16:30:** {cal['politica_trial_ig']}", "", "## Hojas de producción", ""]
    for h in plan["hojas"]:
        r = h["rota"]
        L += [f"### Ep {h['episodio']} — {h['protagonista']} · `{h['estado']}`", "",
              f"- Regla rota: {h['regla_rota']}",
              f"- Mecanismo (a verificar): {h['mecanismo']}",
              f"- Cifra clave: {h['cifra_clave'] or '—'} · fuente: {h['estado_fuente']}",
              f"- Verificar: {h.get('verificar') or '—'}",
              f"- Rota → estilo {r['estilo']} · subtítulo {r['estilo_subtitulo']} · frame 0 {r['escala_frame0']} · gancho {r['tipo_gancho']} "
              f"«{r['gancho_candidato']}» · arco {r['arco']} · hold {r['hold_visual']}",
              f"- Callback atrás: {('ep' + str(h['callback_atras']['cita_episodio']) + ' — «' + h['callback_atras']['texto'] + '» (' + h['callback_atras']['condicion'] + ')') if h['callback_atras'] else 'ninguno'}",
              f"- Enlace al siguiente: {(h['enlace_siguiente']['donde'] + ', ' + h['enlace_siguiente']['cuando']) if h['enlace_siguiente'] else '— (último)'}",
              f"- Calendario: {(h['calendario']['fecha'] + ' ' + h['calendario']['slot'] + ' (IG ' + h['calendario']['instagram'] + ')') if h['calendario'] else '—'}",
              f"- check_secuestro del esqueleto: {h['check_secuestro_esqueleto']}", ""]
    L += ["Fijos en todos los episodios (firma, no plantilla): " + "; ".join(f"{k}: {v}" for k, v in FIRMA_FIJA.items()), "",
          "## Anti-plantilla", "", f"Veredicto: **{plan['anti_plantilla']['veredicto']}**"]
    for x in plan["anti_plantilla"]["fallos"]:
        L.append(f"- FALLO: {x}")
    for x in plan["anti_plantilla"]["alertas"]:
        L.append(f"- Alerta: {x}")
    s = plan["salud_temporada"]
    L += ["", "## Salud de la temporada (T+72 h)", "", f"Estado: `{s['estado']}` · episodios medidos: {s['episodios_medidos']} · mediana índice: {s['mediana_indice']}"]
    for x in s["motivos"]:
        L.append(f"- {x}")
    L += ["", "Reglas: 2 «débil» seguidos o 1 «flop» con retención roja → pausa; retención roja en 2 de los últimos 3 → pausa; "
              "3 caídas seguidas del índice → el próximo es el último (completo); máx 7; temporada 2 solo si mediana del índice ≥1,3.", ""]
    return "\n".join(L) + "\n"


def escribir_plan(plan: dict, salida_dir: Path) -> tuple[Path, Path]:
    salida_dir.mkdir(parents=True, exist_ok=True)
    pj = salida_dir / f"plan-{plan['id']}.json"
    pm = salida_dir / f"plan-{plan['id']}.md"
    pj.write_text(json.dumps(plan, ensure_ascii=False, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    pm.write_text(plan_a_markdown(plan), encoding="utf-8")
    return pj, pm


def disparadores(plan: dict) -> list[str]:
    nac = plan["nacimiento"]
    if nac["nace"]:
        return []
    out = []
    if nac.get("n_base_por_red") and max(nac["n_base_por_red"].values() or [0]) == 0:
        out.append("La semilla se publicó el día 1 del canal: por F01 su base usa solo días anteriores y será n=0 para siempre, "
                   "así que el engine NUNCA podrá declararla hit. Vías reales: (a) orden_pablo explícita, o (b) un video posterior "
                   "del mismo mundo (repetidor de la rata topo u otro animal) publicado con base ≥7 en su régimen que sea "
                   "hit_confirmado_72h sostenido en ≥2 redes.")
    out += ["Registros 24 h (edad 22–27 h) y 72 h (68–78 h) con régimen completo (tipo_publicacion feed/trial, motor_version) en ≥3 redes con views y ≥2 con retención.",
            "Hit ≥2× la mediana propia y ≥2× la mediana reciente de la red, con ≥2 señales fuertes, sostenido a 72 h en ≥2 redes; retención no roja.",
            "Fact-check: ≥3 candidatos con fuente primaria (paper/museo/universidad) registrada como dict {referencia, tipo, verificado_por, fecha_verificacion}."]
    return out


# ---------------------------------------------------------------- CLI
def _bench(n_rep=5) -> dict:
    entrada = json.loads((AQUI / "candidatos" / "animales-que-rompen-una-regla.json").read_text(encoding="utf-8"))
    reg_path = AQUI.parent / "afinamiento" / "registros-semilla-2026-12-17.json"
    regs = json.loads(reg_path.read_text(encoding="utf-8"))["registros"]
    t = []
    for _ in range(n_rep):
        t0 = time.perf_counter()
        generar_plan(entrada, regs)
        t.append((time.perf_counter() - t0) * 1000)
    guion = ["Respira por la piel… y es un mamífero.", "[payoff] Su piel hace de pulmón.", "Ahora ya sabes que..."]
    t1 = time.perf_counter()
    for _ in range(500):
        check_secuestro(guion, episodio=3, publicados={1, 2}, protagonistas={1: ["rata topo"], 4: ["pulpo"]})
    sec = (time.perf_counter() - t1) / 500 * 1000
    return {"plan_ms_mediana": round(statistics.median(t), 1), "plan_ms_max": round(max(t), 1),
            "check_secuestro_ms": round(sec, 3)}


def main(argv=None) -> int:
    import argparse
    ap = argparse.ArgumentParser(description="Fábrica de series — Ahora ya lo sabes")
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("plan")
    p.add_argument("entrada")
    p.add_argument("--registros")
    p.add_argument("--hoy", default="2026-12-18")
    p.add_argument("--orden-pablo", action="store_true")
    p.add_argument("--salida-dir", default=str(AQUI))
    s = sub.add_parser("secuestro")
    s.add_argument("guion")
    s.add_argument("--episodio", type=int)
    s.add_argument("--publicados", default="")
    sub.add_parser("bench")
    a = ap.parse_args(argv)
    if a.cmd == "plan":
        entrada = json.loads(Path(a.entrada).read_text(encoding="utf-8"))
        regs = []
        if a.registros:
            d = json.loads(Path(a.registros).read_text(encoding="utf-8"))
            regs = d["registros"] if isinstance(d, dict) else d
        plan = generar_plan(entrada, regs, hoy=a.hoy, orden_pablo=a.orden_pablo)
        pj, pm = escribir_plan(plan, Path(a.salida_dir))
        print(json.dumps({"json": str(pj), "md": str(pm), "resumen": plan["resumen"]}, ensure_ascii=False, indent=2))
        return 0
    if a.cmd == "secuestro":
        txt = Path(a.guion).read_text(encoding="utf-8")
        try:
            g = json.loads(txt)
        except ValueError:
            g = txt
        pubs = {int(x) for x in a.publicados.split(",") if x.strip()}
        r = check_secuestro(g, episodio=a.episodio, publicados=pubs)
        print(json.dumps(r, ensure_ascii=False, indent=2))
        return 0 if r["resultado"] == "PASS" else 1
    if a.cmd == "bench":
        print(json.dumps(_bench(), ensure_ascii=False, indent=2))
        return 0
    return 2


if __name__ == "__main__":
    sys.exit(main())
