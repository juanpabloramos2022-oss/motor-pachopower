"""Tests adversariales del guionista que aprende de retención (Frente 3).
Correr: python3 -I guionista/tests/test_guionista.py   o   python3 -m pytest guionista/tests"""
import copy
import json
import math
import random
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
G = HERE.parent
sys.dont_write_bytecode = True
for _p in (str(G), str(G.parent / "afinamiento")):
    if _p not in sys.path:
        sys.path.insert(0, _p)
import engine  # noqa: E402
import rasgos as R  # noqa: E402
import curva as C  # noqa: E402
import aprende as A  # noqa: E402
import experimentos as X  # noqa: E402
import linter_guion as L  # noqa: E402
import simulacion as S  # noqa: E402

PILOTO = json.loads((G / "dia1" / "piloto-corazon.script.json").read_text(encoding="utf-8"))
LEW = json.loads((G / "dia1" / "lewisuchus.script.json").read_text(encoding="utf-8"))

def _linea(t, **kw):
    return dict({"text": t, "tts": t, "caps": t.upper()}, **kw)

def REG(vid, fecha, red="youtube", slot="19:00", pct=30.0, fuente="curva_studio", tipo="feed", mundo="animales", **kw):
    r = {"video_id": vid, "fecha": fecha, "slot": slot, "red": red, "mundo": mundo, "formato": "stick-story",
         "arco": "paradoja", "tipo_gancho": "anomalia", "protagonista": "animal", "duracion_s": 61,
         "etiqueta": "explorar", "serie": False, "evergreen_o_noticia": "evergreen", "motor_version": "pachopower",
         "tipo_publicacion": tipo, "metricas": {"24h": {"pct_visto": pct, "edad_h": 24.0, "fuente": fuente}}}
    r.update(kw)
    return r

def _temporada_diseno(n, efecto, semilla):
    rng = random.Random(semilla)
    return S.generar(rng, S.plan_diseno(rng, n), "micro_payoff_temprano" if efecto else None, efecto)

# ------------------------------------------------------------------ rasgos
def test_determinismo_rasgos_mismos_bytes():
    a = json.dumps(R.extraer(copy.deepcopy(PILOTO), duracion_s=60.71), ensure_ascii=False, sort_keys=True)
    b = json.dumps(R.extraer(copy.deepcopy(PILOTO), duracion_s=60.71), ensure_ascii=False, sort_keys=True)
    assert a == b

def test_tiempos_estimados_marcados_y_lines_json_manda():
    est = R.extraer(PILOTO)
    assert est["meta"]["estimado"] is True
    lj = {"duration": 60.0, "lines": [{"i": i, "text": l["text"], "start": 1.0 + 3 * i, "end": 3.5 + 3 * i}
                                      for i, l in enumerate(PILOTO["lines"])]}
    real = R.extraer(PILOTO, lines_json=lj)
    assert real["meta"]["estimado"] is False and real["lineas"][4]["inicio_s"] == 13.0
    corto = dict(lj, lines=lj["lines"][:-1])          # lines.json que no cuadra: se declara y se estima
    r2 = R.extraer(PILOTO, lines_json=corto)
    assert r2["meta"]["estimado"] is True and r2["meta"]["advertencias"]

def test_nombres_iguales_a_engine_y_registro_valido():
    res = R.extraer(LEW, duracion_s=60.97)
    campos = R.para_registro(res)
    faltan = [k for k in engine.DIALOGUE_FEATURES if k not in campos]
    assert not faltan, faltan
    rec = REG("x", "2026-12-20")
    fusion = dict(rec, **R.para_registro(res, rec))
    assert engine.validate_record(fusion) == engine.validate_record(rec)
    assert "tipo_gancho_auto" not in R.para_registro(res, rec)     # coincide con la etiqueta manual
    rec2 = dict(rec, tipo_gancho="pregunta")
    assert R.para_registro(res, rec2)["tipo_gancho_auto"] == "anomalia"   # no pisa la etiqueta humana

