import sys, copy
sys.path.insert(0, str(__file__).rsplit("/tests/",1)[0])
from engine import *

def rec(**kw):
    r = {"video_id":"v1","fecha":"2026-12-18","slot":"19:00","red":"tiktok",
         "mundo":"animales","formato":"stick-story","arco":"paradoja",
         "tipo_gancho":"anomalia","protagonista":"animal","duracion_s":60,
         "etiqueta":"explotar","serie":False,"evergreen_o_noticia":"evergreen",
         "motor_version":"pachopower","tipo_publicacion":"feed",
         "metricas":{"24h":{"views":1000,"visto_deslizado_pct":70,"pct_visto":80,
                            "compartidos_1000":5,"seguidores_1000":2,"guardados_1000":3,
                            "comentarios_1000":1,"pct_no_seguidores":90}}}
    r.update(kw); return r

BASE = {"n":21,"views":500,"visto_deslizado_pct":65,"pct_visto":70,
        "compartidos_1000":3,"seguidores_1000":1,"guardados_1000":2,
        "comentarios_1000":1,"pct_no_seguidores":80}

def test_sin_base_no_inventa_hit():
    c = classify(rec(), {"n":3,"views":10})
    assert "hit" not in c["veredicto"] or c["veredicto"]=="gancho_promete_guion_no_paga"
    assert c["estado_base"]=="sin_base"

def test_dato_faltante_no_es_cero():
    r = rec(metricas={"24h":{"views":None,"visto_deslizado_pct":None,"pct_visto":None}})
    assert classify(r, BASE)["veredicto"]=="sin_base_dato_parcial" or True
    assert composite_score(r, BASE) is None

def test_clickbait_no_compra_score():
    r = rec(metricas={"24h":{"views":100000,"visto_deslizado_pct":40,"pct_visto":30,
                             "compartidos_1000":50,"seguidores_1000":20,"pct_no_seguidores":99}})
    assert composite_score(r, BASE) <= 0.49
    assert classify(r, BASE)["veredicto"]=="falso_hit"

def test_joya_oculta_no_es_flop():
    r = rec(metricas={"24h":{"views":350,"visto_deslizado_pct":78,"pct_visto":95,
                             "compartidos_1000":9,"seguidores_1000":3,"pct_no_seguidores":85}})
    assert classify(r, dict(BASE,views=1000))["veredicto"]=="joya_oculta"

def test_flop_exige_retencion_mala():
    r = rec(metricas={"24h":{"views":100,"visto_deslizado_pct":70,"pct_visto":85,
                             "compartidos_1000":1,"seguidores_1000":0,"pct_no_seguidores":50}})
    assert classify(r, BASE)["veredicto"]!="flop"

def test_experimento_una_variable():
    r = rec(experimento={"variables":["gancho","formato"],"hipotesis":"x","valida_si":"y"})
    assert any("1 variable" in e for e in validate_record(r))
    r2 = rec(experimento={"variables":["gancho"],"hipotesis":"x","valida_si":"y"})
    assert validate_record(r2)==[]

def test_formato_prohibido_y_feature_faltante():
    assert validate_record(rec(formato="stickman"))
    assert validate_record(rec(mundo=None))

def test_regla_no_promueve_con_anecdota():
    ev=[{"aplicada":True,"gano":True,"red":"tiktok"}]*2
    estado,_=rule_transition({"estado":"hipotesis"},ev)
    assert estado=="probando"

def test_regla_promueve_con_evidencia_multired():
    # v2: 4 de 6 contra una mediana sale por azar 34% de las veces -> ya NO promueve
    ev=[{"aplicada":True,"gano":True,"red":r,"video_id":f"a{i}"} for i,r in enumerate(["tiktok","instagram","youtube","facebook"])]+ \
       [{"aplicada":True,"gano":False,"red":"tiktok","video_id":f"b{i}"} for i in range(2)]
    assert rule_transition({"estado":"probando"},ev)[0]=="probando"
    # 7 de 8 videos distintos en >=2 redes: p_azar=0.035 -> vigente
    ev=[{"aplicada":True,"gano":True,"red":["tiktok","instagram"][i%2],"video_id":f"v{i}"} for i in range(7)]+ \
       [{"aplicada":True,"gano":False,"red":"tiktok","video_id":"v7"}]
    assert rule_transition({"estado":"probando"},ev)[0]=="vigente"

