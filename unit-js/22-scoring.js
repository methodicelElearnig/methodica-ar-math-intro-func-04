'use strict';
/* ═══════════════════ xAPI — item and component results ═══════════════════
   Ported 29.11.26 from methodica-math-intro-func-02 (itself from methodica-math-ratio-05). Results are derived from XAPI_Q_RESULTS (20-xapi.js:
   '<item>/<qKey>' → correct, written by every answered call) and from the metadata, which is the
   source of truth for how many questions an item declares. So a result can never disagree with the
   answers already reported, and an unanswered question counts as not correct.

   Per-part seams (each part's script.js):
     XAPI_EVAL_ITEMS       items that carry a code-graded question, e.g. { '002': 1, '003': 1 }
     XAPI_PASS_SCALED      optional pass threshold for items (default 0.6, MOE's own example)
     partGateResult()      optional — the component result, when the part promises its learner a
                           gate of its own on screen (e.g. "2 of 3 questions"). The gate the
                           learner sees is the gate that is reported (guide §6.4); without the
                           hook partResult() falls back to the metadata-weighted share below. */
var XAPI_DEFAULT_PASS = 0.6;

function xapiPassScaled() {
  return (typeof XAPI_PASS_SCALED === 'number') ? XAPI_PASS_SCALED : XAPI_DEFAULT_PASS;
}

/* Number of questions the metadata declares for an item; falls back to the answers seen so far
   when the metadata is not loaded (reporting off) so the call never throws. */
function itemQuestionCount(item) {
  try {
    var sc = (window.METADATA && window.METADATA.subContent) || [];
    for (var i = 0; i < sc.length; i++) {
      if (String(sc[i].id).replace(/\/+$/, '').slice(-(item.length + 1)) === '-' + item) {
        return (sc[i].questions || []).length;
      }
    }
  } catch (e) {}
  return Object.keys(XAPI_Q_RESULTS).filter(function (k) { return k.split('/')[0] === item; }).length;
}

function itemCorrectCount(item) {
  return Object.keys(XAPI_Q_RESULTS).filter(function (k) {
    return k.split('/')[0] === item && XAPI_Q_RESULTS[k] === true;
  }).length;
}

/* Item 'completed' result: MOE v2.4 requires success + score on any item carrying answered
   interactions; the library's own aggregate is an all-correct AND.

   ── F-6 (QA 2026-10-04): an item whose part scores it as ONE question ──
   Where an authored question is split into sections (01 item 004, 02 items 001–003, 03 items
   001/003/005, 04 item 003), the part — and its progress bar — counts the question correct only
   if EVERY section is right. The share rule above reported such an item as a pass at 2 of 3
   (live: 02 item 003 {success:true, scaled:0.667} while the learner's screen showed it wrong).
   A part lists those items in XAPI_ITEM_ALL_CORRECT (declared in the part, never here); for them
   success is the AND of the final answers. The score stays the share. XAPI_Q_RESULTS holds each
   question's final outcome and is restored by resume, so the AND survives a reload. */
function itemResultFor(item) {
  var n = itemQuestionCount(item);
  if (!n) return null;
  var ok = itemCorrectCount(item);
  var scaled = ok / n;
  var allRule = (typeof XAPI_ITEM_ALL_CORRECT !== 'undefined') && !!XAPI_ITEM_ALL_CORRECT[item];
  return { success: allRule ? ok === n : scaled >= xapiPassScaled(), score: { scaled: scaled } };
}

/* The share of the part's catalogued questions answered correctly — the score every component
   result carries. */
function partScaled() {
  var items = (typeof XAPI_EVAL_ITEMS !== 'undefined') ? Object.keys(XAPI_EVAL_ITEMS) : [];
  var total = 0, ok = 0;
  items.forEach(function (it) { total += itemQuestionCount(it); ok += itemCorrectCount(it); });
  return total ? ok / total : null;
}

/* The component result — sent on EVERY exit, failing ones included (guide §6.5). */
function partResult() {
  if (typeof partGateResult === 'function') {
    try { var r = partGateResult(); if (r) return r; } catch (e) { console.error('[xAPI] partGateResult', e); }
  }
  var scaled = partScaled();
  if (scaled == null) return { success: true };
  return { success: scaled >= xapiPassScaled(), score: { scaled: scaled } };
}

/* Read by 20-xapi.js xapiItemResult(). Built at boot (90-boot.js), after the part has declared
   XAPI_EVAL_ITEMS. */
