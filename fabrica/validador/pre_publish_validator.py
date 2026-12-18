#!/usr/bin/env python3
"""Validador pre-publicación del canal «Ahora ya lo sabes» (Python stdlib).

Recreado/adaptado de la extracción Neón 04/06 (orden pablo 2026-12-17),
no copia ciega del código de Gemini.

20 reglas SCR/VIS/AUD/MET/PUB con umbrales en validator_spec.json.
Veredictos: PASS / REVIEW / BLOCK / PAUSE_PIPELINE (exit 0/10/20/30).
Decisión: pausa > veto (BLOCK) > 3 alertas = BLOCK > 1 alerta = REVIEW.
Fail-closed: dato requerido ausente = la regla no pasa.
Signoff humano: candidate.human_signoff_approved = OK de pablo al paquete
de la mañana; sin ese OK el veredicto máximo es REVIEW.

Contrato candidate (dict) — campos que lee cada regla:
  video_id, platform, surface (feed|trial_reels), scheduled_at (ISO),
  script_text, script_embedding?, opening_hook_text, narrative_arc,
  verifiable_claims_count, filler_ratio,
  visual_assets: LISTA [{asset_id, origin, transformed, phash(hex/int)}],
  visual_metrics: {avg_seconds_between_visual_changes, max_static_seconds,
                   max_consecutive_ssim, opening_motion_score,
                   subtitle_safe_margin_pct},
  video_tech: {width, height, fps, watermark_confidence,
               letterbox_or_fake_border_ratio},
  audio_metrics: {integrated_lufs, true_peak_dbtp, sample_rate_hz, channels,
                  prosody_variation_score, natural_pauses_count,
                  max_silence_seconds},
  bgm_track_id, ai_disclosure_applied (bool),
  title, description, hashtags[], promise_alignment_score,
  publishing_auth_method, human_signoff_approved (bool)

Contrato history: lista cronológica de dicts con los mismos campos +
  published_at (ISO) y retention_rate (o analytics.retention_rate).
platform_state: {account_status, reach_drop_ratio, policy_strikes}
  (o por plataforma: {youtube_shorts: {...}, ...}).
"""
from __future__ import annotations

import argparse
import json
import math
import re
import sys
import unicodedata
from collections import Counter
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Callable

EXIT_CODES = {"PASS": 0, "REVIEW": 10, "BLOCK": 20, "PAUSE_PIPELINE": 30}
SEVERITY_RANK = {"pass": 0, "alerta": 1, "veto": 2, "pausa": 3}


# --------------------------------------------------------------------------
# Utilidades puras (testeables)
# --------------------------------------------------------------------------

def parse_iso_utc(raw: Any) -> datetime:
    """Parsea ISO-8601 (con Z u offset) y devuelve datetime aware en UTC."""
    if isinstance(raw, datetime):
        dt = raw
    else:
        text = str(raw).strip().replace("Z", "+00:00")
        dt = datetime.fromisoformat(text)
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def normalize_words(text: Any) -> list[str]:
    """Minúsculas, sin acentos, solo tokens alfanuméricos."""
    raw = unicodedata.normalize("NFKD", str(text or "").lower())
    raw = "".join(c for c in raw if not unicodedata.combining(c))
    return re.findall(r"[a-z0-9]+", raw)


# Auditoría 2026-12-18: el coseno sobre palabras crudas medía el español, no el
# guion: dos guiones sin tema en común con el molde del canal daban 0,63 (umbral
# de alerta 0,72). Se quitan palabras función y la frase de bucle obligatoria
# por ley («ahora ya sabes que»), que está en el 100% de los guiones.
STOPWORDS_ES = set("""a al algo algun alguna alguno algunos ante antes aqui asi aun bajo bien cada casi
como con contra cual cuando de del desde donde dos e el ella ellas ello ellos en entre era eran es esa
esas ese eso esos esta estaba estan estas este esto estos fue fueron ha hace hacia han hasta hay la las le
les lo los mas me mi mientras mismo muy nada ni no nos nosotros o otra otras otro otros para pero poco por
porque puede pueden que quien se sea ser si sin sino sobre solo son su sus tambien tan tanto te tiene tienen
todo todos tu tus un una unas uno unos ya y yo ahora sabes aqui viene raro cuando""".split())

def content_words(text: Any) -> list[str]:
    return [w for w in normalize_words(text) if w not in STOPWORDS_ES and len(w) > 1]


def text_similarity(a: Any, b: Any) -> float:
    """Máximo entre coseno de conteo y Jaccard, sobre palabras de contenido."""
    wa, wb = content_words(a), content_words(b)
    if not wa or not wb:
        return 0.0
    ca, cb = Counter(wa), Counter(wb)
    dot = sum(ca[w] * cb.get(w, 0) for w in ca)
    norm = math.sqrt(sum(v * v for v in ca.values())) * math.sqrt(
        sum(v * v for v in cb.values())
    )
    cosine = dot / norm if norm else 0.0
    sa, sb = set(wa), set(wb)
    jaccard = len(sa & sb) / len(sa | sb) if sa | sb else 0.0
    return max(cosine, jaccard)


def embedding_similarity(a: Any, b: Any) -> float | None:
    """Coseno de embeddings; None si no son vectores numéricos comparables."""
    if not isinstance(a, (list, tuple)) or not isinstance(b, (list, tuple)):
        return None
    if not a or len(a) != len(b):
        return None
    try:
        va = [float(x) for x in a]
        vb = [float(x) for x in b]
    except (TypeError, ValueError):
        return None
    norm = math.sqrt(sum(x * x for x in va)) * math.sqrt(sum(x * x for x in vb))
    if not norm:
        return None
    return sum(x * y for x, y in zip(va, vb)) / norm


def phash_to_int(value: Any) -> int | None:
    """Acepta pHash como int, hex string (con o sin 0x) o decimal string."""
    if isinstance(value, bool) or value is None:
        return None
    if isinstance(value, int):
        return value
    if isinstance(value, str):
        text = value.strip().lower()
        if not text:
            return None
        try:
            return int(text, 16) if re.fullmatch(r"(0x)?[0-9a-f]+", text) and any(
                c in text for c in "abcdefx"
            ) else int(text, 16)
        except ValueError:
            return None
    return None


