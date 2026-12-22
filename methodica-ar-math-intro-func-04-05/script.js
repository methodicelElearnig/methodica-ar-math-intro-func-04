'use strict';
/* ═══════════ methodica-ar-math-intro-func-04-05 — component 5 of methodica-ar-math-intro-func-04 ═══════════
   רכיב 5 — שיא 1 (script slides 65–73 of מבוא לפונקציות 21.4 להפקה_11102026.pptx).

   BUILD STATUS: slides 65 (TransitionScreen — "שאלת השיא"), 66 (FullImageWithTextOverlay — the
   concert night), 67–69 (the climax question, parts א–ג), 70 (FullImageWithTextOverlay — "נשארו 5
   דקות"), 71–72 (parts ד–ה) and 73 (FullImageWithTextOverlay — the ending, "סיימתי") are built — the
   component is complete. Slide 64 is this component's divider.
   Screen numbers are PROVISIONAL (= the slide numbers, producer 2026-10-11) until the unit-wide
   screen map is fixed; renumber together with PART_FIRST/PART_LAST and the markup ids.
   PART_LAST = 73: the component is complete (slide 74 is the divider of component 6).

   Shared behaviour comes from ../unit-js; this file is this component's CONFIGURATION ONLY.
   The screen logic and the hook contract live in ../unit-js/70-screens.js, which loads right
   after it. */

var TOTAL_SCREENS = 83;                    // unit-wide numbering bound (goTo) — provisional
var PART_FIRST = 65;
var PART_LAST  = 73;

/* The components on either side of this one. PART_PREV mirrors -04's PART_NEXT: production hides
   screen 65's "חזרה" (hideCrossPartBack); ?dev=1 takes it back into -04. */
var PART_NEXT = 'methodica-ar-math-intro-func-04-06';
var PART_PREV = 'methodica-ar-math-intro-func-04-04';

var XAPI_COMP_SLUG = 'methodica-ar-math-intro-func-04-05';
var XAPI_COMP_ID   = XAPI_ID_PREFIX + XAPI_COMP_SLUG + '/';

/* ── xAPI configuration (phase 4, 29.11.26) — docs-and-tools/CATALOGUE-MAP.md, _test/verify-metadata.js ── */
var XAPI_METADATA_FILE = '../metadata/methodica-ar-math-intro-func-04-05.json?v=2026122201ar';   // ?v= = the pages' (guide §9)

/* screen -> [subContent suffix, page-in-item]. Screens not listed have no catalogue item. */
var SCREEN_TO_SUBCONTENT = {
  65: ['001', 1], 66: ['001', 2], 67: ['001', 3], 68: ['001', 4], 69: ['001', 5], 70: ['001', 6],
  71: ['001', 7], 72: ['001', 8], 73: ['001', 9]
};

/* Items that carry a code-graded question. */
var XAPI_EVAL_ITEMS = { '001': 1 };
/* The one item is the whole climax question: it passes at the mark the screen promises. */
var XAPI_PASS_SCALED = 0.8;
/* The component result (unit owner, 29.11.26): see 22-scoring.js partGateResult(). */
var XAPI_PART_GATE = { by: 'questions', need: 4, of: 5 };   // screen 65: "עליכם להצליח ב-4 לפחות"

/* Screen -> how its Check becomes the catalogue's answers (22-scoring.js xapiReportScreen). Every string is
   the catalogue's, from metadata/methodica-ar-math-intro-func-04-05.json. */
var XAPI_SCREEN_Q = {
  67: { t: 'scq', q: 'q1', opt: { c1: '4415', c2: '4416', c3: '4417', c4: '4418', c5: '4417', c6: '4419',
        r1: 'الصف 3 (التذكرة 4415)', r2: 'الصف 12 (التذكرة 4416)', r3: 'الصف 8 (التذكرة 4417)', r4: 'الصف 12 (التذكرة 4418)', r5: 'الصف 21 (التذكرة 4417)', r6: 'الصف 5 (التذكرة 4419)',
        ok: 'سليمة' } },   // ticket 4417 is listed twice (c3, c5): either cell is the right pick
  68: { t: 'scq', q: 'q2', opt: { a: 'المواقع غير سليمة، لأن هناك تذاكر أكثر في الصف 2', b: 'المواقع غير سليمة، لأن هناك تذاكر مخصَّصة لصفّين', c: 'المواقع سليمة، لأن كل تذكرة مخصَّصة لصف واحد على الأقل', d: 'المواقع سليمة، فمن الممكن أن يكون لعدة تذاكر الصف نفسه' } },
  69: { t: 'scq', q: 'q3', opt: { a: 'x = 1', b: 'y = 1' } },
  71: { t: 'saq', qs: [{ q: 'q4', yn: 'still' }] },
  72: { t: 'saq', qs: [{ q: 'q5', steps: { graph: 'الرسم البياني', why: 'الشرح' },
        opt: { graph: { a: 'الرسم البياني أ', b: 'الرسم البياني ب' },
               why: { two: 'هناك ساعة سُجّل فيها في المجمّع عددان مختلفان من الأشخاص', down: 'الرسم البياني ينخفض في جزء من الوقت، وعدد الأشخاص في المجمّع يمكن أن يزداد فقط',
                      origin: 'الرسم البياني لا يبدأ من نقطة أصل المحاور', peak: 'عدد الأشخاص يصل إلى ذروة ثم ينخفض' } } }] }
};

