# Reporting and resume — methodica-math-intro-func-04

> Written for the Hebrew unit; the Arabic twin behaves the same. Its own ids, folders and state are in `../CLAUDE.md`.

Method: `Documentation/reporting-and-resume/ADDING-REPORTING-AND-RESUME.md` (the guide) and
`BOOT-AND-RESUME-HARDENING-2026-11-03.md`. Donor: **methodica-math-intro-func-02** (finished 17.11.26), with
`methodica-math-ratio-01` for the `70-screens.js` layout this unit shares.

| Phase | State |
|---|---|
| 1: optimization and rename | **Done, 29.11.26** (PR #1) — `OPTIMIZATION-REPORT.md` |
| 2: metadata, catalogue map, Kata draft | **Done, 29.11.26** (PRs #2, #3) — `CATALOGUE-MAP.md`; the unit is in Kata as **draft** |
| 3: shared layer refresh | **Done, 29.11.26** (PR #4) — below |
| 4: xAPI reporting (maps, answer calls, component results) | **Done, 29.11.26** — below; reporting is **ON** |
| 5: issue reporting | **Done, 29.11.26** — below; one real report per part is the manual check before release |
| 6: resume (painters per screen type, acceptance checklist) | **Done, 29.11.26** — below |
| 8: package and CDN | **Done, 29.11.26** (PRs #7, #8) — live at `https://lomdot.education.gov.il/metodica/720/math/intro-func/04/`; record in `deployments/2026-11-29b/DEPLOY.md` |
| 9: live Kata round | **Done, 29.11.26** — below; 12/12 rounds PASS, 44/44 responses equal Kata's patterns |
| Kata publish | **Done, 30.11.26** on the unit owner's word: all six components **published** (one-way); Kata's read-back still equals `metadata/` |

## Phase 3 — what changed (29.11.26)

The unit's `unit-js/` was an October copy of methodica-math-probability-20's layer: the same design as func-02's
(one document per component, the `completed` ledger, the two-phase loader), but from before the November fixes.
func-02's files assume screens numbered from 0 and its own PartNav core, so they were **not** copied whole; the
fixes were ported into this unit's files, function by function, and the unit keeps its own painters
(`70-screens.js`: `capturePartPayload` / `applyResumeVars` / `applyResumeDom` / `restoreScreenUI`, per template).

| File | Change |
|---|---|
| `20-xapi.js` | **Replaced by func-02's** (a superset): the response layer built from the metadata (§6.3c: `xapiResponse`, `xapiChoiceAnswer`, per-type formatters), Back never closes an item (§6.2, B-2), the library-drop guard on an item's `completed` (B-1), `restoreEndedButton` (D-8), the `played`/`paused` state machine. Kept from this unit: the tooltip selectors in `xapiAnswerText`. Not ported: `xapiEndPart` (PartNav). |
| `22-scoring.js` | **New, func-02's**: item and component results from `XAPI_Q_RESULTS` and the metadata (`partResult`, `partGateResult` hook, `XAPI_ITEM_ALL_CORRECT`, `reportQ`). Also holds the screen-keyed glue (`xapiKeyFor` / `reportAnswer` / `reportHint`) that was byte-identical in the six `script.js`. |
| `40-resume.js` | Hardening A1–A4 (the drain persists the document as read; `markSent` persists only after the restore; a failed read closes every write), the leave save through `saveState720OnLeave` (§2.10), field edits are save triggers, `flushAfterCommit` (D-13), one verdict key per component (`partResultKey`, `RESULT_KEYS`). Kept: the dev-only cross-part navigation. |
| `50-loader.js` | Library **`xapi-720-l.js`**, regex `[ghijkl]`. Hardening B1–B5; "the first screen" is `PART_FIRST` (screens are numbered unit-wide here, not from 0). |
| `90-boot.js` | `buildItemResults()`, `initResumeFieldSaves()`. |
| `70-screens.js` | `reportPartEnd()`: the component `completed` once per page load, the verdict in the document (D-12), the flush; `leaveToPart` / `finishUnit` call it. `restoreScreenUI` re-applies the ended button. |
| six `script.js` | Configuration only: the shared functions above are gone from them. `XAPI_METADATA_FILE` stays commented: **reporting is still OFF** until phase 4 fills the maps. |
| six `index.html` | Preload of the wrapper and `xapi-720-l.js` + preconnect to Kata (C2); the cover net raises `__resumeInFlight` itself on `?registration` (C1); `loading="lazy"` on every image off the landing screen (C3; the media are mounted on screen entry anyway); part 01's two narration MP3s `preload="none"` (~1 MB less at boot; they play on entry); `22-scoring.js` tag; `?v=2026112902`. |

## Checks

| | Result |
|---|---|
| `_test/write-guard.mjs` (hardening §2.6 a–p, s, t; ported from func-02) | **115/115** on this branch; **53 failures on `main`** (b–j, k, l, s and the markup) — it sees the bugs |
| `_test/verify-assets.js` | 375/375 |
| `_test/verify-metadata.js` | 753/753 (R6 pending until phase 4) |
| `shoot` + `cmp` main vs branch | 144/144 screens equal within tolerance 30; 0 404s, 0 console errors |
| Narration on screens 6 and 27 with `preload="none"` | plays (t ≈ 2.6 s after 2.5 s) |

## Phase 4 — xAPI reporting (29.11.26)

**Each part's `script.js`** (generated from `CATALOGUE-MAP.md`, checked by `verify-metadata.js` R6):
`XAPI_METADATA_FILE` (reporting on), `SCREEN_TO_SUBCONTENT` (every built screen), `XAPI_EVAL_ITEMS`,
`XAPI_ITEM_ALL_CORRECT` (an item that is one progress question on screen), `XAPI_PASS_SCALED` (05, 06),
`XAPI_PART_GATE`, and `XAPI_SCREEN_Q` — per question screen, how the template's state becomes the catalogue's
answers. Part 01 also declares `XAPI_FORWARD_EDGES` (the hub).

**How an answer is reported.** The five templates' Checks (`saqCheck`, `scqCheck`, `mcqCheck`, `ddcCheck`) call
`xapiReportScreen(sid, ok, isLast, state)` (`22-scoring.js`) with their own state — picks, the selected id(s),
the drop placement — never a label. The screen's spec turns it into one structured answer per catalogue
question (`{choices}`, `{pairs}`, `{steps}`, `{value}`), and `20-xapi.js` builds `result.response` from the
metadata (§6.3c). A screen that asks three questions (02 s38, 04 s57) reports three verdicts, each from its own
rows. Every string in a spec is the catalogue's: wrong answers report catalogue strings too, and an on-screen
label that drifts (a `<br>`, a missing space) cannot reach Kata. True/false rows send `true` / `false` (§6.3b).
The solved exercise (01 item 011, screens 28–33) reports nothing (§6.3c rule 8). A hint opened on a screen sends
one `requested` for the screen's question (the spec's `hint`, else its first).

**What each component reports** (unit owner, 29.11.26 — the screens' own promises, 60 % where there is none):

| Part | `success` | `score.scaled` |
|---|---|---|
| 01 | ≥ 6 of 10 questions (nothing promised: 60 %; MOE Monday 13752742635, 21.12.26 — was always `true`) | right ÷ 10 questions |
| 02 | ≥ 4 of 5 progress items (screen 37: "צריך לענות נכון על 4 שאלות לפחות") | items right ÷ 5 |
| 03 | ≥ 2 of the 3 required items 001–003 (screen 45: "ענו נכון על 2 שאלות ומעלה"; MOE Monday 13819214880, 21.12.26 — was 3 of 5). Below it the component ends on screen 49 (`XAPI_STOP`): 50–54 not shown | required items right ÷ 3 (004–005 reported, not scored) |
| 04 | ≥ 3 of 4 progress items (60 %) | items right ÷ 4 |
| 05 | ≥ 4 of 5 sections (screen 65: "עליכם להצליח ב-4 לפחות") | sections right ÷ 5 |
| 06 | ≥ 3 of 4 sections (screen 75: "עליכם להצליח ב-3 לפחות") | sections right ÷ 4 |

A progress item with several parts is right only if every part is (`XAPI_ITEM_ALL_CORRECT`, as its dot); an
unanswered question counts as wrong. The component `completed` goes out once, on the last screen's forward
move (`reportPartEnd`), on every outcome.

**The documents hub (01 screen 8).** All three documents are required and the learner only picks the order, so
it is not a learning-path choice: no `selected`. Returning from a branch's closing screen (12 / 16 / 21) to 8 is
a FORWARD move (`XAPI_FORWARD_EDGES`), so the branch's item completes there; item 004 re-opens on each visit
(`initialized` on re-entry, v2.4) and completes once.

### Checks (phase 4)

| | Result |
|---|---|
| `_test/statement-flow.mjs` (new): all six parts, all right and all wrong | **583/583** — every right answer's response equals Kata's pattern; items open/close once; component results per the table |
| `_test/verify-metadata.js` with R6 (the configs against the catalogue) | 1107/1107; R6 negative-tested |
| `_test/write-guard.mjs` | 115/115 |
| `_test/verify-assets.js` | 375/375 |
| Screenshots `main` vs branch | 144/144 equal within tolerance (reporting off without `?slxapi`, as before) |

## Phase 5 — issue reporting (29.11.26)

`25-report.js` is func-02's (code-identical) and posts to the shared 720 Google Form. The one change: the three
dialogs were children of `<body>`; they now sit **inside `#app`, outside every `.screen`** (guide §7.1), so the
overlay and its box scale with the canvas (at a 1600 px window the box was 520 px on a 1.25× canvas; now 650).
`_test/report.mjs` runs every §7.6 check in all six parts: **144/144**. Left to the manual check before release
(§7.6): one real report from each part, seen arriving in the shared sheet with the right slugs.

## Phase 6 — resume (29.11.26)

The unit's own resume model stays (one state document per component, v6): `capturePartPayload` saves
`XAPI_Q_RESULTS`, the template registries' state (`RESUME_PLAIN_VARS`: `scqState`, `saqState`, `mcqState`,
`s8Done`, …), the drop placements and the inputs; `applyExecutionState` (30-nav.js) restores them and
`restoreScreenUI` paints per template on every navigation. The hardening of phase 3 guards the writes.

| Check | Result |
|---|---|
| `_test/resume.mjs` — every question screen (40), answered right and answered wrong to its last attempt: lands on the screen after a reload, the template state is equal, nothing is re-sent, the screen looks like the in-session re-entry | **400/400** (all six parts) |
| `_test/resume-extra.mjs` — the character, the hub's progress, a question mid-retry, an ended part (button stays disabled, no second component `completed`) | **16/16** |
| `_test/write-guard.mjs` (hardening a–p, s, t) | 115/115 |

### Acceptance checklist (BOOT-AND-RESUME-HARDENING §5)

- [x] Hardening harness passes, and fails on the previous code (53 failures on `main` before phase 3)
- [x] Two preload links (exact loader URL, no `crossorigin`) and the Kata preconnect in every part
- [x] The inline net raises `__resumeInFlight` on `registration=`; one net script; the 11000 ceiling kept
- [x] No image off the landing screen without `loading="lazy"`
- [x] No hidden `<video autoplay>` with an inline `src` (the character clips are mounted on screen entry)
- [x] Landing-screen media ≤ ~1 MB; images ≤ 2× their box; clips ≤ 500 kbps, no audio (phase 1)
- [x] One `?v=` across all parts, bumped for every changed file
- [x] Package verified (`deployments/2026-11-29b`), DEPLOY.md with the upload record; bucket 75/75 by MD5, CDN 75/75 by size
- [x] Live: library requested before any image, 0 lazy images fetched; save → relaunch restores (12 rounds, 2 reloads
      each, nothing re-sent)
- [x] One Slow 4G launch with the cache disabled: the cover held 7.5 s and dropped on the restored screen

## Phase 8 — package and CDN (29.11.26)

- The CDN folder held a **foreign build** (342 objects, 228.6 MiB, Sept 2026, "אחוזים 01") under this unit's folder
  names; deleted on the unit owner's word, sibling folders untouched.
- **The MOE CDN serves lowercase paths only**: it lowercases the request, and the bucket keeps lowercase copies. The
  first upload's `Assistant-*.ttf` were served as 0 bytes. Fixed in the repo (`assistant-*.ttf`, PR #8) and guarded by
  `verify-assets.js` group 8. Worth a line in the Documentation guide (§4.5 / §11.5) — not changed here.
- Live: bucket = the package (75 objects, MD5), CDN 75/75 by byte size, every component loads from the CDN with no
  console error.

## Phase 9 — the live Kata round (29.11.26)

Round scripts `_test/kata-rounds/if04-<part>-<C|W>.txt` (generated by `make-rounds.mjs` from the statement-flow
driver and each part's `XAPI_SCREEN_Q`), played with `Tools/kata-rounds/live-round.mjs` on the deployed draft
components, a fresh pseudonymous learner per round. Full record: `deployments/2026-11-29b/DEPLOY.md` → "Kata rounds".

| | Result |
|---|---|
| 12 rounds (a correct and a wrong round per component) | **12/12 PASS**, 0 statements refused by Kata; component results per the table above (01 `true 1` / `true 0`; 02–06 `true 1` / `false 0`) |
| Preflight on every launch | `XAPI_USING_G`, not disabled, `DEV_NAV` false, a registration, `METADATA.id === XAPI_COMP_ID` |
| Resume on Kata | first read 404 *absent*; after a reload 200 and the saved screen; Back over an item boundary and forward twice: nothing re-sent; at the end the button stays disabled and a second press re-sends nothing |
| `check-responses.py --coverage` (runbook §3) | 108 answered; **44/44 correct answers equal Kata's `correctXapiResponsesPattern`**; 0 unknown ids; every question answered; every component `completed` once |
| `Check-Unit720.ps1` (MOE's metadata check) | critical 0, high 0, medium 0; low 1 (05 and 06 share the title "שאלת שיא"), review 1 (multi-select click order — answered: reverse clicks match) |
| Slow 4G, part 01 (`slow4g.mjs`) | library at 596 ms, before any image; cover held 7.5 s, dropped on the restored screen 9; picker never visible; no lazy image at load |

## 21.12.26 — MOE Monday fixes

> In the Arabic unit: ported 22.12.26. The three text fixes are Hebrew typos; the Arabic wording never had them.

Gates of 01 and 03 (table above), the unit title key in `send-metadata.ps1` ({he}), and three text fixes: "הגיע הזמן" (01 hub), "אם מדובר בפונקציה" (the pocket table in all six parts and 01 screen 7), "אם לא הצלחתם" (05/06 openings). Checks: `_test/stop.mjs` (new, 35/35; 11 failures on `main`), statement-flow 583/583, verify-metadata 1108/1108, write-guard 115/115, verify-assets 465/465. Record: `QA/2026-12-21_lane3-intro-func-04/STATUS.md` (2026 folder).

## Open

- ~~Image formats~~ **Approved 30.11.26 by the unit owner:** the 11 opaque PNGs stay JPEG (an exception to hardening
  §2.4's "no PNG → JPEG", as in func-02).
- One QA-marked issue report from the live unit, seen in the shared response sheet (guide §12 addendum) — it posts to
  the shared 720 Google Form, so with the owner's OK.
- The title "שאלת שיא" on both 05 and 06 (MOE check, low) — the owner's call.
- Publishing the six Kata components (one-way) — only on the unit owner's word.
