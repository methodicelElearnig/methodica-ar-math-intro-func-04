'use strict';
/* ═══════════ methodica-ar-math-intro-func-04-02 — component 2 of methodica-ar-math-intro-func-04 ═══════════
   רכיב 2 — תרגול סטנדרטי (script slides 37–43 of מבוא לפונקציות 21.4 להפקה_11102026.pptx).

   BUILD STATUS: slides 37 (TransitionScreen — "5 שאלות") and 38–43 (practice questions 1–5 of 5;
   41–42 are question 4's two parts)
   are built. Slide 36 is this component's divider; slides 34–35 (the warm-up) belong to component 1.
   Screen numbers are PROVISIONAL (= the slide numbers, producer 2026-10-11) until the unit-wide
   screen map is fixed; renumber together with PART_FIRST/PART_LAST and the markup ids.
   PART_LAST = 43: the component is complete (slide 44 is the divider of component 3).

   Shared behaviour comes from ../unit-js; this file is this component's CONFIGURATION ONLY.
   The screen logic and the hook contract live in ../unit-js/70-screens.js, which loads right
   after it. */

var TOTAL_SCREENS = 83;                    // unit-wide numbering bound (goTo) — provisional
var PART_FIRST = 37;
var PART_LAST  = 43;

/* The components on either side of this one. PART_PREV mirrors -01's PART_NEXT: production hides
   screen 37's "חזרה" (hideCrossPartBack); ?dev=1 takes it back into -01. */
var PART_NEXT = 'methodica-ar-math-intro-func-04-03';
var PART_PREV = 'methodica-ar-math-intro-func-04-01';

var XAPI_COMP_SLUG = 'methodica-ar-math-intro-func-04-02';
var XAPI_COMP_ID   = XAPI_ID_PREFIX + XAPI_COMP_SLUG + '/';

/* ── xAPI configuration (phase 4, 29.11.26) — docs-and-tools/CATALOGUE-MAP.md, _test/verify-metadata.js ── */
var XAPI_METADATA_FILE = '../metadata/methodica-ar-math-intro-func-04-02.json?v=2026122201ar';   // ?v= = the pages' (guide §9)

/* screen -> [subContent suffix, page-in-item]. Screens not listed have no catalogue item. */
var SCREEN_TO_SUBCONTENT = {
  37: ['001', 1], 38: ['001', 2], 39: ['002', 1], 40: ['003', 1], 41: ['004', 1], 42: ['004', 2],
  43: ['005', 1]
};

/* Items that carry a code-graded question. */
var XAPI_EVAL_ITEMS = { '001': 1, '002': 1, '003': 1, '004': 1, '005': 1 };
/* Items that are ONE progress question on screen: right only if every part is (its progress dot). */
var XAPI_ITEM_ALL_CORRECT = { '001': 1, '004': 1 };
/* The component result (unit owner, 29.11.26): see 22-scoring.js partGateResult(). */
var XAPI_PART_GATE = { by: 'items', need: 4, of: 5 };   // screen 37: "צריך לענות נכון על 4 שאלות לפחות"

/* Screen -> how its Check becomes the catalogue's answers (22-scoring.js xapiReportScreen). Every string is
   the catalogue's, from metadata/methodica-ar-math-intro-func-04-02.json. */
var XAPI_SCREEN_Q = {
  38: { t: 'saq', qs: [{ q: 'q1', num: 'count' }, { q: 'q2', yn: 'two' }, { q: 'q3', yn: 'claim' }] },
  39: { t: 'scq', q: 'q1', opt: { a: 'نعم، لأن لكل ساعة درجة حرارة واحدة', b: 'نعم، يمكن أن تظهر درجة حرارة واحدة في ساعات مختلفة', c: 'لا، لأن للساعة نفسها درجتَي حرارة', d: 'لا، لأن 27 يظهر مرتين' } },
  40: { t: 'scq', q: 'q1', opt: { 1: '1', 2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7' } },   // the dot at x = n
  41: { t: 'saq', qs: [{ q: 'q1', row: 'who', opt: { dan: 'جاد', maya: 'ريم' } }] },
  42: { t: 'scq', q: 'q2', opt: { a: 'إذا أخذ طالبان الكاميرا نفسها', b: 'إذا كانت في الخزانة 30 كاميرا بدلًا من 25', c: 'إذا كانت في الخزانة بالضبط 20 كاميرا', d: 'إذا أخذ طالب واحد كاميرتين للحصة نفسها' } },
  43: { t: 'ddc', q: 'q1',
        items: { verbal: 'وصف كلامي', arrowsBad: 'مخطط بالأسهم 1', graphV: 'رسم بياني 1', arrowsOk: 'مخطط بالأسهم 2', table: 'جدول', graphZig: 'رسم بياني 2' },
        zones: { yes1: 'تمثّل دالة', yes2: 'تمثّل دالة', yes3: 'تمثّل دالة', no1: 'لا تمثّل دالة', no2: 'لا تمثّل دالة', no3: 'لا تمثّل دالة' } }
};

