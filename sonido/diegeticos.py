"""diegeticos.py — SONIDO DIEGÉTICO POR PIEZA del catálogo (integración). Sin archivos de audio de terceros: cada sonido es una
receta de FFmpeg sembrada (mismos bytes en cada render, como sonido/mezcla.py). CPU pura.

    python3 -I sonido/diegeticos.py lista                       recetas disponibles
    python3 -I sonido/diegeticos.py render <receta> out.wav     un sonido (48 kHz, estéreo, float)
    python3 -I sonido/diegeticos.py pieza <id-de-pieza>         qué receta usa una pieza (catalogo.json → campo «sonido»)

Cada pieza del catálogo declara en «sonido» la receta que suena cuando ACTÚA (el cohete despega, el rover taladra, el corazón
late). La mezcla los pone como capa de efecto (nivel −27 LUFS antes de normalizar; la voz manda a −16): ver PLAN-CATALOGO.md.
Cuando falta una pieza y sale el FALLBACK BONITO, su sonido es el del mundo (fallback.SONIDO_FALLBACK).
"""
import json
import subprocess
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
SR = 48000
NIVEL = -27   # LUFS de referencia de la capa diegética (antes de normalizar el máster)

# receta → (duración s, grafo lavfi con salida implícita). Semillas fijas = determinista.
RECETAS = {
    "motor-cohete": (2.5, "anoisesrc=d=2.5:c=brown:seed=101:a=0.9:r=48000,lowpass=f=320,volume='min(1,t/0.4)':eval=frame[a];aevalsrc='0.5*sin(2*PI*42*t)*min(1,t/0.4)':s=48000:d=2.5[b];[a][b]amix=inputs=2:normalize=0"),
    "servo": (0.9, "aevalsrc='0.35*sin(2*PI*(380+420*t)*t)*(0.6+0.4*sin(2*PI*18*t))*exp(-1.2*t)':s=48000:d=0.9"),
    "taladro": (1.2, "aevalsrc='0.35*sgn(sin(2*PI*118*t))*(0.7+0.3*sin(2*PI*9*t))':s=48000:d=1.2,lowpass=f=1800[a];anoisesrc=d=1.2:c=pink:seed=102:a=0.25:r=48000,bandpass=f=900[b];[a][b]amix=inputs=2:normalize=0"),
    "zumbido-espacio": (3.0, "aevalsrc='0.3*sin(2*PI*55*t)+0.18*sin(2*PI*82.4*t)+0.06*sin(2*PI*110*t)*(1+0.3*sin(2*PI*0.3*t))':s=48000:d=3.0"),
    "destello": (0.9, "aevalsrc='0.4*exp(-7*t)*sin(2*PI*1760*t)+0.32*exp(-7*(t-0.08))*sin(2*PI*2637*t)*gte(t,0.08)':s=48000:d=0.9,aecho=0.8:0.4:50:0.3"),
    "impacto-roca": (1.2, "anoisesrc=d=0.3:c=white:seed=103:a=0.9:r=48000,lowpass=f=1500,afade=t=out:st=0:d=0.28,apad=whole_dur=1.2[a];aevalsrc='0.6*exp(-4*t)*sin(2*PI*(38+50*exp(-9*t))*t)':s=48000:d=1.2[b];[a][b]amix=inputs=2:normalize=0"),
    "latido": (0.9, "aevalsrc='0.8*exp(-30*t)*sin(2*PI*52*t)+0.6*exp(-30*(t-0.22))*sin(2*PI*48*t)*gte(t,0.22)':s=48000:d=0.9,lowpass=f=300"),
    "respiracion": (2.6, "anoisesrc=d=2.6:c=pink:seed=104:a=0.5:r=48000,bandpass=f=700:width_type=o:w=2,volume='pow(sin(PI*t/1.3),2)':eval=frame"),
    "burbujas": (2.0, "aevalsrc='0.3*sin(2*PI*(500+900*mod(t*3,1))*t)*exp(-12*mod(t*3,1))':s=48000:d=2.0"),
    "chispa": (0.6, "anoisesrc=d=0.6:c=white:seed=105:a=0.6:r=48000,highpass=f=3000,volume='exp(-6*t)*(0.5+0.5*sgn(sin(2*PI*31*t)))':eval=frame"),
    "gorgoteo": (1.6, "anoisesrc=d=1.6:c=brown:seed=106:a=0.7:r=48000,lowpass=f=420,volume='0.6+0.4*sin(2*PI*5*t)*sin(2*PI*1.3*t)':eval=frame"),
    "oleaje": (3.0, "anoisesrc=d=3.0:c=brown:seed=107:a=0.8:r=48000,lowpass=f=900,volume='0.35+0.65*pow(sin(PI*t/3),2)':eval=frame"),
    "zumbido-abeja": (1.6, "aevalsrc='0.25*(2*mod(t*(225+8*sin(2*PI*6*t)),1)-1)':s=48000:d=1.6,lowpass=f=2400"),
    "pasos-nieve": (1.2, "anoisesrc=d=1.2:c=white:seed=108:a=0.5:r=48000,bandpass=f=2200,volume='exp(-18*mod(t,0.4))':eval=frame"),
    "chillido": (0.35, "aevalsrc='0.3*sin(2*PI*(3200+1200*t)*t)*exp(-9*t)':s=48000:d=0.35"),
    "excavar": (1.5, "anoisesrc=d=1.5:c=brown:seed=109:a=0.8:r=48000,lowpass=f=700,volume='exp(-10*mod(t,0.25))':eval=frame"),
    "remos": (2.0, "anoisesrc=d=2.0:c=pink:seed=110:a=0.6:r=48000,bandpass=f=1100:width_type=o:w=1.5,volume='pow(sin(PI*mod(t,1)),3)':eval=frame"),
    "fuego": (2.0, "anoisesrc=d=2.0:c=brown:seed=111:a=0.6:r=48000,lowpass=f=500[a];anoisesrc=d=2.0:c=white:seed=112:a=0.3:r=48000,highpass=f=2500,volume='0.5+0.5*sgn(sin(2*PI*23*t))':eval=frame[b];[a][b]amix=inputs=2:normalize=0"),
    "piedra": (1.0, "aevalsrc='0.6*exp(-9*t)*sin(2*PI*70*t)':s=48000:d=1.0[a];anoisesrc=d=0.15:c=brown:seed=113:a=0.6:r=48000,apad=whole_dur=1.0[b];[a][b]amix=inputs=2:normalize=0,aecho=0.8:0.5:70:0.3"),
    "metal": (1.0, "aevalsrc='0.35*exp(-5*t)*(sin(2*PI*2093*t)+0.5*sin(2*PI*3140*t))':s=48000:d=1.0"),
    "volcan": (3.0, "anoisesrc=d=3.0:c=brown:seed=114:a=1.0:r=48000,lowpass=f=160[a];aevalsrc='0.5*sin(2*PI*31*t)*(0.7+0.3*sin(2*PI*0.7*t))':s=48000:d=3.0[b];[a][b]amix=inputs=2:normalize=0"),
    "viento": (3.0, "anoisesrc=d=3.0:c=pink:seed=115:a=0.6:r=48000,bandpass=f=600:width_type=o:w=1.5,volume='0.4+0.6*pow(sin(PI*t/3),2)':eval=frame"),
    "ciudad": (3.0, "aevalsrc='0.12*sin(2*PI*60*t)+0.08*sin(2*PI*120*t)':s=48000:d=3.0[a];anoisesrc=d=3.0:c=pink:seed=116:a=0.15:r=48000,lowpass=f=1200[b];[a][b]amix=inputs=2:normalize=0"),
    "engranaje": (1.6, "anoisesrc=d=1.6:c=white:seed=117:a=0.7:r=48000,bandpass=f=3500,volume='exp(-60*mod(t,0.4))':eval=frame"),
    "pop": (0.25, "aevalsrc='exp(-28*t)*sin(2*PI*(600+500*exp(-30*t))*t)':s=48000:d=0.25"),
}


def render(nombre, out):
    dur, g = RECETAS[nombre]
    cmd = ["ffmpeg", "-v", "error", "-y", "-filter_complex", g + f",aformat=sample_rates={SR}:channel_layouts=mono,pan=stereo|c0=c0|c1=c0,atrim=end_sample={int(dur * SR)}[o]",
           "-map", "[o]", "-c:a", "pcm_f32le", "-fflags", "+bitexact", "-flags:a", "+bitexact", str(out)]
    subprocess.run(cmd, check=True)
    return out


def receta_de(pieza_id, cat_p=AQUI.parent / "catalogo" / "catalogo.json"):
    cat = json.loads(Path(cat_p).read_text(encoding="utf-8"))
    p = next((x for x in cat["piezas"] if x["id"] == pieza_id), None)
    return (p or {}).get("sonido")


def main(a):
    if not a or a[0] == "lista":
        for k, (d, _) in RECETAS.items():
            print(f"{k:16} {d:.2f} s")
        return 0
    if a[0] == "render" and len(a) == 3:
        render(a[1], a[2]); print(a[2]); return 0
    if a[0] == "pieza" and len(a) == 2:
        print(receta_de(a[1]) or "(sin sonido declarado)"); return 0
    print(__doc__); return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