var XAPI_ITEM_RESULT = {};
function buildItemResults() {
  if (typeof XAPI_EVAL_ITEMS === 'undefined') return;
  Object.keys(XAPI_EVAL_ITEMS).forEach(function (it) {
    XAPI_ITEM_RESULT[it] = function () { return itemResultFor(it); };
  });
}

/* One graded answer, from a question's Check. ref = [itemSuffix, qKey] or null (not reported).
   The resume flush is deferred to the end of the current task (flushAfterCommit, 40-resume.js),
   so it lands after the handler's LAST state write even when the handler returns early (D-13). */
function reportQ(ref, correct, isLast, answer) {
  if (!ref) return;
  xapiAnswered(ref[0], ref[1], correct, isLast, answer);
  try { if (typeof flushAfterCommit === 'function') flushAfterCommit(); } catch (e) {}
}

/* ═══════════════════ Screen → catalogue answers (phase 4, 29.11.26) ═══════════════════
   The question templates of 70-screens.js report by SCREEN: each Check calls
     xapiReportScreen(sid, ok, isLast, state)
   with the template's own state, and each part declares in script.js how that screen's state
   becomes the catalogue's answers:

     XAPI_SCREEN_Q[n] = { t: 'scq', q: 'q1', opt: { a: '<answers[0]>', … } }      one pick
                      | { t: 'mcq', q: 'q1', opt: { … } }                          several picks
                      | { t: 'ddc', q: 'q1', items: { id: '<source>' }, zones: { id: '<target>' } }
                      | { t: 'saq', qs: [ row spec, … ] }                         one row group per question
       row spec:  { q, yn: row }                       true-false: 'yes' → true, 'no' → false (§6.3b)
                  { q, num: row }                      numeric: the typed value
                  { q, row, opt: { id: '<answer>' } }  choice: one pick in one row
                  { q, pairs: { row: '<source>' }, opt: { id: '<target>' } }       matching: a row per source
                  { q, steps: { row: '<stepId>' }, opt: { row: { id: '<value>' } } } performance
       hint:      optional on any spec — the qKey a hint on this screen belongs to (default: the first)

   Every string is the CATALOGUE's (metadata/), never the label on screen: §6.3c rule 1 — the
   response must equal Kata's pattern character for character, and a label drifts (line breaks,
   ⓘ tooltips, a missing space). _test/verify-metadata.js R6 checks each map against metadata/ and
   the template's own key. A question's ok is the rows it owns (a screen asking three questions
   reports three verdicts); isLast is the screen's. Guided screens (GMQ) have no spec and report
   nothing (§6.3c rule 8). */
function _xapiOptText(map, id) {
  if (map && Object.prototype.hasOwnProperty.call(map, id)) return map[id];
  console.warn('[xAPI] no catalogue string for option "' + id + '"');
  return String(id == null ? '' : id);
}
function xapiScreenSpec(n) {
  return (typeof XAPI_SCREEN_Q !== 'undefined' && XAPI_SCREEN_Q) ? XAPI_SCREEN_Q[n] || null : null;
}
/* [{ q, ok, answer }] for one Check of screen n. */
function xapiScreenAnswers(spec, ok, st) {
  if (spec.t === 'scq') return [{ q: spec.q, ok: ok, answer: { choices: [_xapiOptText(spec.opt, st.selected)] } }];
  if (spec.t === 'mcq') return [{ q: spec.q, ok: ok, answer: { choices: (st.selected || []).map(function (id) { return _xapiOptText(spec.opt, id); }) } }];
  if (spec.t === 'ddc') {
    var pairs = [];
    Object.keys(st.occ || {}).forEach(function (z) {
      if (st.occ[z]) pairs.push({ source: _xapiOptText(spec.items, st.occ[z]), target: _xapiOptText(spec.zones, z) });
    });
    return [{ q: spec.q, ok: ok, answer: { pairs: pairs } }];
  }
  if (spec.t === 'saq') {
    return spec.qs.map(function (s) {
      var rows = s.pairs ? Object.keys(s.pairs) : s.steps ? Object.keys(s.steps) : [s.yn || s.num || s.row];
      var qok = rows.every(function (r) { return st.rowOk(r); });
      var answer;
      if (s.yn) answer = { value: st.picks[s.yn] === 'yes' };
      else if (s.num) answer = { value: st.picks[s.num] };
      else if (s.pairs) answer = { pairs: rows.map(function (r) { return { source: s.pairs[r], target: _xapiOptText(s.opt, st.picks[r]) }; }) };
      else if (s.steps) {
        answer = { steps: {} };
        rows.forEach(function (r) { answer.steps[s.steps[r]] = _xapiOptText(s.opt[r], st.picks[r]); });
      }
      else answer = { choices: [_xapiOptText(s.opt, st.picks[s.row])] };
      return { q: s.q, ok: qok, answer: answer };
    });
  }
  console.warn('[xAPI] unknown screen spec', spec);
  return [];
}
function xapiReportScreen(sid, ok, isLast, st) {
  var n = Number(String(sid).replace(/^s/, ''));
  var spec = xapiScreenSpec(n);
  var m = (typeof SCREEN_TO_SUBCONTENT !== 'undefined') ? SCREEN_TO_SUBCONTENT[n] : null;
  if (!spec || !m) return;
  xapiScreenAnswers(spec, ok, st).forEach(function (a) { reportQ([m[0], a.q], a.ok, isLast, a.answer); });
}
function reportHint(sid) {
  var n = Number(String(sid).replace(/^s/, ''));
  var spec = xapiScreenSpec(n);
  var m = (typeof SCREEN_TO_SUBCONTENT !== 'undefined') ? SCREEN_TO_SUBCONTENT[n] : null;
  if (!spec || !m) return;
  var q = spec.hint || spec.q || (spec.qs && spec.qs[0] && spec.qs[0].q);
  if (q) xapiRequestedHint(m[0], q);
}

