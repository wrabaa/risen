// RISEN app shell, part 1 of 3 (`2026-12-06.31`: app.js → app-nav.js → app-settings.js, same global scope): data in memory, Home. The tabs live in gym.js, meds.js, classes.js, meals.js;
// helpers every file uses are in shared.js.
  const intro=$('intro'), app=$('app');

  // ---- Data: lives in IndexedDB (db.js). This is an in-memory copy for drawing the screens. ----
  const S={settings:{name:'',restSec:90,waterGoal:10,coffeeName:'Coffee',coffeePrice:3.5},body:[],water:[],coffee:[],routines:[],workouts:[],sessions:[],exercises:[],meds:[],medlogs:[],classes:[],instructors:[],classlogs:[],recipes:[]};
  async function load(){
    [S.settings,S.routines,S.workouts,S.sessions,S.exercises]=await Promise.all([RisenDB.getSettings(),RisenDB.all('routines'),
      RisenDB.all('workouts'),RisenDB.all('sessions'),RisenDB.all('exercises')]);
    [S.meds,S.medlogs]=await Promise.all([RisenDB.all('meds'),RisenDB.all('medlogs')]);
    [S.classes,S.instructors,S.classlogs]=await Promise.all([RisenDB.all('classes'),RisenDB.all('instructors'),RisenDB.all('classlogs')]);
    S.recipes=await RisenDB.all('recipes');
    // `2026-12-06.15` (Siza) the OLD recipes are deleted for good: the first pack's copies (`pack-…`, no `packv`) and anything made before the Meals restart
    // (5 Dec 2026). Runs at every load, so an old backup restored later is cleaned too. The baking book (its own database `risen-baking`) is never touched.
    // `2026-12-06.18` runs ONCE per phone (setting oldRecipesGone), not at every start. Importing an old backup brings its settings, so it runs once more then.
    if(!S.settings.oldRecipesGone){
      const oldRec=r=>r.pack&&r.packv!==2;          // only the old pack's copies: a recipe he typed himself is never deleted
      for(const r of S.recipes.filter(oldRec)){ try{ await RisenDB.deleteRecipe(r.id); }catch(e){} }
      S.recipes=S.recipes.filter(r=>!oldRec(r));
      S.settings.oldRecipesGone=1; try{ await RisenDB.setSetting('oldRecipesGone',1); }catch(e){}
    }
    S.body=await RisenDB.all('body'); S.water=await RisenDB.all('waterlogs'); S.coffee=await RisenDB.all('coffeelogs');
    if(typeof applyQiyam==='function') applyQiyam();       // Settings > Show Qiyam (also after an import or a reset)
  }

  // ---- Schedule helpers ----
  const dayKey=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const isoDay=d=>(d.getDay()+6)%7+1;                       // 1=Mon … 7=Sun
  const activeRoutine=()=>S.routines.find(r=>r.status==='active')||null;
  function routineOn(d){                                    // the routine that was active on that date
    const k=dayKey(d);
    return S.routines.find(r=>dayKey(new Date(r.created))<=k&&(!r.archived||dayKey(new Date(r.archived))>k))||null;
  }
  const wTitle=w=>typeof workoutTitle==='function'?workoutTitle(w):w.name;   // "Chest · Triceps" (gym.js)
  function plannedOn(d){ // workouts scheduled that day, earliest first (a day's plan only counts from the date it got exercises)
    const r=routineOn(d), k=dayKey(d); if(!r) return [];
    return S.workouts.filter(w=>w.routineId===r.id&&(w.days||[]).includes(isoDay(d))&&(w.exercises||[]).length&&!(typeof onlyDayOff==='function'&&onlyDayOff(w))&&(!w.since||w.since<=k))
      .sort((a,b)=>(a.time||'99').localeCompare(b.time||'99')||(a.order||0)-(b.order||0));
  }
  const doneIds=d=>new Set(S.sessions.filter(x=>x.date===dayKey(d)&&x.finishedAt&&!x.extra).map(x=>x.workoutId));
  const skippedIds=d=>new Set(S.sessions.filter(x=>x.date===dayKey(d)&&x.skipped).map(x=>x.workoutId));
  // Planned workouts finished that day whose day plan has changed since (emptied, refilled, other program): a workout that
  // was done stays done, whatever happens to the plan afterwards.
  const keptDone=(list,ids)=>{const p=new Set(list.map(w=>w.id)); return [...ids].filter(id=>!p.has(id)).length};
  function weekDays(){ // Monday to Sunday of this week
    const t=new Date(); t.setHours(0,0,0,0); const mon=new Date(t); mon.setDate(t.getDate()-isoDay(t)+1);
    return [...Array(7)].map((_,i)=>{const d=new Date(mon); d.setDate(mon.getDate()+i); return d});
  }

  // ---- Water (Home only): one record per day in `waterlogs`, a glass = 250 ml, the goal (glasses) is the setting `waterGoal` ----
  const GLASS_L=.25, litres=L=>String(Math.round(L*100)/100);
  const waterGoal=()=>Math.max(1,Math.min(30,Math.round(Number(S.settings.waterGoal)||10)));
  const waterOn=k=>{ const r=S.water.find(w=>w.date===k); return r?r.glasses:0; };
  const waterToday=()=>waterOn(dayKey(new Date()));
  function setWaterToday(n){
    const k=dayKey(new Date()), g=Math.max(0,Math.min(99,n)), r=S.water.find(w=>w.date===k);
    if(r) r.glasses=g; else S.water.push({date:k,glasses:g});
    RisenDB.setWater(k,g).catch(e=>toast('Could not save: '+e.message));
  }

  // The goal sheet (the small gear on the WATER card): glasses per day with − / +, saved at once in the settings record; DONE closes it
  const paintGoal=()=>{ const g=waterGoal(); $('wgN').textContent=g; $('wgL').textContent='= '+litres(g*GLASS_L)+' L a day'; $('wgMinus').disabled=g<=1; $('wgPlus').disabled=g>=30; };
  function openWaterGoal(){ paintGoal(); $('waterSheet').hidden=false; }
  function stepGoal(d){ const g=Math.max(1,Math.min(30,waterGoal()+d)); S.settings.waterGoal=g; RisenDB.setSetting('waterGoal',g).then(()=>savedFlash('wgSaved')).catch(e=>toast('Could not save: '+e.message)); paintGoal(); }
  $('wgMinus').onclick=()=>stepGoal(-1); $('wgPlus').onclick=()=>stepGoal(1);
  $('wgDone').onclick=()=>{ $('waterSheet').hidden=true; renderHome(); };


  // ---- Music (.112, me.html only): player in music.js; the card redraws itself when the player changes, its bar moves without a redraw ----
  const fmtT=s=>{ s=Math.max(0,Math.round(s||0)); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); };
  Music.init({shuffle:()=>S.settings.musicShuffle!==false,setShuffle:v=>{ S.settings.musicShuffle=v; RisenDB.setSetting('musicShuffle',v).catch(()=>{}); },
    repeat:()=>S.settings.musicRepeat===true,setRepeat:v=>{ S.settings.musicRepeat=v; RisenDB.setSetting('musicRepeat',v).catch(()=>{}); },
    repo:{api:'https://api.github.com/repos/wrabaa/risen/contents/music',base:'music/',cache:'risen.music',key:'risen.musicRepo'}}); // `2026-12-11` GitHub songs: the repo's music/ folder;      // `2026-12-11.6` repeat one
  Music.swipe($('tiles'));                                                  // `2026-12-11.6` swipe the cover = next / previous song
  function paintSongs(){                                       // `2026-12-11` phone songs (🗑) + GitHub songs (☁: ⬇ save for offline / ✓ saved)
    const st=Music.state(), l=st.list;
    $('muDelAll').hidden=st.phoneCount<2;          // only worth it with two phone songs or more (GitHub songs are deleted on GitHub)
    const ICON={save:'<svg class="icon" viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',done:'<svg class="icon" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7"/></svg>',del:'<svg class="icon" viewBox="0 0 24 24"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>'};
    const row=s=>{ const mb=(s.size/1048576).toFixed(1)+' MB';
      if(!s.repo) return `<div class="murow"><div class="muname"><b>${esc(s.name)}</b><span>${mb}</span></div><button type="button" class="mudel" data-mdel="${esc(s.id)}" aria-label="Delete ${esc(s.name)}">${ICON.del}</button></div>`;
      const sv=Music.isSaved(s), busy=Music.saving(s.id);
      return `<div class="murow"><div class="muname"><b>${esc(s.name)}</b><span>☁ GitHub · ${mb}${sv?' · Saved':''}</span></div>${busy?'<span class="musave busy" aria-label="Saving">…</span>':sv?`<button type="button" class="musave on" data-munsave="${esc(s.id)}" aria-label="Saved for offline">${ICON.done}</button>`:`<button type="button" class="musave" data-msave="${esc(s.id)}" aria-label="Save for offline">${ICON.save}</button>`}</div>`;
        };
    const all=st.unsaved>1&&st.online?`<button type="button" class="ghost musaveall" data-msaveall>⬇ SAVE ALL FOR OFFLINE (${st.unsaved})</button>`:'';
    $('muList').innerHTML=l.length?all+l.map(row).join(''):'<p>No songs yet.</p>';
    paintLooks();
  }
  // `2026-12-14.5` the WAVE choice at the top of the song sheet: two live previews, tap one = the card shows it at once
  function paintLooks(){ const cur=musicLook(); $('muLook').innerHTML=LOOKS.map(([k,n])=>`<button type="button" class="mulk${k===cur?' on':''}" data-look="${k}" aria-pressed="${k===cur}">${musicWave(true,k)}<span>${n}</span></button>`).join(''); }
  $('muLook').addEventListener('click',e=>{ const b=e.target.closest('[data-look]'); if(!b||b.dataset.look===musicLook()) return;
    S.settings.musicLook=b.dataset.look; RisenDB.setSetting('musicLook',b.dataset.look).catch(()=>{}); paintLooks(); redrawMusic(); });
  const openSongs=()=>{ paintSongs(); $('musicSheet').hidden=false; };
  const closeSongs=()=>{ $('musicSheet').hidden=true; };
  $('muDone').onclick=closeSongs; $('muDone2').onclick=closeSongs;
  $('musicSheet').addEventListener('click',e=>{ if(e.target===$('musicSheet')) closeSongs(); });
  $('muAdd').onclick=()=>$('musicFile').click();
  $('musicFile').onchange=async e=>{
    const files=[...e.target.files]; e.target.value=''; if(!files.length) return;
    toast('Adding '+files.length+' song'+(files.length===1?'':'s')+'…');
    const r=await Music.add(files); paintSongs();
    toast(r.added+' added'+(r.skipped?' · '+r.skipped+' skipped (audio files under 30 MB only)':'')+(r.failed?' · '+r.failed+' could not be saved (is the phone storage full?)':''));
  };
  $('muDelAll').onclick=async()=>{
    const n=Music.state().phoneCount; if(!n) return;
    if(!(await ask({title:'Delete all '+n+' songs?',text:'Every song is deleted from this phone. Songs are not in the backup, so they cannot be restored from it.',ok:'DELETE ALL',danger:true}))) return;
    await Music.removeAll(); paintSongs(); toast('All songs deleted');
  };
  $('muList').onclick=async e=>{
    if(e.target.closest('[data-msaveall]')){ toast('Saving for offline…'); const n=await Music.saveAll(); toast(n+' saved for offline'); return; }
    const sv=e.target.closest('[data-msave]'); if(sv){ if(!(await Music.save(sv.dataset.msave))) toast('Could not save (no internet?)'); return; }
    const us=e.target.closest('[data-munsave]'); if(us){ const s=Music.state().list.find(x=>x.id===us.dataset.munsave); if(!s) return;
      if(!(await ask({title:'Remove the offline copy?',text:s.name+'\nIt stays on GitHub and still plays when there is internet.',ok:'REMOVE'}))) return;
      await Music.unsave(s.id); paintSongs(); return; }
    const b=e.target.closest('[data-mdel]'); if(!b) return; const s=Music.state().list.find(x=>x.id===b.dataset.mdel); if(!s) return;
    if(!(await ask({title:'Delete this song?',text:s.name+'\nIt is deleted from this phone only.',ok:'DELETE',danger:true}))) return;
    await Music.remove(s.id); paintSongs();
  };

  // ONE layout for every tile with a picture (SUPPLEMENTS, CLASSES, COFFEE): a square image flush with the tile's left, top and bottom edges (the tile's corners round it), the head and the text to its right
  const picRow=(pic,text,extra='',tools='',tag='')=>({__pic:true,pic,text,extra,tools,tag});      // (a picture tile: drawn by tileHtml(); the picture is a square flush with the tile's left edge, filling its full height)

  // ---- Coffee (Home only): one record per drink bought {id, date, price} in `coffeelogs`; the month's total is for the current calendar month (it starts again on the 1st, older months stay in the data) ----
  const coffeePrice=()=>Math.max(0,Math.round((Number(S.settings.coffeePrice)||0)*100)/100), coffeeName=()=>String(S.settings.coffeeName||'').trim()||'Coffee';
  const money=n=>'$'+n.toFixed(2);
  const coffeeMonth=()=>{ const k=dayKey(new Date()).slice(0,7); return S.coffee.filter(c=>c.date.slice(0,7)===k).sort((a,b)=>(a.date+a.id).localeCompare(b.date+b.id)); };
  let coffeePic=false; { const im=new Image(); im.onload=()=>{ coffeePic=true; if(typeof loaded!=='undefined'&&loaded&&!$('view-home').hidden) renderHome(); }; im.src='assets/app/coffee.png'; }   // the drink image is a file dropped in later; a cup icon until then
  function addCoffee(){
    const r={id:Date.now().toString(36).padStart(9,'0')+'-'+Math.random().toString(36).slice(2,8),date:dayKey(new Date()),price:coffeePrice()};
    S.coffee.push(r); RisenDB.putCoffee(r).catch(e=>toast('Could not save: '+e.message));
  }
  function removeLastCoffee(){
    const last=coffeeMonth().pop(); if(!last) return;
    S.coffee=S.coffee.filter(c=>c.id!==last.id); RisenDB.deleteCoffee(last.id).catch(e=>toast('Could not save: '+e.message));
  }
  // The coffee sheet (the small gear on the COFFEE card): drink name and price, saved at once, "✓ Saved"; DONE closes it
  const paintCoffee=()=>{ $('cfName').value=S.settings.coffeeName===undefined?'Coffee':S.settings.coffeeName; $('cfPrice').textContent=money(coffeePrice()); $('cfMinus').disabled=coffeePrice()<=0; };
  const saveCoffeeSetting=(k,v)=>{ S.settings[k]=v; RisenDB.setSetting(k,v).then(()=>savedFlash('cfSaved')).catch(e=>toast('Could not save: '+e.message)); };
  function openCoffeeSheet(){ paintCoffee(); $('coffeeSheet').hidden=false; }
  const saveCoffeeName=debounce(()=>saveCoffeeSetting('coffeeName',$('cfName').value.trim()||'Coffee'),350);
  $('cfName').oninput=saveCoffeeName; $('cfName').onkeydown=e=>{ if(e.key==='Enter') $('cfName').blur(); };
  const stepCoffee=d=>{ saveCoffeeSetting('coffeePrice',Math.max(0,Math.round((coffeePrice()+d)*100)/100)); $('cfPrice').textContent=money(coffeePrice()); $('cfMinus').disabled=coffeePrice()<=0; };
  $('cfMinus').onclick=()=>stepCoffee(-.5); $('cfPlus').onclick=()=>stepCoffee(.5);
  $('cfDone').onclick=async()=>{ if(document.activeElement&&document.activeElement.blur) document.activeElement.blur(); await saveCoffeeName.flush(); $('coffeeSheet').hidden=true; renderHome(); };

  // ---- Tiles: add a new tile by adding an entry here ----
  const PLAY=ICONS.play;
  // `2026-12-13.5` (Siza) HOME CARDS IN THE INSIDE-PAGE STYLE: a B&W photo on the right that fades into the card, like the Gym day and Classes cards.
  // One photo per card per app opening (OPEN_SEED), Training by the day's kind (push / pull / rest). Music, Try today and the Coffee logo keep their own look.
  const OPEN_SEED=Math.floor(Math.random()*1000);
  const tbg=(list,k=0)=>list&&list.length?`<img class="tbg" alt="" src="${list[(OPEN_SEED+k)%list.length]}" decoding="async">`:'';
  const gymPics=kind=>(PAGE_PICS.supps||[]).filter(u=>u.includes('-'+kind+'-'));
  const trainKind=w=>{ const lb=(w&&typeof dayLabel==='function'?dayLabel(w):'')||''; if(/PULL|BACK/.test(lb)) return 'pull'; if(/PUSH|CHEST/.test(lb)) return 'push';
    let ps=0,pl=0; for(const it of (w&&w.exercises)||[]){ const m=exerciseInfo(it.exerciseId).muscle; if(/Chest|Shoulders|Triceps/.test(m)) ps++; else if(/Back|Biceps/.test(m)) pl++; } return pl>ps?'pull':'push'; };
  // `2026-12-28.5` (Siza) the record: a black disc behind the cover slides out when a song is loaded, turns while it plays and stops where it is; the needle
  // drops on play and lifts on pause. The card is redrawn often, so every movement is timed from the moment it changed (negative delay), not restarted
  const discAt={on:false,out:false,tOn:-1e9,tOut:-1e9,song:'',pos:0,arm:'rotate(-17.45deg) scale(.9699)',prev:'rotate(-26.38deg) scale(.9541)',tSwap:-1e9};
  const NEEDLE='<svg class="marm" viewBox="0 -20 340 218"><defs><linearGradient id="cy" ><stop offset="0" stop-color="#0a0a0a"/><stop offset="0.5" stop-color="#8d8d8d"/><stop offset="1" stop-color="#0a0a0a"/></linearGradient><radialGradient id="dome" cx=".42" cy=".38" r=".65"><stop offset="0" stop-color="#d8d8d8"/><stop offset="0.35" stop-color="#7c7c7c"/><stop offset="0.75" stop-color="#2c2c2c"/><stop offset="1" stop-color="#0b0b0b"/></radialGradient><radialGradient id="base" cx=".42" cy=".38" r=".65"><stop offset="0" stop-color="#4a4a4a"/><stop offset="0.6" stop-color="#1f1f1f"/><stop offset="1" stop-color="#070707"/></radialGradient></defs><circle cx="309" cy="16" r="17" fill="url(#base)" stroke="#333" stroke-width=".8"/><g class="arm"><rect x="302" y="-6" width="14" height="15" rx="5" fill="url(#cy)"/><path d="M309 16 L291 82 Q290 92 283 100 L268 116" fill="none" stroke="#0c0c0c" stroke-width="8" stroke-linecap="round"/><path d="M309 16 L291 82 Q290 92 283 100 L268 116" fill="none" stroke="#242424" stroke-width="6.8" stroke-linecap="round"/><path d="M309 16 L291 82 Q290 92 283 100 L268 116" fill="none" stroke="#444" stroke-width="5.4" stroke-linecap="round"/><path d="M309 16 L291 82 Q290 92 283 100 L268 116" fill="none" stroke="#6a6a6a" stroke-width="4" stroke-linecap="round"/><path d="M309 16 L291 82 Q290 92 283 100 L268 116" fill="none" stroke="#949494" stroke-width="2.6" stroke-linecap="round"/><path d="M309 16 L291 82 Q290 92 283 100 L268 116" fill="none" stroke="#c4c4c4" stroke-width="1.4" stroke-linecap="round"/><path d="M309 16 L291 82 Q290 92 283 100 L268 116" fill="none" stroke="#eee" stroke-width="0.6" stroke-linecap="round"/><g transform="translate(265 119) rotate(45)"><rect x="-7" y="-11" width="14" height="23" rx="5" fill="url(#cy)" stroke="#000" stroke-width=".8"/><rect x="-7" y="-11" width="14" height="5" rx="2.5" fill="#000" opacity=".35"/><path d="M0 12v6" stroke="#bbb" stroke-width="1.6" stroke-linecap="round"/></g></g><circle cx="309" cy="16" r="9" fill="url(#dome)"/></svg>';
  // `2026-12-28.13` (Siza) the needle follows the song like a real record: it starts at the outer edge and moves in toward the label, whatever the song's length
  const armDeg=m=>{ const p=m.dur?Math.min(1,Math.max(0,(m.pos||0)/m.dur)):0; return 'rotate('+(-17.45+19.36*p).toFixed(2)+'deg) scale('+(.9699+.0332*p).toFixed(4)+')'; };
  // a new song (or the same one starting over): the arm goes out, then comes back to the edge. True when that has just begun
  function armSwap(m){ if(!m.active) return false; const now=performance.now(), again=m.name===discAt.song&&m.dur&&discAt.pos>m.dur-3&&m.pos<3, swap=!!discAt.song&&(m.name!==discAt.song||!!again);
    if(swap){ discAt.tSwap=now; discAt.prev=!discAt.on&&now-discAt.tOn>1500?'rotate(-26.38deg) scale(.9541)':discAt.arm; }
    discAt.song=m.name; discAt.pos=m.pos||0; if(m.playing) discAt.arm=armDeg(m); return swap; }
  function musicDisc(m){
    const now=performance.now();
    if(!!m.playing!==discAt.on){ discAt.on=!!m.playing; discAt.tOn=now; }
    if(!!m.active!==discAt.out){ discAt.out=!!m.active; discAt.tOut=now; }
    armSwap(m); const sw=now-discAt.tSwap<1000;
    const ago=t=>(-Math.min(60,(now-t)/1000)).toFixed(2)+'s';
    return `<div class="mdwrap${discAt.out?' md-out':''}${discAt.on?' md-on':''}${sw?' md-swap':''}" style="--arm:${armDeg(m)};--prev:${discAt.prev};--dsw:${ago(discAt.tSwap)};--don:${ago(discAt.tOn)};--dout:${ago(discAt.tOut)};--dpos:-${((m.pos||0)%1.8).toFixed(2)}s">
      <div class="mdisc" aria-hidden="true"><div class="mspin">${m.art?`<img alt="" src="${esc(m.art)}">`:''}<i></i></div><div class="mshine"></div></div>${NEEDLE}${m.art?`<img class="mart" alt="" src="${esc(m.art)}">`:'<div class="mart ph" aria-hidden="true"></div>'}</div>`;
  }
  const TILES=[
    {title:'Training', label:"Today's workout", tap:'today', html(){          // the whole tile opens today's day in Gym
      const today=new Date(), day=`<div class="wname">${today.toLocaleDateString('en-GB',{weekday:'long'})}</div>`, go=`<span class="play" aria-hidden="true">${PLAY}</span>`;
      const list=plannedOn(today), ids=doneIds(today), sk=skippedIds(today), bg=tbg(gymPics(list.length?trainKind(list[0]):'rest'));
      if(S.settings.activeSession) return bg+`<div>${day}<div class="sub">Workout in progress</div></div>${go}`;
      if(!activeRoutine()) return bg+`<div>${day}<div class="sub">No program yet · tap to build it</div></div>`;
      if(!list.length) return bg+`<div>${day}<div class="sub">${S.workouts.some(w=>w.routineId===activeRoutine().id&&(w.days||[]).includes(isoDay(today))&&typeof onlyDayOff==='function'&&onlyDayOff(w))?'Day off':'Rest day'}</div></div>`;
      const w=list.find(x=>!ids.has(x.id)&&!sk.has(x.id));
      if(!w){ const doneL=list.filter(x=>ids.has(x.id));
        return bg+`<div>${day}<div class="sub">${doneL.length?'Done today ✓ · '+doneL.map(x=>esc(wTitle(x))).join(' · '):'Skipped today'}</div></div>`; }
      const n=(w.exercises||[]).length, lb=typeof dayLabel==='function'?dayLabel(w):'';          // `2026-12-04.6` a named day shows its name big ("PUSH A") instead of the weekday
      return bg+`<div>${lb?`<div class="wname">${esc(lb)}</div>`:day}<div class="sub">${esc(wTitle(w))} · ${n} exercise${n===1?'':'s'}</div></div>${go}`;
    }},
    {title:'Watch', cls:'watch', stack:true, html(){ return '<div class="swslot"></div>'; }},          // `2026-12-28.4` the watch itself, opened in its own place (stopwatch.js)
    {title:'This week', label:'Weekly progress', cls:'weekp', stack:true, html(){          // `2026-12-04.7` (A style): one check circle per day + three real numbers (minutes trained this week, streak, today's exercises)
      const days=weekDays(), today=dayKey(new Date()); let plannedN=0, doneN=0;
      const CK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 12.5 4 4 8-9"/></svg>';
      const cells=days.map(d=>{
        const k=dayKey(d), sk=skippedIds(d), list=plannedOn(d).filter(w=>!sk.has(w.id)), ids=doneIds(d), kept=keptDone(list,ids), dn=list.filter(w=>ids.has(w.id)).length+kept, all=list.length+kept;
        plannedN+=all; doneN+=dn;
        const st=!all?'rest':dn===all?'done':k<today?'miss':k===today?'now':'plan';
        return `<div class="wkd ${st}${k===today?' today':''}"><span>${DAYS[isoDay(d)-1].toUpperCase()}</span><i>${st==='done'?CK:''}</i></div>`;
      }).join('');
      const a=dayKey(days[0]), b=dayKey(days[6]);
      const mins=Math.round(S.sessions.filter(x=>x.finishedAt&&x.startedAt&&x.date>=a&&x.date<=b).reduce((n,x)=>n+Math.max(0,Math.min(240,(new Date(x.finishedAt)-new Date(x.startedAt))/6e4)),0));
      const tl=plannedOn(new Date()).find(w=>!(typeof onlyDayOff==='function'&&onlyDayOff(w))), nEx=tl?(tl.exercises||[]).filter(it=>exerciseInfo(it.exerciseId).muscle!=='Rest').length:0;
      const box=(ic,n,l)=>`<div class="wstat">${ic}<b data-count="${n}">${n}</b><span>${l}</span></div>`;
      return `<div class="wkcount"><b data-count="${doneN}">${doneN}</b>/${plannedN}</div><div class="wkdays">${cells}</div>
        <div class="wstats">${box('<svg class="icon" viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/></svg>',mins,'Minutes')}${box('<svg class="icon" viewBox="0 0 24 24"><path d="M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12"/></svg>',nEx,'Exercises today')}</div>`;
    }},
    {title:'Music', cls:'music', html(){       // .112 (both Homes since .113): his own songs; play / pause / next / back / shuffle; the gear lists the songs, adds and deletes them
      const m=Music.state(), gear=`<div class="wtools"><button type="button" class="wgear" data-music="set" aria-label="Songs"><svg class="icon" viewBox="0 0 24 24"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg></button></div>`;
      if(!m.ready) return gear+`<div class="mbody"><div class="sub">Loading…</div></div>`;
      if(!m.count) return gear+`<div class="mbody"><div class="mname">No songs yet</div><div class="sub">Add your songs from the Files app</div><button class="ghost madd" type="button" data-music="add">+ ADD SONGS</button></div>`;
      const pct=m.dur?Math.min(100,m.pos/m.dur*100):0;
      return gear+`<div class="mbody">${m.art?`<img class="mpbg" alt="" src="${esc(m.art)}">`:''}<div class="mhead" data-noswipe>${m.art||m.active?musicDisc(m):''}<div class="mtxt"><div class="mname${m.playing?' on':''}">${esc(m.active?m.name:'Your songs')}</div>
        <div class="msub">${m.count} song${m.count===1?'':'s'} · Shuffle ${m.shuffle?'on':'off'}</div></div></div>
        <div class="mctl"><button type="button" class="mbtn sh${m.shuffle?' on':''}" data-music="shuffle" aria-label="Shuffle"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 3h5v5"/><path d="M4 20 21 3"/><path d="M21 16v5h-5"/><path d="M15 15l6 6"/><path d="M4 4l5 5"/></svg></button>
          <button type="button" class="mbtn" data-music="prev" aria-label="Previous song"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 20 9 12l10-8z" fill="currentColor"/><path d="M5 19V5"/></svg></button>
          <button type="button" class="mbtn big" data-music="play" aria-label="${m.playing?'Pause':'Play'}">${m.playing?'<svg class="icon" viewBox="0 0 24 24"><path d="M8 5v14M16 5v14" stroke-width="3.2"/></svg>':'<svg class="icon" viewBox="0 0 24 24"><path d="M7 4.5 19 12 7 19.5z" fill="currentColor"/></svg>'}</button>
          <button type="button" class="mbtn" data-music="next" aria-label="Next song"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4l10 8-10 8z" fill="currentColor"/><path d="M19 5v14"/></svg></button>
          <button type="button" class="mbtn rp${m.repeat?' on':''}" data-music="repeat" aria-label="Repeat one"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/><path d="M11.5 10.5 13 9.5v5" stroke-width="1.8"/></svg></button></div>
        <div class="mscr">${musicWave(m.playing)}</div><div class="mlamps" aria-hidden="true">${Array.from({length:10},(_,k)=>`<i style="--o:${lamp(pct,k)}"></i>`).join('')}</div><div class="mtimes"><span class="mpos">${fmtT(m.pos)}</span><span>${m.dur?fmtT(m.dur):''}</span></div></div>`;
    }},
    {title:'Water', tap:'water', cls:'water', html(){       // tap anywhere on the tile = one more glass (250 ml); − takes the last one back; the gear sets the goal
      const g=waterToday(), goal=waterGoal(), L=g*GLASS_L, shown=Math.min(g,goal), extra=Math.max(0,g-goal);
      // one small glass per glass of the goal (lime = drunk, outline = still to go); wrapped into evenly filled rows when they do not fit on one line; over the goal: +N at the end
      const cap=Math.max(1,Math.floor((($('tiles').clientWidth||335)-40-(extra?40:0)+6)/28)),       // (room kept for the +N)
         rows=Math.ceil(goal/cap), per=Math.ceil(goal/rows);
      let glasses=''; for(let r=0;r<rows;r++){ let cells='';
        for(let k=r*per;k<Math.min(goal,(r+1)*per);k++) cells+=`<svg class="wg${k<shown?' on':''}" viewBox="0 0 22 30" aria-hidden="true"><path d="M2 2.5h18l-2.2 21a4 4 0 0 1-4 3.5H8.2a4 4 0 0 1-4-3.5z"/></svg>`;
        if(r===rows-1&&extra) cells+=`<span class="wover">+${extra}</span>`; glasses+=`<div class="wgrow">${cells}</div>`; }
      return `<div class="wtools"><button type="button" class="wminus" data-water="minus" aria-label="Delete a glass"${g?'':' disabled'}>&minus;</button><button type="button" class="wgear" data-water="goal" aria-label="Water goal"><svg class="icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg></button></div>
        <div class="wbody"><div class="wline"><div class="big"><span data-count="${L}" data-dec="2">${litres(L)}</span><small> L</small></div><div class="wcount">${g} of ${goal} glasses</div></div>
        <div class="wglasses" role="img" aria-label="${g} of ${goal} glasses">${glasses}</div></div>`;
    }},
    {title:'Coffee', tap:'coffee', cls:'coffee', html(){       // tap anywhere on the card = one more drink at the current price; − takes the last one of this month back; the gear sets the name and the price
      const list=coffeeMonth(), total=list.reduce((n,c)=>n+(Number(c.price)||0),0), month=new Date().toLocaleDateString('en-GB',{month:'long'});
      const pic=`<div class="tpic">${coffeePic?'<img alt="" src="assets/app/coffee.png">':'<svg class="icon" viewBox="0 0 24 24"><path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17"/><path d="M8 3v2M12 3v2"/></svg>'}</div>`;
      return picRow(pic,`<div class="big">$<span data-count="${total}" data-dec="2" data-fix="2">${total.toFixed(2)}</span></div><div class="sub">${list.length} ${list.length===1?'cup':'cups'} · ${month}</div>`,'',`<div class="wtools"><button type="button" class="wminus" data-coffee="minus" aria-label="Delete the last drink"${list.length?'':' disabled'}>&minus;</button><button type="button" class="wgear" data-coffee="goal" aria-label="Coffee name and price"><svg class="icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg></button></div>`);
    }},
    {title:'Supplements', tap:'meds', html(){ // the whole tile opens the SUPPLEMENTS tab (meds.js)
      if(typeof Meds==='undefined') return '';
      const s=Meds.homeInfo();
      if(!s.hasMeds) return tbg(PAGE_PICS.supps,3)+`<div><div class="wname">Nothing added yet</div><div class="sub">Add them in Supplements</div></div><button class="ghost" data-tab="meds">ADD</button>`;
      if(!s.total) return tbg(PAGE_PICS.supps,3)+`<div><div class="wname">No doses today</div><div class="sub">Nothing scheduled</div></div>`;
      // the next dose only: its box photo on the left (the shared picture layout), name and time, and the taken/total count
      const p=s.pick, when=!p?'':s.kind==='due'?p.t+' · due':s.kind==='later'?'At '+p.t:s.kind==='tomorrow'?'Tomorrow · '+p.t:'Earlier today · '+p.t;
      const count=`<div class="tcount"><span data-count="${s.taken}">${s.taken}</span><small>/${s.total}</small></div>`;
      if(!p) return tbg(PAGE_PICS.supps,3)+`<div><div class="wname ok">All done today ✓</div></div>${count}`;
      // `2026-12-14.13` (Siza) the taken/total count sits on the LEFT under the time (it floated over the box photo on the right and could not be read)
      return picRow(`<div class="tpic" data-mphoto="${esc(p.m.id)}">${Meds.thumbHtml(p.m.id)}</div>`,`<div class="wname">${esc(p.m.name)}</div><div class="sub">${esc(when)}</div>${count.replace('class="tcount"','class="tcount tbelow"')}`);
    }},
    {title:'Try today', tap:'try', cls:'tryit', show(){ return typeof Meals!=='undefined'&&!!Meals.tryInfo(); }, html(){      // one recipe with a picture, picked when the app opens; the whole card opens it (meals.js: tryInfo / openTry)
      const t=Meals.tryInfo(); if(!t) return '';
      return `<img class="tryimg" alt="" decoding="sync" src="${esc(t.url)}"><div class="trytxt"><div class="trynm">${esc(t.name)}</div><div class="sub">${esc(t.cat)}${t.kcal?' · '+t.kcal+' kcal':''}</div></div><span class="trygo">TRY IT</span>`;
    }},
    {title:'Classes', tap:'classes', html(){        // the whole tile opens today's classes
      if(typeof Classes==='undefined') return '';
      if(!S.classes.length) return tbg(PAGE_PICS.classes,5)+`<div><div class="wname">No classes yet</div><div class="sub">Add them in Classes</div></div>`;
      const n=Classes.next();
      if(n.none) return tbg(PAGE_PICS.classes,5)+`<div><div class="wname">${n.none==='today'?'No classes today':'No more classes today'}</div></div>`;
      // `2026-12-16.4` an instructor with no photo (Cesar, Hanin, Hassan, or TBA): the Classes page's own gym picture, the same one its header shows, never bare initials
      const cpic=n=>`<div class="tpic">${Classes.hasPhoto(n.i)||!pagePic('classes',n.dayOffset||0)?Classes.avatar(n.i):`<img alt="" src="${esc(pagePic('classes',n.dayOffset||0))}">`}</div>`;
      const star=n.star?`<span class="tstar" aria-label="My class">${ICONS.star}</span>`:'', who=esc(n.i?n.i.name.split(' ')[0]:'TBA');
      if(n.dayOffset){                                   // nothing left today: the next class on the next day that has one, with its day in front
        const when=new Date(); when.setDate(when.getDate()+n.dayOffset);              // Tomorrow, then the weekday for the next five days, then the date (so "Sat" never reads as today)
        const day=n.dayOffset===1?'Tomorrow':n.dayOffset<=6?DAYS[n.day-1]:when.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'}).replace(',','');
        return picRow(cpic(n),`<div class="wname">${star}${esc(n.c.name)}</div><div class="sub">${day} · ${esc(n.c.time)} · ${who}</div>`);       // the day first on the small line, so a long class name keeps its two lines
      }
      // a class running now: a red LIVE tag at the right end of the tile's head line (not on the photo) and the name alone (no "Now:"); otherwise "Next: NAME"
      return picRow(cpic(n),`<div class="wname">${star}${n.now?'':'Next: '}${esc(n.c.name)}</div><div class="sub">${esc(n.c.time)} · ${who}</div>`,'','',n.now?'<span class="livetag">LIVE</span>':'');
    }},
    {title:'Week summary', stack:true, html(){ // this week (Mon–Sun) at a glance: three small rings, one per section
      const wk=weekDays(), a=dayKey(wk[0]), b=dayKey(wk[6]), inWeek=k=>k>=a&&k<=b;
      const workouts=S.sessions.filter(x=>x.finishedAt&&inWeek(x.date)).length;       // every finished workout, extra ones too
      const m=typeof Meds==='undefined'?{taken:0,total:0}:Meds.week();                // doses due up to today
      const classes=S.classlogs.filter(l=>inWeek(l.date)).length;
      // how full each ring is: workouts done of those planned this week · doses taken of those due · classes attended of the
      // starred ones (with none starred, a ring is full as soon as there is one)
      let planned=0; for(const d of wk){ const sk=skippedIds(d); planned+=plannedOn(d).filter(w=>!sk.has(w.id)).length; }
      const upTo=wk.filter(d=>dayKey(d)<=dayKey(new Date())), wDrunk=upTo.reduce((n,d)=>n+waterOn(dayKey(d)),0), wGoal=waterGoal()*upTo.length;      // glasses from Monday up to today against the goal for those days
      const starred=S.classes.filter(c=>c.star).length, share=(n,of)=>of?Math.min(1,n/of):(n>0?1:0);
      const C=2*Math.PI*26, ring=(frac,inner,label)=>`<div class="wring"><div class="ring3"><svg viewBox="0 0 64 64" aria-hidden="true"><circle class="rtrack" cx="32" cy="32" r="26"/>
        <circle class="rfill" cx="32" cy="32" r="26" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-frac)}" data-ring="${frac}" transform="rotate(-90 32 32)"/></svg><div class="rn"><span>${inner}</span></div></div><span>${label}</span></div>`;
      return `<div class="wsum">${ring(share(workouts,planned),`<span data-count="${workouts}">${workouts}</span>`,'Workouts')}${ring(share(m.taken,m.total),`<span data-count="${m.taken}">${m.taken}</span><small>/${m.total}</small>`,'Supplements')}${ring(share(classes,starred),`<span data-count="${classes}">${classes}</span>`,'Classes')}${ring(share(wDrunk,wGoal),`<span data-count="${wDrunk}">${wDrunk}</span><small>/${wGoal}</small>`,'Water')}</div>`;
    }},
    {title:'Progress', label:'My progress', html(){ return '<div id="myBody"></div>'; }},      // `2026-12-28.11` (Siza) a card like the others: number, arrow, can be moved
  ];
  const fillProgress=()=>{ if($('myBody')&&typeof openProgress==='function') openProgress(); };
  let homeDrawn=false, homeDay=dayKey(new Date()), lastTiles='';      // lastTiles: what the cards showed at the last full draw ('' = redraw next time)
  const tileText=html=>html.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();       // what a tile SAYS (to tell whether it really changed)
  const tileSaid={};
  const HOME_VARIANT=window.RISEN_HOME||'friends';           // .107: index.html = 'friends', me.html = 'me' (Siza's own Home). A tile with `only:'me'` appears only on me.html
  const shown=t=>(!t.only||t.only===HOME_VARIANT)&&(!t.show||t.show());                   // a tile with a `show()` appears only while it says so (the numbers then close up)
  const tileNo=i=>1+TILES.slice(0,i).filter(shown).length;
  const collapsed=t=>t.title==='Watch'?!S.settings.watchOpen:t.title==='Progress'?!S.settings.progOpen:(S.settings.homeCollapsed||[]).includes(t.title);     // (the WATCH card starts small)
                       // .114: a card can be made small (only its title line) and back, per phone, remembered
  // `2026-12-13.15` THE MUSIC WAVE: thin lime bars, tall in the middle, low at the ends; they move only while a song plays (transform only, still under reduced motion)
