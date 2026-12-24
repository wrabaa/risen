// RELEASE: change VERSION every time you push a change (e.g. 2026-11-11.2).
// A new version makes the phone download a fresh copy of the APP files (pages, code, data) and delete the old one.
const VERSION = '2026-12-24.11';
const CACHE = 'risen-' + VERSION;

// APP FILES: small, change often. All of them are downloaded again on every release, all or nothing.
const CORE = ['./', 'index.html', 'me.html', 'qiyam/', 'qiyam/index.html', 'qiyam/loader.js', 'qiyam/risen-theme.css', 'manifest-me.json', 'styles/styles.css', 'styles/styles-2.css', 'styles/styles-3.css', 'code/shared.js', 'code/music.js', 'code/app.js', 'code/app-nav.js', 'code/app-settings.js', 'code/db.js', 'code/photo.js', 'code/library.js', 'code/programs.js', 'code/repofolder.js', 'code/media.js', 'baking.html', 'code/baking.js', 'styles/baking.css', 'manifest-baking.json', 'code/gym.js', 'code/meds.js', 'code/classes.js', 'code/meals.js', 'code/profile.js', 'code/coach.js', 'manifest.json', 'data/gym-classes.json', 'layout-tests/1.html', 'layout-tests/2.html', 'layout-tests/3.html', 'layout-tests/4.html', 'styles/layouts.css', 'code/layout1.js'];   // 1-4.html + layouts.css = Home layout TESTS (`2026-12-21.1`), delete when one is picked