def hamming_distance(a: Any, b: Any) -> int | None:
    ia, ib = phash_to_int(a), phash_to_int(b)
    if ia is None or ib is None:
        return None
    return bin(ia ^ ib).count("1")


def _num(value: Any) -> float | None:
    if isinstance(value, bool) or value is None:
        return None
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


# --------------------------------------------------------------------------
# Resultado
# --------------------------------------------------------------------------

@dataclass
class RuleResult:
    code: str
    layer: str
    name: str
    status: str  # pass | alerta | veto | pausa
    message: str
    details: dict[str, Any] = field(default_factory=dict)

    def to_dict(self) -> dict[str, Any]:
        return {
            "code": self.code,
            "layer": self.layer,
            "name": self.name,
            "status": self.status,
            "message": self.message,
            "details": self.details,
        }


@dataclass
class ValidationReport:
    verdict: str
    video_id: str
    platform: str
    results: list[RuleResult]
    human_signoff_approved: bool
    evaluated_at: str

    @property
    def failed_rules(self) -> list[str]:
        return [r.code for r in self.results if r.status != "pass"]

    @property
    def exit_code(self) -> int:
        return EXIT_CODES[self.verdict]

    def to_dict(self) -> dict[str, Any]:
        counts = Counter(r.status for r in self.results)
        return {
            "verdict": self.verdict,
            "exit_code": self.exit_code,
            "video_id": self.video_id,
            "platform": self.platform,
            "evaluated_at": self.evaluated_at,
            "human_signoff_approved": self.human_signoff_approved,
            "counts": {
                "pass": counts.get("pass", 0),
                "alerta": counts.get("alerta", 0),
                "veto": counts.get("veto", 0),
                "pausa": counts.get("pausa", 0),
            },
            "failed_rules": self.failed_rules,
            "rules": [r.to_dict() for r in self.results],
        }


# --------------------------------------------------------------------------
# Validador
# --------------------------------------------------------------------------

class PrePublishValidator:
    def __init__(self, spec: dict[str, Any]) -> None:
        self.spec = spec
        self.rules: dict[str, dict[str, Any]] = {}
        for rule in spec.get("rules", []):
            self.rules[rule["code"]] = rule
        missing = [c for c in EVALUATORS if c not in self.rules]
        if missing:
            raise ValueError(f"validator_spec incompleto, faltan reglas: {missing}")
        self.policy = spec.get("decision_policy", {})

    # -- helpers de contexto -------------------------------------------------
    def _thresholds(self, code: str) -> dict[str, Any]:
        return self.rules[code].get("thresholds", {})

    def _result(self, code: str, status: str, message: str,
                details: dict[str, Any] | None = None) -> RuleResult:
        rule = self.rules[code]
        return RuleResult(code, rule.get("layer", code[:3]), rule.get("name", code),
                          status, message, details or {})

    @staticmethod
    def _sorted_history(history: list[dict[str, Any]]) -> list[dict[str, Any]]:
        def key(item: dict[str, Any]) -> tuple[int, float]:
            raw = item.get("published_at") or item.get("scheduled_at") or ""
            try:
                return (1, parse_iso_utc(raw).timestamp()) if raw else (0, 0.0)
            except ValueError:
                return (0, 0.0)
        # Sin fecha van primero (más viejos); con fecha, orden por INSTANTE real
        # (auditoría: ordenar el texto ISO mezclaba -05:00 con Z y desordenaba rachas).
        return sorted([h for h in history if isinstance(h, dict)], key=key)

    @staticmethod
    def _per_video(history: list[dict[str, Any]], exclude_id: Any = None) -> list[dict[str, Any]]:
        """Una entrada por video (la más reciente), sin el propio video.
        Auditoría: el mismo video publicado en 4 redes aparecía 4 veces y las
        cuotas «máx 3 de 20» o «1 casi-duplicado» se llenaban con UN video;
        y re-validar un video tras publicarlo en otra red lo comparaba consigo
        mismo (similitud 1,0 = veto)."""
        out: dict[Any, dict[str, Any]] = {}
        order: list[Any] = []
        for i, item in enumerate(history):
            vid = item.get("video_id") or f"_sin_id_{i}"
            if exclude_id is not None and vid == exclude_id:
                continue
            if vid not in out:
                order.append(vid)
            else:
                order.remove(vid); order.append(vid)
            out[vid] = item
        return [out[v] for v in order]

    @staticmethod
    def _window(history: list[dict[str, Any]], n: int) -> list[dict[str, Any]]:
        return history[-n:] if n and len(history) > n else list(history)

    # -- evaluación ----------------------------------------------------------
    def evaluate(self, candidate: dict[str, Any],
                 history: list[dict[str, Any]] | None = None,
                 platform_state: dict[str, Any] | None = None,
                 now: datetime | None = None) -> ValidationReport:
        if not isinstance(candidate, dict):
            raise ValueError("candidate debe ser un dict JSON")
        history = self._sorted_history(history or [])
        platform_state = platform_state or {}
        now_utc = parse_iso_utc(now) if now else datetime.now(timezone.utc)
        platform = str(candidate.get("platform", ""))
        videos = self._per_video(history, candidate.get("video_id"))
        ctx = _Ctx(self, candidate, history, platform_state, now_utc, videos)

        results: list[RuleResult] = []
        for code in sorted(EVALUATORS):
            rule = self.rules[code]
            platforms = rule.get("platforms") or self.spec.get("platforms", [])
            if platform and platforms and platform not in platforms:
                results.append(self._result(code, "pass",
                                            f"No aplica a {platform}.",
                                            {"skipped": True}))
                continue
            try:
                results.append(EVALUATORS[code](ctx))
            except Exception as exc:  # fail-closed: error del evaluador no pasa
                results.append(self._result(
                    code, "veto",
                    f"Error evaluando la regla (fail-closed): {exc!r}"))

        counts = Counter(r.status for r in results)
        alerts_to_block = int(self.policy.get("alerts_to_block", 3))
        # Auditoría: heurísticas «a calibrar» (README) no pueden vetar por la
        # puerta de atrás de «3 alertas = BLOCK». Cuentan para REVIEW, no para BLOCK,
        # hasta que el spec las marque calibrated: true.
        uncal = {c for c, r in self.rules.items() if r.get("calibrated") is False}
        blocking_alerts = sum(1 for r in results if r.status == "alerta" and r.code not in uncal)
        if counts.get("pausa"):
            verdict = "PAUSE_PIPELINE"
        elif counts.get("veto") or blocking_alerts >= alerts_to_block:
            verdict = "BLOCK"
        elif counts.get("alerta"):
            verdict = "REVIEW"
        else:
            verdict = "PASS"

        signoff_field = self.policy.get("human_signoff_field",
                                        "human_signoff_approved")
        signoff = candidate.get(signoff_field) is True
        if (self.policy.get("require_final_human_signoff", True)
                and not signoff and verdict == "PASS"):
            verdict = "REVIEW"  # sin OK de pablo no hay PASS publicable

        return ValidationReport(
            verdict=verdict,
            video_id=str(candidate.get("video_id", "unknown")),
            platform=platform,
            results=results,
            human_signoff_approved=signoff,
            evaluated_at=now_utc.isoformat(),
        )


