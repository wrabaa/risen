// RISEN Gym tab. Three levels: THE WEEK (7 days) -> THE DAY (its exercises) -> THE EXERCISE (targets, photo, notes),
// plus the workout logger (START WORKOUT), which takes over the tab until you finish or discard.
// Uses the shared helpers from index.html (S, load, renderHome, show, toast, esc, dayKey, isoDay, weekDays, plannedOn, ...).

// ---- Shared (also used by Home): exercise info and the automatic title of a day ----
function exerciseInfo(id) {
  const base = LIBRARY.byId[id], rec = S.exercises.find(e => e.id === id);
  if (base) return rec && rec.notes ? { ...base, notes: rec.notes } : base;       // notes on a library exercise live in a small record of their own
  return rec && rec.name ? rec : { ...(rec || {}), id, name: 'Unknown exercise', muscle: '' };   // a record with only notes has no name of its own
}
function onlyDayOff(w) {            // a day whose only content is "Day Off" (group Rest): it is a rest day, not a workout (no START, not planned, not counted)
  const l = (w && w.exercises) || []; return l.length > 0 && l.every(it => exerciseInfo(it.exerciseId).muscle === 'Rest');
}
const isRestEx = id => exerciseInfo(id).muscle === 'Rest';     // `2026-12-06.13` Day Off on a day WITH exercises: shown on the day, but never a set to tick, a count or minutes
const exCount = w => ((w && w.exercises) || []).filter(it => !isRestEx(it.exerciseId)).length;
function workoutTitle(w) {          // "Chest · Triceps": the muscle groups of the exercises, in order
  const seen = [];
  for (const it of w.exercises || []) { const m = exerciseInfo(it.exerciseId).muscle; if (m && m !== 'Custom' && !seen.includes(m)) seen.push(m); }
  if (onlyDayOff(w)) return 'Day off';
  const real = seen.filter(m => m !== 'Cardio' && m !== 'Rest');          // `2026-12-04.6` cardio (the treadmill at the end of every day) says nothing: left out when there is real training
  return real.length ? real.join(' · ') : seen.length ? seen.join(' · ') : ((w.exercises || []).length ? 'Workout' : (w.name || ''));
}
function dayLabel(w) {               // `2026-12-04.6` the day's own name ("PUSH A"), set by the user on the day page; '' = none (the muscle groups are the title as before)
  return w && !onlyDayOff(w) && (w.exercises || []).length ? String(w.label || '').trim() : '';
}

