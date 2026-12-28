// DANCING WAVE (`2026-12-28.2`, Siza's own design "wave2", traced line by line; it replaced the BARS look). Each line moves on its own; while the song is
// loud they stand taller and run faster. The song is read ONCE (a second copy, decoded off to the side: the player itself is never touched) to learn where
// it is loud: low / middle / high. No reading possible (streamed song, very big file, old phone) = a gentle beat of its own. Paused = the wave freezes.
const DanceWave=(()=>{
  const S0=[   // x,y of his 2172 x 724 picture
'60,362 250,380 370,328 440,284 540,322 640,345 700,358 800,290 895,232 965,262 1040,335 1120,360 1200,320 1285,215 1350,178 1420,200 1500,290 1580,385 1660,400 1750,340 1860,320 1940,352 2120,360',
'60,362 260,372 360,345 480,420 560,412 660,362 760,268 850,248 930,285 1010,380 1100,450 1170,405 1250,270 1320,165 1390,135 1455,160 1540,290 1640,362 1720,285 1790,295 1870,370 2120,360',
'60,362 300,345 420,390 500,422 600,378 700,295 790,262 880,315 960,430 1060,462 1140,415 1240,330 1330,300 1420,320 1520,395 1600,458 1700,420 1800,330 1900,345 2120,360',
'60,362 250,350 350,392 480,410 620,325 700,345 800,420 885,525 960,565 1030,540 1110,450 1190,380 1280,325 1380,292 1470,335 1560,425 1650,462 1750,385 1850,370 2120,360',
'60,362 200,368 340,398 470,345 560,305 700,352 800,398 900,490 1000,470 1080,395 1180,270 1260,208 1350,232 1440,375 1560,408 1690,368 1800,385 2120,360',
'60,362 380,362 600,345 760,378 880,350 1000,322 1100,372 1220,428 1320,432 1420,370 1540,308 1640,335 1740,400 1830,418 1930,372 2120,360'
  ].map(s=>s.split(' ').map(q=>q.split(',').map(Number)));
  const N=110, X=[...Array(N)].map((_,k)=>60+2060*k/(N-1)), U=X.map((_,k)=>k/(N-1)), EDGE=U.map(u=>Math.pow(Math.max(0,Math.sin(Math.PI*u)),.6));
  function spline(P,x){ let i=0; while(i<P.length-2&&P[i+1][0]<x) i++;
    const m=j=>{ const a=P[Math.max(0,j-1)], b=P[Math.min(P.length-1,j+1)]; return (b[1]-a[1])/(b[0]-a[0]); };
    const [x0,y0]=P[i],[x1,y1]=P[i+1], h=x1-x0, v=Math.min(1,Math.max(0,(x-x0)/h)), v2=v*v, v3=v2*v;
    return (2*v3-3*v2+1)*y0+(v3-2*v2+v)*h*m(i)+(-2*v3+3*v2)*y1+(v3-v2)*h*m(i+1); }
  const BASE=S0.map(P=>X.map(x=>spline(P,x)));
  const GO='#ff9a1f',VI='#8a1fff',CY='#00c8ff',BL='#1f55ff',WH='#ffd9a0';
  const R=[ [0,1,[200,GO,450,GO,700,CY,850,VI,1050,BL,1270,WH,1390,CY,1600,BL,1800,GO,2000,CY],0],
    [2,1,[200,GO,500,GO,650,CY,900,VI,1100,GO,1300,CY,1600,VI,1850,CY],1],
    [3,2,[200,VI,500,VI,700,CY,950,CY,1100,WH,1300,VI,1550,CY,1800,VI],0],
    [4,3,[200,GO,550,VI,800,VI,1000,BL,1150,GO,1300,CY,1500,VI,1700,GO],2],
    [5,0,[200,GO,520,VI,800,GO,1050,VI,1300,VI,1500,CY,1700,GO,1900,VI],1] ];
  const BD=[1,0,2,0,1,2], SP=[.7,2.9,4.4,1.8,5.6,3.6];
  const DOTS=[...Array(70)].map((_,i)=>({x:(i*.618)%1,r:i%5,o:(i*.381)%1,v:.008+(i%9)*.003,p:(i*2.4)%6.28}));
  const songs=new Map(); let reading=false;
  async function read(id,url){                      // loudness of the song, 30 times a second, in three bands
    reading=true; let out=null;
    try{
      const buf=await (await fetch(url)).arrayBuffer();
      if(buf.byteLength<=12*1048576){
        const AC=window.OfflineAudioContext||window.webkitOfflineAudioContext; let ctx; try{ ctx=new AC(1,1,22050); }catch(e){ ctx=new AC(1,1,44100); }
        const a=await new Promise((ok,no)=>{ const p=ctx.decodeAudioData(buf,ok,no); if(p&&p.catch) p.catch(no); });
        const d=a.getChannelData(0), step=Math.floor(a.sampleRate/30), n=Math.floor(d.length/step), e=[new Float32Array(n),new Float32Array(n),new Float32Array(n)];
        const kl=1-Math.exp(-2*Math.PI*200/a.sampleRate), kh=1-Math.exp(-2*Math.PI*2500/a.sampleRate); let lo=0, lh=0;
        for(let f=0;f<n;f++){ let s0=0,s1=0,s2=0;
          for(let i=f*step;i<(f+1)*step;i++){ const v=d[i]; lo+=kl*(v-lo); lh+=kh*(v-lh); s0+=lo*lo; s1+=(lh-lo)*(lh-lo); s2+=(v-lh)*(v-lh); }
          e[0][f]=Math.sqrt(s0/step); e[1][f]=Math.sqrt(s1/step); e[2][f]=Math.sqrt(s2/step);
          if(f%600===599) await new Promise(r=>setTimeout(r,0)); }
        for(const b of e){ let max=1e-6; for(const v of b) if(v>max) max=v; for(let f=0;f<n;f++) b[f]/=max; }
        out=e;
      }
    }catch(e){}
    songs.set(id,out); reading=false;
    for(const k of songs.keys()){ if(songs.size<=6) break; songs.delete(k); }
  }
  const E=[.3,.3,.3], PH=[0,0,0]; let T=0, last=0, since=0, sid=null;
  function step(dt){
    const m=Music.peek(); if(!m.playing) return;
    if(m.id!==sid){ sid=m.id; since=0; } since+=dt;
    if(since>2&&!reading&&!songs.has(sid)&&m.src.startsWith('blob:')) read(sid,m.src);        // never right at the start of a song
    const e=songs.get(sid), f=Math.floor(m.t*30), beat=Math.exp(-((m.t%.6)/.6)*4);
    T+=dt;
    for(let b=0;b<3;b++){ const want=e?(e[b][Math.min(f,e[b].length-1)]||0):b===0?.25+.7*beat:.45+.25*Math.sin(T*(2+b)+b);
      E[b]+=(want-E[b])*Math.min(1,dt*(want>E[b]?18:4)); PH[b]+=dt*30*(.05+.2*E[b]); }
  }
  function lines(){ return BASE.map((b,i)=>{ const e=E[BD[i]], ph=PH[BD[i]], swing=.62+.62*e+.18*Math.sin(T*(1.3+.23*i)+SP[i]), sway=55*Math.sin(T*(.7+.11*i)+SP[i]);
    return X.map((x,k)=>{ const q=Math.min(N-1,Math.max(0,(x+sway*EDGE[k]-60)/2060*(N-1))), a=Math.floor(q), yy=b[a]+(b[Math.min(N-1,a+1)]-b[a])*(q-a);
      return 362+(yy-362)*swing*(.9+.1*Math.sin(U[k]*5+T*2+i))+(14+34*e)*EDGE[k]*Math.sin(U[k]*(9+i*1.7)-ph*(i%2?2.2:-2.2)+SP[i]); }); }); }
  function draw(cv){
    const w=cv.clientWidth, h=cv.clientHeight; if(!w||!h) return;
    const d=Math.min(2,devicePixelRatio||1), W=Math.round(w*d), H=Math.round(h*d); if(cv.width!==W||cv.height!==H){ cv.width=W; cv.height=H; }
    const g=cv.getContext('2d'), kx=W/2060, ky=Math.min(H/470,kx*1.6), px=k=>(X[k]-60)*kx, py=y=>H/2+(y-362)*ky;
    g.globalCompositeOperation='source-over'; g.clearRect(0,0,W,H); g.globalCompositeOperation='lighter'; g.lineCap='round'; g.lineJoin='round';
    const ys=lines(), path=(a,b,v,bend)=>{ g.beginPath(); for(let k=0;k<N;k++){ const y=py(ys[a][k]*(1-v)+ys[b][k]*v+bend*Math.sin(U[k]*11+T*2.4+a)*EDGE[k]); k?g.lineTo(px(k),y):g.moveTo(px(k),y); } };
    R.forEach(([a,b,st,band],ri)=>{
      const gr=g.createLinearGradient(0,0,W,0); for(let i=0;i<st.length;i+=2) gr.addColorStop(Math.min(1,Math.max(0,(st[i]-60)/2060)),st[i+1]);
      g.strokeStyle=gr; const loud=.75+.25*E[band], far=ri===4;                   // the last veil is the far one: wide and faint
      for(const v of [0,1]){ path(a,b,v,0); g.globalAlpha=.07*loud; g.lineWidth=9*d; g.stroke(); g.globalAlpha=.16*loud; g.lineWidth=(far?5:3.5)*d; g.stroke(); g.globalAlpha=(far?.3:1)*loud; g.lineWidth=(far?1.6:1)*d; g.stroke(); }
      g.lineWidth=.6*d; for(let j=1;j<16;j++){ const v=j/16; path(a,b,v,14*Math.sin(Math.PI*v)); g.globalAlpha=(j%3?.13:.24)*loud; g.stroke(); }
    });
    g.fillStyle='#fff1dc';
    for(const o of DOTS){ const a=R[o.r][0], b=R[o.r][1], p=(o.x+o.v*T)%1, k=Math.round(p*(N-1)); g.globalAlpha=Math.pow(Math.sin(T*4+o.p),2)*.8*EDGE[k];
      g.fillRect(px(k),py(ys[a][k]*(1-o.o)+ys[b][k]*o.o),1.3*d,1.3*d); }
    g.globalAlpha=1;
  }
  function frame(now){
    requestAnimationFrame(frame); if(now-last<31) return;                              // 30 a second is enough (battery)
    const dt=Math.min(.1,(now-last)/1000); last=now;
    const all=document.querySelectorAll('canvas.mdance'); if(!all.length||document.hidden||typeof Music==='undefined') return;
    const still=matchMedia('(prefers-reduced-motion: reduce)').matches, moving=Music.peek().playing&&!still;
    if(moving) step(dt);
    for(const c of all){ if(!moving&&c._drawn===c.clientWidth+'x'+c.clientHeight) continue;                  // paused: nothing to redraw
      const r=c.getBoundingClientRect(); if(r.width&&r.bottom>0&&r.top<innerHeight&&c.checkVisibility?.()!==false){ draw(c); c._drawn=c.clientWidth+'x'+c.clientHeight; } }
  }
  requestAnimationFrame(frame);
  return { read:id=>songs.get(id) };
})();
