#!/usr/bin/env python3
"""Suite QA del pipeline: fixtures PASS/REVIEW/BLOCK/PAUSE, unit
pHash/hamming/merge/SSIM, CLI exit codes, orquestador y e2e MP4.

Correr:  python3 -m unittest -v   (desde esta carpeta)
"""
from __future__ import annotations

import copy
import json
import shutil
import subprocess
import sys
import tempfile
import unittest
from datetime import date, datetime, timezone
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

import media_analyzer as ma  # noqa: E402
import pre_publish_validator as ppv  # noqa: E402
SPEC = json.loads((HERE / "validator_spec.json").read_text(encoding="utf-8"))

# El orquestador archivado y su calendario son opcionales: el paquete
# solo-código no los trae y sus 5 pruebas se omiten.
_SCHEDULE_FILE = HERE / "schedule_config.neon-propuesta.json"
try:
    import publish_orchestrator as po  # noqa: E402
    SCHEDULE = json.loads(_SCHEDULE_FILE.read_text(encoding="utf-8"))
except (ImportError, FileNotFoundError):
    po = SCHEDULE = None
NOW = datetime(2026, 12, 18, 17, 0, tzinfo=timezone.utc)


def make_candidate(**overrides):
    candidate = {
        "video_id": "cand-001",
        "platform": "youtube_shorts",
        "surface": "feed",
        "scheduled_at": "2026-12-18T17:30:00Z",
        "script_text": ("Este pez se infla como un globo cuando un depredador "
                        "lo persigue y su estomago elastico guarda agua salada "
                        "para parecer el triple de grande en segundos"),
        "opening_hook_text": "Este pez se infla",
        "narrative_arc": "revelacion",
        "verifiable_claims_count": 3,
        "filler_ratio": 0.05,
        "visual_assets": [
            {"asset_id": "frame_0", "origin": "original", "transformed": True,
             "phash": "0123456789abcdef"},
            {"asset_id": "frame_1", "origin": "original", "transformed": True,
             "phash": "13579bdf2468ace0"},
        ],
        "visual_metrics": {
            "avg_seconds_between_visual_changes": 2.4,
            "max_static_seconds": 3.0,
            "max_consecutive_ssim": 0.81,
            "opening_motion_score": 0.35,
            "subtitle_safe_margin_pct": 12.0,
        },
        "video_tech": {
            "width": 1080, "height": 1920, "fps": 30,
            "watermark_confidence": 0.03,
            "letterbox_or_fake_border_ratio": 0.0,
        },
        "audio_metrics": {
            "integrated_lufs": -14.0, "true_peak_dbtp": -2.0,
            "sample_rate_hz": 48000, "channels": 2,
            "prosody_variation_score": 0.42, "natural_pauses_count": 5,
            "max_silence_seconds": 0.6,
        },
        "bgm_track_id": "bgm-marimba-01",
        "ai_disclosure_applied": True,
        "title": "Un pez infla su cuerpo",
        "description": "El pez globo guarda agua para parecer gigante",
        "hashtags": ["#datos", "#animales", "#curiosidades", "#oceano"],
        "promise_alignment_score": 0.9,
        "publishing_auth_method": "metricool",
        "human_signoff_approved": True,
    }
    candidate.update(overrides)
    return candidate


def make_history():
    return [{
        "video_id": "hist-001",
        "platform": "youtube_shorts",
        "surface": "feed",
        "published_at": "2026-12-17T17:30:00Z",
        "script_text": ("Un mapa antiguo escondia una ruta de caravanas entre "
                        "dunas y oasis que los mercaderes usaban para cruzar "
                        "el desierto sin perder el rumbo durante semanas"),
        "opening_hook_text": "Nadie creia este mapa",
        "narrative_arc": "versus",
        "visual_assets": [
            {"asset_id": "h0", "origin": "original", "transformed": True,
             "phash": "fedcba9876543210"},
        ],
        "bgm_track_id": "bgm-desierto-07",
        "title": "El mapa oculto del desierto",
        "description": "Caravanas cruzaban dunas siguiendo oasis secretos",
        "retention_rate": 0.45,
    }]


PLATFORM_STATE = {"account_status": "ok", "reach_drop_ratio": 0.1,
                  "policy_strikes": 0}


def evaluate(candidate, history=None, platform_state=None):
    validator = ppv.PrePublishValidator(copy.deepcopy(SPEC))
    return validator.evaluate(
        candidate,
        history=make_history() if history is None else history,
        platform_state=(copy.deepcopy(PLATFORM_STATE)
                        if platform_state is None else platform_state),
        now=NOW)


