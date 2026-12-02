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
    const today = noon(new Date()), key = today.toDateString() + '|' + (S.settings.prayerHijri || 0);
    if (memo && memo.key === key) return memo;
    const h = hij(today); if (!h) return (memo = { key, ok: false });
    if (h.m === 9) {                                            // in Ramadan: day N, last day, Eid
      let start = today; while (hij(add(start, -1)).m === 9) start = add(start, -1);
      let eid = today; while (hij(eid).m === 9) eid = add(eid, 1);
      const len = Math.round((eid - start) / DAY), day = Math.round((today - start) / DAY) + 1;
      return (memo = { key, ok: true, during: true, day, len, left: len - day, eid });
    }
    let start = null; for (let i = 1; i <= 400 && !start; i++) { const d = add(today, i), x = hij(d); if (x.m === 9 && x.d === 1) start = d; }
    if (!start) return (memo = { key, ok: false });
    let prevEid = null; for (let i = 0; i <= 400 && !prevEid; i++) { const d = add(today, -i), x = hij(d); if (x.m === 10 && x.d === 1) prevEid = d; }
    const days = Math.round((start - today) / DAY), span = prevEid ? Math.round((start - prevEid) / DAY) : 354;
    return (memo = { key, ok: true, during: false, days, start, frac: Math.max(0, Math.min(1, 1 - days / span)), red: days <= 30 });
  }
  const C = 2 * Math.PI * 42;
  function tileHtml() {
    const r = info(); if (!r.ok) return '<p class="hint">This phone cannot show the Islamic calendar.</p>';
    if (r.during) {
      const off = C - C * r.day / r.len;
      let strip = ''; for (let i = 1; i <= r.len; i++) strip += `<i class="${i < r.day ? 'on' : i === r.day ? 'now' : ''}"></i>`;
      return `<div class="rmd"><div class="rring"><svg viewBox="0 0 96 96" aria-hidden="true"><circle class="dktrack" cx="48" cy="48" r="42"/><circle class="rarc" cx="48" cy="48" r="42" style="stroke-dasharray:${C.toFixed(1)};stroke-dashoffset:${off.toFixed(1)}"/></svg>
        <span class="rin"><small>DAY</small><b>${r.day}</b></span></div>
        <div class="rtx"><span class="rbig">${r.left}<small> DAY${r.left === 1 ? '' : 'S'} LEFT</small></span><span class="rline">Eid al-Fitr expected ${fmtDay(r.eid)}</span></div></div>
        <div class="rstrip" style="grid-template-columns:repeat(${r.len},minmax(0,1fr))">${strip}</div>`;
    }
    const off = C - C * r.frac;
    return `<div class="rmd${r.red ? ' red' : ''}"><div class="rring"><svg viewBox="0 0 96 96" aria-hidden="true"><circle class="dktrack" cx="48" cy="48" r="42"/><circle class="rarc" cx="48" cy="48" r="42" style="stroke-dasharray:${C.toFixed(1)};stroke-dashoffset:${off.toFixed(1)}"/></svg>
      <span class="rin"><b>${r.days}</b><small>DAY${r.days === 1 ? '' : 'S'}</small></span></div>
      <div class="rtx"><span class="rhead">Days to Ramadan</span><span class="rline">Expected ${fmtDay(r.start)}</span></div></div>`;
  }
  function peek() {                                             // the minimized card: one number in the middle
    const r = info(); if (!r.ok) return null;
    return r.during ? { n: r.left, w: 'LEFT', red: false } : { n: r.days, w: r.days === 1 ? 'DAY' : 'DAYS', red: r.red };
  }
  return { tileHtml, peek, info };
})();
