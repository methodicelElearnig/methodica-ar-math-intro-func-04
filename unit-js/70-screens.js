'use strict';
/* ═══════════ unit-js/70-screens.js — the screen logic of methodica-ar-math-intro-func-04 ═══════════
   Ported from the approved sibling unit methodica-math-probability-20 (unit-js/70-screens.js),
   trimmed to what the screens built so far need: the companion-character picker
   (TwoOptionSelection), FullImageWithTextOverlay, the staff documents (live HTML), the shared
   image-zoom modal, navigation and the component half of resume. Port further engines from the
   reference (SCQ, MCQ, DDC, hint …) as the screens that use them are built.

   Each component runs only its own screens: its script.js supplies the configuration this file
   reads at call time (PART_FIRST/PART_LAST, PART_NEXT/PART_PREV, the XAPI_* ids and maps,
   SCREEN_TO_SUBCONTENT, partResult …), and its index.html holds only its own screens' markup.

   LOAD ORDER: after script.js, before 90-boot.js. Strict mode: the resume apply assigns
   through eval. */

/* ═══════════════ resume — the payload contract ═══════════════
   These three lists plus capturePartPayload / applyResumeVars / applyResumeDom /
   restoreScreenUI at the foot of this file are the whole per-component half of resume. The
   rest lives in 40-resume.js and 30-nav.js. */
var RESUME_PLAIN_VARS = [];
var RESUME_INPUT_IDS = [];
var RESUME_TEXT_IDS = [];

/* Set a nav-style button's label through the .nav-label wrapper (styles.css "Nav-button width
   consistency") instead of raw textContent, which would destroy the hover width reservation. */
function setNavLabel(btn, label) {
  btn.innerHTML = '';
  const wrap = document.createElement('span');
  wrap.className = 'nav-label';
  wrap.dataset.label = label;
  const inner = document.createElement('span');
  inner.textContent = label;
  wrap.appendChild(inner);
  btn.appendChild(wrap);
}

/* ─── Global lomda state ─────────────────────────────────────
   40-resume.js reads/writes the companion choice through window.lomdaState. */
window.lomdaState = window.lomdaState || {
  selectedCharacter: (typeof getUnitCharacter === 'function') ? getUnitCharacter() : null
};

/* ─── Companion character system (720-templates → _global-components.md) ───
   Logical IDs only — never resolve a character from a filename or a colour. Paths are relative
   to the component page.
     character-1 = selection card on the RIGHT (reading start)
     character-2 = selection card on the LEFT
   The selection screen (3) plays the producer's clips directly from its markup (unit-assets/video,
   2026-10-13). ⚠️ PLACEHOLDERS: every other pose is still the script's stills — the blue character
   and a grey stand-in — until their clips arrive. Add poses here as later screens need them.
   closing = the branch-closing screens (12 …), "דמות מוחאת כפיים" — the same stills until the clips
   arrive. */
const CHARACTER_ASSETS = {
  'character-1': { selection: '../unit-assets/img/character-1-placeholder-opt.jpg',
                   closing:   '../unit-assets/img/character-1-placeholder-opt.jpg',
                   guide:     '../unit-assets/img/character-1-placeholder-opt.jpg',
                   point:     '../unit-assets/img/slide27-35-white-opt.jpg',
                   workout:   '../unit-assets/img/s45-workout-white-opt.jpg',
                   flex:      '../unit-assets/img/s50-flex-white-opt.jpg',
                   climax:    '../unit-assets/img/s65-sign-white-opt.jpg' },
  'character-2': { selection: '../unit-assets/img/character-2-placeholder-opt.png',
                   closing:   '../unit-assets/img/character-2-placeholder-opt.png',
                   guide:     '../unit-assets/img/character-2-placeholder-opt.png',
                   point:     '../unit-assets/img/slide27-35-blue-opt.jpg',
                   workout:   '../unit-assets/img/character-2-placeholder-opt.png',
                   flex:      '../unit-assets/img/slide-50-blue-opt.jpg',
                   climax:    '../unit-assets/img/character-2-placeholder-opt.png' },
};
/* guide = a companion that only talks (screen 23's callout) — the same stills for now.
   point = the companion pointing up at the pocket-table icon (screens 27 and 35): the producer's
   final stills (2026-10-14), white = character-1, blue = character-2.
   workout = the script's image30 (dumbbells) — superseded on screen 45 by the producer's clips
   (CHARACTER_CLIPS.workout, 2026-10-15); kept only as the still for character-1.
   flex = screen 50 (flexing): both characters play the producer's clips (CHARACTER_CLIPS.flex,
   2026-10-15); these stills are only mountCompanionMedia's fallback.
   climax = screen 65 ("שאלת שיא"): the slide's image36 (the white character holding a "שאלת שיא"
   sign, cropped as on the slide) for character-1, the placeholder for character-2 — ⚠️ until the
   producer's clips arrive (2026-10-18); then add `climax` to CHARACTER_CLIPS and mountCompanionMedia
   switches to them. */
const DEFAULT_CHARACTER = 'character-1';

/* The producer's character clips per pose (unit-assets/video). warmup = screen 34, "בואו נתחמם"
   (2026-10-14; the blue file is named "slide 24" but is screen 34's clip). workout = screen 45,
   "3 שאלות" (2026-10-15). flex = screen 50, "יופי של עבודה!" (2026-10-15). advanced = screen 56,
   "זמן ל-4 שאלות מתקדמות" (2026-10-18). climax2 = screen 75, the opening of component 6 ("שאלת השיא",
   4 parts; 2026-10-18) — on screen 75. */
const CHARACTER_CLIPS = {
  'character-1': { warmup: '../unit-assets/video/slide-34-white-opt.mp4',
                   workout: '../unit-assets/video/slide-45-white-opt.mp4',
                   advanced: '../unit-assets/video/slide-56-white-opt.mp4',
                   climax2: '../unit-assets/video/slide-75-white-opt.mp4',
                   flex: '../unit-assets/video/slide-50-white-opt.mp4' },
  'character-2': { warmup: '../unit-assets/video/slide-24-blue-opt.mp4',
                   workout: '../unit-assets/video/slide-45-blue-opt.mp4',
                   advanced: '../unit-assets/video/slide-56-blue-opt.mp4',
                   climax2: '../unit-assets/video/slide-75-blue-opt.mp4',
                   flex: '../unit-assets/video/slide-50-blue-opt.mp4' },
};
/* A screen's decorative character clip: the selected character's file (set only when it changes, so
   a re-entry does not reload it). */
function mountCompanionClip(sid, pose) {
  const v = document.getElementById(sid + '-char-video');
  const src = CHARACTER_CLIPS[selectedCharacter()] && CHARACTER_CLIPS[selectedCharacter()][pose];
  if (!v || !src) return;
  if (v.getAttribute('src') !== src) v.setAttribute('src', src);
}
/* A screen holding both a <video id="sN-char-video"> and an <img id="sN-char"> (screen 50): the
   selected character's clip when there is one, otherwise its still. The unused one is hidden and,
   for the video, emptied so playScreenClips has nothing to play. */
function mountCompanionMedia(sid, pose) {
  const v = document.getElementById(sid + '-char-video');
  const img = document.getElementById(sid + '-char');
  const clip = CHARACTER_CLIPS[selectedCharacter()] && CHARACTER_CLIPS[selectedCharacter()][pose];
  if (v) {
    v.hidden = !clip;
    if (clip) mountCompanionClip(sid, pose);
    else if (v.hasAttribute('src')) { v.pause(); v.removeAttribute('src'); v.load(); }
  }
  if (img) {
    img.hidden = !!clip;
    if (!clip) mountCompanion(sid, pose);
  }
}

/* The selected character for asset resolution in later screens/parts: validated against the
   known IDs, falling back to the default. Never used to PRE-SELECT a card on the picker. */
function selectedCharacter() {
  const c = window.lomdaState && window.lomdaState.selectedCharacter;
  return CHARACTER_ASSETS[c] ? c : DEFAULT_CHARACTER;
}
function characterAsset(pose) { return CHARACTER_ASSETS[selectedCharacter()][pose]; }

/* ═══════════════════════════════════════════════════════════
   TEMPLATE — TwoOptionSelection (screen 3, companion-character selection)
   Selecting a card stores the choice and enables "בחרתי". No modal, no auto-advance.
   ⚠️ A fresh load / reload of component 01 must NOT restore a selection (_global-components.md
   → Companion character system), even though the resume document and the localStorage mirror
   remember one for the later parts. Only a pick made on THIS page is re-painted on return —
   hence s3PickedThisPage, not lomdaState.
   ═══════════════════════════════════════════════════════════ */
let s3PickedThisPage = false;

function paintSelection() {
  const cur = s3PickedThisPage ? window.lomdaState.selectedCharacter : null;
  document.querySelectorAll('#s3 .option-card').forEach(card => {
    const on = !!cur && card.dataset.value === cur;
    card.classList.toggle('selected', on);
    card.setAttribute('aria-checked', on ? 'true' : 'false');
  });
  const btn = document.getElementById('s3-continue');
  if (btn) btn.disabled = !cur;
}
function selectOption(cardEl) {
  const id = cardEl.dataset.value;
  if (!CHARACTER_ASSETS[id]) return;
  s3PickedThisPage = true;
  /* setUnitCharacter (40-resume.js) sets lomdaState, the localStorage mirror the later parts
     read (namespaced key), and this component's resume document. */
  if (typeof setUnitCharacter === 'function') setUnitCharacter(id);
  else window.lomdaState.selectedCharacter = id;
  paintSelection();
}
/* The selection clips (decorative, one play, no loop — _global-components.md → "Decorative character
   video") start from the first frame on the first entry; a later entry continues an interrupted
   clip and leaves an ended one on its last frame (playScreenClips). On the first load this waits
   for the boot cover (revealPendingAfterCover), otherwise the clips would run out unseen behind it. */
function s3PlayClips() { playScreenClips(document.getElementById('s3')); }
/* Every decorative clip of a screen (screen 3's pair, a TransitionScreen's character) — on entry, and
   on the first load once the boot cover is gone. _global-components.md → "Re-entry after an
   interrupted playback": the FIRST start of a source (first entry, or a new character's clip) plays
   from frame 0; after that an interrupted clip (goTo paused it) continues from where it stopped, and
   an ended clip stays on its last frame. data-clip-src records which source was started (a clip that
   only autoplayed behind the boot cover was never started by us, so it still starts from 0). Once a
   clip ends, its `autoplay` attribute is dropped so old iOS Safari cannot replay it on return. */
function playScreenClips(scr) {
  if (!scr) return;
  scr.querySelectorAll('video.sel-video, video.s1-char-video').forEach(v => {
    if (v.hidden) return;
    const src = v.getAttribute('src');
    if (!src) return;
    if (v.dataset.clipSrc !== src) {
      v.dataset.clipSrc = src;
      v.addEventListener('ended', () => v.removeAttribute('autoplay'), { once: true });
      try { v.currentTime = 0; } catch (e) {}
    } else if (!v.paused || v.ended) {
      return;
    }
    const p = v.play(); if (p && p.catch) p.catch(() => {});
  });
}
/* Narration — screens 6 and 27 (producer 2026-11-19), ported from methodica-character-materials-01 (screen 51):
   sN-audio (unit-assets/sounds: slide4.mp3 is screen 6's, slide27.mp3 screen 27's) plays from the start on every entry (pauseScreenClips pauses it on leave);
   each .narr-seg word appears as the voice reaches its data-t; the hint-slot pill pauses / resumes / replays. Continue
   stays disabled until the narration has been heard to the end once (producer 2026-11-26); a return finds it open. A file that cannot load shows the text whole. Word times: each phrase pinned
   to its stretch of speech between the recording's pauses, words inside it spaced by letter count — fine-tune by ear. */
const NARR_RATE = 1;   // narration speed, 1 = as recorded (as the reference)
const narrHeard = new Set();
function narrAudio(sid) { return sid ? document.getElementById(sid + '-audio') : null; }
function narrDone(sid) { return !narrAudio(sid) || narrHeard.has(sid); }
function narrSync(sid) {
  const a = narrAudio(sid), scr = document.getElementById(sid);
  if (!a || !scr) return;
  scr.querySelectorAll('.narr-seg').forEach(el => {
    el.classList.toggle('is-shown', a.currentTime >= parseFloat(el.dataset.t) - 0.05 || a.ended);
  });
}
function narrSetBtn(sid) {
  const a = narrAudio(sid), btn = document.getElementById(sid + '-audio-btn');
  if (!a || !btn) return;
  /* Figma Mode Buttons: two modes only — playing = "עצירה" + pause, otherwise (paused / ended) "האזנה" + play */
  const playing = !a.paused && !a.ended;
  btn.classList.toggle('is-playing', playing);
  btn.querySelector('.narr-label').textContent = playing ? 'إيقاف' : 'استماع';
  btn.setAttribute('aria-label', playing ? 'إيقاف السرد الصوتي' : a.ended ? 'إعادة الاستماع إلى التعليق الصوتي' : 'الاستماع إلى التعليق الصوتي');
}
function narrUnlock(sid) {
  narrHeard.add(sid);
  document.getElementById(sid)?.classList.remove('narr-wait');   // .narr-after fades in
  const cont = document.getElementById(sid + '-continue');
  if (cont) cont.disabled = false;   // Continue opens at the end of the first hearing (producer 2026-11-26)
  if (DDC[sid]) ddcRender(sid);
}
function narrFallback(sid) {
  document.getElementById(sid)?.classList.remove('narr-on');
  narrUnlock(sid);
}
function narrStart(sid) {
  const a = narrAudio(sid), scr = document.getElementById(sid);
  if (!a || !scr) return;
  if (!a._narrWired) narrWire(sid, a);
  a.pause();
  a.currentTime = 0;
  a.defaultPlaybackRate = NARR_RATE; a.playbackRate = NARR_RATE; a.preservesPitch = true;
  scr.classList.add('narr-on');
  scr.classList.toggle('narr-wait', !narrHeard.has(sid));   // .narr-after waits for the first full hearing
  const cont = document.getElementById(sid + '-continue');
  if (cont) cont.disabled = !narrHeard.has(sid);             // so does Continue (producer 2026-11-26)
  narrSync(sid);
  narrSetBtn(sid);
  const p = a.play();
  if (p && p.catch) p.catch(err => { if (err && err.name === 'NotSupportedError') narrFallback(sid); narrSetBtn(sid); });
}
function narrToggle(sid) {
  const a = narrAudio(sid);
  if (!a) return;
  if (a.ended) { a.currentTime = 0; narrSync(sid); }
  if (a.paused || a.ended) a.play().catch(() => {}); else a.pause();
  narrSetBtn(sid);
}
function narrWire(sid, a) {
  a._narrWired = true;
  a.addEventListener('timeupdate', () => narrSync(sid));
  /* timeupdate ticks only ~4x/s; while playing, follow the audio clock every frame so the words land on cue. */
  const tick = () => { narrSync(sid); if (!a.paused && !a.ended) requestAnimationFrame(tick); };
  a.addEventListener('play', () => { a.playbackRate = NARR_RATE; narrSetBtn(sid); requestAnimationFrame(tick); });
  a.addEventListener('pause', () => narrSetBtn(sid));
  a.addEventListener('ended', () => { narrSync(sid); narrSetBtn(sid); narrUnlock(sid); });
  a.addEventListener('error', () => narrFallback(sid));
}

/* goTo (30-nav.js): the screen being left pauses its clips, so a return can continue them. */
function pauseScreenClips(scr) {
  if (!scr) return;
  scr.querySelectorAll('video, audio').forEach(v => { if (!v.paused) v.pause(); });   // + narration (6, 27)
}

/* Radiogroup keyboard: Enter/Space select the focused card; the arrows move focus to the other card
   and select it (APG radio group). Left/Right follow the cards' on-screen order, Up/Down the DOM order. */
document.addEventListener('keydown', e => {
  const card = e.target && e.target.closest && e.target.closest('.option-card[role="radio"]');
  if (!card) return;
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectOption(card); return; }
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].indexOf(e.key) === -1) return;
  e.preventDefault(); e.stopPropagation();
  let cards = [...card.closest('[role="radiogroup"]').querySelectorAll('.option-card[role="radio"]')];
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    cards.sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
  }
  const step = (e.key === 'ArrowRight' || e.key === 'ArrowDown') ? 1 : -1;
  const next = cards[(cards.indexOf(card) + step + cards.length) % cards.length];
  next.focus(); selectOption(next);
}, true);

/* ═══════════════════════════════════════════════════════════
   TEMPLATE — FullImageWithTextOverlay (screens 4, 5, 6)
   src/alt come from this map, never from the markup (FullImageWithTextOverlay.md → "src/alt are
   mounted from the part's own image map"). Keyed by the <img> id. Paths are relative to the
   component page. Screen 6 repeats screen 4's photo as a backdrop, so its alt is empty —
   announcing the same photo twice adds nothing. Screen 5 has no backdrop.
   ═══════════════════════════════════════════════════════════ */
const FITO_IMAGES = {
  's4-img':    { src: '../unit-assets/img/s4-amphitheater-opt.jpg',
                 alt: 'مسرح مدرّج مفتوح وقت الغروب: منصّة مضاءة بأضواء بنفسجية وزرقاء، وأمامها صفوف من المقاعد الفارغة.' },
  's4-ticket': { src: '../unit-assets/img/s4-ticket-opt.png',
                 alt: 'تذكرة لحفل مباشر: تذكرة رقم 9834، وعليها باركود.' },
  's6-img':    { src: '../unit-assets/img/s4-amphitheater-opt.jpg', alt: '' },
  /* Component 5, the climax question's story (slides 66, 70, 73). */
  's66-img':   { src: '../unit-assets/img/s66-control-room.jpg',
                 alt: 'غرفة تحكّم: أفراد طاقم يضعون سمّاعات أمام شاشات تعرض قوائم وكاميرات، ومن خلال النافذة جمهور كبير أمام منصّة مضاءة.' },
  's70-img':   { src: '../unit-assets/img/s70-staff-stage.jpg',
                 alt: 'أحد أفراد الطاقم يرتدي قميص STAFF يملأ نموذجًا على لوح كتابة، أمام منصّة مضاءة ومجمّع فارغ قبل فتح البوابات.' },
  's73-img':   { src: '../unit-assets/img/s73-arena.jpg',
                 alt: 'مجمّع الحفل ليلًا بعد انتهاء الحفل: منصّة مضاءة، وأفراد الطاقم يفكّكون المعدّات.' },
  /* Component 6, the music festival (slides 76, 78, 82). */
  's76-img':   { src: '../unit-assets/img/s76-festival.jpg',
                 alt: 'مجمّع مهرجان في حديقة عامة في يوم مشمس: ثلاث منصّات، وأكشاك وطاولات نزهة، وفي المقدّمة بوابة دخول فيها نقاط مسح.' },
  's78-img':   { src: '../unit-assets/img/s78-gates.jpg',
                 alt: 'فريق الإنتاج يعمل على الحواسيب بجانب نافذة كبيرة، ومن خلالها يظهر مجمّع المهرجان قبل فتح البوابات.' },
  's82-img':   { src: '../unit-assets/img/s82-festival-end.jpg',
                 alt: 'المهرجان وقت الغروب: جمهور كبير أمام المنصّة المضاءة، ومغنٍّ يحمل غيتارًا على الشاشات.' },
};
function mountFitoImages(sid) {
  document.querySelectorAll('#' + sid + ' img[id]').forEach(img => {
    const cfg = FITO_IMAGES[img.id];
    if (!cfg) return;
    if (img.getAttribute('src') !== cfg.src) img.setAttribute('src', cfg.src);
    img.alt = cfg.alt;
  });
}

/* ═══════════════════════════════════════════════════════════
   Staff documents — the three documents the ushers sent (script slides 5, 8, 9, 13, 14, 17, 18 …)
   Live HTML/SVG rebuilds of the script's raster images (producer 2026-10-11). Every value below
   is transcribed from those images (ppt/media image7 / image9 / image8); later screens reuse the
   same builder, so a correction here reaches every screen that shows the document.
   Markup: <div class="sdoc-slot" data-doc="table|arrows|verbal"></div> — filled once at boot.
   ═══════════════════════════════════════════════════════════ */
const STAFF_DOCS = {
  table: {
    title: 'الفريق 1: جدول',
    head: ['رقم التذكرة', 'الصف'],
    rows: [[101, 12], [102, 12], [103, 8], [104, 15], [105, 4],
           [106, 10], [107, 7], [108, 2], [109, 14], [110, 3]],
  },
  arrows: {
    title: 'الفريق 2: مخطط بالأسهم',
    ticketsHead: 'رقم التذكرة',
    rowsHead: 'الصفوف في القاعة',
    tickets: [200, 201, 202, 203, 204, 205, 206, 207],
    rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    /* ticket → row, with the arrow colour of the script image. 204 and 206 have no arrow. */
    links: [[200, 1, '#1f6ff2'], [201, 2, '#22b04b'], [202, 3, '#9b1fd1'],
            [203, 6, '#f01e1e'], [205, 7, '#f7941d'], [207, 12, '#f01ec8']],
  },
  verbal: {
    title: 'الفريق 3: وصف كلامي',
    items: [['300–310', 1], ['310–320', 2], ['320–330', 3], ['330–340', 4],
            ['340–350', 5], ['350–360', 6], ['360–370', 7], ['370–380', 8]],
  },
};

/* Arrow-diagram geometry, in the 680×400 drawing area (styles.css .sdoc-arrows). */
const SA = {
  boxTop: 40, boxPitch: 42, boxH: 36, boxRight: 200,   // ticket boxes: left 30, width 170
  rowTop: 40, rowPitch: 29, rowH: 30,                   // row labels: right-aligned at x 640
  tipX: 540, headLen: 16, headHalf: 7,
};

function mk(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}
/* Numbers and ranges inside RTL text: isolated, so "300–310" never reorders to "310–300". */
function bdi(text) { const b = document.createElement('bdi'); b.dir = 'ltr'; b.textContent = text; return b; }

function buildStaffDoc(kind) {
  const d = STAFF_DOCS[kind];
  const doc = mk('div', 'sdoc sdoc--' + kind);
  doc.appendChild(mk('p', 'sdoc-title', d.title));

  if (kind === 'table') {
    const t = mk('table', 'sdoc-table');
    t.setAttribute('aria-label', d.title);
    const hr = mk('tr');
    d.head.forEach(h => { const th = mk('th', null, h); th.scope = 'col'; hr.appendChild(th); });
    const thead = mk('thead'); thead.appendChild(hr); t.appendChild(thead);
    const tb = mk('tbody');
    d.rows.forEach(([ticket, row]) => {
      const tr = mk('tr');
      tr.appendChild(mk('td', null, String(ticket)));
      tr.appendChild(mk('td', null, String(row)));
      tb.appendChild(tr);
    });
    t.appendChild(tb);
    doc.appendChild(t);
  }

  if (kind === 'arrows') {
    /* Screen-reader version: the pairs the arrows draw, ticket by ticket. */
    const sr = mk('ul', 'sr-only');
    d.tickets.forEach(tk => {
      const link = d.links.find(l => l[0] === tk);
      sr.appendChild(mk('li', null, link ? 'تذكرة ' + tk + ': سهم إلى الصف ' + link[1]
                                         : 'تذكرة ' + tk + ': لا يوجد سهم'));
    });
    sr.appendChild(mk('li', null, 'الصفوف في القاعة: من 1 إلى 12. القائمتان تستمرّان بعد ذلك أيضًا.'));
    doc.appendChild(sr);

    const area = mk('div', 'sdoc-arrows');
    area.setAttribute('aria-hidden', 'true');
    const th = mk('div', 'sa-head', d.ticketsHead); th.style.left = '115px'; th.style.transform = 'translateX(-50%)';
    const rh = mk('div', 'sa-head', d.rowsHead);    rh.style.right = '20px';
    area.append(th, rh);

    const boxY = i => SA.boxTop + i * SA.boxPitch;
    const rowY = j => SA.rowTop + j * SA.rowPitch;
    d.tickets.forEach((tk, i) => {
      const b = mk('div', 'sa-box', String(tk)); b.style.top = boxY(i) + 'px'; area.appendChild(b);
    });
    const moreL = mk('div', 'sa-more', '...'); moreL.style.left = '100px';
    moreL.style.top = boxY(d.tickets.length) - 6 + 'px';
    d.rows.forEach((r, j) => {
      const row = mk('div', 'sa-row'); row.style.top = rowY(j) + 'px';
      row.append('الصف: ', bdi(String(r)));
      area.appendChild(row);
    });
    const moreR = mk('div', 'sa-more', '...'); moreR.style.right = '60px';
    moreR.style.top = rowY(d.rows.length) - 4 + 'px';
    area.append(moreL, moreR);

    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 680 400');
    svg.setAttribute('width', '680'); svg.setAttribute('height', '400');
    /* Arrowheads are drawn as polygons rather than <marker>s: a marker is referenced by id, and
       the same document appears on several screens and inside the zoom clone — a duplicated id
       inside a hidden screen can leave the visible copy without heads. */
    d.links.forEach(([tk, r, color]) => {
      const x1 = SA.boxRight, y1 = boxY(d.tickets.indexOf(tk)) + SA.boxH / 2;
      const x2 = SA.tipX,     y2 = rowY(d.rows.indexOf(r)) + SA.rowH / 2;
      const len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len;
      const bx = x2 - ux * SA.headLen, by = y2 - uy * SA.headLen;
      const line = document.createElementNS(NS, 'line');
      line.setAttribute('x1', x1); line.setAttribute('y1', y1);
      line.setAttribute('x2', bx); line.setAttribute('y2', by);
      line.setAttribute('stroke', color); line.setAttribute('stroke-width', '2.5');
      const head = document.createElementNS(NS, 'polygon');
      head.setAttribute('points', [
        x2 + ',' + y2,
        (bx - uy * SA.headHalf) + ',' + (by + ux * SA.headHalf),
        (bx + uy * SA.headHalf) + ',' + (by - ux * SA.headHalf),
      ].join(' '));
      head.setAttribute('fill', color);
      svg.append(line, head);
    });
    area.appendChild(svg);
    doc.appendChild(area);
  }

  if (kind === 'verbal') {
    const ul = mk('ul', 'sdoc-list');
    ul.setAttribute('aria-label', d.title);
    d.items.forEach(([range, row]) => {
      const li = mk('li');
      li.append('التذاكر ', bdi(range), ' - الصف ', bdi(String(row)));
      ul.appendChild(li);
    });
    doc.appendChild(ul);
  }
  return doc;
}

