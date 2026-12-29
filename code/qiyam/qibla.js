// QIBLA card (.12). Direction to the Kaaba (21.4225, 39.8262) from the Prayer place (prayerPlace(): Baabda or GPS), great-circle bearing, no internet.
// START COMPASS asks iPhone for motion & orientation permission (must be a tap), then the dial turns with the phone (webkitCompassHeading on iPhone,
// deviceorientationabsolute elsewhere). Facing within ±5° = the dial glows "Facing the Qibla". The compass stops when the app is hidden. Nothing is saved.
const Qibla = (() => {
  const KA = { lat: 21.4225, lon: 39.8262 }, rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
  function bearing(p) {
    const f1 = rad(p.lat), f2 = rad(KA.lat), dl = rad(KA.lon - p.lon);
    return (deg(Math.atan2(Math.sin(dl) * Math.cos(f2), Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(dl))) + 360) % 360;
  }
  function km(p) {
    const f1 = rad(p.lat), f2 = rad(KA.lat), a = Math.sin((f2 - f1) / 2) ** 2 + Math.cos(f1) * Math.cos(f2) * Math.sin(rad(KA.lon - p.lon) / 2) ** 2;
    return Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  }
  let heading = null, on = false, raf = 0;
  const T = t => typeof L === 'function' ? L(t) : t;
  function dialSvg(b) {
    let ticks = '';
    for (let i = 0; i < 72; i++) { const a = i * 5, big = a % 30 === 0;
      ticks += `<line x1="100" y1="${big ? 14 : 18}" x2="100" y2="24" transform="rotate(${a} 100 100)" class="${big ? 'qbt big' : 'qbt'}"/>`; }
    const lbl = [['N', 0], ['E', 90], ['S', 180], ['W', 270]].map(([t, a]) => `<text x="100" y="40" transform="rotate(${a} 100 100)" class="qbl${t === 'N' ? ' n' : ''}">${t}</text>`).join('');
    return `<svg viewBox="0 0 200 200" class="qbdial" id="qbDial" aria-hidden="true">
      <circle cx="100" cy="100" r="92" class="qbring"/>${ticks}${lbl}
      <g transform="rotate(${b.toFixed(1)} 100 100)"><line x1="100" y1="100" x2="100" y2="46" class="qbray"/>
        <g transform="translate(100 52)"><rect x="-9" y="-9" width="18" height="18" rx="2" class="qbkaaba"/><rect x="-9" y="-4" width="18" height="3" class="qbband"/></g></g>
      <circle cx="100" cy="100" r="5" class="qbhub"/></svg>`;
  }
  function tileHtml() {
    const p = prayerPlace(), b = bearing(p), d = km(p);
    return `<div class="qb"><div class="qbwrap"><div class="qbrot" id="qbRot">${dialSvg(b)}</div><div class="qbneedle" aria-hidden="true"></div></div>
      <div class="qbtx"><span class="qbdeg"><b>${Math.round(b)}°</b></span><span class="qbline">${T('from North')}</span>
        <span class="qbline">${d.toLocaleString('en-US')} ${T('km to Makkah')}</span>
        <span class="qbstate" id="qbState">${on ? '' : ''}</span>
        ${on ? '' : `<button type="button" class="qbgo" data-qibla="start">${T('START COMPASS')}</button>`}</div></div>`;
  }
  const peek = () => `${Math.round(bearing(prayerPlace()))}° · ${T('Qibla')}`;
  function paint() {
    raf = 0; const rot = document.getElementById('qbRot'), st = document.getElementById('qbState'); if (!rot) return;
    if (heading == null) { if (st) st.textContent = T('Hold the phone flat'); return; }
    rot.style.transform = `rotate(${(-heading).toFixed(1)}deg)`;
    const b = bearing(prayerPlace()), diff = ((b - heading + 540) % 360) - 180, ok = Math.abs(diff) <= 5;
    rot.closest('.qb').classList.toggle('ok', ok);
    if (st) st.textContent = ok ? T('Facing the Qibla ✓') : (diff > 0 ? T('Turn right') : T('Turn left')) + ' ' + Math.round(Math.abs(diff)) + '°';
  }
  function onOri(e) {
    let h = null;
    if (typeof e.webkitCompassHeading === 'number') h = e.webkitCompassHeading;
    else if (e.absolute && typeof e.alpha === 'number') h = (360 - e.alpha) % 360;
    if (h == null) return;
    if (screen.orientation && typeof screen.orientation.angle === 'number') h = (h + screen.orientation.angle) % 360;
    heading = h; if (!raf) raf = requestAnimationFrame(paint);
  }
  function listen(yes) {
    const ev = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
    window[yes ? 'addEventListener' : 'removeEventListener'](ev, onOri, true);
  }
  async function start() {
    if (!('DeviceOrientationEvent' in window)) return toast(T('This phone has no compass'));
    try {
      if (typeof DeviceOrientationEvent.requestPermission === 'function') {
        const r = await DeviceOrientationEvent.requestPermission(); if (r !== 'granted') return toast(T('Compass permission was not given'));
      }
    } catch (_) { return toast(T('Compass permission was not given')); }
    on = true; heading = null; listen(true);
    if (typeof renderHome === 'function') renderHome();
    setTimeout(() => { if (on && heading == null) { const st = document.getElementById('qbState'); if (st) st.textContent = T('No compass reading on this device'); } }, 3000);
  }
  function stop() { if (!on) return; on = false; listen(false); heading = null; }
  document.addEventListener('visibilitychange', () => { if (document.hidden && on) { stop(); if (typeof renderHome === 'function') renderHome(); } });
  function click(b) { if (b.dataset.qibla === 'start') start(); }
  function after() { if (on) paint(); }                       // the card was redrawn: put the dial back where the phone points
  return { tileHtml, peek, click, after, bearing };
})();
