# Unit: methodica-ar-math-intro-func-04 (Arabic twin)

Arabic twin of `methodica-math-intro-func-04` (720 math, goal 21.4, "מבט ביקורתי של ייצוגים" / «نظرة نقدية إلى التمثيلات»).
Same code, behaviour, screens (3-82) and six components as Hebrew. Everything a learner sees is Arabic.

## Source and ported commits

- Built from the Hebrew `6368b2f` (30.11.2026). Ported 22.12.2026: `4af17f1` (gates of 01 and 03, stop in 03), `90695a4`
  (ليث's sentence, screens 59/60), `44765ca` (sender title), `b7ad466` (test round). The Hebrew head was then `85fd10a`.
- Not ported: the three text fixes of `4af17f1` (Hebrew typos the Arabic never had) and Hebrew metadata commits.
- Metadata: supplied 21.12.2026, committed unchanged in `7a1c31c`; what changed since is in `docs-and-tools/METADATA-REVIEW.md`.

## Identity

| What | Value |
|---|---|
| `XAPI_ID_PREFIX` | `https://lomdot.education.gov.il/metodica/720/ar/math/intro-func/04/` |
| `XAPI_UNIT_ID`, slug | `methodica-ar-math-intro-func-04` (+ `-0N` per component) |
| Storage keys | `methodica_ar_math_intro_func_04_…`, `lomda_nav_edges::methodica-ar-math-intro-func-04` |
| Server folder | `720/ar/math/intro-func/04/` |
| Shared library | unchanged: `720active/common/xapi-720-l.js` |
| Kata | drafts **inside the Hebrew unit** `methodica-math-intro-func-04`; a `methodica-ar-…` unit key is a 404 |

## Different from Hebrew on purpose

- Text font Calibri / Carlito / Arial (the user kept it for this unit, 22.12.2026); a few widths and `text-wrap` rules at
  the end of `styles.css`; narration rate 1 (the Arabic recording is already faster).
- `unit-js/18-numeric-input.js`: Arabic digits typed on screen 38 become 0-9.
- The issue form shows Arabic and sends the shared form's Hebrew value, kept as `\u` escapes.
- `XAPI_METADATA_FILE` carries the pages' `?v=`.
- `_test/cdp.mjs`: free port, closes only its own browser.

## Rules

- **Arabic text, Hebrew code.** Hebrew that code needs is written as `\u` escapes. `_test/verify-arabic.mjs` enforces it.
- **Picture of screen 59:** `s59-classroom-ar-opt.jpg` is the Hebrew `s59-classroom-opt.jpg` with every sign, notice and
  board text removed (28.12.2026, Ministry note). When porting from Hebrew, keep the Arabic file.
- **Kata:** `send-metadata.ps1` creates drafts and never writes the unit; `-Publish` throws. Never add Arab sectors. The
  unit's Arabic title is a separate, approved title-only PATCH with the full `{he, ar}`. Key only through `KATA_API_KEY`.
- **Patterns:** `python -I docs-and-tools/patterns-by-rule.py check|write`.
- **Cache:** one `?v=` (now `2026122902ar`) on every tag and on `XAPI_METADATA_FILE`; move all of them together. After the
  first upload, a changed picture, clip or sound gets a new name.
- **Porting a later Hebrew change:** `git -C <he repo> format-patch -1 <sha> --stdout -- . ':!metadata'`, rename the paths,
  `git apply -C1 --reject`, fix rejects by hand and keep the Arabic text.
- The Hebrew sender can undo our work: with `$UnitTitleAr` empty it deletes the Arabic title, and its sectors can remove
  the Arab ones the Ministry adds.
- `methodica-intro-func-04-ar.xlf` is the translation as delivered; it is not kept in step with later text fixes.

## Tests

`_test/README.md`. Run them from a copy of the repo when something else edits it. State: `../../STATUS.md`.
