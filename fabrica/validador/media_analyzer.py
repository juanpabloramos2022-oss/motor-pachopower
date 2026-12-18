#!/usr/bin/env python3
"""Extractor de métricas de MP4 para el candidate del validador.

Adaptado de la extracción Neón 07 (orden pablo 2026-12-17), corrigiendo
la incompatibilidad detectada: visual_assets sale como LISTA (lo que el
validador espera), no dict, e incluye dynamics/motion/letterbox.

Exactos (medidos): tech (ffprobe), LUFS/true-peak (ffmpeg loudnorm),
clipping, pHash por fotograma clave, SSIM aprox entre fotogramas.
Heurísticas A CALIBRAR (marcadas en la salida): watermark_confidence,
subtitle_safe_margin_pct, opening_motion_score, prosodia.

Pillow: opcional. Si está, phash_image() lo usa para imágenes sueltas;
si no, todo el análisis de video va por ffmpeg rawvideo en escala de
grises + DCT puro en Python (fallback documentado, sin dependencias).
"""
from __future__ import annotations

import argparse
import copy
import json
import math
import re
import struct
import subprocess
import sys
from pathlib import Path
from typing import Any

try:  # Pillow opcional, nunca requisito
    from PIL import Image  # type: ignore
    HAS_PILLOW = True
except Exception:  # pragma: no cover - depende del entorno
    Image = None  # type: ignore
    HAS_PILLOW = False


# --------------------------------------------------------------------------
# Funciones puras testeables: pHash / Hamming / SSIM / merge
# --------------------------------------------------------------------------

def _dct_1d(values: list[float]) -> list[float]:
    n = len(values)
    out = []
    for k in range(n):
        total = 0.0
        for i, v in enumerate(values):
            total += v * math.cos(math.pi * k * (2 * i + 1) / (2 * n))
        out.append(total)
    return out


