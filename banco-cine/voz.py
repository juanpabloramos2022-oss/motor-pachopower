#!/usr/bin/env python3
"""Voz de BANCO frase por frase → data/narration.wav + lines.json + words.json + amp.json.
Mismo formato y mismo reparto de palabras que kit-visual/build_audio.py (producción), pero con espeak-ng
local en vez de Voz 3: en el banco no hay acceso a la voz real. En producción se usa build_audio.py tal cual.
Uso: python3 -I banco-cine/voz.py banco-cine/guion.json banco-cine/data
"""
import json, math, struct, subprocess, sys, wave
from pathlib import Path

SR = 48000


def run(cmd):
    r = subprocess.run(cmd, capture_output=True)
    if r.returncode:
        sys.exit(f"FAIL {cmd[0]}: {r.stderr.decode()[-600:]}")
    return r


def main(guion, out):
    g = json.loads(Path(guion).read_text())
    out = Path(out); out.mkdir(parents=True, exist_ok=True); tmp = out / "tmp"; tmp.mkdir(exist_ok=True)
    lead, outro = g.get("lead", 0.25), g.get("outro", 0.35)
    frames = bytearray(b"\x00\x00" * int(lead * SR)); lines, words = [], []; t = lead
    for i, ln in enumerate(g["lines"]):
        raw, norm = tmp / f"l{i:02d}.wav", tmp / f"n{i:02d}.wav"
        run(["espeak-ng", "-v", "es-419", "-s", "172", "-p", "42", "-w", str(raw), ln["tts"]])
        run(["ffmpeg", "-v", "error", "-y", "-i", str(raw), "-af",
             "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse,"
             "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse",
             "-ar", str(SR), "-ac", "1", "-c:a", "pcm_s16le", str(norm)])
        with wave.open(str(norm)) as w:
            data = w.readframes(w.getnframes()); d = w.getnframes() / SR
        lines.append({"i": i, "text": ln["text"], "start": round(t, 3), "end": round(t + d, 3)})
        toks = ln["text"].replace("...", " ...").split()
        wts = [max(2, len(x.strip("¿?,."))) for x in toks]; tot = sum(wts); wt = t
        for tok, wg in zip(toks, wts):
            wd = d * wg / tot; words.append({"w": tok, "line": i, "s": round(wt, 3), "e": round(wt + wd, 3)}); wt += wd
        frames += data; t += d
        gap = ln.get("gap_ms", 180) / 1000 if i < len(g["lines"]) - 1 else 0
        frames += b"\x00\x00" * int(gap * SR); t += gap
    frames += b"\x00\x00" * int(outro * SR)
    dur = len(frames) / 2 / SR
    with wave.open(str(out / "narration.wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(bytes(frames))
    (out / "lines.json").write_text(json.dumps({"duration": round(dur, 3), "voice": "espeak-banco", "lines": lines}, ensure_ascii=False, indent=1))
    (out / "words.json").write_text(json.dumps(words, ensure_ascii=False, indent=1))
    step = 0.04; n = int(step * SR); smp = struct.unpack(f"<{len(frames)//2}h", bytes(frames)); vals = []
    for k in range(0, len(smp), n):
        ch = smp[k:k + n]; vals.append(math.sqrt(sum(s * s for s in ch) / max(1, len(ch))) / 32768)
    p95 = sorted(vals)[int(len(vals) * 0.95)] or 1
    (out / "amp.json").write_text(json.dumps({"step": step, "vals": [round(min(1.0, (v / p95) ** 0.8), 3) for v in vals]}))
    for f in tmp.iterdir(): f.unlink()
    tmp.rmdir()
    print(f"voz banco: {len(lines)} frases, {len(words)} palabras, {dur:.2f} s")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
