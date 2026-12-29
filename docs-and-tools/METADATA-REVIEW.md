# Arabic metadata review — methodica-ar-math-intro-func-04 (22.12.2026)

Source: the Arabic set the user supplied on 21.12.2026, committed unchanged in `7a1c31c`. A copy is kept outside the repo in
`metadata-supplied-2026-12-21/ar/`.

| Check | Result |
|---|---|
| Structure against the Hebrew unit | Equal: 6 components, items 12/5/5/4/1/1, 44 questions, types, answer counts, right answers, order, `isRequired`, times. 05 and 06 both have `order` 5, as in Hebrew |
| Ids | Converted to `…/720/ar/math/intro-func/04/` and `methodica-ar-…`; all 78 map back to one Hebrew id each |
| Texts against the Arabic screens | Every answer and 41 question texts are on screen word for word; 01-005/006/007 q1 join two rows of one screen |
| Response patterns | Built by Kata's rule (`patterns-by-rule.py`). The rule first rebuilt all 44 Hebrew patterns in Kata, byte for byte |
| Every other field | As supplied |

## Changed in `informationToBot` (approved by the user, 22.12.2026)

| Item | Was | Now |
|---|---|---|
| 05-001 (6 places) | רויטל | رولا, the name on screen |
| 04-001 | An English-Hebrew dictionary with Hebrew translations | An English-Arabic dictionary with the translations on screen 57 |
| 04-003 | The old quote of ليث | The new one (MOE Monday 13683040081) |
| 02-005 (29.12.2026) | ريما ← חופים וגם תל-ל; أمير ← תל-ל | ريما ← תופים וגם חלל; أمير ← חלל, as the screen now says (طبول, فضاء); for a few hours it was קריאה / قراءة |

## Open

- 02-005, screen 43: `تل-ل` is now `فضاء`, and "תל-ל" in the Hebrew unit is "חלל" (user, 29.12.2026). `الشواطئ` is now `طبول` ("חופים" → "תופים"), and in Hebrew "גגה" is "נגה" (user, 29.12.2026).
