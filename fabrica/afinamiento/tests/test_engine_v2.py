"""Regresiones de la auditoría 2026-12-18 (F01-F11). Cada prueba FALLA con el
engine v1 original y PASA con v2. Correr: python3 -I tests/test_engine_v2.py"""
import sys, json, random
from datetime import date, timedelta
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from engine import *  # noqa

def R(vid, fecha, red="tiktok", slot="19:00", views=1000, visto=None, pct=None, **kw):
    r = {"video_id": vid, "fecha": fecha, "slot": slot, "red": red, "mundo": kw.pop("mundo", "animales"),
         "formato": "stick-story", "arco": "paradoja", "tipo_gancho": "anomalia",
         "protagonista": "animal", "duracion_s": 61, "etiqueta": "explorar", "serie": False,
         "evergreen_o_noticia": "evergreen", "motor_version": "pachopower", "tipo_publicacion": "feed",
         "metricas": {"24h": {"views": views, "visto_deslizado_pct": visto, "pct_visto": pct}}}
    r.update(kw); return r

D0 = date(2026, 12, 18)
def dia(i): return (D0 + timedelta(days=i)).isoformat()

def test_F01_base_no_mira_al_futuro_ni_a_si_mismo():
    recs = [R(f"v{i}", dia(i), views=500) for i in range(10)]
    recs[3]["metricas"]["24h"]["views"] = 5000          # video del día 3
    b = base_para(recs[3], recs)
    assert b["n"] == 3, b                                # solo días 0..2
    assert b["views"] == 500

def test_F02_canal_que_crece_no_fabrica_hits():
    # vistas crecen 12%/día, retención y tasas buenas: con v1 los últimos días son «hit»
    recs = [R(f"v{i}", dia(i), views=int(300 * 1.12 ** i), visto=78, pct=85) for i in range(21)]
    res = analyze(recs)
    hits = [c for c in res["resultados"] if c["veredicto"] in ("hit", "superhit")]
    assert hits == [], [(c["video_id"], c["veredicto"]) for c in hits]

def test_F02_guarda_de_tendencia_en_classify():
    base = {"n": 21, "views": 500, "pct_visto": 30, "views_reciente_red": 1400, "compartidos_1000": 1}
    r = R("x", dia(30), views=1500, visto=80, pct=None); r["metricas"]["24h"]["compartidos_1000"] = 5
    c = classify(r, base)   # 3x régimen, 1,07x reciente
    assert c["veredicto"] not in ("hit", "superhit"), c

def test_F02_hit_real_sobre_tendencia_si_cuenta():
    recs = [R(f"v{i}", dia(i), views=int(300 * 1.05 ** i), visto=70, pct=40) for i in range(20)]
    recs.append(R("bomba", dia(20), views=6000, visto=80, pct=55))
    c = [x for x in analyze(recs)["resultados"] if x["video_id"] == "bomba"][0]
    assert c["veredicto"] in ("hit", "superhit"), c

def test_F03_retencion_real_dia1_no_es_roja_por_definicion():
    # % visto típico de Shorts de 60 s (día 1 IG: 26,7 y 34,4) con mediana propia ~30
    recs = [R(f"v{i}", dia(i), red="instagram", views=800, visto=70, pct=30 + (i % 3)) for i in range(12)]
    res = analyze(recs)
    rojas = [c for c in res["resultados"] if c.get("retencion_roja")]
    assert rojas == [], "v1 marcaba rojo al 100%: retención relativa a la mediana propia"

def test_F03_piso_absoluto_catastrofe_sigue_rojo():
    assert retencion_estado({"pct_visto": 10}, {"n": 0})["pct"] == "rojo"

def test_F04_una_sola_definicion_de_retencion():
    base = {"n": 21, "views": 500, "pct_visto": 30}
    # visto 52 = no rojo (rojo <50) ni verde: v1 lo llamaba flop por usar <55
    c = classify(R("x", dia(30), views=150, visto=52, pct=30), base)
    assert c["veredicto"] != "flop"

def test_F05_score_respeta_pisos_de_tasa():
    base = {"n": 21, "views": 1000, "pct_visto": 30, "visto_deslizado_pct": 65,
            "compartidos_1000": 0.1, "seguidores_1000": 0.1}
    a = R("a", dia(30), views=1000, visto=65, pct=30); a["metricas"]["24h"] |= {"compartidos_1000": 0.1, "seguidores_1000": 0.1}
    b = R("b", dia(30), views=1000, visto=65, pct=30); b["metricas"]["24h"] |= {"compartidos_1000": 2.0, "seguidores_1000": 2.0}
    assert composite_score(a, base) == composite_score(b, base), "mediana 0,1/1000 no es base de tasa"

def test_F06_un_video_en_4_redes_no_agota_un_mundo():
    recs = [R("unico", dia(0), red=red, mundo="espacio") for red in ("tiktok", "instagram", "facebook", "youtube")]
    vs = [{"veredicto": "debil"}] * 4
    assert not any(a["tipo"] == "mundo_agotado" for a in patterns(recs, vs))

