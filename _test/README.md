# _test — checks for methodica-ar-math-intro-func-04 (never shipped)

Counts below dated 29.11.26 are the Hebrew unit's.

Node ≥ 22, no npm dependencies. The browser scripts drive headless Microsoft Edge at
`C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe` over the DevTools protocol and serve the tree under
`/sub/` (a stand-in for a CDN folder). They were ported from `methodica-math-intro-func-02/_test` (29.11.26).

| Script | What it checks | Run |
|---|---|---|
| `verify-assets.js` | The asset contract: every local `src`/`href` resolves case-exact; every CSS `url()` from its stylesheet's folder; every `../unit-assets/…` string in the scripts; `?v=` on every code tag, one value; no dead file under `unit-assets/`; no media inside a component and no byte-identical media; the Assistant weight bands (each band has both variable subsets, see `unit-css/styles.css`). | `node _test/verify-assets.js [root]` |
| `shoot.mjs` | Every screen of every part (the unit-wide `data-screen` numbers), once per companion character, with animations and media frozen. Records 404s, console errors, loaded font faces, broken images and videos. Works on a tree from before the 1a rename too (`partPrefix`). | `node _test/shoot.mjs <root> <out> [parts] [characters]` |
| `cmp.mjs` | Compares two `shoot.mjs` runs: PNGs byte for byte, or with `--tol=N` per channel; plus the reports. | `node _test/cmp.mjs <base> <new> [prefixes] [--tol=30]` |
| `write-guard.mjs` | The boot and resume hardening (BOOT-AND-RESUME-HARDENING-2026-11-03.md §2.6 a–p, s, t): no write before the restore, a failed read closes every write, the leave save through `saveState720OnLeave` (and the `-k` fallback), the cover net, the preloads, lazy media. Passes on the repo; must FAIL with an older tree as `baseDir` (53 failures on `main` before phase 3). | `node _test/write-guard.mjs [baseDir]` |
| `xapi-720-k.js`, `xapi-720-l.js` | Local stand-ins for the CDN library (state and statement log in sessionStorage), loaded only on localhost with `?xapiLib=../_test/xapi-720-l.js`. From func-02, keys retargeted. | — |
| `statement-flow.mjs` | Every part played end to end on the `-l` stub, once all right and once all wrong (a different wrong pick per attempt; the hint opened where offered). Right: one `answered.last` per catalogue question, success true, response **equal to Kata's `correctXapiResponsesPattern`**; every item opens and completes once (part 01: each branch on its return to the hub); the component completes once, success true, scaled 1. Wrong: every response is made of catalogue strings; one `requested` per hinted question; the component result is what `XAPI_PART_GATE` gives. Both: the guided exercise reports nothing; no console error. 583 checks (29.11.26). | `node _test/statement-flow.mjs [parts] [--verbose]` |
| `report.mjs` | Issue reporting, guide §7.6, every part: the three dialogs hidden, inside `#app`, outside every `.screen`; 3 problem types; every flag button opens the form (clicking its inner element: delegation); the submit gate; the select writes value and label; the abandonment confirm and back; the send (stubbed `fetch`: one call, the form endpoint, `no-cors`, `URLSearchParams`, unit / component / item slugs, the Hebrew label, the text verbatim, a 4-digit year); a failed send still thanks. 144 checks. | `node _test/report.mjs [parts]` |
| `resume.mjs` | The resume oracle (guide §8): every question screen, answered right and answered wrong to its last attempt; after a reload the page lands on it, the template state is equal, nothing is re-sent, and the screen looks like the in-session re-entry (≤ 60 px off by > 4). | `node _test/resume.mjs [parts] [--shots]` |
| `resume-extra.mjs` | Resume beyond one question: the character, the documents hub's progress, a question mid-retry, an ended part (button stays disabled, no second component `completed`). 16 checks. | `node _test/resume-extra.mjs` |
| `stop.mjs` | The 03 stop (21.12.26): below 2 of the 3 required items the learner's forward move off screen 49 ends the component there (success false, score ÷ 3), 50–54 are not shown, the button stays disabled after a reload; at 2 or 3 of 3 the part goes on and the extras are not scored; the stop fails open. 35 checks; 11 failures on `main`. | `node _test/stop.mjs` |
| `verify-arabic.mjs` | Arabic twin only: Arabic ids and slugs; no Hebrew in shipped code outside comments, in the metadata outside `informationToBot`, or on any booted screen (attributes and the issue form's select included); Arabic digits on screen 38; direction marks stripped; the three Arabic layout fixes hold (65, 72, 75). 245 checks. Seven planted faults, one per copy, each fail (22.12.26). | `node _test/verify-arabic.mjs` |
| `cdp.mjs` | The shared server and browser driver. | — |

## Negative tests (29.11.26)

`verify-assets.js` was run on a copy of the tree with one fault planted per group; each run failed:

| Planted fault | Result |
|---|---|
| `S28-characters-opt.jpg` (wrong case) in 01's markup | 2 FAIL (does not resolve; the real file becomes dead) |
| `assistant-bold.ttf` in a CSS `url()` | 2 FAIL |
| `s73-arena.png` in `70-screens.js` | 2 FAIL |
| one `?v=` changed in part 03 | 1 FAIL |
| an extra unreferenced SVG | 1 FAIL |
| a byte-identical copy of a JPG | 2 FAIL |
| an SVG inside `-02/assets/` | 1 FAIL |
| the SemiBold "ƒ" face moved to weight `600` (a band with no variable subsets) | 1 FAIL |

## The phase-1 gate (29.11.26)

`shoot.mjs` on `main` (a detached worktree) and on `vadimr/phase1-optimize`, then `cmp.mjs --tol=30`:
all 144 screenshots (72 screens × 2 characters) show 0 404s, 0 console errors and 0 broken images or videos on both
sides. Every screen differs by a few hundred to ~4,600 anti-aliasing pixels: text is drawn by the variable font
instead of the static TTFs, and the stills are JPEG instead of PNG. The pairs were checked by eye; layout, line
breaks and "ƒ" are unchanged.
