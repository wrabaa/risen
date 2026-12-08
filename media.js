// RISEN content that lives in the GitHub repo and reaches the phones BY ITSELF, without a release (.90 exercises, .91 recipes).
//
// HOW IT WORKS: a folder of the repo (assets/exercises/, assets/RISEN-Meals/) is the source. Nothing in the code lists its files.
// When the app is open and online it asks GitHub what is in the folder, downloads what is new or changed (by `sha`), deletes what
// left the folder, and keeps the files on the phone for offline use. So: put a file in the folder and every phone has it the next
// time RISEN is opened online; replace it (same name) and phones follow; delete it and it goes.
// This is app content, not user data: it is NOT in Export / Import / Reset. If GitHub cannot be reached, nothing changes.
// Each folder has its own cache (`risen.exmedia`, `risen.meals`; the dot keeps them out of the app-version clean-up in sw.js,
// which deletes `risen-…`), and sw.js lets requests for these folders pass, so there is never a second copy.
//
//   ExMedia    = built-in exercise pictures / clips: a file named after an exercise's `file` in library.js (chest-press.mp4).
//   RecipePack = the RISEN recipes: assets/RISEN-Meals/recipes.json (the text) + one picture per recipe named after its id (tabbouleh.jpg).
// RepoFolder, MEDIA_TYPES and mediaName live in repofolder.js (`.138`), loaded before this file.

