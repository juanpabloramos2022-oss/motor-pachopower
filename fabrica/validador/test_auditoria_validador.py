#!/usr/bin/env python3
"""Regresiones de la auditoría 2026-12-18 sobre el validador. Cada prueba falla
con el validador original (auditoria/v1/) y pasa con el corregido.
Correr: python3 -m unittest test_auditoria_validador -v   (desde validador/)"""
import copy, json, sys, unittest
from datetime import datetime, timezone
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import pre_publish_validator as ppv  # noqa: E402
from test_pipeline_qa import make_candidate, PLATFORM_STATE  # noqa: E402

SPEC = json.loads((HERE / "validator_spec.json").read_text(encoding="utf-8"))
REDES = ("youtube_shorts", "instagram_reels", "facebook_reels", "tiktok")

def run(cand, history, now="2026-12-19T12:00:00-05:00"):
    v = ppv.PrePublishValidator(copy.deepcopy(SPEC))
    return v.evaluate(cand, history=history, platform_state=copy.deepcopy(PLATFORM_STATE),
                      now=datetime.fromisoformat(now))

def st(rep, code):
    return next(r.status for r in rep.results if r.code == code)

def pub(vid, plat, when, **kw):
    h = {"video_id": vid, "platform": plat, "surface": "feed", "published_at": when,
         "script_text": f"guion distinto {vid} sobre volcanes submarinos y presion del agua",
         "opening_hook_text": f"Hook {vid} distinto aqui", "narrative_arc": "otro",
         "bgm_track_id": f"bgm-{vid}", "title": f"Titulo {vid}", "description": f"Desc {vid}",
         "visual_assets": [{"asset_id": "k", "origin": "original", "transformed": True,
                            "phash": "fedcba9876543210"}]}
    h.update(kw); return h

class TestRitmoParrilla(unittest.TestCase):
    def test_rezago_de_segundos_ayer_no_veta_1230_de_hoy(self):
        hist = [pub("a", "tiktok", "2026-12-18T12:30:40-05:00"),
                pub("b", "tiktok", "2026-12-18T16:30:20-05:00"),
                pub("c", "tiktok", "2026-12-18T19:00:30-05:00")]
        cand = make_candidate(platform="tiktok", scheduled_at="2026-12-19T12:30:00-05:00")
        self.assertEqual(st(run(cand, hist), "PUB-01"), "pass")

    def test_1630_real_1631_no_veta_1900(self):
        hist = [pub("a", "youtube_shorts", "2026-12-19T12:30:05-05:00"),
                pub("b", "youtube_shorts", "2026-12-19T16:31:00-05:00")]
        cand = make_candidate(scheduled_at="2026-12-19T19:00:00-05:00")
        self.assertEqual(st(run(cand, hist, "2026-12-19T18:00:00-05:00"), "PUB-01"), "pass")

    def test_cuatro_posts_reales_en_24h_si_veta(self):
        hist = [pub(x, "tiktok", f"2026-12-19T{h}-05:00") for x, h in
                (("a", "06:00:00"), ("b", "09:00:00"), ("c", "12:30:00"))]
        cand = make_candidate(platform="tiktok", scheduled_at="2026-12-19T19:00:00-05:00")
        self.assertEqual(st(run(cand, hist), "PUB-01"), "veto")

class TestHistorialPorVideo(unittest.TestCase):
    def test_orden_por_instante_no_por_texto(self):
        hist = [pub("A", "youtube_shorts", "2026-12-18T23:30:00Z", narrative_arc="x"),       # 18:30 Bogotá
                pub("B", "youtube_shorts", "2026-12-18T19:00:00-05:00", narrative_arc="y")]  # 00:00Z, posterior
        cand = make_candidate(narrative_arc="x", scheduled_at="2026-12-19T12:30:00-05:00")
        self.assertEqual(st(run(cand, hist), "SCR-03"), "pass")

    def test_un_video_en_4_redes_no_llena_cuota_bgm(self):
        hist = [pub("P1", r, "2026-12-18T12:30:00-05:00", bgm_track_id="m1") for r in REDES] + \
               [pub("P2", r, "2026-12-18T16:30:00-05:00", bgm_track_id="m2") for r in REDES]
        cand = make_candidate(bgm_track_id="m1", scheduled_at="2026-12-19T12:30:00-05:00")
        self.assertEqual(st(run(cand, hist), "AUD-03"), "pass")

    def test_un_casi_duplicado_en_4_redes_es_alerta_no_veto(self):
        near = "0123456789abcd0f"   # distancia 2 al keyframe del candidato
        hist = [pub("P1", r, "2026-12-18T12:30:00-05:00",
                    visual_assets=[{"asset_id": "k", "origin": "original", "transformed": True, "phash": near}])
                for r in REDES]
        cand = make_candidate(scheduled_at="2026-12-19T12:30:00-05:00")
        self.assertEqual(st(run(cand, hist), "VIS-02"), "alerta")

    def test_revalidar_mismo_video_en_otra_red_no_se_compara_consigo(self):
        base = make_candidate()
        hist = [dict(copy.deepcopy(base), platform="youtube_shorts",
                     published_at="2026-12-19T12:30:00-05:00")]
        cand = make_candidate(platform="instagram_reels", scheduled_at="2026-12-19T16:30:00-05:00")
        rep = run(cand, hist, "2026-12-19T15:00:00-05:00")
        self.assertEqual(st(rep, "SCR-01"), "pass")
        self.assertEqual(st(rep, "SCR-02"), "pass")

