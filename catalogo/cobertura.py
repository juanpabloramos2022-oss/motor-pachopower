#!/usr/bin/env python3
"""cobertura.py — SISTEMA ANTI-HUECO: el estratega lo corre ANTES del paquete. Solo stdlib.

  python3 -I catalogo/cobertura.py guion.escenas.json [--json]

El guion declara por escena qué necesita: protagonista (tipo + pieza), acción, personajes, props, fondo y efectos.
PLAN:  python3 -I catalogo/cobertura.py --plan <carpeta con *.escenas.json que tienen «fecha»> [--hoy=AAAA-MM-DD] [--json] [--escribir]
       → cola de PEDIDOS: qué pieza crear o aprobar, quién, antes de qué fecha y qué pasa si no llega (catalogo/pedidos.json)
Cada pedido se busca en catalogo/catalogo.json (id exacto o alias, sin tildes ni mayúsculas) y se clasifica:
  CUBIERTO   pieza aprobada (producción u OK de Pablo) para el ESTILO del video
  PARCIAL    pieza en sombra (construida y probada, falta OK de Pablo) o aprobada solo para otro estilo
  BLOQUEADO  propuesta que decide Pablo (accesorios: casco, gorro, corona…): no se usa sin muestra aprobada
  HUECO      no existe: o se construye la pieza reutilizable primero (con contrato; se indica su fase) o se reescribe la
             escena con piezas existentes / FALLBACK BONITO (silueta + foco + dato gigante + sonido diegético).
PROHIBIDO tapar un hueco improvisando piel, personaje vestido o prop único dentro del video.
Salida legible (o --json); exit 0 = todo cubierto/parcial, 1 = hay hueco o bloqueado, 2 = entrada ilegible.
"""
import json, sys, unicodedata
from pathlib import Path

AQUI = Path(__file__).resolve().parent
ORDEN = {"cubierto": 0, "parcial": 1, "hueco": 2, "bloqueado": 3}
# cada pedido busca solo en las familias de su rol (un «telescopio» prop no es la acción «mirar-telescopio»)
FAMILIAS_ROL = {"protagonista": {"props", "personajes", "efectos", "accesorios"}, "accion": {"acciones"}, "personaje": {"personajes", "accesorios"},
                "prop": {"props", "accesorios", "efectos"}, "efecto": {"efectos", "transiciones"}, "fondo": {"fondos"}}
FALLBACK = {"espacio": ("planeta", "zumbido grave + destello"), "cuerpo": ("celula", "latido / respiración"), "animal": ("circulo", "ambiente del hábitat"),
            "historia": ("rombo", "viento + piedra"), "planeta": ("gota", "oleaje / viento"), "general": ("circulo", "golpe suave")}


def norm(s):
    s = unicodedata.normalize("NFKD", str(s or "").lower())
    return " ".join("".join(c for c in s if not unicodedata.combining(c)).replace("-", " ").replace(".", " ").split())


def cargar(cat_p=AQUI / "catalogo.json", dem_p=AQUI / "demanda.json"):
    cat = json.loads(Path(cat_p).read_text(encoding="utf-8"))
    dem = json.loads(Path(dem_p).read_text(encoding="utf-8")) if Path(dem_p).exists() else {"fases": []}
    idx = {}
    for p in cat["piezas"]:
        for k in [p["id"], p["id"].split(".")[-1], *p.get("alias", [])]:
            idx.setdefault(norm(k), []).append(p)
    plan = {}
    for f in dem.get("fases", []):
        for pid, fam, estilos, prot, alias in f.get("piezas", []):
            for k in [pid, pid.split(".")[-1], *alias]:
                plan.setdefault(norm(k), {"id": pid, "fase": f["fase"], "nombre": f["nombre"], "familia": fam, "estilos": estilos, "fecha_dura": f.get("fecha_dura")})
    return idx, plan