def test_faltante_es_none_nunca_cero():
    s = {"lines": [_linea("Un perro camina por la calle tranquila."), _linea("Mira el cielo de la tarde azul."),
                   _linea("Luego vuelve despacio a su casa."), _linea("ahora ya sabes que...")]}
    r = R.extraer(s)["rasgos"]
    assert r["primer_payoff_s"] is None and r["payoff_pct"] is None and r["max_hueco_sin_payoff_s"] is None
    assert r["verbo_fisico_pct"] is None and r["frase_citable"] is None
    # aprende: None = sin dato, 0 = sospechoso; nunca un ln(0)
    regs = [REG(f"h{i}", f"2026-12-{10 + i:02d}") for i in range(8)]
    regs += [REG("nulo", "2026-12-19", pct=None), REG("cero", "2026-12-19", pct=0)]
    res = A.resultados_por_video(regs)
    assert "nulo|youtube" in res["excluidos"]["sin_dato"] and "cero|youtube" in res["excluidos"]["cero_sospechoso"]
    assert "nulo" not in res["videos"] and "cero" not in res["videos"]

def test_roles_declarados_mandan_inferidos_marcados():
    res = R.extraer(LEW, duracion_s=60.97)
    por = {d["i"] + 1: d for d in res["lineas"]}
    assert por[9]["rol"] == "regancho" and por[9]["inferido"] is False
    assert por[17]["rol"] == "payoff" and por[17]["inferido"] is False
    assert por[1]["rol"] == "gancho" and por[1]["inferido"] is True
    assert por[6]["rol"] == "contexto"            # «hace 236 millones de años» = fecha, no payoff
    try:
        R.extraer({"lines": [_linea("Hola mundo raro aquí.", rol="climax")]})
        raise AssertionError("rol desconocido debió fallar")
    except ValueError:
        pass

def test_tipo_gancho_clasificado():
    casos = {"¿Por qué el mar es salado de verdad?": "pregunta",
             "POV: eres un pulpo con tres corazones.": "pov",
             "Tiburón contra orca: gana quien menos esperas.": "versus",
             "Respira por la piel, pero sigue siendo mamífero.": "contradiccion",
             "Late unas 100.000 veces diarias tu corazón.": "cifra",
             "Este pez nunca duerme en toda su vida.": "anomalia",
             "El abuelo de Juan cocina muy bien.": "otro"}
    for txt, tipo in casos.items():
        pos, _ = R._pos_anomalia({}, txt)
        assert R.clasificar_gancho(txt, pos) == tipo, (txt, R.clasificar_gancho(txt, pos))

def test_bucle_v2_ok_v1_y_pregunta_fallan():
    assert R.evaluar_bucle(LEW["lines"])[0] is True
    v1 = LEW["lines"][:-1] + [_linea("ahora ya lo sabes."), _linea("Y medía solo un metro...")]
    assert R.evaluar_bucle(v1)[0] is False
    preg = [_linea("¿Por qué el mar es salado?")] + LEW["lines"][1:]
    assert R.evaluar_bucle(preg)[0] is False

# ------------------------------------------------------------------ curva
def _lineas_fijas(n=10, d=3.0):
    return [{"i": i, "rol": "gancho" if i == 0 else "contexto", "texto": f"f{i}", "inicio_s": d * i, "fin_s": d * i + 2.8}
            for i in range(n)]

def test_curva_riesgo_exacto_y_frase_de_fuga():
    ls = _lineas_fijas()
    curva = [100 * math.exp(-0.02 * t) for t in range(31)]
    pf = C.por_frase(ls, curva, duracion_s=30)
    assert all(abs(f["riesgo_s"] - 0.02) < 1e-4 for f in pf["frases"]) and pf["frases_fuga"] == []
    curva2 = [v * (0.6 if t >= 13 else 1.0) for t, v in enumerate(curva)]   # caída brusca en la frase 5 (12-15 s)
    pf2 = C.por_frase(ls, curva2, duracion_s=30)
    assert pf2["frases_fuga"] == [5], pf2["frases_fuga"]

