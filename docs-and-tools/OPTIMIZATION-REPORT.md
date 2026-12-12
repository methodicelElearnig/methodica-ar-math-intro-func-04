# Phase 1 — optimization and rename (29.11.26)

This is phase 1 of the reporting and resume plan. It comes before reporting because reporting pins the file paths
(`Documentation/reporting-and-resume/ADDING-REPORTING-AND-RESUME.md` §15). Method and donor:
`methodica-math-intro-func-02/docs-and-tools/OPTIMIZATION-REPORT.md`.

Base: `main` at `52038cf`. Branch `vadimr/phase1-optimize`, one commit per class of file.

## Size

`git ls-tree -r -l` totals, MiB.

| | `main` | after |
|---|---:|---:|
| images (`unit-assets/img`) | 21.40 | 5.19 |
| video (`unit-assets/video`) | 37.15 | 3.20 |
| fonts | 0.33 | 0.17 |
| sounds | 0.96 | 0.96 |
| code (`unit-js`, `unit-css`, the six parts) | 1.01 | 1.01 |
| **whole repo** | **60.85** | **10.53** |

## The steps

| Step | What changed |
|---|---|
| 1a rename | The parts are `methodica-math-intro-func-04-0N` (were `methodica-intro-func-04-0N`), as the repo and the sibling units. Every slug, `UI_CHARACTER_KEY`, `NAV_EDGE_KEY` and comment follows. Neither key existed in Kata (both 404 on 29.11.26), so no catalogue entry was orphaned. The metadata ids move in phase 2. The root `index.html` (repo only, never shipped) names `…-01/index.html`, not the folder. |
| 1b fonts | 7 static Assistant TTFs → the variable font of func-01/02 (`assistant-var-hebrew/latin.woff2`, MD5 `0b80c383` / `684ac5f2`). Regular, SemiBold and Bold stay for "ƒ" (U+0192) only. See *The font trap* below. |
| 1c images | 11 opaque PNGs → JPEG (approved by the unit owner 30.11.26, an exception to hardening §2.4) (q≈82, own size; none is drawn above half its pixels). `s4-ticket` → 1086 px wide (2× its 543 px box), PNG. `character-2-placeholder` keeps its alpha, oxipng only. New names `-opt`; the seven JPGs already in the unit are untouched. |
| 1d video | 12 clips → x264 CRF 23, ≤ 482 kbps, no audio track (all play muted), faststart, same frame size (the character clips are drawn at 365 × 353, so 768 px is already ~2×; the two selection clips keep their size because screen 3's crop is in % of their frames). SSIM 0.974–0.983. New names `-opt`, without spaces. |
| 1e dead files | `icon-pocket-table.svg` deleted, the only unreferenced file. No preload list names a missing file. |
| 1f `?v=` | One version, `2026112901`, on all 14 script/stylesheet tags of every part (were 1, 2, 28, 49). `.gitattributes` from func-02 (LF working tree, media binary). |
| gate | `_test/verify-assets.js` (363 checks, negative-tested) and the `shoot` / `cmp` browser gate. See `_test/README.md`. |

## The font trap (found by the gate, fixed before merge)

The first 1b commit declared the variable subsets at `font-weight: 200 800` and the three "ƒ" faces at 400, 600
and 700. In Chrome/Edge the **weight is matched before the unicode-range**: for a 400 request the static 400 face
is an exact match and wins on its own, so every Hebrew and Latin glyph fell back to the system font (parts 02–06
loaded no Assistant face at all). Fix: the weight axis is cut into three bands (`200 500`, `501 650`, `651 800`).
In each band the two variable subsets and one static "ƒ" face share the same descriptor, so they form one
composite font. `verify-assets.js` group 7 guards it. func-02 does not have the problem: its static faces live
only inside an applet iframe.

## Not changed

- The two narration MP3s (0.96 MiB) are untouched.
- `<audio preload="auto">` on screens 6 and 27 and the selection clips' inline `src`: boot-media changes belong to
  the boot hardening of phase 3 (`BOOT-AND-RESUME-HARDENING-2026-11-03.md`).
