#!/usr/bin/env python3
"""mezcla.py — pachopower · SONIDO DE CINE POR CÓDIGO (tanda 3, 2026-12-18).

Mezcla por capas, determinista, sin GPU, sin servicios pagos, solo librería estándar de Python + FFmpeg:
  voz (cadena: paso-altos, compresor suave, presencia)
  música de cama por MUNDO (pad con acordes que se cruzan sin clics + arpegio)   → respira con la voz
  ambiente por MUNDO (cuerpo, océano, espacio, historia, mapa, naturaleza)        → la escena tiene aire
  tensión (pulso grave del re-gancho al payoff)                                     → la curiosidad sube
  riser → SILENCIO DISEÑADO → impacto en la palabra del payoff                      → el golpe se siente
  un efecto diegético por beat de actuación (toma, reacción, euforia)               → el oído sigue al actor
  costura del bucle: cola cruzada con la cabeza (el final empalma con el principio sin salto)
  loudness −14 LUFS integrado, true peak ≤ −1,5 dBTP (medido con ebur128, no supuesto)

La estructura sale del guion y de la actuación, no de la mano: roles de línea (gancho, contexto,
micro_payoff, regancho, payoff, callback, cierre), payoff_t y cues de actuacion.js (pausa, golpe, toma, reacción).

Uso:
  python3 -I sonido/mezcla.py --datos banco-cine/data --guion banco-cine/guion.json --cues banco-cine/data/cues.json \
      --out salida/mezcla.wav [--modo cine|hoy] [--stems salida/stems] [--informe salida/informe.json]
  --modo hoy = aproximación de la mezcla actual (voz + cama con ducking por sidechain + 1 efecto por línea): el «A» del banco.
"""
import argparse, json, math, os, re, struct, subprocess, sys, tempfile, time, wave
from array import array
from operator import mul
from pathlib import Path

SR = 48000
CR = 1000                       # tasa de control de las envolventes (1 ms)
VERSION = "mezcla-cine-1"

# ---------------------------------------------------------------------------------------------
# 0 · utilidades
# ---------------------------------------------------------------------------------------------
def ff(args, capture=False):
    r = subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-y", *args], capture_output=True, text=not capture)
    if r.returncode:
        sys.exit("FAIL ffmpeg: " + (r.stderr if isinstance(r.stderr, str) else r.stderr.decode())[-1500:])
    return r


def loudness(path, extra=None):
    """Integrado (LUFS), LRA, true peak (dBTP) con ebur128. extra = filtros previos opcionales."""
    af = (extra + "," if extra else "") + "ebur128=peak=true:framelog=quiet"
    r = subprocess.run(["ffmpeg", "-nostdin", "-hide_banner", "-i", str(path), "-af", af, "-f", "null", "-"], capture_output=True, text=True)
    txt = r.stderr[r.stderr.rfind("Summary:"):]
    g = lambda pat: (lambda m: float(m.group(1)) if m else None)(re.search(pat, txt, re.S))
    return {"I": g(r"I:\s+(-?[\d.]+|-inf) LUFS"), "LRA": g(r"LRA:\s+(-?[\d.]+) LU"), "TP": g(r"Peak:\s+(-?[\d.]+|-inf) dBFS")}


def db2(x):
    return 10 ** (x / 20)


def write_env(path, vals):
    """envolvente de ganancia lineal a 1 kHz, f32 crudo (FFmpeg la sube a 48 kHz)."""
    Path(path).write_bytes(array("f", vals).tobytes())


def smooth(vals, att_ms, rel_ms):
    """seguidor de un polo en dB: baja con `att`, sube con `rel` (ms a tasa de control)."""
    a, r = math.exp(-1 / max(1, att_ms)), math.exp(-1 / max(1, rel_ms))
    out, y = [], vals[0]
    for v in vals:
        k = a if v < y else r
        y = v + (y - v) * k
        out.append(y)
    return out


def raised(u):
    return 0.5 - 0.5 * math.cos(math.pi * max(0.0, min(1.0, u)))


