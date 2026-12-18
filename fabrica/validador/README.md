# Validador pre-publicación — «Ahora ya lo sabes»

Integración Neón (extracciones 04, 06, 07, 08, 09, 10), orden pablo 2026-12-17.
Recreado/adaptado al pipeline real, no copia ciega del código de Gemini.

## Qué es vigente y qué es propuesta

- **Vigente (manda hoy):** 3 videos diarios en las 4 redes a las **12:30 / 16:30 / 19:00
  Bogotá**, solo publicar con el **OK de pablo al paquete de la mañana**. El validador lo
  refleja: `require_final_human_signoff: true`, campo `human_signoff_approved`; sin ese OK
  el veredicto máximo es `REVIEW`.
- **Propuesta (NO vigente):** `schedule_config.neon-propuesta.json` — calendario Neón de
  19 piezas/semana con cascada por red, jitter 2–12 min y recalibración 21 días/55 piezas.
  Lleva `estado: propuesta_pendiente_palabra_pablo` y `vigente_actual` dentro. No cambia
  ningún horario hasta que pablo lo diga.
- El orquestador **no publica nada**: decide acción + exit code y deja lockfile si un
  circuit breaker dispara.

## Archivos

| Archivo | Qué hace |
|---|---|
| `validator_spec.json` | 20 reglas SCR/VIS/AUD/MET/PUB con umbrales de la extracción 04, adaptado: TikTok/YT/IG/FB `{max 3/24h, min 2,5h}` con tolerancia de rezago 30 min (corrección auditoría: antes «IG feed 2/24h con 6h» y «TikTok min 4h» figuraban aquí pero el código nunca los aplicó), divulgación IA en las 4 redes (AUD-04), signoff = OK de pablo. |
| `pre_publish_validator.py` | Stdlib. 20 evaluadores, veredictos `PASS/REVIEW/BLOCK/PAUSE_PIPELINE` (exit 0/10/20/30), fail-closed, 3 alertas = BLOCK, pausa > veto. Fix PUB-03: `consecutive_low_retention` se lee de `thresholds` (fallback `history_window`). |
| `media_analyzer.py` | ffprobe + ffmpeg (+Pillow opcional, fallback sin Pillow por rawvideo+DCT puro). Rellena el candidate: `visual_assets` **lista**, `video_tech` con `letterbox_or_fake_border_ratio` y watermark heurístico, LUFS/peak/clipping (loudnorm), dinámica/SSIM aprox, `opening_motion_score`, margen de subtítulo heurístico, pHash por fotograma clave. |
| `schedule_config.neon-propuesta.json` | Propuesta Neón 19/sem (ver arriba). |
| `publish_orchestrator.py` | Analyzer + validator + schedule propuesta, lockfiles de pausa, acciones `PUBLISH_NOW 0 / SCHEDULED 1 / REVIEW 10 / BLOCK 20 / PAUSE_PIPELINE 30`. |
| `test_pipeline_qa.py` | Unittest: fixtures PASS/REVIEW/BLOCK/PAUSE, unit pHash/hamming/merge/SSIM, CLI exit codes, orquestador, e2e MP4 sintético. |

## Cómo correr

```bash
cd ~/workspace/ahora-ya-lo-sabes/validador

# Tests (verde obligatorio antes de usar)
python3 -m unittest -v

# Analizar un master y enriquecer el candidate editorial
python3 media_analyzer.py master.mp4 --candidate candidate_base.json --out candidate.json

# Validar (history: lista o {videos:[...], platform_state:{...}})
python3 pre_publish_validator.py --candidate candidate.json --history history.json
echo $?   # 0 PASS · 10 REVIEW · 20 BLOCK · 30 PAUSE_PIPELINE

# Orquestador: ver cascada propuesta del día / evaluar una pieza
python3 publish_orchestrator.py plan --date 2026-12-21
python3 publish_orchestrator.py run --platform tiktok --piece A \
  --candidate candidate_base.json --history history.json --video master.mp4
```

## Heurísticas a calibrar (no vetar a ciegas con ellas)

Medido exacto: resolución/fps, LUFS/true-peak, clipping, pHash, SSIM aprox, letterbox.
Heurístico, marcado en la salida con `_heuristic`: `watermark_confidence` (detalle estático
en esquinas — ojo: puede marcar el logo propio del canal), `subtitle_safe_margin_pct`,
`opening_motion_score`, dinámica por diff de fotogramas y prosodia por RMS. Calibrar contra
masters reales aprobados por pablo antes de convertir alertas de estas métricas en vetos.

## Contrato candidate (resumen)

Editorial (lo aporta el pipeline/guionista): `script_text`, `opening_hook_text`,
`narrative_arc`, `verifiable_claims_count`, `filler_ratio`, `bgm_track_id`, `title`,
`description`, `hashtags`, `promise_alignment_score`, `ai_disclosure_applied`,
`publishing_auth_method` (`official_api|metricool|platform_native|manual_official_app`),
`human_signoff_approved`, `platform`, `surface`, `scheduled_at`.
Técnico (lo rellena `media_analyzer.py`): `video_tech`, `audio_metrics`, `visual_metrics`,
`visual_assets` (lista con `origin/transformed/phash`).

## Corrección auditoría 2026-12-18 (spec 1.1.0)

| Falla | Efecto en producción | Arreglo | Prueba |
|---|---|---|---|
| Ventana 24 h exacta sin tolerancia | Ayer 12:30 salió 12:30:40 → hoy 12:30 ve 3 posts en 24 h → **veto diario** | `slot_tolerance_minutes: 30` | `test_rezago_de_segundos_ayer_no_veta_1230_de_hoy` |
| Historial ordenado como texto | `-05:00` y `Z` mezclados desordenan rachas de arco/BGM/retención | orden por instante | `test_orden_por_instante_no_por_texto` |
| 1 video = 4 entradas (una por red) | cuota BGM «3 de 20» = 1 video; 1 casi-duplicado pHash = veto | historial por video | `test_un_video_en_4_redes_*` |
| Re-validar un video ya publicado en otra red | similitud 1,0 consigo mismo = veto (reserva, OK parcial) | excluye el propio `video_id` | `test_revalidar_mismo_video_*` |
| Breaker PUB-03 con 0,30 absoluto | % visto normal de Shorts 60 s (26,7%) congela la red 48–72 h | índice relativo <0,6; absoluto solo <0,15; % normalizado | `TestRetencion` |
| 3 alertas heurísticas = BLOCK | heurísticas «a calibrar» vetaban por la puerta de atrás | `calibrated:false` no cuenta para BLOCK | `test_tres_heuristicas_*` |
| Watermark heurístico = veto | fondo estático con detalle / logo propio = veto | 0,15–0,6 alerta, >0,6 veto | `test_watermark_heuristico_medio_es_alerta` |
| Master mudo | `capture.mjs` usa anullsrc si falta mix.wav; peak −inf pasaba | `min_audible_lufs: -30` veto | `test_master_mudo_es_veto` |
| Render truncado | MP4 válido y corto pasaba VIS-04 | `expected_duration_s` ±0,2 s | `test_render_truncado_es_veto` |
| Metadatos iguales entre redes (día 1) | nadie lo verificaba | `metadatos_hermanos` en MET-01 | `test_metadatos_iguales_entre_redes_alerta` |
| SCR-01 medía palabras función | 2 guiones sin tema común = 0,63 (alerta 0,72) | palabras de contenido | `test_molde_del_canal_no_es_similitud` |

`python3 -m unittest -v` corre las 24 originales (3 ajustadas al contrato nuevo, ver diff) + 16 de auditoría.