def test_proxy_nunca_fabrica_curva():
    ls = _lineas_fijas()
    z = C.zona_proxy(ls, pct_visto=40.0, duracion_s=30, edad_h=9.1)
    assert z["curva"] is None and z["riesgo_por_frase"] is None and z["frase"] == 5 and z["lectura_24h"] is False
    assert "no prueba" in z["honestidad"]
    assert C.zona_proxy(ls, pct_visto=130.0, duracion_s=30)["frase"] is None
    assert C.zona_proxy(ls)["segundo_proxy"] is None
    out = C.analizar(ls, proxy={"pct_visto": 40.0})
    assert out["curva"] is None
    for malo in ([100, -1], [100, float("nan")], [100], "100,90"):
        try:
            C.validar_curva(malo)
            raise AssertionError(f"curva inválida aceptada: {malo!r}")
        except ValueError:
            pass

def test_curva_agrega_por_video_no_por_red():
    ls = _lineas_fijas()
    curva = [100 * math.exp(-0.02 * t) for t in range(31)]
    pf = C.por_frase(ls, curva, duracion_s=30)
    ag = C.agregar_por_rol([{"video_id": "A", "red": r, "por_frase": pf} for r in ("tiktok", "instagram", "facebook", "youtube")])
    assert ag["n_videos"] == 1 and ag["por_rol"]["contexto"]["n_videos"] == 1

# ------------------------------------------------------------------ aprende
def test_unidad_video_4_redes_no_son_4_observaciones():
    regs, ras = [], {}
    for d in range(8):                                   # historia para base
        for red in ("youtube", "instagram", "tiktok", "facebook"):
            regs.append(REG(f"h{d}", f"2026-12-{7 + d:02d}", red=red, pct=30))
    for i, (vid, tiene) in enumerate((("A", True), ("B", True), ("c1", False), ("c2", False), ("c3", False))):
        for red in ("youtube", "instagram", "tiktok", "facebook"):
            regs.append(REG(vid, "2026-12-16", red=red, pct=60 if tiene else 30 + i))
        ras[vid] = {"primer_payoff_s": 10.0 if tiene else 25.0}
    ev = A.evaluar(regs, ras, ["micro_payoff_temprano"])
    f = ev["rasgos"]["micro_payoff_temprano"]
    assert len(f["evidencia"]) == 8 and f["n"] == 2 and f["ganados"] == 2     # 8 publicaciones, 2 videos
    assert f["estado"] == "senal_debil" and f["veredicto_motor"]["estado"] is None
    assert engine.rule_transition({"estado": "probando"}, f["evidencia"])[0] != "vigente"

def test_proxy_solo_no_promueve_curva_si_integracion_engine():
    regs, ras = _temporada_diseno(30, 0.8, 4242)
    f = A.evaluar(regs, ras, ["micro_payoff_temprano"], mirada={"k": 1, "de": 1})["rasgos"]["micro_payoff_temprano"]
    assert f["estado"] == "candidata", f["motivo"]
    assert f["veredicto_motor"]["estado"] == "vigente"                       # lo decide engine.rule_transition
    assert engine.rule_transition({"estado": "probando"}, f["evidencia_para_motor"])[0] == "vigente"
    assert all(set(e) == {"aplicada", "gano", "red", "video_id", "fecha"} for e in f["evidencia_para_motor"])
    mixto = copy.deepcopy(regs)                                         # 5 tratados sin YouTube: solo proxy
    sin_yt = sorted(v for v, x in ras.items() if x["primer_payoff_s"] == 10.0)[:5]
    for r in mixto:
        if r["video_id"] in sin_yt and r["red"] == "youtube":
            r["metricas"]["24h"]["pct_visto"] = None
    h = A.evaluar(mixto, ras, ["micro_payoff_temprano"], mirada={"k": 1, "de": 1})["rasgos"]["micro_payoff_temprano"]
    assert {e["video_id"] for e in h["evidencia"]} & set(sin_yt)          # cuentan para la señal...
    assert not {e["video_id"] for e in h["evidencia_para_motor"]} & set(sin_yt)   # ...pero no van al motor
    proxy = copy.deepcopy(regs)
    for r in proxy:
        r["metricas"]["24h"]["fuente"] = "proxy_avg_watch"
    g = A.evaluar(proxy, ras, ["micro_payoff_temprano"], mirada={"k": 1, "de": 1})["rasgos"]["micro_payoff_temprano"]
    assert g["solo_proxy"] and g["estado"] == "probando" and g["evidencia_para_motor"] == []
    assert g["veredicto_motor"]["estado"] is None

