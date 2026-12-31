// MY SONGS sheet (`2026-12-31`), shared by RISEN's Music card and QIYAM's: playlist tabs, one row per song, the download notice.
// The players (code/music.js, code/qiyam/music.js) do the work; this only draws. Uses $, esc and ask from the page's shared.js.
function SongSheet({M,toast,after}){
  const sheet=$('musicSheet'); if(!sheet) return {paint(){},open(){},close(){}};
  const ICON={save:'<svg class="icon" viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',del:'<svg class="icon" viewBox="0 0 24 24"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>'};
  document.head.insertAdjacentHTML('beforeend',`<style>
    .mutabs{display:flex;gap:8px;overflow-x:auto;margin:10px 0 0;scrollbar-width:none}
    .mutabs button{flex:none;min-height:40px;padding:0 16px;border-radius:999px;border:1px solid var(--line);background:none;color:var(--muted);font:600 14px Inter,sans-serif;text-transform:uppercase}
    .mutabs button.on{border-color:var(--volt);color:var(--volt)}
    .munew{display:flex;gap:8px;margin-top:10px}.munew[hidden]{display:none}
    .munew input{flex:1;min-width:0;min-height:44px;padding:0 14px;border-radius:12px;border:1px solid var(--line);background:var(--field,#0F0F0F);color:inherit;font:16px Inter,sans-serif}
    .munew button{flex:none;padding:0 18px}
    .muname{cursor:pointer}
    .muhint{margin:10px 0;text-align:center;color:var(--muted);font-size:13px}
    .mudrop{display:block;margin:10px auto 0;border:0;background:none;color:var(--muted);text-decoration:underline;font:13px Inter,sans-serif}
    .mudrop[hidden],.muhint[hidden],#muAdd[hidden]{display:none}
    .munews{position:fixed;left:16px;right:16px;top:calc(env(safe-area-inset-top,0px) + 10px);z-index:200;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 6px 6px 16px;border-radius:999px;background:#1A1A1A;border:1px solid #262626;color:#F2F2F2;font:14px Inter,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.5)}
    .munews[hidden]{display:none}.munews button{width:36px;height:36px;border:0;background:none;color:#9A9A9A;font-size:18px}
  </style>`);
  sheet.querySelector('.sheet>p').textContent='Songs you add go into a playlist and stay on this phone (not in the backup, up to 30 MB each).';
  $('muList').insertAdjacentHTML('beforebegin','<div class="mutabs" id="muTabs" data-noswipe></div><form class="munew" id="muNew" hidden><input id="muName" maxlength="18" placeholder="Playlist name" aria-label="Playlist name" autocomplete="off"><button class="primary nogl" type="submit">SAVE</button></form>');
  $('muAdd').insertAdjacentHTML('beforebegin','<button type="button" class="mudrop" id="muDrop" hidden>delete this playlist</button><p class="muhint" id="muHint" hidden>For songs from your phone, tap + NEW PLAYLIST</p>');
  document.body.insertAdjacentHTML('beforeend','<div class="munews" id="muNews" role="status" hidden><span></span><button type="button" aria-label="Stop downloading">✕</button></div>');
  $('muNews').querySelector('button').onclick=()=>M.stopGet();
  function news(){ const g=M.state().getting; $('muNews').hidden=!g; if(g) $('muNews').querySelector('span').textContent='Downloading tracks '+g.i+' of '+g.n+'…'; }
  function paint(){
    const st=M.state(), l=st.list; if(!st.lists) return;
    const own=st.at!=='git';
    $('muTabs').innerHTML=st.lists.map(x=>`<button type="button" data-mlist="${esc(x.id)}" class="${x.id===st.at?'on':''}" aria-pressed="${x.id===st.at}">${esc(x.name)}</button>`).join('')+'<button type="button" data-mlist="+">+ NEW PLAYLIST</button>';
    const row=s=>{ const mb=(s.size/1048576).toFixed(1)+' MB', name=`<div class="muname" data-mpick="${esc(s.id)}" role="button"><b>${esc(s.name)}</b>`;
      if(!s.repo) return `<div class="murow">${name}<span>${mb}</span></div><button type="button" class="mudel" data-mdel="${esc(s.id)}" aria-label="Delete ${esc(s.name)}">${ICON.del}</button></div>`;
      const sv=M.isSaved(s), busy=M.saving(s.id);
      return `<div class="murow">${name}<span>${mb}${sv?' · Saved':''}</span></div>${busy?'<span class="musave busy" aria-label="Saving">…</span>':sv?`<button type="button" class="mudel" data-munsave="${esc(s.id)}" aria-label="Delete from this phone">${ICON.del}</button>`:`<button type="button" class="musave" data-msave="${esc(s.id)}" aria-label="Download">${ICON.save}</button>`}</div>`; };
    const all=st.unsaved>1&&st.online?`<button type="button" class="ghost musaveall" data-msaveall>⬇ SAVE ALL (${st.unsaved})</button>`:'';
    $('muList').innerHTML=l.length?all+l.map(row).join(''):'<p>No songs yet.</p>';
    $('muAdd').hidden=!own; $('muHint').hidden=own; $('muDrop').hidden=!st.at.startsWith('l-'); $('muDelAll').hidden=!own||st.phoneCount<2;
  }
  const open=()=>{ $('muNew').hidden=true; paint(); if(after) after(); sheet.hidden=false; };
  const close=()=>{ sheet.hidden=true; };
  $('muDone').onclick=close; $('muDone2').onclick=close;
  sheet.addEventListener('click',e=>{ if(e.target===sheet) close(); });
  $('muTabs').onclick=e=>{ const b=e.target.closest('[data-mlist]'); if(!b) return;
    if(b.dataset.mlist==='+'){ $('muNew').hidden=false; $('muName').value=''; $('muName').focus(); return; }
    $('muNew').hidden=true; M.choose(b.dataset.mlist); paint(); };
  $('muNew').onsubmit=e=>{ e.preventDefault(); const n=$('muName').value.trim(); if(!n) return; $('muName').blur(); $('muNew').hidden=true; M.newList(n); paint(); };
  $('muDrop').onclick=async()=>{ const st=M.state(), x=st.lists.find(y=>y.id===st.at); if(!x) return;
    if(!(await ask({title:'Delete this playlist?',text:x.name+'\nThe songs in it are deleted from this phone.',ok:'DELETE',danger:true}))) return;
    await M.deleteList(); paint(); };
  $('muAdd').onclick=()=>$('musicFile').click();
  $('musicFile').onchange=async e=>{
    const files=[...e.target.files]; e.target.value=''; if(!files.length) return;
    toast('Adding '+files.length+' song'+(files.length===1?'':'s')+'…');
    const r=await M.add(files); paint();
    toast(r.added+' added'+(r.skipped?' · '+r.skipped+' skipped (audio files under 30 MB only)':'')+(r.failed?' · '+r.failed+' could not be saved (is the phone storage full?)':''));
  };
  $('muDelAll').onclick=async()=>{
    const n=M.state().phoneCount; if(!n) return;
    if(!(await ask({title:'Delete all '+n+' songs?',text:'Every song in this playlist is deleted from this phone. They are not in the backup, so they cannot be restored from it.',ok:'DELETE ALL',danger:true}))) return;
    await M.removeAll(); paint(); toast('All songs deleted');
  };
  $('muList').onclick=async e=>{
    if(e.target.closest('[data-msaveall]')){ toast('Saving for offline…'); const n=await M.saveAll(); toast(n+' saved for offline'); return; }
    const sv=e.target.closest('[data-msave]'); if(sv){ if(!(await M.save(sv.dataset.msave))) toast('Could not save (no internet?)'); return; }
    const find=id=>M.state().list.find(x=>x.id===id);
    const pk=e.target.closest('[data-mpick]'); if(pk){ M.pick(pk.dataset.mpick); close(); return; }
    const us=e.target.closest('[data-munsave]'); if(us){ const s=find(us.dataset.munsave); if(!s) return;
      if(!(await ask({title:'Delete from this phone?',text:s.name+'\nIt stays in the list but is skipped. Tap ⬇ to get it back.',ok:'DELETE',danger:true}))) return;
      await M.unsave(s.id); paint(); return; }
    const b=e.target.closest('[data-mdel]'); if(!b) return; const s=find(b.dataset.mdel); if(!s) return;
    if(!(await ask({title:'Delete this song?',text:s.name+'\nIt is deleted from this phone only.',ok:'DELETE',danger:true}))) return;
    await M.remove(s.id); paint();
  };
  M.on(()=>{ news(); if(!sheet.hidden) paint(); });
  news();
  return {paint,open,close};
}
