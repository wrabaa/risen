// RISEN app shell, part 3 of 3 (`2026-12-06.31` split of the old app.js, same code, same order: app.js → app-nav.js → app-settings.js).
// The three files share one global scope (classic scripts), so a name made in one is seen by the next.
// Part 3: Settings, Clear / Reload classes, Reset, Backup (export / import), updates, install pop-up.
  // ---- Settings ----
  const fmtRest=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
  function toast(msg){const t=$('toast'); t.textContent=msg; t.classList.add('show'); clearTimeout(toast.t); toast.t=setTimeout(()=>t.classList.remove('show'),2600)}
  function openSettings(seg){
    Profile.showPane(seg==='info'?'info':'settings');            // the profile page opens on SETTINGS
    $('restVal').textContent=fmtRest(S.settings.restSec);
    $('settings').classList.add('open'); $('settings').setAttribute('aria-hidden','false'); $('settings').scrollTop=0;
    paintRole(); paintPack(); paintBackupAge();
    showVersion();                                  // look again each time Settings opens
    if(typeof Coach!=='undefined') Coach.refresh();               // .124: the Users list (instructor), only on Siza's page for now
  }
  function closeSettings(){
    if(document.activeElement&&document.activeElement.blur) document.activeElement.blur();
    Profile.flush(); $('settings').classList.remove('open'); $('settings').setAttribute('aria-hidden','true'); renderHome(); applyUpdate();
  }
  $('settingsBack').onclick=closeSettings;
  const stepRest=d=>{S.settings.restSec=Math.min(600,Math.max(15,S.settings.restSec+d)); $('restVal').textContent=fmtRest(S.settings.restSec);
    RisenDB.setSetting('restSec',S.settings.restSec).then(()=>savedFlash('setSaved'))};
  $('restMinus').onclick=()=>stepRest(-15);
  $('restPlus').onclick=()=>stepRest(15);
  $('qiyamBtn').onclick=()=>{ S.settings.showQiyam=S.settings.showQiyam===false; applyQiyam();
    RisenDB.setSetting('showQiyam',S.settings.showQiyam).then(()=>savedFlash('setSaved')); };
  $('viewIntro').onclick=()=>{
    $('settings').classList.remove('open'); $('settings').setAttribute('aria-hidden','true');
    app.classList.add('hidden'); intro.classList.remove('hidden');
  };

  // ---- Clear all classes (changing gym): classes, instructors and attendance; the gym workouts stay ----
  // ---- Reload gym schedule: schedule classes go back to the latest file; attendance and your own classes stay ----
  $('reloadClasses').onclick=async()=>{
    if(!(await ask({title:'Reload gym schedule?',text:'Classes from the gym schedule go back to the latest version (name, day, time, studio, instructor). Your attendance history, your notes and the classes you added yourself are kept.',ok:'RELOAD'}))) return;
    let r; try{ r=await Classes.reloadSchedule(); }catch(e){ toast('Could not reload: '+e.message); return; }
    renderHome();
    const extra=[r.added?r.added+' new':'', r.removed?r.removed+' removed':''].filter(Boolean).join(', ');
    toast('Schedule reloaded: '+r.total+' classes'+(extra?' ('+extra+')':''));
  };
  $('recipePackBtn').onclick=()=>Meals.packSettings();          // RISEN recipes: load them, or delete them again (meals.js)
  $('clearClasses').onclick=async()=>{
    if(!(await ask({title:'Delete all classes?',text:'Deletes all classes, instructors and attendance. Use this when you change gym. Your workouts are not affected.',ok:'DELETE ALL CLASSES',danger:true}))) return;
    try{ await RisenDB.clearClasses(); }catch(e){ toast('Could not clear: '+e.message); return; }
    await load(); Classes.reset(); renderHome(); toast('Classes cleared');
  };

  // ---- Reset all data: suggest export, confirm twice, back to first launch ----
  $('resetBtn').onclick=()=>{$('resetSheet').hidden=false};
  $('resetCancel').onclick=()=>{$('resetSheet').hidden=true};
  $('resetExport').onclick=()=>doExport();
  $('resetGo').onclick=async()=>{
    if(!(await ask({title:'Last check',text:"Delete everything on this phone? This can't be undone.",ok:'DELETE EVERYTHING',danger:true}))) return;
    try{ await RisenDB.resetAll(); }catch(e){ toast('Reset failed: '+e.message); return; }
    $('resetSheet').hidden=true; dropDeen(); Gym.reset(); try{ Meals.reset(); Classes.reset(); }catch(e){} if(typeof Music!=='undefined') await Music.reset(); await load(); renderHome();
    $('settings').classList.remove('open'); $('settings').setAttribute('aria-hidden','true');
    app.classList.add('hidden'); intro.classList.remove('hidden'); toast('All data deleted');
  };

  // ---- Backup: export to a file, import from a file ----
  function paintBackupAge(){ const last=S.settings.lastExport, d=last?Math.floor((Date.now()-new Date(last))/864e5):null;
    $('backupAge').textContent=d===null?'Last backup: never':d<1?'Last backup: today':'Last backup: '+d+(d===1?' day':' days')+' ago'; }
  async function exported(){ S.settings.lastExport=new Date().toISOString(); await RisenDB.setSetting('lastExport',S.settings.lastExport); paintBackupAge(); renderHome(); }
  // The backup date is saved ONLY when the phone confirms the file went out (share sheet finished). If the share sheet
  // can't open (it only opens right after a tap, and preparing a big backup can take too long), the prepared file is
  // kept for two minutes so the next tap on Export opens the share sheet at once.
  let readyBackup=null; // {file, at}
  async function shareBackup(file){ // 'done' | 'cancel' | 'fail'
    try{ await navigator.share({files:[file]}); return 'done'; }
    catch(e){ return e&&e.name==='AbortError'?'cancel':'fail'; }
  }
  async function buildBackup(){ // the file is put together piece by piece (db.js), so many photos don't overload the phone
    const blob=await RisenDB.exportBlob();
    return {blob, file:new File([blob],'RISEN-backup-'+dayKey(new Date())+'.json',{type:'application/json'})};
  }
  const canShareFile=f=>{ try{ return !!(navigator.canShare&&navigator.canShare({files:[f]})); }catch(e){ return false; } };
  async function doExport(){
    if(readyBackup&&Date.now()-readyBackup.at<120000){ // second tap: the file is ready, share straight away
      const f=readyBackup.file; readyBackup=null;
      const r=await shareBackup(f);
      if(r==='done') await exported(); else if(r==='fail') toast('Backup not saved. Try again.');
      return;
    }
    readyBackup=null;
    let blob, file; try{ ({blob,file}=await buildBackup()); }
    catch(e){ toast('Backup not saved: '+e.message); return; }
    // `2026-12-06.32` a very big backup (many own clips / photos) can crash Safari when it is restored: say so before saving it
    if(blob&&blob.size>150*1048576&&!(await ask({title:'Very big backup',text:'This backup is '+Math.round(blob.size/1048576)+' MB. Restoring a file this big can make Safari close. Delete some of your own exercise clips or photos to make it smaller, or save it anyway.',ok:'SAVE ANYWAY'}))) return;
    const name=file.name;
    if(canShareFile(file)){ // iPhone: Save to Files
      const r=await shareBackup(file);
      if(r==='done') await exported();
      else if(r==='fail'){ readyBackup={file,at:Date.now()}; toast('Backup is ready. Tap Export backup again to save it.'); }
      return;
    }
    // No share sheet (a computer's browser): plain download
    const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name; document.body.appendChild(a); a.click();
    setTimeout(()=>{URL.revokeObjectURL(a.href); a.remove()},1000); toast('Backup saved'); await exported();
  }
  $('exportBtn').onclick=doExport;