// IMAGES AND FONTS: big, change rarely. They live in their own cache that survives releases, so an update only
// downloads the ones that are new or changed.
//   - ADD a file      -> add a line here with the number 1.
//   - REPLACE a file  -> keep the name, raise its number by 1 (that is what tells every phone to fetch it again).
//   - REMOVE a file   -> delete its line (phones drop their copy).
// Safety net: if a file was replaced and its number was forgotten, a different file size is noticed and it is fetched anyway.
// One image that fails to download never blocks an update: it is fetched the first time it is shown, and tried again
// at the next release.
const ASSETS = {
  'assets/app/baking-cover.jpg': 1,   // the Baking card on Meals
  'assets/app/crackers-card.jpg': 1,  // the Crackers card in Seeds, while it has no recipe pictures
  'assets/app/seeds-card.jpg': 1,     // the Seeds card on Meals, until a Seeds recipe picture is on the phone
  // `2026-12-21.7` HEADER CLIPS (Siza): meals = cooking, gym = training days, rest = rest days, supps; Home shuffles all of them
  'assets/headers/meals/co1.mp4': 1,
  'assets/headers/meals/co1.jpg': 1,
  'assets/headers/meals/co2.mp4': 1,
  'assets/headers/meals/co2.jpg': 1,
  'assets/headers/meals/co3.mp4': 1,
  'assets/headers/meals/co3.jpg': 1,
  'assets/headers/meals/co4.mp4': 1,
  'assets/headers/meals/co4.jpg': 1,
  'assets/headers/meals/co5.mp4': 1,
  'assets/headers/meals/co5.jpg': 1,
  'assets/headers/meals/co6.mp4': 1,
  'assets/headers/meals/co6.jpg': 1,
  'assets/headers/gym/gm1.mp4': 1,
  'assets/headers/gym/gm1.jpg': 1,
  'assets/headers/gym/gm2.mp4': 1,
  'assets/headers/gym/gm2.jpg': 1,
  'assets/headers/gym/gm3.mp4': 1,
  'assets/headers/gym/gm3.jpg': 1,
  'assets/headers/gym/gm4.mp4': 1,
  'assets/headers/gym/gm4.jpg': 1,
  'assets/headers/gym/gm5.mp4': 1,
  'assets/headers/gym/gm5.jpg': 1,
  'assets/headers/rest/re1.mp4': 2,
  'assets/headers/rest/re1.jpg': 2,
  'assets/headers/rest/re2.mp4': 2,
  'assets/headers/rest/re2.jpg': 2,
  'assets/headers/rest/re3.mp4': 2,
  'assets/headers/rest/re3.jpg': 2,
  'assets/headers/rest/re4.mp4': 1,
  'assets/headers/rest/re4.jpg': 1,
  'assets/headers/rest/re5.mp4': 2,
  'assets/headers/rest/re5.jpg': 2,
  'assets/headers/rest/re6.mp4': 1,
  'assets/headers/rest/re6.jpg': 1,
  'assets/headers/rest/re7.mp4': 1,
  'assets/headers/rest/re7.jpg': 1,
  'assets/headers/rest/re8.mp4': 1,
  'assets/headers/rest/re8.jpg': 1,
  'assets/headers/rest/re9.mp4': 1,
  'assets/headers/rest/re9.jpg': 1,
  'assets/headers/rest/re10.mp4': 1,
  'assets/headers/rest/re10.jpg': 1,
  'assets/headers/rest/re11.mp4': 2,
  'assets/headers/rest/re11.jpg': 2,
  'assets/headers/rest/re12.mp4': 1,
  'assets/headers/rest/re12.jpg': 1,
  'assets/headers/supps/sup1.mp4': 2,
  'assets/headers/supps/sup1.jpg': 2,
  'assets/headers/supps/sup2.mp4': 1,
  'assets/headers/supps/sup2.jpg': 1,
  'assets/headers/supps/sup3.mp4': 1,
  'assets/headers/supps/sup3.jpg': 1,
  'assets/headers/supps/sup4.mp4': 1,
  'assets/headers/supps/sup4.jpg': 1,
  'assets/headers/supps/sup5.mp4': 1,
  'assets/headers/supps/sup5.jpg': 1,
  'assets/app/bg.jpg': 4,
  'assets/app/bg.mp4': 2,
  'assets/app/mark.png': 1,
  'assets/app/icon-180.png': 1,
  'assets/app/icon-192.png': 1,
  'assets/app/icon-512.png': 1,
  'assets/app/coffee.png': 2,
  'assets/fonts/inter.woff2': 1,
  'assets/fonts/oswald.woff2': 1,
  'assets/fonts/barlow-cond-700i.woff2': 1,
  'assets/fonts/barlow-cond-800i.woff2': 1,
  'assets/home-cards/arc-waves.png': 1,          // `2026-12-14.12` the neon THIS WEEK arc + waves on his Home (Siza's picture, black made see-through)
  'assets/deen/bg-1.jpg': 1,
  'assets/deen/bg-2.jpg': 1,
  'assets/deen/bg-3.jpg': 1,
  'assets/deen/bg-4.jpg': 1,
  'assets/headers/classes/classes-1.jpg': 1,
  'assets/headers/classes/classes-2.jpg': 1,
  'assets/headers/classes/classes-3.jpg': 1,
  'assets/headers/classes/classes-4.jpg': 1,
  'assets/headers/classes/classes-5.jpg': 1,
  'assets/headers/classes/classes-6.jpg': 1,
  'assets/headers/classes/classes-7.jpg': 1,
  'assets/headers/classes/classes-8.jpg': 1,
  'assets/home-cards/gym-push-1.jpg': 1,
  'assets/home-cards/gym-push-2.jpg': 1,
  'assets/home-cards/gym-push-3.jpg': 1,
  'assets/home-cards/gym-push-4.jpg': 1,
  'assets/home-cards/gym-pull-1.jpg': 1,
  'assets/home-cards/gym-pull-2.jpg': 1,
  'assets/home-cards/gym-pull-3.jpg': 1,
  'assets/home-cards/gym-pull-4.jpg': 3,
  'assets/home-cards/gym-pull-5.jpg': 1,
  'assets/home-cards/gym-pull-6.jpg': 1,
  'assets/home-cards/gym-rest-1.jpg': 1,
  'assets/home-cards/gym-rest-2.jpg': 1,
  'assets/home-cards/gym-rest-3.jpg': 1,
  'assets/home-cards/gym-rest-4.jpg': 1,
  'assets/home-cards/gym-rest-5.jpg': 1,
  'assets/home-cards/gym-rest-6.jpg': 1,
  'assets/home-cards/gym-rest-7.jpg': 1,
  'assets/home-cards/gym-rest-8.jpg': 1,
  'assets/instructors/bader.jpg': 3,
  'assets/instructors/bahaa.jpg': 3,
  'assets/instructors/dolly.jpg': 3,
  'assets/instructors/elie.jpg': 3,
  'assets/instructors/ghada.jpg': 3,
  'assets/instructors/jad.jpg': 3,
  'assets/instructors/mira.jpg': 3,
  'assets/instructors/mjay.jpg': 3,
  'assets/instructors/olga.jpg': 3,
  'assets/instructors/patricia.jpg': 3,
  'assets/instructors/robert.jpg': 3,
  'assets/instructors/rouane.jpg': 3,
  'assets/instructors/samir.jpg': 3,
  'assets/instructors/yasmine.jpg': 3,
};
// Not named "risen-…" on purpose: every cache with that prefix is an app version and gets deleted on update.
const ASSET_CACHE = 'risen.assets';
const SCOPE = self.registration.scope;
const abs = path => SCOPE + path;
const INDEX = abs('__asset-index');            // remembers which number of each file this phone has

