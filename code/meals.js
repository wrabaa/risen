// RISEN Meals tab. MEALS (5 category cards) -> CATEGORY (its recipes) -> RECIPE (photo, name, ingredients, method).
// Uses the shared helpers from index.html (S, load, show, toast, esc) and PhotoSlot (photo.js) for the recipe photo.
const Meals = (() => {
  const icon = p => `<svg class="icon" viewBox="0 0 24 24">${p}</svg>`;
  // `2026-12-05.2` MEALS RESTART (Siza): 7 new categories, starting EMPTY. Old recipes (the parked pack, and anything made before the restart)
  // stay in the phone's data untouched but are not shown (`live()`). `2026-12-06.8`: the NEW RISEN pack (assets/RISEN-Meals/, ids `meal-…`, `packv: 2`) is shown.
  const PARKED_BEFORE = '2026-12-05T21:00:00.000Z';
  const CATS = [
    { id: 'seeds', no: '01', label: 'Seeds', one: 'seed', icon: icon('<path d="M12 3c4 3.5 6 7 6 10.5a6 6 0 0 1-12 0C6 10 8 6.500 12 3z"/><path d="M12 9v8"/>') },
    { id: 'breakfast', no: '02', label: 'Breakfast', one: 'breakfast', icon: icon('<path d="M5 9h11v5a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V9z"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M8 3v3M12 3v3"/>') },
    { id: 'lunch', no: '03', label: 'Lunch', one: 'lunch', icon: icon('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/>') },
    { id: 'dinner', no: '04', label: 'Dinner', one: 'dinner', icon: icon('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>') },
    { id: 'salads', no: '05', label: 'Salads & Soups', one: 'salad or soup', icon: icon('<path d="M3 11h18a9 9 0 0 1-18 0z"/><path d="M8 11c0-3 2-5 4-5s4 2 4 5"/>') },
    { id: 'snacks', no: '06', label: 'Snacks', one: 'snack', icon: icon('<path d="M12 7C11 5.6 9 5.2 7.5 6 5.3 7.2 4.6 9.7 5.4 12c.8 2.5 2.3 4.7 4.1 5.5 1 .4 1.6.1 2.5-.2.9.3 1.5.6 2.5.2 1.8-.8 3.3-3 4.1-5.5.8-2.3.1-4.8-2.1-6-1.5-.8-3.5-.4-4.5 1z"/><path d="M12 7c0-2 .8-3.3 2.2-4"/>') },
    { id: 'desserts', no: '07', label: 'Desserts', one: 'dessert', icon: icon('<path d="M4 20h16M5 20v-6h14v6M5 14c0-2 1.5-3 3.5-3h7c2 0 3.5 1 3.5 3"/><path d="M12 11V8"/>') },
    { id: 'drinks', no: '08', label: 'Drinks', one: 'drink', icon: icon('<path d="M7 8h10l-1.2 11a2 2 0 0 1-2 1.8h-3.6a2 2 0 0 1-2-1.8L7 8z"/><path d="M6 8h12"/><path d="m13 8 2-5h3"/>') },
  ];
  const live = r => (r.pack ? r.packv === 2 : (r.created || '') >= PARKED_BEFORE) && CATS.some(c => c.id === r.category);      // old pack copies (no packv) stay hidden
  const cat = id => CATS.find(c => c.id === id) || CATS[0];
  // SEEDS has 5 sections of its own (Siza). A seeds recipe carries `sub`; one without it is listed under the 5 cards.
  const SUBS = [
    { id: 'crackers', label: 'Crackers', pic: 'assets/app/crackers-card.jpg' }, { id: 'bites', label: 'Bites' }, { id: 'bowls', label: 'Puddings & Bowls' },
    { id: 'drinks', label: 'Drinks' }, { id: 'spreads', label: 'Spreads' },
  ];
  let curCat = null, curSub = null;
  const SEEDS_CARD = 'assets/app/seeds-card.jpg';

  // ================= Data selectors =================
  const inCat = id => S.recipes.filter(r => live(r) && r.category === id);
  const lines = r => (r.ingredients || []).map(i => i.text).join('\n');
  // Ingredients are objects ({text}, later also grams / calories). Keep the object of any line that stays the same.
  function ingredientsFrom(text, old) {
    const used = new Set();
    return String(text).split(/\r?\n/).map(s => s.trim()).filter(Boolean).map(line => {
      const k = (old || []).findIndex((o, n) => !used.has(n) && o.text === line);
      if (k >= 0) { used.add(k); return old[k]; }
      return { text: line };
    });
  }

  // ================= Photos =================
  // Which recipes have a photo is known from the photo keys; the pictures themselves are only read when a screen needs them.
  // A recipe from the RISEN pack (r.pack = its id in the pack) with no photo of the user's own shows the pack's picture (media.js owns that URL: never revoked here).
  const hasPhoto = new Set(), urls = new Map(), packUrl = new Set();
  let packImgs = new Set();                        // pack ids whose picture is on this phone
  const pictured = r => hasPhoto.has(r.id) || !!(r.pack && packImgs.has(r.pack));
  async function refreshKeys() {
    const got = new Set();                         // filled first, swapped in one go: a screen drawn meanwhile never sees an empty list
    try { (await RisenDB.photoKeys()).forEach(k => { k = String(k); if (k.startsWith('recipe-')) got.add(k.slice(7)); }); } catch (e) { /* no photos then */ }
    hasPhoto.clear(); got.forEach(k => hasPhoto.add(k));
    try { packImgs = await RecipePack.images(); } catch (e) { packImgs = new Set(); }
  }
  async function loadUrls(ids) {                  // true when something new was loaded (the screen then redraws once)
    let added = false;
    for (const id of ids) {
      if (urls.has(id)) continue;
      if (hasPhoto.has(id)) { const p = await RisenDB.getPhoto('recipe-' + id); if (p) { urls.set(id, URL.createObjectURL(p.blob)); added = true; } continue; }
      const r = S.recipes.find(x => x.id === id), b = r && r.pack ? await RecipePack.image(r.pack) : null;
      if (b) { urls.set(id, b.url); packUrl.add(id); added = true; }
    }
    return added;
  }
  const dropUrl = id => { if (urls.get(id) && !packUrl.has(id)) URL.revokeObjectURL(urls.get(id)); urls.delete(id); packUrl.delete(id); };
  const clearUrls = () => { for (const id of [...urls.keys()]) dropUrl(id); };
  function latestWithPhoto(catId) {               // the newest recipe of the category that has a photo
    return inCat(catId).filter(pictured).sort((a, b) => (b.created || '').localeCompare(a.created || ''))[0] || null;
  }

  // ================= Pages and the move sheet =================
  const openPage = Pages.open, closePage = Pages.close, onClose = Pages.onClose;
  document.querySelectorAll('[data-meal-close]').forEach(b => b.onclick = () => { document.activeElement.blur(); closePage(b.dataset.mealClose); });
  const closeAll = () => ['recipePage', 'seedPage', 'mealPage'].forEach(id => $(id).classList.contains('open') && closePage(id));
  const closeSheet = () => { document.activeElement.blur(); $('mealSheet').hidden = true; $('mealSheetBody').innerHTML = ''; };
  $('mealSheet').addEventListener('click', e => { if (e.target === $('mealSheet')) closeSheet(); });
  const flashSaved = () => savedFlash('recipeSaved');

  // ================= LEVEL 1: MEALS =================
  function renderCats() {
    const nR = S.recipes.filter(live).length;          // `2026-12-16.5` (Siza) no "Today's pick" here any more: a shuffled B&W kitchen photo (PAGE_PICS.meals); TRY TODAY stays on Home
    const hero = pageHero({ pic: pagePic('meals'), tag: 'Eat clean', name: 'Fuel', sub: nR ? nR + ' recipe' + (nR === 1 ? '' : 's') + ' · 8 categories' : '8 categories · recipes coming soon' });
    $('mealCats').innerHTML = hero + `<label class="msearch"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input type="search" id="mealQ" placeholder="Search a recipe or ingredient" aria-label="Search recipes" autocomplete="off" enterkeyhint="search" value="${esc(mq)}"></label>
      <div id="mealHits"${mq.trim() ? '' : ' hidden'}></div><div class="gstack" id="mealCatList"${mq.trim() ? ' hidden' : ''}>${CATS.map(c => {
      const n = inCat(c.id).length, lp = latestWithPhoto(c.id), u = (lp && urls.get(lp.id)) || (c.id === 'seeds' && n ? SEEDS_CARD : '');      // Seeds has a saved picture until its own arrive
      return `<button class="mcat${u ? ' ph' : ''}" data-cat="${c.id}"${u ? ` style="background-image:url('${esc(u)}')"` : ''}>
        <span class="mno" aria-hidden="true">${c.no}</span><div class="mtxt"><div class="rtag">${n ? `${n} recipe${n === 1 ? '' : 's'}` : 'Coming soon'}</div><div class="mt">${esc(c.label)}</div></div><span class="rgo">›</span></button>`;
    }).join('')}${bakingCard()}</div>`;
    if (mq.trim()) renderHits();
  }
  // `2026-12-16.10` (Siza) the Magnolia baking book: a card at the end of Meals, ON HIS OWN me.html ONLY (it is someone else's book: never in the friends' app,
  // and not to be carried into the Xcode app). It opens baking.html; its own "<" comes back straight onto this tab (risen.toMeals).
  const BAKE_PIC = 'assets/app/baking-cover.jpg';      // `2026-12-23.7` its own copy, saved with the app (ASSETS in sw.js): shows at once, offline too
  const bakingCard = () => window.RISEN_HOME !== 'me' ? '' : `<button class="mcat ph" data-baking style="background-image:url('${BAKE_PIC}')">
        <div class="mtxt"><div class="rtag">Magnolia book</div><div class="mt">Baking</div></div><span class="rgo">›</span></button>`;
  // `2026-12-16.13` (Siza) SEARCH on top of Meals: every category at once, by recipe name or ingredient; the category cards come back when the box is empty
  let mq = '';
  function renderHits() {
    const box = $('mealHits'), list = $('mealCatList'); if (!box) return;
    const q = mq.trim().toLowerCase(); box.hidden = !q; list.hidden = !!q; if (!q) { box.innerHTML = ''; return; }
    const hit = S.recipes.filter(live).filter(r => r.name.toLowerCase().includes(q) || (r.ingredients || []).some(i => String(i.text || '').toLowerCase().includes(q)))
      .sort((a, b) => (b.name.toLowerCase().includes(q)) - (a.name.toLowerCase().includes(q)) || a.name.localeCompare(b.name)).slice(0, 60);
    box.innerHTML = hit.length ? `<div class="msub">${hit.length === 60 ? '60+' : hit.length} found</div><div class="gstack">${hit.map(r => { const c = cat(r.category) || CATS[0];
      return `<button class="rcard rcov${urls.get(r.id) ? ' ph' : ''}" data-open="${esc(r.id)}"><div class="rimg">${urls.get(r.id) ? `<img alt="" src="${esc(urls.get(r.id))}">` : c.icon}</div>
          <div class="rtxt"><div class="rtag">${esc(c.label)}</div><div class="rname">${esc(r.name)}</div>
          <div class="rmeta">${r.kcal ? `<span class="rkcal">${r.kcal} kcal</span>` : ''}${r.serves ? `<span>Serves ${r.serves}</span>` : ''}<span class="rgo">›</span></div></div></button>`; }).join('')}</div>`
      : `<div class="card empty"><div class="wname">Nothing found</div><div class="sub">No recipe or ingredient matches “${esc(mq)}”.</div></div>`;
    loadUrls(hit.map(r => r.id)).then(a => { if (a && mq.trim().toLowerCase() === q) renderHits(); });
  }
  $('mealCats').addEventListener('input', e => { if (e.target.id === 'mealQ') { mq = e.target.value; renderHits(); } });
  $('mealCats').addEventListener('keydown', e => { if (e.target.id === 'mealQ' && e.key === 'Enter') e.target.blur(); });
  $('mealCats').addEventListener('click', e => {
    const o = e.target.closest('[data-open]'); if (o) { openRecipe(o.dataset.open); return; }
    if (e.target.closest('[data-baking]')) { openBaking(); return; }      // `2026-12-17.2` inside the app (app-nav.js), the music keeps playing
    const b = e.target.closest('[data-cat]'); if (b) openCat(b.dataset.cat);
  });
  function open() {
    closeAll(); show('meals'); renderCats(); $('view-meals').scrollTop = 0;      // `2026-12-05.4`: the pictures already shown are KEPT (no clearUrls): coming back to Meals shows them at once, nothing loads again
    refreshKeys().then(() => loadUrls(CATS.map(c => (latestWithPhoto(c.id) || {}).id).filter(Boolean))).then(() => { if (!$('view-meals').hidden && !curCat) renderCats(); });
    offerPack();
  }

  // ================= The RISEN recipe pack (media.js: RecipePack; the text and pictures live in the repo folder assets/RISEN-Meals/) =================
  // Setting `recipePack`: not set = not asked yet · 'yes' = wanted · 'no' = not wanted. Setting `recipePackGone` = pack ids this user deleted (they never come back by themselves).
  // A loaded recipe is a normal recipe in the `recipes` store with `pack` (its pack id) and `packSig` (the pack text it was made from):
  //   - untouched: it follows the pack (a correction arrives by itself; taken out of the pack = it goes);
  //   - edited by the user (`edited`): it is his, the pack never touches it again;
  //   - deleted by the user: its id goes to `recipePackGone`.
  const setting = (k, v) => { S.settings[k] = v; return RisenDB.setSetting(k, v).catch(e => toast('Could not save: ' + e.message)); };
  let applying = false;
  async function applyPack() {
    if (applying || S.settings.recipePack !== 'yes') return;
    applying = true;
    try {
      const pack = await RecipePack.list(); if (!pack) return;
      const gone = new Set(S.settings.recipePackGone || []), ids = new Set(); let changed = false;
      for (const p of pack) {
        const id = 'meal-' + p.id; ids.add(id);
        if (gone.has(p.id) || (rec && rec.id === id)) continue;            // deleted by the user, or open in the editor right now
        const sig = JSON.stringify(p), have = S.recipes.find(r => r.id === id);
        if (have && (have.edited || have.packSig === sig)) continue;
        const now = new Date().toISOString();
        const out = { id, category: CATS.some(c => c.id === p.category) ? p.category : 'lunch', name: p.name, ingredients: p.ingredients.map(text => ({ text })), method: p.method,
          kcal: p.kcal, serves: p.serves, ...(p.sub ? { sub: p.sub } : {}), macros: p.macros, health: p.health, pack: p.id, packv: 2, packSig: sig, created: have ? have.created : now, updated: now };
        await RisenDB.saveRecipe(out); changed = true;
        S.recipes = have ? S.recipes.map(x => x.id === id ? out : x) : [...S.recipes, out];
      }
      for (const r of S.recipes.filter(r => r.pack && r.packv === 2 && !r.edited && !ids.has(r.id) && !(rec && rec.id === r.id))) {      // taken out of the pack: an untouched copy goes
        await RisenDB.deleteRecipe(r.id); S.recipes = S.recipes.filter(x => x.id !== r.id); dropUrl(r.id); changed = true;
      }
      if (changed) redraw();
    } catch (e) { /* next time */ } finally { applying = false; }
  }
  async function redraw() {                        // the pack brought something: the open Meals screens follow
    await refreshKeys();
    if (curCat && !rec) { renderCat(); loadUrls(inCat(curCat).map(r => r.id)).then(a => { if (a && curCat && !rec) renderCat(); }); }
    if (!$('view-meals').hidden) { await loadUrls(CATS.map(c => (latestWithPhoto(c.id) || {}).id).filter(Boolean)); if (!curCat) renderCats(); }
  }
  async function packOn() {                        // YES: remember it, fill in the recipes now (from what is on the phone), then fetch the pictures
    await setting('recipePack', 'yes'); await setting('recipePackGone', []);
    await applyPack(); RecipePack.sync(true);
  }
  async function packOff() {                       // the untouched RISEN recipes go; the user's own and the ones he edited stay
    await setting('recipePack', 'no');
    for (const r of S.recipes.filter(r => r.pack && r.packv === 2 && !r.edited)) { await RisenDB.deleteRecipe(r.id); S.recipes = S.recipes.filter(x => x.id !== r.id); dropUrl(r.id); }
    RecipePack.sync(true); redraw();                // (the pictures leave the phone too)
  }
  let offering = false;
  async function offerPack() {                     // opening Meals: asked once, and only when there really are recipes to load
    if (offering || S.settings.recipePack !== undefined) return applyPack();
    const pack = await RecipePack.list(); if (!pack || !pack.length || $('view-meals').hidden) return;
    offering = true;
    const yes = await ask({ title: 'Load RISEN recipes?', text: `${pack.length} ready recipe${pack.length === 1 ? '' : 's'} with pictures. You can edit or delete any of them, and add your own.\nYou can change this later in Settings.`, ok: 'YES, LOAD THEM', cancel: 'Start empty' });
    offering = false;
    if (yes) { await packOn(); toast('Recipes loaded'); } else await setting('recipePack', 'no');
  }
  RecipePack.onChange = key => {
    if (key && key.startsWith('img/')) { const id = 'meal-' + key.slice(4); if (packUrl.has(id)) dropUrl(id); tryFollow(id); return; }      // a picture arrived or was replaced: the old one is let go, the screens load the new one (.99)
    if (key === 'recipes.json') applyPack();      // `2026-12-23.7` the new list shows at once, without waiting for all the pictures
    if (key === null) applyPack().then(() => { if (S.settings.recipePack === 'yes') redraw(); if (!$('view-meals').hidden) offerPack(); tryPrep().then(ok => { if (ok) dispatchEvent(new Event('risen-try')); }); });
  };
  // Settings row "RISEN recipes"
  async function packSettings() {
    let pack = await RecipePack.list(), n = pack ? pack.length : 0;
    const on = S.settings.recipePack === 'yes';
    if (!on && !n && navigator.onLine) { toast('Looking for recipes…'); try { await RecipePack.sync(true); } catch (e) {} pack = await RecipePack.list(); n = pack ? pack.length : 0; }
    if (on) {
      if (await ask({ title: 'Delete RISEN recipes?', text: 'The RISEN recipes are deleted from this phone. Recipes you added yourself, and RISEN recipes you changed, are kept.', ok: 'DELETE', danger: true })) { await packOff(); toast('RISEN recipes deleted'); }
    } else if (!n) { await ask({ title: 'Recipes not found', text: 'This phone could not get the recipe list.\n' + await RecipePack.diag(), ok: 'OK', cancel: 'Close' }); }
    else if (await ask({ title: 'Load RISEN recipes?', text: `${n} ready recipe${n === 1 ? '' : 's'} with pictures. You can edit or delete any of them, and add your own.`, ok: 'YES, LOAD THEM' })) { await packOn(); toast('Recipes loaded'); }
  }

  // ================= LEVEL 2: A CATEGORY =================
  function openCat(id) {
    curCat = id; $('mealPageTitle').textContent = cat(id).label; renderCat(); openPage('mealPage');
    onClose.mealPage = () => { curCat = null; renderCats(); };
    loadUrls(inCat(id).map(r => r.id)).then(added => { if (added && curCat === id) renderCat(); });
  }
  const recCard = (r, tag, ic) => `<button class="rcard rcov${urls.get(r.id) ? ' ph' : ''}" data-open="${esc(r.id)}"><div class="rimg">${urls.get(r.id) ? `<img alt="" src="${esc(urls.get(r.id))}">` : ic}</div>
          <div class="rtxt"><div class="rtag">${esc(tag)}</div><div class="rname">${esc(r.name)}</div>
          <div class="rmeta">${r.kcal ? `<span class="rkcal">${r.kcal} kcal</span>` : ''}${r.serves ? `<span>Serves ${r.serves}</span>` : ''}<span class="rgo">›</span></div></div></button>`;
  const inSub = id => inCat('seeds').filter(r => r.sub === id).sort((a, b) => a.name.localeCompare(b.name));
  function subCards() {                            // the same big card as the MEALS categories
    return SUBS.map((x, i) => {
      const list = inSub(x.id), lp = list.filter(pictured).sort((a, b) => (b.created || '').localeCompare(a.created || ''))[0], u = (lp && urls.get(lp.id)) || x.pic, n = list.length;      // a saved picture while a section has none of its own
      return `<button class="mcat${u ? ' ph' : ''}" data-sub="${x.id}"${u ? ` style="background-image:url('${esc(u)}')"` : ''}>
        <span class="mno" aria-hidden="true">0${i + 1}</span><div class="mtxt"><div class="rtag">${n ? `${n} recipe${n === 1 ? '' : 's'}` : 'Coming soon'}</div><div class="mt">${esc(x.label)}</div></div><span class="rgo">›</span></button>`;
    }).join('');
  }
  function renderCat() {
    const c = cat(curCat), list = inCat(curCat).sort((a, b) => a.name.localeCompare(b.name));
    if (curCat === 'seeds') {                      // SEEDS: the 5 section cards; adding a recipe happens inside a section
      const loose = list.filter(r => !SUBS.some(x => x.id === r.sub));
      $('mealPageBody').innerHTML = `<div class="gstack" style="margin-top:6px">${subCards()}${loose.map(r => recCard(r, c.label, c.icon)).join('')}</div>`;
      if (curSub) renderSub();
      return;
    }
    $('mealPageBody').innerHTML = `<button class="primary" data-act="add" style="margin-top:6px">+ ADD RECIPE</button>` + (list.length
      ? `<div class="gstack" style="margin-top:18px">${list.map(r => recCard(r, c.label, c.icon)).join('')}</div>`
      : `<div class="card empty" style="margin-top:18px"><div class="wname">No ${c.one} recipes yet</div><div class="sub">Add your first one with the button above.</div></div>`);
  }
  function renderSub() {
    const x = SUBS.find(y => y.id === curSub), list = inSub(curSub);
    $('seedPageTitle').textContent = x.label;
    $('seedPageBody').innerHTML = `<button class="primary" data-act="add" style="margin-top:6px">+ ADD RECIPE</button>` + (list.length
      ? `<div class="gstack" style="margin-top:18px">${list.map(r => recCard(r, x.label, cat('seeds').icon)).join('')}</div>`
      : `<div class="card empty" style="margin-top:18px"><div class="wname">No recipes here yet</div><div class="sub">Add your first one with the button above.</div></div>`);
  }
  function openSub(id) {
    curSub = id; renderSub(); openPage('seedPage');
    onClose.seedPage = () => { curSub = null; if (curCat) renderCat(); };
  }
  const listClick = e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.sub) return openSub(t.dataset.sub);
    if (t.dataset.open) return openRecipe(t.dataset.open);
    if (t.dataset.act === 'add') return openRecipe(null);
  };
  $('mealPageBody').addEventListener('click', listClick);
  $('seedPageBody').addEventListener('click', listClick);

  // ================= LEVEL 3: A RECIPE =================
  let rec = null, persisted = false;               // persisted: written to the database yet? (a new recipe needs a name first)
  const saveRec = debounce(async () => {
    if (!rec || !rec.name.trim()) return;
    try {
      const out = { id: rec.id, category: rec.category, name: rec.name.trim(), ingredients: ingredientsFrom(rec.ingText, rec.ingredients),
        method: rec.method.replace(/\s+$/, ''), created: rec.created, updated: new Date().toISOString() };
      for (const k of ['sub', 'kcal', 'serves', 'macros', 'health']) if (rec[k]) out[k] = rec[k];
      if (rec.pack) { out.pack = rec.pack; out.packSig = rec.packSig; if (rec.packv) out.packv = rec.packv; out.edited = rec.edited = true; }       // a RISEN recipe he changed is his now: the pack never touches it again
      await RisenDB.saveRecipe(out); persisted = true; rec.ingredients = out.ingredients;
      S.recipes = S.recipes.some(x => x.id === out.id) ? S.recipes.map(x => x.id === out.id ? out : x) : [...S.recipes, out];
      flashSaved();
    } catch (err) { toast(err.message); }
  }, 400);
  const grow = el => { el.style.height = 'auto'; el.style.height = el.scrollHeight + 2 + 'px'; };

  // `2026-12-06.26` a saved recipe opens to READ (no fields, nothing to change by accident); EDIT RECIPE turns the same page into the form
  function readRecipe(ex) {
    rec = JSON.parse(JSON.stringify(ex)); rec.method = rec.method || ''; rec.ingText = lines(rec); persisted = true;
    $('recipeTitle').textContent = 'Recipe';
    const ing = rec.ingText.split('\n').map(s => s.trim()).filter(Boolean), steps = rec.method.split(/\n+/).map(s => s.trim()).filter(Boolean);
    $('recipeBody').innerHTML = `<div id="rPhoto"></div>
      <h2 class="rread-name">${esc(rec.name)}</h2>
      ${rec.kcal || rec.serves ? `<div class="rfacts">${[rec.kcal ? `<b>${rec.kcal} kcal</b> per serving` : '', rec.serves ? `Serves ${rec.serves}` : ''].filter(Boolean).join(' · ')}${rec.macros ? `<div class="rmac">Protein <b>${rec.macros.p} g</b> · Carbs <b>${rec.macros.c} g</b> · Fat <b>${rec.macros.f} g</b></div>` : ''}</div>` : ''}
      ${rec.health ? `<p class="rread-health">${esc(rec.health)}</p>` : ''}
      ${ing.length ? `<div class="label">Ingredients</div><ul class="rread-ing">${ing.map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
      ${steps.length ? `<div class="label">How to make it</div><ol class="rread-steps">${steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}
      <button class="ghost" id="rEdit" type="button" style="width:100%;margin-top:22px">EDIT RECIPE</button>`;
    PhotoSlot.mount($('rPhoto'), 'recipe-' + rec.id, { editable: false, builtIn: rec.pack ? (p => () => RecipePack.image(p))(rec.pack) : null });
    if (!$('recipePage').classList.contains('open')) openPage('recipePage');
    onClose.recipePage = () => finishRecipe();
  }
  function openRecipe(id, edit) {
    const ex = id ? S.recipes.find(r => r.id === id) : null;
    if (ex && !edit) return readRecipe(ex);
    persisted = !!ex;
    rec = ex ? JSON.parse(JSON.stringify(ex)) : { id: RisenDB.uid(), category: curCat, ...(curSub ? { sub: curSub } : {}), name: '', ingredients: [], method: '', created: new Date().toISOString() };
    rec.method = rec.method || ''; rec.ingText = lines(rec);
    $('recipeTitle').textContent = ex ? 'Recipe' : 'New recipe';
    $('recipeBody').innerHTML = `<div id="rPhoto"></div>
      <div class="label">Name</div><input class="field" id="rName" type="text" maxlength="60" autocapitalize="sentences" autocomplete="off" enterkeyhint="done" placeholder="e.g. Protein pancakes" value="${esc(rec.name)}">
      ${rec.kcal || rec.serves || rec.health ? `<div class="rfacts">${[rec.kcal ? `<b>${rec.kcal} kcal</b> per serving` : '', rec.serves ? `Serves ${rec.serves}` : ''].filter(Boolean).join(' · ')}${rec.macros ? `<div class="rmac">Protein <b>${rec.macros.p} g</b> · Carbs <b>${rec.macros.c} g</b> · Fat <b>${rec.macros.f} g</b></div>` : ''}${rec.health ? `<p>${esc(rec.health)}</p>` : ''}</div>` : ''}
      <div class="label">Ingredients</div><textarea class="field grow" id="rIng" rows="5" placeholder="One ingredient per line">${esc(rec.ingText)}</textarea>
      <div class="label">How to make it (optional)</div><textarea class="field grow" id="rMethod" rows="4" placeholder="Steps, tips…">${esc(rec.method)}</textarea>
      <button class="ghost" id="rMove" type="button" style="width:100%;margin-top:22px">MOVE TO…</button>
      <button class="quiet danger" id="rDelete" type="button">Delete recipe</button>`;
    // a RISEN recipe that gets a photo of HIS OWN is his from then on (`edited`, set by saveRec), so the pack never takes the recipe and his photo away (.96)
    const mine = rec.pack ? (id => async () => {
      if (!(await RisenDB.getPhoto('recipe-' + id))) return;
      if (rec && rec.id === id) return saveRec();
      const r = S.recipes.find(x => x.id === id);                                  // the page was closed while the photo was being stored (.99): mark it all the same
      if (r && r.pack && !r.edited) { r.edited = true; RisenDB.saveRecipe(r).catch(() => {}); }
    })(rec.id) : undefined;
    PhotoSlot.mount($('rPhoto'), 'recipe-' + rec.id, { editable: true, swap: true, onChange: mine, builtIn: rec.pack ? (p => () => RecipePack.image(p))(rec.pack) : null });
    if (!$('recipePage').classList.contains('open')) openPage('recipePage'); $('recipeBody').querySelectorAll('textarea.grow').forEach(grow);
    onClose.recipePage = () => finishRecipe();
    if (!ex) setTimeout(() => $('rName').focus(), 320);
  }
  $('recipeBody').addEventListener('input', e => {
    const t = e.target; if (!rec) return;
    if (t.id === 'rName') rec.name = t.value;
    else if (t.id === 'rIng') { rec.ingText = t.value; grow(t); }
    else if (t.id === 'rMethod') { rec.method = t.value; grow(t); }
    else return;
    saveRec();
  });
  $('recipeBody').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'rName') { e.preventDefault(); e.target.blur(); } });
  $('recipeBody').addEventListener('click', async e => {
    const t = e.target.closest('button'); if (!t || !rec) return;
    if (t.id === 'rEdit') { $('recipeBody').scrollTop = 0; return openRecipe(rec.id, true); }
    if (t.id === 'rMove') {
      await saveRec.flush();
      if (!persisted) return toast('Add a name first');
      $('mealSheetBody').innerHTML = `<h2>Move to…</h2><p>Pick the category for “${esc(rec.name.trim())}”.</p>
        <div class="list">${CATS.filter(c => c.id !== rec.category).map(c => `<button data-moveto="${c.id}">${c.label}</button>`).join('')}</div>
        <button class="textbtn" data-cancel="1">Cancel</button>`;
      $('mealSheet').hidden = false; return;
    }
    if (t.id === 'rDelete') {
      if (!(await ask({ title: 'Delete recipe?', text: `“${rec.name.trim() || 'This recipe'}” and its photo are deleted.`, ok: 'DELETE', danger: true }))) return;
      const id = rec.id, was = persisted, pk = rec.pack; rec = null; onClose.recipePage = null;          // a waiting auto-save then does nothing
      if (pk) await setting('recipePackGone', [...new Set([...(S.settings.recipePackGone || []), pk])]);     // a deleted RISEN recipe stays deleted
      if (was) { await RisenDB.deleteRecipe(id); S.recipes = S.recipes.filter(r => r.id !== id); } else await RisenDB.deletePhoto('recipe-' + id);
      hasPhoto.delete(id); dropUrl(id); closePage('recipePage'); if (curCat) renderCat(); renderCats();
    }
  });
  $('mealSheetBody').addEventListener('click', async e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.cancel) return closeSheet();
    if (t.dataset.moveto && rec) {
      const to = t.dataset.moveto; rec.category = to; saveRec(); await saveRec.flush(); closeSheet();
      toast('Moved to ' + cat(to).label); closePage('recipePage');
    }
  });
  async function finishRecipe() {                  // back arrow / DONE
    if (!rec) return;
    // A new recipe with something filled in but no name is kept as "Untitled recipe" instead of being thrown away
    if (!persisted && !rec.name.trim() && (rec.ingText.trim() || rec.method.trim() || hasPhoto.has(rec.id) || await RisenDB.getPhoto('recipe-' + rec.id))) {
      rec.name = 'Untitled recipe'; saveRec(); toast('Saved as “Untitled recipe”');
    }
    await saveRec.flush();
    const id = rec.id, was = persisted, touched = rec.name || rec.ingText || rec.method;
    if (!was) {                                     // a brand-new recipe that never got a name: nothing is kept, not even its photo
      if (hasPhoto.has(id) || await RisenDB.getPhoto('recipe-' + id)) await RisenDB.deletePhoto('recipe-' + id);
      if (touched) toast('Not saved: add a name.');
    } else if (!rec.name.trim()) toast('Not saved: add a name. Last saved version kept.');
    rec = null; dropUrl(id); await refreshKeys();
    if (curCat) { renderCat(); loadUrls(inCat(curCat).map(r => r.id)).then(a => { if (a && curCat) renderCat(); }); }
    renderCats();
  }

  const flush = () => saveRec.flush().catch(err => toast(err.message));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
  addEventListener('pagehide', flush);
  // ================= TRY TODAY: the card on Home (.98, app.js) =================
  // One recipe that has a picture is picked when the app opens (never the one shown last time) and stays for the whole opening: Home redraws all day, the card must not flip while you look at it.
  // The picture URL is the card's own (made from the photo's or the pack picture's bytes, freed when the card goes), so nothing the Meals tab or the pack does can break it.
  let tryId = null, tryUrl = null, tryPack = false, tryBusy = false;       // tryPack: the picture is the pack's (it follows when the pack's picture is replaced)
  const tryDrop = () => { if (tryUrl) URL.revokeObjectURL(tryUrl); tryId = null; tryUrl = null; tryPack = false; };
  function tryInfo() {                            // null = no card (no recipe with a picture yet, or the picked one was deleted)
    const r = tryId && S.recipes.find(x => x.id === tryId);
    if (!r || !tryUrl) { tryDrop(); return null; }
    return { id: r.id, name: r.name, cat: cat(r.category).label, kcal: r.kcal || 0, url: tryUrl };
  }
  async function tryPicture(r) {                  // { url, pack } made for the card alone, or null
    if (hasPhoto.has(r.id)) { const p = await RisenDB.getPhoto('recipe-' + r.id); if (p) return { url: URL.createObjectURL(p.blob), pack: false }; }
    const b = r.pack ? await RecipePack.imageBlob(r.pack) : null;
    return b ? { url: URL.createObjectURL(b), pack: true } : null;
  }
  async function tryPrep() {                      // true when the card has just become ready (the caller redraws Home)
    if (tryBusy || tryInfo()) return false; tryBusy = true;
    try {
      await refreshKeys();
      const pool = S.recipes.filter(r => live(r) && (r.name || '').trim() && pictured(r)), fresh = pool.filter(r => r.id !== S.settings.tryLast), list = fresh.length ? fresh : pool;
      if (!list.length) return false;
      const r = list[Math.floor(Math.random() * list.length)], pic = await tryPicture(r);
      if (!pic) return false;
      tryId = r.id; tryUrl = pic.url; tryPack = pic.pack; setting('tryLast', r.id);
      return true;
    } catch (e) { return false; } finally { tryBusy = false; }
  }
  async function tryFollow(id) {                  // the pack's picture of the card's recipe was replaced: the card shows the new one
    if (id !== tryId || !tryPack) return;
    const r = S.recipes.find(x => x.id === id), b = r && r.pack ? await RecipePack.imageBlob(r.pack) : null;
    if (!b || id !== tryId) return;
    URL.revokeObjectURL(tryUrl); tryUrl = URL.createObjectURL(b); dispatchEvent(new Event('risen-try'));
  }
  function openTry() { const t = tryInfo(); if (!t) return; open(); openRecipe(t.id); }      // the Meals tab opens, with this recipe on top (back = the Meals tab)

  function reset() { closeAll(); closeSheet(); curCat = null; curSub = null; rec = null; clearUrls(); hasPhoto.clear(); packImgs = new Set(); tryDrop(); }

  return { open, flush, reset, applyPack, packSettings, tryInfo, tryPrep, openTry };
})();
