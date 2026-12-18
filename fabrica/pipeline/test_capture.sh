#!/usr/bin/env bash
# Prueba de capture.mjs (auditoría 2026-12-18) con un proyecto de juguete de 2 s.
# Uso: CHROME=/ruta/chrome bash pipeline/test_capture.sh   (desde fabrica/)
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"; P="$(mktemp -d)"; trap 'rm -rf "$P"' EXIT
mkdir -p "$P/tools" "$P/data"; cp "$HERE/capture.mjs" "$P/tools/"
cat > "$P/index.html" <<'H'
<!doctype html><canvas id="cv" width="1080" height="1920"></canvas><script>
const cv=document.getElementById('cv'),c=cv.getContext('2d');
window.OP={ready:true,duration:()=>2,draw:(t)=>{c.fillStyle=`hsl(${t*90},80%,50%)`;c.fillRect(0,0,1080,1920);},
frame:(t,q)=>{ if(window.BOOM && t>1) throw new Error('boom'); OP.draw(t); return cv.toDataURL('image/jpeg',q);},shots:()=>[],captions:()=>[],cues:()=>[]};
</script>
H
cd "$P"; fail=0
ok(){ echo "PASS $1"; }; ko(){ echo "FAIL $1"; fail=1; }
node tools/capture.mjs video renders/a.mp4 --draft >/dev/null 2>&1; [ ! -e renders/a.mp4 ] && ok "sin mix.wav no hay master mudo" || ko "sin mix.wav"
ffmpeg -v error -y -f lavfi -i "sine=f=440:d=1" -ar 48000 -ac 2 data/mix.wav
node tools/capture.mjs video renders/c.mp4 --draft >/dev/null 2>&1; [ ! -e renders/c.mp4 ] && ok "mix de otra duracion se rechaza" || ko "mix duracion"
ffmpeg -v error -y -f lavfi -i "sine=f=440:d=2" -ar 48000 -ac 2 data/mix.wav
node tools/capture.mjs video renders/d.mp4 --draft >/dev/null 2>&1
n=$(ffprobe -v error -count_packets -select_streams v:0 -show_entries stream=nb_read_packets -of csv=p=0 renders/d.mp4 2>/dev/null)
[ "$n" = "60" ] && ok "caso bueno 60/60 fotogramas" || ko "caso bueno ($n)"
sed -i 's/<script>/<script>window.BOOM=true;/' index.html
node tools/capture.mjs video renders/e.mp4 --draft >/dev/null 2>&1
[ ! -e renders/e.mp4 ] && [ ! -e renders/e.partial.mp4 ] && ok "caida a mitad no deja archivo" || ko "caida a mitad"
exit $fail
