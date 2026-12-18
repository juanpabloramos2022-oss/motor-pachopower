#!/usr/bin/env python3
"""Bóveda $0 de estadísticas de «Ahora ya lo sabes».

Lee Buffer (solo lectura) mediante el helper del conector custom.buffer,
guarda snapshots JSON con fecha America/Bogota y deriva métricas solo
cuando los campos existen. Nunca inventa datos: sin posts, videos={}.
"""
import argparse
import importlib.util
import json
import os
import re
import sys
import tempfile
from datetime import datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

TZ = ZoneInfo("America/Bogota")
MILESTONES = (1, 3, 7, 14, 30)
HELPER = Path.home() / "workspace/custom-connectors/custom.buffer/bin/buffer.py"
ROOT = Path(__file__).resolve().parent


def load_graphql():
    spec = importlib.util.spec_from_file_location("buffer_helper", HELPER)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module.graphql


def atomic_write_json(path: Path, payload) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=str(path.parent), suffix=".tmp")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            json.dump(payload, fh, ensure_ascii=False, indent=2)
            fh.write("\n")
        os.replace(tmp, path)
    finally:
        if os.path.exists(tmp):
            os.unlink(tmp)


def parse_dt(value):
    if not value:
        return None
    try:
        return datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    except ValueError:
        return None


def metric_map(metrics):
    out = {}
    for m in metrics or []:
        if isinstance(m, dict) and m.get("type") is not None:
            out[str(m["type"])] = m.get("value")
    return out


def first_number(values, keys):
    for key in keys:
        value = values.get(key)
        if isinstance(value, (int, float)) and not isinstance(value, bool):
            return float(value), key
    return None, None


def derive(metrics):
    """Deriva solo con campos presentes; lo ausente queda null con motivo."""
    values = metric_map(metrics)
    views, views_source = first_number(values, ("views", "impressions", "reach"))
    shares, _ = first_number(values, ("shares", "reposts"))
    followers, followers_source = first_number(
        values, ("follows", "followers", "newFollowers", "subscribers", "newSubscribers")
    )
    avg_watch, _ = first_number(values, ("averageTimeWatched", "averageWatchTime"))
    duration, _ = first_number(
        values, ("videoDuration", "duration", "durationSeconds", "videoLength")
    )
    completion, completion_source = first_number(
        values,
        ("fullVideoWatchedRate", "watchedFullVideoRate", "watchedFullVideo",
         "completionRate", "videoCompletionRate"),
    )
    retention, retention_source = first_number(
        values, ("retentionRate", "videoViewRetention", "audienceRetention")
    )

    def pct(value):
        if value is None:
            return None
        return round(value * 100, 4) if 0 <= value <= 1 else round(value, 4)

    if retention is None and avg_watch is not None and duration:
        retention = avg_watch / duration * 100
        retention_source = "averageTimeWatched/duration"
    else:
        retention = pct(retention)

    def per_1000(numerator):
        if numerator is None or not views:
            return None
        return round(numerator / views * 1000, 4)

    return {
        "views": views,
        "views_source": views_source,
        "retention_pct": round(retention, 4) if retention is not None else None,
        "retention_source": retention_source,
        "completion_pct": pct(completion),
        "completion_source": completion_source,
        "shares_per_1000_views": per_1000(shares),
        "followers_per_1000_views": per_1000(followers),
        "followers_source": followers_source,
        "average_time_watched_seconds": avg_watch,
        "notes": "null = campo no reportado por Buffer; no se estima ni se rellena.",
    }


def safe_id(value):
    return re.sub(r"[^A-Za-z0-9._-]+", "_", str(value))[:120] or "sin-id"


POSTS_QUERY = """
query GetPostsWithMetrics($organizationId: OrganizationId!, $channelId: ChannelId!, $after: String) {
  posts(first: 50, after: $after, input: {
    organizationId: $organizationId
    filter: { status: [sent], channelIds: [$channelId] }
  }) {
    edges { node { id text dueAt channelId metrics { type name value unit } metricsUpdatedAt } }
    pageInfo { endCursor hasNextPage }
  }
}
"""


def fetch_posts(graphql, organization_id, channel_id):
    posts, after = [], None
    while True:
        variables = {"organizationId": organization_id, "channelId": channel_id}
        if after:
            variables["after"] = after
        result = graphql(POSTS_QUERY, variables)
        if result.get("errors"):
            raise RuntimeError(f"Buffer GraphQL errors: {result['errors']}")
        connection = (result.get("data") or {}).get("posts") or {}
        for edge in connection.get("edges") or []:
            if edge.get("node"):
                posts.append(edge["node"])
        page = connection.get("pageInfo") or {}
        if not page.get("hasNextPage") or not page.get("endCursor"):
            return posts
        after = page["endCursor"]


