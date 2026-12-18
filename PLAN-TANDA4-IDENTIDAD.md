# Tanda 4 · coherencia de identidad visual (2026-12-18) — en sombra, nada a producción sin OK de Pablo

**Origen:** el paquete del 18-dic salió con tres caras distintas. El video 2 (fuego griego) se declaró Stick Story pero se
produjo con personajes ilustrados vestidos. La regla existía en texto, pero ninguna puerta la hacía cumplir.
Esta tanda la vuelve código.

## Lo que entra (rama `claude/tanda4-identidad`, sin PR)

| pieza | qué hace |
|---|---|
| `kit-visual/identidad.js` | CONTRATO por formato + REGISTRO de dibujo + VETO `checkIdentidad` |
| `kit-visual/check-identidad.mjs` | runner sin npm (CDP, igual que `capture-v2.mjs`): muestrea la página real, aplica el veto, escribe JSON; exit 1 = FAIL |
| `kit-visual/check-identidad.py` | modo MP4 para videos sin registro (los ya publicados); `--registro` lee el JSON del runner |
| `kit-visual/kit-stick.js`, `kit-visual/lib.js` | `kit.js` y `lib.js` de PRODUCCIÓN del video 3 (Anticitera), byte a byte (mismo MD5) |
| `kit-visual/figura.js` | `heroeStick()` dibuja con `person()` de producción; el director de actuación se traduce a sus ángulos |
| `kit-visual/captions.js` + `captions-frame0.patch` | `captions.js` de producción con el cambio de una línea que aprobó Pablo: gancho del frame 0 a tamaño completo |

## Contrato de identidad

**Formatos.** Inside Out y Stick Story son los predeterminados. Paper Atlas y Map Shorts están aprobados, pero solo
entran cuando el tema lo pide. Deep Dive, Night File, Tall Tale 3D, Stickman genérico y KazChart están descartados:
el veto da FAIL.

**Protagonista por escena:** persona, animal, cuerpo/órgano, objeto o mapa, según el tema. Solo una **persona** exige
la piel de su formato. Animal, cuerpo y objeto son piezas del catálogo del estilo; mapa es de Map Shorts o Paper Atlas.

| formato | protagonistas | piel exigida para «persona» |
|---|---|---|
| Stick Story | persona, animal, objeto | `person()` de producción: cabeza de tinta, ojos y boca blancos, trazo negro |
| Inside Out | persona, animal, cuerpo, objeto | rayos X fija: traje azul noche, huesos cian, cabeza y manos piel |
| Paper Atlas | mapa, objeto, animal, persona | su propia identidad (papel/pergamino) |
| Map Shorts | mapa | su propia identidad (etiquetas con veto, título en márgenes) |

**Vetos (FAIL):**
- Formato descartado; protagonista que no corresponde al formato; piel de otro formato dibujada en la escena.
- Persona sin piel del kit (un personaje hecho a mano).
- Stick con relleno de color, sprite, **cabeza blanca** (más del 12 % blanco), **ropa encima del palito** (oclusión
  mayor al 12 %) o accesorio sin aprobación. **Ningún accesorio está aprobado**: gorro, casco y corona siguen en FAIL
  hasta que Pablo apruebe uno viendo una muestra.
- Inside Out sin rayos X cuando el protagonista es una persona.
- Mundo claro u oscuro declarado que no coincide con lo medido (mediana de luminancia, sin contar los subtítulos).
- Silueta ilegible: la tinta se separa menos de 24 del fondo, en distancia de color L1. En el video 3 real el mínimo es
  33 y la mediana ronda 60. La regla vieja de contraste 3:1 reprobaba al propio video 3.
- Subtítulo sin la firma base: Inter 900; relleno blanco, dorado o tinta (la palabra clave sobre la caja amarilla del
  marcador); contorno de tinta; zona superior o inferior; una sola capa.
- Texto fuera de los márgenes seguros; tercio inferior vacío en más del 50 % de las muestras.
- **Frame 0:** el gancho con la anomalía, a 96 px o más (tamaño completo); y, si hay persona, el héroe en su piel y no
  diminuto (28 % del alto o más).

## Evidencia (verificada en este contenedor)