# ---------------------------------------------------------------------------------------------
# 1 · MUNDOS: cama musical + ambiente. Cada mundo es una receta de FFmpeg (fuentes sembradas: mismos bytes).
# ---------------------------------------------------------------------------------------------
NOTA = lambda n: 440.0 * 2 ** ((n - 69) / 12)
MUNDOS = {
    #            tonalidad (acordes MIDI, 4 compases)                      tempo  brillo(Hz)  eco
    "cuerpo":     {"acordes": [[45, 57, 60, 64], [41, 57, 60, 65], [48, 55, 60, 64], [43, 55, 59, 62]], "bpm": 92, "lp": 1900, "eco": 0.18},
    "oceano":     {"acordes": [[38, 57, 62, 65], [45, 57, 60, 64], [48, 55, 60, 64], [43, 55, 59, 62]], "bpm": 76, "lp": 1500, "eco": 0.32},
    "espacio":    {"acordes": [[40, 59, 64, 66], [36, 55, 60, 67], [43, 59, 62, 66], [38, 57, 62, 69]], "bpm": 70, "lp": 2700, "eco": 0.40},
    "historia":   {"acordes": [[38, 57, 62, 65], [46, 58, 62, 65], [41, 57, 60, 65], [48, 55, 60, 64]], "bpm": 84, "lp": 1700, "eco": 0.22},
    "mapa":       {"acordes": [[43, 55, 59, 62], [38, 57, 62, 66], [40, 55, 59, 64], [36, 55, 60, 64]], "bpm": 96, "lp": 2400, "eco": 0.20},
    "naturaleza": {"acordes": [[48, 55, 60, 64], [45, 57, 60, 64], [41, 57, 60, 65], [43, 55, 59, 62]], "bpm": 100, "lp": 2200, "eco": 0.16},
}
ALIAS = {"animales": "naturaleza", "historia-animal": "historia", "geo": "mapa", "mapas": "mapa", "cuerpo-humano": "cuerpo", "salud": "cuerpo", "mar": "oceano", "océano": "oceano", "planetas": "espacio"}


def mundo_de(nombre):
    m = ALIAS.get((nombre or "").lower(), (nombre or "").lower())
    return m if m in MUNDOS else "naturaleza"


def _sel(k_expr, vals):
    e = f"{vals[-1]:.4f}"
    for i in range(len(vals) - 2, -1, -1):
        e = f"if(eq({k_expr},{i}),{vals[i]:.4f},{e})"
    return e


def cama_expr(m):
    """pad de 2 capas cruzadas (sin²+cos²=1): cada capa cambia de acorde cuando su ventana vale 0 → sin clics,
    + arpegio de corcheas con caída exponencial. Todo dentro de una expresión aevalsrc (C, rápido, determinista)."""
    M = MUNDOS[m]; beat = 60 / M["bpm"]; bar = 4 * beat
    voces = []
    for capa, off in ((0, 0.0), (1, 0.5)):
        k = f"mod(floor(t/{bar:.5f}+{off}),4)"
        w = f"pow(sin(PI*(t/{bar:.5f}+{off})),2)"
        notas = []
        for v in range(4):
            f = _sel(k, [NOTA(c[v]) for c in M["acordes"]])
            amp = 0.34 if v == 0 else 0.22
            notas.append(f"{amp}*(sin(2*PI*{f}*t)+0.28*sin(4*PI*{f}*t)+0.12*sin(6*PI*{f}*t))")
        voces.append(f"{w}*(" + "+".join(notas) + ")")
    e8 = beat / 2
    karp = f"mod(floor(t/{bar:.5f}),4)"
    tono = f"mod(floor(t/{e8:.5f}),3)+1"
    f_arp = "if(eq(" + tono + ",1)," + _sel(karp, [NOTA(c[1] + 12) for c in M["acordes"]]) + ",if(eq(" + tono + ",2)," + \
            _sel(karp, [NOTA(c[2] + 12) for c in M["acordes"]]) + "," + _sel(karp, [NOTA(c[3] + 12) for c in M["acordes"]]) + "))"
    arp = f"0.16*sin(2*PI*{f_arp}*t)*exp(-11*mod(t,{e8:.5f}))"
    return "+".join(voces) + "+" + arp