def rule_status(report, code):
    return next(r.status for r in report.results if r.code == code)


class TestVerdicts(unittest.TestCase):
    def test_spec_has_20_rules(self):
        self.assertEqual(len(SPEC["rules"]), 20)
        self.assertEqual({r["code"] for r in SPEC["rules"]},
                         set(ppv.EVALUATORS))

    def test_pass_fixture(self):
        report = evaluate(make_candidate())
        self.assertEqual(report.verdict, "PASS", report.to_dict())
        self.assertEqual(report.exit_code, 0)
        self.assertEqual(report.failed_rules, [])

    def test_review_one_alert(self):
        report = evaluate(make_candidate(hashtags=["#datos", "#animales"]))
        self.assertEqual(report.verdict, "REVIEW")
        self.assertEqual(report.exit_code, 10)
        self.assertEqual(report.failed_rules, ["MET-02"])

    def test_review_without_pablo_signoff(self):
        # Sin OK del paquete de la mañana no hay PASS publicable.
        report = evaluate(make_candidate(human_signoff_approved=False))
        self.assertEqual(report.verdict, "REVIEW")
        self.assertFalse(report.human_signoff_approved)

    def test_block_veto_watermark(self):
        tech = dict(make_candidate()["video_tech"], watermark_confidence=0.9)
        report = evaluate(make_candidate(video_tech=tech))
        self.assertEqual(report.verdict, "BLOCK")
        self.assertEqual(report.exit_code, 20)
        self.assertIn("VIS-04", report.failed_rules)

    def test_block_three_alerts(self):
        # Tres alertas CALIBRADAS (MET-02, MET-03, SCR-03) = BLOCK.
        report = evaluate(make_candidate(
            hashtags=["#datos"], promise_alignment_score=0.5,
            narrative_arc=None))
        self.assertEqual(report.verdict, "BLOCK", report.to_dict())
        self.assertEqual(len(report.failed_rules), 3)

    def test_pause_low_retention_breaker(self):
        history = []
        # Auditoría: absoluto solo catástrofe (<0,15); 0,20-0,25 es normal en Shorts de 60 s.
        for i, rate in enumerate((0.12, 0.08, 0.10)):
            item = copy.deepcopy(make_history()[0])
            item["video_id"] = f"hist-low-{i}"
            item["retention_rate"] = rate
            item["published_at"] = f"2026-12-1{5 + i}T17:30:00Z"
            history.append(item)
        report = evaluate(make_candidate(), history=history)
        self.assertEqual(report.verdict, "PAUSE_PIPELINE")
        self.assertEqual(report.exit_code, 30)
        self.assertEqual(rule_status(report, "PUB-03"), "pausa")

    def test_pause_account_restricted(self):
        report = evaluate(make_candidate(), platform_state={
            "account_status": "restricted", "reach_drop_ratio": 0.1,
            "policy_strikes": 0})
        self.assertEqual(report.verdict, "PAUSE_PIPELINE")
        self.assertEqual(rule_status(report, "PUB-04"), "pausa")

    def test_pub03_reads_consecutive_from_thresholds_not_window(self):
        # Regresión bug extracción 08: consecutive_low_retention vive en
        # thresholds (aquí 2) y history_window es otra cosa (10). Con 2
        # retenciones bajas seguidas debe pausar; si leyera window, no.
        spec = copy.deepcopy(SPEC)
        for rule in spec["rules"]:
            if rule["code"] == "PUB-03":
                rule["thresholds"]["consecutive_low_retention"] = 2
                rule["thresholds"]["history_window"] = 10
        history = []
        for i in range(2):
            item = copy.deepcopy(make_history()[0])
            item["video_id"] = f"hist-{i}"
            item["retention_rate"] = 0.1
            item["published_at"] = f"2026-12-1{6 + i}T17:30:00Z"
            history.append(item)
        validator = ppv.PrePublishValidator(spec)
        report = validator.evaluate(make_candidate(), history=history,
                                    platform_state=PLATFORM_STATE, now=NOW)
        self.assertEqual(rule_status(report, "PUB-03"), "pausa")

    def test_tiktok_pub01_rate_and_ai_disclosure(self):
        history = []
        for i, hour in enumerate(("06:00", "11:00", "16:00")):
            item = copy.deepcopy(make_history()[0])
            item["video_id"] = f"tt-{i}"
            item["platform"] = "tiktok"
            item["published_at"] = f"2026-12-18T{hour}:00Z"
            history.append(item)
        cand = make_candidate(platform="tiktok", ai_disclosure_applied=False)
        report = evaluate(cand, history=history)
        self.assertEqual(rule_status(report, "PUB-01"), "veto")   # 3/24h TikTok
        self.assertEqual(rule_status(report, "AUD-04"), "veto")   # IA en todas

    def test_instagram_feed_ignores_trial_history(self):
        history = []
        for i, hour in enumerate(("10:00", "14:00")):
            item = copy.deepcopy(make_history()[0])
            item["video_id"] = f"ig-trial-{i}"
            item["platform"] = "instagram_reels"
            item["surface"] = "trial_reels"
            item["published_at"] = f"2026-12-18T{hour}:00Z"
            history.append(item)
        cand = make_candidate(platform="instagram_reels", surface="feed")
        report = evaluate(cand, history=history)
        self.assertEqual(rule_status(report, "PUB-01"), "pass")

    def test_fail_closed_missing_data(self):
        report = evaluate({"video_id": "vacio", "platform": "youtube_shorts"})
        self.assertEqual(report.verdict, "BLOCK")
        self.assertIn("SCR-01", report.failed_rules)


