#!/bin/sh
# Draait alle tests tegelijk en laat fouten zien. Nodig: Node en Playwright met Chromium. Voor de losse app eerst `npm run bouw`.
cd "$(dirname "$0")" && mkdir -p uit || exit 1
node unit.js > uit/unit.txt 2>&1 & node breed.js > uit/breed.txt 2>&1 & node extra.js > uit/extra.txt 2>&1 &
for d in A B C D E F G; do node e2e.js $d > uit/$d.txt 2>&1 & done
[ -f ../uit/index.html ] && node los.js > uit/los.txt 2>&1 &
wait
grep -H "ERR\|GESTOPT\|Error:" uit/*.txt