// `2026-12-13.18` (Siza: "more watery, 2027") THE LIQUID WAVE: three soft lime sine lines that flow sideways at different speeds and breathe in height while a song plays;
  // still and almost flat when paused. Only transform moves. (The bar wave of `.15` is kept below as musicBars, to go back to if Siza prefers it.)
  const WAVES=[[60,6,.95,1.6,'2.6s',''],[42,4.5,.55,1.2,'1.9s',' rev'],[95,8,.3,1,'4.2s','']].map(([P,A,o,w,t,r])=>{ let d='';
    for(let x=0;x<=200+P*2;x+=2) d+=(x?'L':'M')+x+' '+(14+A*Math.sin(x/P*2*Math.PI)).toFixed(2);
    return `<g class="wl${r}" style="--p:-${P*2}px;--t:${t}"><path d="${d}" stroke-opacity="${o}" stroke-width="${w}"/></g>`; }).join('');
  // `2026-12-14.5` (Siza) he chooses: LIQUID wave (.18, default) or BARS (.15), in the song sheet; setting `musicLook`
  const LOOKS=[['liquid','Liquid wave'],['bars','Bars'],['silver','Glitter']], musicLook=()=>LOOKS.some(l=>l[0]===S.settings.musicLook)?S.settings.musicLook:'liquid';
  // `2026-12-28.9` (Siza, on test: keep or remove) GLITTER (key silver) = his particle-wave clip, tinted lime, sides faded to black, plays only while a song plays; picked in the song sheet (the ♫ button) only
  const stillOnly=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  function musicSilver(on){ return `<div class="msil${on?' on':''}" aria-hidden="true"><video muted loop playsinline${on&&!stillOnly()?' autoplay':''} preload="auto" poster="assets/app/wave-silver.jpg" src="assets/app/wave-silver.mp4"></video></div>`; }
  document.addEventListener('visibilitychange',()=>{ if(!document.hidden&&!stillOnly()) document.querySelectorAll('.msil.on video').forEach(v=>v.play().catch(()=>{})); });
  function musicWave(on,look){ const k=look||musicLook(); return k==='bars'?musicBars(on):k==='silver'?musicSilver(on):musicLiquid(on); }
  function musicLiquid(on){ return `<div class="mliq${on?' on':''}" aria-hidden="true"><span><svg viewBox="0 0 200 28" preserveAspectRatio="none">${WAVES}</svg></span></div>`; }
  function musicBars(on){ let b='';
    for(let k=0;k<44;k++){ const x=k/43, env=Math.sin(Math.PI*x)**1.4, h=Math.max(.14,env*(.45+.55*Math.abs(Math.sin(k*1.7)*Math.cos(k*.63))));
    b+=`<i style="--h:${h.toFixed(2)};--d:-${((k*137)%900)/1000}s"></i>`; } return `<div class="mwave${on?' on':''}" aria-hidden="true">${b}</div>`; }
  const MI={list:'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h12M4 11h12M4 16h7"/><path d="M15 15.5v5l4.5-2.5z" fill="currentColor"/></svg>',prev:'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 20 9 12l10-8z" fill="currentColor"/><path d="M5 19V5"/></svg>',next:'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4l10 8-10 8z" fill="currentColor"/><path d="M19 5v14"/></svg>',play:'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5 19 12 7 19.5z" fill="currentColor"/></svg>',pause:'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14" stroke-width="3.2"/></svg>'};
  const CHEV='<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  // .117 the PEEK: what a minimized card still says, in one short line at the right of its title (nothing for Try today / This week / Week summary)
  function peekOf(t){
    try{
      const e=x=>esc(String(x));
      if(t.title==='Training'){
        if(S.settings.activeSession) return {html:'In progress'};
        if(!activeRoutine()) return null;
        const today=new Date(), list=plannedOn(today); if(!list.length) return {html:'Rest'};
        const ids=doneIds(today), sk=skippedIds(today), w=list.find(x=>!ids.has(x.id)&&!sk.has(x.id));
        if(!w) return {html:'Done ✓'};
        const lb=typeof dayLabel==='function'?dayLabel(w):''; if(lb) return {html:e(lb)};
        return {html:e(wTitle(w).split(' · ').slice(0,3).join(' · '))};
      }
      if(t.title==='Supplements'&&typeof Meds!=='undefined'){ const s=Meds.homeInfo(); if(!s.hasMeds||!s.total) return null; return s.pick?{html:e(s.pick.m.name)}:{html:'All done ✓'}; }
      if(t.title==='Water'){ const g=waterToday(), goal=waterGoal(); return g>=goal?{html:'Done ✓'}:{html:(goal-g)+' to go'}; }
      if(t.title==='Coffee'){ const total=coffeeMonth().reduce((n,c)=>n+(Number(c.price)||0),0); return {html:'$'+total.toFixed(2)}; }
      if(t.title==='Classes'&&typeof Classes!=='undefined'){ if(!S.classes.length) return null; const n=Classes.next(); return n.none?null:{html:e(n.c.name)}; }
    }catch(_){}
    return null;
  }
  function tileHtml(t,i){                            // one tile; a picture tile has the image flush left over the tile's full height, the head and the text to its right
    const min=collapsed(t), chev=`<button type="button" class="tchev" data-chev="${t.title}" aria-label="${min?'Show':'Minimize'} ${t.title}" aria-expanded="${!min}">${CHEV}</button>`;
    if(min){ let mini=''; const pk=peekOf(t); if(pk) mini=`<span class="tpeek${pk.red?' red':''}${pk.center?' center':''}">${pk.html}</span>`;       // .117: one short peek on a minimized card (same font, size and place on every card)
       if(t.title==='Watch'&&typeof Watch!=='undefined'){ const w=Watch.mini();      // `2026-12-28.4` the small WATCH card = a mini watch, like the mini player: a real little clock, the time keeps running on it
         const html=`<article class="tile min mclosed mwatch" data-tile="Watch"><div class="mcl">${w.face}
           <div class="mcltxt"><span class="mnow" data-wl>${w.label}</span><b class="mwtime" data-wt>${w.time}</b></div>
           <div class="mclctl"><button type="button" class="mbtn s big" data-wgo aria-label="${w.run?'Pause':'Start'}">${w.run?'<svg class="icon" viewBox="0 0 24 24"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>':ICONS.play}</button>${chev}</div></div></article>`;
         tileSaid[t.title]=w.label+w.run; return html; }
       if(t.title==='Music'&&typeof Music!=='undefined'){ const m=Music.state(); if(m.count){       // `2026-12-13.15` (Siza, from his mockup) a minimized MUSIC card = a mini player: cover, NOW PLAYING, the song, back / play / next / the song list, and the music wave
         const lab=m.playing?'Now playing':m.active?'Paused':'Music', nm=m.active?m.name:'Your songs';
         const html=`<article class="tile min music mclosed" data-tile="${t.title}"><div class="mcl">${m.art?`<img class="mcov" alt="" src="${esc(m.art)}">`:'<div class="mcov ph" aria-hidden="true"></div>'}
           <div class="mcltxt"><span class="mnow">${lab}</span><b class="mclname">${esc(nm)}</b><span class="mclsub">RISEN Mix · ${m.count} song${m.count===1?'':'s'}</span></div>
           <div class="mclctl"><button type="button" class="mbtn bare" data-music="prev" aria-label="Previous song">${MI.prev}</button><button type="button" class="mbtn s big" data-music="play" aria-label="${m.playing?'Pause':'Play'}">${m.playing?MI.pause:MI.play}</button><button type="button" class="mbtn bare" data-music="next" aria-label="Next song">${MI.next}</button><button type="button" class="mbtn bare" data-music="set" aria-label="Songs">${MI.list}</button></div></div>${musicWave(m.playing)}</article>`;
         tileSaid[t.title]=tileText(html); return html; } }
      const html=`<article class="tile min" data-tile="${t.title}"><div class="tile-head"><b>${String(tileNo(i)).padStart(2,'0')}</b>${t.label||t.title}${chev}${mini}</div></article>`; tileSaid[t.title]=tileText(html); return html; }
    const h=t.html(), pic=h&&h.__pic, head=`<div class="tile-head"><b>${String(tileNo(i)).padStart(2,'0')}</b>${t.label||t.title}${pic&&h.tag||''}${chev}</div>`;
    const cls=`tile${pic?' pic':''}${t.title==='Training'?' train':''}${t.cls?' '+t.cls:''}`, attrs=`data-tile="${t.title}"${t.tap?` data-tap="${t.tap}" role="button" tabindex="0"`:''}`;
    const go=t.tap==='meds'||t.tap==='classes'?'<span class="tgo" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg></span>':'';      // `2026-12-13.13` a round › on the cards that open a page
    const html=pic?`<article class="${cls}" ${attrs}>${h.pic}<div class="tcol">${head}<div class="tile-body"><div class="ttxt">${h.text}</div>${h.extra||''}</div></div>${h.tools||''}${go}</article>`
      :`<article class="${cls}" ${attrs}>${head}<div class="tile-body${t.stack?' stack':''}">${h}</div>${go}</article>`;
    tileSaid[t.title]=tileText(html); return html;
  }
  function toggleTile(title){                        // the small chevron on every card: minimize / show again
    const i=TILES.findIndex(x=>x.title===title); if(i<0) return;
    if(title==='Watch'){ S.settings.watchOpen=!S.settings.watchOpen; RisenDB.setSetting('watchOpen',S.settings.watchOpen).catch(()=>{}); renderHome(); return; }
    if(title==='Progress'){ S.settings.progOpen=!S.settings.progOpen; RisenDB.setSetting('progOpen',S.settings.progOpen).catch(()=>{}); lastTiles=''; const old=document.querySelector('#tiles [data-tile="Progress"]'); if(old){ old.outerHTML=tileHtml(TILES[i],i); fillProgress(); } return; }
    const set=new Set(S.settings.homeCollapsed||[]); set.has(title)?set.delete(title):set.add(title);
    S.settings.homeCollapsed=[...set]; RisenDB.setSetting('homeCollapsed',S.settings.homeCollapsed).catch(e=>toast('Could not save: '+e.message));
    const art=document.querySelector('#tiles [data-tile="'+title+'"]'); if(!art) return;
    lastTiles=''; art.outerHTML=tileHtml(TILES[i],i); const n=document.querySelector('#tiles [data-tile="'+title+'"]');
    if(n&&!n.classList.contains('min')){ n.classList.add('tileopen'); if(typeof Meds!=='undefined') Meds.loadThumbs(n); Motion.count(n,380); }
  }
  // `2026-12-14.12` (Siza's mockup "RISEN Neon Fitness Dashboard") THE NEON HALF-ARC over the bottom of his photo: THIS WEEK n% · done / planned
  // WORKOUTS (same numbers as the Weekly progress card), drawn from Siza's own neon picture (arc + waves) with a white dot at the end of his share, and under it a row of 4 real numbers: minutes trained this week · exercises today · water glasses · supplements taken.
  // Only on his Home, only with a program and at least one workout planned this week. Fills from empty when it first shows or its numbers change.
  function weekStat(){ let p=0, d=0; const days=weekDays(); for(const day of days){ const sk=skippedIds(day), list=plannedOn(day).filter(w=>!sk.has(w.id)), ids=doneIds(day), kept=keptDone(list,ids);
      p+=list.length+kept; d+=list.filter(w=>ids.has(w.id)).length+kept; }
    const a=dayKey(days[0]), z=dayKey(days[6]);
    const mins=Math.round(S.sessions.filter(x=>x.finishedAt&&x.startedAt&&x.date>=a&&x.date<=z).reduce((n,x)=>n+Math.max(0,Math.min(240,(new Date(x.finishedAt)-new Date(x.startedAt))/6e4)),0));
    const tl=plannedOn(new Date()).find(w=>!(typeof onlyDayOff==='function'&&onlyDayOff(w))), ex=tl?(tl.exercises||[]).filter(it=>exerciseInfo(it.exerciseId).muscle!=='Rest').length:0;
    const mi=typeof Meds!=='undefined'?Meds.homeInfo():{total:0,taken:0};
    return {p,d,mins,ex,w:waterToday(),wg:waterGoal(),st:mi.taken,sg:mi.total}; }
  const AI={min:'<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9.5 2.5h5M12 2.5V5"/></svg>',
    ex:'<svg viewBox="0 0 24 24"><path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/></svg>',
    w:'<svg viewBox="0 0 24 24"><path d="M12 3s6 6.6 6 11a6 6 0 0 1-12 0c0-4.4 6-11 6-11z"/></svg>',
    s:'<svg viewBox="0 0 24 24"><rect x="3.5" y="8.5" width="17" height="7" rx="3.5" transform="rotate(-45 12 12)"/><path d="m9.5 9.5 5 5"/></svg>'};
  // the picture (assets/home-cards/arc-waves.png, 1200 × 395, black made see-through): a full neon arc + waves. It shows twice: once faint (the empty track),
  // once through a mask = the waves on both sides + only YOUR share of the arc (a thick stroke along the arc, revealed from the left foot).
  // Arc in the picture: circle centre 597.8,354.2, radius 297.0; its feet sit 4.6° above the centre line.
  const ARC={cx:597.8,cy:354.2,r:297.0,t0:0.0803,len:885.4,path:'M301.8 330.4A297.0 297.0 0 0 1 893.8 330.4'};
  function paintArc(test){
    const el=$('harc'); if(!el) return;
    const st=test||(HOME_VARIANT==='me'&&activeRoutine()?weekStat():{p:0});
    if(!st.p){ el.hidden=true; el.dataset.k=''; $('greet').classList.remove('witharc'); return; }
    const f=Math.min(1,st.d/st.p), pct=Math.round(f*100), k=JSON.stringify(st), A=Math.PI-ARC.t0-f*(Math.PI-2*ARC.t0), dx=ARC.cx+ARC.r*Math.cos(A), dy=ARC.cy-ARC.r*Math.sin(A);
    el.hidden=false; $('greet').classList.add('witharc'); if(el.dataset.k===k) return; el.dataset.k=k;
    const img='<image href="assets/home-cards/arc-waves.png" x="0" y="0" width="1200" height="395"/>';
    const cell=(ic,n,small,lab)=>`<div class="ac"><i>${ic}</i><b>${n}${small?`<small> / ${small}</small>`:''}</b><span>${lab}</span></div>`;
    // `2026-12-14.14` (Siza) the WHOLE picture always shows, soft and blurred (no more hard cuts at 0%); on top a THIN SHARP line along the arc, as long as his share, + the white dot
    el.innerHTML=`<div class="aw"><svg viewBox="0 0 1200 395" aria-hidden="true"><g class="abase">${img}</g>
        ${f>0?`<path class="aline" d="${ARC.path}" stroke-dasharray="${ARC.len}" stroke-dashoffset="${(ARC.len*(1-f)).toFixed(1)}" data-ring="${f}"/><circle class="adot" cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="11"/>`:''}</svg>
      <div class="atxt" role="img" aria-label="This week ${pct}%, ${st.d} of ${st.p} workouts"><span class="awk">This week</span><b><span data-count="${pct}">${pct}</span>%</b><span class="asub">${st.d} / ${st.p} workouts</span></div></div>
      <div class="astats">${cell(AI.min,st.mins,0,'Minutes')}${cell(AI.ex,st.ex,0,'Exercises')}${cell(AI.w,st.w,st.wg,'Glasses')}${st.sg?cell(AI.s,st.st,st.sg,'Supps'):''}</div>`;
    if(typeof Motion!=='undefined') Motion.count(el);
  }
  function drawHome(){                               // the greeting, the date and every tile (never the top bar or the profile photo)
    const nm=(S.settings.name||'').trim(), hr=new Date().getHours(), gm=hr<12?'Good morning':hr<18?'Good afternoon':'Good evening';      // `2026-12-04.7` A-style hero greeting
    $('gm').textContent=gm; $('gm').hidden=!nm; $('hello').textContent=nm||'Hello';
    // `2026-12-21.7` (Siza: "animate everything, the app should look alive") the top of Home = one of the gym / rest header clips (CLIPS.loop), a new one at every
    // app opening, never the same twice in a row; on both Homes (the portraits are no longer used)
    if(!$('hero').dataset.pick){ const pick=pagePic('home'); if(pick){ $('hero').poster=pick.replace(/\.mp4$/i,'.jpg'); const hv=$('hero');
      hv.dataset.focus=clipFocus(pick); hv.dataset.k='.7'; hv.style.objectPosition=clipPos(pick); hv.style.transformOrigin='70% 35%';
      hv.onloadedmetadata=()=>frameClip(hv); hv.src=pick; $('hero').dataset.pick=pick; } }
    $('hero').hidden=!$('hero').dataset.pick; $('greet').classList.toggle('withhero',!!$('hero').dataset.pick);
    paintArc();                                                            // `2026-12-14.10` the THIS WEEK half-arc on the photo (his Home)
    $('today').textContent=todayText();      // `2026-12-06.3` same date as every page
    homeDay=dayKey(new Date());
    if(!Music.state().ready) Music.load();                                 // (the songs, both Homes)
    $('tiles').classList.toggle('still',homeDrawn); homeDrawn=true;      // the entrance animation plays once, not at every refresh
    applyOrder();
    const tilesHtml=TILES.map((t,i)=>shown(t)?tileHtml(t,i):'').join('');
    if(tilesHtml===lastTiles) return;           // `2026-12-13.7` (Siza: the app "popped" on coming back) nothing changed: the cards and their photos stay as they are, no flash
    lastTiles=tilesHtml; $('tiles').innerHTML=tilesHtml; fillProgress();
    if(typeof Meds!=='undefined') Meds.loadThumbs($('tiles'));                                  // the box photos on the SUPPLEMENTS tile (same loader as the Supps tab)
  }
  // `2026-12-06.40` (Siza) MOVE THE HOME CARDS: HOLD a card (0.45 s) until it lifts, drag it up / down, let go. The order is per phone (setting `homeOrder`,
  // card titles); the numbers follow the new order. A quick tap still works as before (a drag never adds a glass / a coffee); scrolling is untouched.
  const TILE_DEF=TILES.map(t=>t.title);
  function applyOrder(){
    const o=(S.settings.homeOrder||[]).filter(x=>TILE_DEF.includes(x)); if(!o.length) return;
    const full=[...o]; TILE_DEF.forEach((x,i)=>{ if(full.includes(x)) return; const prev=TILE_DEF.slice(0,i).reverse().find(y=>full.includes(y)); full.splice(prev?full.indexOf(prev)+1:0,0,x); });     // a card new to this phone keeps its place
    TILES.sort((a,b)=>full.indexOf(a.title)-full.indexOf(b.title));
  }
  (function TileDrag(){
    const box=$('tiles'), view=$('view-home'); let tm=null, el=null, sx=0, sy=0, grab=0, ty=0, eatClick=false, lastY=0, roll=null;
    const stop=()=>{ clearTimeout(tm); tm=null; };
    box.addEventListener('touchstart',e=>{
      if(el||e.touches.length!==1) return; const card=e.target.closest('#tiles > article'); if(!card||e.target.closest('input,textarea,select')) return;
      const t=e.touches[0]; sx=t.clientX; sy=t.clientY; stop();
      tm=setTimeout(()=>{ tm=null; el=card; const r=el.getBoundingClientRect(); grab=sy-r.top; ty=0; lastY=sy; el.classList.add('dragging'); document.body.classList.add('tiledrag'); try{ navigator.vibrate&&navigator.vibrate(12); }catch(_){} },450);
    },{passive:true});
    const place=y=>{
      const nat=el.getBoundingClientRect().top-ty; ty=(y-grab)-nat; el.style.transform=`translateY(${ty}px) scale(1.02)`;
      const sib=[...box.children].filter(x=>x!==el), mid=y-grab+el.offsetHeight/2;
      let before=null; for(const x of sib){ const r=x.getBoundingClientRect(); if(mid<r.top+r.height/2){ before=x; break; } }
      if(before!==el.nextElementSibling&&!(before===null&&el===box.lastElementChild)){ box.insertBefore(el,before); const n2=el.getBoundingClientRect().top-ty; ty=(y-grab)-n2; el.style.transform=`translateY(${ty}px) scale(1.02)`; }
    };
    const edge=()=>{ cancelAnimationFrame(roll); roll=null; if(!el) return; const h=innerHeight, d=lastY<140?-(140-lastY)/8:lastY>h-170?(lastY-(h-170))/8:0; if(!d) return; view.scrollTop+=d; place(lastY); roll=requestAnimationFrame(edge); };
    box.addEventListener('touchmove',e=>{
      const t=e.touches[0];
      if(tm&&(Math.abs(t.clientX-sx)>8||Math.abs(t.clientY-sy)>8)) stop();        // moved first = a scroll or a swipe, not a hold
      if(!el) return; e.preventDefault(); e.stopPropagation(); lastY=t.clientY; place(lastY); if(!roll) roll=requestAnimationFrame(edge);
    },{passive:false});
    const drop=e=>{
      stop(); if(!el) return; if(e){ e.stopPropagation(); } cancelAnimationFrame(roll); roll=null;
      const vis=[...box.children].map(x=>x.dataset.tile); let k=0; const full=TILES.map(t=>vis.includes(t.title)?vis[k++]:t.title);
      el.style.transform=''; el.classList.remove('dragging'); el=null; document.body.classList.remove('tiledrag'); eatClick=true; setTimeout(()=>eatClick=false,400);
      S.settings.homeOrder=full; RisenDB.setSetting('homeOrder',full).catch(er=>toast('Could not save: '+er.message));
      applyOrder(); lastTiles=''; $('tiles').classList.add('still'); $('tiles').innerHTML=TILES.map((t,i)=>shown(t)?tileHtml(t,i):'').join(''); fillProgress(); if(typeof Meds!=='undefined') Meds.loadThumbs($('tiles'));
    };
    box.addEventListener('touchend',drop); box.addEventListener('touchcancel',drop);
    box.addEventListener('click',e=>{ if(eatClick){ e.stopPropagation(); e.preventDefault(); eatClick=false; } },true);
    box.addEventListener('contextmenu',e=>{ if(el||tm) e.preventDefault(); });
  })();
  function renderHome(){
    if(typeof Profile!=='undefined') Profile.avatars();
    drawHome();
    fillProgress();      // (drawHome only redraws changed cards: the numbers inside are read again)
  }
  // The minute timer: only the tiles that depend on the clock (SUPPLEMENTS, CLASSES, WATER) are looked at, and one is redrawn only when what it says has really
  // changed. A new day redraws the greeting and the tiles. It never touches the top bar or the profile photo.
  const CLOCK_TILES=['Supplements','Classes','Water'];
  function tickHome(){
    if(dayKey(new Date())!==homeDay) return drawHome();
    for(const name of CLOCK_TILES){
      const i=TILES.findIndex(x=>x.title===name), art=document.querySelector('#tiles [data-tile="'+name+'"]'); if(i<0||!art) continue;
      const prev=tileSaid[name], html=tileHtml(TILES[i],i); if(tileSaid[name]===prev) continue;            // unchanged: leave the tile alone
      lastTiles=''; art.outerHTML=html; if(name==='Supplements'&&typeof Meds!=='undefined') Meds.loadThumbs(document.querySelector('#tiles [data-tile="'+name+'"]'));
    }
  }

  // the MUSIC card follows the player: redrawn when it changes (play / pause / song), its bar and time move on every tick without a redraw
  // `2026-12-13.10` (Siza: the card "popped" on play / next) the Music card is redrawn only when what it shows really changed, and the cover does not
  // fade in again when it is the same picture (play / pause only swaps the button); while a new song's cover is looked up, an empty square keeps the card's size
  let musicHtml='';
  // `2026-12-28.18` (Siza) the song's progress = ten lamps, like the rest timer (the one being reached fades in)
  const lamp=(pct,k)=>Math.min(1,Math.max(0,pct/10-k)).toFixed(2);
  // `2026-12-28.19` (Siza) a pressed button of the player or the rest timer lights green for half a second. The music card is redrawn by the press itself,
  // so the light is remembered and put back on the new button where it was (negative delay)
  const lit={key:'',t:-1e9};
  const light=(b,age)=>{ b.classList.remove('lit'); void b.offsetWidth; b.style.animationDelay=-age+'ms'; b.classList.add('lit'); };
  document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('.tile.music .mctl [data-music], #restbar [data-rest]'); if(!b) return;
    if(b.dataset.music){ lit.key=b.dataset.music; lit.t=performance.now(); } light(b,0); },true);
  function relight(){ const age=performance.now()-lit.t; if(age>600) return; const b=document.querySelector('#tiles .tile.music .mctl [data-music="'+lit.key+'"]'); if(b&&!b.classList.contains('lit')) light(b,age); }
  function redrawMusic(){ const i=TILES.findIndex(x=>x.title==='Music'), art=document.querySelector('#tiles [data-tile="Music"]'); if(i<0||!art||$('view-home').hidden) return;
    const html=tileHtml(TILES[i],i); if(html===musicHtml&&art.isConnected) return; musicHtml=html;
    const oldSrc=(art.querySelector('img.mart')||{}).src||''; lastTiles=''; art.outerHTML=html;
    const n=document.querySelector('#tiles [data-tile="Music"]'), im=n&&n.querySelector('img.mart'); if(im&&im.src===oldSrc) im.classList.add('nofade');
    relight(); if(!$('musicSheet').hidden) paintSongs(); }
  Music.on(redrawMusic);
  Music.onTick(()=>{ const m=Music.state(), l=document.querySelector('#tiles .tile.music .mlamps'); if(!l||!m.dur) return; [...l.children].forEach((s,k)=>s.style.setProperty('--o',lamp(m.pos/m.dur*100,k))); const w=document.querySelector('#tiles .tile.music .mdwrap'); if(w){ w.style.setProperty('--arm',armDeg(m)); if(armSwap(m)){ w.style.setProperty('--prev',discAt.prev); w.style.setProperty('--dsw','0s'); w.classList.remove('md-swap'); void w.offsetWidth; w.classList.add('md-swap'); } } const p=document.querySelector('#tiles .tile.music .mpos'); if(p) p.textContent=fmtT(m.pos); });

  // TRY TODAY (.98): the recipe of this opening is picked as soon as the data is loaded, and again when recipes arrive later (meals.js sends `risen-try`)
  const tryReady=()=>{ if(!app.classList.contains('hidden')&&!$('view-home').hidden) drawHome(); };       // (also under a pop-up: it only draws the tiles behind it)
  addEventListener('risen-try',tryReady);
  // every minute while Home is open: the time moves on (a dose becomes due, a class gets close, a new day starts at midnight); see tickHome()
  setInterval(()=>{ if(loaded&&!app.classList.contains('hidden')&&!$('view-home').hidden&&!document.querySelector('.sheet-wrap:not([hidden])')) tickHome(); },60000);

