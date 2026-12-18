"""Tests adversariales de la fábrica de series (Frente 6).
Correr: python3 -I series/tests/test_series.py   (o: python3 -m pytest series/tests)"""
import hashlib
import json
import random
import subprocess
import sys
import tempfile
from datetime import date, timedelta
from pathlib import Path

HERE = Path(__file__).resolve().parent
SERIES = HERE.parent
RAIZ = SERIES.parent
sys.path.insert(0, str(SERIES))
import fabrica as F  # noqa: E402
import engine  # noqa: E402  (fabrica añade ../afinamiento al path)

DEMO = SERIES / "candidatos" / "animales-que-rompen-una-regla.json"
SEMILLA_REG = RAIZ / "afinamiento" / "registros-semilla-2026-12-17.json"
REDES = ("tiktok", "instagram", "facebook", "youtube")
CIERRE = "Ahora ya sabes que..."


def demo():
    return json.loads(DEMO.read_text(encoding="utf-8"))


def regs_semilla():
    return json.loads(SEMILLA_REG.read_text(encoding="utf-8"))["registros"]


_CACHE = {}


def plan_demo():
    """Plan de la demo (con certificado exacto) calculado una vez; se devuelve copia."""
    if "plan" not in _CACHE:
        _CACHE["plan"] = json.dumps(F.generar_plan(demo(), regs_semilla()), ensure_ascii=False, sort_keys=True)
    return json.loads(_CACHE["plan"])


def G(*medio, payoff="[payoff] Su piel hace de pulmón cuando falta aire.", primera="Respira por la piel y es un mamífero.", cierre=CIERRE):
    return [primera, *medio, payoff, cierre]


# ---------------------------------------------------------------- registros simulados para el engine
D0 = date(2026, 12, 1)


def R(vid, dia, red, v24, v72, visto=70, pct=30, visto72=None, pct72=None, slot="19:00"):
    return {"video_id": vid, "fecha": (D0 + timedelta(days=dia)).isoformat(), "slot": slot, "red": red,
            "mundo": "cuerpo-animal", "formato": "inside-out", "arco": "paradoja", "tipo_gancho": "anomalia",
            "protagonista": "animal", "duracion_s": 61, "etiqueta": "explorar", "serie": False,
            "evergreen_o_noticia": "evergreen", "motor_version": "pachopower", "tipo_publicacion": "feed",
            "metricas": {"24h": {"views": v24, "visto_deslizado_pct": visto, "pct_visto": pct},
                         "72h": {"views": v72, "visto_deslizado_pct": visto if visto72 is None else visto72,
                                 "pct_visto": pct if pct72 is None else pct72}}}


def historia(dias=10):
    return [R(f"h{i}", i, red, 500, 900) for i in range(dias) for red in REDES]


def candidatos_verificados(k):
    cs = []
    for i, c in enumerate(demo()["candidatos"]):
        c = dict(c)
        if i < k:
            c["fuente_primaria"] = {"referencia": f"ref-simulada-{i}", "tipo": "paper",
                                    "verificado_por": "fact-check (simulado en test)", "fecha_verificacion": "2026-12-19"}
        cs.append(F.validar_candidato(c))
    return cs


# ================================================================ 1. secuestro
def test_secuestro_frases_canonicas_fallan():
    frases = ["Esto sigue en la parte 2.", "En el próximo te digo cuál.", "Mañana te cuento el final.",
              "Sígueme para saber cómo termina.", "Continuará.", "No te lo voy a decir todavía.",
              "Te lo cuento después.", "La respuesta, en el siguiente video.", "Si llegamos a mil likes te cuento."]
    for f in frases:
        r = F.check_secuestro(G(f))
        assert r["resultado"] == "FAIL", (f, r)