def test_trial_no_se_mezcla_con_feed():
    regs, ras = _temporada_diseno(12, 0.0, 77)
    base = A.resultados_por_video(regs)
    assert all("|instagram" in k for k in base["excluidos"]["trial"]) and base["excluidos"]["trial"]
    trucado = copy.deepcopy(regs)
    for r in trucado:
        if r["tipo_publicacion"] == "trial":
            r["metricas"]["24h"]["pct_visto"] = 99.0                          # Trial enorme
    otro = A.resultados_por_video(trucado)
    assert json.dumps(base["videos"], sort_keys=True) == json.dumps(otro["videos"], sort_keys=True)
    ev = A.evaluar(trucado, ras, ["micro_payoff_temprano"])["rasgos"]["micro_payoff_temprano"]["evidencia"]
    trial_ids = {(r["video_id"], r["red"]) for r in regs if r["tipo_publicacion"] == "trial"}
    assert not any((e["video_id"], e["red"]) in trial_ids for e in ev)

def test_resultado_no_mira_al_futuro():
    regs, _ = _temporada_diseno(12, 0.0, 5)
    antes = A.resultados_por_video(regs)["videos"]
    vids = sorted(antes, key=lambda v: antes[v]["fecha"])
    primero, corte = vids[0], antes[vids[0]]["fecha"]
    fut = copy.deepcopy(regs)
    for r in fut:
        if r["fecha"] > corte:
            r["metricas"]["24h"]["pct_visto"] = 95.0
    despues = A.resultados_por_video(fut)["videos"]
    assert antes[primero]["redes"] == despues[primero]["redes"]

def test_base_rapida_igual_a_engine():
    for semilla in (1, 2, 3):
        regs, _ = _temporada_diseno(10, 0.15, semilla)
        regs[5]["metricas"]["24h"]["pct_visto"] = None                     # hueco: no entra a la base
        con = [r for r in regs if (engine._m(r).get("pct_visto") or 0) > 0]
        bf = S.base_rapida_factory()
        for r in regs:
            a, b = engine.base_para(r, con), bf(r, con)
            assert (a["n"], a.get("pct_visto"), a["nivel_base"]) == (b["n"], b.get("pct_visto"), b["nivel_base"])

def test_holm_y_posterior_beta():
    h = A.holm({"a": 0.01, "b": 0.04, "c": 0.03})
    assert (round(h["a"], 6), round(h["c"], 6), round(h["b"], 6)) == (0.03, 0.06, 0.06)
    for k, n in ((0, 0), (3, 4), (7, 8), (2, 10)):
        a, b = A.PRIOR_A + k, A.PRIOR_B + n - k
        N = 4000
        f = lambda x: x ** (a - 1) * (1 - x) ** (b - 1)
        tot = sum(f((i + 0.5) / N) for i in range(N)) / N
        sup = sum(f(0.5 + (i + 0.5) / (2 * N)) for i in range(N)) / (2 * N)
        assert abs(A.posterior_mayor_05(k, n) - sup / tot) < 1e-4

def test_confusion_bloquea_candidata():
    regs, ras = _temporada_diseno(30, 0.8, 4242)
    res = A.resultados_por_video(regs)
    for v, d in res["videos"].items():                                  # el rasgo = mundo «m0»
        d["contexto"]["mundo"] = "m0" if (ras.get(v) or {}).get("primer_payoff_s") == 10.0 else "m1"
    f = A.evaluar(regs, ras, ["micro_payoff_temprano"], resultados=res, mirada={"k": 1, "de": 1})["rasgos"]["micro_payoff_temprano"]
    assert any(a["campo"] == "mundo" for a in f["alerta_confusion"])
    assert f["estado"] == "probando" and "confusion" in f["motivo"]

def test_monitoreo_sin_mirada_nunca_promueve():
    regs, ras = _temporada_diseno(30, 0.8, 4242)                     # efecto enorme y con curva
    f = A.evaluar(regs, ras, ["micro_payoff_temprano"])["rasgos"]["micro_payoff_temprano"]
    assert f["estado"] == "probando" and "monitoreo" in f["motivo"] and f["evidencia_para_motor"] == []
    try:
        A.evaluar(regs, ras, ["micro_payoff_temprano"], mirada={"k": 3, "de": 2})
        raise AssertionError("mirada imposible aceptada")
    except ValueError:
        pass

