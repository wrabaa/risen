// .151 page → surah / juz table of the standard Madinah Mushaf (Hafs, 604 pages), generated from the quran-meta package (MIT, Tanzil-based data).
const QPAGE_SURAH=[1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 13, 13, 13, 13, 13, 13, 13, 14, 14, 14, 14, 14, 14, 15, 15, 15, 15, 15, 15, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 17, 17, 17, 17, 17, 17, 17, 17, 17, 17, 17, 17, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 19, 19, 19, 19, 19, 19, 19, 19, 20, 20, 20, 20, 20, 20, 20, 20, 20, 21, 21, 21, 21, 21, 21, 21, 21, 21, 21, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 23, 23, 23, 23, 23, 23, 23, 23, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 25, 25, 25, 25, 25, 25, 25, 26, 26, 26, 26, 26, 26, 26, 26, 26, 26, 27, 27, 27, 27, 27, 27, 27, 27, 27, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 29, 29, 29, 29, 29, 29, 29, 29, 30, 30, 30, 30, 30, 30, 31, 31, 31, 31, 32, 32, 32, 33, 33, 33, 33, 33, 33, 33, 33, 33, 33, 34, 34, 34, 34, 34, 34, 34, 35, 35, 35, 35, 35, 35, 36, 36, 36, 36, 36, 37, 37, 37, 37, 37, 37, 37, 38, 38, 38, 38, 38, 38, 39, 39, 39, 39, 39, 39, 39, 39, 39, 40, 40, 40, 40, 40, 40, 40, 40, 40, 41, 41, 41, 41, 41, 41, 42, 42, 42, 42, 42, 42, 42, 43, 43, 43, 43, 43, 43, 44, 44, 44, 45, 45, 45, 45, 46, 46, 46, 46, 47, 47, 47, 47, 48, 48, 48, 48, 48, 49, 49, 50, 50, 50, 51, 51, 51, 52, 52, 53, 53, 53, 54, 54, 54, 55, 55, 55, 56, 56, 56, 57, 57, 57, 57, 58, 58, 58, 58, 59, 59, 59, 60, 60, 60, 61, 62, 62, 63, 64, 64, 65, 65, 66, 66, 67, 67, 67, 68, 68, 69, 69, 70, 70, 71, 72, 72, 73, 73, 74, 74, 75, 76, 76, 77, 78, 78, 79, 80, 81, 82, 83, 83, 85, 86, 87, 89, 89, 91, 92, 95, 97, 98, 100, 103, 106, 109, 112];
const QPAGE_JUZ=[1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 13, 13, 13, 13, 13, 13, 13, 13, 13, 13, 13, 13, 13, 13, 13, 13, 13, 13, 13, 13, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 17, 17, 17, 17, 17, 17, 17, 17, 17, 17, 17, 17, 17, 17, 17, 17, 17, 17, 17, 17, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 19, 19, 19, 19, 19, 19, 19, 19, 19, 19, 19, 19, 19, 19, 19, 19, 19, 19, 19, 19, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 21, 21, 21, 21, 21, 21, 21, 21, 21, 21, 21, 21, 21, 21, 21, 21, 21, 21, 21, 21, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 23, 23, 23, 23, 23, 23, 23, 23, 23, 23, 23, 23, 23, 23, 23, 23, 23, 23, 23, 23, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 25, 25, 25, 25, 25, 25, 25, 25, 25, 25, 25, 25, 25, 25, 25, 25, 25, 25, 25, 25, 25, 26, 26, 26, 26, 26, 26, 26, 26, 26, 26, 26, 26, 26, 26, 26, 26, 26, 26, 26, 27, 27, 27, 27, 27, 27, 27, 27, 27, 27, 27, 27, 27, 27, 27, 27, 27, 27, 27, 27, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 29, 29, 29, 29, 29, 29, 29, 29, 29, 29, 29, 29, 29, 29, 29, 29, 29, 29, 29, 29, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30];
const QSURAH_NAMES=["الفَاتِحة", "البَقَرَة", "آل عِمران", "النِّسَاء", "المَائدة", "الأنعَام", "الأعرَاف", "الأنفَال", "التوبَة", "يُونس", "هُود", "يُوسُف", "الرَّعد", "إبراهِيم", "الحِجر", "النَّحل", "الإسرَاء", "الكَهف", "مَريَم", "طه", "الأنبيَاء", "الحج", "المؤمنُون", "النور", "الفُرقَان", "الشعراء", "النَّمل", "القَصَص", "العَنكبُوت", "الرُّوم", "لُقمَان", "السَّجدة", "الأحزَاب", "سَبإ", "فَاطِر", "يسٓ", "الصَّافَات", "صٓ", "الزُّمَر", "غَافِر", "فُصِّلَت", "الشُّورى", "الزُّخرُف", "الدُّخان", "الجاثِية", "الأحقَاف", "مُحمد", "الفَتح", "الحُجُرَات", "قٓ", "الذَّاريَات", "الطُّور", "النَّجم", "القَمَر", "الرَّحمٰن", "الوَاقِعة", "الحدِيد", "المُجَادلة", "الحَشر", "المُمتَحنَة", "الصَّف", "الجُمعَة", "المُنَافِقُونَ", "التغَابُن", "الطَّلَاق", "التَّحرِيم", "المُلك", "القَلَم", "الحَاقة", "المَعَارج", "نُوح", "الجِن", "المُزمل", "المُدثر", "القِيَامة", "الإنسَان", "المُرسَلات", "النَّبَإ", "النَّازعَات", "عَبَسَ", "التَّكوير", "الانفِطَار", "المُطَففين", "الانشِقَاق", "البُرُوج", "الطَّارق", "الأعلى", "الغَاشِية", "الفَجر", "البَلَد", "الشَّمس", "اللَّيل", "الضُّحى", "الشَّرح", "التِّين", "العَلَق", "القَدر", "البَينَة", "الزَّلزَلة", "العَاديَات", "القَارعَة", "التَّكاثُر", "العَصر", "الهُمَزة", "الفِيل", "قُرَيش", "المَاعُون", "الكَوثر", "الكافِرون", "النَّصر", "المَسَد", "الإخلَاص", "الفَلَق", "النَّاس"];
// QURAN card (.151, Siza's Home only: tile {title:'Quran', only:'me'} under DHIKR in app.js; #quranSheet in index.html). Where he stopped reading, by PAGE of
// the Madinah Mushaf (1–604); the surah and juz come from the table above. +1 PAGE (hold = +5), − one back, the pencil (or the ring) opens the sheet: type a page,
// set a daily goal (pages, 0 = none). No Quran text in the app. Settings: quranPage (1–604), quranGoal, quranDay {date, from} (the page the day started on),
// quranKhatmas (finished khatmas). Past 604 it asks to start a new khatma.
// NOOR .5: two ways to keep your place — BY PAGE (1–604) or BY JUZ (1–30). Setting quranMode 'page' | 'juz'. The place is always kept as a page
// (quranPage); in Juz mode it sits on the first page of the juz, so switching keeps your place. Goals: quranGoal (pages / day), quranGoalJuz (juz / day).
const Quran = (() => {
  const LAST = 604, JUZ = 30, C = 2 * Math.PI * 42;
  const JSTART = []; QPAGE_JUZ.forEach((j, i) => { if (!JSTART[j]) JSTART[j] = i + 1; });          // JSTART[j] = first page of juz j
  const set = (k, v) => { S.settings[k] = v; return RisenDB.setSetting(k, v).catch(e => toast('Could not save: ' + e.message)); };
  const todayKey = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const mode = () => S.settings.quranMode === 'juz' ? 'juz' : 'page';
  const page = () => Math.max(1, Math.min(LAST, Math.round(Number(S.settings.quranPage) || 1)));
  const surah = p => QSURAH_NAMES[QPAGE_SURAH[p - 1] - 1] || '';
  const juz = p => QPAGE_JUZ[p - 1] || 1;
  // QIYAM .18: during Ramadan the daily goal is a khatma in 30 days (20 pages, or 1 juz), then back to his own goal
  const goal = () => (typeof Ramadan !== 'undefined' && Ramadan.active()) ? (mode() === 'juz' ? 1 : 20) : mode() === 'juz' ? Math.max(0, Math.min(30, Math.round(Number(S.settings.quranGoalJuz) || 0))) : Math.max(0, Math.min(60, Math.round(Number(S.settings.quranGoal) || 0)));
  function day() { let d = S.settings.quranDay; if (!d || d.date !== todayKey()) d = { date: todayKey(), from: page() }; return d; }
  const readToday = () => mode() === 'juz' ? Math.max(0, juz(page()) - juz(day().from)) : Math.max(0, page() - day().from);
  const T = t => typeof L === 'function' ? L(t) : t;
  const unit = n => mode() === 'juz' ? T('juz') : (n === 1 ? T('page') : T('pages'));
  const ICON = {
    pen: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>',
    book: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5z"/><path d="M12 6.5v13"/></svg>'
  };
  function tileHtml() {
    const p = page(), jm = mode() === 'juz', j = juz(p), g = goal(), t = readToday(), k = Number(S.settings.quranKhatmas) || 0;
    const frac = jm ? (j - 1) / JUZ : p / LAST, pct = Math.round(frac * 100), off = C - C * frac;
    const today = g ? `${T('Today')} ${t} / ${g} ${unit(g)}${t >= g ? ' ✓' : ''}` : `${T('Today')} ${t} ${unit(t)}`;
    const leftN = jm ? JUZ - j + 1 : LAST - p, left = g ? Math.ceil(leftN / g) : 0;
    const where = jm ? `${T('Juz')} <b>${j}</b> ${T('of')} ${JUZ} · ${T('Page')} ${p}` : `${T('Page')} <b>${p}</b> ${T('of')} ${LAST} · ${T('Juz')} ${j}`;
    return `<div class="qr"><button type="button" class="qring" data-quran="set" aria-label="${T('Change place')}">
        <svg viewBox="0 0 96 96" aria-hidden="true"><circle class="dktrack" cx="48" cy="48" r="42"/><circle class="qarc" cx="48" cy="48" r="42" style="stroke-dasharray:${C.toFixed(1)};stroke-dashoffset:${off.toFixed(1)}"/></svg>
        <span class="qpct">${pct}<small>%</small></span></button>
      <div class="qtx"><span class="qsura" dir="rtl">${esc(surah(p))}</span>
        <span class="qline">${where}</span>
        <span class="qline${g && t >= g ? ' ok' : ''}">${today}</span>
        ${g && leftN > 0 ? `<span class="qline">${T('Finish in')} ${left} ${left === 1 ? T('day') : T('days')}${k ? ' · ' + T('Khatma') + ' ' + (k + 1) : ''}</span>` : (k ? `<span class="qline">${T('Khatma')} ${k + 1}</span>` : '')}</div></div>
      <div class="dktools qtools">
        <button type="button" class="wminus" data-quran="minus" aria-label="${T('Back one')}"${(jm ? j > 1 : p > 1) ? '' : ' disabled'}>&minus;</button>
        <button type="button" class="qplus" data-quran="plus" aria-label="${T('Read one more')}">${ICON.book}${jm ? T('+1 JUZ') : T('+1 PAGE')}</button>
        <button type="button" class="dkbtn" data-quran="set" aria-label="${T('Change place')}">${ICON.pen}</button></div>`;
  }
  const peek = () => mode() === 'juz' ? `${T('Juz')} ${juz(page())} · ${surah(page())}` : `p.${page()} · ${surah(page())}`;
  async function khatmaDone() {
    if (!(await ask({ title: T('Khatma complete'), text: T('You reached the end of the Quran. Start a new khatma from the beginning?'), ok: T('START AGAIN') }))) return false;
    await set('quranKhatmas', (Number(S.settings.quranKhatmas) || 0) + 1); await set('quranDay', { date: todayKey(), from: 1 }); await set('quranPage', 1);
    if (typeof renderHome === 'function') renderHome(); return true;
  }
  async function go(p) {                                       // move to page p (keeps today's starting page)
    const d = day(); if (S.settings.quranDay !== d) await set('quranDay', d);
    if (p > LAST) { await khatmaDone(); return; }
    await set('quranPage', Math.max(1, Math.min(LAST, p)));
    if (typeof renderHome === 'function') renderHome();
  }
  function step(n) {                                           // one step = one page, or one juz in Juz mode
    if (mode() !== 'juz') return go(page() + n);
    const j = juz(page()) + n;
    if (j > JUZ) { const d = day(); if (S.settings.quranDay !== d) set('quranDay', d); return khatmaDone(); }
    return go(JSTART[Math.max(1, j)]);
  }
  let holdT = null, held = false;
  function click(b) {
    const a = b.dataset.quran;
    if (a === 'plus') { if (held) { held = false; return; } step(1); }
    else if (a === 'minus') step(-1);
    else if (a === 'set') openSheet();
  }
  const tiles = document.getElementById('tiles');
  if (tiles) {
    tiles.addEventListener('pointerdown', e => { const b = e.target.closest('[data-quran="plus"]'); if (!b || mode() === 'juz') return; held = false; clearTimeout(holdT);
      holdT = setTimeout(() => { held = true; Motion.pop(b); go(page() + 5); toast(T('+5 pages')); }, 600); });
    ['pointerup', 'pointercancel'].forEach(ev => tiles.addEventListener(ev, () => clearTimeout(holdT), true));
  }
  // the sheet: BY PAGE / BY JUZ, type the place, set the daily goal
  let sMode = 'page';
  function paintMode() {
    document.querySelectorAll('#qMode button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.m === sMode)));
    const jm = sMode === 'juz';
    $('qPlaceL').textContent = jm ? T('Juz (1–30)') : T('Page (1–604, Madinah Mushaf)');
    $('qGoalL').textContent = jm ? T('Daily goal (juz, empty = none)') : T('Daily goal (pages, empty = none)');
    $('qPage').maxLength = jm ? 2 : 3;
  }
  function openSheet() {
    sMode = mode(); paintMode();
    $('qPage').value = sMode === 'juz' ? juz(page()) : page();
    $('qGoal').value = goal() || ''; paintSheet(); $('quranSheet').hidden = false;
  }
  function typedPage() {
    const v = Math.round(Number($('qPage').value));
    if (sMode === 'juz') return v >= 1 && v <= JUZ ? JSTART[v] : null;
    return v >= 1 && v <= LAST ? v : null;
  }
  function paintSheet() { const p = typedPage() || page(); $('qWhere').textContent = surah(p) + ' · ' + T('Juz') + ' ' + juz(p) + (sMode === 'juz' ? ' · ' + T('Page') + ' ' + p : ''); }
  async function closeSheet() {
    const g = Math.max(0, Math.min(sMode === 'juz' ? 30 : 60, Math.round(Number($('qGoal').value) || 0)));
    const p = typedPage(), modeChanged = sMode !== mode();
    document.activeElement.blur(); $('quranSheet').hidden = true;
    if (modeChanged) await set('quranMode', sMode);
    if (g !== goal()) await set(sMode === 'juz' ? 'quranGoalJuz' : 'quranGoal', g);
    if (p && (p !== page() || modeChanged)) { await set('quranDay', { date: todayKey(), from: p }); await set('quranPage', p); }      // typing a place = "I am here", not read: today counts from it
    if (typeof renderHome === 'function') renderHome();
  }
  if (document.getElementById('quranSheet')) {
    $('qPage').addEventListener('input', paintSheet);
    $('qMode').onclick = e => { const b = e.target.closest('[data-m]'); if (!b || b.dataset.m === sMode) return;
      const cur = typedPage() || page(); sMode = b.dataset.m; paintMode();
      $('qPage').value = sMode === 'juz' ? juz(cur) : cur;
      $('qGoal').value = (sMode === 'juz' ? Number(S.settings.quranGoalJuz) : Number(S.settings.quranGoal)) || ''; paintSheet(); };
    $('qDone').onclick = closeSheet;
    $('quranSheet').addEventListener('click', e => { if (e.target === $('quranSheet')) closeSheet(); });
  }
  return { tileHtml, peek, click };
})();
