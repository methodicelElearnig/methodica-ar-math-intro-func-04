// Screenshots of every screen of every part, for each companion character, with animations and
// media frozen; plus 404s, console errors, loaded font faces and broken images per part.
// usage: node _test/shoot.mjs <repoRoot> <outDir> [parts=01,…,06] [characters=character-1,character-2]
// Ported from methodica-math-intro-func-02 _test/shoot.mjs (29.11.26). This unit numbers its screens
// unit-wide (data-screen 3…82, goTo(n) with that number), so each part walks the data-screen values
// its own markup carries instead of 0…count-1. Shots are named by part number and screen, never by
// folder name, so a tree from before the 1a rename compares with one after it.
// Pages load with ?dev=1 so the cross-part Back stays visible (DEV_NAV).
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { serve, browser, setCharacter, sleep, FREEZE, consoleErrors, partPrefix, ALL_PARTS } from './cdp.mjs';

const ROOT = process.argv[2], OUT = process.argv[3];
const PARTS = (process.argv[4] || ALL_PARTS.join(',')).split(',');
const CHARS = (process.argv[5] || 'character-1,character-2').split(',');
if (!ROOT || !OUT) { console.error('usage: node _test/shoot.mjs <repoRoot> <outDir> [parts] [characters]'); process.exit(2); }
const PREFIX = partPrefix(ROOT);
await mkdir(OUT, { recursive: true });
const S = await serve(ROOT), B = await browser();
const host = S.base.replace(/\/sub\/$/, '');
const report = {};
for (const ch of CHARS) for (const part of PARTS) {
  const key = `${part}_${ch.slice(-1)}`;
  await setCharacter(B, S.base, ch);
  B.evs.length = 0; const nf0 = S.notFound.length;
  await B.nav(`${S.base}${PREFIX}${part}/index.html?dev=1`, 3500);
  const screens = await B.ev(`[...document.querySelectorAll('.screen[data-screen]')].map(s=>+s.dataset.screen)`);
  const shots = [];
  for (const n of screens) {
    await B.ev(`(()=>{try{goTo(${n});}catch(e){console.error('goTo threw',e.message)}})()`);
    await sleep(900); await B.ev(FREEZE); await sleep(250);
    const f = `${key}_s${String(n).padStart(2, '0')}.png`;
    await writeFile(join(OUT, f), await B.shot()); shots.push(f);
  }
  const net404 = B.evs.filter(e => e.method === 'Network.responseReceived' && e.params.response.status >= 400)
    .map(e => e.params.response.url.split(host).join('')).filter(u => !/favicon\.ico|__blank__/.test(u));
  const errors = consoleErrors(B, host).filter(s => !/__blank__/.test(s));
  const fonts = await B.ev(`document.fonts.ready.then(()=>[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family+' '+f.weight).sort())`);
  const imgs = await B.ev(`(async()=>{const all=[...document.querySelectorAll('img[src]')];
    await Promise.all(all.map(i=>i.complete?0:new Promise(r=>{i.onload=i.onerror=r;setTimeout(r,3000);})));
    /* a lazy image that is never displayed (an unopened popup) is not loaded, not broken */
    return {n:all.length,broken:all.filter(i=>!i.naturalWidth&&!(i.loading==='lazy'&&!i.getClientRects().length)).map(i=>i.getAttribute('src').slice(0,120))};})()`);
  const vids = await B.ev(`[...document.querySelectorAll('video')].filter(v=>v.currentSrc&&v.error).map(v=>v.currentSrc.slice(-60))`);
  report[key] = { screens, shots: shots.length, net404: [...new Set(net404)], serverNotFound: S.notFound.slice(nf0).filter(p => !/__blank__/.test(p)), errors, fonts, imgs: imgs.n, brokenImgs: imgs.broken, brokenVideos: vids };
  console.log(key, 'screens', screens.length, '404', report[key].net404.length, 'errors', errors.length, 'imgs', imgs.n, 'broken', imgs.broken.length + vids.length, 'fonts', fonts.length);
}
await writeFile(join(OUT, 'report.json'), JSON.stringify(report, null, 2));
B.close(); S.close();
