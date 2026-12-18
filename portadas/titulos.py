#!/usr/bin/env python3
"""titulos.py — títulos por red + elección de FRAME 0 + plan de medición honesto (frente 4, tanda 3).

Solo librería estándar, determinista (mismo input = mismos bytes). No publica nada.

  python3 -I portadas/titulos.py guion.json [--historial boveda/] [--hoy 2026-12-18] [--json]

ENTRADA: el guion trae un bloque `metadatos` con 4–6 campos cortos (los escribe pacho UNA vez por video, en vez de
cuatro títulos a mano):
  "metadatos": {"sujeto": "tu corazón", "tema": "corazón humano", "dato": "Tu corazón late 100.000 veces al día",
                "dato_corto": "100.000 latidos al día", "pregunta": "¿quién le da la orden?",
                "contraste": "Del tamaño de tu puño", "emoji": "❤️", "clave": "100.000", "mundo": "cuerpo"}
SALIDA: por red, 2–3 variantes con ESTRUCTURA distinta (dato / pregunta / contraste / buscable) que pasan los vetos,
la elegida (rotación + coherencia con el frame 0), hashtags 3–5 distintos por red, la composición de frame 0 que toca
(rotación: máx. 1 seguida y ≤ 40 % de las últimas 10) y qué métrica real la juzga.

VETOS (FAIL = no sale):  fórmulas prohibidas («¿Sabías que?»…) · promesa de frecuencia / CTA de folleto (regla 11) ·
  «parte 2»/continuará (0 % respuesta secuestrada) · spoiler: palabra del payoff · cifra que el video no dice ·
  sujeto que el guion no nombra · largo por red · YouTube: el tema buscable en los primeros 40 caracteres.
ALERTA: similitud > 0,70 con los últimos 20 títulos (misma métrica que validador/MET-01) · mismo prefijo de 2 palabras
  > 2 veces en 20 · dos redes con el mismo título (similitud > 0,85) · más de 1 emoji · palabras en MAYÚSCULAS.
"""
from __future__ import annotations

import argparse, json, math, re, sys, unicodedata
from collections import Counter
from pathlib import Path

VERSION = "portadas-titulos-v1-2026-12-18"
REDES = ("youtube", "tiktok", "instagram", "facebook")
LARGO = {"youtube": 70, "tiktok": 100, "instagram": 125, "facebook": 125}   # YT Shorts corta ~40 en el feed; IG/FB: antes de «más»
ESTRUCTURAS = ("dato", "pregunta", "contraste", "buscable")
PROHIBIDAS = ("sabias que", "te has preguntado", "el secreto oculto de", "no vas a creer", "te va a volar la cabeza")
FRECUENCIA_CTA = re.compile(r"\b(s[ií]gueme|s[ií]guenos|suscr[ií]bete|dale like|activa la campanita|nuevo video (cada|todos)|"
                            r"cada d[ií]a (un|te|subo|nuevo)|todos los d[ií]as (un|te|subo)|link en (la )?bio)\b", re.I)
SECUESTRO = re.compile(r"\b(parte\s*\d|continuar[aá]|no te pierdas la parte|en el pr[oó]ximo video)\b", re.I)
COMPOSICIONES_F0 = ("escala", "reaccion", "dato")     # kit-visual/portada.js COMPOSICIONES
HASHTAGS = {   # pool por mundo; cada red toma 3–5 rotando para que no sean el mismo bloque en las 4
    "cuerpo": ["#cuerpohumano", "#ciencia", "#corazon", "#curiosidades", "#datoscuriosos", "#biologia", "#salud", "#anatomia"],
    "naturaleza": ["#animales", "#naturaleza", "#ciencia", "#curiosidades", "#datoscuriosos", "#biologia", "#fauna", "#evolucion"],
    "historia": ["#historia", "#fosiles", "#ciencia", "#curiosidades", "#datoscuriosos", "#paleontologia", "#prehistoria", "#evolucion"],
    "espacio": ["#espacio", "#astronomia", "#ciencia", "#curiosidades", "#datoscuriosos", "#nasa", "#planetas", "#universo"],
    "oceano": ["#oceano", "#mar", "#ciencia", "#curiosidades", "#datoscuriosos", "#vidamarina", "#biologia", "#naturaleza"],
    "mapa": ["#mapas", "#geografia", "#curiosidades", "#datoscuriosos", "#paises", "#historia", "#mundo", "#ciencia"],
}
SIM_MAX, SIM_REDES, PREFIJO_MAX, VENTANA = 0.70, 0.85, 2, 20