class TestPureFunctions(unittest.TestCase):
    def test_phash_identical_and_inverted(self):
        gradient = [[(x * 8) % 256 for x in range(32)] for _ in range(32)]
        inverted = [[255 - v for v in row] for row in gradient]
        self.assertEqual(ma.hamming_distance(ma.phash_hex(gradient),
                                             ma.phash_hex(gradient)), 0)
        self.assertGreater(ma.hamming_distance(ma.phash_hex(gradient),
                                               ma.phash_hex(inverted)), 10)

    def test_hamming_hex_and_int(self):
        self.assertEqual(ma.hamming_distance("ff", "0f"), 4)
        self.assertEqual(ppv.hamming_distance("0123456789abcdef",
                                              "fedcba9876543210"), 64)

    def test_ssim_identical_is_one(self):
        frame = bytes(range(256)) * 4
        self.assertAlmostEqual(ma.ssim_approx(frame, frame), 1.0, places=6)

    def test_merge_candidate(self):
        candidate = make_candidate()
        extracted = {
            "video_tech": {"width": 1080, "height": 1920, "fps": 30,
                           "watermark_confidence": 0.02,
                           "letterbox_or_fake_border_ratio": 0.0},
            "visual_assets": [{"asset_id": "keyframe_0", "origin": "original",
                               "transformed": True, "phash": "aaaaaaaaaaaaaaaa"}],
            "duration_seconds": 61.5,
        }
        merged = ma.merge_into_candidate(candidate, extracted)
        self.assertIsInstance(merged["visual_assets"], list)
        self.assertEqual(merged["visual_assets"][0]["asset_id"], "keyframe_0")
        self.assertEqual(merged["title"], candidate["title"])       # editorial intacto
        self.assertTrue(merged["human_signoff_approved"])           # signoff intacto
        self.assertEqual(merged["video_tech"]["watermark_confidence"], 0.02)
        self.assertNotEqual(candidate["visual_assets"][0]["asset_id"],
                            "keyframe_0")  # no muta el original


class TestCliExitCodes(unittest.TestCase):
    def _run_cli(self, candidate):
        with tempfile.TemporaryDirectory() as tmp:
            cand_path = Path(tmp) / "candidate.json"
            hist_path = Path(tmp) / "history.json"
            cand_path.write_text(json.dumps(candidate), encoding="utf-8")
            hist_path.write_text(json.dumps({
                "videos": make_history(), "platform_state": PLATFORM_STATE}),
                encoding="utf-8")
            proc = subprocess.run(
                [sys.executable, str(HERE / "pre_publish_validator.py"),
                 "--candidate", str(cand_path), "--history", str(hist_path),
                 "--now", "2026-12-18T17:00:00Z"],
                capture_output=True, text=True, timeout=60)
            return proc.returncode, json.loads(proc.stdout)

    def test_cli_pass_exit_0(self):
        code, payload = self._run_cli(make_candidate())
        self.assertEqual(code, 0)
        self.assertEqual(payload["verdict"], "PASS")

    def test_cli_block_exit_20(self):
        tech = dict(make_candidate()["video_tech"], width=720, height=1280)
        code, payload = self._run_cli(make_candidate(video_tech=tech))
        self.assertEqual(code, 20)
        self.assertEqual(payload["verdict"], "BLOCK")


