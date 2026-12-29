// QIYAM's music card dressed like RISEN's (Siza, 29 Dec: "until I get you a new design"). QIYAM still draws and runs its own player;
// this only adds the record + needle, the faded cover, the wave screen and the ten lamps to the open card. Record / needle / lamps = copies from code/app.js.
(()=>{
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

  const WAVES=[[60,6,.95,1.6,'2.6s',''],[42,4.5,.55,1.2,'1.9s',' rev'],[95,8,.3,1,'4.2s','']].map(([P,A,o,w,t,r])=>{ let d='';
    for(let x=0;x<=200+P*2;x+=2) d+=(x?'L':'M')+x+' '+(14+A*Math.sin(x/P*2*Math.PI)).toFixed(2);
    return `<g class="wl${r}" style="--p:-${P*2}px;--t:${t}"><path d="${d}" stroke-opacity="${o}" stroke-width="${w}"/></g>`; }).join('');
  // `2026-12-14.5` (Siza) he chooses: LIQUID wave (.18, default) or BARS (.15), in the song sheet; setting `musicLook`
  const lamp=(pct,k)=>Math.min(1,Math.max(0,pct/10-k)).toFixed(2);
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
  function musicLiquid(on){ return `<div class="mliq${on?' on':''}" aria-hidden="true"><span><svg viewBox="0 0 200 28" preserveAspectRatio="none">${WAVES}</svg></span></div>`; }
  const MU=()=>window.QMusic;
  const lamps=m=>{ const l=document.querySelector('#tiles .tile.music:not(.min) .mlamps'); if(!l) return; const pct=m.dur?Math.min(100,m.pos/m.dur*100):0;
    [...l.children].forEach((s,k)=>s.style.setProperty('--o',lamp(pct,k))); };
  function dress(){
    const card=document.querySelector('#tiles .tile.music:not(.min)'); if(!card||!MU()) return;
    const body=card.querySelector('.mbody'), head=body&&body.querySelector('.mhead'), bar=body&&body.querySelector('.mbar'); if(!head||!bar) return;
    const m=MU().state();
    const art=head.querySelector(':scope>img.mart'); if(art) art.remove();
    if(m.art||m.active) head.insertAdjacentHTML('afterbegin',musicDisc(m));
    if(m.art) body.insertAdjacentHTML('afterbegin',`<img class="mpbg" alt="" src="${esc(m.art)}">`);
    bar.insertAdjacentHTML('beforebegin',`<div class="mscr">${musicLiquid(m.playing)}</div><div class="mlamps" aria-hidden="true">${'<i></i>'.repeat(10)}</div>`);
    bar.remove(); lamps(m);
  }
  new MutationObserver(dress).observe(document.getElementById('tiles'),{childList:true,subtree:true}); dress();
  const hook=()=>MU()&&MU().onTick(()=>{ const m=MU().state(); lamps(m); const p=document.querySelector('#tiles .tile.music .mpos'); if(p) p.textContent=Math.floor(m.pos/60)+':'+String(Math.floor(m.pos%60)).padStart(2,'0');
    const t=document.querySelector('#tiles .tile.music .mtimes span:last-child'); if(t&&m.dur) t.textContent=Math.floor(m.dur/60)+':'+String(Math.floor(m.dur%60)).padStart(2,'0');
    const w=document.querySelector('#tiles .tile.music .mdwrap'); if(w&&m.dur){ w.style.setProperty('--arm',armDeg(m)); if(armSwap(m)){ w.style.setProperty('--prev',discAt.prev); w.style.setProperty('--dsw','0s'); w.classList.remove('md-swap'); void w.offsetWidth; w.classList.add('md-swap'); } } });
  hook();
  // the lime flash on a pressed button, as in RISEN
  document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('.tile.music .mctl [data-music]'); if(!b) return; const k=b.dataset.music;
    setTimeout(()=>{ const n=document.querySelector('#tiles .tile.music .mctl [data-music="'+k+'"]'); if(n){ n.classList.remove('lit'); void n.offsetWidth; n.classList.add('lit'); } },30); },true);
})();
