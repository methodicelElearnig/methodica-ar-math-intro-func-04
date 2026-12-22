// Writes the live Kata round scripts for Tools/kata-rounds/live-round.mjs (phase 9, 29.11.26).
// One correct round (C) and one wrong round (W) per component. The answers go through the templates' own
// Check handlers (the statement-flow.mjs driver: the learner's pick is set, then the screen's Check runs),
// navigation through goTo() as the Continue / Back buttons do (gates bypassed: they hold no state that
// reports). Each round: a reload mid-walk (lands on the same screen; then Back over an item boundary and
// forward again: nothing re-sent), the component's end, a reload at the end (the ended button stays
// disabled) and a second press of it (nothing re-sent).
//   node _test/kata-rounds/make-rounds.mjs <MMDD>
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, '..', '..');
const DATE = process.argv[2] || "1222";
const flow = readFileSync(join(ROOT, '_test', 'statement-flow.mjs'), 'utf8');
const DRIVER = flow.split('const DRIVER = `')[1].split('`;')[0].replace(/\n\s*/g, ' ').trim();
const ID = 'https://lomdot.education.gov.il/metodica/720/ar/math/intro-func/04/';
const ORDER = {
  '01': [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 8, 14, 15, 16, 8, 18, 19, 20, 21, 8, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35],
  '02': [37, 38, 39, 40, 41, 42, 43], '03': [45, 46, 47, 48, 49, 50, 51, 52, 53, 54], '04': [56, 57, 58, 59, 60, 61, 62, 63],
  '05': [65, 66, 67, 68, 69, 70, 71, 72, 73], '06': [75, 76, 77, 78, 79, 80, 81, 82],
};
/* where the mid-walk reload happens: the screen reloaded on, and the earlier screen of the previous item to step back to */
const MID = { '01': [14, 12], '02': [41, 40], '03': [51, 49], '04': [59, 58], '05': [69, 68], '06': [80, 79] };
const QS = {};
for (const p of Object.keys(ORDER)) {
  const src = readFileSync(join(ROOT, `methodica-ar-math-intro-func-04-${p}`, 'script.js'), 'utf8');
  const blk = src.split('var XAPI_SCREEN_Q = {')[1].split('\n};')[0];
  QS[p] = [...blk.matchAll(/^  (\d+): \{/gm)].map(m => +m[1]);
}
mkdirSync(HERE, { recursive: true });
for (const p of Object.keys(ORDER)) for (const mode of ['C', 'W']) {
  const ans = mode === 'C' ? 'right' : 'wrong';
  const expect = mode === 'C' ? 'true 1' : 'false 0';   // 21.12.26: 01 now needs 6 of 10 (was 'true 0')
  const L = [`# comp ${ID}methodica-ar-math-intro-func-04-${p}/`, `# student METHODICA-QA-IF04-AR${p}-${mode}-${DATE}`, `# expect ${expect}`,
    `@wait 1500`, DRIVER, `@expect window.XAPI_USING_G === true && window.XAPI_DISABLED !== true && DEV_NAV === false && !!new URLSearchParams(location.search).get('registration')`,
    `@expect window.METADATA && window.METADATA.id === XAPI_COMP_ID`, `@print typeof stateLastResult720 === 'function' ? stateLastResult720() : null`];
  const [mid, back] = MID[p];
  let reloaded = false;
  for (const n of ORDER[p]) {
    if (n === mid && !reloaded) {
      reloaded = true;
      L.push(`goTo(${n})`, `@wait 800`, `@mark`, `@reload`, DRIVER,
        `@expect currentScreen === ${n}`, `@print stateLastResult720()`,
        `goTo(${back})`, `@wait 600`, `goTo(${n})`, `@wait 600`, `goTo(${back})`, `@wait 600`, `goTo(${n})`, `@wait 800`, `@nonew`);
    } else L.push(`goTo(${n})`, `@wait 500`);
    if (QS[p].includes(n)) L.push(`__answer(${n}, '${ans}')`, `@wait 900`);
  }
  L.push(`goTo(PART_LAST + 1)`, `@wait 2000`, `@expect !!(lastScreenButton() && lastScreenButton().disabled)`,
    `@mark`, `@reload`, DRIVER, `@expect currentScreen === PART_LAST`, `@expect !!(lastScreenButton() && lastScreenButton().disabled)`,
    `goTo(PART_LAST + 1)`, `@wait 1500`, `@nonew`);
  writeFileSync(join(HERE, `ar-if04-${p}-${mode}.txt`), L.join('\n') + '\n');
}
/* Extra rounds (22.12.26), played with the learner's own forward move and real clicks:
     03-S  1 of 3 required right: the component ends on 49 (XAPI_STOP), false 1/3, also after a reload
     03-P  2 of 3 required right (exactly the bar), extras wrong: goes on to the end, true 2/3
     04-R1 / 04-R2  the multi-select on 58 clicked alg→verbal / verbal→alg: the same response either way */
const head = (p, tag, expect) => [`# comp ${ID}methodica-ar-math-intro-func-04-${p}/`, `# student METHODICA-QA-IF04-AR${p}-${tag}-${DATE}`, `# expect ${expect}`,
  `@wait 1500`, DRIVER, `@expect window.XAPI_USING_G === true && window.METADATA.id === XAPI_COMP_ID`];
const fwd = ['advanceScreen()', '@wait 600'];
const base = (a, b, c) => ['goTo(45)', '@wait 500', ...fwd, ...[[46, a], [47, a], [48, b], [49, c]].flatMap(([n, m]) =>
  [`@expect currentScreen === ${n}`, `__answer(${n}, '${m}')`, '@wait 900', ...(n === 49 ? [] : fwd)])];
const press = [`document.getElementById('s49-check').click()`, '@wait 600', `document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))`, '@wait 1200'];
const stopped = ['@expect currentScreen === 49', `@expect document.getElementById('s49-check').disabled`];
const extra = {
  '03-S': [...head('03', 'S', 'false 0.333'), ...base('right', 'wrong', 'wrong'), `document.getElementById('s49-check').click()`, '@wait 2000', ...stopped,
    '@mark', ...press, ...stopped, '@nonew', '@reload', ...stopped, ...press, ...stopped, '@nonew'],
  '03-P': [...head('03', 'P', 'true 0.667'), ...base('right', 'wrong', 'right'), ...fwd, '@expect currentScreen === 50', ...fwd,
    ...[51, 52, 53, 54].flatMap(n => [`@expect currentScreen === ${n}`, `__answer(${n}, 'wrong')`, '@wait 900', ...fwd]), '@wait 1500'],
};
for (const [tag, order] of [['R1', ['alg', 'verbal']], ['R2', ['verbal', 'alg']]])
  extra['04-' + tag] = [...head('04', tag, 'true 1'), ...ORDER['04'].flatMap(n => [`goTo(${n})`, '@wait 500', ...(n === 58
    ? [...order.flatMap(id => [`document.querySelector('#s58 [data-id="${id}"]').click()`, '@wait 200']), `document.getElementById('s58-check').click()`, '@wait 900', `@expect mcqSt('s58').ok === true`]
    : QS['04'].includes(n) ? [`__answer(${n}, 'right')`, '@wait 900'] : [])]), 'goTo(PART_LAST + 1)', '@wait 2000'];
/* 02-A  screen 38's number typed with an Arabic digit (٤), the pills clicked: reported as 4, still there after a reload */
extra['02-A'] = [...head('02', 'A', 'true 1'), ...ORDER['02'].flatMap(n => [`goTo(${n})`, '@wait 500', ...(n === 38
  ? [`const i = document.querySelector('#s38 .saq-input'); i.focus(); i.value = '\u0664'; i.dispatchEvent(new InputEvent('input', { bubbles: true, data: '\u0664', inputType: 'insertText' }))`,
    `document.querySelector('#s38 [data-row="two"] [data-opt="yes"]').click()`, `document.querySelector('#s38 [data-row="claim"] [data-opt="yes"]').click()`, '@wait 300',
    `document.getElementById('s38-check').click()`, '@wait 900', `@expect saqSt('s38').done && saqSt('s38').ok === true`, '@mark', '@reload', DRIVER,
    '@expect currentScreen === 38', `@print document.querySelector('#s38 .saq-input').value`, `@expect saqSt('s38').picks.count === '4'`, '@nonew']
  : QS['02'].includes(n) ? [`__answer(${n}, 'right')`, '@wait 900'] : [])]), 'goTo(PART_LAST + 1)', '@wait 2000'];
for (const [k, L] of Object.entries(extra)) writeFileSync(join(HERE, `ar-if04-${k}.txt`), L.join('\n') + '\n');
console.log('rounds written:', Object.keys(ORDER).length * 2 + Object.keys(extra).length);