// `2026-12-06.27` Siza's Home portraits (`assets/hero*`) are shown ONLY on me.html: the install skips them; me.html asks for them ('portraits'),
// the friends' Home asks to drop any copy already on the phone ('dropPortraits').
const isPortrait = p => p.startsWith('assets/hero');
async function syncAssets(withMe = false) {
  const cache = await caches.open(ASSET_CACHE);
  const idxRes = await cache.match(INDEX);
  const idx = idxRes ? await idxRes.json().catch(() => ({})) : {};
  if (!withMe && idx.__v === VERSION) return;          // `2026-12-21.7` already complete for this release: nothing to check
  const firstRun = !Object.keys(idx).length;   // moving from the old single cache: copy what is already on the phone
  await Promise.allSettled(Object.entries(ASSETS).map(async ([path, rev]) => {
    const url = abs(path);
    if (isPortrait(path) && !withMe) return;             // left as it is: downloaded only when me.html asks
    if (withMe && !isPortrait(path)) return;             // `2026-12-06.29` the portraits pass touches nothing else
    let have = idx[path] === rev ? await cache.match(url) : null;
    if (have && !withMe) {                                // replaced without raising the number? the size gives it away
      try {
        const head = await fetch(url, { method: 'HEAD', cache: 'no-store' });
        const a = head.ok && head.headers.get('content-length'), b = have.headers.get('content-length');
        if (a && b && a !== b) have = null;
      } catch (e) { /* offline: keep what we have */ }
    }
    if (have) return;
    let res = firstRun && rev === 1 ? await caches.match(url) : null;
    if (!res || !res.ok) {
      res = await fetch(new Request(url, { cache: 'reload' }));
      if (!res.ok) throw new Error(path + ' ' + res.status);
    }
    await cache.put(url, res); idx[path] = rev;
  }));
  if (withMe) {                                // merge into the index as it is NOW (a release install may have written it meanwhile)
    const cur = await cache.match(INDEX), now = cur ? await cur.json().catch(() => ({})) : {};
    for (const p of Object.keys(idx)) if (isPortrait(p)) now[p] = idx[p];
    return cache.put(INDEX, new Response(JSON.stringify(now), { headers: { 'content-type': 'application/json' } }));
  }
  for (const req of await cache.keys()) {      // files taken off the list
    const rel = req.url.slice(SCOPE.length);
    if (req.url !== INDEX && ASSETS[rel] == null) { await cache.delete(req); delete idx[rel]; }
  }
  for (const k of Object.keys(idx)) if (ASSETS[k] == null) delete idx[k];
  if (Object.keys(ASSETS).every(p => isPortrait(p) || idx[p] === ASSETS[p])) idx.__v = VERSION;      // every file is in: the next opening skips the check
  await cache.put(INDEX, new Response(JSON.stringify(idx), { headers: { 'content-type': 'application/json' } }));
}

// DEEN page (qiyam/, `2026-12-04.1`): it runs QIYAM's own files from /noor/ (same site). They live in their OWN cache, kept across RISEN
// releases: NETWORK FIRST (so every QIYAM release reaches RISEN by itself when online), the cached copy when offline. Filled at install too.
const NOOR_CACHE = 'risen.noor', NOOR = location.origin + '/noor/';
async function cacheNoor() {
  const c = await caches.open(NOOR_CACHE), res = await fetch(NOOR + 'index.html', { cache: 'no-cache' });
  if (!res.ok) return;
  const html = await res.clone().text(); await c.put(NOOR + 'index.html', res);
  const files = [...html.matchAll(/(?:src|href)="([^":]+\.(?:js|css))"/g)].map(m => m[1]).filter(f => !f.includes('/'));
  await Promise.allSettled(files.map(f => fetch(NOOR + f, { cache: 'no-cache' }).then(r => r.ok && c.put(NOOR + f, r))));
}