function mountStaffDocs() {
  document.querySelectorAll('.sdoc-slot[data-doc]').forEach(slot => {
    if (slot.firstChild) return;
    slot.appendChild(buildStaffDoc(slot.dataset.doc));
    if (slot.dataset.flag) flagTableRows(slot, slot.dataset.flag.split(',').map(Number));
  });
}
/* ═══════════════════════════════════════════════════════════
   Graphs — live SVG rebuilds of the script's graph images (ppt/media image13 …), same reasoning as
   the staff documents: sharp at any scale, readable by assistive technology, one source of truth.
   Grid x 0…8, y −1…9 as in the script image. Markup: <div data-graph="key"></div>, filled at boot.
   ═══════════════════════════════════════════════════════════ */
/* One neutral ink set for every graph builder (buildGraph, buildRangeGraph, buildMiniGraph,
   buildTimeGraph, buildScatter): grid = Natural/300, axes and labels = Natural/800. Data colours stay
   per graph (content colours from the script images). */
const GRAPH_INK = { grid: '#ececec', axis: '#303030', label: '#303030' };
const GRAPHS = {
  /* image13, middle panel (slide 23): a broken line and the dashed vertical line x = 4 */
  zigzag: { lines: [[[0.25, 1], [2, 4], [4, 3], [7, 7]]], color: '#1f6fd1', testX: 4,
            label: 'رسم بياني في هيئة محاور: خط منكسر، وعليه خط عمودي متقطّع عند النقطة 4 على المحور الأفقي.' },
  /* image13, left panel (slide 24's orange graph — not drawn on the slide itself, inferred from its
     feedback copy): a broken line that turns back, crossed twice by x = 4 */
  arrowhead: { lines: [[[1.1, 1], [7, 4], [1.8, 7]]], color: '#e8471c', testX: 4,
               label: 'رسم بياني في هيئة محاور: خط منكسر يرتدّ إلى الخلف، وعليه خط عمودي متقطّع عند النقطة 4 على المحور الأفقي.' },
  /* screen 26 — image16 (x = 5, orange) and image15 (y = 5, green), with their own ranges */
  vline5: { range: { x0: -3, x1: 8, y0: -3, y1: 8 }, axisY: 0, color: '#ff4b12',
            lines: [[[5, -3], [5, 8]]],
            label: 'الرسم البياني لـ x يساوي 5: مستقيم عمودي يمرّ بالنقطة 5 على المحور x، وعلى طوله كله x يساوي 5.' },
  hline5: { range: { x0: -3, x1: 8, y0: -2, y1: 8 }, color: '#00ad4e',
            lines: [[[-3, 5], [8, 5]]],
            label: 'الرسم البياني لـ y يساوي 5: مستقيم أفقي يمرّ بالنقطة 5 على المحور y، وعلى طوله كله y يساوي 5.' },
};
function buildGraph(key) {
  if (GRAPHS[key].range) return buildRangeGraph(key);
  const g = GRAPHS[key], NS = 'http://www.w3.org/2000/svg';
  const U = 26, X0 = 34, Y0 = 20 + 9 * U;          // 1 unit = 26px; origin in SVG coordinates
  const px = x => X0 + x * U, py = y => Y0 - y * U;
  const el = (tag, attrs, text) => {
    const n = document.createElementNS(NS, tag);
    Object.keys(attrs).forEach(k => n.setAttribute(k, attrs[k]));
    if (text != null) n.textContent = text;
    return n;
  };
  const W = px(8) + 22, H = py(-1) + 8;
  const svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img', 'aria-label': g.label });
  for (let i = 1; i <= 8; i++) svg.appendChild(el('line', { x1: px(i), y1: py(0), x2: px(i), y2: py(9), stroke: GRAPH_INK.grid, 'stroke-width': 1 }));
  for (let j = 1; j <= 9; j++) svg.appendChild(el('line', { x1: px(0), y1: py(j), x2: px(8), y2: py(j), stroke: GRAPH_INK.grid, 'stroke-width': 1 }));
  // axes with arrowheads (polygons, not <marker>s — see the arrow-diagram note above)
  svg.appendChild(el('line', { x1: px(-0.6), y1: py(0), x2: px(8.3), y2: py(0), stroke: GRAPH_INK.axis, 'stroke-width': 1.5 }));
  svg.appendChild(el('polygon', { points: [px(8.6), py(0), px(8.3), py(0) - 4, px(8.3), py(0) + 4].join(' '), fill: GRAPH_INK.axis }));
  svg.appendChild(el('line', { x1: px(0), y1: py(-1), x2: px(0), y2: py(9.3), stroke: GRAPH_INK.axis, 'stroke-width': 1.5 }));
  svg.appendChild(el('polygon', { points: [px(0), py(9.6), px(0) - 4, py(9.3), px(0) + 4, py(9.3)].join(' '), fill: GRAPH_INK.axis }));
  const t = { 'font-size': 17, 'font-family': 'Calibri, Carlito, Arial, sans-serif', fill: GRAPH_INK.axis, 'aria-hidden': 'true' };
  for (let i = 1; i <= 8; i++) svg.appendChild(el('text', Object.assign({ x: px(i), y: py(0) + 19, 'text-anchor': 'middle' }, t), String(i)));
  for (let j = -1; j <= 9; j++) if (j) svg.appendChild(el('text', Object.assign({ x: px(0) - 7, y: py(j) + 6, 'text-anchor': 'end', direction: 'ltr' }, t), String(j)));
  if (g.testX != null) svg.appendChild(el('line', { x1: px(g.testX), y1: py(0), x2: px(g.testX), y2: py(9), stroke: '#8a2be2', 'stroke-width': 2, 'stroke-dasharray': '5 4' }));
  g.lines.forEach(pts => svg.appendChild(el('polyline', { points: pts.map(([x, y]) => px(x) + ',' + py(y)).join(' '), fill: 'none', stroke: g.color, 'stroke-width': 2.5, 'stroke-linejoin': 'round' })));
  return svg;
}
/* A graph with its own coordinate range (screen 26: image15 / image16, x and y from −3 to 8).
   As in those images: the y-axis runs up the LEFT edge of the grid (x = range.x0), the x-axis at
   y = axisY (default: the bottom edge), every integer labelled on both axes, and the axis names
   x / y at the arrowheads. 1 unit = 26px, the same scale as buildGraph. */
function buildRangeGraph(key) {
  const g = GRAPHS[key], R = g.range, NS = 'http://www.w3.org/2000/svg';
  const U = 26, L = 40, T = 44;   // T: room above the y arrow for its letter
  const ay = g.axisY != null ? g.axisY : R.y0;
  const px = x => L + (x - R.x0) * U, py = y => T + (R.y1 - y) * U;
  const el = (tag, attrs, text) => {
    const n = document.createElementNS(NS, tag);
    Object.keys(attrs).forEach(k => n.setAttribute(k, attrs[k]));
    if (text != null) n.textContent = text;
    return n;
  };
  const W = px(R.x1) + 46, H = py(R.y0) + (ay === R.y0 ? 30 : 10);
  const svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img', 'aria-label': g.label });
  for (let i = R.x0 + 1; i <= R.x1; i++) svg.appendChild(el('line', { x1: px(i), y1: py(R.y0), x2: px(i), y2: py(R.y1), stroke: GRAPH_INK.grid, 'stroke-width': 1 }));
  for (let j = R.y0; j <= R.y1; j++) if (j !== ay) svg.appendChild(el('line', { x1: px(R.x0), y1: py(j), x2: px(R.x1), y2: py(j), stroke: GRAPH_INK.grid, 'stroke-width': 1 }));
  // axes with arrowheads (polygons, not <marker>s — see the arrow-diagram note above)
  svg.appendChild(el('line', { x1: px(R.x0), y1: py(ay), x2: px(R.x1 + 0.45), y2: py(ay), stroke: GRAPH_INK.axis, 'stroke-width': 1.5 }));
  svg.appendChild(el('polygon', { points: [px(R.x1 + 0.75), py(ay), px(R.x1 + 0.45), py(ay) - 4, px(R.x1 + 0.45), py(ay) + 4].join(' '), fill: GRAPH_INK.axis }));
  svg.appendChild(el('line', { x1: px(R.x0), y1: py(R.y0), x2: px(R.x0), y2: py(R.y1 + 0.45), stroke: GRAPH_INK.axis, 'stroke-width': 1.5 }));
  svg.appendChild(el('polygon', { points: [px(R.x0), py(R.y1 + 0.75), px(R.x0) - 4, py(R.y1 + 0.45), px(R.x0) + 4, py(R.y1 + 0.45)].join(' '), fill: GRAPH_INK.axis }));
  const t = { 'font-size': 15, 'font-family': 'Calibri, Carlito, Arial, sans-serif', fill: GRAPH_INK.axis, 'aria-hidden': 'true', direction: 'ltr' };
  for (let i = R.x0; i <= R.x1; i++) svg.appendChild(el('text', Object.assign({ x: px(i), y: py(ay) + 17, 'text-anchor': 'middle' }, t), String(i)));
  for (let j = R.y0; j <= R.y1; j++) svg.appendChild(el('text', Object.assign({ x: px(R.x0) - 6, y: py(j) + 5, 'text-anchor': 'end' }, t), String(j)));
  // the axis letters centred clear of the arrow tips: x right of its tip, y above its tip (producer 2026-11-19)
  const n = { 'font-size': 20, 'font-weight': 700, 'font-family': 'Calibri, Carlito, Arial, sans-serif', fill: GRAPH_INK.axis, 'aria-hidden': 'true', direction: 'ltr', 'text-anchor': 'middle' };
  svg.appendChild(el('text', Object.assign({ x: px(R.x1 + 0.75) + 13, y: py(ay) + 6 }, n), 'x'));
  svg.appendChild(el('text', Object.assign({ x: px(R.x0), y: py(R.y1 + 0.75) - 8 }, n), 'y'));
  g.lines.forEach(pts => svg.appendChild(el('polyline', { points: pts.map(([x, y]) => px(x) + ',' + py(y)).join(' '), fill: 'none', stroke: g.color, 'stroke-width': 4, 'stroke-linecap': 'round' })));
  return svg;
}
function mountGraphs() {
  document.querySelectorAll('[data-graph]').forEach(host => {
    if (!host.firstChild && GRAPHS[host.dataset.graph]) host.appendChild(buildGraph(host.dataset.graph));
  });
}

/* Unlabelled mini graphs (screen 43's cards, image29): two axes with arrowheads, a light grid and
   one broken line, no numbers — as in the picture. Points are in the picture's own pixels,
   measured from the origin (x right, y up). */
