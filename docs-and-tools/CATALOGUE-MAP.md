# Catalogue map — methodica-ar-math-intro-func-04

> The Arabic twin has the same map as the Hebrew unit; the texts quoted here are the Hebrew ones.

Phase 2 of the reporting and resume plan (29.11.26). `metadata/` holds the seven catalogue files supplied by the
unit owner on 26.11.26, with every id moved to the `methodica-ar-math-intro-func-04` slug (the phase-1 rename).
This map is mirrored in `_test/verify-metadata.js` (`MAP`), which checks it against the markup and the catalogue
(708 checks). Phase 4 copies it into each part's `SCREEN_TO_SUBCONTENT` and question calls.

**Screens are numbered unit-wide** (the script's slide numbers). Numbers with no screen: 13, 17, 22 are the
documents hub's states 1–3, all drawn on screen 8; 36, 44, 55, 64, 74 are the script's dividers.

**Ids.** Unit: the bare slug `methodica-ar-math-intro-func-04`. Component:
`https://lomdot.education.gov.il/metodica/720/ar/math/intro-func/04/<component>/`. Item: `<component id><component>-NNN/`.
Question: `<item id>qN`.

## The components

| Part | Title | Purpose | Assessment | Required | Order | Items | Questions |
|---|---|---|---|---|---:|---:|---:|
| 01 | בואו נלמד משהו חדש | instruction | no | yes | 1 | 12 | 10 |
| 02 | זמן תרגול | practice | no | yes | 2 | 5 | 8 |
| 03 | זמן תרגול 2 | practice | no | **no** (recommendedAfterFail ← 02) | 3 | 5 | 8 |
| 04 | בואו נאתגר את עצמנו | practice | no | **no** | 4 | 4 | 9 |
| 05 | שאלת שיא | practice | **yes** | yes | 5 | 1 | 5 |
| 06 | שאלת שיא | practice | **yes** | yes | 5 | 1 | 4 |

## Screen → item → question

`q` = the questions that screen reports, in order. `—` = no question.

### 01 (screens 3–35)

| Item | Type | Screens (page) | Questions |
|---|---|---|---|
| 001 בחירת דמות מלווה | motivational | 3 | — |
| 002 תקלת הברקודים בהופעה באמפי | motivational | 4 (1), 5 (2) | — |
| 003 איך בודקים אם זו פונקציה | instruction | 6 (1), 7 (2) | — |
| 004 מסמכי הסדרנים — בחירת מסמך | instruction | 8 (the hub, states 8/13/17/22) | — |
| 005 צוות 1 — טבלה | instruction | 9, 10, 11, 12 | 9: q1 matching · 10: q2 true-false · 11: q3 true-false |
| 006 צוות 2 — דיאגרמת חיצים | instruction | 14, 15, 16 | 14: q1 matching · 15: q2 true-false |
| 007 צוות 3 — תיאור מילולי | instruction | 18, 19, 20, 21 | 18: q1 matching · 19: q2 true-false · 20: q3 true-false |
| 008 מבחן הישר האנכי | instruction | 23, 24 | 24: q1 matching |
| 009 ייצוג אלגברי | instruction | 25, 26 | — |
| 010 טבלת הכיס | summary | 27 | — |
| 011 נפתור יחד | solved-exercise | 28–33 | — (guided: nothing reported, §6.3c rule 8) |
| 012 שאלת חימום | practice | 34, 35 | 35: q1 choice |

### 02 (screens 37–43)

| Item | Screens | Questions |
|---|---|---|
| 001 ילדים וחוגים | 37, 38 | 38: q1 numeric, q2 true-false, q3 true-false (three rows on one screen) |
| 002 טבלת טמפרטורות | 39 | 39: q1 choice |
| 003 אוסף נקודות | 40 | 40: q1 choice |
| 004 מצלמות בחוג הצילום | 41, 42 | 41: q1 choice · 42: q2 choice |
| 005 שש כרטיסיות | 43 | 43: q1 matching |

### 03 (screens 45–54)

| Item | Screens | Questions |
|---|---|---|
| 001 תלמידים וחוגים | 45, 46, 47 | 46: q1 choice · 47: q2 choice |
| 002 ייצוגים אלגבריים | 48 | 48: q1 choice |
| 003 הזמנות בפיצרייה | 49 | 49: q1 matching (one drop cell — open question 1) |
| 004 חלוקת ארוניות | 50, 51, 52 | 51: q1 choice · 52: q2 choice |
| 005 רשימות השאלת ספרים | 53, 54 | 53: q1 choice · 54: q2 choice |

### 04 (screens 56–63)

| Item | Screens | Questions |
|---|---|---|
| 001 מילון אנגלי-עברי | 56, 57 | 57: q1, q2, q3 true-false (three rows on one screen) |
| 002 אילו ייצוגים | 58 | 58: q1 choice (several correct) |
| 003 מערכת זיהוי תלמידים | 59, 60 | 59: q1 choice · 60: q2 choice |
| 004 ילדים וחיות מחמד | 61, 62, 63 | 61: q1 choice · 62: q2 choice · 63: q3 choice |

### 05 (screens 65–73) — one item, 001 ערב ההופעה

65 transition · 66 story · **67** q1 choice · **68** q2 choice · **69** q3 choice · 70 story · **71** q4 true-false ·
**72** q5 performance (graph + explanation) · 73 closing.

### 06 (screens 75–82) — one item, 001 פסטיבל המוזיקה

75 transition · 76 story · **77** q1 choice · 78 story · **79** q2 true-false · **80** q3 choice · **81** q4 choice ·
82 closing.

## Changes to the metadata as supplied

| What | Why |
|---|---|
| Every id, `learningUnitId` and file name: `methodica-intro-func-04` → `methodica-ar-math-intro-func-04` | The phase-1 rename (unit owner, 29.11.26). Neither key existed in Kata. |
| All files synced from Kata's read-back after the draft send (29.11.26): `correctXapiResponsesPattern`, `xapiInteractionComponents`, `createdAt`/`updatedAt`, `manufacturer` | Kata is the source of truth (`KATA/KATA-API.md`); `retrieve-metadata.ps1 -FailOnDrift` found no drift in ids or questions. |
| 05-001/q5 (performance): `xapiInteractionComponents.steps` added, one `{id: stepId, description: null}` per correct step | Kata's shape for a performance question (func-02 `4b6ceaa`); the delivered file had none. |

## Open questions

1. **03-003/q1** is `matching` with 4 sources and 1 target (drag the right order number into the one marked cell).
   Kata accepts it; its pattern will be `219[.]התא המסומן`. It could equally be a `choice` among the four numbers.
   Kept as delivered; `verify-metadata.js` lists it in `ONE_SLOT_DRAG`.
2. ~~No `correctXapiResponsesPattern`~~ **Resolved 29.11.26.** The first draft send created the unit in Kata; the
   read-back added the pattern and `xapiInteractionComponents` to all 44 questions, and `metadata/` was synced from it.
   `_test/kata-patterns.json` holds Kata's patterns; R7 finds each equal to the one derived from `correctAnswers`.
3. ~~Screen 8, the documents hub~~ **Resolved 29.11.26 (phase 4).** The learner must check all three documents and chooses
   only the order, so it is not a learning-path choice and sends no `selected`. A branch's closing screen (12 / 16 / 21)
   returns FORWARD to 8: part 01 declares `XAPI_FORWARD_EDGES`, so the branch's item completes on that return.
4. ~~`manufacturer` `"310"`~~ **Resolved 29.11.26.** Kata set it to `"מתודיקה"` from the API key's group (never sent); the
   synced unit file carries Kata's value.
5. Components 05 and 06 both carry `order: 5`, as in func-02 (the two שאלת שיא).
