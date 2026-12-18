# Contexto extra — auditoría 2026-12-18

## Entrega
Sube plan + código a una rama nueva del repo `motor-pachopower` (el mismo del primer ejercicio) y dime el nombre exacto de la rama. Muestra en movimiento: MP4 vertical corto (<9 MB si puedes) o tira densa de fotogramas.

## VM (detalle)
- Linux x86_64, CPU AMD EPYC 9D64 (4 vCPU asignadas), 7,8 GiB RAM total (suele quedar <1 GiB libre en producción: ojo con paralelizar Chrome), disco 150 GB (~48% usado).
- Node v24.22.1, FFmpeg 8.1.2, Python 3.12.3, Chrome headless del sistema sin GPU (`--disable-gpu`, SwiftShader solo si SOFTWARE_GL).
- La VM puede reiniciarse/reemplazarse: nada de depender de estado entre renders.

## Ejemplo real incluido
`ejemplo-piloto/main.js` + `shots.js`: así declara pacho hoy escenas, héroe y beats del piloto corazón. Úsalo para continuidad/enfoque: propón sobre esa estructura real, no una inventada.
`primera-mejora/bench.mjs`: el banco de tu primer ejercicio tal como se corrió en nuestra VM.

## Retención real (primer día, 17-dic-2026)
- Sin curva segundo a segundo todavía; proxy Instagram: visto/deslizado 67-75%, %visto 27-34% (fuga zona 16-21 s). Diagnóstico: el gancho promete, el guion tarda en pagar.
- Correcciones vigentes: primer payoff antes del segundo 15, re-gancho 15-20 s, escalera de payoffs. El motion debe servir a eso: nada de entradas lentas que retrasen el primer payoff.

## Subtítulos (números)
Centro x=470, ancho máx. 800, márgenes seguros UI TikTok/Reels/Shorts; alterna arriba/abajo con viaje 0,28 s según dónde vive el protagonista; veto si intersecta hero/dataBox.

## Fuentes libres en uso
Anton, Bebas Neue, Oswald Bold, Archivo Black, Alfa Slab One, Fredoka, Playfair Display (TTF locales). Nada de fuentes de pago ni assets con licencia dudosa.

## Tiempos conocidos del pipeline
Master piloto: 1821 fotogramas, 247 s captura+encode en esta VM. Liviano 720p draft mucho más rápido (CRF 28, JPEG 0.8, preset ultrafast). El cuello no está medido por etapas: esa medición es parte de tu auditoría.
