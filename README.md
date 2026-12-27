# RISEN — NEVER TOO LATE

Personal health app for iPhone (PWA): gym training, supplements, gym classes and meals.
No accounts, no server. Your data stays on the phone and works offline.

Live: https://wrabaa.github.io/risen/

**Read `CLAUDE.md` first**: the project brief (what the app is, the brand, the decisions).

## Install on iPhone
1. Open the link above in **Safari**
2. Tap **Share → Add to Home Screen**
3. Open RISEN from the home screen icon

A Safari tab keeps its own, separate data, so always use the icon.

## Folders
| Folder / file | What it holds |
|---|---|
| `index.html`, `me.html`, `baking.html` | the pages (`me.html` is made by `tools/make-me.sh`) |
| `code/` | all JavaScript (`db.js` = storage and backup) |
| `styles/` | all CSS |
| `data/` | gym class schedule |
| `assets/`, `music/` | pictures, clips, fonts, songs |
| `qiyam/` | the Deen page |
| `tools/` | scripts and design notes |
| `tests/` | tests: updates, workouts, supplements, classes, backup |
| `sw.js` | offline cache and updates |

## Releasing an update
1. Run the tests (below).
2. Change `VERSION` at the top of `sw.js` (`YYYY-MM-DD.N`).
3. A new code file goes in `CORE` in `sw.js`; a new or replaced picture in `ASSETS` (replace = raise its number).
4. Push to `main`.

## Tests
In this folder run `python3 -m http.server 8765`, then open http://localhost:8765/tests/.
They run only on localhost, because they erase the data of the address they run on.

## Data
Stored in IndexedDB on the phone (`code/db.js`). Never delete or rename a store; add every new store to Export / Import / Reset.
Songs added from the phone are not in the backup.
