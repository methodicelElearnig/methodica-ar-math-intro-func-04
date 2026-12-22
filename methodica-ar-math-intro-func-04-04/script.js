'use strict';
/* ═══════════ methodica-ar-math-intro-func-04-04 — component 4 of methodica-ar-math-intro-func-04 ═══════════
   רכיב 4 — תרגול מתקדם (script slides 56–63 of מבוא לפונקציות 21.4 להפקה_11102026.pptx).

   BUILD STATUS: slides 56 (TransitionScreen — "4 שאלות מתקדמות") and 57–63 (the advanced set,
   questions 1–4 of 4; 59–60 are question 3's two parts, 61–63 question 4's three) are built — the
   component is complete. Slide 55 is this component's divider.
   Screen numbers are PROVISIONAL (= the slide numbers, producer 2026-10-11) until the unit-wide
   screen map is fixed; renumber together with PART_FIRST/PART_LAST and the markup ids.
   PART_LAST = 63: the component is complete (slide 64 is the divider of component 5).

   Shared behaviour comes from ../unit-js; this file is this component's CONFIGURATION ONLY.
   The screen logic and the hook contract live in ../unit-js/70-screens.js, which loads right
   after it. */

var TOTAL_SCREENS = 83;                    // unit-wide numbering bound (goTo) — provisional
var PART_FIRST = 56;
var PART_LAST  = 63;

/* The components on either side of this one. PART_PREV mirrors -03's PART_NEXT: production hides
   screen 56's "חזרה" (hideCrossPartBack); ?dev=1 takes it back into -03. */
var PART_NEXT = 'methodica-ar-math-intro-func-04-05';
var PART_PREV = 'methodica-ar-math-intro-func-04-03';

var XAPI_COMP_SLUG = 'methodica-ar-math-intro-func-04-04';
var XAPI_COMP_ID   = XAPI_ID_PREFIX + XAPI_COMP_SLUG + '/';

/* ── xAPI configuration (phase 4, 29.11.26) — docs-and-tools/CATALOGUE-MAP.md, _test/verify-metadata.js ── */
var XAPI_METADATA_FILE = '../metadata/methodica-ar-math-intro-func-04-04.json?v=2026122201ar';   // ?v= = the pages' (guide §9)

/* screen -> [subContent suffix, page-in-item]. Screens not listed have no catalogue item. */
var SCREEN_TO_SUBCONTENT = {
  56: ['001', 1], 57: ['001', 2], 58: ['002', 1], 59: ['003', 1], 60: ['003', 2], 61: ['004', 1],
  62: ['004', 2], 63: ['004', 3]
};

/* Items that carry a code-graded question. */
var XAPI_EVAL_ITEMS = { '001': 1, '002': 1, '003': 1, '004': 1 };
/* Items that are ONE progress question on screen: right only if every part is (its progress dot). */
var XAPI_ITEM_ALL_CORRECT = { '001': 1, '003': 1, '004': 1 };
/* The component result (unit owner, 29.11.26): see 22-scoring.js partGateResult(). */
var XAPI_PART_GATE = { by: 'items', need: 3, of: 4 };   // nothing promised on screen: 60% of the four progress items

/* Screen -> how its Check becomes the catalogue's answers (22-scoring.js xapiReportScreen). Every string is
   the catalogue's, from metadata/methodica-ar-math-intro-func-04-04.json. */
var XAPI_SCREEN_Q = {
  57: { t: 'saq', qs: [{ q: 'q1', yn: 'trans' }, { q: 'q2', yn: 'letters' }, { q: 'q3', yn: 'reverse' }] },
  58: { t: 'mcq', q: 'q1', opt: { verbal: 'وصف كلامي', table: 'جدول الطلبات وأزمنة التوصيل', alg: 'تمثيل جبري' } },
  59: { t: 'scq', q: 'q1', opt: { a: 'لا أحد', b: 'يونس', c: 'ليث', d: 'هبة' } },
  60: { t: 'scq', q: 'q2', opt: { a: 'قد يلائم اسم واحد أكثر من صف واحد في التخصيص حسب الأسماء. الأفضل التعرّف حسب رقم الهوية', b: 'المدى هو الصفوف، ولذلك يجب أن يكون لكل صف طالب واحد فقط', c: 'المشكلة أن طالبين قد يكون لهما الصف نفسه. يجب إضافة صفوف أخرى', d: 'لا توجد مشكلة في اقتراح هبة، ما دام لكل طالب صف واحد' } },
  61: { t: 'scq', q: 'q1', opt: { a: 'كل حيوان أليف يلائمه طفل واحد فقط', b: 'كل الحيوانات الأليفة يلائمها طفل واحد على الأقل', c: 'كل طفل يلائمه حيوان أليف واحد فقط', d: 'كل طفل يلائمه حيوان أليف واحد على الأقل' } },
  62: { t: 'scq', q: 'q2', opt: { a: 'هناك حيوان لا يربيه أي طفل', b: 'هناك حيوان يربّيه طفلان مختلفان', c: 'الإجابتان صحيحتان' } },
  63: { t: 'scq', q: 'q3', opt: { a: 'كل طفل يلائمه حيوان واحد فقط، وكل حيوان يلائمه طفل واحد فقط', b: 'كل طفل يلائمه حيوان واحد على الأقل، وكل حيوان يلائمه طفل واحد على الأقل', c: 'كل الأطفال يلائمهم الحيوان نفسه، وكل حيوان يلائمه طفل واحد على الأقل', d: 'كل طفل تلائمه عدة حيوانات، وكل حيوان يلائمه طفل واحد فقط' } }
};

