// WATCH (`2026-12-28.4`): Timer · Stopwatch · Interval, inside its Home card, Siza's ring picture, time of day inside. Every time is worked out
// from the moment START was pressed (kept in localStorage), so it stays right with the phone locked or closed. Beeps and the awake screen need the page open.
const Watch=(()=>{
  const page=document.getElementById('swTpl').content.firstElementChild, $=id=>page.querySelector('#'+id)||document.getElementById(id), KEY='risen.stopwatch', READY=3000;
  let st={mode:'sw',dur:90,work:40,rest:20,rounds:8,sw:{start:0,acc:0},tm:{start:0,acc:0},iv:{start:0,acc:0}};
  try{ const v=JSON.parse(localStorage.getItem(KEY)); if(v&&v.sw&&v.tm&&v.iv) st=v; }catch(e){}
  const save=()=>{ try{ localStorage.setItem(KEY,JSON.stringify(st)); }catch(e){} };
  const open=()=>page.isConnected&&!document.getElementById('view-home').hidden, two=n=>String(n).padStart(2,'0'), cur=()=>st[st.mode];
  const gone=c=>c.acc+(c.start?Math.max(0,Date.now()-c.start):0), mmss=s=>two(Math.floor(s/60))+':'+two(s%60);
  const ivLen=()=>(st.rounds*st.work+(st.rounds-1)*st.rest)*1000;
  // what the screen shows now: big / small numbers, the word above, where the dot is (0-1), the phase (for beeps), finished
  function now(){
    const c=cur(), ms=gone(c);
    if(st.mode==='sw'){ const t=Math.floor(ms/10), s=Math.floor(t/100); return {big:two(Math.floor(s/3600))+':'+mmss(s%3600), small:'.'+two(t%100), label:'Stopwatch', at:(ms%60000)/60000, phase:'', done:false}; }
    if(ms<0){ const n=Math.ceil(ms/-1000); return {big:String(n), small:'', label:'Get ready', at:0, phase:'r'+n, done:false}; }
    if(st.mode==='tm'){ const left=Math.max(0,st.dur*1000-ms); return {big:mmss(Math.ceil(left/1000)), small:'', label:left?'Timer':'Time', at:1-left/(st.dur*1000), phase:left?'go':'end', done:!left}; }
    if(ms>=ivLen()) return {big:'00:00', small:'', label:'Done', at:0, phase:'end', done:true};
    const one=(st.work+st.rest)*1000, i=Math.floor(ms/one), x=ms-i*one, work=x<st.work*1000, len=(work?st.work:st.rest)*1000, left=len-(work?x:x-st.work*1000);
    return {big:mmss(Math.ceil(left/1000)), small:' '+(i+1)+'/'+st.rounds, label:work?'Work':'Rest', at:1-left/len, phase:(work?'w':'p')+i, done:false};
  }
  let raf=0, wake=null, ctx=null, last=null;
  function prime(){ try{ if(navigator.audioSession) navigator.audioSession.type=st.tick===false?'auto':'playback'; }catch(e){}
    try{ const AC=window.AudioContext||window.webkitAudioContext; ctx=ctx||new AC(); if(ctx.state!=='running') ctx.resume(); }catch(e){} }
  function beep(freq,len){ try{ const o=ctx.createOscillator(), g=ctx.createGain(), t=ctx.currentTime; o.frequency.value=freq; g.gain.setValueAtTime(.3,t); g.gain.exponentialRampToValueAtTime(.001,t+len); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t+len); }catch(e){} }
  // the tick: a tiny dry click each time a new second starts, only while it runs and the page is in front
  let sec=null;
  function click(){ try{ const o=ctx.createOscillator(), g=ctx.createGain(), t=ctx.currentTime; o.type='square'; o.frequency.value=1800; g.gain.setValueAtTime(.35,t); g.gain.exponentialRampToValueAtTime(.001,t+.03); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t+.03); }catch(e){} }
  function signal(p){ if(p[0]==='r') beep(660,.15); else if(p==='end'){ [0,250,500].forEach(d=>setTimeout(()=>beep(1175,.35),d)); } else if(p!=='') beep(p[0]==='p'?520:990,.45); }
  function finish(){ const c=cur(); c.acc=st.mode==='tm'?st.dur*1000:ivLen(); c.start=0; save(); }
  function paint(){
    const s=Math.floor(gone(cur())/1000); if(sec!==null&&s!==sec&&s>0&&cur().start&&st.tick!==false) click(); sec=s;
    const v=now(); $('swBig').textContent=v.big; $('swCs').textContent=v.small; $('swLabel').textContent=v.label;
    $('swStage').classList.toggle('long',v.big.length>5); $('swComet').style.transform='rotate('+v.at*360+'deg)';
    if(last!==null&&v.phase!==last&&cur().start) signal(v.phase);
    last=v.phase;
    if(v.done&&cur().start){ finish(); draw(); }
  }
  function frame(){ raf=0; if(!open()||!cur().start||document.hidden) return; paint(); if(cur().start&&!raf) raf=requestAnimationFrame(frame); }
  function clock(){ const d=new Date(); $('swNow').textContent=two(d.getHours())+':'+two(d.getMinutes()); }
  async function awake(){ const want=open()&&!!cur().start&&!document.hidden;
    try{ if(want&&!wake&&navigator.wakeLock){ wake=await navigator.wakeLock.request('screen'); wake.addEventListener('release',()=>{ wake=null; }); } else if(!want&&wake){ const w=wake; wake=null; await w.release(); } }catch(e){} }
  function settings(){
    const step=(k,name,val)=>'<div class="swstep"><span>'+name+'</span><button type="button" data-k="'+k+'" data-d="-1" aria-label="Less">−</button><b>'+val+'</b><button type="button" data-k="'+k+'" data-d="1" aria-label="More">+</button></div>';
    $('swSet').innerHTML= st.mode==='tm' ? '<div class="swchips">'+[60,90,120,180].map(s=>'<button type="button" data-t="'+s+'"'+(st.dur===s?' class="on"':'')+'>'+mmss(s).replace(/^0/,'')+'</button>').join('')+'</div>'+step('dur','Time',mmss(st.dur))
      : st.mode==='iv' ? step('work','Work',st.work+'s')+step('rest','Rest',st.rest+'s')+step('rounds','Rounds',st.rounds) : '';
  }
  function draw(){
    const c=cur(), run=!!c.start, stage=$('swStage');
    stage.classList.toggle('run',run); stage.classList.toggle('used',run||c.acc!==0); $('swGo').setAttribute('aria-label',run?'Pause':'Start');
    $('swReset').disabled=!run&&!c.acc; $('swSound').classList.toggle('muted',st.tick===false); page.querySelectorAll('.swtabs button').forEach(b=>b.classList.toggle('on',b.dataset.m===st.mode));
    paint(); if(cur().start&&!raf) raf=requestAnimationFrame(frame); awake();
  }
  const change=()=>{ last=null; sec=null; save(); settings(); draw(); };
  // the box moves into the card every time Home draws itself again (the same box, so nothing restarts)
  new MutationObserver(()=>{ const slot=document.querySelector('#tiles .swslot'); if(slot&&!slot.firstChild){ slot.appendChild(page); last=null; sec=null; clock(); settings(); draw(); } }).observe(document.getElementById('tiles'),{childList:true,subtree:true});
  // the little clock on the small card: the real time, three hands
  function face(){ const d=new Date(), h=d.getHours()%12*30+d.getMinutes()/2, m=d.getMinutes()*6, hand=(c,a,len,w)=>'<path class="'+c+'" d="M50 '+(50-len)+'L'+(50+w)+' 49L50 58L'+(50-w)+' 49Z" transform="rotate('+a+' 50 50)"/>';   // `2026-12-28.10` (Siza) two pointed hands, no seconds hand
    return '<svg class="mcov mface" viewBox="0 0 100 100" aria-hidden="true"><circle class="rim" cx="50" cy="50" r="46"/><text x="50" y="22">12</text><text x="82" y="55">3</text><text x="50" y="87">6</text><text x="18" y="55">9</text>'+hand('hh',h,23,4.2)+hand('hm',m,34,3)+'<circle class="pin" cx="50" cy="50" r="4"/></svg>'; }
  page.querySelector('.swtabs').onclick=e=>{ const b=e.target.closest('button'); if(b){ st.mode=b.dataset.m; change(); } };
  $('swGo').onclick=()=>{ go(); draw(); };
  function go(){ prime(); const c=cur();
    if(c.start){ c.acc=gone(c); c.start=0; }
    else{ if(now().done) c.acc=0; if(!c.acc&&st.mode!=='sw'){ c.acc=-READY; last=null; } c.start=Date.now(); if(c.acc===-READY) beep(660,.15); }
    save(); }
  $('swReset').onclick=()=>{ st[st.mode]={start:0,acc:0}; change(); };
  $('swSound').onclick=()=>{ st.tick=st.tick===false; save(); prime(); draw(); if(st.tick) click(); };
  document.addEventListener('pointerup',()=>{ if(cur().start) prime(); },true);
  $('swSet').onclick=e=>{ const b=e.target.closest('button'); if(!b) return;
    const k=b.dataset.k, d=+b.dataset.d, lim={dur:[15,5940,15],work:[5,600,5],rest:[5,600,5],rounds:[1,30,1]};
    if(k) st[k]=Math.min(lim[k][1],Math.max(lim[k][0],st[k]+d*lim[k][2])); else st.dur=+b.dataset.t;
    st[st.mode]={start:0,acc:0}; change(); };
  document.addEventListener('visibilitychange',()=>{ if(open()&&!document.hidden){ last=null; sec=null; clock(); draw(); } });
  // the wave under the numbers: three threads, each with its own length; twice the width, slid by CSS (paused = stays where it is)
  [...page.querySelectorAll('.swwave path')].forEach((p,i)=>{ const L=[200,100,133.333][i], A=[13,9,17][i]; let d='';
    for(let x=0;x<=800;x+=5) d+=(x?'L':'M')+x+' '+(30+A*Math.sin((x/L+i*.33)*2*Math.PI)).toFixed(1); p.setAttribute('d',d); });
  // the small card on Home: the running watch (whatever tab it is on), with live time; its beeps sound there too, the tick does not
  function pick(){ if(!cur().start){ const m=['tm','iv','sw'].find(k=>st[k].start); if(m){ st.mode=m; last=null; sec=null; save(); } } }
  const mini=()=>{ pick(); const v=now(); return { label:v.label, time:v.big, run:!!cur().start, face:face() }; };
  // once or five times a second: the clocks, the small card's time, and the beeps when the big card is not on the screen
  setInterval(()=>{ if(document.hidden) return; if(open()){ clock(); if(cur().start&&!raf) draw(); return; }
    const el=document.querySelector('.tile.mwatch'); if(el&&!document.getElementById('view-home').hidden){ const f=el.querySelector('.mface'), h=face(); if(f&&f.outerHTML!==h) f.outerHTML=h; }
    if(!cur().start) return; const v=now(); if(el){ el.querySelector('[data-wt]').textContent=v.big; el.querySelector('[data-wl]').textContent=v.label; }
    if(last!==null&&v.phase!==last) signal(v.phase); last=v.phase; if(v.done){ finish(); if(el) renderHome(); } },200);
  return { mini, toggle(){ pick(); go(); } };
})();
