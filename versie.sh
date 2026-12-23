#!/bin/sh
# Nieuwe versie: ./versie.sh 7 "23 dec 2026"  (daarna bovenaan CHANGELOG.md invullen wat er nieuw is)
# Het nummer staat ook achter de lib-bestanden, zodat een browser nooit een oude lib bij een nieuwe pagina gebruikt.
set -e; [ -n "$1" ] && [ -n "$2" ] || { echo "gebruik: ./versie.sh nummer datum"; exit 1; }
sed -i "s/const VERSIE = [0-9]*, DATUM = '[^']*'/const VERSIE = $1, DATUM = '$2'/; s/\.js?v=[0-9]*'/.js?v=$1'/g" index.html lib/film.js
grep -q "^## $1 " CHANGELOG.md || sed -i "2a ## $1 ($2)\n- \n" CHANGELOG.md
echo "versie $1: $(grep -o "?v=$1'" index.html | wc -l) verwijzingen bijgewerkt"