const Gym = (() => {
  const I = { ...ICONS,
    up: '<svg class="icon" viewBox="0 0 24 24"><path d="m6 15 6-6 6 6"/></svg>',
    down: '<svg class="icon" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>',
    bar: '<svg class="icon" viewBox="0 0 24 24"><path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/></svg>',
    plus: '<svg class="icon" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  };
  let curDay = null, curEx = null;            // which day / exercise is open (levels 2 and 3)
  let lastDay = dayKey(new Date());

  const exInfo = exerciseInfo;
  const daysText = d => (d && d.length) ? [...d].sort().map(x => DAYS[x - 1]).join(' · ') : 'No days set';
  const fmtDate = iso => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  // CARDIO (muscle group "Cardio", also a custom exercise put under Cardio): its own numbers per machine (`cardioFieldsOf` in shared.js) instead of sets · kg · reps. Blank fields are fine.
  const isCardio = id => exerciseInfo(id).muscle === 'Cardio';
  const GYM_PICS = { push: ['assets/home-cards/gym-push-1.jpg', 'assets/home-cards/gym-push-2.jpg', 'assets/home-cards/gym-push-3.jpg', 'assets/home-cards/gym-push-4.jpg'], pull: ['assets/home-cards/gym-pull-1.jpg', 'assets/home-cards/gym-pull-2.jpg', 'assets/home-cards/gym-pull-3.jpg', 'assets/home-cards/gym-pull-4.jpg', 'assets/home-cards/gym-pull-5.jpg', 'assets/home-cards/gym-pull-6.jpg'], rest: ['assets/home-cards/gym-rest-1.jpg', 'assets/home-cards/gym-rest-2.jpg', 'assets/home-cards/gym-rest-3.jpg', 'assets/home-cards/gym-rest-4.jpg', 'assets/home-cards/gym-rest-5.jpg', 'assets/home-cards/gym-rest-6.jpg', 'assets/home-cards/gym-rest-7.jpg', 'assets/home-cards/gym-rest-8.jpg'] };       // `2026-12-04.16` the day heroes (B&W, subject on the right); add a file here + in ASSETS (sw.js)
  const pos = v => { const n = num(v); return n != null && n > 0 ? n : null; };       // a blank or 0 field counts as "left empty"
  const CARDIO_SAY = { min: v => `${fmtN(v)} min`, speed: v => `${v.toFixed(1)} km/h`, incline: v => `${fmtN(v)}%`, level: v => `Level ${fmtN(v)}`, meters: v => `${fmtN(v)} m`, km: v => `${fmtN(v)} km` };
  const cardioText = o => CARDIO_KEYS.map(k => pos(o[k]) != null ? CARDIO_SAY[k](pos(o[k])) : '').filter(Boolean).join(' · ');
  PAGE_PICS.supps = [...GYM_PICS.push, ...GYM_PICS.pull, ...GYM_PICS.rest];   // `.32` (Siza: every photo is for everywhere) the Supplements hero shuffles the whole set
  const cardioLastOf = hs => hs.find(h => pos(h.min) != null);                          // newest history entry that has minutes
  const targetText = it => exerciseInfo(it.exerciseId).muscle === 'Rest' ? 'Rest and enjoy it' : isCardio(it.exerciseId) ? (cardioText(it) || 'No target yet') : `${it.sets ?? 3} × ${fmtN(it.reps ?? 10)}${num(it.kg) > 0 ? ' · ' + fmtN(it.kg) + ' kg' : ''}`;
  function fmtClock(ms) { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; }
  function fmtDur(ms) { const m = Math.max(1, Math.round(ms / 60000)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`; }

  // ================= Navigation =================
  function open() { closeAll(); show('gym'); renderGym(); }       // the Gym tab always opens on the week (or the workout in progress)
  // The workout in progress is a copy of the day's plan made at START. This keeps it honest: a plan-based session whose
  // day has no exercises left (or that has none itself) has nothing to log or save, so it is closed and its timer stops.
  // A blank extra workout is built by hand, so it is left alone.
  function syncDraft() {
    const d = draft(); if (!d || d.extra || !d.workoutId) return false;
    const w = S.workouts.find(x => x.id === d.workoutId);
    if (w && (w.exercises || []).length && d.exercises.length) return false;
    S.settings.activeSession = null; saveDraft(); Rest.stop(); return true;
  }
  function openToday() {       // Home's Training tile: today's day (or the workout already running)
    closeAll(); show('gym'); renderGym(); if (!draft()) openDay(isoDay(new Date()));
  }
  const logScroll = { id: null, y: 0 };
  $('view-gym').addEventListener('scroll', () => { const d = draft(); if (d && !$('view-gym').hidden && !$('view-gym').classList.contains('enter')) { logScroll.id = d.id; logScroll.y = $('view-gym').scrollTop; } }, { passive: true });
  function renderGym() {
    if (syncDraft()) toast('Workout closed: no exercises left');
    const d = draft();
    $('gymLog').hidden = !d; $('gymWeek').hidden = !!d;
    if (d) renderLog($('gymLog'), d); else { $('gymLog').innerHTML = ''; renderWeek(); }
    const back = d && logScroll.id === d.id ? logScroll.y : 0;   // `2026-12-06.19` back from Supps mid-workout: same place, not exercise 1
    $('view-gym').scrollTop = back; if (back) setTimeout(() => { if (draft() && !$('view-gym').hidden) $('view-gym').scrollTop = back; }, 450);   // again after the page slide
    keepAwake();
  }
  // Keep the screen awake while a workout is running (the phone gives the lock back when the app goes to the background,
  // so it is asked for again each time the app returns). Phones that can't do this simply behave as before.
  let wake = null, waking = false;
  async function keepAwake() {
    const want = !!draft() && document.visibilityState === 'visible';
    if (waking) return;
    waking = true;
    try {
      if (want && !wake && navigator.wakeLock) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); }
      else if (!want && wake) { const w = wake; wake = null; await w.release(); }
    } catch (e) { wake = null; }
    waking = false;
  }
  const openPage = Pages.open, closePage = Pages.close, onClose = Pages.onClose;
  document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => { document.activeElement.blur(); closePage(b.dataset.close); });

  function openSheet(html, { dismiss = true } = {}) {
    $('gymSheetBody').innerHTML = html; $('gymSheet').hidden = false; $('gymSheet').dataset.dismiss = dismiss ? '1' : '';
  }
  function closeSheet() { document.activeElement.blur(); $('gymSheet').hidden = true; $('gymSheetBody').innerHTML = ''; }
  $('gymSheet').addEventListener('click', e => { if (e.target === $('gymSheet') && $('gymSheet').dataset.dismiss) closeSheet(); });
  function closeAll() { closeSheet(); ['libPage', 'exPage', 'gymPage', 'progPage'].forEach(id => $(id).classList.contains('open') && closePage(id)); }

  // ================= Plan data: one record per weekday in the active program =================
  function dayRec(d) {
    const r = activeRoutine(); if (!r) return null;
    return S.workouts.filter(w => w.routineId === r.id && (w.days || []).length === 1 && w.days[0] === d)
      .sort((a, b) => (b.exercises || []).length - (a.exercises || []).length)[0] || null;
  }
  async function ensureDay(d) {       // the program and the day's record are created the first time they're needed
    let r = activeRoutine();
    if (!r) { r = await RisenDB.createRoutine('My program'); S.routines.push(r); }
    let w = dayRec(d);
    if (!w) { w = await RisenDB.saveWorkout({ routineId: r.id, days: [d], time: '', order: d, exercises: [], name: '' }); S.workouts.push(w); }
    return w;
  }
  const flashSaved = () => savedFlash($('exPage').classList.contains('open') ? 'exSaved' : 'savedMark');
  async function persistDay(d) {
    const w = dayRec(d); if (!w) return;
    w.name = workoutTitle(w);
    if (!w.exercises.length) delete w.since; else if (!w.since) w.since = dayKey(new Date());   // planned from the day it got exercises
    try { await RisenDB.saveWorkout(w); flashSaved(); } catch (err) { toast(err.message); }
    if (syncDraft()) { renderGym(); toast('Workout closed: no exercises left'); }
  }
  const saveDay = debounce(() => curDay ? persistDay(curDay) : null, 400);
  const dirtyNotes = new Set();       // exercises whose notes changed (several can be waiting at once)
  const saveNotes = debounce(async () => {
    const ids = [...dirtyNotes]; dirtyNotes.clear();
    try { for (const id of ids) { const x = S.exercises.find(z => z.id === id); if (x) await RisenDB.saveExercise(x); } if (ids.length) flashSaved(); }
    catch (err) { toast(err.message); }
  }, 400);
  function setNote(id, text) {
    let x = S.exercises.find(e => e.id === id);
    if (!x) { x = { id, notes: '' }; S.exercises.push(x); }
    x.notes = text; dirtyNotes.add(id); saveNotes();
  }

  // `2026-12-04.19` THE GYM PAGE'S OWN HERO (Siza): today, big, on top of the week list: the day's B&W photo (push / pull; a rest day = the rest photo), "TODAY",
  // the day's name in italic, the muscle groups and N exercises; the whole card opens today's day page (data-day).
  // `.41` (Siza: the Gym photos did not rotate) every app opening moves every Gym photo one step on (`risen.gympic`), so each opening shows a different one, like Home
  const PIC_STEP = (() => { let n = 0; try { n = (parseInt(localStorage.getItem('risen.gympic'), 10) || 0) + 1; localStorage.setItem('risen.gympic', String(n % 1000)); } catch (e) { n = Math.floor(Math.random() * 1000); } return n; })();
  function pickPic(kind, d) { const p = GYM_PICS[kind] || []; return p.length ? p[(d + PIC_STEP) % p.length] : ''; }
  // `.24` a day's photo kind: by its name (PUSH… / PULL…), else by its muscles (chest / shoulders / triceps = push, back / biceps = pull), so a day with no name gets a photo too
  const picKind = w => { const n = w ? w.exercises.length : 0; if (!n || onlyDayOff(w)) return 'rest'; const lb = dayLabel(w) || '';
    if (/PULL/.test(lb)) return 'pull'; if (/PUSH/.test(lb)) return 'push';
    let ps = 0, pl = 0; for (const it of w.exercises) { const m = exerciseInfo(it.exerciseId).muscle; if (/Chest|Shoulders|Triceps/.test(m)) ps++; else if (/Back|Biceps/.test(m)) pl++; }
    return ps > pl ? 'push' : pl > ps ? 'pull' : ps ? 'push' : ''; };
  const nameCls = t => t.length > 10 ? ' long' : '';      // `.24` a long name (the muscle groups when the day has no name) in a smaller size, one group per line, never cut inside a word
  function weekHero(d) {
    const w = dayRec(d), n = exCount(w), rest = !n;
    const lb = rest ? '' : dayLabel(w), kind = picKind(w);
    const pic = pagePic(rest ? 'rest-clip' : 'gym-clip') || pickPic(kind, d), name = rest ? 'Rest day' : (lb || workoutTitle(w));
    const sub = rest ? 'Recover · recharge · come back stronger' : `${lb ? esc(workoutTitle(w)) + ' · ' : ''}${n} exercise${n === 1 ? '' : 's'}`;
    return `<button type="button" class="whero${pic ? ' withpic' : ''}" data-day="${d}">${heroMedia(pic)}<div class="whdate">${todayText()}</div><div class="whtxt">
      <div class="whtag">Today</div><div class="dhname${nameCls(name)}">${esc(name).split(' · ').join('<br>')}</div><div class="whsub">${sub}</div>${rest ? '' : '<span class="whgo">OPEN ›</span>'}</div></button>`;
  }
  // ================= LEVEL 1: THE WEEK =================
  function renderWeek() {
    lastDay = dayKey(new Date());
    const el = $('gymWeek'), r = activeRoutine(), tIso = isoDay(new Date()), today = new Date(), wk = weekDays();
    const ids = doneIds(today), sk = skippedIds(today), fm = d => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    let h = weekHero(tIso) + `<button type="button" class="card progcard" data-act="programs"><div class="pctxt"><div class="pctag">Ready programs</div><div class="pcname">Pick a program</div><div class="s">9 programs · beginner to advanced · 3 to 5 days</div></div>${I.chev}</button>`;      // `2026-12-13.4` (Siza) READY PROGRAMS = the first card, above the week
    h += `<div class="gstack">`;      // `2026-12-06.1` the week's dates sit ON the photo (no line above it), so the card starts higher like the other pages
    let pending = false;
    for (let d = 1; d <= 7; d++) {
      const w = dayRec(d), n = w ? w.exercises.length : 0, nx = exCount(w), isToday = d === tIso;
      let stat = '';
      if (isToday && n && !onlyDayOff(w)) { if (ids.has(w.id)) stat = '<span class="status ok">DONE ✓</span>'; else if (sk.has(w.id)) stat = '<span class="status">SKIPPED</span>'; else pending = true; }
      const rp = isToday ? "" : pickPic(picKind(w), d + 3);        // `2026-12-04.21` each day row carries its kind's B&W photo on the right (a different one than the TODAY card when there are several)
      h += `<button class="card dayrow${isToday ? ' today' : ''}${rp ? ' pic' : ''}${!n || onlyDayOff(w) ? ' rest' : ''}" data-day="${d}">${rp ? `<img class="drimg" alt="" src="${rp}" decoding="async">` : ''}<div class="wrow"><span class="wdn">${DAYS[d - 1].toUpperCase()}</span>
        <div class="wdm">${n && onlyDayOff(w) ? `<div class="m">Day off</div><div class="s">Rest and enjoy it</div>` : n ? (dayLabel(w) ? `<div class="m lbl">${esc(dayLabel(w))}</div><div class="s">${esc(workoutTitle(w))} · ${nx} ex</div>` : `<div class="m">${esc(workoutTitle(w))}</div><div class="s">${nx} exercise${nx === 1 ? '' : 's'}</div>`) : '<div class="s">Rest</div>'}</div>${stat}${I.chev}</div></button>`;
    }
    h += '</div>';
    const extras = S.sessions.filter(x => x.date === dayKey(today) && x.extra && x.finishedAt);
    if (extras.length) h += `<div class="gstack" style="margin-top:12px">${extras.map(x => `<div class="card"><div class="wrow"><div><div class="t">${esc(x.name || 'Extra workout')}</div><div class="s">Extra workout</div></div><span class="status ok">DONE ✓</span></div></div>`).join('')}</div>`;
    h += `<div class="btnrow"><button class="ghost" data-act="extra">LOG EXTRA</button>${pending ? '<button class="ghost" data-act="skip">SKIP TODAY</button>' : ''}</div>`;
    if (r) h += `<div class="proglink"><span>Program: <b>${esc(r.name)}</b></span><button class="linkbtn" data-act="rename">Rename</button><button class="linkbtn" data-act="newprogram">New program</button></div>`;
    const archived = S.routines.filter(x => x.status === 'archived').sort((a, b) => (b.archived || '').localeCompare(a.archived || ''));
    if (archived.length) h += `<div class="label">Archived programs</div><div class="group">${archived.map(a =>
      `<button class="row" data-archived="${esc(a.id)}"><span>${esc(a.name)}<br><small style="color:var(--muted);font-size:13px">${fmtDate(a.created)} – ${fmtDate(a.archived)}</small></span>${I.chev}</button>`).join('')}</div>`;
    el.innerHTML = h;
  }
  $('gymWeek').addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.day) return openDay(+t.dataset.day);
    if (t.dataset.archived) return openArchived(t.dataset.archived);
    switch (t.dataset.act) {
      case 'extra': return extraSheet();
      case 'skip': return skipSheet();
      case 'rename': return routineSheet('rename');
      case 'programs': return openPrograms();
      case 'newprogram': {
        const r = activeRoutine();
        ask({ title: 'Start a new program?', text: `“${r.name}” will be archived (read-only). Your history, including “Last time”, is kept.`, ok: 'CONTINUE' }).then(y => { if (y) routineSheet('new'); });
        return;
      }
    }
  });
  // ================= READY PROGRAMS (`2026-12-13.4`, Mission 01 Stage 3; data in programs.js) =================
  // One page: pick the level and the days a week → the whole week shows under it (tap a day = its exercises as picture cards with ▶, sets × reps)
  // → ADD PROGRAM TO MY SCHEDULE. A week that already has exercises is replaced only after "Replace your program?" (no archive, Siza's call);
  // history, "Last time" and photos hang on the exercises and are never touched. Rest days get the built-in Day Off. kg is never filled in.
  const LEVELS = [['beginner', 'Beginner'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced']];
  let progLvl = 'beginner', progDays = 3;
  const progOf = () => PROGRAMS.find(p => p.level === progLvl && p.days === progDays);
  const progTitle = p => `${LEVELS.find(l => l[0] === p.level)[1]} · ${p.days} days`;
  // `2026-12-16.20` (Siza) a shuffled B&W gym photo on top of Ready Programs (a new one each time the page opens, never the two used in the squares)
  const PROG_PICS = ['gym-pull-1', 'gym-pull-2', 'gym-pull-3', 'gym-pull-4', 'gym-pull-5', 'gym-push-2', 'gym-push-3', 'gym-push-4', 'gym-rest-1', 'gym-rest-8'].map(n => 'assets/home-cards/' + n + '.jpg');
  let progPic = '';
  function openPrograms() { const c = PROG_PICS.filter(x => x !== progPic); progPic = c[Math.floor(Math.random() * c.length)]; renderPrograms(); openPage('progPage'); onClose.progPage = () => libStopAll(); }
  function progCard(it) {
    const x = exerciseInfo(it.exerciseId), dose = isCardio(it.exerciseId) ? cardioText(it) : `${it.sets} × ${it.reps}`;
    return `<div class="lcard pv"><div class="lmedia" data-lmedia="${esc(it.exerciseId)}"><span class="lph">${I.bar}</span></div><button class="lplay" type="button" data-lplay="${esc(it.exerciseId)}" aria-label="Play ${esc(x.name)}">${LPLAY}</button><div class="lname">${esc(x.name)}</div><div class="lsets">${esc(dose)}</div></div>`;
  }
  function renderPrograms() {
    libStopAll();
    const p = progOf();
    // `2026-12-16.17` (Siza) two big square cards side by side on top: BUILD MY OWN (empty week) · ADD READY PROGRAM (the level + days picked below)
    let h = pageHero({ pic: progPic, date: '', tag: 'Your week', name: 'Programs', sub: 'Build your own, or pick a ready one' })
      + `<div class="ptwo"><button type="button" class="ptile own" data-act="clearweek" style="--pimg:url('${new URL('assets/home-cards/gym-pull-6.jpg', document.baseURI).href}')"><svg class="pti icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg><b>Build<br>my own</b><small>Empty week</small></button>`
      + `<button type="button" class="ptile add" data-act="addprog" style="--pimg:url('${new URL('assets/home-cards/gym-push-1.jpg', document.baseURI).href}')"><span class="pti">+</span><b>Add ready<br>program</b><small>${esc(progTitle(p))}</small></button></div>`
      + `<div class="label" style="margin-top:22px">Ready program · 1 · Your level</div><div class="chips" style="margin-top:0">${LEVELS.map(([k, l]) => `<button type="button" data-plvl="${k}" aria-pressed="${k === progLvl}">${l}</button>`).join('')}</div>`
      + `<div class="label">2 · Days a week</div><div class="chips" data-days style="margin-top:0">${[3, 4, 5].map(n => `<button type="button" data-pdays="${n}" aria-pressed="${n === progDays}">${n} days</button>`).join('')}</div>`
      + `<div class="card psum"><div class="pcname">${esc(progTitle(p))}</div><div class="s">${esc(p.split)}</div><div class="s">${esc(p.why)}</div><div class="s">${[1, 2, 3, 4, 5, 6, 7].filter(d => p.week[d]).map(d => DAYS[d - 1]).join(' · ')}</div>`
      + `<p class="note" style="margin:10px 0 0">Tap ADD READY PROGRAM on top to put it in your week. You can change any day or exercise afterwards.</p></div>`
      + `<div class="label">3 · Your week</div><div class="gstack">`;
    for (let d = 1; d <= 7; d++) {
      const list = p.week[d];
      if (!list) { h += `<div class="card pday rest"><div class="wrow"><span class="pdn">${DAYS[d - 1].toUpperCase()}</span><span class="s">Day off</span></div></div>`; continue; }
      h += `<div class="card pday" data-pday="${d}"><button type="button" class="wrow pdhead" data-popen="${d}" aria-expanded="false"><span class="pdn">${DAYS[d - 1].toUpperCase()}</span><span class="pdl">${esc(p.labels[d] || '')}</span><span class="s">${list.length} ex</span>${I.chev}</button><div class="pdbody" hidden><div class="lgrid">${list.map(progCard).join('')}</div></div></div>`;
    }
    h += `</div><div style="height:12px"></div>`;      // `2026-12-16.15` (Siza) ADD TO MY SCHEDULE moved up into the program card, right under the level and days
    $('progBody').innerHTML = h;
  }
  // `2026-12-16.14` (Siza: "bammm, clean slate") START WITH AN EMPTY WEEK: all 7 days emptied (names too), the program is called "My program".
  // No archive. History, "Last time", notes and photos hang on the exercises and stay.
  async function clearWeek() {
    if (draft()) return toast('Finish today’s workout first');
    if (!(await ask({ title: 'Start with an empty week?', text: 'All 7 days will be emptied, so you can build your own.\nYour history and “Last time” stay.', ok: 'EMPTY MY WEEK', danger: true }))) return;
    const days = {}, labels = {}; for (let d = 1; d <= 7; d++) { days[d] = []; labels[d] = ''; }
    try {
      await loadDays(days, labels);
      const r = activeRoutine(); if (r && r.name !== 'My program') { await RisenDB.renameRoutine(r.id, 'My program'); r.name = 'My program'; }
    } catch (err) { return toast('Could not empty it: ' + err.message); }
    libStopAll(); closePage('progPage'); clearThumbs(); renderWeek(); renderHome(); toast('Empty week · build your own 💪');
  }
  async function addProgram() {
    const p = progOf(); if (!p) return;
    if (draft()) return toast('Finish today’s workout first');
    const has = [1, 2, 3, 4, 5, 6, 7].some(d => exCount(dayRec(d)) || (dayRec(d) && dayRec(d).exercises.length));
    if (has && !(await ask({ title: 'Replace your program?', text: `Your current week will be replaced by ${progTitle(p)}. Your history and “Last time” stay.`, ok: 'REPLACE' }))) return;
    const days = {}, labels = {};
    for (let d = 1; d <= 7; d++) {
      const list = p.week[d];
      if (list) { days[d] = list.map(it => ({ ...it, kg: 0 })); labels[d] = p.labels[d] || ''; }
      else days[d] = [{ exerciseId: 'lib-fz-day-off', sets: 1, kg: 0, reps: 0 }];
    }
    try {
      await loadDays(days, labels);
      const r = activeRoutine(); if (r && (!has || r.name === 'My program' || PROGRAMS.some(x => progTitle(x) === r.name))) { await RisenDB.renameRoutine(r.id, progTitle(p)); r.name = progTitle(p); }
    } catch (err) { return toast('Could not add it: ' + err.message); }
    libStopAll(); closePage('progPage'); clearThumbs(); renderWeek(); renderHome(); toast(progTitle(p) + ' added');
  }
  $('progBody').addEventListener('click', e => {
    const pl = e.target.closest('[data-lplay]'); if (pl) return libPlay(pl.closest('.lcard'), pl.dataset.lplay);
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.plvl) { progLvl = t.dataset.plvl; return renderPrograms(); }
    if (t.dataset.pdays) { progDays = +t.dataset.pdays; return renderPrograms(); }
    if (t.dataset.popen) {
      const card = t.closest('.pday'), body = card.querySelector('.pdbody'), open = body.hidden;
      if (!open) libStopAll(); body.hidden = !open; t.setAttribute('aria-expanded', String(open)); card.classList.toggle('open', open);
      if (open) body.querySelectorAll('[data-lmedia]').forEach(libFill);
      return;
    }
    if (t.dataset.act === 'addprog') return addProgram();
    if (t.dataset.act === 'clearweek') return clearWeek();
  });

  function routineSheet(mode) {
    const r = activeRoutine();
    openSheet(`<h2>${mode === 'rename' ? 'Rename program' : 'New program'}</h2>
      <p>${mode === 'rename' ? '' : r ? `“${esc(r.name)}” will be archived. You can still look at it, but not change it.` : 'Give it a name, e.g. “Autumn block”.'}</p>
      <input class="field" id="routineName" type="text" maxlength="40" placeholder="Program name" value="${mode === 'rename' ? esc(r.name) : ''}" autocapitalize="words" enterkeyhint="done">
      <button class="primary" data-sheet="routine" data-mode="${mode}">${mode === 'rename' ? 'SAVE' : 'CREATE'}</button><button class="textbtn" data-sheet="cancel">Cancel</button>`);
    setTimeout(() => $('routineName').focus(), 300);
  }

  // ================= LEVEL 2: THE DAY =================
  const thumbs = new Map();            // exerciseId -> object URL, or null when there is no photo
  const thumbKind = new Map();         // exerciseId -> the stored type (a video clip plays in the row, silent and looping)
  const DAYOFF_PH = '<div class="pviewer-ph"><b>Day off</b></div>';       // shown until there is a picture / clip for Day Off
  const thumbHtml = id => thumbs.get(id) ? PhotoSlot.media(thumbs.get(id), thumbKind.get(id)) : I.bar;
  const thumbSig = new Map();          // id -> code of the built-in picture / clip the row shows (`.122`, `ExMedia.sigOf`)
  const thumbBuiltIn = new Set();      // ids whose row shows the BUILT-IN picture / clip (media.js owns that URL: never revoked here)
  function dropThumb(id) { if (thumbs.get(id) && !thumbBuiltIn.has(id)) URL.revokeObjectURL(thumbs.get(id)); thumbs.delete(id); thumbKind.delete(id); thumbBuiltIn.delete(id); thumbSig.delete(id); }
  function clearThumbs() { for (const id of [...thumbs.keys()]) dropThumb(id); }
  async function loadThumbs() {
    const els = [...document.querySelectorAll('#gymPageBody [data-xph]')];
    for (const el of els) { const id = el.dataset.xph; if (thumbs.has(id)) continue; const p = await RisenDB.getPhoto(id);
      if (p) { thumbs.set(id, URL.createObjectURL(p.blob)); thumbKind.set(id, p.type); continue; }
      const b = (await ExMedia.still(id)) || (await ExMedia.get(id));      // no photo of his own: the built-in STILL (.115: light, so the list opens fast), else the built-in picture / clip from assets/exercises/
      thumbs.set(id, b ? b.url : null); if (b) { thumbKind.set(id, b.type); thumbBuiltIn.add(id); thumbSig.set(id, await ExMedia.sigOf(id)); } }
    for (const el of els) { const u = thumbs.get(el.dataset.xph); if (u && !el.querySelector('img,video')) el.innerHTML = thumbHtml(el.dataset.xph); }
    document.querySelectorAll('#gymPageBody .dayoffm').forEach(el => { if (!el.querySelector('img,video')) el.innerHTML = DAYOFF_PH; });
    PhotoSlot.kick($('gymPageBody'));
  }

  // A built-in picture / clip just arrived (or changed): rows still showing the icon, or an older built-in, pick it up
  ExMedia.onChange = async () => {
    // `.122`: only a row whose built-in picture / clip really changed (or has none yet) is redrawn. A playing clip is never restarted by an unrelated download.
    let any = false;
    for (const id of [...thumbs.keys()]) {
      if (thumbs.get(id) && !thumbBuiltIn.has(id)) continue;                         // his own photo: untouched
      if (thumbs.get(id) && (await ExMedia.sigOf(id)) === thumbSig.get(id)) continue; // same built-in as before: keep it playing
      dropThumb(id); any = true;
    }
    libRefresh();                                                                 // the Add exercise grid picks up new stills too
    if (any && !$('gymPage').hidden && curDay != null) { document.querySelectorAll('#gymPageBody [data-xph]').forEach(el => { if (!thumbs.has(el.dataset.xph)) el.innerHTML = I.bar; }); loadThumbs(); }
  };

  function openDay(d) {
    curDay = d; clearThumbs(); $('gymPage').classList.add('editing');
    renderDay(); openPage('gymPage');
    onClose.gymPage = async () => { await flush(); curDay = null; renderWeek(); renderHome(); };
  }
  function renderDay() {
    const d = curDay, w = dayRec(d), list = w ? w.exercises : [], n = list.length, nx = exCount(w);
    const canStart = d === isoDay(new Date()) && n && !onlyDayOff(w) && !doneIds(new Date()).has(w.id) && !skippedIds(new Date()).has(w.id);   // START WORKOUT is the main button then
    $('gymPageTitle').textContent = dayLabel(w) || DAYNAMES[d - 1];          // a named day shows its name; the weekday moves to the count line
    $('gymPageCount').textContent = (dayLabel(w) ? DAYS[d - 1] + ' · ' : '') + (n && onlyDayOff(w) ? 'Day off' : n ? `${nx} exercise${nx === 1 ? '' : 's'}` : 'Rest day');       // the count lives on the day title's line (no big muscle-group heading any more)
    // `2026-12-04.16` A-STYLE DAY HERO (new look, Gym step 1): a B&W photo on the right (by the day's name: PUSH… / PULL…; none yet = no photo), the day name big in italic,
    // the muscle groups, and three facts (exercises · about N min · type). The minutes are an estimate: 2.5 min per strength set + the cardio minutes.
    let hero = '';
    if (n && !onlyDayOff(w)) {
      const lb = dayLabel(w), kind = picKind(w);
      const pic = pickPic(kind, d);
      const mins = Math.round(list.reduce((m, it) => m + (isRestEx(it.exerciseId) ? 0 : isCardio(it.exerciseId) ? (num(it.min) || 0) : 2.5 * (it.sets ?? 3)), 0) / 5) * 5;
      const strength = list.some(it => !isCardio(it.exerciseId) && exerciseInfo(it.exerciseId).muscle !== 'Rest');
      hero = `<div class="dhero${pic ? ' withpic' : ''}">${pic ? `<img class="dhimg" alt="" src="${pic}">` : ''}<div class="dhtxt"><div class="dhname${nameCls(lb || workoutTitle(w))}">${esc(lb || workoutTitle(w)).split(' · ').join('<br>')}</div>${lb ? `<div class="dhgroups">${esc(workoutTitle(w)).split(' · ').join('<br>')}</div>` : ''}</div></div>
        <div class="dhfacts"><div><svg class="icon" viewBox="0 0 24 24"><path d="M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12"/></svg><b>${nx}</b><span>Exercises</span></div>
        <div><svg class="icon" viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/></svg><b>~${mins}</b><span>Minutes</span></div>
        <div><svg class="icon" viewBox="0 0 24 24"><path d="M5 20V10M12 20V4M19 20v-7"/></svg><b>${strength ? 'Strength' : 'Cardio'}</b><span>Type</span></div></div>`;
    }
    // with a workout to start: the two buttons sit side by side (ADD on the left, START, the main glowing one, on the right); otherwise ADD alone, full width
    if (hero) { $('gymPageTitle').textContent = DAYNAMES[d - 1]; $('gymPageCount').textContent = ''; }          // the hero carries the day's name: the top bar keeps the weekday
    let h = hero + (canStart ? `<div class="daybtns"><button class="primary nogl" data-act="addex">+ ADD EXERCISE</button><button class="primary" data-act="startw"><svg class="bi" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5 21 12 6 20.5z"/></svg>START WORKOUT</button></div><button class="textbtn" data-act="skipday" style="margin:-4px 0 10px">Skip today</button>`
      : `<button class="primary" data-act="addex" style="margin:6px 0 14px">+ ADD EXERCISE</button>`);
    if (d === isoDay(new Date()) && n) {              // starting is only possible on today's day
      const today = new Date();
      const sOf = k => S.sessions.find(x => x.date === dayKey(today) && x.workoutId === w.id && (k ? x.skipped : x.finishedAt && !x.skipped));
      if (doneIds(today).has(w.id)) h += `<div class="card" style="margin-bottom:6px"><div class="wrow"><div><div class="t">Workout done</div></div><span class="status ok">DONE ✓</span></div></div><button class="textbtn" data-act="delsess" data-sid="${sOf(0) ? sOf(0).id : ''}" style="margin:0 0 14px">Delete this workout</button>`;
      else if (skippedIds(today).has(w.id)) h += `<div class="card" style="margin-bottom:14px"><div class="wrow"><div><div class="t">Skipped today</div><div class="s">${esc(S.sessions.find(x => x.date === dayKey(today) && x.skipped && x.workoutId === w.id).reason)}</div></div><span class="status">SKIPPED</span></div></div><button class="textbtn" data-act="undoskip" data-sid="${sOf(1) ? sOf(1).id : ''}" style="margin:-8px 0 14px">Undo skip</button>`;
    }
    if (n && onlyDayOff(w)) {                         // Day Off: the day page IS the picture / clip (his own first, else assets/exercises/day-off.*), vertical, nothing to open or fill in; swipe right = back like any day
      const own = !LIBRARY.byId[list[0].exerciseId];      // `2026-12-08.2` his own picture-only item: a small button to change its picture / video
      h += `<div class="dayoff"><div class="dayoffm" data-xph="${esc(list[0].exerciseId)}">${DAYOFF_PH}</div>${own ? `<label class="dayoff-add" aria-label="Change picture or video">${I.plus}<input type="file" accept="image/*,video/mp4,video/quicktime" hidden data-noswipe></label>` : ''}<button class="dayoff-del" data-del="0" aria-label="Delete">${I.trash}</button></div>`;
      $('gymPageBody').innerHTML = h; loadThumbs();
      const inp = own && document.querySelector('#gymPageBody .dayoff-add input');
      if (inp) inp.onchange = async e => {
        const f = e.target.files[0]; if (!f) return;
        try { const r = await PhotoSlot.prepare(f, { video: true, anySize: true }); await RisenDB.setPhoto(list[0].exerciseId, r.blob, r.width, r.height); toast('Picture changed'); }
        catch (err) { toast(err.message || 'Could not read that photo'); }
        dropThumb(list[0].exerciseId); renderDay();
      };
      return;
    }
    h += `<div class="gstack">${list.map((it, i) => {
      const x = exInfo(it.exerciseId);
      return `<div class="card xcard"><button class="xmain" data-open="${i}"><span class="exthumb" data-xph="${esc(it.exerciseId)}">${thumbHtml(it.exerciseId)}</span>
        <div class="xt"><div class="t">${esc(x.name)}${prToday(it.exerciseId) ? ' <span class="prtoday">▲ PR today</span>' : ''}</div><div class="s">${esc(targetText(it))}</div></div></button>
        <div class="tools vtools"><button data-mv="${i}" data-dir="-1" aria-label="Move up" ${i === 0 ? 'disabled' : ''}>${I.up}</button>
        <button data-mv="${i}" data-dir="1" aria-label="Move down" ${i === n - 1 ? 'disabled' : ''}>${I.down}</button>
        <button data-del="${i}" aria-label="Delete">${I.trash}</button></div></div>`;
    }).join('')}</div>`;
    if (n) h += `<div class="daytools">${onlyDayOff(w) ? '' : `<button class="ghost" data-act="name">${dayLabel(w) ? 'RENAME DAY' : 'NAME THIS DAY'}</button>`}<button class="ghost" data-act="copy">COPY TO…</button></div>`;
    $('gymPageBody').innerHTML = h;
    loadThumbs();
  }
  $('gymPageBody').addEventListener('click', async e => {
    const t = e.target.closest('button'); if (!t || curDay == null) return;
    const w = dayRec(curDay);
    if (t.dataset.open != null) return openExercise(+t.dataset.open);
    if (t.dataset.mv != null) {
      const i = +t.dataset.mv, j = i + +t.dataset.dir, a = w.exercises;
      [a[i], a[j]] = [a[j], a[i]]; await persistDay(curDay); return renderDay();
    }
    if (t.dataset.del != null) {
      const i = +t.dataset.del;
      if (!(await ask({ title: 'Delete exercise?', text: `${exInfo(w.exercises[i].exerciseId).name} is deleted from ${DAYNAMES[curDay - 1]}. Its history is kept.`, ok: 'DELETE', danger: true }))) return;
      w.exercises.splice(i, 1); await persistDay(curDay); return renderDay();
    }
    switch (t.dataset.act) {
      case 'addex': return openLibrary(async id => {
        const rec = await ensureDay(curDay); rec.exercises.push(isCardio(id) ? cardioBlank(id) : { exerciseId: id, sets: 3, kg: 0, reps: 10 });
        await persistDay(curDay); renderDay();
      });
      case 'startw': return start(w.id);
      case 'skipday': return skipSheet();
      case 'delsess': case 'undoskip': {                        // `2026-12-06.24` take back a finished workout (with its sets) or a skip
        const sid = t.dataset.sid; if (!sid) return;
        const del = t.dataset.act === 'delsess';
        if (!(await ask(del ? { title: 'Delete this workout?', text: 'Its sets are deleted too, and "Last time" goes back to the workout before. This cannot be undone.', ok: 'DELETE', danger: true }
                              : { title: 'Undo skip?', text: 'Today goes back to a workout to do.', ok: 'UNDO SKIP' }))) return;
        await RisenDB.deleteSession(sid); S.sessions = S.sessions.filter(x => x.id !== sid);
        toast(del ? 'Workout deleted' : 'Skip taken back'); renderDay(curDay); if (typeof renderHome === 'function') renderHome(); return;
      }                       // `2026-12-06.20` SKIP TODAY on today's page too
      case 'copy': return copySheet();
      case 'name': return nameSheet();
    }
  });
  // `2026-12-04.6` NAME A DAY: his own short name for the day ("PUSH A"), shown big on the week list, the day page, Home and the finished workout. Empty = the muscle groups again.
  const DAY_NAMES = ['PUSH A', 'PULL A', 'PUSH B', 'PULL B', 'PUSH', 'PULL', 'LEGS', 'UPPER', 'LOWER', 'FULL BODY'];
  function nameSheet() {
    const w = dayRec(curDay);
    openSheet(`<h2>Name ${DAYNAMES[curDay - 1]}</h2><p>A short name, shown big instead of the muscle groups. Leave it empty to show the muscle groups again.</p>
      <input class="field" id="dayLabel" type="text" maxlength="16" placeholder="e.g. PUSH A" value="${esc(dayLabel(w))}" autocapitalize="characters" enterkeyhint="done">
      <div class="chips">${DAY_NAMES.map(x => `<button type="button" data-dlab="${x}" aria-pressed="${dayLabel(w).toUpperCase() === x}">${x}</button>`).join('')}</div>
      <button class="primary" data-sheet="dayname">SAVE</button><button class="textbtn" data-sheet="cancel">Cancel</button>`);
  }
  $('gymSheetBody').addEventListener('click', e => {
    const b = e.target.closest('[data-dlab]'); if (!b) return;
    $('dayLabel').value = b.dataset.dlab;
    $('gymSheetBody').querySelectorAll('[data-dlab]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  });
  function copySheet() {
    const w = dayRec(curDay), n = w.exercises.length;
    openSheet(`<h2>Copy to…</h2><p>Copy ${DAYNAMES[curDay - 1]} (${esc(workoutTitle(w))}, ${n} exercise${n === 1 ? '' : 's'}) to the days you pick, targets included.</p>
      <div class="chips">${DAYS.map((nm, i) => i + 1 === curDay ? '' : `<button type="button" data-cday="${i + 1}" aria-pressed="false">${nm}</button>`).join('')}</div>
      <button class="primary" data-sheet="docopy">COPY</button><button class="textbtn" data-sheet="cancel">Cancel</button>`);
  }

  // ================= LEVEL 3: THE EXERCISE =================
  function openExercise(i) {
    curEx = i; const it = dayRec(curDay).exercises[i];
    renderExercise(); openPage('exPage');
    onClose.exPage = async () => { await flush(); dropThumb(it.exerciseId); curEx = null; renderDay(); };
  }
  // `2026-12-13.11` (Siza) PROGRESS CHART on every exercise: the last 12 workouts, oldest → newest, one lime line.
  // Strength = the heaviest kg lifted that day (bodyweight exercises with 0 kg: the most reps). Cardio = minutes. The best one is marked,
  // first / last dates sit under the line; tap a point = its date and value. Starts after 2 workouts.
  function progressChart(hs, cardio) {
    const box = $('exChart'); if (!box) return;
    const rows = hs.slice().reverse().map(h => {
      if (cardio) { const v = pos(h.min); return v == null ? null : { d: h.date, v }; }
      const ss = (h.sets || []).filter(s => num(s.reps) > 0); if (!ss.length) return null;
      return { d: h.date, kg: Math.max(...ss.map(s => num(s.kg) || 0)), reps: Math.max(...ss.map(s => num(s.reps) || 0)) };
    }).filter(Boolean).slice(-12);
    if (!cardio) { const kgMode = rows.some(r => r.kg > 0); rows.forEach(r => r.v = kgMode ? r.kg : r.reps); box.dataset.unit = kgMode ? 'kg' : 'reps'; } else box.dataset.unit = 'min';
    const unit = box.dataset.unit, label = cardio ? 'Minutes' : unit === 'kg' ? 'Best kg' : 'Best reps';
    if (rows.length < 2) { box.innerHTML = rows.length ? `<div class="label">Progress · ${label}</div><p class="note" style="margin:0 2px">Your chart starts after your next workout.</p>` : ''; return; }
    const W = 320, H = 132, L = 14, R = 14, T = 26, B = 26, vs = rows.map(r => r.v), lo = Math.min(...vs), hi = Math.max(...vs), span = hi - lo || 1;
    const X = i => L + i * (W - L - R) / (rows.length - 1), Y = v => T + (H - T - B) * (1 - (v - lo) / span);
    const best = vs.lastIndexOf(hi), d = rows.map((r, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(r.v).toFixed(1)}`).join(' ');
    const fd = k => new Date(k + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), fv = v => `${fmtN(v)} ${unit}`;
    const change = vs[vs.length - 1] - vs[0];
    box.innerHTML = `<div class="label">Progress · ${label}<span class="pchg">${change > 0 ? '▲ +' : change < 0 ? '▼ ' : ''}${change ? fmtN(change) + ' ' + unit : 'steady'} since ${fd(rows[0].d)}</span></div>
      <div class="pchart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)} over the last ${rows.length} workouts, from ${esc(fv(vs[0]))} to ${esc(fv(vs[vs.length - 1]))}">
        <line class="pbase" x1="${L}" x2="${W - R}" y1="${H - B + 8}" y2="${H - B + 8}"/>
        <path class="pline" d="${d}"/>
        ${rows.map((r, i) => `<circle class="pdot${i === best ? ' best' : ''}${i === rows.length - 1 ? ' last' : ''}" cx="${X(i).toFixed(1)}" cy="${Y(r.v).toFixed(1)}" r="${i === best || i === rows.length - 1 ? 5 : 4}"/><circle class="phit" data-pi="${i}" cx="${X(i).toFixed(1)}" cy="${Y(r.v).toFixed(1)}" r="16"/>`).join('')}
        <text class="pval" x="${X(best).toFixed(1)}" y="${(Y(hi) - 11).toFixed(1)}" text-anchor="${best === 0 ? 'start' : best === rows.length - 1 ? 'end' : 'middle'}">${esc(fv(hi))}</text>
        <text class="pdate" x="${L}" y="${H - 2}">${esc(fd(rows[0].d))}</text><text class="pdate" x="${W - R}" y="${H - 2}" text-anchor="end">${esc(fd(rows[rows.length - 1].d))}</text>
      </svg><div class="ptip" hidden></div></div>`;
    box.querySelector('svg').addEventListener('click', e => {
      const c = e.target.closest('[data-pi]'), tip = box.querySelector('.ptip'); if (!c) { tip.hidden = true; return; }
      const i = +c.dataset.pi, r = rows[i]; tip.innerHTML = `<b>${esc(fv(r.v))}</b> · ${esc(fd(r.d))}`; tip.hidden = false;
      tip.style.left = Math.min(88, Math.max(12, X(i) / W * 100)) + '%'; tip.style.top = (Y(r.v) / H * 100) + '%';
    });
  }
  // `2026-12-16.3` (Siza: the wheel "not working at all") back to the KEYBOARD: the pills are plain number fields again, same look
  const pillMode = f => ['kg', 'speed', 'incline', 'km'].includes(f) ? 'decimal' : 'numeric';
  const tpill = (f, unit, v, label) => `<div class="vpill" data-tf="${f}"><input class="num" data-t="${f}" type="text" inputmode="${pillMode(f)}" enterkeyhint="done" autocomplete="off" aria-label="${esc(label)}" value="${esc(fmtN(v))}" placeholder="–">${unit ? `<i>${unit}</i>` : ''}</div>`;
  function renderExercise() {
    const it = dayRec(curDay).exercises[curEx], x = exInfo(it.exerciseId);
    $('exTitle').textContent = x.name;
    $('exBody').innerHTML = `<div id="exPhoto"></div>
      ${isCardio(it.exerciseId)
        ? `<div class="label">${cardioFieldsOf(it.exerciseId).map(f => f[1].split(' ')[0].charAt(0) + f[1].split(' ')[0].slice(1).toLowerCase()).join(' · ')}</div>
      <div class="targets tpills" style="margin-top:0">${cardioFieldsOf(it.exerciseId).map(([f, l]) => `<div class="tfield"><span>${l}</span>${tpill(f, '', it[f], `${x.name} ${l}`)}</div>`).join('')}</div>`
        : `<div class="label">Sets · KG · Reps</div>
      <div class="targets tpills" style="margin-top:0">${['sets', 'kg', 'reps'].map(f => `<div class="tfield"><span>${f.toUpperCase()}</span>${tpill(f, f === 'sets' ? '' : f, it[f], `${x.name} target ${f}`)}</div>`).join('')}</div>`}
      <div class="last" id="exLast" style="margin-top:12px"></div><div id="exChart"></div>
      <div class="label">Notes</div><textarea class="field" id="exNotes" rows="2" maxlength="300" placeholder="Seat, machine, settings…">${esc(x.notes || '')}</textarea>
      ${x.custom ? `<div class="label">Muscle group</div><div class="chips" style="margin-top:0" id="exMuscle">${LIBRARY.groups.map(g => `<button type="button" data-xm="${g}" aria-pressed="${x.muscle === g}">${g === 'Rest' ? 'Mine' : g}</button>`).join('')}</div>` : ''}`;
    PhotoSlot.mount($('exPhoto'), it.exerciseId, { editable: true, video: true, anySize: !!exInfo(it.exerciseId).custom, swap: true, builtIn: () => ExMedia.get(it.exerciseId), still: () => ExMedia.still(it.exerciseId) });
    const idx = curEx;
    RisenDB.historyOf(it.exerciseId).then(hs => {
      const cardio = isCardio(it.exerciseId), l = cardio ? cardioLastOf(hs) : hs.find(h => h.sets && h.sets.length), el = $('exLast'); if (!el || curEx !== idx) return;
      progressChart(hs, cardio);
      if (cardio) { el.innerHTML = l ? `Last time: <b>${esc(cardioText(l))}</b>` : 'No history yet'; return; }       // no PR on cardio
      const s = l && topSet(l.sets);
      el.innerHTML = (l ? `Last time: <b>${fmtN(s.kg)} kg × ${fmtN(s.reps)}</b> <span class="nexthint">${esc(nextHint(l.sets, it.reps))}</span>` : 'No history yet') + (prToday(it.exerciseId) ? ' <span class="prtoday">▲ PR today</span>' : '')
        + (l ? ` <button class="textbtn" data-dellog="${esc(l.id)}" data-when="${esc(l.date)}" style="display:inline;padding:0 0 0 8px;font-size:13px">Wrong? Delete</button>` : '');   // `2026-12-06.24`
    });
  }
  $('exBody').addEventListener('input', e => {
    const t = e.target, w = curDay != null && dayRec(curDay); if (!w || curEx == null) return;
    const it = w.exercises[curEx];
    if (t.dataset.t && isCardio(it.exerciseId)) { const v = num(t.value); it[t.dataset.t] = v == null ? null : Math.max(0, v); saveDay(); }         // blank = left empty (null); never below 0, like the steppers
    else if (t.dataset.t) {
      let v = num(t.value) ?? 0;
      if (t.dataset.t === 'sets') v = Math.min(20, Math.max(1, Math.round(v) || 1));     // sets: a whole number from 1 to 20
      it[t.dataset.t] = v; saveDay();
    }
    else if (t.id === 'exNotes') setNote(it.exerciseId, t.value);
  });
  $('exBody').addEventListener('change', e => {      // leaving the sets field: show the number that was kept (e.g. 25 -> 20)
    const t = e.target, w = curDay != null && dayRec(curDay); if (!w || curEx == null || !t.dataset.t) return;
    if (isCardio(w.exercises[curEx].exerciseId)) { t.value = fmtN(w.exercises[curEx][t.dataset.t]); return; }      // a typed negative shows the 0 that was kept
    if (t.dataset.t !== 'sets') return;
    t.value = fmtN(w.exercises[curEx].sets);
  });
  $('exBody').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); e.target.blur(); } });
  $('exBody').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.vpill .num')) { e.preventDefault(); e.target.blur(); } });
  $('exBody').addEventListener('click', async e => {
    const tp = e.target.closest('[data-tf]'); if (tp && !e.target.matches('input')) { tp.querySelector('input').focus(); return; }   // a tap on the pill's edge still opens the keyboard
    const dl = e.target.closest('[data-dellog]');                  // `2026-12-06.24` delete a wrong "Last time" entry
    if (dl) { if (await ask({ title: 'Delete this entry?', text: 'The ' + fmtDate(dl.dataset.when) + ' entry of this exercise is deleted. "Last time" goes back to the one before.', ok: 'DELETE', danger: true })) {
      const gone = await RisenDB.deleteLog(dl.dataset.dellog); if (gone) S.sessions = S.sessions.filter(x => x.id !== gone); toast(gone ? 'Entry deleted (that workout had nothing else)' : 'Entry deleted'); if (curDay != null && curEx != null) openExercise(curEx); } return; }
    const t = e.target.closest('button'); if (!t || !t.dataset.xm) return;
    const id = dayRec(curDay).exercises[curEx].exerciseId, x = S.exercises.find(z => z.id === id); if (!x) return;
    x.muscle = t.dataset.xm; await RisenDB.saveExercise(x); flashSaved();
    $('exMuscle').querySelectorAll('[data-xm]').forEach(b => b.setAttribute('aria-pressed', b === t));
    await persistDay(curDay);                       // the day's title follows the muscle group
  });

  // ================= The workout in progress (logger) =================
  const draft = () => S.settings.activeSession || null;
  // `2026-12-06.16` a failed save is never silent: the app shows a message (app.js 'risen-db' savefail)
  const saveDraft = () => (RisenDB.setSetting('activeSession', S.settings.activeSession || null)
    .catch(e => { console.error(e); try { dispatchEvent(new CustomEvent('risen-db', { detail: 'savefail' })); } catch (x) {} }));
  const saveDraftSoon = debounce(saveDraft, 400);

  function topSet(sets) { return sets.reduce((a, b) => (num(b.kg) ?? 0) > (num(a.kg) ?? 0) || ((num(b.kg) ?? 0) === (num(a.kg) ?? 0) && (num(b.reps) ?? 0) > (num(a.reps) ?? 0)) ? b : a); }
  // Beat last time: a set beats the best set of "Last time" with more kg at the same or more reps, or more reps at the same kg (nothing to beat the first time)
  const beats = (last, s) => { if (!last) return false; const kg = num(s.kg) ?? 0, reps = num(s.reps) ?? 0, lk = num(last.kg) ?? 0, lr = num(last.reps) ?? 0; return (kg > lk && reps >= lr) || (kg === lk && reps > lr); };
  const prToday = exId => S.sessions.some(x => x.date === dayKey(new Date()) && x.finishedAt && (x.prs || []).includes(exId));
  async function newEntry(exerciseId, target, twice) {      // twice = the same machine is in the day two times (warm-up + finish): each keeps its own planned numbers
    if (isCardio(exerciseId)) {                // ONE row (min · speed · incline) in the same shape as a set, so ticking, saving and the finish check work unchanged
      const lc = cardioLastOf(await RisenDB.historyOf(exerciseId)), src = (twice ? target || lc : lc || target) || {};
      return { exerciseId, cardio: true, sets: [{ ...cardioPick(src, v => fmtN(pos(v))), done: false }], last: lc ? cardioPick(lc) : null };
    }
    const last = (await RisenDB.historyOf(exerciseId)).find(h => h.sets && h.sets.length);
    const n = Math.min(20, Math.max(1, Math.round(target && target.sets ? target.sets : (last ? last.sets.length : 3)) || 1));
    const sets = [...Array(n)].map((_, i) => {
      const src = last ? (last.sets[i] || last.sets[last.sets.length - 1]) : (target ? { kg: target.kg, reps: target.reps } : {});
      return { kg: fmtN(src.kg), reps: fmtN(src.reps), done: false };
    });
    return { exerciseId, sets, last: last ? topSet(last.sets) : null, hint: last ? nextHint(last.sets, target && target.reps) : '' };
  }

  async function start(workoutId, { extra = false } = {}) {
    const d = draft();
    if (d) { open(); if (d.workoutId !== workoutId) toast('Finish or discard the workout in progress first'); return; }
    const w = workoutId ? S.workouts.find(x => x.id === workoutId) : null;
    if (w && !(w.exercises || []).length) return toast('Nothing planned for that day');
    const exercises = [];
    for (const t of (w ? w.exercises : [])) if (!isRestEx(t.exerciseId)) exercises.push(await newEntry(t.exerciseId, t, w.exercises.filter(x => x.exerciseId === t.exerciseId).length > 1));
    S.settings.activeSession = { id: RisenDB.uid(), workoutId: w ? w.id : null, routineId: w ? w.routineId : ((activeRoutine() || {}).id || null),
      name: w ? (dayLabel(w) || workoutTitle(w) || w.name || 'Workout') : 'Extra workout', extra, date: dayKey(new Date()), startedAt: new Date().toISOString(), exercises };
    await saveDraft(); open();
  }

  // The cardio row: three labelled fields (each with − / + around the number) and the ✓, one row for the whole exercise
  const cardioRow = (i, j, s, name, id) => { const fs = cardioFieldsOf(id), lastF = fs[fs.length - 1][0]; return `<div class="setrow cardio${s.done ? ' done' : ''}" data-ex="${i}" data-set="${j}">
    ${fs.map(([f, l]) => `<div class="cfield"><span class="cl">${l}</span>${pill(f, '', s[f], `${name} ${l}`)}</div>`).join('')}
    <button class="tick" data-tick aria-label="Confirm ${esc(name)}">${I.check}</button></div>`; };
  // The rows of one strength set, the rows of one exercise, and its "+ Add set / − Remove set" buttons. Kept separate so adding or removing a
  // set redraws only that exercise (the pictures and the scroll position stay as they are).
  const pill = (f, unit, v, label) => `<div class="vpill" data-pf="${f}"><input class="num" data-f="${f}" type="text" inputmode="${pillMode(f)}" enterkeyhint="done" autocomplete="off" aria-label="${esc(label)}" value="${esc(v)}" placeholder="0"><i>${unit}</i></div>`;
  const strengthRow = (e, i, j, s) => {
    const pr = s.done && beats(e.last, s);
    // `2026-12-14.21` clean pills (no − / +); since `2026-12-16.3` the number is typed with the keyboard
    return `<div class="setrow pills${s.done ? ' done' : ''}${pr ? ' pr' : ''}" data-ex="${i}" data-set="${j}"><span class="n">${j + 1}</span>
      ${pill('kg', 'kg', s.kg, `Set ${j + 1} kg`)}${pill('reps', 'reps', s.reps, `Set ${j + 1} reps`)}
      <button class="tick" data-tick aria-label="Confirm set ${j + 1}">${I.check}</button>${pr ? '<span class="prbadge">▲ PR</span>' : ''}</div>`;
  };
  const setsHtml = (e, i) => e.sets.map((s, j) => e.cardio ? cardioRow(i, j, s, exerciseInfo(e.exerciseId).name, e.exerciseId) : strengthRow(e, i, j, s)).join('');
  const setBtnsHtml = (e, i) => e.cardio ? '' : `<div class="setbtns"><button class="dashed addset" data-addset="${i}">+ Add set</button>
    <button class="dashed addset" data-rmset="${i}"${e.sets.length <= 1 ? ' disabled' : ''}>&minus; Delete set</button></div>`;
  // A field that is redrawn away while it still has the focus leaves iPhone's keyboard half open and the page nudged, so the next taps land
  // off target. Let go of it first (the ✓ already does this).
  const leaveField = root => { const a = document.activeElement; if (a && root && root.contains(a) && a.blur) a.blur(); };
  function refreshSets(i) {
    const e = draft().exercises[i], card = $('gymLog').querySelectorAll('.card.ex')[i]; if (!card) return;
    leaveField(card);
    card.querySelector('.sets').innerHTML = setsHtml(e, i);
    const b = card.querySelector('.setbtns'); if (b) b.outerHTML = setBtnsHtml(e, i);
  }
  // `2026-12-06.35` FOLD: when every set of an exercise is ticked its card shrinks to the title + "✓ 3 sets done" (less scrolling); a tap opens it again
  const foldText = e => `<span>✓</span> ${e.cardio ? 'Done' : e.sets.length + ' set' + (e.sets.length === 1 ? '' : 's') + ' done'} <u>open</u>`;
  function refold(row) {
    const card = row && row.closest('.card.ex'), d = draft(); if (!card || !d) return;
    const e = d.exercises[card.dataset.exi]; if (!e) return;
    const fin = e.sets.length && e.sets.every(s => s.done);
    const st = $('lstrip'); if (st) { st.innerHTML = stripHtml(d, focusOf(d)); } paintNav();
    if (card.classList.contains('cur')) {                          // `2026-12-14.20` the exercise on screen: no folding; when it is finished the next unfinished one comes in
      if (fin) { const i = +card.dataset.exi; setTimeout(() => { const dd = draft(); if (!dd || dd.focus !== i || !exDone(dd.exercises[i])) return; const j = nextOpen(dd, i);
        if (j >= 0) setFocus(j, 1); else { const b = $('gymLog').querySelector('.finish'); if (b) b.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }, 900); }
      return;
    }
    if (fin && !card.classList.contains('folded')) setTimeout(() => { card.classList.add('folded'); card.classList.remove('unfold'); }, 450);   // after the ✓ pop
    if (!fin) card.classList.remove('folded', 'unfold');
    const sm = card.querySelector('.exsum'); if (sm) sm.innerHTML = foldText(e);
  }
  // `2026-12-14.20` (Siza's mockup) THE WORKOUT, ONE EXERCISE AT A TIME: the exercise on screen = `d.focus` (saved with the workout); a big clip on top,
  // the sets under it, and a strip at the bottom: ring done/total · name · numbered circles to jump (done ones ✓). Swipe the clip / title left or right =
  // next / previous; after the last set of an exercise is ticked the next unfinished one slides in by itself. All the buttons are the same as before.
  const exDone = e => e.sets.length && e.sets.every(s => s.done);
  function focusOf(d) { const n = d.exercises.length; if (!n) return 0; let f = d.focus;
    if (!(f >= 0 && f < n)) { f = d.exercises.findIndex(e => !exDone(e)); if (f < 0) f = 0; } d.focus = f; return f; }
  function stripHtml(d, f) {
    const n = d.exercises.length, done = d.exercises.filter(exDone).length, C = 125.7, x = exerciseInfo(d.exercises[f].exerciseId);
    return `<div class="lring"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20"/><circle class="on" cx="24" cy="24" r="20" stroke-dasharray="${C}" stroke-dashoffset="${(C * (1 - done / n)).toFixed(1)}"/></svg><span>${f + 1}/${n}</span></div>
      <div class="lname"><b>${esc(x.name)}</b><span>${esc(x.muscle || '')}</span></div>
      <div class="ldots" data-hswipe>${d.exercises.map((e, i) => `<button type="button" class="ldot${i === f ? ' on' : exDone(e) ? ' ok' : ''}" data-go="${i}" aria-label="Exercise ${i + 1}">${i !== f && exDone(e) ? '✓' : i + 1}</button>`).join('')}</div>`;
  }
  function setFocus(i, dir) {
    const d = draft(), el = $('gymLog'); if (!d || !el) return;
    i = Math.max(0, Math.min(d.exercises.length - 1, i)); if (i === d.focus) return;
    leaveField(el); d.focus = i; saveDraftSoon();
    el.querySelectorAll('.card.ex').forEach((c, k) => { c.classList.toggle('cur', k === i); if (k === i) c.classList.remove('folded', 'unfold'); else if (exDone(d.exercises[k])) c.classList.add('folded');
      if (k === i) { c.classList.remove('slin-l', 'slin-r'); void c.offsetWidth; c.classList.add(dir < 0 ? 'slin-r' : 'slin-l'); } });
    const st = $('lstrip'); if (st) { st.innerHTML = stripHtml(d, i); const on = st.querySelector('.ldot.on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' }); }
    paintNav();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  // `2026-12-14.23` (Siza: after the treadmill he pressed FINISH and the whole workout ended) while other exercises are still open, the big button is
  // NEXT: <exercise> → ; FINISH WORKOUT is the big button only when nothing else is left (a small "Finish workout now" stays for ending early)
  function navHtml(d, f) {
    const n = d.exercises.length, open = d.exercises.map((e, i) => i).filter(i => i !== f && !exDone(d.exercises[i]));
    if (!n || !open.length) return `<button class="primary finish" data-act="finish">FINISH WORKOUT</button>`;
    const j = open.find(i => i > f) ?? open[0], x = exerciseInfo(d.exercises[j].exerciseId);
    return `<button class="primary lnext" data-go="${j}">NEXT: ${esc(x.name)} →</button><button class="textbtn finish lfinish" data-act="finish">Finish workout now</button>`;
  }
  const paintNav = () => { const d = draft(), el = $('lnav'); if (d && el) el.innerHTML = navHtml(d, focusOf(d)); };
  const nextOpen = (d, from) => { const n = d.exercises.length; for (let k = 1; k <= n; k++) { const j = (from + k) % n; if (!exDone(d.exercises[j])) return j; } return -1; };
  function renderLog(el, d) {
    leaveField(el);
    const f = focusOf(d);                                                // `2026-12-14.20` ONE exercise on screen at a time (the others stay in the page, hidden)
    el.classList.toggle('flog', d.exercises.length > 0);
    let h = `<div class="subline"><span class="meta sname">${esc(d.name)}</span><span class="meta elapsed" id="elapsed">${fmtClock(Date.now() - new Date(d.startedAt))}</span></div><div class="gstack">`;
    d.exercises.forEach((e, i) => {
      const x = exerciseInfo(e.exerciseId);
      const fin = e.sets.length && e.sets.every(s => s.done);            // `2026-12-06.35` a finished exercise folds to its title line (not the one on screen)
      h += `<div class="card ex${fin && i !== f ? ' folded' : ''}${i === f ? ' cur' : ''}" data-exi="${i}" data-noswipe><button class="exsum" data-unfold="${i}">${foldText(e)}</button><div class="exhead"><div><h3>${esc(x.name)}</h3>${x.notes ? `<div class="notes">${esc(x.notes)}</div>` : ''}</div>
        <div class="tools"><button data-rmex="${i}" aria-label="Delete from this workout">${I.trash}</button></div></div>
        <div class="last">${e.last ? `Last time: <b>${e.cardio ? esc(cardioText(e.last)) : fmtN(e.last.kg) + ' kg × ' + fmtN(e.last.reps)}</b>` : 'First time'}${e.hint ? ` <span class="nexthint">${esc(e.hint)}</span>` : ''}</div>
        <div data-photo="${esc(e.exerciseId)}"></div>
        <div class="sets">${setsHtml(e, i)}</div>${setBtnsHtml(e, i)}</div>`;
    });
    h += `</div>${d.exercises.length ? `<div class="lstrip" id="lstrip">${stripHtml(d, f)}</div>` : ''}<div class="gstack lmore"><button class="dashed" data-act="addex">+ Add exercise</button></div>
      <div id="lnav">${navHtml(d, f)}</div>
      <button class="quiet" data-act="discard">Discard workout</button>`;
    el.innerHTML = h;
    el.querySelectorAll('[data-photo]').forEach(p => PhotoSlot.mount(p, p.dataset.photo, { editable: true, video: true, builtIn: () => ExMedia.get(p.dataset.photo), still: () => ExMedia.still(p.dataset.photo) }));
  }
  { let sx = 0, sy = 0, on = false;                                // `2026-12-14.20` swipe the exercise left = next, right = previous (not on a field or a button)
    $('gymLog').addEventListener('touchstart', e => { const c = e.target.closest('.card.ex.cur'); on = !!c && !e.target.closest('input,.sbtn,.tick,label,.ldots,.tools'); if (on) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; } }, { passive: true });
    $('gymLog').addEventListener('touchend', e => { if (!on) return; on = false; const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy, d = draft();
      if (d && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) setFocus(d.focus + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1); }, { passive: true }); }
  setInterval(() => { const e = $('elapsed'), d = draft(); if (e && d) e.textContent = fmtClock(Date.now() - new Date(d.startedAt)); }, 1000);

  $('gymLog').addEventListener('input', e => {
    const inp = e.target.closest('.num'); if (!inp) return;
    const row = inp.closest('.setrow'), d = draft();
    d.exercises[row.dataset.ex].sets[row.dataset.set][inp.dataset.f] = inp.value; saveDraftSoon(); syncPr(row);
    const ent = d.exercises[row.dataset.ex], f = inp.dataset.f;      // `2026-12-06.19` first time on an exercise: set 1 fills the empty, unticked sets below
    if (+row.dataset.set === 0 && !ent.last && (f === 'kg' || f === 'reps')) ent.sets.forEach((s, i) => {
      if (!i || s.done || (s[f] !== '' && s[f] != null && +s[f] !== 0 && !(s.filled && s.filled[f]))) return;
      s[f] = inp.value; (s.filled = s.filled || {})[f] = 1; const o = $('gymLog').querySelector(`.setrow[data-ex="${row.dataset.ex}"][data-set="${i}"] .num[data-f="${f}"]`); if (o) o.value = inp.value;
    });
  });
  $('gymLog').addEventListener('keydown', e => {
    if (e.key !== 'Enter' || !e.target.matches('.num')) return;
    e.preventDefault(); const row = e.target.closest('.setrow');
    const f = e.target.dataset.f, d = draft(), ent = d && d.exercises[row.dataset.ex], ks = ent && ent.cardio ? cardioFieldsOf(ent.exerciseId).map(x => x[0]) : ['kg', 'reps'], next = ks[ks.indexOf(f) + 1];
    const nx = next && row.querySelector(`.num[data-f="${next}"]`); if (nx) nx.focus(); else e.target.blur();
  });
  // The lime ▲ PR badge on a ticked set that beats last time (it follows the numbers and the tick); it pops when it appears
  function syncPr(row) {
    const d = draft(); if (!d) return; const e = d.exercises[row.dataset.ex], s = e && e.sets[row.dataset.set]; if (!s) return;
    const pr = !!s.done && !e.cardio && beats(e.last, s), badge = row.querySelector('.prbadge');       // no PR on cardio
    row.classList.toggle('pr', pr);
    if (pr && !badge) { const b = document.createElement('span'); b.className = 'prbadge'; b.textContent = '▲ PR'; row.appendChild(b); Motion.pop(b); }
    else if (!pr && badge) badge.remove();
  }
  // Big − / + on kg (±2.5) and reps (±1), never below 0. A tap steps once; holding repeats. Typing in the number still works.
  const STEP = { kg: 2.5, reps: 1, ...Object.fromEntries(CARDIO_KEYS.map(k => [k, CARDIO_ALL[k][2]])) };
  function stepSet(btn) {
    const d = draft(), row = btn.closest('.setrow'); if (!d || !row) return;
    const s = d.exercises[row.dataset.ex].sets[row.dataset.set], f = btn.dataset.f;
    s[f] = fmtN(Math.max(0, Math.round(((num(s[f]) ?? 0) + (btn.dataset.step === '+' ? 1 : -1) * STEP[f]) * 100) / 100));
    row.querySelector(`.num[data-f="${f}"]`).value = s[f]; saveDraftSoon(); syncPr(row);
  }
  { let t1 = null, t2 = null, held = false;
    const stop = () => { clearTimeout(t1); clearInterval(t2); t1 = t2 = null; };
    $('gymLog').addEventListener('pointerdown', e => {
      const b = e.target.closest('.sbtn'); if (!b) return; held = false; stop();
      t1 = setTimeout(() => { held = true; stepSet(b); t2 = setInterval(() => stepSet(b), 130); }, 450);      // a scroll that starts on the button cancels this before it fires
    });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) $('gymLog').addEventListener(ev, e => { if (ev === 'pointerleave' && !e.target.closest('.sbtn')) return; stop(); });
    $('gymLog').addEventListener('click', e => {
      const b = e.target.closest('.sbtn'); if (!b) return;
      if (held) { held = false; return; }                                                                  // the press was a hold: it already stepped
      stepSet(b);
    });
    $('gymLog').addEventListener('contextmenu', e => { if (e.target.closest('.sbtn')) e.preventDefault(); });
  }
  $('gymLog').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.vpill .num')) { e.preventDefault(); e.target.blur(); } });
  // a tap on a filled box selects its number, so what you type REPLACES it ("10" never becomes "1010")
  const selAll = e => { const t = e.target; if (t.matches && t.matches('.vpill .num')) setTimeout(() => { try { t.setSelectionRange(0, t.value.length); } catch (er) {} }, 0); };
  $('gymLog').addEventListener('focusin', selAll); $('exBody').addEventListener('focusin', selAll);
  $('gymLog').addEventListener('click', async e => {
    const vp = e.target.closest('.vpill'); if (vp) { if (!e.target.matches('input')) vp.querySelector('input').focus(); return; }   // a tap on the pill's edge still opens the keyboard
    const go = e.target.closest('[data-go]');                    // `2026-12-14.20` jump to an exercise from the bottom strip
    if (go) { const d0 = draft(); setFocus(+go.dataset.go, +go.dataset.go < (d0 ? d0.focus : 0) ? -1 : 1); return; }
    const uf = e.target.closest('[data-unfold]');               // `2026-12-06.35` open / close a folded (finished) exercise
    if (uf) { const c = uf.closest('.card.ex'); if (c) c.classList.toggle('unfold'); return; }
    const t = e.target.closest('button'); if (!t || t.classList.contains('sbtn')) return;
    const d = draft();
    if (t.hasAttribute('data-tick')) {
      const row = t.closest('.setrow'), ent = d.exercises[row.dataset.ex], s = ent.sets[row.dataset.set];
      if (!s.done && ent.cardio) {             // cardio: minutes are needed, the other numbers may stay empty; no rest timer
        if (!(num(s.min) > 0)) { row.querySelector('.num[data-f="min"]').focus(); toast('Enter the minutes first'); return; }
        s.done = true; document.activeElement.blur();
      } else if (!s.done) {
        if (!(num(s.reps) > 0)) { row.querySelector('[data-f="reps"]').focus(); toast('Enter the reps first'); return; }
        if (num(s.kg) == null) { s.kg = '0'; row.querySelector('[data-f="kg"]').value = '0'; }
        s.done = true; document.activeElement.blur(); Rest.start();
      } else s.done = false;
      if (s.done) d.lastAt = new Date().toISOString();         // `2026-12-06.29` the time of the last TICK (overnight check), not of any edit
      setTimeout(() => refold(row), 0);
      row.classList.toggle('done', s.done); if (s.done) Motion.pop(row.querySelector('.tick'), row); syncPr(row); saveDraft();
      if (s.done) { const nx = [...$('gymLog').querySelectorAll('.setrow:not(.done)')].find(r => r.compareDocumentPosition(row) & Node.DOCUMENT_POSITION_PRECEDING);   // `2026-12-06.20` next set, clear of the rest bar
        if (nx) setTimeout(() => { const v = $('view-gym'), r = nx.getBoundingClientRect(); v.scrollBy({ top: r.top - innerHeight * 0.4, behavior: 'smooth' }); }, 250); }
      return;
    }
    if (t.dataset.addset != null) {
      const i = +t.dataset.addset, sets = d.exercises[i].sets, p = sets[sets.length - 1] || { kg: '', reps: '' };
      sets.push({ kg: p.kg, reps: p.reps, done: false }); saveDraft(); refreshSets(i); return;
    }
    if (t.dataset.rmset != null) {        // takes the LAST set of this exercise out of this workout (the plan doesn't change); one set always stays
      const i = +t.dataset.rmset, ent = d.exercises[i], n = ent.sets.length; if (n <= 1) return;
      if (ent.sets[n - 1].done && !(await ask({ title: `Delete set ${n}?`, text: "It is already ticked, so it won't be saved.", ok: 'DELETE', danger: true }))) return;
      if (ent.sets.length > 1) { ent.sets.pop(); saveDraft(); refreshSets(i); }
      return;
    }
    if (t.dataset.rmex != null) {
      if (!(await ask({ title: 'Delete from this workout?', text: `${exerciseInfo(d.exercises[t.dataset.rmex].exerciseId).name} is taken out of this workout only. Your program doesn't change.`, ok: 'DELETE', danger: true }))) return;
      d.exercises.splice(t.dataset.rmex, 1); if (d.focus >= d.exercises.length) d.focus = d.exercises.length - 1; saveDraft(); renderGym(); return;
    }
    switch (t.dataset.act) {
      case 'addex': return openLibrary(async id => { const dd = draft(); dd.exercises.push(await newEntry(id, null)); dd.focus = dd.exercises.length - 1; await saveDraft(); renderGym(); });
      case 'finish': return finish();
      case 'discard':
        if (!(await ask({ title: 'Discard this workout?', text: 'Nothing will be saved.', ok: 'DISCARD', danger: true }))) return;
        S.settings.activeSession = null; await saveDraft(); Rest.stop(); renderGym(); renderHome(); return;
    }
  });

  let finishing = false;                                     // `2026-12-06.18` a second tap while saving does nothing
  async function finish() { if (finishing) return; finishing = true; try { await finishNow(); } finally { finishing = false; } }
  async function finishNow() {
    const d = draft();
    const all = d.exercises.flatMap(e => e.sets), doneN = all.filter(s => s.done).length;
    if (!doneN) { if (await ask({ title: 'Nothing to save', text: 'No sets are ticked. Discard this workout?', ok: 'DISCARD', danger: true, cancel: 'Keep going' })) { S.settings.activeSession = null; await saveDraft(); Rest.stop(); renderGym(); } return; }
    if (doneN < all.length && !(await ask({ title: 'Finish anyway?', text: "Unchecked sets won't be saved.", ok: 'FINISH' }))) return;
    // `2026-12-06.18` a typo like 800 kg would become "Last time" for good: ask first
    const big = all.filter(s => s.done && ((num(s.kg) || 0) > 500 || (num(s.reps) || 0) > 100));
    if (big.length && !(await ask({ title: 'Check your numbers', text: big.map(s => fmtN(s.kg) + ' kg × ' + fmtN(s.reps)).join(', ') + ' looks too big. Save anyway?', ok: 'SAVE ANYWAY', cancel: 'Fix it' }))) return;
    // `2026-12-06.18` left open for hours (overnight): end it at the last ticked set, not now
    let endAt = null;
    if (d.lastAt && Date.now() - new Date(d.lastAt) > 3 * 3600e3) {
      const t = new Date(d.lastAt), when = t.toLocaleDateString('en-GB', { weekday: 'short' }) + ' ' + t.toTimeString().slice(0, 5);
      if (!(await ask({ title: 'Workout left open', text: 'Your last set was ' + when + '. It will be saved as ending then.', ok: 'SAVE' }))) return;
      endAt = d.lastAt;
    }
    const entries = d.exercises.map(e => e.cardio
      ? (e.sets[0] && e.sets[0].done ? { exerciseId: e.exerciseId, sets: [], ...cardioPick(e.sets[0], pos) } : null)
      : { exerciseId: e.exerciseId, sets: e.sets.filter(s => s.done).map(s => ({ kg: num(s.kg) ?? 0, reps: num(s.reps) ?? 0 })) })
      .filter(e => e && (e.sets.length || e.min != null));
    const prs = d.exercises.filter(e => !e.cardio && e.sets.some(s => s.done && beats(e.last, s))).map(e => e.exerciseId);       // exercises where a ticked set beat last time
    let ses;
    try { ses = await RisenDB.logSession({ date: d.date, workoutId: d.workoutId, routineId: d.routineId, name: d.name, extra: d.extra, startedAt: d.startedAt, finishedAt: endAt, entries, prs }); }
    catch (err) { toast('Could not save the workout. Nothing is lost: tap FINISH WORKOUT again.'); return; }
    S.settings.activeSession = null; Rest.stop();          // `2026-12-06.12` logSession already cleared it in the same save
    await load(); renderHome(); renderGym();
    openSheet(`<h2>Workout done</h2><p>${esc(d.name)}</p>
      <div class="stats"><div><b>${entries.length}</b><span>Exercises</span></div><div><b>${doneN}</b><span>Sets</span></div>
      <div><b>${fmtDur(new Date(ses.finishedAt) - new Date(d.startedAt))}</b><span>Time</span></div></div>
      <button class="primary" data-sheet="home">BACK TO HOME</button>`, { dismiss: false });
  }

  function skipSheet() {
    openSheet(`<h2>Skip today?</h2><p>Pick a reason.</p>
      <div class="chips">${['Sick', 'Travel', 'Family', 'Rest needed'].map(c => `<button type="button" aria-pressed="false" data-chip="${c}">${c}</button>`).join('')}</div>
      <input class="field" id="skipNote" type="text" maxlength="80" placeholder="Other reason (optional)" enterkeyhint="done">
      <button class="primary" data-sheet="doskip">SKIP DAY</button><button class="textbtn" data-sheet="cancel">Cancel</button>`);
  }
  function extraSheet() {
    const r = activeRoutine(), ws = r ? S.workouts.filter(w => w.routineId === r.id && (w.days || []).length === 1 && (w.exercises || []).length).sort((a, b) => a.days[0] - b.days[0]) : [];
    openSheet(`<h2>Log extra workout</h2><p>An unplanned workout. It's saved to your history.</p>
      <div class="list">${ws.map(w => `<button data-extra="${esc(w.id)}">${DAYS[w.days[0] - 1]} · ${esc(workoutTitle(w))}</button>`).join('')}<button data-extra="">Blank workout (add exercises as you go)</button></div>
      <button class="textbtn" data-sheet="cancel">Cancel</button>`);
  }

  let sheetBusy = false;                                     // `2026-12-06.18` double taps on CREATE / COPY / SKIP DAY save once
  $('gymSheetBody').addEventListener('click', async e => {
    if (sheetBusy) return; sheetBusy = true;
    try { await sheetClick(e); } finally { sheetBusy = false; }
  });
  async function sheetClick(e) {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.chip) { const on = t.getAttribute('aria-pressed') !== 'true'; $('gymSheetBody').querySelectorAll('[data-chip]').forEach(c => c.setAttribute('aria-pressed', 'false')); t.setAttribute('aria-pressed', on); return; }
    if (t.dataset.mchip) { const on = t.getAttribute('aria-pressed') !== 'true'; $('gymSheetBody').querySelectorAll('[data-mchip]').forEach(c => c.setAttribute('aria-pressed', 'false')); t.setAttribute('aria-pressed', on); return; }
    if (t.dataset.cday) { t.setAttribute('aria-pressed', t.getAttribute('aria-pressed') !== 'true'); return; }
    if (t.dataset.extra != null) { closeSheet(); return start(t.dataset.extra || null, { extra: true }); }
    switch (t.dataset.sheet) {
      case 'cancel': return closeSheet();
      case 'home': closeSheet(); renderHome(); return show('home');
      case 'doskip': {
        const chip = $('gymSheetBody').querySelector('[data-chip][aria-pressed="true"]'), note = $('skipNote').value.trim();
        const reason = [chip && chip.dataset.chip, note].filter(Boolean).join(': ');
        if (!reason) return toast('Pick a reason or type one');
        const today = new Date(), ids = doneIds(today), sk = skippedIds(today);
        await RisenDB.skipWorkouts({ date: dayKey(today), workoutIds: plannedOn(today).filter(w => !ids.has(w.id) && !sk.has(w.id)).map(w => w.id), routineId: activeRoutine().id, reason });
        closeSheet(); await load(); renderGym(); renderHome(); return toast('Day skipped');
      }
      case 'routine': {
        const name = $('routineName').value.trim(); if (!name) return $('routineName').focus();
        if (t.dataset.mode === 'rename') await RisenDB.renameRoutine(activeRoutine().id, name); else await RisenDB.createRoutine(name);
        closeSheet(); await load(); renderWeek(); renderHome(); return;
      }
      case 'dayname': {
        const w = dayRec(curDay); if (!w) return closeSheet();
        const v = $('dayLabel').value.trim().toUpperCase().slice(0, 16);
        if (v) w.label = v; else delete w.label;
        await persistDay(curDay); closeSheet(); renderDay(); renderWeek(); if (typeof renderHome === 'function') renderHome();
        return toast(v ? 'Named ' + v : 'Name removed');
      }
      case 'docopy': {
        const days = [...$('gymSheetBody').querySelectorAll('[data-cday][aria-pressed="true"]')].map(b => +b.dataset.cday);
        if (!days.length) return toast('Pick a day');
        const filled = days.filter(d => (dayRec(d) || { exercises: [] }).exercises.length);
        if (filled.length && !(await ask({ title: 'Replace exercises?', text: `The exercises on ${filled.map(d => DAYNAMES[d - 1]).join(', ')} will be replaced.`, ok: 'REPLACE', danger: true }))) return;
        const src = dayRec(curDay), copy = JSON.parse(JSON.stringify(src.exercises));
        for (const d of days) { const w = await ensureDay(d); w.exercises = JSON.parse(JSON.stringify(copy)); if (src.label) w.label = src.label; else delete w.label; await persistDay(d); }      // `2026-12-06.13` the name travels with the exercises
        closeSheet(); renderDay(); return toast('Copied to ' + days.map(d => DAYS[d - 1]).join(', '));
      }
      case 'custom': {
        const name = $('cxName').value.trim(); if (!name) return $('cxName').focus();
        const m = $('gymSheetBody').querySelector('[data-mchip][aria-pressed="true"]'), f = $('cxFile').files[0];
        let r = null; if (f) { try { r = await PhotoSlot.prepare(f, { video: true, anySize: true }); } catch (err) { return toast(err.message || 'Could not read that photo'); } }
        // `2026-12-08.2` a photo / video and no group = "Mine" (group Rest; was "Picture only" until .6; its picture stays out of the backup, db.js): no sets or reps, the day shows it big like Day Off
        const ex = await RisenDB.saveExercise({ name, muscle: m ? m.dataset.mchip : (r ? 'Rest' : 'Custom'), notes: $('cxNotes').value.trim(), custom: true });
        if (r) await RisenDB.setPhoto(ex.id, r.blob, r.width, r.height);
        S.exercises.push(ex); closeSheet(); return pick(ex.id);
      }
    }
  }

  // ================= Rest timer =================
  // The "pong" when the rest time is over: a soft bell made with the phone's own audio (no sound file, so it works offline).
  // iPhone only lets a page make sound after a tap, so the audio is switched on by the tap that starts or changes the timer (the ✓, ±15).
  // It follows the ringer switch like any web page sound (silent mode = no pong) and does not interrupt music.
  const Pong = (() => {
    let ctx = null;
    function prime() { try { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ctx = ctx || new AC(); if (ctx.state !== 'running') ctx.resume(); } catch (e) { /* no sound, the lime flash still shows */ } }
    function play() {
      try {
        if (!ctx) return; if (ctx.state !== 'running') ctx.resume();
        const t = ctx.currentTime, out = ctx.createGain(); out.gain.value = 0.9; out.connect(ctx.destination);
        for (const [freq, vol, len] of [[784, .5, 1.1], [1568, .16, .55], [392, .22, 1.3]]) {          // the note, an overtone above and one below
          const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = freq;
          g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
          o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .05);
        }
      } catch (e) { /* no sound */ }
    }
    return { prime, play };
  })();
  const Rest = (() => {
    let end = 0, iv = null, hideT = null, total = 1;
    const bar = $('restbar'), segs = [...$('restSegs').children];
    function blocks(left) {                                       // `2026-12-28.4` (Siza's picture) ten lime blocks that go out one by one; the last lit one fades
      const part = Math.max(0, left) / total, n = part * segs.length;
      $('restSegs').dataset.c = part > .5 ? '' : part > .2 ? 'orange' : 'red';      // lime, then orange for the second half, red for the last fifth (Siza)
      segs.forEach((s, i) => { s.style.setProperty('--o', Math.min(1, Math.max(0, n - i)).toFixed(2)); });
    }
    function paint() {
      const left = end - Date.now();
      blocks(left);
      if (left > 0) { bar.classList.remove('zero'); $('restCd').textContent = fmtClock(left + 999); return; }
      $('restCd').textContent = '+' + fmtClock(-left);                // `2026-12-06.19` stays on screen and counts the extra rest
      if (-left > 600000) return stop();
      if (!bar.classList.contains('zero')) {
        bar.classList.add('zero');
        if (Date.now() - end < 3000) Pong.play();                   // only the moment it ends: coming back to a timer that ran out long ago stays quiet
      }
    }
    function run() { clearTimeout(hideT); bar.classList.add('show'); app.classList.add('resting'); if (!iv) iv = setInterval(paint, 250); paint(); }
    function start() { Pong.prime(); total = (S.settings.restSec || 90) * 1000; end = Date.now() + total; bar.classList.remove('zero'); run(); }
    function adjust(sec) { Pong.prime(); end = Math.max(Date.now(), end) + sec * 1000; total = Math.max(total, end - Date.now()); if (sec > 0) bar.classList.remove('zero'); run(); }
    function stop() { clearInterval(iv); iv = null; clearTimeout(hideT); bar.classList.remove('show', 'zero'); app.classList.remove('resting'); }
    bar.onclick = e => { const b = e.target.closest('[data-rest]'); if (!b) return; b.dataset.rest === 'skip' ? stop() : adjust(+b.dataset.rest); };
    return { start, stop };
  })();

  // ================= Archived program (read-only) =================
  function openArchived(id) {
    const r = S.routines.find(x => x.id === id);
    const ws = S.workouts.filter(w => w.routineId === id && (w.exercises || []).length).sort((a, b) => ((a.days || [9])[0]) - ((b.days || [9])[0]) || (a.order || 0) - (b.order || 0));
    let h = `<p class="note" style="margin:0 2px 16px">${fmtDate(r.created)} – ${fmtDate(r.archived)} · Archived, read-only</p><div class="gstack">`;
    for (const w of ws) h += `<div class="card ro"><div class="t" style="font-family:Oswald,sans-serif;font-weight:700;font-size:21px;text-transform:uppercase">${esc(workoutTitle(w))}</div>
      <div class="sub" style="margin-top:4px">${daysText(w.days)}</div>
      <div class="sub" style="margin-top:10px;color:var(--text);line-height:1.6">${w.exercises.map(it => `${esc(exInfo(it.exerciseId).name)} <span style="color:var(--muted)">${isCardio(it.exerciseId) ? esc(cardioText(it) || 'No target yet') : `${it.sets ?? 3} × ${fmtN(it.reps ?? 10)} @ ${fmtN(it.kg ?? 0)} kg`}</span>`).join('<br>')}</div></div>`;
    if (!ws.length) h += '<div class="card"><div class="sub">No exercises in this program.</div></div>';
    $('gymPageBody').innerHTML = h + '</div>';
    curDay = null; onClose.gymPage = null; $('gymPage').classList.remove('editing'); $('gymPageTitle').textContent = r.name; $('gymPageCount').textContent = ''; openPage('gymPage');
  }

  // ================= Exercise library =================
  let onPick = null;
  function openLibrary(cb) { onPick = cb; $('libSearch').value = ''; renderLibrary(); openPage('libPage'); onClose.libPage = libClosed; }
  function pick(id) { const cb = onPick; onPick = null; libClosed(); closePage('libPage'); if (cb) cb(id); }
  // `2026-12-13.2` (Mission 01, Stage 2) THE LIBRARY IS A 2-COLUMN CARD GRID: each card = the exercise's STILL (his own photo first), a small ▶ that plays
  // its clip INSIDE the card only when pressed (one at a time, never autoplay), and the name under it (2 lines max, every card the same size).
  // Tapping the card adds the exercise (lime ✓ ADDED, then back). The built-in list has NO delete any more (the `2026-12-08.3` swipe bin is gone);
  // an exercise hidden back then stays hidden. Removing from a day = the 🗑 on the day page (only that day).
  const LPLAY = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5 18.5 12 8 18.5z" fill="currentColor" stroke="none"/></svg>';
  const LSTOP = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor" stroke="none"/></svg>';
  const LTICK = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
  const libOwn = new Map();                 // exerciseId -> object URL of his OWN photo / clip (made here, freed when the page closes)
  let libSeen = null, libBusy = false;
  function libCard(x) {
    const custom = !!x.custom, play = custom ? '' : `<button class="lplay" type="button" data-lplay="${esc(x.id)}" aria-label="Play ${esc(x.name)}">${LPLAY}</button>`;
    return `<div class="lcard" data-pick="${esc(x.id)}" role="button" tabindex="0" aria-label="Add ${esc(x.name)}"><div class="lmedia" data-lmedia="${esc(x.id)}"><span class="lph">${I.bar}</span></div>${play}<div class="lname">${esc(x.name)}</div><span class="ladded" aria-hidden="true">${LTICK}<b>ADDED</b></span></div>`;
  }
  async function libFill(el) {              // the picture of one card: his own photo (not a clip: nothing moves in the grid), else the built-in still, else the placeholder
    const id = el.dataset.lmedia; if (el.dataset.done) return; el.dataset.done = '1';
    try {
      let url = null;
      const own = await RisenDB.getPhoto(id);
      if (own && !/^video\//.test(own.type || '')) { if (!libOwn.has(id)) libOwn.set(id, URL.createObjectURL(own.blob)); url = libOwn.get(id); }
      if (!url) { const b = await ExMedia.still(id); if (b && !/^video\//.test(b.type || '')) url = b.url; }
      if (!url) { const b = await ExMedia.get(id); if (b && !/^video\//.test(b.type || '')) url = b.url; }
      if (url && !el.querySelector('video')) el.innerHTML = `<img src="${url}" alt="" decoding="async">`;
    } catch (e) { /* the placeholder stays */ }
  }
  function libStopAll(except) {
    document.querySelectorAll('.lcard.playing').forEach(c => { if (c === except) return; c.classList.remove('playing');
      const m = c.querySelector('.lmedia'), v = m.querySelector('video'); if (v) { v.pause(); v.remove(); } const im = m.querySelector('img'); if (im) im.hidden = false;
      const b = c.querySelector('.lplay'); if (b) { b.innerHTML = LPLAY; b.setAttribute('aria-label', 'Play ' + c.querySelector('.lname').textContent); } });
  }
  async function libPlay(card, id) {
    if (card.classList.contains('playing')) return libStopAll();
    libStopAll(card);
    const b = await ExMedia.get(id), btn = card.querySelector('.lplay');
    if (!b || !/^video\//.test(b.type || '')) return toast('No video for this exercise yet');
    const m = card.querySelector('.lmedia'), im = m.querySelector('img'); const ph = m.querySelector('.lph'); if (ph) ph.remove();
    m.insertAdjacentHTML('beforeend', `<video src="${b.url}" muted playsinline loop autoplay preload="auto"></video>`);
    const v = m.querySelector('video'); v.muted = true; if (im) { v.hidden = true; v.addEventListener('playing', () => { v.hidden = false; im.hidden = true;
      }, { once: true });
      }      // `2026-12-20.2` the still stays until the clip really plays (Low Power Mode: never an empty box) try { await v.play(); } catch (e) { /* iPhone may wait for the next tap */ }
    card.classList.add('playing'); btn.innerHTML = LSTOP; btn.setAttribute('aria-label', 'Stop');
  }
  function renderLibrary() {
    const q = $('libSearch').value.trim().toLowerCase();
    const hid = new Set(S.exercises.filter(x => x.hidden).map(x => x.id));          // hidden with the old swipe bin (`2026-12-08.3`): they stay hidden
    const custom = S.exercises.filter(x => x.custom && !x.hidden).sort((a, b) => a.name.localeCompare(b.name));
    const groups = [['My exercises', custom], ...LIBRARY.groups.map(g => [g, LIBRARY.list.filter(x => x.muscle === g && !hid.has(x.id))])];
    let h = `<button class="dashed lcustom" data-act="custom">${I.plus}<span>Custom exercise</span></button>`;
    for (const [g, items] of groups) {
      const list = items.filter(x => !q || x.name.toLowerCase().includes(q) || g.toLowerCase().includes(q));
      if (!list.length) continue;
      h += `<div class="label">${esc(g)}</div><div class="lgrid">${list.map(libCard).join('')}</div>`;
    }
    if (q && !h.includes('data-pick')) h += `<p class="note" style="text-align:center;margin-top:24px">No match. Add it as a custom exercise.</p>`;
    $('libBody').innerHTML = h;
    if (libSeen) libSeen.disconnect();
    const els = [...$('libBody').querySelectorAll('[data-lmedia]')];
    if ('IntersectionObserver' in window) { libSeen = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { libSeen.unobserve(en.target); libFill(en.target); } }), { root: $('libPage'), rootMargin: '400px 0px' }); els.forEach(el => libSeen.observe(el)); }
    else els.forEach(libFill);
  }
  function libRefresh() { if ($('libPage').hidden || $('libPage').getAttribute('aria-hidden') === 'true') return; $('libBody').querySelectorAll('[data-lmedia]').forEach(el => { if (!el.querySelector('img,video')) { delete el.dataset.done; libFill(el); } }); }
  function libClosed() { libStopAll(); if (libSeen) libSeen.disconnect(); for (const u of libOwn.values()) URL.revokeObjectURL(u); libOwn.clear(); }
  $('libSearch').addEventListener('input', () => { libStopAll(); renderLibrary(); });
  $('libBody').addEventListener('click', async e => {
    const pl = e.target.closest('[data-lplay]'); if (pl) { e.stopPropagation(); return libPlay(pl.closest('.lcard'), pl.dataset.lplay); }
    const card = e.target.closest('.lcard');
    if (card) {
      if (libBusy) return; libBusy = true;                                   // one tap = one exercise (no double add)
      libStopAll(); card.classList.add('added'); try { navigator.vibrate && navigator.vibrate(10); } catch (_) {}
      setTimeout(() => { libBusy = false; card.classList.remove('added'); pick(card.dataset.pick); }, 520);
      return;
    }
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.act === 'custom') {
      openSheet(`<h2>Custom exercise</h2><p>For a machine or move that isn't in the list.</p>
        <input class="field" id="cxName" type="text" maxlength="40" placeholder="Name" value="${esc($('libSearch').value.trim())}" autocapitalize="sentences">
        <label class="pslot-own cxfile"><span id="cxFileTxt">+ Photo or video (optional)</span><input id="cxFile" type="file" accept="image/*,video/mp4,video/quicktime" hidden></label>
        <div class="chips" style="margin-top:14px">${LIBRARY.groups.map(g => `<button type="button" data-mchip="${g}" aria-pressed="false">${g === 'Rest' ? 'Mine' : g}</button>`).join('')}</div>
        <textarea class="field" id="cxNotes" rows="2" maxlength="300" placeholder="Notes: machine, seat setting…"></textarea>
        <button class="primary" data-sheet="custom">SAVE</button><button class="textbtn" data-sheet="cancel">Cancel</button>`);
      $('cxFile').onchange = () => { const f = $('cxFile').files[0]; $('cxFileTxt').textContent = f ? '✓ ' + (f.type.startsWith('video/') ? 'Video' : 'Photo') + ' chosen' : '+ Photo or video (optional)'; };
      setTimeout(() => $('cxName').focus(), 300);
    }
  });

  function reset() { Rest.stop(); closeAll(); curDay = null; curEx = null; clearThumbs(); }

  // Write every pending change now (day plan, notes, workout in progress)
  function flush() { return Promise.all([saveDay.flush(), saveNotes.flush(), saveDraftSoon.flush()]).catch(err => toast(err.message)); }
  function dayRolled() {      // a new day started while the app was open: today's row moves on by itself
    if (dayKey(new Date()) === lastDay) return;
    if (!$('view-gym').hidden && !draft()) { closeAll(); renderWeek(); } else lastDay = dayKey(new Date());   // `2026-12-06.18` an open day page closes too (no START on yesterday's plan)
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); else dayRolled(); keepAwake(); });
  addEventListener('pagehide', flush);
  setInterval(dayRolled, 60000);

  // A workout left over from before (e.g. emptied) is cleaned up as soon as the data is loaded
  ready.then(() => {
    if (syncDraft()) renderHome();
    // A workout is in progress (the phone restarted the app, or it was closed): skip the intro and open it
    if (draft() && !intro.classList.contains('hidden')) { renderHome(); intro.classList.add('hidden'); app.classList.remove('hidden'); open(); }
  });

  // The built-in list changed (library.js: aliases / retired)? Bring this phone's plan, history and photos along. Does nothing otherwise.
  // Done once per library change: the fingerprint of aliases + retired is remembered in settings (libraryFollowed), so an ordinary
  // start does not read every workout and every log. A new alias changes the fingerprint and it runs again by itself. An import
  // (old backups may hold old ids) passes force.
  const libSig = () => { const s = JSON.stringify([LIBRARY.aliases, LIBRARY.retired]); let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return String(h); };
  async function followLibrary({ force = false } = {}) {
    const sig = libSig();
    if (!force && S.settings.libraryFollowed === sig) return false;
    let changed;
    try { changed = await RisenDB.migrateLibrary(LIBRARY); } catch (err) { console.error(err); return false; }       // not marked done: tried again next time
    try { await RisenDB.setSetting('libraryFollowed', sig); S.settings.libraryFollowed = sig; } catch (err) { console.error(err); }
    if (!changed) return false;
    await load(); clearThumbs();
    if (!$('view-gym').hidden && !$('gymPage').classList.contains('open')) renderGym();
    renderHome(); return true;
  }
  ready.then(() => followLibrary());

  // .164 a coach's program file fills the days it has (each such day's exercises are REPLACED; other days, history and the running workout's logic stay as they are)
  async function loadDays(days, labels = {}) {          // labels (optional, `2026-12-04.6`): {day: 'PUSH A'}; a day the file names gets that name, any other loaded day loses its old one
    for (const [k, list] of Object.entries(days)) {
      const d = Number(k); if (!(d >= 1 && d <= 7) || !Array.isArray(list)) continue;
      const rec = await ensureDay(d);
      const lb = labels && typeof labels[k] === 'string' ? labels[k].trim().toUpperCase().slice(0, 16) : '';
      if (lb) rec.label = lb; else if (labels && Object.keys(labels).length) delete rec.label;      // `2026-12-06.12` a file with no day names keeps yours
      rec.exercises = list.filter(x => x && x.exerciseId).map(x => isCardio(x.exerciseId)
        ? { exerciseId: x.exerciseId, ...cardioPick(x) }
        : { exerciseId: x.exerciseId, sets: Math.max(1, Math.min(20, Math.round(Number(x.sets) || 3))), kg: Number(x.kg) || 0, reps: Math.max(0, Math.round(Number(x.reps) || 0)) });
      rec.name = workoutTitle(rec);
      if (!rec.exercises.length) delete rec.since; else if (!rec.since) rec.since = dayKey(new Date());
      await RisenDB.saveWorkout(rec);
    }
    syncDraft();
  }
  return { open, openToday, start, reset, flush, followLibrary, openLibrary, loadDays };
})();