@dataclass
class _Ctx:
    v: PrePublishValidator
    candidate: dict[str, Any]
    history: list[dict[str, Any]]
    platform_state: dict[str, Any]
    now: datetime
    videos: list[dict[str, Any]] = field(default_factory=list)  # 1 por video, sin el candidato

    @property
    def platform(self) -> str:
        return str(self.candidate.get("platform", ""))

    @property
    def surface(self) -> str:
        return str(self.candidate.get("surface", "feed"))

    def th(self, code: str) -> dict[str, Any]:
        return self.v._thresholds(code)

    def res(self, code: str, status: str, message: str,
            details: dict[str, Any] | None = None) -> RuleResult:
        return self.v._result(code, status, message, details)

    def scheduled_at(self) -> datetime:
        raw = self.candidate.get("scheduled_at")
        if raw:
            try:
                return parse_iso_utc(raw)
            except ValueError:
                pass
        return self.now


# --------------------------------------------------------------------------
# Evaluadores SCR
# --------------------------------------------------------------------------

def eval_scr_01(ctx: _Ctx) -> RuleResult:
    th = ctx.th("SCR-01")
    script = ctx.candidate.get("script_text")
    if not str(script or "").strip():
        return ctx.res("SCR-01", "veto",
                       "Sin script_text: no se puede verificar similitud (fail-closed).")
    window = ctx.v._window(ctx.videos, int(th.get("history_window", 40)))
    best, best_id = 0.0, None
    for item in window:
        sim = text_similarity(script, item.get("script_text"))
        emb = embedding_similarity(ctx.candidate.get("script_embedding"),
                                   item.get("script_embedding"))
        if emb is not None:
            sim = max(sim, emb)
        if sim > best:
            best, best_id = sim, item.get("video_id")
    details = {"max_similarity": round(best, 4), "closest_video_id": best_id,
               "history_compared": len(window)}
    if best >= float(th.get("veto_similarity", 0.78)):
        return ctx.res("SCR-01", "veto",
                       f"Guion demasiado parecido a {best_id}: {best:.3f} >= 0.78.",
                       details)
    if best >= float(th.get("alert_similarity", 0.72)):
        return ctx.res("SCR-01", "alerta",
                       f"Guion parecido a {best_id}: {best:.3f} >= 0.72.", details)
    return ctx.res("SCR-01", "pass", f"Similitud máxima {best:.3f}.", details)


def eval_scr_02(ctx: _Ctx) -> RuleResult:
    th = ctx.th("SCR-02")
    words = int(th.get("hook_words", 4))
    hook = normalize_words(ctx.candidate.get("opening_hook_text")
                           or ctx.candidate.get("script_text"))[:words]
    if len(hook) < words:
        return ctx.res("SCR-02", "veto",
                       "Hook de apertura ausente o más corto que 4 palabras (fail-closed).",
                       {"hook_words_found": hook})
    cutoff = ctx.scheduled_at() - timedelta(days=float(th.get("lookback_days", 14)))
    for item in ctx.videos:
        other = normalize_words(item.get("opening_hook_text")
                                or item.get("script_text"))[:words]
        if other != hook:
            continue
        raw_ts = item.get("published_at") or item.get("scheduled_at")
        if raw_ts:
            try:
                if parse_iso_utc(raw_ts) < cutoff:
                    continue
            except ValueError:
                pass  # fecha ilegible: fail-closed, cuenta como reciente
        return ctx.res("SCR-02", "veto",
                       f"Hook repetido en 14 días: «{' '.join(hook)}» "
                       f"(video {item.get('video_id')}).",
                       {"hook": " ".join(hook), "repeated_from": item.get("video_id")})
    return ctx.res("SCR-02", "pass", f"Hook nuevo: «{' '.join(hook)}».",
                   {"hook": " ".join(hook)})


def eval_scr_03(ctx: _Ctx) -> RuleResult:
    th = ctx.th("SCR-03")
    arc = ctx.candidate.get("narrative_arc")
    if not arc:
        return ctx.res("SCR-03", "alerta",
                       "Sin narrative_arc declarado (fail-closed).")
    max_run = int(th.get("max_consecutive_same_arc", 1))
    run = 1
    for item in reversed(ctx.videos):
        if item.get("narrative_arc") == arc:
            run += 1
        else:
            break
    window_size = int(th.get("history_window", 10))
    window = ctx.v._window(ctx.videos, window_size)
    # Cuota sobre la ventana completa (máx 4 de 10), no sobre el historial
    # disponible: con canal nuevo, 1 de 2 no es saturación.
    share = (sum(1 for i in window if i.get("narrative_arc") == arc) + 1) / window_size
    details = {"arc": arc, "consecutive_run_if_published": run,
               "share_in_window": round(share, 4)}
    if run > max_run:
        return ctx.res("SCR-03", "alerta",
                       f"Arco «{arc}» se repetiría {run} veces seguidas (máx {max_run}).",
                       details)
    if share > float(th.get("max_share_in_window", 0.4)):
        return ctx.res("SCR-03", "alerta",
                       f"Arco «{arc}» sería {share:.0%} de los últimos 10 (máx 40%).",
                       details)
    return ctx.res("SCR-03", "pass", f"Arco «{arc}» sin saturación.", details)