# ---------- texto (misma normalización y similitud que validador/pre_publish_validator.py MET-01) ----------
def normalizar(text) -> list[str]:
    raw = unicodedata.normalize("NFKD", str(text or "").lower())
    raw = "".join(c for c in raw if not unicodedata.combining(c))
    return re.findall(r"[a-z0-9]+", raw)


def similitud(a, b) -> float:
    """Máximo entre coseno de conteo de palabras y Jaccard (idéntica a validador.text_similarity)."""
    wa, wb = normalizar(a), normalizar(b)
    if not wa or not wb:
        return 0.0
    ca, cb = Counter(wa), Counter(wb)
    dot = sum(ca[w] * cb.get(w, 0) for w in ca)
    norm = math.sqrt(sum(v * v for v in ca.values())) * math.sqrt(sum(v * v for v in cb.values()))
    sa, sb = set(wa), set(wb)
    return max(dot / norm if norm else 0.0, len(sa & sb) / len(sa | sb) if sa | sb else 0.0)


def cifras(text) -> set[str]:
    return {c.replace(".", "").replace(",", "") for c in re.findall(r"\d[\d.,]*\d|\d", str(text))}


EMOJI = re.compile(r"[\U0001F300-\U0001FAFF\u2600-\u27BF]")


def cap1(s: str) -> str:
    return s[:1].upper() + s[1:] if s else s


# ---------- generación ----------
def generar(meta: dict) -> dict[str, str]:
    """Una frase por ESTRUCTURA, solo con los campos declarados (no parafrasea: no inventa datos)."""
    out = {}
    if meta.get("dato"):
        out["dato"] = cap1(meta["dato"])
    if meta.get("dato_corto") and meta.get("pregunta"):
        out["pregunta"] = f"{cap1(meta['dato_corto'])}… {meta['pregunta']}"
    if meta.get("contraste") and meta.get("dato_corto"):
        out["contraste"] = f"{cap1(meta['contraste'])} y {meta['dato_corto']}"
    if meta.get("dato_corto") and meta.get("tema"):
        out["buscable"] = f"{cap1(meta['tema'])}: {meta['dato_corto']}"
    return out


def adaptar(texto: str, estructura: str, red: str, meta: dict) -> str:
    t = texto
    if red in ("tiktok", "instagram") and meta.get("emoji") and not EMOJI.search(t):
        t = f"{t} {meta['emoji']}"                                   # conversacional: un emoji, nunca en YT/FB
    if red == "youtube" and meta.get("tema"):
        tema = normalizar(meta["tema"])[0]
        if tema not in normalizar(t[:40]):
            t = f"{cap1(meta['tema'])}: {t[0].lower() + t[1:]}"     # YT: lo buscable adelante
    return t


