#!/usr/bin/env python3
"""Orquestador de publicación (versión adaptada y simplificada).

Integra media_analyzer + pre_publish_validator + schedule_config.
Referencia: orquestador Neón extracción 10 (29KB descargado), recreado
más corto para el pipeline real, no copia ciega.

IMPORTANTE: el schedule_config.neon-propuesta.json es PROPUESTA pendiente
de la palabra de pablo. Los horarios vigentes mandan: 12:30/16:30/19:00
Bogotá, 3 diarios, solo con OK de pablo al paquete de la mañana. Este
orquestador NO publica nada: decide (acción + exit code) y, si un circuit
breaker dispara, deja lockfile de pausa por red.

Acciones / exit codes:
  PUBLISH_NOW 0 | SCHEDULED 1 | REVIEW 10 | BLOCK 20 | PAUSE_PIPELINE 30
(Slot diferido por ventana 24h/espaciado sale como SCHEDULED con
slot.deferred=true y motivos; el validador sigue mandando el veredicto.)
"""
from __future__ import annotations

import argparse
import copy
import hashlib
import json
import sys
from dataclasses import asdict, dataclass, field
from datetime import date, datetime, time, timedelta, timezone
from pathlib import Path
from typing import Any
from zoneinfo import ZoneInfo

sys.path.insert(0, str(Path(__file__).resolve().parent))
import media_analyzer as ma  # noqa: E402
import pre_publish_validator as ppv  # noqa: E402

ACTION_EXIT_CODES = {"PUBLISH_NOW": 0, "SCHEDULED": 1, "REVIEW": 10,
                     "BLOCK": 20, "PAUSE_PIPELINE": 30}
WEEKDAY_KEYS = ("monday", "tuesday", "wednesday", "thursday",
                "friday", "saturday", "sunday")
VIGENTE_NOTE = ("schedule_config es PROPUESTA Neón pendiente de la palabra de "
                "pablo; vigentes 12:30/16:30/19:00 Bogotá con OK del paquete "
                "de la mañana. Esto no publica nada.")


@dataclass
class SlotResolution:
    platform: str
    piece: str
    slot_role: str
    surface: str
    iso_date: str
    base_time_local: str
    jitter_minutes: int
    nominal_scheduled_at_local: str
    effective_scheduled_at_local: str
    effective_scheduled_at_utc: str
    deferred: bool
    deferral_reasons: list[str] = field(default_factory=list)


@dataclass
class OrchestrationResult:
    video_id: str
    platform: str
    piece: str
    surface: str
    evaluated_at_local: str
    action: str
    validator_verdict: str | None
    slot: SlotResolution | None
    pause_lock_path: str | None
    audit_report: dict[str, Any] | None
    notes: list[str] = field(default_factory=list)

    @property
    def exit_code(self) -> int:
        return ACTION_EXIT_CODES[self.action]

    def to_dict(self) -> dict[str, Any]:
        return {
            "video_id": self.video_id, "platform": self.platform,
            "piece": self.piece, "surface": self.surface,
            "evaluated_at_local": self.evaluated_at_local,
            "action": self.action, "exit_code": self.exit_code,
            "validator_verdict": self.validator_verdict,
            "slot": asdict(self.slot) if self.slot else None,
            "pause_lock_path": self.pause_lock_path,
            "audit_report": self.audit_report, "notes": self.notes,
        }