def eval_scr_04(ctx: _Ctx) -> RuleResult:
    th = ctx.th("SCR-04")
    claims = _num(ctx.candidate.get("verifiable_claims_count"))
    filler = _num(ctx.candidate.get("filler_ratio"))
    details = {"verifiable_claims_count": claims, "filler_ratio": filler}
    if claims is None or claims < int(th.get("min_verifiable_claims", 1)):
        return ctx.res("SCR-04", "veto",
                       "Sin claims verificables declarados (mínimo 1, fail-closed).",
                       details)
    if filler is None or filler > float(th.get("max_filler_ratio", 0.15)):
        return ctx.res("SCR-04", "alerta",
                       f"filler_ratio {filler} supera 0.15 o no está declarado.",
                       details)
    return ctx.res("SCR-04", "pass",
                   f"{int(claims)} claim(s) verificable(s), filler {filler:.2f}.",
                   details)


# --------------------------------------------------------------------------
# Evaluadores VIS
# --------------------------------------------------------------------------

def _assets(candidate: dict[str, Any]) -> list[dict[str, Any]] | None:
    assets = candidate.get("visual_assets")
    if isinstance(assets, dict):  # contrato viejo del analyzer: se rechaza claro
        return None
    if not isinstance(assets, list):
        return None
    return [a for a in assets if isinstance(a, dict)]


def eval_vis_01(ctx: _Ctx) -> RuleResult:
    th = ctx.th("VIS-01")
    assets = _assets(ctx.candidate)
    if assets is None:
        return ctx.res("VIS-01", "veto",
                       "visual_assets debe ser una LISTA de assets (no dict/ausente).")
    if not assets:
        return ctx.res("VIS-01", "veto", "Sin visual_assets declarados (fail-closed).")
    untransformed = [a for a in assets
                     if str(a.get("origin", "")).lower() in
                     ("terceros", "third_party", "externo")
                     and a.get("transformed") is not True]
    originals = sum(1 for a in assets
                    if str(a.get("origin", "")).lower() == "original")
    ratio = originals / len(assets)
    details = {"assets": len(assets), "original_ratio": round(ratio, 4),
               "untransformed_third_party": len(untransformed)}
    if len(untransformed) > int(th.get("max_untransformed_third_party", 0)):
        return ctx.res("VIS-01", "veto",
                       f"{len(untransformed)} asset(s) de terceros sin transformar.",
                       details)
    if ratio < float(th.get("min_original_ratio", 0.85)):
        return ctx.res("VIS-01", "veto",
                       f"Solo {ratio:.0%} de assets originales (mínimo 85%).", details)
    return ctx.res("VIS-01", "pass", f"{ratio:.0%} assets originales.", details)


def eval_vis_02(ctx: _Ctx) -> RuleResult:
    th = ctx.th("VIS-02")
    assets = _assets(ctx.candidate)
    if not assets:
        return ctx.res("VIS-02", "veto",
                       "Sin visual_assets/pHash para verificar reuso (fail-closed).")
    cand_hashes = [a.get("phash") for a in assets if a.get("phash") is not None]
    if not cand_hashes:
        return ctx.res("VIS-02", "alerta",
                       "Assets sin pHash: reuso visual no verificable (fail-closed).")
    min_dist = int(th.get("min_hamming_distance", 10))
    max_reuse = int(th.get("max_reuse_in_window", 1))
    window = ctx.v._window(ctx.videos, int(th.get("history_window", 20)))
    near_videos, exact, closest = 0, False, None
    for item in window:
        item_assets = _assets(item) or []
        item_best = None
        for ch in cand_hashes:
            for ia in item_assets:
                d = hamming_distance(ch, ia.get("phash"))
                if d is not None and (item_best is None or d < item_best):
                    item_best = d
        if item_best is not None:
            closest = item_best if closest is None else min(closest, item_best)
            if item_best == 0:
                exact = True
            if item_best < min_dist:
                near_videos += 1
    details = {"closest_hamming_distance": closest,
               "near_duplicate_videos_in_window": near_videos,
               "history_compared": len(window)}
    if exact or near_videos > max_reuse:
        return ctx.res("VIS-02", "veto",
                       f"Fotograma reusado: casi-duplicado en {near_videos} de los "
                       f"últimos 20 (máx {max_reuse})"
                       + (", match exacto." if exact else "."), details)
    if near_videos >= 1:
        return ctx.res("VIS-02", "alerta",
                       f"pHash a distancia {closest} (<10) de un video reciente.",
                       details)
    return ctx.res("VIS-02", "pass",
                   f"pHash sin reuso (distancia mínima {closest}).", details)


def _metric(ctx: _Ctx, section: str, field_name: str) -> float | None:
    data = ctx.candidate.get(section)
    if not isinstance(data, dict):
        return None
    return _num(data.get(field_name))


def eval_vis_03(ctx: _Ctx) -> RuleResult:
    th = ctx.th("VIS-03")
    avg = _metric(ctx, "visual_metrics", "avg_seconds_between_visual_changes")
    static = _metric(ctx, "visual_metrics", "max_static_seconds")
    ssim = _metric(ctx, "visual_metrics", "max_consecutive_ssim")
    details = {"avg_seconds_between_visual_changes": avg,
               "max_static_seconds": static, "max_consecutive_ssim": ssim}
    problems = []
    if avg is None or avg > float(th.get("max_avg_seconds_between_visual_changes", 3.5)):
        problems.append(f"cambio visual promedio {avg} (>3.5s o ausente)")
    if static is None or static > float(th.get("max_static_seconds", 4.5)):
        problems.append(f"estático máximo {static} (>4.5s o ausente)")
    if ssim is None or ssim > float(th.get("max_consecutive_ssim", 0.92)):
        problems.append(f"SSIM consecutivo {ssim} (>0.92 o ausente)")
    if problems:
        return ctx.res("VIS-03", "alerta", "Dinámica débil: " + "; ".join(problems),
                       details)
    return ctx.res("VIS-03", "pass", "Dinámica visual dentro de umbrales.", details)


