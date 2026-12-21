#!/bin/sh
# Makes the Home layout TEST pages 1.html .. 4.html from me.html (`2026-12-21.1`). RUN THIS after make-me.sh.
# Each = me.html + <html data-layout="N"> + layouts.css. Delete them (and layouts.css, and this file) once Siza picks one.
cd "$(dirname "$0")" || exit 1
for n in 1 2 3 4; do
  sed -e "s|<html lang=\"en\">|<html lang=\"en\" data-layout=\"$n\">|" \
      -e 's|<link rel="stylesheet" href="styles-3.css">|<link rel="stylesheet" href="styles-3.css">\n<link rel="stylesheet" href="layouts.css">|' me.html > $n.html
  if [ "$n" = 1 ]; then      # `2026-12-21.4` (Siza) layout 1 lives in its own folder: layout-tests/1.html (<base href="../"> keeps every file path working)
    mkdir -p layout-tests
    sed -e 's|<script src="coach.js"></script>|<script src="coach.js"></script>\n<script src="layout1.js"></script>|' -e 's|<meta charset="utf-8">|<meta charset="utf-8">\n<base href="../">|' 1.html > layout-tests/1.html
    rm 1.html; grep -q '<base href="../">' layout-tests/1.html && echo "layout-tests/1.html made" || { echo "ERROR: layout-tests/1.html"; exit 1; }; continue
  fi
  grep -q "data-layout=\"$n\"" $n.html && grep -q layouts.css $n.html && echo "$n.html made" || { echo "ERROR: $n.html"; exit 1; }
done