class ScheduleEngine:
    """Calendario propuesta: cascada + jitter SHA-256 + ventana móvil 24h."""

    def __init__(self, config: dict[str, Any]) -> None:
        self.config = config
        self.tz_name = config.get("timezone", "America/Bogota")
        self.tz = ZoneInfo(self.tz_name)
        self.jitter = config["jitter_policy"]
        self.rolling = config["rolling_24h_policy"]
        self.platforms = config["platforms"]
        self.weekly = config["weekly_schedule"]
        self.batch_ops = config.get("batch_operations", {})

    @classmethod
    def from_file(cls, path: Path) -> "ScheduleEngine":
        return cls(json.loads(path.read_text(encoding="utf-8")))

    @property
    def is_proposal(self) -> bool:
        return "propuesta" in str(self.config.get("estado", ""))

    def compute_jitter_minutes(self, target_date: date, platform: str,
                               piece: str, surface: str) -> int:
        if not self.jitter.get("enabled", True):
            return 0
        lo, hi = int(self.jitter["min_minutes"]), int(self.jitter["max_minutes"])
        if hi < lo:
            raise ValueError("jitter_policy: max_minutes < min_minutes")
        seed = self.jitter.get(
            "seed_template", "{iso_date}:{platform}:{piece}:{surface}").format(
            iso_date=target_date.isoformat(), platform=platform,
            piece=piece, surface=surface)
        digest = hashlib.sha256(seed.encode("utf-8")).digest()
        return lo + int.from_bytes(digest[:8], "big") % (hi - lo + 1)

    def get_day_slots(self, target_date: date, platform: str,
                      available_pieces: int | None = None) -> list[dict[str, str]]:
        day_cfg = self.weekly[WEEKDAY_KEYS[target_date.weekday()]]
        slots = [dict(s) for s in day_cfg["slots"][platform]]
        if available_pieces == 2 and len(slots) == 3:
            down = self.batch_ops["downgrade_from_3_to_2"]
            remap = down.get("remap_available_pieces", {})
            kept = []
            for slot in slots:
                if slot["slot_role"] == down["drop_slot_role"]:
                    continue
                slot["piece"] = remap.get(slot["slot_role"], slot["piece"])
                kept.append(slot)
            return kept
        return slots

    def _events(self, history: list[dict[str, Any]],
                platform: str) -> list[tuple[datetime, str]]:
        valid = set(self.rolling.get("count_statuses", ["PUBLISHED", "IN_FLIGHT"]))
        out = []
        for item in history:
            if item.get("platform") != platform:
                continue
            if item.get("status", "PUBLISHED") not in valid:
                continue
            raw = item.get("published_at") or item.get("scheduled_at")
            if not raw:
                continue
            try:
                out.append((ppv.parse_iso_utc(raw), str(item.get("surface", "feed"))))
            except ValueError:
                continue
        return sorted(out)

    def resolve_slot(self, target_date: date, platform: str, piece: str,
                     history: list[dict[str, Any]],
                     available_pieces: int | None = None) -> SlotResolution:
        if platform not in self.platforms:
            raise ValueError(f"Plataforma no configurada: {platform}")
        slots = self.get_day_slots(target_date, platform, available_pieces)
        slot = next((s for s in slots if s["piece"] == piece), None)
        if slot is None:
            raise ValueError(
                f"Pieza '{piece}' no existe el {target_date} para {platform}; "
                f"disponibles: {[s['piece'] for s in slots]}")
        hour, minute = map(int, slot["base_time"].split(":"))
        base_local = datetime.combine(target_date, time(hour, minute), tzinfo=self.tz)
        surface = slot["surface"]
        jitter = self.compute_jitter_minutes(target_date, platform, piece, surface)
        nominal_local = base_local + timedelta(minutes=jitter)
        effective_utc = nominal_local.astimezone(timezone.utc)

        cfg = self.platforms[platform]
        window_h = float(self.rolling.get("window_hours", 24.0))
        buffer_delta = timedelta(minutes=int(self.rolling.get("safety_buffer_minutes", 5)))
        caps = [
            ("global", int(cfg["max_posts_rolling_24h"]), None),
            (f"surface_{surface}",
             int(cfg["per_surface_limits_24h"][surface]), surface),
        ]
        spacings = [
            ("global", timedelta(hours=float(cfg["min_spacing_hours"])), None),
            (f"surface_{surface}",
             timedelta(hours=float(cfg["min_spacing_hours_by_surface"][surface])),
             surface),
        ]
        events = self._events(history, platform)
        reasons: list[str] = []

        for _ in range(48):  # diferimiento iterativo acotado
            pushed_to: datetime | None = None
            window_start = effective_utc - timedelta(hours=window_h)
            for label, cap, only_surface in caps:
                in_win = [ts for ts, sf in events
                          if window_start < ts <= effective_utc
                          and (only_surface is None or sf == only_surface)]
                if len(in_win) >= cap:
                    candidate = min(in_win) + timedelta(hours=window_h) + buffer_delta
                    if candidate > effective_utc:
                        pushed_to = candidate
                        reasons.append(f"{label}_rolling_24h_cap({len(in_win)}/{cap})")
                        break
            if pushed_to is None:
                for label, spacing, only_surface in spacings:
                    close = [ts for ts, sf in events
                             if abs(effective_utc - ts) < spacing
                             and (only_surface is None or sf == only_surface)]
                    if close:
                        candidate = max(close) + spacing + buffer_delta
                        if candidate > effective_utc:
                            pushed_to = candidate
                            reasons.append(f"{label}_min_spacing")
                            break
            if pushed_to is None:
                break
            effective_utc = pushed_to

        effective_local = effective_utc.astimezone(self.tz)
        return SlotResolution(
            platform=platform, piece=piece, slot_role=slot["slot_role"],
            surface=surface, iso_date=target_date.isoformat(),
            base_time_local=slot["base_time"], jitter_minutes=jitter,
            nominal_scheduled_at_local=nominal_local.isoformat(),
            effective_scheduled_at_local=effective_local.isoformat(),
            effective_scheduled_at_utc=effective_utc.isoformat(),
            deferred=effective_utc > nominal_local.astimezone(timezone.utc),
            deferral_reasons=sorted(set(reasons)))

    def build_daily_cascade_plan(self, target_date: date,
                                 history: list[dict[str, Any]],
                                 available_pieces: int | None = None
                                 ) -> list[SlotResolution]:
        working = list(history)
        planned: list[SlotResolution] = []
        cascade = self.config.get("cross_platform_cascade_order",
                                  list(self.platforms.keys()))
        jobs = []
        for idx, platform in enumerate(cascade):
            for slot in self.get_day_slots(target_date, platform, available_pieces):
                jobs.append((slot["base_time"], idx, platform, slot["piece"]))
        for _base, _idx, platform, piece in sorted(jobs):
            res = self.resolve_slot(target_date, platform, piece, working,
                                    available_pieces)
            planned.append(res)
            working.append({
                "video_id": f"planned_{res.iso_date}_{platform}_{piece}",
                "platform": platform, "surface": res.surface,
                "status": "IN_FLIGHT",
                "published_at": res.effective_scheduled_at_utc})
        return planned


