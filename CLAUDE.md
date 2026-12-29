# RISEN — Project Brief (read this first, every session)

## What RISEN is
A personal health app for Siza (and a few friends) — **NEVER TOO LATE**.
Gym training, meds/supplements, gym group classes and meals, in one simple app.
It is NOT an international product: simple, useful, fast to understand beats feature-rich.
Rule of thumb: **one screen, one job, one big button. No manual needed.**

## Folders (`2026-12-21.9`, Siza: "every folder named so I know what it is for")
- TOP LEVEL = only what must be there: `index.html` (friends) · `me.html` (Siza, made by `tools/make-me.sh`) · `baking.html` · `sw.js` · the 3 `manifest*.json` · `README.md` · `CLAUDE.md`.
- `code/` all JS · `styles/` all CSS (a `url()` inside a CSS file is found from `styles/`: write `../assets/…`; a picture put in a CSS VARIABLE from JS needs a full address, `new URL(path, document.baseURI)`) · `tools/` scripts + DESIGN.md / EXERCISES.md (run them from anywhere: they go to the repo root themselves) · `data/` gym schedule · `music/` · `qiyam/` (Deen page, name fixed) · `layout-tests/` · `stills-aside/` (kept for Siza, NOT used by the app).
- `assets/`: `app/` (icons, R mark, Starbucks logo, the main intro clip bg.mp4/jpg — NOT in intro/, which is auto-listed) · `fonts/` · `intro/` (extra intro clips, auto-listed) · `headers/<page>/` (top-of-page clips + their first-frame .jpg; classes = photos) · `home-cards/` (photos on the Home cards + the THIS WEEK arc) · `instructors/` · `deen/` (Deen backgrounds) · `exercises/` · `RISEN-Meals/` (name kept: renaming = 50 MB re-download) · `baking/`.

## How it runs
- Files: `index.html` (markup only) · `styles.css` · `shared.js` (helpers every tab uses) ·
  `app.js` (data + Home) · `app-nav.js` (tabs, swipe, pull to refresh, ENTER) · `app-settings.js` (Settings, backup, updates, install) — ONE app shell split in three since `2026-12-06.31`, same global scope, load in this order · `profile.js` (profile button, Personal info) · `coach.js` (instructor: Users, `.124`) · `media.js` (content that comes from repo folders by itself: exercise pictures / clips `.90`, recipe pack `.91`) · one file per tab. A new file must be
  added to `CORE` in `sw.js` or it will not work offline.
- Plain HTML/CSS/JS PWA, no build step, no framework. Styles: `styles.css` → `styles-2.css` → `styles-3.css` (one sheet split in three, `.31`; every page, incl. `qiyam/index.html`, loads all three in this order). Hosted on GitHub Pages:
  https://wrabaa.github.io/risen/ (repo `wrabaa/risen`, branch `main`).
- Installed on iPhone via Safari → Share → Add to Home Screen.
- Fully offline, no accounts, no server, no analytics. Each phone keeps its own data.
- Data: IndexedDB (`db.js`) with a versioned schema — never lose user data on update.
  Every new store goes into Export / Import / Reset.
- Photos: `photo.js` (resize ≤1000px JPEG, stored in IndexedDB, included in backup; a GIF / WebP is kept as it is, up to 5 MB, so it stays animated; on an EXERCISE a short video clip, MP4 or MOV up to 8 MB, may be chosen instead and plays silent and looping, `.87`).
- Service worker `sw.js` — bump `VERSION` on every release (format `YYYY-MM-DD.N`).
  App files (pages, code, `data/`) are re-downloaded on every release. Images and fonts live
  in their own cache that survives releases, driven by the `ASSETS` list at the top of `sw.js`:
  **add an image → new line with number 1 · replace an image (same name) → raise its number
  by 1 · remove an image → delete its line.** Forgetting this means phones keep the old image.