@unittest.skipUnless(po is not None, "orquestador archivado no incluido")
class TestOrchestrator(unittest.TestCase):
    def setUp(self):
        self.engine = po.ScheduleEngine(copy.deepcopy(SCHEDULE))

    def test_schedule_is_proposal_with_vigente(self):
        self.assertEqual(SCHEDULE["estado"], "propuesta_pendiente_palabra_pablo")
        self.assertEqual(SCHEDULE["vigente_actual"]["horarios_bogota"],
                         ["12:30", "16:30", "19:00"])

    def test_jitter_deterministic_in_range(self):
        day = date(2026, 12, 21)  # lunes
        a = self.engine.compute_jitter_minutes(day, "tiktok", "A", "feed")
        b = self.engine.compute_jitter_minutes(day, "tiktok", "A", "feed")
        self.assertEqual(a, b)
        self.assertTrue(2 <= a <= 12)

    def test_cascade_plan_weekday_and_weekend(self):
        monday = self.engine.build_daily_cascade_plan(date(2026, 12, 21), [])
        saturday = self.engine.build_daily_cascade_plan(date(2026, 12, 26), [])
        self.assertEqual(len(monday), 12)    # 4 redes x 3 piezas
        self.assertEqual(len(saturday), 8)   # 4 redes x 2 (19/sem)
        ig = [s for s in monday if s.platform == "instagram_reels"]
        self.assertEqual([s.surface for s in ig],
                         ["feed", "trial_reels", "feed"])

    def test_deferral_when_rolling_cap_full(self):
        day = date(2026, 12, 21)
        history = [{"video_id": f"yt-{i}", "platform": "youtube_shorts",
                    "surface": "feed", "status": "PUBLISHED",
                    "published_at": f"2026-12-20T{18 + i}:00:00Z"}
                   for i in range(3)]
        slot = self.engine.resolve_slot(day, "youtube_shorts", "A", history)
        self.assertTrue(slot.deferred)
        self.assertTrue(slot.deferral_reasons)

    def test_pause_lockfile_blocks_next_run(self):
        with tempfile.TemporaryDirectory() as tmp:
            orchestrator = po.PublishOrchestrator(
                self.engine, copy.deepcopy(SPEC), Path(tmp))
            result, _ = orchestrator.run_single(
                platform="youtube_shorts", piece="A",
                target_date=date(2026, 12, 21),
                candidate_base=make_candidate(), history=make_history(),
                platform_state={"account_status": "restricted"},
                now_utc=NOW)
            self.assertEqual(result.action, "PAUSE_PIPELINE")
            self.assertEqual(result.exit_code, 30)
            self.assertTrue(Path(result.pause_lock_path).is_file())
            again, _ = orchestrator.run_single(
                platform="youtube_shorts", piece="B",
                target_date=date(2026, 12, 21),
                candidate_base=make_candidate(), history=make_history(),
                platform_state=PLATFORM_STATE, now_utc=NOW)
            self.assertEqual(again.action, "PAUSE_PIPELINE")
            self.assertIn("lockfile", " ".join(again.notes))


@unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe"),
                     "ffmpeg/ffprobe no disponibles")
class TestAnalyzerE2E(unittest.TestCase):
    def test_synthetic_mp4(self):
        with tempfile.TemporaryDirectory() as tmp:
            video = Path(tmp) / "synthetic.mp4"
            proc = subprocess.run(
                ["ffmpeg", "-v", "quiet", "-y",
                 "-f", "lavfi", "-i",
                 "testsrc2=size=1080x1920:rate=30:duration=2",
                 "-f", "lavfi", "-i",
                 "sine=frequency=440:sample_rate=48000:duration=2",
                 "-ac", "2", "-c:v", "libx264", "-preset", "ultrafast",
                 "-crf", "28", "-c:a", "aac", "-shortest", str(video)],
                capture_output=True, timeout=180)
            self.assertEqual(proc.returncode, 0,
                             proc.stderr.decode(errors="replace")[:500])
            extracted = ma.analyze_mp4(video)
            self.assertEqual(extracted["video_tech"]["width"], 1080)
            self.assertEqual(extracted["video_tech"]["height"], 1920)
            self.assertAlmostEqual(extracted["video_tech"]["fps"], 30, delta=1)
            self.assertIsInstance(extracted["visual_assets"], list)
            self.assertEqual(len(extracted["visual_assets"]), 3)
            self.assertIn("letterbox_or_fake_border_ratio",
                          extracted["video_tech"])
            self.assertIsNotNone(extracted["audio_metrics"]["integrated_lufs"])
            self.assertEqual(extracted["audio_metrics"]["sample_rate_hz"], 48000)
            merged = ma.merge_into_candidate(make_candidate(), extracted)
            self.assertEqual(merged["video_tech"]["width"], 1080)


if __name__ == "__main__":
    unittest.main()