def test_secuestro_resiste_variantes():
    variantes = ["PARTE DOS mañana.", "Párte 2.", "p a r t e 2", "Continuaraaa...", "c0ntinuará",
                 "¡¡Sígueme… para SABER!!", "соntinuará",           # o cirílicas
                 "conti\u200bnuará", "MAÑANA te lo CUENTO.", "¡Te lo cuento DESPUÉS!", "2ª parte",
                 "En el PRÓXIMO VÍDEO lo verás", "no te lo diré", "sigue-me para saber", "con-ti-nua-rá", "Te-lo-cuen-to ma-ña-na",
                 "Te lo explico en otro video.", "La segunda parte ya viene.",
                 "Nos vemos en el siguiente.", "Te espero en el próximo.", "Spoiler: lo sabrás en el episodio que viene.",
                 "Esto no termina aquí.", "Lo verás pronto.", "Mañana traigo la respuesta.", "Mañana: la respuesta.",
                 "t e  l o  c u e n t o  m a ñ a n a", "Sí-gue-me pa-ra sa-ber", "pártє 2", "Te lo cuento mañana 😉"]
    for v in variantes:
        r = F.check_secuestro(G(v))
        assert r["resultado"] == "FAIL", (v, r)


def test_secuestro_sin_falsos_positivos_en_texto_legitimo():
    limpio = G("Aparte, 2 corazones bombean solo a las branquias.",
               "En el próximo segundo su sangre cambia de color.",
               "A continuación, el tercero empuja al resto del cuerpo.",
               "Mañana tu corazón seguirá siendo uno solo.")
    r = F.check_secuestro(limpio)
    assert r["resultado"] == "PASS", r
    for t in ("Sigue para ver la luz.", "En el siguiente latido, la sangre vuelve.", "Lo verás en el corazón.",
              "Su corazón continúa rápido.", "La rata-topo vive bajo tierra.", "Hay 2.5 millones.",
              "Te lo cuento: su sangre es azul.", "Luego la respuesta inmune actúa.", "Nos vemos las caras con un pulpo.",
              "Después de congelarse, su corazón vuelve.", "Tiene 2 3 4 5 crías."):
        assert F.frases_secuestro(t) == [], (t, F.frases_secuestro(t))


def test_callback_al_futuro_detectado():
    prot = {1: ["rata topo"], 2: ["pulpo"], 3: ["ajolote"], 4: ["tardígrado"]}
    casos = [
        ({"lineas": G("Ya viste al ajolote rehacer una pata."), "callback_atras": {"episodio": 3, "texto": "Ya viste al ajolote rehacer una pata."}}, 2),
        (G("Como verás en el episodio 4, hay algo peor."), 3),
        (G("El tardígrado haría esto mejor."), 3),         # protagonista futuro nombrado
        (G("Y el siguiente animal lo hace al revés."), 3),
        (G("Más adelante en la serie conocerás otro."), 3),
    ]
    for guion, ep in casos:
        r = F.check_secuestro(guion, episodio=ep, publicados=set(range(1, ep)), protagonistas=prot)
        assert r["resultado"] == "FAIL" and any(f["regla"] == "callback_futuro" for f in r["fallos"]), (guion, r)


def test_callback_atras_reglas():
    prot = {1: ["rata topo"], 2: ["pulpo"], 3: ["ajolote"]}
    ok = {"lineas": G("[callback_atras] Ya viste a la rata topo saltarse la regla del aire.",
                      primera="Le cortan la pata y vuelve a crecer."),
          "callback_atras": {"episodio": 1, "texto": "Ya viste a la rata topo saltarse la regla del aire."}}
    assert F.check_secuestro(ok, episodio=3, publicados={1, 2}, protagonistas=prot)["resultado"] == "PASS"
    # en las primeras 4 palabras
    malo1 = {"lineas": ["[callback_atras] La rata topo respiraba por la piel.", "[payoff] x pata.", CIERRE],
             "callback_atras": {"episodio": 1, "texto": "La rata topo respiraba por la piel."}}
    r1 = F.check_secuestro(malo1, episodio=3, publicados={1, 2}, protagonistas=prot)
    assert any(f["regla"] == "callback_en_gancho" for f in r1["fallos"]), r1
    # como payoff
    malo2 = {"lineas": ["Le cortan la pata y…", "[payoff] Ya viste a la rata topo saltarse la regla.", CIERRE],
             "callback_atras": {"episodio": 1, "texto": "Ya viste a la rata topo saltarse la regla."}}
    assert any(f["regla"] == "callback_como_payoff" for f in F.check_secuestro(malo2, episodio=3, publicados={1, 2})["fallos"])
    # dos frases
    malo3 = {"lineas": G("[callback_atras] Ya viste a la rata topo. Respiraba por la piel.", primera="Le cortan la pata y…"),
             "callback_atras": {"episodio": 1, "texto": "Ya viste a la rata topo. Respiraba por la piel."}}
    assert any(f["regla"] == "callback_largo" for f in F.check_secuestro(malo3, episodio=3, publicados={1, 2})["fallos"])
    # episodio anterior pero NO publicado (p. ej. se cayó en fact-check)
    malo4 = {"lineas": G("[callback_atras] El pulpo ya te lo enseñó.", primera="Le cortan la pata y…"),
             "callback_atras": {"episodio": 2, "texto": "El pulpo ya te lo enseñó."}}
    assert any(f["regla"] == "callback_no_publicado" for f in F.check_secuestro(malo4, episodio=3, publicados={1})["fallos"])


