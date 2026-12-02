#!/bin/sh
# .152 Writes assets/baking/list.json = every picture in assets/baking/ with its git sha and size. It is the BACKUP list the phones use when GitHub's
# list service does not answer (60 asks an hour per network): then BakingPics() (repofolder.js) reads this file from the app's own site instead.
# Run it after adding / replacing / deleting baking pictures (a GitHub Action also runs it on every push that touches assets/baking/).
cd "$(dirname "$0")" || exit 1
git add -A assets/baking >/dev/null 2>&1
git ls-files -s assets/baking | while read -r mode sha stage path; do
  case "$path" in *.jpg|*.jpeg|*.png|*.webp|*.JPG|*.JPEG|*.PNG|*.WEBP) ;; *) continue ;; esac
  size=$(wc -c < "$path" | tr -d ' ')
  printf '{"path":"%s","sha":"%s","size":%s}\n' "${path#assets/baking/}" "$sha" "$size"
done | awk 'BEGIN{printf "{\"files\":["} NR>1{printf ","} {printf "%s",$0} END{print "]}"}' > assets/baking/list.json
echo "assets/baking/list.json: $(grep -o '"path"' assets/baking/list.json | wc -l | tr -d ' ') pictures"
