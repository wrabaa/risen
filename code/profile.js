// RISEN Profile: the round profile button on every tab page, and the PERSONAL INFO half of the profile page
// (name, profile photo, height, weight, body measurements). The SETTINGS half lives in app.js and index.html, as before.
// Data: store `body` (db.js): one row per dated value  {id, kind, label?, value, date, at}.
//   A new value is saved with today's date. Changing a value that was already saved TODAY corrects that entry (no extra history);
//   a value from an earlier day stays as it was and a new entry is added. The profile photo is in `photos` under the key 'profile'.
// The page itself is #settings (kept under that id: swipe back, update waiting and the sheets all know it).
const Profile = (() => {
  const MEASURES = [['neck', 'Neck'], ['shoulders', 'Shoulders'], ['wrist', 'Wrist'], ['chest', 'Chest'], ['waist', 'Waist'], ['hips', 'Hips'], ['armL', 'Arm · left'], ['armR', 'Arm · right'],
    ['foreL', 'Forearm · left'], ['foreR', 'Forearm · right'], ['thighL', 'Thigh · left'], ['thighR', 'Thigh · right'], ['calfL', 'Calf · left'], ['calfR', 'Calf · right']];
  const BODY = [['age', 'Age', 'years'], ['height', 'Height', 'cm'], ['weight', 'Weight', 'kg']];
  const PERSON = '<svg class="icon" viewBox="0 0 24 24"><circle cx="12" cy="8.5" r="3.6"/><path d="M4.8 20v-.6a7.2 7.2 0 0 1 14.4 0v.6"/></svg>';
  const today = () => dayKey(new Date());
  const unitOf = k => k === 'weight' ? 'kg' : k === 'age' ? 'years' : 'cm';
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
      <input type="text" inputmode="decimal" autocomplete="off" data-meas="${esc(kind)}" aria-label="${esc(label)} (${unit})" placeholder=" " value="${cur ? fmtVal(cur.value) : ''}"><span class="unit">${unit}</span></div>`;
  };
  // BODY SCREEN: the green figure with one card per measurement around it. Drawn 390 wide, then scaled to the phone.
  // [kind, words on the card, side, top]
  const CARDS = [['neck', 'Neck', 'l'], ['armR', 'R arm', 'l'], ['waist', 'Waist', 'l'], ['foreR', 'R forearm', 'l'], ['wrist', 'Wrist', 'l'], ['thighR', 'R thigh', 'l'], ['calfR', 'R calf', 'l']]
    .map((c, i) => [...c, i])
    .concat([['shoulders', 'Shoulders', 'r'], ['chest', 'Chest', 'r'], ['armL', 'L arm', 'r'], ['foreL', 'L forearm', 'r'], ['hips', 'Hips', 'r'], ['thighL', 'L thigh', 'r'], ['calfL', 'L calf', 'r']].map((c, i) => [...c, i]))
    .concat([['age', 'Age', 'a'], ['weight', 'Weight', 'w'], ['height', 'Height', 'h']]);
  // where each line ends on the body
  const DOTS = { m: {}, f: {} };
  const BODY_DOTS = { neck: [455, 254], shoulders: [601, 325], chest: [508, 368], armR: [340, 470], armL: [608, 470], waist: [398, 535], foreR: [300, 628], foreL: [650, 628],
    wrist: [270, 702], hips: [572, 657], thighR: [390, 790], thighL: [546, 790], calfR: [377, 1055], calfL: [588, 1055] };       // pixels of the pictures (941 wide)
  Object.assign(DOTS.m, BODY_DOTS); Object.assign(DOTS.f, BODY_DOTS);           // same place on the man and the woman (Siza)
  // the drawing is 390 wide and as tall as the phone leaves (H): the figure and the card rows stretch to fill it
  let G = {};
  function geo(H) { const k = Math.min(0.4, (H - 212) / 1397); G = { H, k, T: 207 - 83 * k, L: 195 - 470.5 * k, W: 941 * k, step: (H - 322) / 6 }; }
  geo(720);
  const at = (which, kind) => { const [x, y] = DOTS[which][kind]; return [Math.round(G.L + x * G.k), Math.round(G.T + y * G.k)]; };
  const rowTop = row => Math.round(208 + row * G.step);
  const sex = () => S.settings.sex === 'f' ? 'f' : 'm';
  const linesHtml = which => CARDS.filter(c => DOTS[which][c[0]]).map(([k, , side, row]) => {
    const [x, y] = at(which, k), top = rowTop(row);
    return `<path data-k="${k}" d="M${side === 'l' ? 88 : 302} ${top + 26}H${side === 'l' ? 104 : 286}L${x} ${y}"/>`;
  }).join('');
  // the white dots on the body: tap one, type the number. A card and its line show only for a part that has a number (or is being typed)
  const dotsHtml = which => CARDS.filter(c => DOTS[which][c[0]]).map(([k]) => {
    const [x, y] = at(which, k);
    return `<button type="button" class="bm-dot" style="left:${x}px;top:${y}px" data-dot="${k}" aria-label="Add ${esc(labelOf(k))}"><i></i></button>`;
  }).join('');
  function paint() {
    document.querySelectorAll('#bodyMap .bm-dot').forEach(d => {
      const k = d.dataset.dot, has = !!entries(k).length, input = document.querySelector(`#infoBody [data-meas="${k}"]`);
      d.classList.toggle('filled', has);
      const line = document.querySelector(`#bodyMap path[data-k="${k}"]`); if (line) line.classList.toggle('on', has || document.activeElement === input);
    });
  }
  const pic = which => `assets/app/body-${which === 'f' ? 'woman' : 'man'}.webp`;
  let scanning = false;
  // MALE / FEMALE: a lime line climbs from the platform; the old figure goes and the new one is built behind it
  async function setSex(which) {
    if (which === sex() || scanning) return;
    scanning = true; S.settings.sex = which;
    RisenDB.setSetting('sex', which).then(() => savedFlash('setSaved'));
    document.querySelectorAll('#infoBody [data-sex]').forEach(b => b.setAttribute('aria-pressed', b.dataset.sex === which));
    const stage = document.querySelector('#bodyMap .bm-stage'), old = stage.querySelector('.bm-man'), lines = stage.querySelector('.bm-lines');
    const img = old.cloneNode(); img.src = pic(which);
    try { await img.decode(); } catch (e) {}
    old.after(img);
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches, opt = { duration: still ? 500 : 1300, easing: 'ease-in-out', fill: 'both' };
    const fade = lines.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' });
    let beam = null, anims;
    if (still) anims = [img.animate([{ opacity: 0 }, { opacity: 1 }], opt), old.animate([{ opacity: 1 }, { opacity: 0 }], opt)];
    else {
      beam = document.createElement('div'); beam.className = 'bm-scan'; Object.assign(beam.style, { top: G.T + 'px', left: G.L + G.W * .12 + 'px', width: G.W * .76 + 'px' }); old.parentNode.insertBefore(beam, lines);
      anims = [img.animate([{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)' }], opt),
        old.animate([{ clipPath: 'inset(0 0 0% 0)' }, { clipPath: 'inset(0 0 100% 0)' }], opt),
        beam.animate([{ transform: `translateY(${G.W * 604 / 340}px)`, opacity: 0 }, { opacity: 1, offset: .08 }, { opacity: 1, offset: .92 }, { transform: 'translateY(0px)', opacity: 0 }], opt)];
    }
    await Promise.all(anims.map(a => a.finished.catch(() => {})));
    old.remove(); if (beam) beam.remove(); anims[0].cancel();
    lines.innerHTML = linesHtml(which); fade.cancel();
    stage.querySelectorAll('.bm-dot').forEach(d => d.remove()); stage.insertAdjacentHTML('beforeend', dotsHtml(which)); paint();
    lines.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350 });
    scanning = false;
  }
  // the line under a number: the change since the value before; a tap on it opens the history
  function deltaHtml(kind) {
    const [cur, prev] = entries(kind), unit = unitOf(kind);
    if (!cur) return ['age', 'weight', 'height'].includes(kind) ? `<span>${unit}</span>` : '';
    const d = prev ? Math.round((cur.value - prev.value) * 10) / 10 : 0;
    const top = ['age', 'weight', 'height'].includes(kind);
    const txt = d ? (d > 0 ? '▲ ' : '▼ ') + fmtVal(Math.abs(d)) + (top ? ' ' + unit : '') : (top ? unit : '');
    return `<button type="button" data-hist="${esc(kind)}" aria-label="${esc(labelOf(kind))} history">${txt}</button>`;
  }
  const cardHtml = ([kind, label, side, row]) => {
    const [cur] = entries(kind);
    return `<label class="bm-card bm-${side}" ${row == null ? '' : `style="top:${rowTop(row)}px"`} data-kind="${kind}"><span class="bm-name">${label}</span>
      <input type="text" inputmode="decimal" autocomplete="off" enterkeyhint="done" data-meas="${kind}" aria-label="${esc(labelOf(kind))} (${unitOf(kind)})" placeholder=" " value="${cur ? fmtVal(cur.value) : ''}">
      <span class="bm-delta">${deltaHtml(kind)}</span></label>`;
  };
  // the whole screen on one page, filled to the bottom: full width, and as tall as what is left under the header
  function fit() {
    const box = $('bodyMap'); if (!box || $('infoPane').hidden) return;
    const page = $('settings'); if (page.classList.contains('kb')) return;        // the keyboard is up: keep the size
    const cs = getComputedStyle(page), w = page.clientWidth;
    box.style.marginLeft = '-' + cs.paddingLeft; box.style.width = w + 'px';
    const top = box.getBoundingClientRect().top - page.getBoundingClientRect().top + page.scrollTop;
    const room = page.clientHeight - top;
    const stage = box.firstElementChild, k = Math.min(1.1, w / 390, room / 660);    // 660 = the shortest it can be drawn
    geo(room / k);
    stage.style.height = G.H + 'px';
    stage.style.transform = `translateX(${(w - 390 * k) / 2}px) scale(${k})`;
    box.style.height = Math.floor(room) + 'px';
    place(stage);
  }
  function place(stage) {
    const which = sex();
    stage.querySelectorAll('.bm-man').forEach(img => Object.assign(img.style, { left: G.L + 'px', top: G.T + 'px', width: G.W + 'px', height: G.W * 604 / 340 + 'px' }));
    const svg = stage.querySelector('.bm-lines'); svg.setAttribute('viewBox', `0 0 390 ${G.H}`); svg.style.height = G.H + 'px'; svg.innerHTML = linesHtml(which);
    CARDS.forEach(([kind, , , row]) => { if (row != null) stage.querySelector(`.bm-card[data-kind="${kind}"]`).style.top = rowTop(row) + 'px'; });
    stage.querySelectorAll('.bm-dot').forEach(d => { const [x, y] = at(which, d.dataset.dot); d.style.left = x + 'px'; d.style.top = y + 'px'; });
  }
  addEventListener('resize', fit);
  function render() {
    const custom = customKinds();                                   // measurements added by hand before stay listed under the figure
    $('infoBody').innerHTML = `
      <div id="bodyMap" class="bodymap"><div class="bm-stage">
        <img class="bm-man" src="${pic(sex())}" alt="">
        <svg class="bm-lines" viewBox="0 0 390 695" aria-hidden="true">${linesHtml(sex())}</svg>
        <div class="bm-sex" role="group" aria-label="Figure"><button type="button" data-sex="m" aria-pressed="${sex() === 'm'}">Male</button><button type="button" data-sex="f" aria-pressed="${sex() === 'f'}">Female</button></div>
        <div class="bm-you"><div id="profPhoto"></div><span class="bm-hi">Name</span><input id="setName" type="text" maxlength="20" placeholder="Your name" aria-label="Your name" autocapitalize="words" enterkeyhint="done" value="${esc(S.settings.name || '')}"></div>
        ${CARDS.map(cardHtml).join('')}
        ${dotsHtml(sex())}
      </div></div>
      ${custom.length ? `<div class="group-label">My measurements</div><div class="group">${custom.map(k => rowHtml(k, labelOf(k), 'cm')).join('')}</div>` : ''}`;
    PhotoSlot.mount($('profPhoto'), 'profile', { editable: true, crop: true, onChange: avatars });
    fit(); paint();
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
    const d = row.querySelector('.bm-delta'); if (d) { d.innerHTML = deltaHtml(kind); paint(); return; }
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
    paint();
    if (!e.target.matches('input[inputmode]')) return;
    e.target.select(); $('settings').classList.add('kb');
    setTimeout(() => { if (document.activeElement === e.target) e.target.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 300);
  });
  $('infoBody').addEventListener('focusout', () => setTimeout(() => { paint(); if (!document.activeElement || !document.activeElement.matches('#infoBody input')) $('settings').classList.remove('kb'); }, 150));
  $('infoBody').addEventListener('focusout', e => { if (e.target.matches('[data-meas]')) commit(e.target); });
  $('infoBody').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input')) e.target.blur(); });
  $('infoBody').addEventListener('click', e => {
    const sx = e.target.closest('[data-sex]'); if (sx) return setSex(sx.dataset.sex);
    const dot = e.target.closest('[data-dot]'); if (dot) return document.querySelector(`#infoBody [data-meas="${dot.dataset.dot}"]`).focus({ preventScroll: true });   // straight in the tap, or the iPhone keeps the keyboard shut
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