def test_payoff_cierre_y_bucle():
    sin_payoff = ["Respira por la piel.", "Vive bajo tierra.", CIERRE]
    assert any(f["regla"] == "sin_payoff" for f in F.check_secuestro(sin_payoff)["fallos"])
    sin_cierre = G(cierre="Ahora ya lo sabes.")
    assert any(f["regla"] == "sin_cierre_bucle" for f in F.check_secuestro(sin_cierre)["fallos"])
    completo = G(cierre="Ahora ya sabes que respira por la piel.")
    assert any(f["regla"] == "bucle_roto" for f in F.check_secuestro(completo)["fallos"])
    pregunta = G(primera="¿Sabías que respira por la piel?")
    assert any(f["regla"] == "bucle_no_completa" for f in F.check_secuestro(pregunta)["fallos"])
    for c in ("AHORA YA SABES QUE…", "ahora ya sabes que", "Ahora, ya sabes que..."):
        assert F.check_secuestro(G(cierre=c))["resultado"] == "PASS", c
    assert F.check_secuestro("Respira por la piel.\n[payoff] La piel hace de pulmón.\nAhora ya sabes que...")["resultado"] == "PASS"


# ================================================================ 2. calendario 70/30
def test_techo_70_30_semanal():
    assert F.techo_semanal(3) == 6
    semana = [{"episodio": i, "fecha": (date(2026, 12, 21) + timedelta(days=i)).isoformat(), "slot": F.SLOTS[i % 3]} for i in range(7)]
    errs = F.check_calendario(semana)
    assert any("techo" in e for e in errs), errs
    # 4 nuestros + 3 de otra serie en la misma semana = 7 > 6
    nuestros = [{"episodio": i, "fecha": f"2026-12-{21 + 2 * i}", "slot": ("12:30", "19:00")[i % 2]} for i in range(4)]
    otros = [{"fecha": d, "slot": "16:30", "serie": "otra"} for d in ("2026-12-22", "2026-12-24", "2026-12-26")]
    assert any("techo" in e for e in F.check_calendario(nuestros, ocupados=otros))
    assert not any("techo" in e for e in F.check_calendario(nuestros))


def test_nunca_dos_episodios_el_mismo_dia():
    dos = [{"episodio": 2, "fecha": "2026-12-21", "slot": "12:30"}, {"episodio": 3, "fecha": "2026-12-21", "slot": "19:00"}]
    assert any("mismo día" in e for e in F.check_calendario(dos))
    otra = [{"fecha": "2026-12-23", "slot": "12:30", "serie": "otra"}]
    uno = [{"episodio": 2, "fecha": "2026-12-23", "slot": "19:00"}]
    assert any("mismo día" in e for e in F.check_calendario(uno, ocupados=otra))
    # el planificador esquiva los días ocupados por otra serie
    cal = F.planificar_calendario([2, 3, 4, 5], "2026-12-21", slot_previo="16:30", ocupados=[{"fecha": "2026-12-23", "slot": "12:30"}])
    assert cal["ok"] and "2026-12-23" not in {e["fecha"] for e in cal["entradas"]}, cal