# ---------- vetos ----------
def check(titulo: str, red: str, guion: dict, historial: list[str]) -> list[dict]:
    out, f = [], lambda nivel, regla, msg: out.append({"nivel": nivel, "regla": regla, "msg": msg})
    meta = guion.get("metadatos", {})
    n = " ".join(normalizar(titulo))
    for p in PROHIBIDAS:
        if p in n:
            f("FAIL", "T01", f"fórmula prohibida «{p}»")
    if FRECUENCIA_CTA.search(titulo):
        f("FAIL", "T02", "promesa de frecuencia / CTA de folleto (regla 11)")
    if SECUESTRO.search(titulo):
        f("FAIL", "T03", "anuncia continuación: respuesta secuestrada (0 %)")
    texto_guion = " ".join(l.get("text", "") for l in guion.get("lines", []))
    payoff = {w for l in guion.get("lines", []) if l.get("payoff_w") for w in normalizar(l["payoff_w"])}
    for w in normalizar(titulo):
        if w in payoff:
            f("FAIL", "T04", f"spoiler: «{w}» es la palabra del payoff")
    falta = cifras(titulo) - cifras(texto_guion)
    if falta:
        f("FAIL", "T05", f"cifra que el video no dice: {sorted(falta)} (promesa sin cumplir)")
    suj = normalizar(meta.get("sujeto", ""))
    if not suj or suj[-1] not in normalizar(texto_guion):
        f("FAIL", "T06", "el sujeto del título no se nombra en el guion")
    if len(titulo) > LARGO[red]:
        f("FAIL", "T07", f"{len(titulo)} caracteres (> {LARGO[red]} en {red})")
    if red == "youtube" and meta.get("tema") and normalizar(meta["tema"])[0] not in normalizar(titulo[:40]):
        f("FAIL", "T08", "YouTube: el tema buscable no está en los primeros 40 caracteres")
    ventana = historial[-VENTANA:]
    best = max((similitud(titulo, h) for h in ventana), default=0.0)
    if best > SIM_MAX:
        f("ALERTA", "T09", f"similitud {best:.2f} con un título reciente (> {SIM_MAX})")
    pref = normalizar(titulo)[:2]
    mismos = sum(1 for h in ventana if normalizar(h)[:2] == pref)
    if pref and mismos >= PREFIJO_MAX:
        f("ALERTA", "T10", f"prefijo «{' '.join(pref)}» ya va {mismos} veces en {len(ventana)} (máx. {PREFIJO_MAX})")
    if len(EMOJI.findall(titulo)) > 1:
        f("ALERTA", "T11", "más de un emoji")
    if any(len(w) > 3 and w.isupper() and not any(c.isdigit() for c in w) for w in titulo.split()):
        f("ALERTA", "T12", "palabra en MAYÚSCULAS (grito de folleto)")
    return out


# ---------- elección ----------
def rotacion(usados: list[str], opciones: tuple[str, ...]) -> list[str]:
    """Orden de preferencia: nunca la misma que la última; luego la menos usada en las últimas 10; luego el orden dado."""
    ult = usados[-1] if usados else None
    cuenta = Counter(usados[-10:])
    return sorted(opciones, key=lambda o: (o == ult, cuenta[o] / max(1, len(usados[-10:])) > 0.4, cuenta[o], opciones.index(o)))


def hashtags(mundo: str, red: str, k: int) -> list[str]:
    pool = HASHTAGS.get(mundo) or HASHTAGS["naturaleza"]
    i = REDES.index(red) * 2                                          # cada red arranca en otro punto del pool
    n = 3 + (k + REDES.index(red)) % 3                                # 3–5
    return [pool[(i + j) % len(pool)] for j in range(n)]


def proponer(guion: dict, historial: dict | None = None) -> dict:
    """historial = {"titulos": [...], "estructuras": {red: [...]}, "frame0": [...]} (más viejo primero)."""
    historial = historial or {}
    meta = guion.get("metadatos") or {}
    if not meta:
        return {"version": VERSION, "fails": ["guion sin bloque `metadatos` (fail-closed: no se inventan títulos)"]}
    base = generar(meta)
    titulos_prev = list(historial.get("titulos", []))
    salida = {"version": VERSION, "redes": {}, "fails": []}
    tomados: list[str] = []
    estructuras_hoy: list[str] = []
    for k, red in enumerate(REDES):
        usados = list(historial.get("estructuras", {}).get(red, []))
        cands = []
        for e in rotacion(usados + estructuras_hoy[-1:], ESTRUCTURAS):    # también rota ENTRE redes el mismo día
            if e not in base:
                continue
            t = adaptar(base[e], e, red, meta)
            v = check(t, red, guion, titulos_prev)
            for o in tomados:
                if similitud(t, o) > SIM_REDES:
                    v.append({"nivel": "ALERTA", "regla": "T13", "msg": "casi igual al título de otra red hoy"})
            cands.append({"estructura": e, "titulo": t, "vetos": v,
                          "coherente_frame0": bool(meta.get("clave")) and meta["clave"] in t})
        validos = [c for c in cands if not any(x["nivel"] == "FAIL" for x in c["vetos"])]
        # criterio: rotación (orden de cands) → sin alertas → coherente con el frame 0 (misma anomalía) → más corto
        orden = sorted(validos, key=lambda c: (len(c["vetos"]) > 0, not c["coherente_frame0"], cands.index(c)))
        elegido = orden[0] if orden else None
        if not elegido:
            salida["fails"].append(f"{red}: ninguna variante pasa los vetos")
        else:
            tomados.append(elegido["titulo"]); estructuras_hoy.append(elegido["estructura"])
        salida["redes"][red] = {"elegido": elegido, "variantes": orden[:3], "descartadas": [c for c in cands if c not in validos],
                                "hashtags": hashtags(meta.get("mundo", "naturaleza"), red, k)}
    salida["frame0"] = {"composicion": rotacion(list(historial.get("frame0", [])), COMPOSICIONES_F0)[0],
                        "orden": rotacion(list(historial.get("frame0", [])), COMPOSICIONES_F0),
                        "clave": meta.get("clave")}
    salida["ab_facebook"] = [c["titulo"] for c in salida["redes"]["facebook"]["variantes"]][:3]
    salida["medicion"] = MEDICION
    return salida


