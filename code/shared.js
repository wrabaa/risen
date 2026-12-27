// RISEN shared helpers: used by every tab, so they are written once here (loaded right after db.js).
const $ = id => document.getElementById(id);
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAYNAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// Line icons used in more than one place
const ICONS = {
  trash: '<svg class="icon" viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>',
  chev: '<svg class="icon chev" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5 10 17.5 19 7.5"/></svg>',
  x: '<svg class="icon" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5z"/></svg>',
  star: '<svg class="icon" viewBox="0 0 24 24"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>',
};

// What to try next, from the sets of "Last time" and the reps planned. All sets at the top weight reached the plan = a bit heavier; else one more rep.
function nextHint(sets, planReps) {
  const done = (sets || []).map(s => ({ kg: Number(s.kg) || 0, reps: Number(s.reps) || 0 })).filter(s => s.reps > 0);
  if (!done.length) return '';
  const kg = Math.max(...done.map(s => s.kg)), top = done.filter(s => s.kg === kg);
  const low = Math.min(...top.map(s => s.reps)), goal = Number(planReps) > 0 ? Number(planReps) : low;
  if (!kg) return 'Try ' + (Math.max(...top.map(s => s.reps)) + 1) + ' reps';
  if (low >= goal) return 'Try ' + (Math.round((kg + (kg < 10 ? 1 : 2.5)) * 10) / 10) + ' kg × ' + goal;
  return 'Try ' + kg + ' kg × ' + (low + 1);
}

// Auto-save: runs fn after ms of quiet. flush() runs it now, but only if a change is waiting.
function debounce(fn, ms) {
  let t = null, args = [];
  const run = () => { t = null; return fn(...args); };
  const f = (...a) => { args = a; clearTimeout(t); t = setTimeout(run, ms); };
  f.flush = () => { if (t === null) return Promise.resolve(); clearTimeout(t); return Promise.resolve(run()); };
  return f;
}

// Sub-pages that slide in from the right. Pages.onClose[id] = what to do once, when that page closes.
const Pages = (() => {
  const onClose = {};
  function open(id) { const p = $(id); p.scrollTop = 0; p.classList.add('open'); p.setAttribute('aria-hidden', 'false'); }
  function close(id) {
    const p = $(id); p.classList.remove('open'); p.setAttribute('aria-hidden', 'true');
    const f = onClose[id]; onClose[id] = null; if (f) f();
  }
  return { open, close, onClose };
})();

// The one "are you sure?" of the app: a RISEN sheet instead of the grey system box.
//   if (!(await ask({ title, text, ok: 'DELETE', danger: true }))) return;
// Resolves true (ok), false (cancel or a tap outside) or 'extra' (the optional extra button, shown first).
function ask({ title, text = '', ok = 'OK', danger = false, cancel = 'Cancel', extra = '' }) {
  return new Promise(res => {
    const w = $('askSheet'), b = $('askBody');
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    b.innerHTML = `<h2>${esc(title)}</h2>${text ? `<p>${esc(text).replace(/\n/g, '<br>')}</p>` : ''}`
      + (extra ? `<button class="primary" type="button" data-ask="extra">${esc(extra)}</button>` : '')
      + `<button class="${danger ? 'dangerbtn' : 'primary'}" type="button" data-ask="ok">${esc(ok)}</button>`
      + `<button class="textbtn" type="button" data-ask="cancel">${esc(cancel)}</button>`;
    const done = v => { w.hidden = true; b.innerHTML = ''; w.onclick = null; res(v); };
    w.onclick = e => {
      const t = e.target.closest('[data-ask]');
      if (t) done(t.dataset.ask === 'ok' ? true : t.dataset.ask === 'extra' ? 'extra' : false);
      else if (e.target === w) done(false);
    };
    w.hidden = false;
  });
}

// "✓ Saved" for about a second after a change has really been written
const savedTimers = {};
function savedFlash(id) {
  const m = $(id); m.classList.add('show'); clearTimeout(savedTimers[id]);
  savedTimers[id] = setTimeout(() => m.classList.remove('show'), 1200);
}