- **Shared address (`2026-12-13`):** RISEN, QIYAM (`wrabaa/noor`), Green Eye and SilkSmith all live on `wrabaa.github.io` and share ONE Cache Storage. A service worker may only ever delete caches with ITS OWN prefix (RISEN: `risen-…` + `risen.recipes`). Green Eye and SilkSmith used to delete everything else (they wiped RISEN's saved songs, covers and clips); fixed in both repos on 2026-12-13. Several Home Screen web apps on one address also confuse the iPhone's lock-screen player (it may open the wrong app): only RISEN + QIYAM stay as icons.
- Offline safety net (`.46`): a page request with no cached copy and no network serves the cached
  `index.html` instead of the browser's error (`sw.js`); non-page files are unchanged.
- A new release never takes the screen away (`.135`): it loads when the intro is tapped (the app reloads straight onto Home, flag
  `risen.skipIntro` in sessionStorage, no second intro) or when the app goes to the background on a quiet Home / the intro; otherwise it waits.
- **Fixed IDs — never change, never reuse:** built-in exercises (`library.js`, `lib-…`) and
  schedule classes (`data/gym-classes.json`, `fz-c01…`). History, photos and attendance hang
  on them. Names can change freely. Rebuilding the exercise list: use `aliases` (old → new)
  and `retired` in `library.js` (see the comment there); nothing on the phone is deleted.
- `UPGRADES.md` (private repo) = upgrade ideas after this plan, one section at a time, discussed first,
  with a "Where we are" block that is updated after every section.
- Status bar meta must stay `black` (opaque). `black-translucent` breaks full screen on
  current iOS (bottom 62px gap). Do not touch.

## Brand (keep EXACTLY)
Background #0B0B0B · cards #1A1A1A · borders #262626 · text #F2F2F2 · muted #9A9A9A ·
ONE accent volt #CCFF00 (buttons, active, highlights, done). Oswald (headlines, uppercase,
big numbers) + Inter (body). 20px rounded cards (since `.54`, see `DESIGN.md`), pill buttons, simple line icons.
Supporting colours (named on `:root` in `styles.css`, use the names, never raw codes):
`--danger` #FF6B6B (delete/reset ONLY — the one exception to "one accent") · `--live` #E5252A (the red LIVE tag on Home's CLASSES tile ONLY, white text; Siza asked for red, `.88`) · `--field` #0F0F0F
(inputs) · `--press` #202020 · `--dash` #3A3A3A · `--mid` #4A4A4A · `--dim` #5A5A5A ·
`--faint` #6A6A6A · `--off` #2A2A2A · `--soft` #C9C9C9 · `--soft2` #D6D6D6 · `--volt-press` #B8E600 ·
tab bar glass: `--glass` rgba(20,20,20,.95) (`2026-12-29.11`; before .84; it was .62 and let lime show through bright) · `--glass-hi` rgba(255,255,255,.1) (the pill behind the active tab) · `--chip` rgba(11,11,11,.55) (small label chips that sit on a photo, `.82`; also the role card's dim) · `--scrim` rgba(11,11,11,.92) (role card background without blur, `.134`) ·
depth (`.54`): `--bg-top` #141414 + `--glow` (≤4% lime) = the background gradient `--bg-grad` · `--hairline` white 8% (card edge) ·
`--hilite` white 6% (light along a card's top) · Home (`.57`): `--glass-tile` (frosted tile, no blur) · `--volt-tint` / `--volt-edge`
(lime tint and edge of the 01 TRAINING tile) · motion (`.56`): `--volt-flash` (lime flash on a ticked set row) · `--ease` / `--spring` (curves) · `--shadow` · `--glass-sheet` · `--glass-bar` · `--glass-solid` (fallback when the
browser cannot blur) · `--volt-glow` (under the main button and active tab icon) · `--r-card` 20px · `--card-depth` ·
studio tags (Classes only, subtle): `--studio-energy` #D9A25E · `--studio-balance` #7CB9AE ·
`--studio-power` #A592D6.
No dot-matrix font. Intro = Siza's photo + logo + "STRONGER EVERY DAY" + no ENTER button (tap anywhere enters; the look of ENTER is to be redesigned later, `.67`)
(all text/buttons in code, never baked into images).

## Structure
Intro → Home. Tab bar (a floating glass pill, icons only): **HOME · GYM · MEALS · SUPPS · CLASSES** (+ on me.html a crescent = the DEEN page `qiyam/`, see `2026-12-04.1`; Settings > Show Qiyam turns it off, setting `showQiyam`, `2026-12-28.1`). A round profile button (top right of the shared top bar) opens the profile page: SETTINGS · PERSONAL INFO.
- **HOME** (`app.js`): greeting (GOOD MORNING + name; on me.html a shuffled B&W portrait), tiles TODAY'S WORKOUT (shortcut to today's gym day),
  WEEKLY PROGRESS, SUPPLEMENTS, WATER, COFFEE, TRY TODAY (a recipe card, `.98`), CLASSES, MUSIC, WEEK SUMMARY (four big rings: workouts · supplements taken/due ·
  classes attended · water). Every card can be minimized (`.114`). Under the last card: the MY PROGRESS button (moved from Gym, `2026-12-28.1`). The old STREAK tile is gone (`2026-12-04.7`, code removed `.14`).
- **GYM** (`gym.js`, `library.js`): Week (Mon–Sun, today lime) → Day (+ ADD EXERCISE,
  list, Copy to…, START WORKOUT on today) → Exercise (photo, sets/kg/reps, notes,
  "Last time"). Logging: pre-filled sets, ✓, auto rest timer, finish. History per exercise ID.
  Program in background (rename / New program link at bottom).
- **SUPPS** (`meds.js`; the tab used to be called MEDS, code and data keep the name "meds"; title inside the tab:
  "Supplements"): progress ring, doses grouped by time with ✓ TAKE ALL, compact
  cards with box photo, 7-day dots; My meds list (tap row → edit, pause/delete inside).
- **CLASSES** (`classes.js`, `data/gym-classes.json`, `assets/instructors/`):
  opening the tab asks "Load Fitness Zone schedule?" until answered: YES / START EMPTY, or
  × / NOT NOW = ask again next time (the sheet stops above the tab bar). The tab opens on
  TODAY'S TIMELINE (live timing, NOW line, ✓ ATTENDED, ⭐ star per class); tap a
  weekday circle for another day (no day swipe: a sideways swipe changes the TAB); WEEK button = 7-day list + my stats + instructors list. Chips (one line, scrolls sideways if needed): ALL ·
  ★ (my classes) · Energy/Balance/Power. Tap a class = edit; tap an instructor photo = instructor page.
- **MEALS** (`meals.js`): Seeds (`2026-12-23.1`, 5 section cards then the recipes, via `sub`: Crackers · Bites · Puddings & Bowls · Drinks · Spreads; card fallback `assets/app/seeds-card.jpg`; a section with its own `pic`, today Crackers, shows that until it has a recipe picture) · Breakfast · Lunch · Dinner · Salads & Soups · Snacks · Desserts · Drinks (`2026-12-05.2`) → recipes →
  recipe page (photo, ingredients one per line stored as objects `{text}`, how-to, Move to…).
- **PROFILE PAGE** (`#settings` in `index.html`, `profile.js`; two segments):
  **SETTINGS**: rest timer, Export/Import backup, View intro, Reload gym schedule, Clear all classes, Reset all data, version line.
  **PERSONAL INFO**: name, profile photo, height, weight, body measurements (dated, with history).


- Old Home layout test pages, the wheel picker and the set-aside portraits were removed (`2026-12-27.5`); they are in git history.
- **3D lime buttons (`2026-12-21.1`):** every `.primary` and `.play` = raised lime (light top, deep bottom, dark rim, shadow; italic heading font); pressed = sinks. Block at the end of `styles-3.css`.

## Private notes (read first)
Release history, status, plans, reviews, iPhone tests and personal notes live in the PRIVATE repo `wrabaa/risen-notes` (its `CLAUDE.md` = the full notes, plus `REVIEW.md`, `UPGRADES.md`, `IDEAS.md`, `IPHONE-TESTS.md`).
At the start of a session attach and clone it, read its CLAUDE.md, and write every release note / status there, NOT here. This public file keeps only the technical rules (GitHub Pages serves it to anyone).
Live release: see `VERSION` on line 3 of `sw.js`.

## Decisions & history (WHY things are the way they are — do not "fix" these)
**App-wide**
- Web app (PWA) first because the Apple Developer account is blocked by payment from
  Lebanon. Later it may be wrapped as a native app (Capacitor) for iCloud sync + Apple Health.
- Personal + a few friends. Each phone is separate; friends can't affect each other's data.
- Storage moved from localStorage to IndexedDB early (photos would exceed ~5 MB).
- `persisted()` is false on iPhone → backups are manual (Settings → Export backup).
  No reminders anywhere (Siza, `2026-12-27.4`). The last-backup date is saved only when export really completes.
- Full-screen bug history: iOS standalone with `black-translucent` paints only 812 of 874 pt
  → 62 pt dead strip at the bottom. `100lvh` made it worse (content cut). Fix = opaque
  `black` status bar. Debug panel was removed after the fix.
- Intro: text and buttons baked into a picture broke on every screen size → rule: photos are
  backgrounds only; all text/buttons are real HTML. Intro photo = Siza's real B&W photo (taken by Siza); since `.55` = the RISEN character (Siza, AI) doing battle ropes, B&W with the lime chest logo.
- Navigation: ☰ menu was removed; bottom tab bar (and, since `.62`, a sideways swipe on a tab page) moves between tabs (the round profile button = Settings + Personal info).
  Calendar and Progress tabs were removed on purpose (not needed; "Last time" on each
  exercise IS the progress tracking).
- Name: set in Profile > Personal info (no pop-up on first ENTER since `.61`); until it is set the greeting is just "HELLO" (friends use the app too).
- Every editor: auto-save (0.4 s) + visible "✓ Saved" + DONE button + flush on
  background (`visibilitychange` / `pagehide`). Settings shows "✓ Saved" too (`.39`).
- Every "are you sure?" is the RISEN sheet `ask()` in `shared.js` — never the system
  `confirm()`. Red outline button = deletes something; lime = everything else.
- Words: "program" (not plan/routine) · "workout" (not session) · "delete" (not remove).
- A NEW item with something filled in but no name is saved as "Untitled …"; an untouched new
  item is discarded; an existing item whose name is cleared keeps its last saved version.
- Add buttons: lime "+ ADD …" at the top of the list it adds to (exception: Classes' day
  timeline has it at the bottom, so the timeline comes first).
- Glow (`.57`): the lime glow (`--volt-glow`) belongs to the ONE main button on a screen: the ▶ (`.play`) on Home's TRAINING tile (the NOW card that took the glow in `.69` was removed in `.80`), the main `.primary` elsewhere
  (the Gym day's ADD EXERCISE gets `.nogl` while START WORKOUT is shown). Never more than one glowing button per screen.
- Home (`.57`): the week-summary rings fill as: workouts done / planned this week · doses taken / due · classes attended / starred
  (with none starred, a ring is full from the first one). Rings and numbers fill from empty when Home opens (`data-ring`, `data-count`).
- Motion (`.56`, `Motion` in `shared.js` + the MOTION block at the end of `styles.css`): only transform and opacity move. A
  new ✓ button calls `Motion.pop(button, row?)`; a number that should count up on open gets `data-count="N"` and its screen calls
  `Motion.count(root)` when it opens (Home: when the tab is entered or the app opens; Supps: when the tab opens, the ring starts
  from 0). Sub-pages, sheets and tab pages animate through their shared classes (nothing to add). Under
  `prefers-reduced-motion` nothing moves, only fades; keep that block in step with any new animation.
- Depth and glass (`.54`): a card = `--card` + hairline + `--card-depth` + `--r-card`; sheets and the sticky library header are
  blurred glass (the sheet backdrop only dims); at most TWO blurred layers on a screen (tab bar + one other: sheet, rest bar or
  sticky header; the toast does not blur); always a solid fallback in `@supports not (backdrop-filter)`.
- Tab bar (`.51`): a floating glass pill (43 px side margin, 54 px high since `2026-12-29.11`, above the home bar via `--tabb`; a tall soft fade behind it, `#app::after`), icons only (names are
  `aria-label`s), volt icon + lighter pill (`.tabpill`, slides via `--i`) on the active tab. It sits over the content, so
  EVERY screen that shows it needs `padding-bottom: var(--tabspace)`; toast / rest bar / Classes question sit above it
  (`--tabb` + `--tabh`). It steps out of the way (`body.typing`) while a text field is focused; that state is re-checked on every focus change,
  tap and redraw (`.60`), never left to the "focus lost" event alone (a field redrawn away while focused sends none). Sub-pages, Settings and
  sheets cover it. Never touch the status bar meta.
- Swipe back (`.52`, `SwipeBack` in `shared.js`): on every sub-page (`.subpage`) and Settings. The page follows the finger;
  on release (`.53`, like iOS) it goes back if dragged past 50% of the width at ANY speed, or flicked past 25% while still
  moving ≥ 0.3 px/ms; anything less snaps back.
  Commit slides the page out and then presses the page's OWN "<" button, so each page closes exactly as before (saves,
  flushes, redraws): a NEW sub-page therefore needs its "<" as the first `.iconbtn` in its `.subtop`. Never starts on
  top-level tab pages (not sub-pages), while a field is focused / `body.typing`, on input / textarea / select (sliders
  too) / `[data-noswipe]`, under a sheet or the photo viewer, or unless the first move is clearly horizontal and to the
  right (vertical scroll stays native; pages are `touch-action: pan-y`). A region with its own horizontal swipe gets
  `data-hswipe`: there only a swipe from the left edge (24 px) goes back.
- Storage cannot open → full-screen "RISEN can't open your data" + TRY AGAIN (`.40`); the app
  never opens looking empty. Home redraws whenever the app returns to the front.
- Delete levels: 🗑 exercise (history kept) · 🗑 day/workout · "New program" (archives,
  history kept) · Settings "Reset all data" (export first, double confirm).
- A failed Import shows a sheet that stays (reason, file size, version), not a toast (`2026-12-24.12`).
- Import is all-or-nothing: the file is checked first and any failure undoes everything.
  A release-.13 backup restores only name + rest timer. The confirm lists what is in the file.
- The backup date is stored only when the share sheet really finishes. If it cannot open,
  the file is kept two minutes and the next tap on Export opens it.
- Safari tab vs home-screen app = two separate data stores on iPhone (Siza's meds once looked
  "missing" for this reason; fixed with export/import). Since `.43` opening RISEN in a browser
  (not the icon) shows an install pop-up: iPhone/iPad = 3 illustrated steps, Android/Chrome =
  one INSTALL RISEN button, otherwise nothing; × closes it for the visit; never in the app.

**GYM**
- Siza thinks in DAYS, not "workouts": Week → Day → Exercise. No workout names, no days
  picker, no time field (the time field pre-filled "now" — that was a bug, removed).
- Day title is automatic from muscle groups (e.g. "Chest · Triceps").
- Old "workouts with days" data was converted once to one plan per weekday (done, .23).
- Home TRAINING tile = shortcut: shows the DAY name; tap → today's Day page (not the logger).
  0 exercises → "Rest day", no ▶. Running workout stays in sync with the plan (.24).
- Plan edits never rewrite the past (`.30`): a finished planned workout always counts for its
  day; a day can only be "missed" from the date it got its exercises (`since` on the day plan).
- THIS WEEK: a skipped workout drops out of the total (excused, like the streak).
  Extra workouts count for history / "Last time" only, not THIS WEEK or STREAK.
  STREAK: today not done yet doesn't break it; skipped-with-reason doesn't break it.
- 🗑 inside a running workout removes the exercise only for that day.
- Gym comfort (`.37`): screen stays awake during a workout; a workout in progress skips the
  intro and opens directly; sets are whole numbers 1–20; a failed FINISH keeps the workout open.
- Big − / + steppers on kg (±2.5) and reps (±1) in the log (`.68`); a ticked set that beats "Last time" gets ▲ PR (stored as `prs` on the finished session, shown as "PR today").
- Reps required to tick a set; empty kg = 0 (bodyweight). No sets ticked → offer discard.
- Rest timer starts automatically on ✓, default from Settings (1:30), ±15 s, flashes lime at 0 and plays a soft "pong" (`.94`).
- One photo per exercise, linked to exercise ID, shown everywhere; addable in the gym too.
- Exercise library = Siza's real gym (62 in `.47`, 82 in `.48`, `EXERCISES.md`), replaced the 66 generic ones through
  `aliases` / `retired` so plans, history and photos followed. Every exercise has `muscle` (library group, day title)
  and `equipment` (Machine/Cable/Dumbbell/Barbell/Bodyweight/Cardio; stored only, filter chips later). Images
  (`assets/exercises/<file>`) come later. T-bar row and Preacher curl stay retired until confirmed at the gym.
  A retired exercise that later gets a match moves to `aliases`; a phone where it was already in "My exercises"
  moves it (plan, history, notes, photo) and drops the stale entry. After a merge a day keeps ONE copy of the same exercise
  (the first); the old check at start-up runs once per library change (fingerprint in settings `libraryFollowed`).

**SUPPS (meds.js)**
- A med counts from the day it's added (earlier days = "not scheduled", not "missed"); every dose still shows in TODAY, but a dose earlier than the moment it was added is not counted as due / overdue on the NOW card (`.72`, `Meds.dueNow()` only).
- Known small flaw (accepted for now): changing a schedule re-judges past days. Exception
  (`.32`): a dose already taken TODAY follows its med to the new time (no double dose).
- Weekly = one weekday. Groups by exact time. Undo is per dose (on purpose, safer).
- No notifications: ON HOLD until the native Apple app (Capacitor). Do not build in the web app.

**CLASSES**
- Gym = Fitness Zone; 3 studios: Energy, Balance, Power. 33 classes, 17 instructors since `.95` (was 37 / 15)
  (Cesar has no photo; Zumba Thu 19:30 instructor unknown = TBA).
  Fri Pound time set to 17:30 (not labeled on the board — Siza's call). Since `.58`: Sixpax (Fri 18:00, Sat 09:30) and Fri Pound
  (17:30–18:00) last 30 minutes; every other class 60.
- Seed loads once on YES; afterwards it's normal editable data. Schedule classes carry
  `seed:true` and a fixed ID; "Reload gym schedule" resets only those.
- Instructor photos are public in the repo — Siza decided this is fine (they're already
  public in the gym's own app). New studio portraits since `.45`.
- "Clear all classes" also removes instructors (they belong to the old gym).
- ⭐ = `star:true` on the class record (no new store); kept by "Reload gym schedule". Home tile =
  next starred class today, else next class of any kind. Live timing only exists for TODAY.
  My stats = this calendar month. The tab always opens on today, scrolled to the live/next class.

**MEALS**
- 8 fixed categories (seeds since `2026-12-23.1`; breakfast, lunch, dinner, salads, snacks, desserts, drinks). Ingredients stored as objects `{text}` so grams/kcal can be added
  later without breaking recipes. RISEN recipes come from `assets/RISEN-Meals/recipes.json` (USDA numbers, kcal + P/C/F per serving; built book by book in the planner chat
  from Siza's cookbooks; rules: no pork, no alcohol (wine / wine vinegar / balsamic → apple cider vinegar), vanilla extract always flagged). Calories/barcode come later, planned in small steps.

## How we work (important)
- **Both Homes (Siza's rule, `.115`):** from now on EVERYTHING is built for both Homes (friends' `index.html` and Siza's `me.html`) unless Siza says "only for me" (then the tile gets `only:'me'`). Shared code (gym, stills, music, minimize…) already reaches both.
- **Siza + Claude (chat) plan; Claude Code builds; Siza tests on his iPhone.**
- Build ONLY what the message asks. Do not redesign, rename, move or remove anything else.
  If something is unclear, ask before building.
- Small steps. Never a huge change at once.
- Test in the browser at iPhone 13 and SE sizes before pushing; re-run other tabs' tests.
- When done, report: what changed (short list), choices you made, version number,
  how to test on iPhone. No long essays.
- Siza is not a developer: plain words, no jargon in reports.

- **Watch card (`2026-12-28.4`):** `code/stopwatch.js`; the box (`<template id="swTpl">` in index.html) is moved into the WATCH card on Home (no page). Card starts small (setting `watchOpen`): mini clock + running time. Timer · Stopwatch · Interval, time worked out from START (localStorage `risen.stopwatch`), tick each second only with the big card open (mute button), beeps need the app on screen. Ring picture `assets/app/stopwatch-ring.webp` (see-through). Big numbers are white. Cockpit dial (`2026-12-29.10`): `dial()` in stopwatch.js draws the metal rim, ticks, second needle and MIN / HOUR gauges (step once a minute; in Timer / Interval they show the time left); time of day is 12-hour AM / PM; the three buttons are amber glass in a metal rim; the old wave is gone.
- **Rest timer (`2026-12-28.16`):** raised card with a faded `home-cards/gym-rest-*` picture; ten lamps start dark and light up as the rest goes by (1-5 lime, 6-7 orange, 8-10 red; Siza asked for red here); buttons = raised caps in black slots. No white centre in the lamps, soft glow.
- **Music card (`2026-12-28.18`):** open card styled like the rest timer; progress = ten lamps (`.mlamps`), no thin line; song name lime; the minimized card is unchanged.
- **Record + needle (`2026-12-28.14`):** needle rests off the record; on play lands on the outer edge and moves in with the song; new song = out and back (music does not wait). The needle's SVG box must stay bigger than the arm: iPhone cuts what sticks out.
- **Press light (`2026-12-28.19`):** player and rest-timer buttons flash lime when pressed (`.lit`, `code/app.js`).