def ambiente_grafo(m, dur):
    """[a] = ambiente estéreo del mundo. Ruido con semilla fija (anoisesrc seed) → mismos bytes siempre."""
    d = f"{dur:.4f}"
    if m == "cuerpo":
        return (f"anoisesrc=d={d}:c=brown:seed=11:a=0.5:r={SR},lowpass=f=320,tremolo=f=0.25:d=0.5[x1];"
                f"aevalsrc='0.9*sin(2*PI*48*t)*exp(-18*mod(t,0.857))+0.6*sin(2*PI*44*t)*exp(-22*(mod(t,0.857)-0.24))*gte(mod(t,0.857),0.24)':s={SR}:d={d},lowpass=f=140[x2];"
                f"[x1][x2]amix=inputs=2:normalize=0,aecho=0.8:0.6:37|61:0.25|0.18,pan=stereo|c0=c0|c1=c0,aformat=channel_layouts=stereo")
    if m == "oceano":
        return (f"anoisesrc=d={d}:c=pink:seed=21:a=0.6:r={SR},bandpass=f=550:width_type=o:w=2.2,tremolo=f=0.13:d=0.75[x1];"
                f"aevalsrc='0.35*sin(2*PI*41*t)+0.22*sin(2*PI*61.5*t)':s={SR}:d={d},lowpass=f=200[x2];"
                f"[x1][x2]amix=inputs=2:normalize=0,aecho=0.8:0.7:73|109:0.3|0.22,pan=stereo|c0=c0|c1=c0,aformat=channel_layouts=stereo")
    if m == "espacio":
        return (f"aevalsrc='0.3*sin(2*PI*55*t)+0.3*sin(2*PI*55.35*t)+0.18*sin(2*PI*82.5*t)':s={SR}:d={d},aphaser=speed=0.12:decay=0.5,lowpass=f=400[x1];"
                f"anoisesrc=d={d}:c=white:seed=31:a=0.12:r={SR},highpass=f=4200,lowpass=f=9000,tremolo=f=0.2:d=0.8[x2];"
                f"[x1][x2]amix=inputs=2:normalize=0,aecho=0.8:0.8:240|370:0.35|0.28,pan=stereo|c0=c0|c1=c0,aformat=channel_layouts=stereo")
    if m == "historia":
        return (f"anoisesrc=d={d}:c=pink:seed=41:a=0.6:r={SR},bandpass=f=420:width_type=o:w=1.6,tremolo=f=0.17:d=0.6[x1];"
                f"anoisesrc=d={d}:c=white:seed=42:a=1:r={SR},highpass=f=1800,agate=threshold=0.55:ratio=9000:attack=0.01:release=1,volume=0.5[x2];"
                f"[x1][x2]amix=inputs=2:normalize=0,aecho=0.8:0.5:45|80:0.2|0.15,pan=stereo|c0=c0|c1=c0,aformat=channel_layouts=stereo")
    if m == "mapa":
        return (f"anoisesrc=d={d}:c=white:seed=51:a=0.35:r={SR},highpass=f=220,lowpass=f=2400,tremolo=f=0.12:d=0.65[x1];"
                f"aevalsrc='0.2*sin(2*PI*98*t)+0.14*sin(2*PI*147*t)':s={SR}:d={d},tremolo=f=0.31:d=0.4[x2];"
                f"[x1][x2]amix=inputs=2:normalize=0,aecho=0.8:0.6:90|133:0.25|0.2,pan=stereo|c0=c0|c1=c0,aformat=channel_layouts=stereo")
    # naturaleza / animales: viento + insectos lejanos
    return (f"anoisesrc=d={d}:c=pink:seed=61:a=0.55:r={SR},bandpass=f=380:width_type=o:w=1.8,tremolo=f=0.15:d=0.6[x1];"
            f"anoisesrc=d={d}:c=white:seed=62:a=0.08:r={SR},bandpass=f=4600:width_type=o:w=0.5,tremolo=f=13:d=0.9[x2];"
            f"[x1][x2]amix=inputs=2:normalize=0,aecho=0.8:0.5:60|97:0.2|0.15,pan=stereo|c0=c0|c1=c0,aformat=channel_layouts=stereo")


