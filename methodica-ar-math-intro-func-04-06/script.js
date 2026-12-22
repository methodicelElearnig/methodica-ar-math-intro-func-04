'use strict';
/* ═══════════ methodica-ar-math-intro-func-04-06 — component 6 of methodica-ar-math-intro-func-04 ═══════════
   רכיב 6 — שיא 2 (script slides 75–82 of מבוא לפונקציות 21.4 להפקה_11102026.pptx).

   BUILD STATUS: slides 75 (TransitionScreen — "שאלת השיא", 4 parts), 76 (FullImageWithTextOverlay —
   the music festival), 77 (part א), 78 (FullImageWithTextOverlay — "נשארו כמה דקות"), 79–81 (parts
   ב–ד) and 82 (FullImageWithTextOverlay — the ending, "סיימתי") are built — the component, and the
   unit, are complete. Slide 74 is this component's divider.
   Screen numbers are PROVISIONAL (= the slide numbers, producer 2026-10-11) until the unit-wide
   screen map is fixed; renumber together with PART_FIRST/PART_LAST and the markup ids.
   PART_LAST = 82: the last screen of the unit.

   Shared behaviour comes from ../unit-js; this file is this component's CONFIGURATION ONLY.
   The screen logic and the hook contract live in ../unit-js/70-screens.js, which loads right
   after it. */

var TOTAL_SCREENS = 83;                    // unit-wide numbering bound (goTo) — provisional
var PART_FIRST = 75;
var PART_LAST  = 82;

/* The components on either side of this one. Empty means an edge of the unit: this is the LAST
   component, so leaving screen 82 forward ends the unit (finishUnit), as probability-20's -06.
   PART_PREV mirrors -05's PART_NEXT: production hides screen 75's "חזרה" (hideCrossPartBack);
   ?dev=1 takes it back into -05. */
var PART_NEXT = '';
var PART_PREV = 'methodica-ar-math-intro-func-04-05';

var XAPI_COMP_SLUG = 'methodica-ar-math-intro-func-04-06';
var XAPI_COMP_ID   = XAPI_ID_PREFIX + XAPI_COMP_SLUG + '/';

/* ── xAPI configuration (phase 4, 29.11.26) — docs-and-tools/CATALOGUE-MAP.md, _test/verify-metadata.js ── */
var XAPI_METADATA_FILE = '../metadata/methodica-ar-math-intro-func-04-06.json?v=2026122201ar';   // ?v= = the pages' (guide §9)

/* screen -> [subContent suffix, page-in-item]. Screens not listed have no catalogue item. */
var SCREEN_TO_SUBCONTENT = {
  75: ['001', 1], 76: ['001', 2], 77: ['001', 3], 78: ['001', 4], 79: ['001', 5], 80: ['001', 6],
  81: ['001', 7], 82: ['001', 8]
};

/* Items that carry a code-graded question. */
var XAPI_EVAL_ITEMS = { '001': 1 };
/* The one item is the whole climax question: it passes at the mark the screen promises. */
var XAPI_PASS_SCALED = 0.75;
/* The component result (unit owner, 29.11.26): see 22-scoring.js partGateResult(). */
var XAPI_PART_GATE = { by: 'questions', need: 3, of: 4 };   // screen 75: "עליכם להצליח ב-3 לפחות"

/* Screen -> how its Check becomes the catalogue's answers (22-scoring.js xapiReportScreen). Every string is
   the catalogue's, from metadata/methodica-ar-math-intro-func-04-06.json. */
var XAPI_SCREEN_Q = {
  77: { t: 'scq', q: 'q1', opt: { c1: '2,083', c2: '2,084', c3: '2,085', c4: '2,086', c5: '2,085', c6: '2,087',
        r1: 'الغابة (السوار 2,083)', r2: 'المسرح الرئيسي (السوار 2,084)', r3: 'المسرح الرئيسي (السوار 2,085)', r4: 'الخيمة الإلكترونية (السوار 2,086)', r5: 'الخيمة الإلكترونية (السوار 2,085)', r6: 'الغابة (السوار 2,087)',
        ok: 'سليمة' } },   // bracelet 2,085 is listed twice (c3, c5): either cell is the right pick
  79: { t: 'saq', qs: [{ q: 'q2', yn: 'still' }] },
  80: { t: 'scq', q: 'q3', opt: { a: 'الرسم البياني أ، لأن كمية الماء ترتفع خلال جزء من اليوم', b: 'الرسم البياني أ، لأن كمية الماء نفسها تظهر في ساعات مختلفة', c: 'الرسم البياني ب، لأنه تظهر في الساعة نفسها كميات ماء مختلفة', d: 'الرسمان البيانيان، لأن كمية الماء ليست صفرًا في نهاية اليوم' } },
  81: { t: 'scq', q: 'q4', opt: { a: 'الملائمة غير سليمة: الأساور 2,045–2,050 مخصَّصة لكشكين مختلفين', b: 'الملائمة غير سليمة: لكشك البيتزا أساور مخصَّصة أكثر من كشك الفلافل', c: 'الملائمة سليمة: لكل سوار كشك واحد على الأقل مخصَّص لاستلام وجبة', d: 'الملائمة سليمة: من الممكن أن يُخصَّص الكشك نفسه لعدة أساور مختلفة' } }
};

