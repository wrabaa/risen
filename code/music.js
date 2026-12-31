// MUSIC (.112, Siza's Home only): his own songs (Suno), picked from the Files app and kept on the phone (db.js `songs` / `songdata`). One audio player for the whole app;
// the Home card (app.js) only draws what this says. Nothing here goes to the internet or into the backup.
const Music=(()=>{
  const MAX=30*1024*1024, EXT=/\.(mp3|m4a|aac|wav|ogg|flac|mp4)$/i;
  const audio=new Audio(); audio.preload='auto';
  let list=[], order=[], idx=-1, url=null, ready=false, loading=false, startSeq=0, pre=null, cfg={shuffle:()=>true,setShuffle:()=>{},repeat:()=>false,setRepeat:()=>{}};
  const subs=[], tickSubs=[];
  const emit=()=>subs.forEach(f=>{ try{f();}catch(e){} });
  const cur=()=>list.find(s=>s.id===order[idx])||null;
  const shuffled=a=>{ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
  // ---- GITHUB SONGS (`2026-12-11`, Siza): songs he uploads himself to the repo's `music/` folder (his own Suno songs). GitHub's public file list
  // (api.github.com, asked at most every 10 minutes, kept in localStorage for offline) tells which exist; they STREAM from the site when online and can
  // be SAVED one by one (or all) for offline in Cache Storage (`cfg.repo.cache`, keyed by url + git sha, so a replaced file is fetched again). Offline,
  // only saved ones are in the list. Songs added from the phone are unchanged. A song deleted on GitHub disappears here (and its saved copy too).
  const AUD=/\.(mp3|m4a|aac|wav|ogg|flac|mp4)$/i, TEN=10*60*1000;
  let phone=[], repo=[], saved=new Set(), saving=new Set(), repoAt=0, repoBusy=null;
  const R=()=>cfg.repo||null, online=()=>navigator.onLine!==false;
  const rKey=s=>new URL(s.url+'?sha='+s.sha,document.baseURI).href;
  const isSaved=s=>!!(s&&s.repo&&saved.has(rKey(s)));
  const nice=n=>n.replace(/\.[^.]+$/,'').replace(/[_]+/g,' ').trim()||'Song';
  const toSongs=files=>files.filter(f=>f&&AUD.test(f.name||'')).map(f=>({id:'gh:'+f.name,name:nice(f.name),size:Number(f.size)||0,sha:String(f.sha||'p'+f.size),url:R().base+encodeURIComponent(f.name),repo:true,added:'~'+f.name}));
  function keptList(){ try{ const j=JSON.parse(localStorage.getItem(R().key)||'null'); if(j&&Array.isArray(j.files)){ repoAt=j.at||0; return j.files; } }catch(e){} return []; }
  async function readSaved(){ saved=new Set(); if(!R()||typeof caches==='undefined') return; try{ const c=await caches.open(R().cache); for(const k of await c.keys()) saved.add(k.url); }catch(e){} }
  // PLAYLISTS (`2026-12-31`, Siza, as in his Tape player): "git" = the music folder, the others hold songs added from the phone; lists never mix.
  // Phone songs added before there were lists show under MY MUSIC (only while there are any). A deleted / stopped folder song stays in its list but never plays by itself.
  const K={lists:'risen.musicLists',at:'risen.musicAt',seen:'risen.musicSeen'};
  const get=k=>{ try{ return localStorage.getItem(k); }catch(e){ return null; } }, put=(k,v)=>{ try{ localStorage.setItem(k,v); }catch(e){} };
  const readJSON=k=>{ try{ const j=JSON.parse(get(k)); return Array.isArray(j)?j:[]; }catch(e){ return []; } };
  let mine=readJSON(K.lists), at=get(K.at)||'git';
  const listOf=x=>mine.some(l=>l.id===x.list)?x.list:'phone';
  const loose=()=>phone.some(x=>listOf(x)==='phone');
  const unsee=sha=>put(K.seen,JSON.stringify(readJSON(K.seen).filter(x=>x!==sha)));
  const see=sha=>{ unsee(sha); put(K.seen,JSON.stringify(readJSON(K.seen).concat(sha))); };
  const gone=()=>{ const g=readJSON(K.seen); return s=>s.repo&&!isSaved(s)&&g.includes(s.sha); };
  const tried=new Set(); let getting=null, halt=false;
  async function autoGet(){                                   // new folder songs download by themselves (only where cfg.auto says so)
    if(getting||halt||!cfg.auto||!cfg.auto()||!online()) return;
    const g=readJSON(K.seen), want=repo.filter(x=>!isSaved(x)&&!g.includes(x.sha)&&!tried.has(x.sha)); if(!want.length) return;
    for(let i=0;i<want.length&&!halt&&online();i++){ getting={i:i+1,n:want.length}; tried.add(want[i].sha); emit(); await save(want[i].id); }
    getting=null; emit(); autoGet();
  }
  function stopGet(){ halt=true; getting=null; emit(); }
  function quiet(){ startSeq++; dropPre(); audio.pause(); audio.removeAttribute('src'); audio.load(); if(url){ URL.revokeObjectURL(url); url=null; } }
  function choose(id){
    if(id===at||(id!=='git'&&!(id==='phone'&&loose())&&!mine.some(l=>l.id===id))) return;
    quiet(); at=id; put(K.at,id); order=[]; idx=-1; merge(); emit();
  }
  function newList(name){ const id='l-'+Date.now().toString(36); mine.push({id,name:String(name).slice(0,18)}); put(K.lists,JSON.stringify(mine)); choose(id); }
  async function deleteList(){                                  // a list he made, with the songs in it
    const id=at; if(!mine.some(l=>l.id===id)) return; quiet();
    for(const x of phone.filter(p=>p.list===id)){ try{ await RisenDB.deleteSong(x.id); }catch(e){} }
    mine=mine.filter(l=>l.id!==id); put(K.lists,JSON.stringify(mine)); phone=phone.filter(p=>p.list!==id); choose('git');
  }
  function pick(id){ if(!list.some(s=>s.id===id)) return; build(id); return start(); }
  function drop(id){                                           // take a song out of the play order; if it was on the player, move on
    const i=order.indexOf(id); if(i<0) return; const was=i===idx, playing=!audio.paused;
    order.splice(i,1); if(i<idx) idx--; if(idx>=order.length) idx=order.length?0:-1;
    dropPre(); if(!was) return;
    quiet(); if(playing&&order.length) start(); else emit();
  }
  function merge(){                                            // the list = phone songs + GitHub songs (offline: only the saved ones)
    const c=cur(), was=list.map(s=>s.id).join();
    if(at!=='git'&&at!=='phone'&&!mine.some(l=>l.id===at)) at='git';
    if(at==='phone'&&!loose()) at='git';
    list=at==='git'?(online()?repo:repo.filter(isSaved)):phone.filter(x=>listOf(x)===at);
    if(list.map(s=>s.id).join()!==was){ if(c&&list.some(s=>s.id===c.id)) build(c.id); else if(!c||!list.length){ order=[]; idx=-1; } else build(); dropPre(); }
  }
  async function refreshRepo(force){
    if(!R()||!online()) return; if(!force&&Date.now()-repoAt<TEN) return; if(repoBusy) return repoBusy;
    repoBusy=(async()=>{
      let files=null;
      try{ const r=await fetch(R().api+'?t='+Date.now(),{cache:'no-store',headers:{accept:'application/vnd.github+json'}}); if(r.ok){ const j=await r.json();
        if(Array.isArray(j)) files=j.filter(f=>f.type==='file').map(f=>({name:f.name,sha:f.sha,size:f.size})); } else if(r.status===404) files=[]; }catch(e){}
      if(!files){ try{ const r=await fetch(R().base+'list.json?t='+Date.now(),{cache:'no-store'}); if(r.ok){ const j=await r.json(); if(j&&Array.isArray(j.files)) files=j.files; } }catch(e){} }      // backup list (GitHub's 60 asks an hour used up)
      if(!files) return;
      repoAt=Date.now(); try{ localStorage.setItem(R().key,JSON.stringify({at:repoAt,files})); }catch(e){}
      repo=toSongs(files);
      try{ const keep=new Set(repo.map(rKey)), c=await caches.open(R().cache); for(const k of await c.keys()) if(!keep.has(k.url)){ await c.delete(k); saved.delete(k.url); } }catch(e){}      // gone or replaced on GitHub: drop the old copy
      merge(); emit(); autoGet();
    })().finally(()=>{ repoBusy=null; });
    return repoBusy;
  }
  async function repoBlob(s){ try{ const h=await (await caches.open(R().cache)).match(rKey(s)); return h?await h.blob():null; }catch(e){ return null; } }
  async function save(id){
    const s=repo.find(x=>x.id===id); if(!s||isSaved(s)||saving.has(id)||!online()) return false;
    saving.add(id); emit(); let ok=false;
    try{ const r=await fetch(s.url,{cache:'no-store'}); if(r.ok){ await (await caches.open(R().cache)).put(rKey(s),new Response(await r.blob(),{headers:{'content-type':r.headers.get('content-type')||'audio/mpeg'}})); saved.add(rKey(s)); ok=true; unsee(s.sha); if(list.some(x=>x.id===s.id)&&!order.includes(s.id)){ order.push(s.id); if(idx<0) idx=0; } } }catch(e){}
    saving.delete(id); emit(); if(ok&&!covers.get(s.id)){ covers.delete(s.id); findCover(s,null); } return ok;
  }
  async function saveAll(){ let n=0; for(const s of repo.slice()) if(!isSaved(s)&&await save(s.id)) n++; return n; }
  async function unsave(id){ const s=repo.find(x=>x.id===id); if(!s) return; try{ await (await caches.open(R().cache)).delete(rKey(s)); }catch(e){} saved.delete(rKey(s)); see(s.sha); merge(); drop(id); emit(); }
  addEventListener('online',()=>{ merge(); emit(); refreshRepo(); }); addEventListener('offline',()=>{ merge(); emit(); });
  function build(firstId){                                    // the play order; the current song (or the one asked for) goes first
    const off=gone(), ids=list.filter(s=>s.id===firstId||!off(s)).map(s=>s.id), rest=ids.filter(i=>i!==firstId);
    order=firstId?[firstId].concat(cfg.shuffle()?shuffled(rest):rest):(cfg.shuffle()?shuffled(ids):ids); idx=order.length?0:-1;
  }
  async function load(){
    if(loading) return; loading=true;
    try{ phone=(await RisenDB.songs()).filter(s=>s.kind!=='qiyam').sort((a,b)=>String(a.added).localeCompare(String(b.added))); }catch(e){ phone=[]; }
    if(R()){ repo=toSongs(keptList()); await readSaved(); }
    mine=readJSON(K.lists); at=get(K.at)||(!repo.length&&loose()?'phone':'git');
    list=[]; merge(); ready=true; loading=false; if(!cur()){ order=[]; idx=-1; } emit();
    refreshRepo(); autoGet(); setTimeout(warmCovers,1500);
  }
  async function start(){                                      // load the song at `idx` into the player and play it
    const s=cur(); if(!s) return;
    const my=++startSeq;                                       // two quick taps: only the LAST one may start a song
    if(s.repo&&!isSaved(s)){ if(online()) playUrl(s,s.url); else emit(); return; }        // a GitHub song not saved: streams straight away
    let blob=null; try{ blob=s.repo?await repoBlob(s):await RisenDB.songBlob(s.id); }catch(e){}
    if(my!==startSeq) return;
    if(!blob){ if(s.repo&&online()) return playUrl(s,s.url); emit(); return; }
    playUrl(s,URL.createObjectURL(blob));
  }
  function playUrl(s,u){                                       // everything here runs at once (no waiting): the phone only lets a locked screen go on with the next song if play() is called straight away
    if(url&&url.startsWith('blob:')) URL.revokeObjectURL(url); url=u; audio.src=u; audio.play().catch(()=>{});
    media(s); emit(); prefetch(); loadArt(s,u);
  }
  // `2026-12-04.12` COVER ART: the picture saved INSIDE the song file (Mac Music app: Get Info → Artwork; MP3 = an ID3 "APIC" frame, M4A = a "covr" atom). Read after the song
  // has started (never delays play()), kept per song for this opening (covers: id → object URL, or null = the file has none), shown on the card and the lock screen.
  const covers=new Map();
  const ss=(a,i)=>(a[i]&127)<<21|(a[i+1]&127)<<14|(a[i+2]&127)<<7|(a[i+3]&127), be=(a,i)=>(a[i]<<24|a[i+1]<<16|a[i+2]<<8|a[i+3])>>>0;
  const imgType=m=>{ m=String(m||'').toLowerCase(); return m.includes('/')?m:m.includes('png')?'image/png':'image/jpeg'; };
  async function coverOf(blob){
    try{
      const h=new Uint8Array(await blob.slice(0,10).arrayBuffer());
      if(h[0]===0x49&&h[1]===0x44&&h[2]===0x33){                // ID3v2 at the start of an MP3
        const ver=h[3], b=new Uint8Array(await blob.slice(10,10+ss(h,6)).arrayBuffer()); let p=0;
        if(h[5]&0x40) p=ver===4?ss(b,0):be(b,0)+4;            // skip an extended header
        while(p+10<b.length){
          let id, sz, q;
          if(ver===2){ id=String.fromCharCode(b[p],b[p+1],b[p+2]); sz=b[p+3]<<16|b[p+4]<<8|b[p+5]; q=p+6; }
          else { id=String.fromCharCode(b[p],b[p+1],b[p+2],b[p+3]); sz=ver===4?ss(b,p+4):be(b,p+4); q=p+10; }
          if(!/^[A-Z0-9]{3,4}$/.test(id)||!sz) break;
          const end=Math.min(b.length,q+sz);
          if(id==='APIC'||id==='PIC'){
            const enc=b[q++]; let mime='';
            if(id==='PIC'){ mime='image/'+String.fromCharCode(b[q],b[q+1],b[q+2]); q+=3; } else { while(q<end&&b[q]) mime+=String.fromCharCode(b[q++]); q++; }
            q++;                                                  // picture type
            if(enc===1||enc===2){ while(q+1<end&&!(b[q]===0&&b[q+1]===0)) q+=2; q+=2; } else { while(q<end&&b[q]) q++; q++; }      // the description
            if(end-q>100) return new Blob([b.slice(q,end)],{type:imgType(mime)});
          }
          p=end;
        }
        return null;
      }
      // M4A / MP4: find the "covr" atom, then its "data" atom. `2026-12-06.13` only the first and the last 3 MB are read (the tags sit at one end),
      // never the whole song: no freeze, no big memory spike on the iPhone X
      const W=3*1024*1024, parts=blob.size<=2*W?[blob]:[blob.slice(0,W),blob.slice(blob.size-W)];
      for(const part of parts){
        const a=new Uint8Array(await part.arrayBuffer());
        for(let i=4;i<a.length-24;i++){
          if(a[i]===0x63&&a[i+1]===0x6f&&a[i+2]===0x76&&a[i+3]===0x72&&a[i+8]===0x64&&a[i+9]===0x61&&a[i+10]===0x74&&a[i+11]===0x61){
            const len=be(a,i+4), t=a[i+15]; const st=i+20, en=Math.min(a.length,i+4+len);
            if(en-st>100) return new Blob([a.slice(st,en)],{type:t===14?'image/png':'image/jpeg'});
          }
        }
      }
    }catch(e){}
    return null;
  }
  // `2026-12-13.9` (Siza: no cover for ~30 s, again after every new song and every new opening) COVERS ARE KEPT FOR GOOD: once a song's picture is found it is
  // stored on the phone (Cache Storage `risen.covers`, keyed by song + version), so the next time it shows AT ONCE, offline too. When the list loads, the
  // covers of all downloaded / phone songs are read in the background (local, no internet), so the next song's picture is ready before it starts.
  // A streamed song's cover is read once from the first 1.5 MB of the stream and then kept; "no picture" is only remembered for a song read in full.
  const COVERS='risen.covers', coverKey=s=>new URL('cover/'+encodeURIComponent(s.id)+'?v='+encodeURIComponent(s.sha||s.size||'1'),document.baseURI).href;
  async function storedCover(s){ try{ const r=await (await caches.open(COVERS)).match(coverKey(s)); if(!r) return undefined; if(r.headers.get('x-none')) return null; return await r.blob(); }catch(e){ return undefined; } }
  async function storeCover(s,blob){ try{ await (await caches.open(COVERS)).put(coverKey(s),blob?new Response(blob,{headers:{'content-type':blob.type||'image/jpeg'}}):new Response('',{headers:{'x-none':'1'}})); }catch(e){} }
  const setCover=(s,blob)=>{ if(covers.has(s.id)) return; covers.set(s.id,blob?URL.createObjectURL(blob):null); if(cur()&&cur().id===s.id){ media(s); emit(); } };
  async function localBlob(s){ try{ return s.repo?(isSaved(s)?await repoBlob(s):null):await RisenDB.songBlob(s.id); }catch(e){ return null; } }
  async function findCover(s,u){                               // stored → the local file → (streamed song) the start of the stream
    const st=await storedCover(s); if(st!==undefined) return setCover(s,st);
    const lb=await localBlob(s);
    if(lb){ const c=await coverOf(lb); await storeCover(s,c); return setCover(s,c); }
    if(!u||u.startsWith('blob:')||!online()) return;
    try{ const blob=await (await fetch(u,{headers:{Range:'bytes=0-1572863'}})).blob(); const c=await coverOf(blob); if(c){ await storeCover(s,c); setCover(s,c); } }catch(e){}
  }
  async function loadArt(s,u){
    if(!s) return; media(s); if(covers.has(s.id)) return;
    await findCover(s,u);
  }
  const idleArt=()=>{ for(const s of list){ const u=covers.get(s.id); if(u) return u; } return null; };      // `.10` before the first play the card already shows a cover (the first one ready), so pressing play does not change its size
  let warming=null;
  function warmCovers(){                                       // every song's cover, in the background, one at a time (no internet: stored or local only)
    if(warming) return warming;
    warming=(async()=>{ for(const s of list.slice()){ if(covers.has(s.id)) continue; const st=await storedCover(s); if(st!==undefined){ setCover(s,st); continue; } if(!s.repo||isSaved(s)) await findCover(s,null); } if(!cur()) emit(); })().finally(()=>{ warming=null; });
    return warming;
  }
  const nextIdx=()=>order.length?(idx+1)%order.length:-1;
  function dropPre(){ if(pre){ if(pre.url.startsWith('blob:')) URL.revokeObjectURL(pre.url); pre=null; } }
  async function prefetch(){                                   // while a song plays, the NEXT one is already read from the database
    const ni=nextIdx(); if(ni<0) return; const id=order[ni];
    if(pre&&pre.id===id) return; dropPre();
    const ns=list.find(x=>x.id===id); if(ns&&!covers.has(ns.id)) findCover(ns,null);        // the next song's cover, ready before it starts
    if(ns&&ns.repo&&!isSaved(ns)){ if(online()) pre={id,url:ns.url}; return; }         // a streamed song: its address is all the next start needs
    let blob=null; try{ blob=ns&&ns.repo?await repoBlob(ns):await RisenDB.songBlob(id); }catch(e){}
    const again=nextIdx(); if(!blob||again<0||order[again]!==id) return;           // the order changed meanwhile: forget it
    dropPre(); pre={id,url:URL.createObjectURL(blob)};
  }
  async function reset(){                                      // after "Reset all data": stop, forget the songs, read the (now empty) list
    startSeq++; dropPre(); audio.pause(); audio.removeAttribute('src'); audio.load(); if(url){ URL.revokeObjectURL(url); url=null; }
    try{ await caches.delete(COVERS); }catch(e){} for(const u of covers.values()) if(u) URL.revokeObjectURL(u); covers.clear();
    try{ for(const k of Object.values(K)) localStorage.removeItem(k); }catch(e){}
    tried.clear(); halt=false; phone=[]; list=[]; order=[]; idx=-1; ready=false; await load();
  }
  function media(s){                                           // the lock-screen / control-centre card (where the phone allows it)
    if(!('mediaSession' in navigator)) return;
    try{ const art=covers.get(s.id); navigator.mediaSession.metadata=new MediaMetadata(Object.assign({title:s.name,artist:'RISEN'},art?{artwork:[{src:art,sizes:'512x512'}]}:{}));
      navigator.mediaSession.setActionHandler('play',()=>{ if(audio.paused) toggle(); }); navigator.mediaSession.setActionHandler('pause',()=>{ if(!audio.paused) toggle(); });      // `2026-12-06.13` play only plays, pause only pauses
      navigator.mediaSession.setActionHandler('nexttrack',()=>next()); navigator.mediaSession.setActionHandler('previoustrack',()=>prev()); }catch(e){}
  }
  function toggle(){
    if(!list.length) return;
    if(idx<0||!cur()){ build(); return start(); }
    if(audio.paused){ audio.play().catch(()=>{}); } else audio.pause();
  }
  function next(){
    if(!list.length) return;
    if(!order.length||idx<0){ build(); return start(); }
    const ni=nextIdx();
    if(pre&&pre.id===order[ni]){ idx=ni; startSeq++; const u=pre.url; pre=null; playUrl(cur(),u); return; }        // the next song is ready: start it at once
    idx=ni; return start();
  }
  function prev(){ if(!list.length) return; if(audio.currentTime>3&&cur()){ audio.currentTime=0; return; } if(!order.length||idx<0) build(); else idx=(idx-1+order.length)%order.length; return start(); }
  // `2026-12-11` (Siza) REPEAT ONE: the same song again and again until it is turned off; off = the whole list plays on (shuffled or in order)
  function setRepeat(on){ cfg.setRepeat(on); if(on&&cfg.shuffle()) setShuffle(false); else emit(); }      // shuffle OR repeat one, never both
  function back(){ if(!list.length) return; if(!order.length||idx<0) build(); else idx=(idx-1+order.length)%order.length; return start(); }      // always the song before (the ⏮ button restarts a song first)
  // SWIPE THE COVER (Siza): on the open Music card, drag the cover / song name left = next song, right = the song before. The card's buttons stay as they are.
  function swipe(root){
    let s=null;
    root.addEventListener('pointerdown',e=>{ const h=e.target.closest('.tile.music:not(.min) .mhead'); if(!h||!list.length) return; s={h,x:e.clientX,y:e.clientY,id:e.pointerId,on:false}; });
    root.addEventListener('pointermove',e=>{
      if(!s||e.pointerId!==s.id) return; const dx=e.clientX-s.x, dy=e.clientY-s.y;
      if(!s.on){ if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){ s=null; return; } if(Math.abs(dx)<=10) return; s.on=true; try{ s.h.setPointerCapture(s.id); }catch(_){} }
      s.h.style.transition='none'; s.h.style.transform='translateX('+dx+'px)'; s.h.style.opacity=String(Math.max(.35,1-Math.abs(dx)/320));
    });
    const end=e=>{ if(!s||e.pointerId!==s.id) return; const t=s; s=null; if(!t.on) return; const dx=e.clientX-t.x;
      t.h.style.transition='transform .25s ease,opacity .25s ease'; t.h.style.transform=''; t.h.style.opacity='';
      if(e.type==='pointerup'&&Math.abs(dx)>60) (dx<0?next:back)(); };
    root.addEventListener('pointerup',end); root.addEventListener('pointercancel',end);
  }
  function setShuffle(on){ cfg.setShuffle(on); if(on&&cfg.repeat()) cfg.setRepeat(false); const c=cur(); if(c){ build(c.id); dropPre(); prefetch(); } emit(); }
  async function add(files){
    if(at==='git') return {added:0,skipped:files.length,failed:0};      // phone songs go into a playlist
    const into=at==='phone'?undefined:at;
    let added=0, skipped=0, failed=0;
    for(const f of files){
      if(!(f.type&&f.type.startsWith('audio/'))&&!EXT.test(f.name)){ skipped++; continue; }
      if(f.size>MAX){ skipped++; continue; }
      try{ await RisenDB.addSong({id:'s-'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),name:f.name.replace(/\.[^.]+$/,'').replace(/[_]+/g,' ').trim()||'Song',size:f.size,added:new Date().toISOString(),list:into},f); added++; }catch(e){ failed++; }
    }
    await load(); const c=cur(); build(c?c.id:undefined); if(!c) idx=-1; emit(); return {added,skipped,failed};
  }
  async function remove(id){
    if(String(id).startsWith('gh:')){ await unsave(id); return; }                // a GitHub song: only its saved copy goes (delete the song itself on GitHub)
    const c=cur(), wasCur=c&&c.id===id;
    dropPre(); if(wasCur){ audio.pause(); audio.removeAttribute('src'); audio.load(); if(url){ URL.revokeObjectURL(url); url=null; } }
    await RisenDB.deleteSong(id); if(covers.get(id)) URL.revokeObjectURL(covers.get(id)); covers.delete(id); await load();
    if(wasCur){ order=[]; idx=-1; } else if(c){ build(c.id); }
    emit();
  }
  async function removeAll(){                                  // `2026-12-04.14` DELETE ALL SONGS (the Music sheet): stop, delete every song from this phone
    startSeq++; dropPre(); audio.pause(); audio.removeAttribute('src'); audio.load(); if(url){ URL.revokeObjectURL(url); url=null; }
    for(const s of list.filter(x=>!x.repo)){ try{ await RisenDB.deleteSong(s.id); }catch(e){} }
    for(const u of covers.values()) if(u) URL.revokeObjectURL(u); covers.clear();
    order=[]; idx=-1; await load(); emit();
  }
  audio.addEventListener('play',emit); audio.addEventListener('pause',emit);
  const announce=()=>{ const s=cur(); if(!s||!('mediaSession' in navigator)) return; media(s); try{ navigator.mediaSession.playbackState=audio.paused?'paused':'playing'; }catch(e){} };
  audio.addEventListener('playing',announce); audio.addEventListener('pause',announce);      // tell the lock screen again once sound really runs
  // `2026-12-11.2` two players, two kinds of music (Siza): the gym songs here, QIYAM's own songs in the Deen page (qiyam/, a frame). Their songs never mix
  // (QIYAM's carry kind:'qiyam', skipped by load() above) and only ONE plays at a time: each pauses the other when it starts.
  window.musicPause=()=>{ if(!audio.paused) audio.pause(); };
  audio.addEventListener('play',()=>{ try{ const f=document.querySelector('iframe.deenframe'); if(f&&f.contentWindow.musicPause) f.contentWindow.musicPause(); }catch(e){} });
  audio.addEventListener('ended',()=>{ if(cfg.repeat()&&cur()){ audio.currentTime=0; audio.play().catch(()=>{}); } else next(); });
  audio.addEventListener('timeupdate',()=>tickSubs.forEach(f=>{ try{f();}catch(e){} }));
  return {
    init(c){ cfg=Object.assign({repeat:()=>false,setRepeat:()=>{}},c); }, load, refreshRepo, save, saveAll, unsave, isSaved, saving:id=>saving.has(id), reset, toggle, next, prev, back, setShuffle, setRepeat, swipe, add, remove, removeAll,
    pick, choose, newList, deleteList, stopGet,
    on:f=>subs.push(f), onTick:f=>tickSubs.push(f),
    state:()=>({lists:[{id:'git',name:'RISEN'}].concat(loose()?[{id:'phone',name:'MY MUSIC'}]:[],mine),at,getting,ready,count:list.length,list,phoneCount:list.filter(x=>!x.repo).length,repoCount:repo.length,unsaved:at==='git'?repo.filter(x=>!isSaved(x)).length:0,online:online(),playing:!audio.paused&&!!cur(),name:cur()?cur().name:'',active:!!cur(),shuffle:cfg.shuffle(),repeat:!!cfg.repeat(),pos:audio.currentTime||0,dur:isFinite(audio.duration)?audio.duration:0,art:cur()?(covers.get(cur().id)||null):idleArt()})
  };
})();
