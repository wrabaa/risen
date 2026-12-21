// RISEN exercise photo slot: one photo per exercise, linked to the exercise ID.
//   PhotoSlot.mount(element, exerciseId, {editable})
//   editable:true  (Plan)  -> "+ Add photo", tap photo = full screen, trash = delete (asks first)
//   editable:false (Today) -> photo only (nothing shown if there is none), tap = full screen
//   video:true     (exercises only) -> a short video clip (MP4 / MOV, up to 8 MB) may be chosen instead of a photo; it plays silent and looping
const PhotoSlot = (() => {
  const MAX = 1000, QUALITY = 0.85;
  const urls = new Map(); // exerciseId -> object URL, freed when replaced

  // Resize to max 1000px on the longest side and save as JPEG
  function resize(file) {
    return new Promise((res, rej) => {
      const src = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        const k = Math.min(1, MAX / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k);
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(src);
        c.toBlob(b => b ? res({ blob: b, width: w, height: h }) : rej(new Error('Could not read that photo')), 'image/jpeg', QUALITY);
      };
      img.onerror = () => { URL.revokeObjectURL(src); rej(new Error('Could not read that photo')); };
      img.src = src;
    });
  }

  // What gets stored. An animated picture (GIF, WebP) is kept EXACTLY as the file is (no canvas, no re-encode: that would flatten it to its first frame), with its real
  // width and height read from the image; up to 5 MB. Everything else is resized to a JPEG as before.
  const KEEP = ['image/gif', 'image/webp'], MAX_ANIMATED = 5 * 1024 * 1024;
  const TOO_BIG = 'That file is too big — keep it under 5 MB';
  function naturalSize(file) {
    return new Promise((res, rej) => {
      const src = URL.createObjectURL(file), img = new Image();
      img.onload = () => { URL.revokeObjectURL(src); res({ width: img.naturalWidth, height: img.naturalHeight }); };
      img.onerror = () => { URL.revokeObjectURL(src); rej(new Error('Could not read that photo')); };
      img.src = src;
    });
  }
  async function prepare(file, { video = false, anySize = false } = {}) {          // anySize (`2026-12-08.5`): his own custom items take a video of any size
    if (isVideo(file.type)) {
      if (!video) throw new Error('A video only works on an exercise');
      if (!anySize && file.size > MAX_VIDEO) throw new Error(VIDEO_TOO_BIG);
      const { width, height } = await videoSize(file);
      return { blob: file, width, height };
    }
    if (KEEP.includes(file.type)) {
      if (file.size > MAX_ANIMATED) throw new Error(TOO_BIG);
      const { width, height } = await naturalSize(file);
      return { blob: file, width, height };
    }
    return resize(file);
  }
  // A short video clip (exercises only, the slot asks for it with {video:true}): kept EXACTLY as the file is (MP4, or the MOV an iPhone hands over), up to 8 MB.
  // It is shown silent and looping wherever the exercise photo sits (`media()` below).
  const MAX_VIDEO = 8 * 1024 * 1024, VIDEO_TOO_BIG = 'That video is too big — keep it under 8 MB (3–5 seconds)';
  const isVideo = t => /^video\//.test(t || '');
  function videoSize(file) {              // the clip's real width and height; 0 × 0 when the phone will not say (never a reason to refuse the clip)
    return new Promise(res => {
      const src = URL.createObjectURL(file), v = document.createElement('video');
      let over = false; const end = (w, h) => { if (over) return; over = true; URL.revokeObjectURL(src); res({ width: w || 0, height: h || 0 }); };
      v.preload = 'metadata'; v.muted = true; v.playsInline = true;
      v.onloadedmetadata = () => end(v.videoWidth, v.videoHeight); v.onerror = () => end(0, 0);
      setTimeout(() => end(0, 0), 4000);
      v.src = src;
    });
  }
  // ONE way to show a stored picture or clip: a clip is a silent, looping, inline video (no controls, never full screen by itself); everything else is an <img>
  const media = (url, type) => isVideo(type)
    ? `<video src="${url}#t=0.001" muted loop autoplay playsinline webkit-playsinline disablepictureinpicture preload="auto" aria-hidden="true"></video>`
    : `<img alt="" src="${url}">`;
  // After drawing: make sure every clip under `root` really is silent and running (an iPhone only starts a muted one by itself)
  function kick(root) {
    (root || document).querySelectorAll('video').forEach(v => { v.muted = true; const p = v.play(); if (p && p.catch) p.catch(() => {}); });
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(document); });      // back in front: the clips go on

  const sizeText = b => b < 1024 * 1024 ? Math.max(1, Math.round(b / 1024)) + ' KB' : (b / 1024 / 1024).toFixed(1) + ' MB';
  const kindText = t => isVideo(t) ? 'VIDEO' : t === 'image/gif' ? 'GIF' : t === 'image/webp' ? 'WebP' : 'JPG';

  function urlFor(id, blob) {
    if (urls.has(id)) URL.revokeObjectURL(urls.get(id));
    const u = URL.createObjectURL(blob); urls.set(id, u); return u;
  }

  // Full-screen viewer (one shared overlay)
  let viewer;
  function openViewer(url, type) {
    if (!viewer) {
      viewer = document.createElement('div'); viewer.className = 'pviewer';
      viewer.innerHTML = '<div class="pviewer-m"></div><button class="pviewer-x" aria-label="Close"><svg class="icon" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>';
      viewer.onclick = () => { viewer.classList.remove('open'); const v = viewer.querySelector('video'); if (v) v.pause(); };
      document.body.appendChild(viewer);
    }
    const m = viewer.querySelector('.pviewer-m'); m.innerHTML = media(url, type); kick(m);
    requestAnimationFrame(() => viewer.classList.add('open'));
  }


  // ---- CROP (`2026-12-04.5`, profile photo): after a photo is chosen, a full-screen frame lets the user MOVE it (one finger) and SCALE it
  // (two fingers, or the slider), inside a round mask like the profile button. SAVE = a square JPEG of what is inside the frame (OUT px);
  // CANCEL = nothing is stored. "Adjust" on a stored photo opens the same frame on it again. Resolves {blob, width, height} or null.
  function cropOpen(file, OUT = 800) {
    return new Promise(done => {
      const src = URL.createObjectURL(file), img = new Image();
      img.onerror = () => { URL.revokeObjectURL(src); toast('Could not read that photo'); done(null); };
      img.onload = () => {
        const W = img.naturalWidth, H = img.naturalHeight;
        const ov = document.createElement('div');
        ov.className = 'cropper'; ov.setAttribute('data-noswipe', '');
        ov.innerHTML = `<div class="crtop">MOVE AND SCALE</div>
          <div class="crstage"><img alt="" draggable="false"><div class="crmask"></div></div>
          <div class="crzoom"><svg class="icon" viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5M8.5 11h5"/></svg>
            <input type="range" min="1" max="4" step="0.01" value="1" aria-label="Zoom"><svg class="icon" viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5M8.5 11h5M11 8.5v5"/></svg></div>
          <div class="crbtns"><button type="button" class="ghost" data-cr="no">CANCEL</button><button type="button" class="primary" data-cr="ok">SAVE</button></div>`;
        document.body.appendChild(ov);
        const stage = ov.querySelector('.crstage'), pic = stage.querySelector('img'), range = ov.querySelector('input');
        pic.src = src;
        let side = 0, base = 1, z = 1, x = 0, y = 0;            // side: the frame in px; base: the scale that just covers it; z: the user's zoom (1–4); x, y: the picture's top-left in the frame
        const sc = () => base * z;
        const clamp = () => { const s = sc(); x = Math.min(0, Math.max(side - W * s, x)); y = Math.min(0, Math.max(side - H * s, y)); };
        const draw = () => { clamp(); pic.style.transform = `translate(${x}px,${y}px) scale(${sc()})`; };
        const zoomAt = (nz, cx, cy) => {                          // zoom around a point of the frame, so what is under the fingers stays there
          nz = Math.min(4, Math.max(1, nz)); const s0 = sc(); z = nz; const s1 = sc();
          x = cx - (cx - x) * s1 / s0; y = cy - (cy - y) * s1 / s0; range.value = z; draw();
        };
        const layout = () => {
          const old = side; side = stage.getBoundingClientRect().width; base = side / Math.min(W, H);
          if (!old) { x = (side - W * base) / 2; y = (side - H * base) / 2; }          // first time: centred
          else { const k = side / old; x *= k; y *= k; }
          draw();
        };
        requestAnimationFrame(() => { layout(); requestAnimationFrame(() => ov.classList.add('open')); });
        addEventListener('resize', layout);
        const pts = new Map(); let last = null;
        const state = () => { const a = [...pts.values()], r = stage.getBoundingClientRect();
          if (a.length === 1) return { cx: a[0].x - r.left, cy: a[0].y - r.top, d: 0 };
          return { cx: (a[0].x + a[1].x) / 2 - r.left, cy: (a[0].y + a[1].y) / 2 - r.top, d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) }; };
        stage.addEventListener('pointerdown', e => { e.preventDefault(); stage.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); last = state(); });
        stage.addEventListener('pointermove', e => {
          if (!pts.has(e.pointerId)) return;
          pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); const now = state();
          if (pts.size >= 2 && last.d && now.d) zoomAt(z * now.d / last.d, now.cx, now.cy);
          x += now.cx - last.cx; y += now.cy - last.cy; draw(); last = now;
        });
        const up = e => { pts.delete(e.pointerId); last = pts.size ? state() : null; };
        stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
        stage.addEventListener('wheel', e => { e.preventDefault(); const r = stage.getBoundingClientRect(); zoomAt(z * (e.deltaY < 0 ? 1.08 : 1 / 1.08), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
        range.oninput = () => zoomAt(+range.value, side / 2, side / 2);
        ['touchstart', 'touchmove'].forEach(t => ov.addEventListener(t, e => e.stopPropagation(), { passive: true }));      // no swipe back / pull to refresh under the frame
        const close = val => {
          removeEventListener('resize', layout); ov.classList.remove('open');
          setTimeout(() => { ov.remove(); URL.revokeObjectURL(src); }, 260); done(val);
        };
        ov.querySelector('[data-cr="no"]').onclick = () => close(null);
        ov.querySelector('[data-cr="ok"]').onclick = () => {
          const s = sc(), n = Math.min(OUT, Math.round(side / s)) || OUT;            // never blow a small photo up past its own pixels
          const c = document.createElement('canvas'); c.width = c.height = n;
          const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
          g.drawImage(img, -x / s, -y / s, side / s, side / s, 0, 0, n, n);
          c.toBlob(b => b ? close({ blob: b, width: n, height: n }) : (toast('Could not save that photo'), close(null)), 'image/jpeg', QUALITY);
        };
      };
      img.src = src;
    });
  }

  const TRASH = ICONS.trash;
  const ADJ = '<svg class="icon" viewBox="0 0 24 24"><path d="M6 2v14a2 2 0 0 0 2 2h14M2 6h14a2 2 0 0 1 2 2v14"/></svg>';
  const CAMERA = '<svg class="icon" viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';

  async function mount(el, exerciseId, { editable = false, onChange, video = false, swap = false, builtIn = null, still = null, crop = false, anySize = false } = {}) {          // builtIn: async () => ({url, type}) | null = the app's own picture for this slot (exercise clip, pack recipe), shown when the user has none          // video:true (exercises) = a short clip may be chosen instead of a photo
    const p = await RisenDB.getPhoto(exerciseId);
    let built = null, st = null;
    if (!p && builtIn) [built, st] = await Promise.all([builtIn(), still ? still() : null]);          // `.123` still: async () => ({url, type}) | null = the built-in still, drawn at once under a clip that is still starting
    const again = () => mount(el, exerciseId, { editable, onChange, video, swap, builtIn, still, crop, anySize });          // crop:true (profile photo) = a chosen photo goes through the MOVE AND SCALE frame first
    async function pick(e) {                          // a file was chosen: store it, then draw the slot again
      const f = e.target.files[0]; if (!f) return;
      const s = el.querySelector('span'); if (s) s.textContent = 'Saving…';
      try {
        const cut = crop && !isVideo(f.type) && !KEEP.includes(f.type);          // an animated picture is kept as it is (a crop would flatten it)
        const r = cut ? await cropOpen(f) : await prepare(f, { video, anySize });
        if (!r) { e.target.value = ''; return again(); }                           // CANCEL: nothing stored
        await RisenDB.setPhoto(exerciseId, r.blob, r.width, r.height);
      }
      catch (err) { toast(err.message || 'Could not read that photo'); }
      await again(); if (onChange) onChange();
    }
    el.classList.add('pslot');
    if (p) {
      el.innerHTML = `<button class="pslot-img${video ? ' fix' : ''}" aria-label="${isVideo(p.type) ? 'View video' : 'View photo'}">${media(urlFor(exerciseId, p.blob), p.type)}</button>` +
        (editable ? `<span class="pslot-size" aria-label="Stored size">${kindText(p.type)} · ${sizeText(p.blob.size)}</span><button class="pslot-del" aria-label="Delete photo">${TRASH}</button>` : '') +
        (editable && !crop ? `<label class="pslot-rep" aria-label="${video ? 'Replace with another photo or video' : 'Replace with another photo'}"><svg class="icon" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg><input type="file" accept="${video ? 'image/*,video/mp4,video/quicktime' : 'image/*'}" hidden></label>` : '') +      // `2026-12-08.7` + = pick another one, it replaces this one
        (editable && crop && !isVideo(p.type) && !KEEP.includes(p.type) ? `<button class="pslot-adj" type="button">${ADJ}<span>Adjust</span></button>` : '');       // what this photo costs
      kick(el);
      const rep = el.querySelector('.pslot-rep input'); if (rep) rep.onchange = pick;
      el.querySelector('.pslot-img').onclick = () => openViewer(urls.get(exerciseId), p.type);
      const adj = el.querySelector('.pslot-adj');
      if (adj) adj.onclick = async () => {                    // the stored photo in the frame again (move / zoom in further)
        const r = await cropOpen(p.blob); if (!r) return;
        await RisenDB.setPhoto(exerciseId, r.blob, r.width, r.height); await again(); if (onChange) onChange();
      };
      if (editable) el.querySelector('.pslot-del').onclick = async () => {
        if (!(await ask({ title: 'Delete this photo?', ok: 'DELETE', danger: true }))) return;
        await RisenDB.deletePhoto(exerciseId); await again(); if (onChange) onChange();
      };
    } else if (built) {
      // no photo of the user's own: the BUILT-IN picture / clip (media.js: an exercise's from assets/exercises/, a pack recipe's from assets/RISEN-Meals/). `swap` (exercise page) adds a quiet way to put his own over it
      const clip = isVideo(built.type);
      el.innerHTML = `<button class="pslot-img${video ? ' fix' : ''}" aria-label="${clip ? 'View video' : 'View photo'}">${clip && st && !isVideo(st.type) ? media(st.url, st.type) + media(built.url, built.type).replace('<video ', '<video class="clip" ') : media(built.url, built.type)}</button>` +
        (editable && swap ? `<label class="pslot-own"><span>${video ? '+ Use my own photo or video' : '+ Use my own photo'}</span><input type="file" accept="${video ? 'image/*,video/mp4,video/quicktime' : 'image/*'}" hidden></label>` : '');
      kick(el);
      const cv = el.querySelector('video.clip');          // the clip fades in over the still once it really plays; until then (or never, in Low Power Mode) the still stays
      if (cv) { const on = () => cv.classList.add('on'); cv.addEventListener('playing', on, { once: true }); if (!cv.paused && cv.readyState >= 3) on(); }
      el.querySelector('.pslot-img').onclick = () => openViewer(built.url, built.type);
      const inp = el.querySelector('input'); if (inp) inp.onchange = pick;
    } else if (editable) {
      el.innerHTML = `<label class="pslot-add">${CAMERA}<span>${video ? '+ Add photo or video' : '+ Add photo'}</span><input type="file" accept="${video ? 'image/*,video/mp4,video/quicktime' : 'image/*'}" hidden></label>`;
      el.querySelector('input').onchange = pick;
    } else {
      el.innerHTML = ''; el.classList.remove('pslot');
    }
  }

  return { mount, prepare, media, kick };
})();