def clasificar(pedido, formato, idx, plan, mundo="general", rol=None):
    n = norm(pedido)
    cands = [c for c in idx.get(n, []) if rol is None or c["familia"] in FAMILIAS_ROL.get(rol, {c["familia"]})]
    if cands:
        # la mejor candidata: aprobada y del estilo > sombra del estilo > propuesta > otro estilo
        def rango(p):
            del_estilo = formato in p["estilos"]
            return ({"aprobada": 0, "sombra": 1, "propuesta": 3, "retirada": 4}.get(p["estado"], 2) + (0 if del_estilo else 2))
        p = sorted(cands, key=lambda c: (rango(c), c["id"]))[0]
        if p["estado"] == "retirada":
            sil, son = FALLBACK.get(mundo, FALLBACK["general"])
            return {"pedido": pedido, "estado": "hueco", "pieza": p["id"], "motivo": f"pieza retirada ({(p.get('retirada') or {}).get('motivo', '')}): no se usa hasta reponerla",
                    "salida": f"FALLBACK BONITO mientras tanto: silueta «{sil}» + luz de foco + dato gigante + sonido «{son}» (o la versión aprobada anterior: catalogo.mjs restaurar)"}
        if p["estado"] == "propuesta":
            return {"pedido": pedido, "estado": "bloqueado", "pieza": p["id"], "motivo": p.get("nota", "propuesta: decide Pablo con muestra"),
                    "salida": "sin muestra aprobada por Pablo no se usa: reescribir la escena sin el accesorio (la acción y el mundo cuentan la época)"}
        if p.get("temas") and p["estado"] == "aprobada" and mundo not in p["temas"]:
            return {"pedido": pedido, "estado": "bloqueado", "pieza": p["id"], "motivo": f"aprobado por Pablo solo para {', '.join(p['temas'])} (esta escena: {mundo})",
                    "salida": "fuera de su tema sigue vetado: reescribir la escena sin el accesorio"}
        if formato not in p["estilos"]:
            return {"pedido": pedido, "estado": "parcial", "pieza": p["id"], "motivo": f"existe para {', '.join(p['estilos'])}, no para {formato}",
                    "salida": "adaptar la pieza al estilo con contrato (identidad + muestra) antes de usarla"}
        if p["estado"] == "sombra":
            return {"pedido": pedido, "estado": "parcial", "pieza": p["id"], "motivo": "en sombra: construida y probada, falta OK de Pablo con su hoja",
                    "salida": "usable solo en sombra; para producción, OK de Pablo a la hoja de su familia"}
        return {"pedido": pedido, "estado": "cubierto", "pieza": p["id"]}
    pl = plan.get(n)
    sil, son = FALLBACK.get(mundo, FALLBACK["general"])
    r = {"pedido": pedido, "estado": "hueco", "motivo": "no existe en el catálogo",
         "salida": f"reescribir con FALLBACK BONITO: silueta «{sil}» + luz de foco + dato gigante + sonido «{son}» (kit-visual/fallback.js)"}
    if pl:
        r["construir"] = f"{pl['id']} (fase {pl['fase']}: {pl['nombre']}{', fecha dura ' + pl['fecha_dura'] if pl.get('fecha_dura') else ''})"
    return r


def chequear(guion, idx, plan):
    fmt = guion["formato"]
    escenas = []
    for e in guion["escenas"]:
        mundo = e.get("mundo", guion.get("mundo", "general"))
        pedidos = []
        pr = e.get("protagonista") or {}
        if pr.get("tipo") == "persona":
            pedidos.append(("protagonista", {"stick": "personaje.stick.person", "insideOut": "personaje.insideOut.heroe"}.get(fmt, "persona")))
        elif pr.get("pieza"):
            pedidos.append(("protagonista", pr["pieza"]))
        if e.get("accion"):
            pedidos.append(("accion", e["accion"]))
        pedidos += [("personaje", x) for x in e.get("personajes", [])] + [("prop", x) for x in e.get("props", [])]
        pedidos += [("efecto", x) for x in e.get("efectos", [])] + ([("fondo", e["fondo"])] if e.get("fondo") else [])
        items = [{"rol": rol, **clasificar(p, fmt, idx, plan, mundo, rol)} for rol, p in pedidos]
        peor = max([i["estado"] for i in items], key=lambda s: ORDEN[s], default="cubierto")
        escenas.append({"id": e["id"], "lineas": e.get("lineas"), "estado": peor, "items": items})
    tot = {k: sum(1 for e in escenas if e["estado"] == k) for k in ORDEN}
    return {"guion": guion.get("guion"), "formato": fmt, "resumen": tot, "veredicto": "HUECO" if tot["hueco"] or tot["bloqueado"] else ("PARCIAL" if tot["parcial"] else "CUBIERTO"), "escenas": escenas}


def legible(r):
    out = [f"COBERTURA · {r['guion']} · {r['formato']} → {r['veredicto']}  "
           f"(cubiertas {r['resumen']['cubierto']}, parciales {r['resumen']['parcial']}, huecos {r['resumen']['hueco']}, bloqueadas {r['resumen']['bloqueado']})"]
    for e in r["escenas"]:
        out.append(f"  {e['id']:4} {e['estado'].upper():10} líneas {e.get('lineas')}")
        for i in e["items"]:
            if i["estado"] == "cubierto":
                continue
            out.append(f"       · {i['rol']:12} «{i['pedido']}» → {i['estado']}: {i.get('motivo', '')}")
            if i.get("construir"):
                out.append(f"         construir: {i['construir']}")
            out.append(f"         salida: {i['salida']}")
    return "\n".join(out)


