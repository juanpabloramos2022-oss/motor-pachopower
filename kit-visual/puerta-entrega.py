#!/usr/bin/env python3
"""Puerta prueba-antes-de-entregar (2026-12-18, orden pablo tras Opus).
Nada llega a pablo sin pasar esto. Uso:
  puerta-entrega.py video.mp4 [--script script.json] [--fps 60] [--sheet hoja.jpg]
Checks: ffprobe fps/resolucion/audio/duracion, audio no mudo, loudness -14 LUFS
y true peak (ebur128, tanda 3 sonido), sincronia
duracion audio vs video, subtitulos (veto zonas via check-captions.mjs si
script trae hero; verbatim y cortes alineados a frase si trae start/end),
fotogramas extraidos a hoja para ojo propio. Exit 1 = FAIL, no entregar.
"""
import argparse, json, os, subprocess, sys
from fractions import Fraction

def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True)

def probe(path):
    r = run(["ffprobe","-v","quiet","-print_format","json","-show_streams","-show_format",path])
    return json.loads(r.stdout)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video"); ap.add_argument("--script"); ap.add_argument("--fps",type=float,default=60)
    ap.add_argument("--sheet"); ap.add_argument("--min-dur",type=float,default=5)
    ap.add_argument("--lufs",type=float,default=-14.0); ap.add_argument("--tp",type=float,default=-1.5)
    ap.add_argument("--stems",help="carpeta de stems de sonido/mezcla.py: corre sonido/verificar_audio.py (voz sobre fondo, silencio disenado, costura)")
    a = ap.parse_args(); fails=[]; warns=[]; info={}
    if not os.path.exists(a.video): print("FAIL no existe",a.video); return 1
    p = probe(a.video); streams=p.get("streams",[])
    v=[s for s in streams if s["codec_type"]=="video"]; au=[s for s in streams if s["codec_type"]=="audio"]
    if not v: fails.append("sin stream de video")
    if not au: fails.append("sin audio (master mudo)")
    if v:
        s=v[0]; fps=float(Fraction(s.get("avg_frame_rate","0/1")))
        info.update(width=s["width"],height=s["height"],fps=fps,frames=s.get("nb_frames"))
        if abs(fps-a.fps)>0.6: fails.append(f"fps {fps:.2f} != {a.fps} exigido")
        if (s["width"],s["height"]) not in [(1080,1920),(720,1280)]:
            fails.append(f"resolucion {s['width']}x{s['height']} no es 1080x1920 ni 720x1280")
        vdur=float(s.get("duration") or p["format"]["duration"]); info["dur_video"]=round(vdur,2)
        if vdur<a.min_dur: fails.append(f"duracion {vdur:.1f}s < {a.min_dur}s")
    if au:
        adur=float(au[0].get("duration") or 0); info["dur_audio"]=round(adur,2)
        if v and abs(adur-float(v[0].get("duration") or adur))>0.25:
            fails.append(f"desincronia: audio {adur:.2f}s vs video {info.get('dur_video')}s")
        r=run(["ffmpeg","-i",a.video,"-af","volumedetect","-f","null","-"])
        for line in r.stderr.splitlines():
            if "mean_volume" in line:
                mv=float(line.split(":")[-1].replace("dB","")); info["mean_volume_db"]=mv
                if mv<-40: fails.append(f"audio casi mudo mean_volume {mv} dB")
    # Loudness y true peak sobre el archivo FINAL (tras AAC): FAIL |I-objetivo|>1 o TP>-1.0; alerta TP>objetivo
    if au:
        r=run(["ffmpeg","-nostdin","-hide_banner","-i",a.video,"-af","ebur128=peak=true:framelog=quiet","-f","null","-"])
        txt=r.stderr[r.stderr.rfind("Summary:"):]
        import re
        mi=re.search(r"I:\s+(-?[\d.]+) LUFS",txt); mp=re.search(r"Peak:\s+(-?[\d.]+) dBFS",txt,re.S)
        if mi:
            I=float(mi.group(1)); info["lufs"]=I
            if abs(I-a.lufs)>1.0: fails.append(f"loudness {I} LUFS fuera de {a.lufs}+-1")
            elif abs(I-a.lufs)>0.5: warns.append(f"loudness {I} LUFS a mas de 0,5 LU de {a.lufs}")
        if mp:
            TP=float(mp.group(1)); info["true_peak_dbtp"]=TP
            if TP>-1.0: fails.append(f"true peak {TP} dBTP > -1.0")
            elif TP>a.tp: warns.append(f"true peak {TP} dBTP > {a.tp}")
    if a.stems:
        here=os.path.dirname(os.path.abspath(__file__))
        va=next((c for c in [os.path.join(here,"..","sonido","verificar_audio.py"),os.path.join(here,"verificar_audio.py")] if os.path.exists(c)),None)
        if not va: fails.append("--stems sin sonido/verificar_audio.py")
        else:
            r=run([sys.executable,"-I",va,a.video,"--stems",a.stems,"--lufs",str(a.lufs),"--tp",str(a.tp)])
            try:
                va_res=json.loads(r.stdout); info["sonido"]=va_res["medidas"]; warns+=va_res["alertas"]; fails+=["sonido: "+f for f in va_res["fails"]]
            except Exception: fails.append("verificar_audio sin salida legible")
    # Subtitulos / sincronia de frases
    if a.script and os.path.exists(a.script):
        script=json.load(open(a.script)); lines=script.get("lines") or script.get("scenes") or []
        info["frases"]=len(lines)
        prev_end=0
        for i,ln in enumerate(lines):
            txt=(ln.get("text") or ln.get("caption") or "").strip()
            cap=(ln.get("caption") or ln.get("text") or "").strip()
            if txt and cap and txt!=cap: fails.append(f"L{i+1} subtitulo no verbatim")
            st,en=ln.get("start"),ln.get("end")
            if st is not None and en is not None:
                if en<=st: fails.append(f"L{i+1} end<=start")
                if st<prev_end-0.05: fails.append(f"L{i+1} solapa frase anterior")
                prev_end=en
        if lines and any(("hero" in l or "heroes" in l) for l in lines):
            here=os.path.dirname(os.path.abspath(__file__))
            r=run(["node",os.path.join(here,"check-captions.mjs"),a.script])
            info["check_captions"]=r.stdout.strip().splitlines()[-1] if r.stdout.strip() else ""
            if r.returncode!=0: fails.append("veto subtitulos: "+(r.stderr.strip().splitlines()[-1] if r.stderr.strip() else "FAIL"))
        else:
            warns.append("script sin hero: veto de zonas no verificable")
    else:
        warns.append("sin --script: verbatim/sincronia de frases no verificados")
    # Fotogramas para ojo propio (obligatorio mirar la hoja antes de entregar)
    sheet=a.sheet or os.path.splitext(a.video)[0]+"-puerta-hoja.jpg"
    dur=info.get("dur_video",10)
    r=run(["ffmpeg","-y","-v","error","-i",a.video,"-vf",
           f"fps=6/{max(dur,1)},scale=270:480,tile=3x2","-frames:v","1",sheet])
    if r.returncode==0 and os.path.exists(sheet): info["hoja_fotogramas"]=sheet
    else: fails.append("no se pudo extraer hoja de fotogramas")
    print(json.dumps({"video":a.video,"info":info,"warns":warns,"fails":fails,
                      "veredicto":"FAIL - NO ENTREGAR" if fails else "PASS - mirar hoja con ojo propio y entregar"},
                     ensure_ascii=False,indent=1))
    return 1 if fails else 0

if __name__=="__main__": sys.exit(main())