def test_separacion_rotacion_y_trial():
    for gap in (1, 4):
        c = [{"episodio": 2, "fecha": "2026-12-21", "slot": "12:30"},
             {"episodio": 3, "fecha": (date(2026, 12, 21) + timedelta(days=gap)).isoformat(), "slot": "19:00"}]
        assert any("separación" in e for e in F.check_calendario(c)), gap
    mismo = [{"episodio": 2, "fecha": "2026-12-21", "slot": "19:00"}, {"episodio": 3, "fecha": "2026-12-23", "slot": "19:00"}]
    assert any("mismo slot" in e for e in F.check_calendario(mismo))
    cal = F.planificar_calendario([2, 3, 4, 5, 6, 7], "2026-12-21", slot_previo="16:30", protegidos=(4, 5, 7))
    assert cal["ok"] and cal["fallos"] == []
    ent = cal["entradas"]
    assert ent[0]["slot"] != "16:30"                                       # rota respecto a la semilla
    assert all(e["slot"] != "16:30" for e in ent if e["episodio"] in (4, 5, 7))
    assert not any(e["slot"] == "16:30" and e["dia"] == "dom" for e in ent)
    assert all((e["instagram"] == "trial") == (e["slot"] == "16:30") for e in ent)
    assert sum(e["slot"] == "16:30" for e in ent) <= 2


# ================================================================ 3. determinismo
def test_determinismo_bytes_y_orden_de_entrada():
    regs = regs_semilla()
    a = json.dumps(F.generar_plan(demo(), regs), ensure_ascii=False, sort_keys=True)
    b = json.dumps(F.generar_plan(demo(), regs), ensure_ascii=False, sort_keys=True)
    assert a == json.dumps(plan_demo(), ensure_ascii=False, sort_keys=True)
    assert a == b
    d = demo()
    random.Random(3).shuffle(d["candidatos"])
    c = json.dumps(F.generar_plan(d, regs), ensure_ascii=False, sort_keys=True)
    assert a == c, "el orden de los candidatos en la entrada no debe cambiar el plan"


def test_determinismo_cli_mismos_bytes():
    hashes = []
    with tempfile.TemporaryDirectory() as t:
        for i in range(2):
            out = Path(t) / str(i)
            subprocess.run([sys.executable, "-I", str(SERIES / "fabrica.py"), "plan", str(DEMO), "--registros", str(SEMILLA_REG),
                            "--hoy", "2026-12-18", "--salida-dir", str(out)], check=True, capture_output=True)
            hashes.append(tuple(hashlib.md5(p.read_bytes()).hexdigest() for p in sorted(out.iterdir())))
    assert hashes[0] == hashes[1] and len(hashes[0]) == 2


# ================================================================ 4. muerte / pausa
def M(ep, v, idx=1.0, roja=False):
    return {"episodio": ep, "veredicto": v, "indice": idx, "retencion_roja": roja}


def test_reglas_de_pausa():
    assert F.evaluar_salud([M(2, "debil"), M(3, "debil")], 3)["estado"] == "pausada"
    assert F.evaluar_salud([M(2, "debil"), M(3, "normal_o_sin_base"), M(4, "debil")], 4)["estado"] == "activa"
    assert F.evaluar_salud([M(2, "flop", 0.3, False)], 2)["estado"] == "activa"     # flop sin retención roja: solo
    assert F.evaluar_salud([M(2, "flop", 0.3, True)], 2)["estado"] == "pausada"
    assert F.evaluar_salud([M(2, "normal_o_sin_base", 1, True), M(3, "normal_o_sin_base", 1, False),
                            M(4, "normal_o_sin_base", 1, True)], 4)["estado"] == "pausada"   # roja 2 de 3
    assert F.evaluar_salud([M(2, "debil"), M(3, "flop", 0.3, False)], 3)["estado"] == "pausada"  # flop cuenta como ≥débil
    # Pablo reanuda: lo anterior no vuelve a pausar
    assert F.evaluar_salud([M(2, "debil"), M(3, "debil"), M(4, "normal_o_sin_base")], 4, reanudada_tras=3)["estado"] == "activa"