def pedidos(dir_plan, hoy=None, idx=None, plan=None):
    """PEDIDOS del plan: recorre los guiones (o declaraciones previstas) de los PRÓXIMOS videos y arma la cola de piezas a crear o
    aprobar ANTES de que se necesiten. Quién y cuándo (flujo diario):
      hueco     → Claude la CONSTRUYE en sombra con contrato (identidad + hoja + MD5 + CPU) y manda la hoja a Pablo a más tardar 3 días
                  antes del video; si el OK no llega, ese video sale con FALLBACK BONITO (nunca se improvisa ni se descarta el tema).
      parcial   → la pieza existe en sombra: falta el OK de Pablo a su hoja, a más tardar 2 días antes.
      bloqueado → accesorio aprobado solo para otro tema, o propuesta: decide Pablo; mientras tanto, la escena se reescribe sin él."""
    import datetime as dt
    if idx is None:
        idx, plan = cargar()
    hoy = dt.date.fromisoformat(hoy) if hoy else dt.date.today()
    cola = {}
    for f in sorted(Path(dir_plan).glob("*.escenas.json")):
        g = json.loads(f.read_text(encoding="utf-8"))
        if not g.get("fecha"):
            continue
        r = chequear(g, idx, plan); fecha = dt.date.fromisoformat(g["fecha"])
        for e in r["escenas"]:
            for i in e["items"]:
                if i["estado"] == "cubierto":
                    continue
                clave = i.get("pieza") or ("nuevo:" + norm(i["pedido"]).replace(" ", "-"))
                p = cola.setdefault(clave, {"pieza": clave, "pedido": i["pedido"], "rol": i["rol"], "estado": i["estado"], "videos": [], "primera_fecha": g["fecha"], "construir": i.get("construir")})
                if g["guion"] not in p["videos"]:
                    p["videos"].append(g["guion"])
                if g["fecha"] < p["primera_fecha"]:
                    p["primera_fecha"] = g["fecha"]
    out = []
    for p in cola.values():
        f = dt.date.fromisoformat(p["primera_fecha"]); margen = 3 if p["estado"] == "hueco" else 2
        p["limite"] = (f - dt.timedelta(days=margen)).isoformat(); p["dias"] = (f - hoy).days
        p["quien"] = {"hueco": "Claude construye en sombra (contrato completo) → hoja a Pablo", "parcial": "Pablo: OK a la hoja de su familia", "bloqueado": "Pablo decide (o se reescribe la escena sin eso)"}[p["estado"]]
        p["si_no_llega"] = "FALLBACK BONITO ese día (silueta + foco + dato gigante + sonido del mundo)" if p["estado"] != "bloqueado" else "escena reescrita sin la pieza"
        p["urgente"] = (dt.date.fromisoformat(p["limite"]) - hoy).days <= 0
        out.append(p)
    return sorted(out, key=lambda p: (p["primera_fecha"], p["estado"] != "hueco", p["pieza"]))


def legible_pedidos(ps, hoy):
    out = [f"PEDIDOS DEL PLAN (hoy {hoy}): {len(ps)} piezas a crear o aprobar antes de que un video las necesite"]
    for p in ps:
        out.append(f"  {'URGENTE ' if p['urgente'] else ''}{p['limite']} · {p['estado'].upper():9} {p['pieza']:28} («{p['pedido']}», {p['rol']}) — primer video {p['primera_fecha']} ({len(p['videos'])} videos)")
        out.append(f"      quién: {p['quien']} · si no llega: {p['si_no_llega']}{(' · construir: ' + p['construir']) if p.get('construir') else ''}")
    return "\n".join(out)


def main(argv=None):
    a = argv if argv is not None else sys.argv[1:]
    if not a:
        print(__doc__); return 2
    if a[0] == "--plan":
        hoy = next((x.split("=", 1)[1] for x in a if x.startswith("--hoy=")), None)
        ps = pedidos(a[1], hoy)
        if "--escribir" in a:
            (AQUI / "pedidos.json").write_text(json.dumps(ps, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        print(json.dumps(ps, ensure_ascii=False, indent=1) if "--json" in a else legible_pedidos(ps, hoy or "hoy"))
        return 1 if any(p["urgente"] for p in ps) else 0
    try:
        guion = json.loads(Path(a[0]).read_text(encoding="utf-8"))
    except (OSError, ValueError) as e:
        print(f"entrada ilegible: {e}"); return 2
    idx, plan = cargar()
    r = chequear(guion, idx, plan)
    print(json.dumps(r, ensure_ascii=False, indent=1) if "--json" in a else legible(r))
    return 1 if r["veredicto"] == "HUECO" else 0


if __name__ == "__main__":
    sys.exit(main())