// ---- Swipe back ----
// Swipe right anywhere on a sub-page (or Settings) = tap its "<". The page follows the finger and slides away like iOS. The back
// button of the page itself is what gets pressed, so every page closes exactly as it does today (saves, flushes, redraws).
// Back when the page is dragged past half the width (any speed) or flicked fast past a quarter, like iOS; anything less snaps back and does nothing. It never starts: on a top-level tab page (these are not sub-pages), while a
// text field is focused (keyboard up), on inputs / textareas / selects (sliders too), under a sheet or the photo viewer, or when
// the first movement is not clearly horizontal (vertical scrolling stays native). A region that has its own horizontal swipe
// carries data-hswipe; there only a swipe that starts at the left screen edge goes back.
const SwipeBack = (() => {
  const EDGE = 24, LOCK = 10, FAR = 0.5, FLICK_FRAC = 0.25, FLICK_V = 0.3, SAMPLE_MS = 110;   // px · px · past this share of the width = back at any speed · a fast flick needs this share · and this speed (px per ms) · ms
  const BLOCK = 'input,textarea,select,[contenteditable],[data-noswipe]';
  let st = null, busyUntil = 0;                                // busyUntil: a swipe-back is being carried out (a time, so a stalled timer can never block it for long)
  const backBtn = p => p.querySelector('.subtop .iconbtn, .settings-top .iconbtn, button.iconbtn');
  const typing = () => { const a = document.activeElement; return document.body.classList.contains('typing') || !!(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)); };
  const overlay = () => !!document.querySelector('.sheet-wrap:not([hidden]), .pviewer.open');
  const reset = p => { p.classList.remove('dragging'); p.style.transition = ''; p.style.transform = ''; p.style.willChange = ''; };

  function start(e) {
    st = null; if (Date.now() < busyUntil || e.touches.length !== 1) return;
    const p = e.currentTarget, t = e.touches[0];
    if (!p.classList.contains('open') || e.target.closest(BLOCK) || typing() || overlay()) return;
    if (e.target.closest('[data-hswipe]') && t.clientX > EDGE) return;       // its own horizontal swipe has the job; only the edge goes back
    st = { p, x0: t.clientX, y0: t.clientY, locked: false, off0: 0, off: 0, samples: [{ t: e.timeStamp, x: t.clientX }] };
  }
  function move(e) {
    if (!st) return;
    if (e.touches.length !== 1) { if (st.locked) snap(st.p); st = null; return; }
    const t = e.touches[0], dx = t.clientX - st.x0, dy = t.clientY - st.y0;
    if (!st.locked) {
      if (Math.abs(dy) > LOCK && Math.abs(dy) > Math.abs(dx)) { st = null; return; }            // vertical: the page scrolls, we step aside
      if (dx < -LOCK) { st = null; return; }                                                      // leftwards: not ours
      if (dx > LOCK && dx > Math.abs(dy) * 2) {                                                   // clearly horizontal and to the right: lock
        st.locked = true; st.off0 = dx; st.p.classList.add('dragging'); st.p.style.transition = 'none'; st.p.style.willChange = 'transform';
      } else return;
    }
    if (e.cancelable) e.preventDefault();
    st.off = Math.max(0, dx - st.off0);
    st.p.style.transform = `translate3d(${st.off}px,0,0)`;
    st.samples.push({ t: e.timeStamp, x: t.clientX });
  }
  function velocity(samples, endT) {                           // px per ms over the last moments before the finger lifted
    const r = samples.filter(s => endT - s.t <= SAMPLE_MS);
    return r.length < 2 ? 0 : (r[r.length - 1].x - r[0].x) / Math.max(1, r[r.length - 1].t - r[0].t);
  }
  function snap(p) {                                           // back to where it was; nothing happens
    p.classList.remove('dragging'); p.style.transition = 'transform .28s cubic-bezier(.32,.72,0,1)'; p.style.transform = 'translate3d(0,0,0)';
    setTimeout(() => reset(p), 320);
  }
  function end(e) {
    if (!st) return;
    const s = st; st = null; if (!s.locked) return;
    const btn = backBtn(s.p), v = velocity(s.samples, e.timeStamp);
    // like iOS: dragged past half the width = back, at any speed; or a fast flick past a quarter; anything less snaps back
    const far = s.off >= innerWidth * FAR, flick = s.off >= innerWidth * FLICK_FRAC && v >= FLICK_V;
    if (!(e.type === 'touchend' && btn && (far || flick))) return snap(s.p);
    busyUntil = Date.now() + 1500; const p = s.p;                                // slide the rest of the way out, then press the page's own "<"
    p.style.transition = 'transform .22s cubic-bezier(.32,.72,0,1)'; p.style.transform = 'translate3d(100%,0,0)';
    setTimeout(() => {
      btn.click();
      const t0 = Date.now();                                   // an async close (saving first) may take a moment: stay out of sight until it is closed
      (function wait() { if (!p.classList.contains('open') || Date.now() - t0 > 800) { reset(p); busyUntil = 0; } else setTimeout(wait, 40); })();
    }, 230);
  }
  function attach(p) {
    p.addEventListener('touchstart', start, { passive: true });
    p.addEventListener('touchmove', move, { passive: false });
    p.addEventListener('touchend', end, { passive: true });
    p.addEventListener('touchcancel', end, { passive: true });
  }
  document.querySelectorAll('.subpage, #settings').forEach(attach);
  return { attach };
})();