# ---------- medición honesta (CTR no existe en Shorts/Reels/TikTok) ----------
MEDICION = {
    "frame0": {
        "metrica": "visto_deslizado_pct (YouTube Shorts «visto vs deslizado»; Instagram la registra igual en la bóveda)",
        "como": "índice contra la mediana del mismo régimen (engine.base_para), ventana 24 h y confirmación 72 h; "
                "la composición de frame 0 es UNA variable de experimento (guionista/experimentos.py), nunca junto a otra",
        "lectura": "engine.classify → 'joya_mal_envuelta' (visto rojo + % visto verde) = el envoltorio falla: "
                   "re-envolver con la siguiente composición de la rotación en el repetidor del domingo",
        "limite": "con +15 % de efecto real hacen falta ~60 videos por brazo (resultados-simulacion.json); con +30 % ~12–20",
    },
    "titulo": {
        "metrica": "solo la prueba A/B de Reels de Meta Business Suite (Facebook) reparte al azar el MISMO video: es la única "
                   "comparación causal disponible; ruta a verificar antes de usarla (agente-probador-meta)",
        "youtube": "el título de Shorts casi no se ve en el feed: se mide su papel BUSCABLE con la parte de vistas desde "
                   "búsqueda a 7 días (fuentes de tráfico), no con CTR",
        "tiktok_instagram": "el texto es caption: sin medición causal; solo se exige que pase los vetos y rote",
    },
    "portada_perfil": "solo la ven quienes entran al perfil: se verifica el recorte 4:5 (portada.js), no se optimiza",
}


# ---------- historial desde la bóveda ----------
def leer_historial(carpeta: Path) -> dict:
    regs = []
    for p in sorted(carpeta.glob("publicaciones-*.json")):
        try:
            d = json.loads(p.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            continue
        regs.append((d.get("registrado") or d.get("fecha") or "", d))
    regs.sort(key=lambda x: x[0])
    return {"titulos": [d.get("titulo", "") for _, d in regs if d.get("titulo")],
            "estructuras": {}, "frame0": [d.get("frame0_tipo") for _, d in regs if d.get("frame0_tipo")]}


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("guion"); ap.add_argument("--historial"); ap.add_argument("--json", action="store_true")
    a = ap.parse_args(argv)
    guion = json.loads(Path(a.guion).read_text(encoding="utf-8"))
    hist = leer_historial(Path(a.historial)) if a.historial else {}
    r = proponer(guion, hist)
    if a.json:
        print(json.dumps(r, ensure_ascii=False, indent=1, sort_keys=True))
    else:
        for red, d in r.get("redes", {}).items():
            e = d["elegido"]
            print(f"{red:10} {e['estructura'] if e else '-':9} {e['titulo'] if e else 'SIN TÍTULO'}   {' '.join(d['hashtags'])}")
            for c in d["variantes"][1:]:
                print(f"{'':10} {'alt ' + c['estructura']:9} {c['titulo']}")
            for c in d["descartadas"]:
                print(f"{'':10} {'x ' + c['estructura']:9} {c['titulo']}  ← {'; '.join(x['msg'] for x in c['vetos'] if x['nivel'] == 'FAIL')}")
        print("frame 0:", r.get("frame0", {}).get("composicion"), "| A/B Facebook:", r.get("ab_facebook"))
        for x in r["fails"]:
            print("FAIL", x)
    return 1 if r["fails"] else 0


if __name__ == "__main__":
    sys.exit(main())
