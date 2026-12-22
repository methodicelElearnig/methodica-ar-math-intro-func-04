'use strict';
/* ═══════════════════ BOOT ═══════════════════
   The ONLY file in unit-js/ with top-level side effects, and the LAST script tag on every page —
   after the component's own script.js, so every per-part hook it calls already exists.

   Before the split, each script.js interleaved definitions with side effects and the startup
   order was whatever the file happened to be in. It is now explicit, and the order below is
   load-bearing:

     0. initResumeResetHatch() before everything — it rewrites the URL and raises the reset flag,
        so it must run before anything reads the query or touches the state document.
     1. scaleApp() first, and again on the next frame and after 300ms — the first call can run
        before fonts/layout settle (stem-lomda-patterns gotcha), and #app must have its final size.
     2. (28-feedback-drag.js / initFeedbackDrag and initA11yWiring were removed 2026-10-18: they
        only targeted .s5-inline-feedback, which this unit does not have; every screen already
        carries tabindex="-1" in the markup.)
     3. partBoot() before bootXAPI() — a component's own wiring must be in place before a resume
        can replay onto it.
     3b. hideCrossPartBack() after partBoot() — the PART_FIRST screen's "חזרה" is hidden unless
        DEV_NAV (10-identity.js); the platform owns routing since 2026-09-16.
     4. bootXAPI() last, exactly as every script.js used to end. (Until 2026-09-16 it could
        window.location.replace() to another component — the resume hop, now removed.)

   No DOMContentLoaded wrapper is needed: this file sits immediately before </body>, so the DOM
   is already complete. That is the same position the report-select and a11y code ran from before
   the split. */
(function boot () {
  /* FIRST, before anything reads the query string or touches the state document: the hatch strips
     ?resetState from the URL and raises the reset flag. Every cross-part navigation copies
     window.location.search verbatim, so a ?resetState left in place would re-fire on every hop
     and resume would never work at all. */
  try { initResumeResetHatch(); } catch (e) { console.error('[boot] initResumeResetHatch', e); }

  window.addEventListener('resize', scaleApp);
  scaleApp();
  requestAnimationFrame(scaleApp);
  setTimeout(scaleApp, 300);

  try { initArabicDigits(); }  catch (e) { console.error('[boot] initArabicDigits', e); }   // 18-numeric-input.js
  try { initReportModal(); }   catch (e) { console.error('[boot] initReportModal', e); }
  try { initImgZoomEscape(); } catch (e) { console.error('[boot] initImgZoomEscape', e); }
  initDevBridge();
  try { buildItemResults(); }  catch (e) { console.error('[boot] buildItemResults', e); }   // 22-scoring.js
  initResumeLeaveHandlers();
  try { initResumeFieldSaves(); } catch (e) { console.error('[boot] initResumeFieldSaves', e); }

  /* Optional per-part hook: anything only one component needs (character preloads, keydown
     wiring for cards it alone has, a first resetScreenState). Defined in that script.js. */
  if (typeof partBoot === 'function') {
    try { partBoot(); } catch (e) { console.error('[boot] partBoot', e); }
  }

  try { hideCrossPartBack(); } catch (e) { console.error('[boot] hideCrossPartBack', e); }

  bootXAPI();
})();
