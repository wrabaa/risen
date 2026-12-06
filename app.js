// RISEN app shell: data in memory, Home, tabs, Settings, backup, updates. The tabs live in gym.js, meds.js, classes.js, meals.js;
// helpers every file uses are in shared.js.
  const intro=$('intro'), app=$('app');

  // ---- Data: lives in IndexedDB (db.js). This is an in-memory copy for drawing the screens. ----
  const S={settings:{name:'',restSec:90,waterGoal:10,coffeeName:'Coffee',coffeePrice:3.5},body:[],water:[],coffee:[],routines:[],workouts:[],sessions:[],exercises:[],meds:[],medlogs:[],classes:[],instructors:[],classlogs:[],recipes:[]};
  async function load(){
    [S.settings,S.routines,S.workouts,S.sessions,S.exercises]=await Promise.all([RisenDB.getSettings(),RisenDB.all('routines'),
      RisenDB.all('workouts'),RisenDB.all('sessions'),RisenDB.all('exercises')]);
    [S.meds,S.medlogs]=await Promise.all([RisenDB.all('meds'),RisenDB.all('medlogs')]);
    [S.classes,S.instructors,S.classlogs]=await Promise.all([RisenDB.all('classes'),RisenDB.all('instructors'),RisenDB.all('classlogs')]);
    S.recipes=await RisenDB.all('recipes'); S.body=await RisenDB.all('body'); S.water=await RisenDB.all('waterlogs'); S.coffee=await RisenDB.all('coffeelogs');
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
  function streak(){ // planned sessions done in a row, counting back from today (today doesn't break it if not done yet)
    let n=0; const d=new Date(); d.setHours(0,0,0,0);   // a skipped session (with a reason) neither counts nor breaks it
    for(let i=0;i<730;i++,d.setDate(d.getDate()-1)){
      const ids=doneIds(d), sk=skippedIds(d);
      const list=plannedOn(d); n+=keptDone(list,ids);
      for(const w of list.reverse()){ if(ids.has(w.id)) n++; else if(sk.has(w.id)) continue; else if(i>0) return n; }
    }
    return n;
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


  // ---- Prayer times (.108, me.html only): the settings are `prayerOffsets` {fajr:+2,…} (minutes, any number), `prayerHijri` (±days), `prayerLat` / `prayerLon` (default Baabda) ----
  const prayerOffs=()=>S.settings.prayerOffsets||{};
  const prayerPlace=()=>({lat:S.settings.prayerLat!=null?S.settings.prayerLat:Prayer.DEF.lat,lon:S.settings.prayerLon!=null?S.settings.prayerLon:Prayer.DEF.lon});
  const savePrayer=(k,v)=>{ S.settings[k]=v; RisenDB.setSetting(k,v).then(()=>savedFlash('prSaved')).catch(e=>toast('Could not save: '+e.message)); };
  function paintPrayer(){
    const o=prayerOffs(), t=Prayer.times(new Date(),prayerPlace(),o);
    $('prList').innerHTML=Prayer.NAMES.map(n=>{ const v=Number(o[n])||0; return `<div class="prrow"><div class="prname"><b>${Prayer.LABEL[n]}</b><span>${Prayer.clock(t[n])}</span></div><button type="button" class="stepbtn sm" data-pr="${n}" data-d="-1" aria-label="${Prayer.LABEL[n]} one minute earlier">&minus;</button><div class="prval${v?' on':''}">${v>0?'+':''}${v} min</div><button type="button" class="stepbtn sm" data-pr="${n}" data-d="1" aria-label="${Prayer.LABEL[n]} one minute later">+</button></div>`; }).join('');
    const a=Number(S.settings.prayerHijri)||0; $('prHijri').textContent=(a>0?'+':'')+a+' day'+(Math.abs(a)===1?'':'s');
    $('prHijriDate').textContent=Prayer.hijri(new Date(),prayerPlace(),o,a);
    const p=prayerPlace(); $('prPlace').textContent=(S.settings.prayerLat!=null?'Your location':'Baabda, Lebanon')+' · '+p.lat.toFixed(2)+', '+p.lon.toFixed(2);
  }
  function stepPrayer(n,d){ const o={...prayerOffs()}, v=Math.max(-120,Math.min(120,(Number(o[n])||0)+d)); if(v) o[n]=v; else delete o[n]; S.settings.prayerOffsets=o; paintPrayer(); clearTimeout(stepPrayer.t); stepPrayer.pend=o; stepPrayer.t=setTimeout(flushPrayer,350); }
  function flushPrayer(){ clearTimeout(stepPrayer.t); if(stepPrayer.pend){ const o=stepPrayer.pend; stepPrayer.pend=null; savePrayer('prayerOffsets',o); } }       // a pending minute change is saved at once when the sheet closes or the app is hidden
  function openPrayer(){ paintPrayer(); $('prayerSheet').hidden=false; }
  (function(){                                                        // − / + : one tap = one minute, hold = repeats
    let tm=null, iv=null; const stop=()=>{ clearTimeout(tm); clearInterval(iv); tm=iv=null; };
    const L=$('prList'); L.addEventListener('pointerdown',e=>{ const b=e.target.closest('[data-pr]'); if(!b) return; stop(); const go=()=>stepPrayer(b.dataset.pr,+b.dataset.d); go(); tm=setTimeout(()=>{ iv=setInterval(go,90); },420); });
    ['pointerup','pointercancel','pointerleave'].forEach(ev=>L.addEventListener(ev,stop)); L.addEventListener('contextmenu',e=>e.preventDefault());
  })();
  $('prHMinus').onclick=()=>{ savePrayer('prayerHijri',Math.max(-3,(Number(S.settings.prayerHijri)||0)-1)); paintPrayer(); };
  $('prHPlus').onclick=()=>{ savePrayer('prayerHijri',Math.min(3,(Number(S.settings.prayerHijri)||0)+1)); paintPrayer(); };
  $('prGps').onclick=()=>{ if(!navigator.geolocation) return toast('This phone cannot give a location'); $('prGps').disabled=true;
    navigator.geolocation.getCurrentPosition(p=>{ $('prGps').disabled=false; S.settings.prayerLat=p.coords.latitude; S.settings.prayerLon=p.coords.longitude; RisenDB.setSetting('prayerLat',p.coords.latitude).then(()=>RisenDB.setSetting('prayerLon',p.coords.longitude)).then(()=>savedFlash('prSaved')).catch(e=>toast('Could not save: '+e.message)); paintPrayer(); },
      ()=>{ $('prGps').disabled=false; toast('Could not get the location (needs internet and permission)'); },{timeout:15000,maximumAge:600000}); };
  $('prBaabda').onclick=()=>{ delete S.settings.prayerLat; delete S.settings.prayerLon; Promise.all([RisenDB.setSetting('prayerLat',null),RisenDB.setSetting('prayerLon',null)]).then(()=>savedFlash('prSaved')); paintPrayer(); };
  const closePrayer=()=>{ flushPrayer(); $('prayerSheet').hidden=true; renderHome(); };
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) flushPrayer(); }); addEventListener('pagehide',flushPrayer);
  $('prDone').onclick=closePrayer; $('prDone2').onclick=closePrayer;
  $('prayerSheet').addEventListener('click',e=>{ if(e.target===$('prayerSheet')) closePrayer(); });          // a tap on the dark area closes it too

  // ---- Music (.112, me.html only): player in music.js; the card redraws itself when the player changes, its bar moves without a redraw ----
  const fmtT=s=>{ s=Math.max(0,Math.round(s||0)); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); };
  Music.init({shuffle:()=>S.settings.musicShuffle!==false,setShuffle:v=>{ S.settings.musicShuffle=v; RisenDB.setSetting('musicShuffle',v).catch(()=>{}); }});
  function paintSongs(){
    const l=Music.state().list;
    $('muDelAll').hidden=l.length<2;          // `2026-12-04.14` only worth it with two songs or more
    $('muList').innerHTML=l.length?l.map(s=>`<div class="murow"><div class="muname"><b>${esc(s.name)}</b><span>${(s.size/1048576).toFixed(1)} MB</span></div><button type="button" class="mudel" data-mdel="${esc(s.id)}" aria-label="Delete ${esc(s.name)}"><svg class="icon" viewBox="0 0 24 24"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg></button></div>`).join(''):'<p>No songs yet.</p>';
  }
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
    const n=Music.state().list.length; if(!n) return;
    if(!(await ask({title:'Delete all '+n+' songs?',text:'Every song is deleted from this phone. Songs are not in the backup, so they cannot be restored from it.',ok:'DELETE ALL',danger:true}))) return;
    await Music.removeAll(); paintSongs(); toast('All songs deleted');
  };
  $('muList').onclick=async e=>{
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
  let coffeePic=false; { const im=new Image(); im.onload=()=>{ coffeePic=true; if(typeof loaded!=='undefined'&&loaded&&!$('view-home').hidden) renderHome(); }; im.src='assets/coffee.png'; }   // the drink image is a file dropped in later; a cup icon until then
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
  const bakeCard=window.BakeCard={url:null,name:'',count:0,key:null};      // .141 the BAKING card's picture of this opening (filled further down, me.html only); since .162 the card sits at the TOP of the Meals tab (meals.js reads window.BakeCard), not on Home
  const TILES=[
    {title:'Training', label:"Today's workout", tap:'today', html(){          // the whole tile opens today's day in Gym
      const today=new Date(), day=`<div class="wname">${today.toLocaleDateString('en-GB',{weekday:'long'})}</div>`, go=`<span class="play" aria-hidden="true">${PLAY}</span>`;
      if(S.settings.activeSession) return `<div>${day}<div class="sub">Workout in progress</div></div>${go}`;
      if(!activeRoutine()) return `<div>${day}<div class="sub">No program yet · tap to build it</div></div>`;
      const list=plannedOn(today), ids=doneIds(today), sk=skippedIds(today);
      if(!list.length) return `<div>${day}<div class="sub">${S.workouts.some(w=>w.routineId===activeRoutine().id&&(w.days||[]).includes(isoDay(today))&&typeof onlyDayOff==='function'&&onlyDayOff(w))?'Day off':'Rest day'}</div></div>`;
      const w=list.find(x=>!ids.has(x.id)&&!sk.has(x.id));
      if(!w){ const doneL=list.filter(x=>ids.has(x.id));
        return `<div>${day}<div class="sub">${doneL.length?'Done today ✓ · '+doneL.map(x=>esc(wTitle(x))).join(' · '):'Skipped today'}</div></div>`; }
      const n=(w.exercises||[]).length, lb=typeof dayLabel==='function'?dayLabel(w):'';          // `2026-12-04.6` a named day shows its name big ("PUSH A") instead of the weekday
      return `<div>${lb?`<div class="wname">${esc(lb)}</div>`:day}<div class="sub">${esc(wTitle(w))} · ${n} exercise${n===1?'':'s'}</div></div>${go}`;
    }},
    {title:'Ramadan', only:'deen', cls:'ramadan', html(){ return typeof Ramadan!=='undefined'?Ramadan.tileHtml():''; }},       // .154 (Siza's Home only): days to Ramadan / day N and days left (ramadan.js)
    {title:'Prayer', only:'deen', cls:'prayer', html(){       // .108 (Siza's Home only): the next prayer big with the minutes left, then the six times; the gear fine-tunes each time
      const now=new Date(), place=prayerPlace(), offs=prayerOffs(), t=Prayer.times(now,place,offs), nx=Prayer.next(now,place,offs), hj=Prayer.hijri(now,place,offs,S.settings.prayerHijri);
      const cols=Prayer.NAMES.map(n=>`<div class="pcol${n===nx.name&&!nx.tomorrow?' next':''}${n==='sunrise'?' sun':''}"><span>${Prayer.LABEL[n]}</span><b>${Prayer.clock(t[n])}</b></div>`).join('');
      return `<div class="wtools"><button type="button" class="wgear" data-prayer="set" aria-label="Prayer times settings"><svg class="icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg></button></div>
        <div class="pbody"><div class="pline"><div><div class="pnext">${Prayer.LABEL[nx.name]}${nx.tomorrow?' <small>tomorrow</small>':''}</div><div class="ptime">${Prayer.clock(nx.time)}</div></div><div class="pleft"><span>to go</span><b>${Prayer.left(nx.inMin)}</b></div></div>
        <div class="prow">${cols}</div>${hj?`<div class="phij">${esc(hj)}</div>`:''}</div>`;
    }},
    {title:'Dhikr', only:'deen', cls:'dhikr', html(){ return typeof Dhikr!=='undefined'?Dhikr.tileHtml():''; }},       // .144 (Siza's Home only): azkar on the left, the tasbih counter on the right (dhikr.js)
    {title:'Quran', only:'deen', cls:'quran', html(){ return typeof Quran!=='undefined'?Quran.tileHtml():''; }},       // .151 (Siza's Home only): where he stopped reading, by Mushaf page (quran.js)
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
        <div class="wstats">${box(ICONS.clock||'<svg class="icon" viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/></svg>',mins,'Minutes')}${box('<svg class="icon" viewBox="0 0 24 24"><path d="M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12"/></svg>',nEx,'Exercises today')}</div>`;
    }},
    {title:'Music', cls:'music', html(){       // .112 (both Homes since .113): his own songs; play / pause / next / back / shuffle; the gear lists the songs, adds and deletes them
      const m=Music.state(), gear=`<div class="wtools"><button type="button" class="wgear" data-music="set" aria-label="Songs"><svg class="icon" viewBox="0 0 24 24"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg></button></div>`;
      if(!m.ready) return gear+`<div class="mbody"><div class="sub">Loading…</div></div>`;
      if(!m.count) return gear+`<div class="mbody"><div class="mname">No songs yet</div><div class="sub">Add your songs from the Files app</div><button class="ghost madd" type="button" data-music="add">+ ADD SONGS</button></div>`;
      const pct=m.dur?Math.min(100,m.pos/m.dur*100):0;
      return gear+`<div class="mbody"><div class="mhead">${m.art?`<img class="mart" alt="" src="${esc(m.art)}">`:''}<div class="mtxt"><div class="mname${m.playing?' on':''}">${esc(m.active?m.name:'Your songs')}</div>
        <div class="msub">${m.count} song${m.count===1?'':'s'} · Shuffle ${m.shuffle?'on':'off'}</div></div></div>
        <div class="mctl"><button type="button" class="mbtn sh${m.shuffle?' on':''}" data-music="shuffle" aria-label="Shuffle"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 3h5v5"/><path d="M4 20 21 3"/><path d="M21 16v5h-5"/><path d="M15 15l6 6"/><path d="M4 4l5 5"/></svg></button>
          <button type="button" class="mbtn" data-music="prev" aria-label="Previous song"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 20 9 12l10-8z" fill="currentColor"/><path d="M5 19V5"/></svg></button>
          <button type="button" class="mbtn big" data-music="play" aria-label="${m.playing?'Pause':'Play'}">${m.playing?'<svg class="icon" viewBox="0 0 24 24"><path d="M8 5v14M16 5v14" stroke-width="3.2"/></svg>':'<svg class="icon" viewBox="0 0 24 24"><path d="M7 4.5 19 12 7 19.5z" fill="currentColor"/></svg>'}</button>
          <button type="button" class="mbtn" data-music="next" aria-label="Next song"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4l10 8-10 8z" fill="currentColor"/><path d="M19 5v14"/></svg></button></div>
        <div class="mbar"><i style="width:${pct}%"></i></div><div class="mtimes"><span class="mpos">${fmtT(m.pos)}</span><span>${m.dur?fmtT(m.dur):''}</span></div></div>`;
    }},
    {title:'Supplements', tap:'meds', html(){ // the whole tile opens the SUPPLEMENTS tab (meds.js)
      if(typeof Meds==='undefined') return '';
      const s=Meds.homeInfo();
      if(!s.hasMeds) return `<div><div class="wname">Nothing added yet</div><div class="sub">Add them in Supplements</div></div><button class="ghost" data-tab="meds">ADD</button>`;
      if(!s.total) return `<div><div class="wname">No doses today</div><div class="sub">Nothing scheduled</div></div>`;
      // the next dose only: its box photo on the left (the shared picture layout), name and time, and the taken/total count
      const p=s.pick, when=!p?'':s.kind==='due'?p.t+' · due':s.kind==='later'?'At '+p.t:s.kind==='tomorrow'?'Tomorrow · '+p.t:'Earlier today · '+p.t;
      const count=`<div class="tcount"><span data-count="${s.taken}">${s.taken}</span><small>/${s.total}</small></div>`;
      if(!p) return `<div><div class="wname ok">All done today ✓</div></div>${count}`;
      return picRow(`<div class="tpic" data-mphoto="${esc(p.m.id)}">${Meds.thumbHtml(p.m.id)}</div>`,`<div class="wname">${esc(p.m.name)}</div><div class="sub">${esc(when)}</div>`,count);
    }},
    {title:'Water', tap:'water', cls:'water', html(){       // tap anywhere on the tile = one more glass (250 ml); − takes the last one back; the gear sets the goal
      const g=waterToday(), goal=waterGoal(), L=g*GLASS_L, shown=Math.min(g,goal), extra=Math.max(0,g-goal);
      // one small glass per glass of the goal (lime = drunk, outline = still to go); wrapped into evenly filled rows when they do not fit on one line; over the goal: +N at the end
      const cap=Math.max(1,Math.floor((($('tiles').clientWidth||335)-40-(extra?40:0)+6)/28)),       // (room kept for the +N)
         rows=Math.ceil(goal/cap), per=Math.ceil(goal/rows);
      let glasses=''; for(let r=0;r<rows;r++){ let cells=''; for(let k=r*per;k<Math.min(goal,(r+1)*per);k++) cells+=`<svg class="wg${k<shown?' on':''}" viewBox="0 0 22 30" aria-hidden="true"><path d="M2 2.5h18l-2.2 21a4 4 0 0 1-4 3.5H8.2a4 4 0 0 1-4-3.5z"/></svg>`; if(r===rows-1&&extra) cells+=`<span class="wover">+${extra}</span>`; glasses+=`<div class="wgrow">${cells}</div>`; }
      return `<div class="wtools"><button type="button" class="wminus" data-water="minus" aria-label="Delete a glass"${g?'':' disabled'}>&minus;</button><button type="button" class="wgear" data-water="goal" aria-label="Water goal"><svg class="icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg></button></div>
        <div class="wbody"><div class="wline"><div class="big"><span data-count="${L}" data-dec="2">${litres(L)}</span><small> L</small></div><div class="wcount">${g} of ${goal} glasses</div></div>
        <div class="wglasses" role="img" aria-label="${g} of ${goal} glasses">${glasses}</div></div>`;
    }},
    {title:'Coffee', tap:'coffee', cls:'coffee', html(){       // tap anywhere on the card = one more drink at the current price; − takes the last one of this month back; the gear sets the name and the price
      const list=coffeeMonth(), total=list.reduce((n,c)=>n+(Number(c.price)||0),0), month=new Date().toLocaleDateString('en-GB',{month:'long'});
      const pic=`<div class="tpic">${coffeePic?'<img alt="" src="assets/coffee.png">':'<svg class="icon" viewBox="0 0 24 24"><path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17"/><path d="M8 3v2M12 3v2"/></svg>'}</div>`;
      return picRow(pic,`<div class="big">$<span data-count="${total}" data-dec="2" data-fix="2">${total.toFixed(2)}</span></div><div class="sub">${list.length} ${list.length===1?'cup':'cups'} · ${month}</div>`,'',`<div class="wtools"><button type="button" class="wminus" data-coffee="minus" aria-label="Delete the last drink"${list.length?'':' disabled'}>&minus;</button><button type="button" class="wgear" data-coffee="goal" aria-label="Coffee name and price"><svg class="icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg></button></div>`);
    }},
    {title:'Try today', tap:'try', cls:'tryit', show(){ return typeof Meals!=='undefined'&&!!Meals.tryInfo(); }, html(){      // one recipe with a picture, picked when the app opens; the whole card opens it (meals.js: tryInfo / openTry)
      const t=Meals.tryInfo(); if(!t) return '';
      return `<img class="tryimg" alt="" decoding="sync" src="${esc(t.url)}"><div class="trytxt"><div class="trynm">${esc(t.name)}</div><div class="sub">${esc(t.cat)}${t.kcal?' · '+t.kcal+' kcal':''}</div></div><span class="trygo">TRY IT</span>`;
    }},
    {title:'Classes', tap:'classes', html(){        // the whole tile opens today's classes
      if(typeof Classes==='undefined') return '';
      if(!S.classes.length) return `<div><div class="wname">No classes yet</div><div class="sub">Add them in Classes</div></div>`;
      const n=Classes.next();
      if(n.none) return `<div><div class="wname">${n.none==='today'?'No classes today':'No more classes today'}</div></div>`;
      const star=n.star?`<span class="tstar" aria-label="My class">${ICONS.star}</span>`:'', who=esc(n.i?n.i.name.split(' ')[0]:'TBA');
      if(n.dayOffset){                                   // nothing left today: the next class on the next day that has one, with its day in front
        const when=new Date(); when.setDate(when.getDate()+n.dayOffset);              // Tomorrow, then the weekday for the next five days, then the date (so "Sat" never reads as today)
        const day=n.dayOffset===1?'Tomorrow':n.dayOffset<=6?DAYS[n.day-1]:when.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'}).replace(',','');
        return picRow(`<div class="tpic">${Classes.avatar(n.i)}</div>`,`<div class="wname">${star}${esc(n.c.name)}</div><div class="sub">${day} · ${esc(n.c.time)} · ${who}</div>`);       // the day first on the small line, so a long class name keeps its two lines
      }
      // a class running now: a red LIVE tag at the right end of the tile's head line (not on the photo) and the name alone (no "Now:"); otherwise "Next: NAME"
      return picRow(`<div class="tpic">${Classes.avatar(n.i)}</div>`,`<div class="wname">${star}${n.now?'':'Next: '}${esc(n.c.name)}</div><div class="sub">${esc(n.c.time)} · ${who}</div>`,'','',n.now?'<span class="livetag">LIVE</span>':'');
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
  ];
  // Quiet backup reminder: shows when there's a plan and the last export is missing or older than 7 days
  function renderBackupLine(){
    const last=S.settings.lastExport, days=last?Math.floor((Date.now()-new Date(last))/864e5):null, el=$('backupLine');
    el.hidden=!activeRoutine()||(days!=null&&days<7);
    el.innerHTML=(days==null?'No backup yet':`Last backup: ${days} days ago`)+' · <u>Back up</u>';
  }
  let homeDrawn=false, homeDay=dayKey(new Date());
  const tileText=html=>html.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();       // what a tile SAYS (to tell whether it really changed)
  const tileSaid={};
  const HOME_VARIANT=window.RISEN_HOME||'friends';           // .107: index.html = 'friends', me.html = 'me' (Siza's own Home). A tile with `only:'me'` appears only on me.html
  const shown=t=>(!t.only||t.only===HOME_VARIANT)&&(!t.show||t.show());                   // a tile with a `show()` appears only while it says so (the numbers then close up)
  const tileNo=i=>1+TILES.slice(0,i).filter(shown).length;
  const collapsed=t=>(S.settings.homeCollapsed||[]).includes(t.title);                     // .114: a card can be made small (only its title line) and back, per phone, remembered
  const MI={prev:'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 20 9 12l10-8z" fill="currentColor"/><path d="M5 19V5"/></svg>',next:'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4l10 8-10 8z" fill="currentColor"/><path d="M19 5v14"/></svg>',play:'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5 19 12 7 19.5z" fill="currentColor"/></svg>',pause:'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14" stroke-width="3.2"/></svg>'};
  const CHEV='<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  // .117 the PEEK: what a minimized card still says, in one short line at the right of its title (nothing for Try today / This week / Streak / Week summary)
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
      if(t.title==='Prayer'&&typeof Prayer!=='undefined'){ const now=new Date(), nx=Prayer.next(now,prayerPlace(),prayerOffs()); return {red:true,html:'<small>to go</small> '+Prayer.left(nx.inMin)}; }
      if(t.title==='Ramadan'&&typeof Ramadan!=='undefined'){ const r=Ramadan.peek(); return r?{html:`${r.n}<small>${r.w}</small>`,center:true,red:r.red}:null; }   // .154 one number in the middle
      if(t.title==='Dhikr'&&typeof Dhikr!=='undefined') return {html:e(Dhikr.peek())};
      if(t.title==='Quran'&&typeof Quran!=='undefined') return {html:e(Quran.peek())};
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
       if(t.title==='Music'&&typeof Music!=='undefined'){ const m=Music.state(); if(m.count) mini=`<div class="mmini"><button type="button" class="mbtn s" data-music="prev" aria-label="Previous song">${MI.prev}</button><button type="button" class="mbtn s big" data-music="play" aria-label="${m.playing?'Pause':'Play'}">${m.playing?MI.pause:MI.play}</button><button type="button" class="mbtn s" data-music="next" aria-label="Next song">${MI.next}</button></div>`; }       // .116: a minimized MUSIC card keeps back / play / next
      const html=`<article class="tile min" data-tile="${t.title}"><div class="tile-head"><b>${String(tileNo(i)).padStart(2,'0')}</b>${t.label||t.title}${chev}${mini}</div></article>`; tileSaid[t.title]=tileText(html); return html; }
    const h=t.html(), pic=h&&h.__pic, head=`<div class="tile-head"><b>${String(tileNo(i)).padStart(2,'0')}</b>${t.label||t.title}${pic&&h.tag||''}${chev}</div>`;
    const cls=`tile${pic?' pic':''}${t.title==='Training'?' train':''}${t.cls?' '+t.cls:''}`, attrs=`data-tile="${t.title}"${t.tap?` data-tap="${t.tap}" role="button" tabindex="0"`:''}`;
    const html=pic?`<article class="${cls}" ${attrs}>${h.pic}<div class="tcol">${head}<div class="tile-body"><div class="ttxt">${h.text}</div>${h.extra||''}</div></div>${h.tools||''}</article>`
      :`<article class="${cls}" ${attrs}>${head}<div class="tile-body${t.stack?' stack':''}">${h}</div></article>`;
    tileSaid[t.title]=tileText(html); return html;
  }
  function toggleTile(title){                        // the small chevron on every card: minimize / show again
    const i=TILES.findIndex(x=>x.title===title); if(i<0) return;
    const set=new Set(S.settings.homeCollapsed||[]); set.has(title)?set.delete(title):set.add(title);
    S.settings.homeCollapsed=[...set]; RisenDB.setSetting('homeCollapsed',S.settings.homeCollapsed).catch(e=>toast('Could not save: '+e.message));
    const art=document.querySelector('#tiles [data-tile="'+title+'"]'); if(!art) return;
    art.outerHTML=tileHtml(TILES[i],i); const n=document.querySelector('#tiles [data-tile="'+title+'"]');
    if(n&&!n.classList.contains('min')){ n.classList.add('tileopen'); if(typeof Meds!=='undefined') Meds.loadThumbs(n); Motion.count(n,380); }
  }
  function drawHome(){                               // the greeting, the date and every tile (never the top bar or the profile photo)
    renderBackupLine();
    const nm=(S.settings.name||'').trim(), hr=new Date().getHours(), gm=hr<12?'Good morning':hr<18?'Good afternoon':'Good evening';      // `2026-12-04.7` A-style hero greeting
    $('gm').textContent=gm; $('gm').hidden=!nm; $('hello').textContent=nm||'Hello';
    if(HOME_VARIANT==='me'&&!$('hero').dataset.pick){ const L=['assets/hero.jpg','assets/hero-3.jpg','assets/hero-4.jpg','assets/hero-w1.jpg','assets/hero-w2.jpg','assets/hero-w3.jpg','assets/hero-w4.jpg','assets/hero-w5.jpg','assets/hero-w6.jpg','assets/hero-w7.jpg','assets/hero-w8.jpg','assets/hero-w9.jpg','assets/hero-w10.jpg','assets/hero-w11.jpg','assets/hero-w12.jpg','assets/hero-w13.jpg','assets/hero-w14.jpg','assets/hero-w15.jpg','assets/hero-w16.jpg','assets/hero-w17.jpg','assets/hero-w18.jpg','assets/hero-w19.jpg','assets/hero-w20.jpg','assets/hero-d1.jpg','assets/hero-d2.jpg','assets/hero-d3.jpg','assets/hero-m1.jpg','assets/hero-m2.jpg','assets/hero-m3.jpg','assets/hero-m4.jpg','assets/hero-m5.jpg']; let last=null; try{last=localStorage.getItem('risen.hero');}catch(_){}      // one portrait per opening, never the last one (all three framed alike: face on the right)
      const C=L.filter(x=>x!==last), pick=C[Math.floor(Math.random()*C.length)]||L[0]; $('hero').src=pick; $('hero').dataset.pick=pick; $('hero').classList.toggle('c',/hero-w[12]\./.test(pick)); try{localStorage.setItem('risen.hero',pick);}catch(_){} }
    $('hero').hidden=HOME_VARIANT!=='me'; $('greet').classList.toggle('withhero',HOME_VARIANT==='me');        // the portrait is Siza's: only on his Home
    $('today').textContent=todayText();      // `2026-12-06.3` same date as every page
    homeDay=dayKey(new Date());
    if(!Music.state().ready) Music.load();                                 // (the songs, both Homes)
    $('tiles').classList.toggle('still',homeDrawn); homeDrawn=true;      // the entrance animation plays once, not at every refresh
    $('tiles').innerHTML=TILES.map((t,i)=>shown(t)?tileHtml(t,i):'').join('');
    if(typeof Meds!=='undefined') Meds.loadThumbs($('tiles'));                                  // the box photos on the SUPPLEMENTS tile (same loader as the Supps tab)
  }
  function renderHome(){
    if(typeof Profile!=='undefined') Profile.avatars();
    drawHome();
  }
  // The minute timer: only the tiles that depend on the clock (SUPPLEMENTS, CLASSES, WATER) are looked at, and one is redrawn only when what it says has really
  // changed. A new day redraws the greeting and the tiles. It never touches the top bar or the profile photo.
  const CLOCK_TILES=['Supplements','Classes','Water','Prayer','Dhikr','Quran','Ramadan'];
  function tickHome(){
    if(dayKey(new Date())!==homeDay) return drawHome();
    for(const name of CLOCK_TILES){
      const i=TILES.findIndex(x=>x.title===name), art=document.querySelector('#tiles [data-tile="'+name+'"]'); if(i<0||!art) continue;
      const prev=tileSaid[name], html=tileHtml(TILES[i],i); if(tileSaid[name]===prev) continue;            // unchanged: leave the tile alone
      art.outerHTML=html; if(name==='Supplements'&&typeof Meds!=='undefined') Meds.loadThumbs(document.querySelector('#tiles [data-tile="'+name+'"]'));
    }
  }

  // the MUSIC card follows the player: redrawn when it changes (play / pause / song), its bar and time move on every tick without a redraw
  function redrawMusic(){ const i=TILES.findIndex(x=>x.title==='Music'), art=document.querySelector('#tiles [data-tile="Music"]'); if(i<0||!art||$('view-home').hidden) return; art.outerHTML=tileHtml(TILES[i],i); if(!$('musicSheet').hidden) paintSongs(); }
  Music.on(redrawMusic);
  Music.onTick(()=>{ const m=Music.state(), i=document.querySelector('#tiles .tile.music .mbar i'); if(!i||!m.dur) return; i.style.width=Math.min(100,m.pos/m.dur*100)+'%'; const p=document.querySelector('#tiles .tile.music .mpos'); if(p) p.textContent=fmtT(m.pos); });

  // BAKING card (.141, me.html only): ONE picture from the baking folder per opening (never the one of the last opening), with that recipe's name when the
  // recipe file is on the phone (database `risen-baking`, read only). The pictures come by themselves (BakingPics, the same cache as baking.html).
  setTimeout(()=>{ if((window.RISEN_HOME||'friends')==='me'&&typeof BakingPics==='function'){      // (after all scripts: repofolder.js loads after app.js)
    const BP=BakingPics();
    const bookOf=()=>new Promise(res=>{ try{ const r=indexedDB.open('risen-baking',1);
      r.onupgradeneeded=()=>{ const d=r.result; if(!d.objectStoreNames.contains('kv')) d.createObjectStore('kv'); if(!d.objectStoreNames.contains('photos')) d.createObjectStore('photos'); };
      r.onsuccess=()=>{ try{ const g=r.result.transaction('kv').objectStore('kv').get('book'); g.onsuccess=()=>{ res(g.result||null); r.result.close(); }; g.onerror=()=>{ res(null); r.result.close(); }; }catch(e){ res(null); } };
      r.onerror=()=>res(null); }catch(e){ res(null); } });
    const bakePrep=async()=>{
      if(bakeCard.url) return;
      let keys=[]; try{ keys=await BP.keys(); }catch(e){}
      const book=await bookOf(); if(book&&Array.isArray(book.recipes)) bakeCard.count=book.recipes.length;
      if(keys.length){
        let last=''; try{ last=localStorage.getItem('risen.bakepic')||''; }catch(e){}
        const pool=keys.length>1?keys.filter(k=>k!==last):keys, k=pool[Math.floor(Math.random()*pool.length)];
        const g=await BP.get(k).catch(()=>null);
        if(g){ bakeCard.url=g.url; bakeCard.key=k; try{ localStorage.setItem('risen.bakepic',k); }catch(e){}
          const [cat,id]=k.split('/'), rec=book&&book.recipes&&book.recipes.find(r=>r.id===id), ct=book&&book.categories&&book.categories.find(c=>c.id===(cat==='main'?id:cat));
          bakeCard.name=rec?rec.name:(ct?ct.name:''); }
      }
      if(typeof Meals!=='undefined') Meals.bakeChanged();
    };
    BP.onChange=()=>{ if(!bakeCard.url) bakePrep(); };
    setTimeout(()=>{ bakePrep(); BP.sync().catch(()=>{}); },2500);
    document.addEventListener('visibilitychange',()=>{ if(!document.hidden){ BP.sync().catch(()=>{}); bookOf().then(b=>{ const n=b&&b.recipes?b.recipes.length:0; if(n!==bakeCard.count){ bakeCard.count=n; if(typeof Meals!=='undefined') Meals.bakeChanged(); } }); } });
  } },0);

  // TRY TODAY (.98): the recipe of this opening is picked as soon as the data is loaded, and again when recipes arrive later (meals.js sends `risen-try`)
  const tryReady=()=>{ if(!app.classList.contains('hidden')&&!$('view-home').hidden) drawHome(); };       // (also under a pop-up: it only draws the tiles behind it)
  addEventListener('risen-try',tryReady);
  // every minute while Home is open: the time moves on (a dose becomes due, a class gets close, a new day starts at midnight); see tickHome()
  setInterval(()=>{ if(loaded&&!app.classList.contains('hidden')&&!$('view-home').hidden&&!document.querySelector('.sheet-wrap:not([hidden])')) tickHome(); },60000);

  // ---- Tabs ----
  const TAB_TITLES={home:'Home',gym:'Gym',meals:'Meals',meds:'Supplements',classes:'Classes',deen:'Qiyam'};
  let tabSlide=false;                      // true while a tab swipe changes the page (it slides the pages itself, so show() adds no fade)
  function show(view){
    const wasHome=!$('view-home').hidden, changed=!!document.querySelector('.view:not([hidden]):not(#view-'+view+')');
    document.querySelectorAll('.view').forEach(v=>v.hidden=v.id!=='view-'+view);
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
  function dropDeen(){ if(deenFrame){ deenFrame.remove(); deenFrame=null; } if(!$('view-deen').hidden) show('home'); }
  function openDeen(){
    // `2026-12-06.12` a release waiting to load: load it FIRST (straight onto the Deen tab), so the frame never runs newer code than the page around it
    if(!deenFrame&&updateWaiting&&!reloading){ try{ sessionStorage.setItem('risen.toTab','deen'); }catch(e){} reloadToHome(); return; }
    if(!deenFrame){ deenFrame=document.createElement('iframe'); deenFrame.className='deenframe'; deenFrame.title='Qiyam'; deenFrame.src='qiyam/?in=risen'; $('view-deen').appendChild(deenFrame); }
    show('deen');
  }
  if(HOME_VARIANT==='me'){ const q=$('tabDeen'); if(q){ q.hidden=false; $('tabbar').style.setProperty('--tabn',6); } }
  document.querySelector('.tabbar').onclick=e=>{const t=e.target.closest('.tab'); if(!t) return; if(t.dataset.go==='deen'){ openDeen(); return; } if(t.dataset.view==='gym') Gym.open(); else if(t.dataset.view==='meds') Meds.open(); else if(t.dataset.view==='classes') Classes.open(); else if(t.dataset.view==='meals') Meals.open(); else show(t.dataset.view)};
  // The floating tab bar steps aside while a text field is focused (keyboard up), and comes back as soon as none is.
  // The state is never trusted to "focus lost" alone: a field that is redrawn away while still focused (iPhone: tapping a button
  // does not leave the field) sends no such event. So it is simply re-checked on every focus change, tap and redraw.
  { const FIELD='input:not([type=file]):not([type=checkbox]):not([type=radio]):not([type=button]),textarea,select';
    const sync=()=>{ const a=document.activeElement; document.body.classList.toggle('typing',!!(a&&a.isConnected&&a.matches&&a.matches(FIELD))); };
    let queued=false; const soon=()=>{ if(queued) return; queued=true; setTimeout(()=>{ queued=false; sync(); },0); };
    document.addEventListener('focusin',sync);
    document.addEventListener('focusout',()=>setTimeout(sync,120));       // moving from one field to the next: no flicker
    for(const ev of ['click','touchend']) document.addEventListener(ev,()=>setTimeout(sync,60),{capture:true,passive:true});
    new MutationObserver(soon).observe(document.body,{childList:true,subtree:true});      // any redraw
    document.addEventListener('visibilitychange',sync); }
  // iPhone keeps the page nudged after the keyboard closes (or after the field it was typing in is redrawn away): every tap then lands a row
  // above or below the finger. This app never scrolls the window itself, so whenever no field is focused the window is put back at the origin.
  { const FIELD='input:not([type=file]):not([type=checkbox]):not([type=radio]):not([type=button]),textarea,select';
    const settle=()=>{ const a=document.activeElement; if(a&&a.matches&&a.matches(FIELD)&&a.isConnected) return;
      const vv=window.visualViewport, off=(window.scrollY||0)+(document.scrollingElement?document.scrollingElement.scrollTop:0)+(vv?Math.abs(vv.offsetTop||0)+Math.abs(vv.offsetLeft||0):0);
      if(off>0.5) window.scrollTo(0,0); };
    document.addEventListener('focusout',()=>{ setTimeout(settle,80); setTimeout(settle,400); });
    for(const ev of ['click','touchend']) document.addEventListener(ev,()=>setTimeout(settle,120),{capture:true,passive:true});
    if(window.visualViewport){ visualViewport.addEventListener('resize',()=>setTimeout(settle,60)); visualViewport.addEventListener('scroll',()=>setTimeout(settle,60)); }
    window.addEventListener('scroll',()=>setTimeout(settle,60),{passive:true}); }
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
    const typing=()=>{ const a=document.activeElement; return document.body.classList.contains('typing')||!!(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)); };
    const overlay=()=>!!document.querySelector('.subpage.open,#settings.open,.sheet-wrap:not([hidden]),.pviewer.open');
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
    const typing=()=>{ const a=document.activeElement; return document.body.classList.contains('typing')||!!(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)); };
    const overlay=()=>!!document.querySelector('.subpage.open,#settings.open,.sheet-wrap:not([hidden]),.pviewer.open');
    const hide=()=>{ el.classList.add('snap'); place(0,0); clearTimeout(timer); timer=setTimeout(()=>{ el.classList.remove('snap'); if(!busy) put('pull'); },320); };
    function start(e){
      st=null; if(busy||e.touches.length!==1||app.classList.contains('hidden')) return;
      const view=e.currentTarget, sub=view.classList.contains('subpage');
      if(sub){                                                                                // .157 an inner page (not the Azkar page, not a coach's user pages)
        if(!view.classList.contains('open')||view.id==='azkarPage'||document.body.classList.contains('usersopen')||!$('gymLog').hidden) return;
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
      if('serviceWorker' in navigator) jobs.push(navigator.serviceWorker.getRegistration().then(r=>r&&r.update()));
      await Promise.race([Promise.allSettled(jobs),new Promise(r=>setTimeout(r,12000))]);
      if(typeof Meals!=='undefined') await Meals.tryPrep();
      if(!$('view-home').hidden) drawHome();
      return true;
    }
    document.querySelectorAll('.view,.subpage:not(#azkarPage)').forEach(v=>{
      v.addEventListener('touchstart',start,{passive:true}); v.addEventListener('touchmove',move,{passive:false});
      v.addEventListener('touchend',end,{passive:true}); v.addEventListener('touchcancel',end,{passive:true});
    });
    return {refresh};
  })();
  $('tiles').onclick=e=>{
    const cv=e.target.closest('[data-chev]'); if(cv){ toggleTile(cv.dataset.chev); return; }          // the chevron on a card
    const mu=e.target.closest('[data-music]');                                           // the buttons on the MUSIC card
    if(mu){ const c=mu.dataset.music; if(c==='play') Music.toggle(); else if(c==='next') Music.next(); else if(c==='prev') Music.prev(); else if(c==='shuffle') Music.setShuffle(!Music.state().shuffle); else if(c==='set') openSongs(); else if(c==='add'){ openSongs(); $('musicFile').click(); } return; }
    const mt=e.target.closest('.tile.min'); if(mt){ toggleTile(mt.dataset.tile); return; }        // a tap anywhere on a minimized card shows it again (never presses its buttons)
    const dk=e.target.closest('[data-dhikr]'); if(dk){ Dhikr.click(dk); return; }
    const qn=e.target.closest('[data-quran]'); if(qn){ Quran.click(qn); return; }          // .151 the QURAN card (quran.js)          // .144 the DHIKR card (dhikr.js)
    if(e.target.closest('[data-prayer]')){ openPrayer(); return; }                      // the gear on the PRAYER card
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
  addEventListener('risen-db',e=>{ if(e.detail==='closed') storageProblem('RISEN was updated','RISEN was updated in another window. Close this window, then reopen RISEN. Your data has not been deleted.'); });
  $('storageRetry').onclick=()=>location.reload();
  // Back to the front (from another app, or the phone was unlocked): Home shows the current day, doses and next class
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState==='visible'&&loaded&&!app.classList.contains('hidden')&&!$('view-home').hidden) renderHome();
  });
  // TRY TODAY: this opening's recipe is picked once the data is loaded AND every script has run (meals.js comes after this file); asking again is harmless
  const tryStart=()=>{ if(typeof Meals!=='undefined') Meals.tryPrep().then(ok=>{ if(ok) tryReady(); }); };
  ready.then(()=>{ if(document.readyState==='complete') tryStart(); else addEventListener('load',tryStart,{once:true}); });
  // The intro picture is a short looping clip (assets/bg.mp4, the still bg.jpg shows first / in Low Power Mode): it plays only while the intro is on screen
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
    backupPrompt();
    }finally{ entering=false; }
  };


  // ---- Role (.164): never asked any more. Everyone is a student; the public app's Settings has ONE switch "Instructor mode" (Coach group) that adds Users. ----
  // (me.html always has Users and no switch.) Setting `role`: 'instructor' = on, anything else = off. Switching off only hides Users: the users stay.
  window.RisenRole=()=>S.settings.role||'';
  const isMe=()=>window.RISEN_HOME==='me';
  function paintRole(){ $('roleBtn').hidden=isMe(); $('roleVal').textContent=S.settings.role==='instructor'?'On':'Off'; $('roleVal').style.color=S.settings.role==='instructor'?'var(--volt)':'var(--muted)'; }
  $('roleBtn').onclick=async()=>{
    S.settings.role=S.settings.role==='instructor'?'student':'instructor';
    try{ await RisenDB.setSetting('role',S.settings.role); }catch(err){ toast('Could not save'); }
    paintRole(); if(typeof Coach!=='undefined') Coach.refresh();
    toast(S.settings.role==='instructor'?'Instructor mode on: Users added below':'Instructor mode off');
  };
  function paintPack(){ if(typeof Meals!=='undefined'&&Meals.parked){ $('recipePackBtn').style.display='none'; return; } const on=S.settings.recipePack==='yes'; $('recipePackBtn').innerHTML='<span>RISEN recipes</span><span style="float:right;color:var(--muted)">'+(on?'Loaded':'Not loaded')+'</span>'; }

  // ---- Settings ----
  const fmtRest=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
  function toast(msg){const t=$('toast'); t.textContent=msg; t.classList.add('show'); clearTimeout(toast.t); toast.t=setTimeout(()=>t.classList.remove('show'),2600)}
  function openSettings(seg){
    Profile.showPane(seg==='info'?'info':'settings');            // the profile page opens on SETTINGS
    $('restVal').textContent=fmtRest(S.settings.restSec);
    $('settings').classList.add('open'); $('settings').setAttribute('aria-hidden','false'); $('settings').scrollTop=0;
    paintRole(); paintPack();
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
    $('resetSheet').hidden=true; dropDeen(); Gym.reset(); if(typeof Music!=='undefined') await Music.reset(); await load(); renderHome();
    $('settings').classList.remove('open'); $('settings').setAttribute('aria-hidden','true');
    app.classList.add('hidden'); intro.classList.remove('hidden'); toast('All data deleted');
  };

  // ---- Backup: export to a file, import from a file ----
  async function exported(){ S.settings.lastExport=new Date().toISOString(); await RisenDB.setSetting('lastExport',S.settings.lastExport); renderHome(); }
  $('backupLine').onclick=()=>doExport();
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
    return {blob, file:new File([blob],'RISEN-backup.json',{type:'application/json'})};
  }
  const canShareFile=f=>{ try{ return !!(navigator.canShare&&navigator.canShare({files:[f]})); }catch(e){ return false; } };
  // Weekly "Back up now?" when the app is opened: only if there is something to lose, the last backup is a week old (or
  // missing) and the question was not asked in the last 7 days. The file is prepared while the question is on screen,
  // so one tap on BACK UP NOW opens the share sheet.
  async function backupPrompt(){
    const has=S.workouts.length||S.sessions.length||S.meds.length||S.recipes.length||S.classlogs.length;
    if(!has||S.settings.activeSession) return;
    const age=iso=>iso?Math.floor((Date.now()-new Date(iso))/864e5):null, last=age(S.settings.lastExport), asked=age(S.settings.backupAsked);
    if((last!=null&&last<7)||(asked!=null&&asked<7)) return;
    S.settings.backupAsked=new Date().toISOString(); RisenDB.setSetting('backupAsked',S.settings.backupAsked);
    buildBackup().then(({file})=>{ if(canShareFile(file)) readyBackup={file,at:Date.now()}; }).catch(()=>{});
    const yes=await ask({title:'Back up now?',text:(last==null?'You have no backup yet.':'Your last backup was '+last+' days ago.')+' Everything is stored only on this phone.',ok:'BACK UP NOW',cancel:'Later'});
    if(yes) doExport();
  }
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
    let b; try{ b=JSON.parse(await f.text()) }catch(e){ toast('That file is not a RISEN backup'); return; }
    if(!b||b.app!=='RISEN'){ toast('That file is not a RISEN backup'); return; }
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
  let res; try{ res=await RisenDB.importAll(b); }catch(e){ toast(e.message==='Not a RISEN backup'?'That file is not a RISEN backup':e.message); return; }
  dropDeen(); await load(); await Gym.followLibrary({force:true}); await Classes.matchSeed(); // an older backup follows the current exercise list and class ids
    openSettings(); renderHome(); toast(res&&res.settingsOnly?'Name and rest timer restored':'Backup restored');
};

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
      +step(3,'<div class="ill-icon"><img src="assets/icon-180.png" alt=""><span>RISEN</span></div>','Open RISEN from its icon','Always use the icon, not Safari. Your data lives in the app.')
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