def test_vigente_por_pablo_fuera_del_ciclo():
    regs, ras = _temporada_diseno(30, 0.8, 4242)
    reglas = [{"id": "micro-payoff-antes-15s", "estado": "vigente_por_pablo"}]
    f = A.evaluar(regs, ras, ["micro_payoff_temprano"], reglas=reglas)["rasgos"]["micro_payoff_temprano"]
    assert f["veredicto_motor"]["estado"] == "vigente_por_pablo"

def test_nula_sin_promocion_falsa_recalculada():
    r = S.nula_observacional(120, semilla=31337, motor_solo=False)
    assert r["fp_familiar_holm"]["tasa"] <= 0.10, r
    assert r["fp_por_rasgo"]["tasa"] <= 0.10, r

def test_resultados_simulacion_guardados_y_reproducibles():
    p = G / "resultados-simulacion.json"
    sim = json.loads(p.read_text(encoding="utf-8"))
    nula = sim["nula_observacional"]
    assert nula["temporadas"] >= 2000 and nula["videos"] == 30 and nula["rasgos"] == 10
    assert nula["fp_por_rasgo"]["tasa"] <= 0.10 and nula["fp_familiar_holm"]["tasa"] <= 0.10
    assert nula["fp_familiar_motor_solo_sin_holm"]["tasa"] > nula["fp_familiar_holm"]["tasa"]
    por_n = sim["potencia_diseno"]["por_n"]
    for n in ("8", "12", "20", "30"):
        assert por_n[n]["fp_nula"]["tasa"] <= 0.10, (n, por_n[n])
    pots = [por_n[n]["potencia"]["tasa"] for n in ("8", "12", "20", "30")]
    assert pots[-1] >= pots[0]
    assert sim["verificacion_rapida"] == json.loads(json.dumps(S.verificacion_rapida()))

# ------------------------------------------------------------------ linter
def _cli_linter(script):
    with tempfile.TemporaryDirectory(dir=HERE) as d:
        f = Path(d) / "script.json"
        f.write_text(script if isinstance(script, str) else json.dumps(script, ensure_ascii=False), encoding="utf-8")
        r = subprocess.run([sys.executable, "-I", "-B", str(G / "linter_guion.py"), str(f), "--json"],
                           capture_output=True, text=True)
    return r.returncode, (json.loads(r.stdout) if r.stdout.strip() else None)

def test_linter_reglas_de_pablo_son_fail():
    base = copy.deepcopy(LEW)
    casos = []
    s = copy.deepcopy(base); s["lines"][1] = _linea("¿Sabías que su sombra era de gigante?"); casos.append((s, "L02"))
    s = copy.deepcopy(base); s["lines"][3] = _linea("Pero el fósil cabía junto a una regla común de madera muy vieja."); casos.append((s, "L03"))
    s = copy.deepcopy(base); s["lines"] = s["lines"][:-1] + [_linea("ahora ya lo sabes.")]; casos.append((s, "L04"))
    s = copy.deepcopy(base); s["lines"][0] = _linea("Hace mucho tiempo en Argentina vivió un animal pequeño."); casos.append((s, "L01"))
    s = copy.deepcopy(base); s["lines"][5] = _linea("El secreto oculto de su cabeza."); casos.append((s, "L02"))
    for s, regla in casos:
        code, out = _cli_linter(s)
        assert code == 1 and regla in [f["id"] for f in out["fallos"]], (regla, code, out and out["fallos"])

def test_linter_hipotesis_solo_alerta_y_entrada_ilegible():
    code, out = _cli_linter(LEW)                 # payoff tardío real: alerta, no bloquea
    assert code == 0 and out["resultado"] == "PASS"
    ids = [a["id"] for a in out["alertas"]]
    assert "A01" in ids and "A02" in ids and all(a["id"].startswith(("A", "L03")) for a in out["alertas"])
    code, out = _cli_linter("{no es json")
    assert code == 2

