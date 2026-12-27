#!/bin/sh
# Makes the Home layout TEST pages 1.html .. 4.html from me.html (`2026-12-21.1`). RUN THIS after make-me.sh.
# Each = me.html + <html data-layout="N"> + layouts.css. Delete them (and layouts.css, and this file) once Siza picks one.
cd "$(dirname "$0")/.." || exit 1
for n in 1 2 3 4; do
  sed -e "s|<html lang=\"en\">|<html lang=\"en\" data-layout=\"$n\">|" \
      -e 's|<link rel="stylesheet" href="styles/styles-3.css">|<link rel="stylesheet" href="styles/styles-3.css">\n<link rel="stylesheet" href="styles/layouts.css">|' me.html > $n.html
  # `2026-12-21.4/.5` (Siza) the test pages live in their own folder: layout-tests/N.html (<base href="../"> keeps every file path working)
  mkdir -p layout-tests
  [ "$n" = 1 ] && sed -i.bak 's|<script src="code/coach.js"></script>|<script src="code/coach.js"></script>\n<script src="code/layout1.js"></script>|' 1.html && rm -f 1.html.bak
  sed -e 's|<meta charset="utf-8">|<meta charset="utf-8">\n<base href="../">|' $n.html > layout-tests/$n.html
  rm $n.html; grep -q '<base href="../">' layout-tests/$n.html && echo "layout-tests/$n.html made" || { echo "ERROR: layout-tests/$n.html"; exit 1; }; continue
  grep -q "data-layout=\"$n\"" $n.html && grep -q layouts.css $n.html && echo "$n.html made" || { echo "ERROR: $n.html"; exit 1; }
done
