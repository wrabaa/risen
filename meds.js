// RISEN SUPPS tab (title inside: Supplements; code and data keep the name "meds"): TODAY (progress ring + today's doses) and MY MEDS (add, edit, pause, delete).
// Uses the shared helpers from index.html (S, load, renderHome, show, toast, esc, dayKey, isoDay, weekDays).
const Meds = (() => {
  const I = {
    check: ICONS.check, x: ICONS.x,
    pill: '<svg class="icon" viewBox="0 0 24 24"><rect x="2.8" y="8.2" width="18.4" height="7.6" rx="3.8" transform="rotate(-45 12 12)"/><path d="m8.6 8.6 6.8 6.8"/></svg>',
  };

  // ================= Schedule helpers =================
  const hhmm = iso => { const d = new Date(iso); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  const logId = (medId, date, time) => `${medId}|${date}|${time}`;
  const logMap = () => new Map(S.medlogs.map(l => [l.id, l]));

  // Is this med due on that day? (paused meds never are; nothing before the day it was added)
  function dueOn(m, d) {
    if (m.paused || dayKey(d) < dayKey(new Date(m.created))) return false;
    return m.freq === 'daily' || !m.freq ? true : (m.days || []).includes(isoDay(d));
  }
  function dosesOn(d) {   // every dose due that day, in time order
    const k = dayKey(d), out = [];
    for (const m of S.meds) if (dueOn(m, d)) for (const t of m.times || []) out.push({ m, t, id: logId(m.id, k, t) });
    return out.sort((a, b) => a.t.localeCompare(b.t) || a.m.name.localeCompare(b.m.name));
  }
  // ONE rule for "due now / overdue" (NOW card on Home, NEXT UP card and the TIME TO TAKE highlight all use it): the dose's time has been reached today,
  // unless the supplement was added today AFTER that time (it could not be late for something that did not exist yet). Whether it is ticked is the caller's job.
  const hmOf = dt => pad(dt.getHours()) + ':' + pad(dt.getMinutes());
  function isDue(d, now = new Date()) {
    if (d.t > hmOf(now)) return false;
    const c = new Date(d.m.created);
    return !(!isNaN(c) && dayKey(c) === dayKey(now) && d.t < hmOf(c));
  }
  // For the Home SUPPLEMENTS tile: the dose to feature (the same pick as the NEXT UP card: the latest one due, else the next one later today; once the day is done, the first one tomorrow).
  function homeInfo() {
    const now = new Date(), lm = logMap(), doses = dosesOn(now), hm = hmOf(now), open = doses.filter(d => !lm.has(d.id));
    const due = open.filter(d => isDue(d, now)).pop(), later = open.find(d => d.t > hm);
    let pick = due || later || open[0], kind = due ? 'due' : later ? 'later' : open[0] ? 'earlier' : null;
    if (!pick && doses.length) { const tm = new Date(now); tm.setDate(tm.getDate() + 1); pick = dosesOn(tm)[0] || null; if (pick) kind = 'tomorrow'; }
    return { hasMeds: S.meds.length > 0, total: doses.length, taken: doses.length - open.length, pick, kind };
  }
  function week() {       // for Home's week summary: doses due from Monday up to today, and how many were taken
    const lm = logMap(), today = dayKey(new Date()); let total = 0, taken = 0;
    for (const d of weekDays()) { if (dayKey(d) > today) break; for (const x of dosesOn(d)) { total++; if (lm.has(x.id)) taken++; } }
    return { total, taken };
  }
  const foodText = m => m.food === 'yes' ? 'With food' : m.food === 'no' ? 'Without food' : '';
  function freqText(m) {
    if (m.freq === 'weekly') return 'Weekly · ' + (DAYS[(m.days || [])[0] - 1] || '?');
    if (m.freq === 'days') return [...(m.days || [])].sort().map(x => DAYS[x - 1]).join(' · ') || 'No days';
    return 'Every day';
  }

  // ================= Photos (small cache so a tap doesn't make the pictures flash) =================
  const thumbs = new Map();   // medId -> object URL, or null when there's no photo
  // `2026-12-16.2` REFILL COUNT (optional): med.stock = doses left in the box. Every ✓ takes one off, an undo puts it back. null = not counted.
  function perDay(m) { const n = (m.times || []).length; return m.freq === 'daily' ? n : m.freq === 'days' ? n * (m.days || []).length / 7 : n / 7; }
  function daysLeft(m) { const p = perDay(m); return m.stock == null || !p ? null : Math.floor(m.stock / p); }
  function refillText(m) {                 // shown only when it matters: 7 days or less
    const d = daysLeft(m); if (d == null || d > 7) return '';
    return m.stock <= 0 ? 'Box empty · refill' : `Refill soon · ${m.stock} left`;
  }
  async function stockStep(medId, delta) {
    const m = S.meds.find(x => x.id === medId); if (!m || m.stock == null) return;
    m.stock = Math.max(0, m.stock + delta); await RisenDB.saveMed(m);
  }
  const thumbHtml = id => thumbs.get(id) ? `<img alt="" src="${thumbs.get(id)}">` : I.pill;
  function dropThumb(id) { if (thumbs.get(id)) URL.revokeObjectURL(thumbs.get(id)); thumbs.delete(id); }
  function clearThumbs() { for (const id of [...thumbs.keys()]) dropThumb(id); }
  async function loadThumbs(root) {       // root: where the [data-mphoto] boxes are (the Supps tab by default; Home passes its tiles)
    const els = [...(root || document.getElementById('medsBody')).querySelectorAll('[data-mphoto]')];
    for (const el of els) {
      const id = el.dataset.mphoto; if (thumbs.has(id)) continue;
      const p = await RisenDB.getPhoto('med-' + id); thumbs.set(id, p ? URL.createObjectURL(p.blob) : null);
    }
    for (const el of els) { const u = thumbs.get(el.dataset.mphoto); if (u && !el.querySelector('img')) el.innerHTML = `<img alt="" src="${u}">`; }
  }

  const I_GEAR = '<svg class="icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';
  // ================= TODAY + MY MEDS =================
  let lastDay = dayKey(new Date()), lastMin = -1;      // lastMin: the minute last drawn (a dose lights up at its time by itself)

  function stripHtml(m, lm) {   // last 7 days (Mon-Sun): lime = all taken, half = some, grey = missed, tiny = not scheduled
    const todayK = dayKey(new Date());
    return '<div class="mstrip">' + weekDays().map(d => {
      const k = dayKey(d), due = dueOn(m, d) ? m.times : [], n = due.filter(t => lm.has(logId(m.id, k, t))).length;
      const st = !due.length ? 'off' : n === due.length ? 'full' : n > 0 ? 'half' : k < todayK ? 'miss' : 'pend';
      return `<span class="sd${k === todayK ? ' today' : ''}"><i class="md ${st}"></i><b>${'MTWTFSS'[isoDay(d) - 1]}</b></span>`;
    }).join('') + '</div>';
  }
  function doseCard(d, lm, now) {
    const m = d.m, log = lm.get(d.id), food = foodText(m), due = !log && isDue(d, now);
    const rf = refillText(m), meta = [log ? `<b>Taken ${hhmm(log.takenAt)}</b>` : '', rf ? `<b class="refill">${rf}</b>` : food].filter(Boolean).join(' · ');
    // the box photo is a square flush with the card's left, top and bottom edges; every dose card has the same height (name up to 2 lines, dose, then ONE status line: TIME TO TAKE or the taken / food text)
    return `<div class="dose${log ? ' taken' : ''}${due ? ' due' : ''}">
      <div class="dphoto" data-mphoto="${esc(m.id)}">${thumbHtml(m.id)}</div>
      <div class="dbody"><div class="drow"><div class="dmain"><div class="dname">${esc(m.name)}</div>${m.dose ? `<div class="ddose">${esc(m.dose)}</div>` : ''}<div class="dline">${due ? '<span class="livepill">TIME TO TAKE</span>' : meta ? `<div class="dtime">${meta}</div>` : ''}</div></div>
        <button class="dtick" data-dose="${esc(d.id)}" aria-label="${log ? 'Taken, tap to undo' : 'Mark as taken'}">${I.check}</button></div>
        ${stripHtml(m, lm)}</div></div>`;
  }
  // Doses with the same time sit under one header, e.g. "14:00 · LUNCH"
  function dayPart(t) { const h = +String(t).slice(0, 2); return h >= 5 && h < 11 ? 'Morning' : h >= 11 && h < 15 ? 'Lunch' : h >= 15 && h < 21 ? 'Evening' : 'Night'; }
  function groupHtml(g, lm, now) {
    const left = g.ds.filter(d => !lm.has(d.id)).length;
    return `<div class="dgroup"><div class="dhead"><span class="dh">${esc(g.t)} · ${dayPart(g.t)}</span>${left
      ? `<button class="takeall" data-takeall="${esc(g.t)}">✓ TAKE ALL</button>` : '<span class="alldone">ALL TAKEN ✓</span>'}</div>
      <div class="dstack">${g.ds.map(d => doseCard(d, lm, now)).join('')}</div></div>`;
  }
  // A row of "My supps": the whole row opens the editor (pause and delete live there)
  function listCard(m) {
    const sub = [m.dose, (m.times || []).join(', '), freqText(m), m.stock != null ? m.stock + ' left' : '', m.paused ? 'Paused' : ''].filter(Boolean).map(esc).join(' · ');
    return `<button class="card lcard${m.paused ? ' paused' : ''}" data-edit="${esc(m.id)}"><div class="dphoto" data-mphoto="${esc(m.id)}">${thumbHtml(m.id)}</div>
      <div class="ltxt"><div class="t">${esc(m.name)}</div><div class="s">${sub}</div></div></button>`;
  }

  // NEXT UP: ONE information-only card (no button: ticking happens on the dose cards below). The box photo runs edge to edge at the top (4:3, cropped to fill; the pill icon on a plain
  // block of the same height when there is no photo), the name and "dose · time" sit under it, the taken/total count stays in the top corner.
  // Which one: the untaken dose closest to now: the LATEST one whose time has passed (a dose missed this morning does not hold the card all day; it keeps its own card below),
  // else the next one later today ("At 14:00"), else all done.
  function nextUpHtml(doses, lm, now, taken, total) {
    const open = doses.filter(d => !lm.has(d.id)), hm = hmOf(now);
    const due = open.filter(d => isDue(d, now)).pop(), later = open.find(d => d.t > hm), earlier = open[0];       // the dose CLOSEST to now: the latest one whose time has passed, else the next one coming up
    const pick = due || later || earlier, complete = total > 0 && !open.length;
    let media, title, sub = '', pill = '';
    if (complete) { media = `<div class="nu-media ok">${I.check}</div>`; title = 'All done today ✓'; }
    else if (!pick) { media = `<div class="nu-media">${I.pill}</div>`; title = 'No doses today'; sub = 'Nothing scheduled'; }
    else {
      const m = pick.m; media = `<div class="nu-media" data-mphoto="${esc(m.id)}">${thumbHtml(m.id)}</div>`; title = esc(m.name);
      sub = [m.dose ? esc(m.dose) : '', due ? esc(pick.t) : later ? 'At ' + esc(pick.t) : 'Earlier today · ' + esc(pick.t)].filter(Boolean).join(' · ');
      if (due) pill = '<span class="livepill">TIME TO TAKE</span>';
    }
    return `<div class="card nextup${due ? ' due' : ''}">${media}<div class="nu-top"><span class="nu-label">NEXT UP</span><span class="nu-count"><span data-count="${taken}">${taken}</span>/${total}</span></div>
      <div class="nu-info">${pill}<div class="nu-name${complete ? ' ok' : ''}">${title}</div>${sub ? `<div class="nu-sub">${sub}</div>` : ''}
      ${pick && !complete ? `<button class="primary nu-take" data-dose="${esc(pick.id)}">✓ TAKE</button>` : ''}</div></div>`;   // `2026-12-06.25` take it right here, at the top (the dose cards' ✓ can sit under the tab bar)
  }

  function render() {
    const el = $('medsBody'); lastDay = dayKey(new Date()); lastMin = new Date().getHours() * 60 + new Date().getMinutes();
    const now = new Date(), lm = logMap(), doses = dosesOn(now), total = doses.length, taken = doses.filter(d => lm.has(d.id)).length;
    const dateTxt = todayText(now);
    let h = S.meds.length ? '' : `<div class="subline"><span class="meta">${dateTxt}</span></div>`;      // `2026-12-06.2` with supplements the date sits ON the hero photo
    if (S.meds.length) {                    // `2026-12-04.20` the page hero (shared.js pageHero): today's doses taken / due and the next one
      const hi = homeInfo(), pk = hi.pick, when = !pk ? '' : hi.kind === 'due' ? 'Time to take' : hi.kind === 'tomorrow' ? 'Tomorrow ' + pk.t : hi.kind === 'earlier' ? 'Earlier today' : 'Next at ' + pk.t;
      h += pageHero({ pic: pagePic('supps-clip') || pagePic('supps'), date: dateTxt, corner: `<button type="button" class="ghost sm mgear" data-act="mylist" aria-label="My supps: add, edit, delete">${I_GEAR}</button>`, tag: 'Today', name: !total ? 'No doses' : taken === total ? 'All done' : `${taken}<small>/${total}</small> taken`,       // `2026-12-06.13` never "0/0 taken"
        sub: pk ? `${esc(pk.m.name)} · ${esc(when)}` : 'Nothing due today' });
    }
    const groups = []; for (const d of doses) { const g = groups[groups.length - 1]; if (g && g.t === d.t) g.ds.push(d); else groups.push({ t: d.t, ds: [d] }); }
    if (!S.meds.length) {
      h += `<div class="card empty"><div class="wname">Nothing added yet</div><div class="sub">Add your medication and supplements to tick off what you take each day.</div>
        <button class="primary" data-act="add">+ ADD</button></div>`;
    } else {
      h += `<div class="gstack">${nextUpHtml(doses, lm, now, taken, total)}
        ${groups.map(g => groupHtml(g, lm, now)).join('')}</div>`;
    }
    el.innerHTML = h;
    loadThumbs();
    if ($('medListPage').classList.contains('open')) renderList();
  }

  // `2026-12-16.1` (Siza) MY SUPPS = the setup, hidden behind the ⚙️ on the hero: + ADD and the full list (tap a row = edit, pause, delete).
  // The main page shows each supplement ONCE (today's doses only), never a second list of the same photos.
  function renderList() {
    const list = [...S.meds].sort((a, b) => (a.paused ? 1 : 0) - (b.paused ? 1 : 0)           // active first (by time), paused last
      || ((a.times || [])[0] || '').localeCompare((b.times || [])[0] || '') || a.name.localeCompare(b.name));
    $('medListBody').innerHTML = `<button class="primary" data-act="add" style="margin-top:4px">+ ADD SUPPLEMENT</button>`
      + (list.length ? `<div class="gstack" style="margin-top:14px">${list.map(listCard).join('')}</div>` : `<p class="note" style="margin-top:14px">Nothing added yet.</p>`);
    loadThumbs($('medListBody'));
  }
  function openList() { renderList(); Pages.open('medListPage'); }
  $('medListBack').onclick = () => Pages.close('medListPage');
  $('medListBody').addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.edit) return openEditor(t.dataset.edit);
    if (t.dataset.act === 'add') return openEditor(null);
  });

  function open() { clearThumbs(); show('meds'); render(); $('view-meds').scrollTop = 0; Motion.count($('medsBody')); }     // the ring and its number start from 0 each time the tab opens

  $('medsBody').addEventListener('click', async e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.dose) {
      const id = t.dataset.dose;
      let marked = false;
      if (logMap().has(id)) {
        if (!(await ask({ title: 'Mark as not taken?', ok: 'YES, UNDO' }))) return;
        await RisenDB.undoDose(id); S.medlogs = S.medlogs.filter(l => l.id !== id); await stockStep(id.split('|')[0], +1);
      } else {
        const [medId, date, time] = id.split('|'); S.medlogs.push(await RisenDB.logDose(medId, date, time)); marked = true; await stockStep(medId, -1);
      }
      render(); renderHome(); if (marked) Motion.pop([...document.querySelectorAll('#medsBody [data-dose]')].find(b => b.dataset.dose === id)); return;
    }
    if (t.dataset.takeall) {
      const lm = logMap(), newly = [];
      for (const d of dosesOn(new Date()).filter(x => x.t === t.dataset.takeall && !lm.has(x.id))) {
        const [medId, date, time] = d.id.split('|'); S.medlogs.push(await RisenDB.logDose(medId, date, time)); newly.push(d.id); await stockStep(medId, -1);
      }
      render(); renderHome(); for (const b of document.querySelectorAll('#medsBody [data-dose]')) if (newly.includes(b.dataset.dose)) Motion.pop(b); return;
    }
    if (t.dataset.edit) return openEditor(t.dataset.edit);
    if (t.dataset.act === 'add') return openEditor(null);
    if (t.dataset.act === 'mylist') return openList();
  });
  async function removeMed(id) {
    await RisenDB.deleteMed(id);
    S.meds = S.meds.filter(x => x.id !== id); S.medlogs = S.medlogs.filter(l => l.medId !== id); dropThumb(id);
  }

  // ================= Editor =================
  let med = null, persisted = false;   // persisted: has this med been written to the database yet?
  // tickAt[i] = the time under which today's tick of time row i is stored. When a time is edited, a dose already taken
  // today moves with it, so it never shows as "not taken" again (which would invite a double dose).
  let tickAt = [];
  async function moveTicks() {
    const today = dayKey(new Date());
    for (let i = 0; i < med.times.length; i++) {
      const cur = med.times[i], was = tickAt[i]; if (!cur || cur === was) continue;
      tickAt[i] = cur; if (!was) continue;
      const from = logId(med.id, today, was), to = logId(med.id, today, cur);
      if (!S.medlogs.some(l => l.id === from) || S.medlogs.some(l => l.id === to)) continue;
      const moved = await RisenDB.moveDose(from, cur);
      if (moved) S.medlogs = S.medlogs.filter(l => l.id !== from).concat(moved);
    }
  }
  const flashSaved = () => savedFlash('medSaved');
  const problem = () => !med.name.trim() ? 'Add a name to save this supplement.' : !med.times.some(Boolean) ? 'Add at least one time to save this supplement.'
    : (med.freq !== 'daily' && !med.days.length) ? 'Pick at least one day to save this supplement.' : '';
  function updateHint() { const p = problem(), h = $('mHint'); if (!h) return; h.textContent = p; h.hidden = !p; }
  function normalized() {
    const m = med;
    return { id: m.id, name: m.name.trim(), dose: m.dose.trim(), times: [...new Set(m.times.filter(Boolean))].sort(), freq: m.freq,
      days: m.freq === 'daily' ? [] : [...m.days].sort((a, b) => a - b), food: m.food, notes: m.notes.trim(), paused: !!m.paused, created: m.created, stock: num(m.stock) == null ? null : Math.max(0, Math.round(num(m.stock))) };
  }
  const saveMed = debounce(async () => {
    if (!med || problem()) return;
    try {
      const rec = normalized(); if (String(rec.id).startsWith('coach-')) rec.edited = true;      // `2026-12-06.32` a coach supplement the student changed is his: a new coach file leaves it alone
      await RisenDB.saveMed(rec); persisted = true; if (med) await moveTicks();
      S.meds = S.meds.some(x => x.id === rec.id) ? S.meds.map(x => x.id === rec.id ? rec : x) : [...S.meds, rec];
      flashSaved();
    } catch (err) { toast(err.message); }
  }, 400);
  let dirty = false;                   // something was changed in the editor since it opened
  const touch = () => { dirty = true; updateHint(); saveMed(); };
  const flush = () => saveMed.flush().catch(err => toast(err.message));
  // While the Supps tab is open and the app is in front it redraws every minute (like Classes' live timing): a dose gets its TIME TO TAKE look at its time, the
  // NEXT UP card moves on. Not while the editor or a sheet is open.
  function minuteTick() {
    if (document.visibilityState !== 'visible' || $('view-meds').hidden || $('medPage').classList.contains('open') || document.querySelector('.sheet-wrap:not([hidden])')) return;
    const m = new Date().getHours() * 60 + new Date().getMinutes();
    if (m !== lastMin || dayKey(new Date()) !== lastDay) render();
  }
  setInterval(minuteTick, 20000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
    else { if (dayKey(new Date()) !== lastDay) { if (!$('view-meds').hidden) render(); renderHome(); } else minuteTick(); }   // a new day began, or a dose came due, while away
  });
  addEventListener('pagehide', flush);

  const openPage = () => Pages.open('medPage'), closePage = () => Pages.close('medPage');

  function openEditor(id) {
    const ex = id ? S.meds.find(m => m.id === id) : null;
    persisted = !!ex; dirty = false;
    med = ex ? JSON.parse(JSON.stringify(ex)) : { id: RisenDB.uid(), name: '', dose: '', times: ['08:00'], freq: 'daily', days: [], food: 'any', notes: '', paused: false, created: new Date().toISOString() };
    med.times = med.times || []; med.days = med.days || []; tickAt = ex ? [...med.times] : [];
    $('medTitle').textContent = ex ? 'Edit supplement' : 'New supplement';
    renderEditor(); openPage();
    if (!ex) setTimeout(() => $('mName').focus(), 320);
  }
  function renderEditor() {
    const m = med;
    $('medBody').innerHTML = `<p class="note hint" id="mHint" hidden></p>
      <div class="label" style="margin-top:4px">Photo of the box</div><div id="mPhoto"></div>
      <div class="label">Name</div><input class="field" id="mName" type="text" maxlength="40" autocapitalize="words" autocomplete="off" enterkeyhint="next" placeholder="e.g. Vitamin D" value="${esc(m.name)}">
      <div class="label">Dose</div><input class="field" id="mDose" type="text" maxlength="40" autocomplete="off" enterkeyhint="done" placeholder="1 tablet, 40 mg, 1 injection" value="${esc(m.dose)}">
      <div class="label">When</div><div id="mTimes"></div>
      <div class="label">How often</div><div id="mFreq"></div>
      <div class="label">With food?</div><div class="chips" style="margin-top:0" id="mFood">${[['yes', 'Yes'], ['no', 'No'], ['any', 'Doesn’t matter']].map(([v, t]) =>
        `<button type="button" data-food="${v}" aria-pressed="${m.food === v}">${t}</button>`).join('')}</div>
      <div class="label">Left in the box (optional)</div><input class="field" id="mStock" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" placeholder="e.g. 60" value="${m.stock == null ? '' : esc(String(m.stock))}">
      <p class="note" style="margin-top:6px">Counted in doses: each ✓ takes one off. “Refill soon” shows 7 days before it runs out.</p>
      <div class="label">Notes (optional)</div><textarea class="field" id="mNotes" rows="2" maxlength="300" placeholder="e.g. keep in the fridge">${esc(m.notes)}</textarea>
      <button class="ghost" id="mPause" type="button" style="width:100%;margin-top:26px"></button>
      <button class="quiet danger" data-act="del" type="button">Delete supplement</button>`;
    renderTimes(); renderFreq(); renderPauseBtn(); updateHint();
    PhotoSlot.mount($('mPhoto'), 'med-' + m.id, { editable: true });
  }
  function renderTimes() {
    $('mTimes').innerHTML = med.times.map((t, i) => `<div class="timerow"><input class="field" type="time" data-ti="${i}" value="${esc(t)}" aria-label="Time ${i + 1}">${
      med.times.length > 1 ? `<button class="timex" type="button" data-tdel="${i}" aria-label="Delete time">${I.x}</button>` : ''}</div>`).join('')
      + '<button class="dashed" type="button" data-act="addtime">+ Add time</button>';
  }
  function renderFreq() {
    $('mFreq').innerHTML = `<div class="chips" style="margin-top:0">${[['daily', 'Every day'], ['days', 'Chosen days'], ['weekly', 'Weekly']].map(([v, t]) =>
      `<button type="button" data-freq="${v}" aria-pressed="${med.freq === v}">${t}</button>`).join('')}</div>` + (med.freq === 'daily' ? '' :
      `<div class="days-pick" style="margin-top:14px">${DAYS.map((d, i) => `<button type="button" data-day="${i + 1}" aria-pressed="${med.days.includes(i + 1)}" aria-label="${d}">${d[0]}</button>`).join('')}</div>
       <p class="note" style="margin-top:8px">${med.freq === 'weekly' ? 'Pick the day of the week.' : 'Pick the days you take it.'}</p>`);
  }
  function renderPauseBtn() { $('mPause').textContent = med.paused ? 'RESUME (SHOW IN TODAY AGAIN)' : 'PAUSE (HIDE FROM TODAY)'; }

  $('medBody').addEventListener('input', e => {
    const t = e.target;
    if (t.id === 'mName') med.name = t.value;
    else if (t.id === 'mDose') med.dose = t.value;
    else if (t.id === 'mNotes') med.notes = t.value;
    else if (t.id === 'mStock') { t.value = t.value.replace(/\D/g, ''); med.stock = t.value === '' ? null : +t.value; }
    else if (t.dataset.ti != null) med.times[t.dataset.ti] = t.value;
    else return;
    touch();
  });
  $('medBody').addEventListener('keydown', e => {
    if (e.key !== 'Enter' || !e.target.matches('input')) return;
    e.preventDefault(); if (e.target.id === 'mName') $('mDose').focus(); else e.target.blur();
  });
  $('medBody').addEventListener('click', async e => {
    const t = e.target.closest('button'); if (!t || !med) return;
    if (t.dataset.freq) {
      const f = t.dataset.freq; if (f === med.freq) return;
      med.freq = f; if (f === 'daily') med.days = []; else if (f === 'weekly') med.days = [med.days[0] || isoDay(new Date())]; else if (!med.days.length) med.days = [isoDay(new Date())];
      renderFreq(); return touch();
    }
    if (t.dataset.day) {
      const d = +t.dataset.day;
      med.days = med.freq === 'weekly' ? [d] : (med.days.includes(d) ? med.days.filter(x => x !== d) : [...med.days, d]);
      renderFreq(); return touch();
    }
    if (t.dataset.food) { med.food = t.dataset.food; $('mFood').querySelectorAll('[data-food]').forEach(b => b.setAttribute('aria-pressed', b === t)); return touch(); }
    if (t.dataset.tdel != null) { med.times.splice(+t.dataset.tdel, 1); tickAt.splice(+t.dataset.tdel, 1); renderTimes(); return touch(); }
    if (t.dataset.act === 'addtime') {
      med.times.push(['20:00', '12:00', '14:00', '18:00', '22:00'].find(x => !med.times.includes(x)) || ''); tickAt.push(null); renderTimes(); touch();
      const ins = $('mTimes').querySelectorAll('input'); return ins[ins.length - 1].focus();
    }
    if (t.id === 'mPause') { med.paused = !med.paused; renderPauseBtn(); return touch(); }
    if (t.dataset.act === 'del') {
      if (!(await ask({ title: 'Delete supplement?', text: `“${med.name.trim() || 'This supplement'}”, its photo and its history are deleted.`, ok: 'DELETE', danger: true }))) return;
      const id = med.id, wasSaved = persisted; med = null;       // a waiting auto-save then does nothing
      if (wasSaved) await removeMed(id); else { await RisenDB.deletePhoto('med-' + id); dropThumb(id); }
      closePage(); render(); renderHome();
    }
  });

  async function closeEditor() {
    if (!med) return closePage();
    document.activeElement && document.activeElement.blur();
    // A new med with something filled in but no name is kept as "Untitled med" instead of being thrown away
    if (!persisted && !med.name.trim() && (dirty || await RisenDB.getPhoto('med-' + med.id))) { med.name = 'Untitled supplement'; saveMed(); toast('Saved as “Untitled supplement”'); }
    await flush();
    const id = med.id, wasSaved = persisted, p = problem(), touched = med.name || med.dose || med.notes;
    if (!wasSaved) {             // a brand-new med that was left untouched (or still has no time): nothing is kept, not even its photo
      const photo = await RisenDB.getPhoto('med-' + id); if (photo) await RisenDB.deletePhoto('med-' + id);
      if (p && (touched || photo)) toast('Not saved: ' + p.replace(' to save this supplement.', '.').toLowerCase());
    } else if (p) toast('Not saved: ' + p.replace(' to save this supplement.', '.').toLowerCase() + ' Last saved version kept.');
    med = null; dropThumb(id); closePage(); await load(); render(); renderHome();
  }
  $('medBack').onclick = closeEditor;
  $('medDone').onclick = closeEditor;

  return { open, render, homeInfo, thumbHtml, loadThumbs, week, flush };
})();