- **Aceptación con los MP4 REALES del 18-dic (modo MP4):**
  - Video 1 (ajolote, Inside Out, protagonista animal): **no falla**.
  - Video 2 (fuego griego vestido): **FAIL por identidad** («la figura no tiene la cabeza de tinta del canal: persona
    ilustrada»). La cabeza de tinta del video 3 llena entre 0,52 y 0,66 de su cuadro; la del video 2, entre 0,11 y 0,26.
  - Video 3 (Anticitera): **no falla**; el palito se detecta solo en las 18 muestras.
- **Casos del banco (modo registro, Chromium):**
  - Pasan: el control con `person()` y los parámetros de `shots.js`, el fuego griego rehecho de noche y el Inside Out.
  - Fallan: los personajes ilustrados, la toga encima del palito, la cabeza blanca y el gorro.
- **Defectos que el veto caza:** tercio inferior vacío del banco de actuación (cobertura 19 %) y título del mapa fuera
  de márgenes (21 de 21 muestras).
- **Poses:** ningún brazo cruza la cara ni el cuello en las 8 emociones × 2 pieles. Hay test que lo verifica y un veto
  de pose para producción.
- **Tests:** 45 de node, incluidos los MP4 reales y la muestra del rehecho; títulos 16; sonido 8; guionista 26; series 25; afinamiento v2 19.
- **Determinismo:** mismo resultado del veto en dos corridas; la mezcla y los planes dan el mismo MD5.

## Firma de subtítulo: propuesta para que decida Pablo (no se cambia nada)

La firma base ya es común a los cinco estilos que rotan: Inter 900, blanco con contorno de tinta, acento dorado, zona
top/bottom y una sola capa. El modo `unica` del contrato (`subtitulo.modo = 'unica'`) además prohíbe el cian del versus,
para que el acento sea siempre dorado. Queda apagado: la rotación es decisión de Pablo. El veto lo deja medible.

## Orden de adopción (por capas; la primera solo lee)

1. `check-identidad.py` en modo MP4 sobre lo ya publicado y sobre cada máster antes del paquete. Solo lee: no rompe nada.
2. `instrumentarOP(OP, draw, cv)` en el `main.js` de cada proyecto (dos líneas) + `check-identidad.mjs` en la puerta
   (modo registro, el fiable).
3. `kit-stick.js` + `heroeStick()`: el director de actuación mueve al Stick del canal sin tocar `person()`.
4. Cambio de una línea en `captions.js` (gancho del frame 0 a tamaño completo, ya aprobado).

## Reglas del manual y skills a reescribir (para que la identidad no dependa de la memoria del productor)

- *faceless-shorts / faceless-shorts-pacho / dialogo-atrapador*: el guion declara **formato y protagonista por escena**.
  Toda persona sale de una piel del kit (`person()` o `heroeInsideOut`); prohibido dibujar personas a mano. Sin
  `check-identidad` en verde no hay paquete.
- *STYLE.md de Stick Story*: «la gente siempre tinta negra» se reemplaza por «la gente es `person()` de `kit-stick.js`»,
  con referencia al test de aceptación.
- *MANUAL-EQUIPO-UNICO*: el verificador ciego corre `check-identidad`; un FAIL de identidad es BLOCK, nunca REVIEW.

## Muestras (van aparte, no dentro de los ZIP)

`muestras/tanda4/`:
- `galeria-stick-720x1280.jpg`, `galeria-insideout-720x1280.jpg`: galería corregida.
- `stick-fuego-griego-rehecho-720x1280-60.mp4`: Stick histórico SIN accesorio; ningún accesorio está aprobado.
- `mapa-corregido-720x1280-60.mp4`.
- `frame0-plantilla-insideout-720x1280.jpg`, `frame0-plantilla-stick-720x1280.jpg`.

`muestras/`:
- `hoja-veredicto-pablo-stick.jpg`: hoja aprobada por Pablo.
- `comparacion-figura-recibida-vs-video3.jpg`.

El ZIP de código trae el repo completo, sin `.md`. El de documentos trae los `.md` y `MANIFIESTO-tanda4.txt`, que lista
archivo por archivo qué va en cada uno.
