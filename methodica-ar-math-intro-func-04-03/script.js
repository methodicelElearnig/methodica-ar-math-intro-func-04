'use strict';
/* ═══════════ methodica-ar-math-intro-func-04-03 — component 3 of methodica-ar-math-intro-func-04 ═══════════
   רכיב 3 — תרגול בסיסי וסטנדרטי ב' (script slides 45–54 of מבוא לפונקציות 21.4 להפקה_11102026.pptx).

   BUILD STATUS: slides 45 (TransitionScreen — "3 שאלות"), 46–49 (practice set B, questions 1–3
   of 3; 46–47 are question 1's two parts), 50 (TransitionScreen — "2 תרגילים") and 51–54 (set C:
   question 1 parts א/ב, question 2 parts א/ב) are built — the component is complete. Slide 44 is this component's divider.
   Screen numbers are PROVISIONAL (= the slide numbers, producer 2026-10-11) until the unit-wide
   screen map is fixed; renumber together with PART_FIRST/PART_LAST and the markup ids.
   PART_LAST = 54: the component is complete (slide 55 is the divider of component 4).

   Shared behaviour comes from ../unit-js; this file is this component's CONFIGURATION ONLY.
   The screen logic and the hook contract live in ../unit-js/70-screens.js, which loads right
   after it. */

var TOTAL_SCREENS = 83;                    // unit-wide numbering bound (goTo) — provisional
var PART_FIRST = 45;
var PART_LAST  = 54;

/* The components on either side of this one. PART_PREV mirrors -02's PART_NEXT: production hides
   screen 45's "חזרה" (hideCrossPartBack); ?dev=1 takes it back into -02. */
var PART_NEXT = 'methodica-ar-math-intro-func-04-04';
var PART_PREV = 'methodica-ar-math-intro-func-04-02';

var XAPI_COMP_SLUG = 'methodica-ar-math-intro-func-04-03';
var XAPI_COMP_ID   = XAPI_ID_PREFIX + XAPI_COMP_SLUG + '/';

/* ── xAPI configuration (phase 4, 29.11.26) — docs-and-tools/CATALOGUE-MAP.md, _test/verify-metadata.js ── */
var XAPI_METADATA_FILE = '../metadata/methodica-ar-math-intro-func-04-03.json?v=2026122201ar';   // ?v= = the pages' (guide §9)

/* screen -> [subContent suffix, page-in-item]. Screens not listed have no catalogue item. */
var SCREEN_TO_SUBCONTENT = {
  45: ['001', 1], 46: ['001', 2], 47: ['001', 3], 48: ['002', 1], 49: ['003', 1], 50: ['004', 1],
  51: ['004', 2], 52: ['004', 3], 53: ['005', 1], 54: ['005', 2]
};

/* Items that carry a code-graded question. */
var XAPI_EVAL_ITEMS = { '001': 1, '002': 1, '003': 1, '004': 1, '005': 1 };
/* Items that are ONE progress question on screen: right only if every part is (its progress dot). */
var XAPI_ITEM_ALL_CORRECT = { '001': 1, '004': 1, '005': 1 };
/* The component result (unit owner, 29.11.26): see 22-scoring.js partGateResult(). */
/* Screen 45: "3 שאלות … ענו נכון על 2 שאלות ומעלה כדי להתקדם" — 2 of the 3 required items 001–003 (Monday
   13819214880, 21.12.26; was 3 of all 5, "nothing promised on screen"). 004–005, the harder two after screen 50,
   are reported and never scored (rule of 17.12: required questions only in score). Score = required items right ÷ 3. */
var XAPI_PART_GATE = { by: 'items', need: 2, of: 3, items: ['001', '002', '003'] };
/* Below 2 of 3, the forward move off screen 49 (the third required question) ends the component there:
   'completed' success:false, and screens 50–54 are not shown (22-scoring.js XAPI_STOP). */
var XAPI_STOP = { at: 49 };
var PART_END_SCREENS = [49, PART_LAST];   // restoreEndedButton (20-xapi.js): 49 ends the part for a learner below the bar

/* Screen -> how its Check becomes the catalogue's answers (22-scoring.js xapiReportScreen). Every string is
   the catalogue's, from metadata/methodica-ar-math-intro-func-04-03.json. */
var XAPI_SCREEN_Q = {
  46: { t: 'scq', q: 'q1', opt: { a: 'المخطط أ', b: 'المخطط ب' } },
  47: { t: 'scq', q: 'q2', opt: { a: 'يوجد طالب مرتبط بناديين', b: 'يوجد نادٍ لا يرتبط به أي طالب', c: 'يوجد طالب غير مرتبط بأي نادٍ' } },
  48: { t: 'scq', q: 'q1', opt: { a: 'ƒ(x) = x + 3', b: 'x = 4', c: 'y = 2' } },
  49: { t: 'ddc', q: 'q1', items: { n216: '216', n220: '220', n211: '211', n219: '219' }, zones: { cell: 'الخانة المعلَّمة' } },
  51: { t: 'scq', q: 'q1', opt: { a: 'الملائمة ليست دالة، لأنه خُصّصت لكل طالب في المنتخب خزانتان', b: 'الملائمة ليست دالة، لأن هناك خزائن أكثر من الطلاب', c: 'الملائمة هي دالة، لأنه خُصّصت لكل طالب خزانة واحدة على الأقل', d: 'الملائمة هي دالة، لأنه يمكن أن تُخصَّص الخزانة نفسها لعدة طلاب' } },
  52: { t: 'scq', q: 'q2', opt: { a: 'إضافة خزائن أخرى بجانب قاعة الرياضة', b: 'تحديد أن تُخصَّص لكل طالب خزانة واحدة فقط', c: 'تخصيص الخزانة نفسها لجميع طلاب المنتخب', d: 'إضافة طلاب آخرين إلى منتخب الرياضة' } },
  53: { t: 'scq', q: 'q1', opt: { a: 'قائمة استعارات علاء', b: 'قائمة استعارات تامر' } },
  54: { t: 'scq', q: 'q2', opt: { a: 'التأكد من أن كل تاريخ إرجاع يظهر مرة واحدة فقط', b: 'التأكد من وجود عدد زوجي من الاستعارات والإرجاعات', c: 'التأكد من أن لكل رقم استعارة يظهر تاريخ إرجاع واحد ووحيد', d: 'إضافة عمود آخر لتاريخ الاستعارة' } }
};

