// What only the Arabic twin must guarantee (22.12.26; as methodica-ar-math-intro-func-01 _test/verify-arabic.js,
// on this unit's Edge harness). Not deployed.
//   1 identity   ids, slugs and file names are the Arabic ones; no Hebrew-twin id in shipped code
//   2 static     no Hebrew letter in shipped html / js / css / svg outside comments (\u escapes are how code keeps the
//                few it needs)
//   3 metadata   languages Arabic; titles, questions, answers and patterns without Hebrew (informationToBot stays Hebrew)
//   4 pages      every booted page, every screen: no Hebrew in texts or attributes, the title and aria included;
//                after choosing a problem type in the issue form too; dir=rtl and lang=ar
//   4b layout    65, 75: the character does not cover the last line; 72: the options do not touch the graphs
//   5 digits     02 screen 38: ٤ typed becomes 4 and is judged right; Persian too; ASCII unchanged
//   6 marks      invisible direction marks never reach a reported answer
// usage: node _test/verify-arabic.mjs [root]
import { serve, browser, sleep } from './cdp.mjs';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(process.argv[2] || join(dirname(fileURLToPath(import.meta.url)), '..'));
const UNIT = 'methodica-ar-math-intro-func-04', PREFIX = 'https://lomdot.education.gov.il/metodica/720/ar/math/intro-func/04/';
const PARTS = ['01', '02', '03', '04', '05', '06'];
const HEB = /[\u0590-\u05ff\ufb1d-\ufb4f]/, ARB = /[\u0600-\u06ff]/;
let pass = 0; const fails = [];
const ok = (tag, cond, msg, detail) => { if (cond) pass++; else fails.push(`  [${tag}] ${msg}` + (detail !== undefined ? ` -> ${String(typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 300)}` : '')); };
const read = p => readFileSync(join(ROOT, p), 'utf8');

