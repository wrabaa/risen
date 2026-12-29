// NOOR app shell: the Home with four cards (Ramadan · Prayer · Dhikr · Quran), the backup sheet, the minute timer.
// Started 4 Dec 2026 as a copy of RISEN's Islamic cards (RISEN release 2026-12-03.6). The card files prayer.js, dhikr.js, quran.js, ramadan.js
// and shared.js are RISEN's own files, unchanged; the Prayer card's code below is copied from RISEN's app.js.
  const S={settings:{}};
  function toast(msg){const t=$('toast'); t.textContent=msg; t.classList.add('show'); clearTimeout(toast.t); toast.t=setTimeout(()=>t.classList.remove('show'),2600)}
  // .13 12-hour clock (Siza): times without AM/PM; only the big next-prayer time gets a small AM / PM
  const mod=m=>((Math.round(m)%1440)+1440)%1440;
  const clk12=m=>{ m=mod(m); return (Math.floor(m/60)%12||12)+':'+String(m%60).padStart(2,'0'); };
  const ampm=m=>mod(m)<720?'AM':'PM';
  const dayKey=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');

  // ---- Prayer times (.108, me.html only): the settings are `prayerOffsets` {fajr:+2,…} (minutes, any number), `prayerHijri` (±days), `prayerLat` / `prayerLon` (default Baabda) ----
  const prayerOffs=()=>S.settings.prayerOffsets||{};
  const prayerPlace=()=>({lat:S.settings.prayerLat!=null?S.settings.prayerLat:Prayer.DEF.lat,lon:S.settings.prayerLon!=null?S.settings.prayerLon:Prayer.DEF.lon});
  // .27 WORLDWIDE: method (setting prayerMethod 'auto' | key), Asr (prayerAsr 'auto' | 'std' | 'hanafi'), auto location (prayerAuto, default on)
  function prayerCfg(){
    const p=prayerPlace(), reg=Prayer.region(p.lat,p.lon), pm=S.settings.prayerMethod, method=pm&&pm!=='auto'&&Prayer.METHODS[pm]?pm:reg.key;
    const pa=S.settings.prayerAsr, asr=pa==='hanafi'?2:pa==='std'?1:(Prayer.HANAFI_AUTO.includes(method)?2:1);
    Prayer.config({method,asr,ramadan:typeof Ramadan!=='undefined'&&Ramadan.active()});
    return {method,asr,where:reg.where,auto:!pm||pm==='auto'};
  }
  function placeLine(){ const c=prayerCfg(); return (c.where?c.where:'Your location')+' · '+Prayer.METHODS[c.method].name; }
  const kmBetween=(a,b)=>{ const r=x=>x*Math.PI/180, d=Math.sin(r(b.lat-a.lat)/2)**2+Math.cos(r(a.lat))*Math.cos(r(b.lat))*Math.sin(r(b.lon-a.lon)/2)**2; return 6371*2*Math.atan2(Math.sqrt(d),Math.sqrt(1-d)); };
  function autoLocate(){                                              // on open: moved more than 30 km → follow (times, Qibla, method)
    if(S.settings.prayerAuto===false||!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(pos=>{
      const here={lat:pos.coords.latitude,lon:pos.coords.longitude}; if(kmBetween(prayerPlace(),here)<30) return;
      S.settings.prayerLat=here.lat; S.settings.prayerLon=here.lon;
      RisenDB.setSetting('prayerLat',here.lat).then(()=>RisenDB.setSetting('prayerLon',here.lon)).catch(()=>{});
      const c=prayerCfg(); renderHome(); toast('📍 '+L('Prayer times updated for where you are')+(c.where?' · '+L(c.where):''));
    },()=>{},{timeout:15000,maximumAge:30*60000,enableHighAccuracy:false});
  }
  const savePrayer=(k,v)=>{ S.settings[k]=v; RisenDB.setSetting(k,v).then(()=>savedFlash('prSaved')).catch(e=>toast('Could not save: '+e.message)); };
  function paintPrayer(){
    const o=prayerOffs(), t=Prayer.times(new Date(),prayerPlace(),o);
    $('prList').innerHTML=Prayer.NAMES.map(n=>{ const v=Number(o[n])||0; return `<div class="prrow"><div class="prname"><b>${Prayer.LABEL[n]}</b><span>${clk12(t[n])}</span></div><button type="button" class="stepbtn sm" data-pr="${n}" data-d="-1" aria-label="${Prayer.LABEL[n]} one minute earlier">&minus;</button><div class="prval${v?' on':''}">${v>0?'+':''}${v} min</div><button type="button" class="stepbtn sm" data-pr="${n}" data-d="1" aria-label="${Prayer.LABEL[n]} one minute later">+</button></div>`; }).join('');
    const a=Number(S.settings.prayerHijri)||0; $('prHijri').textContent=(a>0?'+':'')+a+' day'+(Math.abs(a)===1?'':'s');
    $('prHijriDate').textContent=Prayer.hijri(new Date(),prayerPlace(),o,a);
    const p=prayerPlace(); $('prPlace').textContent=(S.settings.prayerLat!=null?'Your location':'Baabda, Lebanon')+' · '+p.lat.toFixed(2)+', '+p.lon.toFixed(2);
    const c=prayerCfg(); $('prMethod').value=S.settings.prayerMethod||'auto';
    $('prMethodNow').textContent=(c.auto?'Using: ':'')+Prayer.METHODS[c.method].name+(c.auto&&c.where&&!Prayer.METHODS[c.method].name.startsWith(c.where)?' ('+c.where+')':'')+' · Asr '+(c.asr===2?'Hanafi':'Standard');
    document.querySelectorAll('#prAutoSeg button').forEach(b=>b.setAttribute('aria-selected',String((b.dataset.v==='on')===(S.settings.prayerAuto!==false))));
    document.querySelectorAll('#prAsrSeg button').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.v===(S.settings.prayerAsr||'auto'))));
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
  $('prMethod').onchange=e=>{ savePrayer('prayerMethod',e.target.value); paintPrayer(); };
  $('prAutoSeg').onclick=e=>{ const b=e.target.closest('[data-v]'); if(!b) return; savePrayer('prayerAuto',b.dataset.v==='on'); paintPrayer(); if(b.dataset.v==='on') autoLocate(); };
  $('prAsrSeg').onclick=e=>{ const b=e.target.closest('[data-v]'); if(!b) return; savePrayer('prayerAsr',b.dataset.v); paintPrayer(); };
  $('prBaabda').onclick=()=>{ S.settings.prayerAuto=false; RisenDB.setSetting('prayerAuto',false).catch(()=>{}); delete S.settings.prayerLat; delete S.settings.prayerLon; Promise.all([RisenDB.setSetting('prayerLat',null),RisenDB.setSetting('prayerLon',null)]).then(()=>savedFlash('prSaved')); paintPrayer(); };
  const closePrayer=()=>{ flushPrayer(); $('prayerSheet').hidden=true; renderHome(); };
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) flushPrayer(); }); addEventListener('pagehide',flushPrayer);
  $('prDone').onclick=closePrayer; $('prDone2').onclick=closePrayer;
  $('prayerSheet').addEventListener('click',e=>{ if(e.target===$('prayerSheet')) closePrayer(); });          // a tap on the dark area closes it too

  // ---- .11 Prayer tracker: setting prayLog {'YYYY-MM-DD': ['fajr','dhuhr',…]} (kept ~400 days, in Backup) ----
  const FIVE=['fajr','dhuhr','asr','maghrib','isha'];
  const prayedOn=k=>((S.settings.prayLog||{})[k]||[]).filter(n=>FIVE.includes(n));
  const addDays=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n,12);
  function streak(now){
    let d=addDays(now,0), n=0; if(prayedOn(dayKey(d)).length<5) d=addDays(d,-1);
    while(prayedOn(dayKey(d)).length>=5 && n<1000){ n++; d=addDays(d,-1); }
    return n;
  }
  function trackHtml(now){
    const c=prayedOn(dayKey(now)).length, st=streak(now);
    let dots=''; const mon=addDays(now,-((now.getDay()+6)%7));          // .29 week dots Monday → Sunday
    for(let i=0;i<7;i++){ const d=addDays(mon,i), k=prayedOn(dayKey(d)).length, cur=dayKey(d)===dayKey(now), later=dayKey(d)>dayKey(now);
      dots+=`<i class="${k>=5?'full':k?'part':''}${cur?' now':''}${later?' later':''}" title="${d.toLocaleDateString('en-GB',{weekday:'short'})} ${k}/5"></i>`; }
    return `<div class="ptrack"><span class="pcount"><b>${c}</b>/5 today</span><span class="pweek" aria-hidden="true">${dots}</span><span class="pstreak">Streak <b>${st}</b></span></div>`;
  }
  async function togglePray(n){
    const now=new Date(), t=Prayer.times(now,prayerPlace(),prayerOffs());
    if(now.getHours()*60+now.getMinutes()<t[n]) return toast('Not time yet');
    const k=dayKey(now), log={...(S.settings.prayLog||{})}, cur=prayedOn(k);
    log[k]=cur.includes(n)?cur.filter(x=>x!==n):[...cur,n];
    const keys=Object.keys(log).sort(); while(keys.length>400) delete log[keys.shift()];
    S.settings.prayLog=log; renderHome();
    if(log[k].length===5&&!cur.includes(n)) toast('5/5 today ✓');
    try{ await RisenDB.setSetting('prayLog',log); }catch(e){ toast('Could not save: '+e.message); }
  }

  // ---- The cards: add a new card by adding an entry here ----
  // `2026-12-11.6` an older index.html (kept by the phone) may not load music.js yet: a silent stand-in keeps the Home working; the Music card just waits
  const Mu=window.QMusic||{init(){},load(){},on(){},onTick(){},toggle(){},next(){},prev(){},setShuffle(){},add:async()=>({added:0,skipped:0,failed:0}),remove:async()=>{},removeAll:async()=>{},state:()=>({ready:false,count:0,list:[],playing:false,shuffle:true,repeat:false,pos:0,dur:0}),setRepeat(){}};
  const MI={prev:'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 20 9 12l10-8z" fill="currentColor"/><path d="M5 19V5"/></svg>',next:'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4l10 8-10 8z" fill="currentColor"/><path d="M19 5v14"/></svg>',play:'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5 19 12 7 19.5z" fill="currentColor"/></svg>'};
  const TILES=[
    {title:'Ramadan', cls:'ramadan', html(){ return Ramadan.tileHtml(); }},
    {title:'Prayer', cls:'prayer', html(){       // .108 (Siza's Home only): the next prayer big with the minutes left, then the six times; the gear fine-tunes each time
      const now=new Date(), place=prayerPlace(), offs=prayerOffs(), t=Prayer.times(now,place,offs), nx=Prayer.next(now,place,offs), hj=Prayer.hijri(now,place,offs,S.settings.prayerHijri);
      const did=prayedOn(dayKey(now));        // .11 tracker: tap a prayer's time to tick it prayed (sunrise is not a prayer)
      const cols=Prayer.NAMES.map(n=>n==='sunrise'
        ?`<div class="pcol sun"><span>${Prayer.LABEL[n]}</span><b>${clk12(t[n])}</b><i class="pck"></i></div>`
        :`<button type="button" class="pcol${n===nx.name&&!nx.tomorrow?' next':''}${did.includes(n)?' done':''}" data-pray="${n}" aria-pressed="${did.includes(n)}" aria-label="${Prayer.LABEL[n]}"><span>${Prayer.LABEL[n]}</span><b>${clk12(t[n])}</b><i class="pck">${did.includes(n)?'✓':''}</i></button>`).join('');
      return `<div class="wtools"><button type="button" class="wgear" data-prayer="set" aria-label="Prayer times settings"><svg class="icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg></button></div>
        <div class="pbody"><div class="pline"><div><div class="pnext">${Prayer.LABEL[nx.name]}${nx.tomorrow?' <small>tomorrow</small>':''}</div><div class="ptime">${clk12(nx.time)}<small class="pampm">${ampm(nx.time)}</small></div></div><div class="pleft"><span>to go</span><b>${Prayer.left(nx.inMin)}</b></div></div>
        <div class="prow">${cols}</div>${trackHtml(now)}${S.settings.prayerLat!=null?`<div class="pwhere">📍 ${esc(placeLine())}</div>`:''}</div>`;
    }},
    {title:'Quran', cls:'quran', html(){ return Quran.tileHtml(); }},
    {title:'Dhikr', label:'Tasabih', cls:'dhikr', html(){      // `2026-12-21.2` (Siza) shown as TASABIH (title 'Dhikr' stays: order / minimized are saved under it)
 return Dhikr.tileHtml(); }},
    {title:'Asma al-Husna', cls:'asma', html(){ return Asma.tileHtml(); }},
    {title:'Fasting', cls:'fasting', html(){ return Fasting.tileHtml(); }},
    {title:'Week', cls:'week', html(){ return Week.tileHtml(); }},
    {title:'Qibla', cls:'qibla', html(){ return Qibla.tileHtml(); }},
    {title:'Music', label:'Zikir', cls:'music', html(){      // `2026-12-21.1` (Siza) the player is called ZIKIR on screen (title 'Music' stays: card order / minimized are saved under it)
       // `2026-12-11.4` QIYAM's own player (copy of RISEN's MUSIC card): play / pause / next / back / shuffle; the note button lists, adds and deletes songs
      const m=Mu.state(), gear=`<div class="wtools"><button type="button" class="wgear" data-music="set" aria-label="Songs"><svg class="icon" viewBox="0 0 24 24"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg></button></div>`;
      if(!m.ready) return gear+`<div class="mbody"><div class="sub">Loading…</div></div>`;
      if(!m.count) return gear+`<div class="mbody"><div class="mname">No songs yet</div><div class="sub">Add your songs from the Files app</div><button class="ghost madd" type="button" data-music="add">+ ADD SONGS</button></div>`;
      const pct=m.dur?Math.min(100,m.pos/m.dur*100):0;
      return gear+`<div class="mbody"><div class="mhead" data-noswipe>${m.art?`<img class="mart" alt="" src="${esc(m.art)}">`:''}<div class="mtxt"><div class="mname${m.playing?' on':''}">${esc(m.active?m.name:'Your songs')}</div>
        <div class="msub">${m.count} song${m.count===1?'':'s'} · Shuffle ${m.shuffle?'on':'off'}</div></div></div>
        <div class="mctl"><button type="button" class="mbtn sh${m.shuffle?' on':''}" data-music="shuffle" aria-label="Shuffle"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 3h5v5"/><path d="M4 20 21 3"/><path d="M21 16v5h-5"/><path d="M15 15l6 6"/><path d="M4 4l5 5"/></svg></button>
          <button type="button" class="mbtn" data-music="prev" aria-label="Previous song">${MI.prev}</button>
          <button type="button" class="mbtn big" data-music="play" aria-label="${m.playing?'Pause':'Play'}">${m.playing?'<svg class="icon" viewBox="0 0 24 24"><path d="M8 5v14M16 5v14" stroke-width="3.2"/></svg>':MI.play}</button>
          <button type="button" class="mbtn" data-music="next" aria-label="Next song">${MI.next}</button>
          <button type="button" class="mbtn rp${m.repeat?' on':''}" data-music="repeat" aria-label="Repeat one"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/><path d="M11.5 10.5 13 9.5v5" stroke-width="1.8"/></svg></button></div>
        <div class="mbar"><i style="width:${pct}%"></i></div><div class="mtimes"><span class="mpos">${fmtT(m.pos)}</span><span>${m.dur?fmtT(m.dur):''}</span></div></div>`;
    }},
  ];
  // ---- MUSIC (`2026-12-11.4`, copied from RISEN app.js): the songs sheet; the card redraws itself (in place, no flicker) when the player changes ----
  function fmtT(s){ s=Math.max(0,Math.round(s||0)); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); }
  Mu.init({shuffle:()=>S.settings.qiyamShuffle!==false,setShuffle:v=>{ S.settings.qiyamShuffle=v; RisenDB.setSetting('qiyamShuffle',v).catch(()=>{}); },
    repeat:()=>S.settings.qiyamRepeat===true,setRepeat:v=>{ S.settings.qiyamRepeat=v; RisenDB.setSetting('qiyamRepeat',v).catch(()=>{}); },
    repo:{api:'https://api.github.com/repos/wrabaa/risen/contents/qiyam/music',base:'music/',cache:'risen.qiyam.music',key:'risen.qiyamMusicRepo'}}); // this repo's qiyam/music/ folder, not noor's — different cache name so it never touches the standalone app's saved songs (same origin, shared Cache Storage)      // `2026-12-11.9` repeat one
  if(Mu.swipe) Mu.swipe($('tiles'));                                        // `2026-12-11.9` swipe the cover = next / previous song
  // `2026-12-11.6` the 'My songs' sheet is made HERE (not in index.html): an older index.html kept by the phone next to this newer app.js can never
  // break the Home again (Siza: the cards stopped answering after the Music release)
  if(!$('musicSheet')) document.body.insertAdjacentHTML('beforeend',`<div class="sheet-wrap" id="musicSheet" hidden> <div class="sheet"> <h2>My songs</h2> <button class="prtopdone" type="button" id="muDone">DONE</button> <p>Songs added here stay on this phone (not in the backup, up to 30 MB each). ☁ songs come from the music folder on GitHub: they play over the internet, ⬇ keeps one for offline.</p> <div class="mulist" id="muList"></div> <button class="primary nogl" type="button" id="muAdd">+ ADD SONGS</button> <input type="file" id="musicFile" accept="audio/*,.mp3,.m4a,.wav,.aac" multiple hidden> <button class="ghost danger mudelall" type="button" id="muDelAll" hidden>DELETE ALL SONGS</button> <button class="ghost mudone2" type="button" id="muDone2">DONE</button> </div> </div>`);
  function paintSongs(){                                       // `2026-12-11` phone songs (🗑) + GitHub songs (☁: ⬇ save for offline / ✓ saved)
    const st=Mu.state(), l=st.list;
    $('muDelAll').hidden=st.phoneCount<2;          // only worth it with two phone songs or more (GitHub songs are deleted on GitHub)
    const ICON={save:'<svg class="icon" viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',done:'<svg class="icon" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7"/></svg>',del:'<svg class="icon" viewBox="0 0 24 24"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>'};
    const row=s=>{ const mb=(s.size/1048576).toFixed(1)+' MB';
      if(!s.repo) return `<div class="murow"><div class="muname"><b>${esc(s.name)}</b><span>${mb}</span></div><button type="button" class="mudel" data-mdel="${esc(s.id)}" aria-label="Delete ${esc(s.name)}">${ICON.del}</button></div>`;
      const sv=Mu.isSaved(s), busy=Mu.saving(s.id);
      return `<div class="murow"><div class="muname"><b>${esc(s.name)}</b><span>☁ GitHub · ${mb}${sv?' · Saved':''}</span></div>${busy?'<span class="musave busy" aria-label="Saving">…</span>':sv?`<button type="button" class="musave on" data-munsave="${esc(s.id)}" aria-label="Saved for offline">${ICON.done}</button>`:`<button type="button" class="musave" data-msave="${esc(s.id)}" aria-label="Save for offline">${ICON.save}</button>`}</div>`; };
    const all=st.unsaved>1&&st.online?`<button type="button" class="ghost musaveall" data-msaveall>⬇ SAVE ALL FOR OFFLINE (${st.unsaved})</button>`:'';
    $('muList').innerHTML=l.length?all+l.map(row).join(''):'<p>No songs yet.</p>';
  }
  const openSongs=()=>{ paintSongs(); $('musicSheet').hidden=false; };
  const closeSongs=()=>{ $('musicSheet').hidden=true; };
  $('muDone').onclick=closeSongs; $('muDone2').onclick=closeSongs;
  $('musicSheet').addEventListener('click',e=>{ if(e.target===$('musicSheet')) closeSongs(); });
  $('muAdd').onclick=()=>$('musicFile').click();
  $('musicFile').onchange=async e=>{
    const files=[...e.target.files]; e.target.value=''; if(!files.length) return;
    toast('Adding '+files.length+' song'+(files.length===1?'':'s')+'…');
    const r=await Mu.add(files); paintSongs();
    toast(r.added+' added'+(r.skipped?' · '+r.skipped+' skipped (audio files under 30 MB only)':'')+(r.failed?' · '+r.failed+' could not be saved (is the phone storage full?)':''));
  };
  $('muDelAll').onclick=async()=>{
    const n=Mu.state().phoneCount; if(!n) return;
    if(!(await ask({title:'Delete all '+n+' songs?',text:'Every song is deleted from this phone. Songs are not in the backup, so they cannot be restored from it.',ok:'DELETE ALL',danger:true}))) return;
    await Mu.removeAll(); paintSongs(); toast('All songs deleted');
  };
  $('muList').onclick=async e=>{
    if(e.target.closest('[data-msaveall]')){ toast('Saving for offline…'); const n=await Mu.saveAll(); toast(n+' saved for offline'); return; }
    const sv=e.target.closest('[data-msave]'); if(sv){ if(!(await Mu.save(sv.dataset.msave))) toast('Could not save (no internet?)'); return; }
    const us=e.target.closest('[data-munsave]'); if(us){ const s=Mu.state().list.find(x=>x.id===us.dataset.munsave); if(!s) return;
      if(!(await ask({title:'Remove the offline copy?',text:s.name+'\nIt stays on GitHub and still plays when there is internet.',ok:'REMOVE'}))) return;
      await Mu.unsave(s.id); paintSongs(); return; }
    const b=e.target.closest('[data-mdel]'); if(!b) return; const s=Mu.state().list.find(x=>x.id===b.dataset.mdel); if(!s) return;
    if(!(await ask({title:'Delete this song?',text:s.name+'\nIt is deleted from this phone only.',ok:'DELETE',danger:true}))) return;
    await Mu.remove(s.id); paintSongs();
  };
  function redrawMusic(){
    if(!$('musicSheet').hidden) paintSongs();
    if(arranging) return;
    const list=orderedTiles(), i=list.findIndex(x=>x.title==='Music'), art=document.querySelector('#tiles [data-tile="Music"]'); if(i<0||!art) return;
    const html=tileHtml(list[i],i); if(!patchTile(art,html)) art.outerHTML=html;
  }
  Mu.on(redrawMusic);
  Mu.onTick(()=>{ const m=Mu.state(), i=document.querySelector('#tiles .tile.music .mbar i'); if(!i||!m.dur) return; i.style.width=Math.min(100,m.pos/m.dur*100)+'%'; const p=document.querySelector('#tiles .tile.music .mpos'); if(p) p.textContent=fmtT(m.pos); });
  // ---- .23 ARRANGE: hold a card's title line (0.5 s) or Settings → ARRANGE CARDS; drag the cards; DONE saves `qHomeOrder` [titles] ----
  let arranging=false;
  function orderedTiles(){
    const o=S.settings.qHomeOrder||[], pos=t=>{ const k=o.indexOf(t.title); return k<0?1000+TILES.indexOf(t):k; };   // a new card nobody placed yet keeps its default spot at the end
    return TILES.slice().sort((a,b)=>pos(a)-pos(b));
  }
  const GRIP='<svg class="icon grip" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14M5 12h14M5 16h14"/></svg>';
  const arrHtml=(t,i)=>`<article class="tile min arr" data-tile="${t.title}"><div class="tile-head"><b>${String(i+1).padStart(2,'0')}</b>${t.label||t.title}${GRIP}</div></article>`;
  function startArrange(){ if(arranging) return; arranging=true; drawHome(); if(navigator.vibrate) try{navigator.vibrate(15)}catch(_){} }
  async function endArrange(){
    const order=[...document.querySelectorAll('#tiles [data-tile]')].map(a=>a.dataset.tile);
    arranging=false; S.settings.qHomeOrder=order; drawHome();
    try{ await RisenDB.setSetting('qHomeOrder',order); }catch(e){ toast('Could not save: '+e.message); }
  }
  (()=>{
    const tl=$('tiles'); let hold=null, sx=0, sy=0, drag=null;
    tl.addEventListener('pointerdown',e=>{
      if(arranging){
        const el=e.target.closest('.tile'); if(!el) return;
        e.preventDefault(); drag={el,y:e.clientY,base:el.getBoundingClientRect().top}; el.classList.add('drag'); try{ el.setPointerCapture(e.pointerId); }catch(_){}
        return;
      }
      const h=e.target.closest('.tile-head'); if(!h||e.target.closest('[data-chev]')) return;
      sx=e.clientX; sy=e.clientY; clearTimeout(hold); hold=setTimeout(()=>{ hold=null; startArrange(); },500);
    });
    tl.addEventListener('pointermove',e=>{
      if(hold&&(Math.abs(e.clientX-sx)>8||Math.abs(e.clientY-sy)>8)){ clearTimeout(hold); hold=null; }
      if(!drag) return;
      const el=drag.el, dy=e.clientY-drag.y; el.style.transform=`translateY(${dy}px)`;
      const mid=el.getBoundingClientRect().top+el.offsetHeight/2;
      // `2026-12-11.8` skip a hidden card (RISEN hides Qibla): measuring it (size 0) stopped the card under it from ever moving up (Siza: Music jumped back)
      const shown=x=>x&&x.offsetParent!==null, near=(x,k)=>{ x=x&&x[k]; while(x&&!shown(x)) x=x[k]; return x; };
      const prev=near(el,'previousElementSibling'), next=near(el,'nextElementSibling');
      if(prev&&mid<prev.getBoundingClientRect().top+prev.offsetHeight/2){ tl.insertBefore(el,prev); }
      else if(next&&mid>next.getBoundingClientRect().top+next.offsetHeight/2){ tl.insertBefore(next,el); }
      else return;
      el.style.transform=''; const top=el.getBoundingClientRect().top; drag.y+=top-drag.base; drag.base=top; el.style.transform=`translateY(${e.clientY-drag.y}px)`;
      tl.querySelectorAll('[data-tile]').forEach((a,i)=>{ const b=a.querySelector('.tile-head b'); if(b) b.textContent=String(i+1).padStart(2,'0'); });
    });
    const up=()=>{ clearTimeout(hold); hold=null; if(!drag) return; drag.el.style.transform=''; drag.el.classList.remove('drag'); drag=null; };
    tl.addEventListener('pointerup',up); tl.addEventListener('pointercancel',up);
    tl.addEventListener('contextmenu',e=>{ if(e.target.closest('.tile-head')||arranging) e.preventDefault(); });
    $('arrDone').onclick=endArrange;
  })();
  let homeDrawn=false, homeDay=dayKey(new Date());
  const tileText=html=>html.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
  const tileSaid={};
  const tileNo=i=>i+1;
  const collapsed=t=>(S.settings.qHomeCollapsed||[]).includes(t.title);
  const CHEV='<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  function peekOf(t){
    try{
      const e=x=>esc(String(x));
      if(t.title==='Prayer'){ const now=new Date(), nx=Prayer.next(now,prayerPlace(),prayerOffs()); return {red:true,html:'<small>to go</small> '+Prayer.left(nx.inMin)}; }
      if(t.title==='Ramadan'){ const r=Ramadan.peek(); return r?{html:`${r.n}<small>${r.w}</small>`,center:true,red:r.red}:null; }
      if(t.title==='Qibla') return {html:e(Qibla.peek())};
      if(t.title==='Week') return {html:e(Week.peek())};
      if(t.title==='Asma al-Husna') return {html:'<span dir="rtl" lang="ar">'+e(Asma.peek())+'</span>'};
      if(t.title==='Fasting'){ const p=Fasting.peek(); return p?{html:e(p)}:null; }
      if(t.title==='Dhikr') return {html:e(Dhikr.peek())};
      if(t.title==='Quran') return {html:e(Quran.peek())};
      if(t.title==='Music'){ const m=Mu.state(); return m.count?{html:e(m.active?m.name:m.count+' song'+(m.count===1?'':'s'))}:null; }
    }catch(_){}
    return null;
  }
  function tileHtml(t,i){
    const min=collapsed(t), chev=`<button type="button" class="tchev" data-chev="${t.title}" aria-label="${min?'Show':'Minimize'} ${t.title}" aria-expanded="${!min}">${CHEV}</button>`;
    if(min){ let mini=''; const pk=peekOf(t); if(pk) mini=`<span class="tpeek${pk.red?' red':''}${pk.center?' center':''}">${pk.html}</span>`;
      const html=`<article class="tile min" data-tile="${t.title}"><div class="tile-head"><b>${String(tileNo(i)).padStart(2,'0')}</b>${t.label||t.title}${chev}${mini}</div></article>`; tileSaid[t.title]=tileText(html); return html; }
    const h=t.html(), head=`<div class="tile-head"><b>${String(tileNo(i)).padStart(2,'0')}</b>${t.label||t.title}${chev}</div>`;
    const html=`<article class="tile${t.cls?' '+t.cls:''}" data-tile="${t.title}">${head}<div class="tile-body">${h}</div></article>`;
    tileSaid[t.title]=tileText(html); return html;
  }
  function toggleTile(title){
    const list=orderedTiles(), i=list.findIndex(x=>x.title===title); if(i<0) return;
    const set=new Set(S.settings.qHomeCollapsed||[]); set.has(title)?set.delete(title):set.add(title);
    S.settings.qHomeCollapsed=[...set]; RisenDB.setSetting('qHomeCollapsed',S.settings.qHomeCollapsed).catch(e=>toast('Could not save: '+e.message));
    const art=document.querySelector('#tiles [data-tile="'+title+'"]'); if(!art) return;
    art.outerHTML=tileHtml(list[i],i); const n=document.querySelector('#tiles [data-tile="'+title+'"]');
    if(n&&!n.classList.contains('min')){ n.classList.add('tileopen'); Motion.count(n,380); }
    Qibla.after();
  }
  // the headline: Hijri date, the year part in copper (.7)
  function paintHello(now){
    const h=Prayer.hijri(now,prayerPlace(),prayerOffs(),S.settings.prayerHijri)||'QIYAM', m=h.match(/^(.*\S)\s+(\d+ AH)$/);
    let html=m?esc(m[1])+' <span class="yr">'+esc(m[2])+'</span>':esc(h);
    // `2026-12-11.1` (Siza): the 4 sacred months (al-Ashhur al-Hurum: Muharram, Rajab, Dhul-Qa'dah, Dhul-Hijjah) + Ramadan (Siza, .2) — the month name in red italic + a star
    const sm=m&&m[1].match(/^(\d+)\s+(Muharram|Rajab|Ramadan|Dhu.*)$/i);
    if(sm) html=esc(sm[1])+' <span class="sacred">'+esc(sm[2])+'</span><span class="sacredstar" aria-hidden="true">★</span> <span class="yr">'+esc(m[2])+'</span>';
    if($('hello').dataset.h!==h){ $('hello').dataset.h=h; $('hello').innerHTML=html; }
  }
  function drawHome(){
    const now=new Date();
    $('today').textContent=now.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'});
    paintHello(now);
    homeDay=dayKey(now);
    $('tiles').classList.toggle('still',homeDrawn); homeDrawn=true;
    $('tiles').classList.toggle('arranging',arranging); $('arrBar').hidden=!arranging;
    $('tiles').innerHTML=arranging?orderedTiles().map((t,i)=>arrHtml(t,i)).join(''):orderedTiles().map((t,i)=>tileHtml(t,i)).join('');
    Qibla.after();
  }
  function renderHome(){ drawHome(); }
  // the minute timer: a card is redrawn only when what it says has really changed; a new day redraws everything
  function tickHome(){
    prayerCfg();
    if(dayKey(new Date())!==homeDay) return drawHome();
    paintHello(new Date());
    if(arranging) return;
    orderedTiles().forEach((t,i)=>{
      const art=document.querySelector('#tiles [data-tile="'+t.title+'"]'); if(!art) return;
      const prev=tileSaid[t.title], html=tileHtml(t,i); if(tileSaid[t.title]===prev) return;
      if(!patchTile(art,html)) art.outerHTML=html;
    });
    Qibla.after();
  }
  // `2026-12-11.3` NO FLICKER (Siza saw QIYAM 'restart' every minute): the minute tick changes only the words and numbers that changed, inside the card
  // that is already on screen (the prayer countdown…), instead of throwing the whole card away (pictures, ring, glow were drawn again = a flash on iPhone).
  // Only when the card's layout itself changed (another prayer, Ramadan starts…) is it rebuilt as before.
  function patchTile(old,html){
    const tpl=document.createElement('template'); tpl.innerHTML=html.trim(); const nw=tpl.content.firstElementChild; if(!nw) return false;
    const same=(a,b)=>{ if(a.nodeType!==b.nodeType||a.nodeName!==b.nodeName) return false; if(a.nodeType!==1) return true;
      if(a.childNodes.length!==b.childNodes.length) return false; for(let k=0;k<a.childNodes.length;k++) if(!same(a.childNodes[k],b.childNodes[k])) return false; return true; };
    if(!same(old,nw)) return false;
    const tr=v=>I18N.tr(v), LBL=/^(aria-label|placeholder|title)$/;
    const patch=(a,b)=>{
      if(a.nodeType===3){ const v=tr(b.nodeValue); if(a.nodeValue!==v) a.nodeValue=v; return; }
      if(a.nodeType!==1) return;
      for(const at of [...b.attributes]){ const v=LBL.test(at.name)?tr(at.value):at.value; if(a.getAttribute(at.name)!==v) a.setAttribute(at.name,v); }
      for(const at of [...a.attributes]) if(!b.hasAttribute(at.name)&&at.name!=='style') a.removeAttribute(at.name);
      for(let k=0;k<a.childNodes.length;k++) patch(a.childNodes[k],b.childNodes[k]);
    };
    patch(old,nw); return true;
  }
  $('tiles').onclick=e=>{
    if(arranging) return;
    const cv=e.target.closest('[data-chev]'); if(cv){ toggleTile(cv.dataset.chev); return; }
    const mt=e.target.closest('.tile.min'); if(mt){ toggleTile(mt.dataset.tile); return; }
    const mu=e.target.closest('[data-music]');                                           // the buttons on the MUSIC card
    if(mu){ const c=mu.dataset.music; if(c==='play') Mu.toggle(); else if(c==='next') Mu.next(); else if(c==='prev') Mu.prev(); else if(c==='shuffle') Mu.setShuffle(!Mu.state().shuffle); else if(c==='repeat') Mu.setRepeat(!Mu.state().repeat); else if(c==='set') openSongs(); else if(c==='add'){ openSongs(); $('musicFile').click(); } return; }
    const dk=e.target.closest('[data-dhikr]'); if(dk){ Dhikr.click(dk); return; }
    const qn=e.target.closest('[data-quran]'); if(qn){ Quran.click(qn); return; }
    const as=e.target.closest('[data-asma]'); if(as){ Asma.click(as); return; }
    if(e.target.closest('[data-fast]')){ Fasting.click(); return; }
    const rm=e.target.closest('[data-rmd]'); if(rm){ Ramadan.click(rm); return; }
    const qb=e.target.closest('[data-qibla]'); if(qb){ Qibla.click(qb); return; }
    const pr=e.target.closest('[data-pray]'); if(pr){ togglePray(pr.dataset.pray); return; }
    if(e.target.closest('[data-prayer]')){ openPrayer(); return; }
  };

  // ---- Backup (the gear at the top right): every NOOR setting to one JSON file, and back ----
  const paintLang=()=>document.querySelectorAll('#langSeg button').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.lang===I18N.lang)));
  $('langSeg').onclick=e=>{ const b=e.target.closest('[data-lang]'); if(b) I18N.setLang(b.dataset.lang); };
  const paintPrev=()=>document.querySelectorAll('#rprevSeg button').forEach(b=>b.setAttribute('aria-selected',String((b.dataset.p==='on')===!!S.settings.ramadanPreview)));
  $('rprevSeg').onclick=async e=>{ const b=e.target.closest('[data-p]'); if(!b) return; S.settings.ramadanPreview=b.dataset.p==='on'; paintPrev(); renderHome(); try{ await RisenDB.setSetting('ramadanPreview',S.settings.ramadanPreview); }catch(_){} };
  $('arrBtn').onclick=()=>{ closeBackup(); startArrange(); };
  $('appVer').textContent='QIYAM · '+(self.QIYAM_VERSION||'');
  const openBackup=()=>{ paintLang(); paintPrev(); $('backupSheet').hidden=false; };
  const closeBackup=()=>{ $('backupSheet').hidden=true; };
  $('gearBtn').onclick=openBackup; $('bkDone').onclick=closeBackup;
  $('backupSheet').addEventListener('click',e=>{ if(e.target===$('backupSheet')) closeBackup(); });
  $('bkExport').onclick=async()=>{
    const data=await RisenDB.getSettings(), body=JSON.stringify({app:'qiyam',version:1,exported:new Date().toISOString(),settings:data},null,1);
    const name='qiyam-backup-'+dayKey(new Date())+'.json', file=new File([body],name,{type:'application/json'});
    try{ if(navigator.canShare&&navigator.canShare({files:[file]})){ await navigator.share({files:[file],title:name}); return; } }catch(e){ if(e.name==='AbortError') return; }
    const a=document.createElement('a'); a.href=URL.createObjectURL(file); a.download=name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  };
  $('bkImport').onclick=()=>$('bkFile').click();
  // `2026-12-27.1` a damaged file is refused: every saved setting the cards read must have the right shape (empty = fine, unknown names = left alone)
  const isObj=v=>!!v&&typeof v==='object'&&!Array.isArray(v), isNum=v=>v!==''&&Number.isFinite(Number(v));
  const listOf=ok=>v=>Array.isArray(v)&&v.every(ok), mapOf=ok=>v=>isObj(v)&&Object.values(v).every(ok);
  const isStr=v=>typeof v==='string', SHAPE={
    qHomeOrder:listOf(isStr), qHomeCollapsed:listOf(isStr), tasbihList:listOf(isObj), azkarMine:listOf(isObj),
    prayLog:mapOf(listOf(isStr)), prayerOffsets:mapOf(isNum), fastLog:isObj, ramadanLog:mapOf(isObj), weekLog:mapOf(isObj), azkarLog:isObj, quranDay:isObj,
    prayerLat:isNum, prayerLon:isNum, prayerHijri:isNum, quranPage:isNum, quranGoal:isNum, quranGoalJuz:isNum, quranKhatmas:isNum, tasbihCount:isNum };
  const soundBackup=s=>Object.entries(s).every(([k,v])=>v==null||!Object.hasOwn(SHAPE,k)||SHAPE[k](v));
  $('bkFile').onchange=async e=>{
    const f=e.target.files[0]; e.target.value=''; if(!f) return;
    let d; try{ d=JSON.parse(await f.text()); }catch(_){ return toast('This is not a QIYAM backup file'); }
    if(!d||(d.app!=='qiyam'&&d.app!=='noor')||!d.settings||typeof d.settings!=='object') return toast('This is not a QIYAM backup file');
    if(!soundBackup(d.settings)) return toast('This backup file is damaged. Nothing was changed.');
    if(!(await ask({title:'Restore this backup?',text:'Everything in QIYAM on this phone is replaced by the file.',ok:'RESTORE',danger:true}))) return;
    await RisenDB.replaceAll(d.settings); S.settings=await RisenDB.getSettings(); closeBackup(); renderHome(); toast('Restored'); I18N.sync(S.settings.lang);
  };

  // ---- Start ----
  // .21: wait until every card file (scripts after app.js) has run, or the Home could draw before ramadan.js exists
  const allLoaded=new Promise(r=>document.readyState==='loading'?document.addEventListener('DOMContentLoaded',r,{once:true}):r());
  (async()=>{
    try{ S.settings=await RisenDB.getSettings(); }catch(e){ toast('Storage is not available: '+e.message); }
    await allLoaded;
    I18N.sync(S.settings.lang);
    prayerCfg();
    drawHome();
    Mu.load();
    // `2026-12-11.5` (Siza: "it won't show updating or anything") after a new release has loaded, say so once
    try{ const v=self.QIYAM_VERSION, was=localStorage.getItem('qiyam.ver'); if(v&&was&&was!==v) setTimeout(()=>toast('✓ QIYAM updated · '+v),600); if(v) localStorage.setItem('qiyam.ver',v); }catch(_){}
    autoLocate();
    setInterval(tickHome,30000);
    document.addEventListener('visibilitychange',()=>{ if(!document.hidden){ tickHome(); autoLocate(); if(Mu.refreshRepo) Mu.refreshRepo(); } });
  })();

  // ---- Offline + updates: a new release reloads the app once, by itself ----
  if('serviceWorker' in navigator){
    let reloading=false;
    // .34 no more reload in front of Siza: a new release waits until the app is hidden (home button, lock, other app), then reloads unseen
    let pending=false;
    const reloadNow=()=>{ if(reloading) return; reloading=true; location.reload(); };
    navigator.serviceWorker.addEventListener('controllerchange',()=>{ if(!hadController) return; if(document.hidden&&!Mu.state().playing) reloadNow(); else pending=true; });
    // `2026-12-11.4` …but never while a song is playing (the lock screen would cut it): it waits for the next time the app is hidden with the music stopped
    document.addEventListener('visibilitychange',()=>{ if(document.hidden&&pending&&!Mu.state().playing) reloadNow(); });
    const hadController=!!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').then(r=>{ document.addEventListener('visibilitychange',()=>{ if(!document.hidden) r.update().catch(()=>{}); }); }).catch(()=>{});
  }
