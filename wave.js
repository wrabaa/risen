// `2026-12-14.3` THE REAL MUSIC WAVE (Siza: the looping waves "look fake"). Two parts:
//  1. BEAT MAP: when a song starts, its file is read ONCE (never through the player, so lock-screen / background play are untouched) and turned into
//     how strong the BASS, MID and HIGH sounds are, 20 times a second (0–255 each). Kept per song in localStorage (`risen.beat.<id>`, ~11 KB a song).
//  2. FLUID WAVE: drawn on a <canvas> 60 times a second, only while a song plays and the wave is on screen. Three soft lime lines (the liquid wave of .18)
//     + faint strands: the BASS lifts the swell, the MID bends the lines, the HIGH adds a fine shimmer, a KICK sends a ripple out from the middle.
//     Until the map is ready (about a second, first time only) it moves calmly. Paused = almost flat, still.
window.RisenWave=(()=>{
  const FPS=20, KEY='risen.beat.', mem=new Map(), busy=new Map();
  const enc=a=>{ let s=''; for(let i=0;i<a.length;i++) s+=String.fromCharCode(a[i]); return btoa(s); };
  const dec=s=>{ const b=atob(s), a=new Uint8Array(b.length); for(let i=0;i<b.length;i++) a[i]=b.charCodeAt(i); return a; };
  function stored(id){ try{ const v=localStorage.getItem(KEY+id); if(!v) return null; const o=JSON.parse(v); return {n:o.n,bass:dec(o.b),mid:dec(o.m),high:dec(o.h)}; }catch(e){ return null; } }
  function keep(id,m){ try{ localStorage.setItem(KEY+id,JSON.stringify({n:m.n,b:enc(m.bass),m:enc(m.mid),h:enc(m.high)})); }catch(e){} }
  // one channel of the decoded song → three bands per 1/20 s: bass = below ~150 Hz, high = above ~3 kHz, mid = the rest (simple one-pole filters, fast)
  function bands(ch,rate){
    const win=Math.round(rate/FPS), n=Math.floor(ch.length/win), B=new Float32Array(n), M=new Float32Array(n), H=new Float32Array(n);
    const aL=1-Math.exp(-2*Math.PI*150/rate), aH=1-Math.exp(-2*Math.PI*3000/rate); let lo=0, lp=0;
    for(let w=0;w<n;w++){ let sb=0, sm=0, sh=0; const e=(w+1)*win;
      for(let i=w*win;i<e;i++){ const x=ch[i]; lo+=aL*(x-lo); lp+=aH*(x-lp); const h=x-lp, m=lp-lo; sb+=lo*lo; sm+=m*m; sh+=h*h; }
      B[w]=Math.sqrt(sb/win); M[w]=Math.sqrt(sm/win); H[w]=Math.sqrt(sh/win); }
    const norm=a=>{ const s=Array.from(a).sort((x,y)=>x-y), top=s[Math.floor(s.length*.98)]||1, o=new Uint8Array(a.length); for(let i=0;i<a.length;i++) o[i]=Math.min(255,Math.round(a[i]/top*230)); return o; };
    return {n,bass:norm(B),mid:norm(M),high:norm(H)};
  }
  // the map for a song: memory → localStorage → read the file (url = the player's blob: or the GitHub address); null while not ready
  function map(id,url){
    if(!id) return null; if(mem.has(id)) return mem.get(id);
    const s=stored(id); if(s){ mem.set(id,s); return s; }
    if(url&&!busy.has(id)) busy.set(id,(async()=>{
      try{ const buf=await (await fetch(url)).arrayBuffer();
        const C=window.OfflineAudioContext||window.webkitOfflineAudioContext, ctx=new C(1,2,44100);
        const au=await new Promise((ok,no)=>{ const p=ctx.decodeAudioData(buf,ok,no); if(p&&p.then) p.then(ok,no); });
        const m=bands(au.getChannelData(0),au.sampleRate); mem.set(id,m); keep(id,m);
      }catch(e){ mem.set(id,null); } finally{ busy.delete(id); }
    })());
    return null;
  }
  // ---- drawing ----
  const sm={b:.08,m:.1,h:.05,k:0,ph:0,last:0,kick:[],prevB:0};      // smoothed bands, kick ripples, flow phase
  function feed(m,t,dt,playing){
    let b=.12,mi=.15,h=.06;
    if(m&&playing){ const f=t*FPS, i=Math.min(m.n-2,Math.max(0,Math.floor(f))), r=f-i, g=a=>(a[i]*(1-r)+a[i+1]*r)/255; b=g(m.bass); mi=g(m.mid); h=g(m.high); }
    else if(!playing){ b=0; mi=0; h=0; }
    const ease=(c,v,up,down)=>c+(v-c)*(v>c?up:down)*Math.min(3,dt*60);
    if(playing&&m&&b-sm.prevB>.16&&b>.45&&t-sm.last>.18){ sm.kick.push({t:0,a:Math.min(1,(b-sm.prevB)*2.2)}); sm.last=t; }      // a kick: bass jumps up fast
    sm.prevB=b; sm.b=ease(sm.b,b,.45,.07); sm.m=ease(sm.m,mi,.35,.08); sm.h=ease(sm.h,h,.5,.12);
    sm.ph+=dt*(playing?.9+2.2*sm.m+1.2*sm.b:0);
    sm.kick.forEach(k=>k.t+=dt); sm.kick=sm.kick.filter(k=>k.t<1.1);
  }
  function fluid(cv,volt){
    const dpr=Math.min(3,window.devicePixelRatio||1), w=cv.clientWidth, H=cv.clientHeight; if(!w||!H) return;
    if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(H*dpr)){ cv.width=Math.round(w*dpr); cv.height=Math.round(H*dpr); }
    const c=cv.getContext('2d'); c.setTransform(dpr,0,0,dpr,0,0); c.clearRect(0,0,w,H);
    const mid=H/2, A=H*.56*(.12+.88*Math.pow(sm.b,.75)), ph=sm.ph, step=2.5;
    const y=(x,k,amp,fq,off)=>{ const u=x/w, env=Math.pow(Math.sin(Math.PI*u),.3);      // `.3` wider: full height almost to both ends
      let v=Math.sin(u*TAU*fq+ph*(1+k*.13)+off)*(.75+.25*Math.sin(ph*.7+k))
           +(.25+.9*sm.m)*.45*Math.sin(u*TAU*fq*2.1-ph*1.6+off*1.7)
           +sm.h*.16*Math.sin(u*TAU*11+ph*5+k);
      for(const r of sm.kick){ const d=Math.abs(u-.5)-r.t*.55; v+=r.a*(1-r.t/1.1)*1.1*Math.exp(-d*d*140)*Math.sin(u*TAU*9-r.t*20); }
      return mid+amp*A*env*1.15*Math.tanh(v*.9); };      // soft limit: a big kick never cuts at the edge
    const line=(k,amp,fq,off,wd,al,blur)=>{ c.beginPath(); for(let x=0;x<=w;x+=step){ const yy=y(x,k,amp,fq,off); x?c.lineTo(x,yy):c.moveTo(x,yy); }
      c.globalAlpha=al; c.lineWidth=wd; c.shadowBlur=blur; c.stroke(); };
    c.lineCap='round'; c.lineJoin='round'; c.strokeStyle=volt; c.shadowColor=volt;
    for(let k=0;k<6;k++) line(k+3,.55+.08*k,1.2+.15*k,k*.9,.6,.12+.03*k,0);          // faint strands behind (the "ribbon")
    line(2,.62,1.9,2.1,1.2,.35,0);                                                      // the three liquid lines of .18
    line(1,.8,1.15,4,1.3,.6,0);
    line(0,1,1.5,0,2,.95,6+10*sm.b);                                                    // the bright one glows more with the bass
    c.globalAlpha=1; c.shadowBlur=0;
  }
  const TAU=2*Math.PI;
  // the loop: runs only while needed; `get()` says {playing, id, url, time}
  let raf=0, prev=0, get=null;
  function frame(ts){
    raf=0; const st=get&&get(); const cvs=document.querySelectorAll('canvas.mfx');
    if(!st||!cvs.length||document.hidden) return;
    const dt=prev?Math.min(.1,(ts-prev)/1000):1/60; prev=ts;
    feed(map(st.id,st.url),st.time,dt,st.playing);
    const volt=getComputedStyle(cvs[0]).getPropertyValue('--volt').trim()||'#CCFF00';
    cvs.forEach(cv=>fluid(cv,volt));
    const still=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;      // reduced motion: one quiet frame, no loop
    const calm=still||!st.playing&&sm.b<.004&&sm.m<.004&&!sm.kick.length;      // paused and settled: stop until the next play
    if(!calm) raf=requestAnimationFrame(frame); else prev=0;
  }
  return {
    start(g){ get=g||get; if(!raf){ prev=0; raf=requestAnimationFrame(frame); } },
    map, _sm:sm, _feed:feed, _fluid:fluid, _bands:bands
  };
})();
