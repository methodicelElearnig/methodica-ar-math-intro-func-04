// Shared harness: serve the repo over HTTP under /sub/ (a stand-in for a CDN folder) and drive
// headless Edge through the DevTools protocol. No npm dependencies (Node >= 22).
// Ported from methodica-math-intro-func-02 _test/cdp.mjs (29.11.26), itself from methodica-math-ratio-03.
// partPrefix(root) finds the part folders, so the same harness drives a tree from before the 1a rename
// (methodica-intro-func-04-0N) and after it (methodica-ar-math-intro-func-04-0N).
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { tmpdir } from 'node:os';
import { inflateSync } from 'node:zlib';

export function partPrefix(root) {
  for (const p of ['methodica-ar-math-intro-func-04-', 'methodica-intro-func-04-']) if (existsSync(join(root, p + '01'))) return p;
  throw new Error('no part folders under ' + root);
}
export const ALL_PARTS = ['01', '02', '03', '04', '05', '06'];
// Both spellings of the key (before / after the 1a rename); the page reads the one its code names.
export const CHARACTER_KEYS = ['methodica_ar_math_intro_func_04_selectedCharacter', 'methodica_intro_func_04_selectedCharacter'];
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mp3': 'audio/mpeg',
  '.json': 'application/json' };
export const sleep = ms => new Promise(r => setTimeout(r, ms));

export async function serve(root) {
  const notFound = [], hits = [];
  const srv = createServer(async (req, res) => {
    const u = new URL(req.url, 'http://x'); const p = decodeURIComponent(u.pathname);
    if (req.method !== 'GET') { let b = ''; req.on('data', c => b += c); req.on('end', () => { hits.push({ m: req.method, p, b }); res.writeHead(204); res.end(); }); return; }
    hits.push({ m: 'GET', p: p + u.search });
    if (!p.startsWith('/sub/')) { res.writeHead(404); res.end(); notFound.push(p); return; }
    // A same-origin page that is not a lomda, for resetting storage (an error page's storage
    // access throws, so a 404 cannot stand in for it).
    if (p === '/sub/__blank__') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end('<!doctype html><title>blank</title>'); return; }
    const f = normalize(join(root, p.slice(5)));
    try {
      const s = await stat(f); if (!s.isFile()) throw 0;
      res.writeHead(200, { 'content-type': MIME[extname(f).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
      res.end(await readFile(f));
    } catch { res.writeHead(404); res.end(); notFound.push(p); }
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  return { base: `http://127.0.0.1:${srv.address().port}/sub/`, port: srv.address().port, notFound, hits, close: () => srv.close() };
}

// A free port from the system. A random one can belong to a browser of another test run on this machine,
// and the DevTools connection would then drive that browser instead of ours.
export const freePort = () => new Promise((res, rej) => { const s = createServer(); s.once('error', rej); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => res(port)); }); });
// Close the browser on `port`, which this process started, also when a script throws. Edge hands over to a new
// process while it starts, so the spawned pid is not the browser's: the browser itself is asked for its pid.
export async function killOnExit(port) {
  const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
  const ws = new WebSocket(webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  const pid = await new Promise(r => { ws.onmessage = m => r(JSON.parse(m.data).result.processInfo.find(p => p.type === 'browser').id); ws.send('{"id":1,"method":"SystemInfo.getProcessInfo"}'); });
  ws.close();
  let done = false;
  const kill = () => { if (done) return; done = true; spawnSync('taskkill', ['/T', '/F', '/PID', String(pid)], { stdio: 'ignore' }); };
  process.on('exit', kill);
  return kill;
}

export async function browser() {
  const PORT = await freePort();
  spawn(EDGE, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--mute-audio',
    '--autoplay-policy=no-user-gesture-required', '--remote-debugging-port=' + PORT,
    '--user-data-dir=' + join(tmpdir(), 'ehp' + PORT), '--window-size=1280,720', 'about:blank'], { stdio: 'ignore' });
  let page = null;
  for (let i = 0; i < 50 && !page; i++) { await sleep(300); try { page = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find(t => t.type === 'page'); } catch {} }
  if (!page) throw new Error('Edge did not start');
  const kill = await killOnExit(PORT);
  const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = new Map(); const b = { evs: [] };
  ws.onmessage = m => { const x = JSON.parse(m.data); if (x.id && pend.has(x.id)) { const p = pend.get(x.id); pend.delete(x.id); x.error ? p.rej(new Error(JSON.stringify(x.error))) : p.res(x.result); } else if (x.method) b.evs.push(x); };
  b.send = (m, p = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method: m, params: p })); setTimeout(() => { if (pend.has(i)) { pend.delete(i); rej(new Error('timeout ' + m)); } }, 30000).unref(); });
  // ev throws on a page exception; evSafe returns {__err}.
  b.ev = e => b.send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }).then(r => { if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval'); return r.result.value; });
  b.evSafe = e => b.send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }).then(r => r.exceptionDetails ? { __err: r.exceptionDetails.exception?.description || r.exceptionDetails.text } : r.result.value);
  b.nav = async (url, after = 2500) => { await b.send('Page.navigate', { url }); await sleep(after); };
  b.shot = async () => Buffer.from((await b.send('Page.captureScreenshot', { format: 'png' })).data, 'base64');
  b.close = () => { try { ws.close(); } catch {} kill(); };
  await b.send('Runtime.enable'); await b.send('Log.enable'); await b.send('Page.enable'); await b.send('Network.enable');
  await b.send('Network.setCacheDisabled', { cacheDisabled: true });
  await b.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  // The page always counts as focused, so :focus-visible rings do not depend on the headless window's focus.
  await b.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  return b;
}