$('importBtn').onclick=()=>{$('importFile').value=''; $('importFile').click()};
  $('importFile').onchange=async()=>{
    const f=$('importFile').files[0]; if(!f) return;
    if(S.settings.activeSession){ $('importFile').value=''; await ask({title:'Workout still open',text:'Open Gym and finish or discard the workout, then import again. Nothing was changed.',ok:'OK',cancel:'Close'}); return; }   // `2026-12-06.18`
    // `2026-12-24.12` a failed import stays on screen with the reason, the file size and the version (a 2.6 s toast was gone before it could be read)
    const fail=why=>ask({title:'Could not restore',text:why+'\n\nFile: '+(f.size/1048576).toFixed(1)+' MB\nRISEN '+($('version').textContent||'version unknown')+'\n\nTake a screenshot of this.',ok:'OK',cancel:'Close'});
    let txt; try{ txt=await f.text() }catch(e){ await fail('This phone could not read the file ('+e.name+'). It may be too big, or not fully downloaded from iCloud.'); return; }
    let b; try{ b=JSON.parse(txt) }catch(e){ await fail(/^\s*\{"app":"RISEN"/.test(txt)?'This phone could not open the whole file ('+e.name+'). It is too big for it, or the copy is incomplete.':'That file is not a RISEN backup.'); return; }
    txt=null;
    if(!b||b.app!=='RISEN'){ await fail('That file is not a RISEN backup.'); return; }
    const when=b.exported?new Date(b.exported).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'an earlier date';
  // Say what is in the file before anything is replaced
  const st=b.stores||{}, cnt=k=>Array.isArray(st[k])?st[k].length:0, plural=(n,w)=>n+' '+w+(n===1?'':w.endsWith('s')?'es':'s');
  const old=b.format===1;
  const inside=old?'':[[cnt('workouts'),'gym day'],[cnt('sessions'),'workout'],[cnt('meds'),'med'],[cnt('classes'),'class'],[cnt('recipes'),'recipe'],[cnt('body'),'body value'],[cnt('waterlogs'),'water day'],[cnt('coffeelogs'),'drink'],[cnt('students'),'user'],[cnt('photos'),'photo'],[b.baking&&Array.isArray(b.baking.photos)?b.baking.photos.length:0,'baking photo']]
    .filter(x=>x[0]).map(x=>plural(x[0],x[1])).join(', ');
  // One RISEN sheet: what is in the file, and a way to save what is on the phone first
  if(old){
    if(!(await ask({title:'Old backup',text:'This backup from '+when+' only holds your name and rest timer. Restore those? Everything else on this phone stays as it is.',ok:'RESTORE'}))) return;
  }else{
    const text='Backup from '+when+'.\n'+(inside?'In this file: '+inside+'.':'This backup is empty.')+'\n\nEverything on this phone will be replaced by it.';
    for(;;){
      const r=await ask({title:'Replace everything?',text,extra:'EXPORT FIRST',ok:'REPLACE EVERYTHING',danger:true});
      if(r==='extra'){ await doExport(); continue; }   // saves what is on the phone now, then asks again
      if(!r) return; break;
    }
  }
  let res; try{ res=await RisenDB.importAll(b); }catch(e){ await fail(e.message==='Not a RISEN backup'?'That file is not a RISEN backup.':e.message||String(e)); return; }
  try{
    dropDeen(); await load(); await Gym.followLibrary({force:true}); await Classes.matchSeed(); // an older backup follows the current exercise list and class ids
    openSettings(); renderHome(); redrawTabUnder(); toast(res&&res.settingsOnly?'Name and rest timer restored':'Backup restored');
  }catch(e){ await ask({title:'Restored, but the screen did not refresh',text:'Close RISEN fully and open it again.\n\n'+(e.message||e),ok:'OK',cancel:'Close'}); }
};

// `2026-12-17.4` (Siza: after Import the Gym week still showed the old, empty program until a day was opened) the tab page that sits under Settings is
// drawn again from the restored data right away, so closing Settings shows it as it is now
function redrawTabUnder(){
  const on=id=>!$(id).hidden;
  try{ if(on('view-gym')) Gym.open(); else if(on('view-meds')) Meds.open(); else if(on('view-classes')) Classes.open(); else if(on('view-meals')) Meals.open(); }catch(e){}
}

if('serviceWorker' in navigator){
    // Check for a new release on launch and each time the app comes back to the foreground
    navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(reg=>{
      document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')reg.update()});
    });
    // When a new release takes over, reload once so the new files show, but never in the middle of something:
    // see applyUpdate() below.
    if(navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange',()=>{ updateWaiting=true; applyUpdate(); });
  }
  // .135: a new release NEVER takes the screen away while you look at it (it used to restart the intro, or throw you from Home back to the intro).
  // It loads (1) when you tap to enter from the intro: the app reloads straight onto Home, no second intro, or (2) when the app goes to the
  // background on a quiet Home (or on the intro): you come back to Home (or the intro) on the new version. Anywhere else it waits for the next of those moments.
  let updateWaiting=false, reloading=false;
  function reloadToHome(){ if(reloading) return; reloading=true; try{ sessionStorage.setItem(SKIP_INTRO,'1'); }catch(e){} location.reload(); }
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) applyUpdate(); });
  function quietNow(){
    if(!intro.classList.contains('hidden')) return true;
    if(typeof Music!=='undefined'&&Music.state().playing) return false;      // `2026-12-06.12` never cut the music on the lock screen
    try{ const f=document.querySelector('iframe.deenframe'); if(f&&f.contentWindow.musicPlaying&&f.contentWindow.musicPlaying()) return false; }catch(e){}      // `2026-12-11.2` nor QIYAM's music
    if(app.classList.contains('resting')) return false;                      // nor a running rest timer
    if($('view-home').hidden) return false;
    if(document.querySelector('.subpage.open,#settings.open,.sheet-wrap:not([hidden]),.pviewer.open')) return false;
    const a=document.activeElement; return !(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName));
  }
  function applyUpdate(){
    if(!updateWaiting||reloading||!document.hidden||!quietNow()) return;
    if(intro.classList.contains('hidden')) reloadToHome(); else { reloading=true; location.reload(); }
  }
  // ---- Install pop-up ----
  // Opened in a browser instead of from the home-screen icon? On iPhone/iPad a Safari tab and the home-screen app keep SEPARATE
  // data, so anything entered in the wrong one looks "missing" in the other. A pop-up shows how to install RISEN:
  //   iPhone/iPad -> 3 illustrated steps (Share -> Add to Home Screen -> open the icon)
  //   Android, and Chrome/Edge on a computer -> one INSTALL RISEN button (the browser's own install prompt)
  //   anything else (no way to install) -> nothing
  // x closes it for this visit. Never shown in the home-screen app.
  const installEnv=(nav=navigator)=>({
    ios:/iPhone|iPad|iPod/.test(nav.userAgent)||(/Macintosh/.test(nav.userAgent)&&nav.maxTouchPoints>1), // an iPad says "Macintosh"
    app:nav.standalone===true||(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)
  });
  let installEvent=null;
  const installClosed=()=>{ try{ return sessionStorage.getItem('risenInstallHide')==='1'; }catch(e){ return false; } };
  const SHARE_ICON='<svg class="icon" viewBox="0 0 24 24"><path d="M12 15V3M8 7l4-4 4 4M7 10H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-1"/></svg>';
  const PLUS_ICON='<svg class="icon" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/></svg>';
  function installHtml(kind){
    const x='<button class="sheet-x" type="button" data-install="x" aria-label="Close"><svg class="icon" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>';
    if(kind==='prompt') return x+'<h2>Install RISEN</h2><p>Put RISEN on your home screen. It opens like an app and works without internet.</p>'
      +'<button class="primary" type="button" data-install="go">INSTALL RISEN</button>';
    const step=(n,ill,title,sub)=>`<li class="istep"><div class="ill">${ill}</div><div class="itxt"><b class="inum">${n}</b><strong>${title}</strong><span>${sub}</span></div></li>`;
    return x+'<h2>Add RISEN to your home screen</h2><p>Do this once. Then RISEN opens like an app and works without internet.</p><ol class="isteps">'
      +step(1,`<div class="ill-bar"><i></i><i></i><span class="ill-hot">${SHARE_ICON}</span><i></i><i></i></div>`,'Tap the Share button','The square with an arrow, in the bar at the bottom or top of the page.')
      +step(2,`<div class="ill-row"><span>Add to Home Screen</span>${PLUS_ICON}</div>`,'Tap Add to Home Screen','Scroll down the list if you do not see it. Then tap Add.')
      +step(3,'<div class="ill-icon"><img src="assets/app/icon-180.png" alt=""><span>RISEN</span></div>','Open RISEN from its icon','Always use the icon, not Safari. Your data lives in the app.')
      +'</ol>';
  }
  function showInstall(kind){ $('installBody').innerHTML=installHtml(kind); $('installBody').dataset.kind=kind; $('installSheet').hidden=false; }
  function hideInstall(){ $('installSheet').hidden=true; $('installBody').innerHTML=''; }
  function closeInstall(){ try{ sessionStorage.setItem('risenInstallHide','1'); }catch(e){} hideInstall(); }
  function installKind(env=installEnv()){ if(env.app) return null; if(env.ios) return 'ios'; return installEvent?'prompt':null; }
  $('installSheet').addEventListener('click',async e=>{
    const t=e.target.closest('[data-install]');
    if(t&&t.dataset.install==='go'){
      const ev=installEvent; installEvent=null; if(!ev) return closeInstall();
      try{ await ev.prompt(); await ev.userChoice; }catch(err){}
      return hideInstall();                                   // installed or declined: the browser has had its say
    }
    if(t||e.target===$('installSheet')) closeInstall();       // x, or a tap outside the pop-up
  });
  addEventListener('beforeinstallprompt',e=>{ e.preventDefault(); installEvent=e; if(!installClosed()&&installKind()==='prompt') showInstall('prompt'); });
  addEventListener('appinstalled',()=>{ installEvent=null; hideInstall(); });
  { const k=installKind(); if(k==='ios'&&!installClosed()) setTimeout(()=>{ if(!installClosed()) showInstall('ios'); },700); }

  // The installed version (small text at the bottom of Settings), to confirm an update arrived. It was sometimes empty in the
  // home-screen app, so it no longer depends on one thing: the cache name is shown at once (fallback), and the running service
  // worker is asked "which version are you?" and its answer, when it comes, replaces it.
  // It shows the version that is RUNNING (the code this page was loaded with), not the newest one that has been downloaded: it is
  // read once, at start, before any update can arrive, and kept. (While an update waits for a quiet moment the worker is already
  // the new one, so asking it later would run ahead of the screens.)
  let runningVersion=null;
  async function showVersion(){
    const el=$('version'), set=v=>{ if(v) el.textContent='v'+v; };
    if(runningVersion) return set(runningVersion);
    let cacheV=null;
    try{ const k=(await caches.keys()).find(n=>n.startsWith('risen-')); if(k){ cacheV=k.slice(6); set(cacheV); } }catch(e){}   // fallback: the cache name
    let said=null;
    try{
      if('serviceWorker' in navigator){
        const sw=navigator.serviceWorker.controller||(await navigator.serviceWorker.ready).active;
        if(sw) said=await new Promise(res=>{ const ch=new MessageChannel(); ch.port1.onmessage=e=>res(e.data&&e.data.version); sw.postMessage('version',[ch.port2]); setTimeout(()=>res(null),3000); });
      }
    }catch(e){}
    set(said);
    runningVersion=said||cacheV;     // fixed from now on (nothing found: stays empty and is tried again)
  }
  showVersion();
// `2026-12-06.20` the page is never left shifted sideways (off-screen sub-pages make it wider than the screen; taps then land beside the finger)
addEventListener('scroll',()=>{ if(scrollX) scrollTo(0,scrollY); },{passive:true});
// the service worker fetches any picture / clip still missing each time the app opens
if('serviceWorker' in navigator) navigator.serviceWorker.ready.then(r=>{ if(r.active) r.active.postMessage('sync'); }).catch(()=>{});
