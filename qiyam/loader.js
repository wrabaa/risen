// RISEN · Deen page (Siza's me.html, crescent in the tab bar). It runs QIYAM's OWN code from /noor/ (same site, wrabaa.github.io),
// so every QIYAM release reaches RISEN by itself, with RISEN's look (risen-theme.css) and RISEN's database (../db.js):
// his tasbih, Quran page, azkar, prayer settings and ticks live in RISEN and are in RISEN's backup.
// How: read /noor/index.html, take its body (no scripts), then run its scripts IN ORDER as inline scripts (one go, so the Home never draws
// before the last card file exists), swapping QIYAM's db.js for RISEN's db.js + a small key map.
(async () => {
  const NOOR = '/noor/', boot = document.getElementById('rqBoot');
  // `2026-12-06.4` inside RISEN (a frame on me.html): no back arrow, no second menu (RISEN's own tab bar is right there)
  const EMBED = window.top !== window;
  if (EMBED) document.documentElement.classList.add('rq-embed');
  // QIYAM's own update code (its service worker + "reload when a new version takes over") must not run here: RISEN's releases made this page RESTART by itself
  try { const sw = navigator.serviceWorker; if (sw) { const add = sw.addEventListener.bind(sw); sw.addEventListener = (t, f, o) => { if (t !== 'controllerchange') add(t, f, o); }; sw.register = () => Promise.reject(new Error('RISEN runs QIYAM')); } } catch (_) {}
  // `2026-12-11.4` right after a new QIYAM was found (rqCheck below), every file is fetched FRESH (`?fresh=1`: sw.js then waits for the internet instead of
  // falling back to its kept copy after 3 s), so new and old QIYAM files are never mixed (that broke the card drag on Siza's iPhone)
  let FRESH = false; try { FRESH = sessionStorage.getItem('rq.fresh') === '1'; sessionStorage.removeItem('rq.fresh'); } catch (_) {}
  if (FRESH) document.querySelectorAll('link[href^="/noor/"]').forEach(l => { l.href = l.getAttribute('href') + '?fresh=1'; });      // QIYAM's shared stylesheet too
  const get = u => fetch(FRESH && u.startsWith(NOOR) ? u + '?fresh=1' : u, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.text(); });
  try {
    const doc = new DOMParser().parseFromString(await get(NOOR + 'index.html'), 'text/html');
    const srcs = [...doc.querySelectorAll('script[src]')].map(s => s.getAttribute('src'));
    doc.querySelectorAll('script').forEach(s => s.remove());
    const files = srcs.map(s => s === 'db.js' ? '../code/db.js' : NOOR + s);
    const code = await Promise.all(files.map(get));
    // `2026-12-11.1` (Siza): black & white backgrounds, a different one each time the page opens (and each tap on the crescent, from app-nav.js).
    // To keep only some of them: delete their numbers here (and their lines in ASSETS in ../sw.js).
    const BGS = [1, 2, 3, 4].map(n => `../assets/deen/bg-${n}.jpg`);
    window.rqShuffle = () => {
      let last = -1; try { const v = localStorage.getItem('rq.bg'); if (v != null) last = +v; } catch (_) {}
      let n; do n = Math.floor(Math.random() * BGS.length); while (BGS.length > 1 && n === last);
      try { localStorage.setItem('rq.bg', n); } catch (_) {}
      document.documentElement.style.setProperty('--rq-bg', `url("${BGS[n]}")`);
    };
    rqShuffle();
    // the page: QIYAM's markup, RISEN's top bar touches
    document.body.innerHTML = doc.body.innerHTML;
    const tbar = document.getElementById('tbar');
    if (tbar && !EMBED) tbar.insertAdjacentHTML('afterbegin', '<button class="iconbtn rqback" id="rqBack" type="button" aria-label="Back"><svg class="icon" viewBox="0 0 24 24"><path d="m15 18-6-6 6-6"/></svg></button>');
    const hideWithLabel = el => { if (!el) return; el.classList.add('rq-off'); const p = el.previousElementSibling; if (p && p.classList.contains('label')) p.classList.add('rq-off'); };
    hideWithLabel(document.getElementById('langSeg'));
    const bk = document.getElementById('bkExport'); if (bk) { const box = bk.closest('.bkbtns'); hideWithLabel(box); if (box && box.previousElementSibling) { box.previousElementSibling.classList.add('rq-off'); const l = box.previousElementSibling.previousElementSibling; if (l && l.classList.contains('label')) l.classList.add('rq-off'); } }
    // run the code in order; after RISEN's db.js, rename the three keys that RISEN's own Home also uses
    // `2026-12-11.2` and QIYAM's MUSIC card (its own player, music.js from /noor/) sees only its own songs: they are kept in RISEN's song stores with kind:'qiyam'
    const SHIM = `(()=>{const M={homeOrder:'qHomeOrder',homeCollapsed:'qHomeCollapsed',lang:'qLang'},g=RisenDB.getSettings,s=RisenDB.setSetting;
      RisenDB.getSettings=async()=>{const o=await g(),r={...o};for(const[k,q] of Object.entries(M)){delete r[k];delete r[q];if(q in o) r[k]=o[q];}return r;};
      RisenDB.setSetting=(k,v)=>s(M[k]||k,v);
      const sg=RisenDB.songs,ad=RisenDB.addSong;
      RisenDB.songs=async()=>(await sg()).filter(x=>x.kind==='qiyam');
      RisenDB.addSong=(m,b)=>ad(Object.assign({},m,{kind:'qiyam'}),b);})();`;
    files.forEach((f, i) => {
      const el = document.createElement('script');
      el.textContent = code[i] + (f === '../code/db.js' ? '\n' + SHIM : '') + '\n//# sourceURL=' + f;
      document.body.appendChild(el);
    });
    // RISEN's look for QIYAM's music card (qiyam/player.js)
    { const el = document.createElement('script'); el.textContent = await get('player.js'); document.body.appendChild(el); }
    // `2026-12-11.3` NEW QIYAM RELEASES (Siza: the red months and the Music card never showed). This page is made once and kept while RISEN is open
    // (days on an iPhone), and a QIYAM-only release does not change RISEN's own number, so nothing ever reloaded it. Now it looks at /noor/version.js
    // at every tap on the crescent, every return to the app, every pull to refresh in RISEN and every 10 minutes; a newer number = this page reloads
    // itself (never while a QIYAM song plays, a sheet is open or the cards are being arranged: then at the next look).
    const RUN = self.QIYAM_VERSION;
    window.rqCheck = async () => {
      try {
        const t = await fetch(NOOR + 'version.js?v=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.text() : '');
        const v = (t.match(/QIYAM_VERSION\s*=\s*'([^']+)'/) || [])[1];
        if (!v || !RUN || v === RUN) return false;
        const busy = (window.musicPlaying && window.musicPlaying()) || document.querySelector('.sheet-wrap:not([hidden])') || (document.getElementById('arrBar') && !document.getElementById('arrBar').hidden);
        if (busy) return false;
        try { sessionStorage.setItem('rq.fresh', '1'); } catch (_) {}
        location.reload(); return true;
      } catch (_) { return false; }
    };
    document.addEventListener('visibilitychange', () => { if (!document.hidden) rqCheck(); });
    setInterval(() => rqCheck(), 10 * 60 * 1000);
    setTimeout(() => rqCheck(), 4000);
    const back = () => { try { sessionStorage.setItem('risen.skipIntro', '1'); } catch (_) {} location.href = '../me.html'; };
    if (!EMBED) document.getElementById('rqBack').onclick = back;
    if (EMBED) return;                     // the rest = RISEN's menu for the page opened on its own
    // RISEN's floating menu on this page too (Siza, 4 Dec): taken from RISEN's own page, crescent active; a tab = me.html on that tab
    try {
      const me = new DOMParser().parseFromString(await get('../me.html'), 'text/html'), nav = me.getElementById('tabbar');
      if (nav) {
        nav.querySelectorAll('[hidden]').forEach(t => t.hidden = false);
        nav.querySelectorAll('.tab').forEach(t => t.setAttribute('aria-selected', t.dataset.go === 'deen'));
        nav.classList.add('rqtabs'); nav.style.setProperty('--tabn', 6); nav.style.setProperty('--i', 5);
        document.body.appendChild(nav);
        nav.onclick = e => { const t = e.target.closest('.tab'); if (!t || t.dataset.go === 'deen') return;
          try { sessionStorage.setItem('risen.skipIntro', '1'); sessionStorage.setItem('risen.toTab', t.dataset.view); } catch (_) {}
          location.href = '../me.html'; };
      }
    } catch (_) {}
  } catch (e) {
    if (boot) { boot.classList.add('err'); boot.innerHTML = 'Could not open this page.<br>Check the internet the first time, then it works offline.<br><br><a href="../me.html" style="color:var(--volt)">‹ BACK</a>'; }
  }
})();
