#!/usr/bin/env bash
# Corre todas las pruebas de la fábrica tras la auditoría 2026-12-18. Desde fabrica/:
#   bash auditoria/correr_todo.sh            (CHROME=/ruta/chrome para incluir el render)
set -u; cd "$(dirname "$0")/.."; r=0
echo "== afinamiento v1-compat";  python3 -I afinamiento/tests/test_engine.py    | tail -1 || r=1
echo "== afinamiento auditoria";  python3 -I afinamiento/tests/test_engine_v2.py | tail -1 || r=1
echo "== validador (24 + 16)";    (cd validador && python3 -m unittest 2>&1 | tail -1) || r=1
echo "== boveda";                 python3 -I boveda/test_boveda.py | tail -1 || r=1
echo "== subtitulos";             node kit-visual/test-caption-zone.mjs | tail -1 || r=1
if [ -n "${CHROME:-}" ]; then echo "== render"; bash pipeline/test_capture.sh || r=1; else echo "== render: omitido (sin CHROME)"; fi
echo "== simulacion";             python3 -I auditoria/simulacion_afinamiento.py | python3 -I -c "import json,sys;d=json.load(sys.stdin);print('regla nula vigente v1/v2:',d['regla_nula_promovida_v1_crec0.0'],d['regla_nula_promovida_v2_crec0.0'],'| retención roja v1/v2 %:',d['estable_v1_pct_retencion_roja'],d['estable_v2_pct_retencion_roja'])"
exit $r