# ---------------------------------------------------------------------------------------------
# 2 · EFECTOS por código (cortos; se colocan con adelay). Cada uno con su sello: un sonido por beat, no un pack genérico.
# ---------------------------------------------------------------------------------------------
EFECTOS = {
    # riser: barrido exponencial 120→1800 Hz + ruido que sube; termina EXACTO donde empieza el silencio
    "riser": (1.6, "aevalsrc='pow(t/1.6,2.2)*(0.5*sin(2*PI*120*1.6/log(15)*(pow(15,t/1.6)-1))+0.5*sin(2*PI*121.5*1.6/log(15)*(pow(15,t/1.6)-1)))':s=48000:d=1.6[r1];"
                    "anoisesrc=d=1.6:c=white:seed=71:a=0.5:r=48000,highpass=f=900,volume='pow(t/1.6,3)':eval=frame[r2];[r1][r2]amix=inputs=2:normalize=0"),
    # impacto del payoff: caída sub 100→40 Hz + golpe de ruido + cola
    "impacto": (1.8, "aevalsrc='exp(-3*t)*sin(2*PI*(40*t+60*(1-exp(-8*t))/8))':s=48000:d=1.8[i1];"
                     "anoisesrc=d=0.35:c=white:seed=72:a=0.8:r=48000,lowpass=f=3200,afade=t=out:st=0:d=0.3,apad=whole_dur=1.8[i2];"
                     "[i1][i2]amix=inputs=2:normalize=0,aecho=0.8:0.5:90|160:0.3|0.2"),
    # toma (doble toma): latigazo corto de aire
    "toma": (0.36, "anoisesrc=d=0.36:c=white:seed=73:a=0.9:r=48000,bandpass=f=1500:width_type=o:w=1.2,volume='pow(sin(PI*t/0.36),2)':eval=frame"),
    # reacción de susto: acorde grave disonante que se apaga
    "susto": (1.3, "aevalsrc='exp(-2.4*t)*(0.5*sin(2*PI*110*t)+0.35*sin(2*PI*116.5*t)+0.3*sin(2*PI*164.8*t))*(1+0.15*sin(2*PI*6*t))':s=48000:d=1.3,lowpass=f=1200"),
    # reacción de asombro: campanita ascendente (dos notas)
    "asombro": (1.0, "aevalsrc='0.5*exp(-5*t)*sin(2*PI*1318.5*t)+0.45*exp(-5*(t-0.09))*sin(2*PI*1975.5*t)*gte(t,0.09)':s=48000:d=1.0,aecho=0.8:0.4:60:0.3"),
    # euforia: destellos agudos
    "euforia": (0.9, "aevalsrc='0.4*exp(-9*t)*sin(2*PI*2093*t)+0.35*exp(-9*(t-0.07))*sin(2*PI*2637*t)*gte(t,0.07)+0.3*exp(-9*(t-0.14))*sin(2*PI*3136*t)*gte(t,0.14)':s=48000:d=0.9,aecho=0.8:0.4:45:0.3"),
    # pop de línea (solo modo «hoy»: un efecto genérico por línea)
    "pop": (0.25, "aevalsrc='exp(-28*t)*sin(2*PI*(600+500*exp(-30*t))*t)':s=48000:d=0.25"),
}
NIVEL_EFECTO = {"riser": -24, "impacto": -19, "toma": -28, "susto": -24, "asombro": -27, "euforia": -27, "pop": -26}   # LUFS (antes de normalizar; voz = −16)


def render_efecto(nombre, out):
    dur, g = EFECTOS[nombre]
    ff(["-filter_complex", g + f",aformat=sample_rates={SR}:channel_layouts=mono,pan=stereo|c0=c0|c1=c0,atrim=end_sample={int(dur * SR)}[o]", "-map", "[o]", "-c:a", "pcm_f32le", str(out)])
    lu = loudness(out)["I"]
    return lu


# ---------------------------------------------------------------------------------------------
# 3 · ANÁLISIS DE LA VOZ (envolvente fina a 1 kHz) y ESTRUCTURA del guion
# ---------------------------------------------------------------------------------------------
def leer_voz(path):
    with wave.open(str(path)) as w:
        assert w.getsampwidth() == 2 and w.getframerate() == SR, "narración: se espera WAV 48 kHz 16 bit"
        ch = w.getnchannels(); a = array("h"); a.frombytes(w.readframes(w.getnframes()))
    if ch == 2:
        a = a[0::2]
    return a


def envolvente_voz(a, n_ctl):
    """RMS por ms (dBFS), suavizado 10 ms. Devuelve lista de n_ctl valores."""
    blk = SR // CR; ms = []
    for i in range(0, len(a), blk):
        b = a[i:i + blk]; ms.append(sum(map(mul, b, b)) / max(1, len(b)))
    ms += [0.0] * max(0, n_ctl - len(ms)); ms = ms[:n_ctl]
    out, acc, win = [], 0.0, 10
    for i, v in enumerate(ms):
        acc += v - (ms[i - win] if i >= win else 0.0)
        out.append(10 * math.log10(max(acc / win, 1e-3) / (32768.0 ** 2)))
    return out


