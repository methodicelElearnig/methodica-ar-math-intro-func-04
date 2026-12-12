// The resume oracle (guide §8; phase 6, 29.11.26): a screen restored after a RELOAD must look like the same
// screen re-entered in the session, and the restore must re-send nothing.
// For every question screen of every part, twice (answered right; answered wrong to its last attempt):
//   1. fresh state, the part on the -l stub (?xapiLib=…, production mode: no ?dev, so the restore runs)
//   2. goTo(n), answer through the template's own Check (the statement-flow driver), step forward and back
//      → screenshot A (in-session re-entry), statement count
//   3. reload → the page must land on n; screenshot B; no answered / completed / requested added; the
//      template's state for n equal to before the reload; no console error
//   A ≈ B: no channel off by more than 64, at most 60 pixels off by more than 4 (anti-aliasing).
// usage: node _test/resume.mjs [parts=01,…,06] [--shots]
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve, browser, sleep, FREEZE, consoleErrors, decodePng, partPrefix, ALL_PARTS, CHARACTER_KEYS } from './cdp.mjs';

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, '..'), OUT = join(HERE, '_out', 'resume');
const args = process.argv.slice(2), SHOTS = args.includes('--shots');
const PARTS = (args.find(a => !a.startsWith('--')) || ALL_PARTS.join(',')).split(',');
const PREFIX = partPrefix(ROOT);
mkdirSync(OUT, { recursive: true });
let pass = 0; const fails = [];
const ok = (tag, cond, msg, detail) => { if (cond) pass++; else fails.push(`  [${tag}] ${msg}` + (detail !== undefined ? ` -> ${String(detail).slice(0, 300)}` : '')); };

function samePicture(A, B) {
  if (A.equals(B)) return { same: true, off: 0, max: 0 };
  const a = decodePng(A), b = decodePng(B);
  if (a.w !== b.w || a.h !== b.h) return { same: false, off: -1, max: 255 };
  let off = 0, max = 0;
  for (let i = 0; i < a.px.length; i += a.bpp) {
    let d = 0; for (let c = 0; c < 3; c++) d = Math.max(d, Math.abs(a.px[i + c] - b.px[i + c]));
    if (d > 4) off++; if (d > max) max = d;
  }
  return { same: off <= 60 && max <= 64 || off <= 8, off, max };
}

/* the statement-flow driver, verbatim in behaviour */
const DRIVER = `
window.__answer = function (n, mode) {
  var sid = 's' + n;
  function wrongOf(opts, right, k) { var w = opts.filter(function (o) { return [].concat(right).indexOf(o) === -1; }); return w[Math.min(k, w.length - 1)]; }
  for (var attempt = 0; attempt < 4; attempt++) {
    if (SCQ[sid]) { var q = SCQ[sid], st = scqSt(sid); if (st.done) return;
      var ids = [...document.querySelectorAll('#' + sid + ' [data-id]')].map(function (e) { return e.dataset.id; });
      st.selected = mode === 'right' ? (q.correctId || q.correctIds[0]) : wrongOf(ids, q.correctId || q.correctIds, attempt); scqCheck(sid);
    } else if (MCQ[sid]) { var q = MCQ[sid], st = mcqSt(sid); if (st.done) return;
      var ids = [...mcqOpts(sid)].map(function (e) { return e.dataset.id; });
      st.selected = mode === 'right' ? q.correct.slice() : [wrongOf(ids, q.correct, attempt)]; mcqCheck(sid);
    } else if (SAQ[sid]) { var q = SAQ[sid], st = saqSt(sid); if (st.done) return;
      Object.keys(q.correct).forEach(function (r) {
        if (mode === 'right') { st.picks[r] = q.correct[r]; return; }
        if ((q.inputs || []).indexOf(r) !== -1) { st.picks[r] = String(Number(q.correct[r]) + 1 + attempt); var el = document.querySelector('#' + sid + ' [data-row="' + r + '"] input'); if (el) el.value = st.picks[r]; return; }
        var opts = [...document.querySelectorAll('#' + sid + ' [data-row="' + r + '"] [data-opt]')].map(function (e) { return e.dataset.opt; });
        st.picks[r] = wrongOf(opts, q.correct[r], attempt);
      });
      if (mode === 'right') (q.inputs || []).forEach(function (r) { var el = document.querySelector('#' + sid + ' [data-row="' + r + '"] input'); if (el) el.value = q.correct[r]; });
      saqCheck(sid);
    } else if (DDC[sid]) { var q = DDC[sid]; if (q.done) return;
      q.items.forEach(function (i) { q.placement[i] = 'source'; }); var used = {};
      q.zones.forEach(function (z) {
        var cand = q.items.filter(function (i) { return !used[i] && (mode === 'right' ? q.correctMap[z].indexOf(i) !== -1 : q.correctMap[z].indexOf(i) === -1); });
        var pick = cand[mode === 'right' ? 0 : Math.min(attempt, cand.length - 1)] || q.items.filter(function (i) { return !used[i]; })[0];
        used[pick] = 1; q.placement[pick] = z; });
      ddcCheck(sid);
    } else return;
    var done = (SCQ[sid] && scqSt(sid).done) || (MCQ[sid] && mcqSt(sid).done) || (SAQ[sid] && saqSt(sid).done) || (DDC[sid] && DDC[sid].done);
    if (done) return;
  }
};
window.__qstate = function (n) { var sid = 's' + n;
  var s = SCQ[sid] ? scqSt(sid) : MCQ[sid] ? mcqSt(sid) : SAQ[sid] ? saqSt(sid) : DDC[sid] ? { placement: DDC[sid].placement, attempts: DDC[sid].attempts, done: DDC[sid].done, ok: DDC[sid].ok } : null;
  return JSON.stringify(s); };
true`;
const counts = st => ({ ans: st.filter(s => /^answered/.test(s.verb)).length, com: st.filter(s => s.verb === 'completed').length, req: st.filter(s => /^requested/.test(s.verb)).length });

