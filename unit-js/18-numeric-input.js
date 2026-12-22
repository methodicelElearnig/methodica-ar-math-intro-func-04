'use strict';
/* ═══════════════════ unit-js/18-numeric-input.js — Arabic twin only ═══════════════════
   Arabic digits in the number field (22.12.26, as methodica-ar-math-intro-func-01).

   On an Arabic keyboard a learner types Arabic-Indic digits (U+0660-0669; Persian U+06F0-06F9). saqType()
   (70-screens.js) keeps 0-9 only, so those digits were deleted as they were typed: component 02, screen 38.
   Each digit is mapped to 0-9 in the CAPTURE phase on document, ahead of the field's inline oninput, so the
   check, the report and the resume document all see ASCII. The Hebrew unit has no such file.

   DEFINITION-ONLY: 90-boot.js calls initArabicDigits(). */
function toAsciiDigits(v) {
  return String(v)
    .replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
    .replace(/[\u06f0-\u06f9]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); });
}

function initArabicDigits() {
  document.addEventListener('input', function (ev) {
    var el = ev.target;
    if (!el || el.tagName !== 'INPUT' || !el.classList || !el.classList.contains('saq-input')) return;
    var raw = el.value, ascii = toAsciiDigits(raw);
    if (ascii === raw) return;
    var keep = el.selectionStart;
    el.value = ascii;
    try { if (keep != null) el.setSelectionRange(keep, keep); } catch (e) { /* not selectable */ }
  }, true);
}
