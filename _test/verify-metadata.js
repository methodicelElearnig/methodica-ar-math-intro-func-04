#!/usr/bin/env node
/* =====================================================================
   methodica-ar-math-intro-func-04 — the catalogue contract
   NOT DEPLOYED. Dev tooling only. Static, no dependencies:

       node _test/verify-metadata.js          (exit 1 on any failure)

   Adapted from methodica-math-intro-func-02/_test/verify-metadata.js (29.11.26), itself from func-01. The screen
   map lives HERE, in MAP below, and is the same map as docs-and-tools/CATALOGUE-MAP.md. Phase 4 copies it into
   each part's SCREEN_TO_SUBCONTENT / question calls and fills the `code` entries R6 checks.

   R1  ids: component = prefix + slug + '/', items <component><slug>-NNN/ in order, questions <item>qN in
       order; all unique
   R2  the unit record: bare-slug id, every component points at it; the orders as delivered (05 and 06
       share order 5 — a proposal for Kata, CATALOGUE-MAP.md); recommendedAfterFail names components of
       this unit
   R3  no reserved xAPI delimiter ([,] [.] [:]) in any answer string
   R4  types: choice / matching / performance / numeric / true-false; the correct answers are among the
       answers; a performance question is in Kata's shape ({stepId, response} per field)
   R5  MAP against the parts and the catalogue: every built screen (index.html data-screen) has a key,
       every catalogue item has a screen and no screen names another, pages 1..n, items in screen order,
       every declared question is asked on exactly one screen, in order; guided items carry no question
   R6  each part's reporting config (script.js) against the map and the catalogue: the metadata file, the
       screen map, the evaluated items, the gate, and every XAPI_SCREEN_Q spec — it asks the map's
       questions, of the declared type, and every string in it is the catalogue's. (That the template's
       correct key produces Kata's pattern exactly is proved in the browser: _test/statement-flow.mjs.)
   R7  the response pattern derived from metadata/ equals Kata's correctXapiResponsesPattern
       (_test/kata-patterns.json) — only once the unit is registered in Kata (skipped before)
   ===================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const UNIT = 'methodica-ar-math-intro-func-04';
const PREFIX = 'https://lomdot.education.gov.il/metodica/720/ar/math/intro-func/04/';
const PARTS = [1, 2, 3, 4, 5, 6].map(n => `${UNIT}-0${n}`);
/* as delivered; 05 and 06 (the two שאלת שיא) both carry order 5 — see CATALOGUE-MAP.md, Proposals for Kata */
const ORDERS = [1, 2, 3, 4, 5, 5];
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const json = p => JSON.parse(read(p));

let fails = 0, checks = 0, pending = 0;
function ok(tag, cond, msg) { checks++; if (!cond) { fails++; console.log(`  FAIL [${tag}] ${msg}`); } }
function eq(tag, a, b, msg) { ok(tag, JSON.stringify(a) === JSON.stringify(b), `${msg} — got ${JSON.stringify(a)}, expected ${JSON.stringify(b)}`); }

