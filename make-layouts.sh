#!/bin/sh
# Makes the Home layout TEST pages 1.html .. 4.html from me.html (`2026-12-21.1`). RUN THIS after make-me.sh.
# Each = me.html + <html data-layout="N"> + layouts.css. Delete them (and layouts.css, and this file) once Siza picks one.
cd "$(dirname "$0")" || exit 1
for n in 1 2 3 4; do
  sed -e "s|<html lang=\"en\">|<html lang=\"en\" data-layout=\"$n\">|" \
      -e 's|<link rel="stylesheet" href="styles-3.css">|<link rel="stylesheet" href="styles-3.css">\n<link rel="stylesheet" href="layouts.css">|' me.html > $n.html
  [ "$n" = 1 ] && sed -i 's|<script src="coach.js"></script>|<script src="coach.js"></script>\n<script src="layout1.js"></script>|' 1.html
  grep -q "data-layout=\"$n\"" $n.html && grep -q layouts.css $n.html && echo "$n.html made" || { echo "ERROR: $n.html"; exit 1; }
done