def eval_vis_04(ctx: _Ctx) -> RuleResult:
    th = ctx.th("VIS-04")
    tech = ctx.candidate.get("video_tech") or {}
    width, height = _num(tech.get("width")), _num(tech.get("height"))
    fps = _num(tech.get("fps"))
    watermark = _num(tech.get("watermark_confidence"))
    letterbox = _num(tech.get("letterbox_or_fake_border_ratio"))
    details = {"width": width, "height": height, "fps": fps,
               "watermark_confidence": watermark,
               "letterbox_or_fake_border_ratio": letterbox}
    if width != float(th.get("width", 1080)) or height != float(th.get("height", 1920)):
        return ctx.res("VIS-04", "veto",
                       f"Resolución {width}x{height}, master exige 1080x1920.", details)
    if fps is None or abs(fps - float(th.get("fps", 30))) > float(th.get("fps_tolerance", 1.0)):
        return ctx.res("VIS-04", "veto", f"FPS {fps}, master exige 30.", details)
    wm_veto = float(th.get("watermark_veto_confidence", th.get("max_watermark_confidence", 0.15)))
    if watermark is None or watermark > wm_veto:
        return ctx.res("VIS-04", "veto",
                       f"Watermark confianza {watermark} (>{wm_veto} o ausente).", details)
    if watermark > float(th.get("max_watermark_confidence", 0.15)):
        # Heurística «a calibrar» (marca fondos estáticos con detalle y el logo propio):
        # entre el umbral blando y el de veto es alerta para ojo humano, no veto.
        return ctx.res("VIS-04", "alerta",
                       f"Watermark heurístico {watermark}: revisar esquinas con ojo propio.",
                       details)
    dur = _num(ctx.candidate.get("duration_seconds")) or _num(tech.get("duration_seconds"))
    expected = _num(ctx.candidate.get("expected_duration_s"))
    details["duration_seconds"], details["expected_duration_s"] = dur, expected
    if expected is not None:
        tol = float(th.get("duration_tolerance_s", 0.2))
        if dur is None or abs(dur - expected) > tol:
            # Auditoría: un render que muere a mitad deja un MP4 válido y corto;
            # la costura del bucle (último fotograma = primero) se pierde.
            return ctx.res("VIS-04", "veto",
                           f"Duración {dur}s distinta de la esperada {expected}s (±{tol}).",
                           details)
    if letterbox is not None and letterbox > float(
            th.get("max_letterbox_or_fake_border_ratio", 0.05)):
        return ctx.res("VIS-04", "veto",
                       f"Letterbox/borde falso {letterbox:.2f} (>0.05).", details)
    return ctx.res("VIS-04", "pass", "1080x1920@30 sin watermark ni bordes.", details)


def eval_vis_05(ctx: _Ctx) -> RuleResult:
    th = ctx.th("VIS-05")
    motion = _metric(ctx, "visual_metrics", "opening_motion_score")
    margin = _metric(ctx, "visual_metrics", "subtitle_safe_margin_pct")
    details = {"opening_motion_score": motion, "subtitle_safe_margin_pct": margin}
    problems = []
    if motion is None or motion < float(th.get("min_opening_motion_score", 0.12)):
        problems.append(f"motion de apertura {motion} (<0.12 o ausente)")
    if margin is None or margin < float(th.get("min_subtitle_safe_margin_pct", 8.0)):
        problems.append(f"margen de subtítulo {margin}% (<8% o ausente)")
    if problems:
        return ctx.res("VIS-05", "alerta", "; ".join(problems), details)
    return ctx.res("VIS-05", "pass", "Apertura con motion y margen seguro.", details)


# --------------------------------------------------------------------------
# Evaluadores AUD
# --------------------------------------------------------------------------

def eval_aud_01(ctx: _Ctx) -> RuleResult:
    th = ctx.th("AUD-01")
    lufs = _metric(ctx, "audio_metrics", "integrated_lufs")
    peak = _metric(ctx, "audio_metrics", "true_peak_dbtp")
    rate = _metric(ctx, "audio_metrics", "sample_rate_hz")
    channels = _metric(ctx, "audio_metrics", "channels")
    details = {"integrated_lufs": lufs, "true_peak_dbtp": peak,
               "sample_rate_hz": rate, "channels": channels}
    min_audible = th.get("min_audible_lufs")
    if min_audible is not None and (lufs is None or lufs < float(min_audible)):
        # Auditoría: capture.mjs renderiza con anullsrc si falta mix.wav; un master
        # mudo tenía peak -inf (pasa) y solo 1-2 alertas: REVIEW, no BLOCK.
        return ctx.res("AUD-01", "veto",
                       f"Master sin voz o casi mudo: LUFS {lufs} < {min_audible} o no medido.",
                       details)
    if peak is None or peak > float(th.get("max_true_peak_dbtp", -1.5)):
        return ctx.res("AUD-01", "veto",
                       f"True peak {peak} dBTP supera -1.5 o no está medido.", details)
    problems = []
    if lufs is None or not (float(th.get("min_integrated_lufs", -14.5)) <= lufs
                            <= float(th.get("max_integrated_lufs", -13.5))):
        problems.append(f"LUFS {lufs} fuera de [-14.5, -13.5]")
    if rate != float(th.get("sample_rate_hz", 48000)):
        problems.append(f"sample rate {rate} != 48000")
    if channels != float(th.get("channels", 2)):
        problems.append(f"canales {channels} != 2 (estéreo)")
    if problems:
        return ctx.res("AUD-01", "alerta", "; ".join(problems), details)
    return ctx.res("AUD-01", "pass", f"LUFS {lufs}, peak {peak} dBTP, 48k estéreo.",
                   details)


