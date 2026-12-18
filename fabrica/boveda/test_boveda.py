#!/usr/bin/env python3
"""Pruebas de la bóveda (auditoría 2026-12-18). Correr: python3 -I boveda/test_boveda.py"""
import json, sys, tempfile
from datetime import datetime
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import boveda as b

def test_hito_sin_techo_ya_no_duplica():
    assert b.milestone_file(1, 1.48) == "day-1.json"
    assert b.milestone_file(3, 1.48) is None
    assert b.milestone_file(1, 3.2) == "day-1-tardio.json"      # v1: day-1 con datos de 3 días

def test_porcentaje_con_unidad():
    d = b.derive([{"type": "views", "value": 1000}, {"type": "retentionRate", "value": 0.8, "unit": "percent"}])
    assert d["retention_pct"] == 0.8                             # v1: 80.0
    d = b.derive([{"type": "views", "value": 1000}, {"type": "retentionRate", "value": 0.8, "unit": "ratio"}])
    assert d["retention_pct"] == 80.0
    d = b.derive([{"type": "views", "value": 1000}, {"type": "retentionRate", "value": 0.8}])
    assert d["retention_pct"] is None                            # ambiguo: no se inventa

def test_impresiones_no_son_vistas():
    d = b.derive([{"type": "impressions", "value": 5000}, {"type": "shares", "value": 10}])
    assert d["views"] is None and d["shares_per_1000_views"] is None and d["impressions"] == 5000

def test_entrada_metricool_y_no_pisa_snapshot():
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp); ent = root / "e.json"
        ent.write_text(json.dumps({"fuente": "metricool", "posts": [
            {"platform": "instagram", "post_id": "p1", "published_at": "2026-12-17T16:30:00-05:00",
             "metrics": [{"type": "views", "value": 1128}]}]}))
        now = datetime.fromisoformat("2026-12-18T23:55:00-05:00").astimezone(b.TZ)
        p = b.snapshot_entrada(root, ent, now)
        assert p["total_videos"] == 1
        assert (root / "videos/instagram/p1/snapshots/day-1.json").exists()
        b.snapshot_entrada(root, ent, now)
        assert len(list((root / "snapshots").glob("2026-12-18*.json"))) == 2

if __name__ == "__main__":
    import traceback
    ts = [v for k, v in sorted(globals().items()) if k.startswith("test_")]; f = 0
    for t in ts:
        try: t(); print("PASS", t.__name__)
        except Exception: f += 1; print("FAIL", t.__name__); traceback.print_exc()
    print(f"{len(ts)-f}/{len(ts)} PASS"); sys.exit(1 if f else 0)