# ------------------------------------------------------------------ experimentos
def test_experimento_una_variable_cuadrado_latino_y_cuota():
    sim = json.loads((G / "resultados-simulacion.json").read_text(encoding="utf-8"))
    e = X.disenar("micro_payoff_temprano", "micro-payoff <15 s retiene más", "candidata + vigente por engine",
                  "2026-12-21", sim=sim)
    assert e["variables"] == ["micro_payoff_temprano"] and e["n_min"] >= engine.UMBRALES["regla_min_videos"]
    assert e["n_min"] == X.n_min_desde_simulacion(sim)["n_min"] or X.n_min_desde_simulacion(sim)["n_min"] is None
    assert "primer_payoff_s" not in e["constantes"] and e["constantes"]["bucle_ok"] is True
    plan = X.planificar([e])
    exps = [a for a in plan["asignacion"] if a["brazo"] == "experimental"]
    assert len(exps) == e["n_min"]
    for i in range(0, len(exps) - 2, 3):
        assert {a["slot"] for a in exps[i:i + 3]} == set(X.SLOTS)        # cada bloque de 3 días cubre los 3 slots
    dias = {}
    for a in exps:
        dias[a["fecha"]] = dias.get(a["fecha"], 0) + 1
    assert max(dias.values()) == 1
    rec = REG("x", "2026-12-21", experimento=X.experimento_para_registro(e, "experimental"))
    assert not [m for m in engine.validate_record(rec) if "experimento" in m]
    try:
        X.disenar(["a", "b"], "h", "v", "2026-12-21", sim=sim)
        raise AssertionError("2 variables aceptadas")
    except ValueError:
        pass

def test_dos_experimentos_nunca_en_el_mismo_video():
    sim = json.loads((G / "resultados-simulacion.json").read_text(encoding="utf-8"))
    e1 = X.disenar("micro_payoff_temprano", "h1", "v1", "2026-12-21", sim=sim, n_objetivo=9)
    e2 = X.disenar("regancho_15_25", "h2", "v2", "2026-12-21", sim=sim, n_objetivo=9, semilla=3)
    plan = X.planificar([e1, e2], max_por_dia=2)
    vistos = {}
    for a in plan["asignacion"]:
        if a["brazo"] == "experimental":
            assert (a["fecha"], a["slot"]) not in vistos
            vistos[(a["fecha"], a["slot"])] = a["experimento"]
    semanas = {}
    for (f, _), _e in vistos.items():
        k = tuple(__import__("datetime").date.fromisoformat(f).isocalendar()[:2])
        semanas[k] = semanas.get(k, 0) + 1
    assert max(semanas.values()) <= engine.MIX["aprendizaje"]["explorar"]
    ck = X.checklist([e1, e2], plan, plan["asignacion"][0]["fecha"])
    assert ck["items"] and any("16:30" in it["slot"] for it in ck["items"])

# ------------------------------------------------------------------ demo día 1
def test_demo_dia1_honesta_y_determinista():
    import demo_dia1
    out = json.dumps(demo_dia1.construir(), ensure_ascii=False, indent=1, default=list) + "\n"
    assert out == (G / "demo-dia1.json").read_text(encoding="utf-8")
    d = json.loads(out)
    assert d["veredicto"].startswith("n insuficiente, nada se promueve")
    assert all(f["estado"] == "sin_datos" for f in d["aprende"]["rasgos"].values())
    assert all(v[0] != "vigente" for v in d["motor_reglas_en_prueba"].values())
    assert all(g.get("curva_por_segundo") is None for g in d["guiones"].values())
    assert all(g["linter_con_bucle_v1"]["resultado"] == "FAIL" for k, g in d["guiones"].items() if g["linter_con_bucle_v1"])

if __name__ == "__main__":
    import traceback
    tests = [v for k, v in sorted(globals().items()) if k.startswith("test_")]
    fallos = 0
    for t in tests:
        try:
            t(); print("PASS", t.__name__)
        except Exception:
            fallos += 1; print("FAIL", t.__name__); traceback.print_exc()
    print(f"{len(tests) - fallos}/{len(tests)} PASS")
    sys.exit(1 if fallos else 0)