// ---- Motion (design pass, DESIGN.md) ----
// Small helpers for the few things CSS cannot do alone. Everything respects prefers-reduced-motion: then nothing moves (the CSS
// replaces slides and pops by plain fades, and these helpers do nothing / jump to the final value).
const Motion = (() => {
  const reduced = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  // ✓ pop on a button (scale .6 -> 1.1 -> 1) and, if a row is given, a short lime flash on that row
  function pop(el, row) {
    if (reduced()) return;
    const go = (e, c, ms) => { if (!e) return; e.classList.remove(c); void e.offsetWidth; e.classList.add(c); setTimeout(() => e.classList.remove(c), ms); };
    go(el, 'pop', 500); go(row, 'flash', 800);
  }
  // numbers inside `root` that carry data-count="N" count up from 0 (600 ms, ease-out); timers finish them even if frames are paused
  function count(root, ms = 600) {
    if (!root || reduced()) return;
    for (const c of root.querySelectorAll('[data-ring]')) {      // small rings (Home): empty, then fill to their share
      const C = Number(c.getAttribute('stroke-dasharray')), to = C * (1 - Number(c.dataset.ring));
      c.style.transition = 'none'; c.style.strokeDashoffset = C; void c.getBoundingClientRect();
      requestAnimationFrame(() => requestAnimationFrame(() => { c.style.transition = 'stroke-dashoffset .6s var(--ease)'; c.style.strokeDashoffset = to; }));
      setTimeout(() => { c.style.transition = ''; c.style.strokeDashoffset = to; }, ms + 250);
    }
    const items = [...root.querySelectorAll('[data-count]')].map(e => ({ e, to: Number(e.dataset.count) })).filter(i => i.to > 0);
    if (!items.length) return;
    const shown = (i, v) => i.e.dataset.fix ? v.toFixed(+i.e.dataset.fix) : i.e.dataset.dec ? String(Math.round(v * 100) / 100) : String(Math.round(v));      // data-dec: decimals (litres); data-fix: a fixed number of decimals (money)
    const t0 = performance.now(), done = () => items.forEach(i => { i.e.textContent = shown(i, i.to); });
    items.forEach(i => { i.e.textContent = '0'; });
    (function frame(now) {
      const k = Math.min(1, (now - t0) / ms), eased = 1 - Math.pow(1 - k, 3);
      if (k < 1) { items.forEach(i => { i.e.textContent = shown(i, i.to * eased); }); requestAnimationFrame(frame); } else done();
    })(t0);
    setTimeout(done, ms + 250);
  }
  return { reduced, pop, count };
})();

// `2026-12-04.20` ONE PAGE HERO for every tab (Siza: every page must feel like one app): a photo on the right (optional, fades into the black), a lime tag,
// the title big in italic, a sub line, an optional pill. Same look as the Gym page's TODAY card (`.whero` in styles.css). `act` = data-act on the card (tap), or none.
// PAGE_PICS: the B&W photos per page (files in assets/headers/, in ASSETS); one per app opening, never the last one (localStorage risen.pp.<page>).
// `2026-12-21.7` (Siza: "animating everything, the app should look alive") HEADER CLIPS: each page shuffles its own clips (assets/headers/<page>/),
// Home, Gym and Classes share the gym + rest ones. Add a clip = drop it in the folder + one line here + one line in ASSETS (sw.js). Every clip has a .jpg first frame next to it.
const CLIPS = { meals: [1, 2, 3, 4, 5, 6].map(n => 'assets/headers/meals/co' + n + '.mp4'), gym: [1, 2, 3, 4, 5].map(n => 'assets/headers/gym/gm' + n + '.mp4'),
  rest: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(n => 'assets/headers/rest/re' + n + '.mp4'), supps: [1, 2, 3, 4, 5].map(n => 'assets/headers/supps/sup' + n + '.mp4') };