/* comments out, line structure kept; strings, templates (nested ${ } too) and regex literals copied as they are */
function stripJs(s) {
  let out = '', i = 0, prev = ''; const st = [];
  const RX = '(,=:[!&|?{};+-*%~^<>';
  while (i < s.length) {
    const c = s[i];
    if (st.length && st.at(-1) === '`') {
      out += c;
      if (c === '\\') { out += s[i + 1] ?? ''; i += 2; continue; }
      if (c === '`') { st.pop(); prev = '`'; }
      else if (c === '$' && s[i + 1] === '{') { out += '{'; st.push(0); prev = '{'; i++; }
      i++; continue;
    }
    if (c === '"' || c === "'") { let j = i + 1; while (j < s.length && s[j] !== c && s[j] !== '\n') j += s[j] === '\\' ? 2 : 1; out += s.slice(i, j + 1); i = j + 1; prev = c; continue; }
    if (c === '`') { st.push('`'); out += c; i++; continue; }
    if (s.startsWith('//', i) ) { while (i < s.length && s[i] !== '\n') i++; continue; }
    if (s.startsWith('/*', i)) { const j = s.indexOf('*/', i + 2), e = j < 0 ? s.length : j + 2; out += s.slice(i, e).replace(/[^\n]/g, ''); i = e; continue; }
    if (c === '/' && (prev === '' || RX.includes(prev) || /\b(return|typeof|case|in|of)\s*$/.test(out.slice(-12)))) {
      let j = i + 1, cls = false; while (j < s.length && s[j] !== '\n' && (cls || s[j] !== '/')) { if (s[j] === '\\') j++; else if (s[j] === '[') cls = true; else if (s[j] === ']') cls = false; j++; }
      out += s.slice(i, j + 1); i = j + 1; prev = '/'; continue;
    }
    if (st.length && c === '{') st[st.length - 1]++;
    if (st.length && c === '}') { if (st.at(-1) === 0) st.pop(); else st[st.length - 1]--; }
    out += c; if (!/\s/.test(c)) prev = c; i++;
  }
  return out;
}
const codeOf = f => {
  const t = read(f);
  if (f.endsWith('.js')) return stripJs(t);
  if (f.endsWith('.css')) return t.replace(/\/\*[\s\S]*?\*\//g, '');
  if (f.endsWith('.svg')) return t.replace(/<!--[\s\S]*?-->/g, '');
  const js = [], css = [];
  const html = t.replace(/<!--[\s\S]*?-->/g, '').replace(/<script\b[^>]*>([\s\S]*?)<\/script>/g, (m, b) => { js.push(stripJs(b)); return m.slice(0, m.indexOf('>') + 1); })
    .replace(/<style\b[^>]*>([\s\S]*?)<\/style>/g, (m, b) => { css.push(b.replace(/\/\*[\s\S]*?\*\//g, '')); return ''; });
  return [html, ...js, ...css].join('\n');
};
const walk = d => readdirSync(join(ROOT, d)).flatMap(n => statSync(join(ROOT, d, n)).isDirectory() ? walk(d + '/' + n) : [d + '/' + n]);
const shipped = ['unit-js', 'unit-css', 'unit-assets'].flatMap(walk).filter(f => /\.(js|css|svg|html)$/.test(f))
  .concat(PARTS.flatMap(p => [`${UNIT}-${p}/index.html`, `${UNIT}-${p}/script.js`]));

/* 1 — identity */
const idn = read('unit-js/10-identity.js');
ok('identity', idn.includes(`var XAPI_ID_PREFIX = '${PREFIX}'`), 'XAPI_ID_PREFIX');
ok('identity', idn.includes(`window.XAPI_UNIT_ID = '${UNIT}'`), 'XAPI_UNIT_ID');
ok('identity', /720active\/common\/xapi-720-l\.js/.test(read(`${UNIT}-01/index.html`)), 'the shared library stays on 720active/common');
for (const f of shipped) {
  const code = codeOf(f), tw = code.match(/.{0,40}(720active\/math|methodica[-_]math[-_]intro).{0,20}/);
  ok('identity', !tw, `${f}: no Hebrew-twin id or slug`, tw && tw[0]);
  const he = code.split('\n').filter(l => HEB.test(l));
  ok('static', !he.length, `${f}: no Hebrew letter outside comments`, he.slice(0, 2).map(l => l.trim().slice(0, 120)));
}
/* 3 — metadata */
const unit = JSON.parse(read(`metadata/${UNIT}_unit.json`));
ok('metadata', unit.id === UNIT && ARB.test(unit.title) && !HEB.test(unit.title), 'unit id and Arabic title', unit);
ok('metadata', !(unit.targetSectors || []).some(s => /arab|druze|bedouin/.test(s)), 'no Arab sectors from us', unit.targetSectors);
for (const p of PARTS) {
  const m = JSON.parse(read(`metadata/${UNIT}-${p}.json`));
  ok('metadata', m.id === `${PREFIX}${UNIT}-${p}/` && m.learningUnitId === UNIT, `${p}: component id`, m.id);
  const ids = JSON.stringify(m).match(/https:\/\/lomdot[^"]*/g) || [];
  ok('metadata', ids.every(x => x.startsWith(`${PREFIX}${UNIT}-`)), `${p}: every id is Arabic`);
  ok('metadata', JSON.stringify(m.languages) === '["Arabic"]', `${p}: languages`, m.languages);
  const seen = JSON.stringify(m, (k, v) => k === 'informationToBot' ? undefined : v);
  ok('metadata', !HEB.test(seen), `${p}: no Hebrew outside informationToBot`, (seen.match(/.{0,30}[\u0590-\u05ff].{0,30}/) || [])[0]);
  for (const it of m.subContent) for (const q of it.questions || []) ok('metadata', ARB.test(q.questionText), `${q.questionId.slice(-7)}: question text is Arabic`);
}
/* 4–6 — booted pages */
const S = await serve(ROOT), B = await browser();
const SCAN = `(() => { const H = /[\\u0590-\\u05ff\\ufb1d-\\ufb4f]/, out = [];
  const w = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  for (let n = w.currentNode; n; n = w.nextNode()) {
    if (n.nodeType === 3) { if (!/^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName) && H.test(n.data)) out.push(n.data.trim().slice(0, 80)); }
    else for (const a of n.attributes) if (H.test(a.value)) out.push(n.nodeName + '[' + a.name + ']=' + a.value.slice(0, 80)); }
  return out; })()`;
for (const p of PARTS) {
  await B.nav(S.base + '__blank__', 300);
  await B.ev(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem('methodica_ar_math_intro_func_04_selectedCharacter', 'character-1'); true`);
  await B.nav(`${S.base}${UNIT}-${p}/index.html?xapiLib=../_test/xapi-720-l.js`, 3000);
  const root = await B.ev(`({ dir: document.documentElement.dir || getComputedStyle(document.body).direction, lang: document.documentElement.lang })`);
  ok(p, root.dir === 'rtl' && /^ar/.test(root.lang), 'dir=rtl, lang=ar', root);
  const screens = await B.ev(`[...document.querySelectorAll('.screen[data-screen]')].map(s => +s.dataset.screen)`);
  ok(p, screens.length > 0, 'has screens', screens.length);
  for (const n of screens) { await B.ev(`goTo(${n}); true`); await sleep(120); const h = await B.ev(SCAN); ok(p, !h.length, `screen ${n}: no Hebrew`, h.slice(0, 3)); }
  for (const t of ['technical', 'unclear', 'other']) {
    const lab = await B.ev(`(() => { openReportModal(); document.querySelector('#report-modal .report-select-option[data-value="${t}"]').click(); return document.querySelector('#report-modal .report-select-value').textContent; })()`);
    ok(p, ARB.test(lab) && !HEB.test(lab), `issue form: "${t}" is shown in Arabic`, lab);
  }
  /* Arabic letters go lower and run longer: found on a screen walk 22.12.26, not by any suite */
  const gap = async (n, js, min, what) => { await B.ev(`goTo(${n}); true`); await sleep(700); const g = await B.ev(js); ok('layout', g >= min, `screen ${n}: ${what} (at least ${min}px)`, g); };
  for (const n of [65, 75]) if (screens.includes(n)) await gap(n, `document.querySelector('#s${n} .s1-video-clip').getBoundingClientRect().top - document.querySelector('#s${n} .s1-subtitle--strong').getBoundingClientRect().bottom`, 12, 'the character does not cover the last line');
  if (screens.includes(72)) await gap(72, `document.querySelector('#s72 .gq-graphs').getBoundingClientRect().left - document.querySelector('#s72 .saq-opts--why').getBoundingClientRect().right`, 12, 'the options do not touch the graphs');
  if (p === '02') {
    const type = v => B.ev(`(() => { goTo(38); const el = document.querySelector('#s38 .saq-input'); el.value = ${JSON.stringify(v)}; el.dispatchEvent(new Event('input', { bubbles: true })); return [el.value, saqSt('s38').picks[el.dataset.row]]; })()`);
    for (const [v, want] of [['٤', '4'], ['١٢', '12'], ['۴', '4'], ['7', '7'], ['٤a', '4']]) ok('digits', JSON.stringify(await type(v)) === JSON.stringify([want, want]), `typed ${v} becomes ${want}`, await type(v));
    await type('٤');
    ok('digits', await B.ev(`String(SAQ.s38.correct[document.querySelector('#s38 .saq-input').dataset.row]) === document.querySelector('#s38 .saq-input').value`), 'the mapped ٤ is the right answer');
  }
  if (p === '01') {
    const M = '\\u200f\\u200e\\u061c\\u202b\\u202c\\u2067\\u2069\\ufeff\\u200b';
    ok('marks', await B.ev(`_xapiFree('${M}\\u0646\\u0639\\u0645${M}') === '\\u0646\\u0639\\u0645' && _xapiNorm('${M}\\u0646\\u0639\\u0645${M}') === '\\u0646\\u0639\\u0645'`), 'direction marks are stripped');
  }
}
B.close(); S.close();
console.log(`\nverify-arabic: ${pass} passed, ${fails.length} failed`);
if (fails.length) { console.log(fails.join('\n')); process.exitCode = 1; }
