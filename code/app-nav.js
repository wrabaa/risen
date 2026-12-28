// RISEN app shell, part 2 of 3 (`2026-12-06.31` split of the old app.js, same code, same order: app.js → app-nav.js → app-settings.js).
// The three files share one global scope (classic scripts), so a name made in one is seen by the next.
// Part 2: tabs, swipe between tabs, pull to refresh, Home taps, ENTER / intro, role switch.
  // `2026-12-06.34` ONE copy of these two checks, used by the tab swipe and the pull to refresh (each had its own)
  const typing=()=>{ const a=document.activeElement; return document.body.classList.contains('typing')||!!(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)); };
  const overlay=()=>!!document.querySelector('.subpage.open,#settings.open,.sheet-wrap:not([hidden]),.pviewer.open');
  // ---- Tabs ----
  const TAB_TITLES={home:'Home',gym:'Gym',meals:'Meals',meds:'Supplements',classes:'Classes',deen:'Qiyam'};
  let tabSlide=false;                      // true while a tab swipe changes the page (it slides the pages itself, so show() adds no fade)
  function show(view){
    const wasHome=!$('view-home').hidden, changed=!!document.querySelector('.view:not([hidden]):not(#view-'+view+')');
    document.querySelectorAll('.view').forEach(v=>v.hidden=v.id!=='view-'+view);
    if(changed) $('view-'+view).scrollTop=0;      // `2026-12-21.10` (Siza) every page opens at its TOP (a workout in progress puts its own place back right after, gym.js)
    if(changed&&!tabSlide){ const v=$('view-'+view); v.classList.remove('enter'); void v.offsetWidth; v.classList.add('enter'); setTimeout(()=>v.classList.remove('enter'),400); }   // page change: slide + fade
    if(view!=='classes') $('clsSheet').hidden=true; // the Classes question belongs to the Classes tab only
    if(view==='home'&&!wasHome){ renderHome(); Motion.count($('tiles')); if(loaded) tryStart(); }       // the numbers count up when Home opens (TRY TODAY: only picks when there is no card, e.g. its recipe was just deleted)
    if(view==='home') applyUpdate(); // (.135: only does something while the app is in the background; see applyUpdate)
    $('tbTitle').textContent=TAB_TITLES[view]||'';                                                  // the shared top bar shows the page title
    const tv=t=>t.dataset.view||t.dataset.go, tabs=[...document.querySelectorAll('.tab')].filter(t=>!t.hidden); tabs.forEach(t=>t.setAttribute('aria-selected',tv(t)===view));
    $('tabbar').style.setProperty('--i',Math.max(0,tabs.findIndex(t=>tv(t)===view)));
    document.body.classList.toggle('deenon',view==='deen');          // `2026-12-06.4` QIYAM brings its own top bar          // the glass pill slides to the active tab
  }
  // 2026-12-04.1 DEEN: the crescent tab (me.html only) opens the Deen page qiyam/ (QIYAM's own code in RISEN's look and database)
  // `2026-12-06.4` (Siza: Qiyam loaded again at every tap and sometimes flickered) the Deen page now opens INSIDE the app, in a frame that is made at the
  // first tap and then KEPT for the whole opening: switching tabs never reloads it, the music keeps playing, nothing restarts.
  let deenFrame=null;
  // `2026-12-06.12` after a restore or a reset the Deen frame is thrown away (it kept the old tasbih / azkar / prayer values in memory and wrote them back)
  function dropDeen(){ if(deenFrame){ deenFrame.remove(); deenFrame=null; } if(!$('view-deen').hidden) show('home'); dropBaking(); }
  // `2026-12-17.2` (Siza: the music stopped when Baking opened) BAKING opens INSIDE the app: baking.html in a frame on a full-screen layer over Meals,
  // made at the first tap and KEPT for the whole opening (same idea as the Deen frame), so the page never leaves RISEN and the music keeps playing.
  // Its "<" on the menu (and a swipe back there) calls closeBaking(); inside the frame recipe / category back works as before.
  // A frame has no safe area of its own: the layer hands its top / bottom insets to the frame (--safe-t / --safe-b in baking.css).
  let bakeLayer=null, bakeFrame=null;
  function bakeInsets(){ try{ const d=bakeFrame.contentDocument; if(!d) return; const cs=getComputedStyle(bakeLayer);
      d.documentElement.style.setProperty('--safe-t',cs.paddingTop); d.documentElement.style.setProperty('--safe-b',cs.paddingBottom); }catch(e){} }
  function makeBaking(){
    if(!bakeLayer){ bakeLayer=document.createElement('div'); bakeLayer.id='bakeLayer'; bakeLayer.hidden=true; document.body.appendChild(bakeLayer); }
    if(!bakeFrame){ bakeFrame=document.createElement('iframe'); bakeFrame.className='bakeframe'; bakeFrame.title='Baking'; bakeFrame.src='baking.html?in=risen';
      bakeFrame.addEventListener('load',()=>{ bakeInsets(); try{ const d=bakeFrame.contentDocument;
        d.addEventListener('focusin',()=>document.body.classList.toggle('typing',fieldFocused()));
        d.addEventListener('focusout',()=>setTimeout(()=>document.body.classList.toggle('typing',fieldFocused()),120)); }catch(e){} });
      bakeLayer.appendChild(bakeFrame); }
  }
  // `2026-12-23.7` (Siza: nothing in Baking for minutes) his Home only: the Baking page is prepared unseen a few seconds after RISEN opens, so its pictures
  // come in the background like the other Meals pictures and the first tap shows it ready
  if(HOME_VARIANT==='me') setTimeout(()=>{ if(!updateWaiting&&!reloading) makeBaking(); },6000);
  function openBaking(){
    makeBaking(); bakeInsets();
    bakeLayer.hidden=false; void bakeLayer.offsetWidth; bakeLayer.classList.add('open'); document.body.classList.add('bakeon');
  }
  function closeBaking(){ if(!bakeLayer) return; bakeLayer.classList.remove('open'); document.body.classList.remove('bakeon');
    setTimeout(()=>{ if(bakeLayer&&!bakeLayer.classList.contains('open')) bakeLayer.hidden=true; },320); }
  function dropBaking(){ if(bakeFrame){ bakeFrame.remove(); bakeFrame=null; } closeBaking(); }      // after a restore or a reset (the baking book may have changed)
  window.openBaking=openBaking; window.closeBaking=closeBaking;
  // `2026-12-13.20` (Siza: the crescent showed LOADING… for a few seconds, "it's supposed to be one app") the Deen page is now prepared IN THE BACKGROUND
  // a few seconds after RISEN opens (his Home only): the frame loads unseen in its real place (#view-deen.preload = laid out but invisible), so the first
  // tap on the crescent shows it at once. Nothing else changes: same frame, kept for the whole opening.
  function makeDeen(){ deenFrame=document.createElement('iframe'); deenFrame.className='deenframe'; deenFrame.title='Qiyam'; deenFrame.src='qiyam/?in=risen';
      deenFrame.addEventListener('load',()=>{ try{ const d=deenFrame.contentDocument;        // `2026-12-06.13` its focus changes reach the page (tab bar steps aside, no jump back while typing)
        for(const ev of ['focusin','focusout']) d.addEventListener(ev,()=>document.dispatchEvent(new Event(ev))); }catch(e){} });
      $('view-deen').appendChild(deenFrame); }
  function openDeen(){
    // `2026-12-06.12` a release waiting to load: load it FIRST (straight onto the Deen tab), so the frame never runs newer code than the page around it
    if(!deenFrame&&updateWaiting&&!reloading){ try{ sessionStorage.setItem('risen.toTab','deen'); }catch(e){} reloadToHome(); return; }
    $('view-deen').classList.remove('preload');
    if(!deenFrame) makeDeen();
    else { try{ const w=deenFrame.contentWindow; if(w.rqShuffle) w.rqShuffle(); if(w.rqCheck) w.rqCheck(); }catch(e){} }   // `2026-12-11.1` a new background at every tap; `.3` and a look for a new QIYAM
    show('deen');
  }
  // QIYAM on / off (Siza): Settings > Show Qiyam (his Home only). Off = no crescent and the page is not prepared; nothing is deleted.
  const qiyamOn=()=>HOME_VARIANT==='me'&&S.settings.showQiyam!==false;
  function applyQiyam(){ const on=qiyamOn(), q=$('tabDeen'); if(!q) return;
    q.hidden=!on; $('tabbar').style.setProperty('--tabn',on?6:5);
    const row=$('qiyamBtn'); if(row){ row.hidden=HOME_VARIANT!=='me'; row.setAttribute('aria-checked',on);
      $('qiyamVal').textContent=on?'On':'Off'; $('qiyamVal').style.color=on?'var(--volt)':'var(--muted)'; }
    if(!on){ if(deenFrame){ deenFrame.remove(); deenFrame=null; } $('view-deen').classList.remove('preload'); if(!$('view-deen').hidden) show('home'); }
    const cur=document.querySelector('.view:not([hidden])'); if(cur){ const tabs=[...document.querySelectorAll('.tab')].filter(t=>!t.hidden);
      $('tabbar').style.setProperty('--i',Math.max(0,tabs.findIndex(t=>'view-'+(t.dataset.view||t.dataset.go)===cur.id))); } }
  if(HOME_VARIANT==='me'){
    setTimeout(()=>{ if(!qiyamOn()||deenFrame||updateWaiting||reloading||!$('view-deen').hidden) return; $('view-deen').classList.add('preload'); makeDeen(); },4000); }
  document.querySelector('.tabbar').onclick=e=>{const t=e.target.closest('.tab'); if(!t) return; if(t.dataset.go==='deen'){ openDeen(); return;
    } if(t.dataset.view==='gym') Gym.open(); else if(t.dataset.view==='meds') Meds.open(); else if(t.dataset.view==='classes') Classes.open();
    else if(t.dataset.view==='meals') Meals.open(); else show(t.dataset.view)};
  // The floating tab bar steps aside while a text field is focused (keyboard up), and comes back as soon as none is.
  // The state is never trusted to "focus lost" alone: a field that is redrawn away while still focused (iPhone: tapping a button
  // does not leave the field) sends no such event. So it is simply re-checked on every focus change, tap and redraw.
  const FIELD='input:not([type=file]):not([type=checkbox]):not([type=radio]):not([type=button]),textarea,select';
  // `2026-12-06.13` a field focused INSIDE the Deen frame (QIYAM) counts too: the page then only sees the frame as focused
  function fieldFocused(){ const a=document.activeElement; if(!a||!a.isConnected||!a.matches) return false; if(a.matches(FIELD)) return true;
    if(a.tagName==='IFRAME'){ try{ const i=a.contentDocument&&a.contentDocument.activeElement; return !!(i&&i.matches&&i.matches(FIELD)); }catch(e){} } return false; }
  { const sync=()=>{ document.body.classList.toggle('typing',fieldFocused()); };
    let queued=false; const soon=()=>{ if(queued) return; queued=true; setTimeout(()=>{ queued=false; sync(); },0); };
    document.addEventListener('focusin',sync);
    document.addEventListener('focusout',()=>setTimeout(sync,120));       // moving from one field to the next: no flicker
    for(const ev of ['click','touchend']) document.addEventListener(ev,()=>setTimeout(sync,60),{capture:true,passive:true});
    new MutationObserver(soon).observe(document.body,{childList:true,subtree:true});      // any redraw
    document.addEventListener('visibilitychange',sync); }
  // iPhone keeps the page nudged after the keyboard closes (or after the field it was typing in is redrawn away): every tap then lands a row
  // above or below the finger. This app never scrolls the window itself, so whenever no field is focused the window is put back at the origin.
  { const settle=()=>{ if(fieldFocused()) return;
      const vv=window.visualViewport, off=(window.scrollY||0)+Math.abs(window.scrollX||0)+(document.scrollingElement?document.scrollingElement.scrollTop:0)+(vv?Math.abs(vv.offsetTop||0)+Math.abs(vv.offsetLeft||0):0);
      if(off>0.5) window.scrollTo(0,0); };
    document.addEventListener('focusout',()=>{ setTimeout(settle,80); setTimeout(settle,400); });
    for(const ev of ['click','touchend']) document.addEventListener(ev,()=>setTimeout(settle,120),{capture:true,passive:true});
    if(window.visualViewport){ visualViewport.addEventListener('resize',()=>setTimeout(settle,60)); visualViewport.addEventListener('scroll',()=>setTimeout(settle,60)); }
    window.addEventListener('scroll',()=>setTimeout(settle,60),{passive:true}); }
  $('homeProg').onclick=async()=>{ const b=$('myBody'), show=b.hidden; if(show) await openProgress(); b.hidden=!show; $('homeProg').setAttribute('aria-expanded',show); };      // MY PROGRESS: the last card on Home, opens in place
  // ---- Swipe between tabs (.62) ----
  // On a TAB page a clear sideways swipe moves to the neighbour tab, in tab-bar order (swipe left = the tab to the right, swipe right = the
  // tab to the left; not past Home or Classes). It runs the tab's own opener (the same as a tap on the tab bar) and slides the two pages.
  // It never starts: on inputs, while typing, under a sheet / sub-page / photo viewer, on anything that scrolls sideways by itself
  // (the Classes filter chips), or near the screen edges; vertical scrolling stays native (first move must be clearly sideways).
  const TabSwipe=(()=>{
    const ORDER=['home','gym','meals','meds','classes'], LOCK=10, EDGE=20, MIN=56, FRAC=.2, FLICK_V=.3, SAMPLE_MS=110;
    const BLOCK='input,textarea,select,[contenteditable],[data-noswipe]';
    let st=null, busyUntil=0;
    const current=()=>{ const t=document.querySelector('.tab[aria-selected="true"]'); return t?t.dataset.view:null; };
    const hscroll=(el,root)=>{ for(;el&&el!==root;el=el.parentElement){ if(el.scrollWidth>el.clientWidth+1){ const o=getComputedStyle(el).overflowX; if(o==='auto'||o==='scroll') return true; } } return false; };
    function start(e){
      st=null; if(Date.now()<busyUntil||e.touches.length!==1||app.classList.contains('hidden')) return;
      const view=e.currentTarget, t=e.touches[0], from=current();
      if(!from||view.id!=='view-'+from||e.target.closest(BLOCK)||typing()||overlay()||hscroll(e.target,view)) return;
      if(from==='gym'&&!$('gymLog').hidden) return;                                         // a workout is running: an accidental swipe must never leave it (the tab bar still works)
      if(t.clientX<EDGE||t.clientX>innerWidth-EDGE) return;
      st={x0:t.clientX,y0:t.clientY,locked:false,dx:0,from,samples:[{t:e.timeStamp,x:t.clientX}]};
    }
    function move(e){
      if(!st) return;
      if(e.touches.length!==1){ st=null; return; }
      const t=e.touches[0], dx=t.clientX-st.x0, dy=t.clientY-st.y0;
      if(!st.locked){
        if(Math.abs(dy)>LOCK&&Math.abs(dy)>Math.abs(dx)){ st=null; return; }              // vertical: the page scrolls, we step aside
        if(Math.abs(dx)>LOCK&&Math.abs(dx)>Math.abs(dy)*2) st.locked=true; else return;      // clearly sideways: ours
      }
      if(e.cancelable) e.preventDefault();
      st.dx=dx; st.samples.push({t:e.timeStamp,x:t.clientX});
    }
    function end(e){
      if(!st) return; const s=st; st=null; if(!s.locked||e.type!=='touchend') return;
      const r=s.samples.filter(x=>e.timeStamp-x.t<=SAMPLE_MS), v=r.length<2?0:Math.abs(r[r.length-1].x-r[0].x)/Math.max(1,r[r.length-1].t-r[0].t);
      const dist=Math.abs(s.dx); if(dist<MIN||!(dist>=innerWidth*FRAC||v>=FLICK_V)) return;
      go(s.dx<0?1:-1,s.from);
    }
    function go(dir,from){
      const to=ORDER[ORDER.indexOf(from)+dir]; if(!to) return;                              // no wrap-around
      const old=$('view-'+from), top=old.scrollTop, side=dir>0?'l':'r';
      busyUntil=Date.now()+380; tabSlide=true;
      try{ document.querySelector('.tab[data-view="'+to+'"]').click(); }finally{ tabSlide=false; }       // the tab's own opener
      if(Motion.reduced()) return;
      const nu=$('view-'+to); if(nu.hidden) return;
      old.hidden=false; old.scrollTop=top; old.classList.add('slide-out-'+side); nu.classList.add('slide-in-'+side);
      setTimeout(()=>{ old.classList.remove('slide-out-'+side); nu.classList.remove('slide-in-'+side); if(current()!==from) old.hidden=true; },330);
    }
    document.querySelectorAll('.view').forEach(v=>{
      v.addEventListener('touchstart',start,{passive:true}); v.addEventListener('touchmove',move,{passive:false});
      v.addEventListener('touchend',end,{passive:true}); v.addEventListener('touchcancel',end,{passive:true});
    });
    return {go};
  })();
  // ---- Pull down to refresh (.97) ----
  // On a TAB page, scrolled to the very top, a clear pull DOWN and let go = refresh: GitHub is asked about the recipes and exercise pictures right now
  // (no 10-minute wait), the app checks for a new release, and Home is redrawn. The page is NOT reloaded, so nothing can be lost.
  // It never starts: on inputs, while typing, under a sheet / sub-page / photo viewer, in a running workout, or when the page is not at the top;
  // a sideways move steps aside (tab swipe, swipe back and the Classes chips are untouched). Only transform and opacity move.
  const Pull=(()=>{
    const LOCK=8, ARM=90, MAXY=64, HOLD=44, BLOCK='input,textarea,select,[contenteditable],[data-noswipe]';
    const el=$('ptr'), txt=el.querySelector('.ptrt'), SAY={pull:'Pull to refresh',arm:'Release to refresh',busy:'Updating',done:'\u2713 Updated',off:'No internet'};
    let st=null, busy=false, timer=0;
    const put=s=>{ el.dataset.s=s; txt.textContent=SAY[s]; };
    const place=(y,o)=>{ el.style.setProperty('--py',y+'px'); el.style.setProperty('--po',o); };
    const hide=()=>{ el.classList.add('snap'); place(0,0); clearTimeout(timer); timer=setTimeout(()=>{ el.classList.remove('snap'); if(!busy) put('pull'); },320); };
    function start(e){
      st=null; if(busy||e.touches.length!==1||app.classList.contains('hidden')) return;
      const view=e.currentTarget, sub=view.classList.contains('subpage');
      if(sub){                                                                                // .157 an inner page (not the Azkar page, not a coach's user pages)
        if(!view.classList.contains('open')||document.body.classList.contains('usersopen')||!$('gymLog').hidden) return;
        if(view.scrollTop>0||e.target.closest(BLOCK)||typing()||document.querySelector('.sheet-wrap:not([hidden]),.pviewer.open')) return;
      } else {
        if(view.hidden||view.scrollTop>0||e.target.closest(BLOCK)||typing()||overlay()) return;
        if(view.id==='view-gym'&&!$('gymLog').hidden) return;                                   // a running workout is never disturbed
      }
      el.classList.toggle('sub',sub);
      st={view,x0:e.touches[0].clientX,y0:e.touches[0].clientY,locked:false,dy:0};
    }
    function move(e){
      if(!st) return;
      if(e.touches.length!==1||st.view.scrollTop>0){ st=null; hide(); return; }
      const t=e.touches[0], dx=t.clientX-st.x0, dy=t.clientY-st.y0;
      if(!st.locked){
        if(dy<-LOCK||(Math.abs(dx)>LOCK&&Math.abs(dx)>Math.abs(dy))){ st=null; return; }       // up, or sideways: not ours
        if(dy>2&&dy>Math.abs(dx)*1.5&&e.cancelable) e.preventDefault();                         // `2026-12-06.13` at the very top a clear pull down never lets iPhone bounce the page itself
        if(dy>LOCK&&dy>Math.abs(dx)*1.5){ st.locked=true; el.classList.remove('snap'); clearTimeout(timer); } else return;
      }
      if(e.cancelable) e.preventDefault();
      st.dy=Math.max(0,dy); const y=Math.min(MAXY,st.dy*.5);
      place(y,Math.min(1,y/24)); put(st.dy>=ARM?'arm':'pull');
    }
    async function end(e){
      if(!st) return; const s=st; st=null; if(!s.locked) return;
      if(e.type!=='touchend'||s.dy<ARM){ hide(); return; }
      busy=true; el.classList.add('snap'); place(HOLD,1); put('busy');
      const t0=Date.now(); let ok=true;
      try{ ok=await refresh(); }catch(_){ ok=true; }
      await new Promise(r=>setTimeout(r,Math.max(0,700-(Date.now()-t0))));                  // never a flash too short to read
      put(ok?'done':'off'); await new Promise(r=>setTimeout(r,900));
      busy=false; hide();
    }
    // GitHub (recipes + exercise pictures) now, a look for a new release, then Home is redrawn; never waits longer than 12 s
    async function refresh(){
      if(!navigator.onLine) return false;
      const jobs=[];
      if(window.RepoNow) jobs.push(window.RepoNow());
      if(typeof Music!=='undefined'&&Music.refreshRepo) jobs.push(Music.refreshRepo(true));          // `2026-12-11` new songs in the GitHub music folder
      if('serviceWorker' in navigator) jobs.push(navigator.serviceWorker.getRegistration().then(r=>r&&r.update()));
      try{ const f=document.querySelector('iframe.deenframe'); if(f&&f.contentWindow.rqCheck) jobs.push(f.contentWindow.rqCheck()); }catch(e){}      // `2026-12-11.3` a new QIYAM for the Deen page too
      await Promise.race([Promise.allSettled(jobs),new Promise(r=>setTimeout(r,12000))]);
      // `2026-12-16.9` (Siza: "pull down is only an animation") a pull on Home is YOU asking for the update: if a new release is downloading, wait for it
      // (max 10 s), and when one is ready the app reloads onto Home on the new version right away, instead of waiting for a "quiet moment" that may never come
      try{
        if('serviceWorker' in navigator&&navigator.serviceWorker.controller&&!$('view-home').hidden){
          const r=await navigator.serviceWorker.getRegistration();
          if(r&&(r.installing||r.waiting)&&!updateWaiting) await new Promise(res=>{ navigator.serviceWorker.addEventListener('controllerchange',()=>res(),{once:true}); setTimeout(res,10000); });
          if(updateWaiting){ reloadToHome(); return true; }
        }
      }catch(_){}
      if(typeof Meals!=='undefined') await Meals.tryPrep();
      if(!$('view-home').hidden) drawHome();
      return true;
    }
    document.querySelectorAll('.view,.subpage').forEach(v=>{
      v.addEventListener('touchstart',start,{passive:true}); v.addEventListener('touchmove',move,{passive:false});
      v.addEventListener('touchend',end,{passive:true}); v.addEventListener('touchcancel',end,{passive:true});
    });
    return {refresh};
  })();
  $('tiles').onclick=e=>{
    const cv=e.target.closest('[data-chev]'); if(cv){ toggleTile(cv.dataset.chev); return; }          // the chevron on a card
    if(e.target.closest('[data-wgo]')){ Watch.toggle(); renderHome(); return; }          // the play button on a small WATCH card
    const mu=e.target.closest('[data-music]');                                           // the buttons on the MUSIC card
    if(mu){ const c=mu.dataset.music; if(c==='play') Music.toggle(); else if(c==='next') Music.next(); else if(c==='prev') Music.prev();
      else if(c==='shuffle') Music.setShuffle(!Music.state().shuffle); else if(c==='repeat') Music.setRepeat(!Music.state().repeat);
      else if(c==='look') setLook(mu.dataset.look); else if(c==='set') openSongs(); else if(c==='add'){ openSongs(); $('musicFile').click(); } return; }
    const mt=e.target.closest('.tile.min'); if(mt){ toggleTile(mt.dataset.tile); return; }        // a tap anywhere on a minimized card shows it again (never presses its buttons)
    const w=e.target.closest('[data-water]');                                        // the − and the gear never add a glass
    if(w){ if(w.dataset.water==='minus'&&waterToday()>0){ setWaterToday(waterToday()-1); renderHome(); Motion.count(document.querySelector('.tile.water'),380); } else if(w.dataset.water==='goal') openWaterGoal(); return; }
    const cf=e.target.closest('[data-coffee]');                                        // the − and the gear never add a drink
    if(cf){ if(cf.dataset.coffee==='minus'&&coffeeMonth().length){ removeLastCoffee(); renderHome(); Motion.count(document.querySelector('.tile.coffee'),380); } else if(cf.dataset.coffee==='goal') openCoffeeSheet(); return; }
    if(e.target.closest('[data-tap="coffee"]')){ addCoffee(); renderHome(); Motion.count(document.querySelector('.tile.coffee'),380); return; }
    if(e.target.closest('[data-tap="water"]')){ setWaterToday(waterToday()+1); renderHome(); Motion.count(document.querySelector('.tile.water'),380); return; }
    const m=e.target.closest('[data-tab]'); if(m) return Meds.open();
    if(e.target.closest('[data-tap="try"]')) return Meals.openTry();
    if(e.target.closest('[data-tap="today"]')) Gym.openToday();
    if(e.target.closest('[data-tap="classes"]')) Classes.openToday();
    if(e.target.closest('[data-tap="meds"]')) Meds.open();
  };
  $('tiles').onkeydown=e=>{ if((e.key==='Enter'||e.key===' ')&&e.target.matches('[data-tap]')){ e.preventDefault(); e.target.click(); } };

  // ---- Name: set in Profile > Personal info (profile.js). Until it is set, Home says just "Hello" ----

  // ---- ENTER: intro to Home (intro shows only when the app opens) ----
  // If the phone's storage can't be opened, the app must not look empty (that reads as "my data is gone"): a full-screen
  // message says the data is still there and offers to try again. Nothing else runs, so nothing can be saved over it.
  let loaded=false;
  function storageProblem(title,text,why){
    $('storageFail').querySelector('h2').textContent=title; $('storageFail').querySelector('p').textContent=text;
    $('storageWhy').textContent=why||''; $('storageFail').hidden=false;
  }
  const ready=RisenDB.init().then(load).then(()=>{loaded=true}).catch(e=>{
    console.error(e);
    if(e&&e.blocked) storageProblem('RISEN is open in another window','Close other RISEN windows, then reopen. Your data has not been deleted.');       // the upgrade is waiting for an old window: plain words
    else storageProblem("RISEN can't open your data",'Your data has not been deleted. This usually clears up by itself: close RISEN completely and open it again, or tap the button.',(e&&e.message)||'Unknown error');
    return new Promise(()=>{}); // never continues
  });
  // This window is the OLD one and another RISEN window has just upgraded the data: it lets go of the database (db.js) and asks to be reopened
  addEventListener('risen-db',e=>{ if(e.detail==='savefail') toast('Not saved. Close RISEN fully and reopen it.'); if(e.detail==='closed') storageProblem('RISEN was updated','RISEN was updated in another window. Close this window, then reopen RISEN. Your data has not been deleted.'); });
  $('storageRetry').onclick=()=>location.reload();
  // `2026-12-21.10` (Siza) BACK TO THE APP = HOME, AT THE TOP: after 30 s or more away (a quick look at a message keeps the page), every open page is
  // closed by its own "<" (it saves like a tap), and Home shows from the top. Not during a workout in progress, and not while a question sheet or the photo viewer is open.
  let hiddenAt=0;
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){ hiddenAt=Date.now(); return; }
    if(!loaded||app.classList.contains('hidden')||!hiddenAt||Date.now()-hiddenAt<30000) return;
    if(S.settings.activeSession||document.querySelector('.sheet-wrap:not([hidden]),.pviewer.open')) return;
    [...document.querySelectorAll('.subpage.open')].reverse().forEach(p=>{ const b=p.querySelector('.subtop .iconbtn'); if(b) b.click(); });
    if($('settings').classList.contains('open')) $('settingsBack').click();
    show('home'); $('view-home').scrollTop=0;
  });
  // Back to the front (from another app, or the phone was unlocked): Home shows the current day, doses and next class
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState==='visible'&&loaded&&!app.classList.contains('hidden')&&!$('view-home').hidden) renderHome();
  });
  // TRY TODAY: this opening's recipe is picked once the data is loaded AND every script has run (meals.js comes after this file); asking again is harmless
  const tryStart=()=>{ if(typeof Meals!=='undefined') Meals.tryPrep().then(ok=>{ if(ok) tryReady(); }); };
  ready.then(()=>{ if(document.readyState==='complete') tryStart(); else addEventListener('load',tryStart,{once:true}); });
  // The intro picture is a short looping clip (assets/app/bg.mp4, the still bg.jpg shows first / in Low Power Mode): it plays only while the intro is on screen
  // (.135: an extra intro clip fades in on a second video over bg.mp4 (media.js), so every video of the intro is looked at)
  const introPlay=()=>intro.querySelectorAll('video').forEach(v=>{ if(intro.classList.contains('hidden')||document.hidden) v.pause(); else { const p=v.play(); if(p&&p.catch) p.catch(()=>{}); } });
  new MutationObserver(introPlay).observe(intro,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',introPlay); introPlay();
  // Tap ANYWHERE on the intro enters (the glass ENTER pill is only the hint; it is a real button too, so it works with a keyboard / VoiceOver)
  let entering=false;
  // .135: after an update the app reloads straight onto Home (no second intro): the flag lives for this one reload only
  const SKIP_INTRO='risen.skipIntro';
  let skipIntro=false; try{ skipIntro=sessionStorage.getItem(SKIP_INTRO)==='1'; sessionStorage.removeItem(SKIP_INTRO); }catch(e){}
  // .162 coming back from Baking (its "<" on the menu) lands on the Meals tab, where the Baking card lives
  let toMeals=false; try{ toMeals=sessionStorage.getItem('risen.toMeals')==='1'; sessionStorage.removeItem('risen.toMeals'); }catch(e){}
  // 2026-12-04.3 a tab tapped in the Deen page's menu (qiyam/) lands on that tab
  let toTab=null; try{ toTab=sessionStorage.getItem('risen.toTab'); sessionStorage.removeItem('risen.toTab'); }catch(e){}
  if(skipIntro&&!intro.classList.contains('hidden')){ intro.classList.add('hidden'); app.classList.remove('hidden'); ready.then(()=>{ tryStart(); renderHome(); const tb=toTab&&document.querySelector('.tab[data-view="'+toTab+'"],.tab[data-go="'+toTab+'"]');
    if(toMeals) Meals.open(); else if(tb&&toTab!=='home') tb.click(); else show('home'); }); }
  intro.onclick=async()=>{
    if(updateWaiting){ reloadToHome(); return; }          // .135: a new release is waiting: the tap to enter loads it and lands on Home
    if(entering) return; entering=true;
    try{ await ready; tryStart(); renderHome(); show('home');
    intro.classList.add('hidden'); app.classList.remove('hidden'); Motion.count($('tiles'));
    // `2026-12-06.18` the weekly backup question moved to the Workout done sheet (it used to cover TODAY'S WORKOUT here)
    }finally{ entering=false; }
  };


  // ---- Role (.164): never asked any more. Everyone is a student; the public app's Settings has ONE switch "Instructor mode" (Coach group) that adds Users. ----
  // (`.14.7`: me.html has the switch too, starts On.) Setting `role`: 'instructor' = on, anything else = off. Switching off only hides Users: the users stay.
  const isMe=()=>window.RISEN_HOME==='me';
  // `2026-12-14.7` (Siza) ONE rule on BOTH Homes, with the switch on both: OFF (student) = "Load program from coach", no Users · ON (instructor) = Users,
  // no "Load program from coach". Siza's me.html starts ON when never set (he is the instructor); the friends' app starts OFF.
  window.RisenRole=()=>S.settings.role||(isMe()?'instructor':'');
  function paintRole(){ const inst=RisenRole()==='instructor'; $('loadCoachBtn').hidden=inst; $('loadCoachNote').hidden=inst;
    $('roleVal').textContent=inst?'On':'Off'; $('roleVal').style.color=inst?'var(--volt)':'var(--muted)'; }
  // `2026-12-14.8` (Siza) turning Instructor mode ON asks the code (soft lock for now: 0000, a real per-user code comes later); turning it OFF asks nothing
  const PIN='0000';
  const closePin=()=>{ $('pinIn').blur(); $('pinSheet').hidden=true; };
  $('pinCancel').onclick=closePin;
  $('pinSheet').addEventListener('click',e=>{ if(e.target===$('pinSheet')) closePin(); });
  $('pinIn').addEventListener('input',()=>{ const v=$('pinIn').value.replace(/\D/g,'').slice(0,4); $('pinIn').value=v; $('pinErr').textContent=''; if(v.length<4) return;
    if(v===PIN){ closePin(); setRole('instructor'); return; }
    $('pinIn').value=''; $('pinErr').textContent='Wrong code'; $('pinIn').classList.remove('shake'); void $('pinIn').offsetWidth; $('pinIn').classList.add('shake'); });
  $('roleBtn').onclick=()=>{
    if(RisenRole()==='instructor'){ setRole('student'); return; }
    $('pinIn').value=''; $('pinErr').textContent=''; $('pinSheet').hidden=false; $('pinIn').focus({preventScroll:true});      // focus IN the tap itself: iPhone only opens the keyboard then (a delayed focus is refused)
  };
  async function setRole(r){
    S.settings.role=r;
    try{ await RisenDB.setSetting('role',S.settings.role); }catch(err){ toast('Could not save'); }
    paintRole(); if(typeof Coach!=='undefined') Coach.refresh();
    toast(RisenRole()==='instructor'?'Instructor mode on: Users added below':'Instructor mode off');
  };
  function paintPack(){ const on=S.settings.recipePack==='yes'; $('recipePackBtn').innerHTML='<span>RISEN recipes</span><span style="float:right;color:var(--muted)">'+(on?'Loaded':'Not loaded')+'</span>'; }


// `2026-12-13.21` (Siza: "I open the Gym and the images are loading, as if it was a surprise I came in") the page photos (Gym days, Supplements, Meals, Classes)
// are warmed up quietly a few seconds after RISEN opens, one after another, so a page shows its photos at once. Nothing is kept in memory by this (each
// picture is only read and decoded once, then let go); the files themselves already live in the phone's image cache (ASSETS in sw.js).
setTimeout(async()=>{ const all=[...new Set([...(PAGE_PICS.supps||[]),...(PAGE_PICS.meals||[]),...(PAGE_PICS.classes||[])])];
  for(const u of all.filter(x=>!/\.mp4$/i.test(x))){ try{ const i=new Image(); i.decoding='async'; i.src=u; await i.decode(); }catch(_){} } },2500);
