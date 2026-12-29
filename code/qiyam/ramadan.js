// RAMADAN card (.154, Siza's Home only: tile {title:'Ramadan', only:'me'} ABOVE PRAYER in app.js). Days until Ramadan; during Ramadan, the day of the month and
// the days left until Eid. Dates come from the phone's own Islamic calendar (Umm al-Qura, Intl `islamic-umalqura`) moved by Siza's ±day setting from the PRAYER
// sheet (`prayerHijri`, Lebanon often starts a month by moon sighting), so nothing has to be updated each year. Counted in whole calendar days (1 Ramadan = the
// first day of fasting). The last 30 days before Ramadan the number and the ring turn red (`--ramadan-red`). Nothing is stored: no settings of its own.
const Ramadan = (() => {
  const DAY = 864e5;
  const noon = d => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
  const add = (d, n) => new Date(d.getTime() + n * DAY);
  let fmt = null;
  try { fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric' }); } catch (_) {}
  function hij(d) {                                             // {m, d} of the Islamic date of civil day d, with Siza's ± days
    if (!fmt) return null;
    const p = fmt.formatToParts(add(d, Number(S.settings.prayerHijri) || 0)), g = t => parseInt((p.find(x => x.type === t) || {}).value, 10);
    return { m: g('month'), d: g('day') };
  }
  const fmtDay = d => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: d.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined });
  let memo = null;
  function info() {                                             // worked out once per day
    if (S.settings.ramadanPreview) {                            // QIYAM .18: Settings → Preview Ramadan mode = pretend today is day 23 of 30
      const t = noon(new Date()), day = 23, len = 30;
      return { key: 'preview', ok: true, during: true, preview: true, day, len, left: len - day, eid: add(t, len - day + 1), start: add(t, 1 - day) };
    }
    const today = noon(new Date()), key = today.toDateString() + '|' + (S.settings.prayerHijri || 0);
    if (memo && memo.key === key) return memo;
    const h = hij(today); if (!h) return (memo = { key, ok: false });
    if (h.m === 9) {                                            // in Ramadan: day N, last day, Eid
      let start = today; while (hij(add(start, -1)).m === 9) start = add(start, -1);
      let eid = today; while (hij(eid).m === 9) eid = add(eid, 1);
      const len = Math.round((eid - start) / DAY), day = Math.round((today - start) / DAY) + 1;
      return (memo = { key, ok: true, during: true, day, len, left: len - day, eid, start });
    }
    let start = null; for (let i = 1; i <= 400 && !start; i++) { const d = add(today, i), x = hij(d); if (x.m === 9 && x.d === 1) start = d; }
    if (!start) return (memo = { key, ok: false });
    let prevEid = null; for (let i = 0; i <= 400 && !prevEid; i++) { const d = add(today, -i), x = hij(d); if (x.m === 10 && x.d === 1) prevEid = d; }
    const days = Math.round((start - today) / DAY), span = prevEid ? Math.round((start - prevEid) / DAY) : 354;
    return (memo = { key, ok: true, during: false, days, start, frac: Math.max(0, Math.min(1, 1 - days / span)), red: days <= 30 });
  }
  // ---- QIYAM .18 RAMADAN MODE (shown only during Ramadan, or with the preview switch) ----
  // Iftar = Maghrib, Imsak = Fajr − 10 min (from the Prayer card's times). Ticks per day: ramadanLog {'YYYY-MM-DD': {f: fasted, t: taraweeh}}.
  // The 30-day strip: copper = fasted, outline = today, small mark = odd nights of the last 10 (21, 23, 25, 27, 29: seek Laylat al-Qadr).
  const IMSAK_MIN = 10;
  const T = t => typeof L === 'function' ? L(t) : t;
  const dkey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const rlog = () => S.settings.ramadanLog || {};
  const c12 = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return (Math.floor(m / 60) % 12 || 12) + ':' + String(m % 60).padStart(2, '0'); };
  const hm = m => Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0');
  function nextFast(now) {                                      // what is coming: Imsak (night) or Iftar (day)
    const place = prayerPlace(), offs = prayerOffs(), t = Prayer.times(now, place, offs), n = now.getHours() * 60 + now.getMinutes();
    const imsak = t.fajr - IMSAK_MIN;
    if (n < imsak) return { what: 'Imsak', at: imsak, inMin: imsak - n };
    if (n < t.maghrib) return { what: 'Iftar', at: t.maghrib, inMin: t.maghrib - n, imsak };
    const tm = Prayer.times(add(now, 1), place, offs), im2 = tm.fajr - IMSAK_MIN;
    return { what: 'Imsak', at: im2, inMin: 1440 - n + im2, done: true };
  }
  function duringHtml(r) {
    const now = new Date(), nf = nextFast(now), k = dkey(now), today = rlog()[k] || {}, lg = rlog();
    const off = C - C * r.day / r.len;
    let strip = '';
    for (let i = 1; i <= r.len; i++) {
      const d = add(r.start || add(noon(now), 1 - r.day), i - 1), e = lg[dkey(d)] || {}, odd = i >= 21 && i % 2 === 1;
      strip += `<i class="${e.f ? 'on' : ''}${i === r.day ? ' now' : ''}${odd ? ' odd' : ''}${i > r.day ? ' later' : ''}"></i>`;
    }
    const last10 = r.day >= 20, oddTonight = (r.day + 1) % 2 === 1 && r.day + 1 >= 21 && r.day + 1 <= r.len;
    return `<div class="rmd rmode"><div class="rring"><svg viewBox="0 0 96 96" aria-hidden="true"><circle class="dktrack" cx="48" cy="48" r="42"/><circle class="rarc" cx="48" cy="48" r="42" style="stroke-dasharray:${C.toFixed(1)};stroke-dashoffset:${off.toFixed(1)}"/></svg>
        <span class="rin"><small>DAY</small><b>${r.day}</b><small>of ${r.len}</small></span></div>
        <div class="rtx"><span class="rwhat">${T(nf.what)} <em>${c12(nf.at)}</em></span><span class="rcount">${hm(nf.inMin)}</span>
          <span class="rline">${r.left === 0 ? T('Eid tomorrow') : `${r.left} ${r.left === 1 ? T('day') : T('days')} ${T('to Eid')}`}${r.preview ? ' · ' + T('PREVIEW') : ''}</span></div></div>
      <div class="rticks"><button type="button" class="rtick${today.f ? ' on' : ''}" data-rmd="f" aria-pressed="${!!today.f}">${today.f ? '✓ ' : ''}${T('FASTED')}</button>
        <button type="button" class="rtick${today.t ? ' on' : ''}" data-rmd="t" aria-pressed="${!!today.t}">${today.t ? '✓ ' : ''}${T('TARAWEEH')}</button></div>
      <div class="rstrip" style="grid-template-columns:repeat(${r.len},minmax(0,1fr))">${strip}</div>
      ${last10 ? `<div class="rqadr">${oddTonight ? '✦ ' + T('Odd night tonight: seek Laylat al-Qadr') : '✦ ' + T('The last 10 nights')}</div>` : ''}`;
  }
  async function click(b) {
    const k = dkey(new Date()), lg = { ...rlog() }, e = { ...(lg[k] || {}) }, f = b.dataset.rmd;
    e[f] = e[f] ? 0 : 1; lg[k] = e; S.settings.ramadanLog = lg;
    if (typeof renderHome === 'function') renderHome();
    try { await RisenDB.setSetting('ramadanLog', lg); } catch (err) { toast('Could not save: ' + err.message); }
  }
  const active = () => { const r = info(); return !!(r.ok && r.during); };

  const C = 2 * Math.PI * 42;
  function tileHtml() {
    const r = info(); if (!r.ok) return '<p class="hint">This phone cannot show the Islamic calendar.</p>';
    if (r.during) return duringHtml(r);
    const off = C - C * r.frac;
    return `<div class="rmd${r.red ? ' red' : ''}"><div class="rring"><svg viewBox="0 0 96 96" aria-hidden="true"><circle class="dktrack" cx="48" cy="48" r="42"/><circle class="rarc" cx="48" cy="48" r="42" style="stroke-dasharray:${C.toFixed(1)};stroke-dashoffset:${off.toFixed(1)}"/></svg>
      <span class="rin"><b>${r.days}</b><small>DAY${r.days === 1 ? '' : 'S'}</small></span></div>
      <div class="rtx"><span class="rhead">Days to Ramadan</span><span class="rline">Expected ${fmtDay(r.start)}</span></div></div>`;
  }
  function peek() {                                             // the minimized card: one number in the middle
    const r = info(); if (!r.ok) return null;
    return r.during ? { n: hm(nextFast(new Date()).inMin), w: nextFast(new Date()).what === 'Iftar' ? 'IFTAR' : 'IMSAK', red: false } : { n: r.days, w: r.days === 1 ? 'DAY' : 'DAYS', red: r.red };
  }
  return { tileHtml, peek, info, click, active };
})();