self.addEventListener('install', e => {
  // cache:'reload' skips the browser's HTTP cache, so a new version never stores stale files
  // `2026-12-21.7` (slow mountain internet) the update waits ONLY for the app files: pictures, clips and QIYAM's files are fetched after it, in the
  // background (here, and again every time the app opens: the 'sync' message), so a new release is never held back by megabytes of video
  syncAssets().catch(() => {}); cacheNoor().catch(() => {});
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

// The page asks "which version are you?" (Settings shows the answer). Answers on the message port, or straight back to the sender.
self.addEventListener('message', e => {
  if (e.data === 'sync') { e.waitUntil(syncAssets().catch(() => {})); return; }      // `2026-12-21.7` the app opened: fetch any picture / clip still missing
  if (e.data === 'portraits') { e.waitUntil(syncAssets(true).catch(() => {})); return; }
  if (e.data === 'dropPortraits') { e.waitUntil(caches.open(ASSET_CACHE).then(async c => { for (const p of Object.keys(ASSETS)) if (isPortrait(p)) await c.delete(abs(p)); }).catch(() => {})); return; }
  if (e.data !== 'version') return;
  if (e.ports && e.ports[0]) e.ports[0].postMessage({ version: VERSION });
  else if (e.source) e.source.postMessage({ version: VERSION });
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => (k.startsWith('risen-') && k !== CACHE) || k === 'risen.recipes').map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// (`2026-12-06.14` also drops `risen.meals`, `risen.intro`, `risen.baking`, the pictures of the old recipe pack, which nothing reads any more)
// Cache-first: instant and fully offline. Fresh app files arrive when VERSION changes, fresh images when their number changes.
// a slice of a saved clip (bytes=a-b), as the iPhone asks for it; null when the range cannot be read
async function slice(res, range) {
  const m = /bytes=(\d*)-(\d*)/.exec(range || ''); if (!m) return null;
  const blob = await res.blob(), size = blob.size;
  const a = m[1] === '' ? Math.max(0, size - Number(m[2])) : Number(m[1]);
  const b = m[1] === '' || m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1);
  if (a > b || a >= size) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } });
  return new Response(blob.slice(a, b + 1), { status: 206, headers: { 'Content-Type': res.headers.get('Content-Type') || 'video/mp4', 'Content-Range': 'bytes ' + a + '-' + b + '/' + size, 'Content-Length': String(b - a + 1) } });
}
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (/\/music\//.test(new URL(req.url).pathname)) return;          // `2026-12-11` songs from the GitHub music folders: streamed by the player, saved for offline by music.js itself, never copied here
  if (req.url.startsWith(NOOR)) {                // QIYAM's files for the Deen page: newest when online, kept copy when offline
    const key = req.url.split(/[?#]/)[0];
    const kept = () => caches.open(NOOR_CACHE).then(c => c.match(key));
    const net = fetch(req, { cache: 'no-cache' }).then(res => { if (res.ok) { const copy = res.clone(); caches.open(NOOR_CACHE).then(c => c.put(key, copy)); } return res; });
    // slow mountain internet: after 3 s use the kept copy (the download still finishes and is kept for next time)
    e.respondWith(new Promise(done => {
      let over = false; const finish = r => { if (!over) { over = true; done(r); } };
      const t = /[?&]fresh=1/.test(req.url) ? 0 : setTimeout(() => kept().then(hit => hit && finish(hit)), 3000);      // `2026-12-11.4` ?fresh=1 (a new QIYAM was just found): wait for the internet, never mix old and new files
      net.then(r => { clearTimeout(t); finish(r); }).catch(() => { clearTimeout(t); kept().then(hit => finish(hit || Response.error())); });
    }));
    return;
  }
  const rel = req.url.split(/[?#]/)[0].slice(SCOPE.length);
  if (rel.startsWith('assets/exercises/') || rel.startsWith('assets/RISEN-Meals/') || (rel.startsWith('assets/intro/') && ASSETS[rel] == null) || rel.startsWith('assets/baking/')) return;      // exercise pictures / clips and the recipe pack: media.js downloads and keeps them itself (caches `risen.exmedia`, `risen.recipes`), never a second copy here
  if (ASSETS[rel] != null) {
    e.respondWith(caches.open(ASSET_CACHE).then(c => c.match(abs(rel)).then(async hit => {
      if (hit && req.headers.has('range')) { const r = await slice(hit, req.headers.get('range')); if (r) return r; }      // a video asks for a slice (iPhone always does): answer with just that slice, or it will not play
      if (!hit && req.headers.has('range') && /\.mp4$/i.test(rel)) {      // `2026-12-21.7` a clip not saved yet: download it whole once, keep it, answer the slice
        const full = await fetch(abs(rel)); if (!full.ok) return fetch(req);
        await c.put(abs(rel), full.clone()); return (await slice(full, req.headers.get('range'))) || full;
      }
      return hit || fetch(req).then(res => {
        if (res.status === 200) c.put(abs(rel), res.clone());   // missed at install (weak connection): kept from the first time it is shown
        return res;
      });
    })));
    return;
  }
  e.respondWith(caches.match(req, { cacheName: CACHE, ignoreSearch: req.mode === 'navigate' }).then(hit => hit || fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  })).catch(() => req.mode === 'navigate'
    ? caches.match(abs(/me\.html$/.test(new URL(req.url).pathname) ? 'me.html' : /baking\.html$/.test(new URL(req.url).pathname) ? 'baking.html' : 'index.html'), { cacheName: CACHE })     // safety net: a page with no copy and no network opens the app, not the browser's error
    : Response.error()));
});