// Reset storage and pin the companion character before a part boots, from the blank page.
// Throws if the page is not the blank page or storage is not writable, so a run never
// silently proceeds with stale state.
export async function setCharacter(b, base, ch) {
  await b.nav(base + '__blank__', 300);
  const ok = await b.ev(`(()=>{if(document.title!=='blank')return 'not blank: '+location.href;
    localStorage.clear();sessionStorage.clear();const K=${JSON.stringify(CHARACTER_KEYS)};K.forEach(k=>localStorage.setItem(k,${JSON.stringify(ch)}));
    return K.every(k=>localStorage.getItem(k)===${JSON.stringify(ch)})&&sessionStorage.length===0?'ok':'not reset';})()`);
  if (ok !== 'ok') throw new Error('setCharacter: ' + ok);
}

// Freeze animations, transitions and media (also inside same-origin applet iframes).
export const FREEZE = `(async()=>{
 const docs=[document];
 for(let t=0;t<40;t++){const fr=[...document.querySelectorAll('.screen.active iframe')];
   if(fr.every(f=>{try{return f.contentDocument&&f.contentDocument.readyState==='complete';}catch(e){return true;}}))break;
   await new Promise(r=>setTimeout(r,150));}
 document.querySelectorAll('iframe').forEach(f=>{try{if(f.contentDocument)docs.push(f.contentDocument);}catch(e){}});
 for(const d of docs){if(!d.head)continue;let s=d.getElementById('__freeze');if(!s){s=d.createElement('style');s.id='__freeze';
  s.textContent='*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}'
   /* decorative gesture hints are moved by script timers, which freezing cannot stop: hidden so runs compare */
   +'.gh-hand,.g1-cs-hand,.g1-cs-ring,img[src*="gesture-hand"],img[src*="cursor-scroll"]{visibility:hidden!important}';d.head.appendChild(s);}
  /* pause and rewind; a rewound <video> repaints only once its seek lands, so wait for 'seeked' (else the screenshot
     shows whatever frame was decoded last, which depends on load timing) */
  /* a clip still playing (not looping) first plays to its end, so whether it had ended by now — a matter of load
     timing near the clip's last frame — cannot change what the rewind lands on */
  await Promise.all([...d.querySelectorAll('video')].filter(v=>!v.paused&&!v.loop&&!v.ended).map(v=>new Promise(res=>{
    const t=setTimeout(res,5000);v.addEventListener('ended',()=>{clearTimeout(t);res();},{once:true});})));
  await Promise.all([...d.querySelectorAll('video,audio')].map(v=>new Promise(res=>{try{v.pause();
    if(v.currentTime===0||v.readyState===0){res();return;}
    const t=setTimeout(res,1500);v.addEventListener('seeked',()=>{clearTimeout(t);res();},{once:true});v.currentTime=0;}catch(e){res();}})));
  try{d.getAnimations&&d.getAnimations().forEach(a=>{try{a.finish();}catch(e){a.cancel();}});}catch(e){}}
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return true;})()`;

export function consoleErrors(b, host) {
  const fav = s => /favicon\.ico/.test(s);
  return b.evs.filter(e => (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error') || (e.method === 'Log.entryAdded' && e.params.entry.level === 'error') || e.method === 'Runtime.exceptionThrown')
    .map(e => e.method === 'Runtime.exceptionThrown' ? 'EXC ' + (e.params.exceptionDetails.exception?.description || e.params.exceptionDetails.text).split('\n')[0] : e.method === 'Log.entryAdded' ? 'LOG ' + e.params.entry.text + ' ' + (e.params.entry.url || '') : 'CON ' + e.params.args.map(a => a.value ?? a.description).join(' '))
    .map(s => host ? s.split(host).join('') : s).filter(s => !fav(s));
}

// Minimal PNG decoder: 8-bit RGB / RGBA, non-interlaced (what Chrome's screenshots are).
export function decodePng(buf) {
  let p = 8, w, h, ct, idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), type = buf.toString('latin1', p + 4, p + 8), data = buf.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); ct = data[9]; if (data[8] !== 8 || data[12]) throw new Error('unsupported PNG'); }
    else if (type === 'IDAT') idat.push(data); else if (type === 'IEND') break;
    p += 12 + len;
  }
  const bpp = ct === 6 ? 4 : ct === 2 ? 3 : (() => { throw new Error('colour type ' + ct); })();
  const raw = inflateSync(Buffer.concat(idat)), stride = w * bpp, out = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], src = y * (stride + 1) + 1, dst = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? out[dst + x - bpp] : 0, b = y ? out[dst - stride + x] : 0, c = x >= bpp && y ? out[dst - stride + x - bpp] : 0;
      let v = raw[src + x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      out[dst + x] = v & 255;
    }
  }
  return { w, h, bpp, px: out };
}