// ---------- Exercises: assets/exercises/<file>.mp4 | .mov | .jpg | .png | .webp | .gif ----------
//   a clip wins over a picture of the same exercise · over 8 MB is skipped · the user's own photo / clip always wins (gym.js, photo.js)
const ExMedia = (() => {
  const rank = n => /\.(mp4|mov)$/i.test(n) ? 0 : 1;                 // a clip before a picture
  // .105: the clips sit in body-part folders (assets/exercises/chest/…, back/, shoulders/, legs/, glutes/, biceps/, triceps/, core/, cardio/, flexibility/, rest/).
  // A clip is found by its FILE NAME wherever it sits (a clip in the wrong folder, or loose in assets/exercises/, still works). Day Off may have
  // several clips: day-off, day-off-2, day-off-3 … (one is picked at random each time the app opens, `dayOff()`).
  const F = RepoFolder({ dir: 'assets/exercises', cache: 'risen.exmedia', deep: true, fallback: listFallback('assets/exercises'), pick(rows) {
    const known = new Set(LIBRARY.list.map(e => e.file)), want = {};
    for (const r of rows.sort((a, b) => rank(a.name) - rank(b.name))) {
      const n = mediaName(r.name), type = n && MEDIA_TYPES[n.ext];
      // .115 STILLS: a picture in assets/exercises/still/ is the small still shown in the gym DAY list (stored under the key 'still/<name>'); it is never the exercise's own picture / clip
      if (/(^|\/)still\//i.test(r.path || '')) {
        if (n && /^(jpg|jpeg|png|webp)$/.test(n.ext) && type && (known.has(n.base) || /^day-off(-\d+)?$/.test(n.base)) && r.size <= 2 * 1024 * 1024 && !want['still/' + n.base]) want['still/' + n.base] = { name: r.name, path: r.path, sha: r.sha, type };
        continue;
      }
      if (!type || !(known.has(n.base) || /^day-off-\d+$/.test(n.base)) || r.size > 8 * 1024 * 1024 || want[n.base]) continue;
      want[n.base] = { name: r.name, path: r.path, sha: r.sha, type };
    }
    return want;
  } });
  const fileOf = id => { const x = typeof LIBRARY !== 'undefined' && LIBRARY.byId[id]; return x && x.file || null; };
  // The built-in picture / clip of an exercise: { url, type } or null (none in the folder, not downloaded yet, or a custom exercise)
  let dayPick = null;                      // the Day Off picture / clip of this opening of the app ('own:<key>' = one of HIS OWN, `2026-12-08.1`)
  // `2026-12-08.1` his own Day Off pictures / clips (the small + on the Day Off page) live in `photos` as 'dayoff-<id>' (so they ride in every backup)
  // and join the shuffle with the built-in ones. An older single own Day Off photo (key 'lib-fz-day-off') joins it too.
  const ownKeys = async () => { try { return (await RisenDB.photoKeys()).map(String).filter(k => k.startsWith('dayoff-') || k === 'lib-fz-day-off'); } catch (e) { return []; } };
  const ownUrls = new Map();               // key -> object URL (kept for the whole opening: the page may show it again)
  async function ownGet(key) {
    if (ownUrls.has(key)) return ownUrls.get(key);
    const p = await RisenDB.getPhoto(key); if (!p) return null;
    const r = { url: URL.createObjectURL(p.blob), type: p.type }; ownUrls.set(key, r); return r;
  }
  const pool = async () => [...(await F.keys()).filter(k => /^day-off(-\d+)?$/.test(k)).sort(), ...(await ownKeys()).sort().map(k => 'own:' + k)];
  async function dayOff() {                // built-in day-off, day-off-2, … + his own: one at random, never the same as the last opening, the same one all through this opening
    const ks = await pool(); if (!ks.length) return null;
    if (!dayPick || !ks.includes(dayPick)) {
      let last = ''; try { last = localStorage.getItem('risen.dayoff') || ''; } catch (e) {}
      const p = ks.length > 1 ? ks.filter(k => k !== last) : ks;
      dayPick = p[Math.floor(Math.random() * p.length)];
      try { localStorage.setItem('risen.dayoff', dayPick); } catch (e) {}
    }
    return dayPick.startsWith('own:') ? ownGet(dayPick.slice(4)) : F.get(dayPick);
  }
  async function addDayOff(files) {        // the + : store each chosen picture / clip (same rules as an exercise photo), and show the last one now
    let key = null;
    for (const [i, f] of [...files].entries()) {
      const r = await PhotoSlot.prepare(f, { video: true });
      key = 'dayoff-' + Date.now().toString(36) + i;
      await RisenDB.setPhoto(key, r.blob, r.width, r.height);
    }
    if (key) { dayPick = 'own:' + key; try { localStorage.setItem('risen.dayoff', dayPick); } catch (e) {} }
  }
  const get = async exerciseId => fileOf(exerciseId) === 'day-off' ? dayOff() : ((await F.get(fileOf(exerciseId))) || F.get('still/' + fileOf(exerciseId)));      // the clip, else (.115) the still as the picture
  const still = exerciseId => { const f = fileOf(exerciseId); return f && f !== 'day-off' ? F.get('still/' + f) : Promise.resolve(null); };         // Day Off has no still: its page plays a (shuffled) clip, `.121`         // .115: the small still of the day list
  const sync = (first = [], force = false) => F.sync([].concat(first.map(fileOf).filter(Boolean).map(f => 'still/' + f), first.map(fileOf).filter(Boolean)), force);
  // `.122`: what the list row shows for an exercise right now, as a short code. When a download finishes, a row whose code did not change is left alone
  // (before, EVERY finished file redrew every built-in row, so a playing Day Off clip started over at each of the ~20 downloads).
  const sigOf = async exerciseId => {
    const f = fileOf(exerciseId); if (!f) return null;
    if (f === 'day-off') { const ks = await pool(); return dayPick && ks.includes(dayPick) ? dayPick + (dayPick.startsWith('own:') ? '' : await F.sig(dayPick)) : null; }
    const a = await F.sig('still/' + f); if (a) return 'S' + a;
    const b = await F.sig(f); return b ? 'C' + b : null;
  };
  return { get, still, sigOf, sync, addDayOff, set onChange(fn) { F.onChange = fn; } };
})();