def snapshot(root: Path = ROOT) -> dict:
    graphql = load_graphql()
    now_bogota = datetime.now(TZ)
    account_result = graphql(
        "query GetOrganizations { account { id name email timezone organizations { id name } } }"
    )
    if account_result.get("errors"):
        raise RuntimeError(f"Buffer GraphQL errors: {account_result['errors']}")
    account = (account_result.get("data") or {}).get("account") or {}

    platforms = {}
    total_videos = 0
    for org in account.get("organizations") or []:
        channels_result = graphql(
            """query GetChannels($organizationId: OrganizationId!) {
                 channels(input: { organizationId: $organizationId }) {
                   id name displayName service avatar isQueuePaused } }""",
            {"organizationId": org["id"]},
        )
        if channels_result.get("errors"):
            raise RuntimeError(f"Buffer GraphQL errors: {channels_result['errors']}")
        channels = (channels_result.get("data") or {}).get("channels") or []
        for channel in channels:
            service = channel.get("service") or "unknown"
            posts = fetch_posts(graphql, org["id"], channel["id"])
            videos = {}
            for post in posts:
                due = parse_dt(post.get("dueAt"))
                age_days = None
                if due:
                    age_days = round(
                        (now_bogota.astimezone(timezone.utc) - due.astimezone(timezone.utc))
                        .total_seconds() / 86400, 4)
                record = {
                    "post_id": post.get("id"),
                    "platform": service,
                    "channel_id": channel["id"],
                    "channel_name": channel.get("name"),
                    "text": post.get("text"),
                    "due_at": post.get("dueAt"),
                    "age_days_at_snapshot": age_days,
                    "metrics_updated_at": post.get("metricsUpdatedAt"),
                    "metrics_raw": post.get("metrics"),
                    "derived": derive(post.get("metrics")),
                }
                videos[str(post.get("id"))] = record
                total_videos += 1
                # Copia por hito alcanzado (día 1/3/7/14/30), sin pisar la primera.
                if age_days is not None:
                    for milestone in MILESTONES:
                        if age_days >= milestone:
                            target = (root / "videos" / safe_id(service)
                                      / safe_id(post.get("id")) / "snapshots"
                                      / f"day-{milestone}.json")
                            if not target.exists():
                                atomic_write_json(target, {
                                    "milestone_day": milestone,
                                    "captured_at_america_bogota": now_bogota.isoformat(),
                                    "video": record,
                                })
                atomic_write_json(
                    root / "videos" / safe_id(service) / safe_id(post.get("id")) / "latest.json",
                    {"captured_at_america_bogota": now_bogota.isoformat(), "video": record},
                )
            platforms.setdefault(service, []).append({
                "organization_id": org["id"],
                "channel": channel,
                "videos": videos,
                "video_count": len(videos),
            })

    payload = {
        "schema_version": 1,
        "channel": "Ahora ya lo sabes",
        "captured_at_america_bogota": now_bogota.isoformat(),
        "captured_at_utc": now_bogota.astimezone(timezone.utc).isoformat(),
        "source": "Buffer GraphQL API (solo lectura, helper custom.buffer)",
        "account": {k: account.get(k) for k in ("id", "name", "timezone")},
        "platforms": platforms,
        "total_videos": total_videos,
        "milestone_days": list(MILESTONES),
        "honesty": ("Sin posts enviados, videos queda vacío y no se inventa ninguna "
                    "métrica. Buffer refresca métricas a diario; pueden tardar ~24 h."),
    }
    stamp = now_bogota.strftime("%Y-%m-%d")
    atomic_write_json(root / "snapshots" / f"{stamp}.json", payload)
    atomic_write_json(root / "latest.json", payload)
    index_path = root / "index.json"
    index = {"snapshots": []}
    if index_path.exists():
        try:
            index = json.loads(index_path.read_text(encoding="utf-8"))
        except (ValueError, OSError):
            index = {"snapshots": []}
    entry = {"date_america_bogota": stamp,
             "captured_at_america_bogota": payload["captured_at_america_bogota"],
             "file": f"snapshots/{stamp}.json", "total_videos": total_videos}
    index["snapshots"] = [e for e in index.get("snapshots", [])
                          if e.get("date_america_bogota") != stamp] + [entry]
    atomic_write_json(index_path, index)
    return payload


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=ROOT)
    args = parser.parse_args()
    try:
        payload = snapshot(args.root)
    except Exception as exc:  # error visible, sin snapshot falso
        print(json.dumps({"ok": False, "error": str(exc)}, ensure_ascii=False))
        return 1
    print(json.dumps({
        "ok": True,
        "captured_at_america_bogota": payload["captured_at_america_bogota"],
        "platforms": {k: [c["channel"].get("name") for c in v]
                      for k, v in payload["platforms"].items()},
        "total_videos": payload["total_videos"],
        "latest": str(args.root / "latest.json"),
    }, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
