'use strict';
/* ═══════════ methodica-ar-math-intro-func-04-01 — component 1 of methodica-ar-math-intro-func-04 ═══════════
   רכיב 1 — הקניה (script slides 2–33 of מבוא לפונקציות 21.4 להפקה_11102026.pptx).

   BUILD STATUS: slides 3 (companion-character selection, TwoOptionSelection), 4 (hook — the
   concert, FullImageWithTextOverlay), 5 (hook — the three staff documents, local FITO variant
   with zoom) 6 (lead-in to the check, FITO with an in-card call to action) 7 (the checking flowchart,
   local AccordionText variant on the Figma Chartflow WIP design) and 8 (the documents hub — slides
   8/13/17/22 as one screen in four states, Figma PlaylistView) and 9 (table branch, step 1 —
   statement assessment, local TrueFalseQuestion variant) 10, 11 (table branch, steps 2–3) and 12 (table branch
   closing, HookClosing-02-TextCharacter), 14–16 (the arrows branch: steps 1–2 and its closing;
   slide 13 is the hub's state 1) and 18–21 (the verbal branch; slide 17 is the hub's state 2), 23 (bridge to the graph and the
   algebraic representation, TextWithCallout; slide 22 is the hub's state 3)
   are built.
   Screen numbers are PROVISIONAL (= the slide numbers, producer 2026-10-11) until the unit-wide
   screen map is fixed; renumber together with PART_FIRST/PART_LAST and the markup ids.
   PART_LAST = 35: the component's last slide (component 1 = slides 3–35; slide 36 is the
   divider of component 2). 34–35 = the warm-up before the practice (TransitionScreen + SingleChoiceQuestion - ImageOptions).

   Shared behaviour comes from ../unit-js; this file is this component's CONFIGURATION ONLY.
   The screen logic and the hook contract live in ../unit-js/70-screens.js, which loads right
   after it. */

var TOTAL_SCREENS = 83;                    // unit-wide numbering bound (goTo) — provisional
var PART_FIRST = 3;
var PART_LAST  = 35;

/* The components on either side of this one. Empty means an edge of the unit. */
var PART_NEXT = 'methodica-ar-math-intro-func-04-02';
var PART_PREV = '';

var XAPI_COMP_SLUG = 'methodica-ar-math-intro-func-04-01';
var XAPI_COMP_ID   = XAPI_ID_PREFIX + XAPI_COMP_SLUG + '/';

/* ── xAPI configuration (phase 4, 29.11.26) — docs-and-tools/CATALOGUE-MAP.md, _test/verify-metadata.js ── */
var XAPI_METADATA_FILE = '../metadata/methodica-ar-math-intro-func-04-01.json?v=2026122201ar';   // ?v= = the pages' (guide §9)

/* screen -> [subContent suffix, page-in-item]. Screens not listed have no catalogue item. */
var SCREEN_TO_SUBCONTENT = {
  3: ['001', 1], 4: ['002', 1], 5: ['002', 2], 6: ['003', 1], 7: ['003', 2], 8: ['004', 1], 9: ['005', 1],
  10: ['005', 2], 11: ['005', 3], 12: ['005', 4], 14: ['006', 1], 15: ['006', 2], 16: ['006', 3],
  18: ['007', 1], 19: ['007', 2], 20: ['007', 3], 21: ['007', 4], 23: ['008', 1], 24: ['008', 2],
  25: ['009', 1], 26: ['009', 2], 27: ['010', 1], 28: ['011', 1], 29: ['011', 2], 30: ['011', 3],
  31: ['011', 4], 32: ['011', 5], 33: ['011', 6], 34: ['012', 1], 35: ['012', 2]
};

/* Items that carry a code-graded question. */
var XAPI_EVAL_ITEMS = { '005': 1, '006': 1, '007': 1, '008': 1, '012': 1 };
/* The component result (unit owner, 29.11.26): see 22-scoring.js partGateResult(). */
var XAPI_PART_GATE = { by: 'questions', need: 6, of: 10 };   // nothing promised on screen: 60 % of the 10 questions (MOE 22.11 basis; Monday 13752742635, 21.12.26 — was need 0, always passed); score = right ÷ 10
/* The documents hub: a branch's closing screen returns FORWARD to screen 8 (20-xapi.js _xapiIsBackward). */
var XAPI_FORWARD_EDGES = { 12: 8, 16: 8, 21: 8 };

/* Screen -> how its Check becomes the catalogue's answers (22-scoring.js xapiReportScreen). Every string is
   the catalogue's, from metadata/methodica-ar-math-intro-func-04-01.json. */
var XAPI_SCREEN_Q = {
  9: { t: 'saq', qs: [{ q: 'q1', pairs: { domain: 'ما هو المجال؟', range: 'ما هو المدى؟' }, opt: { tickets: 'أرقام التذاكر', rows: 'أرقام الصفوف' } }] },
  10: { t: 'saq', qs: [{ q: 'q2', yn: 'all' }] },
  11: { t: 'saq', qs: [{ q: 'q3', yn: 'one' }] },
  14: { t: 'saq', qs: [{ q: 'q1', pairs: { domain: 'ما هو المجال؟', range: 'ما هو المدى؟' }, opt: { tickets: 'أرقام التذاكر', rows: 'أرقام الصفوف' } }] },
  15: { t: 'saq', qs: [{ q: 'q2', yn: 'all' }] },
  18: { t: 'saq', qs: [{ q: 'q1', pairs: { domain: 'ما هو المجال؟', range: 'ما هو المدى؟' }, opt: { tickets: 'أرقام التذاكر', rows: 'أرقام الصفوف' } }] },
  19: { t: 'saq', qs: [{ q: 'q2', yn: 'all' }] },
  20: { t: 'saq', qs: [{ q: 'q3', yn: 'one' }] },
  24: { t: 'ddc', q: 'q1', items: { blue: 'الرسم البياني الأزرق', orange: 'الرسم البياني البرتقالي' }, zones: { yes: 'هذه دالة', no: 'هذه ليست دالة' } },
  35: { t: 'scq', q: 'q1', opt: { a: 'المخطط أ', b: 'المخطط ب' } }
};