/* ═══════════════════ The component result each part promises (owner's decision 29.11.26) ═══════════════════
   XAPI_PART_GATE (per part):
     { by: 'items',     need: k, of: n }   k of the n progress items right (an item is right only if every
                                           question in it is — XAPI_ITEM_ALL_CORRECT, as its progress dot)
     { by: 'questions', need: k, of: n }   k of the n catalogue questions right
   score.scaled = right ÷ n, success = right ≥ k. An unanswered question counts as wrong.
   Optional `items: ['001', …]`: only those items count (21.12.26, the required questions of a part that
   promises "k of n" and then shows harder extras: the extras are reported, never scored —
   QA/2026-12-17 rule "required questions only in score").
   Component 01 promises nothing: 60 % of its 10 questions (MOE 22.11 score basis; Monday 13752742635,
   21.12.26 — was need 0, which passed a learner with nothing right). */
function partGateItems() {
  var g = (typeof XAPI_PART_GATE !== 'undefined') ? XAPI_PART_GATE : null;
  if (g && g.items) return g.items.slice();
  return (typeof XAPI_EVAL_ITEMS !== 'undefined') ? Object.keys(XAPI_EVAL_ITEMS) : [];
}
function partGateResult() {
  var g = (typeof XAPI_PART_GATE !== 'undefined') ? XAPI_PART_GATE : null;
  if (!g || !g.of) return null;
  var right = 0;
  var items = partGateItems();
  if (g.by === 'items') {
    items.forEach(function (it) { var r = itemResultFor(it); if (r && r.success) right++; });
  } else {
    items.forEach(function (it) { right += itemCorrectCount(it); });
  }
  return { success: right >= g.need, score: { scaled: Math.min(1, right / g.of) } };
}

/* ═══════════════════ A mid-component stop (XAPI_STOP, 21.12.26) ═══════════════════
   A part that promises "k of n questions to go on" and then shows harder extras declares
     XAPI_STOP = { at: <the last required question's screen> }
   with XAPI_PART_GATE.items = the required items. Below k, the learner's forward move off that screen
   (advanceScreen: the button and the arrow key, 70-screens.js) ends the component THERE — the component
   'completed' with success:false and the score over the required items (reportPartEnd) — and the
   praise screen and the extras are not shown (Monday 13819214880, 04-03; the same rule as
   read-visual-rep-02-03, 17.12). The part lists the screen in PART_END_SCREENS so restoreEndedButton
   re-disables its button after a reload. FAILS OPEN: every question of every required item must have a
   recorded result before the verdict counts. Only 03 declares one. */
function stopScreen() {
  return (typeof XAPI_STOP !== 'undefined' && XAPI_STOP && XAPI_STOP.at) ? XAPI_STOP.at : null;
}
function stopFailed() {
  if (!stopScreen()) return false;
  var items = partGateItems();
  var complete = items.length > 0 && items.every(function (it) {
    var n = itemQuestionCount(it);
    var seen = Object.keys(XAPI_Q_RESULTS).filter(function (k) {
      return k.split('/')[0] === it && typeof XAPI_Q_RESULTS[k] === 'boolean';
    }).length;
    return n > 0 && seen >= n;
  });
  if (!complete) return false;
  var r = partGateResult();
  return !!r && r.success === false;
}
function stopBlocks(n) { return n === stopScreen() && stopFailed(); }
