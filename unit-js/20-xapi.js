'use strict';
/* ═══════════════════ xAPI (720) — item scope + question ids ═══════════════════
   Shared by all six components. Definition-only; 90-boot.js drives startup via bootXAPI().
   Ported 29.11.26 from methodica-math-intro-func-02 (itself from methodica-math-ratio-05, ratio-01's v6
   layer incl. B-1 / O-1 / O-2 fixes); it replaces this unit's October copy (probability-20). Statement
   semantics: Documentation/reporting-and-resume/ADDING-REPORTING-AND-RESUME.md §6; the 'completed'
   ledger: §8.2. Per-part notes: docs-and-tools/REPORTING-RESUME.md.

   Per-part seams read at CALL time (each component's own script.js declares them):
     SCREEN_TO_SUBCONTENT   screen -> [item suffix, page-in-item]; null = no catalog item
     XAPI_COMP_SLUG         e.g. 'methodica-ar-math-intro-func-04-02'
     XAPI_COMP_ID           XAPI_ID_PREFIX + XAPI_COMP_SLUG + '/'
     XAPI_EVAL_ITEMS        items that carry a graded question IN CODE
     XAPI_ITEM_RESULT       optional; item suffix -> function returning an explicit result
   Every read is guarded with typeof, so a component that omits an optional one degrades to the
   neutral value instead of throwing inside a statement path — where the surrounding try/catch
   would swallow it and the statement would vanish silently. */

function xapiItemId(suffix){ return XAPI_COMP_ID + XAPI_COMP_SLUG + '-' + suffix + '/'; }
function _xapiTrim(u){ return String(u == null ? '' : u).replace(/\/+$/, ''); }

/* Visible answer text for result.response. Clones first so the live DOM is untouched, and drops
   the ⓘ tooltip nodes that textContent would otherwise splice into the middle of a label. */
function xapiAnswerText(el){
  if (!el) return '';
  var c = el.cloneNode(true);
  var drop = c.querySelectorAll('.scq-info, .scq-tooltip, .s5-opt-info, .opt-tooltip, .term-tooltip, .term-info, .sr-only, svg');
  for (var i = 0; i < drop.length; i++) { drop[i].remove(); }
  return c.textContent.replace(/\s+/g, ' ').trim();
}

/* ratio-03: an option's spoken label, for options whose visible text is markup (stacked
   fractions, superscripts) and reads wrong as textContent ("a3a" for a/3a). The markup carries an
   aria-label / data-label written as words for exactly that reason; plain text is the fallback. */
function xapiOptLabel(el){
  if (!el) return '';
  return el.getAttribute('aria-label') || el.getAttribute('data-label') || xapiAnswerText(el);
}

/* The answer of a choice question, as a {choices} spec for xapiResponse: the metadata's own
   answers[] string for each picked option, matched by the option's position among the screen's
   options (authored in metadata order — _test/verify-static.js checks the counts agree). Falls back
   to the visible label when the metadata is not loaded or the position is out of range.
   2026-11-11 (MOE runbook §3): it used to return the strings joined with ', ' in the order given,
   so a multi-select never equalled Kata's pattern ('…[,]…' in answers order). xapiChoiceResponse
   now orders and joins them. */
function xapiChoiceAnswer(item, qKey, optSelector, ids){
  var opts = Array.prototype.slice.call(document.querySelectorAll(optSelector));
  var answers = null;
  try {
    var sc = (window.METADATA && window.METADATA.subContent) || [];
    for (var i = 0; i < sc.length && !answers; i++) {
      if (_xapiTrim(sc[i].id).slice(-(item.length + 1)) !== '-' + item) continue;
      (sc[i].questions || []).forEach(function (q) {
        if (_xapiTrim(q.questionId).split('/').pop() === qKey) answers = q.answers || null;
      });
    }
  } catch (e) {}
  return { choices: [].concat(ids).map(function (id) {
    var idx = -1;
    for (var j = 0; j < opts.length; j++) if (opts[j].getAttribute('data-id') === String(id)) { idx = j; break; }
    if (answers && idx >= 0 && idx < answers.length) return String(answers[idx]);
    return idx >= 0 ? (xapiAnswerText(opts[idx].querySelector('.scq-opt-text')) || xapiOptLabel(opts[idx])) : String(id);
  }) };
}

/* Question context. metadata/<component>.json is the single source of truth for question ids:
   look up subContent[<suffix>].questions[<qKey>] and return that questionId as-is when it is
   already absolute. Item matching is by '-NNN' suffix with trailing slashes normalised away, so
   re-syncing metadata from Kata can change the URL prefix without touching code. */
