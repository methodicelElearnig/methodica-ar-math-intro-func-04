# Live verification on Kata - 22.12.2026

Real launch links, the live CDN pages (package of `74baf18`, `?v=2026122201ar`), test learners only. Kata stays draft.

| Round | Learner `METHODICA-QA-IF04-…-1222` | Registration | Statements | Component completed |
|---|---|---|---|---|
| 01 right | AR01-C | 81c9cfcc | 47 | true 1 |
| 01 wrong | AR01-W | 1d333cf7 | 47 | false 0 |
| 02 right | AR02-C | 1a1c3da3 | 28 | true 1 |
| 02 wrong | AR02-W | 4ae6d99b | 38 | false 0 |
| 02 Arabic digit ٤ typed on 38 | AR02-A | d8b1ad11 | 22 | true 1, reported as `4` |
| 03 right | AR03-C | 1113de14 | 28 | true 1 |
| 03 wrong (walked past the stop with `goTo`) | AR03-W | d2043723 | 40 | false 0 |
| 03 stop, 1 of 3 | AR03-S | 23f60086 | 18 | false 0.333, stays on 49 |
| 03 exact pass, 2 of 3, extras wrong | AR03-P | ce7609f4 | 28 | true 0.667 |
| 04 right | AR04-C | 23e68ebd | 27 | true 1 |
| 04 wrong | AR04-W | c6429085 | 35 | false 0 |
| 04 multi-select, alg then verbal | AR04-R1 | 9645ada5 | 19 | true 1 |
| 04 multi-select, verbal then alg | AR04-R2 | 4c17866f | 19 | true 1, same response |
| 05 right | AR05-C | f9046118 | 13 | true 1 |
| 05 wrong | AR05-W | 9d21f3d7 | 17 | false 0 |
| 06 right | AR06-C | e4188879 | 12 | true 1 |
| 06 wrong | AR06-W | 3a98536a | 16 | false 0 |

- 17 of 17 rounds pass: every statement HTTP 200, one component `completed`, no console error, 0 Hebrew texts on any page.
- Reloads mid-way and after the end (the C and W rounds): the same screen, the end button stays closed, nothing re-sent.
- `check-responses.py --coverage` on the 12 full rounds: 44 of 44 questions, 44 match. On all 17: 75 of 75 right answers match.
- Slow 4G (1.6 Mbps, 560 ms, no cache), component 01: the cover held 7.3 s and dropped on the restored screen 9; the
  picker was never visible; the library was requested (591 ms) before the first image (989 ms).
- `Check-Unit720.ps1` with the Hebrew key: high 0, medium 0, critical 1 = the missing Arab sectors, expected until the
  Ministry adds them. Low 2: the two peak questions share a name. The multi-select "to check" is answered by 04-R1 / 04-R2.
- Kata after the rounds equals Kata before them, field for field.

Not covered live: the exact pass bar of 01, 02, 04, 05 and 06 (covered by the local suites), a real issue report,
and listening to the two narrations.

Tools: `720-tools` `1c56e53`, run as copies outside the repo with the local path of the link script. Answers go through
the screens' own Check handlers; 03-S, 02-A, 04-R1 and 04-R2 also click and type on the page. Rounds: `_test/kata-rounds/`; a
re-run needs a new date (`make-rounds.mjs <MMDD>`), which makes new learner ids.
