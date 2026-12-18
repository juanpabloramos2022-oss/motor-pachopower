#!/usr/bin/env python3
"""preparar.py — compacta Natural Earth (dominio público) para el motor de mapas en Canvas 2D (frente 5).

  python3 -I mapas/preparar.py carpeta_con_geojson mapas/datos

Entrada: ne_110m_admin_0_countries.geojson y ne_50m_admin_0_countries.geojson de
github.com/nvkelso/natural-earth-vector (LICENSE.md: «Everything here is public domain»; crédito opcional
«Made with Natural Earth»). Salida: ne-110m.json y ne-50m.json con, por país, ADM0_A3, NAME_ES, punto de etiqueta
y anillos en milésimas de grado (enteros) — mismo input = mismos bytes.
"""
import json, sys
from pathlib import Path


def anillos(geom):
    polys = geom["coordinates"] if geom["type"] == "MultiPolygon" else [geom["coordinates"]]
    out = []
    for poly in polys:
        for ring in poly[:1]:                       # solo el anillo exterior: los huecos (lagos interiores) no se ven a esta escala
            pts, prev = [], None
            for lon, lat in ring:
                q = (round(lon * 1000), round(lat * 1000))
                if q != prev:
                    pts.extend(q); prev = q
            if len(pts) >= 8:
                out.append(pts)
    return out


def compactar(src: Path) -> dict:
    d = json.loads(src.read_text(encoding="utf-8"))
    paises = []
    for f in d["features"]:
        p = f["properties"]
        paises.append({"a3": p["ADM0_A3"], "nombre": p.get("NAME_ES") or p["NAME"], "rango": p.get("LABELRANK", 9),
                       "etiqueta": [round(p["LABEL_X"] * 1000), round(p["LABEL_Y"] * 1000)], "anillos": anillos(f["geometry"])})
    paises.sort(key=lambda x: x["a3"])
    return {"fuente": "Natural Earth " + src.stem + " (dominio público, naturalearthdata.com)", "escala": 1000, "paises": paises}


def main(argv):
    src, dst = Path(argv[0]), Path(argv[1]); dst.mkdir(parents=True, exist_ok=True)
    for res in ("110m", "50m"):
        out = compactar(src / f"ne_{res}_admin_0_countries.geojson")
        (dst / f"ne-{res}.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        n = sum(len(r) // 2 for p in out["paises"] for r in p["anillos"])
        print(f"ne-{res}.json  {len(out['paises'])} países  {n} puntos  {(dst / f'ne-{res}.json').stat().st_size // 1024} KiB")


if __name__ == "__main__":
    main(sys.argv[1:])