def estructura(lines, guion, cues, D):
    roles = [ln.get("rol", "contexto") for ln in guion["lines"]]
    L = lines["lines"]
    act = cues.get("actuacion", []) if cues else []
    pausas = [(c["t0"], c["t1"]) for c in act if c["tipo"] == "pausa"]
    golpes = [c["t"] for c in act if c["tipo"] == "golpe"]
    # payoff del guion sin pausa declarada por la actuación: recibe su impacto, NO silencio ni riser
    # (el silencio diseñado es un recurso caro: solo donde la actuación hace la «toma»; si no hay ningún
    #  cue de actuación en todo el video, el primer payoff_t recibe silencio para no quedar plano)
    sueltos = []
    for ln in (cues or {}).get("lineas", []):
        if ln.get("payoff_t") and not any(abs(g - ln["payoff_t"]) < 0.6 for g in golpes):
            sueltos.append(ln["payoff_t"])
    if sueltos and not pausas:
        pausas.append((sueltos[0] - 0.3, sueltos[0]))
    golpes += sueltos
    reg = [L[i]["start"] for i, r in enumerate(roles) if r == "regancho"]
    return {"roles": roles, "L": L, "pausas": sorted(pausas), "golpes": sorted(golpes), "regancho": reg, "act": act}


GAN_ROL = {"gancho": 0.0, "contexto": -2.0, "micro_payoff": -0.5, "regancho": 1.0, "payoff": 1.5, "callback": 0.0, "cierre": -1.5}


def envolventes(est, venv, D, modo):
    """ganancias (dB) a 1 kHz para cama, ambiente y tensión. Aquí vive la intención de la mezcla."""
    n = int(D * CR); T = [i / CR for i in range(n)]
    pico = sorted(venv)[int(len(venv) * 0.98)]
    # 1) ducking FINO por amplitud: más hondo en la sílaba fuerte, menos en la débil; mira 60 ms adelante
    LA = 60; prof = []
    for i in range(n):
        v = venv[min(n - 1, i + LA)]
        u = max(0.0, min(1.0, (v - (pico - 32)) / 22))          # 0 = silencio … 1 = sílaba fuerte
        prof.append(-11.0 * (u ** 0.7))
    duck = smooth(prof, 45, 260)
    # 2) estructura por rol (suave 0,4 s) + respiración en huecos entre frases ≥0,3 s
    L = est["L"]; rol = [0.0] * n
    for k, ln in enumerate(L):
        a = int(ln["start"] * CR) if k else 0; b = int(L[k + 1]["start"] * CR) if k + 1 < len(L) else n
        g = GAN_ROL.get(est["roles"][k], 0.0)
        for i in range(a, min(b, n)): rol[i] = g
    rol = smooth(rol, 400, 400)
    resp = [0.0] * n
    for k in range(len(L) - 1):
        a, b = L[k]["end"], L[k + 1]["start"]
        if b - a >= 0.3:
            for i in range(int(a * CR), min(n, int(b * CR))): resp[i] = 2.5 * math.sin(math.pi * (i / CR - a) / (b - a))
    # 3) silencio diseñado antes del payoff (−40 dB con rampas de 30 ms) y vuelta con el golpe
    sil = [0.0] * n
    for t0, t1 in est["pausas"]:
        for i in range(max(0, int((t0 - 0.03) * CR)), min(n, int((t1 + 0.02) * CR))):
            t = i / CR
            sil[i] = min(sil[i], -40 * raised((t - (t0 - 0.03)) / 0.03) * (1 - raised((t - t1) / 0.02)))
    # 4) tensión: del re-gancho al primer silencio que lo sigue, crescendo +6 dB
    ten = [-80.0] * n
    for r in est["regancho"]:
        fin = next((p[0] for p in est["pausas"] if p[0] > r), None)
        if fin is None: continue
        for i in range(int(r * CR), min(n, int(fin * CR))):
            u = (i / CR - r) / (fin - r); ten[i] = -6 + 6 * u - (1 - raised((i / CR - r) / 0.5)) * 30
    ten = smooth(ten, 20, 80)
    if modo == "hoy":
        cama = [0.0] * n; amb = [-80.0] * n; ten = [-80.0] * n
    else:
        cama = [duck[i] + rol[i] + resp[i] + sil[i] for i in range(n)]
        amb = [0.45 * duck[i] + sil[i] for i in range(n)]
    # 5) costura del bucle: los últimos 0,5 s llevan la ganancia a la del arranque (empalme sin escalón)
    for env in (cama, amb):
        g0 = env[0]; m = int(0.5 * CR)
        for j in range(m):
            i = n - m + j; u = raised(j / m); env[i] = env[i] * (1 - u) + g0 * u
    return {"cama": cama, "amb": amb, "ten": ten, "duck": duck, "T": T}