def test_F06_un_video_en_2_redes_no_prueba_un_mundo():
    recs = [R("unico", dia(0), red=red, mundo="espacio") for red in ("tiktok", "instagram")]
    vs = [{"veredicto": "hit"}] * 2
    assert not any(a["tipo"] == "mundo_probado" for a in patterns(recs, vs))

def test_F07_dos_videos_en_4_redes_no_promueven_regla():
    ev = [{"aplicada": True, "gano": g, "red": red, "video_id": v}
          for v, g in (("A", True), ("B", True)) for red in ("tiktok", "instagram", "facebook", "youtube")]
    assert rule_transition({"estado": "probando"}, ev)[0] == "probando"

def test_F07_regla_nula_casi_nunca_promueve():
    rng = random.Random(7); promovidas = 0
    for _ in range(2000):
        ev = [{"aplicada": True, "gano": rng.random() < 0.5, "red": rng.choice(["tiktok", "instagram"]),
               "video_id": f"v{i}"} for i in range(12)]
        promovidas += rule_transition({"estado": "probando"}, ev)[0] == "vigente"
    assert promovidas / 2000 <= 0.10, promovidas / 2000

def test_F07_control_concurrente_anula_la_tendencia():
    # canal crece 10%/día; regla sin efecto aplicada a días pares: contra el pasado «gana» siempre,
    # contra el control de su misma semana gana ~50%
    recs = []
    for i in range(21):
        r = R(f"v{i}", dia(i), views=int(300 * 1.10 ** i)); r["reglas_aplicadas"] = ["x"] if i % 2 == 0 else []
        recs.append(r)
    ev = evidencia_con_control(recs, "x")
    assert ev and rule_transition({"estado": "probando"}, ev)[0] != "vigente"

def test_F08_confirmacion_72h_gobierna_serie():
    recs = [R(f"v{i}", dia(i), red=red, views=500, visto=70, pct=30) for i in range(10) for red in ("tiktok", "instagram")]
    for red in ("tiktok", "instagram"):
        h = R("hit", dia(10), red=red, views=3000, visto=80, pct=45)
        recs.append(h)
    res = analyze(recs)
    assert res["por_video"]["hit"]["veredicto_video"] == "hit"
    assert res["por_video"]["hit"]["puede_serie_o_repetidor"] is False   # sin 72h no hay serie

def test_F09_base_cae_a_red_sin_slot_declarada():
    recs = []
    for d in range(3):                       # 3 días: 3 por slot (<7), 9 por red (>=7)
        for slot in ("12:30", "16:30", "19:00"):
            recs.append(R(f"v{d}{slot}", dia(d), slot=slot, views=500))
    b = base_para(R("n", dia(4), slot="19:00"), recs)
    assert b["n"] >= 7 and b["nivel_base"] == "red_sin_slot"

def test_F10_regimen_sin_defaults_silenciosos():
    r = R("x", dia(0), red="instagram", slot="16:30"); del r["tipo_publicacion"]; r["duracion_s"] = None
    assert any("tipo_publicacion" in e for e in validate_record(r))
    assert "feed" not in regimen_key(r) and "corta" not in regimen_key(r)

def test_F11_lectura_de_33h_no_es_ventana_24h():
    r = R("x", dia(0)); r["metricas"]["24h"]["edad_h"] = 33.0
    assert any("edad fuera de ventana" in e for e in validate_record(r))
    assert classify(r, {"n": 21, "views": 500})["veredicto"].startswith("sin_dato")

class Omitido(Exception):
    pass

def test_umbrales_codigo_igual_a_estado():
    f = HERE.parent / "estado-afinamiento.json"
    if not f.exists():  # paquete solo-código: se corre donde vive el estado
        raise Omitido("sin estado-afinamiento.json junto a engine.py")
    estado = json.loads(f.read_text())
    canon = estado["umbrales_canonicos"]
    for k, v in canon.items():
        assert UMBRALES.get(k) == v, f"umbral divergente {k}: estado={v} engine={UMBRALES.get(k)}"

def test_explotar_sin_hit_confirmado_no_existe():
    m = mix_check(["explorar"] * 17 + ["apuesta"] * 4, "aprendizaje", hits_confirmados=0)
    assert m["ok"] and m["objetivo"]["explotar"] == 0

if __name__ == "__main__":
    import traceback
    tests = [v for k, v in sorted(globals().items()) if k.startswith("test_")]
    fallos = omitidos = 0
    for t in tests:
        try: t(); print("PASS", t.__name__)
        except Omitido as e: omitidos += 1; print("OMITIDO", t.__name__, "-", e)
        except Exception: fallos += 1; print("FAIL", t.__name__); traceback.print_exc()
    n = len(tests) - omitidos
    print(f"{n-fallos}/{n} PASS" + (f" ({omitidos} omitido)" if omitidos else ""))
    sys.exit(1 if fallos else 0)
