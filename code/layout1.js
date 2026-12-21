// `2026-12-21.2` HOME LAYOUT 1 (test page 1.html only, Siza's mockup "RISEN wheel"): a full photo of Siza on top with GOOD AFTERNOON, SIZA and
// DISCIPLINE BUILDS FREEDOM, a round 6-part menu wheel over the photo (R in the middle), the TODAY'S WORKOUT card, one row of 4 numbers,
// 6 small cards in two columns, and a NOW PLAYING music bar. The normal greeting and cards stay in the page (hidden) and keep working:
// every time they redraw, this layout redraws from the same data. Loaded only by 1.html (make-layouts.sh). Styles: layouts.css, block 1.
(() => {
  const home = $('view-home'); if (!home) return;
  const box = document.createElement('div'); box.id = 'l1'; home.insertBefore(box, home.firstChild);
  const HEROES = ['stills-aside/portraits/hero.jpg', 'stills-aside/portraits/hero-3.jpg', 'stills-aside/portraits/hero-4.jpg'];
  const hero = HEROES[Math.floor(Math.random() * HEROES.length)];
  const svg = (d, cls = '') => `<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const IC = {
    gym: svg('<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>'),
    meals: svg('<path d="M7 3v8M4.5 3v5a2.5 2.5 0 0 0 5 0V3M7 11v10M17 21V3c-2.2 1.2-3.5 3.6-3.5 7v3H17"/>'),
    supps: svg('<rect x="3.5" y="8.5" width="17" height="7" rx="3.5" transform="rotate(-45 12 12)"/><path d="m9.5 9.5 5 5"/>'),
    classes: svg('<circle cx="9" cy="8" r="3"/><path d="M3.5 19c.6-3 2.8-5 5.5-5s4.9 2 5.5 5"/><circle cx="17" cy="9" r="2.3"/><path d="M16 14c2.4 0 4 1.6 4.6 4"/>'),
    music: svg('<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>'),
    deen: svg('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>'),
    min: svg('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9.5 2.5h5"/>'),
    drop: svg('<path d="M12 3s6 6.6 6 11a6 6 0 0 1-12 0c0-4.4 6-11 6-11z"/>'),
    cup: svg('<path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17"/>'),
    week: svg('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
    chev: '<svg class="l1chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5 19 12 7 19.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>',
    prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 20 9 12l10-8z"/><path d="M5 5h2v14H5z"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4l10 8-10 8z"/><path d="M17 5h2v14h-2z"/></svg>',
    list: svg('<path d="M4 6h12M4 11h12M4 16h7"/><path d="M15 15.5v5l4.5-2.5z" fill="currentColor"/>')
  };
  // THE WHEEL: 6 ring pieces (60° each, a small gap between them), an icon and a name in each, the R in the middle
  const WHEEL = [['gym', 'Workouts'], ['meals', 'Meals'], ['supps', 'Supplements'], ['classes', 'Classes'], ['music', 'Music'], ['deen', 'Deen']];
  const R1 = 47, R2 = 118, C = 120, GAP = 3;      // GAP = half the gap between two pieces, in px (the same width from the inside to the outside)
  const pt = (r, a) => [C + r * Math.sin(a * Math.PI / 180), C - r * Math.cos(a * Math.PI / 180)].map(n => n.toFixed(1)).join(' ');
  const da = r => Math.asin(GAP / r) * 180 / Math.PI;
  // `2026-12-21.3` (Siza: "no angles, rounded edges") every corner of a piece is rounded (RC px): the arcs stop RC short, a soft curve turns the corner
  const RC = 9, P = (r, a) => [C + r * Math.sin(a * Math.PI / 180), C - r * Math.cos(a * Math.PI / 180)];
  const f = q => q.map(n => n.toFixed(1)).join(' '), along = (p0, p1, d) => { const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]); return [p0[0] + (p1[0] - p0[0]) * d / L, p0[1] + (p1[1] - p0[1]) * d / L]; };
  const piece = k => { const m = k * 60, a1 = m - 30 + da(R2), a2 = m + 30 - da(R2), b1 = m - 30 + da(R1), b2 = m + 30 - da(R1);
    const O1 = P(R2, a1), O2 = P(R2, a2), I1 = P(R1, b1), I2 = P(R1, b2), ro = RC / R2 * 180 / Math.PI, ri = RC * .8 / R1 * 180 / Math.PI;
    return `M${f(P(R2, a1 + ro))}A${R2} ${R2} 0 0 1 ${f(P(R2, a2 - ro))}Q${f(O2)} ${f(along(O2, I2, RC))}L${f(along(I2, O2, RC * .8))}Q${f(I2)} ${f(P(R1, b2 - ri))}`
      + `A${R1} ${R1} 0 0 0 ${f(P(R1, b1 + ri))}Q${f(I1)} ${f(along(I1, O1, RC * .8))}L${f(along(O1, I1, RC))}Q${f(O1)} ${f(P(R2, a1 + ro))}Z`; };
  // `2026-12-21.3` (Siza: "more 3D, way more") the pieces are raised buttons: a lit face (light from the top left), a bevel made by light
  // on their edges (feSpecularLighting), a lime rim, a thick dark metal outer ring, a domed glowing core, a deep shadow under the whole wheel
  const wheel = `<div class="l1wheel"><div class="l1frost"></div><svg viewBox="0 0 240 240" aria-hidden="true"><defs>
      <radialGradient id="l1face" cx="35%" cy="25%" r="85%"><stop offset="0" stop-color="#2A2A2A" stop-opacity=".42"/><stop offset=".45" stop-color="#121212" stop-opacity=".28"/><stop offset="1" stop-color="#080808" stop-opacity=".4"/></radialGradient>
      <linearGradient id="l1gloss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".45" stop-color="#fff" stop-opacity=".03"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <linearGradient id="l1bezel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5A5A5A"/><stop offset=".35" stop-color="#1A1A1A"/><stop offset=".7" stop-color="#050505"/><stop offset="1" stop-color="#2A2A2A"/></linearGradient>
      <radialGradient id="l1dome" cx="40%" cy="28%" r="80%"><stop offset="0" stop-color="#4A4A4A"/><stop offset=".5" stop-color="#141414"/><stop offset="1" stop-color="#000"/></radialGradient>
      <filter id="l1bevel" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur in="SourceAlpha" stdDeviation="2.2" result="b"/>
        <feSpecularLighting in="b" surfaceScale="4" specularConstant=".9" specularExponent="22" lighting-color="#fff" result="s"><feDistantLight azimuth="235" elevation="38"/></feSpecularLighting>
        <feComposite in="s" in2="SourceAlpha" operator="in" result="s2"/><feComposite in="SourceGraphic" in2="s2" operator="arithmetic" k2="1" k3=".28"/></filter>
      <linearGradient id="l1bev" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset=".42" stop-color="#fff" stop-opacity=".16"/><stop offset=".58" stop-color="#000" stop-opacity=".2"/><stop offset="1" stop-color="#000" stop-opacity=".9"/></linearGradient>
      ${WHEEL.map((w, k) => `<clipPath id="l1c${k}"><path d="${piece(k)}"/></clipPath>`).join('')}
      <filter id="l1spec" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur in="SourceAlpha" stdDeviation="2.4" result="b"/>
        <feSpecularLighting in="b" surfaceScale="5" specularConstant="1.1" specularExponent="18" lighting-color="#fff" result="s"><feDistantLight azimuth="235" elevation="35"/></feSpecularLighting>
        <feComposite in="s" in2="SourceAlpha" operator="in" result="s2"/><feColorMatrix in="s2" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  .33 .33 .33 0 0"/></filter>
      <filter id="l1edge"><feGaussianBlur in="SourceAlpha" stdDeviation="3" result="b"/><feOffset in="b" dx="-1.5" dy="-2.5" result="o"/>
        <feComposite in="SourceAlpha" in2="o" operator="out" result="i"/><feFlood flood-color="#000" flood-opacity=".95"/><feComposite in2="i" operator="in"/></filter>
      <filter id="l1inner"><feOffset dy="2"/><feGaussianBlur stdDeviation="2" result="o"/><feComposite in="SourceAlpha" in2="o" operator="out" result="i"/>
        <feFlood flood-color="#000" flood-opacity=".85"/><feComposite in2="i" operator="in"/><feComposite in2="SourceGraphic" operator="over"/></filter>
      <filter id="l1glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3.5" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <circle cx="120" cy="120" r="126" fill="url(#l1bezel)" fill-opacity=".55" class="l1base"/>
    <circle cx="120" cy="120" r="126" fill="none" stroke="#CCFF00" stroke-width="1.6" stroke-opacity=".9" filter="url(#l1glow)"/>
    <circle cx="120" cy="120" r="${R2 + 2}" fill="#000" fill-opacity=".15" filter="url(#l1inner)"/>
    ${WHEEL.map((w, k) => `<g class="l1pc"><path d="${piece(k)}" fill="url(#l1face)"/><path d="${piece(k)}" fill="none" stroke="url(#l1bev)" stroke-width="9" clip-path="url(#l1c${k})"/><path d="${piece(k)}" fill="url(#l1gloss)"/><path d="${piece(k)}" fill="none" stroke="#CCFF00" stroke-opacity=".75" stroke-width="1.1"/></g>`).join('')}
    <circle cx="120" cy="120" r="${R1 - 3}" fill="#000" filter="url(#l1inner)"/>
    <circle cx="120" cy="120" r="${R1 - 7}" fill="url(#l1dome)" filter="url(#l1bevel)"/>
    <circle cx="120" cy="120" r="${R1 - 7}" fill="none" stroke="#CCFF00" stroke-width="2.4" filter="url(#l1glow)"/>
    <ellipse cx="114" cy="${120 - R1 + 18}" rx="22" ry="9" fill="#fff" opacity=".12"/></svg>
    ${WHEEL.map(([k, l], i) => { const a = i * 60, r = 83, x = 50 + r / 240 * 100 * Math.sin(a * Math.PI / 180), y = 50 - r / 240 * 100 * Math.cos(a * Math.PI / 180);
      return `<button type="button" class="l1wb" data-l1="${k}" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%">${IC[k]}<span>${l}</span></button>`; }).join('')}
    <img class="l1r" src="assets/app/mark.png" alt=""></div>`;

  function data() {
    const today = new Date(), list = plannedOn(today), ids = doneIds(today), sk = skippedIds(today), w = list.find(x => !ids.has(x.id) && !sk.has(x.id));
    const st = weekStat(), m = typeof Meds !== 'undefined' ? Meds.homeInfo() : { hasMeds: false, total: 0, taken: 0 };
    let work = { tag: "Today's workout", name: 'Rest day', sub: 'Recover · come back stronger', go: false, kind: 'rest' };
    if (S.settings.activeSession) work = { tag: "Today's workout", name: 'In progress', sub: 'Tap to carry on', go: true, kind: 'push' };
    else if (!activeRoutine()) work = { tag: "Today's workout", name: 'No program', sub: 'Tap to build your week', go: false, kind: 'push' };
    else if (w) { const n = (w.exercises || []).length, lb = typeof dayLabel === 'function' ? dayLabel(w) : '';
      work = { tag: "Today's workout", name: lb || today.toLocaleDateString('en-GB', { weekday: 'long' }), sub: wTitle(w).split(' · ').join(' • ') + ` • ${n} ex`, go: true, kind: trainKind(w) }; }
    else if (list.length) work = { tag: "Today's workout", name: 'Done ✓', sub: 'Great work today', go: false, kind: 'rest' };
    return { work, st, m };
  }
  const trainKind = w => { const lb = (typeof dayLabel === 'function' ? dayLabel(w) : '') || ''; return /PULL|BACK/.test(lb) ? 'pull' : 'push'; };
  const pick = (list, k = 0) => list.length ? list[(new Date().getDate() + k) % list.length] : '';
  const gymPic = kind => pick([1, 2, 3, 4, 5, 6].map(n => `assets/home-cards/gym-${kind}-${n}.jpg`).filter(u => !(kind === 'push' && /-[56]\./.test(u))));

  function card(act, title, sub, media) {
    return `<button type="button" class="l1card" data-l1="${act}"><span class="l1cm">${media}</span><span class="l1ct"><b>${title}</b><small>${sub}</small></span>${IC.chev}</button>`;
  }
  // `2026-12-21.3` (Siza) the 6 small cards can be put in any order: hold one, drag it onto another place, let go. The order is kept on the phone.
  const ORDER_KEY = 'risen.l1order';
  const order = () => { try { return JSON.parse(localStorage.getItem(ORDER_KEY)) || []; } catch (e) { return []; } };
  const sorted = list => { const o = order(), key = h => /data-l1="([^"]+)"/.exec(h)[1], at = h => { const i = o.indexOf(key(h)); return i < 0 ? 99 : i; };
    return list.map((h, i) => [h, i]).sort((x, y) => (at(x[0]) - at(y[0])) || (x[1] - y[1])).map(x => x[0]); };
  let dragging = false;
  function draw() {
    if (home.hidden || dragging) return;
    const { work, st, m } = data(), nm = (S.settings.name || '').trim(), hr = new Date().getHours(), gm = hr < 12 ? 'Good morning,' : hr < 18 ? 'Good afternoon,' : 'Good evening,';
    const t = typeof Meals !== 'undefined' && Meals.tryInfo(), cups = coffeeMonth(), spent = cups.reduce((n, c) => n + (Number(c.price) || 0), 0);
    const recipes = S.recipes.filter(r => r.pack ? r.packv === 2 : (r.created || '') >= '2026-12-05').length;
    const g = waterToday(), goal = waterGoal(), litres = x => String(+(x * 0.25).toFixed(2));
    const nx = typeof Classes !== 'undefined' && S.classes.length ? Classes.next() : null;
    const cls = !S.classes.length ? 'Tap to add' : !nx || nx.none ? 'No more today' : (nx.now ? 'Now · ' : nx.dayOffset ? (nx.dayOffset === 1 ? 'Tmrw · ' : '') : '') + esc(nx.c.name);
    const sup = !m.hasMeds ? 'Tap to add' : !m.total ? 'Nothing today' : m.taken >= m.total ? 'All done ✓' : `${m.taken} / ${m.total} taken`;
    const mu = Music.state();
    const stat = (ic, n, of, l) => `<div class="l1s">${ic}<b>${n}${of ? `<small> / ${of}</small>` : ''}</b><span>${l}</span></div>`;
    box.innerHTML = `
      <section class="l1hero"><img class="l1photo" src="${hero}" alt="" decoding="async"><div class="l1shade"></div>
        <div class="l1date">${esc(todayText())}</div>
        <div class="l1hi"><div class="l1gm">${nm ? gm : 'Hello,'}</div><h1>${esc(nm || 'Champion')}</h1><div class="l1tag">Discipline<br>builds<br>freedom.</div></div>
        ${wheel}</section>
      <div class="l1work${work.go ? '' : ' nogo'}" data-l1="today" role="button" tabindex="0"><img class="l1wimg" src="${gymPic(work.kind)}" alt="" decoding="async">
        <div class="l1wt"><span class="l1tg">${work.tag}</span><b>${esc(work.name)}</b><small>${esc(work.sub)}</small></div>${work.go ? `<span class="play">${IC.play}</span>` : ''}</div>
      <div class="l1stats">${stat(IC.min, st.mins, 0, 'Minutes')}${stat(IC.gym, st.ex, 0, 'Exercises')}${stat(IC.drop, st.w, st.wg, 'Glasses')}${stat(IC.supps, st.st, st.sg || 0, 'Supps')}</div>
      <div class="l1grid">${sorted([
        card('meals', 'Meals', recipes ? recipes + ' recipes' : 'Recipes', `<img src="${esc(t ? t.url : 'assets/RISEN-Meals/IMAGES/poached-salmon-cucumber.jpg')}" alt="">`),
        card('coffee', 'Coffee', `$${spent.toFixed(2)} · ${cups.length} ☕`, '<img class="l1logo" src="assets/app/coffee.png" alt="">'),
        card('water', 'Water', `${litres(g)} / ${litres(goal)} L`, '<img src="assets/RISEN-Meals/IMAGES/mint-green-tea.jpg" alt="">'),
        card('supps', 'Supps', sup, `<img src="${gymPic('rest')}" alt="">`),
        card('classes', 'Classes', cls, `<img src="${esc(pagePic('classes') || '')}" alt="">`),
        card('gym', 'Week', `${st.d} / ${st.p} workouts`, `<img src="${gymPic('pull')}" alt="">`)]).join('')}
      </div>
      <div class="l1music">${mu.art ? `<img class="l1cov" src="${esc(mu.art)}" alt="">` : `<span class="l1cov ph">${IC.music}</span>`}
        <div class="l1mt"><span>${mu.playing ? 'Now playing' : mu.active ? 'Paused' : 'Music'}</span><b>${esc(mu.count ? (mu.active ? mu.name : 'Your songs') : 'No songs yet')}</b><small>RISEN Mix${mu.count ? ' · ' + mu.count + ' songs' : ''}</small></div>
        <div class="l1mc"><button type="button" data-mu="prev" aria-label="Previous song">${IC.prev}</button><button type="button" class="l1pp" data-mu="play" aria-label="${mu.playing ? 'Pause' : 'Play'}">${mu.playing ? IC.pause : IC.play}</button><button type="button" data-mu="next" aria-label="Next song">${IC.next}</button><button type="button" data-mu="set" aria-label="Songs">${IC.list}</button></div></div>`;
  }
  const tab = v => { const b = document.querySelector(`.tab[data-view="${v}"]`) || document.querySelector(`.tab[data-go="${v}"]`); if (b) b.click(); };
  box.addEventListener('click', e => {
    const mb = e.target.closest('[data-mu]');
    if (mb) { const c = mb.dataset.mu; if (!Music.state().count) return openSongs(); if (c === 'play') Music.toggle(); else if (c === 'next') Music.next(); else if (c === 'prev') Music.prev(); else openSongs(); setTimeout(draw, 60); return; }
    const a = e.target.closest('[data-l1]'); if (!a) return;
    switch (a.dataset.l1) {
      case 'today': return Gym.openToday();
      case 'gym': return tab('gym');
      case 'meals': return tab('meals');
      case 'supps': return Meds.open();
      case 'classes': return Classes.openToday();
      case 'deen': return tab('deen');
      case 'music': return openSongs();
      case 'water': setWaterToday(waterToday() + 1); renderHome(); toast('+1 glass 💧'); return;
      case 'coffee': addCoffee(); renderHome(); toast('+1 coffee ☕'); return;
    }
  });
  // DRAG: hold 0.35 s (finger still) → the card lifts and follows the finger; passing over another card moves it there; letting go saves the order
  let hold = null, el = null, sx = 0, sy = 0, ox = 0, oy = 0, eat = false;
  const grid = () => box.querySelector('.l1grid');
  function begin(card, x, y) { dragging = true; el = card; const r = el.getBoundingClientRect(); ox = x - r.left; oy = y - r.top; sx = x; sy = y;
    el.classList.add('l1drag'); document.body.classList.add('tiledrag'); if (navigator.vibrate) navigator.vibrate(10); }
  function follow(x, y) { el.style.transform = `translate(${x - sx}px,${y - sy}px) scale(1.06)`;
    el.style.visibility = 'hidden'; const under = document.elementFromPoint(x, y); el.style.visibility = '';
    const over = under && under.closest('.l1grid .l1card'); if (!over || over === el) return;
    const g = grid(), kids = [...g.children], a = kids.indexOf(el), b = kids.indexOf(over), r0 = el.getBoundingClientRect();
    g.insertBefore(el, a < b ? over.nextSibling : over); const r1 = el.getBoundingClientRect(); sx += r1.left - r0.left; sy += r1.top - r0.top;
    el.style.transform = `translate(${x - sx}px,${y - sy}px) scale(1.06)`; }
  function end() { clearTimeout(hold); hold = null; if (!el) return;
    try { localStorage.setItem(ORDER_KEY, JSON.stringify([...grid().children].map(c => c.dataset.l1))); } catch (e) {}
    el.classList.remove('l1drag'); el.style.transform = ''; el = null; dragging = false; eat = true; setTimeout(() => { eat = false; }, 350);
    document.body.classList.remove('tiledrag'); later(); }
  box.addEventListener('touchstart', e => { const c = e.target.closest('.l1grid .l1card'); if (!c || e.touches.length !== 1) return; const t = e.touches[0];
    sx = t.clientX; sy = t.clientY; hold = setTimeout(() => begin(c, sx, sy), 350); }, { passive: true });
  box.addEventListener('touchmove', e => { const t = e.touches[0];
    if (el) { e.preventDefault(); e.stopPropagation(); follow(t.clientX, t.clientY); return; }
    if (hold && Math.hypot(t.clientX - sx, t.clientY - sy) > 8) { clearTimeout(hold); hold = null; } }, { passive: false });
  box.addEventListener('touchend', e => { if (el) e.stopPropagation(); end(); });
  box.addEventListener('touchcancel', end);
  box.addEventListener('mousedown', e => { const c = e.target.closest('.l1grid .l1card'); if (!c) return; sx = e.clientX; sy = e.clientY; hold = setTimeout(() => begin(c, sx, sy), 350); });
  window.addEventListener('mousemove', e => { if (el) follow(e.clientX, e.clientY); else if (hold && Math.hypot(e.clientX - sx, e.clientY - sy) > 8) { clearTimeout(hold); hold = null; } });
  window.addEventListener('mouseup', end);
  box.addEventListener('click', e => { if (eat) { e.stopPropagation(); e.preventDefault(); } }, true);
  box.addEventListener('contextmenu', e => { if (e.target.closest('.l1card')) e.preventDefault(); });
  // redraw whenever the normal Home redraws (new data, a new minute, a song changes) — one draw per frame at most
  let q = 0; const later = () => { if (!q) q = requestAnimationFrame(() => { q = 0; draw(); }); };
  new MutationObserver(later).observe($('tiles'), { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['aria-label', 'class'] });
  new MutationObserver(later).observe(home, { attributes: true, attributeFilter: ['hidden'] });
  later();
})();