def test_caidas_ultimo_maximo_y_temporada_2():
    s = F.evaluar_salud([M(2, "normal_o_sin_base", 2.0), M(3, "normal_o_sin_base", 1.8),
                         M(4, "normal_o_sin_base", 1.5), M(5, "normal_o_sin_base", 1.1)], 5)
    assert s["estado"] == "ultimo_episodio_siguiente", s
    s2 = F.evaluar_salud([M(2, "normal_o_sin_base", 2.0), M(3, "normal_o_sin_base", 1.8), M(4, "normal_o_sin_base", 1.5)], 4)
    assert s2["estado"] == "activa"                                         # 2 caídas no bastan
    cortada = [M(2, "normal_o_sin_base", 2.0), M(3, "normal_o_sin_base", 1.8), M(4, "normal_o_sin_base", None),
               M(5, "normal_o_sin_base", 1.5), M(6, "normal_o_sin_base", 1.2)]
    assert F.evaluar_salud(cortada, 6)["estado"] == "activa"               # dato faltante corta la racha
    alta = [M(k, "normal_o_sin_base", v) for k, v in zip(range(1, 8), (1.4, 1.2, 1.5, 1.3, 1.6, 1.3, 1.35))]
    t = F.evaluar_salud(alta, 7)
    assert t["estado"] == "temporada_cerrada" and t["temporada_2"] is True and t["mediana_indice"] == 1.35
    baja = [M(k, "normal_o_sin_base", v) for k, v in zip(range(1, 8), (1.4, 1.2, 1.29, 1.3, 1.1, 1.29, 1.35))]
    assert F.evaluar_salud(baja, 7)["temporada_2"] is False


def test_muerte_con_veredicto_real_del_engine():
    regs = historia() + [R("ep2", 10, red, 100, 120, visto=40, pct=12) for red in REDES]
    m = F.medir_episodio(regs, "ep2")
    assert m["madura"] and m["veredicto"] == "flop" and m["retencion_roja"] is True, m
    assert F.evaluar_salud([dict(m, episodio=2)], 2)["estado"] == "pausada"
    assert F.medir_episodio(regs, "no-existe")["madura"] is False


# ================================================================ 5. nacimiento con el engine real
def test_nacimiento_simulado_nace():
    regs = historia() + [R("semilla", 10, red, 3000, 4000, visto=80, pct=45) for red in REDES]
    n = F.evaluar_nacimiento(regs, "semilla", candidatos_verificados(3))
    assert n["nace"] and n["estado"] == "nace" and n["via"] == "hit_confirmado_72h", n
    assert n["engine_hit_confirmado_72h"] is True and len(n["redes_hit_sostenido_72h"]) == 4


def test_nacimiento_bloqueado_por_candidatos_retencion_o_reversion():
    base = historia()
    hit = [R("semilla", 10, red, 3000, 4000, visto=80, pct=45) for red in REDES]
    n2 = F.evaluar_nacimiento(base + hit, "semilla", candidatos_verificados(2))
    assert not n2["nace"] and n2["estado"] == "candidata_en_observacion"
    # retención roja a 72 h (visto <50) en todas las redes
    rojo = [R("semilla", 10, red, 3000, 4000, visto=80, pct=45, visto72=40, pct72=12) for red in REDES]
    assert not F.evaluar_nacimiento(base + rojo, "semilla", candidatos_verificados(3))["nace"]
    # DEFECTO DEL ENGINE: hit en 2 redes a 24 h que se desinfla a 72 h; las otras 2 nunca fueron hit
    rev = [R("semilla", 10, "tiktok", 3000, 900, 80, 45, 70, 30), R("semilla", 10, "instagram", 3000, 900, 80, 45, 70, 30),
           R("semilla", 10, "facebook", 500, 900), R("semilla", 10, "youtube", 500, 900)]
    n3 = F.evaluar_nacimiento(base + rev, "semilla", candidatos_verificados(3))
    assert n3["engine_hit_confirmado_72h"] is True, "si esto falla, el defecto del engine se corrigió: revisar"
    assert not n3["nace"] and any("defecto engine" in x for x in n3["falta"]), n3


def test_nacimiento_demo_real_no_hoy_y_orden_pablo():
    cands = [F.validar_candidato(c) for c in demo()["candidatos"]]
    n = F.evaluar_nacimiento(regs_semilla(), "rata topo desnuda (semilla serie)", cands)
    assert n["estado"] == "candidata_en_observacion" and not n["nace"]
    assert set(n["n_base_por_red"].values()) == {0}
    assert any("72 h" in x for x in n["falta"]) and any("base insuficiente" in x for x in n["falta"])
    np_ = F.evaluar_nacimiento(regs_semilla(), "rata topo desnuda (semilla serie)", cands, orden_pablo=True)
    assert np_["nace"] and np_["estado"] == "nace_por_orden_pablo"


