#!/bin/sh
# .152 / .155 / 2026-12-06.8 Writes list.json in assets/baking/, assets/exercises/, assets/intro/ and assets/RISEN-Meals/ = every picture / clip in that folder (and its subfolders) with its git
# sha and size. It is the BACKUP list the phones use when GitHub's list service does not answer (60 asks an hour per network): then RepoFolder (repofolder.js)
# reads <folder>/list.json from the app's own site instead, and still checks every downloaded file against its sha.
# RUN IT after adding / replacing / deleting any baking picture, exercise clip / still or intro clip, and commit the list.json files.
cd "$(dirname "$0")/.." || exit 1
for dir in assets/baking assets/exercises assets/intro assets/RISEN-Meals music; do
  [ -d "$dir" ] || continue
  git add -A "$dir" >/dev/null 2>&1
  git ls-files -s "$dir" | while read -r mode sha stage path; do
    case "$path" in *.jpg|*.jpeg|*.png|*.webp|*.mp4|*.mov|*.mp3|*.m4a|*.aac|*.wav|*.MP3|*.M4A|*.JPG|*.JPEG|*.PNG|*.WEBP|*.MP4|*.MOV) ;; *) continue ;; esac
    size=$(wc -c < "$path" | tr -d ' ')
    printf '{"path":"%s","name":"%s","sha":"%s","size":%s}\n' "${path#$dir/}" "${path##*/}" "$sha" "$size"
  done | awk 'BEGIN{printf "{\"files\":["} NR>1{printf ","} {printf "%s",$0} END{print "]}"}' > "$dir/list.json"
  echo "$dir/list.json: $(grep -o '"path"' "$dir/list.json" | wc -l | tr -d ' ') files"
done