def phash_from_grayscale(pixels: list[list[float]]) -> int:
    """pHash 64-bit clásico: DCT 32x32 -> bloque 8x8 de bajas frecuencias
    -> bit por coeficiente sobre la mediana (sin el DC)."""
    size = len(pixels)
    if size == 0 or any(len(row) != size for row in pixels):
        raise ValueError("phash_from_grayscale espera una matriz cuadrada")
    # DCT separable: filas y luego columnas.
    rows = [_dct_1d([float(v) for v in row]) for row in pixels]
    dct = [[0.0] * size for _ in range(size)]
    for x in range(size):
        col = _dct_1d([rows[y][x] for y in range(size)])
        for y in range(size):
            dct[y][x] = col[y]
    block = [dct[y][x] for y in range(8) for x in range(8)]
    coeffs = block[1:]  # fuera el DC
    ordered = sorted(coeffs)
    median = ordered[len(ordered) // 2]
    value = 0
    for coeff in block:
        value = (value << 1) | (1 if coeff > median else 0)
    return value


def phash_hex(pixels: list[list[float]]) -> str:
    return f"{phash_from_grayscale(pixels):016x}"


def phash_image(path: str | Path) -> str:
    """pHash de una imagen suelta. Pillow si está; si no, ffmpeg."""
    if HAS_PILLOW:
        with Image.open(path) as img:  # type: ignore[union-attr]
            gray = img.convert("L").resize((32, 32))
            px = list(gray.getdata())
        matrix = [px[i * 32:(i + 1) * 32] for i in range(32)]
        return phash_hex(matrix)
    raw = _ffmpeg_raw_gray(Path(path), 32, 32, frames=1)
    if not raw:
        raise RuntimeError(f"No se pudo leer la imagen {path} (sin Pillow, ffmpeg falló)")
    frame = raw[0]
    matrix = [list(frame[i * 32:(i + 1) * 32]) for i in range(32)]
    return phash_hex(matrix)


def hamming_distance(a: Any, b: Any) -> int:
    """Distancia Hamming entre pHash int o hex string."""
    def to_int(v: Any) -> int:
        if isinstance(v, int):
            return v
        return int(str(v).strip().lower().removeprefix("0x"), 16)
    return bin(to_int(a) ^ to_int(b)).count("1")


def ssim_approx(frame_a: bytes, frame_b: bytes) -> float:
    """SSIM global aproximado entre dos fotogramas grises del mismo tamaño."""
    if len(frame_a) != len(frame_b) or not frame_a:
        raise ValueError("ssim_approx espera fotogramas del mismo tamaño")
    n = len(frame_a)
    mean_a = sum(frame_a) / n
    mean_b = sum(frame_b) / n
    var_a = sum((x - mean_a) ** 2 for x in frame_a) / n
    var_b = sum((x - mean_b) ** 2 for x in frame_b) / n
    cov = sum((x - mean_a) * (y - mean_b) for x, y in zip(frame_a, frame_b)) / n
    c1, c2 = (0.01 * 255) ** 2, (0.03 * 255) ** 2
    numerator = (2 * mean_a * mean_b + c1) * (2 * cov + c2)
    denominator = (mean_a ** 2 + mean_b ** 2 + c1) * (var_a + var_b + c2)
    return numerator / denominator if denominator else 1.0


_TECH_SECTIONS = ("video_tech", "audio_metrics", "visual_metrics")


def merge_into_candidate(candidate: dict[str, Any],
                         extracted: dict[str, Any]) -> dict[str, Any]:
    """Fusiona métricas extraídas en el candidate (función pura).

    - Secciones técnicas (video_tech/audio_metrics/visual_metrics):
      merge dict a dict, lo medido manda sobre lo declarado.
    - visual_assets: la LISTA extraída manda si trae elementos.
    - El resto del candidate editorial (guion, título, signoff...) se
      conserva intacto. No muta los argumentos.
    """
    merged = copy.deepcopy(candidate)
    for section in _TECH_SECTIONS:
        measured = extracted.get(section)
        if isinstance(measured, dict) and measured:
            base = merged.get(section) if isinstance(merged.get(section), dict) else {}
            merged[section] = {**base, **copy.deepcopy(measured)}
    assets = extracted.get("visual_assets")
    if isinstance(assets, list) and assets:
        merged["visual_assets"] = copy.deepcopy(assets)
    if extracted.get("duration_seconds") is not None:
        merged.setdefault("duration_seconds", extracted["duration_seconds"])
    return merged


# --------------------------------------------------------------------------
# ffmpeg / ffprobe
# --------------------------------------------------------------------------

def _run(cmd: list[str]) -> subprocess.CompletedProcess:
    return subprocess.run(cmd, capture_output=True, timeout=300)


def ffprobe(path: Path) -> dict[str, Any]:
    proc = _run(["ffprobe", "-v", "quiet", "-print_format", "json",
                 "-show_streams", "-show_format", str(path)])
    if proc.returncode != 0:
        raise RuntimeError(f"ffprobe falló en {path}: {proc.stderr.decode(errors='replace')[:300]}")
    return json.loads(proc.stdout.decode("utf-8"))


def _ffmpeg_raw_gray(path: Path, width: int, height: int,
                     fps: float | None = None, frames: int | None = None,
                     start: float | None = None) -> list[bytes]:
    cmd = ["ffmpeg", "-v", "quiet"]
    if start is not None:
        cmd += ["-ss", str(start)]
    cmd += ["-i", str(path)]
    filters = []
    if fps:
        filters.append(f"fps={fps}")
    filters.append(f"scale={width}:{height}")
    cmd += ["-vf", ",".join(filters), "-f", "rawvideo", "-pix_fmt", "gray"]
    if frames:
        cmd += ["-frames:v", str(frames)]
    cmd.append("-")
    proc = _run(cmd)
    if proc.returncode != 0:
        return []
    size = width * height
    data = proc.stdout
    return [data[i:i + size] for i in range(0, len(data) - size + 1, size)]


def _loudnorm(path: Path) -> dict[str, Any]:
    """LUFS integrado y true peak vía filtro loudnorm de ffmpeg."""
    proc = _run(["ffmpeg", "-i", str(path), "-vn", "-af",
                 "loudnorm=print_format=json", "-f", "null", "-"])
    stderr = proc.stderr.decode(errors="replace")
    match = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", stderr, re.S)
    if not match:
        return {}
    try:
        data = json.loads(match.group(0))
    except json.JSONDecodeError:
        return {}
    def f(key: str) -> float | None:
        try:
            return float(data[key])
        except (KeyError, TypeError, ValueError):
            return None
    return {"integrated_lufs": f("input_i"), "true_peak_dbtp": f("input_tp")}


def _audio_prosody(path: Path) -> dict[str, Any]:
    """Heurística de prosodia: RMS por ventana de 0.25s del audio mono 16k.

    prosody_variation_score = coef. de variación del RMS (voz activa),
    normalizado a 0..1. Pausas = huecos de silencio >=0.3s entre voz.
    A CALIBRAR contra videos reales del canal.
    """
    proc = _run(["ffmpeg", "-v", "quiet", "-i", str(path), "-vn",
                 "-ac", "1", "-ar", "16000", "-f", "s16le", "-"])
    if proc.returncode != 0 or len(proc.stdout) < 2:
        return {}
    samples = struct.unpack(f"<{len(proc.stdout) // 2}h",
                            proc.stdout[: len(proc.stdout) // 2 * 2])
    win = 4000  # 0.25s a 16kHz
    rms_windows = []
    for i in range(0, len(samples) - win + 1, win):
        chunk = samples[i:i + win]
        rms_windows.append(math.sqrt(sum(s * s for s in chunk) / win) / 32768.0)
    if not rms_windows:
        return {}
    silence_level = 0.01
    active = [r for r in rms_windows if r > silence_level]
    pauses, max_silence, current = 0, 0.0, 0.0
    seen_voice = False
    for r in rms_windows:
        if r <= silence_level:
            current += 0.25
            max_silence = max(max_silence, current)
        else:
            if seen_voice and current >= 0.3:
                pauses += 1
            seen_voice, current = True, 0.0
    if active:
        mean = sum(active) / len(active)
        var = sum((r - mean) ** 2 for r in active) / len(active)
        variation = min(1.0, (math.sqrt(var) / mean) if mean else 0.0)
    else:
        variation = 0.0
    return {"prosody_variation_score": round(variation, 4),
            "natural_pauses_count": pauses,
            "max_silence_seconds": round(max_silence, 3),
            "_heuristic": "prosodia por RMS 0.25s, a calibrar"}


# --------------------------------------------------------------------------
# Heurísticas visuales (a calibrar)
# --------------------------------------------------------------------------

def _letterbox_ratio(frame: bytes, width: int, height: int) -> float:
    """Fracción de borde negro (filas/columnas casi negras en los extremos)."""
    def row_dark(y: int) -> bool:
        row = frame[y * width:(y + 1) * width]
        return sum(row) / width < 12
    def col_dark(x: int) -> bool:
        return sum(frame[y * width + x] for y in range(height)) / height < 12
    top = 0
    while top < height // 2 and row_dark(top):
        top += 1
    bottom = 0
    while bottom < height // 2 and row_dark(height - 1 - bottom):
        bottom += 1
    left = 0
    while left < width // 2 and col_dark(left):
        left += 1
    right = 0
    while right < width // 2 and col_dark(width - 1 - right):
        right += 1
    border_area = (top + bottom) * width + (left + right) * height
    return min(1.0, border_area / (width * height))


def _watermark_confidence(frames: list[bytes], width: int, height: int) -> float:
    """Heurística: detalle fino en esquinas que NO se mueve mientras el
    centro sí cambia = sospecha de watermark/logo quemado. A CALIBRAR:
    puede marcar logos propios del canal; revisar antes de vetar a ciegas.
    """
    if len(frames) < 3:
        return 0.0
    cw, ch = max(4, width // 5), max(4, height // 10)
    corners = [(0, 0), (width - cw, 0), (0, height - ch), (width - cw, height - ch)]
    best = 0.0
    for cx, cy in corners:
        def patch(frame: bytes) -> list[int]:
            return [frame[(cy + y) * width + cx + x]
                    for y in range(ch) for x in range(cw)]
        patches = [patch(f) for f in frames]
        mean = sum(patches[0]) / len(patches[0])
        detail = math.sqrt(sum((v - mean) ** 2 for v in patches[0]) / len(patches[0])) / 64.0
        movement = sum(
            sum(abs(a - b) for a, b in zip(patches[i], patches[i + 1])) / len(patches[i]) / 255.0
            for i in range(len(patches) - 1)) / (len(patches) - 1)
        static_detail = min(1.0, detail) * max(0.0, 1.0 - movement * 20.0)
        best = max(best, static_detail)
    return round(min(1.0, best), 4)


def _subtitle_margin_pct(frame: bytes, width: int, height: int) -> float:
    """Heurística: fila más baja con densidad de bordes tipo texto en el
    tercio inferior; margen = distancia al borde inferior en %. Sin texto
    detectado devuelve 25 (sin subtítulo quemado pegado al borde).
    A CALIBRAR contra masters reales con subtítulo verbatim.
    """
    start_y = int(height * 0.55)
    lowest_text_row = None
    for y in range(start_y, height):
        row = frame[y * width:(y + 1) * width]
        edges = sum(1 for x in range(1, width) if abs(row[x] - row[x - 1]) > 60)
        if edges > width * 0.08:
            lowest_text_row = y
    if lowest_text_row is None:
        return 25.0
    return round((height - 1 - lowest_text_row) / height * 100.0, 2)


def _visual_dynamics(frames: list[bytes], interval: float) -> dict[str, Any]:
    """Dinámica desde fotogramas muestreados (diff medio + SSIM aprox)."""
    if len(frames) < 2:
        return {}
    diffs, ssims = [], []
    for a, b in zip(frames, frames[1:]):
        diffs.append(sum(abs(x - y) for x, y in zip(a, b)) / len(a) / 255.0)
        ssims.append(ssim_approx(a, b))
    change_threshold = 0.03
    changes = sum(1 for d in diffs if d >= change_threshold)
    duration = interval * len(frames)
    avg_between = duration / (changes + 1)
    max_static, current = 0.0, 0.0
    for d in diffs:
        if d < change_threshold:
            current += interval
            max_static = max(max_static, current)
        else:
            current = 0.0
    opening = diffs[: max(1, int(2.0 / interval))]
    opening_motion = min(1.0, (sum(opening) / len(opening)) * 4.0) if opening else 0.0
    return {
        "avg_seconds_between_visual_changes": round(avg_between, 3),
        "max_static_seconds": round(max_static, 3),
        "max_consecutive_ssim": round(max(ssims), 4),
        "avg_frame_change": round(sum(diffs) / len(diffs), 4),
        "opening_motion_score": round(opening_motion, 4),
        "_heuristic": "dynamics/motion por diff de fotogramas 0.5s, a calibrar",
    }


# --------------------------------------------------------------------------
# Análisis completo
# --------------------------------------------------------------------------

def analyze_mp4(video_path: str | Path,
                default_origin: str = "original") -> dict[str, Any]:
    """Extrae métricas del MP4 en el formato candidate del validador."""
    path = Path(video_path)
    if not path.is_file():
        raise FileNotFoundError(f"No existe el video: {path}")
    probe = ffprobe(path)
    streams = probe.get("streams", [])
    video = next((s for s in streams if s.get("codec_type") == "video"), {})
    audio = next((s for s in streams if s.get("codec_type") == "audio"), {})
    duration = None
    try:
        duration = float(probe.get("format", {}).get("duration"))
    except (TypeError, ValueError):
        duration = None

    fps = None
    rate = video.get("avg_frame_rate") or video.get("r_frame_rate") or ""
    if "/" in str(rate):
        num, den = str(rate).split("/", 1)
        if float(den or 0):
            fps = round(float(num) / float(den), 3)

    # Fotogramas muestreados cada 0.5s en gris 54x96 para dinámica.
    sample_w, sample_h, interval = 54, 96, 0.5
    frames = _ffmpeg_raw_gray(path, sample_w, sample_h, fps=1.0 / interval)
    dynamics = _visual_dynamics(frames, interval) if frames else {}

    # Fotograma medio más grande para letterbox/margen/watermark.
    mid_start = (duration / 2.0) if duration else 1.0
    big = _ffmpeg_raw_gray(path, 108, 192, frames=1, start=mid_start)
    letterbox = _letterbox_ratio(big[0], 108, 192) if big else None
    margin = _subtitle_margin_pct(big[0], 108, 192) if big else None
    watermark = (_watermark_confidence(frames[::2], sample_w, sample_h)
                 if len(frames) >= 6 else 0.0)

    # pHash por fotograma clave (10%, 50%, 90%): visual_assets LISTA.
    assets: list[dict[str, Any]] = []
    fractions = [0.1, 0.5, 0.9] if duration else [0.5]
    for idx, frac in enumerate(fractions):
        t = (duration * frac) if duration else frac
        key = _ffmpeg_raw_gray(path, 32, 32, frames=1, start=t)
        if not key:
            continue
        matrix = [list(key[0][i * 32:(i + 1) * 32]) for i in range(32)]
        assets.append({
            "asset_id": f"keyframe_{idx}",
            "origin": default_origin,
            "transformed": default_origin != "terceros",
            "phash": phash_hex(matrix),
            "timestamp_seconds": round(t, 3),
        })

    loud = _loudnorm(path) if audio else {}
    prosody = _audio_prosody(path) if audio else {}
    peak = loud.get("true_peak_dbtp")

    visual_metrics = dict(dynamics)
    if margin is not None:
        visual_metrics["subtitle_safe_margin_pct"] = margin
        visual_metrics["_subtitle_margin_heuristic"] = "a calibrar"

    return {
        "duration_seconds": duration,
        "video_tech": {
            "width": video.get("width"),
            "height": video.get("height"),
            "fps": fps,
            "codec": video.get("codec_name"),
            "watermark_confidence": watermark,
            "_watermark_heuristic": "detalle estático en esquinas, a calibrar",
            "letterbox_or_fake_border_ratio": (round(letterbox, 4)
                                               if letterbox is not None else None),
        },
        "audio_metrics": {
            "integrated_lufs": loud.get("integrated_lufs"),
            "true_peak_dbtp": peak,
            "clipping_detected": bool(peak is not None and peak >= -0.1),
            "sample_rate_hz": (int(audio["sample_rate"])
                               if audio.get("sample_rate") else None),
            "channels": audio.get("channels"),
            **{k: v for k, v in prosody.items()},
        },
        "visual_metrics": visual_metrics,
        "visual_assets": assets,  # LISTA, contrato del validador
        "_analyzer": {"pillow_available": HAS_PILLOW,
                      "frames_sampled": len(frames)},
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Extrae métricas de un MP4 al formato candidate.")
    parser.add_argument("video", type=Path)
    parser.add_argument("--candidate", type=Path, default=None,
                        help="candidate base JSON a enriquecer (merge)")
    parser.add_argument("--out", type=Path, default=None)
    parser.add_argument("--default-origin", default="original",
                        choices=("original", "transformado_con_licencia", "terceros"))
    args = parser.parse_args(argv)

    extracted = analyze_mp4(args.video, default_origin=args.default_origin)
    if args.candidate:
        base = json.loads(args.candidate.read_text(encoding="utf-8"))
        result = merge_into_candidate(base, extracted)
    else:
        result = extracted
    text = json.dumps(result, indent=2, ensure_ascii=False)
    if args.out:
        args.out.write_text(text + "\n", encoding="utf-8")
    print(text)
    return 0


if __name__ == "__main__":
    sys.exit(main())