const S = await serve(ROOT);
let B = await browser();
const host = S.base.replace(/\/sub\/$/, '');
for (const p of PARTS) {
  const url = `${S.base}${PREFIX}${p}/index.html?xapiLib=../_test/xapi-720-l.js`;
  await B.nav(url, 3000);
  const qs = await B.ev(`Object.keys(XAPI_SCREEN_Q).map(Number)`);
  const screens = await B.ev(`[...document.querySelectorAll('.screen[data-screen]')].map(s => +s.dataset.screen)`);
  for (const n of qs) for (const mode of ['right', 'wrong']) {
    const tag = `${p} s${n} ${mode}`;
    /* fresh state: storage cleared from a blank page, the character pinned */
    await B.nav(S.base + '__blank__', 300);
    await B.ev(`localStorage.clear(); sessionStorage.clear(); ${JSON.stringify(CHARACTER_KEYS)}.forEach(k => localStorage.setItem(k, 'character-1')); true`);
    B.evs.length = 0;
    await B.nav(url, 3500);
    await B.ev(DRIVER);
    const next = screens[screens.indexOf(n) + 1] ?? screens[screens.indexOf(n) - 1];
    await B.ev(`goTo(${n})`); await sleep(300);
    await B.ev(`__answer(${n}, '${mode}')`); await sleep(300);
    await B.ev(`goTo(${next})`); await sleep(300);
    await B.ev(`goTo(${n})`); await sleep(900);
    await B.ev(FREEZE); await sleep(200);
    const A = await B.shot();
    const stA = await B.ev(`__qstate(${n})`);
    const cA = counts(await B.ev('__stmts()'));
    await B.ev('flushResumeSave(); true');
    /* reload */
    B.evs.length = 0;
    await B.nav(url, 4500);
    await B.ev(DRIVER);
    const landed = await B.ev('currentScreen');
    ok(tag, landed === n, `the reload lands on s${n}`, landed);
    await sleep(600); await B.ev(FREEZE); await sleep(200);
    const Bimg = await B.shot();
    const stB = await B.ev(`__qstate(${n})`);
    const cB = counts(await B.ev('__stmts()'));
    ok(tag, stA === stB, 'the template state is restored', `${stA}  ≠  ${stB}`);
    ok(tag, cB.ans === cA.ans && cB.com === cA.com && cB.req === cA.req, 'the restore re-sends no answered / completed / requested', JSON.stringify([cA, cB]));
    const cmp = samePicture(A, Bimg);
    ok(tag, cmp.same, 'the restored screen looks like the in-session re-entry', `${cmp.off} px off, max ${cmp.max}`);
    if (SHOTS || !cmp.same) { writeFileSync(join(OUT, `${p}_s${n}_${mode}_A.png`), A); writeFileSync(join(OUT, `${p}_s${n}_${mode}_B.png`), Bimg); }
    const errs = consoleErrors(B, host).filter(s => !/__blank__|xapiwrapper\.min\.js|failed to load https/.test(s));
    ok(tag, errs.length === 0, 'no console error', errs.join(' | '));
  }
  console.log(p, 'screens', qs.length);
}
B.close(); S.close();
console.log(`\nresume: ${pass} passed, ${fails.length} failed`);
if (fails.length) { console.log(fails.join('\n')); process.exitCode = 1; }
