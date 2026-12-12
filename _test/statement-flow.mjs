// Statement flow (phase 4, 29.11.26): every part played end to end on the local library stub
// (_test/xapi-720-l.js), once answering every question RIGHT and once answering every question WRONG
// (a different wrong pick on each attempt, so every final answer is wrong). Asserts on the statements:
//   right  every catalogue question gets exactly one answered.last, success true, response === Kata's
//          correctXapiResponsesPattern (MOE runbook §3); every item opens and completes exactly once and
//          an evaluated item's completed carries success true; the component completes once, success
//          true, scaled 1.
//   wrong  every response is made of the catalogue's own strings in the pattern's format; the component
//          completes once with the result its XAPI_PART_GATE gives for nothing right (01: success true,
//          scaled 0; 02–06: success false, scaled 0).
//          A hint opened after a first wrong attempt sends one requested, naming the screen's question.
//   both   nothing is reported from the guided exercise (01 item 011); every statement id is this
//          part's; no console error.
// usage: node _test/statement-flow.mjs [parts=01,…,06] [--verbose]
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve, browser, setCharacter, sleep, consoleErrors, partPrefix, ALL_PARTS } from './cdp.mjs';

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, '..');
const args = process.argv.slice(2), VERBOSE = args.includes('--verbose');
const PARTS = (args.find(a => !a.startsWith('--')) || ALL_PARTS.join(',')).split(',');
const PREFIX = partPrefix(ROOT);
const ID = 'https://lomdot.education.gov.il/metodica/720active/math/intro-func/04/';

let pass = 0; const fails = [];
const ok = (tag, cond, msg, detail) => { if (cond) pass++; else fails.push(`  [${tag}] ${msg}` + (detail ? `\n      -> ${String(detail).slice(0, 400)}` : '')); };

/* In the page: answer screen n right or wrong, through the template's own Check. */
const DRIVER = `
window.__answer = function (n, mode) {
  var sid = 's' + n;
  function wrongOf(opts, right, k) { var w = opts.filter(function (o) { return [].concat(right).indexOf(o) === -1; }); return w[Math.min(k, w.length - 1)]; }
  for (var attempt = 0; attempt < 4; attempt++) {
    if (SCQ[sid]) {
      var q = SCQ[sid], st = scqSt(sid); if (st.done) return;
      var ids = [...document.querySelectorAll('#' + sid + ' [data-id]')].map(function (e) { return e.dataset.id; });
      st.selected = mode === 'right' ? (q.correctId || q.correctIds[0]) : wrongOf(ids, q.correctId || q.correctIds, attempt);
      scqCheck(sid);
    } else if (MCQ[sid]) {
      var q = MCQ[sid], st = mcqSt(sid); if (st.done) return;
      var ids = [...mcqOpts(sid)].map(function (e) { return e.dataset.id; });
      st.selected = mode === 'right' ? q.correct.slice() : [wrongOf(ids, q.correct, attempt)];
      mcqCheck(sid);
    } else if (SAQ[sid]) {
      var q = SAQ[sid], st = saqSt(sid); if (st.done) return;
      Object.keys(q.correct).forEach(function (r) {
        var isInput = (q.inputs || []).indexOf(r) !== -1;
        if (mode === 'right') { st.picks[r] = q.correct[r]; return; }
        if (isInput) { st.picks[r] = String(Number(q.correct[r]) + 1 + attempt); return; }
        var opts = [...document.querySelectorAll('#' + sid + ' [data-row="' + r + '"] [data-opt]')].map(function (e) { return e.dataset.opt; });
        st.picks[r] = wrongOf(opts, q.correct[r], attempt);
      });
      saqCheck(sid);
    } else if (DDC[sid]) {
      var q = DDC[sid]; if (q.done) return;
      q.items.forEach(function (i) { q.placement[i] = 'source'; });
      var used = {};
      q.zones.forEach(function (z, k) {
        var cand = q.items.filter(function (i) { return !used[i] && (mode === 'right' ? q.correctMap[z].indexOf(i) !== -1 : q.correctMap[z].indexOf(i) === -1); });
        var pick = cand[mode === 'right' ? 0 : Math.min(attempt, cand.length - 1)] || q.items.filter(function (i) { return !used[i]; })[0];
        used[pick] = 1; q.placement[pick] = z;
      });
      ddcCheck(sid);
    } else return;
    var done = (SCQ[sid] && scqSt(sid).done) || (MCQ[sid] && mcqSt(sid).done) || (SAQ[sid] && saqSt(sid).done) || (DDC[sid] && DDC[sid].done);
    if (done) return;
    if (mode === 'wrong' && typeof hintAvailable === 'function' && hintAvailable(sid)) { openHint(sid); window.__hints = (window.__hints || 0) + 1; }
  }
};
true`;