def eval_aud_02(ctx: _Ctx) -> RuleResult:
    th = ctx.th("AUD-02")
    prosody = _metric(ctx, "audio_metrics", "prosody_variation_score")
    pauses = _metric(ctx, "audio_metrics", "natural_pauses_count")
    silence = _metric(ctx, "audio_metrics", "max_silence_seconds")
    details = {"prosody_variation_score": prosody,
               "natural_pauses_count": pauses, "max_silence_seconds": silence}
    problems = []
    if prosody is None or prosody < float(th.get("min_prosody_variation_score", 0.25)):
        problems.append(f"prosodia {prosody} (<0.25 o ausente)")
    if pauses is None or pauses < float(th.get("min_natural_pauses", 2)):
        problems.append(f"pausas naturales {pauses} (<2 o ausente)")
    if silence is None or silence > float(th.get("max_silence_seconds", 1.2)):
        problems.append(f"silencio máximo {silence}s (>1.2 o ausente)")
    if problems:
        return ctx.res("AUD-02", "alerta", "; ".join(problems), details)
    return ctx.res("AUD-02", "pass", "Prosodia natural dentro de umbrales.", details)


def eval_aud_03(ctx: _Ctx) -> RuleResult:
    th = ctx.th("AUD-03")
    bgm = ctx.candidate.get("bgm_track_id")
    if not bgm:
        return ctx.res("AUD-03", "alerta",
                       "Sin bgm_track_id declarado: reuso de BGM no verificable.")
    run = 1
    for item in reversed(ctx.videos):
        if item.get("bgm_track_id") == bgm:
            run += 1
        else:
            break
    window = ctx.v._window(ctx.videos, int(th.get("history_window", 20)))
    uses = sum(1 for i in window if i.get("bgm_track_id") == bgm) + 1
    details = {"bgm_track_id": bgm, "consecutive_run_if_published": run,
               "uses_in_window": uses}
    if run > int(th.get("max_consecutive_same_bgm", 1)):
        return ctx.res("AUD-03", "alerta",
                       f"BGM «{bgm}» se repetiría {run} veces seguidas.", details)
    if uses > int(th.get("max_uses_in_window", 3)):
        return ctx.res("AUD-03", "alerta",
                       f"BGM «{bgm}» llegaría a {uses} usos en 20 (máx 3).", details)
    return ctx.res("AUD-03", "pass", f"BGM «{bgm}» sin saturación.", details)


def eval_aud_04(ctx: _Ctx) -> RuleResult:
    """Divulgación IA en TODAS las redes (adaptación pablo, no solo YouTube)."""
    cand = ctx.candidate
    disclosed = cand.get("ai_disclosure_applied") is True
    detail_src = "ai_disclosure_applied"
    if not disclosed and isinstance(cand.get("ai_disclosure"), dict):
        disc = cand["ai_disclosure"]
        disclosed = (disc.get("applied") is True
                     or disc.get(ctx.platform) is True)
        detail_src = "ai_disclosure"
    if not disclosed:
        for flag in ("is_ai_generated", "isAiGenerated",
                     "contains_synthetic_media", "contains_ai_generated_content"):
            if cand.get(flag) is True:
                disclosed, detail_src = True, flag
                break
    if not disclosed:
        return ctx.res("AUD-04", "veto",
                       f"Sin divulgación de IA para {ctx.platform or 'la red'}: "
                       "obligatoria en las 4 redes (isAiGenerated/etiqueta IA).",
                       {"platform": ctx.platform})
    return ctx.res("AUD-04", "pass",
                   f"Divulgación IA aplicada en {ctx.platform} ({detail_src}).",
                   {"platform": ctx.platform, "source_field": detail_src})


# --------------------------------------------------------------------------
# Evaluadores MET
# --------------------------------------------------------------------------

def eval_met_01(ctx: _Ctx) -> RuleResult:
    th = ctx.th("MET-01")
    title = ctx.candidate.get("title")
    if not str(title or "").strip():
        return ctx.res("MET-01", "alerta", "Sin título (fail-closed).")
    window = ctx.v._window(ctx.videos, int(th.get("history_window", 20)))
    best = max((text_similarity(title, i.get("title")) for i in window),
               default=0.0)
    prefix_words = int(th.get("title_prefix_words", 2))
    prefix = normalize_words(title)[:prefix_words]
    same_prefix = sum(1 for i in window
                      if normalize_words(i.get("title"))[:prefix_words] == prefix
                      and prefix)
    details = {"max_title_similarity": round(best, 4), "prefix": " ".join(prefix),
               "same_prefix_in_window": same_prefix}
    if best > float(th.get("max_title_similarity", 0.7)):
        return ctx.res("MET-01", "alerta",
                       f"Título demasiado parecido a uno reciente: {best:.3f} > 0.70.",
                       details)
    siblings = ctx.candidate.get("metadatos_hermanos") or {}
    if isinstance(siblings, dict):
        sib = {k: text_similarity(title, (v or {}).get("title") if isinstance(v, dict) else v)
               for k, v in siblings.items() if k != ctx.platform}
        details["similitud_hermanos"] = {k: round(v, 4) for k, v in sib.items()}
        worst = max(sib.items(), key=lambda kv: kv[1], default=(None, 0.0))
        if worst[1] > float(th.get("max_title_similarity", 0.7)):
            return ctx.res("MET-01", "alerta",
                           f"Metadatos no únicos por red: título igual al de {worst[0]} "
                           f"({worst[1]:.2f}).", details)
    if same_prefix > int(th.get("max_same_prefix_in_window", 2)):
        return ctx.res("MET-01", "alerta",
                       f"Prefijo de título «{' '.join(prefix)}» ya va "
                       f"{same_prefix} veces en 20 (máx 2).", details)
    return ctx.res("MET-01", "pass", f"Título fresco (similitud {best:.3f}).", details)