# ================================================================ 6. fuente primaria
def test_candidato_sin_fuente_no_entra_a_produccion():
    for f in (None, "", "PENDIENTE_VERIFICAR", "según paquete", {"referencia": "x"},
              {"referencia": "x", "tipo": "blog", "verificado_por": "a", "fecha_verificacion": "2026-12-19"}):
        c = dict(demo()["candidatos"][0], fuente_primaria=f)
        assert F.validar_candidato(c)["estado_fuente"] == "PENDIENTE_VERIFICAR", f
    plan = plan_demo()
    assert plan["resumen"]["episodios_producibles_hoy"] == []
    assert plan["resumen"]["episodios_pendientes_fact_check"] == [2, 3, 4, 5, 6, 7]
    assert all(h["fuente_primaria"] is None for h in plan["hojas"])
    # aunque Pablo ordene la serie, solo los verificados son producibles
    d = demo()
    d["candidatos"][0]["fuente_primaria"] = {"referencia": "r", "tipo": "paper", "verificado_por": "fc", "fecha_verificacion": "2026-12-19"}
    p2 = F.generar_plan(d, regs_semilla(), orden_pablo=True, certificar=False)
    prod = {h["id"] for h in p2["hojas"] if h["producible_tras_ok_pablo"]}
    assert prod <= {d["candidatos"][0]["id"]} and all(h["requiere_ok_pablo"] for h in p2["hojas"])
    # id duplicado: se excluye, nunca dos veces en el arco
    dd = demo()
    dd["candidatos"].append(dict(dd["candidatos"][1], intensidad_estimada=5))
    pd = F.generar_plan(dd, regs_semilla(), certificar=False)
    assert any("duplicado" in m for x in pd["excluidos"] for m in x["motivos"])
    ids = [e["id"] for e in pd["arco"]["episodios"]]
    assert len(ids) == len(set(ids))
    # fact-check fallido = fuera del arco
    d3 = demo()
    d3["candidatos"][2]["fact_check_fallido"] = True
    p3 = F.generar_plan(d3, regs_semilla(), certificar=False)
    assert d3["candidatos"][2]["id"] in {x["id"] for x in p3["excluidos"]}
    assert d3["candidatos"][2]["id"] not in {e["id"] for e in p3["arco"]["episodios"]}


# ================================================================ 7. Stick Story
def test_stick_story_sin_escala_cartografica_ni_corte_subterraneo():
    base = dict(demo()["candidatos"][0])
    solo_stick_planeta = dict(base, id="x", escala="planeta", estilos=["stick-story"])
    v = F.validar_candidato(solo_stick_planeta)
    assert not v["valido"] and any("Stick Story" in d for d in v["descartes"])
    sub = F.validar_candidato(dict(base, id="y", corte_subterraneo=True, estilos=["stick-story", "inside-out"]))
    assert sub["estilos_validos"] == ["inside-out"]
    mapa = F.validar_candidato(dict(base, id="z", tema_cartografico=True, estilos=["stick-story"]))
    assert not mapa["valido"]
    plan = plan_demo()
    assert not any(e["estilo"] == "stick-story" and e["escala"] == "planeta" for e in plan["arco"]["episodios"])
    arco = [dict(e) for e in plan["arco"]["episodios"]]
    j = next(i for i, e in enumerate(arco) if e["escala"] == "planeta")
    arco[j]["estilo"] = "stick-story"
    assert any("Stick Story" in e for e in F.verificar_arco(arco))
    # formato descartado por Pablo nunca entra
    assert "stickman" not in F.validar_candidato(dict(base, id="w", estilos=["stickman", "inside-out"]))["estilos_validos"]


