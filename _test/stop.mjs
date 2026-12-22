// The 03 stop (XAPI_STOP, 21.12.26; Monday 13819214880). Screen 45 promises "3 שאלות … ענו נכון על 2 שאלות
// ומעלה כדי להתקדם". Played through the learner's own forward move (advanceScreen: the button / the arrow key):
//   A  1 of 3 right: the forward move off 49 stays on 49; the component 'completed' once, success false, scaled 1/3;
//      49's button disabled; items 004/005 never opened. Reload: lands on 49, button still disabled, the arrow key
//      and a second press send nothing.
//   B  0 of 3: the same stop, scaled 0.
//   C  2 of 3, extras right: goes on to 50–54; completed once at the end, success true, scaled 2/3 (the extras
//      are not scored).
//   D  3 of 3, extras wrong: success true, scaled 1; after the end, Back to 49 keeps 49's button live.
//   E  the stop fails open: 49 not answered yet → no stop (advanceScreen's own gate holds).
// usage: node _test/stop.mjs
import { serve, browser, sleep, consoleErrors, partPrefix, CHARACTER_KEYS } from './cdp.mjs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PREFIX = partPrefix(ROOT);
let pass = 0; const fails = [];
const ok = (tag, cond, msg, detail) => { if (cond) pass++; else fails.push(`  [${tag}] ${msg}` + (detail !== undefined ? ` -> ${JSON.stringify(detail).slice(0, 300)}` : '')); };
const DRIVER = readFileSync(join(ROOT, '_test', 'statement-flow.mjs'), 'utf8').split('const DRIVER = `')[1].split('`;')[0];
const COMP = 'https://lomdot.education.gov.il/metodica/720/ar/math/intro-func/04/methodica-ar-math-intro-func-04-03/';

const S = await serve(ROOT), B = await browser();
const host = S.base.replace(/\/sub\/$/, '');
const url = `${S.base}${PREFIX}03/index.html?xapiLib=../_test/xapi-720-l.js`;
async function fresh() {
  await B.nav(S.base + '__blank__', 300);
  await B.ev(`localStorage.clear(); sessionStorage.clear(); ${JSON.stringify(CHARACTER_KEYS)}.forEach(k => localStorage.setItem(k, 'character-1')); true`);
  B.evs.length = 0;
  await B.nav(url, 3500); await B.ev(DRIVER);
}
async function reload() { await B.ev('flushResumeSave(); true'); B.evs.length = 0; await B.nav(url, 4500); await B.ev(DRIVER); }
const errors = () => consoleErrors(B, host).filter(s => !/__blank__|xapiwrapper\.min\.js|failed to load https/.test(s));
const comps = async () => (await B.ev('__stmts()')).filter(s => s.verb === 'completed' && (s.objectId === COMP || s.objectType === 'onlinelesson' || (s.opts && s.opts.scope === 'component')));
const opened = async it => (await B.ev('__stmts()')).some(s => s.verb === 'initialized' && s.objectId === COMP + 'methodica-ar-math-intro-func-04-03-' + it + '/');
const fwd = async () => { await B.ev('advanceScreen(); true'); await sleep(150); };
const key = async () => { await B.ev(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true })); true`); await sleep(150); };
/* screens 46+47 = item 001 (both parts), 48 = 002, 49 = 003; 51+52 = 004, 53+54 = 005 */
async function playBase(m001, m002, m003) {
  await fwd();                                                   // 45 → 46
  for (const [n, m] of [[46, m001], [47, m001], [48, m002], [49, m003]]) {
    ok('walk', await B.ev('currentScreen') === n, `on s${n}`, await B.ev('currentScreen'));
    await B.ev(`__answer(${n}, '${m}')`); await sleep(100);
    if (n !== 49) await fwd();
  }
}
const near = (a, b) => typeof a === 'number' && Math.abs(a - b) < 1e-9;

/* A — 1 of 3 */
await fresh();
await playBase('right', 'wrong', 'wrong');
await fwd();
ok('A', await B.ev('currentScreen') === 49, 'the forward move off 49 stays on 49', await B.ev('currentScreen'));
let c = await comps();
ok('A', c.length === 1, 'the component completed once', c.length);
ok('A', c[0] && c[0].result.success === false && near(c[0].result.score.scaled, 1 / 3), 'success false, scaled 1/3', c[0] && c[0].result);
ok('A', await B.ev(`document.getElementById('s49-check').disabled`), "49's button is disabled");
ok('A', !(await opened('004')) && !(await opened('005')), 'items 004/005 never opened');
await key();
ok('A', await B.ev('currentScreen') === 49 && (await comps()).length === 1, 'the arrow key: still on 49, nothing re-sent');
ok('A', errors().length === 0, 'no console error', errors());
await reload();
ok('A', await B.ev('currentScreen') === 49, 'reload: lands on 49', await B.ev('currentScreen'));
ok('A', await B.ev(`document.getElementById('s49-check').disabled`), "reload: 49's button stays disabled");
await fwd(); await key();
ok('A', await B.ev('currentScreen') === 49 && (await comps()).length === 1, 'reload: a press and the arrow key send nothing and stay on 49', (await comps()).length);
ok('A', errors().length === 0, 'reload: no console error', errors());

/* B — 0 of 3 */
await fresh();
await playBase('wrong', 'wrong', 'wrong');
await fwd();
c = await comps();
ok('B', await B.ev('currentScreen') === 49 && c.length === 1 && c[0].result.success === false && c[0].result.score.scaled === 0, 'stops on 49: success false, scaled 0', c.map(x => x.result));

/* C — 2 of 3, extras right */
await fresh();
await playBase('right', 'wrong', 'right');
await fwd();
ok('C', await B.ev('currentScreen') === 50, 'goes on to 50', await B.ev('currentScreen'));
ok('C', (await comps()).length === 0, 'no completed yet');
await fwd();
for (const n of [51, 52, 53, 54]) { await B.ev(`__answer(${n}, 'right')`); await sleep(100); await fwd(); }
c = await comps();
ok('C', c.length === 1 && c[0].result.success === true && near(c[0].result.score.scaled, 2 / 3), 'completed once at the end: success true, scaled 2/3', c.map(x => x.result));

/* D — 3 of 3, extras wrong */
await fresh();
await playBase('right', 'right', 'right');
await fwd(); await fwd();
for (const n of [51, 52, 53, 54]) { await B.ev(`__answer(${n}, 'wrong')`); await sleep(100); await fwd(); }
c = await comps();
ok('D', c.length === 1 && c[0].result.success === true && c[0].result.score.scaled === 1, 'success true, scaled 1', c.map(x => x.result));
await B.ev('goTo(49); true'); await sleep(200);
ok('D', await B.ev(`!document.getElementById('s49-check').disabled`), "Back to 49 after the end: 49's button is live");
ok('D', errors().length === 0, 'no console error', errors());

/* E — fails open */
await fresh();
await fwd(); for (const n of [46, 47, 48]) { await B.ev(`__answer(${n}, 'wrong')`); await sleep(100); await fwd(); }
await fwd();
ok('E', await B.ev('currentScreen') === 49 && (await comps()).length === 0 && !(await B.ev("typeof stopBlocks === 'function' && stopBlocks(49)")), '49 unanswered: no stop, no completed');

B.close(); S.close();
console.log(`\nstop: ${pass} passed, ${fails.length} failed`);
if (fails.length) { console.log(fails.join('\n')); process.exitCode = 1; }
