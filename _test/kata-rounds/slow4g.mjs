// Slow 4G launch on live Kata (hardening §5, phase 9, 29.11.26): part 01, cache disabled, 1.6 Mbps / 560 ms.
// A fresh test learner: launch, reach screen 9, save; then relaunch THROTTLED and record when the library is requested
// (vs the first image), whether the boot cover stays up until the restore lands, where the page lands, the bytes
// before the restore, and the lazy images fetched at load. The launch link is read from the CSV and never printed.
//   node _test/kata-rounds/slow4g.mjs <MMDD>
import { execFileSync, spawn } from 'node:child_process';
import { readFileSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const DATE = process.argv[2] || '1129';
const COMP = 'https://lomdot.education.gov.il/metodica/720/ar/math/intro-func/04/methodica-ar-math-intro-func-04-01/';
const TOOL = 'C:/Users/Vadim/OneDrive - methodic.co.il/Projects_ACTIVE/MOE/720/2026/Tools/full-kata-link/New-KataLaunchLinks.ps1';
const csv = join(mkdtempSync(join(tmpdir(), 's4-')), 'links.csv');
execFileSync('pwsh', ['-NoProfile', '-File', TOOL, '-ComponentId', COMP, '-StudentId', `METHODICA-QA-IF04-AR01-S4G-${DATE}`, '-OutFile', csv], { stdio: 'ignore' });
const URL_ = ((readFileSync(csv, 'utf8').split(/\r?\n/)[1] || '').match(/"(https:[^"]*slxapi[^"]*)"/) || [])[1];
if (!URL_) { console.error('no launch link'); process.exit(2); }
const sleep = ms => new Promise(r => setTimeout(r, ms));
const PORT = 9300 + Math.floor(Math.random() * 600);
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--mute-audio', `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${mkdtempSync(join(tmpdir(), 's4c-'))}`, '--window-size=1280,720', 'about:blank'], { stdio: 'ignore' });
let v; for (let i = 0; i < 60 && !v; i++) { await sleep(250); try { v = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json(); } catch {} }
const ws = new WebSocket(v.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); let reqs = [];
ws.onmessage = e => { const m = JSON.parse(e.data), p = m.params;
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); return; }
  if (m.method === 'Network.requestWillBeSent') reqs.push({ id: p.requestId, t: p.timestamp, url: p.request.url.split('?')[0], type: p.type, bytes: 0 });
  if (m.method === 'Network.loadingFinished') { const r = reqs.find(x => x.id === p.requestId); if (r) r.bytes = p.encodedDataLength; } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async x => (await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true })).result.result?.value;
await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true });

/* 1. unthrottled: land, reach screen 9, save */
await send('Page.navigate', { url: URL_ });
for (let i = 0; i < 200; i++) { await sleep(150); if (await ev(`!!(window._resumeReady && !document.getElementById('boot-cover'))`)) break; }
await ev(`goTo(9); flushResumeSave(); true`); await sleep(1500);
console.log('saved on', await ev('currentScreen'), '· state', JSON.stringify(await ev('stateLastResult720()')));

/* 2. throttled relaunch */
await send('Network.emulateNetworkConditions', { offline: false, latency: 560, downloadThroughput: 1.6e6 / 8, uploadThroughput: 0.75e6 / 8 });
await send('Page.navigate', { url: 'about:blank' }); await sleep(500);
reqs = [];
const t0 = Date.now();
await send('Page.navigate', { url: URL_ });
let coverGone = null, landed = null, pickerSeen = false;
for (let i = 0; i < 400; i++) {
  await sleep(100);
  const s = await ev(`({ cover: !!document.getElementById('boot-cover'), ready: !!window._resumeReady, cs: typeof currentScreen !== 'undefined' ? currentScreen : null,
    pickerVisible: !document.getElementById('boot-cover') && typeof currentScreen !== 'undefined' && currentScreen === 3 })`).catch(() => null);
  if (!s) continue;
  if (s.pickerVisible) pickerSeen = true;
  if (!s.cover && coverGone === null) { coverGone = Date.now() - t0; landed = s.cs; }
  if (coverGone !== null && s.ready) break;
}
await sleep(1500);
const base = Math.min(...reqs.map(r => r.t));
const at = re => { const r = reqs.find(x => re.test(x.url)); return r ? Math.round((r.t - base) * 1000) : null; };
const imgs = reqs.filter(r => r.type === 'Image');
const firstImg = imgs.length ? Math.round((Math.min(...imgs.map(r => r.t)) - base) * 1000) : null;
console.log(JSON.stringify({
  coverDroppedAfterMs: coverGone, landedOn: landed, pickerEverVisible: pickerSeen,
  libraryRequestedAtMs: at(/xapi-720-l\.js$/), wrapperRequestedAtMs: at(/xapiwrapper\.min\.js$/), firstImageAtMs: firstImg,
  imagesFetched: imgs.map(r => r.url.split('/').pop()), kbBeforeLanding: Math.round(reqs.reduce((s, r) => s + r.bytes, 0) / 1024),
  state: await ev('stateLastResult720()'), onScreen: await ev('currentScreen') }, null, 1));
ws.close(); chrome.kill();
