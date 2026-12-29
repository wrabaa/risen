// FASTING card (QIYAM .19, upgrade #4): the Sunnah fasts from the Hijri calendar (phone's Umm al-Qura calendar + Siza's ±day setting `prayerHijri`).
// Mondays & Thursdays, the White Days (13–15), Day of Arafah (9 Dhul-Hijjah), the first 9 days of Dhul-Hijjah, Tasu'a & Ashura (9–10 Muharram),
// six days of Shawwal. No fasting: Eid al-Fitr (1 Shawwal), Eid al-Adha + Tashreeq (10–13 Dhul-Hijjah). Ramadan = obligatory (the Ramadan card handles it).
// Source line on the card: Riyad as-Salihin, Book of Fasting. ✓ FASTED TODAY → setting fastLog {'YYYY-MM-DD': 1}; the card counts this Hijri month
// and, in Shawwal, the six days.
const Fasting = (() => {
  const DAY = 864e5, noon = d => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12), add = (d, n) => new Date(d.getTime() + n * DAY);
  const T = t => typeof L === 'function' ? L(t) : t;
  const dkey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  let fmt = null;
  try { fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric' }); } catch (_) {}
  function hij(d) {
    if (!fmt) return null;
    const p = fmt.formatToParts(add(d, Number(S.settings.prayerHijri) || 0)), g = t => parseInt((p.find(x => x.type === t) || {}).value, 10);
    return { m: g('month'), d: g('day'), y: g('year') };
  }
  const log = () => S.settings.fastLog || {};
  function shawwalDone(d) {                                     // fasts logged in the Shawwal that d is in
    let n = 0; for (let i = 0; i <= 31; i++) { const x = add(d, -i), h = hij(x); if (!h || h.m !== 10) break; if (log()[dkey(x)]) n++; }
    return n;
  }
  function reasons(d) {                                         // {no: forbidden, ramadan, list: [reasons]}
    const h = hij(d); if (!h) return { list: [] };
    if ((h.m === 10 && h.d === 1)) return { no: 'Eid al-Fitr: no fasting', list: [] };
    if (h.m === 12 && h.d === 10) return { no: 'Eid al-Adha: no fasting', list: [] };
    if (h.m === 12 && h.d >= 11 && h.d <= 13) return { no: 'Days of Tashreeq: no fasting', list: [] };
    if (h.m === 9) return { ramadan: true, list: ['Ramadan (obligatory)'] };
    const l = [];
    if (h.m === 12 && h.d === 9) l.push('Day of Arafah');
    else if (h.m === 12 && h.d < 9) l.push('First days of Dhul-Hijjah');
    if (h.m === 1 && h.d === 9) l.push("Tasu'a");
    if (h.m === 1 && h.d === 10) l.push('Ashura');
    if (h.d >= 13 && h.d <= 15) l.push('White Days');
    if (h.m === 10 && h.d >= 2 && shawwalDone(add(d, -1)) < 6) l.push('Six of Shawwal');
    if (d.getDay() === 1) l.push('Monday');
    if (d.getDay() === 4) l.push('Thursday');
    return { list: l };
  }
  const say = r => r.no ? T(r.no) : r.list.length ? r.list.map(T).join(' · ') : T('No Sunnah fast');
  const short = d => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  function monthCount(now) {                                    // fasts logged in this Hijri month
    const h = hij(now); if (!h) return 0; let n = 0;
    for (let i = 0; i <= 30; i++) { const x = add(now, -i), hx = hij(x); if (!hx || hx.m !== h.m) break; if (log()[dkey(x)]) n++; }
    return n;
  }
  function tileHtml() {
    const now = noon(new Date()), r0 = reasons(now), r1 = reasons(add(now, 1)), done = !!log()[dkey(now)], h = hij(now);
    let next = ''; let found = 0;
    for (let i = 2; i <= 45 && found < 3; i++) { const d = add(now, i), r = reasons(d); if (r.list.length && !r.ramadan) { found++;
      next += `<div class="fsrow"><span class="fsd">${short(d)}</span><span class="fsr">${say(r)}</span></div>`; } }
    const shaw = h && h.m === 10 ? `<span class="fsline">${T('Six of Shawwal')}: <b>${shawwalDone(now)}</b>/6</span>` : '';
    return `<div class="fswrap"><div class="fs"><div class="fsday${r0.list.length && !r0.no ? ' yes' : ''}${r0.no ? ' no' : ''}"><span class="fslab">${T('Today')}</span><span class="fsbig">${say(r0)}</span></div>
        <div class="fsday${r1.list.length && !r1.no ? ' yes' : ''}${r1.no ? ' no' : ''}"><span class="fslab">${T('Tomorrow')}</span><span class="fsmid">${say(r1)}</span></div></div>
      ${next ? `<div class="fsnext"><span class="fslab">${T('Coming up')}</span>${next}</div>` : ''}
      <div class="fsfoot">${r0.no || r0.ramadan ? '' : `<button type="button" class="rtick fsbtn${done ? ' on' : ''}" data-fast="today" aria-pressed="${done}">${done ? '✓ ' : ''}${T('FASTED TODAY')}</button>`}
        <span class="fsline">${T('This month')}: <b>${monthCount(now)}</b></span>${shaw}</div>
      <p class="fssrc">${T('Source: Riyad as-Salihin, Book of Fasting')}</p></div>`;
  }
  function peek() {
    const now = noon(new Date()), r0 = reasons(now), r1 = reasons(add(now, 1));
    if (r0.list.length && !r0.ramadan) return T('Today') + ': ' + say(r0);
    if (r1.list.length && !r1.ramadan) return T('Tomorrow') + ': ' + say(r1);
    return null;
  }
  async function click() {
    const k = dkey(new Date()), l = { ...log() };
    if (l[k]) delete l[k]; else l[k] = 1;
    const keys = Object.keys(l).sort(); while (keys.length > 400) delete l[keys.shift()];
    S.settings.fastLog = l; if (typeof renderHome === 'function') renderHome();
    try { await RisenDB.setSetting('fastLog', l); } catch (e) { toast('Could not save: ' + e.message); }
  }
  return { tileHtml, peek, click, reasons };
})();
