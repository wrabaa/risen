// RISEN Profile: the round profile button on every tab page, and the PERSONAL INFO half of the profile page
// (name, profile photo, height, weight, body measurements). The SETTINGS half lives in app.js and index.html, as before.
// Data: store `body` (db.js): one row per dated value  {id, kind, label?, value, date, at}.
//   A new value is saved with today's date. Changing a value that was already saved TODAY corrects that entry (no extra history);
//   a value from an earlier day stays as it was and a new entry is added. The profile photo is in `photos` under the key 'profile'.
// The page itself is #settings (kept under that id: swipe back, update waiting and the sheets all know it).
const Profile = (() => {
  const MEASURES = [['neck', 'Neck'], ['shoulders', 'Shoulders'], ['wrist', 'Wrist'], ['chest', 'Chest'], ['waist', 'Waist'], ['hips', 'Hips'], ['armL', 'Arm · left'], ['armR', 'Arm · right'],
    ['foreL', 'Forearm · left'], ['foreR', 'Forearm · right'], ['thighL', 'Thigh · left'], ['thighR', 'Thigh · right'], ['calfL', 'Calf · left'], ['calfR', 'Calf · right']];
  const BODY = [['height', 'Height', 'cm'], ['weight', 'Weight', 'kg']];
  const PERSON = '<svg class="icon" viewBox="0 0 24 24"><circle cx="12" cy="8.5" r="3.6"/><path d="M4.8 20v-.6a7.2 7.2 0 0 1 14.4 0v.6"/></svg>';
  const today = () => dayKey(new Date());
  const unitOf = k => k === 'weight' ? 'kg' : 'cm';
  const fmtVal = v => String(Math.round(v * 10) / 10);
  const fmtDate = d => new Date(d + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

  // ---------- entries ----------
  const entries = kind => S.body.filter(r => r.kind === kind).sort((a, b) => (b.date + b.at).localeCompare(a.date + a.at));   // newest first
  const labelOf = kind => { const s = MEASURES.concat(BODY).find(m => m[0] === kind); if (s) return s[1]; const r = S.body.find(x => x.kind === kind); return r ? (r.label || 'Measurement') : 'Measurement'; };
  const customKinds = () => { const seen = new Map(); for (const r of S.body) if (r.kind.startsWith('c-') && (!seen.has(r.kind) || r.at < seen.get(r.kind))) seen.set(r.kind, r.at);
    return [...seen.entries()].sort((a, b) => a[1].localeCompare(b[1])).map(e => e[0]); };
  const parse = txt => { const v = Number(String(txt).replace(',', '.').trim()); return txt.trim() !== '' && isFinite(v) && v > 0 && v <= 1000 ? Math.round(v * 10) / 10 : null; };

  // Save what was typed for one value. Returns true when something was written.
  async function setValue(kind, txt, label) {
    const list = entries(kind), last = list[0], v = parse(txt);
    if (txt.trim() === '') {                                        // cleared: only today's own entry can be taken back
      if (last && last.date === today()) { await RisenDB.deleteBody(last.id); S.body = S.body.filter(r => r.id !== last.id); return true; }
      return false;
    }
    if (v == null) return false;                                    // not a usable number: nothing is saved
    if (last && last.date === today()) {
      if (last.value === v) return false;
      const row = { ...last, value: v, at: new Date().toISOString() }; await RisenDB.saveBody(row); S.body = S.body.map(r => r.id === row.id ? row : r); return true;
    }
    if (last && last.value === v) return false;                     // same as the latest value: no new entry
    const row = { id: RisenDB.uid(), kind, value: v, date: today(), at: new Date().toISOString() };
    if (kind.startsWith('c-')) row.label = label || labelOf(kind);
    await RisenDB.saveBody(row); S.body.push(row); return true;
  }

  // ---------- the round button (on every tab page) ----------
  let avUrl = null, avSig = null;      // avSig: which photo / letter the button shows now, so an unchanged one is never rebuilt (no flicker)
  async function avatars() {
    let url = null, ph = null;
    try { ph = await RisenDB.getPhoto('profile'); } catch (e) {}
    const name = (S.settings.name || '').trim(), letter = name ? [...name][0].toUpperCase() : '';
    const sig = (ph && ph.blob ? 'p' + (ph.updated || '') + ':' + ph.blob.size : 'n') + '|' + letter;
    if (sig === avSig && [...document.querySelectorAll('.profbtn')].every(b => b.firstChild)) return;
    avSig = sig;
    if (ph && ph.blob) { const u = URL.createObjectURL(ph.blob); if (avUrl) URL.revokeObjectURL(avUrl); avUrl = u; url = u; }
    if (!url && avUrl) { URL.revokeObjectURL(avUrl); avUrl = null; }
    for (const b of document.querySelectorAll('.profbtn')) {
      b.innerHTML = url ? `<img alt="" src="${url}">` : letter ? `<span class="pfl">${esc(letter)}</span>` : PERSON;
      b.classList.toggle('photo', !!url);
    }
  }

  // ---------- PERSONAL INFO ----------
  const rowHtml = (kind, label, unit) => {
    const [cur, prev] = entries(kind);
    return `<div class="row meas" data-kind="${esc(kind)}"><button type="button" class="mlabel" data-hist="${esc(kind)}" aria-label="${esc(label)} history">${esc(label)}${ICONS.chev}</button>
      <span class="mprev">${prev ? 'prev ' + fmtVal(prev.value) : ''}</span>
      <input type="text" inputmode="decimal" autocomplete="off" data-meas="${esc(kind)}" aria-label="${esc(label)} (${unit})" placeholder="–" value="${cur ? fmtVal(cur.value) : ''}"><span class="unit">${unit}</span></div>`;
  };
  // BODY SCREEN: the green figure with one card per measurement around it. Drawn 390 wide, then scaled to the phone.
  // [kind, words on the card, side, top]
  const CARDS = [['neck', 'Neck', 'l', 188], ['armR', 'R arm', 'l', 254], ['waist', 'Waist', 'l', 320], ['foreR', 'R forearm', 'l', 386], ['wrist', 'Wrist', 'l', 452], ['thighR', 'R thigh', 'l', 518], ['calfR', 'R calf', 'l', 584],
    ['shoulders', 'Shoulders', 'r', 188], ['chest', 'Chest', 'r', 254], ['armL', 'L arm', 'r', 320], ['foreL', 'L forearm', 'r', 386], ['hips', 'Hips', 'r', 452], ['thighL', 'L thigh', 'r', 518], ['calfL', 'L calf', 'r', 584],
    ['weight', 'Weight', 'wl', 88], ['height', 'Height', 'wr', 88]];
  const LINES = '<path d="M88 138H104L184 209"/><path d="M88 204H104L146 277"/><path d="M88 270H104L171 312"/><path d="M88 336H104L131 357"/><path d="M88 402H104L122 370"/><path d="M88 468H104L162 427"/><path d="M88 534H104L165 516"/><path d="M302 138H286L239 223"/><path d="M302 204H286L222 242"/><path d="M302 270H286L253 286"/><path d="M302 336H286L264 344"/><path d="M302 402H286L221 362"/><path d="M302 468H286L216 427"/><path d="M302 534H286L233 516"/><g class="dots"><circle cx="184" cy="209" r="2.5"/><circle cx="146" cy="277" r="2.5"/><circle cx="171" cy="312" r="2.5"/><circle cx="131" cy="357" r="2.5"/><circle cx="122" cy="370" r="2.5"/><circle cx="162" cy="427" r="2.5"/><circle cx="165" cy="516" r="2.5"/><circle cx="239" cy="223" r="2.5"/><circle cx="222" cy="242" r="2.5"/><circle cx="253" cy="286" r="2.5"/><circle cx="264" cy="344" r="2.5"/><circle cx="221" cy="362" r="2.5"/><circle cx="216" cy="427" r="2.5"/><circle cx="233" cy="516" r="2.5"/></g>';
  // the line under a number: the change since the value before; a tap on it opens the history
  function deltaHtml(kind) {
    const [cur, prev] = entries(kind), unit = unitOf(kind);
    if (!cur) return `<span>${unit}</span>`;
    const d = prev ? Math.round((cur.value - prev.value) * 10) / 10 : 0;
    const txt = d ? (d > 0 ? '▲ ' : '▼ ') + fmtVal(Math.abs(d)) + ' ' + unit : unit;
    return `<button type="button" data-hist="${esc(kind)}" aria-label="${esc(labelOf(kind))} history">${txt}</button>`;
  }
  const cardHtml = ([kind, label, side, top]) => {
    const [cur] = entries(kind);
    return `<label class="bm-card bm-${side}" style="top:${top}px" data-kind="${kind}"><span class="bm-name">${label}</span>
      <input type="text" inputmode="decimal" autocomplete="off" enterkeyhint="done" data-meas="${kind}" aria-label="${esc(labelOf(kind))} (${unitOf(kind)})" placeholder="–" value="${cur ? fmtVal(cur.value) : ''}">
      <span class="bm-delta">${deltaHtml(kind)}</span></label>`;
  };
  function fit() {
    const box = $('bodyMap'); if (!box || $('infoPane').hidden) return;
    const page = $('settings'), cs = getComputedStyle(page), w = page.clientWidth;
    box.style.marginLeft = '-' + cs.paddingLeft; box.style.width = w + 'px';
    const stage = box.firstElementChild, k = Math.min(1.1, w / 390);
    stage.style.transform = `translateX(${(w - 390 * k) / 2}px) scale(${k})`;
    box.style.height = Math.round(724 * k) + 'px';
  }
  addEventListener('resize', fit);
  function render() {
    const custom = customKinds();                                   // measurements added by hand before stay listed under the figure
    $('infoBody').innerHTML = `
      <div id="bodyMap" class="bodymap"><div class="bm-stage">
        <img class="bm-man" src="assets/app/body-man.webp" alt="">
        <svg class="bm-lines" viewBox="0 0 390 699" aria-hidden="true">${LINES}</svg>
        <div class="bm-you"><div id="profPhoto"></div><input id="setName" type="text" maxlength="20" placeholder="Your name" aria-label="Your name" autocapitalize="words" enterkeyhint="done" value="${esc(S.settings.name || '')}"></div>
        ${CARDS.map(cardHtml).join('')}
      </div></div>
      ${custom.length ? `<div class="group-label">My measurements</div><div class="group">${custom.map(k => rowHtml(k, labelOf(k), 'cm')).join('')}</div>` : ''}`;
    PhotoSlot.mount($('profPhoto'), 'profile', { editable: true, crop: true, onChange: avatars });
    fit();
  }
  function showPane(which) {
    const info = which === 'info';
    $('setPane').hidden = info; $('infoPane').hidden = !info;
    document.querySelectorAll('#settings [data-seg]').forEach(b => b.setAttribute('aria-selected', String((b.dataset.seg === 'info') === info)));
    const p = $('settings'); p.scrollTop = 0;
    p.classList.toggle('oninfo', info); p.classList.remove('kb');
    if (info) render();
  }

  // The latest value changes: the line under it follows, without redrawing the card (the keyboard stays up).
  function refreshPrev(kind) {
    const row = document.querySelector(`#infoBody [data-kind="${CSS.escape(kind)}"]`); if (!row) return;
    const d = row.querySelector('.bm-delta'); if (d) { d.innerHTML = deltaHtml(kind); return; }
    const prev = entries(kind)[1]; row.querySelector('.mprev').textContent = prev ? 'prev ' + fmtVal(prev.value) : '';
  }
  const pending = new Map();
  function schedule(input) {
    const kind = input.dataset.meas; clearTimeout(pending.get(kind));
    pending.set(kind, setTimeout(() => commit(input), 450));
  }
  async function commit(input) {
    const kind = input.dataset.meas; clearTimeout(pending.get(kind)); pending.delete(kind);
    const label = kind.startsWith('c-') ? labelOf(kind) : null;
    try { if (await setValue(kind, input.value, label)) { refreshPrev(kind); savedFlash('setSaved'); } } catch (e) { toast('Could not save: ' + e.message); }
  }
  function flush() {                                                // before the page closes: nothing typed is lost
    const ps = []; for (const [kind] of [...pending]) { const i = document.querySelector(`#infoBody [data-meas="${CSS.escape(kind)}"]`); if (i) ps.push(commit(i)); else pending.delete(kind); }
    return Promise.all(ps);
  }

  // ---------- history sheet ----------
  let histKind = null;
  function openHistory(kind) {
    histKind = kind; const list = entries(kind), unit = unitOf(kind);
    $('histTitle').textContent = labelOf(kind);
    $('histList').innerHTML = list.length ? list.map(r => `<div class="hrow"><span>${esc(fmtDate(r.date))}</span><b>${fmtVal(r.value)} <small>${unit}</small></b>
      <button type="button" class="hdel" data-del="${esc(r.id)}" aria-label="Delete this entry">${ICONS.trash}</button></div>`).join('') : '<p class="note" style="margin:0">Nothing saved yet.</p>';
    $('histDelAll').hidden = !kind.startsWith('c-');
    $('histSheet').hidden = false;
  }
  $('histDone').onclick = () => { $('histSheet').hidden = true; histKind = null; };
  $('histList').onclick = async e => {
    const b = e.target.closest('[data-del]'); if (!b) return;
    if (!(await ask({ title: 'Delete this entry?', ok: 'DELETE', danger: true }))) return;
    await RisenDB.deleteBody(b.dataset.del); S.body = S.body.filter(r => r.id !== b.dataset.del);
    const k = histKind; openHistory(k); render(); savedFlash('setSaved');
  };
  $('histDelAll').onclick = async () => {
    const k = histKind; if (!k) return;
    if (!(await ask({ title: 'Delete "' + labelOf(k) + '"?', text: 'Its whole history is deleted too.', ok: 'DELETE', danger: true }))) return;
    await RisenDB.deleteBody(S.body.filter(r => r.kind === k).map(r => r.id)); S.body = S.body.filter(r => r.kind !== k);
    $('histSheet').hidden = true; histKind = null; render(); savedFlash('setSaved');
  };

  // ---------- events on the page ----------
  $('infoBody').addEventListener('input', e => {
    if (e.target.matches('[data-meas]')) return schedule(e.target);
    if (e.target.id === 'setName') {
      S.settings.name = e.target.value.trim();
      RisenDB.setSetting('name', S.settings.name).then(() => { savedFlash('setSaved'); avatars(); });
    }
  });
  // the iPhone keyboard covers the lower half: the page gets room under it and the card being typed in comes up to the middle
  $('infoBody').addEventListener('focusin', e => {
    if (!e.target.matches('input[inputmode]')) return;
    e.target.select(); $('settings').classList.add('kb');
    setTimeout(() => { if (document.activeElement === e.target) e.target.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 300);
  });
  $('infoBody').addEventListener('focusout', () => setTimeout(() => { if (!document.activeElement || !document.activeElement.matches('#infoBody input')) $('settings').classList.remove('kb'); }, 150));
  $('infoBody').addEventListener('focusout', e => { if (e.target.matches('[data-meas]')) commit(e.target); });
  $('infoBody').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input')) e.target.blur(); });
  $('infoBody').addEventListener('click', e => {
    const h = e.target.closest('[data-hist]'); if (h) return openHistory(h.dataset.hist);
  });
  document.querySelectorAll('#settings [data-seg]').forEach(b => b.onclick = () => showPane(b.dataset.seg));
  // the round button: every tab page has one
  document.addEventListener('click', e => { if (e.target.closest('.profbtn')) openSettings(); });

  // Like every other editor: what is typed is saved when the app goes to the background or closes, not only on "<"
  addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });

  return { avatars, showPane, flush };
})();