def eventos(est, modo):
    """lista de (efecto, t inicio) — UN efecto por beat (si dos caen a <0,25 s, gana el de más jerarquía)."""
    ev = []
    if modo == "hoy":
        return [("pop", ln["start"]) for ln in est["L"]]
    for t0, t1 in est["pausas"]:
        ev.append(("riser", t0 - EFECTOS["riser"][0], 3))
    for g in est["golpes"]:
        ev.append(("impacto", g - 0.01, 4))
    for c in est["act"]:
        if c["tipo"] == "toma": ev.append(("toma", c["t"] - 0.12, 1))
        elif c["tipo"] == "reaccion" and c.get("emocion") in EFECTOS: ev.append((c["emocion"], c["t"], 2))
    ev.sort(key=lambda e: (e[1], -e[2])); out = []
    for e in ev:
        if out and e[0] != "riser" and out[-1][0] != "riser" and abs(e[1] - out[-1][1]) < 0.25:
            if e[2] > out[-1][2]: out[-1] = e
            continue
        out.append(e)
    return [(n, max(0.0, t)) for n, t, _ in out]


# ---------------------------------------------------------------------------------------------
# 4 · MEZCLA
# ---------------------------------------------------------------------------------------------
def mezclar(datos, guion_p, cues_p, out, modo="cine", stems=None, informe=None, objetivo=-14.0, tp_max=-1.5):
    t_ini = time.time()
    datos = Path(datos); guion = json.loads(Path(guion_p).read_text()); lines = json.loads((datos / "lines.json").read_text())
    cues = json.loads(Path(cues_p).read_text()) if cues_p and Path(cues_p).exists() else {}
    D = lines["duration"]; N = int(round(D * SR)); m = mundo_de(guion.get("mundo"))
    tmp = Path(tempfile.mkdtemp(prefix="mezcla-"))
    voz = leer_voz(datos / "narration.wav")
    est = estructura(lines, guion, cues, D)
    venv = envolvente_voz(voz, int(D * CR))
    E = envolventes(est, venv, D, modo)
    X = 1.2                                          # cola extra para cruzar con la cabeza (costura del bucle)
    # capas largas: cama y ambiente renderizados D+X y cruzados (la cola entra sobre los primeros X s)
    def capa_larga(nombre, grafo):
        raw = tmp / f"{nombre}-raw.wav"
        ff(["-filter_complex", grafo + f",aformat=sample_rates={SR}:channel_layouts=stereo,atrim=end_sample={int((D + X) * SR)}[o]", "-map", "[o]", "-c:a", "pcm_f32le", str(raw)])
        lazo = tmp / f"{nombre}.wav"
        # dos lecturas del mismo archivo (con asplit, la rama que descarta N muestras hace desbordar la cola
        # de la otra y amix pierde la cabeza: medido, la cama quedaba muda después de 1,2 s)
        ff(["-i", str(raw), "-i", str(raw), "-filter_complex",
            f"[0]atrim=end_sample={N},afade=t=in:st=0:d={X}:curve=qsin[h];"
            f"[1]atrim=start_sample={N},asetpts=PTS-STARTPTS,afade=t=out:st=0:d={X}:curve=qsin,apad=whole_len={N}[c];"
            f"[h][c]amix=inputs=2:normalize=0,atrim=end_sample={N}[o]", "-map", "[o]", "-c:a", "pcm_f32le", str(lazo)])
        return lazo
    M = MUNDOS[m]
    cama = capa_larga("cama", f"aevalsrc='{cama_expr(m)}':s={SR}:d={D + X:.4f},lowpass=f={M['lp']},aecho=0.8:0.7:{int(60000 / M['bpm'] * 0.75)}|{int(60000 / M['bpm'] * 0.5)}:{M['eco']}|{M['eco'] * 0.7}")
    capas = {"cama": cama}
    if modo == "cine":
        capas["amb"] = capa_larga("amb", ambiente_grafo(m, D + X))
        beat = 60 / M["bpm"]
        capas["ten"] = capa_larga("ten", f"aevalsrc='0.9*sin(2*PI*52*t)*exp(-20*mod(t,{beat:.5f}))+0.5*sin(2*PI*78*t)*exp(-26*mod(t-{beat / 2:.5f},{beat:.5f}))*gte(mod(t,{beat:.5f}),{beat / 2:.5f})':s={SR}:d={D + X:.4f},lowpass=f=260")
    # niveles por capa (LUFS pre-normalización; la voz se lleva a −16)
    OBJ = {"cama": -27.0, "amb": -33.5, "ten": -30.0}
    gan = {}
    for k, f in capas.items():
        lu = loudness(f)["I"]; gan[k] = OBJ[k] - (lu if lu is not None and lu > -70 else OBJ[k])
    # envolventes → f32 a 1 kHz (lineales, ganancia de nivel incluida)
    envf = {}
    for k in capas:
        g = E[k] if k in E else E["cama"]
        envf[k] = tmp / f"env-{k}.f32"; write_env(envf[k], [db2(v + gan[k]) for v in g])
    # voz: cadena y nivel
    vz = tmp / "voz.wav"
    ff(["-i", str(datos / "narration.wav"), "-af", "highpass=f=80,acompressor=threshold=-20dB:ratio=3:attack=5:release=80:makeup=2,equalizer=f=3000:t=q:w=1.2:g=2.5,"
        f"aformat=sample_rates={SR}:channel_layouts=mono,pan=stereo|c0=c0|c1=c0,apad=whole_len={N},atrim=end_sample={N}", "-c:a", "pcm_f32le", str(vz)])
    lv = loudness(vz)["I"]; gvoz = -16.0 - lv
    # efectos
    evs = eventos(est, modo); efx = {}
    for nombre, _ in evs:
        if nombre not in efx:
            p = tmp / f"fx-{nombre}.wav"; lu = render_efecto(nombre, p); efx[nombre] = (p, NIVEL_EFECTO[nombre] - (lu if lu and lu > -70 else NIVEL_EFECTO[nombre]))
    # grafo final
    ins, fc, mezcla_in = [], [], []
    ins += ["-i", str(vz)]; fc.append(f"[0]volume={gvoz:.3f}dB[voz]")
    idx = 1
    if modo == "hoy":       # A: cama con sidechain clásico (ducking parejo) — la aproximación de hoy
        ins += ["-i", str(cama)]; fc.append(f"[{idx}]volume={gan['cama']:.3f}dB[c0]"); idx += 1
        fc.append("[voz]asplit[vozm][sc];[c0][sc]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=300[cama]")
        mezcla_in += ["[vozm]", "[cama]"]
    else:
        for k, f in capas.items():
            ins += ["-i", str(f), "-f", "f32le", "-ar", str(CR), "-ac", "1", "-i", str(envf[k])]
            fc.append(f"[{idx + 1}]aresample={SR}:filter_type=cubic,pan=stereo|c0=c0|c1=c0,apad=whole_len={N},atrim=end_sample={N}[e{k}];[{idx}][e{k}]amultiply[{k}]")
            idx += 2; mezcla_in.append(f"[{k}]")
        mezcla_in.insert(0, "[voz]")
    for j, (nombre, t) in enumerate(evs):
        p, g = efx[nombre]; ins += ["-i", str(p)]; ms = int(round(t * 1000))
        fc.append(f"[{idx}]volume={g:.3f}dB,adelay={ms}|{ms}[fx{j}]"); idx += 1; mezcla_in.append(f"[fx{j}]")
    fc.append("".join(mezcla_in) + f"amix=inputs={len(mezcla_in)}:normalize=0:duration=longest,apad=whole_len={N},atrim=end_sample={N}[mix]")
    pre = tmp / "pre.wav"
    graph = ";".join(fc)
    outs = ["-map", "[mix]", "-c:a", "pcm_f32le", str(pre)]
    if stems:     # stems para el verificador (voz / fondo sin efectos / efectos)
        Path(stems).mkdir(parents=True, exist_ok=True)
        vlab = mezcla_in[0]
        fondo = [x for x in mezcla_in if not x.startswith("[fx") and x != vlab]
        fxs = [x for x in mezcla_in if x.startswith("[fx")]
        # re-etiquetar: duplicamos cada entrada con asplit para poder sacar stems sin recalcular
        rep = []
        for lab in mezcla_in:
            b = lab[1:-1]; rep.append(f"[{b}]asplit[{b}_m][{b}_s]")
        graph = ";".join(fc[:-1] + rep + ["".join(l[:-1] + "_m]" for l in mezcla_in) + f"amix=inputs={len(mezcla_in)}:normalize=0:duration=longest,apad=whole_len={N},atrim=end_sample={N}[mix]"])
        st = [("voz", [vlab[:-1] + "_s]"]), ("fondo", [l[:-1] + "_s]" for l in fondo]), ("efectos", [l[:-1] + "_s]" for l in fxs])]
        outs = ["-map", "[mix]", "-c:a", "pcm_f32le", str(pre)]
        for nombre, labs in st:
            if not labs: graph += f";anullsrc=r={SR}:cl=stereo,atrim=end_sample={N}[st_{nombre}]"
            elif len(labs) == 1: graph += f";{labs[0]}anull,apad=whole_len={N},atrim=end_sample={N}[st_{nombre}]"
            else: graph += f";{''.join(labs)}amix=inputs={len(labs)}:normalize=0:duration=longest,apad=whole_len={N},atrim=end_sample={N}[st_{nombre}]"
            outs += ["-map", f"[st_{nombre}]", "-c:a", "pcm_f32le", str(Path(stems) / f"{nombre}.wav")]
    ff([*ins, "-filter_complex", graph, *outs])
    # loudness: ganancia al objetivo + limitador de pico; se mide el true peak y se ajusta (máx. 4 vueltas)
    li = loudness(pre); g = objetivo - li["I"]; lim = db2(tp_max - 1.0); res = None
    for _ in range(4):
        ff(["-i", str(pre), "-af", f"volume={g:.4f}dB,alimiter=limit={lim:.5f}:attack=4:release=60:level=disabled:latency=1,atrim=end_sample={N}", "-c:a", "pcm_s16le", "-ar", str(SR), str(out)])
        res = loudness(out)
        if res["TP"] is not None and res["TP"] > tp_max: lim *= db2(tp_max - res["TP"] - 0.15); continue
        if abs(res["I"] - objetivo) > 0.3: g += objetivo - res["I"]; continue
        break
    if stems:      # los stems quedan en la misma escala que el máster (misma ganancia, sin limitador)
        for nombre in ("voz", "fondo", "efectos"):
            s = Path(stems) / f"{nombre}.wav"; s2 = Path(stems) / f"{nombre}-n.wav"
            ff(["-i", str(s), "-af", f"volume={g:.4f}dB", "-c:a", "pcm_f32le", str(s2)]); os.replace(s2, s)
        (Path(stems) / "estructura.json").write_text(json.dumps({"pausas": est["pausas"], "golpes": est["golpes"],
            "lineas": [[ln["start"], ln["end"]] for ln in est["L"]], "duracion": D}, indent=1))
    if not os.environ.get("MEZCLA_CONSERVAR"):
        for f in tmp.iterdir(): f.unlink()
        tmp.rmdir()
    rep = {"version": VERSION, "modo": modo, "mundo": m, "duracion_s": D, "loudness": res, "objetivo_lufs": objetivo, "tp_max": tp_max,
           "eventos": [{"efecto": n, "t": round(t, 3)} for n, t in evs], "pausas": est["pausas"], "golpes": est["golpes"],
           "segundos_mezcla": round(time.time() - t_ini, 2)}
    if informe: Path(informe).write_text(json.dumps(rep, ensure_ascii=False, indent=1))
    return rep


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--datos", required=True); ap.add_argument("--guion", required=True); ap.add_argument("--cues")
    ap.add_argument("--out", required=True); ap.add_argument("--modo", default="cine", choices=["cine", "hoy"])
    ap.add_argument("--stems"); ap.add_argument("--informe"); ap.add_argument("--lufs", type=float, default=-14.0); ap.add_argument("--tp", type=float, default=-1.5)
    a = ap.parse_args()
    r = mezclar(a.datos, a.guion, a.cues, a.out, a.modo, a.stems, a.informe, a.lufs, a.tp)
    print(json.dumps(r, ensure_ascii=False))