function pool(q) {
  const a = q.answers;
  return { choices: Array.isArray(a) ? a.map(String) : [], src: a && a.source || [], tgt: a && a.target || [] };
}
function wellFormed(q, resp) {
  const T = q.questionType, P = pool(q);
  if (T === 'true-false') return resp === 'true' || resp === 'false';
  if (T === 'numeric') return resp !== '' && !isNaN(Number(resp));
  if (T === 'choice') return resp.split('[,]').every(x => P.choices.includes(x));
  if (T === 'matching') return resp.split('[,]').every(x => { const [s, t] = x.split('[.]'); return P.src.includes(s) && P.tgt.includes(t); });
  if (T === 'performance') return resp.split('[,]').every((x, i) => x.split('[.]')[0] === q.correctAnswers[i].stepId);
  return false;
}

const S = await serve(ROOT), B = await browser();
const host = S.base.replace(/\/sub\/$/, '');
for (const p of PARTS) {
  const slug = PREFIX + p;
  const meta = JSON.parse(readFileSync(join(ROOT, 'metadata', `methodica-math-intro-func-04-${p}.json`), 'utf8'));
  const compId = meta.id;
  const questions = {};
  meta.subContent.forEach(it => it.questions.forEach(q => { questions[q.questionId] = q; }));
  for (const mode of ['right', 'wrong']) {
    const tag = `${p} ${mode}`;
    await setCharacter(B, S.base, 'character-1');
    B.evs.length = 0;
    await B.nav(`${S.base}${slug}/index.html?xapiLib=../_test/xapi-720-l.js`, 4500);
    await B.ev(DRIVER);
    const cfg = await B.ev(`({ first: PART_FIRST, last: PART_LAST, screens: [...document.querySelectorAll('.screen[data-screen]')].map(s => +s.dataset.screen),
      qs: Object.keys(XAPI_SCREEN_Q).map(Number), gate: XAPI_PART_GATE, ready: !!window.METADATA })`);
    ok(tag, cfg.ready, 'the metadata loaded (reporting is on)');
    /* the walk: every screen in order; part 01's documents hub is visited between the branches */
    let order = cfg.screens;
    if (p === '01') order = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 8, 14, 15, 16, 8, 18, 19, 20, 21, 8, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35];
    for (const n of order) {
      await B.ev(`goTo(${n})`); await sleep(60);
      if (cfg.qs.includes(n)) { await B.ev(`__answer(${n}, '${mode}')`); await sleep(60); }
    }
    await B.ev(`goTo(PART_LAST + 1)`); await sleep(300);
    const st = await B.ev(`__stmts()`);
    if (VERBOSE) st.forEach(s => console.log('   ', s.verb, (s.objectId || '').replace(ID, ''), s.opts && s.opts.questionId ? s.opts.questionId.split('/').pop() : '', JSON.stringify(s.result)));

    ok(tag, st.every(s => !s.objectId || s.objectId.startsWith(compId)), 'every statement is about this component', st.map(s => s.objectId).filter(x => x && !x.startsWith(compId)).join(' '));
    /* answered */
    const last = st.filter(s => s.verb === 'answered.last');
    const byQ = {};
    st.filter(s => /^answered/.test(s.verb)).forEach(s => { const k = s.opts && s.opts.questionId; (byQ[k] = byQ[k] || []).push(s); });
    ok(tag, Object.keys(byQ).every(k => questions[k]), 'every answered names a catalogue question', Object.keys(byQ).filter(k => !questions[k]).join(' '));
    Object.keys(questions).forEach(qid => {
      const q = questions[qid], fin = last.filter(s => s.opts.questionId === qid), short = qid.replace(compId, '');
      ok(tag, fin.length === 1, `${short}: exactly one answered.last`, fin.length);
      const r = fin[0] && fin[0].result;
      if (!r) return;
      if (mode === 'right') {
        ok(tag, r.success === true, `${short}: success true`, JSON.stringify(r));
        ok(tag, r.response === q.correctXapiResponsesPattern[0], `${short}: response is Kata's pattern`, `${r.response}  ≠  ${q.correctXapiResponsesPattern[0]}`);
      } else {
        ok(tag, r.success === false, `${short}: success false`, JSON.stringify(r));
      }
      (byQ[qid] || []).forEach(s => ok(tag, wellFormed(q, s.result.response), `${short}: response "${s.result.response}" is made of catalogue strings`));
    });
    /* hints (wrong run: opened after each non-final wrong attempt that offers one) */
    const req = st.filter(s => /^requested/.test(s.verb));
    const hintsOpened = await B.ev('window.__hints || 0');
    if (mode === 'wrong') ok(tag, req.length > 0 === hintsOpened > 0, `requested sent when a hint was opened (${hintsOpened} opened, ${req.length} sent)`);
    req.forEach(s => ok(tag, questions[s.opts && s.opts.questionId], `requested names a catalogue question`, JSON.stringify(s.opts)));
    ok(tag, new Set(req.map(s => s.opts && s.opts.questionId)).size === req.length, 'at most one requested per question');
    /* items */
    meta.subContent.forEach(it => {
      const ini = st.filter(s => s.verb === 'initialized' && s.objectId === it.id).length;
      const com = st.filter(s => s.verb === 'completed' && s.objectId === it.id);
      const short = it.id.replace(compId, '');
      const guided = /-011\/$/.test(it.id) && p === '01';
      ok(tag, ini >= 1, `${short}: initialized`, ini);
      ok(tag, com.length === 1, `${short}: completed exactly once`, com.length);
      if (it.questions.length && com[0] && mode === 'right') ok(tag, com[0].result && com[0].result.success === true, `${short}: completed with success true`, JSON.stringify(com[0].result));
      if (guided) ok(tag, !st.some(s => /^answered|^requested/.test(s.verb) && s.opts && String(s.opts.questionId || s.opts.parentId || '').startsWith(it.id)), `${short}: the guided exercise reports nothing`);
    });
    /* the component */
    const comp = st.filter(s => s.verb === 'completed' && (s.objectId === compId || s.objectType === 'onlinelesson' || (s.opts && s.opts.scope === 'component')));
    ok(tag, comp.length === 1, 'the component completes exactly once', comp.length + ' ' + JSON.stringify(comp.map(c => c.objectType)));
    const R = comp[0] && comp[0].result;
    if (R) {
      const wantSuccess = mode === 'right' ? true : cfg.gate.need === 0;
      ok(tag, R.success === wantSuccess, `the component reports success ${wantSuccess}`, JSON.stringify(R));
      ok(tag, R.score && R.score.scaled === (mode === 'right' ? 1 : 0), `the component reports scaled ${mode === 'right' ? 1 : 0}`, JSON.stringify(R));
    }
    const errs = consoleErrors(B, host).filter(s => !/__blank__|xapiwrapper\.min\.js|failed to load https/.test(s));
    ok(tag, errs.length === 0, 'no console error', errs.join(' | '));
    console.log(`${tag}: ${st.length} statements, ${last.length} answered.last`);
  }
}
B.close(); S.close();
console.log(`\nstatement-flow: ${pass} passed, ${fails.length} failed`);
if (fails.length) { console.log(fails.join('\n')); process.exitCode = 1; }