# ================================================================ 8. arco y optimizador
def test_verificador_de_arco_caza_violaciones():
    plan = plan_demo()
    arco = plan["arco"]["episodios"]
    assert F.verificar_arco(arco) == [] and plan["arco"]["curva_cumple"]
    a = [dict(e) for e in arco]
    a[2].update({k: a[1][k] for k in ("escala", "estilo", "tipo_gancho", "familia_regla")})
    assert any("difieren en" in e for e in F.verificar_arco(a))
    b = [dict(e) for e in arco]
    for e in b[1:5]:
        e["tipo_gancho"] = "anomalia"
    assert any(e.startswith("tipo_gancho=anomalia aparece") for e in F.verificar_arco(b)), F.verificar_arco(b)
    c = [dict(e) for e in arco]
    c[1]["intensidad"], c[3]["intensidad"] = c[3]["intensidad"], c[1]["intensidad"]   # pico a ep2
    assert any("pico" in e for e in F.verificar_arco(c))
    d = [dict(e) for e in arco]
    d[-1]["intensidad"] = 1
    assert any("final débil" in e for e in F.verificar_arco(d))
    assert plan["arco"]["certificado_exacto"]["haz_alcanza_optimo"] is True
    ids = [e["id"] for e in arco]
    assert ids[0] == "rata-topo" and len(ids) == 7 and ids[3] == "tardigrado" or ids[4] == "tardigrado"


def test_haz_igual_a_exhaustivo_en_instancias_pequenas():
    cands = [F.validar_candidato(c) for c in demo()["candidatos"]]
    sem = F.validar_candidato(dict(demo()["semilla"], es_semilla=True))
    fijos = [dict(F._ep(sem, {"estilo": "inside-out", "tipo_gancho": "anomalia", "arco": "paradoja"}, 1), corte_subterraneo=True)]
    rng = random.Random(11)
    for _ in range(6):
        pool = rng.sample(cands, 4)
        ex = F.optimizar_arco(fijos, pool, 5, "inside-out", "t", ancho=None)
        hz = F.optimizar_arco(fijos, pool, 5, "inside-out", "t", ancho=F.ANCHO_HAZ)
        bb = F.optimo_exacto(fijos, pool, 5, "inside-out")
        assert ex["puntaje"] == hz["puntaje"] and (bb["puntaje"] is None or abs(bb["puntaje"] - ex["puntaje"]) < 1e-9), (ex["puntaje"], hz["puntaje"], bb["puntaje"])
        if ex["secuencia"]:
            assert F.verificar_arco(ex["secuencia"]) == []


