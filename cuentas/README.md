# cuentas/ — retención por cuentas (tanda 3, sombra)

Leer primero `NOTA-DECISIONES.md` (qué cambia y por qué) y `EXPERIMENTO.md` (cómo comprobarlo).

## Uso diario (quien produce mañana)
1. **Guion**: es el mismo `script.json` de siempre, con estos campos por frase: `abre: ["q"]`, `reabre: ["q"]`, `paga: {"q": "parcial"|"total"}`, `premio: 1|2|3`, `hilo: "estado"`, y `promesa: true` / `payoff: true` / `cierre: true` donde toque. Arriba va `cuentas: { preguntas, spoiler, hilo | sin_hilo, huella }`. Modelos: `guiones/nuevo/*.json`.
2. **Antes de la voz**: `node cuentas/cuentas.mjs check guion.json --historial cuentas/historial.json`. Los tiempos salen del modelo VOZ-3 (±0,36 s por frase). Con FAIL se reescribe; no se produce.
3. **Voz VOZ-3** frase por frase en `voz/L01.wav…`, y otra vez `check guion.json --voz voz/` con los tiempos reales.
4. **Preparar** (puede correr en paralelo con otros videos): `node cuentas/render/preparar.mjs guion.json --voz voz/`. Escribe `build/<id>/` con tiempos, mezcla a −14 LUFS y la capa de sonido de las cuentas (sube al abrir una pregunta, toque en cada premio fuerte, acorde en el payoff).
5. **Escenas**: `render/escenas-<tema>.js` lleva un plano por frase (`cap`, `hero`, `cam`, `draw`) y una función `hilo(S)`. El hilo cambia en la palabra marcada con `*` en `caps`. Ojo propio: `node cuentas/render/hoja.mjs <id>` (veto de subtítulos + hoja + `puerta.json`).
6. **Render en fila, uno a la vez**: `ROOT=cuentas/render/build/<id> SERVE_MODULE=cuentas/render/serve.mjs QS='&g=<id>' FPS=60 node pipeline/capture-v2.mjs video <id>-master.mp4`. Para el liviano se añade `&rs=0.6667` a `QS`.
7. **Puerta** (la del kit de producción, `ahora-ya-lo-sabes/kit-visual/`): `python3 puerta-entrega.py <mp4> --script cuentas/muestras/<id>-script.json` (superset con `hero`, `dataBox`, `capZone`, `start`, `end`, `kw`; lo escribe `hoja.mjs`; antes: `node cuentas/render/puerta-esquema.mjs cuentas/muestras/<id>-script.json` y `node cuentas/render/portada.mjs <id>`). Motor v5 (opcional, `mundo.v: 5` con `suelo` y `heroe` en el módulo de escenas): ver `NOTA-VISUAL-T5.md`. `medir.mjs <id> <mp4> --mundo claro` si el mundo es claro. Se guarda `cuentas.mjs marcas guion.json > marcas.json` con el paquete para el analista.

El checker no depende de este render: el pipeline Musepower de producción puede usar solo los pasos 1–3 y 7.

## Coste medido (este contenedor: 4 vCPU sin GPU, igual en CPU a la VM de Muse; re-medir allá, que tiene 7,8 GiB)
| paso | tiempo de pared |
|---|---|
| check de cuentas | < 0,2 s |
| preparar (voz guía + mezcla) | ~6 s |
| hoja | ~10 s |
| liviano 720×1280@60, ~60 s | 52–58 s (capture-v2, 2 workers) |
| master 1080×1920@60, 61 s | 85 s (2 workers) · 142 s (1 worker) |

Para 3 masters al día en fila: unos 4,5 min (o unos 7 min con 1 worker si falta RAM). El hilo y la cámara continua no pesan: son formas planas de Canvas 2D.

