#!/usr/bin/env python3
"""Voz 3 frase por frase -> data/narration.wav + lines.json + words.json + amp.json (mejora 5: visemas).
Lee script.json (lines[{text,tts,caps,gap_ms?}]). Mismo pipeline probado de los videos del 2026-12-17."""
import json, math, struct, subprocess, sys, wave
from pathlib import Path

P = Path(__file__).resolve().parent.parent
VOICE = "VOZ-3"
script = json.loads((P / "script.json").read_text())
LEAD, OUTRO, TARGET = script.get("lead", 0.25), script.get("outro", 0.35), 60.5
LINES = [(l["text"], l["tts"], l["caps"], l.get("gap_ms", 180)) for l in script["lines"]]

def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        print("FAIL", cmd[0], r.stderr[-800:]); sys.exit(1)
    return r

def dur(f):
    return float(run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                      "-of", "csv=p=0", str(f)]).stdout)

(P / "audio").mkdir(exist_ok=True); (P / "data").mkdir(exist_ok=True)
raw_durs = []
for i, (disp, tts, caps, gap) in enumerate(LINES):
    mp3 = P / f"audio/line{i:02d}.mp3"; norm = P / f"audio/norm{i:02d}.wav"
    if not mp3.exists():
        run(["/opt/hatch/bin/tts", "speak", "--language", "es", "--voice", VOICE,
             "--text", tts, "--output", str(mp3)])
        print(f"tts {i:02d} ok")
    run(["ffmpeg", "-v", "error", "-y", "-i", str(mp3),
         "-af", "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,"
                "areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse",
         "-ar", "48000", "-ac", "1", str(norm)])
    raw_durs.append(dur(norm))
    print(f"{i:02d} {raw_durs[-1]:.2f}s  {disp}")

gaps = [g / 1000 for *_, g in LINES]
speech = sum(raw_durs); total_raw = LEAD + OUTRO + sum(gaps) + speech
factor = speech / max(1.0, (TARGET - LEAD - OUTRO - sum(gaps)))
print(f"speech={speech:.2f} gaps={sum(gaps):.2f} total_raw={total_raw:.2f} factor={factor:.3f}")
if factor > 1.22: factor = 1.22
if factor < 1.02: factor = 1.0
print(f"atempo={factor:.3f}")

SR = 48000; frames = bytearray(); lines = []; words = []; t = LEAD
frames += b"\x00\x00" * int(LEAD * SR)
for i, (disp, tts, caps, gap) in enumerate(LINES):
    src = P / f"audio/norm{i:02d}.wav"; out = P / f"audio/final{i:02d}.wav"
    af = f"atempo={factor:.4f}" if factor != 1.0 else "anull"
    run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-af", af, "-ar", "48000", "-ac", "1", str(out)])
    with wave.open(str(out)) as w:
        data = w.readframes(w.getnframes()); d = w.getnframes() / SR
    start = t; end = t + d; frames += data
    lines.append({"i": i, "text": disp, "start": round(start, 3), "end": round(end, 3)})
    toks = disp.replace("...", " ...").split()
    weights = [max(2, len(x.strip("¿?,."))) for x in toks]; tot = sum(weights); wt = start
    for tok, wgt in zip(toks, weights):
        wd = d * wgt / tot
        words.append({"w": tok, "line": i, "s": round(wt, 3), "e": round(wt + wd, 3)}); wt += wd
    t = end + gaps[i]
    frames += b"\x00\x00" * int(gaps[i] * SR)
frames += b"\x00\x00" * int(OUTRO * SR)
duration = LEAD + sum((l["end"] - l["start"]) for l in lines) + sum(gaps) + OUTRO
with wave.open(str(P / "data/narration.wav"), "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(bytes(frames))
(P / "data/lines.json").write_text(json.dumps(
    {"duration": round(duration, 3), "voice": "voz3", "atempo": round(factor, 3), "lines": lines},
    ensure_ascii=False, indent=1))
(P / "data/words.json").write_text(json.dumps(words, ensure_ascii=False, indent=1))

# mejora 5: amplitud RMS de la narración cada 40 ms, normalizada 0..1 (percentil 95 = 1)
STEP = 0.04; n = int(STEP * SR)
samples = struct.unpack(f"<{len(frames)//2}h", bytes(frames))
vals = []
for i in range(0, len(samples), n):
    chunk = samples[i:i + n]
    rms = math.sqrt(sum(s * s for s in chunk) / max(1, len(chunk))) / 32768
    vals.append(rms)
sv = sorted(vals); p95 = sv[int(len(sv) * 0.95)] or 1
vals = [round(min(1.0, (v / p95) ** 0.8), 3) for v in vals]
(P / "data/amp.json").write_text(json.dumps({"step": STEP, "vals": vals}))
wc = sum(len(d.split()) for d, _, _, _ in LINES)
print(f"WORDS={wc} PHRASES={len(LINES)} DURATION={duration:.2f} AMP={len(vals)} muestras")
