# RISEN Meals (new, Dec 2026)

This folder IS the RISEN recipe pack (`2026-12-06.8`). Change it and every phone that said YES to
"Load RISEN recipes?" follows by itself the next time RISEN is opened with internet. No release needed.

- `recipes.json` = the text of every recipe (built by the planner from Siza's master copy on his Mac,
  Desktop/RISEN-Meals: one folder per recipe + IMAGE-LIST.md). Categories:
  `breakfast` · `lunch` · `dinner` · `salads` (Salads & Soups) · `snacks` · `desserts` · `drinks`.
- **Pictures: drop them in `IMAGES/`**, named EXACTLY after the recipe's id: `perfect-guacamole.jpg`
  (the names are in IMAGE-LIST.md on the Mac, column "File name"). JPG best (PNG / WebP fine), about
  1200 px wide, under 3 MB. A picture is found by its FILE NAME wherever it sits in this folder,
  so one in a category folder (`05-Snacks/`) works too.
- `MENU.md` = the whole menu at a glance (per category: #, name, kcal, P/C/F, book, picture ✅/❌). Rebuilt by `python3 make-menu.py` (repo root) after every change; never edit it by hand.
- After adding / replacing / deleting pictures run `./make-lists.sh` and commit `list.json`
  (the backup list phones use when GitHub's list service does not answer). A picture missing
  from the list still arrives whenever GitHub's normal list answers.

## One recipe in `recipes.json`

```json
{ "id": "perfect-guacamole", "category": "snacks", "name": "Perfect Guacamole", "serves": 4, "kcal": 88,
  "macros": { "p": 1.3, "c": 6.1, "f": 7.4 },
  "health": "Per serving: … Nutrition: USDA SR28.",
  "ingredients": ["1 large avocado (200 g)", "…"], "method": "1. …\n2. …" }
```

- `id`: small letters, digits and dashes. **Never change it and never reuse it.**
- `macros` = grams of protein / carbs / fat per serving (shown on the recipe page). Other fields
  (`nutrition`, `time`, `source`, `alcohol`, `portion`) are kept for later and ignored by the app today.
- This repo is public: anyone can see these files.

The old recipe pack (`.91`) is parked in `assets/_parked/recipes-old/` and is never read again.
