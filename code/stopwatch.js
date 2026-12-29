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
    if(st.mode==='sw'){ const t=Math.floor(ms/10), s=Math.floor(t/100); return {secs:s, big:two(Math.floor(s/3600))+':'+mmss(s%3600), small:'.'+two(t%100), label:'Stopwatch', at:(ms%60000)/60000, phase:'', done:false}; }
    if(ms<0){ const n=Math.ceil(ms/-1000); return {secs:0, big:String(n), small:'', label:'Get ready', at:0, phase:'r'+n, done:false}; }
    if(st.mode==='tm'){ const left=Math.max(0,st.dur*1000-ms); return {secs:Math.ceil(left/1000), big:mmss(Math.ceil(left/1000)), small:'', label:left?'Timer':'Time', at:1-left/(st.dur*1000), phase:left?'go':'end', done:!left}; }
    if(ms>=ivLen()) return {secs:0, big:'00:00', small:'', label:'Done', at:0, phase:'end', done:true};
    const one=(st.work+st.rest)*1000, i=Math.floor(ms/one), x=ms-i*one, work=x<st.work*1000, len=(work?st.work:st.rest)*1000, left=len-(work?x:x-st.work*1000);
    return {secs:Math.ceil(left/1000), big:mmss(Math.ceil(left/1000)), small:' '+(i+1)+'/'+st.rounds, label:work?'Work':'Rest', at:1-left/len, phase:(work?'w':'p')+i, done:false};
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
    turn('swHand',v.at*360,50,61.3); turn('swMin',Math.floor(v.secs/60)%60*6,39.5,76); turn('swHour',Math.floor(v.secs/60)%720/2,60.5,76);
    if(last!==null&&v.phase!==last&&cur().start) signal(v.phase);
    last=v.phase;
    if(v.done&&cur().start){ finish(); draw(); }
  }
  function frame(){ raf=0; if(!open()||!cur().start||document.hidden) return; paint(); if(cur().start&&!raf) raf=requestAnimationFrame(frame); }
  function clock(){ const d=new Date(), h=d.getHours(); $('swNow').textContent=(h%12||12)+':'+two(d.getMinutes()); $('swAp').textContent=h<12?'AM':'PM'; }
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
  // THE DIAL (`2026-12-29.10`, Siza's cockpit picture): metal rim, 60 ticks, second needle, MIN and HOUR gauges, glass shine.
  // Shadows are drawn shapes: iPhone Safari ignores CSS shadows on parts of an SVG.
  const turn=(id,a,x,y)=>$(id).setAttribute('transform','rotate('+a.toFixed(2)+' '+x+' '+y+')');
  function dial(){
    const pt=(x,y,r,a)=>[(x+r*Math.sin(a*Math.PI/180)).toFixed(2),(y-r*Math.cos(a*Math.PI/180)).toFixed(2)];
    const line=(x,y,r1,r2,a,col,w)=>{ const p=pt(x,y,r1,a), q=pt(x,y,r2,a); return '<line x1="'+p[0]+'" y1="'+p[1]+'" x2="'+q[0]+'" y2="'+q[1]+'" stroke="'+col+'" stroke-width="'+w+'"/>'; };
    const circle=(x,y,r,fill,extra)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"'+(extra||'')+'/>';
    const ring=(x,y,r,col,w)=>circle(x,y,r,'none',' stroke="'+col+'" stroke-width="'+w+'"');
    const stops=list=>list.map(s=>'<stop offset="'+s[0]+'" stop-color="'+s[1]+'"'+(s[2]===undefined?'':' stop-opacity="'+s[2]+'"')+'/>').join('');
    const lin=(id,x1,y1,x2,y2,list)=>'<linearGradient id="'+id+'" x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'">'+stops(list)+'</linearGradient>';
    const rad=(id,cx,cy,r,list)=>'<radialGradient id="'+id+'" cx="'+cx+'" cy="'+cy+'" r="'+r+'">'+stops(list)+'</radialGradient>';
    let o='<defs>'+rad('swFace','50%','38%','68%',[[0,'#242428'],[.62,'#101012'],[.88,'#08080a'],[1,'#000']])
      +rad('swShade','50%','50%','50%',[[.86,'#000',.9],[1,'#000',0]])
      +rad('swAmber','50%','65%','70%',[[0,'#4a2c08'],[.65,'#1c1105'],[1,'#000']])
      +lin('swRim',0,0,.35,1,[[0,'#d9d9e0'],[.28,'#55555d'],[.6,'#111114'],[1,'#7a7a84']])
      +lin('swRimIn',0,1,.35,0,[[0,'#55555d'],[.5,'#08080a'],[1,'#000']])
      +lin('swShine',0,0,0,1,[[0,'#fff',.13],[1,'#fff',0]])+'</defs>';
    o+=circle(50,62.6,40.6,'url(#swShade)')+circle(50,61.3,38.5,'url(#swFace)')+ring(50,61.3,38.5,'url(#swRim)',.65)+ring(50,61.3,37.9,'url(#swRimIn)',.7);
    for(let i=0;i<60;i++){ const big=i%5===0; o+=line(50,61.3,big?(i===15||i===45?36:34.2):36,37.8,i*6,big?'#f2f2f2':'#8d8d92',big?.9:.28); }
    for(let i=1;i<=12;i++){ if(i===3||i===9) continue; const p=pt(50,61.3,30.6,i*30); o+='<text class="swn" x="'+p[0]+'" y="'+p[1]+'">'+i*5+'</text>'; }
    const needle=(dx,dy,fill,more)=>'<path d="M'+(49.73+dx)+' '+(40.3+dy)+'L'+(50+dx)+' '+(24.5+dy)+'L'+(50.27+dx)+' '+(40.3+dy)+'Z" fill="'+fill+'"'+(more||'')+'/>';
    o+='<g id="swHand">'+needle(.5,.5,'#000',' opacity=".7"')+needle(0,0,'#ff9a1f')+'</g>';
    [[39.5,'MIN','swMin'],[60.5,'HOUR','swHour']].forEach(([x,name,id])=>{ const y=76;
      o+=circle(x,y+.9,7.9,'url(#swShade)')+circle(x,y,7.3,'url(#swAmber)')+ring(x,y,7.3,'url(#swRim)',.55)+ring(x,y,6.7,'url(#swRimIn)',.7);
      for(let i=0;i<12;i++) o+=line(x,y,i%3?5:4.4,6.1,i*30,i%3?'#ffb34738':'#ffb3476b',.38);
      o+='<text class="swg" x="'+x+'" y="'+(y+3.1)+'">'+name+'</text><g id="'+id+'">'+line(x,y,-1.4,5.4,0,'#ffe0b0',.38)+'</g>'+circle(x,y,.75,'url(#swRim)')
        +'<path d="M'+(x-6)+' '+(y-1.6)+'A6.2 6.2 0 0 1 '+(x+6)+' '+(y-1.6)+'Q'+x+' '+(y-3.6)+' '+(x-6)+' '+(y-1.6)+'Z" fill="url(#swShine)"/>'; });
    o+='<path d="M17 47A35.8 35.8 0 0 1 83 47Q50 36 17 47Z" fill="url(#swShine)"/>';
    $('swDial').innerHTML=o;
  }
  dial();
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