// ---------- Recipes (`2026-12-06.8`): assets/RISEN-Meals/recipes.json + one picture per recipe, named after its id, ANYWHERE in the folder ----------
//   (the planner's master copy sits on Siza's Mac in Desktop/RISEN-Meals: one folder per recipe + IMAGES/; recipes.json is built from it).
//   recipes.json = { "recipes": [ { "id": "perfect-guacamole", "category": "snacks", "name": "…", "serves": 4, "kcal": 88, "macros": {"p":1.3,"c":6.1,"f":7.4},
//                    "health": "one line", "ingredients": ["…"], "method": "1. …\n2. …" } ] }   (extra fields are ignored)
//   id: small letters, digits and dashes; NEVER change or reuse one (it ties the recipe on the phones to its picture and to updates).
//   category: breakfast | lunch | dinner | salads | snacks | desserts | drinks. Pictures: <id>.jpg | .png | .webp (≤3 MB) in IMAGES/ or any subfolder
//   (matched by FILE NAME wherever it sits, like the exercise clips). The text is always fetched (tiny); the pictures only when the user said YES
//   to the recipes (setting `recipePack` = 'yes'). What a phone does with the list is in meals.js (applyPack). The OLD pack (`.91`) was deleted from the repo
//   (`2026-12-06.11`); its copies on the phones stay hidden (meals.js `live()`).
const RecipePack = (() => {
  const DIR = 'assets/RISEN-Meals', ID = /^[a-z0-9][a-z0-9-]*$/;
  const wanted = () => { try { return S.settings.recipePack === 'yes'; } catch (e) { return false; } };
  const pics = listFallback(DIR);
  const F = RepoFolder({ dir: DIR, cache: 'risen.meals', deep: true, async fallback({ gitSha }) {
    // GitHub did not give the list: read recipes.json from the app's own site, and the pictures from the backup list (list.json, make-lists.sh)
    const r = await fetch(DIR + '/recipes.json?v=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return null;
    const b = await r.blob(), rows = [{ type: 'file', name: 'recipes.json', path: 'recipes.json', sha: await gitSha(b), size: b.size }];
    if (!wanted()) return rows;
    let more = null; try { more = await pics(); } catch (e) {}
    return rows.concat(more || []);
  }, pick(rows) {
    const want = {};
    for (const r of rows) {
      if ((r.path || r.name) === 'recipes.json') { want['recipes.json'] = { name: r.name, path: 'recipes.json', sha: r.sha, type: 'application/json' }; continue; }
      const n = mediaName(r.name), type = n && /^(jpg|jpeg|png|webp)$/.test(n.ext) && MEDIA_TYPES[n.ext];
      if (!type || !wanted() || !ID.test(n.base) || r.size > 3 * 1024 * 1024 || want['img/' + n.base]) continue;
      want['img/' + n.base] = { name: r.name, path: r.path || r.name, sha: r.sha, type };
    }
    return want;
  } });
  const num = v => Number(v) >= 0 && v !== null && v !== '' && isFinite(Number(v)) ? Math.round(Number(v) * 10) / 10 : null;
  let parsed = null, parsedSha = null;
  // The recipes of the pack as last downloaded: a clean list (bad entries are dropped), or null when there is no file yet
  async function list() {
    const s = await F.sig('recipes.json'); if (!s) return null;
    if (parsed && parsedSha === s) return parsed;
    try {
      const j = JSON.parse(await (await F.blob('recipes.json')).text()), seen = new Set(), out = [];
      if (!j || !Array.isArray(j.recipes)) return null;               // a wrong-shaped file is treated like a broken one: nothing changes on the phone (.96). Only a real, empty "recipes": [] empties the pack
      for (const r of j.recipes) {
        if (!r || typeof r.id !== 'string' || !ID.test(r.id) || seen.has(r.id) || typeof r.name !== 'string' || !r.name.trim()) continue;
        seen.add(r.id);
        const m = r.macros && typeof r.macros === 'object' ? { p: num(r.macros.p), c: num(r.macros.c), f: num(r.macros.f) } : null;
        out.push({ id: r.id, category: String(r.category || '').toLowerCase(), name: r.name.trim().slice(0, 60),
          ingredients: (Array.isArray(r.ingredients) ? r.ingredients : []).map(x => String(x).trim()).filter(Boolean),
          method: typeof r.method === 'string' ? r.method : Array.isArray(r.method) ? r.method.join('\n') : '',
          kcal: Number(r.kcal) > 0 ? Math.round(Number(r.kcal)) : null, serves: Number(r.serves) > 0 ? Number(r.serves) : null,
          macros: m && m.p !== null && m.c !== null && m.f !== null ? m : null,
          health: typeof r.health === 'string' ? r.health.trim() : '' });
      }
      parsed = out; parsedSha = s; return out;
    } catch (e) { return null; }
  }
  const image = id => F.get('img/' + id);                                             // { url, type } or null
  const imageBlob = id => F.blob('img/' + id);                                        // the picture's bytes (the TRY TODAY card makes its own URL from them)
  const images = async () => new Set((await F.keys()).filter(k => k.startsWith('img/')).map(k => k.slice(4)));
  // .129: what the phone can reach, in plain words (shown when the recipes cannot be found)
  async function diag() {
    const t = async (label, url) => { try { const r = await fetch(url, { cache: 'no-store' }); return label + ': ' + r.status; } catch (e) { return label + ': no answer'; } };
    return [await t('GitHub list', 'https://api.github.com/repos/wrabaa/risen/contents/' + DIR), await t('Recipe file', DIR + '/recipes.json?v=' + Date.now()), 'Online: ' + (navigator.onLine ? 'yes' : 'no')].join('\n');
  }
  return { list, image, imageBlob, images, diag, sync: force => F.sync([], force), set onChange(fn) { F.onChange = fn; } };
})();

// ---------- Intro clips: assets/bg.mp4 (built in) + assets/intro/<any name>.mp4 ----------
//   .106: several intro clips. Each time the app is opened ONE is picked at random (the built-in bg.mp4 is one of them), never the one of the last opening,
//   and it plays for that whole opening. Clips in assets/intro/ come by themselves like the exercise clips (no release; over 8 MB is skipped).
//   With no internet, or before they were downloaded, only bg.mp4 is in the draw. The video starts on assets/bg.mp4 straight from index.html (`.123`); this only swaps the src when an extra clip is picked.
const IntroMedia = (() => {
  const F = RepoFolder({ dir: 'assets/intro', cache: 'risen.intro', deep: true, fallback: listFallback('assets/intro'), pick(rows) {
    const want = {};
    for (const r of rows) { const n = mediaName(r.name); if (!n || (n.ext !== 'mp4' && n.ext !== 'mov') || r.size > 8 * 1024 * 1024 || want[n.base]) continue; want[n.base] = { name: r.name, path: r.name, sha: r.sha, type: MEDIA_TYPES[n.ext] }; }
    return want;
  } });
  async function start() {
    const v = document.querySelector('#intro video'); if (!v) return;
    // `.135`: an EXTRA clip never replaces the running bg.mp4 (that flickered and started the intro over): it plays on a second video laid over it and fades in
    // once it really plays; then bg.mp4 is taken away. If it never plays (Low Power Mode), bg.mp4 simply stays.
    const play = src => {
      const x = v.cloneNode(false); x.removeAttribute('poster'); x.classList.add('alt'); x.muted = true; x.src = src; v.after(x);
      x.addEventListener('playing', () => { x.classList.add('on'); setTimeout(() => { v.pause(); v.remove(); }, 700); }, { once: true });
      if (!document.querySelector('#intro.hidden') && !document.hidden) { try { const p = x.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
    };
    let keys = []; try { keys = await F.keys(); } catch (e) {}
    const all = ['bg', ...keys.sort()]; let last = ''; try { last = localStorage.getItem('risen.intro') || ''; } catch (e) {}
    const pool = all.length > 1 ? all.filter(k => k !== last) : all, pick = pool[Math.floor(Math.random() * pool.length)];
    try { localStorage.setItem('risen.intro', pick); } catch (e) {}
    if (pick !== 'bg') { let g = null; try { g = await F.get(pick); } catch (e) {} if (g) play(g.url); }      // nothing to change for bg (or when the extra clip is not there): leave the src alone, it keeps playing
  }
  start();
  return { sync: force => F.sync([], force) };
})();

// When: a few seconds after the app opens and every time it comes back to the front or online (never more often than every 10 minutes).
// Exercises: the program's own first.
(() => {
  const mine = () => { try { return [...new Set(S.workouts.flatMap(w => (w.exercises || []).map(e => e.exerciseId)))]; } catch (e) { return []; } };
  const go = () => { if (!document.hidden) { ExMedia.sync(mine()); RecipePack.sync(); IntroMedia.sync(); } };
  // Pull down to refresh (.97, app.js): ask GitHub about both folders NOW, without the 10-minute wait
  window.RepoNow = () => Promise.all([ExMedia.sync(mine(), true), RecipePack.sync(true), IntroMedia.sync(true)]);
  setTimeout(go, 3000);
  document.addEventListener('visibilitychange', go);
  window.addEventListener('online', go);
})();