class TestMasterRoto(unittest.TestCase):
    def test_master_mudo_es_veto(self):
        audio = dict(make_candidate()["audio_metrics"], integrated_lufs=-70.0, true_peak_dbtp=-80.0)
        rep = run(make_candidate(audio_metrics=audio), [])
        self.assertEqual(st(rep, "AUD-01"), "veto")

    def test_render_truncado_es_veto(self):
        rep = run(make_candidate(expected_duration_s=61.0, duration_seconds=30.2), [])
        self.assertEqual(st(rep, "VIS-04"), "veto")

class TestHeuristicas(unittest.TestCase):
    def test_tres_heuristicas_sin_calibrar_no_bloquean(self):
        vm = dict(make_candidate()["visual_metrics"], max_static_seconds=6.0, opening_motion_score=0.01)
        am = dict(make_candidate()["audio_metrics"], natural_pauses_count=0)
        rep = run(make_candidate(visual_metrics=vm, audio_metrics=am), [])
        self.assertEqual(rep.verdict, "REVIEW", rep.failed_rules)

    def test_watermark_heuristico_medio_es_alerta(self):
        tech = dict(make_candidate()["video_tech"], watermark_confidence=0.3)
        self.assertEqual(st(run(make_candidate(video_tech=tech), []), "VIS-04"), "alerta")

class TestRetencion(unittest.TestCase):
    def test_retencion_normal_de_shorts_no_pausa_la_red(self):
        hist = [pub(f"r{i}", "instagram_reels", f"2026-12-1{6+i}T19:00:00-05:00", retention_rate=v)
                for i, v in enumerate((0.267, 0.29, 0.25))]
        rep = run(make_candidate(platform="instagram_reels"), hist)
        self.assertEqual(st(rep, "PUB-03"), "pass")

    def test_misma_retencion_en_porcentaje_da_lo_mismo(self):
        hist = [pub(f"r{i}", "instagram_reels", f"2026-12-1{6+i}T19:00:00-05:00", retention_rate=v)
                for i, v in enumerate((12.0, 8.0, 10.0))]
        rep = run(make_candidate(platform="instagram_reels"), hist)
        self.assertEqual(st(rep, "PUB-03"), "pausa")

    def test_indice_relativo_bajo_si_pausa(self):
        hist = [pub(f"r{i}", "tiktok", f"2026-12-1{6+i}T19:00:00-05:00", retention_index=v, retention_rate=0.3)
                for i, v in enumerate((0.5, 0.4, 0.55))]
        self.assertEqual(st(run(make_candidate(platform="tiktok"), hist), "PUB-03"), "pausa")

class TestMetadatosYGuion(unittest.TestCase):
    def test_metadatos_iguales_entre_redes_alerta(self):
        cand = make_candidate(metadatos_hermanos={"tiktok": "Un pez infla su cuerpo", "instagram_reels": "Otra cosa"})
        self.assertEqual(st(run(cand, []), "MET-01"), "alerta")

    def test_molde_del_canal_no_es_similitud(self):
        a = ("Este animal no siente dolor en la piel y vive treinta años bajo tierra. Pero no es magia: su cuerpo "
             "apaga una señal química. Por eso pasa por túneles con ácido. Ahora ya sabes que")
        b = ("Este planeta tenía océanos y los perdió. Pero la nave encontró una pista en las rocas. Por eso "
             "creen que el agua escapó al espacio cuando el campo magnético se apagó. Ahora ya sabes que")
        self.assertLess(ppv.text_similarity(a, b), 0.35)

if __name__ == "__main__":
    unittest.main()
