#!/usr/bin/env node
/* =====================================================================
   methodica-ar-math-intro-func-04 — asset contract (guide §15.2 / §15.4 step 6).
   Static, no dependencies:   node _test/verify-assets.js [repoRoot]
   Exit code 1 on any failure. Every group was negative-tested by planting a fault (see README.md).

   1. every local src / href in every component's index.html resolves, CASE-EXACT
      (fs.existsSync is case-insensitive on Windows; the CDN is not)
   2. every CSS url() resolves from the STYLESHEET's own folder
   3. every '../unit-assets/…' string in unit-js and in each script.js resolves from a component page
   4. ?v= on every script / stylesheet tag, and one value across all components
   5. every file under unit-assets/ is named by something that can load it (no dead files)
   6. no component folder ships media of its own (one copy, in unit-assets/), and no two
      shipped media files are byte-identical
   8. every shipped path is lowercase: the MOE CDN lowercases the request path and the bucket
      keeps lowercase copies only (found on the first upload, 29.11.26: Assistant-*.ttf served 0 bytes)
   7. the 1b font contract: the variable subsets and the static "ƒ" faces share each weight
      band (a static face alone in a band hides every other glyph — see unit-css/styles.css)
   ===================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const UNIT = 'methodica-ar-math-intro-func-04';
const PARTS = [1, 2, 3, 4, 5, 6].map(n => `${UNIT}-0${n}`);

let fails = 0, checks = 0;
function ok(cond, msg) { checks++; if (!cond) { fails++; console.log('  FAIL ' + msg); } }
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const blankComments = s => s.replace(/\/\*[\s\S]*?\*\//g, c => c.replace(/[^\n]/g, ' '))
                            .replace(/<!--[\s\S]*?-->/g, c => c.replace(/[^\n]/g, ' '));

/* Case-exact existence: every segment must appear in its folder's listing. */
function resolveExact(rel) {
  const segs = path.posix.normalize(rel).split('/');
  if (segs[0] === '..') return false;
  let cur = ROOT;
  for (const s of segs) {
    if (!fs.existsSync(cur) || !fs.statSync(cur).isDirectory() || !fs.readdirSync(cur).includes(s)) return false;
    cur = path.join(cur, s);
  }
  return fs.statSync(cur).isFile();
}
const local = u => u && !/^(https?:|data:|blob:|mailto:|#|javascript:)/i.test(u) && !/\$\{/.test(u);
const clean = u => decodeURIComponent(u.split(/[?#]/)[0]);
const named = new Set();   // every unit-assets file something names

console.log('1. markup src / href');
for (const p of PARTS) {
  for (const f of ['index.html']) {
    const src = blankComments(read(`${p}/${f}`));
    for (const m of src.matchAll(/(?<![\w-])(?:src|href|data-src|poster)="([^"]+)"/g)) {
      if (!local(m[1])) continue;
      const r = path.posix.join(p, clean(m[1]));
      ok(resolveExact(r), `${p}/${f}: ${m[1]} does not resolve (case-exact)`);
      named.add(r);
    }
  }
}

console.log('2. CSS url()');
for (const css of fs.readdirSync(path.join(ROOT, 'unit-css')).filter(f => f.endsWith('.css'))) {
  const src = blankComments(read(`unit-css/${css}`));
  for (const m of src.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)) {
    if (!local(m[1])) continue;
    const r = path.posix.join('unit-css', clean(m[1]));
    ok(resolveExact(r), `unit-css/${css}: url(${m[1]}) does not resolve from the stylesheet's folder`);
    named.add(r);
  }
}

console.log('3. asset strings in scripts');
const scripts = fs.readdirSync(path.join(ROOT, 'unit-js')).filter(f => f.endsWith('.js')).map(f => `unit-js/${f}`)
  .concat(PARTS.map(p => `${p}/script.js`));
for (const s of scripts) {
  const src = blankComments(read(s)).replace(/^\s*\/\/.*$/gm, '');
  for (const m of src.matchAll(/['"`](\.\.\/unit-assets\/[^'"`]+)['"`]/g)) {
    const r = path.posix.join(PARTS[0], clean(m[1]));     // a page is one folder below the root
    ok(resolveExact(r), `${s}: ${m[1]} does not resolve from a component page`);
    named.add(r);
  }
}

console.log('4. ?v= on every code tag, one value');
const versions = new Set();
for (const p of PARTS) {
  const src = blankComments(read(`${p}/index.html`));
  for (const m of src.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)="([^"]+\.(?:js|css)(?:\?[^"]*)?)"/g)) {
    if (!local(m[1])) continue;
    const v = (m[1].match(/[?&]v=([^&]+)/) || [])[1];
    ok(!!v, `${p}/index.html: ${m[1]} carries no ?v=`);
    if (v) versions.add(v);
  }
}
ok(versions.size === 1, `?v= differs across tags/components: ${[...versions].join(', ')}`);

console.log('5. no dead files under unit-assets/');
const assets = [];
(function walk(d) { for (const e of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }))
  e.isDirectory() ? walk(`${d}/${e.name}`) : assets.push(`${d}/${e.name}`); })('unit-assets');
for (const a of assets) ok(named.has(a), `${a} is shipped but nothing names it`);

console.log('6. media live once, in unit-assets/');
const MEDIA = /\.(png|jpe?g|webp|gif|svg|mp4|webm|mp3|wav|ttf|woff2?)$/i;
for (const p of PARTS) {
  const own = [];
  (function walk(d) { for (const e of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }))
    e.isDirectory() ? walk(`${d}/${e.name}`) : own.push(`${d}/${e.name}`); })(p);
  for (const f of own) ok(!MEDIA.test(f), `${f}: media inside a component (belongs in unit-assets/)`);
}
const byHash = {};
for (const a of assets.filter(a => MEDIA.test(a))) {
  const h = crypto.createHash('md5').update(fs.readFileSync(path.join(ROOT, a))).digest('hex');
  (byHash[h] = byHash[h] || []).push(a);
}
for (const g of Object.values(byHash)) ok(g.length === 1, `byte-identical media: ${g.join(' = ')}`);

console.log('7. font bands');
{
  const css = blankComments(read('unit-css/styles.css'));
  const faces = [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map(m => m[1])
    .filter(b => /font-family:\s*['"]?Assistant/.test(b))
    .map(b => ({ w: ((b.match(/font-weight:\s*([^;]+);/) || [])[1] || 'normal').trim(),
                 src: (b.match(/url\(['"]?([^'")]+)/) || [])[1] || '' }));
  const bands = {};
  for (const f of faces) (bands[f.w] = bands[f.w] || []).push(path.posix.basename(f.src));
  ok(Object.keys(bands).length > 0, 'no Assistant @font-face');
  for (const [w, srcs] of Object.entries(bands)) {
    ok(srcs.includes('assistant-var-hebrew.woff2') && srcs.includes('assistant-var-latin.woff2'),
      `weight band ${w} has no variable subsets (${srcs.join(', ')}): its text would fall back to the system font`);
  }
}

/* 8. Every shipped path is lowercase. The MOE CDN lowercases the request path and the bucket keeps
   lowercase objects only: on the first upload (29.11.26) the three Assistant-*.ttf were served as
   200 with 0 bytes. Guide §4.5. */
console.log('8. lowercase paths');
for (const p of [...PARTS, 'unit-js', 'unit-css', 'metadata']) {
  ok(p === p.toLowerCase(), `${p}: a capital letter in a folder name`);
  for (const e of fs.readdirSync(path.join(ROOT, p))) ok(e === e.toLowerCase(), `${p}/${e}: a capital letter in a shipped path`);
}
for (const a of assets) ok(a === a.toLowerCase(), `${a}: a capital letter in a shipped path`);

console.log(`\n${checks} checks, ${fails} failed`);
process.exit(fails ? 1 : 0);