def eval_met_02(ctx: _Ctx) -> RuleResult:
    th = ctx.th("MET-02")
    desc = ctx.candidate.get("description")
    hashtags = ctx.candidate.get("hashtags")
    n_tags = len(hashtags) if isinstance(hashtags, list) else None
    window = ctx.v._window(ctx.videos, int(th.get("history_window", 20)))
    best = (max((text_similarity(desc, i.get("description")) for i in window),
                default=0.0) if str(desc or "").strip() else None)
    details = {"max_description_similarity": None if best is None else round(best, 4),
               "hashtags_count": n_tags}
    problems = []
    if best is None:
        problems.append("sin descripción")
    elif best > float(th.get("max_description_similarity", 0.75)):
        problems.append(f"descripción parecida a una reciente: {best:.3f} > 0.75")
    if n_tags is None or not (int(th.get("min_hashtags", 3)) <= n_tags
                              <= int(th.get("max_hashtags", 5))):
        problems.append(f"hashtags {n_tags} fuera de 3-5")
    if problems:
        return ctx.res("MET-02", "alerta", "; ".join(problems), details)
    return ctx.res("MET-02", "pass", "Descripción y hashtags dentro de umbrales.",
                   details)


def eval_met_03(ctx: _Ctx) -> RuleResult:
    th = ctx.th("MET-03")
    score = _num(ctx.candidate.get("promise_alignment_score"))
    if score is None or score < float(th.get("min_promise_alignment_score", 0.75)):
        return ctx.res("MET-03", "alerta",
                       f"promise_alignment_score {score} (<0.75 o ausente, fail-closed).",
                       {"promise_alignment_score": score})
    return ctx.res("MET-03", "pass", f"Promesa del título cumplida ({score:.2f}).",
                   {"promise_alignment_score": score})


# --------------------------------------------------------------------------
# Evaluadores PUB
# --------------------------------------------------------------------------

def eval_pub_01(ctx: _Ctx) -> RuleResult:
    th = ctx.th("PUB-01")
    platform = ctx.platform
    limits = th.get(platform)
    if not isinstance(limits, dict):
        return ctx.res("PUB-01", "veto",
                       f"Plataforma «{platform}» sin límites PUB-01 en el spec "
                       "(fail-closed).", {"platform": platform})
    override = (th.get("surface_overrides") or {}).get(f"{platform}:{ctx.surface}")
    if isinstance(override, dict):
        limits = override
    max_posts = int(limits.get("max_posts_per_24h", 0))
    min_hours = float(limits.get("min_hours_between_posts", 0))
    # Auditoría: parrilla fija a 24 h exactas. Si ayer 12:30 salió 12:30:40
    # (rezago normal de Metricool), hoy 12:30 veía 3 posts en 24 h y se VETABA;
    # 16:30 real 16:31 vetaba 19:00 (2,48 h < 2,5). Tolerancia de rezago.
    tol_h = float(th.get("slot_tolerance_minutes", 0)) / 60.0
    when = ctx.scheduled_at()
    recent: list[datetime] = []
    for item in ctx.history:
        if item.get("platform") != platform:
            continue
        # IG feed: los Trial Reels van aparte y no cuentan contra el feed.
        if (platform == "instagram_reels" and ctx.surface == "feed"
                and item.get("surface") == "trial_reels"):
            continue
        raw_ts = item.get("published_at") or item.get("scheduled_at")
        if not raw_ts:
            continue
        try:
            ts = parse_iso_utc(raw_ts)
        except ValueError:
            continue
        if when - timedelta(hours=24) + timedelta(hours=tol_h) < ts <= when:
            recent.append(ts)
    details = {"platform": platform, "surface": ctx.surface,
               "posts_last_24h": len(recent), "max_posts_per_24h": max_posts,
               "min_hours_between_posts": min_hours,
               "scheduled_at": when.isoformat()}
    if len(recent) >= max_posts:
        return ctx.res("PUB-01", "veto",
                       f"{platform}: ya van {len(recent)} posts en 24h "
                       f"(máx {max_posts}).", details)
    if recent:
        gap_h = (when - max(recent)).total_seconds() / 3600.0
        details["hours_since_last_post"] = round(gap_h, 3)
        if gap_h < min_hours - tol_h:
            return ctx.res("PUB-01", "veto",
                           f"{platform}: solo {gap_h:.2f}h desde el último post "
                           f"(mínimo {min_hours}h).", details)
    return ctx.res("PUB-01", "pass",
                   f"{platform}: {len(recent)}/{max_posts} en 24h, espaciado ok.",
                   details)


def eval_pub_02(ctx: _Ctx) -> RuleResult:
    th = ctx.th("PUB-02")
    allowed = [str(m).lower() for m in th.get("allowed_auth_methods", [])]
    method = str(ctx.candidate.get("publishing_auth_method")
                 or ctx.candidate.get("auth_method") or "").lower()
    if method not in allowed:
        return ctx.res("PUB-02", "veto",
                       f"Método de publicación «{method or 'ausente'}» no es vía "
                       f"oficial permitida {allowed} (fail-closed).",
                       {"publishing_auth_method": method or None})
    return ctx.res("PUB-02", "pass", f"Publicación por vía oficial: {method}.",
                   {"publishing_auth_method": method})


def _retention_of(item: dict[str, Any]) -> float | None:
    """retention_rate como fracción 0..1 (% visto = avg_watch/duración).
    Si llega en porcentaje (>1,5) se normaliza: 34.4 -> 0.344."""
    value = _num(item.get("retention_rate"))
    if value is None and isinstance(item.get("analytics"), dict):
        value = _num(item["analytics"].get("retention_rate"))
    if value is not None and value > 1.5:
        value = value / 100.0
    return value


def _retention_index_of(item: dict[str, Any]) -> float | None:
    """Índice de retención vs mediana propia (lo escribe el analista desde engine v2)."""
    value = _num(item.get("retention_index"))
    if value is None and isinstance(item.get("analytics"), dict):
        value = _num(item["analytics"].get("retention_index"))
    return value


