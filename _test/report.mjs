// Issue reporting ("מצאתם בעיה?") — guide §7.6, in every part (phase 5, 29.11.26).
// The part loads with no ?slxapi; its real metadata/<part>.json is injected as window.METADATA (issue reporting
// needs the metadata, not the LRS). fetch is stubbed: nothing reaches the real Google Form here — one real report
// per part is the manual check before release (§7.6, last paragraph).
// usage: node _test/report.mjs [parts=01,…,06]
import { serve, browser, setCharacter, sleep, consoleErrors, partPrefix, ALL_PARTS } from './cdp.mjs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PARTS = (process.argv[2] || ALL_PARTS.join(',')).split(',');
const PREFIX = partPrefix(ROOT);
let pass = 0; const fails = [];
const ok = (tag, cond, msg, detail) => { if (cond) pass++; else fails.push(`  [${tag}] ${msg}` + (detail !== undefined ? ` -> ${JSON.stringify(detail).slice(0, 300)}` : '')); };

const S = await serve(ROOT), B = await browser();
const host = S.base.replace(/\/sub\/$/, '');
for (const p of PARTS) {
  const slug = PREFIX + p;
  await setCharacter(B, S.base, 'character-1');
  B.evs.length = 0;
  await B.nav(`${S.base}${slug}/index.html`, 3500);
  await B.ev(`(() => { const x = new XMLHttpRequest(); x.open('GET', '../metadata/${slug}.json', false); x.send(); window.METADATA = JSON.parse(x.responseText);
    window.__fetches = []; window.fetch = function (url, init) { window.__fetches.push({ url: String(url), init }); return Promise.resolve({ ok: true }); }; return true; })()`);

  const st = await B.ev(`(() => {
    const ids = ['report-modal', 'report-thanks-modal', 'report-confirm-modal'];
    return { exist: ids.map(i => !!document.getElementById(i)), hidden: ids.map(i => document.getElementById(i)?.hidden === true),
      inApp: ids.map(i => !!document.getElementById(i)?.closest('#app')), inScreen: ids.filter(i => document.querySelector('.screen #' + i)).length,
      options: document.querySelectorAll('#report-modal .report-select-option').length, flags: document.querySelectorAll('.flag-btn').length };
  })()`);
  ok(p, st.exist.every(Boolean), 'three dialogs exist', st.exist);
  ok(p, st.hidden.every(Boolean), 'each starts hidden', st.hidden);
  ok(p, st.inApp.every(Boolean) && st.inScreen === 0, 'all inside #app, none inside a .screen', st);
  ok(p, st.options === 3, 'exactly 3 problem types', st.options);
  ok(p, st.flags >= 1, 'at least one flag button', st.flags);

  /* every flag button opens the form — clicking its INNER element, so delegation is what is proved */
  const flags = await B.ev(`(() => { const out = []; document.querySelectorAll('.flag-btn').forEach((b, i) => {
      forceCloseReportModal();
      const inner = b.querySelector('*') || b; inner.click();
      out.push(document.getElementById('report-modal').hidden === false); });
    forceCloseReportModal(); return out; })()`);
  ok(p, flags.every(Boolean), `all ${flags.length} flag buttons open the form`, flags.indexOf(false));

  /* the submit gate, the select */
  const gate = await B.ev(`(() => { openReportModal(); const btn = document.querySelector('.report-submit-btn'); const r = { empty: btn.disabled };
      document.querySelector('#report-modal .report-select-option[data-value="unclear"]').click();
      r.typeOnly = btn.disabled; r.hidden = document.getElementById('report-type').value;
      r.label = document.querySelector('#report-modal .report-select-btn').textContent.replace(/\\s+/g, ' ').trim();
      const ta = document.getElementById('report-text'); ta.value = 'בדיקה  אוטומטית — טקסט חופשי'; ta.dispatchEvent(new Event('input', { bubbles: true }));
      r.both = btn.disabled; return r; })()`);
  ok(p, gate.empty === true, 'submit disabled with nothing filled');
  ok(p, gate.typeOnly === true, 'submit still disabled with only the type');
  ok(p, gate.both === false, 'submit enabled once type and text are filled');
  ok(p, gate.hidden === 'unclear' && /هناك شيء لا أفهمه/.test(gate.label) && !/[\u0590-\u05ff]/.test(gate.label), 'an option writes the hidden input and the visible Arabic label', gate);

  /* abandonment confirm */
  const conf = await B.ev(`(() => { tryCloseReportModal(); const r = { confirm: !document.getElementById('report-confirm-modal').hidden,
      form: !document.getElementById('report-modal').hidden, thanks: !document.getElementById('report-thanks-modal').hidden };
      backToReportForm(); r.back = !document.getElementById('report-modal').hidden && document.getElementById('report-confirm-modal').hidden; return r; })()`);
  ok(p, conf.confirm && !conf.form && !conf.thanks, 'closing with unsent input shows the confirm only', conf);
  ok(p, conf.back, 'backToReportForm returns to the form', conf);

  /* the real send (stubbed fetch), from a mapped screen */
  const n = await B.ev(`Number(Object.keys(SCREEN_TO_SUBCONTENT).find(k => SCREEN_TO_SUBCONTENT[k][1] === 2) || Object.keys(SCREEN_TO_SUBCONTENT)[0])`);
  const item = await B.ev(`SCREEN_TO_SUBCONTENT[${n}]`);
  await B.ev(`goTo(${n})`); await sleep(200);
  B.evs.length = 0;
  const sent = await B.ev(`(() => { submitReport(); const f = window.__fetches; const b = f[0] && f[0].init.body;
      return { n: f.length, url: f[0] && f[0].url, mode: f[0] && f[0].init.mode, isUSP: b instanceof URLSearchParams, fields: b ? Object.fromEntries(b) : null,
        thanks: !document.getElementById('report-thanks-modal').hidden }; })()`);
  ok(p, sent.n === 1, 'exactly one fetch', sent.n);
  ok(p, /^https:\/\/docs\.google\.com\/forms\/d\/e\/[\w-]+\/formResponse$/.test(sent.url || ''), 'the form endpoint', sent.url);
  ok(p, sent.mode === 'no-cors' && sent.isUSP, 'no-cors, URLSearchParams body', sent);
  const F = sent.fields || {};
  ok(p, F['entry.1933069481'] === 'methodica-ar-math-intro-func-04', 'unit slug', F['entry.1933069481']);
  ok(p, F['entry.2070680092'] === slug.replace(PREFIX, 'methodica-ar-math-intro-func-04-'), 'component slug', F['entry.2070680092']);
  ok(p, F['entry.1555704258'] === `methodica-ar-math-intro-func-04-${p}-${item[0]}` && F['entry.1671046914'] === String(item[1]), `item and page of screen ${n}`, [F['entry.1555704258'], F['entry.1671046914']]);
  ok(p, Object.values(F).includes('משהו לא ברור לי') && !Object.values(F).includes('unclear'), 'the Hebrew problem type, not the key');
  ok(p, Object.values(F).includes('בדיקה  אוטומטית — טקסט חופשי'), 'the free text verbatim');
  ok(p, /^\d{4}$/.test(String(F['entry.301404029_year'])), 'a four-digit year', F['entry.301404029_year']);
  ok(p, sent.thanks, 'the thank-you shows');
  const errs = consoleErrors(B, host);
  ok(p, errs.length === 0, 'no console error on send', errs);

  /* a rejecting fetch still thanks the learner */
  const rej = await B.ev(`(async () => { closeReportThanks(); window.fetch = () => Promise.reject(new Error('offline')); openReportModal();
      document.querySelector('#report-modal .report-select-option[data-value="technical"]').click();
      const ta = document.getElementById('report-text'); ta.value = 'x'; ta.dispatchEvent(new Event('input', { bubbles: true }));
      submitReport(); await new Promise(r => setTimeout(r, 100)); return !document.getElementById('report-thanks-modal').hidden; })()`);
  ok(p, rej === true, 'a failed send still shows the thank-you');
  console.log(p, 'flags', flags.length);
}
B.close(); S.close();
console.log(`\nreport: ${pass} passed, ${fails.length} failed`);
if (fails.length) { console.log(fails.join('\n')); process.exitCode = 1; }