// `2026-12-24.3` (Siza) meals clips only in Meals, supps clips only in Supplements; the gym + rest clips loop on every other page (Home, Gym, Classes)
CLIPS.loop = [...CLIPS.gym, ...CLIPS.rest];
// `2026-12-21.11` (Siza: "some clips are far left/right") WHERE THE PERSON IS in each clip, across the frame (0 = left edge, 100 = right edge):
// the clip is framed on that spot everywhere (Home and the pages). A new clip without a line here is framed at 60.
const CLIP_FOCUS = { gm1: 70, gm2: 75, gm3: 78, gm4: 62, gm5: 78, co1: 75, co2: 70, co3: 65, co4: 72, co5: 72, co6: 68, re1: 64, re2: 62, re3: 64, re4: 70, re5: 70, re6: 65, re7: 63, re8: 58, re9: 55, re10: 42, re11: 82, re12: 71, sup1: 60, sup2: 70, sup3: 62, sup4: 60, sup5: 58 };      // measured on each clip's first frame
// frameClip: puts that person at the SAME place on every clip (k = how far across the box: Home .62, page tops .70), whatever the clip's own framing
function frameClip(v) {
  try {
    const s = (+v.dataset.focus || 60) / 100, k = +v.dataset.k || .7, bw = v.clientWidth, bh = v.clientHeight, vw = v.videoWidth, vh = v.videoHeight;
    if (!bw || !bh || !vw || !vh) return;
    const W = vw * Math.max(bw / vw, bh / vh); if (W <= bw + 1) return;
    const x = Math.min(1, Math.max(0, (s * W - k * bw) / (W - bw)));
    v.style.objectPosition = (x * 100).toFixed(1) + '% ' + (v.dataset.y || '25%'); v.style.transformOrigin = (k * 100) + '% 35%';
  } catch (e) {}
}
addEventListener('resize', () => document.querySelectorAll('video[data-focus]').forEach(frameClip));
const clipFocus = pic => { const m = /([a-z]+\d+)\.mp4$/i.exec(pic || ''); return m && CLIP_FOCUS[m[1]] != null ? CLIP_FOCUS[m[1]] : 60; };
// a header picture or clip: a clip plays silent and looping, its first frame shows until it starts (and in Low Power Mode)
const heroMedia = (pic, cls = 'dhimg') => !pic ? '' : /\.mp4$/i.test(pic) ? `<video class="${cls}" data-focus="${clipFocus(pic)}" data-k=".7" onloadedmetadata="frameClip(this)" style="object-position:${clipFocus(pic)}% 25%;transform-origin:70% 35%" src="${esc(pic)}" poster="${esc(pic.replace(/\.mp4$/i, '.jpg'))}" autoplay muted loop playsinline preload="auto" aria-hidden="true"></video>` : `<img class="${cls}" alt="" src="${esc(pic)}">`;
const PAGE_PICS = { supps: [], meals: CLIPS.meals, 'supps-clip': CLIPS.supps, 'gym-clip': CLIPS.loop, 'rest-clip': CLIPS.loop, home: CLIPS.loop, loop: CLIPS.loop, classes: ['assets/headers/classes/classes-1.jpg', 'assets/headers/classes/classes-2.jpg', 'assets/headers/classes/classes-3.jpg', 'assets/headers/classes/classes-4.jpg', 'assets/headers/classes/classes-5.jpg', 'assets/headers/classes/classes-6.jpg', 'assets/headers/classes/classes-7.jpg', 'assets/headers/classes/classes-8.jpg'] };
const pagePic = (page, step = 0) => {      // `2026-12-06.7` step: another photo of the same shuffle (Classes: one per weekday, all different)
  const L = PAGE_PICS[page] || []; if (!L.length) return '';
  if (step) { const b = L.indexOf(pagePic(page)); return L[(b + step) % L.length]; }
  pagePic.c = pagePic.c || {}; if (pagePic.c[page]) return pagePic.c[page];
  let last = null; try { last = localStorage.getItem('risen.pp.' + page); } catch (e) {}
  const used = Object.values(pagePic.c);      // `2026-12-21.11` (Siza) a clip already showing on another page this opening is not picked again (Home shows ALL clips)
  let C = L.filter(x => x !== last && !used.includes(x)); if (!C.length) C = L.filter(x => !used.includes(x)); if (!C.length) C = L.filter(x => x !== last);
  const p = C[Math.floor(Math.random() * C.length)] || L[0];
  try { localStorage.setItem('risen.pp.' + page, p); } catch (e) {}
  return (pagePic.c[page] = p);
};
// `2026-12-06.3` ONE date format for the whole app (Siza): "Sunday 6 Dec", always top-left on the page's photo (Home: top-left of the greeting)
const todayText = (d = new Date()) => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });
function pageHero({ pic = '', tag = '', name = '', sub = '', go = '', act = '', date = todayText(), corner = '' }) {      // `2026-12-06.2` date = small line ON the photo above the tag; corner = a small button in the top-right corner (only on a hero without act)
  const tagEl = act ? 'button' : 'div';
  return `<${tagEl} ${act ? 'type="button" ' : ''}class="whero ph${pic ? ' withpic' : ''}"${act ? ` data-act="${esc(act)}"` : ''}>${heroMedia(pic)}${date ? `<div class="whdate">${date}</div>` : ''}${corner && !act ? `<div class="whcorner">${corner}</div>` : ''}<div class="whtxt">
    ${tag ? `<div class="whtag">${tag}</div>` : ''}<div class="dhname${String(name).replace(/<[^>]*>/g, "").length > 12 ? " long" : ""}">${name}</div>${sub ? `<div class="whsub">${sub}</div>` : ''}${go ? `<span class="whgo">${go}</span>` : ''}</div></${tagEl}>`;
}

