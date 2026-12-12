// Compare two screenshot runs (shoot.mjs, explore.mjs or zoom.mjs output): PNGs plus report.json.
// usage: node _test/cmp.mjs <baseDir> <newDir> [prefixes, e.g. 01,02_1] [--tol=N]
// Without --tol a PNG must be byte-identical (Chrome's encoder is deterministic for identical pixels). With --tol=N a pair
// whose pixels differ only by a channel delta <= N counts as equal (anti-aliasing of text and SVG edges can move by a few
// levels between runs); any pixel beyond N is a difference, reported with its count and bounding box.
// Ported from methodica-math-ratio-03 _test/cmp.mjs; tolerance and PNG decoding added 16.11.26 (no dependencies).
import { readdir, readFile } from 'node:fs/promises';
import { decodePng as decode } from './cdp.mjs';
import { join } from 'node:path';
const args = process.argv.slice(2);
const TOL = Number((args.find(a => a.startsWith('--tol=')) || '--tol=-1').slice(6));
const [A, B, ONLY] = args.filter(a => !a.startsWith('--'));
const PRE = ONLY ? ONLY.split(',') : null;

function pixelDiff(a, b) {
  const x = decode(a), y = decode(b);
  if (x.w !== y.w || x.h !== y.h) return { n: -1 };
  let n = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, max = 0;
  for (let i = 0, k = 0; i < x.px.length; i += x.bpp, k++) {
    let d = 0; for (let c = 0; c < 3; c++) d = Math.max(d, Math.abs(x.px[i + c] - y.px[(i / x.bpp) * y.bpp + c]));
    if (d > max) max = d;
    if (d > TOL) { n++; const px = k % x.w, py = (k / x.w) | 0; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; }
  }
  return { n, max, box: n ? [x0, y0, x1, y1] : null };
}

const pick = f => f.endsWith('.png') && (!PRE || PRE.some(p => f.startsWith(p)));
const files = (await readdir(A)).filter(pick);
const extra = (await readdir(B)).filter(pick).filter(f => !files.includes(f));
let diff = [], missing = [], tolerated = 0;
for (const f of files) {
  let b; try { b = await readFile(join(B, f)); } catch { missing.push(f); continue; }
  const a = await readFile(join(A, f));
  if (a.equals(b)) continue;
  if (TOL < 0) { diff.push(f); continue; }
  const d = pixelDiff(a, b);
  if (d.n === 0) { tolerated++; continue; }
  diff.push(d.n < 0 ? `${f} (size)` : `${f} (${d.n} px > ${TOL}, box ${d.box.join(',')}, max ${d.max})`);
}
let reportDiff = 0;
try {
  const ra = JSON.parse(await readFile(join(A, 'report.json'), 'utf8')), rb = JSON.parse(await readFile(join(B, 'report.json'), 'utf8'));
  // Traces carry a PNG md5 per step; under a tolerance those are compared through the PNGs themselves, so only the
  // step text (control and landing screen) is compared here.
  const strip = t => TOL < 0 || !Array.isArray(t) ? t : t.map(s => String(s).replace(/ [0-9a-f]{12}$/, ''));
  for (const k of Object.keys(ra).filter(k => !PRE || PRE.some(p => k.startsWith(p)))) {
    const x = ra[k], y = rb[k] || {};
    for (const f of ['net404', 'errors', 'fonts', 'trace']) {
      if (x[f] !== undefined && JSON.stringify(strip(x[f])) !== JSON.stringify(strip(y[f]))) { reportDiff++; console.log(k, f, 'changed:', JSON.stringify(strip(y[f]))?.slice(0, 600)); }
    }
    if (y.brokenImgs && y.brokenImgs.length) { reportDiff++; console.log(k, 'BROKEN IMGS:', y.brokenImgs); }
    if (x.imgs !== undefined && y.imgs !== x.imgs) console.log(k, 'img count', x.imgs, '->', y.imgs);
  }
} catch (e) { console.log('report.json:', e.message); }
console.log(`compared ${files.length}, differ ${diff.length}${TOL >= 0 ? ` (tolerance ${TOL}; ${tolerated} within it)` : ''}, missing ${missing.length}, extra ${extra.length}, report changes ${reportDiff}`);
if (diff.length) console.log('DIFF:\n  ' + diff.join('\n  '));
if (missing.length) console.log('MISSING:', missing.join(' '));
if (extra.length) console.log('EXTRA:', extra.join(' '));
process.exit(diff.length || missing.length || extra.length || reportDiff ? 1 : 0);