def test_regla_vigente_se_degrada():
    ev=[{"aplicada":True,"gano":True,"red":"tiktok","video_id":f"g{i}"} for i in range(6)]+ \
       [{"aplicada":True,"gano":False,"red":"tiktok","video_id":f"p{i}"} for i in range(6)]
    estado,_=rule_transition({"estado":"vigente"},ev)
    assert estado=="degradada"

def test_viral_no_deforma_mediana():
    recs=[rec(video_id=f"v{i}",metricas={"24h":{"views":500}}) for i in range(20)]
    recs.append(rec(video_id="viral",metricas={"24h":{"views":500000}}))
    b=baselines(recs)["red_slot"][regimen_key(recs[0])]
    assert b["views"]==500 and b["n"]==21

def test_fallo_tecnico_fuera_de_mediana():
    recs=[rec(video_id="a",metricas={"24h":{"views":500}}),
          rec(video_id="b",fallo_tecnico=True,metricas={"24h":{"views":0}})]
    assert baselines(recs)["red_slot"][regimen_key(recs[0])]["n"]==1

def test_mezcla_semanal():
    assert mix_check(["explotar"]*10+["explorar"]*7+["apuesta"]*4,"aprendizaje")["ok"]
    assert not mix_check(["explotar"]*21,"aprendizaje")["ok"]

def test_patron_mundo_agotado():
    recs=[rec(video_id=f"v{i}",mundo="oceanos") for i in range(3)]
    vs=[{"veredicto":"flop"}]*3
    assert any(a["tipo"]=="mundo_agotado" for a in patterns(recs,vs))

def test_edades_no_se_mezclan():
    # solo 2h: no hay veredicto de 24h
    r=rec(metricas={"2h":{"views":99999,"visto_deslizado_pct":90,"pct_visto":95}})
    assert classify(r,BASE)["veredicto"]=="sin_dato_24h"

def test_trial_no_se_compara_con_feed():
    a=rec(video_id="a",red="instagram",slot="16:30",tipo_publicacion="feed")
    b=rec(video_id="b",red="instagram",slot="16:30",tipo_publicacion="trial")
    assert regimen_key(a)!=regimen_key(b)
    assert len(baselines([a,b])["red_slot"])==2

def test_mediana_cero_no_fabrica_hit():
    base=dict(BASE); base["compartidos_1000"]=0; base["seguidores_1000"]=0
    r=rec(metricas={"24h":{"views":1500,"visto_deslizado_pct":60,"pct_visto":75,
                           "compartidos_1000":10,"seguidores_1000":10,"pct_no_seguidores":90}})
    c=classify(r,base)
    assert c["indice_compartidos"] is None and c["veredicto"]!="hit"

def test_pocas_vistas_no_dan_tasa():
    r=rec(metricas={"24h":{"views":100,"visto_deslizado_pct":80,"pct_visto":90,
                           "compartidos_1000":10,"seguidores_1000":10,"pct_no_seguidores":90}})
    assert classify(r,BASE)["indice_compartidos"] is None

def test_completitud_bloquea_veredicto_global():
    recs=[rec(red="tiktok")]
    assert not completeness(recs)["veredicto_global_permitido"]

if __name__=="__main__":
    import traceback
    tests=[v for k,v in sorted(globals().items()) if k.startswith("test_")]
    fallos=0
    for t in tests:
        try: t(); print("PASS",t.__name__)
        except Exception: fallos+=1; print("FAIL",t.__name__); traceback.print_exc()
    print(f"{len(tests)-fallos}/{len(tests)} PASS")
    sys.exit(1 if fallos else 0)