// `2026-12-06.30` small helpers used by several tabs: ONE copy here (they were pasted into gym.js, coach.js, meds.js and classes.js)
const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? n : null; };   // "2,5" → 2.5, empty → null
const fmtN = n => (n === '' || n == null) ? '' : String(Math.round(Number(n) * 100) / 100);
const pad = n => String(n).padStart(2, '0');
// CARDIO (`2026-12-13.3`): each machine logs its own numbers instead of sets · kg · reps. MIN is the only one that must be filled.
//   Treadmill MIN · SPEED · INCLINE · Elliptical MIN · LEVEL · INCLINE · Stair Climber MIN · LEVEL · Rowing MIN · METERS · LEVEL ·
//   Bike and any custom cardio MIN · LEVEL · KM. Every entry keeps all six keys (null = empty), so old treadmill-style history still shows.
const CARDIO_ALL = { min: ['MIN', 'numeric', 1], speed: ['SPEED KM/H', 'decimal', .5], incline: ['INCLINE %', 'decimal', .5], level: ['LEVEL', 'numeric', 1], meters: ['METERS', 'numeric', 50], km: ['KM', 'decimal', .1] };
const CARDIO_KEYS = Object.keys(CARDIO_ALL);
const CARDIO_BY_FILE = { 'battle-ropes': ['min'], 'jump-rope': ['min'], 'sled-push': ['min', 'level'], treadmill: ['min', 'speed', 'incline'], elliptical: ['min', 'level', 'incline'], 'stair-climber': ['min', 'level'], rowing: ['min', 'meters', 'level'], bike: ['min', 'level', 'km'] };
const cardioFieldsOf = id => { const x = typeof LIBRARY !== 'undefined' && LIBRARY.byId[id]; return ((x && CARDIO_BY_FILE[x.file]) || ['min', 'level', 'km']).map(k => [k, CARDIO_ALL[k][0], CARDIO_ALL[k][1]]); };
const cardioPick = (o, f = v => v ?? null) => Object.fromEntries(CARDIO_KEYS.map(k => [k, f((o || {})[k])]));      // all six numbers of a cardio entry
const cardioBlank = id => ({ exerciseId: id, ...cardioPick({}) });