/* on-screen HTML -> the text a learner reads */
const ENT = { '&nbsp;': ' ', '&amp;': '&', '&quot;': '"', '&#39;': "'", '&lt;': '<', '&gt;': '>' };
function text(html) {
  return String(html).replace(/<!--[\s\S]*?-->/g, ' ').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '')
    .replace(/&[a-z#0-9]+;/gi, m => (m in ENT ? ENT[m] : m)).replace(/\s+/g, ' ').trim();
}
/* compare as text: NFC, no bidi marks, one space, gershayim/geresh as ASCII quotes */
const norm = s => String(s).normalize('NFC').replace(/[‎‏​؜]/g, '')
  .replace(/[״“”]/g, '"').replace(/[׳’]/g, "'").replace(/\s+/g, ' ').trim();
const pad = i => String(i + 1).padStart(3, '0');
const YESNO = { yes: 'true', no: 'false' };   // §6.3b: a yes/no button reports the boolean, never the label

/* ═══════════════════ THE MAP (= docs-and-tools/CATALOGUE-MAP.md) ═══════════════════
   S: screen (data-screen, UNIT-WIDE — the script's slide numbers, 3…82) -> [item suffix, page within the item]
   Q: question screen -> { q: [qKeys asked there, in order], code: how the key is held in the code | null }
      code is null until phase 4 wires the checks (R6 reports it as pending, not as a failure).
      Kinds, when filled: opts / multi / yn / ynRows / num / steps / dd / mapped — see R6 below.
   Screen numbers with no screen (13, 17, 22 = the hub's states 1-3 on screen 8; 36, 44, 55, 64, 74 =
   dividers in the script) are not keys: R5 checks the map against the screens the markup builds.
   ═══════════════════════════════════════════════════════════════════════════════════ */
const MAP = {
  '01': {
    S: { 3: ['001', 1], 4: ['002', 1], 5: ['002', 2], 6: ['003', 1], 7: ['003', 2], 8: ['004', 1],
      9: ['005', 1], 10: ['005', 2], 11: ['005', 3], 12: ['005', 4],
      14: ['006', 1], 15: ['006', 2], 16: ['006', 3],
      18: ['007', 1], 19: ['007', 2], 20: ['007', 3], 21: ['007', 4],
      23: ['008', 1], 24: ['008', 2], 25: ['009', 1], 26: ['009', 2], 27: ['010', 1],
      28: ['011', 1], 29: ['011', 2], 30: ['011', 3], 31: ['011', 4], 32: ['011', 5], 33: ['011', 6],
      34: ['012', 1], 35: ['012', 2] },
    Q: {
      9: { q: ['005/q1'], code: null }, 10: { q: ['005/q2'], code: null }, 11: { q: ['005/q3'], code: null },
      14: { q: ['006/q1'], code: null }, 15: { q: ['006/q2'], code: null },
      18: { q: ['007/q1'], code: null }, 19: { q: ['007/q2'], code: null }, 20: { q: ['007/q3'], code: null },
      24: { q: ['008/q1'], code: null },
      35: { q: ['012/q1'], code: null }
    },
    /* the solved exercise "נפתור יחד" (§6.3c rule 8): nothing on it is reported */
    guided: { item: '011', screens: [28, 29, 30, 31, 32, 33] }
  },
  '02': {
    S: { 37: ['001', 1], 38: ['001', 2], 39: ['002', 1], 40: ['003', 1], 41: ['004', 1], 42: ['004', 2], 43: ['005', 1] },
    Q: {
      38: { q: ['001/q1', '001/q2', '001/q3'], code: null },
      39: { q: ['002/q1'], code: null }, 40: { q: ['003/q1'], code: null },
      41: { q: ['004/q1'], code: null }, 42: { q: ['004/q2'], code: null }, 43: { q: ['005/q1'], code: null }
    }
  },
  '03': {
    S: { 45: ['001', 1], 46: ['001', 2], 47: ['001', 3], 48: ['002', 1], 49: ['003', 1],
      50: ['004', 1], 51: ['004', 2], 52: ['004', 3], 53: ['005', 1], 54: ['005', 2] },
    Q: {
      46: { q: ['001/q1'], code: null }, 47: { q: ['001/q2'], code: null }, 48: { q: ['002/q1'], code: null },
      49: { q: ['003/q1'], code: null }, 51: { q: ['004/q1'], code: null }, 52: { q: ['004/q2'], code: null },
      53: { q: ['005/q1'], code: null }, 54: { q: ['005/q2'], code: null }
    }
  },
  '04': {
    S: { 56: ['001', 1], 57: ['001', 2], 58: ['002', 1], 59: ['003', 1], 60: ['003', 2],
      61: ['004', 1], 62: ['004', 2], 63: ['004', 3] },
    Q: {
      57: { q: ['001/q1', '001/q2', '001/q3'], code: null }, 58: { q: ['002/q1'], code: null },
      59: { q: ['003/q1'], code: null }, 60: { q: ['003/q2'], code: null },
      61: { q: ['004/q1'], code: null }, 62: { q: ['004/q2'], code: null }, 63: { q: ['004/q3'], code: null }
    }
  },
  '05': {
    S: { 65: ['001', 1], 66: ['001', 2], 67: ['001', 3], 68: ['001', 4], 69: ['001', 5], 70: ['001', 6],
      71: ['001', 7], 72: ['001', 8], 73: ['001', 9] },
    Q: {
      67: { q: ['001/q1'], code: null }, 68: { q: ['001/q2'], code: null }, 69: { q: ['001/q3'], code: null },
      71: { q: ['001/q4'], code: null }, 72: { q: ['001/q5'], code: null }
    }
  },
  '06': {
    S: { 75: ['001', 1], 76: ['001', 2], 77: ['001', 3], 78: ['001', 4], 79: ['001', 5], 80: ['001', 6],
      81: ['001', 7], 82: ['001', 8] },
    Q: {
      77: { q: ['001/q1'], code: null }, 79: { q: ['001/q2'], code: null },
      80: { q: ['001/q3'], code: null }, 81: { q: ['001/q4'], code: null }
    }
  }
};

/* Option text on screen that differs from the catalogue string (filled with R6 in phase 4). */
const KNOWN_TEXT_DRIFT = {};
/* matching questions that are one drop cell for several cards (R4) */
const ONE_SLOT_DRAG = ['03/003/q1'];

/* ── the code's side ── */
/* a part's script.js, evaluated with every outside name reading undefined (it is configuration only) */
function partConfig(part) {
  const sb = { XAPI_ID_PREFIX: PREFIX };
  const ctx = vm.createContext(new Proxy(sb, { has: () => true, get: (t, k) => (k in t ? t[k] : k === Symbol.unscopables ? undefined : globalThis[k]) }));
  vm.runInContext(read(`${part}/script.js`), ctx);
  return sb;
}
function sections(part) {
  const html = read(`${part}/index.html`);
  const out = {};
  const re = /<section\b[^>]*\bdata-screen="(\d+)"/g;
  const starts = [...html.matchAll(re)].map(m => ({ n: Number(m[1]), i: m.index }));
  starts.forEach((s, k) => { out[s.n] = html.slice(s.i, k + 1 < starts.length ? starts[k + 1].i : html.length); });
  return out;
}
/* the buttons a handler is wired to, in document order: [{id, text}] (keydown twins are skipped) */
function options(sec, on) {
  const re = new RegExp('onclick="' + on.source, 'g');
  const out = [];
  for (const m of sec.matchAll(re)) {
    const rest = sec.slice(m.index);
    const open = rest.indexOf('>');
    const close = rest.search(/<\/(button|li|label)>/);
    out.push({ id: m[1], text: norm(text(rest.slice(open + 1, close))) });
  }
  return out;
}
/* a top-level `const NAME = {...}` (or [...]) of main.js, evaluated; unknown identifiers read undefined */
function constOf(part, name) {
  const src = read(`${part}/js/main.js`);
  const m = new RegExp(`^const ${name} = ([\\[{])`, 'm').exec(src);
  if (!m) return undefined;
  let i = m.index + m[0].length - 1, depth = 0, q = null;
  const start = i;
  for (; i < src.length; i++) {
    const c = src[i];
    if (q) { if (c === '\\') i++; else if (c === q) q = null; continue; }
    if (c === "'" || c === '"' || c === '`') q = c;
    else if (c === '{' || c === '[') depth++;
    else if (c === '}' || c === ']') { depth--; if (!depth) break; }
  }
  const sb = new Proxy({}, { has: () => true, get: (t, k) => (k === Symbol.unscopables ? undefined : globalThis[k]) });
  return vm.runInNewContext(`with (sb) { (${src.slice(start, i + 1)}) }`, { sb });
}
const field = (obj, f) => [].concat(f).reduce((o, k) => (o == null ? o : o[k]), obj);

/* ── R2: the unit record ── */
console.log('unit record');
const unit = json(`metadata/${UNIT}_unit.json`);
eq('R2', unit.id, UNIT, 'unit id is the bare slug');
const metaFiles = fs.readdirSync(path.join(ROOT, 'metadata')).sort();
eq('R1', metaFiles, PARTS.map(p => `${p}.json`).concat(`${UNIT}_unit.json`), 'metadata/ holds the six component files and the unit file, under the unit id');

const allIds = new Set();
const RESERVED = /\[,\]|\[\.\]|\[:\]/;
const orders = [];
const declaredAll = {};   // '01/001/q1' -> question

for (const part of PARTS) {
  console.log(part);
  const cc = part.slice(-2);
  const meta = json(`metadata/${part}.json`);
  const compId = `${PREFIX}${part}/`;
  orders.push(meta.order);

  /* R1 + R2 */
  eq('R1', meta.id, compId, `${part}: component id`);
  eq('R2', meta.learningUnitId, UNIT, `${part}: learningUnitId`);
  ok('R1', !allIds.has(meta.id), `${part}: component id is unique`); allIds.add(meta.id);
  (meta.recommendedAfterFail || []).forEach(r =>
    ok('R2', PARTS.some(p => r === `${PREFIX}${p}/`) && r !== meta.id, `${part}: recommendedAfterFail ${r} is another component of this unit`));

  const declared = {};   // '001/q1' -> question
  meta.subContent.forEach((item, i) => {
    const suffix = pad(i);
    eq('R1', item.id, `${compId}${part}-${suffix}/`, `${part}: item ${suffix} id`);
    ok('R1', !allIds.has(item.id), `${part}: item ${suffix} id is unique`); allIds.add(item.id);
    (item.questions || []).forEach((q, j) => {
      const key = `${suffix}/q${j + 1}`;
      eq('R1', q.questionId, `${item.id}q${j + 1}`, `${part}: question ${key} id`);
      ok('R1', !allIds.has(q.questionId), `${part}: question ${key} id is unique`); allIds.add(q.questionId);
      declared[key] = q; declaredAll[`${cc}/${key}`] = q;

      /* R3 */
      const strings = [];
      const collect = v => { if (typeof v === 'string') strings.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(collect); };
      collect(q.answers); collect(q.correctAnswers);
      strings.forEach(s => ok('R3', !RESERVED.test(s), `${part} ${key}: reserved delimiter in "${s}"`));

      /* R4 */
      const T = q.questionType;
      ok('R4', ['choice', 'matching', 'performance', 'numeric', 'true-false'].includes(T), `${part} ${key}: type ${T} is one the code reports`);
      if (T === 'choice') {
        ok('R4', Array.isArray(q.answers) && q.answers.length >= 2, `${part} ${key}: choice has answers`);
        ok('R4', q.correctAnswers.length >= 1 && q.correctAnswers.every(c => q.answers.includes(c)), `${part} ${key}: every correct answer is one of the answers`);
        eq('R4', new Set(q.answers).size, q.answers.length, `${part} ${key}: no duplicate answer`);
        eq('R4', q.correctAnswers, q.answers.filter(a => q.correctAnswers.includes(a)), `${part} ${key}: the correct answers are listed in the answers' order`);
      } else if (T === 'matching') {
        const src = q.answers.source, tgt = q.answers.target;
        ok('R4', q.correctAnswers.length >= 1 && q.correctAnswers.every(p => src.includes(p.source) && tgt.includes(p.target)), `${part} ${key}: every correct pair names a source and a target`);
        /* A one-slot drag (several cards, one drop cell) is one pair: the card that belongs in the cell.
           03-003 is that shape as delivered (4 order numbers, 1 marked cell) — CATALOGUE-MAP.md, open questions. */
        if (tgt.length === 1 && ONE_SLOT_DRAG.includes(`${cc}/${key}`))
          eq('R4', q.correctAnswers.length, 1, `${part} ${key}: a one-slot drag has exactly one correct pair`);
        else
          eq('R4', q.correctAnswers.map(p => p.source), src, `${part} ${key}: one correct pair per source, in the sources' order`);
        eq('R4', new Set(src).size, src.length, `${part} ${key}: no duplicate source`);
      } else if (T === 'performance') {
        /* Kata's shape (it answers 422 to anything else): answers null, one {stepId, response} per
           field, and the same step ids in xapiInteractionComponents.steps */
        const steps = Array.isArray(q.correctAnswers) ? q.correctAnswers : [];
        eq('R4', q.answers, null, `${part} ${key}: performance has answers: null`);
        steps.forEach((s, si) => ok('R4', typeof s.stepId === 'string' && s.stepId && typeof s.response === 'string' && s.response,
          `${part} ${key}: step ${si + 1} is {stepId, response}, both non-empty strings`));
        ok('R4', steps.length >= 1, `${part} ${key}: performance has steps`);
        eq('R4', new Set(steps.map(s => s.stepId)).size, steps.length, `${part} ${key}: no duplicate step id`);
        eq('R4', ((q.xapiInteractionComponents || {}).steps || []).map(s => s.id), steps.map(s => s.stepId), `${part} ${key}: xapiInteractionComponents.steps lists the same step ids, in order`);
        ok('R4', !('steps' in q), `${part} ${key}: no top-level steps (the extractor's shape, which Kata rejects)`);
      } else if (T === 'numeric') {
        eq('R4', q.answers, [], `${part} ${key}: numeric has answers: []`);
        ok('R4', q.correctAnswers.length === 1 && typeof q.correctAnswers[0] === 'number', `${part} ${key}: numeric has one numeric correct answer`);
      } else if (T === 'true-false') {
        eq('R4', q.answers, ['true', 'false'], `${part} ${key}: true-false answers are ["true","false"] (§6.3b)`);
        ok('R4', q.correctAnswers.length === 1 && ['true', 'false'].includes(q.correctAnswers[0]), `${part} ${key}: the key is "true" or "false"`);
      }
    });
  });

  /* R5: the map against the part and the catalogue */
  const M = MAP[cc];
  const secs = sections(part);
  const built = Object.keys(secs).map(Number).sort((a, b) => a - b);
  const smap = M.S;
  const keys = Object.keys(smap).map(Number).sort((a, b) => a - b);
  eq('R5', keys, built, `${part}: the map has exactly the part's built screens (data-screen)`);
  const seq = keys.map(n => smap[n]).filter(Boolean);
  eq('R5', [...new Set(seq.map(v => v[0]))].sort(), meta.subContent.map((_, i) => pad(i)), `${part}: every catalogue item has a screen, and no screen names another`);
  eq('R5', seq.map(v => v[0]), seq.map(v => v[0]).slice().sort(), `${part}: items follow the screen order`);
  const pages = {};
  seq.forEach(v => { (pages[v[0]] = pages[v[0]] || []).push(v[1]); });
  Object.keys(pages).forEach(it => eq('R5', pages[it], pages[it].map((_, i) => i + 1), `${part}: item ${it}'s pages count 1..${pages[it].length}`));
  const asked = [].concat(...Object.keys(M.Q).map(n => M.Q[n].q));
  eq('R5', asked.slice().sort(), Object.keys(declared).sort(), `${part}: the question screens ask every declared question exactly once`);
  for (const n of Object.keys(M.Q)) {
    ok('R5', !!smap[n] && M.Q[n].q.every(k => k.split('/')[0] === smap[n][0]), `${part}: question screen ${n} asks only questions of its own item`);
  }
  const byItem = {};
  Object.keys(M.Q).map(Number).sort((a, b) => a - b).forEach(n => M.Q[n].q.forEach(k => { const [it, qk] = k.split('/'); (byItem[it] = byItem[it] || []).push(qk); }));
  Object.keys(byItem).forEach(it => eq('R5', byItem[it], byItem[it].slice().sort((a, b) => Number(a.slice(1)) - Number(b.slice(1))), `${part}: item ${it}'s questions are asked in order`));
  if (M.guided) {
    const gi = meta.subContent[Number(M.guided.item) - 1];
    eq('R5', (gi.questions || []).length, 0, `${part}: guided item ${M.guided.item} has no catalogue question (§6.3c rule 8)`);
    M.guided.screens.forEach(n => {
      eq('R5', (smap[n] || [])[0], M.guided.item, `${part}: guided screen ${n} belongs to item ${M.guided.item}`);
      ok('R5', !M.Q[n], `${part}: guided screen ${n} reports no question`);
    });
  }

  /* R6: the part's reporting config against the map and the catalogue (phase 4) */
  const cfg = partConfig(part);
  const pageV = (read(`${part}/index.html`).match(/script\.js\?v=([\w]+)/) || [])[1];
  eq('R6', cfg.XAPI_METADATA_FILE, `../metadata/${part}.json?v=${pageV}`, `${part}: XAPI_METADATA_FILE, with the page's ?v= (guide §9)`);
  const s2s = cfg.SCREEN_TO_SUBCONTENT || {};
  eq('R6', Object.keys(s2s).map(Number).sort((a, b) => a - b), keys, `${part}: SCREEN_TO_SUBCONTENT has exactly the map's screens`);
  keys.forEach(n => eq('R6', s2s[n], smap[n], `${part}: SCREEN_TO_SUBCONTENT[${n}] is the map's`));
  const evalItems = [...new Set(Object.keys(M.Q).map(n => smap[n][0]))].sort();
  eq('R6', Object.keys(cfg.XAPI_EVAL_ITEMS || {}).sort(), evalItems, `${part}: XAPI_EVAL_ITEMS = the items that ask questions`);
  const SQ = cfg.XAPI_SCREEN_Q || {};
  eq('R6', Object.keys(SQ).map(Number).sort((a, b) => a - b), Object.keys(M.Q).map(Number).sort((a, b) => a - b), `${part}: XAPI_SCREEN_Q has exactly the question screens`);
  const G = cfg.XAPI_PART_GATE;
  ok('R6', G && (G.by === 'items' || G.by === 'questions') && G.of > 0 && G.need >= 0 && G.need <= G.of, `${part}: XAPI_PART_GATE is well-formed`);
  /* G.items (21.12.26): the gate counts only the required items (03: 001–003; the harder extras are not scored) */
  if (G && G.items) {
    ok('R6', G.by === 'items' && G.items.length === G.of && G.items.every(it => evalItems.includes(it)), `${part}: the gate's required items are evaluated items, as many as it counts`);
  } else if (G) eq('R6', G.of, G.by === 'items' ? evalItems.length : Object.keys(declared).length, `${part}: the gate counts every ${G.by === 'items' ? 'item' : 'question'}`);
  if (cfg.XAPI_STOP) ok('R6', G && G.items && smap[cfg.XAPI_STOP.at] && smap[cfg.XAPI_STOP.at][0] === G.items[G.items.length - 1] && !Object.keys(smap).some(n => +n > cfg.XAPI_STOP.at && smap[n][0] === G.items[G.items.length - 1]), `${part}: XAPI_STOP is on the last required item's screen`);
  for (const n of Object.keys(M.Q)) {
    const spec = SQ[n], tag = `${part} S${n}`;
    if (!spec) continue;
    const item = smap[n][0];
    const asked = spec.t === 'saq' ? spec.qs.map(s => s.q) : [spec.q];
    eq('R6', asked.map(q => `${item}/${q}`), M.Q[n].q, `${tag}: the spec reports the map's questions, in order`);
    const meta = k => declared[`${item}/${k}`] || {};
    const inPool = (s, pool, what) => ok('R6', pool.map(norm).includes(norm(s)), `${tag}: "${s}" is one of the catalogue's ${what}`);
    if (spec.t === 'scq' || spec.t === 'mcq') {
      const m = meta(spec.q);
      eq('R6', m.questionType, 'choice', `${tag}: ${spec.q} is declared choice`);
      Object.values(spec.opt || {}).forEach(s => inPool(s, m.answers || [], 'answers'));
      eq('R6', [...new Set(Object.values(spec.opt || {}).map(norm))].sort(), (m.answers || []).map(norm).sort(), `${tag}: every catalogue answer has an option on screen`);
    } else if (spec.t === 'ddc') {
      const m = meta(spec.q);
      eq('R6', m.questionType, 'matching', `${tag}: ${spec.q} is declared matching`);
      Object.values(spec.items).forEach(s => inPool(s, (m.answers || {}).source || [], 'sources'));
      Object.values(spec.zones).forEach(s => inPool(s, (m.answers || {}).target || [], 'targets'));
    } else if (spec.t === 'saq') {
      spec.qs.forEach(s => {
        const m = meta(s.q);
        if (s.yn) eq('R6', m.questionType, 'true-false', `${tag}: ${s.q} (row ${s.yn}) is declared true-false`);
        else if (s.num) eq('R6', m.questionType, 'numeric', `${tag}: ${s.q} (row ${s.num}) is declared numeric`);
        else if (s.row) { eq('R6', m.questionType, 'choice', `${tag}: ${s.q} is declared choice`); Object.values(s.opt).forEach(x => inPool(x, m.answers || [], 'answers')); }
        else if (s.pairs) {
          eq('R6', m.questionType, 'matching', `${tag}: ${s.q} is declared matching`);
          Object.values(s.pairs).forEach(x => inPool(x, (m.answers || {}).source || [], 'sources'));
          Object.values(s.opt).forEach(x => inPool(x, (m.answers || {}).target || [], 'targets'));
        } else if (s.steps) {
          eq('R6', m.questionType, 'performance', `${tag}: ${s.q} is declared performance`);
          eq('R6', Object.values(s.steps), (m.correctAnswers || []).map(c => c.stepId), `${tag}: the step names are the catalogue's stepIds, in order`);
          (m.correctAnswers || []).forEach((c, i) => {
            const row = Object.keys(s.steps)[i];
            ok('R6', Object.values((s.opt || {})[row] || {}).map(norm).includes(norm(c.response)), `${tag}: step "${c.stepId}"'s correct response "${c.response}" is an option`);
          });
        } else ok('R6', false, `${tag}: unknown row spec ${JSON.stringify(s)}`);
      });
    } else ok('R6', false, `${tag}: unknown spec kind ${spec.t}`);
  }
}

/* ── R7: the pattern derived from metadata/ is the one Kata holds ── */
console.log('Kata patterns');
if (!fs.existsSync(path.join(ROOT, '_test/kata-patterns.json'))) {
  console.log('  (skipped: the unit is not registered in Kata yet — _test/kata-patterns.json comes from retrieve-metadata.ps1)');
} else {
  const kata = json('_test/kata-patterns.json').patterns;
  const derived = {};
  for (const [k, q] of Object.entries(declaredAll)) {
    const c = q.correctAnswers;
    derived[k] = q.questionType === 'choice' || q.questionType === 'true-false' || q.questionType === 'numeric' ? [c.map(String).join('[,]')]
      : q.questionType === 'matching' ? [c.map(p => `${p.source}[.]${p.target}`).join('[,]')]
      : q.questionType === 'performance' ? [c.map(s => `${s.stepId}[.]${s.response}`).join('[,]')]
      : [];
  }
  eq('R7', Object.keys(derived).sort(), Object.keys(kata).sort(), 'Kata holds exactly the questions of metadata/');
  Object.keys(derived).forEach(k => eq('R7', derived[k], kata[k], `${k}: the derived pattern is Kata's, character for character`));
}

eq('R2', orders, ORDERS, 'component orders as delivered (05 and 06 share order 5 — proposal for Kata in CATALOGUE-MAP.md)');

console.log(`\n${checks - fails}/${checks} checks passed` + (fails ? ` — ${fails} FAILED` : '')
  + (pending ? ` (R6 pending on ${pending} question screens: phase 4)` : ''));
process.exit(fails ? 1 : 0);