def eval_pub_03(ctx: _Ctx) -> RuleResult:
    """Breaker de retención.

    FIX del bug detectado en extracción 08: `consecutive_low_retention`
    vive en thresholds, NO en window. Se lee de thresholds con fallback
    a history_window solo si el umbral no existe.
    """
    th = ctx.th("PUB-03")
    needed = th.get("consecutive_low_retention")
    if needed is None:  # fallback documentado, nunca la fuente primaria
        needed = th.get("history_window", 3)
    needed = int(needed)
    low = float(th.get("low_retention_threshold", 0.30))
    low_idx = th.get("low_retention_index")
    same_platform = [i for i in ctx.history
                     if not ctx.platform or i.get("platform") in (ctx.platform, None)]
    # Auditoría: un Short de 60 s promedia ~25-35% visto (día 1 IG: 26,7% y 34,4%).
    # Pausar una red por «3 seguidos <0,30 absoluto» congelaba la red por un valor
    # NORMAL. Con índice relativo disponible manda el índice; el absoluto solo
    # vigila catástrofe (low_retention_threshold calibrado a 0,15).
    idxs = [r for r in (_retention_index_of(i) for i in same_platform) if r is not None]
    rates = [r for r in (_retention_of(i) for i in same_platform) if r is not None]
    use_index = low_idx is not None and len(idxs) >= needed
    series = idxs if use_index else rates
    limit = float(low_idx) if use_index else low
    details = {"consecutive_low_retention_required": needed,
               "metric": "retention_index" if use_index else "retention_rate",
               "low_threshold": limit,
               "retention_samples": len(series),
               "last_values": series[-needed:] if series else []}
    if len(series) < needed:
        return ctx.res("PUB-03", "pass",
                       f"Retención: {len(series)} muestras, breaker necesita "
                       f"{needed} seguidas (sin evidencia no pausa).", details)
    if all(r < limit for r in series[-needed:]):
        return ctx.res("PUB-03", "pausa",
                       f"Retención baja {needed} videos seguidos "
                       f"({series[-needed:]}, umbral {limit}): PAUSA {ctx.platform}.",
                       details)
    return ctx.res("PUB-03", "pass", "Retención sin racha baja.", details)


def eval_pub_04(ctx: _Ctx) -> RuleResult:
    th = ctx.th("PUB-04")
    state = ctx.platform_state
    if isinstance(state.get(ctx.platform), dict):
        state = state[ctx.platform]
    if not state:
        return ctx.res("PUB-04", "alerta",
                       "Sin platform_state: estado de cuenta no verificado "
                       "(fail-closed, revisar a mano).", {"platform": ctx.platform})
    status = str(state.get("account_status", "")).lower()
    healthy = [str(s).lower() for s in th.get("healthy_account_statuses", [])]
    reach_drop = _num(state.get("reach_drop_ratio"))
    strikes = _num(state.get("policy_strikes"))
    details = {"platform": ctx.platform, "account_status": status or None,
               "reach_drop_ratio": reach_drop, "policy_strikes": strikes}
    if status and status not in healthy:
        return ctx.res("PUB-04", "pausa",
                       f"Cuenta {ctx.platform} en estado «{status}»: PAUSA.", details)
    if reach_drop is not None and reach_drop >= float(th.get("max_reach_drop_ratio", 0.5)):
        return ctx.res("PUB-04", "pausa",
                       f"Caída de alcance {reach_drop:.0%} en {ctx.platform}: PAUSA.",
                       details)
    if strikes is not None and strikes > float(th.get("max_policy_strikes", 0)):
        return ctx.res("PUB-04", "pausa",
                       f"{int(strikes)} strike(s) de política en {ctx.platform}: PAUSA.",
                       details)
    if not status:
        return ctx.res("PUB-04", "alerta",
                       "platform_state sin account_status (fail-closed).", details)
    return ctx.res("PUB-04", "pass", f"Cuenta {ctx.platform} saludable.", details)


EVALUATORS: dict[str, Callable[[_Ctx], RuleResult]] = {
    "SCR-01": eval_scr_01, "SCR-02": eval_scr_02,
    "SCR-03": eval_scr_03, "SCR-04": eval_scr_04,
    "VIS-01": eval_vis_01, "VIS-02": eval_vis_02,
    "VIS-03": eval_vis_03, "VIS-04": eval_vis_04, "VIS-05": eval_vis_05,
    "AUD-01": eval_aud_01, "AUD-02": eval_aud_02,
    "AUD-03": eval_aud_03, "AUD-04": eval_aud_04,
    "MET-01": eval_met_01, "MET-02": eval_met_02, "MET-03": eval_met_03,
    "PUB-01": eval_pub_01, "PUB-02": eval_pub_02,
    "PUB-03": eval_pub_03, "PUB-04": eval_pub_04,
}


# --------------------------------------------------------------------------
# CLI
# --------------------------------------------------------------------------

def _load_json(path: Path) -> Any:
    return json.loads(path.read_text(encoding="utf-8"))


def load_history_payload(payload: Any) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    """Acepta lista pelada o {videos: [...], platform_state: {...}}."""
    if isinstance(payload, dict):
        return list(payload.get("videos", [])), dict(payload.get("platform_state", {}))
    if isinstance(payload, list):
        return list(payload), {}
    raise ValueError("history debe ser lista o dict {videos, platform_state}")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Validador pre-publicación «Ahora ya lo sabes» (20 reglas).")
    parser.add_argument("--spec", type=Path,
                        default=Path(__file__).with_name("validator_spec.json"))
    parser.add_argument("--candidate", type=Path, required=True)
    parser.add_argument("--history", type=Path, default=None)
    parser.add_argument("--platform-state", type=Path, default=None,
                        help="JSON opcional; si no, se toma de history.platform_state")
    parser.add_argument("--now", type=str, default=None, help="ISO-8601 (tests)")
    args = parser.parse_args(argv)

    try:
        spec = _load_json(args.spec)
        candidate = _load_json(args.candidate)
        history, platform_state = [], {}
        if args.history:
            history, platform_state = load_history_payload(_load_json(args.history))
        if args.platform_state:
            platform_state = _load_json(args.platform_state)
        validator = PrePublishValidator(spec)
        report = validator.evaluate(
            candidate, history=history, platform_state=platform_state,
            now=parse_iso_utc(args.now) if args.now else None)
    except Exception as exc:  # fail-closed también en la CLI
        print(json.dumps({"verdict": "BLOCK", "exit_code": 20,
                          "error": f"fail-closed: {exc!r}"},
                         indent=2, ensure_ascii=False))
        return EXIT_CODES["BLOCK"]

    print(json.dumps(report.to_dict(), indent=2, ensure_ascii=False))
    return report.exit_code


if __name__ == "__main__":
    sys.exit(main())
