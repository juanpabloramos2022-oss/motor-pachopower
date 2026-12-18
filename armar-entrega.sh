#!/bin/sh
# armar-entrega.sh — arma una entrega desde lo commiteado (HEAD), en dos ZIP separados, y su MANIFIESTO:
#   codigo-<tanda>.zip      TODO el código del repo: kit, bancos completos, pipeline, motores, tests y datos (sin ningún .md)
#   documentos-<tanda>.zip  todos los .md (informes, README, LEEME por frente/familia) + MANIFIESTO-<tanda>.txt
# El manifiesto lista archivo por archivo qué va en cada ZIP: un documento que cite un archivo que no está en el
# código lo delata. Muestras (videos/imágenes de muestras/) van aparte, nunca dentro de los ZIP.
#   sh armar-entrega.sh tanda4
set -eu
cd "$(dirname "$0")"
T="${1:-tanda4}"
mkdir -p entrega
rm -f "entrega/codigo-$T.zip" "entrega/documentos-$T.zip" "entrega/MANIFIESTO-$T.txt"
CODIGO=$(git ls-files | grep -v '\.md$' | grep -v '^muestras/' | grep -v '^entrega/')
DOCS=$(git ls-files '*.md' | grep -v '^entrega/')
git archive --format=zip -o "entrega/codigo-$T.zip" HEAD $CODIGO
{ echo "MANIFIESTO $T — commit $(git rev-parse --short HEAD)"; echo; echo "== codigo-$T.zip ($(echo "$CODIGO" | wc -l) archivos)"; echo "$CODIGO";
  echo; echo "== documentos-$T.zip"; echo "$DOCS"; echo "MANIFIESTO-$T.txt";
  echo; echo "== muestras (aparte, no van en los ZIP)"; git ls-files muestras/; } > "entrega/MANIFIESTO-$T.txt"
git archive --format=zip -o "entrega/documentos-$T.zip" HEAD $DOCS
(cd entrega && zip -q "documentos-$T.zip" "MANIFIESTO-$T.txt")
ls -la entrega