class PublishOrchestrator:
    def __init__(self, schedule_engine: ScheduleEngine,
                 validator_spec: dict[str, Any], state_dir: Path) -> None:
        self.scheduler = schedule_engine
        self.validator = ppv.PrePublishValidator(validator_spec)
        self.state_dir = state_dir
        self.state_dir.mkdir(parents=True, exist_ok=True)

    def pause_lock_path(self, platform: str) -> Path:
        return self.state_dir / f"pause_{platform}.lock.json"

    def write_pause_lock(self, platform: str, video_id: str,
                         report: dict[str, Any], now_local: datetime) -> Path:
        lock = self.pause_lock_path(platform)
        lock.write_text(json.dumps({
            "platform": platform,
            "paused_at_local": now_local.isoformat(),
            "triggered_by_video_id": video_id,
            "failed_rules": report.get("failed_rules", []),
            "recovery_protocol": (
                "Auditar estado de la cuenta, fase canario y borrar este "
                "lockfile solo al cumplir criterios de salida (palabra de pablo)."),
        }, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        return lock

    def run_single(self, platform: str, piece: str, target_date: date,
                   candidate_base: dict[str, Any],
                   history: list[dict[str, Any]],
                   platform_state: dict[str, Any],
                   video_path: Path | None = None,
                   default_origin: str = "original",
                   available_pieces: int | None = None,
                   now_utc: datetime | None = None,
                   ignore_pause_lock: bool = False,
                   ready_window_minutes: int = 2
                   ) -> tuple[OrchestrationResult, dict[str, Any]]:
        eval_utc = now_utc or datetime.now(timezone.utc)
        eval_local = eval_utc.astimezone(self.scheduler.tz)
        video_id = str(candidate_base.get("video_id", "unknown"))
        notes: list[str] = [VIGENTE_NOTE] if self.scheduler.is_proposal else []

        lock = self.pause_lock_path(platform)
        if lock.is_file() and not ignore_pause_lock:
            return OrchestrationResult(
                video_id, platform, piece,
                str(candidate_base.get("surface", "unknown")),
                eval_local.isoformat(), "PAUSE_PIPELINE", "PAUSE_PIPELINE",
                None, str(lock), None,
                notes + [f"Cola bloqueada por lockfile activo: {lock.name}. "
                         "Diagnóstico + palabra de pablo antes de borrarlo."],
            ), candidate_base

        slot = self.scheduler.resolve_slot(target_date, platform, piece,
                                           history, available_pieces)
        if slot.deferred:
            notes.append(f"Slot diferido a {slot.effective_scheduled_at_local} "
                         f"por: {', '.join(slot.deferral_reasons)}.")

        candidate = copy.deepcopy(candidate_base)
        if video_path is not None:
            extracted = ma.analyze_mp4(video_path, default_origin=default_origin)
            candidate = ma.merge_into_candidate(candidate, extracted)
            notes.append(f"Métricas extraídas de {video_path.name} "
                         f"({len(candidate.get('visual_assets', []))} assets).")
        candidate["platform"] = platform
        candidate["surface"] = slot.surface
        candidate["scheduled_at"] = slot.effective_scheduled_at_utc

        report = self.validator.evaluate(candidate, history=history,
                                         platform_state=platform_state,
                                         now=eval_utc)
        report_dict = report.to_dict()
        pause_path = None
        if report.verdict == "PAUSE_PIPELINE":
            action = "PAUSE_PIPELINE"
            pause_path = str(self.write_pause_lock(platform, video_id,
                                                   report_dict, eval_local))
            notes.append(f"Circuit breaker: lockfile creado en {pause_path}.")
        elif report.verdict in ("BLOCK", "REVIEW"):
            action = report.verdict
        else:
            effective = ppv.parse_iso_utc(slot.effective_scheduled_at_utc)
            action = ("PUBLISH_NOW"
                      if effective <= eval_utc + timedelta(minutes=ready_window_minutes)
                      else "SCHEDULED")

        return OrchestrationResult(
            video_id, platform, piece, slot.surface, eval_local.isoformat(),
            action, report.verdict, slot, pause_path, report_dict, notes,
        ), candidate


def load_history_file(path: Path) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    return ppv.load_history_payload(json.loads(path.read_text(encoding="utf-8")))


def main(argv: list[str] | None = None) -> int:
    here = Path(__file__).resolve().parent
    parser = argparse.ArgumentParser(
        description="Orquestador analyzer+validator+schedule (propuesta Neón).")
    sub = parser.add_subparsers(dest="command", required=True)

    p_plan = sub.add_parser("plan", help="Cascada diaria propuesta de las 4 redes.")
    p_plan.add_argument("--schedule", type=Path,
                        default=here / "schedule_config.neon-propuesta.json")
    p_plan.add_argument("--history", type=Path, default=None)
    p_plan.add_argument("--date", type=str, default=None)
    p_plan.add_argument("--available-pieces", type=int, choices=(2, 3), default=None)

    p_run = sub.add_parser("run", help="Evalúa un candidato para red + pieza.")
    p_run.add_argument("--schedule", type=Path,
                       default=here / "schedule_config.neon-propuesta.json")
    p_run.add_argument("--spec", type=Path, default=here / "validator_spec.json")
    p_run.add_argument("--history", type=Path, required=True)
    p_run.add_argument("--candidate", type=Path, required=True)
    p_run.add_argument("--video", type=Path, default=None)
    p_run.add_argument("--platform", required=True,
                       choices=("facebook_reels", "youtube_shorts",
                                "tiktok", "instagram_reels"))
    p_run.add_argument("--piece", required=True, choices=("A", "B", "C"))
    p_run.add_argument("--date", type=str, default=None)
    p_run.add_argument("--available-pieces", type=int, choices=(2, 3), default=None)
    p_run.add_argument("--default-origin", default="original",
                       choices=("original", "transformado_con_licencia", "terceros"))
    p_run.add_argument("--state-dir", type=Path, default=Path(".pipeline_state"))
    p_run.add_argument("--ignore-pause-lock", action="store_true",
                       help="Fase canario: evaluar aunque haya lockfile de pausa")
    p_run.add_argument("--out-candidate", type=Path, default=None)
    p_run.add_argument("--out-report", type=Path, default=None)

    args = parser.parse_args(argv)
    engine = ScheduleEngine.from_file(args.schedule)
    target_date = (date.fromisoformat(args.date) if args.date
                   else datetime.now(engine.tz).date())
    history, platform_state = ([], {})
    if getattr(args, "history", None):
        history, platform_state = load_history_file(args.history)

    if args.command == "plan":
        plan = engine.build_daily_cascade_plan(target_date, history,
                                               args.available_pieces)
        print(json.dumps({
            "estado_schedule": engine.config.get("estado"),
            "vigente_actual": engine.config.get("vigente_actual"),
            "fecha": target_date.isoformat(),
            "slots": [asdict(s) for s in plan],
        }, indent=2, ensure_ascii=False))
        return 0

    spec = json.loads(args.spec.read_text(encoding="utf-8"))
    candidate_base = json.loads(args.candidate.read_text(encoding="utf-8"))
    orchestrator = PublishOrchestrator(engine, spec, args.state_dir)
    result, enriched = orchestrator.run_single(
        platform=args.platform, piece=args.piece, target_date=target_date,
        candidate_base=candidate_base, history=history,
        platform_state=platform_state, video_path=args.video,
        default_origin=args.default_origin,
        available_pieces=args.available_pieces,
        ignore_pause_lock=args.ignore_pause_lock)

    if args.out_candidate:
        args.out_candidate.write_text(
            json.dumps(enriched, indent=2, ensure_ascii=False) + "\n",
            encoding="utf-8")
    output = json.dumps(result.to_dict(), indent=2, ensure_ascii=False)
    if args.out_report:
        args.out_report.write_text(output + "\n", encoding="utf-8")
    print(output)
    return result.exit_code


if __name__ == "__main__":
    sys.exit(main())