function xapiQ(suffix, qKey){
  var itemId = xapiItemId(suffix);
  var qid = null;
  try {
    var sc = (window.METADATA && window.METADATA.subContent) || [];
    for (var i = 0; i < sc.length; i++) {
      if (_xapiTrim(sc[i].id).slice(-(suffix.length + 1)) !== '-' + suffix) continue;
      var qs = sc[i].questions || [];
      for (var j = 0; j < qs.length; j++) {            // match the key, bare or in URL form
        var v = _xapiTrim(qs[j].questionId);
        if (v === qKey || v.slice(-(qKey.length + 1)) === '/' + qKey) { qid = qs[j].questionId; break; }
      }
      if (qid == null) {                               // fallback: positional, 'q3' -> index 2
        var n = parseInt(String(qKey).replace(/\D/g, ''), 10);
        if (n >= 1 && n <= qs.length) qid = qs[n - 1].questionId;
      }
      break;
    }
  } catch (e) {}
  if (qid == null) { console.warn('[xAPI] no metadata question', suffix, qKey); qid = qKey; }
  return { questionId: /^https?:\/\//.test(qid) ? qid : itemId + qid, parentId: itemId };
}

/* Per-question outcome, keyed '<item>/<q>'. Written by every answered site (outside its
   try/catch, so a reporting failure cannot corrupt the score) and read when the component
   'completed' is assembled. The library's own aggregate is an all-correct AND, which would
   report success:false for any partial pass, so a component that needs a partial score supplies
   its result explicitly (22-scoring.js). An item with no graded question never writes to this. */
var XAPI_Q_RESULTS = {};
function xapiCorrectCount(){ return Object.keys(XAPI_Q_RESULTS).filter(function(k){ return XAPI_Q_RESULTS[k]; }).length; }

var xapiCurrentItem = null;

/* An explicit result for an item's 'completed', when the library's all-correct AND is wrong for
   it. Every component here builds XAPI_ITEM_RESULT from its own XAPI_EVAL_ITEMS, so every graded
   item supplies one; an ungraded item returns null. */
function xapiItemResult(item){
  var map = (typeof XAPI_ITEM_RESULT !== 'undefined') ? XAPI_ITEM_RESULT : null;
  var f = map && map[item];
  return f ? f() : null;
}

function _xapiIsEval(item){
  return (typeof XAPI_EVAL_ITEMS !== 'undefined') && !!XAPI_EVAL_ITEMS[item];
}

/* ── Re-arm the library's per-page-load 'answered' memory after a restore ──────────────
   xapi-720-k.js gates an item's 'completed' on xapiItemAnswered[itemId], a map it fills ONLY
   from an 'answered' passing through in the SAME page load:

       if (sttmContext?.expectsAnswer && !xapiItemAnswered[_cid]) {
           console.log("[XAPI] item left unanswered — deferring 'completed': " + _cid);
           return;          // "deferring" is a DROP — there is no queue, flush or retry

   That guard is right within a session: it stops a learner who leaves a question backwards
   through goBack() from emitting a resultless 'completed' that would then block the real,
   scored one. But a resume deliberately does NOT re-send the answers it restores, so without
   the seeding below the library treats every previously answered item as unanswered and drops
   its 'completed' — while sendStatementOnce, having called the sender, marks the ledger sent.
   The lomda then never asks again, the library never retries, and the statement is lost for
   good. Verified live against Kata on 07.09.26: the ledger said sent while the library's own
   xapiCompletedObjects was still empty.

   Seeding puts the library back where it would have been had the learner never left. It emits
   nothing itself — it only unblocks the guard, and the 'completed' that follows carries the
   explicit result xapiItemResult() supplies, so nothing rides on the library's own scoring.

   Only items with a RECORDED ANSWER are seeded, so an item the learner never answered is still
   deferred and the goBack protection above is preserved.

   ⚠️ Must run after applyResumeVars (which repopulates XAPI_Q_RESULTS) and before any item
   boundary can be crossed. applyExecutionState calls it as its last act. */
function xapiSeedAnsweredFromResume(){
  if (!window.XAPI_USING_G) return;
  /* A silent no-op here would reintroduce the bug invisibly, so say so: the map is a plain
     global today, and would stop being reachable if the library moved it to const/let. */
  if (!window.xapiItemAnswered) {
    console.warn('[xAPI] xapiItemAnswered unreachable — item "completed" will be dropped after a resume');
    return;
  }
  Object.keys(XAPI_Q_RESULTS).forEach(function(k){
    var item = k.split('/')[0];
    if (item) window.xapiItemAnswered[xapiItemId(item)] = true;
  });
}

/* ── B-1 (live Kata run 2026-09-27, QA/2026-09-27/REPORT.md) ──
   The library DROPS an evaluated item's 'completed' when that item has no 'answered' in this page
   load (the "deferring" return quoted above — no queue, no retry). sendStatementOnce cannot see
   that: it marks the ledger anyway, and the real, scored 'completed' — after the learner comes
   back and answers — is then suppressed forever. Found live on the Arabic sibling
   methodica-ar-math-ratio-01, component 02: a reload onto s17 (item 003) then Back to s16 before
   answering; Kata never received 003's 'completed'. This unit shares that code path unchanged.
   So the close asks the library's own question first and, when the library would drop the
   statement, sends nothing and leaves the ledger untouched. Fallback when the map is unreachable:
   an answer recorded in XAPI_Q_RESULTS (restored by resume, same predicate as the seed above).
   Port of methodica-science-mass-weight-01 5ad764d. */
function _xapiLibWouldDrop(item) {
  if (!_xapiIsEval(item)) return false;
  var m = window.xapiItemAnswered;
  if (m) return !m[xapiItemId(item)];
  return !Object.keys(XAPI_Q_RESULTS).some(function (k) { return k.split('/')[0] === item; });
}
function _xapiCloseItem(item) {
  if (_xapiLibWouldDrop(item)) return;
  try { sendCompletedOnce('doneItems', itemLedgerKey(item), 'question', xapiItemResult(item), { objectId: xapiItemId(item), expectsAnswer: _xapiIsEval(item) }); } catch (e) {}
}

/* ── O-1 (live Kata run 2026-09-27, QA/2026-09-27/REPORT.md) ──
   An item is completed when the learner leaves it FORWARD, into a later item — or at the
   component's end (xapiFinishItems). Going Back into an earlier item re-opens that one
   ('initialized', as v2.4 requires on re-entry) but closes nothing: live, Back from s5 to s4 in
   component 01 reported item 003 completed after one of its seven screens. The item stepped
   back from stays open and closes when the learner passes it forward again; screens are gated in
   order, so every item is passed forward before the component can finish. Items are numbered
   '001', '002', … in screen order, so "earlier" is a numeric comparison.

   ── B-2 (QA 2026-10-02, live in ratio-03 2026-10-05): direction is the SCREEN's ──
   Comparing items left Back onto a screen with NO item (null in SCREEN_TO_SUBCONTENT) counted as
   forward, so the item stepped back from was closed early with a partial result and its real
   close was then swallowed by the ledger (live: ratio-03 02 s1 → s0 and 04 s1 → s0 sent
   completed 001 {success:false, scaled:0}; QA/2026-10-04). A move is backward when the target
   screen is lower than the screen being left; the item comparison is kept only as the fallback
   for the first call. Port of ratio-04 e7a9531. */
var _xapiLastScreen = null;
/* XAPI_FORWARD_EDGES (per part, optional): moves that go FORWARD to a lower screen number —
   methodica-ar-math-intro-func-04 part 01, a document branch's closing screen (12 / 16 / 21) back to the
   documents hub (8). Without it that return read as Back, and the branch's item stayed open until
   the component ended. */
function _xapiIsBackward(fromItem, toItem, toScreen, fromScreen) {
  if (typeof XAPI_FORWARD_EDGES !== 'undefined' && fromScreen != null && XAPI_FORWARD_EDGES[fromScreen] === Number(toScreen)) return false;
  if (fromScreen != null && toScreen != null) return Number(toScreen) < Number(fromScreen);
  return !!(fromItem && toItem && Number(toItem) < Number(fromItem));
}

/* Item-level initialized/completed pairs, driven from goTo(). Paging inside one item emits
   nothing; the item closes when the learner moves forward into a screen of a later item. */
function xapiOnScreen(screen){
  /* Tracked before every early return, so the direction is right even across silenced calls. */
  var fromScreen = _xapiLastScreen;
  _xapiLastScreen = screen;
  if (!window.XAPI_USING_G || typeof sendStatement720 !== 'function') return;
  var map = (typeof SCREEN_TO_SUBCONTENT !== 'undefined') ? SCREEN_TO_SUBCONTENT[screen] : null;
  var item = map ? map[0] : null;
  if (item === xapiCurrentItem) return;
  if (xapiCurrentItem && !_xapiIsBackward(xapiCurrentItem, item, screen, fromScreen)) _xapiCloseItem(xapiCurrentItem);
  xapiCurrentItem = item;
  if (item) {
    try { sendStatement720('initialized', 'question', null, { objectId: xapiItemId(item), isEvaluationItem: _xapiIsEval(item) }); } catch (e) {}
  }
}

/* Close the last open item — called immediately before every component 'completed'. */
function xapiFinishItems(){
  if (!window.XAPI_USING_G || typeof sendStatement720 !== 'function') return;
  if (xapiCurrentItem) {
    _xapiCloseItem(xapiCurrentItem);
    /* Cleared whether or not the statement was suppressed: a latch left set would make the next
       xapiOnScreen try to close the same item all over again. */
    xapiCurrentItem = null;
  }
}

/* ═══════════════════ The call-site helpers ═══════════════════
   Every `answered` site used to be a 6–8 line block, duplicated 25 times across five files, and
   every hint site a 1-line raw send duplicated 23 times. These helpers turn each into one call.
   Less duplication means fewer places to get it wrong — and that is exactly the class of mistake
   the swallowing try/catch around each site was hiding.

   ⚠️ The write to XAPI_Q_RESULTS happens BEFORE the try/catch and outside it, not inside. That is
   an invariant from Documentation/reporting-and-resume/ADDING-REPORTING-AND-RESUME.md §2: a reporting failure must not be able to
   corrupt the score. It is now enforced in one place rather than relied on at 25 call sites. */

/* ── result.response in Kata's xAPI form (2026-11-11, MOE runbook §3) ──
   MOE compares a right answer's result.response with the question's correctXapiResponsesPattern
   character by character, and Kata's debugger shows "תואם" even when they differ. Until now this
   unit sent no response at all: the library fell back to student_answer joined with ' | ', so a
   multi-select ('a/3a, a : 3a' in click order: 03-003, 04-004, 05-001/q3, 06-001/q1) and every
   matching dropdown (02-003/q2 'בין 3/4 לבין 7/4', 03-003/q2, 03-005, 04-002) never matched (live
   rounds 10.11.26, QA/2026-11-10_moe-runbook-checks). Ported from methodica-science-mass-density-01
   unit-js/20-xapi.js (the layer of the units that matched everywhere), the same block as
   methodica-math-percent-01; the call sites pass a spec ({choices} | {pairs} | {steps} | {text}) and
   the METADATA questionType picks the builder. The strings come from the metadata itself, so a
   right answer is the pattern byte for byte; the metadata carries Kata's patterns since 2026-11-11
   and _test/statement-flow.mjs checks every right answer against them.
   Two lookups normalise (NFC, collapsed whitespace, ׳ ’ ʼ → '); the emitted text never does. The
   retired xapiZoneAnswer / xapiFieldsAnswer / xapiMultiAnswer ('id=value | …' producers, unused
   here) must not come back. */

/* The metadata question object for (item suffix, qKey) — or null. Same matching as xapiQ. */
function _xapiFindQuestion(suffix, qKey) {
  try {
    var sc = (window.METADATA && window.METADATA.subContent) || [];
    for (var i = 0; i < sc.length; i++) {
      if (_xapiTrim(sc[i].id).slice(-(suffix.length + 1)) !== '-' + suffix) continue;
      var qs = sc[i].questions || [];
      for (var j = 0; j < qs.length; j++) {
        var v = _xapiTrim(qs[j].questionId);
        if (v === qKey || v.slice(-(qKey.length + 1)) === '/' + qKey) return qs[j];
      }
      var n = parseInt(String(qKey).replace(/\D/g, ''), 10);
      return (n >= 1 && n <= qs.length) ? qs[n - 1] : null;
    }
  } catch (e) {}
  return null;
}

/* performance steps as [{name, correctAnswer}]: an explicit steps[], or Kata's shape — answers null,
   correctAnswers [{stepId, response}], the stepId being the step name, in correctAnswers order. */
function _xapiSteps(q) {
  if (q.steps) return q.steps;
  var ca = q.correctAnswers || [];
  if (!ca.length || !ca.every(function (c) { return c && c.stepId != null; })) return null;
  return ca.map(function (c) { return { name: c.stepId, correctAnswer: c.response }; });
}

function xapiQMeta(suffix, qKey) {
  var q = _xapiFindQuestion(suffix, qKey) || {};
  return { questionType: q.questionType || null,
           answers: q.answers == null ? null : q.answers,
           correctAnswers: q.correctAnswers || null,
           steps: _xapiSteps(q) };
}

var XAPI_SEP_LIST = '[,]', XAPI_SEP_PAIR = '[.]';
var _XAPI_DELIMS = /\[,\]|\[\.\]|\[:\]/g;
/* Invisible direction / width marks (LRM, RLM, ALM, ZWSP, embeddings, isolates, BOM): never part
   of an answer, and Kata's patterns have none. */
var _XAPI_INVISIBLE = /[\u061c\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;

/* lookup key only */
function _xapiNorm(s) {
  s = String(s == null ? '' : s).replace(_XAPI_INVISIBLE, '');
  if (s.normalize) s = s.normalize('NFC');
  return s.replace(/[\u05f3\u2019\u02bc]/g, "'").replace(/\s+/g, ' ').trim();
}
/* emitted free text: no quote folding; the delimiters cannot be escaped in xAPI, so they are blanked */
function _xapiFree(s) {
  s = String(s == null ? '' : s).replace(_XAPI_INVISIBLE, '');
  if (s.normalize) s = s.normalize('NFC');
  return s.replace(_XAPI_DELIMS, ' ').replace(/\s+/g, ' ').trim();
}

/* One UI value → the metadata entry it names. pool = metadata strings; value = string or index.
   Returns {text, idx}: text is the METADATA string, byte for byte, when found. */
function _xapiPick(value, pool, item, qKey, where) {
  pool = pool || [];
  if (typeof value === 'number') {
    if (pool[value] != null) return { text: String(pool[value]), idx: value };
    console.warn('[xAPI] response: index ' + value + ' outside metadata ' + where, item, qKey);
    return { text: '', idx: 1e9 };
  }
  var n = _xapiNorm(value);
  for (var i = 0; i < pool.length; i++) if (_xapiNorm(pool[i]) === n) return { text: String(pool[i]), idx: i };
  if (n !== '') console.warn('[xAPI] response: "' + n + '" not in metadata ' + where, item, qKey);
  return { text: _xapiFree(value), idx: 1e9 };
}

/* choice: emitted in answers order, whatever the click order */
function xapiChoiceResponse(item, qKey, selected) {
  var m = xapiQMeta(item, qKey), pool = Array.isArray(m.answers) ? m.answers : [];
  var picks = (selected || []).map(function (v) { return _xapiPick(v, pool, item, qKey, 'answers'); });
  picks.sort(function (a, b) { return a.idx - b.idx; });
  var texts = picks.map(function (p) { return p.text; }).filter(function (t) { return t !== ''; });
  return { response: texts.join(XAPI_SEP_LIST), readable: texts.join(', ') };
}

/* matching: pairs [{source, target}] (strings or indexes). Only placed pairs are emitted; the ones in
   correctAnswers first, in correctAnswers order (the order Kata builds its pattern in), then the
   wrong ones in answers order. */
function xapiMatchingResponse(item, qKey, pairs) {
  var m = xapiQMeta(item, qKey);
  var src = (m.answers && m.answers.source) || [], tgt = (m.answers && m.answers.target) || [];
  var placed = [];
  (pairs || []).forEach(function (p) {
    if (p.target == null || p.target === '') return;   // an empty slot is not a pair
    var s = _xapiPick(p.source, src, item, qKey, 'answers.source');
    var t = _xapiPick(p.target, tgt, item, qKey, 'answers.target');
    if (s.text !== '') placed.push({ s: s, t: t });
  });
  var ca = Array.isArray(m.correctAnswers) ? m.correctAnswers : [], claimed = {};
  placed.forEach(function (p) {
    p.rank = 1e9;
    for (var j = 0; j < ca.length; j++) {
      if (claimed[j] || !ca[j] || String(ca[j].source) !== p.s.text || String(ca[j].target) !== p.t.text) continue;
      claimed[j] = true; p.rank = j; break;
    }
  });
  placed.sort(function (a, b) { return (a.rank - b.rank) || (a.s.idx - b.s.idx) || (a.t.idx - b.t.idx); });
  var out = [], readable = [];
  placed.forEach(function (p) { out.push(p.s.text + XAPI_SEP_PAIR + p.t.text); readable.push(p.s.text + ' → ' + p.t.text); });
  return { response: out.join(XAPI_SEP_LIST), readable: readable.join(' | ') };
}

/* performance: values → { <step name>: text } or [text, …] in steps order */
function xapiPerformanceResponse(item, qKey, values) {
  var steps = xapiQMeta(item, qKey).steps || [];
  if (!steps.length) console.warn('[xAPI] performance: no steps[] / correctAnswers[].stepId in metadata', item, qKey);
  var out = [], readable = [];
  steps.forEach(function (st, i) {
    var name = String(st.name == null ? i + 1 : st.name);
    var v = values == null ? '' : (Array.isArray(values) ? values[i] : (values[name] != null ? values[name] : values[i]));
    out.push(name + XAPI_SEP_PAIR + _xapiFree(v)); readable.push(name + ': ' + (_xapiFree(v) || '—'));
  });
  return { response: out.join(XAPI_SEP_LIST), readable: readable.join(' | ') };
}

function xapiFillInResponse(item, qKey, values) {
  var vs = (Array.isArray(values) ? values : [values]).map(_xapiFree);
  return { response: vs.join(XAPI_SEP_LIST), readable: vs.join(' | ') };
}
function xapiNumericResponse(item, qKey, value) {
  var n = Number(String(value == null ? '' : value).replace(',', '.'));
  var s = isNaN(n) || String(value).trim() === '' ? _xapiFree(value) : String(n);
  return { response: s, readable: s };
}
function xapiTrueFalseResponse(item, qKey, value) {
  var s = (value === true || value === 'true') ? 'true' : 'false';
  return { response: s, readable: s };
}
function xapiOtherResponse(item, qKey, text) {
  var s = _xapiFree(text);
  return { response: s, readable: s };
}

/* spec = string | { choices | pairs | steps | values | value | text }. The METADATA type governs. */
function xapiResponse(item, qKey, spec) {
  var type = xapiQMeta(item, qKey).questionType;
  if (typeof spec === 'string' || spec == null) spec = { text: spec == null ? '' : spec };
  if (!type) { type = spec.choices ? 'choice' : spec.pairs ? 'matching' : 'other'; console.warn('[xAPI] response: no questionType in metadata, using "' + type + '"', item, qKey); }
  try {
    switch (type) {
      case 'choice':      return xapiChoiceResponse(item, qKey, spec.choices != null ? spec.choices : [spec.text]);
      case 'matching':    return xapiMatchingResponse(item, qKey, spec.pairs || []);
      case 'performance': return xapiPerformanceResponse(item, qKey, spec.steps != null ? spec.steps : spec.values);
      case 'fill-in':     return xapiFillInResponse(item, qKey, spec.values != null ? spec.values : spec.text);
      case 'numeric':     return xapiNumericResponse(item, qKey, spec.value != null ? spec.value : spec.text);
      case 'true-false':  return xapiTrueFalseResponse(item, qKey, spec.value != null ? spec.value : spec.text);
      default:            return xapiOtherResponse(item, qKey, spec.text != null ? spec.text : JSON.stringify(spec));
    }
  } catch (e) {
    console.error('[xAPI] response formatting failed', item, qKey, e);
    return { response: _xapiFree(spec.text), readable: _xapiFree(spec.text) };
  }
}

/* Report one graded answer.
     item      the item suffix, e.g. '005'
     qKey      the question key, e.g. 'q1'
     correct   whether the answer is correct
     isLast    whether this is the final answer to the question (correct, or attempts exhausted).
               Only 'answered.last' enters the component score denominator.
     answer    a spec for xapiResponse ({choices} | {pairs} | {values} | {text}), or a plain string */
function xapiAnswered(item, qKey, correct, isLast, answer){
  XAPI_Q_RESULTS[item + '/' + qKey] = !!correct;
  if (!window.XAPI_USING_G || typeof sendStatement720 !== 'function') return;
  try {
    var r = xapiResponse(item, qKey, answer);
    sendStatement720(isLast ? 'answered.last' : 'answered', 'question',
      { success: !!correct,
        score: { scaled: correct ? 1 : 0 },
        response: r.response,
        extensions: { student_answer: [r.readable] } },
      xapiQ(item, qKey));
  } catch (e) { console.error('[xAPI] answered ' + item + '/' + qKey, e); }
}

/* The (item/qKey) pairs already reported with 'requested.1' during THIS page load. Same key
   xapiAnswered uses for XAPI_Q_RESULTS. */
var XAPI_HINTS_SENT = {};

/* A hint request. ⚠️ Place only in the branch where the hint is actually being OPENED. Hints here
   are overlays whose `hidden` is toggled, and calling this on the toggle would report a second
   request on every close.

   ── Dedupe: once per question ──
   Opening alone is not enough. Each overlay closes three ways (its close button, a click on the
   backdrop, and Escape) and all three leave the hint button live, so a learner who opened a hint
   twice reported 'requested.1' twice. The check lives here rather than at the call sites because
   there are 23 of them across six components and every one goes through this function.

   ── Scope: the whole unit attempt ──
   XAPI_HINTS_SENT alone is cleared on reload, which used to mean a learner who refreshed and
   reopened the same hint reported 'requested.1' a second time. Every cross-part 'חזרה' is also a
   fresh page load, so this happened in normal use and not only on a manual refresh. The keys now
   live in the state document too, under `hints`, through the same sendStatementOnce the
   'completed' ledger uses — so they survive a reload, a cross-part hop and a tab close.
   XAPI_HINTS_SENT stays in front of it as the in-memory fast path, so a repeat click costs no
   document read.

   Two orderings matter:
   - The memory latch is set only when sendStatementOnce reports the key SETTLED. While a restore
     is in flight it returns false and sends nothing, so latching there would swallow the
     learner's first real hint of the session.
   - Both latches sit after the XAPI_USING_G guard, so neither records a statement that never
     left. */
function xapiRequestedHint(item, qKey){
  var _k = item + '/' + qKey;
  if (XAPI_HINTS_SENT[_k]) return;
  if (!window.XAPI_USING_G || typeof sendStatement720 !== 'function') return;
  try {
    if (typeof sendStatementOnce === 'function') {
      /* Fails OPEN: with no document alreadySent() is false, so the hint is still reported. */
      if (sendStatementOnce('hints', _k, 'requested.1', 'question', null, xapiQ(item, qKey))) {
        XAPI_HINTS_SENT[_k] = true;
      }
      return;
    }
    sendStatement720('requested.1', 'question', null, xapiQ(item, qKey));
    XAPI_HINTS_SENT[_k] = true;
  } catch (e) { console.error('[xAPI] requested ' + _k, e); }
}

/* The component 'completed'. Closes the open item first, then reports through the ledger.
   ⚠️ Must be called on failure paths too. A component the learner did not pass still has to be
   reported, otherwise their whole attempt goes unrecorded — routing a failing learner is the
   platform's job, via the component's recommendedAfterFail (guide §6.4 / §6.5). */
function xapiCompleteComponent(result){
  try { xapiFinishItems(); } catch (e) {}
  try {
    sendCompletedOnce('done', currentPartSlug(), 'onlinelesson', result || null);
  } catch (e) { console.error('[xAPI] completed component', e); }
}

/* The last screen's button: report the component, then stop. Kata removes the component on
   'completed' (v2.7 p.23) and routes on it; outside Kata the disabled button is the only sign the
   click landed. Every part's end-of-part handler (crossToNextPart / its equivalent in js/main.js)
   ends here — the PartNav hop that used to follow lives on only under DEV_NAV (10-identity.js).
   There is no unit-level statement any more
   (the xapiCompleteUnit that stood here until 2026-09-16): v2.5/v2.7 define object as item or
   component only, and the platform derives unit state itself. */
function xapiEndComponent(result, btn){
  xapiCompleteComponent(result);
  if (btn) { btn.disabled = true; btn.setAttribute('aria-disabled', 'true'); }
}

/* (func-02's xapiEndPart, the PartNav end-of-part routine, is not ported: this unit ends a part in
   70-screens.js leaveToPart() / finishUnit(), which call xapiEndComponent above.) */

/* The ended look, re-applied (QA/2026-09-20 D-8). xapiEndComponent disables the button once, at
   the click; a reload, or stepping back and forward onto the last screen, repaints it, and the
   painters relabel it שנמשיך? and ENABLE it. The done ledger already swallowed the duplicate
   'completed' such a click would send, so this was never a data problem, but the screen said the
   work was not recorded. The ledger is the authority here too: disabled only once this
   component's 'completed' is recorded in the state document, never merely because the learner
   is on the last screen. 70-screens.js restoreScreenUI() calls it after every repaint.
   ratio-03: a part may end on more than one screen (03 also ends at a failed checkpoint 1) —
   the optional per-part PART_END_SCREENS lists them, and the part's lastScreenButton() returns
   the ended button for the CURRENT screen, or null when this screen did not end the part. */
function restoreEndedButton() {
  var ends = (typeof PART_END_SCREENS !== 'undefined') ? PART_END_SCREENS : [PART_LAST];
  if (ends.indexOf(currentScreen) === -1) return;
  if (!alreadySent('done', currentPartSlug())) return;
  var btn = typeof lastScreenButton === 'function' ? lastScreenButton() : null;
  if (btn) { btn.disabled = true; btn.setAttribute('aria-disabled', 'true'); }
}

/* played/paused for HTML5 <video> — CONTENT VIDEO ONLY, by explicit opt-in.
   ── Why an allowlist rather than every <video> ──
   The previous version selected querySelectorAll('video') with no filter, and in the reference
   unit that caught a decorative autoplay/loop/muted clip of the companion character — not
   content — which was wired and reporting.

   ⚠️ This stopped being hypothetical here on 03.09.26: component 01's screen 0 now carries TWO
   such clips, the character-selection cards (`assets/video/character-*-selection.mp4`,
   autoplay/loop/muted/playsinline). Neither carries data-xapi-report, so the allowlist keeps
   them silent — which is the whole point of it. An unfiltered querySelectorAll('video') would
   now be actively reporting decoration.
   It was not quiet reporting either: an element that is playing emits a pause event followed by a
   play whenever .load() or a src swap happens, i.e. a fabricated paused/played pair on every
   entry to the screen, including on back-navigation and on resume.
   Only elements carrying data-xapi-report are wired now, its value being the item suffix (e.g.
   data-xapi-report="003").
   ── Opted in (QA B-5, 2026-10-05) ──
   The unit's three CONTENT videos: 05 #s3-video, 06 #s6-video and #s8-video, each on item 001 (the
   part's only item). Live they sent nothing (QA/2026-10-04). None of them loops, and each gets its
   src once, before any play. The pause() calls in goTo / stopAllClips on leaving a screen are real
   pauses: they close an open 'played' (guide §6.9.2). Character loops stay unwired.
   ── A state machine, not a latch (guide §6.9.2; port of scale-01) ──
   The old pausedOnce latch sent 'played' only after a 'paused', so the first start of every viewing
   was swallowed — the defect MOE reported on 17.09. One flag per element: 'played' on a start only
   while none is open, 'paused' only while one is; 'ended' closes it and reports nothing. Two rules
   bind anything opted in: never load()/swap src on it while it plays (the 'emptied' guard catches
   the common ordering, not all), and never opt in a `loop` video.
   ── objectId: the ITEM, not the question (15.09.26) ──
   Reported by the test team: these statements went out against the PART. Carrying xapiQ() was
   never enough. The library builds object.id from sttmContext.objectId, else from a questionId
   but ONLY for answered/selected/requested, else from window.METADATA.id. played/paused are in
   neither allowlist, so the questionId and parentId were discarded and the component id was sent
   (xapi-720-k.js, the object block). They now pass objectId: xapiItemId(item) — the same helper
   that anchors item initialized/completed.
   xapiQ() and data-xapi-q are gone from this path: the object is the ITEM, and a video item need
   not carry a question at all (mass-measure-01's item 006 has none).
   ⚠️ MOE's own "דוגמאות XAPI" §6/§7 show a COMPONENT id in object for Played/Paused. We follow
   the test team, because a component-level video event cannot say which video. Written
   confirmation from MOE is still open — ask it together with the same question for 'requested'. */
function xapiWireVideos(){
  if (!window.XAPI_USING_G || typeof sendStatement720 !== 'function') return;
  document.querySelectorAll('video[data-xapi-report]').forEach(function(v){
    if (v.__xapiWired) return; v.__xapiWired = true;
    var item = v.getAttribute('data-xapi-report');
    var ctx  = { objectId: xapiItemId(item) };   // the ITEM this video belongs to
    var playing   = false;  // a 'played' is open, not yet closed by a 'paused'
    var reloading = false;  // a load()/src swap is in flight: its 'pause' is not the learner
    function send(verb) {
      try { sendStatement720(verb, 'question', null, Object.assign({ time: v.currentTime }, ctx)); } catch (e) {}
    }
    v.addEventListener('emptied', function(){ reloading = true; });
    v.addEventListener('play', function(){
      reloading = false;
      if (playing) return;                           // already open: nothing started
      playing = true;
      send('played');
    });
    v.addEventListener('pause', function(){
      if (!playing) return;                          // nothing open -> an orphan is impossible
      playing = false;
      if (v.ended) return;                           // end of clip, not a learner pause
      if (reloading || v.readyState === 0) return;   // load()/src swap, not a learner pause
      send('paused');
    });
    /* Some engines fire 'ended' without a preceding 'pause'. Close the state either way. */
    v.addEventListener('ended', function(){ playing = false; });
  });
}