// `2026-12-14.21` (Siza's mockup) THE WHEEL PICKER: one shared piece for every number (first in the workout: kg, reps, cardio), so the app stays the same
// everywhere. Picker.open({title, sub, value, step, min, max, unit}) → Promise(number | null). A sheet from the bottom: the numbers scroll (native momentum,
// they snap), the picked one big lime between two lime lines, the others fade; DONE takes it, a tap outside / swipe down closes without a change.
const Picker = (() => {
  let wrap, list, res = null, cur = null, vals = [];
  const IH = 48;
  const fmt = v => (Math.round(v * 100) / 100).toString();
  function build() {
    wrap = document.createElement('div'); wrap.className = 'pick-wrap'; wrap.hidden = true;
    wrap.innerHTML = `<div class="pick-sheet" role="dialog" aria-modal="true"><div class="pick-grab"></div><div class="pick-head"><b id="pickTitle"></b><span id="pickSub"></span></div>
      <div class="pick-wheel"><div class="pick-lines" aria-hidden="true"></div><div class="pick-list" id="pickList" tabindex="0"></div></div>
      <button type="button" class="pick-done" id="pickDone">DONE</button></div>`;
    document.body.appendChild(wrap); list = wrap.querySelector('#pickList');
    wrap.addEventListener('click', e => { if (e.target === wrap) close(null); });
    wrap.querySelector('#pickDone').onclick = () => close(vals[idx()]);
    list.addEventListener('click', e => { const it = e.target.closest('.pick-it'); if (it) list.scrollTo({ top: +it.dataset.i * IH, behavior: 'smooth' }); });
    // `2026-12-14.24` our own snap (iPhone Safari's CSS snap stopped the number ~15 pt above the lines): when the scrolling stops, the item nearest
    // the middle of the lime lines is measured on screen and the list is moved so its centre sits exactly between them
    let raf = 0, tEnd = 0, touching = false;
    list.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; paint(); }); clearTimeout(tEnd); tEnd = setTimeout(settle, 110); }, { passive: true });
    list.addEventListener('touchstart', () => { touching = true; clearTimeout(tEnd); }, { passive: true });
    list.addEventListener('touchend', () => { touching = false; clearTimeout(tEnd); tEnd = setTimeout(settle, 140); }, { passive: true });
    let y0 = null; wrap.querySelector('.pick-grab').addEventListener('touchstart', e => { y0 = e.touches[0].clientY; }, { passive: true });
    wrap.querySelector('.pick-grab').addEventListener('touchend', e => { if (y0 != null && e.changedTouches[0].clientY - y0 > 40) close(null); y0 = null; }, { passive: true });
  }
  const mid = () => { const r = wrap.querySelector('.pick-lines').getBoundingClientRect(); return r.top + r.height / 2; };
  function nearest() {              // the item whose centre is closest to the middle of the lines, measured on screen
    const m = mid(); let best = 0, bd = Infinity, off = 0;
    list.querySelectorAll('.pick-it').forEach((el, k) => { const r = el.getBoundingClientRect(), c = r.top + r.height / 2, dd = Math.abs(c - m); if (dd < bd) { bd = dd; best = k; off = c - m; } });
    return { i: best, off };
  }
  const idx = () => nearest().i;
  function settle() { if (!wrap || wrap.hidden) return; const n = nearest(); if (Math.abs(n.off) > 0.5) list.scrollTo({ top: list.scrollTop + n.off, behavior: 'smooth' }); }
  function paint() { const i = idx(); if (cur === i) return; cur = i; list.querySelectorAll('.pick-it').forEach((el, k) => { el.classList.toggle('on', k === i); el.classList.toggle('near', Math.abs(k - i) === 1); }); }
  function open({ title = '', sub = '', value = 0, step = 1, min = 0, max = 100, unit = '' } = {}) {
    if (!wrap) build();
    if (res) res(null);
    vals = []; for (let v = min; v <= max + 1e-9; v += step) vals.push(Math.round(v * 100) / 100);
    const v0 = Number(value) || 0; let i0 = 0, best = Infinity; vals.forEach((v, k) => { const dd = Math.abs(v - v0); if (dd < best) { best = dd; i0 = k; } });
    list.innerHTML = '<div class="pick-pad"></div>' + vals.map((v, k) => `<div class="pick-it" data-i="${k}">${fmt(v)}${unit ? `<small>${unit}</small>` : ''}</div>`).join('') + '<div class="pick-pad"></div>';      // real blocks above / below (not padding): the first and last number can reach the middle on every phone
    wrap.querySelector('#pickTitle').textContent = title; wrap.querySelector('#pickSub').textContent = sub;
    wrap.hidden = false; cur = null; list.scrollTop = i0 * IH; paint();
    requestAnimationFrame(() => { list.scrollTop = i0 * IH; paint(); wrap.classList.add('open'); setTimeout(() => { const n = nearest(); if (Math.abs(n.off) > 0.5) list.scrollTop += n.off; paint(); }, 280); });
    return new Promise(r => { res = r; });
  }
  function close(v) { if (!wrap || wrap.hidden) return; wrap.classList.remove('open'); const r = res; res = null; setTimeout(() => { wrap.hidden = true; }, 220); if (r) r(v == null ? null : v); }
  return { open, close, fmt };
})();