const MINI_GRAPHS = {
  vee: { pts: [[200, 142], [97, 115], [43, 78], [97, 42], [200, 20]], color: '#1f6fd1' },
  zig: { pts: [[0, 12], [70, 78], [135, 55], [202, 142]], color: '#1f6fd1' },
};
function buildMiniGraph(key) {
  const g = MINI_GRAPHS[key], NS = 'http://www.w3.org/2000/svg';
  const OX = 14, OY = 206, W = 290, H = 222;
  const el = (tag, attrs) => {
    const n = document.createElementNS(NS, tag);
    Object.keys(attrs).forEach(k => n.setAttribute(k, attrs[k]));
    return n;
  };
  const svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, 'aria-hidden': 'true', focusable: 'false' });
  for (let x = 50; x <= 250; x += 50) svg.appendChild(el('line', { x1: OX + x, y1: OY, x2: OX + x, y2: OY - 190, stroke: GRAPH_INK.grid, 'stroke-width': 1.5 }));
  for (let y = 45; y <= 190; y += 45) svg.appendChild(el('line', { x1: OX, y1: OY - y, x2: OX + 255, y2: OY - y, stroke: GRAPH_INK.grid, 'stroke-width': 1.5 }));
  svg.appendChild(el('line', { x1: OX, y1: OY, x2: OX + 262, y2: OY, stroke: GRAPH_INK.axis, 'stroke-width': 3 }));
  svg.appendChild(el('polygon', { points: [OX + 274, OY, OX + 260, OY - 6, OX + 260, OY + 6].join(' '), fill: GRAPH_INK.axis }));
  svg.appendChild(el('line', { x1: OX, y1: OY + 4, x2: OX, y2: OY - 196, stroke: GRAPH_INK.axis, 'stroke-width': 3 }));
  svg.appendChild(el('polygon', { points: [OX, OY - 208, OX - 6, OY - 194, OX + 6, OY - 194].join(' '), fill: GRAPH_INK.axis }));
  svg.appendChild(el('polyline', { points: g.pts.map(([x, y]) => (OX + x) + ',' + (OY - y)).join(' '),
                                   fill: 'none', stroke: g.color, 'stroke-width': 5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
  return svg;
}
function mountMiniGraphs() {
  document.querySelectorAll('[data-minigraph]').forEach(host => {
    if (!host.firstChild && MINI_GRAPHS[host.dataset.minigraph]) host.appendChild(buildMiniGraph(host.dataset.minigraph));
  });
}

/* Line charts over clock time — live SVG, so they stay sharp in the zoom. pts = [hour, value].
   axes (optional; screen 72's by default): x0/x1 the hours, xStep the label step, y1 the top, yGrid
   the gridline step, yStep the label step, the axis titles as in the pictures.
   Screen 72 — the security team's two graphs (image40): 18–24 h, people 0–9,000.
   Screen 80 — the catering team's two graphs (image44 = א, image45 = ב): 6–18 h, litres 0–1,100. */
const TIME_AXES_PEOPLE = { x0: 18, x1: 24, xStep: 1, y1: 9000, yGrid: 1000, yStep: 2000, xTitle: 'الساعة', yTitle: 'عدد الأشخاص في القاعة' };
const TIME_AXES_WATER  = { x0: 6, x1: 18, xStep: 2, y1: 1100, yGrid: 100, yStep: 200, xTitle: 'الساعة', yTitle: 'لترات في الخزّان' };
const TIME_GRAPHS = {
  a: { color: '#1f6fd1', pts: [[18, 0], [19, 500], [21, 7500], [23, 8000], [24, 3000]],
       desc: 'الرسم البياني أ: يرتفع عدد الأشخاص من 0 عند الساعة 18 إلى 500 عند الساعة 19، وإلى 7,500 عند الساعة 21، وإلى 8,000 عند الساعة 23، ثم ينخفض إلى 3,000 عند الساعة 24.' },
  b: { color: '#1f6fd1',   // blue, as graph א׳ (producer 2026-11-02)
       pts: [[18, 0], [21, 6000], [19.5, 7500], [22, 8300], [24, 8800]],
       desc: 'الرسم البياني ب: الخط يرتفع من 0 عند الساعة 18 إلى 6,000 عند الساعة 21، ويعود إلى الوراء في الزمن إلى 7,500 عند الساعة 19:30، ومن هناك يرتفع إلى 8,300 عند الساعة 22 وإلى 8,800 عند الساعة 24.' },
  wa: { color: '#1a4dff', axes: TIME_AXES_WATER, pts: [[6, 800], [10.8, 300], [12, 1000], [18, 400]],
        desc: 'الرسم البياني أ: تنخفض كمية الماء من 800 لتر عند الساعة 6 إلى 300 لتر قبل الساعة 11 بقليل، وترتفع إلى 1,000 لتر عند الساعة 12، وتنخفض إلى 400 لتر عند الساعة 18.' },
  wb: { color: '#1a4dff', axes: TIME_AXES_WATER, pts: [[6, 900], [10, 600], [13, 200], [10.5, 150], [14, 550], [18, 350]],
        desc: 'الرسم البياني ب: الخط ينخفض من 900 لتر عند الساعة 6 إلى 600 عند الساعة 10 وإلى 200 عند الساعة 13، ويعود إلى الوراء في الزمن إلى 150 لترًا عند الساعة 10:30، ويرتفع إلى 550 عند الساعة 14 وينخفض إلى 350 عند الساعة 18.' },
};
function buildTimeGraph(key) {
  const g = TIME_GRAPHS[key], A = g.axes || TIME_AXES_PEOPLE, NS = 'http://www.w3.org/2000/svg';
  const W = 330, H = 262, L = 64, R = 12, T = 12, B = 52;
  const px = h => L + (h - A.x0) / (A.x1 - A.x0) * (W - L - R), py = v => H - B - v / A.y1 * (H - T - B);
  const el = (tag, attrs, text) => {
    const n = document.createElementNS(NS, tag);
    Object.keys(attrs).forEach(k => n.setAttribute(k, attrs[k]));
    if (text != null) n.textContent = text;
    return n;
  };
  /* LTR: inside the RTL page, text-anchor 'end' would push the y labels RIGHT, over the plot. The
     Hebrew axis titles set their own direction. */
  const svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, 'aria-hidden': 'true', focusable: 'false', direction: 'ltr' });
  for (let v = A.yGrid; v <= A.y1; v += A.yGrid) svg.appendChild(el('line', { x1: L, y1: py(v), x2: W - R, y2: py(v), stroke: GRAPH_INK.grid, 'stroke-width': 1 }));
  for (let h = A.x0 + 1; h <= A.x1; h++) svg.appendChild(el('line', { x1: px(h), y1: T, x2: px(h), y2: H - B, stroke: GRAPH_INK.grid, 'stroke-width': 1 }));
  svg.appendChild(el('line', { x1: L, y1: H - B, x2: W - R, y2: H - B, stroke: GRAPH_INK.axis, 'stroke-width': 2 }));
  svg.appendChild(el('line', { x1: L, y1: T, x2: L, y2: H - B, stroke: GRAPH_INK.axis, 'stroke-width': 2 }));
  for (let h = A.x0; h <= A.x1; h += A.xStep) svg.appendChild(el('text', { x: px(h), y: H - B + 20, 'text-anchor': 'middle', 'font-size': 16, fill: GRAPH_INK.label }, String(h)));
  for (let v = A.yStep; v < A.y1; v += A.yStep) svg.appendChild(el('text', { x: L - 6, y: py(v) + 5, 'text-anchor': 'end', 'font-size': 16, fill: GRAPH_INK.label }, String(v)));
  svg.appendChild(el('text', { x: (L + W - R) / 2, y: H - 6, 'text-anchor': 'middle', 'font-size': 14, fill: GRAPH_INK.label, direction: 'rtl' }, A.xTitle));
  svg.appendChild(el('text', { x: 14, y: (T + H - B) / 2, 'text-anchor': 'middle', 'font-size': 14, fill: GRAPH_INK.label, direction: 'rtl',
                               transform: 'rotate(-90 14 ' + (T + H - B) / 2 + ')' }, A.yTitle));
  svg.appendChild(el('polyline', { points: g.pts.map(([h, v]) => px(h) + ',' + py(v)).join(' '),
                                   fill: 'none', stroke: g.color, 'stroke-width': 4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
  return svg;
}
function mountTimeGraphs() {
  document.querySelectorAll('[data-timegraph]').forEach(host => {
    const g = TIME_GRAPHS[host.dataset.timegraph];
    if (!host.firstChild && g) host.appendChild(buildTimeGraph(host.dataset.timegraph));
  });
  document.querySelectorAll('[data-timegraph-desc]').forEach(d => {
    const g = TIME_GRAPHS[d.dataset.timegraphDesc];
    if (g && !d.textContent) d.textContent = g.desc;
  });
}

/* A red frame around the "שורה" cells of consecutive table rows (screen 12: the two rows that
   both go to row 12). Drawn with the cells' own borders, so it follows the table exactly. */
function flagTableRows(slot, rows) {
  const trs = slot.querySelectorAll('.sdoc-table tbody tr');
  rows.forEach((r, i) => {
    const td = trs[r] && trs[r].children[1];
    if (!td) return;
    td.classList.add('is-flag');
    if (i === 0) td.classList.add('is-flag-first');
    if (i === rows.length - 1) td.classList.add('is-flag-last');
  });
}

/* ═══════════════════════════════════════════════════════════
   Arrow diagrams (screen 35 …) — live SVG, as the staff documents: the domain oval on the RIGHT
   (purple, "שם"), the range oval on the LEFT (green, "צבע חולצה"), three boxes each, arrows from
   a domain box to a range box. Drawn from the script's pictures (image21 / image22); the colours
   are theirs (content colours, not subject tokens). arrows = [domainIndex, rangeIndex] pairs.
   Fills every [data-diagram="key"]; [data-diagram-desc="key"] gets the spoken description.
   ═══════════════════════════════════════════════════════════ */
const DIAGRAMS = {
  /* image21 — "דיאגרמה א׳": איתי → כחול and אדום (not a function). */
  a: { domainTitle: 'الاسم', rangeTitle: 'لون القميص',
       domain: ['يزن', 'نورا', 'شهد'], range: ['أزرق', 'أحمر', 'أخضر'],
       arrows: [[0, 0], [0, 1], [1, 2], [2, 2]] },
  /* image22 — "דיאגרמה ב׳": one arrow from every name; ירוק gets none (a function). */
  b: { domainTitle: 'الاسم', rangeTitle: 'لون القميص',
       domain: ['زياد', 'آدم', 'ليا'], range: ['أزرق', 'أحمر', 'أخضر'],
       arrows: [[0, 0], [1, 1], [2, 0]] },
  /* image31 (screens 46–47): students → their club. א = a function (דור and טל share ריקוד,
     צילום gets no arrow); ב = not (יעל has no arrow). */
  c46a: { domainTitle: 'الطالب', rangeTitle: 'ناديه',
          domain: ['نبيل', 'وسيم', 'ندى'], range: ['شطرنج', 'رقص', 'تصوير'],
          arrows: [[0, 0], [1, 1], [2, 1]] },
  c46b: { domainTitle: 'الطالب', rangeTitle: 'ناديه',
          domain: ['ماجد', 'سلمى', 'إياد'], range: ['شطرنج', 'رقص', 'تصوير'],
          arrows: [[0, 2], [2, 0]] },
  /* image29 (screen 43's cards): no oval titles in the picture. The texts are the picture's own. */
  s43a: { domainTitle: '', rangeTitle: '',
          domain: ['نور', 'ندى', 'سامي'], range: ['أحمر', 'أزرق', 'أخضر'],
          arrows: [[0, 0], [1, 2], [2, 0]] },
  s43b: { domainTitle: '', rangeTitle: '',
          domain: ['يوسف', 'ريما', 'أمير'], range: ['غيتار', 'الشواطئ', 'قراءة'],
          arrows: [[0, 0], [1, 1], [1, 2], [2, 2]] },
};
const DIAGRAM_INK = { domain: '#5b3ff0', domainFill: '#efecfd', range: '#0d7a5c', rangeFill: '#e2f2ec',
                      arrow: '#7b6f5f', text: '#303030' };   // text = Natural/800, also the oval titles (as .sci-cap)

let arrowDiagramSeq = 0;
function buildArrowDiagram(key) {
  const d = DIAGRAMS[key], c = DIAGRAM_INK, NS = 'http://www.w3.org/2000/svg';
  const W = 440, H = d.domainTitle ? 330 : 286, RX = 100, DX = 340, CY = 150, BW = 112, BH = 52, ROWS = [80, 150, 220];
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const el = (tag, attrs, text) => {
    const n = document.createElementNS(NS, tag);
    Object.keys(attrs).forEach(k => n.setAttribute(k, attrs[k]));
    if (text != null) n.textContent = text;
    svg.appendChild(n);
    return n;
  };
  /* One marker id per drawing: the same diagram may appear twice in a part (screens 46 and 47), and
     url(#id) resolves to the FIRST element with that id — inside a hidden screen it draws nothing. */
  const mid = 'arw-' + key + '-' + (++arrowDiagramSeq);
  const defs = el('defs', {});
  const marker = document.createElementNS(NS, 'marker');
  [['id', mid], ['viewBox', '0 0 10 10'], ['refX', '9'], ['refY', '5'], ['markerWidth', '6'],
   ['markerHeight', '6'], ['orient', 'auto-start-reverse']].forEach(([k, v]) => marker.setAttribute(k, v));
  const tip = document.createElementNS(NS, 'path');
  tip.setAttribute('d', 'M0 0 L10 5 L0 10 Z'); tip.setAttribute('fill', c.arrow);
  marker.appendChild(tip); defs.appendChild(marker);

  [[RX, c.range, c.rangeFill], [DX, c.domain, c.domainFill]].forEach(([cx, ink, fill]) =>
    el('ellipse', { cx, cy: CY, rx: 82, ry: 128, fill, stroke: ink, 'stroke-width': 3 }));
  const box = (cx, cy, ink, label) => {
    el('rect', { x: cx - BW / 2, y: cy - BH / 2, width: BW, height: BH, rx: 14,
                 fill: '#fff', stroke: ink, 'stroke-width': 3 });
    el('text', { x: cx, y: cy + 1, 'text-anchor': 'middle', 'dominant-baseline': 'middle',
                 'font-size': 24, fill: c.text, direction: 'rtl' }, label);
  };
  d.range.forEach((t, i) => box(RX, ROWS[i], c.range, t));
  d.domain.forEach((t, i) => box(DX, ROWS[i], c.domain, t));
  d.arrows.forEach(([from, to]) =>
    el('line', { x1: DX - BW / 2 - 2, y1: ROWS[from], x2: RX + BW / 2 + 6, y2: ROWS[to],
                 stroke: c.arrow, 'stroke-width': 3, 'stroke-linecap': 'round', 'marker-end': 'url(#' + mid + ')' }));
  el('text', { x: RX, y: 314, 'text-anchor': 'middle', 'font-size': 26, 'font-weight': 700,
               fill: c.text, direction: 'rtl' }, d.rangeTitle);
  el('text', { x: DX, y: 314, 'text-anchor': 'middle', 'font-size': 26, 'font-weight': 700,
               fill: c.text, direction: 'rtl' }, d.domainTitle);
  return svg;
}
/* "איתי ← כחול, אדום; נועה ← ירוק; …" as a sentence, for the option's aria-describedby. */
function describeArrowDiagram(key) {
  const d = DIAGRAMS[key];
  const parts = d.domain.map((name, i) => {
    const to = d.arrows.filter(a => a[0] === i).map(a => d.range[a[1]]);
    return to.length ? 'من' + name + ' يخرج سهم إلى' + to.join(' وإلى') : 'من' + name + ' لا يخرج سهم';
  });
  return d.domainTitle + ' ← ' + d.rangeTitle + ': ' + parts.join('; ') + '.';
}
function mountDiagrams() {
  document.querySelectorAll('[data-diagram]').forEach(host => {
    if (!host.firstChild && DIAGRAMS[host.dataset.diagram]) host.appendChild(buildArrowDiagram(host.dataset.diagram));
  });
  document.querySelectorAll('[data-diagram-desc]').forEach(p => {
    if (!p.textContent && DIAGRAMS[p.dataset.diagramDesc]) p.textContent = describeArrowDiagram(p.dataset.diagramDesc);
  });
}

/* ═══════════════════════════════════════════════════════════
   Branch closings (screens 12, 16 …) — HookClosing-02-TextCharacter. The companion is the
   selected character; the verdict icon is the hub's ✓ / ✗ (data-verdict="ok|no").
   ═══════════════════════════════════════════════════════════ */
/* The companion still in a screen's <img id="sN-char"> (closings, screen 23 …). */
function mountCompanion(sid, pose) {
  const img = document.getElementById(sid + '-char');
  if (!img) return;
  const src = characterAsset(pose);
  if (img.getAttribute('src') !== src) img.setAttribute('src', src);
  img.classList.toggle('is-wide-placeholder', selectedCharacter() === 'character-1' && /placeholder/.test(src));
}
function mountClosing(sid) {
  mountCompanion(sid, 'closing');
  const ico = document.getElementById(sid + '-verdict-ico');
  if (ico && !ico.firstChild) ico.innerHTML = HUB_ICON[ico.dataset.verdict] || '';
}

/* ═══════════════════════════════════════════════════════════
   Screen 7 — the checking flowchart (LOCAL VARIANT of AccordionText, see index.html).
   AccordionText's progress model, unchanged: s7Revealed only grows, the Continue gate reads it
   (button + advanceScreen), and re-entry keeps it. Delta: steps open strictly in order, so
   progress is a count, not a set. cfPaint() is the single render — it is also the resume painter.
   ═══════════════════════════════════════════════════════════ */
var s7Revealed = 0;                 // steps opened so far (0–3); monotonic
const CF_STEPS = 3;
RESUME_PLAIN_VARS.push('s7Revealed');

function cfPaint() {
  const scr = document.getElementById('s7');
  if (!scr) return;
  scr.querySelectorAll('.cf-board [data-step]').forEach(el => {
    el.classList.toggle('is-shown', Number(el.dataset.step) <= s7Revealed);
  });
  scr.querySelectorAll('.cf-badge').forEach(b => {
    const n = Number(b.dataset.badge);
    const current = n === s7Revealed + 1, done = n <= s7Revealed;
    b.disabled = !current;
    b.classList.toggle('is-current', current);
    b.classList.toggle('is-later', n > s7Revealed + 1);
    // an opened badge is only a number on its box — the box itself carries 'שלב N' for AT
    if (done) b.setAttribute('aria-hidden', 'true'); else b.removeAttribute('aria-hidden');
  });
  const btn = document.getElementById('s7-continue');
  if (btn) btn.disabled = s7Revealed < CF_STEPS;
}

function cfReveal(step) {
  if (step !== s7Revealed + 1) return;            // strictly in order
  s7Revealed = step;
  cfPaint();
  const box = document.querySelector('#s7 .cf-box[data-step="' + step + '"]');
  if (box) announce(box.textContent.replace(/\s+/g, ' ').trim());
  // the clicked badge is now disabled — move focus on, so keyboard users are not dropped to <body>
  const next = document.querySelector('#s7 .cf-badge[data-badge="' + (step + 1) + '"]');
  (next || document.getElementById('s7-continue'))?.focus();
  try { scheduleResumeSave(); } catch (e) {}
}

/* ═══════════════════════════════════════════════════════════
   Screen 8 — the documents hub (script slides 8 / 13 / 17 / 22 = one screen, four states).
   The learner checks the three documents in any order; each branch returns here from its closing
   screen, which marks that document checked. The verdict on each card is the document's own
   (the table is a function, the other two are not) — exactly what slides 13 / 17 / 22 draw.
   ═══════════════════════════════════════════════════════════ */
var s8Done = { table: false, arrows: false, verbal: false };   // monotonic; resume-persisted
RESUME_PLAIN_VARS.push('s8Done');

const HUB = {
  table:  { name: 'الفريق 1: جدول',          entry: 9,  closing: 12, isFunction: true  },
  arrows: { name: 'الفريق 2: مخطط بالأسهم',  entry: 14, closing: 16, isFunction: false },
  verbal: { name: 'الفريق 3: وصف كلامي',    entry: 18, closing: 21, isFunction: false },
};
/* [body, instruction] per number of checked documents — the script's own copy, slide by slide.
   ⚠️ Slide 17 reads "הגיעה הזמן" (sic) — kept as authored; raised with the producer. */
const HUB_TEXT = [
  ['طلب منكم مدير الحفل فحص التقارير التي أرسلها المنظّمون، وتحديد هل الحديث هو عن دوال.',
   'اضغطوا على المستند الذي تريدون البدء به:'],                                  // slide 8
  ['', 'اضغطوا على المستند التالي الذي تريدون فحصه:'],                            // slide 13
  ['', 'حان وقت الفحص الأخير، اضغطوا على المستند الذي لم تفحصوه بعد:'],         // slide 17
  ['', 'أحسنتم! اكتشفنا الأخطاء، والآن يصبح مسح التذاكر سليمًا!'],     // slide 22
];
/* ✓ / ✗ = the script's own glyphs (slides 13/17/22) WITHOUT the checkbox square and cropped to
   the mark, so they render larger (producer, 2026-10-14; also on 12/16/21), recoloured to
   Feedback/Correct/300 and Feedback/Incorrect/300; file = the Figma PlaylistView file icon. */
const HUB_ICON = {
  /* ok: a stroked tick with round ends (producer 2026-10-29) */
  ok:   '<svg class="hub-mark" viewBox="29 29 38 38" aria-hidden="true"><path d="M33 49.5 41.5 58 63 36.5" fill="none" stroke="#609E12" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  /* no: the 720 UI Templates "correct/incorrect icon" X — round ends, #B20010 (producer 2026-11-01) */
  no:   '<svg class="hub-mark" viewBox="-2.5 -2.5 19 19" aria-hidden="true"><path d="M13.6743 0.325691C13.4657 0.117151 13.1828 0 12.8879 0C12.5929 0 12.31 0.117151 12.1014 0.325691L7 5.42709L1.8986 0.325691C1.69 0.117151 1.40711 0 1.11215 0C0.817183 0 0.534294 0.117151 0.325691 0.325691C0.117151 0.534294 0 0.817183 0 1.11215C0 1.40711 0.117151 1.69 0.325691 1.8986L5.42709 7L0.325691 12.1014C0.117151 12.31 0 12.5929 0 12.8879C0 13.1828 0.117151 13.4657 0.325691 13.6743C0.534294 13.8829 0.817183 14 1.11215 14C1.40711 14 1.69 13.8829 1.8986 13.6743L7 8.57291L12.1014 13.6743C12.31 13.8829 12.5929 14 12.8879 14C13.1828 14 13.4657 13.8829 13.6743 13.6743C13.8829 13.4657 14 13.1828 14 12.8879C14 12.5929 13.8829 12.31 13.6743 12.1014L8.57291 7L13.6743 1.8986C13.8829 1.69 14 1.40711 14 1.11215C14 0.817183 13.8829 0.534294 13.6743 0.325691Z" fill="#B20010"/></svg>',
  file: '<svg viewBox="-3.5 0 30 30.0204" aria-hidden="true"><path d="M3.60204 0.75H19.398C20.9731 0.75 22.25 2.0269 22.25 3.60204V29.2704H0.75V3.60204C0.75 2.0269 2.0269 0.75 3.60204 0.75Z" fill="currentColor" stroke="currentColor" stroke-width="1.5"/><path d="M17.2041 5.7961H5.79598V7.5512H17.2041V5.7961Z" fill="white" stroke="white"/><path d="M17.2041 11.9388H5.79598V13.6939H17.2041V11.9388Z" fill="white" stroke="white"/><path d="M17.2039 18.0818H10.1834V19.8369H17.2039V18.0818Z" fill="white" stroke="white"/></svg>',
};

function hubCount() { return Object.keys(HUB).filter(k => s8Done[k]).length; }

function hubPaint() {
  const scr = document.getElementById('s8');
  if (!scr) return;
  const [body, instr] = HUB_TEXT[hubCount()];
  document.getElementById('s8-body').textContent = body;
  document.getElementById('s8-instr').textContent = instr;
  scr.querySelectorAll('.hub-card').forEach(card => {
    const k = card.dataset.doc, cfg = HUB[k], done = !!s8Done[k];
    const status = !done ? 'للفحص' : (cfg.isFunction ? 'هذه دالة' : 'هذه ليست دالة');
    card.querySelector('.hub-status').textContent = status;
    card.querySelector('.hub-ico').innerHTML = HUB_ICON[!done ? 'file' : (cfg.isFunction ? 'ok' : 'no')];
    card.classList.toggle('is-done', done);
    card.querySelector('.hub-open').setAttribute('aria-label', cfg.name + '. ' + (done ? 'تمّ فحص: ' : '') + status);
  });
  /* Continue exists only in the last state (slide 22 is the only one of the four that carries
     "המשך"); before that it is hidden, not shown disabled (producer 2026-10-11). */
  const btn = document.getElementById('s8-continue');
  if (btn) {
    const all = hubCount() >= Object.keys(HUB).length;
    btn.disabled = !all;
    btn.classList.toggle('hidden', !all);
  }
}

function hubOpen(k) {
  if (HUB[k]) goTo(HUB[k].entry);
}

/* ═══════════════════════════════════════════════════════════
   Shared feedback-popup placement + drag (scale-aware) — verbatim from probability-20.
   ═══════════════════════════════════════════════════════════ */
const CANVAS_W = 1280, CANVAS_H = 710, BOTTOM_BAR_H = 74;

function getAppScale() {
  const app = document.getElementById('app');
  const m = app.style.transform.match(/scale\(([^)]+)\)/);
  return m ? parseFloat(m[1]) : 1;
}
function clampPopupPosition(x, y, popupEl) {
  const w = popupEl.offsetWidth, h = popupEl.offsetHeight;
  return {
    x: Math.min(Math.max(x, 0), CANVAS_W - w),
    y: Math.min(Math.max(y, 0), (CANVAS_H - BOTTOM_BAR_H) - h),
  };
}
function resetPopupPosition(popup) {
  // floats above the bottom-bar buttons, beside the answers.
  // data-anchor="low": the image column sits top-left, so the popup opens low, under it.
  if (popup.dataset.anchor === 'low') {
    popup.style.right = ''; popup.style.left = '24px';
    popup.style.top = 'auto'; popup.style.bottom = '80px';
    return;
  }
  if (popup.dataset.anchor === 'right') {
    popup.style.left = 'auto'; popup.style.right = '24px';
    popup.style.top = 'auto'; popup.style.bottom = '130px';
    return;
  }
  popup.style.right  = '';
  popup.style.left   = '24px';
  popup.style.top    = 'auto';
  popup.style.bottom = '130px';
}

let mcqDragPopup = null, mcqDragOffX = 0, mcqDragOffY = 0;
function mcqPopupPointerDown(e, popupId) {
  if (e.target.closest('.popup-action')) return;   // an action button is not a drag handle
  const popup = document.getElementById(popupId);
  const app   = document.getElementById('app');
  if (!popup || !app) return;
  mcqDragPopup = popup;
  const scale = getAppScale();
  const canvasX = (e.clientX - (parseFloat(app.style.left) || 0)) / scale;
  const canvasY = (e.clientY - (parseFloat(app.style.top)  || 0)) / scale;
  const topPx = parseFloat(popup.style.top);
  const popupTop = isNaN(topPx) ? popup.offsetTop : topPx;
  const leftPx = parseFloat(popup.style.left);                  // 'auto' on a right-anchored popup
  const popupLeft = isNaN(leftPx) ? popup.offsetLeft : leftPx;
  popup.style.top    = popupTop + 'px';
  popup.style.bottom = 'auto';
  popup.style.left   = popupLeft + 'px';
  popup.style.right  = 'auto';
  mcqDragOffX = canvasX - popupLeft;
  mcqDragOffY = canvasY - popupTop;
  e.preventDefault();
}
window.addEventListener('pointermove', e => {
  if (!mcqDragPopup) return;
  // a move with no button held ends the drag (_global-components.md → "Drag lifecycle", rule 2)
  if (e.buttons === 0) { mcqDragPopup = null; return; }
  const app = document.getElementById('app');
  if (!app) return;
  const scale = getAppScale();
  const rawX = (e.clientX - (parseFloat(app.style.left) || 0)) / scale - mcqDragOffX;
  const rawY = (e.clientY - (parseFloat(app.style.top)  || 0)) / scale - mcqDragOffY;
  const c = clampPopupPosition(rawX, rawY, mcqDragPopup);
  mcqDragPopup.style.left = c.x + 'px';
  mcqDragPopup.style.top  = c.y + 'px';
});
window.addEventListener('pointerup',     () => { mcqDragPopup = null; });
window.addEventListener('pointercancel', () => { mcqDragPopup = null; });

/* ═══════════════════════════════════════════════════════════
   Statement assessment (screens 9 …) — LOCAL VARIANT of TrueFalseQuestion (see index.html).
   Each screen asks one or more statements; each statement is a single-select row of pills.
   "צדקתי?" opens once every row has a pick. ONE attempt (script: "אפשרות מענה אחת"): the check
   resolves the question — every row shows its correct pill (green) and any wrong pick (red),
   the popup opens, and the button becomes "המשך". The outcome is correct only when every row
   is. No hint ("ללא רמז"). Terminal-wrong title = authored line + SCQ_REVEAL_LINE
   (_question-template-defaults.md → "Terminal-incorrect title carries a fixed second line").
   saqPaint() is the single render — live, on re-entry and on resume.
   ═══════════════════════════════════════════════════════════ */
const SCQ_REVEAL_LINE = 'الإجابة الصحيحة معروضة.';

/* ─── Shared feedback copy + popup rendering (every engine: SAQ, SCQ, MCQ, DDC) ───
   _question-template-defaults.md → "Feedback: shared explanation":
   - retry (non-final wrong): title "התשובה אינה נכונה." + body "שננסה שוב?" — or, on a multi-unit
     question with at least one judged unit right, "התשובה אינה נכונה במלואה." (decided per attempt,
     from the answer being judged). A config's own retryTitle / retryBody (script-authored) wins;
     no screen authors one today.
   - final wrong, solution view: the authored first line (or the partial line, same rule, judged on
     the answer snapshot) + the solution line — "התשובה הנכונה מוצגת." for one revealed answer,
     "התשובות הנכונות מופיעות כעת." when several are revealed (slots, rows, picks, cells).
   Screen readers hear every opening through the shared announcer (#a11y-announcer, announce()),
   never through a display:none live region being un-hidden (stem accessibility.md). */
const REVEAL_LINE_MANY = 'الإجابات الصحيحة تظهر الآن.';
const RETRY_TITLE = 'الإجابة غير صحيحة.';
const PARTIAL_TITLE = 'الإجابة ليست صحيحة بالكامل.';
const RETRY_BODY = ['هل نحاول مجددًا؟'];
function fbRetryCfg(q, partial) {
  return { bg: '#ffdbdc', title: q.retryTitle || (partial ? PARTIAL_TITLE : RETRY_TITLE), body: q.retryBody || RETRY_BODY };
}
/* mine: the View My Answer view shows the learner's own answer, so the reveal line ("התשובות הנכונות
   מופיעות כעת") is left empty there — kept as an empty second line so the toggle still swaps it in place
   (producer 2026-11-08). */
function fbWrongTitle(q, partial, many, mine) {
  return (partial ? PARTIAL_TITLE : q.wrongTitle) + (q.noRevealLine ? '' : '<br>' + (mine ? '' : many ? REVEAL_LINE_MANY : SCQ_REVEAL_LINE));
}
/* Popup motion (animation-system, unit-js/motion.js): every .scq-popup carries .m-popup, so a real
   open — or new content written into an open popup — fades in. Two guards keep the fade from
   replaying when nothing meaningful changed:
   - a repaint of an open popup with the same content writes nothing (innerHTML writes are what the
     popup observer treats as a content change, even when the string is identical);
   - a View My Answer toggle swaps only the parts that differ — the title's second line and the
     action label, both [data-m-swap] — through Motion.swap; the popup stays at full opacity
     (DECISIONS → "Partial element swap"; _global-components → View My Answer Toggle,
     swapFeedbackView). Any guard miss falls back to the full render, which is always safe. */
function fbSplitTitle(title) {     // 'line 1<br>line 2' → { l1, l2 }; l2 is null for a one-line title
  const parts = title.split(/<br\s*\/?>/i);
  return { l1: parts[0], l2: parts.length > 1 ? parts.slice(1).join('<br>') : null };
}
function fbSwapPart(el, html) {
  // Motion.swap ignores a call whose html equals the element's CURRENT content; during a rapid
  // double toggle that is the old content still on screen while the first swap's write is pending —
  // cancel that pending write, so the element ends on what the latest view asks for.
  if (el.innerHTML === html) { clearTimeout(el._mSwapTimer); el.getAnimations().forEach(a => a.cancel()); return; }
  Motion.swap(el, html);
}
function swapFeedbackView(popup, type, cfg, bodyHtml) {
  if (!window.Motion || !Motion.swap || popup.classList.contains('hidden') || !popup._fb) return false;
  const t = fbSplitTitle(cfg.title);
  if (popup._fb.type !== type || popup._fb.l1 !== t.l1 || popup._fb.body !== bodyHtml || t.l2 === null || !cfg.action) return false;
  const l2El = popup.querySelector('.scq-popup-title [data-m-swap]');
  const actEl = popup.querySelector('.scq-popup-actions .popup-action [data-m-swap]');
  if (!l2El || !actEl) return false;
  fbSwapPart(l2El, t.l2);
  actEl.setAttribute('data-label', cfg.action);   // the width-reserving copy (attribute: not observed)
  fbSwapPart(actEl, '<span>' + cfg.action + '</span>');
  popup._fb.html = null;                          // the full-render cache no longer describes the DOM
  return true;
}
/* Fill and open sN-popup. keepPos: an open popup stays where the learner dragged it (a view swap);
   every fresh open resets it to its anchor. toggleFn: the View My Answer action, if any. */
function fbShow(sid, type, cfg, keepPos, toggleFn) {
  const popup = document.getElementById(sid + '-popup');
  if (!popup) return;
  const wasHidden = popup.classList.contains('hidden');
  popup.dataset.type = type;
  popup.style.background = cfg.bg;
  if (!(keepPos && !wasHidden)) resetPopupPosition(popup);
  const bodyHtml = cfg.body.map(x => '<p>' + x + '</p>').join('');
  const toggle = !!(cfg.action && toggleFn);
  if (!(toggle && swapFeedbackView(popup, type, cfg, bodyHtml))) {
    const t = fbSplitTitle(cfg.title);
    // A popup with the toggle marks its changing parts for Motion.swap; other popups keep the plain title.
    const titleHtml = toggle && t.l2 !== null ? t.l1 + '<br><span data-m-swap>' + t.l2 + '</span>' : cfg.title;
    const actHtml = toggle
      ? '<button class="popup-action" type="button" onclick="' + toggleFn + '(\'' + sid + '\')"><span class="nav-label" data-m-swap data-label="' + cfg.action + '"><span>' + cfg.action + '</span></span></button>'
      : '';
    const html = titleHtml + '|' + bodyHtml + '|' + actHtml;
    if (wasHidden || !popup._fb || popup._fb.html !== html) {   // an identical repaint writes nothing
      document.getElementById(sid + '-popup-title').innerHTML = titleHtml;
      document.getElementById(sid + '-popup-body').innerHTML = bodyHtml;
      const act = document.getElementById(sid + '-popup-actions');
      if (act) { act.innerHTML = actHtml; act.hidden = !toggle; }
    }
    popup._fb = { type: type, l1: t.l1, body: bodyHtml, html: html };
  }
  popup.classList.remove('hidden');
  const tmp = document.createElement('div');
  tmp.innerHTML = cfg.title.replace(/<br\s*\/?>/gi, ' ') + ' ' + cfg.body.join(' ');
  announce(tmp.textContent.replace(/\s+/g, ' ').trim());
}
function fbHide(sid) {
  const popup = document.getElementById(sid + '-popup');
  if (popup) { popup.classList.add('hidden'); delete popup.dataset.type; }
}

const SAQ = {
  /* s9 — table branch, step 1 (script slide 9). The two bodies are identical in the script. */
  s9: { correct: { domain: 'tickets', range: 'rows' },
        correctTitle: 'صحيح!',
        wrongTitle: 'هذا خطأ، وهذا أمر طبيعي تمامًا، فهكذا بالضبط نتعلّم.',
        body: ['المجال هو مجموعة القيم التي يمكن تعويضها كمُدخل، وفي هذه الحالة هي أرقام التذاكر. المدى هو مجموعة القيم التي نحصل عليها كمُخرج، وفي هذه الحالة هي أرقام الصفوف التي خُصّصت لها التذاكر.'] },
  /* s10 — table branch, step 2 (script slide 10). The notes' "חיווי כמו הבהוב או מעבר עכבר" is
     met by the pills' hover fill only — no blinking (producer 2026-10-11). */
  s10: { correct: { all: 'yes' },
         correctTitle: 'صحيح!',
         wrongTitle: 'هذا خطأ، وهذا أمر طبيعي تمامًا، فهكذا بالضبط نتعلّم.',
         body: ['كل رقم تذكرة في المجال يلائمه صف واحد في المدى. لنتابع الفحص.'] },
  /* s11 — table branch, step 3 (script slide 11). Bold as in the slide. */
  s11: { correct: { one: 'yes' },
         correctTitle: 'صحيح!',
         wrongTitle: 'هذا خطأ، وهذا أمر طبيعي تمامًا، فهكذا بالضبط نتعلّم.',
         body: ['كل رقم تذكرة يلائمه صف واحد فقط، ومن هنا نستنتج أن الملائمة <strong>هي دالة.</strong>'] },
  /* s14 — arrows branch, step 1 (script slide 14): slide 9's question; the body adds
     "נמשיך לשלב הבא." as authored. */
  s14: { correct: { domain: 'tickets', range: 'rows' },
         correctTitle: 'صحيح!',
         wrongTitle: 'هذا خطأ، وهذا أمر طبيعي تمامًا، فهكذا بالضبط نتعلّم.',
         body: ['المجال هو مجموعة القيم التي يمكن تعويضها كمُدخل، وفي هذه الحالة هي أرقام التذاكر. المدى هو مجموعة القيم التي نحصل عليها كمُخرج، وفي هذه الحالة هي أرقام الصفوف التي خُصّصت لها التذاكر. لننتقل إلى المرحلة التالية.'] },
  /* s15 — arrows branch, step 2 (script slide 15). Correct = NO (the feedback and the slide's
     green "לא"; the notes' "כן" is stale — raised). Bold as in the slide. */
  s15: { correct: { all: 'no' },
         correctTitle: 'صحيح!',
         wrongTitle: 'هذا خطأ، وهذا أمر طبيعي تمامًا، فهكذا بالضبط نتعلّم.',
         body: ['التذكرتان <bdi>204</bdi> و<bdi>206</bdi> لا يلائمهما أي صف. وبما أنه ليس لكل عنصر في المجال عنصر في المدى،',
                '<strong>الملائمة ليست دالة.</strong>'] },
  /* s18 — verbal branch, step 1 (script slide 18): slide 14's question and feedback. */
  s18: { correct: { domain: 'tickets', range: 'rows' },
         correctTitle: 'صحيح!',
         wrongTitle: 'هذا خطأ، وهذا أمر طبيعي تمامًا، فهكذا بالضبط نتعلّم.',
         body: ['المجال هو مجموعة القيم التي يمكن تعويضها كمُدخل، وفي هذه الحالة هي أرقام التذاكر. المدى هو مجموعة القيم التي نحصل عليها كمُخرج، وفي هذه الحالة هي أرقام الصفوف التي خُصّصت لها التذاكر. لننتقل إلى المرحلة التالية.'] },
  /* s19 — verbal branch, step 2 (script slide 19). */
  s19: { correct: { all: 'yes' },
         correctTitle: 'صحيح!',
         wrongTitle: 'هذا خطأ، وهذا أمر طبيعي تمامًا، فهكذا بالضبط نتعلّم.',
         body: ['كل رقم تذكرة في المجال يظهر له صف ملائم. لننتقل إلى المرحلة الثالثة.'] },
  /* s20 — verbal branch, step 3 (script slide 20): overlapping ranges, so NO. Bold as in the slide. */
  s20: { correct: { one: 'no' },
         correctTitle: 'صحيح!',
         wrongTitle: 'هذا خطأ، وهذا أمر طبيعي تمامًا، فهكذا بالضبط نتعلّم.',
         body: ['هناك تداخل بين نطاقات التذاكر، فمثلًا التذكرة <bdi>310</bdi> تظهر في الصف <bdi>1</bdi> وفي الصف <bdi>2</bdi> أيضًا.',
                'لذلك هناك تذاكر يلائمها أكثر من صف واحد <strong>وهذه ليست دالة.</strong>'] },
};
/* s38 — practice question 1 (script slide 38): a number row (the arrows of a function on the
   four children: 4) and two yes/no rows. TWO attempts (the template default — the notes give none).
   inputs: rows answered in a ValueInputQuestion field (.saq-input) rather than pills. */
SAQ.s38 = { correct: { count: '4', two: 'yes', claim: 'yes' }, inputs: ['count'], maxAttempts: 2,
            practice: true,
            correctTitle: 'صحيح جدًا!',
            wrongTitle: 'هذا خطأ، لنفهم السبب.',
            body: ['يخرج في الدالة من كل عنصر في المجال سهم واحد بالضبط. لذلك يكون فيها <bdi>4</bdi> أسهم، وعددها يساوي عدد العناصر في المجال.'] };

/* s41 — practice question 4, part א (script slide 41): "מי צודק?" — מאיה. One attempt, no hint
   (the notes). The two feedback bodies are the same text in the script. */
SAQ.s41 = { correct: { who: 'maya' }, maxAttempts: 1,
            correctTitle: 'صحيح!',
            wrongTitle: 'هذا خطأ، لنتعلم منه:',
            body: ['ريم محقّة: الطلاب هم المجال والكاميرات هي المدى. <br>لكل طالب كاميرا واحدة، ولذلك هذه دالة.',
                   'لا معنى للكاميرات التي بقيت في الخزانة.'] };

/* s57 — component 4, question 1 (script slide 57): the dictionary page, three כן/לא rows. The
   feedback: English → its Hebrew translation is NOT a function (bank, bar, bat, bear have two);
   English → its number of letters is; Hebrew → the English word it translates is. ONE attempt
   (QTD "True/False with two options per statement", producer 2026-10-13), the hint shown on the slide. */
SAQ.s57 = { correct: { trans: 'no', letters: 'yes', reverse: 'yes' }, maxAttempts: 1,
            noToggle: true,   // no View My Answer here (producer 2026-11-08): the pills show both answers at once
            correctTitle: 'صحيح!',
            wrongTitle: 'هذا خطأ، وكل خطأ هو خطوة إلى الأمام في الطريق.',
            body: ['لبعض الكلمات الإنجليزية ترجمتان بالعربية، ولذلك الملائمة الأولى ليست دالة.',
                   'بالمقابل، لكل كلمة عدد واحد فقط من الحروف، وفي الاتجاه المعاكس كل ترجمة عربية في الصورة تلائم هنا كلمة إنجليزية واحدة، ولذلك الملائمتان الأخريان هما دالتان.'] };

/* s71 — component 5, the climax question part ד (script slide 71): one כן/לא row, "לא". ONE attempt
   (QTD "True/False with two options per statement": two options per statement). */
SAQ.s71 = { correct: { still: 'no' }, maxAttempts: 1,
            correctTitle: 'صحيح!',
            wrongTitle: 'هذا خطأ، من الممتاز أنكم حاولتم، والآن يمكن أن نكون أكثر دقة.',
            body: ['يمكن في الاتجاه المعاكس أن يلائم صف واحد عدة تذاكر. لذلك الملائمة «صف ← تذكرة» ليست دالة.'] };
/* s72 — part ה (script slide 72): "SingleChoiceQuestion - ImageOptions", "צדקתי יהיה זמין ללחיצה רק אחרי
   בחירה של גרף + תשובה", "גרף ב' + מסיח ימני". Two choices under one check = the statement engine
   with two rows: the graph cards and the four explanations. Two attempts (template default); a
   retry marks every judged row ✓/✗ (QTD "Per-answer verdict"). */
SAQ.s72 = { correct: { graph: 'b', why: 'two' }, maxAttempts: 1,   /* producer 2026-11-26: one attempt */
            correctTitle: 'صحيح!',
            wrongTitle: 'هذا خطأ، وهو جزء طبيعي من عملية التعلّم.',
            body: ['الرسم البياني ب لا يمكن أن يصف عدد الأشخاص في المجمّع، لأن هناك وقتًا معيّنًا تلائم فيه الساعةَ نفسها أعدادٌ مختلفة من الأشخاص.'] };

/* s79 — component 6, part ב (script slide 79): one כן/לא row, "לא". ONE attempt (QTD "True/False with two options per statement"). */
SAQ.s79 = { correct: { still: 'no' }, maxAttempts: 1,
            correctTitle: 'صحيح!',
            wrongTitle: 'هذا خطأ، لنتعلم منه:',
            body: ['يمكن في الاتجاه المعاكس أن تلائم منطقة واحدة عدة أساور، ولذلك الملائمة «منطقة ← سوار» ليست دالة.'] };

/* Learner state per screen: { picks: {row: value}, attempts, done, ok, lastWrong, view }.
   Resume-persisted. lastWrong = the picks snapshot of a non-final wrong attempt (retry gate);
   view = 'solution' | 'answer' on a resolved-wrong screen with a number row (View My Answer). */
var saqState = {};
RESUME_PLAIN_VARS.push('saqState');

function saqSt(sid) {
  return saqState[sid] || (saqState[sid] = { picks: {}, attempts: 0, done: false, ok: null, lastWrong: null, view: 'solution' });
}
function saqNorm(v) { return String(v == null ? '' : v).replace(/[\s,]/g, ''); }
function saqRowOk(q, st, r) {
  return (q.inputs || []).indexOf(r) !== -1 ? Number(saqNorm(st.picks[r])) === Number(q.correct[r]) && saqNorm(st.picks[r]) !== ''
                                            : st.picks[r] === q.correct[r];
}
function saqAllPicked(sid) {
  const st = saqSt(sid);
  return Object.keys(SAQ[sid].correct).every(r => saqNorm(st.picks[r]) !== '');
}
function saqSnapshot(st) { return JSON.stringify(st.picks); }
function saqInRetry(st) { return !st.done && st.attempts > 0 && st.lastWrong === saqSnapshot(st); }

/* The judged picks of the last non-final wrong attempt (null outside a retry), and whether row r still
   holds its judged value — its ✓/✗ shows only then (QTD "Per-answer verdict after a non-final wrong
   attempt": the mark clears as soon as that row changes). */
function saqJudged(st) { return !st.done && st.attempts > 0 && st.lastWrong ? JSON.parse(st.lastWrong) : null; }
function saqRowJudged(st, judged, r) {
  return !!judged && saqNorm(st.picks[r]) !== '' && saqNorm(st.picks[r]) === saqNorm(judged[r]);
}
/* Partly right (QTD "Wrong-answer title when the answer is partly right"): a multi-row question with at
   least one row right in the answer being judged (st.picks — the reveal never overwrites them). */
function saqPartial(sid) {
  const q = SAQ[sid], st = saqSt(sid), rows = Object.keys(q.correct);
  return rows.length > 1 && rows.some(r => saqRowOk(q, st, r));
}

/* The side document sits with its centre on the answer rows' centre (producer 2026-10-29). The
   rows' height differs per screen (step-box length, one row or two), so it is measured on entry.
   offsetTop, not getBoundingClientRect: unaffected by scaleApp() and by reveal transforms. */
function saqAlignImg(sid) {
  const scr = document.getElementById(sid);
  const img = scr && scr.querySelector('.saq-stage > .saq-img');
  const col = img && scr.querySelector('.saq-stage > .saq-col');
  const rows = col && col.querySelector('.saq-rows');
  if (!rows) return;
  const place = () => {
    const mid = col.offsetTop + rows.offsetTop + rows.offsetHeight / 2;
    img.style.top = Math.max(0, Math.round(mid - img.offsetHeight / 2)) + 'px';
  };
  place();
  if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(place);
}

/* openPopup: the popup opens only when asked — on the check, a View My Answer swap, or a return via
   Back to a resolved screen (goBack → reopenFeedback). A repaint never opens a hidden popup, so a
   dismissed retry popup stays dismissed (one-way), and entering a screen never reopens it. */
function saqPaint(sid, openPopup, keepPos) {
  const q = SAQ[sid], scr = document.getElementById(sid);
  if (!q || !scr) return;
  const st = saqSt(sid), retry = saqInRetry(st), judged = saqJudged(st);
  if (QPROG[sid]) renderQprog(sid);   // the strip shows a resolved question at once (as probability-20)
  scr.querySelectorAll('.saq-opts[data-row]').forEach(row => {
    const r = row.dataset.row, rowOk = saqRowOk(q, st, r), marked = saqRowJudged(st, judged, r);
    /* Resolved wrong (View My Answer): the 'solution' view marks only the right pill, the 'answer' view
       only the learner's pick, ✓ or ✗ (producer 2026-11-02). A resolved-correct screen marks the picks;
       a noToggle screen marks both at once — the right pill ✓ and a wrong pick ✗. */
    const solution = st.done && !st.ok && st.view !== 'answer' && !q.noToggle;
    row.querySelectorAll('.saq-opt').forEach(o => {
      const picked = st.picks[r] === o.dataset.opt;
      const isRight = q.correct[r] === o.dataset.opt;
      o.setAttribute('aria-checked', picked ? 'true' : 'false');
      o.classList.toggle('selected', picked && !st.done && !marked);
      o.classList.toggle('correct', (st.done && (solution ? isRight : picked && isRight)) || (marked && picked && rowOk));
      o.classList.toggle('wrong',   (st.done && !solution && picked && !isRight) || (marked && picked && !rowOk));
      o.disabled = st.done;
    });
  });
  /* Number rows (ValueInputQuestion field): during a retry the judged field shows ✓/✗ until it is
     edited; a resolved-wrong field shows the correct value ('solution' view) or the learner's own
     ('answer' view). The field's value is never rewritten while the learner is typing in it. */
  scr.querySelectorAll('.saq-input[data-row]').forEach(inp => {
    const r = inp.dataset.row, rowOk = saqRowOk(q, st, r), marked = saqRowJudged(st, judged, r);
    const field = inp.closest('.viq-field'), ico = field && field.querySelector('.viq-ico');
    const showSolution = st.done && !rowOk && st.view !== 'answer';
    const value = showSolution ? q.correct[r] : (st.picks[r] || '');
    if (inp.value !== value && document.activeElement !== inp) inp.value = value;
    const good = (st.done && (rowOk || showSolution)) || (marked && rowOk);
    const bad = (st.done && !rowOk && !showSolution) || (marked && !rowOk);
    if (field) { field.classList.toggle('correct', good); field.classList.toggle('wrong', bad); }
    if (ico) ico.hidden = !(good || bad);
    inp.readOnly = st.done;
    inp.setAttribute('aria-invalid', bad ? 'true' : 'false');
  });
  const chk = document.getElementById(sid + '-check');
  if (chk) {
    setNavLabel(chk, st.done ? 'متابعة' : 'هل إجابتي صحيحة؟');
    chk.disabled = !st.done && (!saqAllPicked(sid) || retry);
  }
  const popup = document.getElementById(sid + '-popup');
  if (!popup) return;
  const type = st.done ? (st.ok ? 'correct' : 'wrong') : retry ? 'retry' : null;
  if (!type) { fbHide(sid); return; }
  if (popup.classList.contains('hidden') && !openPopup) return;
  if (!openPopup && popup.dataset.type === type) return;   // keep a dragged popup in place
  saqShowPopup(sid, type, keepPos);
}

function saqShowPopup(sid, type, keepPos) {   // keepPos: as ddcShowPopup
  const q = SAQ[sid], st = saqSt(sid);
  type = type || (st.ok ? 'correct' : 'wrong');
  /* Every resolved-wrong screen has the toggle: the reveal shows the right answers only (number fields
     overwritten, pills marked on the right one), the learner's own come back with it (producer 2026-11-02). */
  const toggle = type === 'wrong' && !q.noToggle;
  const partial = type !== 'correct' && saqPartial(sid), many = Object.keys(q.correct).length > 1;
  const cfg = {
    retry:   fbRetryCfg(q, partial),
    correct: { bg: '#edf8ed', title: q.correctTitle, body: q.body },               // Feedback/Correct/100
    wrong:   { bg: '#ffdbdc', title: fbWrongTitle(q, partial, many, st.view === 'answer'), body: q.body,   // Incorrect/200
               action: toggle ? (st.view === 'answer' ? 'الإجابة الصحيحة' : 'الانتقال إلى إجابتي') : '' },
  }[type];
  fbShow(sid, type, cfg, keepPos, 'saqToggleView');
}
function saqToggleView(sid) {       // pure view switch — never touches attempts/done/reporting
  const st = saqSt(sid);
  if (!st.done) return;
  st.view = st.view === 'answer' ? 'solution' : 'answer';
  saqPaint(sid, true, true);
  try { scheduleResumeSave(); } catch (e) {}
}

function saqPick(btn) {
  const scr = btn.closest('.screen'), sid = scr && scr.id;
  if (!SAQ[sid] || saqSt(sid).done) return;
  saqSt(sid).picks[btn.closest('[data-row]').dataset.row] = btn.dataset.opt;
  saqPaint(sid);
  try { scheduleResumeSave(); } catch (e) {}
}
/* A number field: digits only (the answer is a count). */
function saqType(inp) {
  const scr = inp.closest('.screen'), sid = scr && scr.id;
  if (!SAQ[sid] || saqSt(sid).done) return;
  const clean = inp.value.replace(/[^\d]/g, '');
  if (clean !== inp.value) inp.value = clean;
  saqSt(sid).picks[inp.dataset.row] = clean;
  saqPaint(sid);
  try { scheduleResumeSave(); } catch (e) {}
}
/* First-attempt retry feedback dismissal (_global-components.md): focusing a number field is an
   answer-editing action — the retry popup goes (correct / final feedback never does). */
document.addEventListener('focusin', e => {
  const inp = e.target && e.target.closest && e.target.closest('.saq-input');
  const scr = inp && inp.closest('.screen'), sid = scr && scr.id;
  if (!sid || !SAQ[sid] || saqSt(sid).done) return;
  const popup = document.getElementById(sid + '-popup');
  if (popup && popup.dataset.type === 'retry') fbHide(sid);
});
/* Radiogroup keyboard: arrows move between the two pills of a row (and pick, as radios do). */
document.addEventListener('keydown', e => {
  const o = e.target && e.target.closest && e.target.closest('.saq-opt');
  if (!o || o.disabled || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
  e.preventDefault(); e.stopPropagation();
  const opts = [...o.closest('.saq-opts').querySelectorAll('.saq-opt')];   // the row (s72's cards sit in wrappers)
  const step = e.key === 'ArrowLeft' ? 1 : -1;                // RTL: left = next
  const next = opts[(opts.indexOf(o) + step + opts.length) % opts.length];
  next.focus(); saqPick(next);
}, true);
/* Enter in a number field checks, as the check button would. */
document.addEventListener('keydown', e => {
  const inp = e.target && e.target.closest && e.target.closest('.saq-input');
  if (!inp || e.key !== 'Enter') return;
  const sid = inp.closest('.screen').id;
  const chk = document.getElementById(sid + '-check');
  if (chk && !chk.disabled) { e.preventDefault(); saqCheck(sid); }
});

function saqCheck(sid) {
  const q = SAQ[sid], st = saqSt(sid);
  if (st.done) { advanceScreen(); return; }
  if (!saqAllPicked(sid) || saqInRetry(st)) return;
  st.attempts++;
  const ok = Object.keys(q.correct).every(r => saqRowOk(q, st, r));
  const last = ok || st.attempts >= (q.maxAttempts || 1);
  /* one verdict per catalogue question the rows answer (22-scoring.js xapiReportScreen, part's XAPI_SCREEN_Q) */
  try { xapiReportScreen(sid, ok, last, { picks: st.picks, rowOk: r => saqRowOk(q, st, r) }); }
  catch (e) { console.error('[xAPI] ' + sid, e); }
  if (last) { st.done = true; st.ok = ok; st.view = 'solution'; }
  else st.lastWrong = saqSnapshot(st);
  saqPaint(sid, true);
  syncHintButton(sid);
  try { flushResumeSave(); } catch (e) {}
}

/* ═══════════════════════════════════════════════════════════
   Single choice — SCQ (720-templates → SingleChoiceQuestion.md), the probability-20 engine
   (scqSelect / scqCheck) with its state moved into scqState so that one painter, scqPaint, draws
   it live, on re-entry and on resume (as saqPaint). Options are any [role=radio][data-id] inside
   the screen's .scq-answers — text pills (.scq-opt) or picture cards (.sci-opt, screen 35).
   maxAttempts (default 2): a wrong answer before the last attempt shows the retry popup and keeps
   "צדקתי?" off until a different option is picked; the correct answer or the last attempt
   resolves — correct green ✓, a wrong pick red ✗, the popup, "המשך".
   ═══════════════════════════════════════════════════════════ */
const SCQ = {
  /* s35 — warm-up (script slide 35): diagram ב׳, one attempt, no hint. The two bodies are the
     same text in the script. */
  s35: { correctId: 'b', maxAttempts: 1,
         correctTitle: 'صحيح!',
         wrongTitle: 'هذا خطأ، وهو أيضًا جزء طبيعي من عملية التعلّم.',
         body: ['المخطط ب يمثّل دالة: من كل اسم يخرج سهم واحد. يمكن أن يصل اسمان إلى اللون نفسه، ومن الممكن أن يبقى لون في المدى دون سهم.'] },
};
/* Learner state per screen: { selected, attempts, done, ok, lastWrong }. Resume-persisted. */
var scqState = {};
RESUME_PLAIN_VARS.push('scqState');

function scqSt(sid) {
  return scqState[sid] || (scqState[sid] = { selected: null, attempts: 0, done: false, ok: null, lastWrong: null });
}
/* correctIds (screen 67): several options are each the right answer. */
function scqIsRight(q, id) { return q.correctIds ? q.correctIds.indexOf(id) !== -1 : id === q.correctId; }
function scqOpts(sid) { return document.querySelectorAll('#' + sid + ' .scq-answers [role="radio"][data-id]'); }

function scqPaint(sid, openPopup) {
  const q = SCQ[sid];
  if (!q || !document.getElementById(sid)) return;
  const st = scqSt(sid);
  const retry = !st.done && st.attempts > 0 && st.selected && st.selected === st.lastWrong;
  scqOpts(sid).forEach(o => {
    const id = o.dataset.id, picked = st.selected === id;
    const isRight = st.done && (st.ok ? picked : scqIsRight(q, id));
    const isWrong = (st.done && picked && !st.ok) || (retry && picked);
    o.classList.toggle('correct', isRight);
    o.classList.toggle('wrong', isWrong);
    o.classList.toggle('selected', picked && !isRight && !isWrong);
    o.setAttribute('aria-checked', picked ? 'true' : 'false');
    o.classList.toggle('answered', !!st.selected || st.attempts > 0);   // hotspots: stops the ripple for good
    o.disabled = st.done;
  });
  const chk = document.getElementById(sid + '-check');
  if (chk) {
    setNavLabel(chk, st.done ? 'متابعة' : 'هل إجابتي صحيحة؟');
    chk.disabled = !st.done && (!st.selected || st.selected === st.lastWrong);
  }
  syncHintButton(sid);
  if (QPROG[sid]) renderQprog(sid);   // the strip shows a resolved question at once (as probability-20)
  const popup = document.getElementById(sid + '-popup');
  if (!popup) return;
  const type = st.done ? (st.ok ? 'correct' : 'wrong') : retry ? 'retry' : null;
  if (!type) { fbHide(sid); return; }
  // opens only when asked (the check, or a return via Back) — never on a repaint (see saqPaint)
  if (popup.classList.contains('hidden') && !openPopup) return;
  if (!openPopup && popup.dataset.type === type) return;   // keep a dragged popup where it is
  // single answer: never "partly right"; several right cells (correctIds) are all revealed on a final wrong
  const many = !!(q.correctIds && q.correctIds.length > 1);
  const cfg = {
    retry:   fbRetryCfg(q, false),
    correct: { bg: '#edf8ed', title: q.correctTitle, body: q.body },
    wrong:   { bg: '#ffdbdc', title: fbWrongTitle(q, false, many), body: q.body },
  }[type];
  fbShow(sid, type, cfg, false);
}

function scqSelect(btn) {
  const scr = btn.closest('.screen'), sid = scr && scr.id;
  if (!SCQ[sid] || scqSt(sid).done) return;
  scqSt(sid).selected = btn.dataset.id;
  scqPaint(sid);
  try { scheduleResumeSave(); } catch (e) {}
}
/* Radiogroup keyboard: arrows move between the options in their visual order (and pick, as radios do). */
document.addEventListener('keydown', e => {
  const o = e.target && e.target.closest && e.target.closest('.scq-answers [role="radio"][data-id]');
  if (!o || o.disabled || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
  e.preventDefault(); e.stopPropagation();
  const group = o.closest('.scq-answers');
  const opts = [...group.querySelectorAll('[role="radio"][data-id]')];
  // left = next in an RTL group; an LTR group (a graph's x-axis) runs the other way
  const rtl = getComputedStyle(group).direction !== 'ltr';
  const step = (e.key === 'ArrowLeft') === rtl ? 1 : -1;
  const next = opts[(opts.indexOf(o) + step + opts.length) % opts.length];
  next.focus(); scqSelect(next);
}, true);

function scqCheck(sid) {
  const q = SCQ[sid], st = scqSt(sid);
  if (st.done) { advanceScreen(); return; }
  if (!st.selected || st.selected === st.lastWrong) return;
  st.attempts++;
  const ok = scqIsRight(q, st.selected);
  const last = ok || st.attempts >= (q.maxAttempts || 2);
  try { xapiReportScreen(sid, ok, last, { selected: st.selected }); }   // the catalogue string, by option id
  catch (e) { console.error('[xAPI] ' + sid, e); }
  if (last) { st.done = true; st.ok = ok; }
  else st.lastWrong = st.selected;
  scqPaint(sid, true);
  try { flushResumeSave(); } catch (e) {}
}

/* s39 — practice question 2 (script slide 39): ג, two attempts, hint after the first wrong answer. */
SCQ.s39 = { correctId: 'c', maxAttempts: 2,
            correctTitle: 'صحيح!',
            wrongTitle: 'هذا خطأ، وهو أيضًا جزء طبيعي من عملية التعلّم.',
            body: ['تظهر في الساعة <bdi>15:00</bdi> درجتا حرارة مختلفتان، ولذلك الجدول لا يمثّل دالة.',
                   'قيمة درجة الحرارة نفسها يمكن أن تظهر في ساعات مختلفة، لكن لا يمكن أن تُقاس في الساعة نفسها درجتا حرارة.'] };
/* s40 — practice question 3 (script slide 40): the dot at x = 4, two attempts, hint after the first wrong answer. */
SCQ.s40 = { correctId: '4', maxAttempts: 2,
            correctTitle: 'صحيح!',
            wrongTitle: 'هذا خطأ، هيا نفهم لماذا:',
            body: ['عندما <bdi dir="ltr">x = 4</bdi> تظهر نقطتان على ارتفاعين مختلفين.',
                   'بما أن قيمة <bdi>x</bdi> نفسها تلائمها قيمتان لـ <bdi>y</bdi>، فالرسم البياني لا يمثّل دالة.'] };

/* s42 — practice question 4, part ב (script slide 42): ד, two attempts (template default), hint
   from the start. The two feedback bodies are the same text in the script. */
SCQ.s42 = { correctId: 'd', maxAttempts: 2,
            correctTitle: 'صحيح!',
            wrongTitle: 'هذا خطأ، ولا بأس، فكل محاولة تقرّبكم من الفهم.',
            body: ['طالب واحد (المجال) تلائمه كاميرتان (المدى)، ولذلك هذه ليست دالة.'] };

/* Component 3, practice set B (slides 46–49, "3 שאלות"). */
/* s46 — question 1, part א (script slide 46): diagram א׳, ONE attempt, no hint (the notes). The two
   feedback bodies are the same text in the script. */
SCQ.s46 = { correctId: 'a', maxAttempts: 1,
            correctTitle: 'صحيح!',
            wrongTitle: 'هذا خطأ، وكل خطأ هو خطوة إلى الأمام في الطريق.',
            body: ['يلائم كل طالب أو طالبة في المخطط أ نادٍ واحد بالضبط، ولذلك هو يمثّل دالة.'] };
/* s47 — question 1, part ב (script slide 47): ג, two attempts (template default), hint after the first wrong answer. */
SCQ.s47 = { correctId: 'c', maxAttempts: 2,
            correctTitle: 'صحيح!',
            wrongTitle: 'هذا خطأ، وهو جزء طبيعي من عملية التعلّم.',
            body: ['سلمى غير مرتبطة بأي نادٍ، ولذلك ليس لكل عنصر في المجال ملائمة في المدى، وهذه ليست دالة. من الممكن أن تبقى نوادٍ دون طلاب مرتبطين بها.'] };
/* s48 — question 2 (script slide 48): x = 4, two attempts (template default), hint after the first wrong answer. */
SCQ.s48 = { correctId: 'b', maxAttempts: 2,
            correctTitle: 'صحيح!',
            wrongTitle: 'هذا خطأ، وهذا أمر طبيعي تمامًا، فهكذا بالضبط نتعلّم.',
            body: ['<bdi dir="ltr">x ＝ 4</bdi> هو مستقيم عمودي يلتقي بقيم كثيرة على المحور <bdi>y</bdi>. بما أن لكل <bdi>x</bdi> (المجال) أكثر من قيمة واحدة لـ <bdi>y</bdi> (المدى)، فهذه ليست دالة.'] };

/* Component 3, practice set C (slides 51–54, "2 תרגילים ברמת קושי גבוהה יותר"). Two attempts
   throughout (template default — the notes give none), the hints shown on the slides. */
SCQ.s51 = { correctId: 'a', maxAttempts: 2,
            correctTitle: 'صحيح جدًا!',
            wrongTitle: 'هذا خطأ، وهو جزء طبيعي من عملية التعلّم.',
            body: ['خُصّصت لكل طالب وطالبة في المنتخب خزانتان مختلفتان، ولذلك <strong>الملائمة ليست دالة.</strong>'] };
SCQ.s52 = { correctId: 'b', maxAttempts: 2,
            correctTitle: 'ممتاز!',
            wrongTitle: 'هذا خطأ، وهو جزء طبيعي من عملية التعلّم.',
            body: ['كي تكون الملائمة دالة، يجب أن تلائم كل طالب خزانة واحدة فقط.'] };
SCQ.s53 = { correctId: 'b', maxAttempts: 1,   // producer 2026-11-26: one attempt
            correctTitle: 'صحيح!',
            wrongTitle: 'هذا خطأ، وكل خطأ هو خطوة إلى الأمام في الطريق.',
            body: ['يظهر في قائمة علاء رقم الاستعارة نفسه مع تاريخَي إرجاع مختلفين، ولذلك هي لا تمثّل دالة.',
                   'يلائم كل رقم استعارة في قائمة تامر تاريخ إرجاع واحد فقط، ولذلك هي تمثّل دالة.'] };
/* s54 — no hint ("ללא רמז"). The two feedback bodies are the same text in the script. */
SCQ.s54 = { correctId: 'c', maxAttempts: 2,
            correctTitle: 'صحيح!',
            wrongTitle: 'هذا خطأ، وكل خطأ هو خطوة إلى الأمام في الطريق.',
            body: ['كي تمثّل قائمة استعارات علاء دالة، يجب التأكد من أن لكل رقم استعارة تاريخ إرجاع واحدًا فقط. وإلّا فلن يعرف علاء متى عليه أن يعيد الكتاب الذي رقم استعارته <bdi>3120</bdi>.'] };

/* Component 4, the advanced set (slides 57–63, "4 שאלות מתקדמות"). Two attempts throughout (template
   default — the notes give none), the hints shown on the slides. The script's two feedback bodies
   are the same text on every screen. */
const SCQ_C4_WRONG = 'هذا خطأ، وهو جزء طبيعي من عملية التعلّم.';
/* s59 — question 3, part א: ד (תמר). Options in the order of their radio circles on the slide. */
SCQ.s59 = { correctId: 'd', maxAttempts: 2, correctTitle: 'صحيح!', wrongTitle: SCQ_C4_WRONG,
            body: ['هبة مخطئة: الاسم الشخصي نفسه يمكن أن يكون لطلاب من صفوف مختلفة، ولذلك قد تلائم العنصرَ نفسه في المجال عدةُ صفوف.'] };
/* s60 — question 3, part ב: א. */
SCQ.s60 = { correctId: 'a', maxAttempts: 2, correctTitle: 'صحيح!', wrongTitle: SCQ_C4_WRONG,
            body: ['الاسم الشخصي لا يعرّف الطالب بشكل قاطع، لأنه قد يكون هناك أكثر من طالب يحمل اسمًا معيّنًا. لذلك الاسم نفسه يمكن أن يلائم أكثر من صف واحد. التعرّف حسب رقم الهوية يحلّ المشكلة.'] };
/* s61–s63 — question 4, parts א/ב/ג, beside the children ↔ pets diagram (AB.s61–s63). */
SCQ.s61 = { correctId: 'c', maxAttempts: 2, correctTitle: 'صحيح!', wrongTitle: SCQ_C4_WRONG,
            body: ['لكل عنصر في المجال عنصر واحد ملائم في المدى، ولذلك الملائمة تمثّل دالة.'] };
SCQ.s62 = { correctId: 'c', maxAttempts: 1,   /* producer 2026-11-26: one attempt */ correctTitle: 'صحيح!', wrongTitle: SCQ_C4_WRONG,
            body: ['للكلب صاحبان، والببغاء ليس له صاحب إطلاقًا، ولذلك الملائمة لا تمثّل دالة.'] };
SCQ.s63 = { correctId: 'a', maxAttempts: 2, correctTitle: 'صحيح!', wrongTitle: SCQ_C4_WRONG,
            body: ['كي يمثّل الاتجاهان دالة، يجب أن يلائم كل طفل حيوان واحد فقط، وأن يلائم كل حيوان طفل واحد فقط.'] };

/* Component 5, the climax question (slides 67–72, "יש בה 5 סעיפים. עליכם להצליח ב-4 לפחות"). Two
   attempts throughout (template default — the notes give none), the hints shown on the slides. */
/* s67 — part א: PointSelectionHotspot on the sales list — every cell and "תקין" are options; BOTH
   4417 cells are right (the notes). No hint (the notes). */
SCQ.s67 = { correctIds: ['c3', 'c5'], maxAttempts: 2,
            correctTitle: 'صحيح!',
            wrongTitle: 'هذا خطأ، ولا بأس، فكل محاولة تقرّبكم من الفهم.',
            body: ['التذكرة <bdi>4417</bdi> مخصَّصة لصفّين مختلفين، ولذلك هذه ليست دالة، والقائمة غير سليمة.'] };
/* s68 — part ב: ב (options in the order of their radio circles). */
SCQ.s68 = { correctId: 'b', maxAttempts: 2,
            correctTitle: 'صحيح!',
            wrongTitle: 'هذا خطأ، من الممتاز أنكم حاولتم، والآن يمكن أن نكون أكثر دقة.',
            body: ['التذاكر <bdi>7,008</bdi>–<bdi>7,010</bdi> مخصَّصة للصف <bdi>1</bdi> وللصف <bdi>2</bdi> أيضًا، ولذلك المواقع غير سليمة.'] };
/* s69 — part ג: y = 1. Script fixes: "1 = y" → y = 1 (an LTR run flipped inside RTL), "ערךy" spaced. */
SCQ.s69 = { correctId: 'b', maxAttempts: 1,   /* producer 2026-11-26: one attempt */
            correctTitle: 'صحيح!',
            wrongTitle: 'هذا خطأ، هيا نفهم لماذا:',
            body: ['عندما <bdi dir="ltr">y ＝ 1</bdi>، تلائم كل قيمة لـ <bdi>x</bdi> قيمة واحدة فقط لـ <bdi>y</bdi>، ولذلك هذه هي المعادلة التي تمثّل دالة المواقع بشكل صحيح.'] };

/* Component 6, the second climax question (slides 77–81, "יש בה 4 סעיפים. עליכם להצליח ב-3 לפחות").
   Two attempts throughout (template default — the notes give none), the hints shown on the slides. */
/* s77 — part א: PointSelectionHotspot on the wristband list (as 67) — BOTH 2,085 cells are right; no
   hint (the notes). "-במה" spaced; "אלקטורני" in the table → "אלקטרוני" (as in the feedback). */
SCQ.s77 = { correctIds: ['c3', 'c5'], maxAttempts: 2,
            correctTitle: 'صحيح!',
            wrongTitle: 'هذا خطأ، وهو جزء طبيعي من عملية التعلّم.',
            body: ['السوار <bdi>2085</bdi> مخصَّص لمنطقتين مختلفتين: المسرح الرئيسي والخيمة الإلكترونية.',
                   'لذلك هذه ليست دالة، ولا يمكن الموافقة على القائمة.'] };
/* s80 — part ג: ג "גרף ב׳, כי באותה שעה מופיעות כמויות מים שונות" (options in the order of their radio
   circles — the green box sits on the wrong row on the slide). */
SCQ.s80 = { correctId: 'c', maxAttempts: 1,   /* producer 2026-11-26: one attempt */
            correctTitle: 'صحيح!',
            wrongTitle: 'هذا خطأ، لا تقلقوا، الفهم يُبنى تدريجيًا.',
            body: ['الرسم البياني ب لا يمكن أن يصف الوضع، لأنه تظهر في الساعة نفسها كميات ماء مختلفة. التغيّرات في كمية الماء على مدار اليوم لا تُبطل الرسم البياني.'] };
/* s81 — part ד: א (the green one, first by its radio circle). The range is written smallest-first, as
   on 68 (the script types "2,050–2,045"). */
SCQ.s81 = { correctId: 'a', maxAttempts: 2,
            correctTitle: 'صحيح!',
            wrongTitle: 'هذا خطأ، ولا بأس، فكل محاولة تقرّبكم من الفهم.',
            body: ['الأساور <bdi>2,045</bdi>–<bdi>2,050</bdi> مخصَّصة لكشك الفلافل <br>ولكشك البيتزا أيضًا.',
                   'لذلك هذه ليست دالة، والملائمة غير سليمة.'] };

/* ═══════════════════════════════════════════════════════════
   Multiple choice — MCQ (720-templates → MultipleChoiceQuestion.md): SCQ with ONE delta, the
   selection is a set. Toggling an option never clears another; "צדקתי?" opens once ONE option
   is ticked (never "as many as the key"); correct = set equality with the key, both ways.
   Retry (a wrong attempt before the last): EVERY submitted option is marked — correct green,
   wrong red — and correct options that were not ticked stay neutral; "צדקתי?" stays off until the
   ticked set differs from the one just marked wrong. Final wrong: the whole key green, the wrong
   ticks red. Resolved: locked, the popup, "המשך". No View My Answer (both sets are shown).
   The options are every [role=checkbox][data-id] inside the screen's .mcq-answers.
   State lives in mcqState (as scqState): { selected: [ids…], attempts, done, ok, lastWrong }, the
   selection kept SORTED so that a snapshot compares sets (an off/on round trip is no change).
   ═══════════════════════════════════════════════════════════ */
const MCQ = {};
var mcqState = {};
RESUME_PLAIN_VARS.push('mcqState');

function mcqSt(sid) {
  return mcqState[sid] || (mcqState[sid] = { selected: [], attempts: 0, done: false, ok: null, lastWrong: null });
}
function mcqKey(arr) { return arr.slice().sort().join(','); }
function mcqOpts(sid) { return document.querySelectorAll('#' + sid + ' .mcq-answers [role="checkbox"][data-id]'); }
function mcqInRetry(st) { return !st.done && st.attempts > 0 && st.lastWrong === mcqKey(st.selected); }

function mcqPaint(sid, openPopup) {
  const q = MCQ[sid];
  if (!q || !document.getElementById(sid)) return;
  const st = mcqSt(sid), retry = mcqInRetry(st);
  mcqOpts(sid).forEach(o => {
    const id = o.dataset.id, picked = st.selected.indexOf(id) !== -1, inKey = q.correct.indexOf(id) !== -1;
    const isRight = (st.done && inKey) || (retry && picked && inKey);
    const isWrong = (st.done || retry) && picked && !inKey;
    const card = o.closest('.mcq-card') || o;
    card.classList.toggle('correct', isRight);
    card.classList.toggle('wrong', isWrong);
    card.classList.toggle('selected', picked && !isRight && !isWrong);
    card.classList.toggle('is-checked', picked);
    card.classList.toggle('is-locked', st.done);
    o.setAttribute('aria-checked', picked ? 'true' : 'false');
    o.disabled = st.done;
  });
  const chk = document.getElementById(sid + '-check');
  if (chk) {
    setNavLabel(chk, st.done ? 'متابعة' : 'هل إجابتي صحيحة؟');
    chk.disabled = !st.done && (!st.selected.length || retry);
  }
  syncHintButton(sid);
  if (QPROG[sid]) renderQprog(sid);   // the strip shows a resolved question at once (as probability-20)
  const popup = document.getElementById(sid + '-popup');
  if (!popup) return;
  const type = st.done ? (st.ok ? 'correct' : 'wrong') : retry ? 'retry' : null;
  if (!type) { fbHide(sid); return; }
  // opens only when asked (the check, or a return via Back) — never on a repaint (see saqPaint)
  if (popup.classList.contains('hidden') && !openPopup) return;
  if (!openPopup && popup.dataset.type === type) return;   // keep a dragged popup where it is
  /* partly right = at least one ticked option is in the key; the ticks are never overwritten by the
     reveal, so the same set is the judged answer on the retry and on the final */
  const partial = type !== 'correct' && st.selected.some(id => q.correct.indexOf(id) !== -1);
  const cfg = {
    retry:   fbRetryCfg(q, partial),
    correct: { bg: '#edf8ed', title: q.correctTitle, body: q.body },
    wrong:   { bg: '#ffdbdc', title: fbWrongTitle(q, partial, q.correct.length > 1), body: q.body },
  }[type];
  fbShow(sid, type, cfg, false);
}

/* A click anywhere on an option card toggles it (the checkbox inside is its keyboard control —
   its click bubbles here, so a key press toggles once). */
function mcqToggle(el) {
  const scr = el.closest('.screen'), sid = scr && scr.id;
  const o = el.matches('[role="checkbox"]') ? el : el.querySelector('[role="checkbox"][data-id]');
  if (!MCQ[sid] || !o || mcqSt(sid).done) return;
  const st = mcqSt(sid), id = o.dataset.id, k = st.selected.indexOf(id);
  if (k === -1) st.selected.push(id); else st.selected.splice(k, 1);
  st.selected.sort();
  mcqPaint(sid);
  try { scheduleResumeSave(); } catch (e) {}
}

function mcqCheck(sid) {
  const q = MCQ[sid], st = mcqSt(sid);
  if (st.done) { advanceScreen(); return; }
  if (!st.selected.length || mcqInRetry(st)) return;
  st.attempts++;
  const ok = mcqKey(st.selected) === mcqKey(q.correct);
  const last = ok || st.attempts >= (q.maxAttempts || 2);
  try { xapiReportScreen(sid, ok, last, { selected: st.selected.slice() }); }
  catch (e) { console.error('[xAPI] ' + sid, e); }
  if (last) { st.done = true; st.ok = ok; }
  else st.lastWrong = mcqKey(st.selected);
  mcqPaint(sid, true);
  try { flushResumeSave(); } catch (e) {}
}

/* s58 — component 4, question 2 (script slide 58): "אילו מהייצוגים הבאים מייצגים פונקציה?" — the
   verbal description and the algebraic one (the notes: "ימנית ושמאלית"), not the table. Two
   attempts (template default — the notes give none), the hint shown on the slide. "להזמנה5013"
   is spaced. */
MCQ.s58 = { correct: ['alg', 'verbal'], maxAttempts: 1,   // producer 2026-11-26: one attempt
            correctTitle: 'صحيح!',
            wrongTitle: 'هذا خطأ، وهذا أمر طبيعي تمامًا، فهكذا بالضبط نتعلّم.',
            body: ['نحصل في الوصف الكلامي، لكل كمية كيلوواط، على مبلغ واحد للدفع، ولذلك هذه دالة.',
                   'نحصل في التمثيل الجبري، لكل <bdi>x</bdi>، على قيمة <bdi>y</bdi> واحدة، ولذلك هذه دالة.',
                   'يوجد في الجدول للطلب <bdi>5013</bdi> زمنا توصيل مختلفان، ولذلك هذه ليست دالة.'] };

/* ═══════════════════════════════════════════════════════════
   Hint (_question-template-defaults.md → "Hint policy"), the probability-20 controls: only on
   screens whose script supplies a hint. No title (new-lomda rule); closes by "חזרה לשאלה", a click
   outside, or Escape; reusable until the question resolves. The button stays HIDDEN (not disabled) until
   the first wrong answer (producer 2026-11-08) — except on a one-attempt question, where a wrong answer
   ends it: there the hint is offered from the start. hintAfterWrong: false opts a question out.
   ═══════════════════════════════════════════════════════════ */
function questionState(sid) {
  if (SCQ[sid]) return { q: SCQ[sid], st: scqSt(sid) };
  if (SAQ[sid]) return { q: SAQ[sid], st: saqSt(sid) };
  if (MCQ[sid]) return { q: MCQ[sid], st: mcqSt(sid) };
  if (DDC[sid]) return { q: DDC[sid], st: DDC[sid] };   // DDC keeps its state on the config itself
  return null;
}
/* QTD "Hint policy" → "A hidden hint is not an empty slot": one availability condition drives the
   button (inline visibility:hidden in the markup until this first runs; hidden = out of the Tab order)
   and guards openHint, so a direct call while the hint is unavailable does nothing. */
function hintAvailable(sid) {
  const qs = questionState(sid);
  const max = qs && (qs.q.maxAttempts || (SAQ[sid] ? 1 : 2));
  const gated = !!qs && qs.q.hintAfterWrong !== false && max > 1;
  return !!qs && !qs.st.done && !(gated && !qs.st.attempts);
}
function openHint(sid) {
  if (!hintAvailable(sid)) return;
  try { reportHint(sid); } catch (e) {}
  const ov = document.getElementById(sid + '-hint-overlay');
  if (!ov) return;
  ov.classList.remove('hidden');
  ov.querySelector('.scq-hint-close')?.focus();
}
function closeHint(sid, restoreFocus) {
  const ov = document.getElementById(sid + '-hint-overlay');
  if (!ov || ov.classList.contains('hidden')) return;
  ov.classList.add('hidden');
  if (restoreFocus !== false) document.getElementById(sid + '-hint')?.focus();
}
function closeHintOnBackdrop(e, sid) {
  if (e.target && e.target.id === sid + '-hint-overlay') closeHint(sid);
}
function hintIsOpen() { return !!document.querySelector('.scq-hint-overlay:not(.hidden)'); }
function syncHintButton(sid) {
  const qs = questionState(sid), hb = document.getElementById(sid + '-hint');
  if (!qs || !hb) return;
  const show = hintAvailable(sid);
  hb.style.visibility = show ? 'visible' : 'hidden';
  hb.tabIndex = show ? 0 : -1;
  if (show) hb.removeAttribute('aria-hidden'); else hb.setAttribute('aria-hidden', 'true');
}
document.addEventListener('keydown', e => {
  const ov = document.querySelector('.scq-hint-overlay:not(.hidden)');
  if (!ov) return;
  const sid = ov.id.replace('-hint-overlay', '');
  if (e.key === 'Escape') { e.preventDefault(); closeHint(sid); return; }
  // keep Tab inside the dialog: its only control is "חזרה לשאלה"
  if (e.key === 'Tab') { e.preventDefault(); ov.querySelector('.scq-hint-close')?.focus(); }
});

/* ═══════════════════════════════════════════════════════════
   Practice progress strip (_global-components.md → "Progress Question"), the probability-20
   QPROG. One station = one question of a practice set; its state is DERIVED from the question
   engine's own resolved state (scqState / saqState), so it survives re-entry and resume with no
   state of its own.
   Set A = תרגול סטנדרטי, component 2 (slides 38–43, "5 שאלות, צריך לענות נכון על 4 לפחות").
   ═══════════════════════════════════════════════════════════ */
const QPROG = {
  s38: { set: 'A', idx: 0 },
  s39: { set: 'A', idx: 1 },
  s40: { set: 'A', idx: 2 },
  s41: { set: 'A', idx: 3 },          // question 4, part א …
  s42: { set: 'A', idx: 3 },          // … and part ב (one station: correct only when both are)
  s43: { set: 'A', idx: 4 },
  /* Set B = תרגול בסיסי, component 3 (slides 46–49, "3 שאלות, ענו נכון על 2 ומעלה"). */
  s46: { set: 'B', idx: 0 },          // question 1, part א …
  s47: { set: 'B', idx: 0 },          // … and part ב
  s48: { set: 'B', idx: 1 },
  s49: { set: 'B', idx: 2 },
  /* Set C = component 3's second set (slides 51–54, "2 תרגילים"): 51+52 = question 1, 53+54 = 2. */
  s51: { set: 'C', idx: 0 },
  s52: { set: 'C', idx: 0 },
  s53: { set: 'C', idx: 1 },
  s54: { set: 'C', idx: 1 },
  /* Set D = component 4 (slides 57–63, "4 שאלות מתקדמות"): 59+60 = question 3, 61–63 = question 4. */
  s57: { set: 'D', idx: 0 },
  s58: { set: 'D', idx: 1 },
  s59: { set: 'D', idx: 2 },
  s60: { set: 'D', idx: 2 },
  s61: { set: 'D', idx: 3 },
  s62: { set: 'D', idx: 3 },
  s63: { set: 'D', idx: 3 },
  /* Set E = component 5, the climax question (slides 67–72, "5 סעיפים"): one station per part. */
  s67: { set: 'E', idx: 0 },
  s68: { set: 'E', idx: 1 },
  s69: { set: 'E', idx: 2 },
  s71: { set: 'E', idx: 3 },
  s72: { set: 'E', idx: 4 },
  /* Set F = component 6, the second climax question (slides 77–81, "4 סעיפים"): one station per part. */
  s77: { set: 'F', idx: 0 },
  s79: { set: 'F', idx: 1 },
  s80: { set: 'F', idx: 2 },
  s81: { set: 'F', idx: 3 },
};
const QSET_SIZE = { A: 5, B: 3, C: 2, D: 4, E: 5, F: 4 };
/* The climax question passes with 4 of its 5 parts right (the script: "עליכם להצליח ב-4 לפחות"). Screen 73
   then reads "סיימתי" and ends the unit; below that it reads "המשך" and leads to the second climax
   question in -06 (producer 2026-11-02). */
function climax1Passed() {
  let right = 0;
  for (let i = 0; i < QSET_SIZE.E; i++) if (qprogStationState('E', i) === true) right++;
  return right >= 4;
}

function qprogResult(sid) {
  const qs = questionState(sid);
  return qs && qs.st.done ? !!qs.st.ok : null;
}
function qprogStationState(setKey, idx) {
  const sids = Object.keys(QPROG).filter(k => QPROG[k].set === setKey && QPROG[k].idx === idx);
  if (!sids.length) return null;                    // a question whose screens are not built yet
  const rs = sids.map(qprogResult);
  if (rs.some(r => r === null)) return null;
  return rs.every(r => r === true);
}
function renderQprog(sid) {
  const host = document.getElementById(sid + '-qprog');
  const cfg = QPROG[sid];
  if (!host || !cfg) return;
  /* _global-components.md → "Progress Question": the host is <nav aria-label="ניווט שאלות">. visited =
     resolved or current (derived, never stored); a visited item whose first screen is not the current
     one navigates there. Under this unit's gated, linear order a resolved item never lies beyond an
     unresolved one, so the jump can never skip an advance gate. */
  let html = '';
  for (let i = 0; i < QSET_SIZE[cfg.set]; i++) {
    const r = qprogStationState(cfg.set, i);
    const st = r === true ? 'is-correct' : r === false ? 'is-wrong' : i === cfg.idx ? 'is-current' : '';
    const visited = r !== null || i === cfg.idx;
    const target = Object.keys(QPROG).filter(k => QPROG[k].set === cfg.set && QPROG[k].idx === i)
                         .map(k => +k.slice(1)).sort((a, b) => a - b)[0];
    const nav = visited && target != null && target !== currentScreen;
    const status = r === true ? 'أُجيب عنه بشكل صحيح' : r === false ? 'أُجيب عنه بشكل غير صحيح' : i === cfg.idx ? 'السؤال الحالي' : 'لم تتمّ الإجابة عنه بعد';
    const inner = '<span class="qprog-dot" aria-hidden="true">' + QP_TICK + QP_X + '</span>' +
                  '<span class="qprog-label">السؤال ' + (i + 1) + '<span class="sr-only">, ' + status + '</span></span>';
    const cls = 'qprog-station ' + st + (visited ? ' is-visited' : '');
    html += nav
      ? '<button type="button" class="' + cls + '" data-question="' + (i + 1) + '" onclick="goTo(' + target + ')">' + inner + '</button>'
      : '<div class="' + cls + '" data-question="' + (i + 1) + '"' + (i === cfg.idx ? ' aria-current="step"' : '') + '>' + inner + '</div>';
    if (i < QSET_SIZE[cfg.set] - 1) html += '<span class="qprog-line' + (r !== null ? ' is-done' : '') + '"></span>';
  }
  host.innerHTML = html;
}

/* ═══════════════════════════════════════════════════════════
   Arrow-diagram builder (screen 38 — script slide 38's notes): the domain (children) in the right
   oval, the range (sports) in the left one. Pick a child, then a sport, to draw an arrow; picking
   the same pair again — or clicking the arrow — erases it; "איפוס" clears the board. The bulb
   lights when every child has exactly ONE arrow. Every box is a real <button>; the arrows are
   SVG lines with a wide invisible hit stroke. Ungraded; the arrows are resume-persisted.
   Extended for screens 61–63 (question 4 of component 4, "יישומון לצד שאלה"):
   - initial: the arrows a board starts with (and comes back to on a fresh entry);
   - mode: 'edit' (38, 63 — the boxes and arrows are controls) or 'view' (61, 62 — a drawing);
   - flip: a "היפוך כיוון" button reverses every arrow and swaps the roles, so the LEFT list
     becomes the domain (the oval colours and the titles follow the role); a second press restores;
   - heads: the "התחום" / "הטווח" titles over the ovals.
   The lists keep their side: `domain` is always the RIGHT oval's list, `range` the LEFT one's, and
   an arrow is always stored as [rightIndex, leftIndex] — the flip only changes which way it points.
   ═══════════════════════════════════════════════════════════ */
const AB = {
  s38: { domain: ['ياسر', 'ميساء', 'رامي', 'شيرين'], range: ['السباحة', 'تنس', 'ركض'], mode: 'edit',
         rangeNoun: 'النادي', domainNoun: 'اسم الطفل' },
};
/* s61–s63 — the children (right) and their pets (left), with the arrows of slides 61/63:
   נועה → כלב, איתי → חתול, שיר → כלב, דור → אוגר (the תוכי has no owner). */
const AB_PETS = { domain: ['نورا', 'يزن', 'شهد', 'وسيم'], range: ['كلب', 'قطة', 'هامستر', 'ببغاء'],
                  initial: [[0, 0], [1, 1], [2, 0], [3, 2]], heads: true,
                  sideNames: { d: 'الأطفال', r: 'الحيوانات الأليفة' } };
AB.s61 = Object.assign({}, AB_PETS, { mode: 'view' });
AB.s62 = Object.assign({}, AB_PETS, { mode: 'view', flip: true });
AB.s63 = Object.assign({}, AB_PETS, { mode: 'edit', flip: true });

var abState = {};                     // sid → { arrows: [[rightIndex, leftIndex] …], flipped }
RESUME_PLAIN_VARS.push('abState');
const abFrom = {};                    // sid → the picked box { side, i } (not persisted)

const AB_GEO = { W: 470, H: 300, DX: 360, RX: 110, CY: 150, BW: 124, BH: 42 };
function abRows(n) { return n === 4 ? [63, 121, 179, 237] : [92, 150, 208]; }
function abSt(sid) {
  return abState[sid] || (abState[sid] = { arrows: (AB[sid].initial || []).map(a => a.slice()), flipped: false });
}
/* Which side ('d' = the right list, 'r' = the left list) is the domain right now. */
function abDomainSide(sid) { return abSt(sid).flipped ? 'r' : 'd'; }
function abIsFunction(sid) {
  const arrows = abSt(sid).arrows;
  return AB[sid].domain.every((_, i) => arrows.filter(a => a[0] === i).length === 1);
}
function abList(sid, side) { return side === 'd' ? AB[sid].domain : AB[sid].range; }

function abBuild(sid) {
  const host = document.querySelector('[data-builder="' + sid + '"]'), cfg = AB[sid], g = AB_GEO;
  if (!host || host.firstChild) return;
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 ' + g.W + ' ' + g.H);
  svg.setAttribute('class', 'ab-svg');
  svg.setAttribute('aria-hidden', 'true');
  const ry = n => n === 4 ? 142 : 128;
  svg.innerHTML =
    '<defs><marker id="' + sid + '-ab-tip" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">' +
    '<path d="M0 0 L10 5 L0 10 Z" fill="' + DIAGRAM_INK.arrow + '"/></marker></defs>' +
    '<ellipse class="ab-oval" data-side="r" cx="' + g.RX + '" cy="' + g.CY + '" rx="88" ry="' + ry(cfg.range.length) + '" stroke-width="3"/>' +
    '<ellipse class="ab-oval" data-side="d" cx="' + g.DX + '" cy="' + g.CY + '" rx="88" ry="' + ry(cfg.domain.length) + '" stroke-width="3"/>' +
    '<g class="ab-arrows"></g>';
  host.appendChild(svg);
  if (cfg.heads) {
    ['d', 'r'].forEach(side => {
      const h = document.createElement('span');
      h.className = 'ab-head';
      h.dataset.side = side;
      h.setAttribute('aria-hidden', 'true');
      h.style.left = ((side === 'd' ? g.DX : g.RX) - 70) + 'px';
      host.appendChild(h);
    });
  }
  const edit = cfg.mode === 'edit';
  const node = (side, i, label, cx, cy) => {
    const b = document.createElement(edit ? 'button' : 'span');
    if (edit) { b.type = 'button'; b.onclick = () => abPick(sid, side, i); }
    b.className = 'ab-node';
    b.dataset.side = side; b.dataset.i = i;
    b.style.left = (cx - g.BW / 2) + 'px'; b.style.top = (cy - g.BH / 2) + 'px';
    b.textContent = label;
    if (!edit) b.setAttribute('aria-hidden', 'true');
    host.appendChild(b);
  };
  cfg.domain.forEach((t, i) => node('d', i, t, g.DX, abRows(cfg.domain.length)[i]));
  cfg.range.forEach((t, i) => node('r', i, t, g.RX, abRows(cfg.range.length)[i]));
}
function abPaint(sid) {
  const host = document.querySelector('[data-builder="' + sid + '"]'), cfg = AB[sid], g = AB_GEO;
  if (!host) return;
  abBuild(sid);
  const st = abSt(sid), dRows = abRows(cfg.domain.length), rRows = abRows(cfg.range.length);
  const dom = abDomainSide(sid), edit = cfg.mode === 'edit';
  /* Roles: the domain side gets the domain ink and title, whichever oval it is (colours in styles.css:
     domain = Subject tokens, range = Natural tokens; a flip swaps them with the roles). */
  host.querySelectorAll('.ab-oval').forEach(o => o.classList.toggle('is-domain', o.dataset.side === dom));
  host.querySelectorAll('.ab-head').forEach(h => {
    const isDom = h.dataset.side === dom;
    h.textContent = isDom ? 'المجال' : 'المدى';
    h.classList.toggle('is-domain', isDom);
  });
  const layer = host.querySelector('.ab-arrows');
  layer.innerHTML = st.arrows.map(([d, r], k) => {
    /* right → left, or left → right after a flip; the tip stops short of the target box */
    const xR = g.DX - g.BW / 2, xL = g.RX + g.BW / 2;
    const [x1, x2, y1, y2] = st.flipped ? [xL + 2, xR - 7, rRows[r], dRows[d]] : [xR - 2, xL + 7, dRows[d], rRows[r]];
    return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + DIAGRAM_INK.arrow +
           '" stroke-width="3" stroke-linecap="round" marker-end="url(#' + sid + '-ab-tip)"/>' +
           (edit ? '<line class="ab-hit" data-k="' + k + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '"/>' : '');
  }).join('');
  layer.querySelectorAll('.ab-hit').forEach(l => { l.onclick = () => abRemove(sid, +l.dataset.k); });
  host.querySelectorAll('.ab-node').forEach(b => {
    const side = b.dataset.side, isDom = side === dom;
    b.classList.toggle('ab-node--d', isDom);
    b.classList.toggle('ab-node--r', !isDom);
    if (!edit) return;
    const on = !!abFrom[sid] && abFrom[sid].side === side && abFrom[sid].i === +b.dataset.i;
    b.classList.toggle('is-picked', on);
    if (isDom) b.setAttribute('aria-pressed', on ? 'true' : 'false'); else b.removeAttribute('aria-pressed');
  });
  /* Every box names its arrows for a screen reader; a drawing names them all on the board. */
  const targets = (side, i) => st.arrows.filter(a => a[side === 'd' ? 0 : 1] === i)
                                        .map(a => side === 'd' ? cfg.range[a[1]] : cfg.domain[a[0]]);
  if (edit) {
    host.querySelectorAll('.ab-node').forEach(b => {
      const side = b.dataset.side, to = targets(side, +b.dataset.i), out = side === dom;
      b.setAttribute('aria-label', b.textContent + (to.length ? (out ? ' — سهم إلى ' : ' — سهم من') + to.join(', ') : ' — لا يوجد سهم'));
    });
  }
  if (cfg.sideNames && !edit) {
    const rng = dom === 'd' ? 'r' : 'd';
    const lines = abList(sid, dom).map((t, i) => {
      const to = targets(dom, i);
      return t + (to.length ? ' ← ' + to.join(' و') : ' — لا يوجد سهم');
    });
    host.setAttribute('aria-label', 'مخطط بالأسهم. المجال: ' + cfg.sideNames[dom] + '، المدى: ' + cfg.sideNames[rng] + '. ' + lines.join('. ') + '.');
  }
  const flipBtn = document.getElementById(sid + '-flip');
  if (flipBtn) flipBtn.setAttribute('aria-pressed', st.flipped ? 'true' : 'false');
  const lamp = document.getElementById(sid + '-lamp');
  if (lamp) lamp.classList.toggle('is-on', abIsFunction(sid));
}
/* A click on a box: on the domain side it picks (or un-picks) the arrow's start; on the range
   side it draws — or erases — the arrow from the picked box. */
function abPick(sid, side, i) {
  const cfg = AB[sid], st = abSt(sid), dom = abDomainSide(sid);
  if (side === dom) {
    const same = abFrom[sid] && abFrom[sid].i === i;
    abFrom[sid] = same ? undefined : { side, i };
    abPaint(sid);
    if (!same) announce('تمّ اختيار ' + abList(sid, side)[i] + '. اختاروا ' + (cfg.rangeNoun || 'عنصرًا في المدى') + '.');
    return;
  }
  const from = abFrom[sid];
  if (!from) { announce('اختاروا أولًا ' + (cfg.domainNoun || 'عنصرًا في المجال') + '، وبعد ذلك ' + (cfg.rangeNoun || 'عنصرًا في المدى') + '.'); return; }
  const pair = side === 'r' ? [from.i, i] : [i, from.i];          // always [right, left]
  const k = st.arrows.findIndex(a => a[0] === pair[0] && a[1] === pair[1]);
  if (k === -1) st.arrows.push(pair); else st.arrows.splice(k, 1);
  abFrom[sid] = undefined;
  abPaint(sid);
  announce((k === -1 ? 'أُضيف سهم من' : 'حُذف السهم من') + abList(sid, from.side)[from.i] + ' إلى ' + abList(sid, side)[i] + '.');
  try { scheduleResumeSave(); } catch (e) {}
}
function abArrowText(sid, a) {
  const cfg = AB[sid];
  return abSt(sid).flipped ? cfg.range[a[1]] + ' إلى ' + cfg.domain[a[0]] : cfg.domain[a[0]] + ' إلى ' + cfg.range[a[1]];
}
function abRemove(sid, k) {
  const st = abSt(sid), a = st.arrows[k];
  if (!a) return;
  st.arrows.splice(k, 1);
  abPaint(sid);
  announce('حُذف السهم من' + abArrowText(sid, a) + '.');
  try { scheduleResumeSave(); } catch (e) {}
}
function abReset(sid) {
  abSt(sid).arrows = [];
  abFrom[sid] = undefined;
  abPaint(sid);
  announce('حُذفت كل الأسهم.');
  try { scheduleResumeSave(); } catch (e) {}
}
/* "היפוך כיוון" (61–63's notes): every arrow turns round and the titles swap; again = back. */
function abFlip(sid) {
  const st = abSt(sid), cfg = AB[sid];
  st.flipped = !st.flipped;
  abFrom[sid] = undefined;
  abPaint(sid);
  const dom = abDomainSide(sid);
  if (cfg.sideNames) announce('انعكس الاتجاه. المجال: ' + cfg.sideNames[dom] + '، المدى: ' + cfg.sideNames[dom === 'd' ? 'r' : 'd'] + '.');
  try { scheduleResumeSave(); } catch (e) {}
}

/* ═══════════════════════════════════════════════════════════
   Scatter plots with x-axis hotspots (screen 40 — ImageHotspotQuestion, point variant). Live SVG
   drawn from the script's image27: x 0–8 (axis title "מספר הדקה"), y 0–12 (gridlines every 1,
   labels every 2, axis title "הערך שנמדד"). The hotspots are one dot on every whole x listed in
   spots, on the x-axis; they are the SCQ options ([role=radio][data-id]) in a .scq-answers layer
   over the plot, positioned in % of the plot so they track its rendered size.
   ═══════════════════════════════════════════════════════════ */
const SCATTER = {
  s40: { points: [[1, 6], [2, 3], [3, 9], [4, 9], [4, 4], [5, 6], [6, 11], [7, 3]],
         spots: [1, 2, 3, 4, 5, 6, 7], xTitle: 'رقم الدقيقة', yTitle: 'القيمة المقاسة' },
};
const SC_GEO = { W: 640, H: 420, X0: 90, XS: 63.75, Y0: 330, YS: 24 };
function scX(x) { return SC_GEO.X0 + x * SC_GEO.XS; }
function scY(y) { return SC_GEO.Y0 - y * SC_GEO.YS; }

function buildScatter(key) {
  const d = SCATTER[key], g = SC_GEO, NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 ' + g.W + ' ' + g.H);
  svg.setAttribute('direction', 'ltr');   // a plot reads left to right: anchors resolve as drawn (the titles set rtl)
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'رسم بياني نقطي: ' + d.points.map(p => '(' + p[0] + ', ' + p[1] + ')').join(', '));
  let h = '';
  for (let x = 1; x <= 8; x++) h += '<line x1="' + scX(x) + '" y1="' + scY(-1) + '" x2="' + scX(x) + '" y2="' + scY(13) + '" stroke="' + GRAPH_INK.grid + '" stroke-width="1.5"/>';
  for (let y = -1; y <= 13; y++) if (y) h += '<line x1="' + (g.X0 - 30) + '" y1="' + scY(y) + '" x2="' + scX(8) + '" y2="' + scY(y) + '" stroke="' + GRAPH_INK.grid + '" stroke-width="1.5"/>';
  h += '<line x1="' + (g.X0 - 30) + '" y1="' + g.Y0 + '" x2="' + (scX(8) + 6) + '" y2="' + g.Y0 + '" stroke="' + GRAPH_INK.axis + '" stroke-width="2.5"/>';
  h += '<line x1="' + g.X0 + '" y1="' + scY(-1.3) + '" x2="' + g.X0 + '" y2="' + scY(13.2) + '" stroke="' + GRAPH_INK.axis + '" stroke-width="2.5"/>';
  for (let x = 1; x <= 8; x++) h += '<text x="' + scX(x) + '" y="' + (g.Y0 + 42) + '" text-anchor="middle" font-size="18" fill="' + GRAPH_INK.label + '">' + x + '</text>';
  for (let y = 2; y <= 12; y += 2) h += '<text x="' + (g.X0 - 12) + '" y="' + (scY(y) + 6) + '" text-anchor="end" font-size="18" fill="' + GRAPH_INK.label + '">' + y + '</text>';
  /* The axis letters anchor at their middle, each about 10 clear of its axis tip; the y sits centred on
     the axis above it, past the viewBox top (.sc-svg svg overflow: visible). */
  h += '<text x="' + (scX(8) + 22) + '" y="' + (g.Y0 + 7) + '" text-anchor="middle" font-size="22" font-weight="700" fill="' + GRAPH_INK.label + '">x</text>';
  h += '<text x="' + g.X0 + '" y="' + (scY(13.2) - 15) + '" text-anchor="middle" font-size="22" font-weight="700" fill="' + GRAPH_INK.label + '">y</text>';
  h += '<text x="' + ((g.X0 + scX(8)) / 2) + '" y="' + (g.H - 6) + '" text-anchor="middle" font-size="18" fill="' + GRAPH_INK.label + '" direction="rtl">' + d.xTitle + '</text>';
  h += '<text transform="translate(24 ' + scY(6) + ') rotate(-90)" text-anchor="middle" font-size="18" fill="' + GRAPH_INK.label + '" direction="rtl">' + d.yTitle + '</text>';
  d.points.forEach(p => { h += '<circle cx="' + scX(p[0]) + '" cy="' + scY(p[1]) + '" r="11" fill="#e4572e"/>'; });
  svg.innerHTML = h;
  return svg;
}
/* Hotspot pulse rule (ImageHotspotQuestion): once a dot's later ring has finished its two pulses, the
   dot is settled — held still and hidden, so no later style change can replay it. */
document.addEventListener('animationend', e => {
  if (e.animationName !== 'hs-ripple' || e.pseudoElement !== '::after') return;
  const spot = e.target.closest && e.target.closest('.hs-spot');
  if (spot) spot.classList.add('is-settled');
});
function mountScatters() {
  document.querySelectorAll('[data-scatter]').forEach(host => {
    if (!host.firstChild && SCATTER[host.dataset.scatter]) host.appendChild(buildScatter(host.dataset.scatter));
  });
  document.querySelectorAll('[data-spots]').forEach(layer => {
    const d = SCATTER[layer.dataset.spots];
    if (!d || layer.firstChild) return;
    layer.innerHTML = d.spots.map(x =>
      '<button class="hs-spot" type="button" role="radio" aria-checked="false" data-id="' + x + '" aria-label="x = ' + x + '"' +
      ' style="left:' + (scX(x) / SC_GEO.W * 100).toFixed(3) + '%; top:' + (SC_GEO.Y0 / SC_GEO.H * 100).toFixed(3) + '%"' +
      ' onclick="scqSelect(this)"><span class="hs-dot" aria-hidden="true"></span></button>').join('');
  });
}

/* ═══════════════════════════════════════════════════════════
   Drag-into-boxes engine — DDC (720-templates → DragAndDropQuestion.md), ported from
   probability-20's unit-js/70-screens.js with one delta: `maxAttempts` (default 2) — screen 24 is
   ONE attempt ("נסיון מענה אחד"), so its first check resolves it. The interaction rules, retry
   gate and View My Answer toggle are the template's.
   Accessibility (accessibility-elearning → "Drag & Drop — Keyboard-Accessible Alternative"):
   items and boxes are real <button>s, so the keyboard path completes the task on its own — pick
   up (Enter/Space on an item, or on a filled box), place (Enter/Space on a box), return (Delete on
   a filled box), cancel (Esc). Every move is announced. The pointer drag is layered on top and
   calls the SAME place/return functions.
   ═══════════════════════════════════════════════════════════ */
/* s24 — "ייצוג גרפי" (script slide 24), ImageOnlyDragAndDropQuestion: the two graphs into "זו
   פונקציה" / "זו איננה פונקציה". No hint. The feedback bodies are identical in the script. */
const S24_WHY = ['تلائم كل قيمة لـ <bdi>x</bdi> في الرسم البياني الأزرق قيمة واحدة فقط لـ <bdi>y</bdi>، ولذلك هو يمثّل دالة.',
                 'هناك في الرسم البياني البرتقالي قيم لـ <bdi>x</bdi> تلائمها قيمتان لـ <bdi>y</bdi>، ولذلك هو لا يمثّل دالة.'];
const S43_YES = ['verbal', 'arrowsOk', 'graphZig'], S43_NO = ['arrowsBad', 'graphV', 'table'];
const S49_WHY = ['رقم الطلب <bdi>214</bdi> ظهر مرتين مع زمنَي توصيل. استبدال رقم الطلب الخاطئ بـ <bdi>219</bdi> يُبقي لكل رقم طلب زمن توصيل واحدًا فقط، وبذلك تمثّل القائمة دالة.'];
const S43_WHY = ['نفحص المجال في كل تمثيل: هل لكل عنصر في المجال عنصر واحد فقط ملائم في المدى؟'];
const DDC = {
  s24: {
    items: ['blue', 'orange'],
    zones: ['yes', 'no'],
    correctMap: { yes: ['blue'], no: ['orange'] },
    solutionDefault: { yes: 'blue', no: 'orange' },
    maxAttempts: 1,
    ghost: false, ghostClass: 'iod-card', zoneNoun: 'مكان', itemNoun: 'رسم بياني', zoneHint: 'المكان الملائم',
    placement: {}, picked: null,
    attempts: 0, done: false, ok: null, lastWrong: null, answer: null, view: 'solution',
    correctTitle: 'صحيح!',
    correctBody: S24_WHY,
    wrongTitle: 'هذا خطأ، لكنه أيضًا فرصة للتعلّم.',
    wrongBody: S24_WHY,
  },
  /* s43 — practice question 5 (script slide 43), ImageTopDragAndDropQuestion as probability-20 s6:
     the card is the draggable; each category panel has three places, and any of them accepts any
     card of its category. The key = the slide's arrows. Two attempts (template default). */
  s43: {
    items: ['verbal', 'arrowsBad', 'graphV', 'arrowsOk', 'table', 'graphZig'],
    zones: ['yes1', 'yes2', 'yes3', 'no1', 'no2', 'no3'],
    correctMap: { yes1: S43_YES, yes2: S43_YES, yes3: S43_YES, no1: S43_NO, no2: S43_NO, no3: S43_NO },
    solutionDefault: { yes1: 'verbal', yes2: 'arrowsOk', yes3: 'graphZig', no1: 'arrowsBad', no2: 'graphV', no3: 'table' },
    maxAttempts: 1,     // producer 2026-11-26: one attempt
    oneAtATime: true,   // producer 2026-11-26: one card in the tray at a time, the next appears once it is placed
    ghost: false, ghostClass: 'itd-card', zoneNoun: 'مكان', itemNoun: 'بطاقة تبويب', zoneHint: 'المكان الملائم',
    placement: {}, picked: null,
    attempts: 0, done: false, ok: null, lastWrong: null, answer: null, view: 'solution',
    correctTitle: 'ممتاز!',
    correctBody: S43_WHY,
    wrongTitle: 'هذا غير دقيق، هيا نفهم لماذا:',
    wrongBody: S43_WHY,
  },
  /* s49 — set B question 3 (script slide 49), TextOnlyDragAndDropQuestion as probability-20's
     fill-in-the-blank: ONE place (the marked cell), four numbers; only 219 is not already in the
     list. Two attempts (template default), hint after the first wrong answer. The bodies are the same text. */
  s49: {
    items: ['n216', 'n220', 'n211', 'n219'],
    zones: ['cell'],
    correctMap: { cell: ['n219'] },
    solutionDefault: { cell: 'n219' },
    maxAttempts: 2,
    ghost: false, ghostClass: 'fib-pill', zoneNoun: 'خانة', itemNoun: 'رقم', zoneHint: 'الخانة المعلَّمة',
    placement: {}, picked: null,
    attempts: 0, done: false, ok: null, lastWrong: null, answer: null, view: 'solution',
    correctTitle: 'صحيح!',
    correctBody: S49_WHY,
    wrongTitle: 'هذا خطأ، وهذا أمر طبيعي تمامًا، فهكذا بالضبط نتعلّم.',
    wrongBody: S49_WHY,
  },
};
Object.keys(DDC).forEach(sid => DDC[sid].items.forEach(id => { DDC[sid].placement[id] = 'source'; }));

const QP_TICK = '<svg class="qp-tick" viewBox="0 0 10.4133 7.51728" fill="none"><path d="M3.36229 7.51715C3.06671 7.51727 2.78322 7.39978 2.57439 7.1906L0.192279 4.80937C-0.0640367 4.55298 -0.0640367 4.13736 0.192279 3.88096C0.448678 3.62464 0.864299 3.62464 1.1207 3.88096L3.36229 6.12255L9.29261 0.192237C9.54901 -0.064079 9.96463 -0.064079 10.221 0.192237C10.4773 0.448635 10.4773 0.864256 10.221 1.12065L4.1502 7.1906C3.94136 7.39978 3.65788 7.51727 3.36229 7.51715Z" fill="white"/></svg>';
const QP_X = '<svg class="qp-x" viewBox="0 0 10 10" fill="none"><path d="M9.76736 0.232637C9.61836 0.0836796 9.4163 0 9.20561 0C8.99492 0 8.79286 0.0836796 8.64386 0.232637L5 3.87649L1.35615 0.232637C1.20714 0.0836796 1.00508 0 0.794391 0C0.583702 0 0.381639 0.0836796 0.232637 0.232637C0.0836796 0.381639 0 0.583702 0 0.794391C0 1.00508 0.0836796 1.20714 0.232637 1.35615L3.87649 5L0.232637 8.64386C0.0836796 8.79286 0 8.99492 0 9.20561C0 9.4163 0.0836796 9.61836 0.232637 9.76736C0.381639 9.91632 0.583702 10 0.794391 10C1.00508 10 1.20714 9.91632 1.35615 9.76736L5 6.12351L8.64386 9.76736C8.79286 9.91632 8.99492 10 9.20561 10C9.4163 10 9.61836 9.91632 9.76736 9.76736C9.91632 9.61836 10 9.4163 10 9.20561C10 8.99492 9.91632 8.79286 9.76736 8.64386L6.12351 5L9.76736 1.35615C9.91632 1.20714 10 1.00508 10 0.794391C10 0.583702 9.91632 0.381639 9.76736 0.232637Z" fill="white"/></svg>';
const DDC_ICON_OK  = '<span class="ddc-icon ddc-icon--ok" aria-hidden="true">' + QP_TICK + '</span>';
const DDC_ICON_BAD = '<span class="ddc-icon ddc-icon--bad" aria-hidden="true">' + QP_X + '</span>';

function ddcPill(sid, item) { return document.querySelector('#' + sid + ' .ddc-pill[data-item="' + item + '"]'); }
function ddcZoneEl(sid, zone) { return document.querySelector('#' + sid + ' .ddc-zone[data-zone="' + zone + '"]'); }
/* data-say, when present, is the spoken form (a graph has no text of its own). */
function ddcText(sid, item) { const p = ddcPill(sid, item); return p ? (p.dataset.say || p.dataset.text || p.textContent) : ''; }
/* The authored markup — for a graph, its live SVG — moves into the box with the item. */
function ddcHtml(sid, item) { const p = ddcPill(sid, item); return p ? (p.dataset.html || p.innerHTML) : ''; }
function ddcOccupant(q, zone) { return q.items.find(i => q.placement[i] === zone) || null; }
function ddcSnapshot(q) { return JSON.stringify(q.zones.map(z => ddcOccupant(q, z))); }
function ddcZoneOk(q, zone, occ) { return !!occ && q.correctMap[zone].indexOf(occ) !== -1; }
function ddcAllFilled(q) { return q.zones.every(z => !!ddcOccupant(q, z)); }

/* The single painter: slot items / watermarks, box contents, marks, labels, the check button. */
function ddcRender(sid) {
  const q = DDC[sid];
  if (!q || !document.getElementById(sid)) return;
  const marks = q.done ? (q.ok || q.view === 'solution' ? 'solution' : 'answer') : null;
  /* During a retry every box that still holds the item it held when judged shows that verdict ✓/✗
     (QTD "Per-answer verdict after a non-final wrong attempt"); it clears once the box's content
     changes or its item is picked up. */
  const judged = !q.done && q.attempts && q.lastWrong ? JSON.parse(q.lastWrong) : null;
  document.getElementById(sid).classList.toggle('ddc-picking', !!q.picked);
  /* oneAtATime: the tray shows only the first card still waiting (q.items order); placing it brings
     the next one. A card that comes back from a place (evicted / dropped outside) waits in line again. */
  const current = q.oneAtATime ? q.items.find(i => q.placement[i] === 'source') || null : null;
  q.items.forEach(item => {
    if (q.oneAtATime) {
      const slot = ddcPill(sid, item)?.closest('li');
      if (slot) slot.classList.toggle('ddc-queued', item !== current);
    }
  });
  q.items.forEach(item => {
    const p = ddcPill(sid, item);
    if (!p) return;
    if (!p.dataset.html) { p.dataset.text = p.textContent; p.dataset.html = p.innerHTML; }
    const txt = p.dataset.say || p.dataset.text, where = q.placement[item];
    const placed = where !== 'source', ghost = placed && q.ghost !== false;
    /* no-watermark variant: a placed item leaves its slot (visibility:hidden keeps the slot, takes
       it out of the tab order and the a11y tree) */
    p.classList.toggle('is-placed', placed && !ghost);
    p.classList.toggle('is-ghost', ghost);
    p.classList.toggle('selected', q.picked === item && !ghost);
    p.setAttribute('aria-pressed', q.picked === item && !ghost ? 'true' : 'false');
    if (q.done) p.setAttribute('aria-disabled', 'true'); else p.removeAttribute('aria-disabled');
    if (ghost) {
      const zl = ddcZoneEl(sid, where)?.dataset.label || '';
      p.setAttribute('aria-label', txt + ': نُقل إلى ' + zl + '. اضغطوا لإعادته إلى مكانه.');
      p.removeAttribute('aria-pressed');
    } else if (p.dataset.say) {
      p.setAttribute('aria-label', p.dataset.say);
    } else {
      p.removeAttribute('aria-label');
    }
  });
  q.zones.forEach(zone => {
    const z = ddcZoneEl(sid, zone);
    if (!z) return;
    const occ = ddcOccupant(q, zone), label = z.dataset.label, noun = q.zoneNoun || 'مربّع';
    const host = z.querySelector('.ddc-zone-slot') || z;   // a box may keep fixed content beside its slot
    z.classList.remove('is-filled', 'selected', 'correct', 'wrong');
    host.innerHTML = '';
    // aria-disabled, not disabled: a resolved box stays focusable so its verdict is read on focus
    if (q.done) z.setAttribute('aria-disabled', 'true'); else z.removeAttribute('aria-disabled');
    if (occ) {
      z.classList.add('is-filled');
      let icon = '';
      const show = marks || (judged && judged[q.zones.indexOf(zone)] === occ && q.picked !== occ);
      if (show) {
        const good = ddcZoneOk(q, zone, occ);
        z.classList.add(good ? 'correct' : 'wrong');
        icon = good ? DDC_ICON_OK : DDC_ICON_BAD;
      }
      host.innerHTML = icon + '<span class="ddc-zone-text" aria-hidden="true">' + ddcHtml(sid, occ) + '</span>';
      if (q.picked === occ) z.classList.add('selected');
      const verdict = show ? (ddcZoneOk(q, zone, occ) ? '، صحيح' : '، غير صحيح') : '';
      z.setAttribute('aria-label', noun + ' ' + label + ': ' + ddcText(sid, occ) + verdict);
    } else {
      z.setAttribute('aria-label', noun + ' ' + label + ', ' + (noun === 'مربّع' ? 'فارغة' : 'فارغ'));
    }
  });
  const chk = document.getElementById(sid + '-check');
  if (chk) {
    if (q.done) { setNavLabel(chk, 'متابعة'); chk.disabled = false; }
    else { setNavLabel(chk, 'هل إجابتي صحيحة؟'); chk.disabled = !ddcAllFilled(q) || ddcSnapshot(q) === q.lastWrong; }
  }
  syncHintButton(sid);
  if (QPROG[sid]) renderQprog(sid);   // the strip shows a resolved question at once (as probability-20)
}

/* First-attempt retry feedback dismissal (_global-components.md): any new editing action. */
function ddcDismissRetry(sid) {
  const q = DDC[sid];
  if (q.done || !q.attempts) return;
  fbHide(sid);
}
function ddcPick(sid, item) {
  const q = DDC[sid];
  if (sid === 's24') s24GhUnderstand();
  ddcDismissRetry(sid);   // picking an item up (click / keyboard) starts the correction too
  q.picked = item;
  ddcRender(sid);
  announce(ddcText(sid, item) + ': تمّ اختياره. اختاروا ' + (q.zoneHint || 'مربّع') + '.');
}
function ddcPlace(sid, item, zone) {
  const q = DDC[sid];
  if (q.done) return;
  ddcDismissRetry(sid);
  const occ = ddcOccupant(q, zone);
  if (occ && occ !== item) q.placement[occ] = 'source';   // one per box: evict the occupant
  q.placement[item] = zone;
  q.picked = null;
  if (sid === 's24') s24GhUnderstand();
  ddcRender(sid);
  const label = ddcZoneEl(sid, zone).dataset.label;
  announce(ddcText(sid, item) + ' وُضع في' + (q.zoneNoun || 'مربّع') + ' ' + label + (occ && occ !== item ? '. ' + ddcText(sid, occ) + ' عاد إلى مكانه.' : '.'));
  try { scheduleResumeSave(); } catch (e) {}
}
function ddcReturn(sid, item) {
  const q = DDC[sid];
  if (q.done || q.placement[item] === 'source') return;
  ddcDismissRetry(sid);
  q.placement[item] = 'source';
  if (q.picked === item) q.picked = null;
  ddcRender(sid);
  announce(ddcText(sid, item) + ' عاد إلى مكانه.');
  try { scheduleResumeSave(); } catch (e) {}
}

/* Click / Enter / Space. A click that ends a pointer drag is swallowed (ddcDrag.suppressClick). */
function ddcOnPill(sid, item) {
  const q = DDC[sid];
  if (q.done) return;
  if (q.placement[item] !== 'source') { ddcReturn(sid, item); return; }   // watermark
  if (q.picked === item) { q.picked = null; ddcRender(sid); announce('تم إلغاء الاختيار.'); return; }
  ddcPick(sid, item);
}
function ddcOnZone(sid, zone) {
  const q = DDC[sid];
  if (q.done) return;
  const occ = ddcOccupant(q, zone);
  if (q.picked && q.picked !== occ) { ddcPlace(sid, q.picked, zone); return; }
  if (q.picked && q.picked === occ) { q.picked = null; ddcRender(sid); announce('تم إلغاء الاختيار.'); return; }
  if (occ) { ddcPick(sid, occ); return; }
  announce('اختاروا أولًا ' + (q.itemNoun || 'عنصر') + '، وبعد ذلك ' + (q.zoneHint || 'المربّع') + '.');
}

/* ─── Pointer drag (mouse / touch / pen), layered on the same actions ───
   One pointer family end to end (pointerdown → pointermove → pointerup/cancel), captured on the
   source element, so a drag always ends (_common-pitfalls.md → drags that never end). The ghost
   is a clone appended to <body>, styled only by classes on the element itself (.ddc-pill /
   .ddc-drag-ghost / ghostClass), never through an #sN ancestor (DragAndDropQuestion.md). */
const ddcDrag = { sid: null, item: null, from: null, el: null, x0: 0, y0: 0, ghost: null, over: null, suppressClick: false };
const DDC_DRAG_THRESHOLD = 6;

function ddcPointerDown(e, sid, el) {
  const q = DDC[sid];
  if (q.done || e.button > 0) return;
  let item = null, from = null;
  if (el.classList.contains('ddc-pill')) {
    if (el.classList.contains('is-ghost') || el.classList.contains('is-placed')) return;   // watermarks are click-only
    item = el.dataset.item; from = 'source';
  } else {
    item = ddcOccupant(q, el.dataset.zone); from = el.dataset.zone;
    if (!item) return;
  }
  Object.assign(ddcDrag, { sid, item, from, el, x0: e.clientX, y0: e.clientY, ghost: null, over: null });
  if (sid === 's24') s24GhUnderstand();
  try { el.setPointerCapture(e.pointerId); } catch (err) {}
}
function ddcZoneAt(x, y) {
  const hit = document.elementsFromPoint(x, y).find(n => n.classList && n.classList.contains('ddc-zone'));
  return hit && hit.closest('#' + ddcDrag.sid) ? hit : null;
}
function ddcPointerMove(e) {
  if (!ddcDrag.item) return;
  if (!ddcDrag.ghost) {
    if (Math.hypot(e.clientX - ddcDrag.x0, e.clientY - ddcDrag.y0) < DDC_DRAG_THRESHOLD) return;
    const g = document.createElement('div');
    g.className = 'ddc-pill ddc-drag-ghost' + (DDC[ddcDrag.sid].ghostClass ? ' ' + DDC[ddcDrag.sid].ghostClass : '');
    g.innerHTML = ddcHtml(ddcDrag.sid, ddcDrag.item);
    g.setAttribute('aria-hidden', 'true');
    g.style.transform = 'translate(-50%, -50%) scale(' + getAppScale() + ')';
    document.body.appendChild(g);
    ddcDrag.ghost = g;
    ddcDismissRetry(ddcDrag.sid);
    ddcDrag.el.classList.add('is-dragging');
  }
  ddcDrag.ghost.style.left = e.clientX + 'px';
  ddcDrag.ghost.style.top  = e.clientY + 'px';
  const z = ddcZoneAt(e.clientX, e.clientY);
  if (z !== ddcDrag.over) {
    ddcDrag.over?.classList.remove('drag-over');
    z?.classList.add('drag-over');
    ddcDrag.over = z;
  }
}
function ddcPointerEnd(e, cancelled) {
  if (!ddcDrag.item) return;
  const { sid, item, from, ghost, el } = ddcDrag;
  const zone = !cancelled && ghost ? ddcZoneAt(e.clientX, e.clientY) : null;
  ddcDrag.over?.classList.remove('drag-over');
  el?.classList.remove('is-dragging');
  ghost?.remove();
  Object.assign(ddcDrag, { item: null, el: null, ghost: null, over: null });
  if (!ghost) return;                                   // a plain click: the click handler acts
  ddcDrag.suppressClick = true;                         // the drag already acted
  setTimeout(() => { ddcDrag.suppressClick = false; }, 0);
  if (zone) ddcPlace(sid, item, zone.dataset.zone);
  else if (from !== 'source') ddcReturn(sid, item);    // dropped outside → back to its slot
  else ddcRender(sid);
}
window.addEventListener('pointermove',   ddcPointerMove);
window.addEventListener('pointerup',     e => ddcPointerEnd(e, false));
window.addEventListener('pointercancel', e => ddcPointerEnd(e, true));

/* Wiring: delegated, so re-renders never lose handlers. */
document.addEventListener('pointerdown', e => {
  const el = e.target.closest && e.target.closest('.ddc-pill, .ddc-zone');
  const sec = el && el.closest('.screen');
  if (el && sec && DDC[sec.id]) ddcPointerDown(e, sec.id, el);
});
document.addEventListener('click', e => {
  const el = e.target.closest && e.target.closest('.ddc-pill, .ddc-zone');
  const sec = el && el.closest('.screen');
  if (!el || !sec || !DDC[sec.id]) return;
  if (ddcDrag.suppressClick) return;
  if (el.classList.contains('ddc-pill')) ddcOnPill(sec.id, el.dataset.item);
  else ddcOnZone(sec.id, el.dataset.zone);
});
/* Delete / Backspace on a filled box returns its item — the keyboard return path (no watermark). */
document.addEventListener('keydown', e => {
  if (e.key !== 'Delete' && e.key !== 'Backspace') return;
  const z = e.target.closest && e.target.closest('.ddc-zone');
  const sec = z && z.closest('.screen');
  if (!z || !sec || !DDC[sec.id]) return;
  const occ = ddcOccupant(DDC[sec.id], z.dataset.zone);
  if (occ) { e.preventDefault(); ddcReturn(sec.id, occ); }
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  Object.keys(DDC).forEach(sid => {
    if (DDC[sid].picked && document.getElementById(sid)?.classList.contains('active')) {
      DDC[sid].picked = null; ddcRender(sid); announce('تم إلغاء الاختيار.');
    }
  });
});

/* ─── Check, feedback, View My Answer toggle ─── */
/* keepPos: a View My Answer swap repaints the open popup in place — it stays where the learner
   dragged it (producer, 2026-10-15). Every other opening resets it to its anchor. */
function ddcShowPopup(sid, type, keepPos) {
  const q = DDC[sid];
  /* Partly right (QTD): a multi-box question with at least one box right in the answer being judged —
     the board itself on a retry, the pre-reveal snapshot (q.answer) on the final. */
  const multi = q.zones.length > 1;
  const partialRetry = multi && q.zones.some(z => ddcZoneOk(q, z, ddcOccupant(q, z)));
  const partialFinal = multi && !!q.answer &&
    q.zones.some(z => ddcZoneOk(q, z, Object.keys(q.answer).find(i => q.answer[i] === z) || null));
  const cfg = {
    retry:   fbRetryCfg(q, partialRetry),
    correct: { bg: '#edf8ed', title: q.correctTitle, body: q.correctBody },
    // Both views keep the body; the 'answer' view drops the reveal line, and the toggle's label changes.
    wrong2:  { bg: '#ffdbdc', title: fbWrongTitle(q, partialFinal, multi, q.view === 'answer'), body: q.wrongBody,
               action: q.view === 'answer' ? 'الإجابة الصحيحة' : 'الانتقال إلى إجابتي' },
  }[type];
  fbShow(sid, type, cfg, keepPos, 'ddcToggleView');
}
/* The single owner of the resolved-wrong board: 'solution' keeps the learner's valid picks and
   fills the rest from solutionDefault; 'answer' restores the snapshot taken before the reveal.
   silent: repaint the board only (a screen entry that does not reopen the feedback). */
function ddcApplyView(sid, keepPos, silent) {
  const q = DDC[sid];
  if (q.answer === null) return;
  q.items.forEach(i => { q.placement[i] = 'source'; });
  if (q.view === 'answer') {
    Object.keys(q.answer).forEach(i => { q.placement[i] = q.answer[i]; });
  } else {
    /* Two passes, so a box that accepts several items never shows the same item twice: keep
       every valid pick first, then fill the rest with unused accepted items. */
    const plan = {}, used = new Set();
    q.zones.forEach(z => {
      const mine = Object.keys(q.answer).find(i => q.answer[i] === z);
      if (mine && q.correctMap[z].indexOf(mine) !== -1 && !used.has(mine)) { plan[z] = mine; used.add(mine); }
    });
    q.zones.forEach(z => {
      if (plan[z]) return;
      const pick = [q.solutionDefault[z]].concat(q.correctMap[z]).find(i => !used.has(i));
      plan[z] = pick; used.add(pick);
    });
    q.zones.forEach(z => { q.placement[plan[z]] = z; });
  }
  q.picked = null;
  ddcRender(sid);
  if (!silent) ddcShowPopup(sid, 'wrong2', keepPos);
}
function ddcToggleView(sid) {       // pure view switch — never touches attempts/done/reporting
  const q = DDC[sid];
  if (q.answer === null) return;
  q.view = q.view === 'solution' ? 'answer' : 'solution';
  ddcApplyView(sid, true);
}
function ddcCheck(sid) {
  const q = DDC[sid];
  if (q.done) { advanceScreen(); return; }
  if (!ddcAllFilled(q)) return;
  q.attempts++;
  q.picked = null;
  const isCorrect = q.zones.every(z => ddcZoneOk(q, z, ddcOccupant(q, z)));
  const last = isCorrect || q.attempts >= (q.maxAttempts || 2);
  try {
    const occ = {};
    q.zones.forEach(z => { occ[z] = ddcOccupant(q, z); });
    xapiReportScreen(sid, isCorrect, last, { occ });   // item → zone pairs, as catalogue strings
  } catch (e) { console.error('[xAPI] ' + sid, e); }
  if (last) {
    q.done = true; q.ok = isCorrect;
    if (!isCorrect) {
      q.answer = Object.assign({}, q.placement);   // snapshot BEFORE the reveal overwrites it
      q.view = 'solution';
      ddcApplyView(sid);
    } else {
      ddcRender(sid);
      ddcShowPopup(sid, 'correct');
    }
    // the popup itself is announced (fbShow) — no second announcement here
    try { flushResumeSave(); } catch (e) {}
    return;
  }
  q.lastWrong = ddcSnapshot(q);                    // retry gate
  ddcRender(sid);
  ddcShowPopup(sid, 'retry');
}
/* Screen entry / resume repaint. A resolved final-wrong screen always comes back on the solution.
   The feedback reopens only when asked (openPopup — a return via Back, _global-components.md →
   "Reopening feedback on return to a resolved screen"); a mid-question retry popup never reopens. */
function ddcEnter(sid, openPopup) {
  const q = DDC[sid];
  if (!q) return;
  q.picked = null;
  if (q.done && !q.ok && q.answer) { q.view = 'solution'; ddcApplyView(sid, false, !openPopup); return; }
  ddcRender(sid);
  if (q.done && openPopup) ddcShowPopup(sid, 'correct');
}

/* s24 drag gesture hint — 720-templates _gesture-hints.md (JS phase-chain, finite two-cycle).
   Anchors come from the live blue card and the two places, measured in .iod-content's own (unscaled)
   space. The end point is the middle between the two places, short of both, so the hint teaches the
   gesture without the answer. Any real pick-up / drag / placement on the screen stops it for good. */
let s24GhTimer = null, s24GhToken = 0, s24GhUnderstood = false;
function s24GhStop() {
  s24GhToken++;
  if (s24GhTimer) { clearTimeout(s24GhTimer); s24GhTimer = null; }
  const el = document.getElementById('s24-gh');
  if (el) el.className = 'dgh';
}
function s24GhUnderstand() { s24GhUnderstood = true; s24GhStop(); }
function s24GhStart() {
  s24GhStop();
  const q = DDC.s24, el = document.getElementById('s24-gh'), scr = document.getElementById('s24');
  if (!el || s24GhUnderstood || q.done || q.items.some(i => q.placement[i] && q.placement[i] !== 'source')) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const my = s24GhToken, box = el.offsetParent;
  const at = (fn, ms) => { s24GhTimer = setTimeout(() => { if (my === s24GhToken) fn(); }, ms); };
  const pt = (node, fx, fy) => {   // a point inside node, in box's unscaled coordinates
    const b = box.getBoundingClientRect(), r = node.getBoundingClientRect(), k = b.width / box.offsetWidth || 1;
    return { x: (r.left - b.left + r.width * fx) / k, y: (r.top - b.top + r.height * fy) / k };
  };
  const put = p => { el.style.left = (p.x - 12) + 'px'; el.style.top = (p.y - 2) + 'px'; };   // fingertip on the point
  let round = 0, waited = 0;
  function begin() {
    // wait out the entrance reveal (at most 4s, in case its class is never cleared) and the boot cover
    if (document.getElementById('boot-cover') || (scr.classList.contains('m-animate') && waited < 4000)) { waited += 150; at(begin, 150); return; }
    const card = ddcPill('s24', 'blue'), yes = ddcZoneEl('s24', 'yes'), no = ddcZoneEl('s24', 'no');
    const a = pt(card, 0.5, 0.5), y1 = pt(yes, 0, 0.25), n1 = pt(no, 1, 0.25);
    const from = a, to = { x: (y1.x + n1.x) / 2, y: y1.y };
    el.className = 'dgh'; put(from);
    at(() => { el.className = 'dgh is-on';                    at(() => {
      el.className = 'dgh is-on is-press';                      at(() => {
      el.className = 'dgh is-on is-press is-move'; put(to);     at(() => {
      el.className = 'dgh is-press is-move';                    at(() => {   // faded out in place
      round++;
      if (round >= 2) { el.className = 'dgh'; return; }
      el.className = 'dgh'; put(from);                          at(begin, 400);   // moved back while invisible
      }, 350); }, 1500); }, 250); }, 350); }, 30);
  }
  begin();
}

/* ═══════════════════════════════════════════════════════════
   Guided practice (screens 29–33) — 720-templates → GuidedMathPracticeScreen.md.
   The exercise card is the run's persistent context: ONE source here, mounted into every
   .gm-exercise[data-exercise] at boot, so the five screens can never drift apart.
   ═══════════════════════════════════════════════════════════ */
const GM_EXERCISES = {
  bus: '<p>استعدادًا للرحلة السنوية، خُصّصت لكل طالب الحافلة التي يسافر فيها.<br>أمامكم جزء من القائمة.</p>' +
       '<p>هل الملائمة «طالب ← رقم حافلته» هي دالة؟</p>' +
       '<table class="gm-table"><thead><tr><th scope="col">اسم الطالب</th><th scope="col">رقم الحافلة</th></tr></thead><tbody>' +
       [['ياسر', 1], ['دانا', 2], ['سامي', 2], ['مها', 3], ['يوسف', 1]].map(([n, b]) => '<tr><td>' + n + '</td><td>' + b + '</td></tr>').join('') +
       '</tbody></table>',
};
function mountExercises() {
  document.querySelectorAll('.gm-exercise[data-exercise]').forEach(el => {
    if (!el.firstChild && GM_EXERCISES[el.dataset.exercise]) el.innerHTML = GM_EXERCISES[el.dataset.exercise];
  });
}

/* Option-based steps (B2): selecting is submitting. One click resolves the step: the correct
   capsule shows its badge, the learner's own pick keeps the selected tint (and goes SemiBold), every
   capsule locks, Continue opens. A wrong pick gets no red mark — a guided step reassures with the
   right answer (GuidedMathPracticeScreen.md → B2; the script authors no wrong-answer treatment).
   Selection and correctness are separate classes: a revealed-correct capsule the learner did not
   pick never looks picked. gmState stores the pick itself, so re-entry and resume rebuild it. */
const GMQ = {
  s30: { correct: 'name' },
  s31: { correct: 'yes' },
  s32: { correct: 'yes' },
};
var gmState = {};                     // sid → picked option; resume-persisted
RESUME_PLAIN_VARS.push('gmState');
const GM_BADGE = '<span class="gm-badge" aria-hidden="true">' + QP_TICK + '</span>';

function gmPaint(sid) {
  const q = GMQ[sid], scr = document.getElementById(sid);
  if (!q || !scr) return;
  const pick = gmState[sid] || null;
  scr.querySelectorAll('.gm-opt').forEach(o => {
    const v = o.dataset.opt, picked = pick === v, right = !!pick && v === q.correct;
    o.classList.toggle('is-picked', picked);
    o.classList.toggle('is-correct', right);
    o.setAttribute('aria-pressed', picked ? 'true' : 'false');
    if (pick) o.setAttribute('aria-disabled', 'true'); else o.removeAttribute('aria-disabled');
    const badge = o.querySelector('.gm-badge');
    if (right && !badge) o.insertAdjacentHTML('beforeend', GM_BADGE);
    if (!right && badge) badge.remove();
    const label = o.querySelector('.gm-opt-label').textContent;
    o.setAttribute('aria-label', label + (right ? '، الإجابة الصحيحة' : '') + (picked && !right ? '، اختيارك' : ''));
  });
  const btn = document.getElementById(sid + '-continue');
  if (btn) btn.disabled = !pick;
}
function gmPick(sid, opt) {
  const q = GMQ[sid];
  if (!q || gmState[sid]) return;      // one resolution, no second attempt
  gmState[sid] = opt;
  gmPaint(sid);
  const ok = opt === q.correct;
  const right = document.querySelector('#' + sid + ' .gm-opt[data-opt="' + q.correct + '"] .gm-opt-label').textContent;
  announce(ok ? 'صحيح.' : 'الإجابة الصحيحة: ' + right + '.');
  /* the solved exercise "נפתור יחד" (item 011): guided, nothing is reported (§6.3c rule 8) */
  try { flushResumeSave(); } catch (e) {}
}
document.addEventListener('click', e => {
  const o = e.target.closest && e.target.closest('.gm-opt');
  const sec = o && o.closest('.screen');
  if (o && sec && GMQ[sec.id]) gmPick(sec.id, o.dataset.opt);
});

/* Non-linear routes. Screen numbers follow the slides, but the hub's branches do not run in slide
   order: each branch's closing screen returns to the hub, its first screen goes back to the hub,
   and the hub itself continues past all three branches. Anything not listed is linear. */
const ROUTE_NEXT = { 8: 23, 12: 8, 16: 8, 21: 8 };
const ROUTE_BACK = { 9: 8, 14: 8, 18: 8, 23: 8 };

/* ═══════════════════════════════════════════════════════════
   Navigation
   ═══════════════════════════════════════════════════════════ */
/* _global-components.md → "Screen-state restoration": a question left with a selection that was never
   checked (attempts === 0, not resolved) comes back fresh — that selection is not an attempt. A question
   left mid-way (attempts > 0) or resolved comes back exactly as it was (its retry popup does not reopen;
   only a return via Back reopens a resolved screen's feedback — goBack → reopenFeedback). Runs on entry
   (resetScreenState) and again in restoreScreenUI, after 30-nav.js re-applies its snapshot — the same
   rule therefore holds on a reload. Question state only: the AB builder's arrows are not touched. */
function resetUncheckedQuestion(sid) {
  if (SAQ[sid]) { const st = saqSt(sid); if (!st.done && !st.attempts) st.picks = {}; }
  if (SCQ[sid]) { const st = scqSt(sid); if (!st.done && !st.attempts) st.selected = null; }
  if (MCQ[sid]) { const st = mcqSt(sid); if (!st.done && !st.attempts) st.selected = []; }
  if (DDC[sid]) {
    const q = DDC[sid];
    if (!q.done && !q.attempts) { q.items.forEach(i => { q.placement[i] = 'source'; }); q.picked = null; }
  }
}
/* Back onto a resolved question screen re-renders its stored outcome in the popup (default position),
   never re-running the check. Nothing else reopens feedback on entry. */
function reopenFeedback(sid) {
  if (SAQ[sid] && saqSt(sid).done) saqPaint(sid, true);
  if (SCQ[sid] && scqSt(sid).done) scqPaint(sid, true);
  if (MCQ[sid] && mcqSt(sid).done) mcqPaint(sid, true);
  if (DDC[sid] && DDC[sid].done) ddcEnter(sid, true);
}

function resetScreenState(n) {
  closeZoom(false);
  closePocket(false);
  // feedback popups and hints never carry across screens (they live in #app, outside the screens); only a
  // return via Back reopens a resolved screen's popup (goBack → reopenFeedback)
  document.querySelectorAll('.scq-popup, .scq-hint-overlay').forEach(el => el.classList.add('hidden'));
  // hotspot pulse rule: on re-entry, dots that are not yet clicked pulse twice again
  document.querySelectorAll('#s' + n + ' .hs-spot.is-settled').forEach(el => el.classList.remove('is-settled'));
  // the DEV harness stays in sync on internal navigation
  if (window.parent !== window) {
    window.parent.postMessage({ type: 'DEV_SCREEN', screen: n }, '*');
  }
  const sid = 's' + n;
  // a full-bleed photo under the report flag: its hover label gets a white pill (styles.css)
  document.getElementById('app')?.classList.toggle('on-photo', !!document.querySelector('#' + sid + '.fito-screen'));
  if (n === 3) paintSelection();
  if (n === 34) mountCompanionClip(sid, 'warmup');
  if (n === 45) mountCompanionClip(sid, 'workout');
  if (n === 56) mountCompanionClip(sid, 'advanced');
  if (n === 75) mountCompanionClip(sid, 'climax2');
  if (n === 50) mountCompanionMedia(sid, 'flex');
  if (n === 65) mountCompanionMedia(sid, 'climax');
  if (!document.getElementById('boot-cover')) playScreenClips(document.getElementById(sid));
  if (!document.getElementById('boot-cover')) narrStart(sid);   // narration (sN-audio): from the start on every entry
  if (n === 7) cfPaint();
  // reaching a branch's closing screen means that document has been checked
  Object.keys(HUB).forEach(k => { if (HUB[k].closing === n) s8Done[k] = true; });
  if (n === 8) hubPaint();
  resetUncheckedQuestion(sid);
  if (SAQ[sid]) saqPaint(sid);
  saqAlignImg(sid);
  if (DDC[sid]) ddcEnter(sid);
  if (n === 24) s24GhStart(); else s24GhStop();
  if (Object.keys(HUB).some(k => HUB[k].closing === n)) mountClosing(sid);
  if ([23, 25, 29, 33, 37].indexOf(n) !== -1) mountCompanion(sid, 'guide');
  if (n === 27 || n === 35) mountCompanion(sid, 'point');
  if (AB[sid]) abPaint(sid);
  if (QPROG[sid]) renderQprog(sid);
  syncHintButton(sid);
  if (SCQ[sid]) scqPaint(sid);
  if (MCQ[sid]) mcqPaint(sid);
  paintPocketButtons();
  if (GMQ[sid]) gmPaint(sid);
  mountFitoImages(sid);
}

/* Screen numbers follow the slides, so a slide merged into its neighbour leaves a gap:
   step over numbers with no screen while still inside this component. */
function neighbourScreen(dir) {
  let n = currentScreen + dir;
  while (n >= PART_FIRST && n <= PART_LAST && !document.querySelector('.screen[data-screen="' + n + '"]')) n += dir;
  return n;
}

function advanceScreen() {
  // Per-screen gates hold for keyboard navigation too — ArrowLeft must not skip an unfinished screen.
  if (currentScreen === 3 && !s3PickedThisPage) return;
  if (currentScreen === 7 && s7Revealed < CF_STEPS) return;
  if (currentScreen === 8 && hubCount() < Object.keys(HUB).length) return;
  if (SAQ['s' + currentScreen] && !saqSt('s' + currentScreen).done) return;
  if (SCQ['s' + currentScreen] && !scqSt('s' + currentScreen).done) return;
  if (MCQ['s' + currentScreen] && !mcqSt('s' + currentScreen).done) return;
  if (DDC['s' + currentScreen] && !DDC['s' + currentScreen].done) return;
  if (GMQ['s' + currentScreen] && !gmState['s' + currentScreen]) return;
  // screen 73 always ends the unit here ("סיימתי", producer 2026-11-26 — no branch to -06)
  if (currentScreen === 73) { finishUnit(); return; }
  // a mid-component stop (XAPI_STOP, 22-scoring.js; 03 at 49): below the promised bar the component ends HERE
  if (!_restoring && typeof stopBlocks === 'function' && stopBlocks(currentScreen)) { reportPartEnd(); return; }
  goTo(ROUTE_NEXT[currentScreen] != null ? ROUTE_NEXT[currentScreen] : neighbourScreen(1));
}

function goBack() {
  const from = currentScreen;
  goTo(ROUTE_BACK[currentScreen] != null ? ROUTE_BACK[currentScreen] : neighbourScreen(-1));
  // arriving via Back on a resolved question reopens its feedback (_global-components.md)
  if (currentScreen !== from) reopenFeedback('s' + currentScreen);
}

/* ─── Keyboard navigation ───────────────────────────────── */
document.addEventListener('keydown', e => {
  if (e.target && (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) return;
  if (e.target && e.target.tagName === 'INPUT') return;
  // Ctrl+arrows belong to the dev harness (60-devbridge.js forwards them), never the learner navigation
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  // arrows inside an in-page radio group move between its options (APG radio group), never the screen
  if (e.target && e.target.closest && e.target.closest('[role="radio"], [role="radiogroup"]')) return;
  // No screen navigation while a modal (report, its confirm, or the zoom) is open
  if (document.getElementById('report-modal')?.hasAttribute('hidden') === false ||
      document.getElementById('report-confirm-modal')?.hasAttribute('hidden') === false) return;
  if (zoomIsOpen() || pocketIsOpen() || hintIsOpen()) return;
  if (e.key === 'ArrowLeft')  advanceScreen();
  if (e.key === 'ArrowRight') goBack();
});

/* ═══════════════════════════════════════════════════════════
   Shared image-zoom modal (720-templates → _global-components.md → "Image zoom").
   Ported from probability-20, extended in two ways:
   - the opener may be the whole frame (`.zoom-frame[data-zoom-src]`) as well as its button, so
     "לחצו על כל מסמך כדי להגדיל אותו" works on the document itself (mouse/touch); the button
     stays the keyboard control;
   - focus moves into the dialog on open and back to the opener's button on close.
   An <img data-zoom-hi="…"> still swaps to its high-resolution file inside the modal only.
   ═══════════════════════════════════════════════════════════ */
let zoomReturnFocus = null;
let zoomLive = null;   // a live zoom (data-zoom-live, s38): { wrapper, ph } — the moved element and its stand-in

function zoomIsOpen() {
  const m = document.getElementById('img-zoom-modal');
  return !!m && !m.classList.contains('hidden');
}

function openZoom(opener) {
  const modal = document.getElementById('img-zoom-modal');
  const stage = document.getElementById('img-zoom-stage');
  const frame = opener.closest('.zoom-frame') || opener.parentElement;
  const wrapper = frame && frame.querySelector('.scq-img-inner, .zoom-img-inner');
  if (!modal || !stage || !wrapper) return;
  stage.innerHTML = '';
  if (frame.hasAttribute('data-zoom-live')) {
    // the element itself moves into the dialog (handlers and state intact); a same-size stand-in holds its place
    const ph = document.createElement('div');
    ph.style.width = wrapper.offsetWidth + 'px'; ph.style.height = wrapper.offsetHeight + 'px';
    wrapper.replaceWith(ph);
    stage.appendChild(wrapper);
    zoomLive = { wrapper, ph };
  } else {
  const clone = wrapper.cloneNode(true);
  clone.querySelectorAll('.img-zoom-btn').forEach(b => b.remove());
  clone.removeAttribute('aria-hidden');
  // a zoomed copy is a picture: no duplicate ids, no builder hook, no live controls (s40, s61/s62)
  clone.removeAttribute('id');
  clone.removeAttribute('data-builder');
  clone.removeAttribute('aria-live');
  clone.querySelectorAll('button, [role="radio"]').forEach(b => b.remove());
  // swap only once loaded, so the modal never shows an empty or resizing frame meanwhile
  clone.querySelectorAll('img[data-zoom-hi]').forEach(img => {
    const hi = new Image();
    hi.onload = () => { if (img.isConnected) img.src = hi.src; };
    hi.src = img.dataset.zoomHi;
  });
  stage.appendChild(clone);
  }
  const label = frame.dataset.zoomLabel;
  modal.querySelector('.img-zoom-panel')?.setAttribute('aria-label', label || 'تكبير الصورة');
  zoomReturnFocus = frame.querySelector('.img-zoom-btn') || opener;
  modal.classList.remove('hidden');
  modal.setAttribute('aria-hidden', 'false');
  modal.querySelector('.img-zoom-close-btn')?.focus();
}

function closeZoom(restoreFocus) {
  const modal = document.getElementById('img-zoom-modal');
  if (!modal || modal.classList.contains('hidden')) return;
  modal.classList.add('hidden');
  modal.setAttribute('aria-hidden', 'true');
  const stage = document.getElementById('img-zoom-stage');
  if (zoomLive) { zoomLive.ph.replaceWith(zoomLive.wrapper); zoomLive = null; }
  if (stage) stage.innerHTML = '';
  if (restoreFocus !== false && zoomReturnFocus && zoomReturnFocus.isConnected) zoomReturnFocus.focus();
  zoomReturnFocus = null;
}

document.addEventListener('click', (e) => {
  if (e.target.closest('[data-zoom-close]')) { closeZoom(); return; }
  const opener = e.target.closest('[data-zoom-src]');
  if (opener && !opener.closest('#img-zoom-modal')) openZoom(opener);
});
document.addEventListener('keydown', (e) => {
  if (!zoomIsOpen()) return;
  if (e.key === 'Escape') { e.preventDefault(); closeZoom(); return; }
  // keep Tab inside the dialog: the close button, plus a live zoom's own controls
  if (e.key === 'Tab') {
    e.preventDefault();
    const all = [...document.querySelectorAll('#img-zoom-modal button:not([disabled]), #img-zoom-modal input:not([disabled])')];
    const i = all.indexOf(document.activeElement);
    all[(i + (e.shiftKey ? -1 : 1) + all.length) % all.length]?.focus();
  }
});


/* ═══════════════════════════════════════════════════════════
   "טבלת הכיס" — the pocket table (script slide 27). A global dialog (#pocket-modal, outside the
   screens): any screen opens it with openPocket(button). Focus moves to its close button, Tab
   stays inside, Escape / the backdrop / the close button close it, and focus returns to the
   button that opened it. Navigating away closes it (resetScreenState).
   ═══════════════════════════════════════════════════════════ */
let pocketReturnFocus = null;

/* The practice screens' corner icon (data-blink) blinks — the notes' global remark, "האייקון מהבהב
   כדי שיהיה ברור שהוא לחיץ" — until the learner has opened the table once. Resume-persisted. */
var pocketOpened = false;
RESUME_PLAIN_VARS.push('pocketOpened');
function paintPocketButtons() {
  document.querySelectorAll('.pocket-btn[data-blink]').forEach(b => b.classList.toggle('is-blinking', !pocketOpened));
}

function pocketIsOpen() {
  const m = document.getElementById('pocket-modal');
  return !!m && !m.classList.contains('hidden');
}
function openPocket(opener) {
  const m = document.getElementById('pocket-modal');
  if (!m) return;
  pocketReturnFocus = opener || null;
  pocketOpened = true;
  paintPocketButtons();
  try { scheduleResumeSave(); } catch (e) {}
  m.classList.remove('hidden');
  m.querySelector('.pocket-close-btn')?.focus();
}
function closePocket(restoreFocus) {
  const m = document.getElementById('pocket-modal');
  if (!m || m.classList.contains('hidden')) return;
  m.classList.add('hidden');
  if (restoreFocus !== false && pocketReturnFocus && pocketReturnFocus.isConnected) pocketReturnFocus.focus();
  pocketReturnFocus = null;
}
document.addEventListener('click', e => {
  if (e.target.closest && e.target.closest('[data-pocket-close]')) closePocket();
});
document.addEventListener('keydown', e => {
  if (!pocketIsOpen()) return;
  if (e.key === 'Escape') { e.preventDefault(); closePocket(); return; }
  // keep Tab inside the dialog: its only control is the close button
  if (e.key === 'Tab') { e.preventDefault(); document.querySelector('#pocket-modal .pocket-close-btn')?.focus(); }
});


/* ═══════════ hook contract ═══════════ */

/* ═══════════════ resume — capture ═══════════════
   No answered state exists on the screens built so far (the character choice is unit-level
   state, kept by 40-resume.js). Extend with the question engines' registries as they arrive —
   see probability-20's capturePartPayload for the full shape. */
function capturePartPayload() {
  var st = {
    currentScreen: currentScreen,
    qResults: Object.assign({}, XAPI_Q_RESULTS),
    inputs: {},
    vars: {},
    ddc: {}
  };
  Object.keys(DDC).forEach(function (k) {
    var q = DDC[k];
    st.ddc[k] = { placement: Object.assign({}, q.placement), attempts: q.attempts, done: q.done,
                  ok: q.ok, lastWrong: q.lastWrong, answer: q.answer };
  });
  RESUME_INPUT_IDS.forEach(function (id) {
    var el = document.getElementById(id);
    if (el) st.inputs[id] = el.value;
  });
  RESUME_PLAIN_VARS.forEach(function (k) {
    try { st.vars[k] = eval(k); } catch (e) {}
  });
  return st;
}

/* ═══════════════ resume — apply ═══════════════
   ⚠️ The parameter MUST stay named `st`: the loop at the bottom runs eval(k + ' = st.vars[k];'),
   which resolves `st` lexically — rename it and every assignment fails silently. */
function applyResumeVars(st) {
  if (!st) return;
  if (st.qResults) XAPI_Q_RESULTS = Object.assign({}, st.qResults);
  if (st.vars) {
    Object.keys(st.vars).forEach(function (k) {
      if (RESUME_PLAIN_VARS.indexOf(k) === -1) return;   /* never assign an unlisted name */
      try { eval(k + ' = st.vars[k];'); } catch (e) {}
    });
  }
  if (st.ddc) {
    Object.keys(st.ddc).forEach(function (k) {
      var q = DDC[k], s = st.ddc[k];
      if (!q || !s) return;
      q.items.forEach(function (i) {
        var w = s.placement && s.placement[i];
        q.placement[i] = (w === 'source' || q.zones.indexOf(w) !== -1) ? w : 'source';
      });
      q.attempts = s.attempts || 0; q.done = !!s.done; q.ok = (s.ok === undefined) ? null : s.ok;
      q.lastWrong = s.lastWrong || null; q.answer = s.answer || null; q.view = 'solution';
    });
  }
}

function applyResumeDom(st) {
  if (!st) return;
  if (st.inputs) {
    RESUME_INPUT_IDS.forEach(function (id) {
      if (typeof st.inputs[id] !== 'string') return;
      var el = document.getElementById(id);
      if (el) el.value = st.inputs[id];
    });
  }
  if (st.texts) {
    RESUME_TEXT_IDS.forEach(function (id) {
      if (typeof st.texts[id] !== 'string') return;
      var el = document.getElementById(id);
      if (el) el.textContent = st.texts[id];
    });
  }
}

/* ═══════════════ resume — the painters ═══════════════
   restoreScreenUI(n) repaints an answered screen; 30-nav.js calls it on EVERY navigation.
   Screen 7's flowchart progress, screen 8's checked documents and the statement-assessment
   answers (saqState) are the state so far. */
function restoreScreenUI(n) {
  if (n === 7) cfPaint();
  if (n === 8) hubPaint();
  resetUncheckedQuestion('s' + n);   // after the snapshot re-apply: an unchecked selection still resets
  if (SAQ['s' + n]) saqPaint('s' + n);
  if (SCQ['s' + n]) scqPaint('s' + n);
  if (MCQ['s' + n]) mcqPaint('s' + n);
  if (AB['s' + n]) abPaint('s' + n);
  if (QPROG['s' + n]) renderQprog('s' + n);
  if (DDC['s' + n]) ddcEnter('s' + n);
  if (GMQ['s' + n]) gmPaint('s' + n);
  try { restoreEndedButton(); } catch (e) {}   // D-8: an ended part's last button stays disabled
}


/* ── part boundaries ──
   advanceScreen()'s gates run first; this wrapper turns an out-of-range navigation into a
   component handover. */
function lastScreenButton() {
  var n = PART_LAST;
  /* The stop screen (XAPI_STOP, 22-scoring.js) is a second, earlier end — but only for a learner below the
     bar: for one who passed it is an ordinary question screen (null: restoreEndedButton leaves it live). */
  if (typeof stopScreen === 'function' && stopScreen() && currentScreen === stopScreen()) {
    if (!stopFailed()) return null;
    n = currentScreen;
  }
  return document.getElementById('s' + n + '-check') ||
         document.getElementById('s' + n + '-continue');
}

/* The one end-of-part report (func-02 xapiEndPart, without its PartNav hop): the component
   'completed' with partResult() (22-scoring.js; on every exit, failing ones included — guide §6.5),
   the button disabled, the verdict recorded in the document (D-12) and saved. Once per page load
   (_partEndReported): a second press only re-disables the button; across reloads the 'done' ledger
   does the same job. */
var _partEndReported = false;
function reportPartEnd() {
  var res = partResult();
  if (_partEndReported) { var b = lastScreenButton(); if (b) { b.disabled = true; b.setAttribute('aria-disabled', 'true'); } return res; }
  _partEndReported = true;
  try { xapiEndComponent(res, lastScreenButton()); } catch (e) {}
  try { setUnitResult(partResultKey(), res && res.success === false ? 'fail' : 'pass'); } catch (e) {}
  try { flushResumeSave(); } catch (e) {}
  return res;
}

/* The learner left the component's last screen forward. The PLATFORM decides what comes next:
   the component reports and stops. The hop lives on only for a local walkthrough (DEV_NAV). */
function leaveToPart(destSlug, destFirstScreen) {
  reportPartEnd();
  if (DEV_NAV) {
    try { writeForwardState(destSlug, '#screen=' + currentScreen, destFirstScreen); } catch (e) {}
    window.location.replace('../' + destSlug + '/index.html' + window.location.search);
  }
}

/* The unit's last screen. There is no unit 'completed' — the platform derives it. */
function finishUnit() {
  reportPartEnd();
}

var _goToCore = goTo;
window.goTo = function (n) {
  if (n > PART_LAST) {
    if (PART_NEXT) leaveToPart(PART_NEXT, PART_LAST + 1);
    else finishUnit();
    return;
  }
  if (n < PART_FIRST) {
    if (PART_PREV) goBackToPreviousPart(PART_PREV, '#screen=' + (PART_FIRST - 1));
    return;
  }
  _goToCore(n);
};

/* The landing screen is decided by the resume document (50-loader.js); this only builds the
   live documents and puts a first-time learner on the component's own first screen. */
function partBoot() {
  mountStaffDocs();
  mountGraphs();
  mountDiagrams();
  mountScatters();
  mountMiniGraphs();
  mountTimeGraphs();
  mountExercises();
  goTo(PART_FIRST);
  revealPendingAfterCover();
}

/* The landing screen's entrance motion waits for the boot cover (see goTo in 30-nav.js): both the
   inline safety net in index.html and 50-loader.js remove the cover, so watch for its removal
   rather than hooking either path. Reveals whichever screen is active at that moment — the first
   screen, or the one a resume restored. */
function revealPendingAfterCover() {
  // the clips start after the cover even without the motion engine
  const run = () => {
    const scr = document.querySelector('.screen.active');
    playScreenClips(scr);
    if (scr) narrStart(scr.id);
    if (window.Motion) Motion.reveal(scr);
  };
  if (!document.getElementById('boot-cover')) { run(); return; }
  const mo = new MutationObserver(() => {
    if (document.getElementById('boot-cover')) return;
    mo.disconnect();
    run();
  });
  mo.observe(document.body, { childList: true });
}