## Contenido
`cuentas.mjs` (checker, tira, marcas, escalera SVG) · `cuentas.config.json` opcional (umbrales; la zona de fuga la mueve el analista) · `experimento.mjs` · `plan-experimento.csv` (semilla 7, desde 2026-12-22, propuesta) · `historial.json` · `guiones/hoy` (los de 18-dic anotados) · `guiones/nuevo` · `render/` (main.js, escenas, preparar, hoja, serve; `core/` = copia sin cambios del motor del paquete v6, más `timing.js` nuevo) · `muestras/` (2 videos 720p60, hojas, marcas, escalera, tabla).

Muestras: la voz es una **voz guía (espeak-ng + mbrola es2), NO es VOZ-3**. Está estirada a la duración que predice el modelo de VOZ-3. Los masters no se suben por peso: se regeneran en ~85 s.

Tanda 4 (motor reutilizable `core/hilo.js` + `core/heroe.js`, sección «diálogo» del checker, `render/medir.mjs`, muestras Gardner y punto ciego): ver `NOTA-MOTOR-DIALOGO.md`.

## Contrato «se ve» y reparto 2D/3D (v7, tanda 7a; plan en `PLAN-V7.md`)
- **`contrato: "ve"`** en el guion activa el bloque «7 · se ve» de `check` (los guiones sin él no cambian). Cada línea declara `ve: [{que, en, …}]`: `que` ∈ sujeto · objeto · accion · lugar · numero · fecha · comparacion · etiqueta; `en` es la palabra o frase del `text` donde aparece la imagen. Extras que lee el reparto: `plano` (primero · medio · detalle · lejano), `camara` (bajar · subir · cruzar · rodear · caer), `volumen: true` (numero), `tamanos: true` (comparacion), `lista: true`. `etiqueta` lleva `texto` (≤ 4 palabras, ≤ 22 caracteres, distinto de un bloque de `caps`). `ve_omite: [{texto, razon}]` deja sin imagen un mencionable a propósito.
- `mencionables(text)` (exportada) saca cifras, numerales, años, «N de cada M», unidades y nombres propios; cada uno necesita un `ve` o un `ve_omite`. Errores: `[ve/frase-sin-imagen]`, `[ve/sin-imagen]`, `[ve/en]`, `[ve/etiqueta]`, `[ve/que]`; aviso `[ve/abstracta]`. Imprime «completitud en papel N/M».
- Con el contrato, el hilo debe estar en ≥ 4 frases, primera y última incluidas (sin contrato: en todas).
- **`node cuentas/cuentas.mjs reparto guion.json [--voz dir/]`**: puntos por frase según `ve`, tomas 3D de 6–10 s (se cuentan desde el corte de entrada: incluyen la pausa previa), tope `CFG.tres` (25 min por video = 9,0 s de 3D con 51 + 115 s por s). `toma3d: {forzar|vetar: true, razon}` por línea (queda como REVIEW). FAIL: `[3d/presupuesto]`, `[3d/duracion]`, `[3d/borde]`; sale con código 1.

### Biblioteca de piezas y generador v7 (tanda 7c)
- `render/core/v7/piezas.js`: `contador` (odómetro opcional), `marquesina`, `calendario`, `lineaTiempo`, `termometro`, `barra`, `nDeCada`, `sello`, `cartel`, `libro`, `burbuja`, `onomatopeya`, `rayo` y `etiqueta()` (valida ≤ 4 palabras y ≤ 22 caracteres). Las de objeto aceptan `materia`. `render/core/v7/catalogo7.js`: `pieza7('objeto.huevo', {…})`, `fondo7`, `lugarConFondo` para el catálogo viejo. `composicion.js`: `marco(encuadre)` pasa rectángulos de pantalla a mundo.
- `node cuentas/render/nacer7.mjs guion.json [--fuerza]` (antes: `preparar.mjs … --voz-guia`) escribe `render/escenas-<escenas>.js` con un beat por grupo de `ve`; no pisa un módulo escrito a mano (solo reescribe los que llevan la marca «GENERADO por nacer7»). Hay que **rehacerlo con la voz 3 real**: los cortes de beat salen de los tiempos por palabra.
- Hoja de piezas: `node cuentas/render/hoja.mjs piezas7 cuentas/muestras/piezas7-hoja.jpg --momentos` (3 fotogramas por beat).