# ================================================================ 9. anti-plantilla
def test_anti_plantilla():
    eps = [{"episodio": 1, "gancho": "Respira por la piel y es un mamífero"},
           {"episodio": 2, "gancho": "Respira por la piel pero es un pez"}]
    assert F.check_anti_plantilla(eps)["veredicto"] == "FAIL"                 # 4 primeras iguales
    pref = [{"episodio": i, "gancho": f"Este animal {w} algo"} for i, w in enumerate(("rompe", "salta", "vuela"), 1)]
    r = F.check_anti_plantilla(pref)
    assert any("prefijo" in x for x in r["fallos"])
    assert not any("prefijo" in x for x in F.check_anti_plantilla(pref[:2])["fallos"])
    largo = ("El pulpo tiene tres corazones que bombean sangre por branquias frías y lentas cuando nada "
             "y uno de ellos se detiene mientras nada porque el esfuerzo cuesta caro al cuerpo entero "
             "por eso prefiere arrastrarse por el fondo antes que nadar largas distancias en mar abierto "
             "su sangre usa cobre en vez de hierro y por eso se ve azul cuando sale del cuerpo")

    def guion(texto):
        return {"lineas": ["Tres corazones laten.", "[payoff] " + texto, CIERRE]}

    def tocar(k):                       # k palabras alteradas, repartidas
        p = largo.split()
        for i in range(k):
            p[(i * len(p)) // k + 2] += "x"
        return " ".join(p)
    g1 = guion(largo)
    assert F.similitud_guiones(g1, guion(largo)) == 1.0
    veto = guion(tocar(2))                                   # ≈0,83
    alerta = guion(tocar(3))                                 # ≈0,76
    libre = guion(tocar(5))                                  # ≈0,63
    assert F.similitud_guiones(g1, veto) >= F.SIM_VETO
    assert F.SIM_ALERTA <= F.similitud_guiones(g1, alerta) < F.SIM_VETO
    assert F.similitud_guiones(g1, libre) < F.SIM_ALERTA
    gan = [{"episodio": 1, "gancho": "Tres corazones y sangre"}, {"episodio": 2, "gancho": "Le cortan la pata"}]
    assert F.check_anti_plantilla([dict(gan[0], guion=g1), dict(gan[1], guion=veto)])["veredicto"] == "FAIL"
    assert F.check_anti_plantilla([dict(gan[0], guion=g1), dict(gan[1], guion=alerta)])["veredicto"] == "REVIEW"
    assert F.check_anti_plantilla([dict(gan[0], guion=g1), dict(gan[1], guion=libre)])["veredicto"] == "PASS"
    # el cierre obligatorio (firma) no infla la similitud
    assert F.similitud_guiones(["a b c d", CIERRE], ["e f g h", CIERRE]) == 0.0
    sub = [{"episodio": 1, "gancho": "a b c d", "estilo_subtitulo": "pop"}, {"episodio": 2, "gancho": "e f g h", "estilo_subtitulo": "pop"}]
    assert F.check_anti_plantilla(sub)["veredicto"] == "FAIL"


def test_hojas_rotan_lo_que_rota_y_fijan_la_firma():
    plan = plan_demo()
    hojas = plan["hojas"]
    for a, b in zip(hojas, hojas[1:]):
        assert a["rota"]["estilo_subtitulo"] != b["rota"]["estilo_subtitulo"]
        assert a["rota"]["hold_visual"] != b["rota"]["hold_visual"]
        assert a["fijos"] == b["fijos"]
    assert plan["anti_plantilla"]["veredicto"] in ("PASS", "REVIEW") and not plan["anti_plantilla"]["fallos"]
    for h in hojas[1:]:
        assert h["check_secuestro_esqueleto"] == "PASS", (h["episodio"], h["check_secuestro_fallos"])
        if h["callback_atras"]:
            assert h["callback_atras"]["cita_episodio"] < h["episodio"]
        if h["enlace_siguiente"]:
            assert "FUERA del guion" in h["enlace_siguiente"]["donde"]
    cbs = [h for h in hojas if h["callback_atras"]]
    assert 0 < len(cbs) < len(hojas) - 1, "callback opcional: ni ninguno ni en todos"


def test_ficha_y_ganchos():
    assert F.check_ficha(demo()["ficha"]) == []
    for p in ("Un animal nuevo cada día que rompe una regla.", "Episodios diarios de animales raros.",
              "Todos los lunes, un animal que rompe una regla.", "Animales raros. Y más."):
        f = dict(demo()["ficha"], promesa=p)
        assert F.check_ficha(f), p
    c = dict(demo()["candidatos"][0], ganchos={"anomalia": "Parte 1: el pulpo y su sangre…", "contraste": "Su sangre no es roja…"})
    v = F.validar_candidato(c)
    assert "anomalia" not in v["ganchos_validos"] and "contraste" in v["ganchos_validos"]
    c2 = dict(demo()["candidatos"][0], ganchos={"anomalia": "¿Sabías que el pulpo…"})
    assert not F.validar_candidato(c2)["valido"]


def test_demo_completa_coherente():
    plan = plan_demo()
    assert plan["nacimiento"]["nace"] is False and plan["calendario"]["estado"] == "HIPOTETICO_no_programar"
    assert plan["calendario"]["fallos"] == [] and plan["ficha_errores"] == []
    assert plan["arco"]["n"] == 7 and len(plan["reserva"]) == 1
    assert plan["disparadores"] and "orden_pablo" in plan["disparadores"][0]
    sem = plan["hojas"][0]
    assert sem["estado"] == "publicado" and sem["producible_tras_ok_pablo"] is False
    # la serie nunca supera 30% semanal con 3 videos/día
    assert all(v <= 6 for v in plan["calendario"]["mezcla_engine"]["episodios_por_semana"].values())


if __name__ == "__main__":
    import traceback
    tests = [v for k, v in sorted(globals().items()) if k.startswith("test_")]
    fallos = 0
    for t in tests:
        try:
            t()
            print("PASS", t.__name__)
        except Exception:
            fallos += 1
            print("FAIL", t.__name__)
            traceback.print_exc()
    print(f"{len(tests) - fallos}/{len(tests)} PASS")
    sys.exit(1 if fallos else 0)
