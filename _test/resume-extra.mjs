// Resume beyond the per-screen oracle (phase 6, 29.11.26): state that is not one question's.
//   a  the companion character chosen in part 01 survives a reload (document + mirror)
//   b  the documents hub (01 s8): a branch checked, reload → lands on 8, the branch shows as checked
//   c  a question left in its retry (s39 after one wrong attempt) comes back in the retry, not reset
//   d  an ended part (02 played to the end): reload → lands on its last screen, the ended button stays
//      disabled (D-8), and the component 'completed' is not sent again
// usage: node _test/resume-extra.mjs
import { serve, browser, sleep, consoleErrors, partPrefix, CHARACTER_KEYS } from './cdp.mjs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PREFIX = partPrefix(ROOT);
let pass = 0; const fails = [];
const ok = (tag, cond, msg, detail) => { if (cond) pass++; else fails.push(`  [${tag}] ${msg}` + (detail !== undefined ? ` -> ${JSON.stringify(detail).slice(0, 300)}` : '')); };
const DRIVER = readFileSync(join(ROOT, '_test', 'resume.mjs'), 'utf8').split('const DRIVER = `')[1].split('`;')[0];

const S = await serve(ROOT), B = await browser();
const host = S.base.replace(/\/sub\/$/, '');
const url = p => `${S.base}${PREFIX}${p}/index.html?xapiLib=../_test/xapi-720-l.js`;
async function fresh(p, ch = 'character-1') {
  await B.nav(S.base + '__blank__', 300);
  await B.ev(`localStorage.clear(); sessionStorage.clear(); ${JSON.stringify(CHARACTER_KEYS)}.forEach(k => localStorage.setItem(k, '${ch}')); true`);
  B.evs.length = 0;
  await B.nav(url(p), 3500); await B.ev(DRIVER);
}
async function reload(p) { await B.ev('flushResumeSave(); true'); B.evs.length = 0; await B.nav(url(p), 4500); await B.ev(DRIVER); }
const errors = () => consoleErrors(B, host).filter(s => !/__blank__|xapiwrapper\.min\.js|failed to load https/.test(s));

/* a — the character */
await fresh('01');
await B.ev(`setUnitCharacter('character-2'); goTo(4); true`); await sleep(300);
await reload('01');
ok('a', await B.ev('currentScreen') === 4, 'lands on s4', await B.ev('currentScreen'));
ok('a', await B.ev('selectedCharacter()') === 'character-2', 'the chosen character is back', await B.ev('selectedCharacter()'));
ok('a', await B.ev('_unitState.ui.character') === 'character-2', 'the document carries it');
ok('a', errors().length === 0, 'no console error', errors());

/* b — the hub */
await fresh('01');
for (const n of [8, 9, 10, 11, 12]) { await B.ev(`goTo(${n})`); await sleep(80); if ([9, 10, 11].includes(n)) await B.ev(`__answer(${n}, 'right')`); }
await B.ev('goTo(8)'); await sleep(300);
await reload('01');
ok('b', await B.ev('currentScreen') === 8, 'lands on the hub', await B.ev('currentScreen'));
ok('b', await B.ev('JSON.stringify(s8Done)') === JSON.stringify({ table: true, arrows: false, verbal: false }), 'the table branch is checked', await B.ev('JSON.stringify(s8Done)'));
ok('b', await B.ev(`document.querySelector('#s8 [data-doc="table"]')?.className || ''`) !== await B.ev(`document.querySelector('#s8 [data-doc="arrows"]')?.className || ''`), 'the hub paints the checked card differently');
ok('b', errors().length === 0, 'no console error', errors());

/* c — mid-retry */
await fresh('02');
await B.ev(`goTo(39); scqSt('s39').selected = 'a'; scqCheck('s39'); true`); await sleep(300);
const before = await B.ev(`JSON.stringify(scqSt('s39'))`);
await reload('02');
ok('c', await B.ev('currentScreen') === 39, 'lands on s39', await B.ev('currentScreen'));
ok('c', await B.ev(`JSON.stringify(scqSt('s39'))`) === before, 'the retry state is back (attempts 1, lastWrong a, not done)', [before, await B.ev(`JSON.stringify(scqSt('s39'))`)]);
ok('c', await B.ev(`scqSt('s39').done`) === false, 'the question is still open');
ok('c', errors().length === 0, 'no console error', errors());

/* d — an ended part */
await fresh('02');
const screens = await B.ev(`[...document.querySelectorAll('.screen[data-screen]')].map(s => +s.dataset.screen)`);
for (const n of screens) { await B.ev(`goTo(${n})`); await sleep(80); if (await B.ev(`!!XAPI_SCREEN_Q[${n}]`)) await B.ev(`__answer(${n}, 'right')`); }
await B.ev('goTo(PART_LAST + 1)'); await sleep(400);
const comp1 = (await B.ev('__stmts()')).filter(s => s.verb === 'completed' && !s.objectId).length;
await reload('02');
ok('d', await B.ev('currentScreen') === 43, 'lands on the last screen', await B.ev('currentScreen'));
ok('d', await B.ev('!!(lastScreenButton() && lastScreenButton().disabled)'), 'the ended button stays disabled (D-8)');
await B.ev('goTo(PART_LAST + 1)'); await sleep(400);
const comp2 = (await B.ev('__stmts()')).filter(s => s.verb === 'completed' && !s.objectId).length;
ok('d', comp1 === 1 && comp2 === 1, 'the component completed is sent once, also after a reload and a second press', [comp1, comp2]);
ok('d', errors().length === 0, 'no console error', errors());

B.close(); S.close();
console.log(`\nresume-extra: ${pass} passed, ${fails.length} failed`);
if (fails.length) { console.log(fails.join('\n')); process.exitCode = 1; }
